#!/usr/bin/env python3
"""Ponte Home Assistant -> Jarvis Concierge / Meu Financeiro (Firestore).

Lê as entidades do Home Assistant a cada poucos segundos e grava:
  users/<dono>/config/energiaAoVivo   (tela "Medição ao vivo")
  users/<dono>/energiaHist/<AAAA-MM-DD-HH>   (kWh por hora)
  users/<dono>/energiaDia/<AAAA-MM-DD>       (kWh por dia)
E, para a aba Casa do Jarvis:
  users/<dono>/config/casaEstados     (aparelhos do HA e o estado de cada um; grava só quando muda)
  users/<dono>/casaComandos/<id>      (pedidos de ligar/desligar vindos do Jarvis; a ponte executa e apaga)
Usa só a biblioteca padrão do Python. Segredos vêm do arquivo .env (nunca vão para o GitHub).
"""
import hashlib, json, os, sys, threading, time, urllib.request, urllib.error
from datetime import datetime

def env(k, d=None):
    v = os.environ.get(k, d)
    if v is None:
        sys.exit(f"Falta a variável {k} no arquivo .env")
    return v

HA_URL = env("HA_URL", "http://localhost:8123").rstrip("/")
HA_TOKEN = env("HA_TOKEN")
API_KEY = env("FB_API_KEY", "AIzaSyBmFTUgIvcMGA9A4B5Py6Rw3SIO7F9E2w0")  # chave pública do app web
PROJETO = env("FB_PROJECT", "financas-gabriel-carvalho")
EMAIL = env("FB_EMAIL")
SENHA = env("FB_PASSWORD")
DONO = env("OWNER_UID", "E1AOMuAlKAcFpGqEDiI7mGbh8R62")
INTERVALO = float(env("INTERVALO", "10"))
# Aba Casa: tipos de aparelho que aparecem no Jarvis e o que cada um aceita
CASA_DOMINIOS = [d.strip() for d in env("CASA_DOMINIOS", "light,switch,fan,cover,climate,lock,scene,script,input_boolean,media_player").split(",") if d.strip()]
CASA_OCULTAR = [x.strip() for x in env("CASA_OCULTAR", "").split(",") if x.strip()]  # entidades que não devem aparecer
COMANDO_INTERVALO = float(env("COMANDO_INTERVALO", "3"))  # segundos entre checagens de comando com a aba Casa aberta
SERVICOS = {  # ação pedida pelo Jarvis -> serviço permitido no HA
    "light": {"toggle", "turn_on", "turn_off"}, "switch": {"toggle", "turn_on", "turn_off"},
    "fan": {"toggle", "turn_on", "turn_off"}, "input_boolean": {"toggle", "turn_on", "turn_off"},
    "cover": {"open_cover", "close_cover", "stop_cover", "toggle"}, "lock": {"lock", "unlock"},
    "climate": {"turn_on", "turn_off", "set_temperature"}, "scene": {"turn_on"}, "script": {"turn_on"},
    "media_player": {"toggle", "media_play_pause", "turn_on", "turn_off"},
}

E = {  # entidades do Home Assistant (podem ser trocadas no .env)
    "casaW": env("E_CASA_W", "sensor.casa_potencia_total"),
    "solarW": env("E_SOLAR_W", "sensor.solar_potencia"),
    "compraW": env("E_COMPRA_W", "sensor.rede_compra_potencia"),
    "injW": env("E_INJ_W", "sensor.rede_injecao_potencia"),
    "eHoje": env("E_SOLAR_HOJE", "sensor.entrada_de_energia_asw20k_lt_g2_pro_energy_produced_today"),
}
FASES = [(env(f"E_F{i}_V", f"sensor.medidor_trifasico_80a_medidor_f{i}_tensao"),
          env(f"E_F{i}_A", f"sensor.medidor_trifasico_80a_medidor_f{i}_corrente"),
          env(f"E_F{i}_W", f"sensor.medidor_trifasico_80a_medidor_f{i}_potencia")) for i in (1, 2, 3)]
ACUM = {  # contadores em kWh (só crescem); o app mostra a diferença por hora/dia
    "casa": env("E_CASA_KWH", "sensor.energia_casa_total"),
    "f1": env("E_F1_KWH", "sensor.medidor_trifasico_80a_energia_f1"),
    "f2": env("E_F2_KWH", "sensor.medidor_trifasico_80a_energia_f2"),
    "f3": env("E_F3_KWH", "sensor.medidor_trifasico_80a_energia_f3"),
    "solar": env("E_SOLAR_KWH", "sensor.entrada_de_energia_asw20k_lt_g2_pro_energy_produced_total"),
    "compra": env("E_COMPRA_KWH", "sensor.rede_compra_energia"),
    "inj": env("E_INJ_KWH", "sensor.rede_injecao_energia"),
}

def log(*a):
    print(datetime.now().strftime("%d/%m %H:%M:%S"), *a, flush=True)

def http(url, dados=None, metodo=None, cab=None, timeout=20):
    corpo = None if dados is None else json.dumps(dados).encode()
    req = urllib.request.Request(url, data=corpo, method=metodo or ("POST" if corpo else "GET"), headers=cab or {})
    if corpo:
        req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        txt = r.read().decode()
        return json.loads(txt) if txt else {}

# ---------- Firebase Auth ----------
class Sessao:
    token = None
    refresh = None
    expira = 0

    def entrar(self):
        r = http(f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={API_KEY}",
                 {"email": EMAIL, "password": SENHA, "returnSecureToken": True})
        self._guardar(r["idToken"], r["refreshToken"], r["expiresIn"])
        log("login Firebase ok")

    def _guardar(self, t, rt, exp):
        self.token, self.refresh, self.expira = t, rt, time.time() + int(exp) - 300

    def valido(self):
        if not self.token:
            self.entrar()
        elif time.time() >= self.expira:
            try:
                r = http(f"https://securetoken.googleapis.com/v1/token?key={API_KEY}",
                         {"grant_type": "refresh_token", "refresh_token": self.refresh})
                self._guardar(r["id_token"], r["refresh_token"], r["expires_in"])
            except Exception:
                self.entrar()
        return self.token

SES = Sessao()

# ---------- Firestore (REST) ----------
def para_fs(v):
    if isinstance(v, bool):
        return {"booleanValue": v}
    if isinstance(v, int):
        return {"integerValue": str(v)}
    if isinstance(v, float):
        return {"doubleValue": v}
    if isinstance(v, str):
        return {"stringValue": v}
    if v is None:
        return {"nullValue": None}
    if isinstance(v, list):
        return {"arrayValue": {"values": [para_fs(x) for x in v]}}
    if isinstance(v, dict):
        return {"mapValue": {"fields": {k: para_fs(x) for k, x in v.items()}}}
    raise TypeError(type(v))

def de_fs(v):
    (t, x), = v.items()
    if t == "integerValue":
        return int(x)
    if t == "doubleValue":
        return float(x)
    if t == "mapValue":
        return {k: de_fs(y) for k, y in x.get("fields", {}).items()}
    if t == "arrayValue":
        return [de_fs(y) for y in x.get("values", [])]
    if t == "nullValue":
        return None
    return x

def doc_url(caminho):
    return f"https://firestore.googleapis.com/v1/projects/{PROJETO}/databases/(default)/documents/users/{DONO}/{caminho}"

def fs_ler(caminho):
    try:
        r = http(doc_url(caminho), cab={"Authorization": f"Bearer {SES.valido()}"})
        return {k: de_fs(v) for k, v in r.get("fields", {}).items()}
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise

def fs_gravar(caminho, campos):
    http(doc_url(caminho), {"fields": {k: para_fs(v) for k, v in campos.items()}}, "PATCH",
         {"Authorization": f"Bearer {SES.valido()}"})

def fs_listar(colecao):
    r = http(doc_url(colecao) + "?pageSize=20", cab={"Authorization": f"Bearer {SES.valido()}"})
    return [(d["name"].rsplit("/", 1)[-1], {k: de_fs(v) for k, v in d.get("fields", {}).items()}) for d in r.get("documents", [])]

def fs_apagar(caminho):
    http(doc_url(caminho), metodo="DELETE", cab={"Authorization": f"Bearer {SES.valido()}"})

# ---------- Home Assistant ----------
ULTIMA_LISTA = []

def estados():
    global ULTIMA_LISTA
    lista = http(f"{HA_URL}/api/states", cab={"Authorization": f"Bearer {HA_TOKEN}"})
    ULTIMA_LISTA = lista
    return {s["entity_id"]: s["state"] for s in lista}

def servico_ha(dominio, servico, dados):
    http(f"{HA_URL}/api/services/{dominio}/{servico}", dados, "POST", {"Authorization": f"Bearer {HA_TOKEN}"})

def _float(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None

def _base(oid):  # tira o "_2", "_3" que o HA põe quando um aparelho é readicionado
    partes = oid.split("_")
    while len(partes) > 1 and partes[-1].isdigit():
        partes.pop()
    return "_".join(partes)

TROCAS = {}  # entidade do .env -> entidade nova achada no HA (ex.: dongle do inversor readicionado)

def achar(est, eid):
    """Se a entidade sumiu ou ficou indisponível (ex.: dongle do inversor readicionado no HA com outro nome),
    procura a equivalente pelo fim do nome (ex.: ..._energy_produced_today) e usa ela."""
    if _float(est.get(eid)) is not None:
        if TROCAS.pop(eid, None):
            log("entidade voltou:", eid)
        return eid
    dom, _, oid = eid.partition(".")
    palavras = oid.split("_")

    def bate(c, fim):  # o nome (com ou sem o "_2" do HA) termina igual
        o = c.split(".", 1)[1]
        return any(x == fim or x.endswith("_" + fim) for x in {o, _base(o)})

    for n in (4, 3, 2):  # tenta do fim mais específico para o mais curto
        if len(palavras) < n:
            continue
        fim = "_".join(palavras[-n:])
        achados = sorted(c for c, v in est.items() if c != eid and c.startswith(dom + ".")
                         and bate(c, fim) and _float(v) is not None)
        if len(achados) > 1:  # mais de um candidato: não adivinha, mantém o do .env e avisa
            if TROCAS.get(eid) != tuple(achados):
                log("entidade sumiu e há mais de uma parecida:", eid, "->", ", ".join(achados), "(escolha no .env)")
                TROCAS[eid] = tuple(achados)
            return eid
        if len(achados) == 1:
            if TROCAS.get(eid) != achados[0]:
                log("entidade trocada:", eid, "->", achados[0], "(ponha no .env para fixar)")
                TROCAS[eid] = achados[0]
            return achados[0]
    return eid

def num(est, eid):
    return _float(est.get(achar(est, eid)))

# ---------- histórico por hora e por dia ----------
class Periodo:
    def __init__(self, tipo):
        self.tipo, self.id, self.doc = tipo, None, None

    def atualizar(self, agora, cur):
        pid = agora.strftime("%Y-%m-%d-%H" if self.tipo == "h" else "%Y-%m-%d")
        pasta = "energiaHist" if self.tipo == "h" else "energiaDia"
        if pid != self.id:
            self.id = pid
            self.doc = fs_ler(f"{pasta}/{pid}") or {}
            ini = agora.replace(minute=0, second=0, microsecond=0) if self.tipo == "h" else agora.replace(hour=0, minute=0, second=0, microsecond=0)
            self.doc.setdefault("t", int(ini.timestamp() * 1000))
            self.doc.setdefault("ini", {})
        ini = self.doc["ini"]
        for k, v in cur.items():
            if k not in ini or v < ini[k]:  # primeira leitura do período (ou contador reiniciado)
                ini[k] = v
            self.doc[k] = round(max(v - ini[k], 0), 4)
        fs_gravar(f"{pasta}/{self.id}", self.doc)

# ---------- aba Casa do Jarvis ----------
ACORDAR = threading.Event()  # um comando executado pede uma leitura nova dos estados
CASA = {"hash": "", "gravado": 0}

def resumo_aparelhos():
    itens = []
    for e in ULTIMA_LISTA:
        eid = e.get("entity_id", "")
        dom = eid.split(".", 1)[0]
        if dom not in CASA_DOMINIOS or eid in CASA_OCULTAR:
            continue
        at = e.get("attributes", {}) or {}
        if at.get("hidden") or e.get("state") in ("unavailable",):
            pass  # mostra mesmo assim, o Jarvis indica "indisponível"
        it = {"id": eid, "n": at.get("friendly_name") or eid, "s": e.get("state", "")}
        if dom == "light" and isinstance(at.get("brightness"), (int, float)):
            it["b"] = round(at["brightness"] / 2.55)
        if dom == "climate":
            for k_ha, k in (("current_temperature", "ta"), ("temperature", "tt")):
                if isinstance(at.get(k_ha), (int, float)):
                    it[k] = at[k_ha]
        if dom == "cover" and isinstance(at.get("current_position"), (int, float)):
            it["p"] = at["current_position"]
        itens.append(it)
    itens.sort(key=lambda x: x["id"])
    return itens

def publicar_casa(forcar=False):
    itens = resumo_aparelhos()
    h = hashlib.md5(json.dumps(itens, sort_keys=True).encode()).hexdigest()
    agora = time.time()
    if forcar or h != CASA["hash"] or agora - CASA["gravado"] > 300:  # grava quando muda (e a cada 5 min)
        fs_gravar("config/casaEstados", {"ts": int(agora * 1000), "itens": itens})
        CASA["hash"], CASA["gravado"] = h, agora

def aba_aberta():
    d = fs_ler("config/casaAtivo") or {}
    return time.time() * 1000 - (d.get("ts") or 0) < 6 * 60 * 1000

def executar(cmd):
    eid, acao = str(cmd.get("id", "")), str(cmd.get("acao", ""))
    dom = eid.split(".", 1)[0]
    if acao not in SERVICOS.get(dom, set()) or dom not in CASA_DOMINIOS or eid in CASA_OCULTAR:
        log("comando recusado:", eid, acao)
        return
    if time.time() * 1000 - (cmd.get("ts") or 0) > 120 * 1000:
        log("comando antigo ignorado:", eid, acao)
        return
    dados = {"entity_id": eid}
    if acao == "set_temperature":
        try:
            dados["temperature"] = float(cmd.get("valor"))
        except (TypeError, ValueError):
            return
    servico_ha(dom, acao, dados)
    log("comando:", eid, acao)

def laco_comandos():
    aberta, checado = False, 0
    while True:
        try:
            if time.time() - checado > (60 if not aberta else 30):
                aberta, checado = aba_aberta(), time.time()
            if aberta:
                feitos = 0
                for doc_id, cmd in fs_listar("casaComandos"):
                    try:
                        executar(cmd)
                        feitos += 1
                    finally:
                        fs_apagar(f"casaComandos/{doc_id}")
                if feitos:
                    time.sleep(0.8)
                    ACORDAR.set()
                time.sleep(COMANDO_INTERVALO)
            else:
                time.sleep(15)
        except Exception as e:
            log("erro nos comandos:", repr(e)[:150])
            time.sleep(10)

def main():
    horas, dias = Periodo("h"), Periodo("d")
    ultimo_hist = 0
    log("ponte iniciada; intervalo", INTERVALO, "s; aparelhos:", ",".join(CASA_DOMINIOS))
    threading.Thread(target=laco_comandos, daemon=True).start()
    while True:
        t0 = time.time()
        try:
            est = estados()
            solar, casa = num(est, E["solarW"]), num(est, E["casaW"])
            compra, inj = num(est, E["compraW"]), num(est, E["injW"])
            rede = None if compra is None or inj is None else (compra if compra > 0 else -inj)
            vivo = {"ts": int(time.time() * 1000), "fases": []}
            for k, v in (("solarW", solar), ("casaW", casa), ("redeW", rede), ("eHoje", num(est, E["eHoje"]))):
                if v is not None:
                    vivo[k] = round(v, 2)
            for ev, ea, ew in FASES:
                f = {}
                for k, eid in (("v", ev), ("a", ea), ("w", ew)):
                    x = num(est, eid)
                    if x is not None:
                        f[k] = round(x, 2)
                vivo["fases"].append(f)
            fs_gravar("config/energiaAoVivo", vivo)
            try:
                publicar_casa()
            except Exception as e:
                log("erro ao publicar aparelhos:", repr(e)[:150])
            if time.time() - ultimo_hist >= 60:
                cur = {k: x for k, eid in ACUM.items() if (x := num(est, eid)) is not None}
                faltam = [k for k in ACUM if k not in cur]
                if faltam:
                    log("contadores indisponíveis:", ", ".join(faltam))
                agora = datetime.now()
                horas.atualizar(agora, cur)
                dias.atualizar(agora, cur)
                ultimo_hist = time.time()
        except Exception as e:  # rede fora, HA reiniciando etc.: tenta de novo no próximo ciclo
            motivo = ""
            if isinstance(e, urllib.error.HTTPError):
                try:
                    motivo = " | " + e.read().decode()[:200].replace("\n", " ")
                except Exception:
                    pass
            log("erro:", repr(e)[:150] + motivo)
            time.sleep(15)
        ACORDAR.wait(max(1, INTERVALO - (time.time() - t0)))
        ACORDAR.clear()

if __name__ == "__main__":
    main()
