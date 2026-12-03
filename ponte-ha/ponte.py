#!/usr/bin/env python3
"""Ponte Home Assistant -> Meu Financeiro (Firestore).

Lê as entidades do Home Assistant a cada poucos segundos e grava:
  users/<dono>/config/energiaAoVivo   (tela "Medição ao vivo")
  users/<dono>/energiaHist/<AAAA-MM-DD-HH>   (kWh por hora)
  users/<dono>/energiaDia/<AAAA-MM-DD>       (kWh por dia)
Usa só a biblioteca padrão do Python. Segredos vêm do arquivo .env (nunca vão para o GitHub).
"""
import json, os, sys, time, urllib.request, urllib.error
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

# ---------- Home Assistant ----------
def estados():
    lista = http(f"{HA_URL}/api/states", cab={"Authorization": f"Bearer {HA_TOKEN}"})
    return {s["entity_id"]: s["state"] for s in lista}

def num(est, eid):
    try:
        return float(est.get(eid))
    except (TypeError, ValueError):
        return None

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

def main():
    horas, dias = Periodo("h"), Periodo("d")
    ultimo_hist = 0
    log("ponte iniciada; intervalo", INTERVALO, "s")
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
        time.sleep(max(1, INTERVALO - (time.time() - t0)))

if __name__ == "__main__":
    main()
