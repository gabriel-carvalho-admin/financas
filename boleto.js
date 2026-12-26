// Lê um boleto (PDF ou foto): linha digitável → valor e vencimento; beneficiário pelo texto.
// PDF e OCR rodam no aparelho (mesmas bibliotecas da leitura da fatura da Equatorial).
import { lerArquivo, bytesPdf } from "./fatura.js";

const VENDOR = new URL("/jarvis-concierge/vendor/", location.origin).href;
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const dias = (a, b) => Math.abs(Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8)) - Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8))) / 864e5;

// dígito verificador: módulo 10 (campos da linha de 47 e blocos "6/7" de 48) e módulo 11
const mod10 = s => { let m = 2, t = 0; for (let i = s.length - 1; i >= 0; i--) { const p = Number(s[i]) * m; t += p > 9 ? p - 9 : p; m = m === 2 ? 1 : 2; } return (10 - t % 10) % 10; };
const mod11 = (s, tipo48) => { let m = 2, t = 0; for (let i = s.length - 1; i >= 0; i--) { t += Number(s[i]) * m; m = m === 9 ? 2 : m + 1; } if (tipo48) { const r = t % 11; return r === 0 || r === 1 ? 0 : r === 10 ? 1 : 11 - r; } const d = 11 - t % 11; return d === 0 || d === 10 || d === 11 ? 1 : d; };

// fator de vencimento (dias desde 07/10/1997; reinicia em 1000 no dia 22/02/2025) → escolhe a data mais perto de hoje
export function dataDoFator(f, hoje) {
  f = Number(f); if (!f) return "";
  const velho = iso(new Date(Date.UTC(1997, 9, 7) + f * 864e5)), novo = f >= 1000 ? iso(new Date(Date.UTC(2025, 1, 22) + (f - 1000) * 864e5)) : "";
  return novo && dias(novo, hoje) < dias(velho, hoje) ? novo : velho;
}

const fmt47 = d => `${d.slice(0, 5)}.${d.slice(5, 10)} ${d.slice(10, 15)}.${d.slice(15, 21)} ${d.slice(21, 26)}.${d.slice(26, 32)} ${d[32]} ${d.slice(33)}`;
const fmt48 = d => [0, 12, 24, 36].map(i => `${d.slice(i, i + 11)}-${d[i + 11]}`).join(" ");

// Recebe só dígitos (44, 47 ou 48) e devolve o que dá para extrair
export function lerLinha(d, hoje) {
  d = String(d || "").replace(/\D/g, "");
  if (d.length === 47) {
    const ok = mod10(d.slice(0, 9)) === +d[9] && mod10(d.slice(10, 20)) === +d[20] && mod10(d.slice(21, 31)) === +d[31];
    const bc = d.slice(0, 4) + d[32] + d.slice(33) + d.slice(4, 9) + d.slice(10, 20) + d.slice(21, 31), geral = mod11(bc.slice(0, 4) + bc.slice(5), false) === +bc[4];
    return { tipo: "banco", linha: fmt47(d), digitos: d, valor: Number(d.slice(37)) / 100, vencimento: dataDoFator(d.slice(33, 37), hoje), valido: ok && geral };
  }
  if (d.length === 44) {
    const geral = mod11(d.slice(0, 4) + d.slice(5), false) === +d[4];
    return { tipo: "banco", linha: d, digitos: d, valor: Number(d.slice(9, 19)) / 100, vencimento: dataDoFator(d.slice(5, 9), hoje), valido: geral };
  }
  if (d.length === 48) {
    const blocos = [0, 12, 24, 36].map(i => d.slice(i, i + 12)), id = d[2], md = id === "6" || id === "7" ? mod10 : mod11;
    const ok = blocos.every(b => (id === "6" || id === "7" ? mod10(b.slice(0, 11)) : mod11(b.slice(0, 11), true)) === +b[11]), bc = blocos.map(b => b.slice(0, 11)).join("");
    let venc = ""; const livre = bc.slice(15), m = [...livre.matchAll(/20\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])/g)].map(x => `${x[0].slice(0, 4)}-${x[0].slice(4, 6)}-${x[0].slice(6)}`).find(x => dias(x, hoje) < 500);
    if (m) venc = m;
    return { tipo: "conta", linha: fmt48(d), digitos: d, valor: Number(bc.slice(4, 15)) / 100, vencimento: venc, valido: ok, md: md === mod10 ? 10 : 11 };
  }
  return null;
}

// procura a linha digitável no texto: sequências de dígitos (com . - espaço) que somam 44, 47 ou 48
export function acharLinha(linhas, hoje) {
  const textos = [...linhas, linhas.join(" ")], cand = [];
  for (const t of textos) for (const m of String(t).matchAll(/\d[\d.\s-]{38,70}\d/g)) {
    const d = m[0].replace(/\D/g, "");
    for (const n of [47, 48, 44]) { if (d.length >= n) for (let i = 0; i + n <= d.length; i++) { const r = lerLinha(d.slice(i, i + n), hoje); if (r) cand.push(r); } }
  }
  return cand.find(c => c.valido) || cand.find(c => c.digitos.length === 47) || cand[0] || null;
}

const num = s => Number(String(s).replace(/\./g, "").replace(",", "."));
const dataTxt = s => { const m = /(\d{2})[/.](\d{2})[/.](\d{4})/.exec(s || ""); return m ? `${m[3]}-${m[2]}-${m[1]}` : ""; };
export function lerTexto(linhas) {
  const txt = linhas.join("\n"), out = {};
  const mv = /vencimento[^\d\n]{0,40}(\d{2}[/.]\d{2}[/.]\d{4})/i.exec(txt) || /vencimento\s*\n[^\n]*?(\d{2}[/.]\d{2}[/.]\d{4})/i.exec(txt);
  if (mv) out.vencimento = dataTxt(mv[1]);
  const mdv = out.vencimento && new RegExp(out.vencimento.split('-').reverse().join('/').replace(/\//g, '[/.]') + '\\s+R\\$\\s*(\\d{1,3}(?:\\.\\d{3})*,\\d{2})').exec(txt);
  const mval = mdv || /total\s+da\s+(?:sua\s+)?fatura[^\d]{0,200}(\d{1,3}(?:\.\d{3})*,\d{2})/i.exec(txt) || /(?:valor\s+(?:do\s+documento|cobrado|nominal|a\s+pagar|total(?!\s+financiado))|\(=\)\s*valor[^\d\n]*)[^\d\n]{0,40}(\d{1,3}(?:\.\d{3})*,\d{2})/i.exec(txt);
  if (mval) out.valor = num(mval[1]);
  for (let i = 0; i < linhas.length; i++) {
    const m = /(?:benefici[aá]rio|cedente|raz[aã]o social|nome do recebedor)\s*[:\-]?\s*(.*)$/i.exec(linhas[i]); if (!m) continue;
    const limpa = x => String(x || "").replace(/\s{2,}.*/, "").replace(/\s*[-–]?\s*(cnpj|cpf).*/i, "").replace(/\s*[-–]\s*\d{2}\.?\d{3}\.?\d{3}\/?\d{4}.*/, "").trim();
    let n = limpa(m[1]); if (n.length < 3 || /ag[eê]ncia|c[oó]d|vencimento|data|final|valor/i.test(n)) n = limpa(linhas[i + 1]);
    if (n.length >= 3 && !/^\d/.test(n)) { n = n.replace(/\s+/g, " ").slice(0, 60); if (n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|[\s/-])(\p{L})/gu, (x, a, b) => a + b.toUpperCase()).replace(/\b(Ltda|Me|Epp|S\.?a|Eireli|Spe|Sa)\b/g, w => ["Ltda"].includes(w) ? "Ltda" : w.toUpperCase()); out.beneficiario = n; break; }
  }
  return out;
}

// miniatura (JPEG ~900px) para guardar junto do boleto
async function miniatura(arq, pdf, alvo = 900, blob = false) {
  const c = document.createElement("canvas");
  if (pdf) {
    const lib = await import(VENDOR + "pdfjs/pdf.min.mjs"); lib.GlobalWorkerOptions.workerSrc = VENDOR + "pdfjs/pdf.worker.min.mjs";
    const doc = await lib.getDocument({ data: await bytesPdf(arq) }).promise, pg = await doc.getPage(1), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: alvo / v0.width });
    c.width = Math.round(v.width); c.height = Math.round(v.height); await pg.render({ canvasContext: c.getContext("2d"), viewport: v }).promise;
  } else {
    const bmp = await createImageBitmap(arq), e = Math.min(1, alvo / bmp.width); c.width = Math.round(bmp.width * e); c.height = Math.round(bmp.height * e); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  }
  if (blob) return new Promise(ok => c.toBlob(b => ok(new File([b], "boleto.jpg", { type: "image/jpeg" })), "image/jpeg", 0.9));
  let q = 0.6, url = c.toDataURL("image/jpeg", q); while (url.length > 380000 && q > 0.3) { q -= 0.1; url = c.toDataURL("image/jpeg", q); }
  return url;
}

export async function lerBoleto(arq, hoje, aviso) {
  const pdf = arq.type === "application/pdf" || /\.pdf$/i.test(arq.name), r = { arquivo: arq.name };
  let linhas = []; try { linhas = await lerArquivo(arq, aviso); } catch (e) { r.erro = e.message || "não consegui ler o arquivo"; }
  let lin = acharLinha(linhas, hoje), t = lerTexto(linhas);
  // PDF escaneado/“comprovante” só com imagem: não tem texto, então desenha a página e lê como foto (OCR)
  if (pdf && !lin && !t.valor) { try { const ft = await miniatura(arq, true, 1800, true); linhas = await lerArquivo(ft, aviso); lin = acharLinha(linhas, hoje); t = lerTexto(linhas); } catch (e) { r.erro = r.erro || e.message; } }
  if (lin) { r.linha = lin.linha; r.valido = lin.valido; r.valor = lin.valor || t.valor || 0; r.vencimento = lin.vencimento || t.vencimento || ""; }
  else { r.valor = t.valor || 0; r.vencimento = t.vencimento || ""; }
  r.beneficiario = t.beneficiario || ""; r.leuAlgo = !!(lin || t.valor || t.vencimento);
  try { r.img = await miniatura(arq, pdf); } catch { r.img = ""; }
  return r;
}

// código de barras (44 números) a partir da linha digitável de 47 ou 48 números
export function codigoBarras(linha) {
  const d = String(linha || "").replace(/\D/g, "");
  if (d.length === 44) return d;
  if (d.length === 47) return d.slice(0, 4) + d[32] + d.slice(33) + d.slice(4, 9) + d.slice(10, 20) + d.slice(21, 31);
  if (d.length === 48) return [0, 12, 24, 36].map(i => d.slice(i, i + 11)).join("");
  return "";
}
