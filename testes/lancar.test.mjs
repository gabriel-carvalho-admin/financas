// Rodar: node --test testes/*.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { interpretar, historico, prever, ultimoAbast, ultimoKm, ordemVeiculos, carimboPlano } from "../lancar.js";

const hoje = "2026-12-25", origens = [{ v: "k:n", nome: "Nubank" }, { v: "c:n", nome: "Nubank" }, { v: "c:a", nome: "Carteira" }, { v: "k:x", nome: "Cartão roxo" }];
const le = (t, o = {}) => interpretar(t, { hoje, origens, ...o });

test("valor, data e origem no meio da frase", () => {
  assert.deepEqual(le("almoço 38,50 no nubank ontem"), { data: "2026-12-24", origem: "k:n", valor: 38.5, descricao: "almoço" });
  assert.deepEqual(le("Mercado R$ 1.234,56 cartão roxo"), { origem: "k:x", valor: 1234.56, descricao: "Mercado" });
  assert.deepEqual(le("38 reais de almoço na conta nubank"), { origem: "c:n", valor: 38, descricao: "almoço" });
  assert.equal(le("50 gasolina").valor, 50);
  assert.equal(le("uber 23.90").valor, 23.9);
});
test("parcelas", () => {
  assert.deepEqual(le("tênis 300 em 3x"), { parcelas: 3, valorTipo: "total", valor: 300, descricao: "tênis" });
  assert.deepEqual(le("geladeira 10x de 250"), { parcelas: 10, valorTipo: "parcela", valor: 250, descricao: "geladeira" });
});
test("datas", () => {
  assert.equal(le("luz 90 dia 22").data, "2026-12-22");
  assert.equal(le("luz 90 dia 28").data, "2026-11-28");
  assert.equal(le("luz 90 03/12").data, "2026-12-03");
  assert.equal(interpretar("luz 28/12", { hoje: "2027-01-05" }).data, "2026-12-28");
  assert.equal(le("luz 31/02").data, undefined);
});
test("não mexe no que não entende", () => {
  assert.deepEqual(le("Carteira"), { descricao: "Carteira" });
  assert.deepEqual(le("Pão de queijo"), { descricao: "Pão de queijo" });
  assert.deepEqual(le("arroz 2,5 kg"), { descricao: "arroz 2,5 kg" });
  assert.deepEqual(le("Posto 7", { comValor: false }), { descricao: "Posto 7" });
  assert.deepEqual(le(""), { descricao: "" });
});
test("histórico e previsão", () => {
  const l = (descricao, valor, data, x = {}) => ({ tipo: "despesa", descricao, valor, data, categoriaId: "ali", contaId: "a", ...x });
  const h = historico([l("Almoço", 20, "2026-12-20"), l("almoço", 20, "2026-12-10"), l("Gasolina", 100, "2026-12-24", { categoriaId: "tra", subgrupo: "Combustível" }), l("Luz", 90, "2026-12-01", { fixaId: "f" }), l("Futuro", 9, "2027-01-01")], "despesa", hoje);
  assert.deepEqual(h.map(x => [x.nome, x.valor]), [["Almoço", 20], ["Gasolina", 0]]);
  assert.equal(prever("almoco", h).exato, true);
  assert.equal(prever("gasolina posto br", h).categoriaId, "tra");
  assert.equal(prever("farmácia", h, [{ id: "s", nome: "Saúde", subs: ["Farmácia"] }]).subgrupo, "Farmácia");
  assert.equal(prever("xyz", h), null);
});
test("último abastecimento e km", () => {
  const l = [{ tipo: "despesa", veiculoId: "v", descricao: "Gasolina", data: "2026-12-01", km: 100 }, { tipo: "despesa", veiculoId: "v", descricao: "Troca de óleo", data: "2026-12-20", km: 300 }, { tipo: "despesa", veiculoId: "w", descricao: "x", litros: 5, data: "2026-12-10", km: 50 }];
  assert.equal(ultimoAbast(l, "v", hoje).km, 100);
  assert.equal(ultimoAbast(l, "", hoje).veiculoId, "w");
  assert.equal(ultimoAbast(l, "z", hoje), null);
  assert.equal(ultimoKm(l, "v").km, 300);
});
test("veículos: quem recebeu dados por último vem primeiro", () => {
  const vs = [["k", "Kombi"], ["m", "March"], ["p", "Palio"], ["c", "CG"]].map(([id, nome]) => ({ id, nome })), ordem = (ls, planos) => ordemVeiculos(vs, ls, planos, hoje).map(v => v.id).join("");
  const l = (veiculoId, data, alteradoEm) => ({ tipo: "despesa", veiculoId, data, ...(alteradoEm ? { alteradoEm } : {}) });
  assert.equal(ordem([]), "ckmp"); // sem dados: alfabética
  const ls = [l("m", "2026-12-24", "2026-12-24T12:00:00.000Z")];
  assert.equal(ordem(ls), "mckp");
  ls.push(l("k", "2026-12-25", "2026-12-25T12:00:00.000Z"));
  assert.equal(ordem(ls), "kmcp");
  assert.equal(ordem([...ls, l("p", "2026-12-20", "2026-12-25T13:00:00.000Z")]), "pkmc"); // vale quando foi lançado, não a data do gasto
  assert.equal(ordem([...ls, l("p", "2026-12-01"), l("c", "2027-03-01")]), "kcmp"); // antigos sem hora: data, e parcela futura não passa de hoje
  assert.equal(ordem(ls, { p: { feitos: { oleo: { km: 1, data: "2026-10-01" } }, registradoEm: "2026-12-25T14:00:00.000Z" } }), "pkmc");
});
test("plano do manual: só km ou manutenção nova marca a hora", () => {
  const a = { plano: "x", odometro: { km: 10, data: hoje }, feitos: { oleo: { km: 5, data: "2026-12-01" } } };
  assert.equal(carimboPlano(a, { ...a, severo: true }).registradoEm, undefined);
  assert.equal(carimboPlano(a, { ...a, feitos: {} }).registradoEm, undefined);
  assert.ok(carimboPlano(a, { ...a, feitos: { ...a.feitos, freio: { km: 9, data: hoje } } }).registradoEm);
  assert.ok(carimboPlano(undefined, { odometro: { km: 10, data: hoje } }).registradoEm);
});
