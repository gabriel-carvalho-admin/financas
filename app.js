import { iniciarFlutuantes, sincronizarNotas } from "./flutuante.js";
import { abrirLancar, ordemVeiculos, carimboPlano } from "./lancar.js";
// Meu Financeiro — app de finanças pessoais (Firebase Auth + Firestore)
const firebaseConfig = {
  apiKey: "AIzaSyBmFTUgIvcMGA9A4B5Py6Rw3SIO7F9E2w0",
  authDomain: "financas-gabriel-carvalho.firebaseapp.com",
  projectId: "financas-gabriel-carvalho",
  storageBucket: "financas-gabriel-carvalho.firebasestorage.app",
  messagingSenderId: "986463923028",
  appId: "1:986463923028:web:741ca828cfba9bba4bf6c1"
};
const FB = "https://www.gstatic.com/firebasejs/10.14.1/";
const COLS = ["contas", "cartoes", "categorias", "lancamentos", "orcamentos", "pessoas", "fixas", "projetos", "movProjeto", "energia", "energiaDia", "config", "objetivos", "veiculos", "meusProjetos", "boletos"];
const MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

/* ---------- utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r2 = n => Math.round(n * 100) / 100;
const brl = v => { if (S.priv) return "R$ ••••"; v = Math.abs(v) < 0.005 ? 0 : v; return (v < 0 ? "-" : "") + "R$ " + Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
const parseMoney = s => { s = String(s ?? "").trim().replace(/[R$\s]/g, ""); if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); const n = parseFloat(s); return isFinite(n) ? r2(n) : 0; };
const moneyIn = n => n ? n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }) : "";
const pad = n => String(n).padStart(2, "0");
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const ymOf = d => d.slice(0, 7);
const mesesEntre = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5)) - Number(a.slice(5));
const addMes = (ym, n) => { let [y, m] = ym.split("-").map(Number); m += n - 1; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return `${y}-${pad(m + 1)}`; };
const ultimoDia = ym => { const [y, m] = ym.split("-").map(Number); return new Date(y, m, 0).getDate(); };
const dataNoMes = (ym, dia) => `${ym}-${pad(Math.min(dia, ultimoDia(ym)))}`;
const addMesData = (data, n) => dataNoMes(addMes(ymOf(data), n), Number(data.slice(8)));
const dataBR = d => d.split("-").reverse().join("/");
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const cls = v => (v < -0.005 ? "neg" : v > 0.005 ? "pos" : "");

const I = {
  inicio: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  lancamentos: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  contas: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  cartoes: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
  veiculos: '<path d="M5 16V11l1.800-4.500A2 2 0 0 1 8.700 5h6.600a2 2 0 0 1 1.900 1.500L19 11v5M3.500 16h17M5 16v2.500M19 16v2.500"/><circle cx="7.500" cy="13.500" r=".8"/><circle cx="16.500" cy="13.500" r=".8"/>',
  pessoas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.900 1.900 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18.500 14.800c1.700.800 2.700 2.500 3 5.200"/>',
  orcamentos: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  relatorios: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9h9"/>',
  categorias: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  energia: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  meusprojetos: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  dilcar: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.4l6-.8z"/>',
  objetivos: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
  projecao: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  olho: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  mais: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24">${I[n]}</svg>`;
const LOGO = '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="none" stroke="#3b7ddd" stroke-width="6"/><path d="M16 5a11 11 0 0 1 9.5 16.5" fill="none" stroke="#2e9e5b" stroke-width="6" stroke-linecap="round"/></svg>';
const NAV = [["inicio", "Início"], ["lancamentos", "Lançamentos"], ["contas", "Contas"], ["cartoes", "Cartões"], ["pessoas", "Pessoas"], ["veiculos", "Veículos"], ["orcamentos", "Orçamentos"], ["objetivos", "Objetivos"], ["relatorios", "Relatórios"], ["projecao", "Projeção de saldo"], ["calendario", "Calendário"], ["categorias", "Categorias"], ["energia", "Energia"], ["dilcar", "Dilcar Eventos"], ["meusprojetos", "Meus projetos"], ["config", "Ajustes"]];
const MENU = [["", ["inicio", "contas", "lancamentos", "cartoes", "pessoas", "veiculos"]], ["Planejar", ["orcamentos", "objetivos"]], ["Analisar", ["relatorios", "projecao", "calendario", "categorias"]], ["Outros", ["energia", "dilcar", "meusprojetos"]], ["", ["config"]]];
const EMOJIS = ["🍽️","🛒","🏠","🚗","⛽","💊","🎓","🎮","👨‍👩‍👧","👕","✈️","📱","💡","🐶","🎁","💼","💰","🛍️","📅","🏋️","☕","🧾","📦","➕"];
const GRUPOS_EV = ["Buffet", "Bebidas", "Decoração", "Equipe", "Som e luz", "Locação", "Transporte", "Outros"];
const PALETA = ["#4a9be0", "#f5b335", "#e0564a", "#7e57c2", "#2f8f83", "#f29a38", "#3f51b5", "#26a69a", "#e57373", "#78909c"];
const GRUPOS = [["familia", "Família"], ["parentes", "Parentes"], ["amigos", "Amigos"], ["empresas", "Empresas"]];
let grupoNovo = "familia", tipoNovo = "despesa";
const grupoDe = p => GRUPOS.some(([k]) => k === p.grupo) ? p.grupo : "familia";
const CATS_PADRAO = [
  ["Alimentação","🍽️","#f5b335","despesa"],["Mercado","🛒","#f29a38","despesa"],["Moradia","🏠","#7e57c2","despesa"],["Carro","🚗","#e0564a","despesa"],
  ["Contas fixas","📅","#4a9be0","despesa"],["Saúde","💊","#e57373","despesa"],["Educação","🎓","#2f8f83","despesa"],["Lazer","🎮","#3f51b5","despesa"],
  ["Família","👨‍👩‍👧","#26a69a","despesa"],["Outros","📦","#78909c","despesa"],
  ["Salário","💼","#43a047","receita"],["Vendas","🛍️","#26a69a","receita"],["Outras receitas","➕","#66bb6a","receita"]
];

/* ---------- estado ---------- */
const S = { dvRef: hoje(), dv: "todos", priv: false, menu: false, per: "mes", ref: hoje(), cartao: null, proj: null, user: null, demo: false, mes: ymOf(hoje()), view: "inicio", filtro: "todos", ordem: (() => { try { return localStorage.getItem("mf-ord-lanc") === "data" ? "data" : "alteracao"; } catch (e) { return "alteracao"; } })(), busca: "", aba: "despesa", carregado: false,
  data: { ...Object.fromEntries(COLS.map(c => [c, []])), energiaH: [] } };
let store = null, fb = null, pend = false;
const render = () => { if (pend) return; pend = true; const go = () => { pend = false; draw(); }; document.hidden ? setTimeout(go, 0) : requestAnimationFrame(go); };
const by = (col, id) => S.data[col].find(x => x.id === id);
const contasOrd = () => [...S.data.contas].sort((a, b) => (a.ordem ?? 1e9) - (b.ordem ?? 1e9) || a.nome.localeCompare(b.nome));
const cat = id => id === "__emp" ? { nome: "Empréstimos", icone: "🤝", cor: "#5b6ee0" } : by("categorias", id) || { nome: "Sem categoria", icone: "📦", cor: "#90a4ae" };
const toast = m => { const t = document.createElement("div"); t.className = "toast"; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2600); };
try { S.priv = localStorage.getItem("mf-priv") === "1"; S.pjEst = localStorage.getItem("mf-pjest") !== "0"; const dv = localStorage.getItem("mf-dv"); if (["todos", "dia", "mes", "ano"].includes(dv)) S.dv = dv; } catch (e) {}
try { const p = localStorage.getItem("mf-per"); if (["dia", "semana", "mes", "ano"].includes(p)) S.per = p; } catch (e) {}
try { if (localStorage.getItem("mf-dark") === "1") document.documentElement.classList.add("dark"); } catch (e) {}

/* ---------- armazenamento ---------- */
// data e hora da última alteração de cada lançamento
const carimbo = (col, o) => col === "lancamentos" ? { ...o, alteradoEm: new Date().toISOString() } : o;
function demoStore() {
  const D = S.data;
  return {
    async add(col, o) { const id = uid(); D[col].push({ ...carimbo(col, o), id }); render(); return id; },
    async addMany(col, arr) { arr.forEach(o => D[col].push({ ...carimbo(col, o), id: uid() })); render(); },
    async set(col, id, o) { const i = D[col].findIndex(x => x.id === id); o = carimbo(col, o); if (i >= 0) D[col][i] = { ...o, id }; else D[col].push({ ...o, id }); render(); },
    async del(col, ids) { ids = [].concat(ids); D[col] = D[col].filter(x => !ids.includes(x.id)); render(); }
  };
}
function fireStore(u) {
  const { db, F } = fb, base = col => F.collection(db, "users", u.uid, col);
  const limpo = o => { const c = { ...o }; delete c.id; return c; };
  const prontos = new Set();
  COLS.forEach(col => F.onSnapshot(base(col), snap => {
    S.data[col] = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    prontos.add(col); if (prontos.size >= COLS.length) S.carregado = true;
    render();
  }, e => toast("Erro ao ler dados: " + e.code)));
  F.onSnapshot(F.query(base("energiaHist"), F.orderBy("t", "desc"), F.limit(72)), snap => { S.data.energiaH = snap.docs.map(d => ({ ...d.data(), id: d.id })); render(); }, () => {});
  const lote = async (col, arr, fn) => { for (let i = 0; i < arr.length; i += 400) { const b = F.writeBatch(db); arr.slice(i, i + 400).forEach(x => fn(b, x)); await b.commit(); } };
  return {
    add: (col, o) => F.addDoc(base(col), limpo(carimbo(col, o))).then(r => r.id),
    addMany: (col, arr) => lote(col, arr, (b, o) => b.set(F.doc(base(col)), limpo(carimbo(col, o)))),
    set: (col, id, o) => F.setDoc(F.doc(base(col), id), limpo(carimbo(col, o))),
    del: (col, ids) => lote(col, [].concat(ids), (b, id) => b.delete(F.doc(base(col), id)))
  };
}
async function semearPadrao() {
  await store.addMany("categorias", CATS_PADRAO.map(([nome, icone, cor, tipo]) => ({ nome, icone, cor, tipo })));
  await store.add("contas", { nome: "Carteira", saldoInicial: 0, cor: "#607d8b" });
}
function semearDemo() {
  const D = S.data, m = S.mes, ant = addMes(m, -1), id = () => uid();
  D.categorias = CATS_PADRAO.map(([nome, icone, cor, tipo]) => ({ id: id(), nome, icone, cor, tipo }));
  const c = n => D.categorias.find(x => x.nome === n).id;
  D.contas = [{ id: "a", nome: "Carteira", saldoInicial: 150, cor: "#607d8b" }, { id: "b", nome: "Conta corrente", saldoInicial: 290, cor: "#7e57c2" }, { id: "p", nome: "Poupança", saldoInicial: 5000, cor: "#f29a38" }];
  D.cartoes = [{ id: "k", nome: "Cartão roxo", bandeira: "Mastercard", limite: 6000, fechamento: 10, vencimento: 17, contaId: "b", cor: "#7e22ce", pagas: {} }];
  const L = (tipo, descricao, valor, dia, categoria, extra = {}) => ({ id: id(), tipo, descricao, valor, data: dataNoMes(m, dia), categoriaId: categoria ? c(categoria) : "", contaId: "b", efetivada: true, recorrencia: "variavel", ...extra });
  D.lancamentos = [
    L("receita", "Salário", 4200, 5, "Salário", { recorrencia: "fixa" }),
    L("receita", "Venda avulsa", 380, 9, "Vendas", { contaId: "a" }),
    L("despesa", "Aluguel", 1200, 6, "Moradia", { recorrencia: "fixa" }),
    L("despesa", "Internet", 99.9, 8, "Contas fixas", { recorrencia: "fixa" }),
    L("despesa", "Supermercado", 412.35, 7, "Mercado", { contaId: "", cartaoId: "k" }),
    L("despesa", "Combustível", 220, 4, "Carro", { contaId: "", cartaoId: "k" }),
    L("despesa", "Notebook 2/6", 350, 3, "Educação", { contaId: "", cartaoId: "k", recorrencia: "parcelada", parcela: 2, parcelas: 6 }),
    L("despesa", "Almoço", 38, 11, "Alimentação", { contaId: "a" }),
    L("despesa", "Cinema", 64, 12, "Lazer"),
    L("despesa", "Farmácia", 87.4, 20, "Saúde", { efetivada: false }),
    L("despesa", "Energia", 185, 22, "Contas fixas", { efetivada: false, recorrencia: "fixa" }),
    L("transferencia", "Guardar na poupança", 500, 6, "", { contaDestinoId: "p" }),
    { ...L("receita", "Salário", 4200, 5, "Salário", { recorrencia: "fixa" }), data: dataNoMes(ant, 5) },
    { ...L("despesa", "Aluguel", 1200, 6, "Moradia", { recorrencia: "fixa" }), data: dataNoMes(ant, 6) },
    { ...L("despesa", "Supermercado", 890, 14, "Mercado"), data: dataNoMes(ant, 14) },
    { id: id(), tipo: "despesa", descricao: "Restaurante", valor: 142, data: dataNoMes(ant, 25), categoriaId: c("Alimentação"), contaId: "", cartaoId: "k", efetivada: true, recorrencia: "variavel" }
  ];
  D.pessoas = [{ id: "e1", nome: "Empresa Exemplo Ltda", cor: "#5b6ee0", grupo: "empresas" }, { id: "m", nome: "Mãe", cor: "#e0564a", grupo: "familia" }, { id: "i", nome: "Irmão", cor: "#2f8f83", grupo: "familia" }, { id: "t", nome: "Tia", cor: "#7e57c2", grupo: "parentes" }, { id: "x", nome: "Amigo", cor: "#f29a38", grupo: "amigos" }];
  D.lancamentos.filter(l => ["Farmácia", "Supermercado"].includes(l.descricao)).forEach(l => l.pessoaId = "m");
  D.lancamentos.filter(l => ["Notebook 2/6", "Cinema"].includes(l.descricao)).forEach(l => l.pessoaId = "i");
  D.lancamentos.forEach(l => { const sg = { Combustível: "Gasolina", Supermercado: "Compras do mês", Almoço: "Restaurante", Farmácia: "Remédios", Internet: "Internet", Energia: "Luz" }[l.descricao]; if (sg) l.subgrupo = sg; });
  D.fixas = [{ id: "fa", nome: "Água", dia: 10, categoriaId: c("Contas fixas"), contaId: "b" }, { id: "fl", nome: "Luz", dia: 22, categoriaId: c("Contas fixas"), contaId: "b" }, { id: "fi", nome: "Internet", dia: 8, categoriaId: c("Contas fixas"), contaId: "b" }];
  D.lancamentos.filter(l => ymOf(l.data) === m).forEach(l => { const f = { Energia: "fl", Internet: "fi" }[l.descricao]; if (f) Object.assign(l, { fixaId: f, mesRef: m, vencimento: l.data, descricao: f === "fl" ? "Luz" : l.descricao }); });
  D.meusProjetos = [{ id: "mp1", nome: "Meu Financeiro", descricao: "App de finanças pessoais", cor: "#6366f1", links: [{ rotulo: "Abrir app", url: "https://gabriel-carvalho-admin.github.io/financas/" }, { rotulo: "Código no GitHub", url: "https://github.com/gabriel-carvalho-admin/financas" }] }, { id: "mp2", nome: "Dilcar Eventos", descricao: "Sistema de gestão de eventos", cor: "#2e9e5b", links: [{ rotulo: "Site", url: "https://example.com" }] }];
  D.projetos = [{ id: "p1", nome: "Casamento Ana e João", cliente: "Ana Souza", data: dataNoMes(addMes(m, 1), 12), valor: 18000, status: "andamento", cor: "#7e57c2" }, { id: "p2", nome: "Aniversário 15 anos", cliente: "Família Lima", data: dataNoMes(ant, 20), valor: 9000, status: "concluido", cor: "#f29a38" }];
  const M = (projetoId, tipo, descricao, valor, data, grupo = "", subgrupo = "") => ({ id: id(), projetoId, tipo, descricao, valor, data, grupo, subgrupo });
  D.movProjeto = [M("p1", "recebimento", "Sinal (30%)", 5400, dataNoMes(ant, 10)), M("p1", "recebimento", "2ª parcela", 6000, dataNoMes(m, 5)),
    M("p1", "gasto", "Carnes", 2100, dataNoMes(m, 8), "Buffet", "Carnes"), M("p1", "gasto", "Bebidas", 1350, dataNoMes(m, 9), "Bebidas", "Refrigerante e água"), M("p1", "gasto", "Flores", 1800, dataNoMes(m, 3), "Decoração", "Flores"),
    M("p1", "gasto", "Toalhas e sousplat", 650, dataNoMes(ant, 28), "Decoração", "Locação de peças"), M("p1", "gasto", "Garçons", 1200, dataNoMes(m, 11), "Equipe", "Garçons"), M("p1", "gasto", "Sobremesas", 900, dataNoMes(m, 10), "Buffet", "Doces"),
    M("p2", "recebimento", "Pagamento integral", 9000, dataNoMes(ant, 15)), M("p2", "gasto", "Buffet completo", 4200, dataNoMes(ant, 18), "Buffet", "Salgados"), M("p2", "gasto", "DJ", 1500, dataNoMes(ant, 20), "Som e luz", "DJ")];
  D.energia = [{ id: "e0", data: dataNoMes(addMes(m, -3), 14), gerAcum: 70000, medAcum: 34000 },
    { id: "e1", data: dataNoMes(addMes(m, -2), 12), consumido: 310, injetado: 420, gerAcum: 70780, solData: dataNoMes(addMes(m, -2), 14), medAcum: 34668, medData: dataNoMes(addMes(m, -2), 14) },
    { id: "e2", data: dataNoMes(addMes(m, -1), 12), consumido: 355, injetado: 380, gerAcum: 71515, medAcum: 35380 },
    { id: "e3", data: dataNoMes(m, 9), consumido: 402, injetado: 301 }, { id: "e4", data: dataNoMes(m, 13), gerAcum: 72260, medAcum: 36230 }].map(e => ({ mes: ymOf(e.data), creditoFatura: "", valor: 0, ...e }));
  D.config = [{ id: "energia", creditoInicial: 150 }];
  D.objetivos = [{ id: "o1", nome: "Reserva de emergência", alvo: 10000, guardado: 3500, prazo: dataNoMes(addMes(m, 10), 30), cor: "#2f8f83" }, { id: "o2", nome: "Viagem", alvo: 4000, guardado: 4000, prazo: "", cor: "#f29a38" }];
  D.orcamentos = [{ id: id(), categoriaId: c("Mercado"), valor: 900 }, { id: id(), categoriaId: c("Alimentação"), valor: 300 }, { id: id(), categoriaId: c("Lazer"), valor: 200 }];
}

/* ---------- cálculos ---------- */
// A fatura leva o nome do mês do vencimento. Se o cartão vence antes do dia de fechamento (ex.: fecha dia 30, vence dia 6), ela fecha no mês anterior.
const fechaAntes = c => (c?.vencimento || 10) <= (c?.fechamento || 31);
const fechData = (c, ym) => dataNoMes(fechaAntes(c) ? addMes(ym, -1) : ym, c.fechamento || 31);
const fatMes = l => { if (l.faturaRef) return l.faturaRef; const c = by("cartoes", l.cartaoId), base = Number(l.data.slice(8)) > (c?.fechamento || 31) ? addMes(ymOf(l.data), 1) : ymOf(l.data); return fechaAntes(c) ? addMes(base, 1) : base; };
const fatItens = (cid, ym) => S.data.lancamentos.filter(l => l.cartaoId === cid && fatMes(l) === ym);
const fatTotal = (cid, ym) => r2(fatItens(cid, ym).reduce((s, l) => s + l.valor, 0));
// quanto ainda falta pagar da fatura: compras que entraram depois do pagamento continuam devidas
const faltaPagar = (c, ym) => r2(fatTotal(c.id, ym) - (c.pagas?.[ym]?.valor || 0));
const emAberto = c => r2([...new Set(S.data.lancamentos.filter(l => l.cartaoId === c.id).map(fatMes))].reduce((s, ym) => s + Math.max(0, faltaPagar(c, ym)), 0));
// em aberto dividido: fatura do mês em tela, faturas anteriores ainda devidas e próximas (parcelas futuras)
function abertoPartes(c, ym = S.mes) {
  const mes = [...new Set(S.data.lancamentos.filter(l => l.cartaoId === c.id).map(fatMes))], f = m => Math.max(0, faltaPagar(c, m));
  const atual = r2(f(ym)), antes = r2(mes.filter(m => m < ym).reduce((t, m) => t + f(m), 0)), depois = r2(mes.filter(m => m > ym).reduce((t, m) => t + f(m), 0));
  return { atual, antes, depois };
}
const abertoTxt = (c, ym = S.mes) => { const p = abertoPartes(c, ym), n = MESES[Number(ym.slice(5)) - 1].toLowerCase();
  return `Fatura de ${n} ${brl(p.atual)}${p.antes > 0.005 ? ` · anteriores ${brl(p.antes)}` : ""} · próximas faturas ${brl(p.depois)}`; };
function movimentos(contaId) {
  const out = [];
  for (const l of S.data.lancamentos) {
    if (l.cartaoId) continue;
    if (l.tipo === "receita" && l.contaId === contaId) out.push({ d: l.data, v: l.valor, ok: l.efetivada, t: "r" });
    else if (l.tipo === "despesa" && l.contaId === contaId) out.push({ d: l.data, v: -l.valor, ok: l.efetivada, t: "d" });
    else if (l.tipo === "transferencia") {
      if (l.contaId === contaId) out.push({ d: l.data, v: -l.valor, ok: l.efetivada, t: "td" });
      if (l.contaDestinoId === contaId) out.push({ d: l.data, v: l.valor, ok: l.efetivada, t: "tc" });
    }
  }
  for (const c of S.data.cartoes) {
    for (const [ym, p] of Object.entries(c.pagas || {})) if (p.contaId === contaId) out.push({ d: p.data, v: -p.valor, ok: true, t: "d", f: 1 });
    if (c.contaId === contaId) {
      const meses = new Set(S.data.lancamentos.filter(l => l.cartaoId === c.id).map(fatMes));
      for (const ym of meses) { const f = faltaPagar(c, ym); if (f > 0.005) out.push({ d: dataNoMes(ym, c.vencimento || 10), v: -f, ok: false, t: "d", f: 1 }); }
    }
  }
  return out;
}
function resumoConta(c, ym, ini0 = `${ym}-01`, fim = `${ym}-31`) {
  const mv = movimentos(c.id);
  const soma = f => r2(mv.filter(f).reduce((s, x) => s + x.v, 0));
  const noMes = x => x.d >= ini0 && x.d <= fim;
  // o fechamento do mês vira o saldo inicial do mês seguinte (âncora: o valor informado em cada conta)
  const ancora = lim => { let a = null; for (const f of S.data.config) if (String(f.id).startsWith("fech-") && f.contas?.[c.id]) { const fd = `${f.mes}-${pad(ultimoDia(f.mes))}`; if (fd < lim && (!a || fd > a.fd)) a = { fd, real: f.contas[c.id].real }; } return a; };
  const a0 = ancora(ini0), a1 = a0;
  const inicial = a0 ? r2(a0.real + soma(x => x.ok && x.d > a0.fd && x.d < ini0)) : r2((c.saldoInicial || 0) + soma(x => x.ok && x.d < ini0));
  const rec = soma(x => x.ok && noMes(x) && x.t === "r"), des = -soma(x => x.ok && noMes(x) && x.t === "d");
  const tc = soma(x => x.ok && noMes(x) && x.t === "tc"), td = -soma(x => x.ok && noMes(x) && x.t === "td");
  const saldo = r2(inicial + rec - des + tc - td);
  const previsto = a1 ? r2(a1.real + soma(x => x.d > a1.fd && x.d <= fim) + soma(x => !x.ok && x.d <= a1.fd)) : r2((c.saldoInicial || 0) + soma(x => x.d <= fim));
  return { inicial, rec, des, tc, td, saldo, previsto };
}
const addDias = (d, n) => { const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
// Período do resumo (tela Início): dia, semana (domingo a sábado), mês ou ano
function periodo(desl = 0) {
  const p = S.per;
  if (p === "dia") { const d = addDias(S.ref, desl); return { ini: d, fim: d, label: `${dataBR(d)} (${DIAS[new Date(d + "T12:00").getDay()]})`, nome: "no dia", ant: "dia anterior" }; }
  if (p === "semana") { const dom = addDias(S.ref, -new Date(S.ref + "T12:00").getDay() + 7 * desl), sab = addDias(dom, 6); return { ini: dom, fim: sab, label: `${dataBR(dom).slice(0, 5)} a ${dataBR(sab)}`, nome: "na semana", ant: "semana anterior" }; }
  if (p === "ano") { const y = Number(S.mes.slice(0, 4)) + desl; return { ini: `${y}-01-01`, fim: `${y}-12-31`, label: `Ano de ${y}`, nome: "no ano", ant: "ano anterior" }; }
  const ym = addMes(S.mes, desl); return { ini: `${ym}-01`, fim: `${ym}-31`, label: `${MESES[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`, nome: "no mês", ant: "mês anterior" };
}
const despRank = (P, desp = noPer("despesa", P), key = "rkFat", force = false) => { let f = force; try { f = f || localStorage.getItem(key) === "1"; } catch {} if (!f) return desp; const a = P.ini.slice(0, 7), b = P.fim.slice(0, 7);
  return [...desp.filter(l => !l.cartaoId), ...S.data.lancamentos.filter(l => l.tipo === "despesa" && l.cartaoId && fatMes(l) >= a && fatMes(l) <= b)]; };
const rkFatOn = () => { try { return localStorage.getItem("rkFat") === "1"; } catch { return false; } };
/* preferências: como contar o cartão e a partir de qual mês os dados valem */
const prefs = () => by("config", "prefs") || {};
const modoFatura = () => (prefs().cartao || "fatura") === "fatura";
const inicioDados = () => prefs().inicio || "2026-11";
const mesComp = l => l.cartaoId && modoFatura() ? fatMes(l) : ymOf(l.data);
const noPer = (tipo, P) => { const ini = inicioDados(), mg = S.per === "mes" || S.per === "ano", a = P.ini.slice(0, 7), b = P.fim.slice(0, 7);
  return S.data.lancamentos.filter(l => l.tipo === tipo && mesComp(l) >= ini && (l.cartaoId && modoFatura() && mg ? mesComp(l) >= a && mesComp(l) <= b : l.data >= P.ini && l.data <= P.fim)); };
const faturasNoPer = P => { let t = 0; for (const c of S.data.cartoes) for (let ym = ymOf(P.ini); ym <= ymOf(P.fim); ym = addMes(ym, 1)) { const v = dataNoMes(ym, c.vencimento || 10); if (v >= P.ini && v <= P.fim) t += fatTotal(c.id, ym); } return r2(t); };
const doMes = (tipo, ym = S.mes) => ym < inicioDados() ? [] : S.data.lancamentos.filter(l => l.tipo === tipo && mesComp(l) === ym);
const total = arr => r2(arr.reduce((s, l) => s + l.valor, 0));
function porCategoria(arr) {
  const m = new Map();
  arr.forEach(l => { const k = l.emprestimo ? "__emp" : l.categoriaId || ""; m.set(k, (m.get(k) || 0) + l.valor); });
  const t = total(arr) || 1;
  return [...m].map(([id, v]) => ({ id, c: cat(id), v: r2(v), p: v / t * 100 })).sort((a, b) => b.v - a.v);
}

/* ---------- componentes ---------- */
const claro = cor => { const m = /^#?([0-9a-f]{6})$/i.exec(cor || ""); if (!m) return false; const n = parseInt(m[1], 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 170; };
const av = (txt, cor) => `<span class="av" style="background:${esc(cor || "#90a4ae")}${claro(cor) ? ";color:#1f2937" : ""}">${esc(txt)}</span>`;
const ini = n => (n || "?").trim().slice(0, 2).toUpperCase();
function barras(rows, clic) {
  if (!rows.length) return '<div class="empty">Sem dados neste mês.</div>';
  const max = rows[0].v || 1;
  let todas = false; try { todas = localStorage.getItem("rkTodas") === "1"; } catch {}
  const lim = clic && todas ? rows.length : 8, mais = rows.length > 8 ? (clic ? `<button class="link" data-act="rkTodas" style="margin-top:6px">${todas ? "Mostrar só as 8 maiores" : `Ver todas as ${rows.length} categorias (+${rows.length - 8}, ${brl(r2(rows.slice(8).reduce((s0, r) => s0 + r.v, 0)))})`}</button>` : "") : "";
  return `<div class="bars">${rows.slice(0, lim).map(r => `<div class="bar ${clic ? "clk" : ""}" ${clic ? `data-act="det" data-k="cat" data-id="${esc(r.id)}"` : ""}><span class="n">${esc(r.c.nome)}</span><div><div class="t" style="width:${Math.max(4, r.v / max * 100)}%;background:${esc(r.c.cor)}">${r.p.toFixed(1)}%</div></div><b class="bv">${brl(r.v)}</b></div>`).join("")}</div>${mais}`;
}
function barrasCartoes(rows) {
  const max = rows[0]?.v || 1;
  return `<div class="bars">${rows.map(r => `<div class="bar clk" data-act="abrirCartao" data-id="${r.id}"><span class="n">${esc(r.c.nome)}</span><div><div class="t" style="width:${Math.max(4, r.v / max * 100)}%;background:${esc(r.c.cor)}">${r.p.toFixed(1)}%</div></div><b class="bv">${brl(r.v)}</b></div>`).join("")}</div>`;
}
function donut(segs, centro) {
  const t = segs.reduce((s, x) => s + x.v, 0);
  if (!t) return '<div class="empty">Sem dados neste mês.</div>';
  let acc = 0;
  const arcs = segs.filter(s => s.v > 0).map(s => { const p = s.v / t * 100, o = 25 - acc; acc += p; return `<circle class="sl${s.attr ? " clk" : ""}" ${s.attr || ""} data-sl="${esc(s.nome)}|${brl(s.v)}|${p.toFixed(1)}%" cx="21" cy="21" r="15.915" fill="none" stroke="${esc(s.cor)}" stroke-width="6.5" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${o}"><title>${esc(s.nome)} — ${brl(s.v)} (${p.toFixed(1)}%)</title></circle>`; }).join("");
  return `<svg class="donut" viewBox="0 0 42 42">${arcs}<text class="ct" data-c="${esc(centro)}" x="21" y="22" text-anchor="middle" font-size="3.4" font-weight="700" fill="currentColor">${esc(centro)}</text></svg>
  <div class="leg">${segs.map(s => `<div data-sl="${esc(s.nome)}|${brl(s.v)}|${(s.v / t * 100).toFixed(1)}%" ${s.attr ? s.attr + ' class="clk"' : ""}><i style="background:${esc(s.cor)}"></i><span>${esc(s.nome)}</span><small class="mut">${(s.v / t * 100).toFixed(1)}%</small><b>${brl(s.v)}</b></div>`).join("")}</div>`;
}
document.addEventListener("click", e => { const el = e.target.closest?.("[data-sl]"); if (!el) return; const box = el.closest(".card,.modal"); if (!box?.querySelector(".ct") || el.dataset.act) return; box.dataset.sel = box.dataset.sel === el.dataset.sl ? "" : el.dataset.sl; el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); });
document.addEventListener("mouseover", e => { const el = e.target.closest?.("[data-sl]"), box = (el || e.target).closest?.(".card,.modal"); const ct = box?.querySelector(".ct"); if (!ct) return; const sl = el ? el.dataset.sl : box.dataset.sel;
  box.querySelectorAll(".sl").forEach(c => c.classList.toggle("dim", !!sl && c.dataset.sl !== sl));
  if (sl) { const [n, v, p] = sl.split("|"); ct.setAttribute("font-size", "2.4"); ct.innerHTML = `<tspan x="21" dy="-1.2">${n.length > 16 ? n.slice(0, 15) + "…" : n}</tspan><tspan x="21" dy="3.4" font-size="3">${v}</tspan><tspan x="21" dy="3" font-size="2.2">${p}</tspan>`; } else { ct.setAttribute("font-size", "3.4"); ct.textContent = ct.dataset.c; } });
const suave = () => document.body.classList.contains("mf-curvas");
let GID = 0;
function linhaArea(p, xa, xb, base, cor, op, sw) {
  const f = v => v.toFixed(1);
  if (!suave()) { const pts = p.map(q => f(q[0]) + "," + f(q[1])).join(" "); return `<polygon points="${xa},${base} ${pts} ${xb},${base}" fill="${cor}" opacity="${op}"/><polyline points="${pts}" fill="none" stroke="${cor}" stroke-width="${sw}"/>`; }
  const d = p.map((q, i) => { if (!i) return `M${f(q[0])},${f(q[1])}`; const a = p[i - 1], k = (q[0] - a[0]) * .42; return `C${f(a[0] + k)},${f(a[1])} ${f(q[0] - k)},${f(q[1])} ${f(q[0])},${f(q[1])}`; }).join(""), id = "gl" + (++GID);
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cor}" stop-opacity=".34"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></linearGradient></defs><path class="ar" d="${d}L${f(p[p.length - 1][0])},${base}L${f(p[0][0])},${base}Z" fill="url(#${id})"/><path class="ln" d="${d}" fill="none" stroke="${cor}" stroke-width="${sw + .6}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
(() => { const TIP = document.createElement("div"); TIP.id = "tip"; TIP.style.cssText = "position:fixed;z-index:99;pointer-events:none;display:none;padding:8px 12px;border-radius:12px;background:var(--card);color:var(--ink);box-shadow:0 10px 30px rgba(0,0,0,.2);font-size:12px;font-weight:600;border:1px solid var(--line);white-space:nowrap"; document.body.append(TIP);
  document.addEventListener("mouseover", e => { const t = e.target; if (!suave() || !(t instanceof SVGElement) || t.closest(".ico")) { TIP.style.display = "none"; return; }
    let ti = t.querySelector(":scope > title"); if (!ti) { const g = t.closest("g"), ts = g ? g.querySelectorAll("title") : []; if (ts.length === 1) ti = ts[0]; }
    if (ti) { t.dataset.tip = ti.textContent; ti.remove(); }
    const txt = t.dataset.tip || t.closest("g")?.dataset.tip; if (txt) { TIP.textContent = txt; TIP.style.display = "block"; } else TIP.style.display = "none"; });
  document.addEventListener("mousemove", e => { if (TIP.style.display === "block") { TIP.style.left = Math.min(e.clientX + 14, innerWidth - TIP.offsetWidth - 8) + "px"; TIP.style.top = (e.clientY + 16) + "px"; } });
  document.addEventListener("mouseout", e => { if (!e.relatedTarget) TIP.style.display = "none"; }); })();
const curvaD = p => p.map((q, i) => { const f = v => v.toFixed(1); if (!i) return `M${f(q[0])},${f(q[1])}`; const a = p[i - 1], k = (q[0] - a[0]) * .42; return `C${f(a[0] + k)},${f(a[1])} ${f(q[0] - k)},${f(q[1])} ${f(q[0])},${f(q[1])}`; }).join("");
const diasDoPer = P => { const a = []; for (let d = P.ini; d <= P.fim && a.length < 63; d = new Date(new Date(d + "T12:00:00").getTime() + 864e5).toISOString().slice(0, 10)) a.push(d); return a.length >= 5 && a.length <= 62 ? a : null; };
function serieFluxo(P, inicial) {
  const dias = diasDoPer(P); if (!dias) return null;
  const idx = new Map(dias.map((d, i) => [d, i])), real = Array(dias.length).fill(0), prev = Array(dias.length).fill(0);
  S.data.lancamentos.forEach(l => { if (l.cartaoId || l.tipo === "transferencia" || !idx.has(l.data)) return; const v = l.tipo === "receita" ? l.valor : -l.valor, i = idx.get(l.data); prev[i] += v; if (l.efetivada) real[i] += v; });
  S.data.cartoes.forEach(c => { for (let ym = ymOf(P.ini); ym <= ymOf(P.fim); ym = addMes(ym, 1)) { const d = dataNoMes(ym, c.vencimento || 10); if (!idx.has(d)) continue; const i = idx.get(d); prev[i] -= fatTotal(c.id, ym); const pg = c.pagas?.[ym]; if (pg) real[idx.has(pg.data) ? idx.get(pg.data) : i] -= pg.valor; } });
  let a = inicial, b = inicial; const hj = dias.indexOf(hoje());
  return { dias, real: real.map(v => (a += v)), prev: prev.map(v => (b += v)), hi: hj >= 0 ? hj : (hoje() > P.fim ? dias.length - 1 : -1) };
}
function graficoSaldo(s) {
  if (!s) return "";
  const W = 760, H = 150, pl = 10, pr = 10, pt = 12, pb = 22, n = s.dias.length, real = s.hi >= 0 ? s.real.slice(0, s.hi + 1) : [], todos = [...s.prev, ...real, 0], mx = Math.max(...todos), mn = Math.min(...todos), sp = (mx - mn) || 1;
  const x = i => pl + i / (n - 1) * (W - pl - pr), y = v => pt + (mx - v) / sp * (H - pt - pb), pv = s.prev.map((v, i) => [x(i), y(v)]), rl = real.map((v, i) => [x(i), y(v)]);
  const ticks = s.dias.map((d, i) => i % 5 === 0 || i === n - 1 ? `<text x="${x(i).toFixed(1)}" y="${H - 6}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".55">${Number(d.slice(8))}</text>` : "").join("");
  const zona = s.dias.map((d, i) => `<rect x="${(x(i) - (W - pl - pr) / (n - 1) / 2).toFixed(1)}" y="0" width="${((W - pl - pr) / (n - 1)).toFixed(1)}" height="${H - pb}" fill="transparent"><title>${dataBR(d)} · Previsto ${brl(s.prev[i])}${i <= s.hi ? " · Realizado " + brl(s.real[i]) : ""}</title></rect>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block"><line x1="${pl}" x2="${W - pr}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="currentColor" opacity=".22" stroke-dasharray="3 4"/>
    <path class="pv" d="${curvaD(pv)}" fill="none" stroke="currentColor" opacity=".45" stroke-width="1.6" stroke-dasharray="5 5" stroke-linecap="round"/>
    ${rl.length > 1 ? linhaArea(rl, x(0), x(s.hi), H - pb, "#4b3fd6", .18, 2) : ""}${rl.length ? `<circle class="hoje" cx="${rl[rl.length - 1][0].toFixed(1)}" cy="${rl[rl.length - 1][1].toFixed(1)}" r="4.5" fill="#4b3fd6" stroke="var(--card)" stroke-width="2"/>` : ""}${ticks}${zona}</svg>
    <div class="leg2"><span><i class="lg" style="background:#4b3fd6"></i>Realizado</span><span><i class="lg" style="background:currentColor;opacity:.45"></i>Previsto (com faturas)</span></div>`;
}
function spark(vals, cor) {
  if (!vals || vals.length < 3) return ""; const mx = Math.max(...vals), mn = Math.min(...vals); if (mx === mn) return "";
  const W = 200, H = 34, p = vals.map((v, i) => [i / (vals.length - 1) * W, 3 + (mx - v) / (mx - mn) * (H - 8)]);
  return `<span class="spk"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:${H}px;display:block">${linhaArea(p, 0, W, H, cor, .2, 1.4)}</svg></span>`;
}
const acumulado = (arr, P, sinal = 1) => { const dias = diasDoPer(P); if (!dias) return null; const idx = new Map(dias.map((d, i) => [d, i])), v = Array(dias.length).fill(0);
  arr.forEach(l => { const d = idx.has(l.data) ? l.data : l.cartaoId ? dataNoMes(S.mes, by("cartoes", l.cartaoId)?.vencimento || 10) : null; if (d && idx.has(d)) v[idx.get(d)] += l.valor * sinal; }); let a = 0; return v.map(x => (a += x)); };
function diario(arr, cor) {
  const n = ultimoDia(S.mes), dias = Array(n).fill(0);
  arr.forEach(l => { const dd = ymOf(l.data) === S.mes ? Number(l.data.slice(8)) : Math.min(n, by("cartoes", l.cartaoId)?.vencimento || 1); dias[dd - 1] += l.valor; });
  const max = Math.max(...dias, 1), W = 320, H = 110, x = i => 6 + i * (W - 12) / (n - 1), y = v => H - 16 - v / max * (H - 26);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%">${linhaArea(dias.map((v, i) => [x(i), y(v)]), 6, W - 6, H - 16, cor, .18, 1.6)}
  ${[1, 5, 10, 15, 20, 25, n].map(d => `<text x="${x(d - 1)}" y="${H - 3}" font-size="8" text-anchor="middle" fill="currentColor" opacity=".55">${pad(d)}</text>`).join("")}
  <text x="6" y="9" font-size="8" fill="currentColor" opacity=".55">máx. ${brl(max)}</text></svg>`;
}
const variacao = (a, b) => b > 0 ? `<span class="chip">${a >= b ? "↗" : "↘"} ${Math.abs((a - b) / b * 100).toFixed(0)}% vs. mês anterior</span>` : "";

/* ---------- telas ---------- */
const V = {};
// Janela de detalhes usada pelos cartões clicáveis do resumo
function modalLista(titulo, ls, pre = "") {
  ls = [...ls].sort((a, b) => b.data.localeCompare(a.data)); const rk = porCategoria(ls.filter(l => l.tipo !== "transferencia"));
  $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:540px"><h2>${titulo}</h2>${pre}
    <div class="sum" style="justify-content:flex-start;margin:0 0 10px"><span>${ls.length} ${ls.length === 1 ? "lançamento" : "lançamentos"}</span><span>total <b>${brl(total(ls))}</b></span></div>
    ${rk.length > 1 ? `<div style="margin-bottom:8px">${barras(rk)}</div>` : ""}${ls.map(l => `<div class="day" style="padding:8px 4px 0">${dataBR(l.data)}</div>${linha(l)}`).join("") || '<div class="empty">Nenhum lançamento.</div>'}
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`;
}
const linhaInfo = (rot, val, c = "") => `<div><span>${rot}</span><b class="${c}">${val}</b></div>`;
function detalhe(d) {
  const P = periodo(), desp = noPer("despesa", P), rec = noPer("receita", P), k = d.k;
  if (k === "des") return modalLista(`Despesas ${P.nome} — ${P.label}`, desp);
  if (k === "rec") return modalLista(`Receitas ${P.nome} — ${P.label}`, rec);
  if (k === "bal") return modalLista(`Balanço ${P.nome} — ${P.label}`, [...rec, ...desp], `<div class="leg" style="margin-bottom:10px">${linhaInfo("Receitas", brl(total(rec)), "pos")}${linhaInfo("Despesas", brl(total(desp)), "neg")}${linhaInfo("Balanço (receitas − despesas)", brl(total(rec) - total(desp)), cls(total(rec) - total(desp)))}</div>`);
  if (k === "cat") { const dr = despRank(P, desp), ls = dr.filter(l => (l.emprestimo ? "__emp" : l.categoriaId || "") === d.id), c = cat(d.id), sm = new Map(); ls.forEach(l => sm.set(l.subgrupo || "Sem subgrupo", (sm.get(l.subgrupo || "Sem subgrupo") || 0) + l.valor));
    const subs = [...sm].sort((a, b) => b[1] - a[1]), t = total(ls) || 1, tudo = total(dr) || 1;
    return modalLista(`${c.icone} ${esc(c.nome)} — ${P.label}`, ls, `<div class="leg" style="margin-bottom:10px">${linhaInfo("Parte do total gasto", (t / tudo * 100).toFixed(1).replace(".", ",") + "%")}${subs.length > 1 || subs[0]?.[0] !== "Sem subgrupo" ? subs.map(([n, v]) => linhaInfo("› " + esc(n), brl(v))).join("") : ""}</div>`); }
  if (k === "rcr") return modalLista(`Despesas ${{ fixa: "fixas", parcelada: "parceladas", variavel: "variáveis" }[d.v]} — ${P.label}`, desp.filter(l => (l.recorrencia || "variavel") === d.v));
  if (k === "conta") { const c = by("contas", d.id), r = resumoConta(c, S.mes, P.ini, P.fim), ls = S.data.lancamentos.filter(l => !l.cartaoId && (l.contaId === c.id || l.contaDestinoId === c.id) && l.data >= P.ini && l.data <= P.fim);
    return modalLista(`${esc(c.nome)} — ${P.label}`, ls, `<div class="leg" style="margin-bottom:10px">${linhaInfo("Saldo antes do período", brl(r.inicial))}${linhaInfo("Receitas", brl(r.rec), "pos")}${linhaInfo("Despesas (inclui faturas pagas)", brl(r.des), "neg")}${linhaInfo("Transferências recebidas / enviadas", `${brl(r.tc)} / ${brl(r.td)}`)}${linhaInfo("Saldo no fim do período", brl(r.saldo), cls(r.saldo))}${linhaInfo("Previsto (com pendentes)", brl(r.previsto), cls(r.previsto))}</div><div class="acts" style="justify-content:flex-start;margin:0 0 10px"><button class="btn ghost" data-act="editConta" data-id="${c.id}">Editar conta</button></div>`); }
  if (k === "saldo") { const rs = contasOrd().map(c => ({ c, ...resumoConta(c, S.mes, P.ini, P.fim) })), pend = S.data.lancamentos.filter(l => !l.efetivada && !l.cartaoId && l.data <= P.fim);
    const fats = S.data.cartoes.flatMap(c => [...new Set(S.data.lancamentos.filter(l => l.cartaoId === c.id).map(fatMes))].filter(ym => !c.pagas?.[ym] && dataNoMes(ym, c.vencimento || 10) <= P.fim).map(ym => ({ c, ym, v: fatTotal(c.id, ym) }))).filter(x => x.v > 0);
    return modalLista(`Detalhamento do saldo — ${P.label}`, pend, `<div class="leg" style="margin-bottom:10px">${rs.map(x => linhaInfo(`${esc(x.c.nome)} <small class="mut">(previsto ${brl(x.previsto)})</small>`, brl(x.saldo), cls(x.saldo))).join("")}
      ${linhaInfo("Saldo no fim do período", brl(r2(rs.reduce((a, x) => a + x.saldo, 0))), "b")}${fats.map(x => linhaInfo(`💳 Fatura ${esc(x.c.nome)} de ${MESES[Number(x.ym.slice(5)) - 1].toLowerCase()} (a pagar)`, "-" + brl(x.v), "neg")).join("")}${linhaInfo("Saldo previsto", brl(r2(rs.reduce((a, x) => a + x.previsto, 0))), "b")}</div><div class="day" style="padding-left:4px">Lançamentos pendentes que entram no previsto</div>`); }
}
function evolucao7() {
  const fim = hoje(), dias = Array.from({ length: 7 }, (_, i) => addDias(fim, i - 6)), vs = dias.map(d => total(S.data.lancamentos.filter(l => l.tipo === "despesa" && l.data === d)));
  const max = Math.max(...vs, 1), W = 320, H = 130, x = i => 16 + i * (W - 32) / 6, y = v => H - 26 - v / max * (H - 44);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%">${linhaArea(vs.map((v, i) => [x(i), y(v)]), 16, W - 16, H - 26, "#d9483b", .12, 1.8)}
  ${vs.map((v, i) => `<g data-act="dia" data-d="${dias[i]}" style="cursor:pointer"><rect x="${x(i) - 20}" y="0" width="40" height="${H}" fill="transparent"/><circle cx="${x(i)}" cy="${y(v)}" r="3" fill="#d9483b"><title>${dataBR(dias[i])}: ${brl(v)}</title></circle><text x="${x(i)}" y="${H - 8}" font-size="8.5" text-anchor="middle" fill="currentColor" opacity=".6">${dataBR(dias[i]).slice(0, 5)}</text></g>`).join("")}</svg>
  <div class="sum" style="margin-top:2px">Total nos 7 dias: <b class="neg">${brl(total(vs.map(v => ({ valor: v }))))}</b> · toque em um dia para ver</div>`;
}
function seisMeses() {
  const ms = Array.from({ length: 6 }, (_, i) => addMes(S.mes, i - 5)).filter(m => m >= inicioDados()), d = ms.map(ym => ({ ym, r: total(doMes("receita", ym)), g: total(doMes("despesa", ym)) })), max = Math.max(...d.map(x => Math.max(x.r, x.g)), 1), W = 320, H = 150, base = H - 24, slot = (W - 12) / Math.max(1, ms.length), bw = 15, h = v => v / max * (base - 12);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><line x1="6" y1="${base}" x2="${W - 6}" y2="${base}" stroke="currentColor" opacity=".2"/>${d.map((x, i) => { const cx = 6 + slot * i + slot / 2;
    return `<g data-act="irMes" data-v="${x.ym}" style="cursor:pointer"><rect x="${cx - slot / 2}" y="0" width="${slot}" height="${H}" fill="${x.ym === S.mes ? "currentColor" : "transparent"}" opacity=".05"/><rect x="${cx - bw - 1}" y="${base - h(x.r)}" width="${bw}" height="${h(x.r)}" rx="3" fill="#2e9e5b"><title>Receitas: ${brl(x.r)}</title></rect><rect x="${cx + 1}" y="${base - h(x.g)}" width="${bw}" height="${h(x.g)}" rx="3" fill="#d9483b"><title>Despesas: ${brl(x.g)}</title></rect><text x="${cx}" y="${H - 8}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${MESES[Number(x.ym.slice(5)) - 1].slice(0, 3).toLowerCase()}</text></g>`; }).join("")}</svg>
  <div class="sum" style="margin-top:2px"><span><i class="lg" style="background:#2e9e5b"></i>Receitas</span><span><i class="lg" style="background:#d9483b"></i>Despesas</span><span>· toque em um mês para abrir</span></div>`;
}
/* ---------- análise personalizada (pessoas + veículos + contas mensais) ---------- */
const anFatOn = () => { try { return localStorage.getItem("anFat") === "1"; } catch { return false; } };
const selAn = () => { const c = by("config", "analise") || {}; return { p: new Set(c.p || []), v: new Set(c.v || []), f: new Set(c.f || []) }; };
const pidDe = l => by("pessoas", l.pessoaId) ? l.pessoaId : "__eu";
function itensAn(P) { const q = selAn(); if (!q.p.size && !q.v.size && !q.f.size) return []; return despRank(P, undefined, "anFat").filter(l => !l.emprestimo && (q.p.has(pidDe(l)) || (l.veiculoId && q.v.has(l.veiculoId)) || (l.fixaId && q.f.has(l.fixaId)))); }
function cardAnalise(P) {
  const q = selAn(), it = itensAn(P), tot = total(it), chip = (g, id, nome, on) => `<button type="button" class="achip ${on ? "on" : ""}" data-act="selTog" data-g="${g}" data-id="${esc(id)}">${esc(nome)}</button>`;
  const ps = [["__eu", "Eu"], ...[...S.data.pessoas].sort((a, b) => a.nome.localeCompare(b.nome)).map(p => [p.id, p.nome])];
  const grupo = (t, g, arr) => arr.length ? `<div class="agr"><small>${t}</small><div>${arr.map(([id, n]) => chip(g, id, n, q[g].has(id))).join("")}</div></div>` : "";
  const nSel = q.p.size + q.v.size + q.f.size;
  let res = '<div class="empty">Marque pessoas, veículos ou contas mensais acima para ver a soma e os gráficos.</div>';
  if (nSel && !it.length) res = `<div class="empty">Nenhum gasto dessas marcações ${P.nome}.</div>`;
  if (it.length) {
    const mp = new Map(); it.forEach(l => { const k = pidDe(l); mp.set(k, (mp.get(k) || 0) + l.valor); });
    const porP = [...mp].map(([id, v]) => ({ id, c: { nome: id === "__eu" ? "Eu" : by("pessoas", id).nome, cor: id === "__eu" ? "#3b7ddd" : by("pessoas", id).cor || "#90a4ae" }, v: r2(v), p: v / (tot || 1) * 100 })).sort((a, b) => b.v - a.v);
    const rk = porCategoria(it), ms = new Map(); it.forEach(l => { const k = (l.categoriaId || "") + "|" + ((l.subgrupo || "").trim() || "Sem subgrupo"); ms.set(k, (ms.get(k) || 0) + l.valor); });
    const subs = [...ms].map(([k, v]) => { const [c, sg] = k.split("|"); const ct = cat(c); return { id: k, c: { nome: `${ct.nome} › ${sg}`, cor: ct.cor }, v: r2(v), p: v / (tot || 1) * 100 }; }).sort((a, b) => b.v - a.v);
    res = `<div class="stats" style="margin:12px 0">${statBox("#d9483b", "∑", tot, `Soma dos gastos ${P.nome} (${it.length} ${it.length === 1 ? "lançamento" : "lançamentos"})`, "neg")}</div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:start">
      <div><h4 class="ah">Gastos por pessoa</h4>${barrasCartoes0(porP)}</div>
      <div><h4 class="ah">Por categoria <small class="mut">toque para ver as subcategorias</small></h4>${donut(rk.map(r => ({ nome: r.c.icone + " " + r.c.nome, cor: r.c.cor, v: r.v, attr: `data-act="selSub" data-id="${esc(r.id)}"` })), brl(tot))}</div>
      <div><h4 class="ah">Categorias e subcategorias</h4>${barrasCartoes0(subs.slice(0, 10), true)}</div></div>`;
  }
  return `<div class="card"><h3>Análise personalizada <button class="link" data-act="selLimpar">limpar</button></h3><div class="mut" style="font-size:12px;margin-bottom:6px">Marque quem e o que entra na conta. Entram os gastos de qualquer item marcado.</div>
    <div class="seg per" style="margin-bottom:8px"><button class="${anFatOn() ? "" : "on"}" data-act="anModo" data-v="0" title="Gastos pela data em que a compra foi feita">Pela data da compra</button><button class="${anFatOn() ? "on" : ""}" data-act="anModo" data-v="1" title="Contas pagas na data + faturas dos cartões que vencem no período">Com faturas dos cartões</button></div>
    ${grupo("Pessoas", "p", ps)}${grupo("Veículos", "v", [...S.data.veiculos].map(x => [x.id, (VEIC_ICO[x.tipo] || "🚗") + " " + x.nome]))}${grupo("Contas mensais", "f", [...S.data.fixas].sort((a, b) => a.nome.localeCompare(b.nome)).map(f => [f.id, f.nome]))}${res}</div>`;
}
const barrasCartoes0 = (rows, wide) => { const max = rows[0]?.v || 1; return `<div class="bars">${rows.map(r => `<div class="bar${wide ? " wide" : ""}"><span class="n">${esc(r.c.nome)}</span><div><div class="t" style="width:${Math.max(4, r.v / max * 100)}%;background:${esc(r.c.cor)}">${r.p.toFixed(1)}%</div></div><b class="bv">${brl(r.v)}</b></div>`).join("")}</div>`; };
V.inicio = () => {
  const P = periodo(), PA = periodo(-1), m = S.mes;
  const rs = contasOrd().map(c => ({ c, ...resumoConta(c, m, P.ini, P.fim) }));
  const T = k => r2(rs.reduce((s, x) => s + x[k], 0));
  const desp = noPer("despesa", P), rec = noPer("receita", P), ef = a => total(a.filter(l => l.efetivada)), bal = r2(total(rec) - total(desp));
  const fat = faturasNoPer(P), fatAnt = faturasNoPer(PA), variacao = (a, b) => b > 0 ? `<span class="chip">${a >= b ? "↗" : "↘"} ${Math.abs((a - b) / b * 100).toFixed(0)}% vs. ${P.ant}</span>` : "";
  const rkD = despRank(P, desp), rk = porCategoria(rkD);
  const despF = total(despRank(P, desp, "", modoFatura())), despFA = total(despRank(PA, noPer("despesa", PA), "", modoFatura())), balF = r2(total(rec) - despF);
  const rc = k => total(desp.filter(l => (l.recorrencia || "variavel") === k));
  const fluxo = suave() ? serieFluxo(P, T("inicial")) : null, ate = (a, hi) => a && hi >= 0 ? a.slice(0, hi + 1) : a, sRec = suave() ? acumulado(rec, P) : null, sDes = suave() ? acumulado(desp, P) : null;
  const stat = (act, cor, sym, v, lbl, extra = "", c = "", sk = "") => `<div class="card stat clk" ${act}><span class="dot" style="background:${cor}">${sym}</span><div><div class="v ${c}">${brl(v)}</div><small>${lbl}</small>${extra}</div>${sk}</div>`;
  const prev = v => `<small class="mut">Previsto ${brl(v)}</small>`;
  const pend = S.data.lancamentos.filter(l => !l.efetivada && !l.cartaoId && l.data <= P.fim).sort((a, b) => a.data.localeCompare(b.data));
  const devem = S.data.pessoas.map(p => ({ p, ...contaPessoa(p.id) })).filter(x => x.deve > 0.005).sort((a, b) => b.deve - a.deve);
  const objs = [...S.data.objetivos].sort((a, b) => (a.prazo || "9999").localeCompare(b.prazo || "9999"));
  return `${avisoFechamento()}${avisoFixas()}<div class="pertop"><div class="seg per">${[["dia", "Diário"], ["semana", "Semanal"], ["mes", "Mensal"], ["ano", "Anual"]].map(([k, n]) => `<button class="${S.per === k ? "on" : ""}" data-act="per" data-v="${k}">${n}</button>`).join("")}</div><span class="mut">Resumo ${P.nome}: <b>${P.label}</b> · toque nos quadros para ver os detalhes</span></div>
  <div class="grid dash">
  <div class="card clk ${fluxo ? "saldoc" : ""}" data-act="det" data-k="saldo"><div class="tl">
    <div><span class="v">${brl(T("inicial"))}</span><small>Inicial (antes do período)</small></div>
    <div class="now"><span class="v ${cls(T("saldo"))}">${brl(T("saldo"))}</span><small>Saldo no fim do período</small></div>
    <div><span class="v">${brl(T("previsto"))}</span><small>Previsto</small></div></div>${fluxo ? `<div class="sgf"><div class="sgt">Saldo ao longo do período</div>${graficoSaldo(fluxo)}</div>` : ""}<div class="vermais">ver detalhamento ›</div></div>
  <div class="card"><h3>Ranking de categorias <button class="link" data-act="det" data-k="des">ver tudo</button></h3><div class="seg per" style="margin-bottom:8px"><button class="${rkFatOn() ? "" : "on"}" data-act="rkModo" data-v="0" title="Gastos pela data em que a compra foi feita">Pela data da compra</button><button class="${rkFatOn() ? "on" : ""}" data-act="rkModo" data-v="1" title="Contas pagas na data + faturas dos cartões que vencem no período">Com faturas dos cartões</button></div>${barras(rk, true)}${rk.length ? `<div class="sum">Total ${rkFatOn() ? "(contas + faturas)" : "gasto"} ${P.nome}: ${brl(total(rkD))} · toque em uma categoria</div>` : ""}</div>
  <div class="c-side">
    ${cardFixas()}
    <div class="card"><h3>A pagar e a receber <small class="mut" style="font-weight:400">${pend.length} pendente${pend.length === 1 ? "" : "s"}</small></h3>${pend.slice(0, 6).map(l => `<div class="row" data-act="editL" data-id="${l.id}">${av(cat(l.emprestimo ? "__emp" : l.categoriaId).icone, cat(l.emprestimo ? "__emp" : l.categoriaId).cor)}<div class="tx"><div>${esc(l.descricao)}${l.estornado ? ` <small class="mut">↩ estornado ${brl(l.estornado)}</small>` : ""}</div><small class="${l.data < hoje() ? "neg" : ""}">${l.data < hoje() ? "venceu em" : "para"} ${dataBR(l.data)}</small></div><span class="val ${l.tipo === "receita" ? "pos" : "neg"}">${brl(l.valor)}</span><button class="ck" data-act="toggleL" data-id="${l.id}" title="Marcar como pago/recebido">✓</button></div>`).join("") || '<div class="empty">Nada pendente até o fim do período.</div>'}
      ${pend.length > 6 ? `<div class="sum"><button class="link" data-act="det" data-k="saldo">ver os ${pend.length} pendentes</button></div>` : ""}</div>
    ${S.data.cartoes.length ? `<div class="card"><h3>Cartões de crédito <button class="link" data-act="nav" data-v="cartoes">ver</button></h3>${S.data.cartoes.map(c => { const st = stFatura(c), ab = emAberto(c); return `<div class="row" data-act="irCartao" data-id="${c.id}">${av(ini(c.nome), c.cor)}<div class="tx"><div>${esc(c.nome)}</div><small>vence ${dataBR(st.venc).slice(0, 5)} · disponível ${brl((c.limite || 0) - ab)}</small><div style="margin-top:4px">${st.tags}</div></div><span class="val ${st.paga ? "" : "neg"}">${brl(st.paga ? st.paga.valor : st.ft)}</span></div>`; }).join("")}</div>` : ""}
    <div class="card"><h3>Orçamentos de despesas <button class="link" data-act="nav" data-v="orcamentos">ver</button></h3>${orcLista(true)}</div>
    <div class="card"><h3>Despesas por recorrência</h3>${donut([{ nome: "Fixas", cor: "#4a9be0", v: rc("fixa"), attr: 'data-act="det" data-k="rcr" data-v="fixa"' }, { nome: "Parceladas", cor: "#f5b335", v: rc("parcelada"), attr: 'data-act="det" data-k="rcr" data-v="parcelada"' }, { nome: "Variáveis", cor: "#e0564a", v: rc("variavel"), attr: 'data-act="det" data-k="rcr" data-v="variavel"' }], brl(total(desp)))}</div>
  </div>
  <div class="c-main">
    <div class="stats s5">
      ${stat('data-act="nav" data-v="contas"', "#3b7ddd", "🏦", T("saldo"), "Saldo nas contas", prev(T("previsto")), cls(T("saldo")), fluxo ? spark(ate(fluxo.real, fluxo.hi), "#3b7ddd") : "")}
      ${stat('data-act="det" data-k="rec"', "#2e9e5b", "＋", T("rec"), "Receitas recebidas", prev(total(rec)) + variacao(total(rec), total(noPer("receita", PA))), "pos", spark(sRec, "#2e9e5b"))}
      ${stat('data-act="det" data-k="des"', "#d9483b", "－", T("des"), "Despesas pagas (saídas das contas)", prev(despF) + variacao(despF, despFA), "neg", spark(sDes, "#d9483b"))}
      ${stat('data-act="det" data-k="bal"', "#f5b335", "⇅", r2(T("rec") - T("des")), "Balanço", prev(balF), cls(T("rec") - T("des")), sRec && sDes ? spark(sRec.map((v, i) => v - sDes[i]), "#f5a524") : "")}
      ${stat('data-act="nav" data-v="cartoes"', "#5b6ee0", "💳", fat, S.per === "mes" ? "Total faturas" : "Faturas que vencem no período", variacao(fat, fatAnt))}
    </div>
    <div class="card"><h3>Contas <button class="link" data-act="nav" data-v="contas">ver</button></h3>${tabContas(rs, true, 'det" data-k="conta', P)}</div>
    ${cardAnalise(P)}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));align-items:start">
      <div class="card"><h3>Evolução das despesas <small class="mut" style="font-weight:400">últimos 7 dias</small></h3>${evolucao7()}</div>
      <div class="card"><h3>Últimas despesas <button class="link" data-act="nav" data-v="lancamentos">ver</button></h3>${S.data.lancamentos.filter(l => l.tipo === "despesa" && l.data <= hoje()).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5).map(linha).join("") || '<div class="empty">Nenhuma despesa ainda.</div>'}</div>
      <div class="card"><h3>Receitas x despesas <small class="mut" style="font-weight:400">últimos 6 meses</small></h3>${seisMeses()}</div>
      <div class="card"><h3>Receitas por categoria <button class="link" data-act="det" data-k="rec">ver</button></h3>${donut(porCategoria(rec).map(r => ({ nome: r.c.icone + " " + r.c.nome, cor: r.c.cor, v: r.v })), brl(total(rec)))}</div>
      ${S.data.pessoas.length ? `<div class="card"><h3>A receber de pessoas e empresas <button class="link" data-act="nav" data-v="pessoas">ver</button></h3>${devem.slice(0, 5).map(x => `<div class="row" data-act="verPessoa" data-id="${x.p.id}">${av(ini(x.p.nome), x.p.cor)}<div class="tx"><div>${esc(x.p.nome)}</div><small>já pagou ${brl(x.pago)} de ${brl(x.gasto)}</small></div><span class="val neg">${brl(x.deve)}</span></div>`).join("") || '<div class="empty">Ninguém devendo. 👍</div>'}${devem.length ? `<div class="sum">Total a receber: <b class="neg">${brl(r2(devem.reduce((a, x) => a + x.deve, 0)))}</b></div>` : ""}</div>` : ""}
      ${objs.length ? `<div class="card"><h3>Objetivos <button class="link" data-act="nav" data-v="objetivos">ver</button></h3>${objs.slice(0, 4).map(o => { const p = o.alvo ? (o.guardado || 0) / o.alvo * 100 : 0; return `<div class="row" data-act="nav" data-v="objetivos">${av("🎯", o.cor)}<div class="tx"><div style="display:flex;justify-content:space-between"><span>${esc(o.nome)}</span><b>${p.toFixed(0)}%</b></div><div class="prog" style="margin-top:5px"><i style="width:${Math.min(100, p)}%;background:${esc(o.cor)}"></i></div><small>${brl(o.guardado || 0)} de ${brl(o.alvo || 0)}</small></div></div>`; }).join("")}</div>` : ""}
    </div>
  </div></div>`;
};
/* ---------- modelo do Início "Dashral" (opcional, em Ajustes). O Padrão continua como está. ---------- */
const modeloDX = () => !/[?&]modelo=padrao/.test(location.search) && (temasSalvos().modelo === "dashral" || /[?&]modelo=dashral/.test(location.search));
const inicioPadrao = V.inicio;
V.inicio = () => modeloDX() ? inicioDX() : inicioPadrao();
const dxK = v => v >= 1000 ? String(v / 1000).replace(".", ",") + "k" : String(v);
function dxSerie() {
  const ini = inicioDados(), soma = (tipo, f) => total(S.data.lancamentos.filter(l => l.tipo === tipo && f(l))), nm = ym => MESES[Number(ym.slice(5)) - 1];
  const mes = ym => ({ lb: nm(ym).slice(0, 3), tt: `${nm(ym)} ${ym.slice(0, 4)}`, r: ym < ini ? 0 : soma("receita", l => mesComp(l) === ym), g: ym < ini ? 0 : soma("despesa", l => mesComp(l) === ym) });
  if (S.per === "ano") { const y = S.mes.slice(0, 4); return { sub: `Entradas e saídas mês a mês em ${y}`, pts: Array.from({ length: 12 }, (_, i) => mes(`${y}-${pad(i + 1)}`)) }; }
  const ms = Array.from({ length: 12 }, (_, i) => addMes(S.mes, i - 11)).filter(m => m >= ini);
  if (ms.length >= 4) return { sub: `Entradas e saídas nos últimos ${ms.length} meses`, pts: ms.map(mes) };
  const n = S.mes === ymOf(hoje()) ? Math.max(2, Number(hoje().slice(8))) : ultimoDia(S.mes), dia = (tipo, i, d) => soma(tipo, l => S.mes >= ini && mesComp(l) === S.mes && (ymOf(l.data) === S.mes ? l.data === d : i === 0));
  let ar = 0, ag = 0;
  return { cum: true, sub: `Acumulado dia a dia em ${nm(S.mes)} (o histórico ainda tem poucos meses)`, pts: Array.from({ length: n }, (_, i) => { const d = `${S.mes}-${pad(i + 1)}`; ar += dia("receita", i, d); ag += dia("despesa", i, d); return { lb: String(i + 1), tt: dataBR(d), r: r2(ar), g: r2(ag) }; }) };
}
let DXS = null; const DXH = new Set();
/* os cards que já existem no Início Padrão (contas, ranking, cartões, análise…) entram também no modelo Dashral, com os mesmos dados */
const DX_LINHAS = [["saldo"], ["ranking-de-categorias", "fixas"], ["cartoes-de-credito", "despesas-por-recorrencia", "receitas-por-categoria"], ["contas"], ["analise-personalizada"], ["evolucao-das-despesas", "ultimas-despesas", "receitas-x-despesas"], ["a-receber-de-pessoas-e-empresas"]];
function dxOriginais() {
  const t = document.createElement("div"); t.innerHTML = inicioPadrao(); const m = new Map();
  t.querySelectorAll(".dash > .card, .dash > .c-side > *, .dash > .c-main > .stats, .dash > .c-main > .card, .dash > .c-main > .grid > *").forEach(n => m.set(wId(n), n.outerHTML));
  return DX_LINHAS.map(l => l.filter(id => m.has(id))).filter(l => l.length).map(l => l.map(id => `<div class="dx-w" style="grid-column:span ${12 / l.length}">${m.get(id)}</div>`).join("")).join("");
}
function inicioDX() {
  const P = periodo(), PA = periodo(-1), m = S.mes, hj = hoje();
  const rs = contasOrd().map(c => ({ c, ...resumoConta(c, m, P.ini, P.fim) })), T = k => r2(rs.reduce((s, x) => s + x[k], 0));
  const desp = noPer("despesa", P), rec = noPer("receita", P), fat = faturasNoPer(P), fatAnt = faturasNoPer(PA);
  const despF = total(despRank(P, desp, "", modoFatura())), despFA = total(despRank(PA, noPer("despesa", PA), "", modoFatura())), balF = r2(total(rec) - despF);
  const fluxo = suave() ? serieFluxo(P, T("inicial")) : null, ate = (a, hi) => a && hi >= 0 ? a.slice(0, hi + 1) : a, sRec = suave() ? acumulado(rec, P) : null, sDes = suave() ? acumulado(desp, P) : null;
  const vr = (a, b) => b > 0 ? `<span class="dx-chg ${a >= b ? "u" : "d"}">${a >= b ? "↗" : "↘"} ${Math.abs((a - b) / b * 100).toFixed(0)}%<small> vs. ${P.ant}</small></span>` : "";
  const kpi = (act, lbl, ic, v, c, extra, sk) => `<div class="dx-in clk" ${act}><div class="fr">${lbl}<span>${ic}</span></div><div class="pn"><div class="v ${c}">${brl(v)}</div>${extra}${sk || ""}</div></div>`;
  const kpis = [
    kpi('data-act="nav" data-v="contas"', "Saldo nas contas", "🏦", T("saldo"), cls(T("saldo")), `<small class="mut">Previsto ${brl(T("previsto"))}</small>`, fluxo ? spark(ate(fluxo.real, fluxo.hi), "var(--pri)") : ""),
    kpi('data-act="det" data-k="rec"', "Receitas recebidas", "↑", T("rec"), "pos", vr(total(rec), total(noPer("receita", PA))), spark(sRec, "var(--pri)")),
    kpi('data-act="det" data-k="des"', "Despesas pagas", "↓", T("des"), "neg", vr(despF, despFA), spark(sDes, "var(--bad)")),
    kpi('data-act="det" data-k="bal"', "Balanço", "⇅", r2(T("rec") - T("des")), cls(T("rec") - T("des")), `<small class="mut">Previsto ${brl(balF)}</small>`, sRec && sDes ? spark(sRec.map((v, i) => v - sDes[i]), "var(--warn)") : ""),
    kpi('data-act="nav" data-v="cartoes"', S.per === "mes" ? "Total faturas" : "Faturas no período", "💳", fat, "", vr(fat, fatAnt))].join("");
  DXS = dxSerie();
  /* orçamento */
  const dm = doMes("despesa"), os = S.data.orcamentos.map(o => { const c = cat(o.categoriaId), g = total(dm.filter(l => l.categoriaId === o.categoriaId)); return { o, c, g, p: o.valor ? g / o.valor : 0 }; });
  const pl = os.reduce((s, x) => s + x.o.valor, 0), sp = os.reduce((s, x) => s + x.g, 0), sh = pl ? Math.min(1, sp / pl) : 0, C = 251.3, gcor = sp > pl ? "var(--bad)" : sh >= .9 ? "var(--warn)" : "var(--pri)";
  const orc = !os.length ? `<div class="empty">Nenhum orçamento definido. <button class="link" data-act="nav" data-v="orcamentos">Criar</button></div>` : `<div class="dx-gau"><svg viewBox="0 0 200 112" role="img" aria-label="Orçamento usado: ${Math.round(sp / pl * 100)}%"><path d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="var(--soft)" stroke-width="14" stroke-linecap="round"/><path d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="${gcor}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C}" style="--c:${C};--o:${(C * (1 - sh)).toFixed(1)};stroke-dashoffset:var(--o);animation:dxarc .9s cubic-bezier(.2,0,0,1) both"/></svg><b>${Math.round(sp / pl * 100)}%</b><small class="mut">${brl(sp)} de ${brl(pl)}</small></div>` +
    os.slice(0, 6).map(x => `<div class="dx-pr clk" data-act="editOrc" data-id="${x.o.id}"><div class="t"><span>${esc(x.c.nome)}</span><span class="${x.p >= 1 ? "neg" : x.p >= .9 ? "wn" : "mut"}">${brl(x.g)} / ${brl(x.o.valor)}</span></div><div class="bar"><i style="width:${Math.min(100, x.p * 100)}%;background:${x.p >= 1 ? "var(--bad)" : x.p >= .9 ? "var(--warn)" : "var(--pri)"}"></i></div></div>`).join("") + (os.length > 6 ? `<button class="link" data-act="nav" data-v="orcamentos">ver os ${os.length} orçamentos</button>` : "");
  /* contas em dia (60 dias) e mapa de calor dos gastos */
  const dd = i => addDias(hj, -i), dsem = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], nomeD = d => `${dsem[new Date(d + "T12:00").getDay()]} ${dataBR(d).slice(0, 5)}`;
  const porDia = new Map(); S.data.lancamentos.forEach(l => { if (l.tipo === "despesa") (porDia.get(l.data) || porDia.set(l.data, []).get(l.data)).push(l); });
  let nOk = 0, nBad = 0;
  const trk = Array.from({ length: 60 }, (_, i) => { const d = dd(59 - i), L = (porDia.get(d) || []).filter(l => !l.cartaoId); let k = "n", t = "Sem contas";
    if (L.length) { if (L.every(l => l.efetivada)) { k = "ok"; t = `${L.length} paga${L.length > 1 ? "s" : ""} em dia`; nOk++; } else { k = "bad"; t = `${L.filter(l => !l.efetivada).length} em aberto`; nBad++; } }
    return `<b class="${k}" tabindex="0" data-t="${esc(nomeD(d) + " · " + t)}" style="animation-delay:${i * 10}ms"></b>`; }).join("");
  const dom0 = addDias(hj, -new Date(hj + "T12:00").getDay()), cel = [], vals = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 12; c++) { const d = addDias(dom0, -7 * (11 - c) + r); const v = d > hj ? null : total((porDia.get(d) || [])); vals.push(v); cel.push({ r, d, v }); }
  const mxV = Math.max(...vals.filter(v => v != null), 1), ordem = [1, 2, 3, 4, 5, 6, 0];
  const heat = ordem.map((r, ri) => `<span>${dsem[r]}</span>` + Array.from({ length: 12 }, (_, c) => { const x = cel.find(z => z.r === r && z.d === addDias(dom0, -7 * (11 - c) + r)); return x.v == null ? `<b class="nada"></b>` : `<b style="--p:${x.v ? Math.round(14 + x.v / mxV * 76) : 0}%" title="${esc(nomeD(x.d))}: ${brl(x.v)}"></b>`; }).join("")).join("");
  /* objetivos, vencimentos, categorias, lançamentos */
  const objs = [...S.data.objetivos].sort((a, b) => (a.prazo || "9999").localeCompare(b.prazo || "9999")).slice(0, 4);
  const rings = objs.length ? objs.map(o => { const p = Math.min(100, o.alvo ? (o.guardado || 0) / o.alvo * 100 : 0); return `<div class="dx-ring clk" data-act="nav" data-v="objetivos"><svg width="86" height="86" viewBox="0 0 86 86"><circle cx="43" cy="43" r="36" fill="none" stroke="var(--soft)" stroke-width="8"/><circle cx="43" cy="43" r="36" fill="none" stroke="${esc(o.cor || "var(--pri)")}" stroke-width="8" stroke-linecap="round" stroke-dasharray="226.2" style="--c:226.2;--o:${(226.2 * (1 - p / 100)).toFixed(1)};stroke-dashoffset:var(--o);animation:dxarc .9s cubic-bezier(.2,0,0,1) both" transform="rotate(-90 43 43)"/><text x="43" y="48" text-anchor="middle">${p.toFixed(0)}%</text></svg><div><b>${esc(o.nome)}</b><small>${brl(o.guardado || 0)} de ${brl(o.alvo || 0)}</small></div></div>`; }).join("") : '<div class="empty">Nenhum objetivo ainda.</div>';
  const pend = S.data.lancamentos.filter(l => !l.efetivada && !l.cartaoId && l.data <= P.fim && l.tipo !== "transferencia").sort((a, b) => a.data.localeCompare(b.data));
  const venc = pend.slice(0, 5).map(l => { const atr = l.data < hj, c = cat(l.categoriaId); return `<div class="dx-it ${atr ? "late" : ""}"><div class="dt"><b>${l.data.slice(8)}</b><small>${MESES[Number(l.data.slice(5, 7)) - 1].slice(0, 3)}</small></div><div class="tx clk" data-act="editL" data-id="${l.id}"><b>${esc(l.descricao)}</b><small>${esc(c.nome)} · ${brl(l.valor)}${atr ? " · atrasada" : ""}</small></div><button class="btn" data-act="toggleL" data-id="${l.id}">${l.tipo === "receita" ? "Receber" : "Pagar"}</button></div>`; }).join("") || '<div class="empty">Nada pendente. Tudo em dia.</div>';
  const rk = porCategoria(despRank(P, desp)), top = rk.slice(0, 6), outras = r2(rk.slice(6).reduce((s, x) => s + x.v, 0)), segs = [...top.map(x => ({ id: x.id, n: x.c.nome, cor: x.c.cor, v: x.v })), ...(outras > 0 ? [{ id: null, n: "Outras", cor: "#90a4ae", v: outras }] : [])], tot = segs.reduce((s, x) => s + x.v, 0) || 1, R = 58, CC = 2 * Math.PI * R;
  let off = 0; const arcos = segs.map((x, i) => { const l = x.v / tot * CC, h = `<circle data-i="${i}" cx="80" cy="80" r="${R}" fill="none" stroke="${esc(x.cor)}" stroke-width="18" stroke-dasharray="${Math.max(0, l - 2).toFixed(1)} ${CC.toFixed(1)}" style="--c:${CC.toFixed(1)};animation:dxseg .8s cubic-bezier(.2,0,0,1) ${i * 80}ms both" transform="rotate(${(-90 + off / CC * 360).toFixed(1)} 80 80)"/>`; off += l; return h; }).join("");
  const dnut = segs.length ? `<div class="dx-dn" id="dxdn" data-tot="${esc(brl(tot))}"><svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="Despesas por categoria">${arcos}<text id="dxdl" x="80" y="76" text-anchor="middle" font-size="11" fill="var(--mut)">Total</text><text id="dxdv" x="80" y="95" text-anchor="middle" font-size="15" font-weight="600" fill="var(--ink)">${brl(tot)}</text></svg><div class="lgd">${segs.map((x, i) => `<div data-i="${i}" data-n="${esc(x.n)}" data-v="${esc(brl(x.v))}" ${x.id !== null ? `class="clk" data-act="det" data-k="cat" data-id="${esc(x.id)}"` : ""}><i style="background:${esc(x.cor)}"></i>${esc(x.n)}<span>${brl(x.v)}</span></div>`).join("")}</div></div>` : '<div class="empty">Sem despesas neste período.</div>';
  const ult = [...S.data.lancamentos].filter(l => l.data <= addDias(hj, 31)).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
  const tb = ult.map(l => { const c = l.tipo === "transferencia" ? { nome: "Transferência", cor: "#5b6ee0" } : cat(l.emprestimo ? "__emp" : l.categoriaId), st = l.cartaoId ? ["", "No cartão"] : l.efetivada ? ["ok", l.tipo === "receita" ? "Recebido" : "Pago"] : l.data < hj ? ["bad", "Atrasado"] : ["wn", l.tipo === "receita" ? "A receber" : "Pendente"];
    return `<tr class="click" data-act="editL" data-id="${l.id}"><td>${esc(l.descricao)}</td><td class="hs"><span style="color:${esc(c.cor)}">●</span> ${esc(c.nome)}</td><td class="hs">${dataBR(l.data).slice(0, 5)}</td><td><span class="dx-bd ${st[0]}">${st[1]}</span></td><td class="n ${l.tipo === "receita" ? "pos" : ""}">${l.tipo === "despesa" ? "-" : l.tipo === "receita" ? "+" : ""}${brl(l.valor)}</td></tr>`; }).join("");
  return `${avisoFechamento()}${avisoFixas()}<div class="pertop"><div class="seg per">${[["dia", "Diário"], ["semana", "Semanal"], ["mes", "Mensal"], ["ano", "Anual"]].map(([k, n]) => `<button class="${S.per === k ? "on" : ""}" data-act="per" data-v="${k}">${n}</button>`).join("")}</div><span class="mut">Resumo ${P.nome}: <b>${P.label}</b></span></div>
  <div class="dx"><div class="dx-k">${kpis}</div><div class="dx-g">
    <div class="card dx-c8"><h3>Receita ao longo do tempo</h3><p class="dx-sub">${esc(DXS.sub)}</p><div class="dx-leg" id="dxleg"></div><div class="dx-tot" id="dxtot"></div><div class="dx-wrap" id="dxcf"></div></div>
    <div class="card dx-c4"><h3>Orçamento do mês <button class="link" data-act="nav" data-v="orcamentos">ver</button></h3><p class="dx-sub">Quanto do planejado já foi usado</p>${orc}</div>
    <div class="card dx-c7"><h3>Contas em dia</h3><p class="dx-sub">Últimos 60 dias · passe o dedo ou o mouse nos quadrados</p><div class="dx-trk" id="dxtrk">${trk}</div><div class="dx-trkr"><span id="dxt1">${nOk + nBad ? Math.round(nOk / (nOk + nBad) * 100) + "% em dia" : "Sem contas no período"}</span><span>Hoje</span></div>
      <h3 style="margin-top:22px">Mapa de calor dos gastos</h3><p class="dx-sub">Dia da semana × últimas 12 semanas (pela data do lançamento)</p><div class="dx-heat">${heat}</div></div>
    <div class="card dx-c5"><h3>Objetivos <button class="link" data-act="nav" data-v="objetivos">ver</button></h3><p class="dx-sub">Quanto falta para cada meta</p><div class="dx-rings">${rings}</div>
      <h3 style="margin-top:22px">Próximos vencimentos <small class="mut" style="font-weight:400">${pend.length} pendente${pend.length === 1 ? "" : "s"}</small></h3><p class="dx-sub">Toque em Pagar para dar baixa</p><div>${venc}</div></div>
    <div class="card dx-c4"><h3>Despesas por categoria <button class="link" data-act="det" data-k="des">ver tudo</button></h3><p class="dx-sub">Passe o mouse para destacar</p>${dnut}</div>
    <div class="card dx-c8"><h3>Lançamentos <button class="link" data-act="nav" data-v="lancamentos">ver todos</button></h3><p class="dx-sub">Toque numa linha para abrir</p><div style="overflow:auto"><table><thead><tr><th>Descrição</th><th class="hs">Categoria</th><th class="hs">Data</th><th>Status</th><th class="n">Valor</th></tr></thead><tbody>${tb || '<tr><td colspan="5" class="empty">Nenhum lançamento ainda.</td></tr>'}</tbody></table></div></div>
    <h3 class="dx-hd">Mais detalhes</h3>${dxOriginais()}
  </div></div>`;
}
function dxChart(w) {
  const pts = DXS.pts, N = Math.max(1, pts.length - 1), W = Math.max(300, Math.round(w.clientWidth)), pq = W < 560, H = pq ? 230 : 320, L = pq ? 40 : 62, B = 26, T = 12;
  const D = [["Entradas", pts.map(p => p.r), "var(--pri)"], ["Saídas", pts.map(p => p.g), "var(--bad)", 1]], V = D.filter(d => !DXH.has(d[0]));
  const mxv = Math.max(...V.flatMap(d => d[1]), 10), raw = mxv / 5, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw), mx = step * 5, xs = i => L + i * (W - L - 14) / N, ys = v => T + (H - T - B) * (1 - v / mx);
  const soma = a => DXS.cum ? (a.at(-1) || 0) : a.reduce((s, x) => s + x, 0), somaR = a => a.reduce((s, x) => s + x, 0), meio = Math.floor(pts.length / 2), pc = a => !DXS.cum && pts.length >= 4 && somaR(a.slice(0, meio)) > 0 ? (somaR(a.slice(meio)) / somaR(a.slice(0, meio)) - 1) * 100 : null;
  $("#dxtot").innerHTML = D.map(([n, a, c, d]) => { const p = pc(a); return `<div><small class="mut">Total de ${n.toLowerCase()}</small><div><b>${brl(r2(soma(a)))}</b>${p == null ? "" : `<em style="color:${(p >= 0) !== !!d ? "var(--ok)" : "var(--bad)"}">${p >= 0 ? "+" : ""}${p.toFixed(0)}%</em>`}</div></div>`; }).join("");
  $("#dxleg").innerHTML = D.map(([n, a, c]) => `<button class="${DXH.has(n) ? "off" : ""}" data-n="${n}"><i style="background:${c}"></i>${n}</button>`).join("");
  let g = `<defs><linearGradient id="dxgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--pri)" stop-opacity=".38"/><stop offset="1" stop-color="var(--pri)" stop-opacity="0"/></linearGradient></defs>`;
  for (let i = 0; i <= 5; i++) { const v = step * i; g += `<line x1="${L}" x2="${W - 14}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${ys(v) + 4}" text-anchor="end" font-size="11" fill="var(--mut)">${pq ? "" : "R$ "}${dxK(v)}</text>`; }
  const every = Math.ceil(pts.length / (pq ? 6 : 12)); pts.forEach((p, i) => { if (i % every === 0) g += `<text x="${xs(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--mut)">${esc(p.lb)}</text>`; });
  const sm = p => { let d = `M${p[0]}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; const lo = Math.min(b[1], c[1]), hi = Math.max(b[1], c[1]), cl = y => Math.min(hi, Math.max(lo, y)); d += `C${b[0] + (c[0] - a[0]) / 6},${cl(b[1] + (c[1] - a[1]) / 6)} ${c[0] - (e[0] - b[0]) / 6},${cl(c[1] - (e[1] - b[1]) / 6)} ${c[0]},${c[1]}`; } return d; };
  const clampY = p => p.map(([x, y]) => [x, Math.min(ys(0), Math.max(T, y))]);
  V.forEach(([n, a, c, d]) => { const p = clampY(a.map((v, i) => [xs(i), ys(v)])); if (p.length < 2) return; if (!d) g += `<path class="dx-ar" d="${sm(p)}L${xs(N)},${H - B}L${xs(0)},${H - B}Z" fill="url(#dxgr)"/>`; g += `<path class="dx-ln ${d ? "dsh" : ""}" pathLength="1" stroke="${c}" d="${sm(p)}"/>`; });
  g += `<line id="dxcl" y1="${T}" y2="${H - B}" stroke="var(--mut)" stroke-dasharray="3 3" opacity="0"/>` + V.map(([n, a, c]) => a.map((v, i) => `<circle class="pt d${i}" cx="${xs(i)}" cy="${ys(v)}" r="${pts.length > 20 ? 2.5 : 4}" fill="var(--card)" stroke="${c}" stroke-width="2.2"/>`).join("")).join("");
  w.innerHTML = `<svg class="dx-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Entradas e saídas ao longo do tempo">${g}</svg><div class="dx-tip" id="dxtip"></div>`;
  const sv = w.querySelector("svg"), tip = $("#dxtip"), r0 = pts.length > 20 ? 2.5 : 4;
  sv.onpointermove = e => { const r = sv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, i = Math.max(0, Math.min(N, Math.round((x - L) / ((W - L - 14) / N))));
    $("#dxcl").setAttribute("x1", xs(i)); $("#dxcl").setAttribute("x2", xs(i)); $("#dxcl").setAttribute("opacity", 1); sv.querySelectorAll("circle.pt").forEach(c => c.setAttribute("r", c.classList.contains("d" + i) ? r0 + 2.5 : r0));
    tip.innerHTML = `<b>${esc(pts[i].tt)}</b>` + V.map(([n, a, c]) => `<div><span><i style="background:${c}"></i>${n}</span><span>${brl(a[i])}</span></div>`).join(""); tip.style.opacity = 1;
    tip.style.left = Math.min(r.width - tip.offsetWidth - 4, Math.max(4, xs(i) / W * r.width + 12)) + "px"; tip.style.top = "10px"; };
  sv.onpointerleave = () => { tip.style.opacity = 0; $("#dxcl").setAttribute("opacity", 0); sv.querySelectorAll("circle.pt").forEach(c => c.setAttribute("r", r0)); };
  $$("#dxleg button").forEach(b => b.onclick = () => { DXH.has(b.dataset.n) ? DXH.delete(b.dataset.n) : DXH.add(b.dataset.n); dxChart(w); });
}
function posDX(main) {
  const w = $("#dxcf", main); if (w) { dxChart(w); let lw = w.clientWidth; new ResizeObserver(() => { if (Math.abs(w.clientWidth - lw) > 8) { lw = w.clientWidth; dxChart(w); } }).observe(w); }
  const trk = $("#dxtrk", main); if (trk) { const t1 = $("#dxt1", main), base = t1.textContent, rd = e => { const b = e.target.closest("b[data-t]"); if (b) t1.textContent = b.dataset.t; }; trk.onpointerover = rd; trk.onfocusin = rd; trk.onpointerleave = () => { t1.textContent = base; }; }
  const dn = $("#dxdn", main); if (dn) { const hl = k => { dn.querySelectorAll("circle").forEach(c => { c.style.opacity = k == null || c.dataset.i === k ? 1 : .25; c.style.strokeWidth = c.dataset.i === k ? 22 : 18; }); dn.querySelectorAll(".lgd div").forEach(d => d.classList.toggle("h", d.dataset.i === k));
    const d = k == null ? null : dn.querySelector(`.lgd div[data-i="${k}"]`); $("#dxdl").textContent = d ? d.dataset.n : "Total"; $("#dxdv").textContent = d ? d.dataset.v : dn.dataset.tot; };
    dn.onpointerover = e => { const t = e.target.closest("[data-i]"); if (t) hl(t.dataset.i); }; dn.onpointerleave = () => hl(null); }
}
/* busca rápida (Ctrl+K): páginas, ações e lançamentos */
let DXSEL = 0;
function dxPalAbrir() { const p = $("#dxpal"); if (!p) return; p.innerHTML = `<div class="dx-ov" data-act="dxPalFecha"></div><div class="dx-pal" role="dialog" aria-label="Buscar"><input id="dxpi" placeholder="Buscar página, ação ou lançamento…" autocomplete="off" aria-label="Buscar"><ul id="dxpl"></ul></div>`; p.classList.add("on"); dxPalLista(""); $("#dxpi").focus(); }
function dxPalFechar() { const p = $("#dxpal"); if (p) { p.classList.remove("on"); p.innerHTML = ""; } }
function dxPalLista(q) {
  const n = nrm(q.trim()), ok = t => !n || nrm(t).includes(n), g = [];
  const paginas = NAV.filter(([k, nome]) => ok(nome)).map(([k, nome]) => `<li data-act="nav" data-v="${k}">${ico(k)}<span>${esc(nome)}</span></li>`);
  const acoes = [["novo", "Novo lançamento"], ["dark", "Alternar tema claro/escuro"], ["priv", "Modo privado (esconder valores)"]].filter(([a, t]) => ok(t)).map(([a, t]) => `<li data-act="${a}"><span>${t}</span></li>`);
  const ls = n.length >= 2 ? S.data.lancamentos.filter(l => nrm(l.descricao || "").includes(n)).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6).map(l => `<li data-act="editL" data-id="${l.id}"><span>${esc(l.descricao)}</span><small>${dataBR(l.data)} · ${l.tipo === "despesa" ? "-" : ""}${brl(l.valor)}</small></li>`) : [];
  const sec = (t, a) => a.length ? `<li class="gl" aria-hidden="true">${t}</li>${a.join("")}` : "";
  $("#dxpl").innerHTML = sec("Lançamentos", ls) + sec("Ir para", paginas) + sec("Ações", acoes) || '<li class="gl">Nada encontrado</li>'; DXSEL = 0; dxPalSel();
}
const dxPalSel = () => $$("#dxpl li[data-act]").forEach((l, i) => { l.classList.toggle("s", i === DXSEL); if (i === DXSEL) l.scrollIntoView({ block: "nearest" }); });
document.addEventListener("keydown", e => {
  if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey && !e.altKey && $("#app") && !$("#modal").innerHTML.trim() && !$("#modal2").innerHTML.trim() && !$("#dxpal")?.classList.contains("on") && !e.target.closest?.("input,textarea,select,[contenteditable]")) { e.preventDefault(); A.novo({}); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dxPalAbrir(); return; }
  if (!$("#dxpal")?.classList.contains("on")) return;
  const n = $$("#dxpl li[data-act]").length;
  if (e.key === "Escape") dxPalFechar(); else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); DXSEL = (DXSEL + (e.key === "ArrowDown" ? 1 : -1) + n) % (n || 1); dxPalSel(); }
  else if (e.key === "Enter") { e.preventDefault(); $$("#dxpl li[data-act]")[DXSEL]?.click(); }
});
document.addEventListener("input", e => { if (e.target.id === "dxpi") dxPalLista(e.target.value); });
document.addEventListener("click", e => { if (e.target.closest("#dxpal li[data-act]")) setTimeout(dxPalFechar, 0); if (!e.target.closest(".dx-meb")) $("#dxpop")?.classList.remove("on"); });
document.addEventListener("change", e => { if (e.target.id !== "dxfile") return; const f = e.target.files[0]; e.target.value = ""; if (!f) return; const im = new Image();
  im.onload = async () => { const c = document.createElement("canvas"); c.width = c.height = 160; const m = Math.min(im.width, im.height); c.getContext("2d").drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 160, 160); URL.revokeObjectURL(im.src);
    await store.set("config", "perfil", { ...(by("config", "perfil") || {}), foto: c.toDataURL("image/jpeg", .85) }); toast("Foto atualizada."); }; im.src = URL.createObjectURL(f); });
function tabContas(rs, curto, act = "editConta", rng = { ini: `${S.mes}-01`, fim: `${S.mes}-31` }) {
  if (!rs.length) return '<div class="empty">Nenhuma conta cadastrada.</div>';
  const T = k => r2(rs.reduce((s, x) => s + x[k], 0)), td = (v, c = "", a = "") => `<td class="${c}" ${a}>${brl(v)}</td>`, lk = (x, t) => `data-act="detConta" data-id="${x.c.id}" data-t="${t}" data-ini="${rng.ini}" data-fim="${rng.fim}" title="Toque para ver os lançamentos"`;
  return `<div style="overflow:auto"><table><thead><tr><th>Descrição</th>${curto ? "" : '<th class="hs">Saldo inicial</th>'}<th>Receitas</th><th>Despesas</th>${curto ? "" : '<th class="hs">Transf. créd.</th><th class="hs">Transf. déb.</th>'}<th>Saldo</th><th class="hs">Previsto</th></tr></thead>
  <tbody>${rs.map(x => `<tr class="click" data-act="${act}" data-id="${x.c.id}"><td><div class="who">${curto ? "" : '<span class="grip" data-act="nada" title="Arrastar para reordenar" aria-label="Arrastar para reordenar">⠿</span>'}${av(ini(x.c.nome), x.c.cor)}${esc(x.c.nome)}</div></td>${curto ? "" : td(x.inicial, "hs " + cls(x.inicial))}${td(x.rec, "lkc pos", lk(x, "rec"))}${td(x.des, "lkc neg", lk(x, "des"))}${curto ? "" : td(x.tc, "hs") + td(x.td, "hs")}${td(x.saldo, "b " + cls(x.saldo))}${td(x.previsto, "hs " + cls(x.previsto))}</tr>`).join("")}</tbody>
  <tfoot><tr><td>Total</td>${curto ? "" : td(T("inicial"), "hs")}${td(T("rec"))}${td(T("des"))}${curto ? "" : td(T("tc"), "hs") + td(T("td"), "hs")}${td(T("saldo"))}${td(T("previsto"), "hs")}</tr></tfoot></table></div>`;
}
function barrasConta(c, modo) {
  const mv = movimentos(c.id).filter(x => x.ok && (x.t === "r" || x.t === "d")), m = S.mes, ini0 = `${m}-01`;
  let grupos = [];
  if (modo === "dia") { const n = ultimoDia(m); grupos = Array.from({ length: n }, (_, i) => ({ k: `${m}-${pad(i + 1)}`, lb: String(i + 1), tt: dataBR(`${m}-${pad(i + 1)}`) })); }
  else if (modo === "semana") { let d = addDias(ini0, -new Date(ini0 + "T12:00").getDay()); const fimM = `${m}-${pad(ultimoDia(m))}`; while (d <= fimM) { const f = addDias(d, 6); grupos.push({ k: d, f, lb: dataBR(d).slice(0, 5), tt: `${dataBR(d).slice(0, 5)} a ${dataBR(f).slice(0, 5)}` }); d = addDias(d, 7); } }
  else grupos = Array.from({ length: 6 }, (_, i) => { const ym = addMes(m, i - 5); return { k: ym, lb: MESES[Number(ym.slice(5)) - 1].slice(0, 3).toLowerCase(), tt: MESES[Number(ym.slice(5)) - 1] + " " + ym.slice(0, 4) }; });
  const idx = x => modo === "dia" ? grupos.findIndex(g => g.k === x.d) : modo === "semana" ? grupos.findIndex(g => x.d >= g.k && x.d <= g.f) : grupos.findIndex(g => g.k === ymOf(x.d));
  grupos.forEach(g => { g.r = 0; g.d = 0; }); mv.forEach(x => { const i = idx(x); if (i < 0) return; if (x.t === "r") grupos[i].r += x.v; else grupos[i].d += -x.v; });
  const max = Math.max(...grupos.map(g => Math.max(g.r, g.d)), 1), W = 420, H = 170, base = H - 22, slot = (W - 12) / grupos.length, bw = Math.max(2, Math.min(18, (slot - 3) / 2)), y = v => base - v / max * (base - 14);
  const cada = modo === "dia" ? 5 : 1;
  const g = grupos.map((gr, i) => { const cx = 6 + slot * i + slot / 2, tt = `${gr.tt} · Receitas ${brl(gr.r)} · Despesas ${brl(gr.d)}`;
    return `<g><rect x="${(cx - slot / 2).toFixed(1)}" y="0" width="${slot.toFixed(1)}" height="${base}" fill="transparent"><title>${esc(tt)}</title></rect>${gr.r ? `<rect x="${(cx - bw - .5).toFixed(1)}" y="${y(gr.r).toFixed(1)}" width="${bw.toFixed(1)}" height="${(base - y(gr.r)).toFixed(1)}" rx="2" fill="#2e9e5b"/>` : ""}${gr.d ? `<rect x="${(cx + .5).toFixed(1)}" y="${y(gr.d).toFixed(1)}" width="${bw.toFixed(1)}" height="${(base - y(gr.d)).toFixed(1)}" rx="2" fill="#d9483b"/>` : ""}${i % cada === 0 || i === grupos.length - 1 ? `<text x="${cx.toFixed(1)}" y="${H - 7}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${gr.lb}</text>` : ""}</g>`; }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><line x1="6" y1="${base}" x2="${W - 6}" y2="${base}" stroke="currentColor" opacity=".2"/><text x="6" y="9" font-size="8" fill="currentColor" opacity=".55">máx. ${brl(max)}</text>${g}</svg>
  <div class="sum" style="margin-top:2px"><span><i class="lg" style="background:#2e9e5b"></i>Receitas</span><span><i class="lg" style="background:#d9483b"></i>Despesas</span></div>`;
}
function paginaConta(c) {
  const m = S.mes, mesNome = MESES[Number(m.slice(5)) - 1].toLowerCase(), r = resumoConta(c, m), tp = S.contaAba === "receita" ? "receita" : "despesa", modo = ["dia", "semana", "mes"].includes(S.contaGr) ? S.contaGr : "dia";
  const ls = S.data.lancamentos.filter(l => !l.cartaoId && l.contaId === c.id && l.tipo === tp && ymOf(l.data) === m).sort((a, b) => b.data.localeCompare(a.data));
  const fats = tp === "despesa" ? S.data.cartoes.flatMap(k => Object.entries(k.pagas || {}).filter(([, p]) => p.contaId === c.id && ymOf(p.data) === m).map(([ym, p]) => ({ k, ym, p }))) : [];
  const rk = porCategoria(ls), tot = r2(total(ls) + fats.reduce((a, x) => a + x.p.valor, 0)), rec = tp === "receita";
  const pizzaSegs = rk.map(x => ({ nome: x.c.icone + " " + x.c.nome, cor: x.c.cor, v: x.v })); if (fats.length) pizzaSegs.push({ nome: "💳 Faturas de cartão", cor: "#5b6ee0", v: r2(fats.reduce((a, x) => a + x.p.valor, 0)) });
  return `<div class="tools"><button class="pill" data-act="voltarConta">‹ Contas</button><h2 style="flex:1;min-width:140px">${esc(c.nome)}</h2><button class="btn ghost" data-act="editConta" data-id="${c.id}">Editar</button></div>
  <div class="stats" style="margin-bottom:14px">${statBox("#3b7ddd", "🏦", r.saldo, "Saldo em " + mesNome, cls(r.saldo))}${statBox("#2e9e5b", "＋", r.rec, "Receitas em " + mesNome)}${statBox("#d9483b", "－", r.des, "Despesas em " + mesNome, "neg")}${statBox("#f29a38", "⏳", r.previsto, "Previsto no fim do mês")}</div>
  <div class="tabs" style="margin-bottom:14px"><button class="d ${tp === "despesa" ? "on" : ""}" data-act="contaAba" data-v="despesa">Despesas</button><button class="rc ${rec ? "on" : ""}" data-act="contaAba" data-v="receita">Receitas</button></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
    <div class="card"><h3>${rec ? "Receitas" : "Despesas"} por categoria</h3>${pizzaSegs.length ? donut(pizzaSegs, brl(tot)) : '<div class="empty">Sem lançamentos neste mês.</div>'}</div>
    <div class="card"><h3>Receitas e despesas <span class="seg" style="margin-left:auto">${[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map(([k, t]) => `<button class="${modo === k ? "on" : ""}" data-act="contaGr" data-v="${k}">${t}</button>`).join("")}</span></h3>${barrasConta(c, modo)}</div>
    <div class="card"><h3>${rec ? "Receitas" : "Despesas"} de ${mesNome}</h3>${ls.map(l => linha(l)).join("")}${fats.map(x => `<div class="row">${av("💳", x.k.cor)}<div class="tx"><div>Fatura ${esc(x.k.nome)}</div><small>${dataBR(x.p.data)} · pagamento de fatura</small></div><b class="neg">${brl(x.p.valor)}</b></div>`).join("") || ""}${ls.length || fats.length ? `<div class="sum">${ls.length + fats.length} ${ls.length + fats.length === 1 ? "lançamento" : "lançamentos"} · total <b class="${rec ? "pos" : "neg"}">${brl(tot)}</b></div>` : '<div class="empty">Nenhum lançamento neste mês.</div>'}</div>
  </div>`;
}
V.contas = () => { const aberta = S.conta && by("contas", S.conta); if (aberta) return paginaConta(aberta);
  return `<div class="tools"><h2 style="flex:1">Contas</h2><button class="btn" data-act="editConta">Nova conta</button></div>
  <div class="card">${tabContas(contasOrd().map(c => ({ c, ...resumoConta(c, S.mes) })), false, "abrirConta")}<div class="sum">Toque em uma conta para ver gastos, receitas e gráficos. Arraste pelo botão ⠿ à esquerda para mudar a ordem.</div></div>`; };

const sub = l => {
  const onde = l.cartaoId ? by("cartoes", l.cartaoId)?.nome : by("contas", l.contaId)?.nome;
  if (l.tipo === "transferencia") return `${esc(onde || "?")} → ${esc(by("contas", l.contaDestinoId)?.nome || "?")}`;
  if (l.reembolso) return ["Pagamento recebido", onde].filter(Boolean).map(esc).join(" · ");
  if (l.emprestimo) return ["Empréstimo", l.vencimento ? "pagar até " + dataBR(l.vencimento) : "", onde, by("pessoas", l.pessoaId)?.nome].filter(Boolean).map(esc).join(" · ");
  return [(l.nota ? "📎 " : "") + cat(l.categoriaId).nome + (l.subgrupo ? " › " + l.subgrupo : ""), onde, by("pessoas", l.pessoaId)?.nome, l.veiculoId ? "🚗 " + (by("veiculos", l.veiculoId)?.nome || "") + (l.km ? " · " + Number(l.km).toLocaleString("pt-BR") + " km" : "") + (l.litros ? " · " + String(l.litros).replace(".", ",") + " L" + (l.cheio === false ? " (parcial)" : "") : "") : "", l.parcelas ? `${l.parcela}/${l.parcelas}${l.projetada ? " (prevista)" : ""}` : l.recorrencia === "fixa" ? "fixa" : ""].filter(Boolean).map(esc).join(" · ");
};
const fatHint = l => l.cartaoId && modoFatura() && fatMes(l) !== ymOf(l.data) ? ` · <b>fatura de ${MESES[Number(fatMes(l).slice(5)) - 1].toLowerCase()}</b>` : "";
const altTxt = l => { if (!l.alteradoEm) return ""; const d = new Date(l.alteradoEm); if (isNaN(d)) return ""; const p = n => String(n).padStart(2, "0"); return ` · <span class="alt" title="Última alteração">✎ ${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)} ${p(d.getHours())}:${p(d.getMinutes())}</span>`; };
const linha = (l, sel) => {
  const c = l.tipo === "transferencia" ? { icone: "⇄", cor: "#5b6ee0" } : l.reembolso ? { icone: "↩", cor: by("pessoas", l.pessoaId)?.cor || "#2e9e5b" } : cat(l.emprestimo ? "__emp" : l.categoriaId);
  const sinal = l.tipo === "receita" ? "pos" : l.tipo === "despesa" ? "neg" : "";
  if (sel instanceof Set) return `<div class="row ${sel.has(l.id) ? "selr" : ""}" data-act="selL" data-id="${l.id}"><span class="ck ${sel.has(l.id) ? "on" : ""}">✓</span>${av(c.icone, c.cor)}<div class="tx"><div>${esc(l.descricao)}${l.estornado ? ` <small class="mut">↩ estornado ${brl(l.estornado)}</small>` : ""}</div><small>${sub(l)}${fatHint(l)}${altTxt(l)}</small></div><span class="val ${l.valor < 0 ? "pos" : sinal}">${l.tipo === "despesa" ? (l.valor < 0 ? "+" : "-") : ""}${brl(Math.abs(l.valor))}</span></div>`;
  return `<div class="row" data-act="editL" data-id="${l.id}">${av(c.icone, c.cor)}<div class="tx"><div>${esc(l.descricao)}</div><small>${sub(l)}${fatHint(l)}${altTxt(l)}</small></div>
  <span class="val ${l.valor < 0 ? "pos" : sinal}">${l.tipo === "despesa" ? (l.valor < 0 ? "+" : "-") : ""}${brl(Math.abs(l.valor))}</span>${l.cartaoId ? '<span class="ck" style="border:0;color:var(--mut)">💳</span>' : `<button class="ck ${l.efetivada ? "on" : ""}" data-act="toggleL" data-id="${l.id}" title="Efetivada">✓</button>`}</div>`;
};
function lancFiltrados() {
  const q = S.busca.toLowerCase();
  let arr = S.data.lancamentos.filter(l => mesComp(l) === S.mes);
  if (S.filtro === "pendentes") arr = arr.filter(l => !l.efetivada && !l.cartaoId);
  else if (S.filtro !== "todos") arr = arr.filter(l => l.tipo === S.filtro);
  if (q) arr = arr.filter(l => (l.descricao + " " + cat(l.categoriaId).nome + " " + (l.subgrupo || "")).toLowerCase().includes(q));
  // sem registro de alteração (lançamentos antigos): usa a data da compra como referência
  if (S.ordem === "alteracao") return arr.sort((a, b) => (b.alteradoEm || b.data).localeCompare(a.alteradoEm || a.data) || b.data.localeCompare(a.data));
  return arr.sort((a, b) => b.data.localeCompare(a.data) || a.descricao.localeCompare(b.descricao));
}
function listaLanc() {
  const arr = lancFiltrados(), sel = S.sel, edit = arr.filter(l => l.tipo !== "transferencia");
  if (!arr.length) return '<div class="empty">Nenhum lançamento. Toque em + para adicionar.</div>';
  let h = sel ? `<div class="selbar"><b>${sel.size} ${sel.size === 1 ? "selecionado" : "selecionados"}</b><span class="sp"></span><button class="link" data-act="selTodos">${edit.every(l => sel.has(l.id)) ? "Desmarcar todos" : "Marcar todos"} (${edit.length})</button><button class="btn" data-act="selAplicar" ${sel.size ? "" : "disabled"}>Alterar grupo / subgrupo</button></div>` : "", d = "";
  for (const l of arr) { if (S.ordem === "data" && l.data !== d) { d = l.data; h += `<div class="day">${dataBR(d)}</div>`; } h += l.tipo === "transferencia" && sel ? linha(l) : linha(l, sel); }
  const rec = total(arr.filter(l => l.tipo === "receita")), des = total(arr.filter(l => l.tipo === "despesa"));
  return h + `<div class="sum"><span>Receitas: <b class="pos">${brl(rec)}</b></span><span>Despesas: <b class="neg">${brl(des)}</b></span><span>Resultado: <b class="${cls(rec - des)}">${brl(rec - des)}</b></span></div>`;
}
V.lancamentos = () => `<div class="tools">${[["todos", "Todos"], ["despesa", "Despesas"], ["receita", "Receitas"], ["transferencia", "Transf."], ["pendentes", "Pendentes"]].map(([k, n]) => `<button class="pill ${S.filtro === k ? "on" : ""}" data-act="filtro" data-v="${k}">${n}</button>`).join("")}
  <input class="search" id="busca" placeholder="Pesquisar" value="${esc(S.busca)}"><span class="seg ord" title="Como ordenar a lista">${[["alteracao", "Última alteração"], ["data", "Data da compra"]].map(([k, n]) => `<button class="pill ${S.ordem === k ? "on" : ""}" data-act="ordemL" data-v="${k}">${n}</button>`).join("")}</span><button class="pill ${S.sel ? "on" : ""}" data-act="selModo" title="Selecionar vários lançamentos para trocar o grupo e o subgrupo de uma vez">☑ Selecionar</button></div><div class="card" id="lista">${listaLanc()}</div>`;

function stFatura(c, m = S.mes) {
  const paga = c.pagas?.[m], ft = fatTotal(c.id, m), fech = fechData(c, m), venc = dataNoMes(m, c.vencimento || 10), fechada = hoje() > fech;
  const tags = `<span class="tag" style="background:${fechada ? "#5b6ee0" : "#3b7ddd"}">${fechada ? "🔒 Fechada" : "Aberta"}</span> ` +
    (paga && ft - paga.valor > 0.005 ? `<span class="tag" style="background:#f29a38" title="Entraram compras depois do pagamento">✓ Paga · falta ${brl(r2(ft - paga.valor))}</span>` : paga ? '<span class="tag" style="background:#2e9e5b">✓ Paga</span>' : ft > 0 ? `<span class="tag" style="background:${hoje() > venc ? "#d9483b" : "#f29a38"}">${hoje() > venc ? "Não paga · vencida" : "Não paga"}</span>` : '<span class="tag" style="background:#90a4ae">Sem gastos</span>');
  return { paga, ft, fech, venc, fechada, tags };
}
function paginaCartao(c) {
  const m = S.mes, st = stFatura(c), ab = emAberto(c), disp = r2((c.limite || 0) - ab), mesNome = MESES[Number(m.slice(5)) - 1].toLowerCase();
  const it = fatItens(c.id, m).sort((a, b) => b.data.localeCompare(a.data) || a.descricao.localeCompare(b.descricao)), rk = porCategoria(it);
  const maiores = [...it].sort((a, b) => b.valor - a.valor).slice(0, 8).map(l => ({ c: { nome: l.descricao, cor: cat(l.categoriaId).cor }, v: l.valor, p: l.valor / (st.ft || 1) * 100 }));
  return `<div class="tools"><button class="pill" data-act="voltarCartao">‹ Cartões</button><h2 style="flex:1;min-width:140px">${esc(c.nome)}</h2>
    <button class="btn" data-act="novo" data-cartao="${c.id}">+ Despesa</button><button class="btn ghost" data-act="importar" data-id="${c.id}">⬆ Importar</button><button class="btn ghost" data-act="estorno" data-id="${c.id}">↩ Estorno</button><button class="btn ghost" data-act="editCartao" data-id="${c.id}">Editar</button></div>
  <div class="stats" style="margin-bottom:14px">${statBox("#5b6ee0", "💳", c.limite || 0, "Limite")}${statBox("#f29a38", "⏳", ab, "Em aberto (total)")}${statBox("#2e9e5b", "✓", disp, "Limite disponível", disp < 0 ? "neg" : "")}${statBox("#d9483b", "－", st.paga ? st.paga.valor : st.ft, `Fatura de ${mesNome}`, st.paga ? "" : "neg")}</div>
  <div class="mut" style="margin:-6px 0 14px;font-size:13px">Em aberto: ${abertoTxt(c)}</div>
  <div class="card" style="margin-bottom:14px"><h3>Fatura de ${mesNome} <span>${st.tags}</span></h3>
    <div class="tri"><div><small>Fechamento</small>${dataBR(st.fech)}</div><div><small>Vencimento</small>${dataBR(st.venc)}</div><div><small>Valor</small><b>${brl(st.paga ? st.paga.valor : st.ft)}</b></div></div>
    <div class="dash-l" style="border-top:1px dashed var(--line);margin:10px 0"></div>
    ${st.paga ? `<div class="ft2"><span class="pos b">✓ Paga em ${dataBR(st.paga.data)}</span><span>com a conta <b>${esc(by("contas", st.paga.contaId)?.nome || "?")}</b> · ${brl(st.paga.valor)}</span><span class="sp"></span><button class="btn ghost" data-act="reabrir" data-id="${c.id}">Reabrir fatura</button></div>`
      : st.ft > 0 ? `<div class="ft2"><span class="${hoje() > st.venc ? "neg b" : "mut"}">${hoje() > st.venc ? "Fatura vencida e ainda não paga." : "Ainda não paga."}</span><span class="sp"></span><button class="btn" data-act="pagar" data-id="${c.id}">Registrar pagamento</button></div>` : '<div class="mut">Nenhum gasto nesta fatura.</div>'}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start">
    <div class="card"><h3>Gastos por categoria</h3>${donut(rk.map(r => ({ nome: r.c.icone + " " + r.c.nome, cor: r.c.cor, v: r.v, attr: `data-act="cartSub" data-card="${c.id}" data-id="${esc(r.id)}"` })), brl(st.ft))}</div>
    <div class="card"><h3>Maiores gastos</h3>${barras(maiores)}</div>
    <div class="card"><h3>Gastos da fatura <button class="link" data-act="novo" data-cartao="${c.id}">+ novo</button></h3>${it.map(l => `<div class="row" data-act="editL" data-id="${l.id}">${av(cat(l.categoriaId).icone, cat(l.categoriaId).cor)}<div class="tx"><div>${esc(l.descricao)}</div><small>${dataBR(l.data)} · ${sub(l)}</small></div><b class="neg">${brl(l.valor)}</b></div>`).join("") || '<div class="empty">Nenhum gasto nesta fatura.</div>'}
      ${it.length ? `<div class="sum">${it.length} ${it.length === 1 ? "gasto" : "gastos"} · total <b class="neg">${brl(st.ft)}</b></div>` : ""}</div>
  </div>`;
}
const itensCartoes = (cid, ym = S.mes) => S.data.lancamentos.filter(l => l.cartaoId && (!cid || l.cartaoId === cid) && fatMes(l) === ym);
function graficosCartoes(cid) {
  const m = S.mes, it = itensCartoes(cid, m), tot = total(it), rk = porCategoria(it), cs = S.data.cartoes;
  const porC = cs.map(c => ({ id: c.id, c: { nome: c.nome, cor: c.cor }, v: fatTotal(c.id, m) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
  porC.forEach(x => x.p = x.v / (tot || 1) * 100);
  return { tot, porC, pizza: donut(rk.map(r => ({ nome: r.c.icone + " " + r.c.nome, cor: r.c.cor, v: r.v, attr: `data-act="cartSub" data-card="${cid || ""}" data-id="${esc(r.id)}"` })), brl(tot)) };
}
V.cartoes = () => {
  const m = S.mes, cs = S.data.cartoes, aberto = S.cartao && by("cartoes", S.cartao);
  if (aberto) return paginaCartao(aberto);
  const cards = cs.map(c => {
    const ab = emAberto(c), disp = r2((c.limite || 0) - ab), st = stFatura(c);
    return `<div class="card pcard" data-act="abrirCartao" data-id="${c.id}"><div class="hd">${av(ini(c.nome), c.cor)}<div class="tx"><b>${esc(c.nome)}</b><small>${esc(c.bandeira || "Cartão de crédito")}</small></div>
      <button class="link mais" data-act="novo" data-cartao="${c.id}" title="Nova despesa">+</button><button data-act="editCartao" data-id="${c.id}" title="Editar">${ico("mais")}</button></div>
      <div class="tri"><div><small>Limite</small>${brl(c.limite || 0)}</div><div><small>Em aberto (total)</small>${brl(ab)}</div><div><small>Limite disp.</small><span class="${disp < 0 ? "neg" : ""}">${brl(disp)}</span></div></div>
      <div class="prog"><i style="width:${Math.min(100, c.limite ? ab / c.limite * 100 : 0)}%;background:${esc(c.cor)}"></i></div><small class="mut" style="display:block;margin-top:6px">${abertoTxt(c)}</small>
      <div class="tri" style="margin-top:12px"><div><small>Conta</small>${esc(by("contas", c.contaId)?.nome || "-")}</div><div><small>Fechamento</small>${dataBR(st.fech).slice(0, 5)}</div><div><small>Vencimento</small>${dataBR(st.venc).slice(0, 5)}</div></div>
      <div class="dash-l"></div><div class="fat"><span>Fatura de ${MESES[Number(m.slice(5)) - 1].toLowerCase()}</span><b class="${st.paga ? "" : st.ft > 0 ? "neg" : ""}">${brl(st.paga ? st.paga.valor : st.ft)}</b></div>
      <div class="ft" style="flex-wrap:wrap"><span>${st.tags}</span></div>
      ${st.paga ? `<div class="emp pos">Paga em ${dataBR(st.paga.data)} · conta ${esc(by("contas", st.paga.contaId)?.nome || "?")}</div>` : ""}
      <div class="ft" style="flex-wrap:wrap"><button class="link" data-act="importar" data-id="${c.id}" title="Importar arquivo OFX, CSV ou XLS">⬆ Importar</button><button class="link" data-act="estorno" data-id="${c.id}" title="Registrar uma compra estornada neste cartão">↩ Estorno</button>
      ${st.paga ? `<button class="link" data-act="reabrir" data-id="${c.id}">Reabrir fatura</button>` : st.ft > 0 ? `<button class="link" data-act="pagar" data-id="${c.id}">Registrar pagamento</button>` : ""}</div></div>`;
  }).join("");
  const disp = r2(cs.reduce((s, c) => s + (c.limite || 0) - emAberto(c), 0)), fat = r2(cs.reduce((s, c) => s + fatTotal(c.id, m), 0));
  return `<div class="tools"><h2 style="flex:1">Cartões</h2><button class="btn" data-act="editCartao">Novo cartão</button></div>
  ${cs.length ? `<div class="grid cc">${cards}</div><div class="sum"><span>Limite disponível: <b>${brl(disp)}</b></span><span>Total de faturas no mês: <b>${brl(fat)}</b></span></div>${(() => { const g = graficosCartoes(""); return `<div class="stats" style="margin:14px 0">${statBox("#d9483b", "💳", g.tot, "Gasto no cartão de crédito em " + MESES[Number(m.slice(5)) - 1].toLowerCase())}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start"><div class="card"><h3>Gastos por cartão</h3>${g.porC.length ? barrasCartoes(g.porC) : '<div class="empty">Sem gastos nas faturas deste mês.</div>'}</div>
  <div class="card"><h3>Gastos por categoria <span class="mut" style="font-weight:400;font-size:12px">toque para ver as subcategorias</span></h3>${g.pizza}</div></div>`; })()}<div class="sum">Toque em um cartão para ver os gastos, os gráficos e registrar o pagamento da fatura.</div>` : '<div class="card empty">Nenhum cartão cadastrado.</div>'}`;
};

const lancFixa = (f, ym = S.mes) => S.data.lancamentos.find(l => l.fixaId === f.id && l.mesRef === ym);
function statusFixa(f, ym = S.mes) {
  const l = lancFixa(f, ym), venc = l?.vencimento || dataNoMes(ym, f.dia || 10), dm = d => dataBR(d).slice(0, 5), atras = venc < hoje();
  if (l?.cartaoId) return { k: 3, l, venc, txt: `No cartão ${by("cartoes", l.cartaoId)?.nome || ""} · fatura de ${MESES[Number(fatMes(l).slice(5)) - 1].toLowerCase()}`, tag: "No cartão", cor: "#5b6ee0", pend: false };
  if (l?.efetivada) return { k: 3, l, venc, txt: `Paga em ${dm(l.data)}`, tag: "Paga", cor: "#2e9e5b", pend: false };
  const pend = ym <= ymOf(hoje());
  if (l) return { k: atras ? 0 : 1, l, venc, txt: `${atras ? "Venceu" : "Vence"} em ${dm(venc)}`, tag: atras ? "Atrasada" : "A pagar", cor: atras ? "#d9483b" : "#f29a38", pend };
  return { k: atras ? 0 : 2, l, venc, txt: `Falta lançar · ${atras && pend ? "venceu" : "vence"} dia ${pad(Number(venc.slice(8)))}`, tag: "Lançar", cor: atras && pend ? "#d9483b" : "#3b7ddd", pend };
}
const fixasMes = (ym = S.mes) => S.data.fixas.map(f => ({ f, ...statusFixa(f, ym) })).sort((a, b) => b.venc.localeCompare(a.venc) || a.f.nome.localeCompare(b.f.nome));
const ehAssin = f => nrm(f.subgrupo || "") === "assinaturas digitais";
const FIX_ABAS = [["Contas fixas", f => !ehAssin(f), "Cadastre água, luz, internet… e o app lembra você todo mês."], ["Assinaturas digitais", ehAssin, "Cadastre Netflix, Spotify… (subgrupo “Assinaturas digitais”) e acompanhe todo mês."]];
const fixTab = () => { try { const n = Number(localStorage.getItem("fixTab")); return n === 1 || n === 2 ? n : 0; } catch { return 0; } };
const ASSIN_G = [["streamers", "🎬 Streamers"], ["ia", "🤖 IA"], ["ferramentas", "🛠️ Ferramentas"]];
const assinMapa = () => by("config", "assin")?.map || {};
const assinPalpite = n => /netflix|spotify|disney|hbo|\bmax\b|prime|amazon|youtube|globoplay|deezer|apple ?tv|paramount|star\+?|crunchyroll|telecine|premiere|twitch|tidal|music|filme|stream/.test(nrm(n)) ? "streamers" : /chat ?gpt|openai|claude|anthropic|gemini|copilot|midjourney|perplexity|cursor|grok|\bia\b|\bai\b|llm|deepseek/.test(nrm(n)) ? "ia" : "ferramentas";
const fxNav = (t, nome) => `<div class="fxnav"><button data-act="fixTab" data-v="${(t + 2) % 3}" aria-label="Anterior">‹</button><b>${nome}</b><span class="fxn">${t + 1}/3</span><button data-act="fixTab" data-v="${(t + 1) % 3}" aria-label="Próxima">›</button></div>`;
/* ---- boletos: PDF ou foto → valor e vencimento; único, semanal ou mensal ---- */
let BOL = null; import("./boleto.js").then(m => { BOL = m; }).catch(() => {});
const BOL_REC = [["unico", "Só uma vez"], ["mensal", "Todo mês"], ["semanal", "Toda semana"]];
const somaDias = (d, n) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)) + n * 864e5).toISOString().slice(0, 10);
function boletoDatas(b, ym = S.mes) {
  const v0 = b.vencimento; if (!v0) return [];
  if (b.recorrencia === "mensal") return ym >= ymOf(v0) ? [dataNoMes(ym, Number(v0.slice(8)))] : [];
  if (b.recorrencia === "semanal") { const ini = `${ym}-01`, out = []; let d = v0; if (d < ini) d = somaDias(d, Math.ceil((Date.parse(ini) - Date.parse(d)) / 864e5 / 7) * 7); while (ymOf(d) === ym) { out.push(d); d = somaDias(d, 7); } return out; }
  return ymOf(v0) === ym ? [v0] : [];
}
const lancBoleto = (b, d) => S.data.lancamentos.find(l => l.boletoId === b.id && l.boletoVenc === d);
function statusBoleto(b, d) {
  const l = lancBoleto(b, d), dm = x => dataBR(x).slice(0, 5), h = hoje();
  if (l?.efetivada) return { l, k: 3, txt: `Pago em ${dm(l.data)}`, tag: "Pago", cor: "#2e9e5b" };
  if (d < h) return { l, k: 0, txt: `Venceu em ${dm(d)}`, tag: "Atrasado", cor: "#d9483b" };
  if (d === h) return { l, k: 1, txt: "Vence hoje", tag: "Vence hoje", cor: "#f29a38" };
  return { l, k: 2, txt: `Vence em ${dm(d)}`, tag: "A vencer", cor: "#3b7ddd" };
}
const boletosMes = (ym = S.mes) => S.data.boletos.flatMap(b => boletoDatas(b, ym).map(d => ({ b, d, ...statusBoleto(b, d) }))).sort((a, c) => a.d.localeCompare(c.d) || a.b.descricao.localeCompare(c.b.descricao));
function cardBoletos() {
  const os = boletosMes(), pagos = os.filter(o => o.k === 3).length, tot = r2(os.reduce((a, o) => a + (o.l?.valor ?? o.b.valor), 0)), aberto = r2(os.filter(o => o.k !== 3).reduce((a, o) => a + o.b.valor, 0));
  const rec = b => (BOL_REC.find(r => r[0] === b.recorrencia) || BOL_REC[0])[1];
  const row = o => `<div class="row" data-act="boletoPagar" data-id="${o.b.id}" data-d="${o.d}">${av("🧾", "#8e6bd8")}<div class="tx"><div>${esc(o.b.descricao)}</div><small>${o.txt} · ${rec(o.b)}</small></div>
    <div class="r"><div class="b ${o.k === 3 ? "pos" : "neg"}">${brl(o.l?.valor ?? o.b.valor)}</div><span class="tag" style="background:${o.cor}">${o.tag}</span></div>${o.b.linha ? `<button data-act="boletoCopiar" data-id="${o.b.id}" data-t="linha" title="Copiar a linha digitável (só números)">📋</button>` : ""}${o.b.linha || o.b.img ? `<button data-act="boletoVer" data-id="${o.b.id}" title="Ver o boleto e copiar a linha digitável">📎</button>` : ""}<button data-act="boletoEdit" data-id="${o.b.id}" title="Editar boleto">${ico("mais")}</button></div>`;
  return `<div class="card" id="cfixas"><h3>Contas mensais <button class="link" data-act="boletoNovo">+ novo</button></h3>${fxNav(2, "Boletos")}<div class="bolcola" contenteditable="true" inputmode="none" spellcheck="false" aria-label="Área para colar o boleto" data-ph="📋 Toque e segure aqui e escolha Colar (imagem ou linha digitável). PDF: use 📎 Ler PDF"></div>
  ${os.map(row).join("") || `<div class="empty">Nenhum boleto neste mês.<br>Envie o PDF ou a foto e o app lê o valor e o vencimento.<br><button class="btn" data-act="boletoNovo" style="margin-top:8px">📎 Ler PDF ou foto</button> <button class="btn ghost" data-act="boletoColar" style="margin-top:8px">📋 Colar</button> <button class="btn ghost" data-act="boletoEdit" style="margin-top:8px">Digitar</button><br><small class="mut">Também vale colar (Ctrl+V) ou arrastar o PDF, a imagem ou a linha digitável aqui.</small></div>`}
  ${os.length ? `<div class="sum">${os.length} boleto${os.length === 1 ? "" : "s"} · ${pagos} pago${pagos === 1 ? "" : "s"} · total do mês: <b>${brl(tot)}</b>${aberto ? ` · a pagar: <b>${brl(aberto)}</b>` : ""}<br><button class="link" data-act="boletoNovo">📎 Ler outro boleto (PDF ou foto)</button> · <button class="link" data-act="boletoColar">📋 Colar boleto</button></div>` : ""}</div>`;
}
async function boletoArquivo(f) {
  if (!BOL) return toast("O leitor de boletos ainda não carregou; tente de novo."); toast("Lendo o boleto…");
  const r = await BOL.lerBoleto(f, hoje(), pc => { if (pc % 25 === 0) toast(`Lendo a foto… ${pc}%`); }).catch(e => ({ erro: e.message }));
  if (!r.leuAlgo) toast("Não consegui ler valor nem vencimento; preencha à mão (o arquivo foi guardado)."); else if (r.linha && r.valido === false) toast("Li o boleto, mas a linha digitável pode ter erro de leitura. Confira o valor e a data."); else toast("Boleto lido: confira e salve.");
  formBoleto(null, r);
}
// texto colado com a linha digitável (44, 47 ou 48 números)
function boletoTexto(txt) { const d = String(txt || "").replace(/\D/g, ""); if (!BOL || ![44, 47, 48].includes(d.length)) return false; const r = BOL.lerLinha(d, hoje()); if (!r) return false; formBoleto(null, { linha: r.linha, valor: r.valor, vencimento: r.vencimento }); return true; }
// colar (Ctrl+V) ou arrastar PDF/imagem/linha digitável sobre a aba Boletos
document.addEventListener("paste", e => { if (fixTab() !== 2 || !$("#cfixas") || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || $("#modal")?.innerHTML.trim()) return;
  const f = [...(e.clipboardData?.files || []), ...[...(e.clipboardData?.items || [])].filter(i => i.kind === "file").map(i => i.getAsFile()).filter(Boolean)].find(x => x.type === "application/pdf" || x.type.startsWith("image/") || /\.pdf$/i.test(x.name));
  if (f) { e.preventDefault(); boletoArquivo(f); } else if (boletoTexto(e.clipboardData?.getData("text"))) e.preventDefault(); });
document.addEventListener("input", e => { if (e.target.classList?.contains("bolcola")) e.target.textContent = ""; });
document.addEventListener("dragover", e => { if (fixTab() === 2 && e.target.closest?.("#cfixas")) e.preventDefault(); });
document.addEventListener("drop", e => { if (fixTab() !== 2 || !e.target.closest?.("#cfixas")) return; e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) boletoArquivo(f); });
function formBoleto(id, pre = {}) {
  const o = by("boletos", id), val = o?.valor ?? pre.valor ?? 0;
  openForm({ title: o ? "Editar boleto" : "Novo boleto", values: { descricao: o?.descricao ?? pre.beneficiario ?? "", valor: val ? moneyIn(val) : "", vencimento: o?.vencimento ?? pre.vencimento ?? "", recorrencia: o?.recorrencia ?? "unico", categoriaId: o?.categoriaId ?? "", subgrupo: o?.subgrupo ?? "", linha: o?.linha ?? pre.linha ?? "" },
    fields: [{ k: "descricao", label: "Nome (quem recebe — ex.: Condomínio, Escola)" }, { k: "valor", label: "Valor (R$)", type: "money" }, { k: "vencimento", label: "Primeiro vencimento", type: "date" },
      { k: "recorrencia", label: "Repete", type: "select", options: BOL_REC }, { k: "linha", label: "Linha digitável (opcional — se preencher, o app confere valor e vencimento)" },
      { k: "categoriaId", label: "Grupo (categoria)", type: "select", redraw: true, options: () => optCats("despesa") }, { k: "subgrupo", label: "Subgrupo (opcional)", list: v => subsMais(v.categoriaId, []) }],
    onSave: async v => {
      let valor = parseMoney(v.valor), venc = v.vencimento, linha = (v.linha || "").trim();
      if (linha && BOL) { const r = BOL.lerLinha(linha, hoje()); if (r) { linha = r.linha; if (!(valor > 0)) valor = r.valor; if (!venc) venc = r.vencimento; } else { toast("A linha digitável deve ter 44, 47 ou 48 números."); return false; } }
      if (!(valor > 0) || !venc) { toast("Informe o valor e o vencimento (ou cole a linha digitável)."); return false; }
      const dig = linha.replace(/\D/g, ""); if (dig && S.data.boletos.some(x => x.id !== id && (x.linha || "").replace(/\D/g, "") === dig)) { toast("Este boleto já está cadastrado."); return false; }
      const d = { descricao: (v.descricao || "").trim() || "Boleto", valor, vencimento: venc, recorrencia: v.recorrencia || "unico", categoriaId: v.categoriaId || "", subgrupo: (v.subgrupo || "").trim(), linha, img: o?.img ?? pre.img ?? "" };
      o ? await store.set("boletos", o.id, { ...o, ...d }) : await store.add("boletos", d); toast("Boleto salvo."); },
    onDelete: o ? () => store.del("boletos", o.id) : null, delLabel: "Excluir boleto" });
}
function formPagarBoleto(id, d) {
  const b = by("boletos", id); if (!b) return; if (!S.data.contas.length) return toast("Cadastre uma conta primeiro."); const l = lancBoleto(b, d);
  openForm({ title: `${esc(b.descricao)} — vence ${dataBR(d).slice(0, 5)}`, values: { valor: moneyIn(l?.valor ?? b.valor), dataPag: l?.data ?? hoje(), contaId: l?.contaId || contasOrd()[0].id },
    fields: [{ k: "contaId", label: "Paguei com a conta", type: "select", options: optContas }, { k: "valor", label: "Valor pago (R$)", type: "money" }, { k: "dataPag", label: "Data do pagamento", type: "date" }],
    onSave: async v => { const valor = parseMoney(v.valor); if (!(valor > 0) || !v.dataPag) { toast("Informe o valor e a data do pagamento."); return false; }
      const n = { ...(l || {}), tipo: "despesa", descricao: b.descricao, valor, data: v.dataPag, vencimento: d, efetivada: true, categoriaId: b.categoriaId || "", subgrupo: b.subgrupo || "", recorrencia: "variavel", contaId: v.contaId, cartaoId: "", contaDestinoId: "", pessoaId: l?.pessoaId || "", boletoId: b.id, boletoVenc: d };
      l ? await store.set("lancamentos", l.id, n) : await store.add("lancamentos", n); toast("Pagamento do boleto registrado."); },
    onDelete: l ? () => store.del("lancamentos", l.id) : null, delLabel: "Desfazer pagamento" });
}
function cardFixas() {
  if (fixTab() === 2) return cardBoletos();
  const t = fixTab(), [nomeAba, filtro, vazio] = FIX_ABAS[t], todas = fixasMes(), fs = todas.filter(x => filtro(x.f)), pagas = fs.filter(x => x.k === 3).length, tot = r2(fs.reduce((s0, x) => s0 + (x.l?.valor || 0), 0));
  const avul = t === 1 ? S.data.lancamentos.filter(l => l.tipo === "despesa" && !l.fixaId && nrm(l.subgrupo || "") === "assinaturas digitais" && mesComp(l) === S.mes).sort((a, b) => b.data.localeCompare(a.data)) : [], totAv = r2(avul.reduce((s0, l) => s0 + l.valor, 0));
  const nav = fxNav(t, nomeAba);
  const grip = '<span class="grip" data-act="nada" title="Arrastar para mudar de grupo ou de ordem" aria-label="Arrastar">⠿</span>';
  const rowF = (x, g) => { const c = cat(x.f.categoriaId); return `<div class="row${g ? " arow" : ""}" data-key="f:${x.f.id}" data-act="lancarFixa" data-id="${x.f.id}">${g ? grip : ""}${av(c.icone, c.cor)}<div class="tx"><div>${esc(x.f.nome)}</div><small>${g ? "" : esc(c.nome + (x.f.subgrupo ? " › " + x.f.subgrupo : "")) + " · "}${x.txt}</small></div>
    <div class="r"><div class="b ${x.k === 3 ? 'pos' : 'neg'}">${x.l ? brl(x.l.valor) : "—"}</div><span class="tag" style="background:${x.cor}">${x.tag}</span></div><button data-act="editFixa" data-id="${x.f.id}" title="Editar conta mensal">${ico("mais")}</button></div>`; };
  const rowA = l => { const c = cat(l.categoriaId), k = by("cartoes", l.cartaoId), pago = l.efetivada !== false, tag = k ? "No cartão" : pago ? "Paga" : "A pagar", cor = k ? "#5b6ee0" : pago ? "#2e9e5b" : "#f29a38";
    return `<div class="row arow" data-key="d:${esc(nrm(l.descricao))}" data-act="editL" data-id="${l.id}">${grip}${av(c.icone, c.cor)}<div class="tx"><div>${esc(l.descricao)}</div><small>${k ? `No cartão ${esc(k.nome)} · fatura de ${MESES[Number(fatMes(l).slice(5)) - 1].toLowerCase()}` : pago ? "Paga em " + dataBR(l.data).slice(0, 5) : "Vence em " + dataBR(l.data).slice(0, 5)}</small></div>
    <div class="r"><div class="b ${pago || k ? "pos" : "neg"}">${brl(l.valor)}</div><span class="tag" style="background:${cor}">${tag}</span></div><button data-act="editL" data-id="${l.id}" title="Editar lançamento">${ico("mais")}</button></div>`; };
  const secoes = (itens, grupos, cfg, vazioTxt) => { const mp = by("config", cfg)?.map || {}, ks = grupos.map(g => g[0]);
    const grupoDoItem = i => ks.includes(mp[i.key]?.g) ? mp[i.key].g : i.padrao;
    return grupos.map(([k, n]) => { const g = itens.filter(i => grupoDoItem(i) === k).sort((a, b) => (mp[a.key]?.o ?? 1e9) - (mp[b.key]?.o ?? 1e9) || a.nome.localeCompare(b.nome)), sub = r2(g.reduce((s0, i) => s0 + i.v, 0));
      return `<div class="agh"><b>${esc(n)}</b><span>${g.length} · <b>${brl(sub)}</b></span></div><div class="agrp" data-g="${esc(k)}" data-cfg="${cfg}">${g.map(i => i.html(true)).join("")}<div class="vazio">${vazioTxt}</div></div>`; }).join(""); };
  let corpo;
  if (t === 1) {
    const itens = [...fs.map(x => ({ key: "f:" + x.f.id, nome: x.f.nome, v: x.l?.valor || 0, padrao: assinPalpite(x.f.nome), html: g => rowF(x, g) })), ...avul.map(l => ({ key: "d:" + nrm(l.descricao), nome: l.descricao, v: l.valor, padrao: assinPalpite(l.descricao), html: () => rowA(l) }))];
    corpo = (itens.length ? "" : `<div class="empty">${vazio}</div>`) + secoes(itens, ASSIN_G, "assin", "Arraste uma assinatura para cá");
  } else {
    corpo = fs.map(x => rowF(x, false)).join("") || `<div class="empty">${vazio}</div>`;
  }
  return `<div class="card" id="cfixas"><h3>Contas mensais <button class="link" data-act="editFixa">+ nova</button></h3>${nav}${corpo}
  ${fs.length || avul.length ? `<div class="sum">${t === 1 ? `${avul.length + fs.length} assinatura${avul.length + fs.length === 1 ? "" : "s"}${fs.length ? ` · ${pagas} de ${fs.length} contas mensais pagas` : ""} · total do mês: <b>${brl(r2(tot + totAv))}</b><br><small class="mut">Arraste pelo ⠿ para mudar de grupo ou de ordem.</small>` : `${pagas} de ${fs.length} pagas · lançado no mês: <b>${brl(tot)}</b>`}</div>` : ""}</div>`;
}
// O aviso só aparece quando chega o dia do vencimento (ou depois) e a conta mensal ainda não foi paga
const fixasVencidas = (ym = S.mes) => fixasMes(ym).filter(x => x.k !== 3 && x.venc <= hoje());
function avisoFixas() {
  const p = fixasVencidas(); if (!p.length) return "";
  const at = p.filter(x => x.venc < hoje()).length, quando = x => x.venc === hoje() ? "vence hoje" : `venceu em ${dataBR(x.venc).slice(0, 5)}`;
  return `<div class="aviso ${at ? "ruim" : ""}" data-act="lancarFixa" data-id="${p[0].f.id}"><b>${at ? "⚠" : "🔔"} ${p.length} ${p.length === 1 ? "conta mensal para pagar" : "contas mensais para pagar"}:</b> ${p.map(x => `${esc(x.f.nome)} — ${quando(x)}${x.l ? " · " + brl(x.l.valor) : " · falta lançar o valor"}`).join(" · ")}</div>`;
}
// Empréstimo conta na dívida da pessoa no mês em que ela vai pagar (vencimento); sem vencimento, no mês do empréstimo
const mesDivida = l => l.emprestimo && l.vencimento ? ymOf(l.vencimento) : mesComp(l);
const emprestimos = (pid, ym = S.mes) => S.data.lancamentos.filter(l => l.emprestimo && l.pessoaId === pid && mesDivida(l) <= ym).sort((a, b) => b.data.localeCompare(a.data));
function formEmprestimo(pid, id) {
  const o = by("lancamentos", id), p = by("pessoas", o ? o.pessoaId : pid); if (!p) return; if (!S.data.contas.length) return toast("Cadastre uma conta primeiro.");
  openForm({ title: `${o ? "Editar empréstimo" : "Empréstimo"} para ${esc(p.nome)}`,
    values: o ? { valor: moneyIn(o.valor), data: o.data, vencimento: o.vencimento || "", contaId: o.contaId, descricao: o.descricao } : { valor: "", data: hoje(), vencimento: addMesData(hoje(), 1), descricao: "" },
    fields: [{ k: "valor", label: "Valor emprestado (R$)", type: "money" }, { k: "data", label: "Data do empréstimo", type: "date" }, { k: "vencimento", label: "Data em que a pessoa deve pagar", type: "date" },
      { k: "contaId", label: "Saiu da conta", type: "select", options: optContas }, { k: "descricao", label: "Observação (opcional)" }],
    onSave: async v => { const valor = parseMoney(v.valor); if (valor <= 0 || !v.data) { toast("Informe o valor e a data do empréstimo."); return false; } if (!v.vencimento) { toast("Informe a data em que a pessoa deve pagar."); return false; }
      if (v.vencimento < v.data) { toast("A data de pagamento não pode ser antes do empréstimo."); return false; }
      const d = { ...(o || {}), tipo: "despesa", emprestimo: true, descricao: (v.descricao || "").trim() || `Empréstimo para ${p.nome}`, valor, data: v.data, vencimento: v.vencimento, categoriaId: "", subgrupo: "", contaId: v.contaId, cartaoId: "", contaDestinoId: "", pessoaId: p.id, efetivada: true, recorrencia: "variavel" };
      o ? await store.set("lancamentos", o.id, d) : await store.add("lancamentos", d); },
    onDelete: o ? () => store.del("lancamentos", o.id) : null });
}
function contaPessoa(pid, ym = S.mes, soMes = false) {
  const fim = `${ym}-31`, ls = S.data.lancamentos.filter(l => l.pessoaId === pid && (l.tipo === "despesa" ? (soMes ? mesDivida(l) === ym : mesDivida(l) <= ym) : (soMes ? l.data >= `${ym}-01` : true) && l.data <= fim));
  const gasto = total(ls.filter(l => l.tipo === "despesa")), pago = total(ls.filter(l => l.tipo === "receita" && l.reembolso));
  return { gasto, pago, deve: r2(gasto - pago) };
}
const pagosEmp = l => r2(S.data.lancamentos.filter(x => x.reembolso && x.emprestimoId === l.id).reduce((a, x) => a + x.valor, 0));
const ultPagoEmp = l => S.data.lancamentos.filter(x => x.reembolso && x.emprestimoId === l.id).map(x => x.data).sort().pop();
const gastosDe = pid => doMes("despesa").filter(l => l.pessoaId === pid);
V.pessoas = () => {
  const ps = [...S.data.pessoas].sort((a, b) => (a.ordem ?? 1e9) - (b.ordem ?? 1e9) || a.nome.localeCompare(b.nome)), tudo = total(doMes("despesa")) || 1, validos = new Set(ps.map(p => p.id));
  const mesNome = MESES[Number(S.mes.slice(5)) - 1].toLowerCase(), soMes = S.pDiv === "mes", cp = id => contaPessoa(id, S.mes, soMes);
  const card = (p, arr) => { const t = total(arr), kc = total(arr.filter(l => l.cartaoId)), c = p.id ? cp(p.id) : null;
    return `<div class="card pcard" data-act="verPessoa" data-id="${p.id}"><div class="hd">${p.id ? '<span class="grip" data-act="nada" title="Arrastar para mudar de grupo ou de ordem" aria-label="Arrastar">⠿</span>' : ""}${av(ini(p.nome), p.cor)}<div class="tx"><b>${esc(p.nome)}</b><small>${arr.length} ${arr.length === 1 ? "despesa" : "despesas"} no mês</small></div>
      <button class="link mais" data-act="novo" data-pessoa="${p.id}" title="Nova despesa">+</button>${p.id ? `<button data-act="editPessoa" data-id="${p.id}" title="Editar">${ico("mais")}</button>` : ""}</div>
      <div class="fat"><span>Gasto em ${mesNome}</span><b class="${t > 0 ? "neg" : ""}">${brl(t)}</b></div>
      ${c ? `<div class="prog" style="margin-top:10px"><i style="width:${c.gasto > 0 ? Math.max(0, Math.min(100, c.pago / c.gasto * 100)) : 0}%;background:var(--ok)"></i></div>
      <div class="tri" style="margin-top:12px"><div><small>${soMes ? "Cobrado no mês" : "Total a cobrar"}</small>${brl(c.gasto)}</div><div><small>Já pagou</small><span class="pos">${brl(c.pago)}</span></div><div><small>${c.deve < -0.005 ? "Crédito" : "Ainda deve"}</small><b class="${c.deve > 0.005 ? "neg" : "pos"}">${brl(Math.abs(c.deve))}</b></div></div>
      ${(() => { const es = emprestimos(p.id); if (!es.length) return ""; const prox = es.filter(e => e.vencimento).map(e => e.vencimento).sort(), venc = c.deve > 0.005 && prox.some(d => d < hoje()), alvo = prox.find(d => d >= hoje()) || prox[prox.length - 1];
        const abertos = es.filter(e => pagosEmp(e) < e.valor - 0.005); if (!abertos.length) return `<div class="emp pos">🤝 Emprestado: <b>${brl(total(es))}</b> · ✓ pago em ${dataBR(es.map(ultPagoEmp).filter(Boolean).sort().pop() || hoje())}</div>`;
        return `<div class="emp ${venc ? "neg" : "mut"}">🤝 Emprestado: <b>${brl(total(es))}</b>${alvo ? ` · ${venc ? "venceu em " + dataBR(prox.find(d => d < hoje())) : "pagar até " + dataBR(alvo)}` : ""} <button class="link" data-act="${abertos.length === 1 ? "pagouEmp" : "verPessoa"}" data-id="${abertos.length === 1 ? abertos[0].id : p.id}">Pagou</button></div>`; })()}
      <div class="dash-l"></div><div class="ft" style="margin-top:0;flex-wrap:wrap"><span class="tag" style="background:${c.deve > 0.005 ? "#d9483b" : "#2e9e5b"}">${c.deve > 0.005 ? "Deve" : c.deve < -0.005 ? "Pagou a mais" : "Quitado"}</span><span><button class="link" data-act="emprestar" data-id="${p.id}">Emprestar</button> &nbsp; <button class="link" data-act="pagarPessoa" data-id="${p.id}">Registrar pagamento</button></span></div>`
      : `<div class="prog" style="margin-top:10px"><i style="width:${Math.min(100, t / tudo * 100)}%;background:${esc(p.cor)}"></i></div>
      <div class="tri" style="margin-top:12px"><div><small>No cartão</small>${brl(kc)}</div><div><small>Em conta</small>${brl(r2(t - kc))}</div><div><small>Do total</small>${(t / tudo * 100).toFixed(0)}%</div></div>`}</div>`; };
  const meus = doMes("despesa").filter(l => !validos.has(l.pessoaId));
  const outros = r2(ps.reduce((s0, p) => s0 + total(gastosDe(p.id)), 0));
  return `<div class="tools"><h2 style="flex:1">Gastos por pessoa e empresa</h2><button class="btn" data-act="editPessoa">Nova pessoa</button><button class="btn ghost" data-act="editPessoa" data-grupo="empresas">Nova empresa</button></div>
  <div class="pertop"><div class="seg per" role="group" aria-label="Dívidas a mostrar">${[["todos", "Dívidas de todos os meses"], ["mes", "Só de " + mesNome]].map(([k, n]) => `<button class="${(soMes ? "mes" : "todos") === k ? "on" : ""}" data-act="pDiv" data-v="${k}">${n}</button>`).join("")}</div><span class="mut">${soMes ? `Mostra só o que foi cobrado e pago em ${mesNome}` : `Soma tudo desde o início até ${mesNome}`}</span></div>
  <div class="grid cc">${card({ id: "", nome: "Eu", cor: "#3b7ddd" }, meus)}</div>
  ${(() => { const bloco = ([k, n]) => { const g = ps.filter(p => grupoDe(p) === k), deve = r2(g.reduce((s0, p) => s0 + Math.max(0, cp(p.id).deve), 0)), emp = k === "empresas";
      return `<div class="gh"><h3>${n}</h3><span>${g.length} ${emp ? (g.length === 1 ? "empresa" : "empresas") : g.length === 1 ? "pessoa" : "pessoas"} · a receber <b class="${deve > 0 ? "neg" : ""}">${brl(deve)}</b></span></div>
      <div class="grid cc pgrp" data-grupo="${k}">${g.map(p => card(p, gastosDe(p.id))).join("")}<div class="vazio">${emp ? "Arraste ou cadastre uma empresa aqui" : "Arraste alguém para cá"}</div></div>`; };
    return `<div class="pe"><div>${GRUPOS.filter(([k]) => k !== "empresas").map(bloco).join("")}</div><div class="pe-emp">${bloco(GRUPOS.find(([k]) => k === "empresas"))}</div></div>`; })()}
  <div class="sum"><span>Meus gastos no mês: <b>${brl(total(meus))}</b></span><span>Gastos de pessoas e empresas no mês: <b>${brl(outros)}</b></span><span>${soMes ? "A receber só de " + mesNome : "Total a receber até " + mesNome}: <b class="neg">${brl(r2(ps.reduce((s0, p) => s0 + Math.max(0, cp(p.id).deve), 0)))}</b></span></div>
  <div class="sum">${ps.length ? (soMes ? "Valores só do mês selecionado: o que foi cobrado nele, o que foi pago nele e a diferença." : "Total a cobrar (gastos + empréstimos), já pagou e ainda deve somam tudo desde o início até o mês selecionado.") + " Compras no cartão entram no mês em que a fatura vem, não no dia da compra. Arraste pelo botão ⠿ para mudar a pessoa de grupo ou de ordem." : ""}</div>
  ${ps.length ? "" : '<div class="sum">Cadastre as pessoas da casa e, em cada despesa, escolha de quem é o gasto.</div>'}`;
};
// Consumo (km/L) pelo método do tanque cheio: geral = média de todos os abastecimentos; ultimo = só o trecho entre os dois últimos tanques cheios
function consumoVeic(ab) {
  const o = ab.filter(l => Number(l.litros) > 0 && Number(l.km) > 0).sort((a, b) => a.data.localeCompare(b.data) || a.km - b.km), ch = o.map((l, i) => l.cheio === false ? -1 : i).filter(i => i >= 0), L = l => Number(l.litros);
  const trecho = (a, b) => { const seg = o.slice(a + 1, b + 1), km = o[b].km - o[a].km, lt = seg.reduce((x, l) => x + L(l), 0); return km > 0 && lt > 0 ? { km, lt, kmL: km / lt, data: o[b].data, parcial: seg.some(l => l.cheio === false) } : null; };
  if (ch.length < 2) return { geral: null, ultimo: null };
  const n = ch.length, ult = trecho(ch[n - 2], ch[n - 1]);
  return { geral: trecho(ch[0], ch[n - 1]), ultimo: ult && { ...ult, ehUltimo: ch[n - 1] === o.length - 1 } };
}
const fmtKmL = v => v.toFixed(1).replace(".", ",") + " km/L";
V.veiculos = () => {
  const vs = ordemVeiculos(S.data.veiculos, S.data.lancamentos, by("config", "manutencao"), hoje()), mesNome = MESES[Number(S.mes.slice(5)) - 1].toLowerCase(), ano = S.mes.slice(0, 4);
  const doV = id => S.data.lancamentos.filter(l => l.tipo === "despesa" && l.veiculoId === id), mesV = id => doV(id).filter(l => mesComp(l) === S.mes), anoV = id => doV(id).filter(l => mesComp(l).slice(0, 4) === ano);
  const semV = doMes("despesa").filter(l => !l.veiculoId && /carro|moto|combust|transporte|ve[ií]culo/i.test(cat(l.categoriaId).nome));
  const card = x => { const m = mesV(x.id), t = total(m), rk = porCategoria(m).slice(0, 3), dono = x.dono ? by("pessoas", x.dono)?.nome : "";
    return `<div class="card pcard" data-act="verVeiculo" data-id="${x.id}"><div class="hd">${av(VEIC_ICO[x.tipo] || "🚗", x.cor)}<div class="tx"><b>${esc(x.nome)}</b><small>${[x.placa, dono ? "de " + dono : ""].filter(Boolean).map(esc).join(" · ") || m.length + (m.length === 1 ? " despesa no mês" : " despesas no mês")}</small></div>
      <button class="link mais" data-act="novo" data-veiculo="${x.id}" title="Nova despesa deste veículo">+</button><button data-act="editVeiculo" data-id="${x.id}" title="Editar">${ico("mais")}</button></div>
      <div class="fat"><span>Gasto em ${mesNome}</span><b class="${t > 0 ? "neg" : ""}">${brl(t)}</b></div>
      ${(() => { const ks = doV(x.id).filter(l => Number(l.km) > 0).sort((a, b) => a.data.localeCompare(b.data) || a.km - b.km), ult = ks[ks.length - 1], km = ks.filter(l => ymOf(l.data) === S.mes).map(l => Number(l.km)), rod = km.length > 1 ? Math.max(...km) - Math.min(...km) : 0;
        const tq = Number(x.tanque) || 0, ab = ks.filter(l => Number(l.litros) > 0), cheios = ab.map((l, i) => l.cheio === false ? -1 : i).filter(i => i >= 0), i0 = cheios[0], i1 = cheios[cheios.length - 1], conj = cheios.length > 1 ? ab.slice(i0 + 1, i1 + 1) : [], rodAb = conj.length ? ab[i1].km - ab[i0].km : 0, litros = conj.reduce((a, l) => a + Number(l.litros), 0), gasto = conj.reduce((a, l) => a + l.valor, 0), totKm = ks.length > 1 ? ult.km - ks[0].km : 0, totGasto = totKm > 0 ? doV(x.id).filter(l => l.data >= ks[0].data).reduce((a, l) => a + l.valor, 0) : 0,
          cons = rodAb > 0 && litros > 0 ? `<div class="sum" style="justify-content:flex-start;gap:6px 14px;margin:6px 0 0"><span>⛽ Consumo geral <b>${fmtKmL(rodAb / litros)}</b> <small class="mut">média de todos</small></span>${(() => { const u = consumoVeic(ab).ultimo; return u ? `<span>Último abastecimento <b>${fmtKmL(u.kmL)}</b> <small class="mut">${dataBR(u.data).slice(0, 5)}${u.ehUltimo ? "" : " · último tanque cheio"}</small></span>` : ""; })()}<span>Combustível <b>${brl(gasto / rodAb)}/km</b></span>${totKm > 0 ? `<span>Gasto total <b>${brl(totGasto / totKm)}/km</b></span>` : ""}${conj.some(l => l.cheio === false) ? `<span class="mut">inclui abastecimentos parciais</span>` : ""}${tq ? `<span>Autonomia do tanque ≈ <b>${Math.round(rodAb / litros * tq).toLocaleString("pt-BR")} km</b></span>` : ""}</div>` : ab.length ? `<div class="sum" style="justify-content:flex-start;margin:6px 0 0"><span>⛽ Para ver o consumo, são precisos dois abastecimentos em que você completou o tanque.</span></div>` : "";
        return ult ? `<div class="fat" style="margin-top:8px"><span>Km atual <small class="mut">(${dataBR(ult.data)})</small></span><b>${Number(ult.km).toLocaleString("pt-BR")} km</b></div>${rod ? `<div class="sum" style="justify-content:flex-start;margin:2px 0 0"><span>Rodou <b>${rod.toLocaleString("pt-BR")} km</b> em ${mesNome}</span></div>` : ""}${cons}` : ""; })()}
      ${x.tanque ? `<div class="sum" style="justify-content:flex-start;margin:6px 0 0"><span>⛽ Tanque: <b>${String(x.tanque).replace(".", ",")} L</b></span></div>` : ""}
      <div class="tri" style="margin-top:12px"><div><small>No ano (${ano})</small>${brl(total(anoV(x.id)))}</div><div><small>Despesas no mês</small>${m.length}</div><div><small>Desde o início</small>${brl(total(doV(x.id)))}</div></div>
      ${rk.length ? `<div class="dash-l"></div><div class="sum" style="justify-content:flex-start;gap:8px 14px;margin:0">${rk.map(r => `<span>${esc(r.c.nome)} <b>${brl(r.v)}</b></span>`).join("")}</div>` : ""}</div>`; };
  const tm = r2(vs.reduce((a, x) => a + total(mesV(x.id)), 0));
  return `<div class="tools"><h2 style="flex:1">Veículos</h2><button class="btn" data-act="editVeiculo">Novo veículo</button></div>
  <div class="grid cc">${vs.map(card).join("") || '<div class="empty">Cadastre seus veículos (ex.: Nissan March, Kombi, Palio). Em cada despesa você escolhe de qual veículo ela é.</div>'}</div>
  ${vs.length ? `<div class="sum"><span>Gasto com veículos em ${mesNome}: <b>${brl(tm)}</b></span></div>` : ""}
  ${semV.length ? `<div class="card" style="margin-top:12px"><b>${semV.length} ${semV.length === 1 ? "despesa de carro/combustível sem veículo" : "despesas de carro/combustível sem veículo"} em ${mesNome}</b> <span class="mut">(${brl(total(semV))})</span><div class="mut" style="margin-top:4px">Toque em <b>Lançamentos › Selecionar</b> para escolher o veículo de várias de uma vez.</div></div>` : ""}`;
};
function orcLista(curto) {
  const desp = doMes("despesa"), os = S.data.orcamentos;
  if (!os.length) return '<div class="empty">Nenhum orçamento definido.</div>';
  return os.map(o => {
    const c = cat(o.categoriaId), g = total(desp.filter(l => l.categoriaId === o.categoriaId)), p = o.valor ? g / o.valor * 100 : 0, resta = r2(o.valor - g);
    return `<div class="row" data-act="editOrc" data-id="${o.id}">${av(c.icone, c.cor)}<div class="tx"><div style="display:flex;justify-content:space-between"><span>${esc(c.nome)}</span><b class="${cls(resta)}">${brl(resta)}</b></div>
    <div class="prog" style="margin-top:5px"><i style="width:${Math.min(100, p)}%;background:${p > 100 ? "var(--bad)" : esc(c.cor)}"></i></div>
    ${curto ? "" : `<small>${brl(g)} de ${brl(o.valor)} · ${p.toFixed(0)}% utilizado</small>`}</div>${curto ? `<small class="mut">${p.toFixed(0)}%</small>` : ""}</div>`;
  }).join("");
}
const gauge = (p, cor) => { const f = Math.min(100, p) / 100 * 251.3; return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="var(--soft)" stroke-width="9"/><circle class="gg" cx="50" cy="50" r="40" fill="none" stroke="${p > 100 ? "var(--bad)" : esc(cor)}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${f.toFixed(1)} 252" transform="rotate(-90 50 50)"/><text x="50" y="54" text-anchor="middle" font-size="17" font-weight="700" fill="currentColor">${p.toFixed(0)}%</text></svg>`; };
function orcGauges() {
  const desp = doMes("despesa"), os = S.data.orcamentos; if (!os.length) return '<div class="empty">Nenhum orçamento definido.</div>';
  return `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">${os.map(o => { const c = cat(o.categoriaId), g = total(desp.filter(l => l.categoriaId === o.categoriaId)), p = o.valor ? g / o.valor * 100 : 0, resta = r2(o.valor - g);
    return `<div class="card gauge-card" data-act="editOrc" data-id="${o.id}">${gauge(p, c.cor)}<div class="gn">${esc(c.icone + " " + c.nome)}</div><small>${brl(g)} de ${brl(o.valor)}</small><b class="${cls(resta)}">${resta >= 0 ? "sobram " : "estourou "}${brl(Math.abs(resta))}</b></div>`; }).join("")}</div>`;
}
V.orcamentos = () => `<div class="tools"><h2 style="flex:1">Orçamentos</h2><button class="btn" data-act="editOrc">Novo orçamento</button></div>
  ${document.body.classList.contains("mf-saas") ? orcGauges() : ""}<div class="card"><div class="sum" style="margin:0 0 6px">Valor que sobra em cada categoria neste mês</div>${orcLista(false)}</div>`;

function empilhado(tipo) {
  const ms = Array.from({ length: 6 }, (_, i) => addMes(S.mes, i - 5)).filter(m => m >= inicioDados()), dados = ms.map(ym => ({ ym, rk: porCategoria(doMes(tipo, ym)) })), tot = new Map();
  dados.forEach(d => d.rk.forEach(r => tot.set(r.id, { c: r.c, v: (tot.get(r.id)?.v || 0) + r.v })));
  const top = [...tot].sort((a, b) => b[1].v - a[1].v).slice(0, 5); if (!top.length) return '<div class="empty">Sem dados nestes meses.</div>';
  const ids = new Set(top.map(t => t[0])), max = Math.max(...dados.map(d => d.rk.reduce((a, r) => a + r.v, 0)), 1), W = 320, H = 170, base = H - 22, slot = (W - 12) / ms.length, bw = Math.min(34, slot - 12);
  const g = dados.map((d, i) => { const cx = 6 + slot * i + slot / 2; let y = base;
    const segs = [...top.map(([id, o]) => ({ n: o.c.nome, cor: o.c.cor, v: d.rk.find(r => r.id === id)?.v || 0 })), { n: "Outras", cor: "#9aa4b5", v: d.rk.filter(r => !ids.has(r.id)).reduce((a, r) => a + r.v, 0) }].filter(x => x.v > 0);
    return `<g data-act="irMes" data-v="${d.ym}" style="cursor:pointer">${segs.map(x => { const h = x.v / max * (base - 14); y -= h; return `<rect x="${cx - bw / 2}" y="${y.toFixed(1)}" width="${bw}" height="${Math.max(h - 1, 0.5).toFixed(1)}" rx="2" fill="${esc(x.cor)}"><title>${esc(x.n)}: ${brl(x.v)}</title></rect>`; }).join("")}<text x="${cx}" y="${H - 7}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${MESES[Number(d.ym.slice(5)) - 1].slice(0, 3).toLowerCase()}</text></g>`; }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><line x1="6" y1="${base}" x2="${W - 6}" y2="${base}" stroke="currentColor" opacity=".2"/>${g}</svg>
  <div class="sum" style="margin-top:2px">${top.map(([, o]) => `<span><i class="lg" style="background:${esc(o.c.cor)}"></i>${esc(o.c.nome)}</span>`).join("")}<span><i class="lg" style="background:#9aa4b5"></i>Outras</span></div>`;
}

/* ---------- mapa de calor de gastos e gráfico cascata (temas com curvas) ---------- */
const diaComp = (l, n) => ymOf(l.data) === S.mes ? Number(l.data.slice(8)) : Math.min(n, by("cartoes", l.cartaoId)?.vencimento || 1);
function mapaCalor(arr, cor) {
  const n = ultimoDia(S.mes), dias = Array(n).fill(0), qt = Array(n).fill(0);
  arr.forEach(l => { const d = diaComp(l, n) - 1; dias[d] += l.valor; qt[d]++; });
  const max = Math.max(...dias, 1), ini = new Date(S.mes + "-01T12:00:00").getDay(), c = 40, g = 5, W = 7 * (c + g) - g, semanas = Math.ceil((ini + n) / 7), H = 14 + semanas * (c + g) - g;
  const cab = ["D", "S", "T", "Q", "Q", "S", "S"].map((t, i) => `<text x="${i * (c + g) + c / 2}" y="9" font-size="9" text-anchor="middle" fill="currentColor" opacity=".5">${t}</text>`).join("");
  const cel = dias.map((v, i) => { const k = ini + i, x = (k % 7) * (c + g), y = 14 + Math.floor(k / 7) * (c + g), pc = v ? Math.round(14 + v / max * 76) : 0, hj = `${S.mes}-${pad(i + 1)}` === hoje();
    return `<g class="hm" ${v ? `data-act="diaCal" data-v="${i + 1}"` : ""} style="${v ? "cursor:pointer" : ""}"><rect x="${x}" y="${y}" width="${c}" height="${c}" rx="9" fill="${v ? `color-mix(in srgb, ${cor} ${pc}%, transparent)` : "currentColor"}" ${v ? "" : 'opacity=".06"'} ${hj ? `stroke="${cor}" stroke-width="1.6"` : ""}><title>${pad(i + 1)}/${S.mes.slice(5)} · ${v ? brl(v) + " em " + qt[i] + (qt[i] === 1 ? " lançamento" : " lançamentos") : "sem gastos"}</title></rect><text x="${x + c / 2}" y="${y + c / 2 + (v ? -1 : 3)}" font-size="${v ? 10 : 9}" text-anchor="middle" fill="currentColor" ${v ? 'font-weight="700"' : 'opacity=".4"'} pointer-events="none">${i + 1}</text>${v ? `<text x="${x + c / 2}" y="${y + c / 2 + 10}" font-size="7.5" text-anchor="middle" fill="currentColor" opacity=".7" pointer-events="none">${v >= 1000 ? (v / 1000).toFixed(1).replace(".", ",") + " mil" : Math.round(v)}</text>` : ""}</g>`; }).join("");
  const top = dias.indexOf(Math.max(...dias));
  return `<svg class="heat" viewBox="0 0 ${W} ${H}" style="width:100%;max-width:380px;display:block;margin:0 auto">${cab}${cel}</svg>
  <div class="sum" style="margin-top:8px"><span>Mais intenso: <b>dia ${top + 1}</b> · ${brl(dias[top])}</span><span>Média por dia: <b>${brl(total(arr) / n)}</b></span></div>`;
}
function cascata() {
  const rec = total(doMes("receita")), rk = porCategoria(doMes("despesa")), top = rk.slice(0, 4), outras = r2(rk.slice(4).reduce((a, r) => a + r.v, 0)), desp = r2(rk.reduce((a, r) => a + r.v, 0));
  if (!rec && !desp) return '<div class="empty">Sem dados neste mês.</div>';
  const passos = [{ n: "Receitas", v: rec, cor: "#2e9e5b", tot: true }, ...top.map(r => ({ n: r.c.nome, v: -r.v, cor: r.c.cor })), ...(outras ? [{ n: "Outras", v: -outras, cor: "#9aa4b5" }] : []), { n: "Saldo", v: r2(rec - desp), cor: rec - desp >= 0 ? "#2e9e5b" : "#d9483b", tot: true }];
  let acc = 0; const barras = passos.map(p => { const de = p.tot ? 0 : acc, ate = p.tot ? p.v : acc + p.v; if (!p.tot) acc = ate; else acc = p.v; return { ...p, a: Math.min(de, ate), b: Math.max(de, ate) }; });
  const mx = Math.max(...barras.map(b => b.b), 1), mn = Math.min(...barras.map(b => b.a), 0), sp = (mx - mn) || 1, W = 340, H = 190, pt = 16, pb = 30, k = (W - 12) / barras.length, bw = Math.min(36, k - 8), y = v => pt + (mx - v) / sp * (H - pt - pb);
  const g = barras.map((b, i) => { const cx = 6 + k * i + k / 2, y1 = y(b.b), h = Math.max(y(b.a) - y1, 2), nm = b.n.length > 9 ? b.n.slice(0, 8) + "…" : b.n;
    return `<g><rect x="${(cx - bw / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="5" fill="${esc(b.cor)}"><title>${esc(b.n)}: ${brl(b.v)}</title></rect><text x="${cx}" y="${(y1 - 4).toFixed(1)}" font-size="8" text-anchor="middle" fill="currentColor" opacity=".75">${b.tot ? "" : "−"}${S.priv ? "••" : Math.abs(b.v) >= 1000 ? (Math.abs(b.v) / 1000).toFixed(1).replace(".", ",") + "k" : Math.round(Math.abs(b.v))}</text><text x="${cx}" y="${H - 14}" font-size="8" text-anchor="middle" fill="currentColor" opacity=".65">${esc(nm)}</text></g>${i < barras.length - 1 ? `<line x1="${(cx + bw / 2).toFixed(1)}" x2="${(cx + k - bw / 2).toFixed(1)}" y1="${y(acc0(barras, i)).toFixed(1)}" y2="${y(acc0(barras, i)).toFixed(1)}" stroke="currentColor" opacity=".25" stroke-dasharray="2 2"/>` : ""}`; }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><line x1="6" x2="${W - 6}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="currentColor" opacity=".2"/>${g}</svg><div class="sum" style="margin-top:2px"><span>Como as receitas viram saldo neste mês</span></div>`;
}
const acc0 = (bs, i) => bs[i].tot ? bs[i].b : bs[i].a;
function gantt() {
  const m = new Map(); S.data.lancamentos.filter(l => l.tipo === "despesa" && l.parcelas > 1 && l.parcela >= 1 && l.parcela <= l.parcelas && !l.emprestimo).forEach(l => { const k = chaveSerie(l); (m.get(k) || m.set(k, []).get(k)).push(l); });
  const ini0 = addMes(S.mes, -1), N = 12, meses = Array.from({ length: N }, (_, i) => addMes(ini0, i));
  const rows = [...m.values()].map(g => { const b = g.reduce((a, c) => c.parcela > a.parcela ? c : a), ini = addMes(mesComp(b), -(b.parcela - 1)), fim = addMes(ini, b.parcelas - 1); return { b, ini, fim, pagas: Math.min(b.parcelas, Math.max(0, meses.indexOf(S.mes) >= 0 ? (S.mes >= ini ? mesesEntre(ini, S.mes) + 1 : 0) : 0)) }; }).filter(r => r.fim >= ini0 && r.ini <= meses[N - 1]).sort((a, b) => a.fim.localeCompare(b.fim)).slice(0, 10);
  if (!rows.length) return '<div class="empty">Nenhuma compra parcelada em andamento.</div>';
  const pos = ym => meses.indexOf(ym), col = N;
  const bar = r => { const a = Math.max(0, pos(r.ini) < 0 ? (r.ini < ini0 ? 0 : N) : pos(r.ini)), z = Math.min(N - 1, pos(r.fim) < 0 ? (r.fim > meses[N - 1] ? N - 1 : -1) : pos(r.fim)), w = (z - a + 1) / col * 100, atual = Math.max(0, Math.min(z, pos(S.mes)) - a + 1) / (z - a + 1) * 100; return `<div class="gb"><i style="left:${a / col * 100}%;width:${w}%"><b style="width:${atual}%"></b></i></div>`; };
  return `<div class="gantt"><span></span><div class="gh">${meses.map(ym => `<span>${MESES[Number(ym.slice(5)) - 1].slice(0, 3).toLowerCase()}</span>`).join("")}</div><span></span>${rows.map(r => `<span class="gn2" title="${esc(r.b.descricao)}">${esc(baseNome(r.b.descOrig || r.b.descricao))}</span>${bar(r)}<span class="gv" title="Termina em ${r.fim.slice(5)}/${r.fim.slice(0, 4)}">${r.b.parcela}/${r.b.parcelas} · ${brl(r.b.valor)}</span>`).join("")}</div><div class="sum" style="margin-top:6px"><span>Parcelas já lançadas até o mês em tela ficam preenchidas</span></div>`;
}
let ROMOS = [];
function empacotar() { ROMOS.forEach(o => o.disconnect()); ROMOS = [];
  // Mesma organização do Início: cards da mesma linha com a mesma altura e linha sempre completa (sem buracos).
  document.querySelectorAll("main .rgrid").forEach(g => { const kids = [...g.children]; g.classList.add("mosaico");
    const gap = parseFloat(getComputedStyle(g).columnGap) || 12, ajusta = () => { if (!g.isConnected) return; kids.forEach(c => { c.style.gridRowEnd = ""; }); kids.forEach(c => { c.style.gridRowEnd = "span " + Math.max(1, Math.ceil((c.offsetHeight + gap) / 8)); }); };
    ajusta(); requestAnimationFrame(ajusta); setTimeout(ajusta, 450);
    let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(ajusta); }); kids.forEach(k => ro.observe(k)); ROMOS.push(ro); });
  document.querySelectorAll("main .cc, main .grid:not(.pgrp):not(.dash):not(.dash2):not(.stats):not(.rgrid)").forEach(g => { const kids = [...g.children].filter(k => !k.matches(".vazio,.empty,.sum") && getComputedStyle(k).display !== "none"); if (kids.length < 2) return; g.classList.add("linhas");
    const ajusta = () => { if (!g.isConnected) return; const cols = getComputedStyle(g).gridTemplateColumns.split(" ").filter(x => parseFloat(x) > 0.5).length || 1;
      kids.forEach(c => { c.style.gridColumn = ""; });
      let soma = 0, ult = null; const fecha = () => { if (ult && soma < cols && cols - soma <= 1) ult.style.gridColumn = `span ${ult._w + cols - soma}`; soma = 0; ult = null; };
      kids.forEach(c => { const m = /span (\d+)/.exec(getComputedStyle(c).gridColumnEnd), w = Math.min(cols, m ? Number(m[1]) : 1); c._w = w; if (soma + w > cols) fecha(); soma += w; ult = c; if (soma >= cols) fecha(); }); fecha(); };
    ajusta(); requestAnimationFrame(ajusta);
    let raf = 0, larg = g.clientWidth; const ro = new ResizeObserver(() => { if (g.clientWidth === larg) return; larg = g.clientWidth; cancelAnimationFrame(raf); raf = requestAnimationFrame(ajusta); }); ro.observe(g); ROMOS.push(ro); }); }
const LIM = [];
const REL_IDS = ["rank", "seis", "diario", "grupos", "cal", "casc", "rosca", "gantt"], relLay = () => by("config", "relLayout") || {};
const relOrdem = () => { const o = (relLay().ordem || []).filter(i => REL_IDS.includes(i)); return [...o, ...REL_IDS.filter(i => !o.includes(i))]; };
async function relSalvar(o) { await store.set("config", "relLayout", { ordem: relOrdem(), tam: relLay().tam || {}, ...o }); render(); }
V.relatorios = () => {
  const arr = doMes(S.aba), rk = porCategoria(arr), cor = S.aba === "despesa" ? "#d9483b" : "#2e9e5b", ed = !!S.relEdit, nome = S.aba === "despesa" ? "Despesas" : "Receitas";
  const vazio = '<div class="empty">Sem dados neste mês.</div>';
  const C = {
    rank: ["Ranking de categorias", barras(rk)],
    seis: [`${nome} por categoria <small class="mut" style="font-weight:400">últimos 6 meses</small>`, empilhado(S.aba)],
    diario: ["Evolução diária", arr.length ? diario(arr, cor) : vazio],
    grupos: ["Grupos e subgrupos", `${rk.length ? rk.map(g => { const sm = new Map(); arr.filter(l => (l.categoriaId || "") === g.id).forEach(l => sm.set(l.subgrupo || "Geral", (sm.get(l.subgrupo || "Geral") || 0) + l.valor)); const subs = [...sm].sort((a, b) => b[1] - a[1]);
      return `<div class="gr"><div class="gl"><i class="lg" style="background:${esc(g.c.cor)}"></i><b>${esc(g.c.icone + " " + g.c.nome)}</b><span>${g.p.toFixed(0)}%</span><b>${brl(g.v)}</b></div><div class="prog"><i style="width:${g.v / (rk[0].v || 1) * 100}%;background:${esc(g.c.cor)}"></i></div>
      ${subs.length === 1 && subs[0][0] === "Geral" ? "" : subs.map(([n, v]) => `<div class="sg"><span>${esc(n)}</span><div class="prog"><i style="width:${v / (g.v || 1) * 100}%;background:${esc(g.c.cor)};opacity:.6"></i></div><span>${brl(v)}</span></div>`).join("")}</div>`; }).join("") : '<div class="empty">Sem dados neste mês.</div>'}`],
    cal: [`Calendário de ${S.aba === "despesa" ? "gastos" : "entradas"} <small class="mut" style="font-weight:400">intensidade por dia</small>`, arr.length ? mapaCalor(arr, cor) : vazio],
    casc: ["Cascata do mês", cascata()],
    gantt: ["Cronograma de parcelas <small class=\"mut\" style=\"font-weight:400\">próximos 12 meses</small>", gantt()],
    rosca: [`${nome} por categoria`, donut(rk.map(r => ({ nome: r.c.icone + " " + r.c.nome, cor: r.c.cor, v: r.v })), brl(total(arr)))]
  };
  const tam = relLay().tam || {}, ordem = relOrdem().filter(i => suave() || (i !== "cal" && i !== "casc" && i !== "gantt")), saas = document.body.classList.contains("mf-saas"), BENTO = { diario: 2, gantt: 2 }, tamDe = id => tam[id] || (saas ? BENTO[id] : 0) || 1;
  const cards = ordem.map((id, k) => `<div class="card rcard t${tamDe(id)}${ed ? " ed" : ""}" data-rid="${id}" ${ed ? 'draggable="true"' : ""}>${ed ? `<div class="rtool"><span class="rgrip" title="Arraste para mudar de lugar">⠿</span><button class="rb" data-act="relMove" data-id="${id}" data-d="-1" ${k ? "" : "disabled"} title="Mover para trás">◀</button><button class="rb" data-act="relMove" data-id="${id}" data-d="1" ${k < ordem.length - 1 ? "" : "disabled"} title="Mover para frente">▶</button><span class="rsp"></span>${[[1, "P"], [2, "M"], [3, "G"]].map(([n, t]) => `<button class="rb${tamDe(id) === n ? " on" : ""}" data-act="relTam" data-id="${id}" data-v="${n}" title="${["Pequeno", "Médio", "Grande"][n - 1]}">${t}</button>`).join("")}</div>` : ""}<h3>${C[id][0]}</h3>${LIM.includes(id) ? `<div class="rlim${(S.relExp || {})[id] ? "" : " fecha"}">${C[id][1]}</div><button class="link rexp" data-act="relExp" data-id="${id}">${(S.relExp || {})[id] ? "Recolher ▲" : "Ver tudo ▼"}</button>` : C[id][1]}</div>`).join("");
  return `<div class="tabs"><button class="d ${S.aba === "despesa" ? "on" : ""}" data-act="aba" data-v="despesa">Despesas</button><button class="rc ${S.aba === "receita" ? "on" : ""}" data-act="aba" data-v="receita">Receitas</button></div>
  <div class="tools" style="margin:8px 0"><span class="sp"></span>${ed ? '<button class="btn ghost" data-act="relReset">Restaurar padrão</button>' : ""}<button class="btn ${ed ? "" : "ghost"}" data-act="relEdit">${ed ? "Concluir" : "Personalizar cards"}</button></div>
  <div class="grid rgrid" style="grid-template-columns:repeat(auto-fit,minmax(290px,1fr))">${cards}</div>`;
};
/* ---------- organização das categorias (catálogo padrão, junção das antigas e subgrupos sugeridos) ---------- */
const nrm = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const CATALOGO = [
  ["Mercado", "🛒", "#f29a38", "despesa", ["Supermercado e atacado", "Hortifrúti", "Padaria", "Bebidas"]],
  ["Refeições", "🍽️", "#e0564a", "despesa", ["Restaurantes", "Fast food", "Sorveterias e lanches", "Delivery"]],
  ["Casa", "🏠", "#8d6e63", "despesa", ["Limpeza", "Utensílios e cozinha", "Manutenção e reparos", "Móveis e decoração", "Eletrodomésticos", "Piscina e jardim"]],
  ["Contas fixas", "📅", "#4a9be0", "despesa", ["Energia", "Água", "Internet", "Telefone e plano", "Gás"]],
  ["Transporte", "🚗", "#5b6ee0", "despesa", ["Combustível", "Estacionamento", "Manutenção do carro", "Manutenção da moto", "Pneus", "Seguro, IPVA e taxas", "Aplicativo e passagem"]],
  ["Cuidados pessoais", "🧴", "#ec6fa0", "despesa", ["Higiene e perfumaria", "Protetor solar e pele", "Cabelo e barbearia", "Roupas e calçados"]],
  ["Saúde", "💊", "#2f8f83", "despesa", ["Farmácia", "Consultas e exames", "Óculos e dentista", "Academia"]],
  ["Eletrônicos e tecnologia", "💻", "#607d8b", "despesa", ["Celular e acessórios", "Computador e periféricos", "Som e vídeo", "Assinaturas digitais"]],
  ["Lazer e viagens", "🎮", "#9c6ade", "despesa", ["Passeios e eventos", "Passagens e hospedagem", "Jogos e hobbies"]],
  ["Educação", "🎓", "#1f8a70", "despesa", ["Faculdade e mensalidades", "Cursos", "Livros e materiais"]],
  ["Compras online", "🛍️", "#ff8a65", "despesa", ["Mercado Livre", "Shopee", "Outros marketplaces"]],
  ["Família e presentes", "🎁", "#d46ab0", "despesa", ["Presentes", "Doações", "Ajuda a familiares"]],
  ["Empréstimos e dívidas", "🤝", "#5b6ee0", "despesa", ["Empréstimo concedido", "Pagamento de empréstimo", "Parcelamento de dívida"]],
  ["Taxas e bancos", "🏦", "#78909c", "despesa", ["Anuidade de cartão", "IOF e juros", "Rotativo", "Tarifas"]],
  ["Negócios", "💼", "#455a64", "despesa", ["Insumos e mercadorias", "Embalagens", "Equipamentos", "Funcionários e diárias", "Aluguel e estrutura", "Marketing", "Impostos e taxas do negócio"]],
  ["Outros", "📦", "#90a4ae", "despesa", ["Sem classificação"]],
  ["Salário e retiradas", "💼", "#2e9e5b", "receita", ["Salário", "Retiradas"]],
  ["Dilcar Eventos", "🏢", "#5b6ee0", "receita", ["Espaço", "Aluguel", "Serviços"]],
  ["Suco Verde", "🥤", "#43a047", "receita", ["Vendas"]],
  ["Frutaí", "🍉", "#ef6c00", "receita", ["Vendas"]],
  ["Reembolsos", "↩️", "#26a69a", "receita", []],
  ["Outras receitas", "➕", "#7e8ce0", "receita", []]
];
// [tipo, categorias antigas, categoria nova, subgrupo (se o lançamento não tiver), regras por subgrupo existente]
const REGRAS_ORG = [
  ["despesa", ["educação"], "Educação"], ["despesa", ["emprestimo", "empréstimo"], "Empréstimos e dívidas"],
  ["despesa", ["mercado", "alimentação"], "Mercado"], ["despesa", ["supermercado (suco verde)"], "Mercado", "Supermercado e atacado"],
  ["despesa", ["restaurante"], "Refeições", "Restaurantes"], ["despesa", ["fastfood", "fast food"], "Refeições", "Fast food"], ["despesa", ["sorveteria"], "Refeições", "Sorveterias e lanches"],
  ["despesa", ["carro", "moto"], "Transporte"], ["despesa", ["anuidade"], "Taxas e bancos", "Anuidade de cartão"], ["despesa", ["marketplace"], "Compras online"],
  ["despesa", ["moradia"], "Casa"], ["despesa", ["manutenção"], "Casa", "Manutenção e reparos", [[/eletrodom/i, "Eletrodomésticos"]]],
  ["despesa", ["academia"], "Saúde", "Academia"], ["despesa", ["doação"], "Família e presentes", "Doações"],
  ["despesa", ["família"], "Família e presentes", "", [[/apple|google|youtube|assinatura/i, "Assinaturas digitais", "Eletrônicos e tecnologia"]]],
  ["despesa", ["lazer"], "Lazer e viagens"], ["despesa", ["roupas"], "Cuidados pessoais", "Roupas e calçados"], ["despesa", ["serviço de assinatura"], "Eletrônicos e tecnologia", "Assinaturas digitais"],
  ["receita", ["salário"], "Salário e retiradas", "Salário"], ["receita", ["suco verde"], "Suco Verde", "Vendas"]
];
// subgrupos já usados em "Contas fixas" que passam a seguir o padrão
const SUBS_FIXAS = [[/equatorial|energia/i, "Energia"], [/[aá]guas? de|^[aá]gua/i, "Água"], [/plano|tim|telefone/i, "Telefone e plano"], [/piscin/i, "Piscina e jardim", "Casa"]];
const subsMais = (catId, arr) => { const oc = (by("config", "catalogo")?.ocultas?.[catId] || []).map(nrm); return [...new Set([...(by("config", "catalogo")?.subs?.[catId] || []), ...(CATALOGO.find(a => nrm(a[0]) === nrm(by("categorias", catId)?.nome))?.[4] || []), ...arr])].filter(n => !oc.includes(nrm(n)) || arr.includes(n)).sort((a, b) => a.localeCompare(b)); };
function planoOrg() {
  const cs = S.data.categorias, alvoId = {}, criar = [], renomear = [], juntar = [], mantidas = [], mapa = {};
  for (const [nome, icone, cor, tipo] of CATALOGO) {
    let sv = cs.find(c => c.tipo === tipo && nrm(c.nome) === nrm(nome));
    if (!sv) { const r = REGRAS_ORG.find(r => r[0] === tipo && r[2] === nome); sv = r && cs.find(c => c.tipo === tipo && r[1].map(nrm).includes(nrm(c.nome))); if (sv) renomear.push({ c: sv, nome }); }
    if (sv) alvoId[tipo + "|" + nome] = sv.id; else { alvoId[tipo + "|" + nome] = null; criar.push({ nome, icone, cor, tipo }); }
  }
  const novoNome = id => { const r = renomear.find(x => x.c.id === id); return r ? r.nome : by("categorias", id)?.nome; };
  for (const c of cs) {
    const alvoDe = CATALOGO.find(a => a[3] === c.tipo && nrm(a[0]) === nrm(novoNome(c.id)) && alvoId[a[3] + "|" + a[0]] === c.id);
    if (alvoDe) continue;
    const r = REGRAS_ORG.find(r => r[0] === c.tipo && r[1].map(nrm).includes(nrm(c.nome)));
    if (r) { mapa[c.id] = r; juntar.push({ de: c, para: r[2] }); } else { const d = c.tipo === "receita" ? "Outras receitas" : "Outros"; mapa[c.id] = [c.tipo, [], d, c.nome]; juntar.push({ de: c, para: d }); }
  }
  // lançamentos e contas mensais afetados
  const mexe = x => { const cOld = by("categorias", x.categoriaId); if (!cOld) return null; let cat = x.categoriaId, sub = x.subgrupo || "", novaCat = null;
    const r = mapa[x.categoriaId]; if (r) { novaCat = r[2]; if (!sub && r[3]) sub = r[3]; for (const [re, s, c2] of r[4] || []) if (re.test(x.subgrupo || "")) { sub = s; if (c2) novaCat = c2; break; } }
    else if (nrm(novoNome(cOld.id)) === "contas fixas" && x.subgrupo) for (const [re, s, c2] of SUBS_FIXAS) if (re.test(x.subgrupo)) { sub = s; if (c2) novaCat = c2; break; }
    if (!novaCat && sub === (x.subgrupo || "")) return null; return { x, novaCat, sub }; };
  const ls = S.data.lancamentos.map(mexe).filter(Boolean), fx = S.data.fixas.map(mexe).filter(Boolean), orc = S.data.orcamentos.filter(o => mapa[o.categoriaId]);
  const cont = {}; ls.forEach(m => { const c = by("categorias", m.x.categoriaId); if (m.novaCat) cont[c.id] = (cont[c.id] || 0) + 1; });
  return { alvoId, criar, renomear, juntar, mantidas, mapa, ls, fx, orc, cont, nSubs: ls.filter(m => !m.novaCat).length + fx.filter(m => !m.novaCat).length };
}
function previaOrg() {
  const p = planoOrg(), li = t => `<li>${t}</li>`, tem = by("config", "backup_organizar");
  $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:560px"><h2>Organizar categorias</h2>
    <div class="mut" style="margin-bottom:10px">Veja o que será feito. Nada é apagado de verdade: o app guarda uma cópia e você pode desfazer depois.</div>
    ${p.criar.length ? `<div class="day">Categorias novas (${p.criar.length})</div><ul class="orgl">${p.criar.map(c => li(`${c.icone} ${esc(c.nome)} <small class="mut">${c.tipo}</small>`)).join("")}</ul>` : ""}
    ${p.renomear.length ? `<div class="day">Renomeadas</div><ul class="orgl">${p.renomear.map(r => li(`${esc(r.c.nome)} → <b>${esc(r.nome)}</b>`)).join("")}</ul>` : ""}
    ${p.juntar.length ? `<div class="day">Juntadas em outra categoria</div><ul class="orgl">${p.juntar.map(j => li(`${esc(j.de.nome)} → <b>${esc(j.para)}</b> <small class="mut">(${p.cont[j.de.id] || 0} lançamentos)</small>`)).join("")}</ul>` : ""}
    ${p.nSubs ? `<div class="day">Subgrupos padronizados</div><ul class="orgl">${li(`${p.nSubs} lançamentos/contas mensais (ex.: Equatorial → Energia, Águas de Teresina → Água)`)}</ul>` : ""}
    ${p.mantidas.length ? `<div class="day">Ficam como estão (sem equivalente no padrão)</div><div class="mut">${p.mantidas.map(c => esc(c.nome)).join(", ")}</div>` : ""}
    <div class="day">Subgrupos sugeridos</div><div class="mut">Cada categoria passa a sugerir os subgrupos do padrão (ex.: Mercado › Hortifrúti, Padaria…) ao lançar.</div>
    <div class="acts">${tem ? '<button class="btn ghost" data-act="orgDesfazer">Desfazer a última</button>' : ""}<span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Cancelar</button><button class="btn" data-act="orgAplicar" ${p.criar.length || p.renomear.length || p.juntar.length || p.nSubs ? "" : "disabled"}>Aplicar organização</button></div></div></div>`;
}
const emLotes = async (arr, fn) => { for (let i = 0; i < arr.length; i += 25) await Promise.all(arr.slice(i, i + 25).map(fn)); };
async function aplicarOrg() {
  const p = planoOrg(), antes = S.data.categorias.map(c => ({ ...c })), id2 = {};
  const bk = { quando: new Date().toISOString(), categorias: antes, lanc: {}, fixas: {}, orc: {}, criadas: [] };
  try {
    for (const c of p.criar) { const nid = await store.add("categorias", { nome: c.nome, icone: c.icone, cor: c.cor, tipo: c.tipo }); p.alvoId[c.tipo + "|" + c.nome] = nid; bk.criadas.push(nid); }
    for (const r of p.renomear) await store.set("categorias", r.c.id, { ...r.c, nome: r.nome });
    const idDe = (tipo, nome) => p.alvoId[tipo + "|" + nome];
    const tipoDe = id => by("categorias", id)?.tipo;
    const dest = m => m.novaCat ? idDe(tipoDe(m.x.categoriaId) || "despesa", m.novaCat) : m.x.categoriaId;
    p.ls.forEach(m => bk.lanc[m.x.id] = [m.x.categoriaId, m.x.subgrupo || ""]); p.fx.forEach(m => bk.fixas[m.x.id] = [m.x.categoriaId, m.x.subgrupo || ""]); p.orc.forEach(o => bk.orc[o.id] = o.categoriaId);
    await store.set("config", "backup_organizar", JSON.parse(JSON.stringify(bk)));
    await emLotes(p.ls, m => store.set("lancamentos", m.x.id, { ...m.x, categoriaId: dest(m), subgrupo: m.sub }));
    await emLotes(p.fx, m => store.set("fixas", m.x.id, { ...m.x, categoriaId: dest(m), subgrupo: m.sub }));
    await emLotes(p.orc, o => store.set("orcamentos", o.id, { ...o, categoriaId: idDe(tipoDe(o.categoriaId) || "despesa", p.mapa[o.categoriaId][2]) }));
    const subs = {}; for (const [nome, , , tipo, ss] of CATALOGO) { const id = idDe(tipo, nome); if (id && ss.length) subs[id] = ss; }
    await store.set("config", "catalogo", { subs });
    const sobra = p.juntar.map(j => j.de.id).filter(id => !S.data.lancamentos.some(l => l.categoriaId === id && !p.ls.some(m => m.x.id === l.id)) && !S.data.fixas.some(f => f.categoriaId === id && !p.fx.some(m => m.x.id === f.id)));
    if (sobra.length) await store.del("categorias", sobra);
    $("#modal").innerHTML = ""; toast(`Categorias organizadas: ${p.criar.length} novas, ${p.juntar.length} juntadas, ${p.ls.length} lançamentos ajustados.`);
  } catch (e) { toast("Não foi possível concluir: " + (e.code || e.message) + ". Use 'Desfazer a última' se algo ficou pela metade."); }
}
async function desfazerOrg() {
  const bk = by("config", "backup_organizar"); if (!bk) return toast("Não há organização para desfazer.");
  try {
    await emLotes(bk.categorias, c => store.set("categorias", c.id, c));
    await emLotes(Object.entries(bk.lanc), ([id, [c, s]]) => { const l = by("lancamentos", id); return l ? store.set("lancamentos", id, { ...l, categoriaId: c, subgrupo: s }) : null; });
    await emLotes(Object.entries(bk.fixas), ([id, [c, s]]) => { const f = by("fixas", id); return f ? store.set("fixas", id, { ...f, categoriaId: c, subgrupo: s }) : null; });
    await emLotes(Object.entries(bk.orc), ([id, c]) => { const o = by("orcamentos", id); return o ? store.set("orcamentos", id, { ...o, categoriaId: c }) : null; });
    const usadas = new Set(bk.categorias.map(c => c.id)), novas = bk.criadas.filter(id => !usadas.has(id)); if (novas.length) await store.del("categorias", novas);
    await store.del("config", "backup_organizar"); $("#modal").innerHTML = ""; toast("Organização desfeita.");
  } catch (e) { toast("Não foi possível desfazer: " + (e.code || e.message)); }
}
const usoSub = (catId, n) => S.data.lancamentos.filter(l => l.categoriaId === catId && (l.subgrupo || "") === n).length + S.data.fixas.filter(f => f.categoriaId === catId && (f.subgrupo || "") === n).length;
const subsDe = catId => subsMais(catId, [...new Set([...S.data.lancamentos, ...S.data.fixas].filter(x => x.categoriaId === catId && x.subgrupo).map(x => x.subgrupo))]);
const salvarCatalogo = patch => { const c = { ...(by("config", "catalogo") || {}) }; delete c.id; return store.set("config", "catalogo", { ...c, ...patch }); };
function formSub(catId, antigo) {
  const c = by("categorias", catId); if (!c) return;
  const uso = antigo ? usoSub(catId, antigo) : 0;
  openForm({ title: antigo ? `Editar subcategoria — ${c.nome}` : `Nova subcategoria — ${c.nome}`, values: { nome: antigo || "" }, fields: [{ k: "nome", label: "Nome da subcategoria" }],
    onSave: async v => {
      const n = (v.nome || "").trim(); if (!n) { toast("Informe o nome."); return false; }
      if (nrm(n) !== nrm(antigo || "") && subsDe(catId).some(x => nrm(x) === nrm(n))) { toast("Já existe uma subcategoria com esse nome."); return false; }
      const cat0 = by("config", "catalogo") || {}, subs = { ...(cat0.subs || {}) }, oc = { ...(cat0.ocultas || {}) };
      let lista = [...(subs[catId] || [])], ocl = (oc[catId] || []).filter(x => nrm(x) !== nrm(n));
      if (antigo && n !== antigo) { lista = lista.filter(x => x !== antigo); if (!ocl.some(x => nrm(x) === nrm(antigo))) ocl.push(antigo); }
      if (!lista.includes(n)) lista.push(n);
      subs[catId] = lista; oc[catId] = ocl;
      await salvarCatalogo({ subs, ocultas: oc });
      if (antigo && n !== antigo) {
        await emLotes(S.data.lancamentos.filter(l => l.categoriaId === catId && (l.subgrupo || "") === antigo), l => store.set("lancamentos", l.id, { ...l, subgrupo: n }));
        await emLotes(S.data.fixas.filter(f => f.categoriaId === catId && (f.subgrupo || "") === antigo), f => store.set("fixas", f.id, { ...f, subgrupo: n }));
      }
    },
    onDelete: antigo ? async () => {
      if (uso) return toast(`Esta subcategoria tem ${uso} ${uso === 1 ? "lançamento" : "lançamentos"}. Mude-os de subcategoria antes de excluir.`);
      const cat0 = by("config", "catalogo") || {}, subs = { ...(cat0.subs || {}) }, oc = { ...(cat0.ocultas || {}) };
      subs[catId] = (subs[catId] || []).filter(x => x !== antigo); oc[catId] = [...new Set([...(oc[catId] || []), antigo])];
      await salvarCatalogo({ subs, ocultas: oc });
    } : null });
}
V.categorias = () => {
  const cats = t => S.data.categorias.filter(c => c.tipo === t).sort((a, b) => a.nome.localeCompare(b.nome));
  const bloco = (t, nome) => `<div class="card"><h3>${nome} <button class="link" data-act="editCat" data-tipo="${t}">+ nova</button></h3>${cats(t).map(c => `<div class="row" data-act="editCat" data-id="${c.id}">${av(c.icone, c.cor)}<div class="tx">${esc(c.nome)}</div><small class="mut">${subsDe(c.id).length} sub</small></div>`).join("") || '<div class="empty">Nenhuma.</div>'}</div>`;
  const blocoSub = (t, nome) => `<div class="card"><h3>${nome}</h3>${cats(t).map(c => { const ss = subsDe(c.id);
    return `<div class="agh"><b>${esc(c.icone + " " + c.nome)}</b><button class="link" data-act="subNova" data-cat="${c.id}">+ subcategoria</button></div>${ss.map(n => `<div class="row" data-act="subEdit" data-cat="${c.id}" data-n="${esc(n)}"><div class="tx">${esc(n)}</div><small class="mut">${usoSub(c.id, n) || ""}</small>${ico("mais")}</div>`).join("") || '<div class="empty" style="padding:6px 0">Sem subcategorias.</div>'}`; }).join("") || '<div class="empty">Crie uma categoria primeiro.</div>'}</div>`;
  return `<div class="tools"><h2 style="flex:1">Categorias</h2><button class="btn ghost" data-act="orgPrevia">✨ Organizar categorias</button><button class="btn" data-act="editCat">Nova categoria</button></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">${bloco("despesa", "Despesas")}${blocoSub("despesa", "Subcategorias de despesas")}${bloco("receita", "Receitas")}${blocoSub("receita", "Subcategorias de receitas")}</div>`;
};
/* ---------- Energia (Equatorial + solar) ---------- */
const kwh = v => (Math.abs(v) < 0.005 ? 0 : v).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " kWh";
const numE = v => v === "" || v == null ? null : parseMoney(v);
// Para cada mês: solar usado na hora = gerado − injetado; consumo da casa = rede + solar usado na hora;
// créditos do mês = injetado − consumido da rede; estoque = soma acumulada (nunca abaixo de zero)
const dataLeit = e => e.data || `${e.mes}-01`;
const diasEntre = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8))) / 864e5);
// Cada fonte (Equatorial, Solplanet, medidor) pode ser lida em dias diferentes. A Equatorial informa o total do período (fatura);
// o inversor e o medidor mostram um número acumulado, então o consumo sai da diferença entre duas leituras. Cada trecho vira uma
// média por dia e o app recalcula quanto cabe exatamente nos dias da Equatorial.
const temEq = e => (Number(e.consumido) || 0) > 0 || (Number(e.injetado) || 0) > 0;
function segEquatorial() {
  let ant = null; const out = [];
  for (const e of S.data.energia.filter(temEq).sort((a, b) => dataLeit(a).localeCompare(dataLeit(b)))) {
    const fim = dataLeit(e); let ini = e.eqIni || ant || addDias(fim, -30); const estimado = !e.eqIni && !ant; if (ini >= fim) ini = addDias(fim, -1);
    out.push({ id: e.id, ini, fim, dias: diasEntre(ini, fim), estimado }); ant = fim;
  }
  return out;
}
function segFonte(acumK, valK, fimK, iniK) {
  let ant = null, antAcum = null, antAcumData = null; const out = [], fimDe = e => e[fimK] || dataLeit(e);
  for (const e of [...S.data.energia].sort((a, b) => fimDe(a).localeCompare(fimDe(b)))) {
    const fim = fimDe(e), a = Number(e[acumK]) || 0, v = Number(e[valK]) || 0;
    if (a > 0) {
      if (antAcum != null && fim > antAcumData && a >= antAcum) { const dias = diasEntre(antAcumData, fim); out.push({ id: e.id, ini: antAcumData, fim, dias, v: r2(a - antAcum), taxa: (a - antAcum) / dias, de: antAcum, ate: a, acum: true }); }
      antAcum = a; antAcumData = fim; ant = fim;
    } else if (v > 0) {
      let ini = e[iniK] || ant || addDias(fim, -30); const estimado = !e[iniK] && !ant; if (ini >= fim) ini = addDias(fim, -1);
      const dias = diasEntre(ini, fim); out.push({ id: e.id, ini, fim, dias, v, taxa: v / dias, estimado }); ant = fim;
    }
  }
  return { segs: out, leituras: S.data.energia.filter(e => (Number(e[acumK]) || 0) > 0).length };
}
// Energia de uma fonte dentro do intervalo (a, b]: soma dias × média diária; dias sem leitura usam a média do trecho mais próximo
function energiaNo(segs, a, b) {
  if (!segs.length) return null; let tot = 0, fora = 0;
  for (let d = addDias(a, 1); d <= b; d = addDias(d, 1)) {
    let sg = segs.find(x => d > x.ini && d <= x.fim);
    if (!sg) { fora++; sg = segs.find(x => x.ini >= d) || segs[segs.length - 1]; }
    tot += sg.taxa;
  }
  return { v: r2(tot), fora, usados: segs.filter(x => x.fim > a && x.ini < b) };
}
// Geração e consumo da casa pela ponte do Home Assistant (energiaDia), quando não há leitura manual da Solplanet / medidor no período.
// Dias [a, b): o leiturista passa de manhã, então o dia da leitura conta para o período novo. Dias sem dado viram média dos que têm.
function ponteNo(k, a, b) {
  const ds = (S.data.energiaDia || []).filter(d => d.id >= a && d.id < b && Number(d[k]) > 0); if (!ds.length) return null;
  const dias = diasEntre(a, b), v = ds.reduce((s, d) => s + Number(d[k]), 0);
  return { v: Math.round(v * dias / ds.length), cobertos: ds.length, dias, parcial: ds.length < dias };
}
function energiaCalc() {
  let estoque = Number(by("config", "energia")?.creditoInicial) || 0;
  const sol = segFonte("gerAcum", "gerado", "solData", "solIni"), med = segFonte("medAcum", "medidor", "medData", "medIni");
  let tarAnt = null, tgdAnt = null;
  return segEquatorial().map(q => {
    const e = by("energia", q.id), cons = e.consumido || 0, inj = e.injetado || 0, g = energiaNo(sol.segs, q.ini, q.fim), mm = energiaNo(med.segs, q.ini, q.fim);
    const pg = g ? null : ponteNo("solar", q.ini, q.fim), pm = mm ? null : ponteNo("casa", q.ini, q.fim);
    const ger = g ? g.v : pg ? pg.v : null, direto = ger != null ? r2(ger - inj) : null, casa = direto != null ? r2(cons + direto) : null, saldoMes = r2(inj - cons), antes = estoque;
    const usados = saldoMes < 0 ? Math.min(antes, -saldoMes) : 0, pagar = saldoMes < 0 ? r2(-saldoMes - usados) : 0;
    estoque = r2(Math.max(0, antes + saldoMes));
    const informado = e.creditoFatura !== "" && e.creditoFatura != null; if (informado) estoque = Number(e.creditoFatura) || 0;
    const exato = (r, sg) => r && r.fora === 0 && r.usados.length === 1 && r.usados[0].ini === q.ini && r.usados[0].fim === q.fim;
    // Economia com o solar (R$): energia usada na hora × tarifa + energia compensada × (tarifa − parcela GD2 que ainda é cobrada)
    const tar = Number(e.tarifa) || tarAnt, tgd = Number(e.tarifaGD) || tgdAnt; if (tar) tarAnt = tar; if (tgd) tgdAnt = tgd;
    const compensado = r2(cons - pagar), medV = mm ? mm.v : pm ? pm.v : null;
    const econ = tar ? r2(Math.max(0, direto ?? 0) * tar + compensado * (tar - (tgd || 0))) : null;
    const casaRef = casa ?? medV, semSolar = tar && casaRef > 0 ? r2(casaRef * tar + (Number(e.cip) || 0)) : null;
    return { e, ponteGer: !!pg, ponteMed: !!pm, data: q.fim, de: q.ini, dias: q.dias, estimado: q.estimado, cons, inj, ger, g, gerAj: !!g && !exato(g), mm, medAj: !!mm && !exato(mm), solLeit: sol.leituras, medLeit: med.leituras,
      direto, casa, saldoMes, usados: r2(usados), pagar, estoque, informado, med: medV, dif: medV != null && casa != null ? r2(medV - casa) : null,
      pg, pm, tar, tgd, compensado, econ, semSolar,
      pAuto: ger > 0 ? direto / ger * 100 : 0, pSolar: casa > 0 ? direto / casa * 100 : 0 };
  });
}
function graficoEnergia(rows) {
  const d = rows.slice(-12); if (!d.length) return '<div class="empty">Sem dados ainda.</div>';
  const pd = (x, k) => Math.max(0, x[k] || 0) / (x.dias || 1), sr = [["ger", "#f5b335", "Gerado"], ["direto", "#2e9e5b", "Solar usado na hora"], ["inj", "#4a9be0", "Injetado"], ["cons", "#d9483b", "Consumido da rede"]];
  const max = Math.max(...d.flatMap(x => sr.map(([k]) => pd(x, k))), 1), W = 360, H = 180, base = H - 24, slot = (W - 16) / d.length, bw = Math.min(14, slot / 4 - 2), h = v => v / max * (base - 14);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:640px;display:block;margin:0 auto"><line x1="6" y1="${base}" x2="${W - 6}" y2="${base}" stroke="currentColor" opacity=".2"/>
  ${d.map((x, i) => { const x0 = 8 + slot * i + (slot - (bw + 2) * 4) / 2; return sr.map(([k, cor, n], j) => `<rect x="${x0 + j * (bw + 2)}" y="${base - h(pd(x, k))}" width="${bw}" height="${h(pd(x, k))}" rx="3" fill="${cor}"><title>${n}: ${kwh(pd(x, k))}/dia</title></rect>`).join("") + `<text x="${8 + slot * i + slot / 2}" y="${H - 8}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${dataBR(x.data).slice(0, 5)}</text>`; }).join("")}</svg>
  <div class="sum" style="margin-top:4px">${sr.map(([, cor, n]) => `<span><i class="lg" style="background:${cor}"></i>${n}</span>`).join("")}<span>· valores em kWh por dia</span></div>`;
}
const fW = w => w == null || isNaN(w) ? "—" : Math.abs(w) >= 1000 ? (w / 1000).toFixed(2).replace(".", ",") + " kW" : Math.round(w).toLocaleString("pt-BR") + " W";
const aoVivo = () => { const d = by("config", "energiaAoVivo"); if (!d) return null; const ts = Number(d.ts) || (d.ts ? Date.parse(d.ts) : 0), min = ts ? (Date.now() - ts) / 60000 : null, solar = d.solarW == null ? null : Number(d.solarW), rede = d.redeW == null ? null : Number(d.redeW), casa = d.casaW != null ? Number(d.casaW) : solar != null && rede != null ? Math.max(0, solar + rede) : null;
  return { d, ts, min, solar, rede, casa, fresco: min != null && min <= 5, fases: Array.isArray(d.fases) ? d.fases : [] }; };
const quando = m => m == null ? "sem horário" : m < 1 ? "agora há pouco" : m < 60 ? `há ${Math.round(m)} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : `há ${Math.floor(m / 1440)} d`;
function cardAoVivo() { const v = aoVivo();
  return `<div class="card clk vivo" data-act="energiaAoVivo" style="margin-bottom:14px;display:flex;align-items:center;gap:14px;flex-wrap:wrap"><span class="dot" style="background:#f5b335;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:22px">⚡</span>
  <div style="flex:1;min-width:180px"><b>Medição de energia ao vivo</b><div class="mut" style="font-size:13px">${v ? `${v.fresco ? '<span class="pos">● ao vivo</span>' : '<span class="mut">○ desatualizado</span>'} · atualizado ${quando(v.min)}` : "Inversor Solplanet e medidor trifásico · ainda sem conexão"}</div></div>
  ${v && v.fresco ? `<div style="display:flex;gap:18px;flex-wrap:wrap"><div><small class="mut">Solar agora</small><div class="b pos">${fW(v.solar)}</div></div><div><small class="mut">Casa agora</small><div class="b">${fW(v.casa)}</div></div><div><small class="mut">Rede</small><div class="b ${v.rede > 0 ? "neg" : "pos"}">${v.rede == null ? "—" : (v.rede > 0 ? "↘ " : "↗ ") + fW(Math.abs(v.rede))}</div></div></div>` : ""}<span class="mut" style="font-size:20px">›</span></div>`; }
const HK = ["casa", "f1", "f2", "f3", "solar", "compra", "inj"], HP = [["h", "Hora"], ["d", "Dia"], ["s", "Semana"], ["m", "Mês"], ["a", "Ano"]];
const segDe = ds => { const d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function histBuckets(p) {
  const soma = (rows, keyFn, lblFn, n) => { const m = new Map(); rows.forEach(r => { const k = keyFn(r), o = m.get(k) || { k, casa: 0, f1: 0, f2: 0, f3: 0, solar: 0, compra: 0, inj: 0 }; HK.forEach(c => { o[c] += Number(r[c]) || 0; }); m.set(k, o); }); return [...m.values()].sort((a, b) => a.k.localeCompare(b.k)).slice(-n).map(o => ({ ...o, lbl: lblFn(o.k) })); };
  const dias = S.data.energiaDia || [];
  if (p === "h") return [...(S.data.energiaH || [])].sort((a, b) => a.t - b.t).slice(-24).map(r => ({ ...r, lbl: pad(new Date(r.t).getHours()) + "h" }));
  if (p === "d") return soma(dias, r => r.id, k => dataBR(k).slice(0, 5), 30);
  if (p === "s") return soma(dias, r => segDe(r.id), k => dataBR(k).slice(0, 5), 12);
  if (p === "m") return soma(dias, r => r.id.slice(0, 7), k => MESES[Number(k.slice(5)) - 1].slice(0, 3), 12);
  return soma(dias, r => r.id.slice(0, 4), k => k, 6);
}
function barrasKwh(b, series, empilhado) {
  if (!b.length) return '<div class="empty">Ainda sem histórico. A ponte grava um ponto por hora.</div>';
  const W = 360, H = 190, base = H - 24, slot = (W - 16) / b.length;
  const tot = x => empilhado ? series.reduce((a, [k]) => a + (Number(x[k]) || 0), 0) : Math.max(...series.map(([k]) => Number(x[k]) || 0));
  const max = Math.max(...b.map(tot), 0.1), h = v => v / max * (base - 14), bw = empilhado ? Math.min(22, slot - 4) : Math.min(12, slot / series.length - 1);
  const barras = b.map((x, i) => { const cx = 8 + slot * i; let y = base;
    const rs = series.map(([k, cor, n], j) => { const v = Number(x[k]) || 0, hh = h(v); if (empilhado) { y -= hh; return `<rect x="${cx + (slot - bw) / 2}" y="${y}" width="${bw}" height="${hh}" fill="${cor}"><title>${x.lbl} · ${n}: ${kwh(v)}</title></rect>`; }
      return `<rect x="${cx + (slot - (bw + 1) * series.length) / 2 + j * (bw + 1)}" y="${base - hh}" width="${bw}" height="${hh}" rx="2" fill="${cor}"><title>${x.lbl} · ${n}: ${kwh(v)}</title></rect>`; }).join("");
    return rs + (b.length <= 14 || i % Math.ceil(b.length / 12) === 0 ? `<text x="${cx + slot / 2}" y="${H - 8}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${x.lbl}</text>` : ""); }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:720px;display:block;margin:0 auto"><line x1="6" y1="${base}" x2="${W - 6}" y2="${base}" stroke="currentColor" opacity=".2"/>${barras}</svg>
  <div class="sum" style="margin-top:4px">${series.map(([, cor, n]) => `<span><i class="lg" style="background:${cor}"></i>${n}</span>`).join("")}<span>· kWh</span></div>`;
}
function cardHist() { const p = S.histP || "d", b = histBuckets(p), tot = b.reduce((a, x) => a + (x.casa || 0), 0);
  return `<div class="card" style="margin-top:14px"><div class="tools" style="margin-bottom:8px"><h3 style="flex:1;min-width:140px">Histórico de energia</h3>${HP.map(([k, n]) => `<button class="pill ${p === k ? "on" : ""}" data-act="histP" data-v="${k}">${n}</button>`).join("")}</div>
  <h3>Consumo da casa por fase</h3>${barrasKwh(b, [["f1", "#4a9be0", "L1"], ["f2", "#7e57c2", "L2"], ["f3", "#2e9e5b", "L3"]], true)}
  <h3 style="margin-top:14px">Solar e rede</h3>${barrasKwh(b, [["solar", "#f5b335", "Solar"], ["compra", "#d9483b", "Comprado da rede"], ["inj", "#26a69a", "Injetado na rede"]], false)}
  <div class="mut" style="font-size:13px;margin-top:8px">Consumo da casa no período mostrado: <b>${kwh(tot)}</b></div></div>`; }
function paginaAoVivo() { const v = aoVivo(), CAP = 20000;
  const box = (cor, sym, val, lbl, c = "") => `<div class="card stat"><span class="dot" style="background:${cor}">${sym}</span><div><div class="v ${c}">${val}</div><small>${lbl}</small></div></div>`;
  const fases = v?.fases || [], tp = fases.reduce((a, f) => a + (Number(f.w) || 0), 0);
  return `<div class="tools"><button class="pill" data-act="voltarAoVivo">‹ Energia</button><h2 style="flex:1;min-width:140px">Medição ao vivo</h2>${v ? `<span class="chip">${v.fresco ? "● ao vivo" : "○ desatualizado"} · ${quando(v.min)}</span>` : ""}</div>
  ${v ? `${v.fresco ? "" : '<div class="aviso" style="cursor:default;margin-bottom:12px">Os dados estão desatualizados (último envio ' + quando(v.min) + '). À noite o inversor desliga e o solar fica em zero; de dia, confira se a conexão está ligada.</div>'}
  <div class="stats s5" style="margin-bottom:14px">${box("#f5b335", "☀", fW(v.solar), "Geração solar agora", "pos")}${box("#7e57c2", "🏠", fW(v.casa), "Consumo da casa agora")}${box(v.rede > 0 ? "#d9483b" : "#4a9be0", v.rede > 0 ? "↘" : "↗", fW(v.rede == null ? null : Math.abs(v.rede)), v.rede == null ? "Rede" : v.rede > 0 ? "Comprando da Equatorial" : "Injetando na Equatorial", v.rede > 0 ? "neg" : "pos")}${box("#ff8f00", "⚡", fW(v.solar != null && v.casa != null ? Math.min(v.solar, v.casa) : null), "Consumo instantâneo da geração solar", "pos")}${box("#2e9e5b", "∑", v.d.eHoje == null ? "—" : kwh(Number(v.d.eHoje)), "Gerado hoje")}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start">
    <div class="card" style="text-align:center"><h3>Uso da capacidade do inversor</h3><div class="gauge-card" style="cursor:default">${gauge(v.solar == null ? 0 : v.solar / CAP * 100, "#f5b335")}<small>${fW(v.solar)} de ${fW(CAP)} (ASW20K-LT-G2 Pro)</small></div></div>
    <div class="card"><h3>Medidor trifásico por fase</h3>${fases.length ? `<div style="overflow:auto"><table><thead><tr><th>Fase</th><th>Tensão</th><th>Corrente</th><th>Potência</th></tr></thead><tbody>${fases.map((f, i) => `<tr><td>L${i + 1}</td><td>${f.v == null ? "—" : Number(f.v).toFixed(1).replace(".", ",") + " V"}</td><td>${f.a == null ? "—" : Number(f.a).toFixed(2).replace(".", ",") + " A"}</td><td class="b">${fW(Number(f.w))}</td></tr>`).join("")}</tbody><tfoot><tr><td>Total</td><td></td><td></td><td>${fW(tp)}</td></tr></tfoot></table></div>` : '<div class="empty">O medidor trifásico ainda não enviou dados.</div>'}</div>
  </div>${cardHist()}` : `<div class="card" style="max-width:640px"><h3>Aguardando a conexão</h3><div class="mut" style="line-height:1.55">Esta página mostra a geração solar, o consumo da casa, o que entra e sai da rede e cada fase do medidor, atualizando sozinha.<br><br>Ainda não chegou nenhuma leitura. Quando o inversor Solplanet e o medidor Tuya estiverem conectados ao app, os valores aparecem aqui.</div></div>`}`; }
V.energia = () => {
  if (S.energiaVivo) return paginaAoVivo();
  const rows = energiaCalc(), x = [...rows].reverse().find(r => ymOf(r.data) === S.mes), mes = `${MESES[Number(S.mes.slice(5)) - 1]} ${S.mes.slice(0, 4)}`, ini = Number(by("config", "energia")?.creditoInicial) || 0;
  const ant = [...rows].reverse().find(r => ymOf(r.data) < S.mes), estoqueAtual = x ? x.estoque : ant ? ant.estoque : ini, K = v => v == null ? "—" : kwh(v);
  const box = (cor, sym, v, lbl, c = "", extra = "") => `<div class="card stat"><span class="dot" style="background:${cor}">${sym}</span><div><div class="v ${c}">${v}</div><small>${lbl}</small>${extra}</div></div>`;
  const falta = n => n === 0 ? "nenhuma leitura lançada ainda" : "só há 1 leitura acumulada; o cálculo começa quando você lançar a próxima";
  const aj = (r, nome, n) => !r ? `<div><span>${nome}: ${falta(n)}</span><b>—</b></div>` : (r.usados.length ? r.usados.map(sg => `<div><span>${nome}: ${sg.acum ? `de ${kwh(sg.de).replace(" kWh", "")} para ${kwh(sg.ate)}` : `${kwh(sg.v)}`} entre ${dataBR(sg.ini).slice(0, 5)} e ${dataBR(sg.fim).slice(0, 5)} (${sg.dias} dias${sg.estimado ? ", início estimado" : ""}) = ${kwh(sg.v)} · ${kwh(sg.taxa)}/dia</span><b></b></div>`).join("") : `<div><span>${nome}: nenhuma leitura cai dentro deste período; usei a média diária da leitura mais próxima</span><b></b></div>`) + `<div><span>${nome} nos ${x.dias} dias da Equatorial${r.fora ? ` (${r.fora} ${r.fora === 1 ? "dia estimado" : "dias estimados"})` : ""}</span><b>${kwh(r.v)}</b></div>`;
  const pd = (r, v) => v == null ? "—" : kwh(v / (r.dias || 1));
  const econAno = r2(rows.filter(r => r.data.slice(0, 4) === S.mes.slice(0, 4) && r.econ != null).reduce((a, r) => a + r.econ, 0));
  const lanc = [...S.data.energia].sort((a, b) => dataLeit(b).localeCompare(dataLeit(a)));
  return `<div class="tools"><h2 style="flex:1">Energia</h2><button class="btn" data-act="editEnergia">Nova leitura</button><button class="btn ghost" data-act="lerFatura" title="Lê a fatura da Equatorial (PDF ou foto) e preenche a leitura">📄 Ler fatura</button><button class="btn ghost" data-act="energiaIni">Créditos iniciais</button><input type="file" id="enFatura" accept="application/pdf,image/*" hidden></div>
  ${cardAoVivo()}
  ${cardCiclo()}
  ${cardExpira(rows)}
  ${x ? `<div class="sum" style="justify-content:flex-start;margin:0 2px 12px"><span>Período da Equatorial: <b>${dataBR(x.de)} a ${dataBR(x.data)}</b> (${x.dias} dias${x.estimado ? " — início estimado em 30 dias; edite e informe a data da leitura anterior" : ""})</span>${x.casa != null ? `<span>média da casa: <b>${kwh(x.dias > 0 ? x.casa / x.dias : 0)}/dia</b></span>` : ""}${econAno ? `<span>economia do solar em ${S.mes.slice(0, 4)}: <b class="pos">${brl(econAno)}</b></span>` : ""}${x.ponteGer || x.ponteMed ? '<span class="mut">geração/consumo da casa pela ponte do Home Assistant</span>' : ""}</div>
  <div class="stats s4" style="margin-bottom:14px">
    ${box("#f5b335", "☀", K(x.ger), x.ponteGer ? "Gerado (pela ponte)" : "Gerado (Solplanet)", "", x.ger == null ? '<span class="chip">aguardando a próxima leitura</span>' : x.ponteGer ? `<span class="chip">${x.pg.cobertos}/${x.pg.dias} dias</span>` : x.gerAj ? '<span class="chip">ajustado ao período da Equatorial</span>' : "")}
    ${box("#2e9e5b", "⚡", K(x.direto), "Solar usado na hora", x.direto == null ? "" : x.direto < 0 ? "neg" : "pos", x.direto == null ? "" : `<span class="chip">${x.pAuto.toFixed(0)}% do que foi gerado</span>`)}
    ${box("#4a9be0", "↗", kwh(x.inj), "Injetado na Equatorial")}
    ${box("#d9483b", "↘", kwh(x.cons), "Consumido da Equatorial")}
    ${box("#7e57c2", "🏠", K(x.casa), "Consumo da casa (calculado)", "", x.casa == null ? "" : `<span class="chip">${x.pSolar.toFixed(0)}% veio do solar</span>`)}
    ${box(x.saldoMes >= 0 ? "#2e9e5b" : "#f29a38", "±", (x.saldoMes >= 0 ? "+" : "−") + kwh(Math.abs(x.saldoMes)), x.saldoMes >= 0 ? "Créditos adicionados no período" : "Faltou no período (injetado − consumido)", x.saldoMes >= 0 ? "pos" : "neg", x.saldoMes < 0 ? `<span class="chip">usou ${kwh(x.usados)} do estoque${x.pagar > 0 ? " · " + kwh(x.pagar) + " sem crédito" : ""}</span>` : "")}
    ${box("#3b7ddd", "🔋", kwh(x.estoque), "Estoque de créditos na Equatorial", "", x.informado ? '<span class="chip">valor informado da fatura</span>' : "")}
    ${box("#2e9e5b", "💰", x.econ == null ? "—" : brl(x.econ), "Economia do solar", x.econ == null ? "" : "pos", x.econ == null ? '<span class="chip">falta a tarifa</span>' : x.semSolar ? `<span class="chip">sem solar ≈ ${brl(Math.round(x.semSolar))}</span>` : "")}
  </div>
  ${x.direto != null && x.direto < 0 ? '<div class="aviso ruim" style="cursor:default">O injetado ficou maior que o gerado neste período, o que não é possível. Confira as datas e os valores da Solplanet.</div>' : ""}
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start;margin-bottom:14px">
    <div class="card"><h3>Conferência com o medidor privado${x.ponteMed ? ` <span class="chip">pela ponte · ${x.pm.cobertos} de ${x.pm.dias} dias</span>` : ""}</h3>${x.med != null && x.casa != null ? `<div class="leg"><div style="border:0"><span>Medidor privado no período da Equatorial</span><b>${kwh(x.med)}</b></div><div><span>Calculado: rede (${kwh(x.cons)}) + solar usado na hora (${kwh(x.direto)})</span><b>${kwh(x.casa)}</b></div>
      <div><span>Diferença (medidor − calculado)</span><b class="${Math.abs(x.dif) > Math.max(5, x.casa * 0.03) ? "neg" : "pos"}">${x.dif >= 0 ? "+" : "−"}${kwh(Math.abs(x.dif))}${x.casa ? ` (${(x.dif / x.casa * 100).toFixed(1).replace(".", ",")}%)` : ""}</b></div>
      <div><span>Solar usado na hora segundo o medidor (medidor − rede)</span><b>${kwh(r2(x.med - x.cons))}</b></div></div>
      <div class="sum" style="justify-content:flex-start">${Math.abs(x.dif) > Math.max(5, x.casa * 0.03) ? "A diferença passou de 3%. Enquanto houver dias estimados isso é esperado; tende a diminuir com mais leituras." : "As medições batem (diferença de até 3%)."}</div>` : x.med != null ? `<div class="leg"><div style="border:0"><span>Medidor privado no período da Equatorial</span><b>${kwh(x.med)}</b></div><div><span>Solar usado na hora segundo o medidor (medidor − rede)</span><b>${kwh(r2(x.med - x.cons))}</b></div></div><div class="sum" style="justify-content:flex-start">Falta a geração da Solplanet para fechar a conferência.</div>` : `<div class="empty">Medidor privado: ${falta(x.medLeit)}.</div>`}</div>
    <div class="card"><h3>Padronização das datas</h3><div class="leg"><div style="border:0"><span>Equatorial: ${dataBR(x.de).slice(0, 5)} a ${dataBR(x.data).slice(0, 5)} (${x.dias} dias) — é o período de referência</span><b></b></div>${aj(x.g, "Solplanet", x.solLeit)}${aj(x.mm, "Medidor", x.medLeit)}</div>
      <div class="sum" style="justify-content:flex-start">O inversor e o medidor mostram números acumulados. O app pega a diferença entre duas leituras, transforma em média por dia e recalcula para os mesmos dias da fatura da Equatorial, mesmo que você tenha olhado cada um em um dia diferente.</div></div>
  </div>` : `<div class="card empty" style="margin-bottom:14px">Nenhuma fatura da Equatorial lançada em ${mes.toLowerCase()}. Estoque de créditos até aqui: <b>${kwh(estoqueAtual)}</b>.</div>`}
  <div class="card" style="margin-bottom:14px"><h3>Comparação entre períodos (média por dia)</h3>${rows.length ? graficoEnergia(rows) + `<div style="overflow:auto;margin-top:10px"><table><thead><tr><th>Leitura</th><th>Dias</th><th>Gerado/dia</th><th>Usado na hora/dia</th><th>Injetado/dia</th><th>Consumido rede/dia</th><th>Casa/dia</th><th>Medidor/dia</th></tr></thead><tbody>
    ${[...rows].reverse().map(r => `<tr class="click" data-act="editEnergia" data-id="${r.e.id}"><td>${dataBR(r.data)}</td><td>${r.dias}</td><td>${pd(r, r.ger)}</td><td>${pd(r, r.direto)}</td><td>${pd(r, r.inj)}</td><td>${pd(r, r.cons)}</td><td class="b">${pd(r, r.casa)}</td><td>${pd(r, r.med)}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">Lance uma fatura da Equatorial para começar.</div>'}</div>
  <div class="card" style="margin-bottom:14px"><h3>Histórico (totais do período da Equatorial)</h3>${rows.length ? `<div style="overflow:auto"><table><thead><tr><th>Data da leitura</th><th>Dias</th><th>Gerado</th><th>Usado na hora</th><th>Injetado</th><th>Consumido rede</th><th>Casa (calc.)</th><th>Medidor</th><th>Diferença</th><th>Créditos do período</th><th>Estoque</th><th>Economia</th></tr></thead><tbody>
    ${[...rows].reverse().map(r => `<tr class="click" data-act="editEnergia" data-id="${r.e.id}"><td>${dataBR(r.data)}</td><td>${r.dias}</td><td>${K(r.ger)}${r.gerAj ? " ~" : ""}</td><td>${K(r.direto)}</td><td>${kwh(r.inj)}</td><td>${kwh(r.cons)}</td><td>${K(r.casa)}</td><td>${K(r.med)}${r.medAj ? " ~" : ""}</td><td>${r.dif == null ? "—" : (r.dif >= 0 ? "+" : "−") + kwh(Math.abs(r.dif))}</td><td class="${cls(r.saldoMes)}">${(r.saldoMes >= 0 ? "+" : "−") + kwh(Math.abs(r.saldoMes))}</td><td class="b">${kwh(r.estoque)}${r.informado ? " *" : ""}</td><td class="pos">${r.econ == null ? "—" : brl(r.econ)}</td></tr>`).join("")}</tbody></table></div>
    <div class="sum">~ valor ajustado ao período da Equatorial · * estoque informado por você a partir da fatura · créditos iniciais: ${kwh(ini)}.</div>` : '<div class="empty">Nenhuma fatura lançada.</div>'}</div>
  <div class="card"><h3>Leituras lançadas</h3>${lanc.map(e => `<div class="row" data-act="editEnergia" data-id="${e.id}"><div class="tx"><div>${dataBR(dataLeit(e))}</div><small>${[temEq(e) ? `Equatorial: consumiu ${kwh(e.consumido || 0)}, injetou ${kwh(e.injetado || 0)}` : "", e.gerAcum ? `Solplanet acumulado: ${kwh(e.gerAcum)}${e.solData && e.solData !== dataLeit(e) ? " em " + dataBR(e.solData).slice(0, 5) : ""}` : e.gerado ? `Solplanet no período: ${kwh(e.gerado)}` : "", e.medAcum ? `Medidor acumulado: ${kwh(e.medAcum)}${e.medData && e.medData !== dataLeit(e) ? " em " + dataBR(e.medData).slice(0, 5) : ""}` : e.medidor ? `Medidor no período: ${kwh(e.medidor)}` : ""].filter(Boolean).join(" · ") || "sem valores"}</small></div>${e.anexo?.dados ? `<button class="link" data-act="abrirAnexoEn" data-id="${e.id}" title="Abrir ${esc(e.anexo.nome)}">📎</button>` : ""}<span class="link">editar</span></div>`).join("") || '<div class="empty">Toque em "Nova leitura" para registrar a primeira.</div>'}</div>`;
};
// Créditos a vencer: cada kWh de crédito vale 60 meses (Lei 14.300). A fatura informa quanto expira e em que mês.
function cardExpira(rows) {
  const e = [...S.data.energia].filter(e => Number(e.expirar) > 0 && /^\d{4}-\d{2}$/.test(e.expirarRef || "")).sort((a, b) => dataLeit(b).localeCompare(dataLeit(a)))[0]; if (!e) return "";
  const [ay, am] = hoje().split("-").map(Number), [ey, em] = e.expirarRef.split("-").map(Number), meses = (ey - ay) * 12 + (em - am), mesNome = `${MESES[em - 1].toLowerCase()} de ${ey}`;
  const ult = rows.slice(-6).filter(r => r.dias > 0), media = ult.length ? r2(ult.reduce((a, r) => a + r.saldoMes / r.dias * 30, 0) / ult.length) : null, est = rows.length ? rows[rows.length - 1].estoque : null;
  const cor = meses <= 3 ? "#d9483b" : meses <= 12 ? "#f29a38" : "#3b7ddd";
  const ritmo = media == null ? "" : media >= 0 ? `Nos últimos ${ult.length} período${ult.length > 1 ? "s" : ""} sobraram em média <b>${kwh(Math.round(media))} por mês</b>, então o estoque${est != null ? ` (${kwh(est)})` : ""} só cresce e os créditos mais antigos tendem a vencer sem uso. Para aproveitar: usar mais energia em casa (ar-condicionado, aquecimento, carro elétrico) ou pedir à Equatorial para mandar parte dos créditos para outra unidade no seu nome.` : `Nos últimos ${ult.length} período${ult.length > 1 ? "s" : ""} faltaram em média <b>${kwh(Math.round(-media))} por mês</b>, que saem do estoque${est != null ? `: no ritmo atual ele dura cerca de <b>${Math.round(est / -media)} meses</b>` : ""}.`;
  return `<div class="card" style="margin-bottom:14px;border-left:4px solid ${cor}"><div class="tools" style="margin-bottom:6px"><h3 style="flex:1;min-width:180px">⏳ Créditos a vencer</h3><span class="chip">segundo a fatura de ${dataBR(dataLeit(e))}</span></div>
    <div style="font-size:15px;margin-bottom:6px"><b>${kwh(Number(e.expirar))}</b> expiram em <b>${mesNome}</b> ${meses < 0 ? '<span class="chip neg">já venceram</span>' : `<span class="chip">${meses === 0 ? "este mês" : `em ${meses} ${meses === 1 ? "mês" : "meses"}`}</span>`}</div>
    <div class="mut" style="font-size:13px;line-height:1.5">Cada crédito vale 60 meses a partir do mês em que foi gerado; os mais antigos são usados primeiro. ${ritmo}</div></div>`;
}
async function lerFatura(arq) {
  let fat;
  try { fat = await import("./fatura.js"); } catch { return toast("Não consegui abrir o leitor de faturas. Confira a internet."); }
  try {
    toast("Lendo a fatura… (foto leva uns 20 segundos)");
    let passo = 0; const linhas = await fat.lerArquivo(arq, pc => { if (pc >= passo + 34) { passo = pc; toast(`Lendo a foto… ${pc}%`); } }), f = fat.analisarFatura(linhas);
    if (!f.data || (f.consumido == null && f.injetado == null)) { toast("Não achei a data da leitura e os kWh nessa fatura. Tente o PDF ou uma foto mais nítida."); return; }
    const pre = { data: f.data };
    if (f.eqIni) pre.eqIni = f.eqIni; if (f.proxLeitura) pre.proxLeitura = f.proxLeitura;
    for (const k of ["consumido", "injetado", "valor", "cip", "expirar"]) if (f[k] != null) pre[k] = moneyIn(f[k]) || "0";
    if (f.creditoFatura != null) pre.creditoFatura = moneyIn(f.creditoFatura) || "0";
    if (f.tarifa) pre.tarifa = tTx(f.tarifa); if (f.tarifaGD) pre.tarifaGD = tTx(f.tarifaGD);
    if (f.expirarRef) pre.expirarRef = f.expirarRef.slice(5) + "/" + f.expirarRef.slice(0, 4);
    try { pre.anexo = await lerAnexo(arq); } catch (er) { toast(er.message); }
    S.mes = ymOf(f.data); render();
    const ja = S.data.energia.find(e => dataLeit(e) === f.data);
    formEnergia(ja ? ja.id : null, pre);
    toast(ja ? "Já havia uma leitura nesse dia: atualizei os campos com a fatura. Confira e toque em Salvar." : "Fatura lida. Confira os campos e toque em Salvar.");
  } catch (er) { console.error(er); toast("Não consegui ler a fatura: " + (er.message || er)); }
}
// Ciclo atual da fatura (ciclo.js, mesmo cálculo da aba Casa do Jarvis). O leiturista passa de manhã, entre 7h e 9h.
let CICLO = null; import("./ciclo.js").then(m => { CICLO = m; render(); }).catch(() => {});
function cardCiclo() {
  if (!CICLO) return "";
  const c = CICLO.calcularCiclo(S.data.energia, S.data.energiaDia || [], hoje()); if (!c) return "";
  const p = c.proj, a = c.ant, K = v => v == null ? "—" : kwh(Math.round(v)), pct = c.diasTot ? Math.min(100, c.passou / c.diasTot * 100) : 0;
  const cmp = (x, y, bomSubir) => x == null || !y ? "" : (() => { const d = (x - y) / y * 100; if (Math.abs(d) < 3) return '<span class="chip">≈ ciclo anterior</span>'; return `<span class="chip ${(bomSubir ? d > 0 : d < 0) ? "pos" : "neg"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(0)}%/dia vs. anterior</span>`; })();
  const box = (cor, sym, v, lbl, c2 = "", extra = "") => `<div class="card stat"><span class="dot" style="background:${cor}">${sym}</span><div><div class="v ${c2}">${v}</div><small>${lbl}</small>${extra}</div></div>`;
  return `<div class="card" style="margin-bottom:14px"><div class="tools" style="margin-bottom:6px"><h3 style="flex:1;min-width:180px">🧾 Ciclo atual da fatura</h3><span class="chip">leitura ${dataBR(c.ini).slice(0, 5)} → ${c.previsto ? "~" : ""}${dataBR(c.fim)}</span></div>
    <div class="prog" style="margin:4px 0 6px"><i style="width:${pct}%;background:#4a9be0"></i></div>
    <div class="sum" style="justify-content:flex-start;margin:0 0 10px"><span><b>Dia ${Math.min(c.passou + 1, c.diasTot)} de ${c.diasTot}</b></span><span>${c.faltam ? `faltam ${c.faltam} dia${c.faltam > 1 ? "s" : ""} para a próxima leitura` : "a leitura é hoje"} (o leiturista passa entre 7h e 9h)</span>${c.previsto ? '<span class="mut">data prevista: informe a próxima leitura na fatura</span>' : ""}</div>
    ${c.semDados ? '<div class="empty">A ponte do Home Assistant ainda não mandou dias deste ciclo.</div>' : `<div class="stats s4" style="margin-bottom:10px">
      ${box("#d9483b", "↘", K(c.med.compra), "Comprado da rede até agora", "", cmp(c.cmp.compraDia, c.cmp.compraDiaAnt, false))}
      ${box("#4a9be0", "↗", K(c.med.inj), "Injetado até agora", "", cmp(c.cmp.injDia, c.cmp.injDiaAnt, true))}
      ${box("#7e57c2", "≈", p ? K(p.compra) : "—", "Previsão de consumo da rede na fatura", "", p ? `<span class="chip">injetado previsto ${K(p.inj)}</span>` : '<span class="chip">precisa de 2 dias completos</span>')}
      ${box(p && p.saldo >= 0 ? "#2e9e5b" : "#f29a38", "±", p ? (p.saldo >= 0 ? "+" : "−") + K(Math.abs(p.saldo)) : "—", p && p.saldo < 0 ? "Falta prevista (injetado − consumido)" : "Sobra de créditos prevista", p ? (p.saldo >= 0 ? "pos" : "neg") : "")}</div>`}
    <div class="sum" style="justify-content:flex-start">Última fatura${a.de ? ` (${dataBR(a.de).slice(0, 5)} a ${dataBR(a.ate).slice(0, 5)}${a.dias ? `, ${a.dias} dias` : ""})` : ""}: consumiu <b>${K(a.consumido)}</b> · injetou <b>${K(a.injetado)}</b>${a.valor ? ` · <b>${brl(a.valor)}</b>` : ""}${a.credito != null ? ` · créditos ${K(a.credito)}` : ""}</div></div>`;
}
// Link de um toque para lançar uma fatura já preenchida: ?energia=data:AAAA-MM-DD,consumido:1151,injetado:2067,eqIni:...,proxLeitura:...,creditoFatura:...,valor:666.90
// Abre a tela Energia com o formulário preenchido; nada é gravado até você tocar em Salvar.
let PRE_ENERGIA = (() => { const q = new URLSearchParams(location.search).get("energia"); if (!q) return null;
  const o = {}; q.split(",").forEach(p => { const [k, v] = p.split(":"); if (["data", "eqIni", "proxLeitura"].includes(k) && /^\d{4}-\d{2}-\d{2}$/.test(v)) o[k] = v; else if (["consumido", "injetado", "creditoFatura", "valor"].includes(k) && isFinite(+v)) o[k] = moneyIn(+v); }); return o.data ? o : null; })();
function abrirPreEnergia() {
  if (!PRE_ENERGIA || !(S.carregado || S.demo)) return;
  const pre = PRE_ENERGIA; PRE_ENERGIA = null;
  history.replaceState(null, "", location.pathname + location.hash);
  S.view = "energia"; S.mes = ymOf(pre.data); render();
  const ja = S.data.energia.find(e => dataLeit(e) === pre.data);
  setTimeout(() => { if (ja) { formEnergia(ja.id, pre); toast("Já existia um lançamento nesse dia: conferi os campos com a fatura. Toque em Salvar."); } else { formEnergia(null, pre); toast("Fatura preenchida. Confira e toque em Salvar."); } }, 300);
}
const tTx = x => Number(x) > 0 ? String(x).replace(".", ",") : "", tNum = s => { const n = parseFloat(String(s ?? "").trim().replace(",", ".")); return isFinite(n) && n > 0 && n < 10 ? n : ""; };
const refIso = s => { const m = /^\s*(\d{1,2})\/(\d{4})\s*$/.exec(s || ""); return m && +m[1] >= 1 && +m[1] <= 12 ? `${m[2]}-${pad(+m[1])}` : ""; };
function formEnergia(id, pre) {
  const o = by("energia", id), n = v => v ? moneyIn(v) : "", hj = ymOf(hoje()) === S.mes ? hoje() : `${S.mes}-01`;
  openForm({ title: o ? "Editar leitura de energia" : "Nova leitura de energia",
    values: { ...(o ? { data: dataLeit(o), eqIni: o.eqIni || "", proxLeitura: o.proxLeitura || "", consumido: n(o.consumido), injetado: n(o.injetado), gerAcum: n(o.gerAcum), solData: o.solData || "", gerado: n(o.gerado), solIni: o.solIni || "", medAcum: n(o.medAcum), medData: o.medData || "", medidor: n(o.medidor), medIni: o.medIni || "", creditoFatura: o.creditoFatura === "" || o.creditoFatura == null ? "" : moneyIn(o.creditoFatura) || "0", valor: n(o.valor), tarifa: tTx(o.tarifa), tarifaGD: tTx(o.tarifaGD), cip: n(o.cip), expirar: n(o.expirar), expirarRef: o.expirarRef ? o.expirarRef.slice(5) + "/" + o.expirarRef.slice(0, 4) : "", anexo: o.anexo || "" } : { data: hj }), ...(pre || {}) },
    fields: [{ k: "data", label: "Data deste lançamento (na fatura: a data da leitura atual)", type: "date" },
      { type: "titulo", label: "Equatorial — preencha só quando chegar a fatura" }, { k: "consumido", label: "Energia consumida da rede no período (kWh)", type: "money" }, { k: "injetado", label: "Energia injetada na rede no período (kWh)", type: "money" }, { k: "eqIni", label: "Data da leitura anterior da fatura (opcional — se vazio, usa a fatura anterior)", type: "date" }, { k: "proxLeitura", label: "Próxima leitura (vem na fatura)", type: "date" }, { k: "anexo", label: "Fatura ou foto do relógio da Equatorial (PDF até 700 KB ou imagem)", type: "anexo" },
      { type: "titulo", label: "Solplanet (inversor)" }, { k: "gerAcum", label: "Geração total acumulada que aparece no app (kWh)", type: "money" }, { k: "solData", label: "Dia em que você olhou (se vazio, a data do lançamento)", type: "date" },
      { type: "titulo", label: "Medidor privado" }, { k: "medAcum", label: "Número acumulado que aparece no medidor (kWh)", type: "money" }, { k: "medData", label: "Dia em que você olhou (se vazio, a data do lançamento)", type: "date" },
      { type: "titulo", label: "Alternativa: se você só tem o valor do período" }, { k: "gerado", label: "Solplanet — gerado só no período (kWh)", type: "money" }, { k: "solIni", label: "Solplanet — desde que dia (opcional)", type: "date" }, { k: "medidor", label: "Medidor — consumo só no período (kWh)", type: "money" }, { k: "medIni", label: "Medidor — desde que dia (opcional)", type: "date" },
      { type: "titulo", label: "Opcional" }, { k: "creditoFatura", label: "Saldo de créditos que veio na fatura (kWh)", type: "money" }, { k: "valor", label: "Valor da conta (R$)", type: "money" },
      { type: "titulo", label: "Tarifas e créditos (vêm na fatura; o \"📄 Ler fatura\" preenche)" }, { k: "tarifa", label: "Tarifa com tributos (R$/kWh) — \"Preço unit.\" do consumo", placeholder: "0,922667", inputmode: "decimal" }, { k: "tarifaGD", label: "Parcela ainda cobrada na energia compensada (R$/kWh, GD2)", placeholder: "0,317003", inputmode: "decimal" }, { k: "cip", label: "Iluminação pública — Cip (R$)", type: "money" }, { k: "expirar", label: "Créditos a expirar (kWh)", type: "money" }, { k: "expirarRef", label: "Mês em que expiram (MM/AAAA)", placeholder: "05/2029", inputmode: "numeric" }],
    onSave: async v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v.data || "")) { toast("Informe a data do lançamento."); return false; }
      const outro = S.data.energia.find(e => dataLeit(e) === v.data && e.id !== o?.id); if (outro) { toast("Já existe um lançamento nessa data. Toque nele em Leituras lançadas para editar."); return false; }
      for (const [a, b, nome] of [[v.eqIni, v.data, "Equatorial"], [v.solIni, v.solData || v.data, "Solplanet"], [v.medIni, v.medData || v.data, "medidor"]]) if (a && a >= b) { toast(`Na parte ${nome}, a data inicial precisa ser antes da final.`); return false; }
      if (v.proxLeitura && v.proxLeitura <= v.data) { toast("A próxima leitura precisa ser depois da data desta leitura."); return false; }
      const d = { data: v.data, mes: ymOf(v.data), eqIni: v.eqIni || "", proxLeitura: v.proxLeitura || "", consumido: parseMoney(v.consumido), injetado: parseMoney(v.injetado), gerAcum: parseMoney(v.gerAcum), gerado: parseMoney(v.gerado), solData: v.solData || "", solIni: v.solIni || "", medAcum: parseMoney(v.medAcum), medidor: parseMoney(v.medidor), medData: v.medData || "", medIni: v.medIni || "", creditoFatura: String(v.creditoFatura ?? "").trim() === "" ? "" : parseMoney(v.creditoFatura), valor: parseMoney(v.valor), tarifa: tNum(v.tarifa), tarifaGD: tNum(v.tarifaGD), cip: parseMoney(v.cip), expirar: parseMoney(v.expirar), expirarRef: refIso(v.expirarRef), anexo: v.anexo || "" };
      if (String(v.expirarRef || "").trim() && !d.expirarRef) { toast("Informe o mês dos créditos a expirar como MM/AAAA."); return false; }
      if (!temEq(d) && !d.gerAcum && !d.gerado && !d.medAcum && !d.medidor) { toast("Preencha pelo menos um valor."); return false; }
      o ? await store.set("energia", o.id, d) : await store.add("energia", d); },
    onDelete: o ? () => store.del("energia", o.id) : null });
}

/* ---------- Dilcar Eventos (separado das finanças pessoais) ---------- */
const movs = pid => S.data.movProjeto.filter(x => x.projetoId === pid);
const resumoProj = p => { const ms = movs(p.id), rec = total(ms.filter(x => x.tipo === "recebimento")), gas = total(ms.filter(x => x.tipo === "gasto")); return { rec, gas, lucro: r2(rec - gas), falta: r2((p.valor || 0) - rec) }; };
const statBox = (cor, sym, v, lbl, c = "") => `<div class="card stat"><span class="dot" style="background:${cor}">${sym}</span><div><div class="v ${c}">${brl(v)}</div><small>${lbl}</small></div></div>`;
function gruposDe(ms) {
  const g = new Map();
  ms.filter(x => x.tipo === "gasto").forEach(x => { const k = x.grupo || "Sem grupo", o = g.get(k) || { nome: k, v: 0, subs: new Map() }; o.v += x.valor; const sk = x.subgrupo || "Geral"; o.subs.set(sk, (o.subs.get(sk) || 0) + x.valor); g.set(k, o); });
  return [...g.values()].sort((a, b) => b.v - a.v).map((o, i) => ({ ...o, v: r2(o.v), cor: PALETA[i % PALETA.length], subs: [...o.subs].map(([nome, v]) => ({ nome, v: r2(v) })).sort((a, b) => b.v - a.v) }));
}
function graficoMeses(ms) {
  const meses = [...new Set(ms.map(x => ymOf(x.data)))].sort(); if (!meses.length) return '<div class="empty">Sem lançamentos ainda.</div>';
  const d = meses.map(ym => ({ ym, r: total(ms.filter(x => x.tipo === "recebimento" && ymOf(x.data) === ym)), g: total(ms.filter(x => x.tipo === "gasto" && ymOf(x.data) === ym)) }));
  const max = Math.max(...d.map(x => Math.max(x.r, x.g)), 1), W = 340, H = 170, base = H - 24, slot = (W - 20) / d.length, bw = Math.min(26, slot / 2 - 4), h = v => v / max * (base - 22);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><line x1="8" y1="${base}" x2="${W - 8}" y2="${base}" stroke="currentColor" opacity=".2"/>
  ${d.map((x, i) => { const cx = 10 + slot * i + slot / 2, bar = (v, dx, cor) => v > 0 ? `<rect x="${cx + dx}" y="${base - h(v)}" width="${bw}" height="${h(v)}" rx="4" fill="${cor}"><title>${brl(v)}</title></rect><text x="${cx + dx + bw / 2}" y="${base - h(v) - 4}" font-size="7.5" text-anchor="middle" fill="currentColor" opacity=".7">${v >= 1000 ? (v / 1000).toFixed(1).replace(".", ",") + " mil" : v.toFixed(0)}</text>` : "";
    return bar(x.r, -bw - 2, "#2e9e5b") + bar(x.g, 2, "#d9483b") + `<text x="${cx}" y="${H - 8}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${x.ym.slice(5)}/${x.ym.slice(2, 4)}</text>`; }).join("")}</svg>
  <div class="sum" style="margin-top:4px"><span><i class="lg" style="background:#2e9e5b"></i> Pagamentos recebidos</span><span><i class="lg" style="background:#d9483b"></i> Gastos</span></div>`;
}
// Período escolhido na aba Dilcar: todos, um dia, um mês ou um ano (pela data do evento)
function dvPer() {
  const r = S.dvRef;
  if (S.dv === "dia") return { ini: r, fim: r, label: `${dataBR(r)} (${DIAS[new Date(r + "T12:00").getDay()]})`, nome: "neste dia" };
  if (S.dv === "mes") return { ini: r.slice(0, 7) + "-01", fim: r.slice(0, 7) + "-31", label: `${MESES[Number(r.slice(5, 7)) - 1]} ${r.slice(0, 4)}`, nome: "neste mês" };
  if (S.dv === "ano") return { ini: r.slice(0, 4) + "-01-01", fim: r.slice(0, 4) + "-12-31", label: r.slice(0, 4), nome: "neste ano" };
  return null;
}
function dvMover(n) { const r = S.dvRef; S.dvRef = S.dv === "dia" ? addDias(r, n) : addMesData(r.slice(0, 7) + "-01", n * (S.dv === "ano" ? 12 : 1)); }
function listaProjetos() {
  const P = dvPer(), todos = [...S.data.projetos].sort((a, b) => (a.data || "9999").localeCompare(b.data || "9999") || a.nome.localeCompare(b.nome));
  const ps = P ? todos.filter(p => p.data && p.data >= P.ini && p.data <= P.fim) : todos;
  const R = ps.map(p => ({ p, ...resumoProj(p) })), T = k => r2(R.reduce((s0, x) => s0 + x[k], 0)), contr = r2(ps.reduce((s0, p) => s0 + (p.valor || 0), 0));
  const prox = P && todos.find(p => p.data > P.fim), ant = P && [...todos].reverse().find(p => p.data && p.data < P.ini), semData = todos.filter(p => !p.data).length;
  const grupos = [["", R]];
  return `<div class="tools"><h2 style="flex:1">Dilcar Eventos</h2><button class="btn" data-act="editProj">Novo projeto</button></div>
  <div class="stats" style="margin-bottom:14px">${statBox("#5b6ee0", "📋", contr, P ? `Contratado (${R.length} ${R.length === 1 ? "evento" : "eventos"})` : "Total contratado")}${statBox("#2e9e5b", "＋", T("rec"), "Pagamentos recebidos", "pos")}${statBox("#d9483b", "－", T("gas"), "Gastos dos projetos", "neg")}${statBox("#3b7ddd", "＝", T("lucro"), "Resultado (recebido − gastos)", cls(T("lucro")))}</div>
  <div class="pertop"><div class="seg per">${[["todos", "Todos"], ["dia", "Dia"], ["mes", "Mês"], ["ano", "Ano"]].map(([k, n]) => `<button class="${S.dv === k ? "on" : ""}" data-act="dv" data-v="${k}">${n}</button>`).join("")}</div>
    ${P ? `<div class="mes"><button data-act="dvNav" data-v="-1" aria-label="Anterior">‹</button><span class="lbl" style="min-width:150px">${P.label}</span><button data-act="dvNav" data-v="1" aria-label="Próximo">›</button></div><button class="pill" data-act="dvHoje">Hoje</button>` : '<span class="mut">Todos os projetos, em ordem de data</span>'}</div>
  ${R.length ? grupos.map(([tit, G]) => `${tit ? `<div class="gh"><h3>${tit}</h3><span>${G.length} ${G.length === 1 ? "projeto" : "projetos"} · contratado <b>${brl(sm(G, x => x.p.valor || 0))}</b> · recebido <b class="pos">${brl(sm(G, x => x.rec))}</b> · gastos <b class="neg">${brl(sm(G, x => x.gas))}</b> · resultado <b class="${cls(sm(G, x => x.lucro))}">${brl(sm(G, x => x.lucro))}</b></span></div>` : ""}<div class="grid cc">${G.map(({ p, rec, gas, lucro, falta }) => `<div class="card pcard" data-act="abrirProj" data-id="${p.id}"><div class="hd">${av(ini(p.nome), p.cor)}<div class="tx"><b>${esc(p.nome)}</b><small>${[p.cliente, p.data ? dataBR(p.data) : ""].filter(Boolean).map(esc).join(" · ") || "Projeto"}</small></div><button data-act="editProj" data-id="${p.id}" title="Editar projeto">${ico("mais")}</button></div>
    <div class="tri"><div><small>Contrato</small>${brl(p.valor || 0)}</div><div><small>Recebido</small><span class="pos">${brl(rec)}</span></div><div><small>Gastos</small><span class="neg">${brl(gas)}</span></div></div>
    <div class="prog"><i style="width:${p.valor ? Math.min(100, rec / p.valor * 100) : 0}%;background:var(--ok)"></i></div>
    <div class="dash-l"></div><div class="fat"><span>Resultado</span><b class="${cls(lucro)}">${brl(lucro)}</b></div>
    <div class="ft"><span class="tag" style="background:${p.status === "concluido" ? "#2e9e5b" : "#3b7ddd"}">${p.status === "concluido" ? "Concluído" : "Em andamento"}</span><span class="mut">${falta > 0.005 ? "A receber " + brl(falta) : "Contrato quitado"}</span></div></div>`).join("")}</div>`).join("") : P && todos.length ? `<div class="card empty">Nenhum evento ${P.nome} (${P.label}).${ant || prox ? `<div class="sum">${ant ? `<button class="pill" data-act="dvIr" data-v="${ant.data}">‹ Anterior: ${esc(ant.nome)} · ${dataBR(ant.data)}</button>` : ""}${prox ? `<button class="pill" data-act="dvIr" data-v="${prox.data}">Próximo: ${esc(prox.nome)} · ${dataBR(prox.data)} ›</button>` : ""}</div>` : ""}</div>` : '<div class="card empty">Nenhum projeto ainda. Toque em "Novo projeto" para criar o primeiro evento.</div>'}
  ${P && semData ? `<div class="sum">${semData} ${semData === 1 ? "projeto sem data não aparece" : "projetos sem data não aparecem"} aqui; veja em "Todos".</div>` : ""}
  <div class="sum"><a class="pill" href="dilcar.html">📱 Lançamento rápido pelo celular</a></div>
  <div class="sum">O dinheiro dos projetos fica separado: não entra nas suas contas, no saldo nem nos relatórios pessoais.</div>`;
}
function paginaProjeto(p) {
  const ms = movs(p.id), r = resumoProj(p), gs = gruposDe(ms), ord = (a, b) => b.data.localeCompare(a.data);
  const li = (x, k) => `<div class="row" data-act="editMov" data-id="${x.id}"><div class="tx"><div>${esc(x.descricao)}</div><small>${dataBR(x.data)}${x.tipo === "gasto" ? " · " + esc([x.grupo || "Sem grupo", x.subgrupo].filter(Boolean).join(" › ")) : ""}</small></div><b class="${k}">${brl(x.valor)}</b></div>`;
  const rec = ms.filter(x => x.tipo === "recebimento").sort(ord), gas = ms.filter(x => x.tipo === "gasto").sort(ord);
  return `<div class="tools"><button class="pill" data-act="voltarProj">‹ Projetos</button><h2 style="flex:1;min-width:160px">${esc(p.nome)}</h2>
    <button class="btn" style="background:var(--ok)" data-act="novoMov" data-tipo="recebimento">+ Pagamento</button><button class="btn" style="background:var(--bad)" data-act="novoMov" data-tipo="gasto">+ Gasto</button><button class="btn ghost" data-act="editProj" data-id="${p.id}">Editar</button></div>
  <div class="sum" style="justify-content:flex-start;margin:0 2px 12px">${[p.cliente ? "Cliente: " + esc(p.cliente) : "", p.data ? "Data do evento: " + dataBR(p.data) : "", p.status === "concluido" ? "Concluído" : "Em andamento"].filter(Boolean).map(t => `<span>${t}</span>`).join("")}</div>
  <div class="stats s5" style="margin-bottom:14px">${statBox("#5b6ee0", "📋", p.valor || 0, "Valor do contrato")}${statBox("#2e9e5b", "＋", r.rec, "Recebido", "pos")}${statBox("#f29a38", "⏳", Math.max(0, r.falta), "A receber")}${statBox("#d9483b", "－", r.gas, "Gastos", "neg")}${statBox("#3b7ddd", "＝", r.lucro, "Resultado até agora", cls(r.lucro))}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start">
    <div class="card"><h3>Pagamentos x gastos por mês</h3>${graficoMeses(ms)}</div>
    <div class="card"><h3>Gastos por grupo</h3>${donut(gs.map(g => ({ nome: g.nome, cor: g.cor, v: g.v })), brl(r.gas))}</div>
    <div class="card"><h3>Grupos e subgrupos</h3>${gs.length ? gs.map(g => `<div class="gr"><div class="gl"><i class="lg" style="background:${g.cor}"></i><b>${esc(g.nome)}</b><span>${(g.v / (r.gas || 1) * 100).toFixed(0)}%</span><b>${brl(g.v)}</b></div><div class="prog"><i style="width:${g.v / (gs[0].v || 1) * 100}%;background:${g.cor}"></i></div>
      ${g.subs.map(sb => `<div class="sg"><span>${esc(sb.nome)}</span><div class="prog"><i style="width:${sb.v / (g.v || 1) * 100}%;background:${g.cor};opacity:.6"></i></div><span>${brl(sb.v)}</span></div>`).join("")}</div>`).join("") : '<div class="empty">Nenhum gasto lançado.</div>'}</div>
    <div class="card"><h3>Pagamentos recebidos <button class="link" data-act="novoMov" data-tipo="recebimento">+ novo</button></h3>${rec.map(x => li(x, "pos")).join("") || '<div class="empty">Nenhum pagamento recebido.</div>'}${rec.length ? `<div class="sum">Total recebido: <b class="pos">${brl(r.rec)}</b></div>` : ""}</div>
    <div class="card"><h3>Gastos <button class="link" data-act="novoMov" data-tipo="gasto">+ novo</button></h3>${gas.map(x => li(x, "neg")).join("") || '<div class="empty">Nenhum gasto lançado.</div>'}${gas.length ? `<div class="sum">Total de gastos: <b class="neg">${brl(r.gas)}</b></div>` : ""}</div>
  </div>`;
}
V.dilcar = () => { const p = S.proj && by("projetos", S.proj); return p ? paginaProjeto(p) : listaProjetos(); };
/* ---------- Meus projetos (cards com links) ---------- */
const urlOk = u => { u = (u || "").trim(); if (!u) return ""; if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u; try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
const hostDe = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
V.meusprojetos = () => {
  const L = [...S.data.meusProjetos].sort((a, b) => a.nome.localeCompare(b.nome)), nl = L.reduce((n, p) => n + (p.links || []).length, 0);
  return `<div class="tools"><h2 style="flex:1">Meus projetos</h2><button class="btn" data-act="editMeuProj">Novo projeto</button></div>
  ${L.length ? `<div class="grid cc">${L.map(p => `<div class="card mpcard"><div class="hd">${av(ini(p.nome), p.cor)}<div class="tx"><b>${esc(p.nome)}</b><small>${esc(p.descricao || ((p.links || []).length ? (p.links.length + (p.links.length === 1 ? " link" : " links")) : "Sem links"))}</small></div><button data-act="editMeuProj" data-id="${p.id}" title="Editar projeto">${ico("mais")}</button></div>
    ${(p.links || []).length ? `<div class="mplinks">${p.links.map(l => `<a class="mplink" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span><b>${esc(l.rotulo || hostDe(l.url))}</b><small>${esc(hostDe(l.url))}</small></span><i aria-hidden="true">↗</i></a>`).join("")}</div>` : `<div class="empty" style="padding:10px 0">Nenhum link ainda. Toque em ⋯ para adicionar.</div>`}</div>`).join("")}</div>
  <div class="sum">${L.length} ${L.length === 1 ? "projeto" : "projetos"} · ${nl} ${nl === 1 ? "link salvo" : "links salvos"}</div>` : `<div class="card empty">Nenhum projeto ainda. Toque em "Novo projeto", dê um nome e salve os links dele (site, painel, GitHub…).</div>`}`;
};
/* ---------- Projeção de saldo ---------- */
// Calcula, mês a mês, o que entra, o que sai (faturas separadas) e o saldo previsto em todas as contas
function calcProjecao(n) {
  const mv = S.data.contas.flatMap(c => movimentos(c.id)), mlab = ym => `${MESES[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
  const saldoFim = ym => r2(S.data.contas.reduce((a, c) => a + resumoConta(c, ym).previsto, 0));
  const hj = ymOf(hoje());
  const estFix = ym => S.data.fixas.filter(f => !lancFixa(f, ym)).map(f => { const ult = S.data.lancamentos.filter(l => l.fixaId === f.id && l.mesRef).sort((a, b) => b.mesRef.localeCompare(a.mesRef))[0]; return ult ? { f, valor: ult.valor, ref: ult.mesRef } : null; }).filter(Boolean);
  let ant = saldoFim(addMes(S.mes, -1)), acum = 0;
  const meses = Array.from({ length: n }, (_, i) => {
    const ym = addMes(S.mes, i), doM = mv.filter(x => ymOf(x.d) === ym), entradas = r2(doM.filter(x => x.t === "r").reduce((s, x) => s + x.v, 0)),
      faturas = r2(-doM.filter(x => x.t === "d" && x.f).reduce((s, x) => s + x.v, 0)), outras = r2(-doM.filter(x => x.t === "d" && !x.f).reduce((s, x) => s + x.v, 0)),
      est = ym >= hj ? estFix(ym) : [], estTot = r2(est.reduce((s, e) => s + e.valor, 0)), saldo = saldoFim(ym);
    if (S.pjEst) acum = r2(acum + estTot);
    const x = { ym, nome: mlab(ym), ini: ant, entradas, faturas, outras, est, estTot: S.pjEst ? estTot : 0, saldo, saldoAj: r2(saldo - acum) };
    x.saidas = r2(outras + faturas + x.estTot); x.res = r2(entradas - x.saidas); ant = saldo; return x;
  });
  // saldo inicial ajustado do 1º mês e variação de cada mês
  let prev = meses[0].ini; meses.forEach(x => { x.var = r2(x.saldoAj - prev); prev = x.saldoAj; });
  return meses;
}
V.projecao = () => {
  const n = S.pjN || 12, d = calcProjecao(n), W = 720, H = 310, top = 26, slot = (W - 20) / n, lab = ym => `${MESES[Number(ym.slice(5)) - 1].slice(0, 3).toLowerCase()}/${ym.slice(2, 4)}`;
  const saldoHj = r2(S.data.contas.reduce((a, c) => a + resumoConta(c, ymOf(hoje()), "0000-01-01", hoje()).saldo, 0)), ult = d[d.length - 1], menor = d.reduce((m, x) => x.saldoAj < m.saldoAj ? x : m, d[0]), maior = d.reduce((m, x) => x.saldoAj > m.saldoAj ? x : m, d[0]);
  const neg = d.filter(x => x.saldoAj < -0.005), mediaRes = r2(d.reduce((s, x) => s + x.res, 0) / d.length), maisCaro = d.reduce((m, x) => x.saidas > m.saidas ? x : m, d[0]);
  const sMax = Math.max(...d.map(x => x.saldoAj), 1), sMin = Math.min(...d.map(x => x.saldoAj)), mn = sMin < 0 ? sMin : sMin - (sMax - sMin) * .35 - 1, lb = 190, y = v => lb - (v - mn) / (sMax - mn || 1) * (lb - top), bb = H - 34, bmx = Math.max(...d.map(x => Math.max(x.entradas, x.saidas)), 1), yb = v => bb - v / bmx * 56, cx = i => 10 + slot * i + slot / 2, bw = Math.min(18, slot / 2 - 3);
  const pts = d.map((x, i) => `${cx(i).toFixed(1)},${y(x.saldoAj).toFixed(1)}`), area = `${cx(0).toFixed(1)},${lb} ${pts.join(" ")} ${cx(n - 1).toFixed(1)},${lb}`, z = sMin < 0 || mn <= 0;
  const k = v => S.priv ? "••" : Math.abs(v) >= 1000 ? (v / 1000).toFixed(1).replace(".", ",") + " mil" : Math.round(v).toLocaleString("pt-BR");
  const alerta = neg.length ? `<div class="card" style="border-left:4px solid #d9483b;margin-bottom:12px"><b class="neg">⚠ Atenção: o saldo fica negativo em ${neg.length} ${neg.length === 1 ? "mês" : "meses"}</b><div class="mut" style="margin-top:4px">A partir de <b>${neg[0].nome}</b>. O ponto mais baixo é <b class="neg">${brl(menor.saldoAj)}</b> em ${menor.nome}. Toque no mês para ver o que pesa.</div></div>`
    : `<div class="card" style="border-left:4px solid #2e9e5b;margin-bottom:12px"><b class="pos">✓ Saldo positivo em todos os meses</b><div class="mut" style="margin-top:4px">O ponto mais baixo é <b>${brl(menor.saldoAj)}</b> em ${menor.nome}. Em ${ult.nome} você deve ter <b class="${cls(ult.saldoAj)}">${brl(ult.saldoAj)}</b>.</div></div>`;
  const st = (rot, v, sub, c = "") => `<div class="card"><small class="mut">${rot}</small><div class="v ${c}" style="font-weight:700;font-size:17px;margin:2px 0">${brl(v)}</div><small class="mut">${sub}</small></div>`;
  return `<h2 style="margin-bottom:4px">Projeção de saldo</h2><div class="mut" style="margin-bottom:12px">Quanto você deve ter nas contas no fim de cada mês, a partir do que já está lançado.</div>
  <div class="pertop"><div class="seg per">${[[3, "3 meses"], [6, "6 meses"], [12, "12 meses"]].map(([v, t]) => `<button class="${n === v ? "on" : ""}" data-act="pjN" data-v="${v}">${t}</button>`).join("")}</div><span class="mut">de <b>${lab(d[0].ym)}</b> a <b>${lab(ult.ym)}</b></span></div>
  ${alerta}
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:12px">
    ${st("Saldo hoje", saldoHj, "o que está nas contas agora", cls(saldoHj))}
    ${st("Saldo em " + lab(ult.ym), ult.saldoAj, `${ult.saldoAj >= saldoHj ? "+" : "−"}${brl(Math.abs(r2(ult.saldoAj - saldoHj)))} em relação a hoje`, cls(ult.saldoAj))}
    ${st("Menor saldo", menor.saldoAj, "em " + menor.nome, cls(menor.saldoAj))}
    ${st("Sobra média por mês", mediaRes, "entradas − saídas", cls(mediaRes))}
  </div>
  <div class="card" style="margin-bottom:14px"><svg viewBox="0 0 ${W} ${H}" style="width:100%">
    ${z ? `<rect x="6" y="${y(0)}" width="${W - 12}" height="${Math.max(0, lb + 4 - y(0))}" fill="#d9483b" opacity=".08"/><line x1="6" y1="${y(0)}" x2="${W - 6}" y2="${y(0)}" stroke="currentColor" opacity=".3" stroke-dasharray="4 3"/><text x="8" y="${y(0) - 4}" font-size="9" fill="currentColor" opacity=".55">R$ 0</text>` : ""}
    <text x="8" y="${bb - 62}" font-size="9" fill="currentColor" opacity=".55">entradas e saídas do mês</text><line x1="6" y1="${bb}" x2="${W - 6}" y2="${bb}" stroke="currentColor" opacity=".15"/>
    ${d.map((x, i) => `<g data-act="projMes" data-ym="${x.ym}" style="cursor:pointer"><rect x="${cx(i) - slot / 2}" y="0" width="${slot}" height="${H}" fill="transparent"/>
      <rect x="${cx(i) - bw - 1}" y="${yb(x.entradas)}" width="${bw}" height="${Math.max(1, bb - yb(x.entradas))}" rx="3" fill="#2e9e5b" opacity=".6"><title>Entradas: ${brl(x.entradas)}</title></rect>
      <rect x="${cx(i) + 1}" y="${yb(x.saidas)}" width="${bw}" height="${Math.max(1, bb - yb(x.saidas))}" rx="3" fill="#d9483b" opacity=".6"><title>Saídas: ${brl(x.saidas)}</title></rect>
      <text x="${cx(i)}" y="${H - 12}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".65">${lab(x.ym)}</text></g>`).join("")}
    <polygon points="${area}" fill="#3b7ddd" opacity=".08"/><polyline points="${pts.join(" ")}" fill="none" stroke="#3b7ddd" stroke-width="2.5" pointer-events="none"/>
    ${d.map((x, i) => `<circle cx="${cx(i)}" cy="${y(x.saldoAj)}" r="${x === menor ? 5.5 : 3.8}" fill="${x.saldoAj < 0 ? "#d9483b" : "#3b7ddd"}" stroke="${x === menor ? "#fff" : "none"}" stroke-width="2" pointer-events="none"/>${n <= 6 || i % 2 === 0 || x === menor ? `<text x="${cx(i)}" y="${y(x.saldoAj) - 9}" font-size="9.5" font-weight="700" text-anchor="middle" fill="${x.saldoAj < 0 ? "#d9483b" : "currentColor"}" pointer-events="none">${k(x.saldoAj)}</text>` : ""}`).join("")}</svg>
    <div class="sum"><span><i class="lg" style="background:#3b7ddd"></i>Saldo no fim do mês</span><span><i class="lg" style="background:#2e9e5b"></i>Entradas</span><span><i class="lg" style="background:#d9483b"></i>Saídas (inclui faturas)</span></div>
    <div class="sum">Toque em um mês para ver de onde vem cada valor. O ponto maior marca o menor saldo; as barras mostram entradas e saídas.</div></div>
  <div class="card" style="margin-bottom:14px"><h3>Mês a mês</h3>
    ${d.map(x => `<div class="row" data-act="projMes" data-ym="${x.ym}"><div class="tx"><div><b>${x.nome}</b> ${x.saldoAj < 0 ? '<span class="tag" style="background:#d9483b">Negativo</span>' : x === menor && menor.saldoAj !== maior.saldoAj ? '<span class="tag" style="background:#f29a38">Menor saldo</span>' : x === maior && menor.saldoAj !== maior.saldoAj ? '<span class="tag" style="background:#2e9e5b">Maior saldo</span>' : ""}</div>
      <small><span class="pos">+${brl(x.entradas)}</span> · <span class="neg">−${brl(x.saidas)}</span>${x.faturas ? ` <span class="mut">(faturas ${brl(x.faturas)})</span>` : ""} · <span class="${cls(x.res)}">${x.res >= 0 ? "sobra" : "falta"} ${brl(Math.abs(x.res))}</span></small></div>
      <div class="r"><div class="b ${cls(x.saldoAj)}">${brl(x.saldoAj)}</div><small class="${cls(x.var)}">${x.var >= 0 ? "▲" : "▼"} ${brl(Math.abs(x.var))}</small></div></div>`).join("")}</div>
  <div class="card"><h3>Como é calculado</h3>
    <div class="row" data-act="pjEst"><div class="tx"><div>Estimar contas mensais ainda sem valor</div><small>Água, luz etc. entram com o valor da última conta lançada. Ligado, o saldo fica mais realista.</small></div><span class="ck ${S.pjEst ? "on" : ""}">✓</span></div>
    <div class="sum" style="justify-content:flex-start;flex-direction:column;align-items:flex-start;gap:4px"><span>• Parte do saldo atual das contas e soma o que já está lançado: receitas, despesas fixas e parceladas, e lançamentos pendentes.</span><span>• Compras no cartão saem da conta no <b>vencimento da fatura</b>, não no dia da compra.</span><span>• Transferências entre suas contas não mudam o saldo total.</span><span>• Mês mais pesado do período: <b>${maisCaro.nome}</b> (saídas de ${brl(maisCaro.saidas)}).</span></div></div>`;
};
const PJ = {
  pjN: d => { S.pjN = Number(d.v); render(); }, pjEst: () => { S.pjEst = !S.pjEst; try { localStorage.setItem("mf-pjest", S.pjEst ? "1" : "0"); } catch (e) {} render(); },
  projMes: d => { const x = calcProjecao(S.pjN || 12).find(m => m.ym === d.ym); if (!x) return;
    const ls = S.data.lancamentos.filter(l => !l.cartaoId && ymOf(l.data) === x.ym && l.tipo !== "transferencia").sort((a, b) => a.data.localeCompare(b.data));
    const fat = S.data.cartoes.map(c => ({ c, v: fatTotal(c.id, x.ym), paga: c.pagas?.[x.ym] })).filter(f => f.v > 0 || f.paga);
    const porConta = S.data.contas.map(c => ({ c, v: resumoConta(c, x.ym).previsto }));
    $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:540px"><h2>${x.nome}</h2>
      <div class="leg" style="margin-bottom:10px">${linhaInfo("Saldo no início do mês", brl(x.ini), cls(x.ini))}${linhaInfo("+ Entradas", brl(x.entradas), "pos")}${linhaInfo("− Contas e despesas", brl(x.outras), "neg")}${linhaInfo("− Faturas de cartão", brl(x.faturas), "neg")}${x.estTot ? linhaInfo("− Contas mensais estimadas", brl(x.estTot), "neg") : ""}${linhaInfo("= Saldo no fim do mês", brl(x.saldoAj), cls(x.saldoAj))}</div>
      ${fat.length ? `<div class="sec"><span>Faturas de cartão com vencimento no mês</span></div>${fat.map(f => `<div class="row"><div class="tx"><div>${esc(f.c.nome)}</div><small>vence dia ${pad(Number(dataNoMes(x.ym, f.c.vencimento || 10).slice(8)))} · ${f.paga ? "paga" : "em aberto"}</small></div><div class="b ${f.paga ? "" : "neg"}">${brl(f.paga ? f.paga.valor : f.v)}</div></div>`).join("")}` : ""}
      ${x.est.length && S.pjEst ? `<div class="sec"><span>Contas mensais estimadas (sem valor lançado)</span></div>${x.est.map(e => `<div class="row"><div class="tx"><div>${esc(e.f.nome)}</div><small>baseado em ${MESES[Number(e.ref.slice(5)) - 1].toLowerCase()}/${e.ref.slice(0, 4)}</small></div><div class="b neg">≈ ${brl(e.valor)}</div></div>`).join("")}` : ""}
      <div class="sec"><span>Saldo previsto por conta</span></div>${porConta.map(p => `<div class="row"><div class="tx">${esc(p.c.nome)}</div><div class="b ${cls(p.v)}">${brl(p.v)}</div></div>`).join("")}
      <div class="sec"><span>Lançamentos do mês em conta (${ls.length})</span></div>${ls.map(l => `<div class="day" style="padding:8px 4px 0">${dataBR(l.data)}</div>${linha(l)}`).join("") || '<div class="empty">Nenhum lançamento.</div>'}
      <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`; }
};
/* ---------- Calendário ---------- */
// Lista separada por grupo (categoria), com subtotal de cada grupo
function porGrupoHtml(titulo, ls, cor, linhas = true) {
  if (!ls.length) return "";
  return `<div class="sec"><span>${titulo}</span><b class="${cor}">${brl(total(ls))}</b></div>${porCategoria(ls).map(g => { const it = ls.filter(l => (l.emprestimo ? "__emp" : l.categoriaId || "") === g.id).sort((a, b) => a.data.localeCompare(b.data));
    return `<div class="grp"><div class="gl" style="margin:8px 0 2px"><i class="lg" style="background:${esc(g.c.cor)}"></i><b>${esc(g.c.icone + " " + g.c.nome)}</b><span>${it.length} ${it.length === 1 ? "lançamento" : "lançamentos"} · ${g.p.toFixed(0)}%</span><b class="${cor}">${brl(g.v)}</b></div>${linhas ? it.map(linha).join("") : `<div class="prog" style="margin-bottom:6px"><i style="width:${g.p}%;background:${esc(g.c.cor)}"></i></div>`}</div>`; }).join("")}`;
}
// Datas importantes do mês: vencimento e fechamento de cada cartão, e dia de pagar cada conta mensal
function eventosMes(ym) {
  const ev = [], curto = n => String(n || "").split(" ")[0];
  for (const c of S.data.cartoes) {
    const ft = fatTotal(c.id, ym), p = c.pagas?.[ym], vd = dataNoMes(ym, c.vencimento || 10), fd = dataNoMes(ym, c.fechamento || 1);
    ev.push({ d: vd, t: "venc", ord: 0, rot: `Vence ${c.nome}`, curto: `Vence ${curto(c.nome)}`, v: p ? p.valor : ft, ok: !!p, cor: p ? "#2e9e5b" : "#d9483b", sub: p ? "Fatura paga" : ft > 0 ? "Fatura a pagar" : "Sem gastos" });
    ev.push({ d: fd, t: "fech", ord: 1, rot: `Fecha ${c.nome}`, curto: `Fecha ${curto(c.nome)}`, v: null, ok: false, cor: "#3b7ddd", sub: "Compras depois deste dia vão para a próxima fatura" });
  }
  for (const x of fixasMes(ym)) ev.push({ d: x.venc, t: "fixa", ord: 2, rot: x.f.nome, curto: x.f.nome, v: x.l?.valor ?? null, ok: x.k === 3, cor: x.k === 3 ? "#2e9e5b" : x.k === 0 ? "#d9483b" : "#f29a38", sub: x.txt });
  return ev.filter(e => e.d.startsWith(ym)).sort((p, q) => p.d.localeCompare(q.d) || p.ord - q.ord || p.rot.localeCompare(q.rot));
}
const evHtml = e => `<div class="evr"><i class="evd" style="background:${e.cor}"></i><div class="tx"><b>${e.t === "venc" ? "💳" : e.t === "fech" ? "✂️" : "🔔"} ${esc(e.rot)}</b><small>${esc(e.sub)}</small></div>${e.v != null && e.v > 0 ? `<b class="${e.ok ? "pos" : "neg"}">${S.priv ? "••" : brl(e.v)}</b>` : ""}${e.ok ? '<span class="tag" style="background:#2e9e5b">✓</span>' : ""}</div>`;
// Datas importantes no mesmo formato dos grupos de entradas e despesas
function datasGrupoHtml(ev) {
  if (!ev.length) return '<div class="empty">Cadastre cartões e contas mensais para ver as datas aqui.</div>';
  const G = [["venc", "💳 Vencimento de faturas", "#d9483b"], ["fech", "✂️ Fechamento de faturas", "#3b7ddd"], ["fixa", "🔔 Contas mensais", "#f29a38"]];
  const aPagar = r2(ev.filter(e => e.t !== "fech" && !e.ok && e.v > 0).reduce((t, e) => t + e.v, 0));
  return `<div class="sec"><span>A pagar no mês</span><b class="neg">${S.priv ? "••" : brl(aPagar)}</b></div>` + G.map(([t, nome, cor]) => { const it = ev.filter(e => e.t === t); if (!it.length) return "";
    const tot = r2(it.filter(e => !e.ok && e.v > 0).reduce((x, e) => x + e.v, 0));
    return `<div class="grp"><div class="gl" style="margin:8px 0 2px"><i class="lg" style="background:${cor}"></i><b>${nome}</b><span>${it.length} ${it.length === 1 ? "data" : "datas"}</span>${t === "fech" ? "" : `<b class="${tot ? "neg" : "pos"}">${S.priv ? "••" : brl(tot)}</b>`}</div>` +
      it.map(e => `<div class="row evl2"><b class="evdn" style="background:${e.cor}">${Number(e.d.slice(8))}</b><div class="tx"><div>${esc(e.rot)}</div><small>${esc(e.sub)}</small></div>${e.v != null && e.v > 0 ? `<b class="${e.ok ? "pos" : "neg"}">${S.priv ? "••" : brl(e.v)}</b>` : ""}${e.ok ? '<span class="tag" style="background:#2e9e5b">✓</span>' : ""}</div>`).join("") + "</div>"; }).join("");
}
V.calendario = () => {
  const ym = S.mes, n = ultimoDia(ym), ini = new Date(`${ym}-01T12:00`).getDay(), cel = [], ev = eventosMes(ym);
  for (let i = 0; i < ini; i++) cel.push('<div class="cd vz"></div>');
  for (let dia = 1; dia <= n; dia++) { const d = `${ym}-${pad(dia)}`, ls = S.data.lancamentos.filter(l => l.data === d), des = total(ls.filter(l => l.tipo === "despesa")), rec = total(ls.filter(l => l.tipo === "receita")), es = ev.filter(e => e.d === d);
    const pills = es.slice(0, 3).map(e => `<em class="evp" style="background:${e.cor}" title="${esc(e.rot)}">${e.t === "venc" ? "💳" : e.t === "fech" ? "✂️" : "🔔"} ${esc(e.curto)}</em>`).join("") + (es.length > 3 ? `<em class="evp mais">+${es.length - 3}</em>` : "");
    cel.push(`<button class="cd ${d === hoje() ? "hj" : ""}${es.some(e => e.t === "venc" && !e.ok) ? " cv" : ""}" data-act="dia" data-d="${d}"><b>${dia}</b>${pills}${rec ? `<span class="pos">+${S.priv ? "••" : rec.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}</span>` : ""}${des ? `<span class="neg">-${S.priv ? "••" : des.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}</span>` : ""}</button>`); }
  return `<h2 style="margin-bottom:12px">Calendário</h2><div class="card"><div class="cal">${["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].map(x => `<div class="cdh">${x}</div>`).join("")}${cel.join("")}</div>
  <div class="sum calleg"><span><i class="evd" style="background:#d9483b"></i>💳 vence fatura</span><span><i class="evd" style="background:#3b7ddd"></i>✂️ fecha fatura</span><span><i class="evd" style="background:#f29a38"></i>🔔 conta a pagar</span><span><i class="evd" style="background:#2e9e5b"></i>✓ já pago</span><span class="pos">+ entradas</span><span class="neg">− despesas</span></div></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(290px,1fr));align-items:start;margin-top:14px">
    <div class="card"><h3>Datas importantes do mês</h3>${datasGrupoHtml(ev)}</div>
    <div class="card"><h3>Entradas do mês por grupo</h3>${porGrupoHtml("Total de entradas", doMes("receita", ym), "pos", false) || '<div class="empty">Nenhuma entrada neste mês.</div>'}</div>
    <div class="card"><h3>Despesas do mês por grupo</h3>${porGrupoHtml("Total de despesas", doMes("despesa", ym), "neg", false) || '<div class="empty">Nenhuma despesa neste mês.</div>'}</div>
  </div>`;
};
/* ---------- Objetivos ---------- */
V.objetivos = () => {
  const os = [...S.data.objetivos].sort((a, b) => (a.prazo || "9999").localeCompare(b.prazo || "9999"));
  return `<div class="tools"><h2 style="flex:1">Objetivos</h2><button class="btn" data-act="editObj">Novo objetivo</button></div>
  ${os.length ? `<div class="grid cc">${os.map(o => { const g = o.guardado || 0, p = o.alvo ? g / o.alvo * 100 : 0, falta = r2(Math.max(0, (o.alvo || 0) - g)), meses = o.prazo && o.prazo > hoje() ? Math.max(1, Math.ceil(diasEntre(hoje(), o.prazo) / 30.4)) : 0;
    return `<div class="card"><div class="hd">${av("🎯", o.cor)}<div class="tx"><b>${esc(o.nome)}</b><small>${o.prazo ? "até " + dataBR(o.prazo) : "sem prazo"}</small></div><button data-act="editObj" data-id="${o.id}" title="Editar">${ico("mais")}</button></div>
      <div class="fat"><span>Guardado</span><b class="pos">${brl(g)}</b></div><div class="prog" style="margin-top:10px"><i style="width:${Math.min(100, p)}%;background:${esc(o.cor)}"></i></div>
      <div class="tri" style="margin-top:12px"><div><small>Meta</small>${brl(o.alvo || 0)}</div><div><small>Falta</small>${brl(falta)}</div><div><small>Concluído</small>${p.toFixed(0)}%</div></div>
      ${falta > 0 && meses ? `<div class="emp mut">Guardando ${brl(falta / meses)} por mês você chega lá no prazo (${meses} ${meses === 1 ? "mês" : "meses"}).</div>` : falta <= 0 ? '<div class="emp pos">Objetivo alcançado 🎉</div>' : ""}
      <div class="dash-l"></div><div class="ft" style="margin-top:0"><span class="tag" style="background:${falta <= 0 ? "#2e9e5b" : "#3b7ddd"}">${falta <= 0 ? "Concluído" : "Em andamento"}</span><span><button class="link" data-act="objMov" data-id="${o.id}" data-s="-1">Retirar</button> &nbsp; <button class="link" data-act="objMov" data-id="${o.id}" data-s="1">Guardar</button></span></div></div>`; }).join("")}</div>
    <div class="sum">Total guardado: <b class="pos">${brl(total(os.map(o => ({ valor: o.guardado || 0 }))))}</b> de ${brl(total(os.map(o => ({ valor: o.alvo || 0 }))))}</div>` : '<div class="card empty">Nenhum objetivo ainda. Crie um para acompanhar quanto falta (viagem, reserva de emergência, carro…).</div>'}`;
};
/* ---------- fechamento do mês ---------- */
const fechamentos = () => S.data.config.filter(x => String(x.id).startsWith("fech-")).sort((a, b) => b.id.localeCompare(a.id));
const fechDe = ym => by("config", "fech-" + ym);
const NOME_MES = ym => `${MESES[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
function avisoFechamento() {
  const h = hoje(), ym = ymOf(h), dia = Number(h.slice(8)), ant = addMes(ym, -1);
  let alvo = null; if (dia === ultimoDia(ym) && !fechDe(ym)) alvo = ym; else if (dia <= 7 && !fechDe(ant) && S.data.contas.length) alvo = ant;
  if (!alvo) return "";
  return `<div class="aviso ${alvo === ant ? "ruim" : ""}" data-act="fechar-mes" data-ym="${alvo}"><b>${alvo === ant ? "⚠" : "🔔"} Fechamento de ${NOME_MES(alvo)}:</b> ${alvo === ant ? "ainda não foi feito." : "hoje é o último dia do mês."} Toque para conferir quanto sobrou em cada conta.</div>`;
}
function formFechamento(ym) {
  if (!S.data.contas.length) return toast("Cadastre uma conta primeiro.");
  const ex = fechDe(ym), cs = contasOrd(), fim = `${ym}-${pad(ultimoDia(ym))}`, app = Object.fromEntries(cs.map(c => [c.id, resumoConta(c, ym).saldo]));
  openForm({ title: `Fechamento de ${NOME_MES(ym)}`,
    values: Object.fromEntries(cs.map(c => ["c_" + c.id, ex?.contas?.[c.id] ? moneyIn(ex.contas[c.id].real) || "0,00" : ""])),
    fields: [{ type: "titulo", label: "Quanto realmente sobrou em cada conta? (confira no banco ou na carteira)" },
      ...cs.map(c => ({ k: "c_" + c.id, label: `${c.nome} — o app calcula ${brl(app[c.id])}`, type: "money" })),
      { type: "titulo", label: "Ao salvar, o valor informado de cada conta vira o saldo inicial do mês seguinte." }],
    onSave: async v => {
      const contas = {}; let n = 0;
      for (const c of cs) { const raw = String(v["c_" + c.id] ?? "").trim(); if (raw === "") continue; const real = parseMoney(raw); contas[c.id] = { nome: c.nome, app: app[c.id], real, dif: r2(real - app[c.id]) }; n++; }
      if (!n) { toast("Informe o valor de pelo menos uma conta."); return false; }
      await store.set("config", "fech-" + ym, { mes: ym, feitoEm: hoje(), contas, total: r2(Object.values(contas).reduce((a, x) => a + x.real, 0)) });
      toast("Fechamento salvo."); },
    onDelete: ex ? () => store.del("config", "fech-" + ym) : null, delLabel: "Apagar este fechamento" });
}
function verFechamento(ym) {
  const f = fechDe(ym); if (!f) return;
  $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:520px"><h2>Fechamento de ${NOME_MES(ym)}</h2><div class="mut" style="margin-bottom:8px">Feito em ${dataBR(f.feitoEm)}</div>
    <table><thead><tr><th>Conta</th><th>App</th><th>Informado</th><th>Diferença</th></tr></thead><tbody>${Object.values(f.contas).map(x => `<tr><td>${esc(x.nome)}</td><td>${brl(x.app)}</td><td><b>${brl(x.real)}</b></td><td class="${Math.abs(x.dif) < 0.005 ? "mut" : x.dif > 0 ? "pos" : "neg"}">${Math.abs(x.dif) < 0.005 ? "—" : brl(x.dif)}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td>Total</td><td>${brl(r2(Object.values(f.contas).reduce((a, x) => a + x.app, 0)))}</td><td><b>${brl(f.total)}</b></td><td></td></tr></tfoot></table>
    <div class="acts"><button class="btn ghost" data-act="fechar-mes" data-ym="${ym}">Editar</button><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`;
}
function formPrefs() {
  const p = prefs(), meses = Array.from({ length: 30 }, (_, i) => addMes(hoje().slice(0, 7), 6 - i)).map(m => [m, NOME_MES(m)]);
  openForm({ title: "Cartões e período dos dados", values: { cartao: p.cartao || "fatura", inicio: inicioDados() },
    fields: [{ k: "cartao", label: "Contar as compras do cartão de crédito", type: "select", options: () => [["fatura", "Pela fatura (respeita o dia de fechamento de cada cartão)"], ["compra", "Pela data da compra"]] },
      { k: "inicio", label: "Meus dados começam em (meses anteriores não entram em gráficos, totais, orçamentos nem comparações)", type: "select", options: () => meses }],
    onSave: async v => { await store.set("config", "prefs", { cartao: v.cartao, inicio: v.inicio }); toast("Preferências salvas."); } });
}
/* ---------- diagnóstico dos dados ---------- */
function diagnostico() {
  const D = S.data, ini = inicioDados(), r = [], add = (nivel, t, itens) => itens.length && r.push({ nivel, t, itens }), ids = k => new Set(D[k].map(x => x.id));
  const cs = ids("contas"), ck = ids("cartoes"), cc = ids("categorias"), cp = ids("pessoas"), cv = ids("veiculos"), cf = ids("fixas"), L = D.lancamentos, desc = l => `${dataBR(l.data)} · ${l.descricao} · ${brl(l.valor)}`;
  add("erro", "Valor zero, negativo ou inválido", L.filter(l => !(l.valor > 0) && !(l.estornado && l.valor === 0)).map(desc));
  add("erro", "Data inválida", L.filter(l => !/^\d{4}-\d{2}-\d{2}$/.test(l.data || "") || isNaN(new Date(l.data + "T12:00"))).map(l => `${l.data} · ${l.descricao}`));
  add("erro", "Lançamento ligado a conta, cartão, pessoa, veículo ou conta mensal que não existe mais", L.filter(l => (l.contaId && !cs.has(l.contaId)) || (l.cartaoId && !ck.has(l.cartaoId)) || (l.contaDestinoId && !cs.has(l.contaDestinoId)) || (l.pessoaId && !cp.has(l.pessoaId)) || (l.veiculoId && !cv.has(l.veiculoId)) || (l.fixaId && !cf.has(l.fixaId))).map(desc));
  add("erro", "Lançamento sem conta nem cartão", L.filter(l => !l.contaId && !l.cartaoId).map(desc));
  add("erro", "Lançamento com conta E cartão ao mesmo tempo (conta em dobro)", L.filter(l => l.contaId && l.cartaoId).map(desc));
  add("erro", "Receita lançada em cartão de crédito", L.filter(l => l.tipo === "receita" && l.cartaoId && !l.reembolso).map(desc));
  add("erro", "Transferência com origem e destino iguais", L.filter(l => l.tipo === "transferencia" && l.contaId === l.contaDestinoId).map(desc));
  add("erro", "Categoria que não existe mais", L.filter(l => l.categoriaId && l.categoriaId !== "__emp" && !cc.has(l.categoriaId)).map(desc));
  add("aviso", "Despesas e receitas sem categoria", L.filter(l => l.tipo !== "transferencia" && !l.emprestimo && !l.reembolso && !l.categoriaId && mesComp(l) >= ini).map(desc));
  const mk = new Map(); L.forEach(l => { const k = [l.tipo, l.data, l.valor, nrm(l.descricao), l.contaId || l.cartaoId, l.parcela || ""].join("|"); (mk.get(k) || mk.set(k, []).get(k)).push(l); });
  add("aviso", "Possíveis lançamentos duplicados (mesma data, valor, descrição e conta)", [...mk.values()].filter(a => a.length > 1).map(a => `${a.length}× ${desc(a[0])}`));
  add("aviso", "Parcela maior que o total de parcelas", L.filter(l => l.parcelas && l.parcela > l.parcelas).map(desc));
  const fx = new Map(); L.filter(l => l.fixaId && l.mesRef).forEach(l => { const k = l.fixaId + "|" + l.mesRef; (fx.get(k) || fx.set(k, []).get(k)).push(l); });
  add("erro", "Conta mensal lançada mais de uma vez no mesmo mês (soma em dobro)", [...fx.values()].filter(a => a.length > 1).map(a => `${a.length}× ${a[0].descricao} em ${NOME_MES(a[0].mesRef)} (${a.map(x => brl(x.valor)).join(" + ")})`));
  add("aviso", "Pagamento de fatura diferente do total atual da fatura (compra lançada depois de pagar?)", D.cartoes.flatMap(c => Object.entries(c.pagas || {}).filter(([ym, p]) => Math.abs(p.valor - fatTotal(c.id, ym)) > 0.01).map(([ym, p]) => `${c.nome} · fatura de ${NOME_MES(ym)}: pago ${brl(p.valor)}, soma atual ${brl(fatTotal(c.id, ym))}`)));
  add("aviso", "Pagamento de fatura feito por conta que não existe mais", D.cartoes.flatMap(c => Object.entries(c.pagas || {}).filter(([, p]) => p.contaId && !cs.has(p.contaId)).map(([ym]) => `${c.nome} · ${NOME_MES(ym)}`)));
  add("aviso", "Despesas ou receitas em conta, com data já passada, ainda não marcadas como pagas", L.filter(l => !l.cartaoId && l.tipo !== "transferencia" && !l.efetivada && l.data < hoje() && l.data.slice(0, 7) >= ini).map(desc));
  add("aviso", "Lançamentos com data bem à frente (mais de 13 meses)", L.filter(l => l.data > addMes(hoje().slice(0, 7), 13) + "-31" && !l.grupoId).map(desc));
  add("aviso", "Lançamentos anteriores ao início dos dados (não entram nos totais)", L.filter(l => l.data.slice(0, 7) < ini && !l.cartaoId).map(desc));
  add("aviso", "Contas com saldo negativo", D.contas.map(c => ({ c, v: resumoConta(c, S.mes).saldo })).filter(x => x.v < -0.005).map(x => `${x.c.nome}: ${brl(x.v)}`));
  D.veiculos.forEach(v => { const ks = L.filter(l => l.veiculoId === v.id && Number(l.km) > 0).sort((a, b) => a.data.localeCompare(b.data)); const bad = ks.filter((l, i) => i && l.km < ks[i - 1].km); add("aviso", `Veículo ${v.nome}: km menor que o lançamento anterior`, bad.map(l => `${desc(l)} · ${l.km} km`)); });
  add("aviso", "Pessoas que pagaram mais do que deviam", D.pessoas.map(p => ({ p, ...contaPessoa(p.id, "9999-12") })).filter(x => x.deve < -0.005).map(x => `${x.p.nome}: ${brl(x.deve)}`));
  const orf = D.pessoas.filter(p => !L.some(l => l.pessoaId === p.id)); add("aviso", "Pessoas sem nenhum lançamento", orf.map(p => p.nome));
  add("aviso", "Categorias duplicadas (mesmo nome e tipo)", [...new Set(D.categorias.filter((c, i, a) => a.findIndex(x => x.tipo === c.tipo && nrm(x.nome) === nrm(c.nome)) !== i).map(c => `${c.nome} (${c.tipo})`))]);
  return r;
}
function abrirDiagnostico() {
  const r = diagnostico(), n = r.reduce((a, x) => a + x.itens.length, 0);
  $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:600px"><h2>Diagnóstico dos dados</h2><div class="mut" style="margin-bottom:10px">${r.length ? `${n} ${n === 1 ? "ponto" : "pontos"} para conferir em ${r.length} ${r.length === 1 ? "verificação" : "verificações"}.` : "✅ Nenhum problema encontrado."}</div>
    ${r.sort((a, b) => (a.nivel === "erro" ? 0 : 1) - (b.nivel === "erro" ? 0 : 1)).map(x => `<div class="day">${x.nivel === "erro" ? "❌" : "⚠️"} ${esc(x.t)} (${x.itens.length})</div><ul class="orgl">${x.itens.slice(0, 12).map(i => `<li>${esc(i)}</li>`).join("")}${x.itens.length > 12 ? `<li class="mut">… e mais ${x.itens.length - 12}</li>` : ""}</ul>`).join("")}
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`;
}
V.config = () => `<h2 style="margin-bottom:12px">Ajustes</h2><div class="card" style="max-width:520px;margin-bottom:14px"><h3>Compras parceladas</h3><div class="row" data-act="parcelas"><div class="tx"><div>Gerar parcelas restantes</div><small>Completa nos próximos meses as compras parceladas que você já lançou ou importou</small></div><span class="mut">›</span></div></div><div class="card" style="max-width:520px;margin-bottom:14px"><h3>Diagnóstico</h3><div class="row" data-act="diagnostico"><div class="tx"><div>Verificar os dados</div><small>Procura valores errados, lançamentos duplicados, contas sem categoria, faturas que não batem…</small></div><span class="mut">›</span></div></div>
<div class="card" style="max-width:520px;margin-bottom:14px"><h3>Cartões e período</h3>
  <div class="row" data-act="prefs"><div class="tx"><div>Contar o cartão ${modoFatura() ? "pela fatura (dia de fechamento)" : "pela data da compra"}</div><small>Dados válidos a partir de ${NOME_MES(inicioDados())} · toque para alterar</small></div><span class="mut">›</span></div></div>
<div class="card" style="max-width:520px;margin-bottom:14px"><h3>Fechamento do mês</h3>
  <div class="mut" style="font-size:13px;margin:0 0 8px">Todo último dia do mês, anote quanto sobrou em cada conta (carteira, contas correntes…) e compare com o que o app calculou. O valor informado vira o saldo inicial do mês seguinte. O app avisa no Início no último dia do mês.</div>
  <div class="row" data-act="fechar-mes" data-ym="${S.mes}"><div class="tx"><div>Fazer o fechamento de ${NOME_MES(S.mes)}</div><small>${fechDe(S.mes) ? "Já feito — toque para editar" : "Ainda não feito"}</small></div><span class="mut">›</span></div>
  ${fechamentos().map(f => `<div class="row" data-act="verFech" data-ym="${f.mes}"><div class="tx"><div>${NOME_MES(f.mes)}</div><small>Total informado ${brl(f.total)} · ${Object.keys(f.contas).length} ${Object.keys(f.contas).length === 1 ? "conta" : "contas"}</small></div><span class="mut">ver ›</span></div>`).join("")}</div>
${cardTemas()}
<div class="card" style="max-width:520px">
  <div class="row" data-act="dark"><div class="tx">Tema escuro</div><span class="ck ${document.documentElement.classList.contains("dark") ? "on" : ""}">✓</span></div>
  <div class="row" data-act="backup"><div class="tx"><div>Backup completo dos dados (JSON)</div><small>Baixa tudo: contas, cartões, lançamentos, configurações…</small></div></div>
  <div class="row" data-act="csv"><div class="tx"><div>Exportar lançamentos (CSV)</div><small>Abre no Excel ou Google Planilhas</small></div></div>
  <div class="row" data-act="sair"><div class="tx"><div class="neg">Sair</div><small>${esc(S.demo ? "Modo demonstração — nada é salvo" : S.user?.email || "")}</small></div></div></div>`;

/* ---------- desenho ---------- */
function draw() {
  const root = $("#root"); if (PRE_ENERGIA) setTimeout(abrirPreEnergia, 0);
  if (S.carregado || S.demo) sincronizarNotas(by("config", "notas"), true);
  sincronizarTema(); animarVista(); document.body.classList.toggle("mf-dx", modeloDX());
  if (!S.user && !S.demo) return;
  if (!$("#app")) {
    root.innerHTML = `<div id="app"><header class="top"><button class="hb" data-act="menu" aria-label="Abrir menu">${ico("menu")}</button><div class="logo">${LOGO}<span>meu<b>financeiro</b></span></div>
      <button class="dx-srch" data-act="dxPal" aria-label="Buscar página, ação ou lançamento"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>Buscar ou ir para…</span><kbd>Ctrl K</kbd></button><span class="sp"></span>
      <button class="hb" data-w="notas" title="Bloco de notas" aria-label="Bloco de notas">📝</button><button class="hb" data-w="calc" title="Calculadora" aria-label="Calculadora">🧮</button>
      <button class="hb" id="bpriv" data-act="priv" aria-label="Modo privado: esconder valores" title="Modo privado">${ico("olho")}</button>
      <div class="mes"><button data-act="mes" data-v="-1" aria-label="Mês anterior">‹</button><span class="lbl" id="mlbl"></span><button data-act="mes" data-v="1" aria-label="Próximo mês">›</button></div>
      <div class="dx-meb"><button class="dx-me" data-act="dxMe" aria-label="Perfil"><span class="dx-av" id="dxav">GC</span><span class="dx-nm" id="dxnm">Gabriel Carvalho</span></button><div class="dx-pop" id="dxpop"><button data-act="dxFoto">Trocar foto</button><button data-act="dxFotoDel">Remover foto</button><button data-act="dxNome">Editar nome</button></div></div><input type="file" id="dxfile" accept="image/*" hidden>
      <button class="fab" data-act="novo" aria-label="Novo lançamento" title="Novo lançamento (tecla N)">+</button></header>
      <nav class="side" id="side"></nav><main id="main"></main><nav class="bot" id="bot"></nav></div><div id="drawer"></div><div id="dxpal"></div><div id="modal"></div><div id="modal2"></div>`;
    iniciarFlutuantes({ gravar: o => store.set("config", "notas", o) });
  }
  { const pf = by("config", "perfil") || {}, nome = pf.nome || S.user?.displayName || "Gabriel Carvalho", foto = pf.foto || S.user?.photoURL || "", av = $("#dxav");
    if (av) { $("#dxnm").textContent = nome; av.style.backgroundImage = foto ? `url("${foto}")` : ""; av.textContent = foto ? "" : nome.split(/\s+/).map(x => x[0]).slice(0, 2).join("").toUpperCase(); } }
  $("#mlbl").textContent = S.view === "inicio" && S.per !== "mes" ? periodo().label.replace("Ano de ", "") : `${MESES[Number(S.mes.slice(5)) - 1]} ${S.mes.slice(0, 4)}`;
  const pendHoje = fixasVencidas(ymOf(hoje())).length > 0;
  $("#side").innerHTML = NAV.map(([k, n], i) => `${k === "config" || k === "energia" ? "<hr>" : ""}<button class="${S.view === k ? "on" : ""}" data-act="nav" data-v="${k}" title="${n}">${ico(k)}${k === "inicio" && pendHoje ? '<i class="ndot"></i>' : ""}</button>`).join("");
  const b = (k, n) => `<button class="${S.view === k ? "on" : ""}" data-act="nav" data-v="${k}">${ico(k === "config" ? "mais" : k)}${k === "inicio" && pendHoje ? '<i class="ndot"></i>' : ""}<span>${n}</span></button>`;
  $("#bot").innerHTML = b("inicio", "Início") + b("lancamentos", "Lançam.") + '<button class="fab" data-act="novo" aria-label="Novo lançamento">+</button>' + b("cartoes", "Cartões") + `<button data-act="menu">${ico("menu")}<span>Menu</span></button>`;
  $("#bpriv").classList.toggle("on", S.priv);
  const nome = k => NAV.find(([x]) => x === k)[1];
  $("#drawer").innerHTML = S.menu ? `<div class="dw-ov" data-act="menuFechar"><nav class="dw"><div class="dw-top"><div class="logo">${LOGO}<span>meu<b>financeiro</b></span></div><small>${esc(S.demo ? "Modo demonstração" : S.user?.email || "")}</small></div>
    ${MENU.map(([t, ks]) => `${t ? `<div class="dw-t">${t}</div>` : '<div class="dw-sep"></div>'}${ks.map(k => `<button class="${S.view === k ? "on" : ""}" data-act="nav" data-v="${k}">${ico(k)}<span>${nome(k)}</span>${k === "inicio" && pendHoje ? '<i class="ndot" style="position:static;margin-left:auto"></i>' : ""}</button>`).join("")}`).join("")}
    <div class="dw-sep"></div><button data-act="priv">${ico("olho")}<span>Modo privado</span><span class="ck ${S.priv ? "on" : ""}" style="margin-left:auto;width:22px;height:22px;font-size:11px">✓</span></button>
    <button data-act="dark">${ico("config")}<span>Tema escuro</span><span class="ck ${document.documentElement.classList.contains("dark") ? "on" : ""}" style="margin-left:auto;width:22px;height:22px;font-size:11px">✓</span></button></nav></div>` : "";
  const main = $("#main"), top = main.scrollTop;
  main.innerHTML = !S.demo && !S.carregado ? '<div class="empty skl-w">Carregando…<div class="skl"><i></i><i></i><i></i><i></i><i class="g"></i><i class="g"></i></div></div>' : V[S.view]();
  if (S.view === "inicio" && (S.demo || S.carregado)) { painel(main); if (modeloDX()) posDX(main); }
  empacotar();
  main.scrollTop = top;
}

/* ---------- painel do início: ordenar e redimensionar os cards ---------- */
const PAINEL_PAD = { resumo: [12], saldo: [12], contas: [12], "analise-personalizada": [12], "evolucao-das-despesas": [4], "receitas-x-despesas": [4], "ultimas-despesas": [4] };
const PAINEL_ORD = ["resumo", "saldo", "ranking-de-categorias", "fixas", "contas", "analise-personalizada", "a-pagar-e-a-receber", "cartoes-de-credito", "orcamentos-de-despesas", "despesas-por-recorrencia", "evolucao-das-despesas", "ultimas-despesas", "receitas-x-despesas", "receitas-por-categoria", "a-receber-de-pessoas-e-empresas", "objetivos"];
const PAINEL_NOME = { resumo: "Resumo (saldo, receitas, despesas)", saldo: "Saldo do período", fixas: "Contas mensais", contas: "Contas" };
const slugW = t => nrm(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const wId = n => n.id === "cfixas" ? "fixas" : n.matches(".stats") ? "resumo" : n.matches("[data-k=saldo]") ? "saldo" : slugW(n.querySelector("h3")?.childNodes[0]?.textContent || "painel");
const wNome = (id, n) => PAINEL_NOME[id] || n?.querySelector("h3")?.childNodes[0]?.textContent.trim() || id;
// Temas com "painel" têm layout próprio (guardado à parte), para não mexer no layout que você montou no tema Padrão.
const painelChave = () => { const t = temaAtivo(); return t?.painel ? "painel-" + t.id : "painel"; };
const layoutP = () => { const t = temaAtivo(), s = by("config", painelChave()) || {}; if (!t?.painel) return s;
  const vazio = v => !v || (Array.isArray(v) ? !v.length : !Object.keys(v).length), r = { ...s };
  for (const k of ["ordem", "w", "h", "oculto"]) if (vazio(s[k]) && t.painel[k]) r[k] = t.painel[k]; return r; };
function salvarPainel(patch) { const l = { ...layoutP() }; delete l.id; return store.set("config", painelChave(), { ...l, ...patch }); }
function painel(main) {
  const dash = $(".dash", main); if (!dash) return;
  const nodes = [...$$(".dash > .card, .dash > .c-side > *, .dash > .c-main > .stats, .dash > .c-main > .card, .dash > .c-main > .grid > *", main)];
  const mapa = new Map(nodes.map(n => [wId(n), n])), L = layoutP(), ed = !!S.edPainel;
  const ordem = [...(L.ordem || []), ...PAINEL_ORD, ...mapa.keys()].filter((id, i, a) => mapa.has(id) && a.indexOf(id) === i);
  const oculto = new Set(L.oculto || []);
  const flat = document.createElement("div"); flat.className = "dash2" + (ed ? " ed" : "");
  // Sem buracos: se a linha não fecha 12 colunas, o último card ocupa o que sobrou (só na tela; o tamanho salvo não muda).
  const vis = ordem.filter(id => !oculto.has(id)), larg = {}; { let lin = [], soma = 0; const fecha = () => { if (lin.length && soma < 12) larg[lin[lin.length - 1]] = (larg[lin[lin.length - 1]] || 0) + 12 - soma; lin = []; soma = 0; };
    vis.forEach(id => { const w = Math.min(12, L.w?.[id] || PAINEL_PAD[id]?.[0] || 6); if (soma + w > 12) fecha(); lin.push(id); larg[id] = w; soma += w; if (soma >= 12) fecha(); }); fecha(); }
  ordem.forEach(id => { const n = mapa.get(id), esc2 = oculto.has(id); if (esc2 && !ed) return; if (esc2) return;
    n.dataset.w = id; n.classList.add("wd"); n.style.gridColumn = `span ${ed ? (L.w?.[id] || PAINEL_PAD[id]?.[0] || 6) : (larg[id] || 6)}`;
    if (L.h?.[id]) { n.style.height = L.h[id] + "px"; n.classList.add("wh"); }
    if (ed) n.insertAdjacentHTML("afterbegin", `<div class="wtb"><span class="wgrip" title="Arraste para mudar de lugar">⠿</span><button type="button" data-act="wMove" data-id="${id}" data-d="-1" title="Subir">↑</button><button type="button" data-act="wMove" data-id="${id}" data-d="1" title="Descer">↓</button><button type="button" data-act="wHide" data-id="${id}" title="Ocultar este card">✕</button></div><span class="wrz" title="Arraste para redimensionar"></span>`);
    flat.appendChild(n); });
  dash.replaceWith(flat);
  const top = $(".pertop", main);
  const bar = `<div class="pbar"><button class="btn ${ed ? "" : "ghost"}" data-act="edPainel">${ed ? "✓ Concluir" : "✎ Organizar painel"}</button>${ed ? `<button class="btn ghost" data-act="wReset">Restaurar padrão</button><span class="mut">Arraste ⠿ para mover, o canto inferior direito para redimensionar.</span>` : ""}</div>`
    + (ed && oculto.size ? `<div class="pbar"><span class="mut">Ocultos:</span>${[...oculto].filter(id => mapa.has(id)).map(id => `<button class="chip clk" data-act="wShow" data-id="${id}">+ ${esc(wNome(id, mapa.get(id)))}</button>`).join("")}</div>` : "");
  (top || flat).insertAdjacentHTML(top ? "afterend" : "beforebegin", bar);
}
document.addEventListener("pointerdown", e => {
  const rz = e.target.closest?.(".dash2.ed .wrz"), gr = e.target.closest?.(".dash2.ed .wgrip"); if (!rz && !gr) return;
  e.preventDefault(); const w = e.target.closest(".wd"), cont = w.parentElement, id = w.dataset.w;
  if (rz) { const gap = 14, colW = (cont.clientWidth + gap) / 12, x0 = e.clientX, y0 = e.clientY, w0 = w.offsetWidth, h0 = w.offsetHeight; let n = 0, h = 0;
    const mv = ev => { n = Math.max(2, Math.min(12, Math.round((w0 + ev.clientX - x0 + gap) / colW))); h = Math.max(90, Math.round(h0 + ev.clientY - y0)); w.style.gridColumn = `span ${n}`; w.style.height = h + "px"; w.classList.add("wh"); };
    const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); if (n) salvarPainel({ w: { ...layoutP().w, [id]: n }, h: { ...layoutP().h, [id]: h } }); };
    addEventListener("pointermove", mv); addEventListener("pointerup", up); return; }
  w.classList.add("arr"); const mv = ev => { const alvo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".wd"); if (!alvo || alvo === w || alvo.parentElement !== cont) return; const r = alvo.getBoundingClientRect(), depois = ev.clientY > r.top + r.height / 2 || (ev.clientY > r.top && ev.clientX > r.left + r.width / 2 && Math.abs(ev.clientY - (r.top + r.height / 2)) < r.height / 2);
      cont.insertBefore(w, depois ? alvo.nextSibling : alvo); };
  const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); w.classList.remove("arr"); salvarPainel({ ordem: [...cont.children].filter(c => c.dataset.w).map(c => c.dataset.w) }); };
  addEventListener("pointermove", mv); addEventListener("pointerup", up);
});
/* ---------- seletor de emojis (base completa, carregada sob demanda) ---------- */
let EMODB = null;
async function abrirEmojis(cb) {
  const el = document.createElement("div"); el.className = "ov emopk"; el.innerHTML = '<div class="modal emom"><h2>Escolher emoji</h2><div class="empty">Carregando…</div></div>'; document.body.append(el);
  const fechar = () => el.remove(); el.onclick = e => { if (e.target === el) fechar(); };
  try { EMODB = EMODB || (await import("./emojis.js")).default; } catch (e) { fechar(); return toast("Não foi possível carregar os emojis (verifique a conexão)."); }
  let g = 0, q = "";
  const norm = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const lista = () => { const n = norm(q.trim()); return n ? EMODB.flatMap(x => x[2]).filter(x => norm(x[1]).includes(n)).slice(0, 400) : EMODB[g][2]; };
  const grade = () => { const ls = lista(); $(".emg", el).innerHTML = ls.map(([e, l]) => `<button type="button" data-e="${e}" title="${esc(l.split(" ")[0] ? l.split(" ").slice(0, 3).join(" ") : "")}">${e}</button>`).join("") || '<div class="empty">Nenhum emoji encontrado.</div>';
    $$(".emt button", el).forEach((b, i) => b.classList.toggle("on", !q.trim() && i === g)); };
  el.innerHTML = `<div class="modal emom"><h2>Escolher emoji <button type="button" class="link" data-f style="float:right">Fechar</button></h2>
    <input class="emq" type="search" placeholder="Buscar (ex.: casa, carro, pizza, coração)" autocomplete="off">
    <div class="emt">${EMODB.map((x, i) => `<button type="button" data-g="${i}" title="${esc(x[0])}">${x[1]}</button>`).join("")}</div><div class="emn"></div><div class="emg"></div></div>`;
  const nome = () => { $(".emn", el).textContent = q.trim() ? "Resultados da busca" : EMODB[g][0] + " · " + EMODB[g][2].length; };
  el.onclick = e => { if (e.target === el || e.target.closest("[data-f]")) return fechar(); const b = e.target.closest("[data-e]"), t = e.target.closest("[data-g]");
    if (b) { fechar(); cb(b.dataset.e); } else if (t) { g = Number(t.dataset.g); q = ""; $(".emq", el).value = ""; nome(); grade(); $(".emg", el).scrollTop = 0; } };
  $(".emq", el).oninput = e => { q = e.target.value; nome(); grade(); }; nome(); grade(); $(".emq", el).focus();
}
/* ---------- foto da nota fiscal ---------- */
function fotoNota(file, cor = false) {
  return new Promise((ok, err) => { const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); let lado = 1500, q = 0.7, out = "";
      for (let i = 0; i < 6; i++) { const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const x = c.getContext("2d"); x.filter = cor ? "none" : "grayscale(1) contrast(1.35) brightness(1.08)"; x.drawImage(img, 0, 0, c.width, c.height); out = c.toDataURL("image/jpeg", q); if (out.length < 420000) break; lado *= 0.8; q = Math.max(0.45, q - 0.07); }
      ok(out); };
    img.onerror = () => { URL.revokeObjectURL(url); err(new Error("Não foi possível ler a imagem.")); }; img.src = url; });
}
const verNotaImg = (src, titulo = "Nota fiscal") => { $("#modal2").innerHTML = `<div class="ov" data-act="fechar2"><div class="modal" style="max-width:640px"><h2>📎 ${esc(titulo)}</h2><img src="${src}" style="width:100%;border-radius:10px;background:#fff" alt="Nota fiscal"><div class="acts"><a class="btn ghost" href="${src}" download="nota-fiscal.jpg">Baixar</a><span class="sp"></span><button class="btn ghost" data-act="fechar2" data-force="1">Fechar</button></div></div></div>`; };
// Anexo (PDF ou imagem) guardado dentro do próprio lançamento: {nome, tipo, dados}. Imagem é reduzida; PDF precisa caber em ~700 KB.
const ANEXO_MAX = 700000;
async function lerAnexo(file) {
  const nome = (file.name || "anexo").slice(0, 80);
  if (file.type.startsWith("image/")) return { nome: nome.replace(/\.[^.]+$/, "") + ".jpg", tipo: "image/jpeg", dados: await fotoNota(file, true) };
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(nome)) throw new Error("Anexe um PDF ou uma imagem.");
  if (file.size > ANEXO_MAX) throw new Error(`PDF com ${Math.round(file.size / 1000)} KB; o limite é ${ANEXO_MAX / 1000} KB. Tire uma foto da fatura ou comprima o PDF.`);
  const dados = await new Promise((ok, err) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => err(new Error("Não foi possível ler o arquivo.")); r.readAsDataURL(file); });
  return { nome, tipo: "application/pdf", dados: dados.replace(/^data:[^;,]*/, "data:application/pdf") };
}
function abrirAnexo(a) {
  if (!a?.dados) return;
  if (a.tipo.startsWith("image/")) return verNotaImg(a.dados, a.nome);
  const [h, b] = a.dados.split(","), bin = atob(b), u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
  const url = URL.createObjectURL(new Blob([u], { type: "application/pdf" }));
  $("#modal2").innerHTML = `<div class="ov" data-act="fechar2"><div class="modal" style="max-width:440px"><h2>📎 ${esc(a.nome)}</h2><div class="acts"><a class="btn" href="${url}" target="_blank" rel="noopener">Abrir PDF</a><a class="btn ghost" href="${url}" download="${esc(a.nome)}">Baixar</a><span class="sp"></span><button class="btn ghost" data-act="fechar2" data-force="1">Fechar</button></div></div></div>`;
}
const tipoVeic = l => { const t = `${l.subgrupo || ""} ${l.descricao || ""} ${cat(l.categoriaId).nome}`;
  if (Number(l.litros) > 0 || /combust|gasolina|etanol|diesel|gnv|abasteci|posto/i.test(t)) return "comb";
  if (/pneu|alinhamento|balanceamento|calibra|c[aâ]mara de ar|rodas?\b/i.test(t)) return "pneu";
  if (/manuten|oficina|[oó]leo|revis|freio|bateria|mec[aâ]nic|pe[cç]a|filtro|suspens|embreagem|correia|vela|lanternagem|funilaria|el[eé]trica|reparo/i.test(t)) return "manut"; return "outros"; };
/* ---------- formulários ---------- */
function openForm({ title, fields, values = {}, onSave, onDelete, delLabel = "Excluir", extra, askDel }) {
  const v = { ...values }, box = $("#modal");
  const vis = f => !f.when || f.when(v);
  const opts = f => (typeof f.options === "function" ? f.options(v) : f.options);
  const body = () => fields.filter(vis).map(f => {
    const val = v[f.k] ?? "";
    if (f.type === "titulo") return `<div class="ftit">${f.label}</div>`;
    if (f.type === "seg") return `<div class="f"><div class="seg">${opts(f).map(([k, n]) => `<button type="button" class="${val === k ? "on" : ""}" data-seg="${f.k}" data-v="${k}">${n}</button>`).join("")}</div></div>`;
    if (f.type === "emoji") return `<div class="f"><label>${f.label}</label><div class="emo-q">${[...new Set([val, ...EMOJIS])].filter(Boolean).map(e => `<button type="button" class="${val === e ? "on" : ""}" data-seg="${f.k}" data-v="${e}">${e}</button>`).join("")}<button type="button" class="emo-more" data-emo="${f.k}">🔍 Mais emojis</button></div></div>`;
    if (f.type === "foto") return `<div class="f"><label>${f.label}</label><div class="foto">${val ? `<img src="${val}" data-nota-ver alt="Nota fiscal"><div class="fb2"><button type="button" class="btn ghost" data-foto="1">📷 Trocar foto</button><button type="button" class="btn ghost" data-foto-del="1">Remover</button></div>` : `<button type="button" class="btn ghost" data-foto="1">📷 Tirar foto / anexar nota fiscal</button>`}<input type="file" accept="image/*" capture="environment" hidden data-foto-in="1"></div></div>`;
    if (f.type === "anexo") return `<div class="f"><label>${f.label}</label><div class="anx">${val && val.dados ? `<span class="anx-n" title="${esc(val.nome)}">${val.tipo === "application/pdf" ? "📄" : "🖼️"} ${esc(val.nome)}</span><button type="button" class="btn ghost" data-anx-ver="${f.k}">Abrir</button><button type="button" class="btn ghost" data-anx="${f.k}">Trocar</button><button type="button" class="btn ghost" data-anx-del="${f.k}">Remover</button>` : `<button type="button" class="btn ghost" data-anx="${f.k}">📎 Anexar PDF ou imagem</button>`}<input type="file" accept="application/pdf,image/*" hidden data-anx-in="${f.k}"></div></div>`;
    if (f.type === "links") { const L = Array.isArray(v[f.k]) ? v[f.k] : (v[f.k] = []); return `<div class="f"><label>${f.label}</label><div class="lks">${L.map((x, i) => `<div class="lk"><input data-lk="${i}" data-lf="rotulo" type="text" placeholder="Nome (ex.: Site)" value="${esc(x.rotulo || "")}" autocomplete="off"><input data-lk="${i}" data-lf="url" type="text" inputmode="url" placeholder="https://…" value="${esc(x.url || "")}" autocomplete="off"><button type="button" class="lkx" data-lkdel="${i}" aria-label="Remover link">×</button></div>`).join("")}</div><button type="button" class="btn ghost" data-lkadd="${f.k}">+ Adicionar link</button></div>`; }
    if (f.type === "check") return `<div class="f chk"><input type="checkbox" id="f-${f.k}" data-k="${f.k}" ${f.redraw ? "data-redraw" : ""} ${val ? "checked" : ""}><label for="f-${f.k}">${f.label}</label></div>`;
    if (f.type === "select") { const o = opts(f); if (!o.some(([k]) => k === val)) v[f.k] = o[0]?.[0] ?? ""; return `<div class="f"><label for="f-${f.k}">${f.label}</label><select id="f-${f.k}" data-k="${f.k}" ${f.redraw ? "data-redraw" : ""}>${o.map(([k, n]) => `<option value="${esc(k)}" ${v[f.k] === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></div>`; }
    const t = f.type === "money" ? 'type="text" inputmode="decimal" placeholder="0,00"' : f.type === "number" ? 'type="number" inputmode="numeric"' : `type="${f.type || "text"}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ""}${f.inputmode ? ` inputmode="${f.inputmode}"` : ""}`;
    const dl = f.list ? opts({ options: f.list }) : null;
    return `<div class="f"><label for="f-${f.k}">${f.label}</label><input id="f-${f.k}" data-k="${f.k}" ${t} value="${esc(val)}" autocomplete="off" ${dl ? `list="dl-${f.k}"` : ""}>${dl ? `<datalist id="dl-${f.k}">${dl.map(x => `<option value="${esc(x)}">`).join("")}</datalist>` : ""}</div>`;
  }).join("");
  let conf = false, salvando = false;
  const paint = () => {
    box.innerHTML = `<div class="ov"><form class="modal"><h2>${title}</h2><div id="fb">${body()}</div><div class="acts">
      ${onDelete ? `<button type="button" class="btn danger" data-x="del">${delLabel}</button>` : ""}${extra ? `<button type="button" class="btn danger" data-x="extra">${extra.label}</button>` : ""}
      <span class="sp"></span><button type="button" class="btn ghost" data-x="close">Cancelar</button><button class="btn">Salvar</button></div></form></div>`;
    const form = $("form", box);
    form.oninput = e => { if (e.target.dataset.lk != null) { const fk = fields.find(f => f.type === "links").k; v[fk][+e.target.dataset.lk][e.target.dataset.lf] = e.target.value; return; } const k = e.target.dataset.k; if (!k) return; v[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; if (e.target.hasAttribute("data-redraw")) $("#fb", box).innerHTML = body(); };
    form.onclick = async e => {
      const ft = e.target.closest("[data-foto],[data-foto-del],[data-nota-ver]"); if (ft) { if (ft.dataset.foto) return $("[data-foto-in]", box).click(); if (ft.dataset.fotoDel) { v.nota = ""; $("#fb", box).innerHTML = body(); return; } return verNotaImg(v.nota); }
      const ax = e.target.closest("[data-anx],[data-anx-del],[data-anx-ver]"); if (ax) { if (ax.dataset.anxVer) return abrirAnexo(v[ax.dataset.anxVer]); if (ax.dataset.anxDel) { v[ax.dataset.anxDel] = ""; $("#fb", box).innerHTML = body(); return; } return $(`[data-anx-in="${ax.dataset.anx}"]`, box).click(); }
      const lb = e.target.closest("[data-lkadd],[data-lkdel]"); if (lb) { const fk = fields.find(f => f.type === "links").k; if (lb.dataset.lkadd) v[fk].push({ rotulo: "", url: "" }); else v[fk].splice(+lb.dataset.lkdel, 1); $("#fb", box).innerHTML = body(); const ins = [...box.querySelectorAll(".lk input")]; if (lb.dataset.lkadd && ins.length) ins[ins.length - 2].focus(); return; }
      const t = e.target.closest("[data-seg],[data-x],[data-emo]"); if (!t) { if (e.target.classList.contains("ov")) close(); return; }
      if (t.dataset.emo) return abrirEmojis(e2 => { v[t.dataset.emo] = e2; $("#fb", box).innerHTML = body(); });
      if (t.dataset.seg) { v[t.dataset.seg] = t.dataset.v; $("#fb", box).innerHTML = body(); return; }
      if (t.dataset.x === "close") return close();
      if (t.dataset.x === "del" && askDel) return askDel();
      if (!conf || conf !== t.dataset.x) { conf = t.dataset.x; t.textContent = "Confirmar exclusão"; return; }
      await (t.dataset.x === "del" ? onDelete() : extra.fn()); close();
    };
    form.onchange = async e => { if (e.target.matches("[data-anx-in]")) { const f = e.target.files[0]; if (!f) return; try { toast("Processando o anexo…"); v[e.target.dataset.anxIn] = await lerAnexo(f); $("#fb", box).innerHTML = body(); toast("Anexo pronto. Toque em Salvar."); } catch (er) { toast(er.message); e.target.value = ""; } return; } if (!e.target.matches("[data-foto-in]") || !e.target.files[0]) return; try { toast("Processando a foto…"); v.nota = await fotoNota(e.target.files[0]); $("#fb", box).innerHTML = body(); toast("Nota anexada. Toque em Salvar."); } catch (er) { toast(er.message); } };
    // trava contra toque duplo: sem internet a gravação só confirma depois, e um segundo toque duplicaria o lançamento
    form.onsubmit = async e => { e.preventDefault(); if (salvando) return; salvando = true; const bt = $("button:not([type])", form); bt.disabled = true;
      try { if (await onSave(v) !== false) close(); } catch (err) { toast("Não foi possível salvar: " + (err.code || err.message)); } finally { salvando = false; if (bt.isConnected) bt.disabled = false; } };
    $(".ov", box).onclick = e => { if (e.target.classList.contains("ov")) close(); };
  };
  const close = () => { box.innerHTML = ""; };
  paint();
}
const optContas = () => contasOrd().map(c => [c.id, c.nome]);
const optCats = t => S.data.categorias.filter(c => c.tipo === t).sort((a, b) => a.nome.localeCompare(b.nome)).map(c => [c.id, `${c.icone} ${c.nome}`]);

// Confere os campos de um lançamento e devolve o registro pronto (ou o texto do erro)
function montarLanc(v, o = {}) {
  const valor = parseMoney(v.valor); if (o.estornoDe ? valor === 0 : valor <= 0) return "Informe um valor maior que zero."; // crédito de estorno (valor negativo) pode ser editado
  if (!v.data) return "Informe a data.";
  const tq = Number(by("veiculos", v.veiculoId)?.tanque) || 0; if (v.tipo === "despesa" && v.veiculoId && tq && parseMoney(v.litros) > tq + 0.005) return `Os litros (${parseMoney(v.litros)} L) passam da capacidade do tanque (${String(tq).replace(".", ",")} L).`;
  const noCartao = v.tipo === "despesa" && v.origem.startsWith("k:"), id = v.origem.slice(2);
  if (v.tipo === "transferencia" && v.destino === id) return "Escolha contas diferentes.";
  return { nota: v.tipo === "despesa" ? v.nota || "" : "", tipo: v.tipo, descricao: v.descricao.trim() || (v.tipo === "transferencia" ? "Transferência" : cat(v.categoriaId).nome), valor, data: v.data,
    categoriaId: v.tipo === "transferencia" || o.reembolso ? "" : v.categoriaId || "", subgrupo: v.tipo === "transferencia" || o.reembolso ? "" : (v.subgrupo || "").trim(), contaId: noCartao ? "" : id, cartaoId: noCartao ? id : "", contaDestinoId: v.tipo === "transferencia" ? v.destino : "", veiculoId: v.tipo === "despesa" && !o.emprestimo ? v.veiculoId || "" : "", km: v.tipo === "despesa" && !o.emprestimo && v.veiculoId && Number(v.km) > 0 ? Math.round(Number(v.km)) : "", litros: v.tipo === "despesa" && !o.emprestimo && v.veiculoId && parseMoney(v.litros) > 0 ? r2(parseMoney(v.litros)) : "", ...(v.tipo === "despesa" && !o.emprestimo && v.veiculoId && parseMoney(v.litros) > 0 ? { cheio: v.cheio !== false } : {}), pessoaId: v.tipo === "despesa" ? v.pessoaId || "" : o.reembolso ? o.pessoaId : "", efetivada: noCartao ? true : !!v.efetivada };
}
// Registros de um lançamento novo: um só, 12 meses (fixa) ou as parcelas que faltam
function novosLanc(v, b) {
  const rep = v.tipo === "transferencia" ? "variavel" : v.repetir, g = uid();
  if (rep === "variavel") return [{ ...b, recorrencia: "variavel" }];
  const pago = i => b.cartaoId ? true : i === 0 && b.efetivada;
  if (rep === "fixa") return Array.from({ length: 12 }, (_, i) => ({ ...b, recorrencia: rep, grupoId: g, data: addMesData(v.data, i), efetivada: pago(i) }));
  // Parcelada: lança da parcela informada até a última, uma por mês a partir da data escolhida
  const n = Math.max(2, Math.min(120, Math.floor(Number(v.parcelas) || 2))), a = Math.max(1, Math.min(n, Math.floor(Number(v.parcelaAtual) || 1))), porParcela = v.valorTipo === "parcela", cada = porParcela ? b.valor : r2(b.valor / n);
  return Array.from({ length: n - a + 1 }, (_, i) => ({ ...b, recorrencia: rep, grupoId: g, data: addMesData(v.data, i), efetivada: pago(i),
    valor: !porParcela && a + i === n ? r2(b.valor - cada * (n - 1)) : cada, parcela: a + i, parcelas: n }));
}
function toastDesfazer(msg, desfazer) {
  document.querySelectorAll(".toast").forEach(x => x.remove());
  const t = document.createElement("div"), b = document.createElement("button"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg; b.type = "button"; b.textContent = "Desfazer";
  b.onclick = () => { t.remove(); desfazer(); }; t.append(b); document.body.append(t); setTimeout(() => t.remove(), 6000);
}
// Lançamento novo: tela rápida (lancar.js). A tela fecha na hora; sem internet, o Firestore guarda e envia depois.
function lancarNovo(pre) {
  if (!S.data.contas.length) return toast("Cadastre uma conta primeiro.");
  abrirLancar({
    D: S.data, box: $("#modal"), esc, brl, moneyIn, parseMoney, hoje, toast, contasOrd, fotoNota, verNota: verNotaImg, icoVeic: x => VEIC_ICO[x.tipo] || "🚗",
    // km/L que este abastecimento vai marcar (0 se não der para calcular: faltam dois tanques cheios)
    consumo: v => { if (!v.cheio) return 0; const n = { data: v.data, km: Number(v.km), litros: parseMoney(v.litros), cheio: true }, u = consumoVeic([...S.data.lancamentos.filter(l => l.tipo === "despesa" && l.veiculoId === v.veiculoId), n]).ultimo; return u?.ehUltimo && u.data === n.data ? u.kmL : 0; },
    subs: id => subsMais(id, [...new Set(S.data.lancamentos.filter(l => l.subgrupo && l.categoriaId === id).map(l => l.subgrupo))]),
    salvar: (v, reabrir) => {
      const b = montarLanc(v); if (typeof b === "string") return b;
      const ls = novosLanc(v, b), id = uid(), g = ls[0].grupoId, so = ls.length === 1 && !g;
      Promise.resolve(so ? store.set("lancamentos", id, ls[0]) : store.addMany("lancamentos", ls)).catch(e => { document.querySelectorAll(".toast").forEach(x => x.remove()); toast(`Não foi possível salvar “${b.descricao}”: ${e.code || e.message}`); reabrir(); });
      toastDesfazer(`${b.descricao} · ${brl(ls[0].valor)}${ls.length > 1 ? ` · ${ls.length} meses` : ""}`, () => { Promise.resolve(store.del("lancamentos", so ? [id] : S.data.lancamentos.filter(l => l.grupoId === g).map(l => l.id))).then(() => toast("Lançamento desfeito.")).catch(e => toast("Não foi possível desfazer: " + (e.code || e.message))); });
      return true;
    }
  }, pre);
}
function formLanc(orig, cartaoId, pessoaId, dataPre, veiculoId) {
  if (!orig) return lancarNovo({ origem: cartaoId ? "k:" + cartaoId : "", pessoaId, veiculoId, data: dataPre || (ymOf(hoje()) === S.mes ? "" : `${S.mes}-01`) });
  const o = orig;
  const irmas = o.tipo === "despesa" && o.parcelas > 1 && o.parcela ? S.data.lancamentos.filter(l => l.id !== o.id && l.parcelas === o.parcelas && l.parcela && ((o.grupoId && l.grupoId === o.grupoId) || chaveSerie(l) === chaveSerie(o))) : [];
  const values = { propagar: true, tipo: o.tipo, descricao: o.descricao, valor: moneyIn(o.valor), data: o.data, categoriaId: o.categoriaId, origem: o.cartaoId ? "k:" + o.cartaoId : "c:" + o.contaId, pessoaId: o.pessoaId || "", veiculoId: o.veiculoId || "", nota: o.nota || "", km: o.km || "", litros: o.litros ? moneyIn(o.litros) : "", cheio: o.cheio !== false, subgrupo: o.subgrupo || "", destino: o.contaDestinoId, efetivada: o.efetivada, parcelaEd: o.parcela || "", parcelasEd: o.parcelas || "" };
  openForm({
    title: "Editar lançamento", values,
    fields: [
      { k: "descricao", label: "Descrição" }, { k: "valor", label: "Valor (R$)", type: "money" }, { k: "data", label: "Data", type: "date" },
      { k: "categoriaId", label: "Categoria (grupo)", type: "select", redraw: true, options: v => optCats(v.tipo), when: v => v.tipo !== "transferencia" && !o.reembolso },
      { k: "subgrupo", label: "Subgrupo (opcional — ex.: Gasolina, Farmácia)", list: v => subsMais(v.categoriaId, [...new Set(S.data.lancamentos.filter(l => l.subgrupo && l.categoriaId === v.categoriaId).map(l => l.subgrupo))].sort((a, b) => a.localeCompare(b))), when: v => v.tipo !== "transferencia" && !o.reembolso },
      { k: "origem", label: "Pagar com", type: "select", redraw: true, options: () => [...optContas().map(([k, n]) => ["c:" + k, n]), ...S.data.cartoes.map(c => ["k:" + c.id, "💳 " + c.nome])], when: v => v.tipo === "despesa" },
      { k: "pessoaId", label: "Gasto de quem (pessoa ou empresa)", type: "select", options: () => [["", "Eu"], ...[...S.data.pessoas].sort((a, b) => (grupoDe(a) === "empresas") - (grupoDe(b) === "empresas") || a.nome.localeCompare(b.nome)).map(p => [p.id, (grupoDe(p) === "empresas" ? "🏢 " : "") + p.nome])], when: v => v.tipo === "despesa" && S.data.pessoas.length > 0 },
      { k: "veiculoId", label: "Veículo (opcional — combustível, manutenção…)", type: "select", redraw: true, options: () => [["", "— nenhum —"], ...[...S.data.veiculos].sort((a, b) => a.nome.localeCompare(b.nome)).map(x => [x.id, (VEIC_ICO[x.tipo] || "🚗") + " " + x.nome])], when: v => v.tipo === "despesa" && !o.emprestimo && S.data.veiculos.length > 0 },
      { k: "km", label: "Quilometragem atual do veículo (km — opcional)", type: "number", when: v => v.tipo === "despesa" && !o.emprestimo && !!v.veiculoId && S.data.veiculos.length > 0 },
      { k: "litros", label: "Litros abastecidos (opcional — para calcular o consumo)", type: "money", when: v => v.tipo === "despesa" && !o.emprestimo && !!v.veiculoId && S.data.veiculos.length > 0 },
      { k: "cheio", label: "Completei o tanque neste abastecimento (desmarque se foi parcial)", type: "check", redraw: false, when: v => v.tipo === "despesa" && !o.emprestimo && !!v.veiculoId && S.data.veiculos.length > 0 },
      { k: "origem", label: "Conta", type: "select", options: () => optContas().map(([k, n]) => ["c:" + k, n]), when: v => v.tipo === "receita" },
      { k: "origem", label: "Conta de origem", type: "select", options: () => optContas().map(([k, n]) => ["c:" + k, n]), when: v => v.tipo === "transferencia" },
      { k: "destino", label: "Conta de destino", type: "select", options: optContas, when: v => v.tipo === "transferencia" },
      { k: "nota", label: "Nota fiscal (foto)", type: "foto", when: v => v.tipo === "despesa" && !o.emprestimo },
      { k: "efetivada", label: "Já foi paga / recebida", type: "check", when: v => !(v.tipo === "despesa" && v.origem?.startsWith("k:")) },
      { k: "propagar", label: `Aplicar a data, o cartão/conta, a categoria e o nome também às outras ${irmas.length} parcelas desta compra`, type: "check", when: () => irmas.length > 0 },
      { k: "parcelaEd", label: "Parcela nº (deixe vazio se não é parcelado)", type: "number", when: v => v.tipo === "despesa" && !o.emprestimo },
      { k: "parcelasEd", label: "De quantas parcelas", type: "number", when: v => v.tipo === "despesa" && !o.emprestimo }
    ],
    onSave: async v => {
      const b = montarLanc(v, o); if (typeof b === "string") { toast(b); return false; }
      const d = { ...o, ...b };
      if (v.tipo === "despesa" && !o.emprestimo) { const pt = Math.floor(Number(v.parcelasEd) || 0), pa = Math.floor(Number(v.parcelaEd) || 0);
        if (pt > 1 && pa >= 1 && pa <= pt) Object.assign(d, { parcela: pa, parcelas: pt, recorrencia: "parcelada" });
        else if (String(v.parcelaEd ?? "").trim() === "" && String(v.parcelasEd ?? "").trim() === "") { delete d.parcela; delete d.parcelas; if (d.recorrencia === "parcelada") d.recorrencia = "variavel"; }
        else { toast("Confira a parcela: o número precisa estar entre 1 e o total."); return false; } }
      await store.set("lancamentos", o.id, d);
      if (v.propagar && irmas.length && d.parcela) for (const x of irmas) { const n = { ...x, data: addMesData(d.data, x.parcela - d.parcela), cartaoId: d.cartaoId, contaId: d.contaId, categoriaId: d.categoriaId, subgrupo: d.subgrupo, descricao: d.descricao === o.descricao ? x.descricao : d.descricao.replace(/\s*(parc(ela)?\.?\s*)?\d{1,2}\s*(\/|de)\s*\d{1,2}/i, "").trim() || x.descricao };
        if (d.valor !== o.valor && Math.abs(x.valor - o.valor) < 0.005) n.valor = d.valor; delete n.faturaRef; await store.set("lancamentos", x.id, n); }
      if (v.propagar && irmas.length) toast(`Compra ajustada: ${irmas.length + 1} parcelas atualizadas.`);
    },
    onDelete: () => store.del("lancamentos", o.id),
    askDel: irmas.length ? () => { const n = irmas.length + 1, prox = irmas.filter(x => x.parcela > o.parcela).length + 1;
      $("#modal2").innerHTML = `<div class="ov" data-act="fechar2"><div class="modal" style="max-width:440px"><h2>Excluir compra parcelada</h2><p class="mut">“${esc(o.descricao)}” tem ${n} parcelas (esta é a ${o.parcela}/${o.parcelas}). O que excluir?</p>
        <div style="display:flex;flex-direction:column;gap:8px"><button class="btn danger" data-act="delParc" data-m="todas" data-id="${o.id}">Todas as ${n} parcelas da compra</button>${prox > 1 && prox < n ? `<button class="btn danger" data-act="delParc" data-m="proximas" data-id="${o.id}">Esta e as próximas (${prox})</button>` : ""}<button class="btn ghost" data-act="delParc" data-m="uma" data-id="${o.id}">Só esta parcela</button><button class="btn ghost" data-act="fechar2" data-force="1">Cancelar</button></div></div></div>`; } : null,
    extra: o.grupoId && !irmas.length ? { label: "Excluir este e os próximos", fn: () => store.del("lancamentos", S.data.lancamentos.filter(l => l.grupoId === o.grupoId && l.data >= o.data).map(l => l.id)) } : null
  });
}
const crud = (col, title, fields, defaults, prep, podeExcluir, depois) => id => {
  const o = by(col, id);
  openForm({ title: (o ? "Editar " : "Nov" + title[0] + " ") + title.slice(1), fields, values: o ? prep.in(o) : defaults(),
    onSave: async v => { const d = prep.out(v); if (!d) return false; o ? await store.set(col, o.id, { ...o, ...d }) : await store.add(col, d); if (o && depois) await depois(o, d); },
    onDelete: o ? async () => { const motivo = podeExcluir?.(o); if (motivo) return toast(motivo); await store.del(col, o.id); } : null });
};
const formConta = crud("contas", "aconta", [{ k: "nome", label: "Nome da conta" }, { k: "saldoInicial", label: "Saldo inicial (R$)", type: "money" }, { k: "cor", label: "Cor", type: "color" }],
  () => ({ nome: "", saldoInicial: "", cor: "#3b7ddd" }),
  { in: o => ({ ...o, saldoInicial: (o.saldoInicial < 0 ? "-" : "") + moneyIn(Math.abs(o.saldoInicial || 0)) }), out: v => v.nome.trim() ? { nome: v.nome.trim(), saldoInicial: parseMoney(v.saldoInicial), cor: v.cor } : (toast("Informe o nome."), null) },
  o => S.data.lancamentos.some(l => l.contaId === o.id || l.contaDestinoId === o.id) ? "Esta conta tem lançamentos. Exclua-os antes." : S.data.cartoes.some(c => c.contaId === o.id) ? "Esta conta está ligada a um cartão." : "");
const formCartao = crud("cartoes", "ocartão", [{ k: "nome", label: "Nome do cartão" }, { k: "bandeira", label: "Bandeira" }, { k: "limite", label: "Limite (R$)", type: "money" }, { k: "fechamento", label: "Dia de fechamento da fatura", type: "number" }, { k: "vencimento", label: "Dia de vencimento (se for menor que o fechamento, vence no mês seguinte)", type: "number" }, { k: "contaId", label: "Conta de pagamento", type: "select", options: optContas }, { k: "cor", label: "Cor", type: "color" }],
  () => ({ nome: "", bandeira: "", limite: "", fechamento: 10, vencimento: 17, cor: "#7e22ce" }),
  { in: o => ({ ...o, limite: moneyIn(o.limite) }), out: v => { const dia = x => Math.max(1, Math.min(31, Math.floor(Number(x) || 1))); return v.nome.trim() ? { nome: v.nome.trim(), bandeira: (v.bandeira || "").trim(), limite: parseMoney(v.limite), fechamento: dia(v.fechamento), vencimento: dia(v.vencimento), contaId: v.contaId || "", cor: v.cor } : (toast("Informe o nome."), null); } },
  o => S.data.lancamentos.some(l => l.cartaoId === o.id) ? "Este cartão tem despesas. Exclua-as antes." : "");
const formCat = crud("categorias", "acategoria", [{ k: "tipo", type: "seg", options: [["despesa", "Despesa"], ["receita", "Receita"]] }, { k: "nome", label: "Nome" }, { k: "icone", label: "Ícone", type: "emoji" }, { k: "cor", label: "Cor", type: "color" }],
  () => ({ tipo: tipoNovo, nome: "", icone: "📦", cor: "#4a9be0" }),
  { in: o => o, out: v => v.nome.trim() ? { tipo: v.tipo, nome: v.nome.trim(), icone: v.icone, cor: v.cor } : (toast("Informe o nome."), null) },
  o => S.data.lancamentos.some(l => l.categoriaId === o.id) ? "Esta categoria tem lançamentos." : S.data.orcamentos.some(x => x.categoriaId === o.id) ? "Esta categoria tem orçamento." : "");
const formPessoa = crud("pessoas", "apessoa", [{ k: "nome", label: "Nome" }, { k: "grupo", label: "Grupo", type: "select", options: GRUPOS }, { k: "cor", label: "Cor", type: "color" }],
  () => ({ nome: "", grupo: grupoNovo, cor: grupoNovo === "empresas" ? "#5b6ee0" : "#e0564a" }), { in: o => ({ ...o, grupo: grupoDe(o) }), out: v => v.nome.trim() ? { nome: v.nome.trim(), grupo: v.grupo || "familia", cor: v.cor } : (toast("Informe o nome."), null) },
  o => S.data.lancamentos.some(l => l.pessoaId === o.id) ? "Esta pessoa tem despesas. Troque ou exclua as despesas antes." : "");
function abrirVeiculo(id, tab = "todas") {
  const x = by("veiculos", id); if (!x) return; S.vTab = tab;
  const todas = S.data.lancamentos.filter(l => l.tipo === "despesa" && l.veiculoId === x.id).sort((a, b) => b.data.localeCompare(a.data) || (b.km || 0) - (a.km || 0)), ano = S.mes.slice(0, 4);
  const abas = [["plano", "📋 Plano do manual"], ["todas", "Todas"], ["comb", "⛽ Combustível"], ["manut", "🔧 Manutenção"], ["pneu", "🛞 Pneus"], ["outros", "Outros"]], cont = k => k === "plano" ? [] : k === "todas" ? todas : todas.filter(l => tipoVeic(l) === k);
  if (tab === "plano") return abrirPlano(x, todas, abas);
  const ls = cont(tab), kmDe = l => Number(l.km) > 0 ? Number(l.km).toLocaleString("pt-BR") + " km" : "";
  const box = (t, v) => `<div><small>${t}</small>${v}</div>`;
  let st = "";
  if (tab === "comb") { const ab = ls.filter(l => Number(l.litros) > 0), lt = ab.reduce((a, l) => a + Number(l.litros), 0), gl = ab.reduce((a, l) => a + l.valor, 0);
    const o = [...ab].sort((a, b) => a.data.localeCompare(b.data) || a.km - b.km).filter(l => Number(l.km) > 0), ch = o.map((l, i) => l.cheio === false ? -1 : i).filter(i => i >= 0), i0 = ch[0], i1 = ch[ch.length - 1], conj = ch.length > 1 ? o.slice(i0 + 1, i1 + 1) : [], rod = conj.length ? o[i1].km - o[i0].km : 0, lc = conj.reduce((a, l) => a + Number(l.litros), 0);
    st = `<div class="tri" style="font-size:14px;margin-bottom:6px">${box("No mês", brl(total(ls.filter(l => mesComp(l) === S.mes))))}${box("Litros no total", lt ? lt.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " L" : "—")}${box("Preço médio/L", lt ? brl(gl / lt) : "—")}</div>
    <div class="sum" style="justify-content:flex-start;gap:6px 14px;margin:0 0 8px"><span>${ab.length} ${ab.length === 1 ? "abastecimento" : "abastecimentos"}</span>${rod > 0 && lc > 0 ? `<span>⛽ Consumo geral <b>${fmtKmL(rod / lc)}</b> <small class="mut">média de todos</small></span>${(() => { const u = consumoVeic(ab).ultimo; return u ? `<span>Último abastecimento <b>${fmtKmL(u.kmL)}</b> <small class="mut">${dataBR(u.data).slice(0, 5)} · ${u.km.toLocaleString("pt-BR")} km com ${u.lt.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} L${u.ehUltimo ? "" : " · último tanque cheio"}</small></span>` : ""; })()}` : '<span class="mut">Consumo aparece com 2 abastecimentos de tanque cheio e km informado.</span>'}</div>`; }
  else if (tab === "manut" || tab === "pneu") { const u = ls[0];
    st = `<div class="tri" style="font-size:14px;margin-bottom:8px">${box("No ano", brl(total(ls.filter(l => mesComp(l).slice(0, 4) === ano))))}${box("Total", brl(total(ls)))}${box(tab === "pneu" ? "Última troca/serviço" : "Último serviço", u ? dataBR(u.data).slice(0, 5) + (kmDe(u) ? " · " + kmDe(u) : "") : "—")}</div>`; }
  else st = `<div class="tri" style="font-size:14px;margin-bottom:8px">${box("No mês", brl(total(ls.filter(l => mesComp(l) === S.mes))))}${box("No ano", brl(total(ls.filter(l => mesComp(l).slice(0, 4) === ano))))}${box("Total", brl(total(ls)))}</div>`;
  $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:560px"><h2>${VEIC_ICO[x.tipo] || "🚗"} ${esc(x.nome)}</h2>
    <div class="vtabs">${abas.map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-act="vTab" data-id="${x.id}" data-tab="${k}">${n}${cont(k).length ? ` <small>${cont(k).length}</small>` : ""}</button>`).join("")}</div>
    ${st}<div class="acts" style="margin:0 0 6px"><button class="btn" data-act="novo" data-veiculo="${x.id}">+ Despesa</button><button class="btn" data-act="abastecer" data-veiculo="${x.id}">⛽ Abastecer</button></div>
    ${ls.map(l => `<div class="row" data-act="editL" data-id="${l.id}">${av(cat(l.categoriaId).icone, cat(l.categoriaId).cor)}<div class="tx"><div>${esc(l.descricao)}</div><small>${dataBR(l.data)} · ${esc(l.subgrupo || cat(l.categoriaId).nome)}${kmDe(l) ? " · " + kmDe(l) : ""}${Number(l.litros) > 0 ? " · " + String(l.litros).replace(".", ",") + " L" : ""}</small></div>${l.nota ? `<button class="link" data-act="verNota" data-id="${l.id}" title="Ver nota fiscal">📎</button>` : ""}<b class="neg">${brl(l.valor)}</b></div>`).join("") || '<div class="empty">Nenhuma despesa nesta aba.</div>'}
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`;
}
// Plano de manutenção do manual (manutencao.js, mesmo arquivo do Jarvis). Fica em config/manutencao: { [veiculoId]: {...} }
function abrirPlano(x, todas, abas) {
  $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:640px"><h2>${VEIC_ICO[x.tipo] || "🚗"} ${esc(x.nome)}</h2>
    <div class="vtabs">${abas.map(([k, n]) => `<button class="${k === "plano" ? "on" : ""}" data-act="vTab" data-id="${x.id}" data-tab="${k}">${n}${k !== "plano" && (k === "todas" ? todas : todas.filter(l => tipoVeic(l) === k)).length ? ` <small>${(k === "todas" ? todas : todas.filter(l => tipoVeic(l) === k)).length}</small>` : ""}</button>`).join("")}</div>
    <div id="mtRaiz"><div class="empty">Carregando o plano…</div></div>
    <div class="acts"><button class="btn" data-act="abastecer" data-veiculo="${x.id}">⛽ Abastecer</button><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`;
  import("./manutencao.js").then(M => {
    const raiz = $("#mtRaiz"); if (!raiz) return;
    const docM = () => { const d = { ...(S.data.config.find(c => c.id === "manutencao") || {}) }; delete d.id; return d; };
    const ctx = { veiculo: x, cfg: docM()[x.id] || {}, despesas: todas.map(l => ({ data: l.data, km: Number(l.km) || 0, valor: l.valor, texto: [l.descricao, l.subgrupo, cat(l.categoriaId).nome].filter(Boolean).join(" ") })) };
    const desenhar = c => { const r = $("#mtRaiz"); if (r) r.innerHTML = M.tela(c); };
    desenhar(ctx);
    M.ligar(raiz, ctx, async cfg => { try { await store.set("config", "manutencao", { ...docM(), [x.id]: carimboPlano(docM()[x.id], cfg) }); return true; } catch (e) { toast("Não salvou: " + (e.code || e.message)); return false; } }, desenhar);
  }).catch(() => { const r = $("#mtRaiz"); if (r) r.innerHTML = '<div class="empty">Não deu para abrir o plano agora.</div>'; });
}
const VEIC_ICO = { carro: "🚗", moto: "🏍️", utilitario: "🚐", caminhao: "🚚", outro: "🚙" };
const formVeiculo = crud("veiculos", "oveículo", [{ k: "nome", label: "Nome (ex.: Nissan March, Kombi, Palio)" }, { k: "tipo", label: "Tipo", type: "select", options: [["carro", "🚗 Carro"], ["moto", "🏍️ Moto"], ["utilitario", "🚐 Utilitário / Kombi"], ["caminhao", "🚚 Caminhão"], ["outro", "🚙 Outro"]] },
  { k: "dono", label: "De quem é o veículo (opcional — ex.: Suco Verde)", type: "select", options: () => [["", "Eu"], ...S.data.pessoas.map(p => [p.id, p.nome])] }, { k: "tanque", label: "Capacidade do tanque (litros — opcional)", type: "money" }, { k: "placa", label: "Placa (opcional)" }, { k: "cor", label: "Cor", type: "color" }],
  () => ({ nome: "", tipo: "carro", dono: "", tanque: "", placa: "", cor: "#3b7ddd" }), { in: o => ({ dono: "", placa: "", ...o, tanque: o.tanque ? moneyIn(o.tanque) : "" }), out: v => v.nome.trim() ? { nome: v.nome.trim(), tipo: v.tipo || "carro", dono: v.dono || "", placa: (v.placa || "").trim().toUpperCase(), tanque: parseMoney(v.tanque) > 0 ? r2(parseMoney(v.tanque)) : "", cor: v.cor } : (toast("Informe o nome."), null) },
  o => S.data.lancamentos.some(l => l.veiculoId === o.id) ? "Este veículo tem despesas. Troque o veículo ou exclua as despesas antes." : "");
const formFixa = crud("fixas", "aconta mensal", [{ k: "nome", label: "Nome (ex.: Água, Luz)" }, { k: "dia", label: "Dia em que costuma vencer", type: "number" }, { k: "categoriaId", label: "Grupo (categoria)", type: "select", redraw: true, options: () => optCats("despesa") },
  { k: "subgrupo", label: "Subgrupo (opcional — ex.: Energia, Internet)", list: v => subsMais(v.categoriaId, [...new Set([...S.data.fixas, ...S.data.lancamentos].filter(x => x.subgrupo && x.categoriaId === v.categoriaId).map(x => x.subgrupo))].sort((a, b) => a.localeCompare(b))) },
  { k: "origem", label: "Costuma pagar com", type: "select", options: () => [...optContas().map(([k, n]) => ["c:" + k, n]), ...S.data.cartoes.map(c => ["k:" + c.id, "💳 " + c.nome])] }],
  () => ({ nome: "", dia: 10, ...(fixTab() === 1 ? { categoriaId: S.data.categorias.find(c => nrm(c.nome) === "eletronicos e tecnologia")?.id || "", subgrupo: "Assinaturas digitais" } : {}) }), { in: o => ({ ...o, origem: o.cartaoId ? "k:" + o.cartaoId : "c:" + (o.contaId || contasOrd()[0]?.id) }), out: v => v.nome.trim() ? { nome: v.nome.trim(), dia: Math.max(1, Math.min(31, Math.floor(Number(v.dia) || 10))), categoriaId: v.categoriaId || "", subgrupo: (v.subgrupo || "").trim(), contaId: (v.origem || "").startsWith("c:") ? v.origem.slice(2) : "", cartaoId: (v.origem || "").startsWith("k:") ? v.origem.slice(2) : "" } : (toast("Informe o nome."), null) },
  null, (o, d) => Promise.all(S.data.lancamentos.filter(l => l.fixaId === o.id && ((l.categoriaId || "") !== d.categoriaId || (l.subgrupo || "") !== d.subgrupo)).map(l => store.set("lancamentos", l.id, { ...l, categoriaId: d.categoriaId, subgrupo: d.subgrupo }))));
function formLancarFixa(id) {
  const f = by("fixas", id); if (!f) return; if (!S.data.contas.length) return toast("Cadastre uma conta primeiro.");
  const l = lancFixa(f), mes = `${MESES[Number(S.mes.slice(5)) - 1]} ${S.mes.slice(0, 4)}`, venc0 = l?.vencimento || dataNoMes(S.mes, f.dia || 10);
  const cand = () => S.data.lancamentos.filter(x => x.tipo === "despesa" && x.cartaoId && !x.fixaId && !x.emprestimo && Math.abs(diasEntre(x.data, venc0)) <= 45).sort((a, b) => Math.abs(diasEntre(a.data, venc0)) - Math.abs(diasEntre(b.data, venc0)) || a.descricao.localeCompare(b.descricao));
  const valorDe = o => o.slice(0, 2) === "k:" ? "k" : "c";
  openForm({ title: `${esc(f.nome)} — ${mes}`,
    values: { categoriaId: l?.categoriaId ?? f.categoriaId ?? "", subgrupo: l ? l.subgrupo || "" : f.subgrupo || "", todos: true, valor: l ? moneyIn(l.valor) : "", vencimento: venc0, paga: !!l?.efetivada && !l?.cartaoId, dataPag: l?.efetivada ? l.data : hoje(),
      origem: l?.cartaoId ? "k:" + l.cartaoId : l?.contaId ? "c:" + l.contaId : f.cartaoId ? "k:" + f.cartaoId : "c:" + (f.contaId || contasOrd()[0].id), vinculo: "" },
    fields: [{ k: "origem", label: "Pagar com", type: "select", redraw: true, options: () => [...optContas().map(([k, n]) => ["c:" + k, n]), ...S.data.cartoes.map(c => ["k:" + c.id, "💳 " + c.nome])] },
      { k: "vinculo", label: "Esta conta já está na fatura do cartão? Escolha a cobrança para vincular (não conta duas vezes)", type: "select", redraw: true, when: () => !l?.cartaoId && cand().length > 0, options: () => [["", "— não vincular; lançar uma nova —"], ...cand().map(x => [x.id, `${dataBR(x.data).slice(0, 5)} · ${x.descricao} · ${brl(x.valor)} · 💳 ${by("cartoes", x.cartaoId)?.nome || ""}`])] },
      { k: "valor", label: "Valor deste mês (R$)", type: "money", when: v => !v.vinculo }, { k: "vencimento", label: "Data de vencimento (ou da compra no cartão)", type: "date", when: v => !v.vinculo },
      { k: "paga", label: "Já paguei", type: "check", redraw: true, when: v => !v.vinculo && valorDe(v.origem) === "c" },
      { k: "dataPag", label: "Data do pagamento", type: "date", when: v => !v.vinculo && v.paga && valorDe(v.origem) === "c" },
      { k: "titulo", type: "titulo", label: "Grupo e subgrupo" }, { k: "categoriaId", label: "Grupo (categoria)", type: "select", redraw: true, options: () => optCats("despesa") },
      { k: "subgrupo", label: "Subgrupo (opcional)", list: v => subsMais(v.categoriaId, [...new Set([...S.data.fixas, ...S.data.lancamentos].filter(x => x.subgrupo && x.categoriaId === v.categoriaId).map(x => x.subgrupo))].sort((a, b) => a.localeCompare(b))) },
      { k: "todos", label: "Aplicar a esta conta mensal e a todos os meses já lançados", type: "check" }],
    onSave: async v => { const noCartao = valorDe(v.origem) === "k", vinc = v.vinculo ? by("lancamentos", v.vinculo) : null;
      const valor = vinc ? vinc.valor : parseMoney(v.valor); if (!vinc && (valor <= 0 || !v.vencimento)) { toast("Informe o valor e o vencimento."); return false; } if (!noCartao && v.paga && !v.dataPag) { toast("Informe a data do pagamento."); return false; }
      const sg = (v.subgrupo || "").trim(), base = { categoriaId: v.categoriaId || "", subgrupo: sg, recorrencia: "fixa", fixaId: f.id, mesRef: S.mes };
      let d;
      if (vinc) { d = { ...vinc, ...base, vencimento: vinc.vencimento || vinc.data }; await store.set("lancamentos", vinc.id, d); if (l && l.id !== vinc.id) await store.del("lancamentos", l.id); }
      else { d = { ...(l || {}), tipo: "despesa", descricao: f.nome, valor, vencimento: v.vencimento, data: noCartao ? v.vencimento : v.paga ? v.dataPag : v.vencimento, efetivada: noCartao ? true : !!v.paga, ...base, contaId: noCartao ? "" : v.origem.slice(2), cartaoId: noCartao ? v.origem.slice(2) : "", contaDestinoId: "", pessoaId: l?.pessoaId || "" };
        l ? await store.set("lancamentos", l.id, d) : await store.add("lancamentos", d); }
      if (v.todos && ((f.categoriaId || "") !== d.categoriaId || (f.subgrupo || "") !== d.subgrupo || S.data.lancamentos.some(x => x.fixaId === f.id && x.id !== l?.id && ((x.categoriaId || "") !== d.categoriaId || (x.subgrupo || "") !== d.subgrupo)))) {
        await store.set("fixas", f.id, { ...f, categoriaId: d.categoriaId, subgrupo: d.subgrupo });
        await Promise.all(S.data.lancamentos.filter(x => x.fixaId === f.id && x.id !== l?.id && x.id !== vinc?.id).map(x => store.set("lancamentos", x.id, { ...x, categoriaId: d.categoriaId, subgrupo: d.subgrupo }))); } },
    onDelete: l ? () => store.del("lancamentos", l.id) : null, delLabel: "Apagar lançamento do mês" });
}
const formMeuProj = crud("meusProjetos", "oprojeto", [{ k: "nome", label: "Nome do projeto" }, { k: "descricao", label: "Descrição (opcional)" }, { k: "cor", label: "Cor", type: "color" }, { k: "links", label: "Links", type: "links" }],
  () => ({ nome: "", descricao: "", cor: PALETA[S.data.meusProjetos.length % PALETA.length], links: [{ rotulo: "", url: "" }] }),
  { in: o => ({ ...o, links: (o.links || []).map(l => ({ ...l })) }),
    out: v => { if (!v.nome.trim()) return (toast("Informe o nome."), null); const ls = []; for (const l of v.links || []) { if (!(l.url || "").trim() && !(l.rotulo || "").trim()) continue; const u = urlOk(l.url); if (!u) return (toast("Link inválido: " + (l.rotulo || l.url || "sem endereço")), null); ls.push({ rotulo: (l.rotulo || "").trim(), url: u }); } return { nome: v.nome.trim(), descricao: (v.descricao || "").trim(), cor: v.cor, links: ls }; } });
const formProjeto = crud("projetos", "oprojeto", [{ k: "nome", label: "Nome do projeto / evento" }, { k: "cliente", label: "Cliente" }, { k: "data", label: "Data do evento", type: "date" }, { k: "valor", label: "Valor do contrato (R$)", type: "money" }, { k: "status", label: "Situação", type: "select", options: [["andamento", "Em andamento"], ["concluido", "Concluído"]] }, { k: "cor", label: "Cor", type: "color" }],
  () => ({ nome: "", cliente: "", data: S.dv === "dia" ? S.dvRef : "", valor: "", status: "andamento", cor: PALETA[S.data.projetos.length % PALETA.length] }),
  { in: o => ({ ...o, valor: moneyIn(o.valor) }), out: v => v.nome.trim() ? { nome: v.nome.trim(), cliente: (v.cliente || "").trim(), data: v.data || "", valor: parseMoney(v.valor), status: v.status || "andamento", cor: v.cor } : (toast("Informe o nome do projeto."), null) },
  o => S.data.movProjeto.some(x => x.projetoId === o.id) ? "Este projeto tem pagamentos ou gastos. Exclua-os antes." : "");
function formMov(tipo, id) {
  const o = by("movProjeto", id), t = o ? o.tipo : tipo, uniq = a => [...new Set(a.filter(Boolean))].sort((a1, b1) => a1.localeCompare(b1)), todos = S.data.movProjeto;
  openForm({ title: (o ? "Editar " : "Novo ") + (t === "gasto" ? "gasto do projeto" : "pagamento recebido"),
    values: o ? { ...o, valor: moneyIn(o.valor) } : { descricao: "", valor: "", data: hoje(), grupo: "", subgrupo: "" },
    fields: [{ k: "descricao", label: "Descrição" }, { k: "valor", label: "Valor (R$)", type: "money" }, { k: "data", label: "Data", type: "date" },
      { k: "grupo", label: "Grupo (ex.: Buffet, Decoração)", list: () => uniq([...GRUPOS_EV, ...todos.map(x => x.grupo)]), when: () => t === "gasto" },
      { k: "subgrupo", label: "Subgrupo (ex.: Carnes, Flores)", list: v => uniq(todos.filter(x => !v.grupo || x.grupo === v.grupo.trim()).map(x => x.subgrupo)), when: () => t === "gasto" }],
    onSave: async v => { const valor = parseMoney(v.valor); if (valor <= 0 || !v.data) { toast("Informe valor e data."); return false; }
      const d = { projetoId: o ? o.projetoId : S.proj, tipo: t, descricao: (v.descricao || "").trim() || (t === "gasto" ? (v.grupo || "Gasto") : "Pagamento"), valor, data: v.data, grupo: t === "gasto" ? (v.grupo || "").trim() : "", subgrupo: t === "gasto" ? (v.subgrupo || "").trim() : "" };
      o ? await store.set("movProjeto", o.id, d) : await store.add("movProjeto", d); },
    onDelete: o ? () => store.del("movProjeto", o.id) : null });
}
const formObj = crud("objetivos", "oobjetivo", [{ k: "nome", label: "Nome do objetivo" }, { k: "alvo", label: "Valor da meta (R$)", type: "money" }, { k: "guardado", label: "Quanto já tem guardado (R$)", type: "money" }, { k: "prazo", label: "Prazo (opcional)", type: "date" }, { k: "cor", label: "Cor", type: "color" }],
  () => ({ nome: "", alvo: "", guardado: "", prazo: "", cor: "#2f8f83" }), { in: o => ({ ...o, alvo: moneyIn(o.alvo), guardado: moneyIn(o.guardado) }), out: v => { const alvo = parseMoney(v.alvo); return v.nome.trim() && alvo > 0 ? { nome: v.nome.trim(), alvo, guardado: parseMoney(v.guardado), prazo: v.prazo || "", cor: v.cor } : (toast("Informe o nome e o valor da meta."), null); } });
const formOrc = crud("orcamentos", "oorçamento", [{ k: "categoriaId", label: "Categoria", type: "select", options: () => optCats("despesa") }, { k: "valor", label: "Limite mensal (R$)", type: "money" }],
  () => ({ valor: "" }), { in: o => ({ ...o, valor: moneyIn(o.valor) }), out: v => { const valor = parseMoney(v.valor); return valor > 0 && v.categoriaId ? { categoriaId: v.categoriaId, valor } : (toast("Informe categoria e valor."), null); } });

function exportarCSV() {
  const q = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const linhas = [["Data", "Tipo", "Descrição", "Categoria", "Subgrupo", "Conta/Cartão", "Destino", "Pessoa", "Valor", "Efetivada"].join(";"), ...[...S.data.lancamentos].sort((a, b) => a.data.localeCompare(b.data)).map(l =>
    [dataBR(l.data), l.tipo, q(l.descricao), q(l.tipo === "transferencia" ? "" : cat(l.categoriaId).nome), q(l.subgrupo || ""), q(l.cartaoId ? by("cartoes", l.cartaoId)?.nome : by("contas", l.contaId)?.nome), q(by("contas", l.contaDestinoId)?.nome || ""), q(l.tipo === "despesa" ? by("pessoas", l.pessoaId)?.nome || "Eu" : ""), l.valor.toFixed(2).replace(".", ","), l.efetivada ? "sim" : "não"].join(";"))];
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + linhas.join("\n")], { type: "text/csv" })); a.download = "lancamentos.csv"; a.click();
}

function exportarBackup() {
  const dados = {}; COLS.filter(c => c !== "energiaDia").forEach(c => { dados[c] = JSON.parse(JSON.stringify(S.data[c] || [])); });
  const total = Object.values(dados).reduce((n, v) => n + v.length, 0), d = hoje();
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "meu-financeiro", gerado: new Date().toISOString(), dados }, null, 1)], { type: "application/json" }));
  a.download = `backup-meu-financeiro-${d}.json`; a.click(); toast(`Backup salvo: ${total} registros.`);
}


/* ---------- temas (aparência e animações) ---------- */
const ANIM_GRAFICOS = "@keyframes mfGrowX{from{transform:scaleX(0)}to{transform:none}}@keyframes mfGrowY{from{transform:scaleY(0)}to{transform:none}}@keyframes mfDraw{from{stroke-dashoffset:3000}to{stroke-dashoffset:0}}@keyframes mfFade{from{opacity:0}}@keyframes mfUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes mfDonut{from{opacity:0;transform:rotate(-90deg)}to{opacity:1;transform:none}}"
 + "body.mf-anim .bar .t{transform-origin:left;animation:mfGrowX .8s cubic-bezier(.2,.8,.2,1) both}body.mf-anim .prog i{transform-origin:left;animation:mfGrowX .9s cubic-bezier(.2,.8,.2,1) both}"
 + "body.mf-anim svg:not(.ico) polyline{stroke-dasharray:3000;animation:mfDraw 1.3s ease both}body.mf-anim .pv{animation:mfFade 1.6s ease both}body.mf-anim .hoje{animation:mfFade .4s ease 1.2s both}body.mf-anim .ln{stroke-dasharray:3000;animation:mfDraw 1.4s ease both}body.mf-anim .ar{animation:mfFade 1.4s ease both}body.mf-anim svg:not(.ico) polygon{animation:mfFade 1.4s ease both}"
 + "body.mf-anim svg:not(.ico) rect[rx]{transform-box:fill-box;transform-origin:bottom;animation:mfGrowY .8s cubic-bezier(.2,.8,.2,1) both}body.mf-anim .donut .sl{transform-box:view-box;transform-origin:21px 21px;animation:mfDonut .9s ease both}body.mf-anim main .card{animation:mfUp .45s ease both}"
 + "body.mf-anim .bar:nth-child(2) .t,body.mf-anim svg:not(.ico) g:nth-child(3) rect[rx]{animation-delay:.06s}body.mf-anim .bar:nth-child(3) .t,body.mf-anim svg:not(.ico) g:nth-child(4) rect[rx]{animation-delay:.12s}body.mf-anim .bar:nth-child(4) .t,body.mf-anim svg:not(.ico) g:nth-child(5) rect[rx]{animation-delay:.18s}body.mf-anim .bar:nth-child(5) .t,body.mf-anim svg:not(.ico) g:nth-child(6) rect[rx]{animation-delay:.24s}body.mf-anim .bar:nth-child(n+6) .t,body.mf-anim svg:not(.ico) g:nth-child(n+7) rect[rx]{animation-delay:.3s}"
 + "svg:not(.ico) rect[rx]{transition:filter .15s}svg:not(.ico) rect[rx]:hover{filter:brightness(1.12)}svg circle[r=\"3\"]{transition:r .15s}svg circle[r=\"3\"]:hover{r:5}@media (prefers-reduced-motion:reduce){body.mf-anim *{animation:none!important}}";
const FLUXO_CSS = "body{background:radial-gradient(1100px 520px at 8% -8%,#dfeaff 0,transparent 62%),radial-gradient(900px 520px at 100% 0,#dcf4ea 0,transparent 55%),var(--bg);background-attachment:fixed}html.dark body{background:radial-gradient(1000px 500px at 8% -8%,#16264a 0,transparent 60%),radial-gradient(800px 500px at 100% 0,#0f2e2a 0,transparent 55%),var(--bg);background-attachment:fixed}"
 + ".top,.side{background:color-mix(in srgb,var(--card) 80%,transparent);backdrop-filter:blur(14px)}.card{border-radius:20px;border:1px solid color-mix(in srgb,var(--card) 60%,var(--line));transition:transform .22s ease,box-shadow .22s ease}.card:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(40,70,130,.14)}"
 + ".fab,.btn:not(.ghost):not(.danger){background:linear-gradient(135deg,var(--pri),#2bb3a3);transition:transform .15s ease,filter .15s ease,box-shadow .2s}.fab:hover,.btn:not(.ghost):not(.danger):hover{filter:brightness(1.07);box-shadow:0 8px 20px color-mix(in srgb,var(--pri) 35%,transparent)}.btn:active,.fab:active{transform:scale(.95)}"
 + ".side button,.bot button{transition:background .18s ease,transform .15s ease}.side button:hover{transform:translateX(2px)}.side button.on,.bot button.on{box-shadow:0 6px 16px color-mix(in srgb,var(--pri) 28%,transparent)}"
 + ".row{border-radius:12px;transition:background .15s ease}.row:hover{background:var(--soft)}.val,.b,.bv{font-variant-numeric:tabular-nums}.mes{box-shadow:inset 0 0 0 1px var(--line)}"
 + ".modal{border-radius:24px;animation:mfPop .26s cubic-bezier(.2,.8,.2,1)}.toast{animation:mfUp .3s ease}@keyframes mfPop{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}";
const FLORESTA_CSS = "body{background:radial-gradient(900px 520px at 12% -5%,#d9eee4 0,transparent 62%),radial-gradient(800px 480px at 100% 5%,#f8efd2 0,transparent 55%),linear-gradient(#f7faf6,#eef4f0);background-attachment:fixed;letter-spacing:-.005em}html.dark body{background:radial-gradient(900px 500px at 10% -5%,#123428 0,transparent 60%),radial-gradient(800px 480px at 100% 5%,#2a2410 0,transparent 55%),#0c1511;background-attachment:fixed}"
 + "h2{font-size:26px;letter-spacing:-.03em}.card>h3{font-weight:700;letter-spacing:-.01em}"
 + ".top{background:rgba(255,255,255,.66);backdrop-filter:blur(16px);border-bottom:1px solid rgba(20,87,63,.08)}html.dark .top{background:rgba(20,32,26,.7)}"
 + ".side{background:rgba(255,255,255,.82);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.8);border-radius:28px;margin:10px 0 10px 8px;padding:12px 0;box-shadow:0 10px 28px rgba(16,50,36,.1)}html.dark .side{background:rgba(20,32,26,.88);border-color:var(--line)}.side button{color:var(--mut);transition:background .18s,transform .15s,color .18s}.side button:hover{background:var(--soft);color:var(--ink);transform:none}.side button.on{background:#14573f;color:#fff;box-shadow:0 6px 16px rgba(20,87,63,.35)}html.dark .side button.on{background:#4cc48f;color:#0c1511}.side hr{border-top-color:var(--line)}"
 + ".card{border-radius:24px;border:1px solid rgba(255,255,255,.75);background:rgba(255,255,255,.84);backdrop-filter:blur(10px);transition:transform .22s ease,box-shadow .22s ease}.card:hover{transform:translateY(-2px);box-shadow:0 16px 36px rgba(16,50,36,.12)}html.dark .card{background:rgba(20,32,26,.86);border-color:var(--line)}"
 + ".fab,.btn:not(.ghost):not(.danger){background:#14573f;color:#fff;transition:transform .15s ease,filter .15s ease,box-shadow .2s}.fab:hover,.btn:not(.ghost):not(.danger):hover{filter:brightness(1.12);box-shadow:0 8px 20px rgba(20,87,63,.35)}html.dark .fab,html.dark .btn:not(.ghost):not(.danger){background:#2f9e73}.btn:active,.fab:active{transform:scale(.95)}"
 + ".seg{border:0;background:var(--soft);border-radius:99px;padding:3px;gap:2px}.seg button{border-radius:99px;transition:background .2s,color .2s}.seg button.on{background:#14573f;color:#fff}html.dark .seg button.on{background:#4cc48f;color:#0c1511}.seg.per{background:rgba(255,255,255,.85)}"
 + ".tabs{border:0;background:var(--soft);border-radius:99px;padding:4px;gap:4px}.tabs button{border:0;border-radius:99px;transition:background .2s,color .2s}.tabs button.on,.tabs button.on.d,.tabs button.on.rc{background:#14573f;color:#fff}html.dark .tabs button.on,html.dark .tabs button.on.d,html.dark .tabs button.on.rc{background:#4cc48f;color:#0c1511}"
 + ".mes{background:rgba(255,255,255,.85);box-shadow:0 1px 3px rgba(16,40,30,.1)}html.dark .mes{background:var(--soft)}.stat .dot{border-radius:12px;width:40px;height:40px}.stat .v{font-size:19px;letter-spacing:-.02em}.val,.b,.bv{font-variant-numeric:tabular-nums}"
 + ".row{border-radius:14px;transition:background .15s ease}.row:hover{background:var(--soft)}.cd{border-radius:14px}.prog,.prog i{border-radius:99px}"
 + ".modal{border-radius:26px;animation:mfPop .26s cubic-bezier(.2,.8,.2,1)}.toast{animation:mfUp .3s ease}@keyframes mfPop{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}";
const PRO_CSS = "body{font-family:Inter,'SF Pro Text',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-feature-settings:'tnum','cv11','ss01';letter-spacing:-.006em;background:var(--bg)}h2{font-size:24px;font-weight:650;letter-spacing:-.025em}"
 + ".top{background:var(--card);border-bottom:1px solid var(--line);box-shadow:none}.side{background:var(--card);border-right:1px solid var(--line);box-shadow:none}.side button{border-radius:12px;color:var(--mut);transition:background .15s,color .15s}.side button:hover{background:var(--soft);color:var(--ink)}.side button.on{background:#ecebff;color:#4b3fd6;box-shadow:inset 3px 0 0 #4b3fd6}html.dark .side button.on{background:#232047;color:#a9a3ff;box-shadow:inset 3px 0 0 #8b83ff}"
 + ".card{border-radius:16px;border:1px solid var(--line);background:var(--card);box-shadow:0 1px 2px rgba(16,24,40,.04);transition:border-color .15s ease,box-shadow .15s ease}.card:hover{border-color:#d3d6e4;box-shadow:0 2px 8px rgba(16,24,40,.06)}html.dark .card:hover{border-color:#34406a}"
 + ".card>h3{font-size:14px;font-weight:600;letter-spacing:-.01em;color:var(--ink)}.stat .dot{border-radius:10px;width:36px;height:36px}.stat .v{font-size:22px;font-weight:650;letter-spacing:-.03em;line-height:1.15}.stat small{font-size:12px}"
 + ".fab,.btn:not(.ghost):not(.danger){background:#4b3fd6;color:#fff;border-radius:10px;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 2px rgba(75,63,214,.45);transition:transform .12s ease,filter .15s ease,box-shadow .15s ease}.fab{border-radius:50%}.fab:hover,.btn:not(.ghost):not(.danger):hover{filter:brightness(1.08)}.btn:active,.fab:active{transform:scale(.97)}html.dark .fab,html.dark .btn:not(.ghost):not(.danger){background:#6d63f0}"
 + ".btn.ghost{border-radius:10px;border:1px solid var(--line);transition:background .15s,border-color .15s}.btn.ghost:hover{background:var(--soft);border-color:#c9cde0}"
 + ".seg{background:#eceef5;border:0;border-radius:10px;padding:3px;gap:2px}html.dark .seg{background:#1d2340}.seg button{border-radius:8px;transition:background .15s,color .15s,box-shadow .15s}.seg button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 2px rgba(16,24,40,.14),0 0 0 1px rgba(16,24,40,.04)}"
 + ".tabs{border:0;background:#eceef5;border-radius:10px;padding:3px;gap:2px}html.dark .tabs{background:#1d2340}.tabs button{border:0;border-radius:8px;transition:background .15s,color .15s}.tabs button.on,.tabs button.on.d,.tabs button.on.rc{background:var(--card);color:var(--ink);box-shadow:0 1px 2px rgba(16,24,40,.14),0 0 0 1px rgba(16,24,40,.04)}"
 + ".mes{background:var(--card);border:1px solid var(--line);box-shadow:none}.row{border-radius:10px;transition:background .12s ease,box-shadow .12s ease}.row:hover{background:var(--soft);box-shadow:inset 2px 0 0 #4b3fd6}.cd{border-radius:10px}.prog,.prog i{border-radius:99px}.bar .t{border-radius:0 6px 6px 0}"
 + "a,.link{color:#4b3fd6}html.dark a,html.dark .link{color:#a9a3ff}:focus-visible{outline:2px solid #4b3fd6;outline-offset:2px;border-radius:8px}html.dark :focus-visible{outline-color:#a9a3ff}"
 + ".modal{border-radius:18px;border:1px solid var(--line);box-shadow:0 24px 60px rgba(16,24,40,.22);animation:mfPop .2s cubic-bezier(.2,.8,.2,1)}.toast{background:var(--card);color:var(--ink);border:1px solid var(--line);border-left:3px solid #4b3fd6;border-radius:10px;box-shadow:0 10px 30px rgba(16,24,40,.16);animation:mfUp .22s ease}@keyframes mfPop{from{opacity:0;transform:scale(.975)}to{opacity:1;transform:none}}";
function contarNumeros() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".stat .v, .dx-in .v").forEach(el => { const m = /^(-?)R\$\s?([\d.]+),(\d{2})$/.exec(el.textContent.trim()); if (!m || el.dataset.cnt === "1") return; el.dataset.cnt = "1";
    const alvo = (m[1] ? -1 : 1) * Number(m[2].replace(/\./g, "") + "." + m[3]), fim = el.textContent, t0 = performance.now();
    const passo = t => { const k = Math.min(1, (t - t0) / 750), e = 1 - Math.pow(1 - k, 3); el.textContent = k < 1 ? brl(alvo * e) : fim; if (k < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); });
}
const SAAS_CSS = PRO_CSS.replace(/#4b3fd6/gi, "#6366f1").replace(/#8b83ff/gi, "#818cf8").replace(/#a9a3ff/gi, "#a5b4fc").replace(/#ecebff/gi, "#eef2ff").replace("Inter,'SF Pro Text'", "Inter,Geist,'SF Pro Text'")
 + "@keyframes mfRing{from{stroke-dasharray:0 252}}@keyframes mfShimmer{to{background-position:-200% 0}}@keyframes mfSpring{0%{transform:translateY(14px) scale(.98);opacity:0}60%{transform:translateY(-2px) scale(1.005);opacity:1}100%{transform:none;opacity:1}}"
 + ".card{border-radius:20px;box-shadow:0 1px 2px rgba(15,23,42,.04),0 8px 24px -12px rgba(15,23,42,.10)}.card:hover{box-shadow:0 2px 4px rgba(15,23,42,.05),0 14px 32px -14px rgba(99,102,241,.28);border-color:#c7d2fe}html.dark .card:hover{border-color:#3b4170}"
 + "body.mf-anim main .card,body.mf-anim main .stat{animation:mfSpring .6s cubic-bezier(.2,.8,.2,1) both}" + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `body.mf-anim main .card:nth-child(${i}),body.mf-anim main .stat:nth-child(${i}){animation-delay:${i * 45}ms}`).join("")
 + "body.mf-anim .gg{animation:mfRing 1.1s cubic-bezier(.2,.8,.2,1) both}.gg{transition:stroke-dasharray .6s cubic-bezier(.2,.8,.2,1)}.gauge-card{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;cursor:pointer}.gauge-card svg{width:132px;height:132px}.gauge-card .gn{font-weight:600}.gauge-card small{color:var(--mut)}"
 + ".btn,.fab,.seg button,.tabs button,.side button,.row{transition:transform .25s cubic-bezier(.34,1.56,.64,1),background .15s,box-shadow .15s,filter .15s}.btn:active,.fab:active,.seg button:active,.tabs button:active{transform:scale(.95)}.row:active{transform:scale(.995)}"
 + ".skl-w{font-size:0}.skl{display:grid!important;grid-template-columns:repeat(4,1fr);gap:14px}.skl i{height:96px;border-radius:20px;background:linear-gradient(90deg,var(--soft) 25%,var(--line) 50%,var(--soft) 75%);background-size:200% 100%;animation:mfShimmer 1.3s linear infinite}.skl i.g{grid-column:span 2;height:180px}@media (max-width:700px){.skl{grid-template-columns:1fr 1fr}}"
 + ".gantt{display:grid;grid-template-columns:minmax(90px,150px) 1fr auto;gap:6px 10px;align-items:center;font-size:12px}.gantt .gh{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;color:var(--mut);font-size:10px;text-align:center}.gantt .gb{position:relative;height:18px;border-radius:9px;background:var(--soft);overflow:hidden}.gantt .gb i{position:absolute;top:0;bottom:0;border-radius:9px;background:color-mix(in srgb,var(--pri) 30%,transparent)}.gantt .gb i b{position:absolute;inset:0 auto 0 0;border-radius:9px;background:var(--pri)}.gantt .gn2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gantt .gv{color:var(--mut);font-variant-numeric:tabular-nums}body.mf-anim .gantt .gb i{transform-origin:left;animation:mfGrowX .8s cubic-bezier(.2,.8,.2,1) both}";
const MINHAS_CSS = `
body{font-family:'Open Sans','Noto Sans','Segoe UI',system-ui,-apple-system,Roboto,sans-serif;font-size:13px;letter-spacing:0}
h2{font-size:20px;font-weight:600;letter-spacing:-.015em}
#app{grid-template-columns:52px minmax(0,1fr);grid-template-rows:54px minmax(0,1fr)}
.top{background:var(--card);border-bottom:1px solid var(--line);padding:0 18px;gap:8px;box-shadow:none}
.logo span{font-weight:600;font-size:17px;letter-spacing:-.025em;color:#1d2b4a}.logo span b{color:var(--pri);font-weight:600}html.dark .logo span{color:var(--ink)}
.mes{background:var(--card);border:1px solid var(--line);height:30px;box-shadow:none}.mes button{width:28px;height:28px;font-size:15px}.mes .lbl{min-width:96px;font-size:12px;font-weight:500}
.fab{width:30px;height:30px;font-size:20px;background:var(--pri);box-shadow:none}
.side{background:var(--card);border-right:1px solid var(--line);padding:8px 0;gap:2px}.side button{width:34px;height:34px;border-radius:9px;color:#7b8aa3}.side button:hover{background:var(--soft)}.side button.on{background:color-mix(in srgb,var(--pri) 12%,transparent);color:var(--pri)}.side .ico{width:17px;height:17px;stroke-width:1.7}
main{padding:14px 18px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 1px 2px rgba(20,40,80,.04);padding:14px 16px}
.card>h3{font-size:12px;font-weight:500;color:var(--mut)}
.card>h3 .link,.link{font-size:11.5px;color:var(--pri)}
.grid,.dash,.dash .c-main,.dash .c-side,.stats{gap:12px}
.dash{grid-template-columns:250px minmax(0,1fr) 330px}
.tl{gap:16px;padding-left:24px}.tl:before{border-left:2px solid var(--line)}
.tl div:before{width:11px;height:11px;border:2px solid var(--pri);background:var(--card)}.tl div:first-child:before{background:var(--pri)}.tl div:last-child:before{border-color:#b6c1d3}
.tl .v{font-size:12.5px;font-weight:700}.tl .now .v{font-size:15px}.tl small{font-size:10.5px}
.saldoc{grid-template-columns:1fr}.saldoc .sgf{display:none}.stat svg,.stat .spk{display:none}
.dash2>.wd[data-w=resumo]{position:relative;margin-top:20px}.dash2>.wd[data-w=resumo]:before{content:"Visão geral";position:absolute;top:-19px;left:2px;font-size:11.5px;font-weight:600;color:var(--mut)}.dash2{gap:12px}
.dash .c-main>.stats{position:relative;margin-top:22px}
.dash .c-main>.stats:before{content:"Visão geral";position:absolute;top:-20px;left:2px;font-size:11.5px;font-weight:600;color:var(--mut)}
.stat{padding:12px 14px;align-items:center}.stat .dot{width:30px;height:30px;font-size:14px}
.stat .v{font-size:14px;font-weight:700;letter-spacing:-.01em}.stat small{font-size:10.5px}
.chip{background:transparent;padding:0;margin-top:3px;font-size:10px;font-weight:600;color:#2f9e5b}
.bar{font-size:11px;gap:10px}.bar .n{color:var(--mut)}.bar .t{height:11px;min-width:30px;font-size:8.5px;padding-right:5px;border-radius:2px 6px 6px 2px}
th{font-size:11px;font-weight:600;color:var(--mut)}td{font-size:12px}
.seg{background:var(--soft);border:0;border-radius:99px;padding:3px}.seg button{border-radius:99px;font-size:12px;height:28px;padding:0 14px}.stat small.mut{display:none}.seg button.on{background:var(--pri);color:#fff}
.row{border-radius:10px}.row:hover{background:var(--soft)}
.btn:not(.ghost):not(.danger){background:var(--pri);color:#fff;border-radius:9px}
.modal{border-radius:16px}
@media(max-width:1100px){.dash{grid-template-columns:minmax(0,1fr)}}
@media(max-width:720px){
  #app{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}
  .top{background:var(--pri);color:#fff;border:0;padding:10px 12px 6px;padding-top:calc(10px + env(safe-area-inset-top));flex-wrap:nowrap;gap:4px}
  html.dark .top{background:#17315c}
  .top .logo,.top .sp,.top .hb[data-w]{display:none}
  .top .hb{color:#fff;opacity:.95}
  .mes{margin:0 auto;background:transparent;border:0;color:#fff}.mes button{color:#fff;font-size:20px}.mes button:hover{background:rgba(255,255,255,.16)}.mes .lbl{font-size:15px;font-weight:600;min-width:120px}
  main{padding:0 12px 14px;background:var(--bg)}
  main:has(.dash2),main:has(.dash){background:linear-gradient(var(--pri),var(--pri)) top/100% 196px no-repeat local,var(--bg)}
  html.dark main:has(.dash2),html.dark main:has(.dash){background:linear-gradient(#17315c,#17315c) top/100% 196px no-repeat local,var(--bg)}
  main:has(.dash2) .pertop,main:has(.dash) .pertop{margin:2px 0 10px}.pertop .mut{display:none}
  .pertop .seg{background:rgba(255,255,255,.2);width:100%}.pertop .seg button{flex:1;color:#fff}.pertop .seg button.on{background:#fff;color:var(--pri)}
  .dash,.dash2{gap:10px}.dash2>.wd{order:9}.dash2>.wd[data-w=saldo]{order:1}.dash2>.wd[data-w=contas]{order:2}.dash2>.wd[data-w=ranking-de-categorias]{order:3}.dash2>.wd[data-w=resumo]{order:4;margin-top:0}.dash2>.wd[data-w=resumo]:before{display:none}
  .dash2{margin-top:0}
  .dash>.card:first-child,.dash2>.wd[data-w=saldo]{padding:16px 10px 12px;box-shadow:0 6px 18px rgba(10,40,100,.18)}
  .tl{display:flex;position:relative;padding:0;gap:0;justify-content:space-between}
  .tl:before{left:16%;right:16%;top:5px;bottom:auto;border-left:0;border-top:2px solid var(--line)}
  .tl div{flex:1;text-align:center;padding-top:18px}.tl div:before{left:calc(50% - 6px);top:-1px}
  .tl .v{font-size:12.5px}.tl .now .v{font-size:17px}
  .card{padding:12px 14px;border-radius:12px}
  .stats{grid-template-columns:1fr 1fr;gap:10px}
  .bot{background:var(--card);border-top:1px solid var(--line);position:relative;padding:4px 4px calc(4px + env(safe-area-inset-bottom))}
  .bot button{color:#7b8aa3}.bot button.on{background:transparent;color:var(--pri)}
  .bot .fab{position:absolute;right:14px;top:-62px;margin:0;width:48px;height:48px;font-size:28px;box-shadow:0 6px 16px rgba(31,111,224,.45)}
}
`;
const DASHRAL_CSS = `
/* Dashral (hasral/dashral): neutro quase preto, raio 14px, Inter + Geist, mola suave nos movimentos */
body{font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;letter-spacing:-.01em;-webkit-font-smoothing:antialiased}
h1,h2,h3,.logo span{font-family:Geist,Inter,ui-sans-serif,system-ui,sans-serif;letter-spacing:-.02em}
h2{font-weight:600}
.ico{stroke-width:1.5}
.top{background:var(--bg);border-bottom:1px solid var(--soft);box-shadow:none}
.logo span b{color:var(--ink)}
.side{background:var(--card);border-right:1px solid var(--soft)}
.side button{border-radius:10px;color:var(--mut);transition:background .16s cubic-bezier(.2,0,0,1),color .16s}.side button:hover{background:var(--soft);color:var(--ink)}
.side button.on{background:var(--soft);color:var(--ink)}
.card{border-radius:14px;border:1px solid var(--line);background:var(--card);box-shadow:none;padding:18px 20px;transition:border-color .16s cubic-bezier(.2,0,0,1),transform .48s linear(0,.071 4%,.234 8%,.433 12%,.626 17%,.791 21%,.917 25%,1.004 29%,1.055 33%,1.079 38%,1.083 42%,1.075 46%,1.06 50%,1.043 54%,1.027 58%,1.015 62%,1.005 67%,.998 71%,.995 75%,.993 83%,1)}
.card:hover{border-color:color-mix(in srgb,var(--ink) 22%,var(--line))}
.card.clk:active,.row:active{transform:scale(.992)}
.card>h3{font-size:14px;font-weight:600}
.stat .dot{border-radius:10px;width:36px;height:36px}.stat .v{font-size:22px;font-weight:600;letter-spacing:-.03em;line-height:1.15}.stat small{font-size:12px}
.chip{background:var(--soft);color:var(--mut);font-weight:500}
.fab,.btn:not(.ghost):not(.danger){background:var(--pri);border-radius:10px;box-shadow:none;font-weight:500;transition:filter .16s,transform .3s cubic-bezier(.34,1.56,.64,1)}
html:not(.dark) .fab,html:not(.dark) .btn:not(.ghost):not(.danger){color:#fafafa}html.dark .fab,html.dark .btn:not(.ghost):not(.danger){color:#171717}
.fab{border-radius:50%}.fab:hover,.btn:not(.ghost):not(.danger):hover{filter:brightness(1.25)}html.dark .fab:hover,html.dark .btn:not(.ghost):not(.danger):hover{filter:brightness(.85)}.fab:active,.btn:active{transform:scale(.95)}
.btn.ghost{border:1px solid var(--line);border-radius:10px;background:var(--card);font-weight:500}.btn.ghost:hover{background:var(--soft)}
.seg,.tabs{background:var(--soft);border:0;border-radius:10px;padding:3px;gap:2px}.seg button,.tabs button{border-radius:8px;border:0;font-weight:500;color:var(--mut);transition:background .16s,color .16s,box-shadow .16s}
.seg button.on,.tabs button.on,.tabs button.on.d,.tabs button.on.rc{background:var(--card);color:var(--ink);box-shadow:0 0 0 1px var(--line),0 1px 2px rgba(0,0,0,.06)}
.mes{background:var(--card);border:1px solid var(--line)}
.row{border-radius:10px;transition:background .16s}.row:hover{background:var(--soft)}
.bar .t{height:20px;border-radius:0 8px 8px 0}
.modal{border-radius:18px;border:1px solid var(--line);box-shadow:0 24px 60px rgba(0,0,0,.25)}
a,.link{color:var(--ink);font-weight:500}.link:hover{text-decoration:underline;text-underline-offset:3px}
:focus-visible{outline:2px solid color-mix(in srgb,var(--ink) 50%,transparent);outline-offset:2px;border-radius:8px}
@media(max-width:720px){.bot{background:var(--bg);border-top:1px solid var(--soft)}.card{padding:14px 16px}.stat .v{font-size:18px}.stat .dot{width:30px;height:30px}}
`;
const SHADCN_CSS = `
/* Shadcn Dashboard (shadcndashboard/shadcndashboard): Geist, raio 8px, cards com anel de 1px, cabeçalho com borda */
body{font-family:Geist,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:14px;letter-spacing:0}
h1,h2,h3{font-weight:600}h2{font-size:22px;letter-spacing:-.02em}
.top{background:var(--bg);border-bottom:1px solid var(--line);box-shadow:none;height:56px}
.logo span b{color:var(--ink)}
.side{background:#fafafa;border-right:1px solid var(--line)}html.dark .side{background:#171717}
.side button{border-radius:8px;color:var(--mut)}.side button:hover{background:var(--soft);color:var(--ink)}.side button.on{background:var(--soft);color:var(--ink)}
.card{background:var(--card);border:0;border-radius:12px;box-shadow:0 0 0 1px color-mix(in srgb,var(--ink) 10%,transparent);padding:18px 20px}
.card>h3{font-size:14px;font-weight:600}
.stat .dot{width:34px;height:34px;border-radius:8px;font-size:15px}.stat .v{font-size:22px;font-weight:600;letter-spacing:-.02em}.stat small{font-size:12.5px}
.chip{background:var(--soft);color:var(--mut);font-weight:500}
.fab,.btn:not(.ghost):not(.danger){background:var(--pri);border-radius:8px;box-shadow:none;font-weight:500}
html:not(.dark) .fab,html:not(.dark) .btn:not(.ghost):not(.danger){color:#fafafa}html.dark .fab,html.dark .btn:not(.ghost):not(.danger){color:#171717}
.fab{border-radius:50%}.fab:hover,.btn:not(.ghost):not(.danger):hover{filter:brightness(1.3)}html.dark .fab:hover,html.dark .btn:not(.ghost):not(.danger):hover{filter:brightness(.85)}
.btn.ghost{background:var(--bg);border:1px solid var(--line);border-radius:8px;box-shadow:0 1px 2px rgba(0,0,0,.05);font-weight:500}.btn.ghost:hover{background:var(--soft)}
.seg,.tabs{background:var(--soft);border:0;border-radius:8px;padding:3px;gap:2px}.seg button,.tabs button{border-radius:6px;border:0;font-weight:500;color:var(--mut)}
.seg button.on,.tabs button.on,.tabs button.on.d,.tabs button.on.rc{background:var(--bg);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.12)}
.mes{background:var(--bg);border:1px solid var(--line);border-radius:8px;height:36px;box-shadow:0 1px 2px rgba(0,0,0,.05)}.mes button{border-radius:8px;height:34px}
.row{border-radius:8px}.row:hover{background:var(--soft)}
.bar .t{height:18px;border-radius:0 6px 6px 0}
input,select,textarea{border-radius:8px}
.modal{border-radius:12px;border:1px solid var(--line);box-shadow:0 20px 50px rgba(0,0,0,.2)}
a,.link{color:var(--ink);font-weight:500}.link:hover{text-decoration:underline;text-underline-offset:3px}
:focus-visible{outline:2px solid color-mix(in srgb,var(--ink) 35%,transparent);outline-offset:2px;border-radius:8px}
@media(max-width:720px){.bot{background:var(--bg);border-top:1px solid var(--line)}.card{padding:14px 16px}.stat .v{font-size:18px}.stat .dot{width:30px;height:30px}}
`;
const TEMAS_PRONTOS = [{ id: "dashral", nome: "Dashral", graf: true, curvas: true, contar: true,
  claro: { "--bg": "#fafafa", "--card": "#ffffff", "--ink": "#0a0a0a", "--mut": "#636363", "--line": "#e5e5e5", "--soft": "#f5f5f5", "--pri": "#171717", "--ok": "#007a55", "--bad": "#d52200", "--warn": "#f59200", "--shadow": "none" },
  escuro: { "--bg": "#0a0a0a", "--card": "#161616", "--ink": "#f5f5f5", "--mut": "#a1a1a1", "--line": "#2b2b2b", "--soft": "#242424", "--pri": "#fafafa", "--ok": "#00bc7d", "--bad": "#ff6933", "--warn": "#f59200", "--shadow": "none" },
  css: DASHRAL_CSS },
{ id: "shadcn", nome: "Shadcn Dashboard", graf: true, curvas: true, semEntrada: true,
  claro: { "--bg": "#ffffff", "--card": "#ffffff", "--ink": "#0a0a0a", "--mut": "#737373", "--line": "#e5e5e5", "--soft": "#f5f5f5", "--pri": "#171717", "--ok": "#00a63e", "--bad": "#e7000b", "--warn": "#f0b100", "--shadow": "none" },
  escuro: { "--bg": "#0a0a0a", "--card": "#171717", "--ink": "#fafafa", "--mut": "#a1a1a1", "--line": "#2c2c2c", "--soft": "#262626", "--pri": "#e5e5e5", "--ok": "#00c950", "--bad": "#ff6467", "--warn": "#f0b100", "--shadow": "none" },
  css: SHADCN_CSS },
{ id: "minhasfinancas", nome: "Minhas Finanças (igual ao app)", graf: true, curvas: true, contar: true, semEntrada: true, minhas: true,
  claro: { "--bg": "#f3f5f9", "--card": "#ffffff", "--ink": "#1e293b", "--mut": "#6b7a90", "--line": "#e6eaf1", "--soft": "#f1f4f9", "--pri": "#1f6fe0", "--ok": "#2f9e5b", "--bad": "#e0483a", "--warn": "#f5a524", "--shadow": "0 1px 2px rgba(20,40,80,.04)" },
  escuro: { "--bg": "#0e141d", "--card": "#172030", "--ink": "#e8eef8", "--mut": "#8fa0b8", "--line": "#26324a", "--soft": "#1d2940", "--pri": "#4f93f0", "--shadow": "0 1px 3px rgba(0,0,0,.45)" },
  painel: { ordem: ["saldo", "ranking-de-categorias", "orcamentos-de-despesas", "resumo", "despesas-por-recorrencia", "contas", "a-pagar-e-a-receber", "analise-personalizada", "fixas", "cartoes-de-credito", "evolucao-das-despesas", "ultimas-despesas", "receitas-x-despesas", "receitas-por-categoria", "a-receber-de-pessoas-e-empresas", "objetivos"],
    w: { saldo: 3, "ranking-de-categorias": 5, "orcamentos-de-despesas": 4, resumo: 8, "despesas-por-recorrencia": 4, contas: 8, "a-pagar-e-a-receber": 4, "analise-personalizada": 12, fixas: 4, "cartoes-de-credito": 4, "evolucao-das-despesas": 4, "ultimas-despesas": 4, "receitas-x-despesas": 4, "receitas-por-categoria": 4, "a-receber-de-pessoas-e-empresas": 4, objetivos: 4 }, h: {}, oculto: [] },
  css: MINHAS_CSS },
{ id: "saas", nome: "SaaS Premium (bento)", graf: true, curvas: true, contar: true, semEntrada: true, saas: true,
  claro: { "--bg": "#f8fafc", "--card": "#ffffff", "--ink": "#0f172a", "--mut": "#64748b", "--line": "#e2e8f0", "--soft": "#f1f5f9", "--pri": "#6366f1", "--ok": "#10b981", "--bad": "#ef4444", "--warn": "#f59e0b", "--shadow": "0 1px 2px rgba(15,23,42,.05)" },
  escuro: { "--bg": "#0f172a", "--card": "#1e293b", "--ink": "#f1f5f9", "--mut": "#94a3b8", "--line": "#334155", "--soft": "#273449", "--pri": "#818cf8", "--shadow": "0 1px 3px rgba(0,0,0,.45)" },
  css: SAAS_CSS },
{ id: "indigo", nome: "Índigo Pro (profissional)", graf: true, curvas: true, contar: true, semEntrada: true,
  claro: { "--bg": "#f5f6fa", "--card": "#ffffff", "--ink": "#14182b", "--mut": "#687089", "--line": "#e6e8f0", "--soft": "#f0f1f7", "--pri": "#4b3fd6", "--ok": "#12a374", "--bad": "#e5484d", "--warn": "#f5a524", "--shadow": "0 1px 2px rgba(16,24,40,.05)" },
  escuro: { "--bg": "#0d1120", "--card": "#141a2e", "--ink": "#e9ecf8", "--mut": "#8f98b8", "--line": "#232b47", "--soft": "#1a2140", "--pri": "#8b83ff", "--shadow": "0 1px 3px rgba(0,0,0,.45)" },
  css: PRO_CSS },
  { id: "floresta", nome: "Floresta (estilo do vídeo)", graf: true, curvas: true,
  claro: { "--bg": "#f5f8f4", "--card": "#ffffff", "--ink": "#10201a", "--mut": "#6e7f76", "--line": "#e4ece6", "--soft": "#eef4ef", "--pri": "#14573f", "--ok": "#1f8a5b", "--warn": "#e8a21b", "--shadow": "0 1px 2px rgba(16,40,30,.05),0 12px 30px rgba(16,40,30,.07)" },
  escuro: { "--bg": "#0c1511", "--card": "#14201a", "--ink": "#e7f1ec", "--mut": "#8ba197", "--line": "#22332b", "--soft": "#1a2a22", "--pri": "#4cc48f", "--shadow": "0 1px 3px rgba(0,0,0,.45)" },
  css: FLORESTA_CSS },
  { id: "fluxo", nome: "Fluxo (azul)", graf: true,
  claro: { "--bg": "#f3f6fc", "--card": "#ffffff", "--ink": "#1b2437", "--mut": "#66728a", "--line": "#e4e9f3", "--soft": "#eef2fa", "--pri": "#3b7ddd", "--shadow": "0 1px 2px rgba(40,70,130,.06),0 10px 28px rgba(40,70,130,.09)" },
  escuro: { "--bg": "#0e1320", "--card": "#171d2c", "--ink": "#e8edf7", "--mut": "#97a3ba", "--line": "#262e42", "--soft": "#1f2638", "--pri": "#6ba3f5", "--shadow": "0 1px 3px rgba(0,0,0,.45)" },
  css: FLUXO_CSS }];
const TEMA_MODELO = { nome: "Nome do tema", claro: { "--bg": "#f2f5fb", "--card": "#fff", "--ink": "#1f2937", "--mut": "#6b7280", "--line": "#e6eaf2", "--soft": "#eef2f9", "--pri": "#3b7ddd", "--ok": "#2e9e5b", "--bad": "#d9483b", "--warn": "#f29a38", "--shadow": "0 1px 3px rgba(30,50,90,.08)" }, escuro: { "--bg": "#12151c", "--card": "#1b2029", "--ink": "#e8ecf3", "--mut": "#9aa4b5", "--line": "#2a313d", "--soft": "#232a36", "--pri": "#5b97ee" }, css: "/* CSS extra: bordas, sombras, fontes e animações (@keyframes). Classes: .card .btn .fab .row .modal .side .top */" };
const temasSalvos = () => by("config", "temas") || {};
const temasTodos = () => [...TEMAS_PRONTOS, ...(temasSalvos().lista || [])];
const temaAtivo = () => temasTodos().find(t => t.id === temasSalvos().ativo) || null;
function cssTema(t) {
  const bloco = (sel, o) => o ? `${sel}{${Object.entries(o).filter(([k, v]) => /^--[\w-]+$/.test(k) && !/[{};<]/.test(String(v))).map(([k, v]) => `${k}:${v}`).join(";")}}` : "";
  const extra = String(t.css || "").replace(/@import[^;]*;?/gi, "").replace(/url\s*\(\s*['"]?\s*(https?:)?\/\//gi, "none(").replace(/<\/?style/gi, "");
  return bloco(":root", t.claro) + bloco("html.dark", t.escuro) + extra + (t.graf ? ANIM_GRAFICOS + (t.semEntrada ? "body.mf-anim main .card{animation:none!important}" : "") : "");
}
let TEMA_APLICADO = null, ULT_VISTA = "", T_ANIM = 0;
function animarVista() { const k = [S.view, S.mes, S.aba, S.per, S.carregado].join("|"); if (k === ULT_VISTA) { document.body.classList.remove("mf-anim"); return; } ULT_VISTA = k; document.body.classList.add("mf-anim"); if (document.body.classList.contains("mf-contar")) setTimeout(contarNumeros, 40); clearTimeout(T_ANIM); T_ANIM = setTimeout(() => document.body.classList.remove("mf-anim"), 2000); }
function aplicarTema(t) {
  const chave = t ? JSON.stringify(t) : ""; if (chave === TEMA_APLICADO) return; TEMA_APLICADO = chave;
  let el = document.getElementById("tema-css"); if (!el) { el = document.createElement("style"); el.id = "tema-css"; document.head.appendChild(el); }
  el.textContent = t ? cssTema(t) : "";
  try { t ? localStorage.setItem("mf-tema", chave) : localStorage.removeItem("mf-tema"); } catch (e) {}
}
function temaInicial() {
  try {
    if (/[?&]tema=padrao/.test(location.search)) { localStorage.removeItem("mf-tema"); return; }
    const c = localStorage.getItem("mf-tema"); if (c) aplicarTema(JSON.parse(c));
  } catch (e) {}
}
temaInicial();
const sincronizarTema = () => { if (!(S.carregado || S.demo)) return; const t = temaAtivo(); document.body.classList.toggle("mf-curvas", !!t?.curvas); document.body.classList.toggle("mf-contar", !!t?.contar); document.body.classList.toggle("mf-saas", !!t?.saas); document.body.classList.toggle("mf-minhas", !!t?.minhas); const g = !!(t?.graf || temasSalvos().graficos); aplicarTema(t || g ? { ...(t || {}), graf: g } : null); };
async function salvarTemas(o) { await store.set("config", "temas", { lista: temasSalvos().lista || [], ativo: temasSalvos().ativo || "", graficos: !!temasSalvos().graficos, modelo: temasSalvos().modelo || "", ...o }); }
const cardTemas = () => { const at = temasSalvos().ativo || "", linha = (id, nome, sub, del) => `<div class="row" data-act="tema" data-id="${esc(id)}"><div class="tx"><div>${esc(nome)}</div><small>${esc(sub)}</small></div>${del ? `<button class="btn danger" data-act="temaDel" data-id="${esc(id)}">Excluir</button>` : ""}<span class="ck ${at === id || (!at && id === "padrao") ? "on" : ""}">✓</span></div>`;
  return `<div class="card" style="max-width:520px;margin-bottom:14px"><h3>Aparência e animações</h3>
  <div class="mut" style="font-size:13px;margin:0 0 8px">O <b>Padrão</b> é o visual original e nunca muda. Peça um tema novo ao Claude e cole aqui. Se algo ficar estranho, toque em Padrão (ou abra o app com <b>?tema=padrao</b> no endereço).</div>
  ${linha("padrao", "Padrão", "Visual original do app", false)}${TEMAS_PRONTOS.map(t => linha(t.id, t.nome, "Tema pronto", false)).join("")}${(temasSalvos().lista || []).map(t => linha(t.id, t.nome, "Criado por você", true)).join("")}
  <div class="mut" style="font-size:12px;margin:12px 0 4px;font-weight:600">Modelo do Início</div>
  ${[["padrao", "Padrão", "Como é hoje: cards que você organiza"], ["dashral", "Dashral", "Cards embutidos, receita ao longo do tempo, orçamento, contas em dia e mapa de calor"]].map(([id, n, sub]) => `<div class="row" data-act="modelo" data-id="${id}"><div class="tx"><div>${n}</div><small>${sub}</small></div><span class="ck ${(temasSalvos().modelo || "padrao") === id ? "on" : ""}">✓</span></div>`).join("")}
  <div class="row" data-act="temaGraf"><div class="tx"><div>Gráficos e telas animados</div><small>Barras crescem, linhas se desenham, cards sobem ao abrir (vale em qualquer tema)</small></div><span class="ck ${temasSalvos().graficos || temaAtivo()?.graf ? "on" : ""}">✓</span></div>
  <div class="row" data-act="temaImp"><div class="tx"><div>Importar tema novo (colar código)</div><small>Cole o código que o Claude gerou</small></div><span class="mut">›</span></div>
  <div class="row" data-act="temaModelo"><div class="tx"><div>Copiar o formato do tema</div><small>Cole no Claude para ele saber como gerar</small></div></div></div>`; };

/* ---------- ações ---------- */
const A = {
  ...PJ,
  abrirProj: d => { S.proj = d.id; $("#main").scrollTop = 0; render(); }, voltarProj: () => { S.proj = null; render(); },
  dvNav: d => { dvMover(Number(d.v)); render(); }, dvHoje: () => { S.dvRef = hoje(); render(); }, dvIr: d => { S.dvRef = d.v; render(); },
  dv: d => { S.dv = d.v; try { localStorage.setItem("mf-dv", S.dv); } catch (e) {} render(); },
  editProj: d => formProjeto(d.id), editMeuProj: d => formMeuProj(d.id), novoMov: d => formMov(d.tipo), editMov: d => formMov(null, d.id),
  energiaAoVivo: () => { S.energiaVivo = true; $("#main").scrollTop = 0; render(); }, voltarAoVivo: () => { S.energiaVivo = false; render(); }, histP: d => { S.histP = d.v; render(); },
  abrirConta: d => { S.conta = d.id; $("#main").scrollTop = 0; render(); }, voltarConta: () => { S.conta = null; render(); }, contaAba: d => { S.contaAba = d.v; render(); }, contaGr: d => { S.contaGr = d.v; render(); },
  abrirCartao: d => { S.cartao = d.id; $("#main").scrollTop = 0; render(); }, voltarCartao: () => { S.cartao = null; render(); },
  menu: () => { S.menu = !S.menu; render(); }, menuFechar: (d, e) => { if (e.target.classList.contains("dw-ov")) { S.menu = false; render(); } },
  priv: () => { S.priv = !S.priv; try { localStorage.setItem("mf-priv", S.priv ? "1" : "0"); } catch (e) {} render(); },
  nav: d => { S.sel = null; S.menu = false; S.proj = null; S.cartao = null; S.conta = null; S.energiaVivo = false; S.view = d.v; $("#main") && ($("#main").scrollTop = 0); render(); },
  mes: d => { const n = Number(d.v), p = S.view === "inicio" ? S.per : "mes";
    if (p === "dia" || p === "semana") { S.ref = addDias(S.ref, n * (p === "dia" ? 1 : 7)); S.mes = ymOf(S.ref); }
    else { S.mes = addMes(S.mes, n * (p === "ano" ? 12 : 1)); S.ref = S.mes === ymOf(hoje()) ? hoje() : `${S.mes}-01`; }
    render(); },
  per: d => { S.per = d.v; if (ymOf(S.ref) !== S.mes) S.ref = S.mes === ymOf(hoje()) ? hoje() : `${S.mes}-01`; try { localStorage.setItem("mf-per", S.per); } catch (e) {} render(); },
  filtro: d => { S.filtro = d.v; render(); },
  ordemL: d => { S.ordem = d.v === "data" ? "data" : "alteracao"; try { localStorage.setItem("mf-ord-lanc", S.ordem); } catch (e) {} render(); },
  aba: d => { S.aba = d.v; render(); },
  novo: d => S.view === "objetivos" ? formObj() : S.view === "energia" ? formEnergia() : S.view === "meusprojetos" ? formMeuProj() : S.view === "dilcar" && !d.cartao && !d.pessoa ? (S.proj && by("projetos", S.proj) ? formMov("gasto") : formProjeto()) : formLanc(null, d.cartao || (S.view === "cartoes" && S.cartao && by("cartoes", S.cartao) ? S.cartao : undefined), d.pessoa, undefined, d.veiculo),
  cartSub: d => { const it = itensCartoes(d.card, S.mes).filter(l => (l.emprestimo ? "__emp" : l.categoriaId || "") === d.id), c = cat(d.id), mp = new Map();
    it.forEach(l => { const k = (l.subgrupo || "").trim() || "Sem subgrupo"; mp.set(k, (mp.get(k) || 0) + l.valor); });
    const cores = ["#4a9be0", "#f29a38", "#2e9e5b", "#9c6ade", "#e0564a", "#26a69a", "#ec6fa0", "#8d6e63", "#607d8b", "#fbc02d"], rows = [...mp].sort((a, b) => b[1] - a[1]), t = total(it);
    $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal"><h2>${c.icone} ${esc(c.nome)}</h2><div class="mut" style="margin-bottom:8px">${d.card ? esc(by("cartoes", d.card)?.nome || "") + " · " : "Todos os cartões · "}${MESES[Number(S.mes.slice(5)) - 1]} · ${brl(t)}</div>
    ${donut(rows.map(([n, v], i) => ({ nome: n, cor: cores[i % cores.length], v: r2(v) })), brl(t))}
    <div class="day">Lançamentos</div>${it.sort((a, b) => b.data.localeCompare(a.data)).map(l => `<div class="row" data-act="editL" data-id="${l.id}"><div class="tx"><div>${esc(l.descricao)}</div><small>${dataBR(l.data)} · ${esc(by("cartoes", l.cartaoId)?.nome || "")} · ${esc((l.subgrupo || "").trim() || "Sem subgrupo")}</small></div><b class="neg">${brl(l.valor)}</b></div>`).join("")}
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`; },
  det: d => detalhe(d), irCartao: d => { S.menu = false; S.view = "cartoes"; S.cartao = d.id; $("#main").scrollTop = 0; render(); },
  diaCal: d => { const n = ultimoDia(S.mes), ls = doMes(S.aba).filter(l => diaComp(l, n) === Number(d.v)); modalLista(`${pad(d.v)}/${S.mes.slice(5)} — ${S.aba === "despesa" ? "gastos do dia" : "entradas do dia"}`, ls); },
  relExp: d => { S.relExp = { ...(S.relExp || {}), [d.id]: !(S.relExp || {})[d.id] }; render(); },
  relEdit: () => { S.relEdit = !S.relEdit; render(); },
  relMove: d => { const o = relOrdem(), i = o.indexOf(d.id), j = i + Number(d.d); if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; relSalvar({ ordem: o }); },
  relTam: d => relSalvar({ tam: { ...(relLay().tam || {}), [d.id]: Number(d.v) } }),
  relReset: () => relSalvar({ ordem: REL_IDS, tam: {} }),
  irMes: d => { S.mes = d.v; S.per = "mes"; S.ref = S.mes === ymOf(hoje()) ? hoje() : `${S.mes}-01`; render(); },
  editObj: d => formObj(d.id),
  objMov: d => { const o = by("objetivos", d.id), s = Number(d.s); openForm({ title: `${s > 0 ? "Guardar em" : "Retirar de"} ${esc(o.nome)}`, values: { v: "" }, fields: [{ k: "v", label: "Valor (R$)", type: "money" }],
    onSave: async v => { const x = parseMoney(v.v); if (x <= 0) { toast("Informe o valor."); return false; } await store.set("objetivos", o.id, { ...o, guardado: r2(Math.max(0, (o.guardado || 0) + s * x)) }); } }); },
  dia: d => { const ls = S.data.lancamentos.filter(l => l.data === d.d), rec = ls.filter(l => l.tipo === "receita"), des = ls.filter(l => l.tipo === "despesa"), tr = ls.filter(l => l.tipo === "transferencia");
    $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:520px"><h2>${dataBR(d.d)} <small class="mut" style="font-weight:400;font-size:13px">${DIAS[new Date(d.d + "T12:00").getDay()]}</small></h2>
    ${(() => { const es = eventosMes(d.d.slice(0, 7)).filter(e => e.d === d.d); return es.length ? `<div class="sec">Datas importantes</div>${es.map(evHtml).join("")}` : ""; })()}
    ${ls.length ? `<div class="tri" style="font-size:14px;margin-bottom:6px"><div><small>Entradas</small><b class="pos">${brl(total(rec))}</b></div><div><small>Despesas</small><b class="neg">${brl(total(des))}</b></div><div><small>Resultado do dia</small><b class="${cls(total(rec) - total(des))}">${brl(total(rec) - total(des))}</b></div></div>` : ""}
    ${porGrupoHtml("Entradas", rec, "pos")}${porGrupoHtml("Despesas", des, "neg")}${tr.length ? `<div class="sec">Transferências</div>${tr.map(linha).join("")}` : ""}${ls.length ? "" : '<div class="empty">Nenhum lançamento neste dia.</div>'}
    <div class="acts"><button class="btn" data-act="novoDia" data-d="${d.d}">+ Lançamento neste dia</button><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`; },
  abastecer: d => lancarNovo({ tipo: "abastecer", veiculoId: d.veiculo }),
  novoDia: d => formLanc(null, undefined, undefined, d.d),
  editEnergia: d => formEnergia(d.id), lerFatura: () => { const i = $("#enFatura"); if (!i) return; i.value = ""; i.onchange = () => i.files[0] && lerFatura(i.files[0]); i.click(); }, abrirAnexoEn: d => abrirAnexo(by("energia", d.id)?.anexo),
  energiaIni: () => openForm({ title: "Créditos iniciais na Equatorial", values: { v: moneyIn(Number(by("config", "energia")?.creditoInicial) || 0) }, fields: [{ k: "v", label: "Saldo de créditos antes do primeiro mês lançado (kWh)", type: "money" }],
    onSave: v => store.set("config", "energia", { ...(by("config", "energia") || {}), creditoInicial: parseMoney(v.v) }) }),
  selModo: () => { S.sel = S.sel ? null : new Set(); render(); },
  selL: d => { S.sel.has(d.id) ? S.sel.delete(d.id) : S.sel.add(d.id); const y = $("#main").scrollTop; $("#lista").innerHTML = listaLanc(); $("#main").scrollTop = y; },
  selTodos: () => { const ids = lancFiltrados().filter(l => l.tipo !== "transferencia").map(l => l.id), tudo = ids.every(i => S.sel.has(i)); ids.forEach(i => tudo ? S.sel.delete(i) : S.sel.add(i)); $("#lista").innerHTML = listaLanc(); },
  selAplicar: () => { const ls = [...S.sel].map(i => by("lancamentos", i)).filter(Boolean); if (!ls.length) return; const tipos = new Set(ls.map(l => l.tipo));
    openForm({ title: `Alterar ${ls.length} ${ls.length === 1 ? "lançamento" : "lançamentos"}`, values: { categoriaId: "", subgrupo: "", veiculoId: "", limpar: false },
      fields: [{ k: "categoriaId", label: "Novo grupo (categoria)", type: "select", options: () => [["", "— manter o grupo atual —"], ...S.data.categorias.filter(c => tipos.size > 1 || tipos.has(c.tipo)).sort((a, b) => a.nome.localeCompare(b.nome)).map(c => [c.id, `${c.icone} ${c.nome}${tipos.size > 1 ? " (" + c.tipo + ")" : ""}`])] },
        { k: "subgrupo", label: "Novo subgrupo (vazio = manter o atual)", list: v => subsMais(v.categoriaId, [...new Set(S.data.lancamentos.filter(l => l.subgrupo && (!v.categoriaId || l.categoriaId === v.categoriaId)).map(l => l.subgrupo))].sort((a, b) => a.localeCompare(b))) },
        ...(S.data.veiculos.length && !ls.some(l => l.tipo !== "despesa") ? [{ k: "veiculoId", label: "Veículo", type: "select", options: () => [["", "— manter —"], ["__nenhum", "(tirar o veículo)"], ...S.data.veiculos.map(x => [x.id, x.nome])] }] : []),
        { k: "limpar", label: "Apagar o subgrupo dos selecionados", type: "check" }],
      onSave: async v => { const sg = (v.subgrupo || "").trim(); if (!v.categoriaId && !sg && !v.limpar && !v.veiculoId) { toast("Escolha um grupo ou um subgrupo."); return false; }
        await Promise.all(ls.map(l => store.set("lancamentos", l.id, { ...l, ...(v.categoriaId ? { categoriaId: v.categoriaId } : {}), ...(v.limpar ? { subgrupo: "" } : sg ? { subgrupo: sg } : {}), ...(v.veiculoId ? { veiculoId: v.veiculoId === "__nenhum" ? "" : v.veiculoId } : {}) }))); S.sel = null; toast(`${ls.length} ${ls.length === 1 ? "lançamento alterado" : "lançamentos alterados"}.`); } }); },
  editL: d => { const l = by("lancamentos", d.id); l?.emprestimo ? formEmprestimo(l.pessoaId, l.id) : formLanc(l); },
  emprestar: d => formEmprestimo(d.id),
  toggleL: d => { const l = by("lancamentos", d.id); store.set("lancamentos", l.id, { ...l, efetivada: !l.efetivada }); },
  orgPrevia: () => previaOrg(), orgAplicar: () => aplicarOrg(), orgDesfazer: () => desfazerOrg(),
  editVeiculo: d => formVeiculo(d.id),
  verVeiculo: d => abrirVeiculo(d.id, d.tab || "plano"),
  vTab: d => { S.vTab = d.tab; abrirVeiculo(d.id, d.tab); },
  editConta: d => formConta(d.id), editCartao: d => S.data.contas.length ? formCartao(d.id) : toast("Cadastre uma conta primeiro."), editCat: d => { tipoNovo = d.tipo || "despesa"; formCat(d.id); }, subNova: d => formSub(d.cat), subEdit: d => formSub(d.cat, d.n), editPessoa: d => { grupoNovo = d.grupo || "familia"; formPessoa(d.id); }, editFixa: d => S.data.contas.length ? formFixa(d.id) : toast("Cadastre uma conta primeiro."), lancarFixa: d => formLancarFixa(d.id), editOrc: d => formOrc(d.id),
  pagar: d => { const c = by("cartoes", d.id), valor = fatTotal(c.id, S.mes);
    openForm({ title: `Pagar fatura — ${brl(valor)}`, values: { contaId: c.contaId, data: hoje() }, fields: [{ k: "contaId", label: "De qual conta saiu o dinheiro", type: "select", options: optContas }, { k: "data", label: "Data do pagamento", type: "date" }],
      onSave: v => store.set("cartoes", c.id, { ...c, pagas: { ...(c.pagas || {}), [S.mes]: { contaId: v.contaId, data: v.data || hoje(), valor } } }) }); },
  reabrir: d => { const c = by("cartoes", d.id), pagas = { ...(c.pagas || {}) }; delete pagas[S.mes]; store.set("cartoes", c.id, { ...c, pagas }); },
  verFatura: d => { const it = fatItens(d.id, S.mes).sort((a, b) => a.data.localeCompare(b.data));
    $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal"><h2>Fatura — ${esc(by("cartoes", d.id).nome)}</h2>${it.map(l => `<div class="row" data-act="editL" data-id="${l.id}"><div class="tx"><div>${esc(l.descricao)}</div><small>${dataBR(l.data)} · ${sub(l)}</small></div><b>${brl(l.valor)}</b></div>`).join("") || '<div class="empty">Nenhuma despesa nesta fatura.</div>'}
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`; },
  pDiv: d => { S.pDiv = d.v; render(); }, verPessoa: d => { const validos = new Set(S.data.pessoas.map(p => p.id)), p = by("pessoas", d.id), soMes = S.pDiv === "mes", c = p ? contaPessoa(p.id, S.mes, soMes) : null;
    const it = (p ? S.data.lancamentos.filter(l => l.tipo === "despesa" && (soMes ? mesComp(l) === S.mes : mesComp(l) <= S.mes)) : doMes("despesa")).filter(l => !l.emprestimo && (p ? l.pessoaId === p.id : !validos.has(l.pessoaId))).sort((a, b) => a.data.localeCompare(b.data));
    const porMes = p ? [...new Set(it.map(mesComp))].sort().reverse() : [];
    const pg = p ? S.data.lancamentos.filter(l => l.reembolso && l.pessoaId === p.id && l.data <= `${S.mes}-31` && (!soMes || l.data >= `${S.mes}-01`)).sort((a, b) => b.data.localeCompare(a.data)) : [];
    const li = (l, k) => `<div class="row" data-act="editL" data-id="${l.id}"><div class="tx"><div>${esc(l.descricao)}</div><small>${dataBR(l.data)}${l.cartaoId && modoFatura() && fatMes(l) !== ymOf(l.data) ? ` · <b>fatura de ${MESES[Number(fatMes(l).slice(5)) - 1].toLowerCase()}</b>` : ""} · ${sub(l)}</small></div><b class="${k}">${brl(l.valor)}</b></div>`;
    $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal"><h2>${esc(p ? p.nome : "Eu")}</h2>
    ${c ? `<div class="tri" style="font-size:14px;margin-bottom:10px"><div><small>${soMes ? "A cobrar no mês" : "Total a cobrar"}</small>${brl(c.gasto)}</div><div><small>Já pagou</small><span class="pos">${brl(c.pago)}</span></div><div><small>${c.deve < -0.005 ? "Crédito" : "Ainda deve"}</small><b class="${c.deve > 0.005 ? "neg" : "pos"}">${brl(Math.abs(c.deve))}</b></div></div>` : ""}
    ${p && emprestimos(p.id).filter(l => !soMes || mesDivida(l) === S.mes).length ? `<div class="day">Empréstimos</div>${emprestimos(p.id).filter(l => !soMes || mesDivida(l) === S.mes).map(l => `<div class="row" data-act="editL" data-id="${l.id}"><div class="tx"><div>${esc(l.descricao)}</div><small>Emprestado em ${dataBR(l.data)}${l.vencimento ? ` · <span class="${c.deve > 0.005 && l.vencimento < hoje() ? "neg b" : ""}">${c.deve > 0.005 && l.vencimento < hoje() ? "venceu em" : "pagar até"} ${dataBR(l.vencimento)}</span>` : ""}</small></div><b>${brl(l.valor)}</b>${(() => { const pg0 = pagosEmp(l), quit = pg0 >= l.valor - 0.005; return quit ? `<span class="tag" style="background:#2e9e5b;margin-left:8px">✓ Pago em ${dataBR(ultPagoEmp(l))}</span>` : `${pg0 > 0 ? `<small class="mut" style="margin-left:8px">pagou ${brl(pg0)}</small>` : ""}<button class="btn" style="margin-left:8px;padding:4px 10px;min-height:0;background:var(--ok)" data-act="pagouEmp" data-id="${l.id}">Pagou</button>`; })()}</div>`).join("")}` : ""}
    ${p ? (() => { const mesH = it.filter(l => mesComp(l) === S.mes), ant = it.filter(l => mesComp(l) !== S.mes), nm = MESES[Number(S.mes.slice(5)) - 1].toLowerCase(), grupo = m => `<div class="mut" style="margin:8px 0 2px"><b>${MESES[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}</b> · ${brl(total(it.filter(l => mesComp(l) === m)))}</div>${it.filter(l => mesComp(l) === m).map(l => li(l, "")).join("")}`;
      return `<div class="day">Compras de ${nm} — ${brl(total(mesH))}</div>${mesH.map(l => li(l, "")).join("") || '<div class="empty">Nenhuma compra neste mês.</div>'}
      ${ant.length ? `<details style="margin-top:10px"><summary class="link" style="cursor:pointer">Meses anteriores · ${ant.length} ${ant.length === 1 ? "compra" : "compras"} · ${brl(total(ant))}</summary>${porMes.filter(m => m !== S.mes).map(grupo).join("")}</details>` : ""}`; })() : `<div class="day">Despesas do mês — ${brl(total(it))}</div>${it.map(l => li(l, "")).join("") || '<div class="empty">Nenhuma despesa neste mês.</div>'}`}
    ${p ? `<div class="day">Pagamentos recebidos</div>${pg.map(l => li(l, "pos")).join("") || '<div class="empty">Nenhum pagamento registrado.</div>'}` : ""}
    <div class="acts">${p ? `<button class="btn ghost" data-act="emprestar" data-id="${p.id}">Emprestar</button><button class="btn" data-act="pagarPessoa" data-id="${p.id}">Registrar pagamento</button>` : ""}<span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`; },
  pagouEmp: d => { const l = by("lancamentos", d.id), p = l && by("pessoas", l.pessoaId); if (!p) return; if (!S.data.contas.length) return toast("Cadastre uma conta primeiro.");
    const falta = r2(l.valor - pagosEmp(l));
    openForm({ title: `${esc(p.nome)} pagou o empréstimo`, values: { valor: moneyIn(Math.max(0, falta)), data: hoje(), contaId: l.contaId },
      fields: [{ k: "valor", label: `Valor recebido (R$) — falta ${brl(Math.max(0, falta))}`, type: "money" }, { k: "data", label: "Data em que pagou", type: "date" }, { k: "contaId", label: "Entrou na conta", type: "select", options: optContas }],
      onSave: async v => { const valor = parseMoney(v.valor); if (valor <= 0 || !v.data) { toast("Informe o valor e a data."); return false; }
        await store.add("lancamentos", { tipo: "receita", descricao: `Pagamento do empréstimo — ${p.nome}`, valor, data: v.data, categoriaId: "", contaId: v.contaId, cartaoId: "", contaDestinoId: "", pessoaId: p.id, reembolso: true, emprestimoId: l.id, efetivada: true, recorrencia: "variavel" }); } }); },
  pagarPessoa: d => { const p = by("pessoas", d.id), c = contaPessoa(p.id); if (!S.data.contas.length) return toast("Cadastre uma conta primeiro.");
    openForm({ title: `Pagamento de ${esc(p.nome)}`, values: { valor: c.deve > 0 ? moneyIn(c.deve) : "", data: ymOf(hoje()) === S.mes ? hoje() : `${S.mes}-01` },
      fields: [{ k: "valor", label: `Valor recebido (R$) — deve ${brl(Math.max(0, c.deve))}`, type: "money" }, { k: "data", label: "Data", type: "date" }, { k: "contaId", label: "Entrou na conta", type: "select", options: optContas }],
      onSave: async v => { const valor = parseMoney(v.valor); if (valor <= 0 || !v.data) { toast("Informe valor e data."); return false; }
        await store.add("lancamentos", { tipo: "receita", descricao: `Pagamento de ${p.nome}`, valor, data: v.data, categoriaId: "", contaId: v.contaId, cartaoId: "", contaDestinoId: "", pessoaId: p.id, reembolso: true, efetivada: true, recorrencia: "variavel" }); } }); },
  estorno: d => { const c = by("cartoes", d.id), cand = S.data.lancamentos.filter(l => l.cartaoId === c.id && l.tipo === "despesa" && l.valor > 0).sort((a, b) => (fatMes(b) === S.mes) - (fatMes(a) === S.mes) || b.data.localeCompare(a.data)).slice(0, 80);
    if (!cand.length) return toast("Este cartão ainda não tem compras para estornar.");
    openForm({ title: `Estorno no ${esc(c.nome)}`, values: { id: cand[0].id, valor: "", onde: "compra" },
      fields: [{ k: "onde", label: "Como lançar", type: "select", options: [["compra", "Abater na própria compra (ainda está nesta fatura)"], ["credito", "Crédito na fatura de " + MESES[Number(S.mes.slice(5)) - 1].toLowerCase() + " (a compra já foi paga em fatura anterior)"]] },
        { k: "id", label: "Qual compra foi estornada", type: "select", options: cand.map(l => [l.id, `${dataBR(l.data).slice(0, 5)} · ${l.descricao}${l.parcelas > 1 ? ` ${l.parcela}/${l.parcelas}` : ""} · ${brl(l.valor)}`]) },
        { k: "valor", label: "Valor estornado (R$) — deixe vazio para estornar a compra toda", type: "money" }],
      onSave: async v => { const l = by("lancamentos", v.id); if (!l) return false; const est = v.valor ? parseMoney(v.valor) : l.valor;
        if (v.onde === "credito") { // compra paga em fatura anterior: entra como crédito (valor negativo) na fatura aberta, sem mexer na compra original
          const maxo = l.valorOrig ?? l.valor; if (!(est > 0) || est > maxo + 0.005) { toast(`Informe um valor entre R$ 0,01 e ${brl(maxo)}.`); return false; }
          const { id: _i, ...base } = l; delete base.faturaRef; delete base.importId; delete base.descOrig; delete base.grupoId; delete base.parcela; delete base.parcelas; delete base.km; delete base.litros; delete base.valorOrig; delete base.estornado; delete base.boletoId; delete base.boletoVenc;
          await store.add("lancamentos", { ...base, descricao: "Estorno: " + l.descricao, valor: -est, data: dataNoMes(S.mes, 1), faturaRef: S.mes, recorrencia: "variavel", efetivada: false, estornoDe: l.id });
          toast(`Crédito de ${brl(est)} lançado na fatura de ${MESES[Number(S.mes.slice(5)) - 1].toLowerCase()}.`); return; }
        if (!(est > 0) || est > l.valor + 0.005) { toast(`Informe um valor entre R$ 0,01 e ${brl(l.valor)}.`); return false; }
        await store.set("lancamentos", l.id, { ...l, valorOrig: l.valorOrig ?? l.valor, valor: r2(l.valor - est), estornado: r2((l.estornado || 0) + est) }); toast(`Estorno de ${brl(est)} registrado — a fatura foi abatida.`); } }); },
  importar: d => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".ofx,.qfx,.csv,.txt,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"; inp.style.display = "none"; inp.id = "impfile";
    inp.onchange = () => { const f = inp.files[0]; inp.remove(); if (f) importarArquivo(d.id, f).catch(err => toast("Não consegui ler o arquivo: " + err.message)); };
    document.getElementById("impfile")?.remove(); document.body.append(inp); inp.click(); },
  impTodas: () => { const algum = IMP.itens.some(x => x.on); IMP.itens.forEach(x => x.on = !algum && !x.credito); telaImportar(); },
  impAplicar: () => { const cId = $("#impcat").value, sg = $("#impsub").value.trim(); const vId = $("#impvei")?.value || ""; if (!cId && !sg && !vId) return toast("Escolha uma categoria, um subgrupo ou um veículo.");
    IMP.itens.filter(x => x.on).forEach(x => { if (cId) x.categoriaId = cId; if (sg) x.subgrupo = sg; if (vId) x.veiculoId = vId; }); telaImportar(); },
  impSalvar: async () => { if (IMP.salvando) return; const sel = IMP.itens.filter(x => x.on && !x.credito); if (!sel.length) return toast("Marque pelo menos uma compra (estornos e pagamentos não são importados como compra).");
    const ruim = sel.find(x => { const a = String(x.pA ?? "").trim(), t = String(x.pT ?? "").trim(); return (a || t) && !(Number(t) > 1 && Number(a) >= 1 && Number(a) <= Number(t)); });
    if (ruim) return toast(`Confira a parcela de "${ruim.nome}": informe o número e o total (ex.: 3 de 10).`);
    const novos = sel.map(x => { const p = Number(x.pT) > 1 ? [0, Math.floor(Number(x.pA)), Math.floor(Number(x.pT))] : null, parc = !!p, naFatura = IMP.modo === "fatura";
      // No modo "tudo nesta fatura", a parcela 9/10 de uma compra de fevereiro é lançada na data da 9ª parcela, não na data da compra
      let data = naFatura && parc && p[1] > 1 ? addMesData(x.data, p[1] - 1) : x.data;
      if (naFatura && data > `${S.mes}-31`) data = x.data;
      return { tipo: "despesa", descricao: x.nome.trim() || x.descOrig || "Compra no cartão", valor: x.valor, data, ...(data !== x.data ? { dataCompra: x.data } : {}), categoriaId: x.categoriaId || "", subgrupo: (x.subgrupo || "").trim(), contaId: "", cartaoId: IMP.cartaoId, contaDestinoId: "", pessoaId: x.pessoaId || "", ...(x.veiculoId ? { veiculoId: x.veiculoId } : {}), efetivada: true,
        recorrencia: parc ? "parcelada" : "variavel", ...(parc ? { parcela: Number(p[1]), parcelas: Number(p[2]) } : {}), importId: x.importId, descOrig: x.descOrig, ...(naFatura ? { faturaRef: S.mes } : {}) }; });
    const imp = IMP; imp.salvando = true;
    try {
      const prevIds = new Map(sel.filter(x => x.prev).map(x => [x.importId, x.prev])), conf = [], add = [];
      novos.forEach(n => { const pid = prevIds.get(n.importId), orig = pid && by("lancamentos", pid); if (orig) conf.push({ ...orig, valor: n.valor, importId: n.importId, descOrig: n.descOrig, projetada: false, ...(n.faturaRef ? { faturaRef: n.faturaRef } : {}) }); else add.push(n); });
      const extras = []; if (IMP.futuras) add.concat(conf).forEach(n => { if (n.parcelas > 1 && n.parcela < n.parcelas) extras.push(...faltantes(n, [...S.data.lancamentos, ...add, ...conf, ...extras])); });
      await emLotes(conf, c => store.set("lancamentos", c.id, c));
      await store.addMany("lancamentos", [...add, ...extras]);
      toast(`${novos.length} compras importadas (${brl(total(novos))})${extras.length ? ` e ${extras.length} parcelas futuras lançadas` : ""}.`); IMP = null; $("#modal").innerHTML = ""; }
    catch (err) { imp.salvando = false; toast("Não foi possível importar: " + (err.code || err.message)); } },
  selTog: d => { const q = selAn(), g = d.g; q[g].has(d.id) ? q[g].delete(d.id) : q[g].add(d.id); store.set("config", "analise", { p: [...q.p], v: [...q.v], f: [...q.f] }); },
  selLimpar: () => store.set("config", "analise", { p: [], v: [], f: [] }),
  selSub: d => { const P = periodo(), it = itensAn(P).filter(l => (l.categoriaId || "") === d.id), c = cat(d.id), mp = new Map(), cores = ["#4a9be0", "#f29a38", "#2e9e5b", "#9c6ade", "#e0564a", "#26a69a", "#ec6fa0", "#8d6e63", "#607d8b", "#fbc02d"];
    it.forEach(l => { const k = (l.subgrupo || "").trim() || "Sem subgrupo"; mp.set(k, (mp.get(k) || 0) + l.valor); }); const rows = [...mp].sort((a, b) => b[1] - a[1]), t = total(it);
    $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal"><h2>${c.icone} ${esc(c.nome)}</h2><div class="mut" style="margin-bottom:8px">Análise personalizada · ${P.nome} · ${brl(t)}</div>
    ${donut(rows.map(([n, v], i) => ({ nome: n, cor: cores[i % cores.length], v: r2(v) })), brl(t))}
    <div class="day">Lançamentos</div>${it.sort((a, b) => b.data.localeCompare(a.data)).map(l => linha(l)).join("")}
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`; },
  boletoEdit: d => formBoleto(d.id),
  boletoPagar: d => formPagarBoleto(d.id, d.d),
  boletoVer: d => { const b = by("boletos", d.id); if (!b) return; $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal"><h2>${esc(b.descricao)}</h2>${b.linha ? `<div class="f"><label>Linha digitável</label><div style="font-family:monospace;word-break:break-all;user-select:all">${esc(b.linha)}</div><button class="btn" data-act="boletoCopiar" data-id="${b.id}" data-t="linha" style="margin-top:8px">Copiar linha digitável</button></div>${BOL?.codigoBarras(b.linha) ? `<div class="f"><label>Código de barras (44 números)</label><div style="font-family:monospace;word-break:break-all;user-select:all">${BOL.codigoBarras(b.linha)}</div><button class="btn ghost" data-act="boletoCopiar" data-id="${b.id}" data-t="barras" style="margin-top:8px">Copiar código de barras</button></div>` : ""}` : ""}${b.img ? `<img src="${b.img}" alt="Boleto" style="max-width:100%;border-radius:10px;margin-top:10px">` : ""}<div class="acts" style="margin-top:12px"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`; },
  boletoCopiar: async d => { const b = by("boletos", d.id); try { const barras = d.t === "barras"; await navigator.clipboard.writeText(barras ? BOL.codigoBarras(b.linha) : (b.linha || "").replace(/\D/g, "")); toast(barras ? "Código de barras copiado (só números)." : "Linha digitável copiada (só números)."); } catch { toast("Não consegui copiar; toque e segure no número para copiar."); } },
  boletoNovo: () => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/pdf,image/*,.pdf"; inp.style.display = "none"; document.body.appendChild(inp);
    inp.onchange = () => { const f = inp.files[0]; inp.remove(); if (f) boletoArquivo(f); }; inp.click(); },
  boletoColar: async () => { try { for (const it of await navigator.clipboard.read()) { const t = it.types.find(x => x === "application/pdf" || x.startsWith("image/")); if (t) return boletoArquivo(new File([await it.getType(t)], t === "application/pdf" ? "boleto.pdf" : "boleto.png", { type: t })); }
      const txt = await navigator.clipboard.readText(); if (!boletoTexto(txt)) toast("Não achei um boleto na área de transferência. Copie o PDF, a imagem ou a linha digitável."); } catch { toast("Não consegui ler a área de transferência. Toque em “+ novo” para escolher o arquivo."); } },
  fixTab: d => { try { localStorage.setItem("fixTab", d.v); } catch {} render(); },
  rkTodas: () => { try { localStorage.setItem("rkTodas", localStorage.getItem("rkTodas") === "1" ? "0" : "1"); } catch {} render(); },
  anModo: d => { try { localStorage.setItem("anFat", d.v); } catch {} render(); },
  rkModo: d => { try { localStorage.setItem("rkFat", d.v); } catch {} render(); },
  detConta: d => { const c = by("contas", d.id), rec = d.t === "rec", ini = d.ini, fim = d.fim, tp = rec ? "receita" : "despesa";
    const noP = l => !l.cartaoId && l.tipo === tp && l.contaId === c.id && l.data >= ini && l.data <= fim, ls = S.data.lancamentos.filter(noP), ok = ls.filter(l => l.efetivada), prev = ls.filter(l => !l.efetivada);
    const fats = rec ? [] : S.data.cartoes.flatMap(k => Object.entries(k.pagas || {}).filter(([, p]) => p.contaId === c.id && p.data >= ini && p.data <= fim).map(([ym, p]) => ({ k, ym, p })));
    const tot = r2(total(ok) + fats.reduce((a, x) => a + x.p.valor, 0)), rk = porCategoria(ok);
    $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal" style="max-width:540px"><h2>${esc(c.nome)} — ${rec ? "Receitas" : "Despesas"}</h2><div class="mut" style="margin-bottom:8px">${ini.slice(0, 7) === fim.slice(0, 7) && ini.slice(8) === "01" ? MESES[Number(ini.slice(5, 7)) - 1] + " " + ini.slice(0, 4) : ini === fim ? dataBR(ini) : dataBR(ini) + " a " + dataBR(fim)}</div>
    <div class="sum" style="justify-content:flex-start;margin:0 0 10px"><span>${ok.length + fats.length} ${ok.length + fats.length === 1 ? "lançamento" : "lançamentos"}</span><span>total ${rec ? "recebido" : "pago"} <b class="${rec ? "pos" : "neg"}">${brl(tot)}</b></span>${prev.length ? `<span>previsto: <b>${brl(total(prev))}</b></span>` : ""}</div>
    ${rk.length > 1 ? `<div style="margin-bottom:8px">${barras(rk)}</div>` : ""}
    ${[...ok.map(l => ({ data: l.data, h: linha(l) })), ...fats.map(x => ({ data: x.p.data, h: `<div class="row" data-act="irCartao" data-id="${x.k.id}">${av("💳", x.k.cor)}<div class="tx"><div>Pagamento da fatura ${esc(x.k.nome)}</div><small>Fatura de ${MESES[Number(x.ym.slice(5)) - 1].toLowerCase()} ${x.ym.slice(0, 4)}</small></div><b class="neg">${brl(x.p.valor)}</b></div>` }))].sort((a, b) => b.data.localeCompare(a.data)).map(x => `<div class="day" style="padding:8px 4px 0">${dataBR(x.data)}</div>${x.h}`).join("") || '<div class="empty">Nenhum lançamento efetivado neste período.</div>'}
    ${prev.length ? `<div class="day">Previstos (ainda não ${rec ? "recebidos" : "pagos"})</div>${prev.sort((a, b) => a.data.localeCompare(b.data)).map(l => linha(l)).join("")}` : ""}
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Fechar</button></div></div></div>`; },
  "fechar-mes": d => formFechamento(d.ym), verFech: d => verFechamento(d.ym),
  prefs: () => formPrefs(), diagnostico: () => abrirDiagnostico(), parcelas: () => abrirParcelas(),
  parGerar: async () => { if (!PAR || PAR.salvando) return; const novos = PAR.filter(x => x.on).flatMap(x => x.novos); if (!novos.length) return toast("Marque pelo menos uma compra.");
    const par = PAR; par.salvando = true;
    try { await store.addMany("lancamentos", novos); PAR = null; $("#modal").innerHTML = ""; toast(`${novos.length} parcelas criadas.`); } catch (err) { par.salvando = false; toast("Não foi possível criar: " + (err.code || err.message)); } },
  edPainel: () => { S.edPainel = !S.edPainel; render(); },
  wHide: d => salvarPainel({ oculto: [...new Set([...(layoutP().oculto || []), d.id])] }), wShow: d => salvarPainel({ oculto: (layoutP().oculto || []).filter(x => x !== d.id) }),
  wReset: () => store.set("config", painelChave(), { ordem: [], w: {}, h: {}, oculto: [] }),
  wMove: d => { const ids = [...$$(".dash2 .wd")].map(n => n.dataset.w), i = ids.indexOf(d.id), j = i + Number(d.d); if (i < 0 || j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; salvarPainel({ ordem: [...ids, ...(layoutP().ordem || []).filter(x => !ids.includes(x))] }); },
  delParc: async d => { const o = by("lancamentos", d.id); if (!o) return; const mesma = l => l.parcelas === o.parcelas && l.parcela && ((o.grupoId && l.grupoId === o.grupoId) || chaveSerie(l) === chaveSerie(o));
    const ids = (d.m === "uma" ? [o] : S.data.lancamentos.filter(l => l.id === o.id || (l.tipo === "despesa" && mesma(l) && (d.m === "todas" || l.parcela >= o.parcela)))).map(l => l.id);
    await store.del("lancamentos", ids); $("#modal2").innerHTML = ""; $("#modal").innerHTML = ""; toast(ids.length === 1 ? "Parcela excluída." : `${ids.length} parcelas excluídas.`); },
  fechar2: (d, e) => { if (d.force || e.target.classList.contains("ov")) $("#modal2").innerHTML = ""; }, verNota: d => { const l = by("lancamentos", d.id); if (l?.nota) verNotaImg(l.nota, l.descricao); },
  fechar: (d, e) => { if (d.force || e.target.classList.contains("ov")) { $("#modal").innerHTML = ""; IMP = null; } },
  dark: () => { const on = document.documentElement.classList.toggle("dark"); try { localStorage.setItem("mf-dark", on ? "1" : "0"); } catch (e) {} render(); },
  dxPal: () => dxPalAbrir(), dxPalFecha: () => dxPalFechar(),
  dxMe: () => $("#dxpop")?.classList.toggle("on"),
  dxFoto: () => { $("#dxpop")?.classList.remove("on"); $("#dxfile")?.click(); },
  dxFotoDel: async () => { $("#dxpop")?.classList.remove("on"); await store.set("config", "perfil", { ...(by("config", "perfil") || {}), foto: "" }); toast("Foto removida."); },
  dxNome: async () => { $("#dxpop")?.classList.remove("on"); const pf = by("config", "perfil") || {}, n = prompt("Seu nome", pf.nome || S.user?.displayName || "Gabriel Carvalho"); if (n && n.trim()) { await store.set("config", "perfil", { ...pf, nome: n.trim() }); toast("Nome atualizado."); } },
  modelo: async d => { await salvarTemas({ modelo: d.id === "dashral" ? "dashral" : "" }); render(); toast(d.id === "dashral" ? "Modelo Dashral ligado no Início." : "Modelo Padrão no Início."); },
  tema: async d => { if (d.id === "padrao" || temasTodos().some(t => t.id === d.id)) { await salvarTemas({ ativo: d.id === "padrao" ? "" : d.id }); sincronizarTema(); render(); } },
  temaDel: async (d, e) => { e.stopPropagation(); await salvarTemas({ lista: (temasSalvos().lista || []).filter(t => t.id !== d.id), ativo: temasSalvos().ativo === d.id ? "" : temasSalvos().ativo }); sincronizarTema(); render(); toast("Tema excluído."); },
  temaGraf: async () => { if (temaAtivo()?.graf) return toast("Este tema já vem com animações."); await salvarTemas({ graficos: !temasSalvos().graficos }); sincronizarTema(); render(); },
  temaModelo: async () => { const txt = JSON.stringify(TEMA_MODELO, null, 1); try { await navigator.clipboard.writeText(txt); toast("Formato copiado. Cole no Claude."); } catch (e) { $("#modal2").innerHTML = `<div class="ov" data-act="fechar2"><div class="modal"><h2>Formato do tema</h2><textarea style="width:100%;height:220px;font:12px monospace">${esc(txt)}</textarea><div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar2" data-force="1">Fechar</button></div></div></div>`; } },
  temaImp: () => { $("#modal2").innerHTML = `<div class="ov" data-act="fechar2"><div class="modal"><h2>Importar tema</h2><div class="mut" style="font-size:13px;margin-bottom:8px">Cole aqui o código do tema gerado pelo Claude.</div><textarea id="tema-txt" style="width:100%;height:220px;font:12px monospace" placeholder='{ "nome": "...", "claro": {...}, "escuro": {...}, "css": "..." }'></textarea><div class="acts"><button class="btn ghost" data-act="fechar2" data-force="1">Cancelar</button><span class="sp"></span><button class="btn" data-act="temaSalvarImp">Salvar e aplicar</button></div></div></div>`; },
  temaSalvarImp: async () => { let t; try { t = JSON.parse($("#tema-txt").value); } catch (e) { return toast("Código inválido. Cole o JSON completo."); }
    if (!t || typeof t !== "object" || !t.nome) return toast("O tema precisa ter um nome.");
    const novo = { id: "t" + Date.now().toString(36), nome: String(t.nome).slice(0, 40), claro: t.claro || {}, escuro: t.escuro || {}, css: String(t.css || "").slice(0, 20000) };
    await salvarTemas({ lista: [...(temasSalvos().lista || []), novo], ativo: novo.id }); sincronizarTema(); $("#modal2").innerHTML = ""; render(); toast("Tema aplicado."); },
  csv: exportarCSV, backup: exportarBackup,
  sair: () => S.demo ? location.reload() : sairLimpando(fb)
};
document.addEventListener("click", e => { const t = e.target.closest("[data-act]"); if (!t || t.closest("form.modal")) return; e.stopPropagation(); A[t.dataset.act]?.(t.dataset, e); });
document.addEventListener("input", e => { if (e.target.id === "busca") { S.busca = e.target.value; $("#lista").innerHTML = listaLanc(); } });

/* ---------- importar OFX / CSV no cartão ---------- */
const impData = t => { if (t instanceof Date) { if (isNaN(t)) return ""; const d = new Date(t.getTime() + 12 * 3600e3); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; } t = String(t ?? "").trim(); let m;
  if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t))) return `${m[1]}-${m[2]}-${m[3]}`;
  if ((m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(t))) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${pad(m[2])}-${pad(m[1])}`;
  if ((m = /^(\d{4})(\d{2})(\d{2})/.exec(t))) return `${m[1]}-${m[2]}-${m[3]}`;
  return ""; };
const impValor = t => { if (typeof t === "number") return r2(t); if (t instanceof Date) return NaN; t = String(t ?? "").replace(/[R$\s"]/g, ""); if (!/\d/.test(t)) return NaN; const neg = /^-|-$|^\(.*\)$/.test(t); t = t.replace(/[()\-+]/g, "");
  const v = t.lastIndexOf(","), p = t.lastIndexOf(".");
  if (v >= 0 && p >= 0) t = v > p ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  else if (v >= 0) t = t.replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = parseFloat(t); return isFinite(n) ? r2(neg ? -n : n) : NaN; };
function lerOFX(txt) {
  const tag = (b, n) => (new RegExp("<" + n + ">([^<\\r\\n]*)", "i").exec(b) || [])[1]?.trim() || "";
  return txt.split(/<STMTTRN>/i).slice(1).map(b => ({ data: impData(tag(b, "DTPOSTED")), valor: impValor(tag(b, "TRNAMT")), nome: tag(b, "MEMO") || tag(b, "NAME"), fit: tag(b, "FITID") })).filter(x => x.data && isFinite(x.valor));
}
function lerCSV(txt) {
  const linhas = txt.replace(/^\ufeff/, "").split(/\r?\n/).filter(l => l.trim()); if (!linhas.length) return [];
  const sep = [";", "\t", ","].map(d => [d, linhas[0].split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const cel = l => { const out = []; let c = "", q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === sep) { out.push(c); c = ""; } else c += ch; } out.push(c); return out.map(x => x.trim()); };
  return tabelaParaItens(linhas.map(cel));
}
// Recebe linhas (listas de células) de um CSV ou planilha e acha as colunas de data, descrição e valor
function tabelaParaItens(rows) {
  const txt = c => (c instanceof Date ? "" : String(c ?? "")).trim(), reD = /^data|date|^dt/, reV = /^valor$|amount|valor.*r\$|^valor|montante/, reN = /descri|title|hist|estabelec|lan[çc]amento|memo|nome|name|movimenta/;
  let ic = rows.findIndex(r => r.some(c => reD.test(txt(c).toLowerCase())) && r.some(c => reV.test(txt(c).toLowerCase())));
  const temCab = ic >= 0, cab = temCab ? rows[ic].map(c => txt(c).toLowerCase()) : [], acha = (re, nao) => cab.findIndex(c => re.test(c) && !(nao && nao.test(c)));
  const corpo = (temCab ? rows.slice(ic + 1) : rows).filter(r => r.some(c => impData(c))), am = corpo[0] || [];
  const reFora = /us\$|usd|d[oó]lar|cota[çc]/, rePort = /nome no cart|portador|titular|final do cart|cart[aã]o$/;
  let iD = acha(reD), iN = acha(/descri/, rePort), iV = acha(/valor.*(r\$|reais|brl)/, reFora);
  if (iN < 0) iN = acha(reN, rePort); if (iV < 0) iV = acha(reV, reFora);
  const iP = acha(/^parcela/), iT = acha(/nome no cart|portador|titular/), iF = acha(/final do cart/);
  if (iD < 0) iD = am.findIndex(c => impData(c));
  const pareceValor = c => typeof c === "number" || (isFinite(impValor(c)) && /[.,]\d{2}$|^-?\d+$/.test(txt(c).replace(/[R$\s]/g, "")));
  if (iV < 0) { for (let k = am.length - 1; k >= 0; k--) if (k !== iD && pareceValor(am[k])) { iV = k; break; } }
  if (iN < 0) iN = am.map((c, k) => [k, k === iD || k === iV ? -1 : txt(c).length]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1;
  if (iD < 0 || iV < 0) return [];
  return corpo.map(r => ({ data: impData(r[iD]), valor: impValor(r[iV]), nome: txt(r[iN]), fit: "", parc: iP >= 0 ? txt(r[iP]) : "", obs: [iT >= 0 ? txt(r[iT]) : "", iF >= 0 && txt(r[iF]) ? "final " + txt(r[iF]) : ""].filter(Boolean).join(" · ") })).filter(x => x.data && isFinite(x.valor) && x.valor !== 0);
}
async function lerPlanilha(buf) {
  const X = await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs"), wb = X.read(buf, { type: "array", cellDates: true });
  let melhor = [];
  for (const n of wb.SheetNames) { const it = tabelaParaItens(X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: "" })); if (it.length > melhor.length) melhor = it; }
  return melhor;
}
let IMP = null;
async function importarArquivo(cartaoId, file) {
  const buf = await file.arrayBuffer(), b = new Uint8Array(buf.slice(0, 4)), planilha = /\.xlsx?$|\.xlsm$|\.ods$/i.test(file.name) || (b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf); let txt = "";
  if (!planilha) { try { txt = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { txt = new TextDecoder("windows-1252").decode(buf); } }
  const ofx = !planilha && /<OFX>|<STMTTRN>/i.test(txt); let bruto;
  if (planilha) { toast("Lendo a planilha…"); try { bruto = await lerPlanilha(buf); } catch (e) { return toast("Não consegui abrir a planilha (precisa de internet na primeira vez): " + e.message); } }
  else bruto = ofx ? lerOFX(txt) : lerCSV(txt);
  if (!bruto.length) return toast("Não encontrei compras neste arquivo. Envie o OFX, CSV ou XLS da fatura.");
  const negs = bruto.filter(x => x.valor < 0).length, compraNeg = ofx ? negs > 0 : negs > bruto.length / 2;
  const norm = t => t.toLowerCase().replace(/\s+/g, " ").trim(), hist = new Map();
  S.data.lancamentos.forEach(l => { if (l.descOrig) hist.set(norm(l.descOrig), l); });
  const doCartao = S.data.lancamentos.filter(l => l.cartaoId === cartaoId);
  bruto.forEach(x => { x.nome = String(x.nome || "").replace(/\s+/g, " ").trim(); }); const casados = new Set();
  IMP = { cartaoId, arquivo: file.name, modo: "fatura", futuras: true, itens: bruto.map(x => {
    const pm = /(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})/.exec(x.parc || "") || /(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})/.exec(x.nome), parcela = pm && Number(pm[1]) <= Number(pm[2]) && Number(pm[2]) > 1 ? [Number(pm[1]), Number(pm[2])] : null;
    const credito = compraNeg ? x.valor > 0 : x.valor < 0, valor = Math.abs(x.valor), importId = x.fit || `${x.data}|${valor}|${norm(x.nome)}${parcela ? "|" + parcela.join("/") : ""}`, h = hist.get(norm(x.nome));
    // parcela que já existe (projetada, lançada à mão ou criada pelas "parcelas futuras"): vira a confirmação dela, não uma duplicata
    const mesmoNome = l => { const a = baseNome(l.descOrig || l.descricao), c = baseNome(x.nome); return a === c || baseNome(l.descricao) === c || (a.length > 3 && c.length > 3 && (a.includes(c) || c.includes(a))); };
    const prev = parcela ? doCartao.filter(l => l.parcela === parcela[0] && l.parcelas === parcela[1] && l.importId !== importId && mesmoNome(l) && Math.abs(l.valor - valor) <= 1).sort((u, v) => (v.projetada ? 1 : 0) - (u.projetada ? 1 : 0))[0] : null;
    const dupL = prev ? null : doCartao.find(l => l.importId === importId || ((l.dataCompra || l.data) === x.data && l.valor === valor && norm(l.descOrig || l.descricao) === norm(x.nome))), dup = !!dupL; if (prev || dupL) casados.add((prev || dupL).id);
    const talvez = !dup && !prev && !credito && doCartao.some(l => (l.dataCompra || l.data) === x.data && l.valor === valor && !(parcela && l.parcela && l.parcela !== parcela[0]));
    return { on: !credito && !dup && !talvez, credito, dup, prev: prev?.id || "", talvez, parcela, pA: parcela ? parcela[0] : "", pT: parcela ? parcela[1] : "", obs: x.obs || "", data: x.data, valor, descOrig: x.nome, nome: h?.descricao || x.nome, categoriaId: h?.categoriaId || "", subgrupo: h?.subgrupo || "", pessoaId: h?.pessoaId || "", importId };
  }).sort((a, b) => a.data.localeCompare(b.data)) };
  // conferência: o que o app tem nesta fatura e não veio no arquivo (e vice-versa na soma)
  IMP.soApp = doCartao.filter(l => l.tipo === "despesa" && fatMes(l) === S.mes && !casados.has(l.id)).sort((a, b) => a.data.localeCompare(b.data));
  IMP.estornos = IMP.itens.filter(x => x.credito && !/pagamento/i.test(x.descOrig)).map(x => ({ ...x, orig: doCartao.find(l => l.tipo === "despesa" && Math.abs(l.valor - x.valor) < 0.005) }));
  IMP.totApp = r2(doCartao.filter(l => l.tipo === "despesa" && fatMes(l) === S.mes).reduce((a, l) => a + l.valor, 0));
  IMP.totArq = r2(IMP.itens.reduce((a, x) => a + (x.credito ? (/pagamento/i.test(x.descOrig) ? 0 : -x.valor) : x.valor), 0)); // pagamento da fatura anterior não abate a fatura nova
  telaImportar();
}
/* ---------- Parcelas restantes ---------- */
const baseNome = t => String(t || "").toLowerCase().replace(/\d{1,2}\s*(\/|de)\s*\d{1,2}/g, " ").replace(/\bparc(ela)?\.?\b/g, " ").replace(/\s+/g, " ").trim();
const chaveSerie = l => [l.cartaoId || l.contaId || "", baseNome(l.descOrig || l.descricao), l.parcelas].join("|");
// Parcelas que faltam de uma compra: da seguinte à atual até a última, uma por mês (as que já existem não se repetem)
function faltantes(base, existentes) {
  const tem = new Set(existentes.filter(x => chaveSerie(x) === chaveSerie(base)).map(x => x.parcela)), gid = base.grupoId || uid(), out = [];
  for (let n = base.parcela + 1; n <= base.parcelas; n++) {
    if (tem.has(n)) continue; const k = n - base.parcela, { id, importId, ...r } = base;
    out.push({ ...r, descricao: String(r.descricao || "").replace(/\s*(parc(ela)?\.?\s*)?\d{1,2}\s*(\/|de)\s*\d{1,2}/i, "").trim() || r.descricao, grupoId: gid, parcela: n, parcelas: base.parcelas, recorrencia: "parcelada", projetada: true, efetivada: true, data: addMesData(base.data, k), ...(base.faturaRef ? { faturaRef: addMes(base.faturaRef, k) } : {}) });
  }
  return out;
}
function seriesPendentes() {
  const m = new Map(); S.data.lancamentos.filter(l => l.tipo === "despesa" && l.parcelas > 1 && l.parcela >= 1 && l.parcela <= l.parcelas && !l.emprestimo).forEach(l => { const k = chaveSerie(l); (m.get(k) || m.set(k, []).get(k)).push(l); });
  return [...m.values()].map(g => { const base = g.reduce((a, b) => b.parcela > a.parcela ? b : a); return { base, novos: faltantes(base, g) }; }).filter(x => x.novos.length).sort((a, b) => a.base.descricao.localeCompare(b.base.descricao));
}
let PAR = null;
function abrirParcelas() {
  PAR = seriesPendentes().map(x => ({ ...x, on: true }));
  const nm = x => { const k = by("cartoes", x.base.cartaoId); return k ? "💳 " + k.nome : by("contas", x.base.contaId)?.nome || ""; };
  $("#modal").innerHTML = `<div class="ov" data-act="fechar"><div class="modal imp" style="max-width:640px"><h2>Gerar parcelas restantes</h2>
    <div class="mut" style="margin-bottom:10px">${PAR.length ? "Compras parceladas que já estão lançadas, mas sem as parcelas dos próximos meses. Marque as que quer completar." : "✅ Todas as compras parceladas já têm as parcelas dos próximos meses."}</div>
    <div class="implist">${PAR.map((x, i) => `<div class="impi" data-i="${i}"><label class="impck"><input type="checkbox" data-par="${i}" checked> <span>${esc(x.base.descricao)}</span></label><b class="neg">${brl(x.base.valor)}</b><span class="mut">${nm(x)} · ${x.base.parcela}/${x.base.parcelas} → +${x.novos.length} (até ${dataBR(x.novos[x.novos.length - 1].data).slice(3)})</span></div>`).join("")}</div>
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Cancelar</button>${PAR.length ? `<button class="btn" data-act="parGerar">Criar parcelas</button>` : ""}</div></div></div>`;
}
document.addEventListener("input", e => { if (PAR && e.target.dataset.par != null) PAR[Number(e.target.dataset.par)].on = e.target.checked; });
function impResumo() { const m = IMP.itens.filter(x => x.on); return `${m.length} de ${IMP.itens.length} marcadas · total ${brl(total(m))}`; }
function telaImportar() {
  const c = by("cartoes", IMP.cartaoId), cats = optCats("despesa"), ps = [...S.data.pessoas].sort((a, b) => a.nome.localeCompare(b.nome)), mes = `${MESES[Number(S.mes.slice(5)) - 1].toLowerCase()} de ${S.mes.slice(0, 4)}`;
  const selCat = (v, attr) => `<select ${attr}><option value="">— categoria —</option>${cats.map(([k, n]) => `<option value="${k}" ${k === v ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
  $("#modal").innerHTML = `<div class="ov"><div class="modal imp"><h2>Importar para ${esc(c.nome)}</h2>
    <div class="sum" style="justify-content:flex-start;margin:0 0 10px">${esc(IMP.arquivo)} · <b id="impres">${impResumo()}</b></div>
    <div class="f"><label for="impmodo">Em qual fatura lançar</label><select id="impmodo" data-impg="modo"><option value="fatura" ${IMP.modo === "fatura" ? "selected" : ""}>Tudo na fatura de ${mes} (mês selecionado no topo)</option><option value="data" ${IMP.modo === "data" ? "selected" : ""}>Pela data de cada compra e o dia de fechamento</option></select></div>
    <label class="impck" style="margin:0 0 10px;display:flex;gap:8px;align-items:center"><input type="checkbox" data-impfut ${IMP.futuras ? "checked" : ""}> <span>Lançar também as parcelas restantes das compras parceladas (nas próximas faturas)</span></label><div class="impbar"><span>Aplicar às marcadas:</span>${selCat("", 'id="impcat"')}<input id="impsub" type="text" placeholder="Subgrupo" autocomplete="off">${S.data.veiculos.length ? `<select id="impvei"><option value="">🚗 Veículo…</option>${S.data.veiculos.map(v => `<option value="${v.id}">${esc(v.nome)}</option>`).join("")}</select>` : ""}<button class="btn ghost" data-act="impAplicar">Aplicar</button><button class="btn ghost" data-act="impTodas">Marcar / desmarcar todas</button></div>
    ${IMP.totApp != null ? `<div class="card" style="margin:0 0 10px;padding:10px 12px"><b>Conferência com a fatura de ${mes}</b><div class="mut" style="font-size:13px;margin-top:4px">Arquivo: <b>${brl(IMP.totArq)}</b> · Já no app: <b>${brl(IMP.totApp)}</b>${IMP.soApp.length ? "" : " · nada sobrando no app"}</div>${IMP.estornos.length ? `<div style="font-size:13px;margin-top:6px"><b>Estornos no arquivo (${IMP.estornos.length} · ${brl(r2(IMP.estornos.reduce((a, x) => a + x.valor, 0)))}):</b>${IMP.estornos.map(x => `<div style="padding:2px 0">${dataBR(x.data)} · ${esc(x.descOrig)} · ${brl(x.valor)} — ${x.orig ? `a compra correspondente no app é <b>${esc(x.orig.descricao)}</b> (${dataBR(x.orig.data)}); apague-a para a fatura bater` : "não achei a compra de mesmo valor no app"}</div>`).join("")}</div>` : ""}${IMP.soApp.length ? `<div style="font-size:13px;margin-top:6px"><b>Só no app, não está no arquivo (${IMP.soApp.length} · ${brl(total(IMP.soApp))}):</b>${IMP.soApp.map(l => `<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0"><span>${dataBR(l.data)} · ${esc(l.descricao)}${l.parcelas > 1 ? ` ${l.parcela}/${l.parcelas}` : ""}${l.projetada ? " <small class=mut>(prevista)</small>" : ""}</span><span>${brl(l.valor)}</span></div>`).join("")}</div>` : ""}</div>` : ""}
    <div class="implist">${IMP.itens.map((x, i) => `<div class="impi ${x.on ? "" : "off"}" data-i="${i}">
      <label class="impck"><input type="checkbox" data-imp="on" ${x.on ? "checked" : ""}> <span>${dataBR(x.data)}</span></label><b class="${x.credito ? "pos" : "neg"}">${brl(x.valor)}</b>
      ${x.prev ? '<span class="tag" style="background:#5b6ee0" title="Esta parcela já estava prevista; será confirmada com o valor da fatura">Parcela prevista</span>' : x.dup ? '<span class="tag" style="background:#f29a38">Já importada</span>' : x.talvez ? '<span class="tag" style="background:#f29a38" title="Já existe neste cartão uma compra com a mesma data e o mesmo valor">Possível repetida</span>' : x.credito ? `<span class="tag" style="background:#2e9e5b" title="${/pagamento/i.test(x.descOrig) ? "Pagamento da fatura anterior: não entra na fatura nova" : "Estorno: abate a fatura. Remova no app a compra original, se estiver lançada"}">${/pagamento/i.test(x.descOrig) ? "Pagamento" : "Estorno"}</span>` : "<span></span>"}
      <input class="impn" type="text" data-imp="nome" value="${esc(x.nome)}" title="Nome original: ${esc(x.descOrig)}" autocomplete="off">
      <div class="impp"><span>Parcela</span><input type="number" inputmode="numeric" min="1" data-imp="pA" value="${esc(x.pA)}" placeholder="nº" aria-label="Número da parcela"><span>de</span><input type="number" inputmode="numeric" min="1" data-imp="pT" value="${esc(x.pT)}" placeholder="total" aria-label="Total de parcelas">${x.obs ? `<small>${esc(x.obs)}</small>` : ""}</div>
      ${selCat(x.categoriaId, 'data-imp="categoriaId"')}<input type="text" data-imp="subgrupo" value="${esc(x.subgrupo)}" placeholder="Subgrupo" autocomplete="off">
      ${ps.length ? `<select data-imp="pessoaId"><option value="">Eu</option>${ps.map(p => `<option value="${p.id}" ${p.id === x.pessoaId ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select>` : ""}${S.data.veiculos.length ? `<select data-imp="veiculoId"><option value="">🚗 Sem veículo</option>${S.data.veiculos.map(v => `<option value="${v.id}" ${v.id === x.veiculoId ? "selected" : ""}>${esc(v.nome)}</option>`).join("")}</select>` : ""}</div>`).join("")}</div>
    <div class="acts"><span class="sp"></span><button class="btn ghost" data-act="fechar" data-force="1">Cancelar</button><button class="btn" data-act="impSalvar">Importar marcadas</button></div></div></div>`;
}
document.addEventListener("input", e => {
  if (!IMP) return; const t = e.target;
  if (t.dataset.impfut != null) { IMP.futuras = t.checked; return; }
  if (t.dataset.impg) { IMP[t.dataset.impg] = t.value; return; }
  const k = t.dataset.imp, row = t.closest(".impi"); if (!k || !row) return;
  const x = IMP.itens[Number(row.dataset.i)]; x[k] = t.type === "checkbox" ? t.checked : t.value;
  if (k === "on") { row.classList.toggle("off", !x.on); $("#impres").textContent = impResumo(); }
});

document.addEventListener("pointerdown", e => {
  const g = e.target.closest(".grip"); if (!g) return;
  e.preventDefault();
  const pc = g.closest(".pcard");
  if (pc) {
    pc.classList.add("drag"); document.body.classList.add("arrastando");
    let ult = e, vivo = true; const main = $("#main");
    const rolar = () => { if (!vivo) return; const r = main.getBoundingClientRect(), y = ult.clientY, v = y > r.bottom - 70 ? 14 : y < r.top + 50 ? -14 : 0;
      if (v) { const antes = main.scrollTop; main.scrollTop += v; if (main.scrollTop !== antes) move(ult); } requestAnimationFrame(rolar); };
    requestAnimationFrame(rolar);
    const move = ev => { ult = ev;
      const el = document.elementFromPoint(ev.clientX, ev.clientY), grp = el?.closest(".pgrp"); if (!grp) return;
      const alvo = el.closest(".pcard");
      if (alvo && alvo !== pc) { const b = alvo.getBoundingClientRect(); grp.insertBefore(pc, ev.clientX < b.left + b.width / 2 ? alvo : alvo.nextSibling); }
      else if (!alvo && pc.parentNode !== grp) grp.insertBefore(pc, grp.querySelector(".vazio"));
    };
    const fim = () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", fim); window.removeEventListener("pointercancel", fim);
      vivo = false; pc.classList.remove("drag"); document.body.classList.remove("arrastando");
      const mud = [];
      document.querySelectorAll(".pgrp").forEach(grp => [...grp.querySelectorAll(".pcard")].forEach((c, i) => { const p = by("pessoas", c.dataset.id); if (p && (p.ordem !== i || grupoDe(p) !== grp.dataset.grupo || p.grupo !== grp.dataset.grupo)) mud.push(store.set("pessoas", p.id, { ...p, ordem: i, grupo: grp.dataset.grupo })); }));
      Promise.all(mud).then(() => render()).catch(err => toast("Não foi possível salvar: " + (err.code || err.message)));
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", fim); window.addEventListener("pointercancel", fim);
    return;
  }
  const ar = g.closest(".arow");
  if (ar) {
    ar.classList.add("drag"); document.body.classList.add("arrastando");
    const move = ev => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY), grp = el?.closest(".agrp"); if (!grp) return;
      const alvo = el.closest(".arow");
      if (alvo && alvo !== ar) { const b = alvo.getBoundingClientRect(); grp.insertBefore(ar, ev.clientY < b.top + b.height / 2 ? alvo : alvo.nextSibling); }
      else if (!alvo && ar.parentNode !== grp) grp.insertBefore(ar, grp.querySelector(".vazio"));
    };
    const fim = () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", fim); window.removeEventListener("pointercancel", fim);
      ar.classList.remove("drag"); document.body.classList.remove("arrastando");
      const cfg = ar.closest(".agrp").dataset.cfg, mp = { ...(by("config", cfg)?.map || {}) };
      document.querySelectorAll(".agrp").forEach(grp => { const vistos = new Set(); [...grp.querySelectorAll(".arow")].forEach(r => { if (vistos.has(r.dataset.key)) return; mp[r.dataset.key] = { g: grp.dataset.g, o: vistos.size }; vistos.add(r.dataset.key); }); });
      store.set("config", cfg, { map: mp }).then(() => render()).catch(err => toast("Não foi possível salvar: " + (err.code || err.message)));
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", fim); window.addEventListener("pointercancel", fim);
    return;
  }
  const tr = g.closest("tr"), tb = tr.parentNode; tr.classList.add("drag");
  const move = ev => {
    const alvo = [...tb.children].filter(r => r !== tr).find(r => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
    if (alvo) { if (tr.nextSibling !== alvo) tb.insertBefore(tr, alvo); } else if (tb.lastChild !== tr) tb.appendChild(tr);
  };
  const fim = () => {
    window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", fim); window.removeEventListener("pointercancel", fim);
    tr.classList.remove("drag");
    Promise.all([...tb.children].map((r, i) => { const c = by("contas", r.dataset.id); return c && c.ordem !== i ? store.set("contas", c.id, { ...c, ordem: i }) : null; }))
      .catch(err => toast("Não foi possível salvar a ordem: " + (err.code || err.message)));
  };
  window.addEventListener("pointermove", move); window.addEventListener("pointerup", fim); window.addEventListener("pointercancel", fim);
});

/* ---------- login ---------- */
const ERROS = { "auth/invalid-credential": "E-mail ou senha incorretos.", "auth/invalid-email": "E-mail inválido.", "auth/email-already-in-use": "Este e-mail já tem conta. Use Entrar.", "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.", "auth/missing-password": "Digite a senha.", "auth/too-many-requests": "Muitas tentativas. Tente mais tarde.", "auth/network-request-failed": "Sem conexão com a internet.", "auth/operation-not-allowed": "O login com Google ainda não foi ativado no Firebase.", "auth/unauthorized-domain": "Este endereço ainda não está liberado para o login com Google.", "auth/popup-blocked": "O navegador bloqueou a janela do Google. Libere pop-ups e tente de novo.", "auth/account-exists-with-different-credential": "Este e-mail já tem conta com outro tipo de login." };
const G_LOGO = `<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.7l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;
// Login com a conta Google: abre a janela do Google; se o navegador bloquear, vai pela página inteira (redirect)
async function entrarGoogle(fb, err) {
  const p = new fb.A.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
  try { await fb.A.signInWithPopup(fb.auth, p); }
  catch (e) {
    if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
    if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") { try { return await fb.A.signInWithRedirect(fb.auth, p); } catch (e2) { return err(e2); } }
    err(e);
  }
}
function telaLogin(msg = "") {
  $("#root").innerHTML = `<div class="login"><form class="card"><div class="logo">${LOGO}<span>meu<b>financeiro</b></span></div>
    <div class="f"><label for="em">E-mail</label><input id="em" type="email" autocomplete="username" required></div>
    <div class="f"><label for="pw">Senha</label><input id="pw" type="password" autocomplete="current-password" required></div>
    <div class="err" id="err">${esc(msg)}</div><button class="btn">Entrar</button>
    <div class="ou"><span>ou</span></div><button type="button" class="btn-google" id="google">${G_LOGO}Entrar com Google</button>
    <div class="alt" style="justify-content:center"><button type="button" class="link" id="reset">Esqueci a senha</button></div>
    <div class="alt" style="justify-content:center"><button type="button" class="link mut" id="demo">Ver demonstração</button></div></form></div>`;
  const err = e => { $("#err").textContent = ERROS[e.code] || "Não foi possível entrar (" + (e.code || e.message) + ")."; };
  const cred = () => [$("#em").value.trim(), $("#pw").value];
  $("form").onsubmit = e => { e.preventDefault(); if (!fb) return err({ code: "auth/network-request-failed" }); fb.A.signInWithEmailAndPassword(fb.auth, ...cred()).catch(err); };
  $("#reset").onclick = () => fb && fb.A.sendPasswordResetEmail(fb.auth, cred()[0]).then(() => { $("#err").textContent = "Enviamos um e-mail para redefinir a senha."; }).catch(err);
  $("#google").onclick = () => fb ? entrarGoogle(fb, err) : err({ code: "auth/network-request-failed" });
  $("#demo").onclick = entrarDemo;
}
// Sair de verdade: desconecta, apaga a cópia local dos dados (IndexedDB) e recarrega para fechar as escutas do banco
async function sairLimpando(fb) {
  try { await fb.A.signOut(fb.auth); await fb.F.terminate(fb.db); await fb.F.clearIndexedDbPersistence(fb.db); } catch (e) {}
  location.reload();
}
function entrarDemo() { S.demo = true; window.__S = S; store = demoStore(); semearDemo(); $("#root").innerHTML = ""; draw(); }

async function iniciar() {
  if (window.FORCE_DEMO || new URLSearchParams(location.search).has("demo")) return entrarDemo();
  try {
    const [app, A_, F] = await Promise.all([import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js")]);
    const a = app.initializeApp(firebaseConfig);
    let db; try { db = F.initializeFirestore(a, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); } catch (e) { db = F.getFirestore(a); }
    fb = { A: A_, F, auth: A_.getAuth(a), db };
  } catch (e) { return telaLogin("Sem conexão com o servidor. Você pode ver a demonstração."); }
  fb.A.onAuthStateChanged(fb.auth, async u => {
    if (!u) { S.user = null; S.carregado = false; return telaLogin(); }
    S.user = u; $("#root").innerHTML = ""; store = fireStore(u); draw();
    try { const ref = fb.F.doc(fb.db, "users", u.uid), s = await fb.F.getDoc(ref); if (!s.exists()) { await fb.F.setDoc(ref, { criadoEm: hoje() }); await semearPadrao(); } }
    catch (e) { toast("Erro ao preparar a conta: " + (e.code || e.message)); }
  });
}
iniciar();
if ("serviceWorker" in navigator && location.protocol === "https:" && !window.FORCE_DEMO) navigator.serviceWorker.register("sw.js").catch(() => {});

(() => { let drag = null;
  document.addEventListener("dragstart", e => { const c = e.target.closest?.(".rcard.ed"); if (!c) return; drag = c.dataset.rid; c.classList.add("arrastando"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", drag); } catch {} });
  document.addEventListener("dragover", e => { const c = e.target.closest?.(".rcard.ed"); if (!drag || !c) return; e.preventDefault(); document.querySelectorAll(".rcard.alvo").forEach(x => x !== c && x.classList.remove("alvo")); if (c.dataset.rid !== drag) c.classList.add("alvo"); });
  document.addEventListener("dragend", () => { drag = null; document.querySelectorAll(".rcard.alvo,.rcard.arrastando").forEach(x => x.classList.remove("alvo", "arrastando")); });
  document.addEventListener("drop", e => { const c = e.target.closest?.(".rcard.ed"); if (!drag || !c) return; e.preventDefault(); const de = drag, para = c.dataset.rid; drag = null; if (de === para) return; const o = relOrdem().filter(i => i !== de); o.splice(o.indexOf(para) + (relOrdem().indexOf(de) < relOrdem().indexOf(para) ? 1 : 0), 0, de); relSalvar({ ordem: o }); });
})();
