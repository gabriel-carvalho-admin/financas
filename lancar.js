// Lançamento rápido: tela única para lançar despesa, receita ou transferência, pensada primeiro para o celular.
// A parte de cima são funções puras (testadas em testes/lancar.test.mjs); a parte de baixo é a tela.

const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const deISO = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const maisDias = (s, n) => { const d = deISO(s); d.setDate(d.getDate() + n); return iso(d); };
// tira acentos sem mudar o tamanho do texto, para poder recortar o original pela posição
const plano = t => String(t || "").normalize("NFC").split("").map(c => c.normalize("NFD")[0].toLowerCase()).join("");
const chave = t => plano(t).replace(/\s+/g, " ").trim();
const escRe = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const semParcela = t => String(t || "").replace(/\s*\(?\d{1,2}\s*\/\s*\d{1,2}\)?\s*$/, "").trim();
const LIGACAO = /^(de|do|da|no|na|em|com|por|pelo|pela|r\$)$/;

const dataValida = (a, m, d) => { const x = new Date(a, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : ""; };
function acharData(p, hoje) {
  let m = /(^|\s)(hoje|ontem|anteontem)(?=\s|$)/.exec(p);
  if (m) return { m, data: maisDias(hoje, { hoje: 0, ontem: -1, anteontem: -2 }[m[2]]) };
  m = /(^|\s)(?:(?:no\s+)?dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?=\s|$)/.exec(p);
  if (m) {
    const ano = +hoje.slice(0, 4), a = m[4] ? (m[4].length === 2 ? 2000 + +m[4] : +m[4]) : ano; let d = dataValida(a, +m[3], +m[2]);
    if (d && !m[4] && d > maisDias(hoje, 60)) d = dataValida(ano - 1, +m[3], +m[2]); // "28/12" dito em janeiro é o do ano passado
    return d ? { m, data: d } : null;
  }
  m = /(^|\s)(?:no\s+)?dia\s+(\d{1,2})(?=\s|$)/.exec(p);
  if (m) { const a = +hoje.slice(0, 4), mes = +hoje.slice(5, 7); let d = dataValida(a, mes, +m[2]);
    if (!d || d > hoje) { const ant = new Date(a, mes - 2, 1); d = dataValida(ant.getFullYear(), ant.getMonth() + 1, +m[2]); }
    return d ? { m, data: d } : null; }
  return null;
}
function acharValor(p) {
  const NUM = "(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:[,.](\\d{1,2}))?";
  const num = (a, b) => Number(a.replace(/\./g, "") + "." + (b || "0"));
  for (const re of [`(^|\\s)r\\$\\s*${NUM}(?:\\s+(?:reais|real))?(?=\\s|$)`, `(^|\\s)${NUM}\\s+(?:reais|real)(?=\\s|$)`, `(^|\\s)(\\d{1,3}(?:\\.\\d{3})+|\\d+)[,.](\\d{1,2})(?=\\s|$)(?!\\s*(?:kg|g|l|ml|litros?|km|un)(?:\\s|$))`, `(^|\\s)${NUM}$`, `(^)${NUM}(?=\\s+\\D)(?!\\s*(?:kg|g|l|ml|litros?|km|un)(?:\\s|$))`]) {
    const m = new RegExp(re).exec(p); if (m && num(m[2], m[3]) > 0) return { m, valor: num(m[2], m[3]) };
  }
  return null;
}
// Entende frases como "almoço 38,50 no nubank ontem" ou "tênis 300 em 3x".
// origens: [{ v: "k:id" | "c:id", nome }] em ordem de uso. comValor=false deixa os números no texto.
export function interpretar(texto, { hoje, origens = [], comValor = true }) {
  let t = String(texto || "").normalize("NFC").replace(/\s+/g, " ").trim(); const r = {};
  const corta = m => { t = (t.slice(0, m.index) + " " + t.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim(); };
  let m = /(^|\s)(?:em\s+)?(\d{1,3})\s*(?:x|vezes)(\s+de)?(?=\s|$)/.exec(plano(t));
  if (m && +m[2] >= 2 && +m[2] <= 120) { r.parcelas = +m[2]; r.valorTipo = m[3] ? "parcela" : "total"; corta(m); }
  const d = acharData(plano(t), hoje); if (d) { r.data = d.data; corta(d.m); }
  // a origem só conta se sobrar mais alguma coisa no texto: "Carteira" sozinho pode ser a compra de uma carteira
  for (const o of [...origens].sort((a, b) => b.nome.length - a.nome.length)) {
    const n = chave(o.nome); if (n.length < 2) continue;
    const re = new RegExp(`(^|\\s)((?:(?:no|na|com|pelo|pela|do|da)\\s+)?(?:(cartao|conta)\\s+)?)${escRe(n)}(?=\\s|$)`), x = re.exec(plano(t));
    if (!x || (!x[2] && x.index === 0)) continue;
    const quer = x[3] === "cartao" ? "k:" : x[3] === "conta" ? "c:" : "", iguais = origens.filter(y => chave(y.nome) === n);
    r.origem = (iguais.find(y => quer && y.v.startsWith(quer)) || iguais[0]).v; corta(x); break;
  }
  if (comValor) { const v = acharValor(plano(t)); if (v) { r.valor = Math.round(v.valor * 100) / 100; corta(v.m); } }
  let ps = t.split(" "); while (ps.length > 1 && LIGACAO.test(plano(ps[ps.length - 1]))) ps.pop();
  if (Object.keys(r).length) { while (ps.length > 1 && LIGACAO.test(plano(ps[0]))) ps.shift(); if (ps.length === 1 && LIGACAO.test(plano(ps[0]))) ps = []; }
  r.descricao = ps.join(" "); return r;
}

const origemDe = l => l.cartaoId ? "k:" + l.cartaoId : l.contaId ? "c:" + l.contaId : "";
// Lançamentos que se repetem, do mais usual para o menos (o peso cai pela metade a cada 45 dias)
export function historico(lancs, tipo, hoje) {
  const ini = maisDias(hoje, -400), g = new Map(), t0 = deISO(hoje);
  lancs.filter(l => l.tipo === tipo && l.valor > 0 && l.data >= ini && l.data <= hoje && !l.emprestimo && !l.reembolso && !l.fixaId && !l.boletoId && l.recorrencia !== "fixa" && !(l.parcela > 1) && semParcela(l.descricao))
    .sort((a, b) => b.data.localeCompare(a.data) || String(b.alteradoEm || "").localeCompare(String(a.alteradoEm || "")))
    .forEach(l => {
      const nome = semParcela(l.descricao), k = [chave(nome), l.pessoaId || "", l.veiculoId || "", l.contaDestinoId || ""].join("|"), peso = 0.5 ** ((t0 - deISO(l.data)) / 864e5 / 45);
      const x = g.get(k); if (x) { x.peso += peso; x.vezes++; if (x.vezes === 2 && x.ult === l.valor) x.valor = l.valor; return; }
      g.set(k, { nome, chave: chave(nome), categoriaId: l.categoriaId || "", subgrupo: l.subgrupo || "", origem: origemDe(l), destino: l.contaDestinoId || "", pessoaId: l.pessoaId || "", veiculoId: l.veiculoId || "", ult: l.valor, valor: 0, peso, vezes: 1 });
    });
  return [...g.values()].sort((a, b) => b.peso - a.peso);
}
// Ordena ids pelo uso recente de um campo dos lançamentos
export function usoRecente(lancs, valorDe, hoje) {
  const ini = maisDias(hoje, -180), n = new Map(), t0 = deISO(hoje);
  lancs.forEach(l => { if (l.data < ini || l.data > hoje) return; const v = valorDe(l); if (v) n.set(v, (n.get(v) || 0) + 0.5 ** ((t0 - deISO(l.data)) / 864e5 / 60)); });
  return v => n.get(v) || 0;
}
// Descobre categoria e subgrupo pela descrição: primeiro o que já foi lançado igual, depois parecido, depois o nome das categorias.
export function prever(desc, hist, cats = []) {
  const q = chave(desc); if (q.length < 3) return null;
  const igual = hist.find(x => x.chave === q); if (igual) return { ...igual, exato: true };
  const ps = q.split(" ").filter(p => p.length >= 3 && !LIGACAO.test(p)); if (!ps.length) return null;
  const bate = t => { const w = chave(t).split(" "); return ps.some(p => w.some(x => x.startsWith(p))); };
  const par = hist.find(x => x.categoriaId && bate(x.nome)); if (par) return { categoriaId: par.categoriaId, subgrupo: bate(par.subgrupo) ? par.subgrupo : "" };
  const sub = hist.find(x => x.categoriaId && x.subgrupo && bate(x.subgrupo)); if (sub) return { categoriaId: sub.categoriaId, subgrupo: sub.subgrupo };
  for (const c of cats) { const s = c.subs.find(bate); if (s) return { categoriaId: c.id, subgrupo: s }; }
  const c = cats.find(x => bate(x.nome)); return c ? { categoriaId: c.id, subgrupo: "" } : null;
}

const ehAbast = l => Number(l.litros) > 0 || /combust|gasolina|etanol|alcool|diesel|gnv|abastec|posto/.test(plano([l.descricao, l.subgrupo].join(" ")));
// Abastecimento mais recente: de um veículo, ou de qualquer um se não informar qual
export const ultimoAbast = (lancs, veiculoId, hoje) => lancs.filter(l => l.tipo === "despesa" && l.veiculoId && (!veiculoId || l.veiculoId === veiculoId) && l.data <= hoje && ehAbast(l))
  .sort((a, b) => b.data.localeCompare(a.data) || (Number(b.km) || 0) - (Number(a.km) || 0))[0] || null;
// Maior km já lançado de um veículo (o odômetro só sobe)
export const ultimoKm = (lancs, veiculoId) => lancs.filter(l => l.veiculoId === veiculoId && Number(l.km) > 0).sort((a, b) => b.km - a.km)[0] || null;
// Quando o veículo recebeu dados pela última vez: hora em que a despesa foi lançada ou editada, como na ordem padrão de Lançamentos (as antigas, sem essa hora, usam a data) ou registro no plano do manual
export function ultimoDado(lancs, veiculoId, plano, hoje) {
  const teto = d => !d ? "" : d > hoje ? hoje : d, ds = lancs.filter(l => l.tipo === "despesa" && l.veiculoId === veiculoId).map(l => l.alteradoEm || teto(l.data));
  return [...ds, plano?.registradoEm || "", teto(plano?.odometro?.data), ...Object.values(plano?.feitos || {}).map(f => teto(f?.data))].reduce((a, b) => b > a ? b : a, "");
}
// O veículo que recebeu dados por último vem primeiro; sem nenhum dado, vai para o fim em ordem alfabética
export function ordemVeiculos(veiculos, lancs, planos, hoje) {
  const q = new Map(veiculos.map(v => [v.id, ultimoDado(lancs, v.id, planos?.[v.id], hoje)]));
  return [...veiculos].sort((a, b) => q.get(b.id).localeCompare(q.get(a.id)) || a.nome.localeCompare(b.nome));
}
// Plano do manual: marca a hora só quando entra km ou manutenção nova (mudar o tipo de plano, ou apagar um registro, não conta)
export function carimboPlano(antes, novo) {
  const dif = (a, b) => !!b && (a?.km !== b.km || a?.data !== b.data);
  return dif(antes?.odometro, novo.odometro) || Object.entries(novo.feitos || {}).some(([k, f]) => dif(antes?.feitos?.[k], f)) ? { ...novo, registradoEm: new Date().toISOString() } : novo;
}

/* ---------- tela ---------- */
// "abastecer" é uma despesa com veículo, km e litros: grava igual, só a tela é outra
const TIPOS = [["despesa", "Despesa"], ["receita", "Receita"], ["transferencia", "Transferência", "Transf."], ["abastecer", "⛽ Abastecer"]];
const CARRO = /combust|gasolina|etanol|diesel|gnv|abastec|posto|transporte|carro|moto|pneu|oficina|oleo|estacionamento/;
const lembrar = (t, v) => { try { localStorage.setItem("mf-origem-" + t, v); } catch (e) {} };
const lembrada = t => { try { return localStorage.getItem("mf-origem-" + t) || ""; } catch (e) { return ""; } };

// ctx: dados e funções do app (ver formLanc em app.js). pre: valores já definidos por quem abriu. st0: retoma um lançamento que não salvou.
export function abrirLancar(ctx, pre = {}, st0 = null) {
  const { D, esc, brl, box, toast } = ctx, hoje = ctx.hoje(), toque = matchMedia("(pointer:coarse)").matches;
  // pad: pontos de partida (dia, conta ou cartão de quem abriu); perdem para o toque e para o texto
  const novoSt = (tipo, man = {}, padr = {}) => ({ tipo, pad: padr, cent: null, lerValor: true, desc: "", base: null, man: { ...man }, km: "", litros: "", cheio: true, nota: "", mais: false, todas: false, campo: "valor" });
  const quem = { ...(pre.pessoaId ? { pessoaId: pre.pessoaId } : {}), ...(pre.veiculoId ? { veiculoId: pre.veiculoId } : {}) };
  let st = st0 || novoSt(pre.tipo || "despesa", quem, { data: pre.data, origem: pre.origem });
  const real = () => st.tipo === "abastecer" ? "despesa" : st.tipo, digitos = v => String(v || "").replace(/\D/g, "");
  const cacheT = {};
  // listas por tipo: não mudam enquanto a tela está aberta, então são calculadas uma vez
  const listas = () => cacheT[st.tipo] ||= (() => {
    const ls = D.lancamentos.filter(l => l.tipo === real()), uo = usoRecente(ls, origemDe, hoje), uc = usoRecente(ls, l => l.categoriaId, hoje), up = usoRecente(ls, l => l.pessoaId, hoje), ud = usoRecente(ls, l => l.contaDestinoId, hoje);
    const contas = ctx.contasOrd().map(c => ({ v: "c:" + c.id, id: c.id, nome: c.nome, cor: c.cor }));
    const origens = [...contas, ...(real() === "despesa" ? D.cartoes.map(c => ({ v: "k:" + c.id, nome: c.nome, cor: c.cor, cartao: true })) : [])].sort((a, b) => uo(b.v) - uo(a.v));
    const cats = D.categorias.filter(c => c.tipo === real()).sort((a, b) => uc(b.id) - uc(a.id) || a.nome.localeCompare(b.nome)).map(c => ({ ...c, subs: ctx.subs(c.id) }));
    const existe = x => (!x.origem || origens.some(o => o.v === x.origem)) && (!x.categoriaId || cats.some(c => c.id === x.categoriaId)) && (!x.pessoaId || D.pessoas.some(p => p.id === x.pessoaId)) && (!x.veiculoId || D.veiculos.some(p => p.id === x.veiculoId));
    const hist = historico(ls, real(), hoje).filter(existe).filter(x => (!pre.pessoaId || x.pessoaId === pre.pessoaId) && (!pre.veiculoId || x.veiculoId === pre.veiculoId));
    return { origens, cats, hist, destinos: [...contas].sort((a, b) => ud(b.id) - ud(a.id)), pessoas: [...D.pessoas].sort((a, b) => up(b.id) - up(a.id) || a.nome.localeCompare(b.nome)) };
  })();
  // junta tudo: o que foi escolhido no toque vale mais que o texto, que vale mais que o histórico
  function ver() {
    const L = listas(), m = st.man, abast = st.tipo === "abastecer", tx = interpretar(abast ? "" : st.desc, { hoje, origens: L.origens, comValor: st.lerValor });
    let b = st.base || {}, veic = m.veiculoId ?? b.veiculoId ?? "", ab = null;
    if (abast) { // parte do último abastecimento do mesmo veículo
      const tem = v => D.veiculos.some(x => x.id === v) ? v : ""; veic = tem(m.veiculoId) || tem(ultimoAbast(D.lancamentos.filter(l => tem(l.veiculoId)), "", hoje)?.veiculoId) || D.veiculos[0]?.id || "";
      const u = ultimoAbast(D.lancamentos, veic, hoje) || ultimoAbast(D.lancamentos, "", hoje), meu = u?.veiculoId === veic, cat = L.cats.find(c => c.id === u?.categoriaId);
      ab = cat ? { categoriaId: cat.id, subgrupo: u.subgrupo || "" } : prever("combustível", L.hist, L.cats) || { categoriaId: L.cats.find(c => /transporte|carro|veiculo|moto/.test(plano(c.nome)))?.id || "", subgrupo: "" };
      b = meu ? { nome: semParcela(u.descricao), origem: origemDe(u), pessoaId: D.pessoas.some(p => p.id === u.pessoaId) ? u.pessoaId : "" } : {};
    }
    const pv = st.tipo === "transferencia" ? null : ab || st.base || prever(tx.descricao, L.hist, L.cats), ok = v => v && L.origens.some(o => o.v === v) ? v : "";
    const categoriaId = m.categoriaId ?? pv?.categoriaId ?? "", data = m.data || tx.data || st.pad.data || hoje;
    const origem = ok(m.origem) || ok(tx.origem) || ok(st.pad.origem) || ok(b.origem) || (pv?.exato && ok(pv.origem)) || ok(lembrada(st.tipo)) || L.origens[0].v;
    const destino = st.tipo === "transferencia" ? [m.destino, b.destino, ...L.destinos.map(c => c.id)].find(x => x && "c:" + x !== origem) || "" : "";
    const parcelas = m.parcelas ?? tx.parcelas ?? 2;
    return { tipo: real(), tx, ultComb: b.nome || "", valor: st.cent != null ? st.cent / 100 : tx.valor || b.valor || 0, descricao: abast ? m.comb || b.nome || "Gasolina" : st.base?.nome || (pv?.exato ? pv.nome : tx.descricao.charAt(0).toUpperCase() + tx.descricao.slice(1)), categoriaId, data, origem, destino,
      subgrupo: m.subgrupo ?? (pv && pv.categoriaId === categoriaId ? pv.subgrupo : "") ?? "", pessoaId: real() === "despesa" ? m.pessoaId ?? b.pessoaId ?? "" : "", veiculoId: real() === "despesa" ? veic : "",
      efetivada: m.efetivada ?? data <= hoje, repetir: st.tipo === "transferencia" ? "variavel" : m.repetir || (tx.parcelas ? "parcelada" : "variavel"), parcelas, parcelaAtual: m.parcelaAtual ?? 1, valorTipo: m.valorTipo || tx.valorTipo || "total", km: digitos(st.km), litros: st.litros, cheio: st.cheio, nota: st.nota };
  }
  const chip = (k, v, on, html, cls = "") => `<button type="button" class="lq-c ${on ? "on" : ""} ${cls}" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}">${html}</button>`;
  const ponto = cor => `<i style="background:${esc(cor || "#90a4ae")}"></i>`;
  const grupo = (id, rot, dentro, cls = "") => `<div class="lq-g ${cls}" id="lq-${id}"><span class="lq-r">${rot}</span><div class="lq-l">${dentro}</div></div>`;
  const $ = s => box.querySelector(s);
  function por(id, html) { // troca o conteúdo sem perder a posição da rolagem lateral
    const el = $("#lqs-" + id); if (!el || el._h === html) return; const x = el.querySelector(".lq-l")?.scrollLeft || 0; el.innerHTML = html; el._h = html; const l = el.querySelector(".lq-l"); if (!l) return;
    l.scrollLeft = x; const on = l.querySelector(".on"); // o escolhido sempre fica à vista
    if (on && (on.offsetLeft < l.scrollLeft + l.offsetLeft || on.offsetLeft + on.offsetWidth > l.scrollLeft + l.offsetLeft + l.clientWidth)) l.scrollLeft = on.offsetLeft - l.offsetLeft - 16; }

  function pintar() {
    const e = ver(), L = listas(), transf = st.tipo === "transferencia", abast = st.tipo === "abastecer", desp = real() === "despesa", f = $("form"); f.dataset.tipo = st.tipo; f.classList.toggle("lq-aberto", st.mais);
    f.querySelectorAll("[data-tipo-v]").forEach(b => { b.classList.toggle("on", b.dataset.tipoV === st.tipo); b.setAttribute("aria-pressed", b.dataset.tipoV === st.tipo); });
    const iv = $("#lqv"); if (toque || document.activeElement !== iv) iv.value = e.valor ? ctx.moneyIn(e.valor) : "";
    iv.style.width = [...(iv.value || "0,00")].reduce((n, c) => n + (c === "," || c === "." ? 0.5 : 1.02), 0.1) + "ch";
    // o que o texto fez, em uma linha
    const nx = Math.max(2, Math.floor(+e.parcelas) || 2), res = e.repetir === "parcelada" && e.valor ? `${nx}x de ${brl(e.valorTipo === "parcela" ? e.valor : e.valor / nx)}` : e.repetir === "fixa" ? "todo mês, por 12 meses" : "";
    $("#lq-res").textContent = res;
    // sugestões
    const q = chave(e.tx.descricao), sg = abast ? [] : (st.base ? L.hist.filter(x => x === st.base) : q ? L.hist.filter(x => x.chave !== q && (x.chave.startsWith(q) || x.chave.includes(" " + q))) : L.hist).slice(0, toque ? 10 : 8);
    por("sug", sg.length ? `<div class="lq-l">${sg.map(x => { const c = L.cats.find(y => y.id === x.categoriaId), ex = [D.pessoas.find(p => p.id === x.pessoaId)?.nome, D.veiculos.find(p => p.id === x.veiculoId)?.nome].filter(Boolean).join(" · ");
      return chip("sug", L.hist.indexOf(x), st.base === x, `${c ? c.icone : transf ? "⇄" : "↻"} ${esc(x.nome)}${ex ? ` <small>${esc(ex)}</small>` : ""}${x.valor ? ` <small>${brl(x.valor)}</small>` : ""}`, "lq-s"); }).join("")}</div>` : "");
    // abastecimento: veículo, litros e km
    const veiculos = abast ? [...D.veiculos].sort((x, y) => (ultimoAbast(D.lancamentos, y.id, hoje)?.data || "").localeCompare(ultimoAbast(D.lancamentos, x.id, hoje)?.data || "")) : [];
    por("avei", abast ? grupo("avei", "Qual veículo", veiculos.map(x => chip("veiculoId", x.id, x.id === e.veiculoId, `${ctx.icoVeic(x)} ${esc(x.nome)}`)).join("")) : "");
    const nAb = [["litros", "Litros", "0,00", "decimal", st.litros], ["km", "Km do painel", "0", "numeric", e.km ? Number(e.km).toLocaleString("pt-BR") : ""]];
    por("anum", !abast ? "" : `<div class="lq-dois">${nAb.map(([k, n, ph, im, v]) => toque ? `<button type="button" class="lq-num ${st.campo === k ? "on" : ""} ${v ? "" : "vz"}" data-k="campo" data-v="${k}"><small>${n}</small>${v || ph}</button>` : `<label>${n}<input data-c="${k}" inputmode="${im}" placeholder="${ph}" autocomplete="off"></label>`).join("")}</div>`);
    if (abast && !toque) box.querySelectorAll("#lqs-anum input").forEach(i => { if (i !== document.activeElement) i.value = st[i.dataset.c]; });
    if (abast) { const lt = ctx.parseMoney(st.litros), uk = ultimoKm(D.lancamentos, e.veiculoId), km = +e.km, n = v => v.toLocaleString("pt-BR"), rod = uk && km ? km - uk.km : 0, kmL = km && lt ? ctx.consumo(e) : 0;
      por("adic", `<p class="lq-dica ${uk && km && rod < 0 ? "neg" : ""}">${[lt && e.valor ? `${brl(e.valor / lt)} por litro` : "", !uk ? "" : !km ? `Último km: ${n(uk.km)}` : rod < 0 ? `Confira: o último km lançado foi ${n(uk.km)}` : `rodou ${n(rod)} km`, kmL ? `<b>${kmL.toFixed(1).replace(".", ",")} km/L</b>` : ""].filter(Boolean).join(" · ") || "Com litros e km, o app calcula o consumo."}</p>`);
      por("atan", grupo("atan", "Tanque", chip("cheio", "1", e.cheio, "Enchi o tanque") + chip("cheio", "0", !e.cheio, "Só uma parte")));
      por("acom", grupo("acom", "Combustível", [...new Set([e.ultComb, "Gasolina", "Etanol", "Diesel", "GNV"].filter(Boolean))].map(x => chip("comb", x, x === e.descricao, esc(x))).join("")));
    } else ["adic", "atan", "acom"].forEach(i => por(i, ""));
    f.querySelector(".lq-val").classList.toggle("on", abast && toque && st.campo === "valor");
    // categoria e subgrupo (no abastecimento vem pronta; aparece em "mais opções" ou se não deu para descobrir)
    if (transf || (abast && e.categoriaId && !st.mais)) { por("cat", ""); por("sub", ""); } else {
      const lim = toque ? 8 : 10, sel = L.cats.find(c => c.id === e.categoriaId); let cs = st.todas ? L.cats : L.cats.slice(0, lim); if (sel && !cs.includes(sel)) cs = [sel, ...cs];
      por("cat", grupo("cat", "Categoria", cs.map(c => chip("categoriaId", c.id, c.id === e.categoriaId, `${esc(c.icone)} ${esc(c.nome)}`)).join("") + (L.cats.length > lim ? chip("todas", "", false, st.todas ? "Menos" : "Todas…", "lq-t") : ""), st.todas ? "lq-quebra" : ""));
      const usados = usoRecente(D.lancamentos.filter(l => l.categoriaId === e.categoriaId), l => l.subgrupo, hoje), subs = sel ? [...sel.subs].sort((a, b) => usados(b) - usados(a)) : [], extra = e.subgrupo && !subs.includes(e.subgrupo) ? [e.subgrupo] : [];
      por("sub", subs.length || extra.length ? `<div class="lq-l lq-sub">${[...extra, ...subs].map(x => chip("subgrupo", x, x === e.subgrupo, esc(x))).join("")}</div>` : "");
    }
    por("orig", grupo("orig", { despesa: "Pagar com", receita: "Recebido em", transferencia: "Sai de" }[e.tipo], L.origens.map(o => chip("origem", o.v, o.v === e.origem, `${o.cartao ? "💳" : ponto(o.cor)} ${esc(o.nome)}`)).join("")));
    por("dest", transf ? grupo("dest", "Vai para", L.destinos.filter(c => "c:" + c.id !== e.origem).map(c => chip("destino", c.id, c.id === e.destino, `${ponto(c.cor)} ${esc(c.nome)}`)).join("") || '<span class="mut">Cadastre outra conta para transferir.</span>') : "");
    const on = maisDias(hoje, -1), outra = e.data !== hoje && e.data !== on, cartao = e.origem.startsWith("k:");
    por("data", grupo("data", "Quando", chip("data", hoje, e.data === hoje, "Hoje") + chip("data", on, e.data === on, "Ontem") + `<label class="lq-c lq-d ${outra ? "on" : ""}">📅 ${outra ? e.data.slice(8) + "/" + e.data.slice(5, 7) + (e.data.slice(0, 4) !== hoje.slice(0, 4) ? "/" + e.data.slice(2, 4) : "") : "Outro dia"}<input type="date" id="lqd" value="${e.data}" aria-label="Escolher a data"></label>`
      + (cartao ? "" : chip("efetivada", e.efetivada ? "0" : "1", e.efetivada, { despesa: e.efetivada ? "✓ Já paga" : "A pagar", receita: e.efetivada ? "✓ Já recebida" : "A receber", transferencia: e.efetivada ? "✓ Já feita" : "Agendada" }[e.tipo], "lq-p"))));
    por("pes", desp && L.pessoas.length ? grupo("pes", "Gasto de quem", chip("pessoaId", "", !e.pessoaId, "Eu") + L.pessoas.map(p => chip("pessoaId", p.id, p.id === e.pessoaId, `${p.grupo === "empresas" ? "🏢" : ponto(p.cor)} ${esc(p.nome)}`)).join("")) : "");
    // veículo aparece sozinho quando o gasto parece ser de carro
    const temV = st.tipo === "despesa" && D.veiculos.length > 0, vis = temV && (st.mais || e.veiculoId || CARRO.test(plano([e.descricao, e.subgrupo, L.cats.find(c => c.id === e.categoriaId)?.nome].join(" "))));
    por("vei", vis ? grupo("vei", "Veículo", D.veiculos.map(x => chip("veiculoId", x.id, x.id === e.veiculoId, `${ctx.icoVeic(x)} ${esc(x.nome)}`)).join("")) + (e.veiculoId ? `<div class="lq-dois"><label>Km atual<input data-c="km" inputmode="numeric" placeholder="opcional" value="${esc(st.km)}" autocomplete="off"></label><label>Litros<input data-c="litros" inputmode="decimal" placeholder="opcional" value="${esc(st.litros)}" autocomplete="off"></label></div><label class="lq-ck"><input type="checkbox" data-c="cheio" ${st.cheio ? "checked" : ""}> Completei o tanque</label>` : "") : "");
    const qtd = [st.nota && "nota anexada", e.repetir !== "variavel" && (e.repetir === "parcelada" ? "parcelado" : "todo mês")].filter(Boolean).join(" · ");
    por("bmais", transf ? "" : `<button type="button" class="lq-mais" data-k="mais" aria-expanded="${st.mais}">${st.mais ? "Menos opções ▴" : `${abast ? "Categoria, parcelar, nota fiscal" : desp ? "Parcelar, repetir, nota fiscal" : "Parcelar ou repetir"} ▾`}${qtd ? `<b>${qtd}</b>` : ""}</button>`);
    por("mais", !st.mais || transf ? "" : grupo("rep", "Repetição", [["variavel", "Não repete"], ["parcelada", "Parcelado"], ["fixa", "Todo mês"]].map(([k, n]) => chip("repetir", k, e.repetir === k, n)).join(""))
      + (e.repetir === "parcelada" ? grupo("npar", "Em quantas vezes", [2, 3, 4, 5, 6, 8, 10, 12].map(n => chip("parcelas", n, +e.parcelas === n, n + "x")).join("")) + `<div class="lq-dois"><label>Outro número de vezes<input data-c="parcelas" data-m inputmode="numeric" value="${esc(e.parcelas)}" autocomplete="off"></label><label>Esta é a parcela nº<input data-c="parcelaAtual" data-m inputmode="numeric" value="${esc(e.parcelaAtual)}" autocomplete="off"></label></div>`
        + grupo("vt", "O valor informado é", chip("valorTipo", "total", e.valorTipo === "total", "o total da compra") + chip("valorTipo", "parcela", e.valorTipo === "parcela", "de cada parcela")) : "")
      + `<div class="lq-dois"><label>Outro subgrupo<input data-c="subgrupo" data-m value="${esc(e.subgrupo)}" placeholder="opcional" autocomplete="off"></label></div>`
      + (desp ? `<div class="lq-nota">${st.nota ? `<img src="${st.nota}" data-k="verNota" alt="Nota fiscal"><button type="button" class="btn ghost" data-k="tiraNota">Remover nota</button>` : ""}<label class="btn ghost">📷 ${st.nota ? "Trocar foto" : "Foto da nota fiscal"}<input type="file" accept="image/*" capture="environment" id="lqf"></label></div>` : ""));
  }
  const erro = m => { $("#lq-err").textContent = m; };
  const focoValor = () => { const i = $("#lqv"); if (toque) { document.activeElement?.blur?.(); } else i.focus(); };
  function fechar() { window.visualViewport?.removeEventListener("resize", ajustar); window.visualViewport?.removeEventListener("scroll", ajustar); box.innerHTML = ""; }
  // no celular a tela acompanha o espaço que sobra acima do teclado do aparelho
  function ajustar() { const o = $(".lqo"), v = window.visualViewport; if (!o || !v) return; o.style.top = v.offsetTop + "px"; o.style.height = v.height + "px"; }

  function salvar(outro) {
    const e = ver(), L = listas();
    if (e.valor <= 0) { erro("Digite o valor."); st.campo = "valor"; pintar(); focoValor(); return; }
    if (e.tipo !== "transferencia" && !e.categoriaId && L.cats.length) { erro("Escolha a categoria."); $("#lq-cat")?.scrollIntoView({ block: "nearest" }); return; }
    if (e.tipo === "transferencia" && !e.destino) { erro("Escolha a conta de destino."); return; }
    const antes = st, r = ctx.salvar({ ...e, valor: ctx.moneyIn(e.valor) }, () => { if (!box.innerHTML.trim()) abrirLancar(ctx, pre, antes); });
    if (r !== true) { erro(r); return; }
    lembrar(st.tipo, e.origem);
    if (!outro) return fechar();
    // mantém o que costuma se repetir (tipo, dia e, por ser a última usada, a conta) e limpa o resto
    for (const k in cacheT) delete cacheT[k];
    st = novoSt(st.tipo, quem, { data: e.data, origem: pre.origem });
    $("#lqt").value = ""; $("#lqv").value = ""; erro(""); $(".lq-corpo").scrollTop = 0; focoValor(); pintar();
  }

  const semAviso = () => document.querySelectorAll(".toast:has(button)").forEach(x => x.remove());
  semAviso();
  box.innerHTML = `<div class="ov lqo"><form class="modal lq ${toque ? "lq-toque" : ""}" role="dialog" aria-label="Novo lançamento" novalidate>
    <div class="lq-top"><div class="lq-seg">${TIPOS.filter(([k]) => k !== "abastecer" || D.veiculos.length).map(([k, n, c]) => `<button type="button" data-tipo-v="${k}" aria-label="${n.replace("⛽ ", "")}">${c ? `<span class="lq-lg">${n}</span><span class="lq-cu">${c}</span>` : n.replace("⛽ ", '<span class="lq-lg">⛽ </span>')}</button>`).join("")}</div><button type="button" class="lq-x" data-k="fechar" aria-label="Fechar">✕</button></div>
    <div class="lq-val"><label><span>R$</span><input id="lqv" aria-label="Valor" placeholder="0,00" autocomplete="off" ${toque ? 'readonly inputmode="none"' : 'inputmode="decimal"'}></label><small id="lq-res"></small></div>
    <div class="lq-corpo"><input id="lqt" class="lq-desc" aria-label="Descrição" placeholder="${toque ? "O que foi? Ex.: almoço 38 ontem" : "O que foi? Ex.: almoço 38 ontem, tênis 300 em 3x"}" autocomplete="off" enterkeyhint="done" value="${esc(st.desc)}">
      ${["avei", "anum", "adic", "atan", "acom", "sug", "cat", "sub", "orig", "dest", "data", "pes", "vei", "bmais", "mais"].map(i => `<div class="lq-sec" id="lqs-${i}"></div>`).join("")}</div>
    <div class="lq-err" id="lq-err" role="alert"></div>
    ${toque ? `<div class="lq-tec">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "⌫"].map(t => `<button type="button" data-t="${t}" ${t === "⌫" ? 'aria-label="Apagar"' : ""}>${t}</button>`).join("")}</div>` : ""}
    <div class="lq-pe"><button type="button" class="btn ghost" data-k="outro" ${toque ? "" : 'title="Ctrl + Enter"'}>Salvar e lançar outro</button><button class="btn">Salvar</button></div></form></div>`;
  const form = $("form");
  form.onsubmit = e => { e.preventDefault(); if (toque && document.activeElement?.id === "lqt") return document.activeElement.blur(); salvar(false); };
  form.onkeydown = e => { if (e.key === "Escape") { e.stopPropagation(); fechar(); } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); salvar(true); } };
  form.oninput = e => {
    const t = e.target; erro("");
    if (t.id === "lqv") { const v = ctx.parseMoney(t.value); if (!ver().tx.valor) st.lerValor = !v; st.cent = v ? Math.round(v * 100) : null; return pintar(); }
    if (t.id === "lqt") { st.desc = t.value; if (st.base && !chave(st.desc).startsWith(st.base.chave)) st.base = null; return pintar(); }
    if (t.dataset.c) { const v = t.type === "checkbox" ? t.checked : t.value; if (t.hasAttribute("data-m")) st.man[t.dataset.c] = v; else st[t.dataset.c] = v; if (st.tipo === "abastecer" && !t.hasAttribute("data-m")) pintar(); }
  };
  form.onchange = async e => {
    const t = e.target;
    if (t.id === "lqd") { if (t.value) { st.man.data = t.value; pintar(); } return; }
    if (t.id === "lqf" && t.files[0]) { try { toast("Processando a foto…"); st.nota = await ctx.fotoNota(t.files[0]); if (form.isConnected) pintar(); } catch (er) { toast(er.message); } return; }
    if (t.hasAttribute("data-m")) pintar();
  };
  form.onclick = e => {
    const tc = e.target.closest("[data-t]");
    if (tc) { const k = tc.dataset.t, ev = ver(); erro(""); semAviso();
      if (st.tipo === "abastecer" && st.campo === "km") { const n = k === "⌫" ? ev.km.slice(0, -1) : (ev.km + k).replace(/^0+/, ""); if (n.length <= 7) st.km = n; return pintar(); }
      if (st.tipo === "abastecer" && st.campo === "litros") { const c = Math.round(ctx.parseMoney(st.litros) * 100), n = k === "⌫" ? Math.floor(c / 10) : c * 10 ** k.length + +k; if (n <= 99999) st.litros = n ? ctx.moneyIn(n / 100) : ""; return pintar(); }
      if (st.cent == null && !ev.tx.valor) st.lerValor = false;
      const at = k === "⌫" ? Math.round(ev.valor * 100) : st.cent || 0, n = k === "⌫" ? Math.floor(at / 10) : at * 10 ** k.length + +k; if (n <= 9999999999) st.cent = n || (k === "⌫" ? 0 : null); return pintar(); }
    const tp = e.target.closest("[data-tipo-v]"); if (tp) { if (tp.dataset.tipoV === st.tipo) return; st.tipo = tp.dataset.tipoV; st.base = null; st.todas = false; st.campo = "valor"; delete st.man.categoriaId; delete st.man.subgrupo; delete st.man.destino; delete st.man.efetivada; erro(""); return pintar(); }
    if (e.target.id === "lqd") { try { e.target.showPicker(); } catch (er) {} return; }
    if (toque && e.target.closest(".lq-val")) { document.activeElement?.blur?.(); st.campo = "valor"; return pintar(); }
    const b = e.target.closest("[data-k]"); if (!b) return; const { k, v } = b.dataset; erro("");
    if (k === "fechar") return fechar();
    if (k === "outro") return salvar(true);
    if (k === "mais") { st.mais = !st.mais; pintar(); if (st.mais) $("#lqs-bmais").scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    if (k === "todas") { st.todas = !st.todas; return pintar(); }
    if (k === "verNota") return ctx.verNota(st.nota);
    if (k === "tiraNota") { st.nota = ""; return pintar(); }
    if (k === "sug") { const x = listas().hist[+v]; if (st.base === x) { st.base = null; st.desc = ""; } else { st.base = x; st.desc = x.nome; delete st.man.categoriaId; delete st.man.subgrupo; } $("#lqt").value = st.desc; return pintar(); }
    if (k === "categoriaId") { st.man.categoriaId = v; delete st.man.subgrupo; st.todas = false; }
    else if (k === "subgrupo") st.man.subgrupo = ver().subgrupo === v ? "" : v;
    else if (k === "veiculoId") { if (st.tipo === "abastecer") { st.man.veiculoId = v; for (const x of ["comb", "categoriaId", "subgrupo", "pessoaId"]) if (x !== "pessoaId" || !pre.pessoaId) delete st.man[x]; } else st.man.veiculoId = ver().veiculoId === v ? "" : v; }
    else if (k === "cheio") st.cheio = v === "1";
    else if (k === "campo") st.campo = v;
    else if (k === "efetivada") st.man.efetivada = v === "1";
    else st.man[k] = v;
    pintar();
  };
  // tocar fora só fecha se nada foi preenchido, para não perder o que já foi digitado
  $(".lqo").onclick = e => { if (e.target.classList.contains("lqo") && !st.desc && st.cent == null && !st.nota && !st.km && !st.litros) fechar(); };
  if (toque) { window.visualViewport?.addEventListener("resize", ajustar); window.visualViewport?.addEventListener("scroll", ajustar); ajustar(); }
  pintar(); if (!toque) $("#lqv").focus();
}
