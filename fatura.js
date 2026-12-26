// Lê a fatura da Equatorial (PDF ou foto/captura) e extrai os campos da tela Energia.
// PDF: texto direto com o pdf.js. Foto: leitura de texto (OCR) com o Tesseract, tudo no aparelho.
// As bibliotecas ficam no Jarvis (mesmo site: /jarvis-concierge/vendor/), para não duplicar ~10 MB aqui.

const VENDOR = new URL("/jarvis-concierge/vendor/", location.origin).href;
const num = s => { s = String(s || "").trim(); if (/^\d+\.\d{2}$/.test(s)) return Number(s); return Number(s.replace(/\./g, "").replace(",", ".")); };
const dataIso = s => { const m = /(\d{2})[/.](\d{2})[/.](\d{4})/.exec(s || ""); return m ? `${m[3]}-${m[2]}-${m[1]}` : ""; };

// Alguns envios deixam o PDF com bytes vazios (zeros) antes do "%PDF", e o leitor desiste do arquivo. Aqui eles são descartados.
export async function bytesPdf(arq) {
  const b = new Uint8Array(await arq.arrayBuffer()); let i = 0; const lim = Math.min(b.length - 4, 8 * 1024 * 1024);
  while (i < lim && !(b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46)) i++;
  return i > 0 && i < lim ? b.subarray(i) : b;
}
let pdfjs = null;
async function textoDoPdf(arq) {
  if (!pdfjs) { pdfjs = await import(VENDOR + "pdfjs/pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = VENDOR + "pdfjs/pdf.worker.min.mjs"; }
  const doc = await pdfjs.getDocument({ data: await bytesPdf(arq) }).promise, linhas = [];
  for (let p = 1; p <= Math.min(doc.numPages, 5); p++) {
    const pg = await doc.getPage(p), tc = await pg.getTextContent(), porY = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5]; let l = porY.find(l => Math.abs(l.y - y) < 3); if (!l) porY.push(l = { y, itens: [] });
      l.itens.push({ x: it.transform[4], s: it.str });
    }
    porY.sort((a, b) => b.y - a.y).forEach(l => linhas.push(l.itens.sort((a, b) => a.x - b.x).map(i => i.s).join("   ")));
  }
  return linhas;
}
let ocr = null;
const script = src => new Promise((ok, falha) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => falha(new Error("não carregou o leitor")); document.head.append(s); });
async function textoDaImagem(arq, aviso) {
  if (!ocr) {
    if (!window.Tesseract) await script(VENDOR + "tesseract/tesseract.min.js");
    const base = VENDOR + "tesseract/";
    ocr = await window.Tesseract.createWorker("por", 1, { workerPath: base + "worker.min.js", corePath: base + "core", langPath: base + "lang", gzip: true,
      logger: m => { if (m.status === "recognizing text") aviso?.(Math.round(m.progress * 100)); } });
    await ocr.setParameters({ preserve_interword_spaces: "1" });
  }
  const bmp = await createImageBitmap(arq), e = Math.min(3, Math.max(1, 2400 / bmp.width));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * e); c.height = Math.round(bmp.height * e);
  const g = c.getContext("2d"); g.filter = "grayscale(1) contrast(1.25)"; g.drawImage(bmp, 0, 0, c.width, c.height);
  return (await ocr.recognize(c)).data.text.split("\n");
}
export async function lerArquivo(arq, aviso) {
  const pdf = arq.type === "application/pdf" || /\.pdf$/i.test(arq.name);
  return pdf ? textoDoPdf(arq) : textoDaImagem(arq, aviso);
}

// Campos: data (leitura atual), eqIni (anterior), proxLeitura, dias, consumido, injetado, valor, vencimento,
// creditoFatura (saldo acumulado), saldoMes, expirar (kWh), expirarRef (AAAA-MM), tarifa e tarifaGD (R$/kWh com tributos), cip (R$)
export function analisarFatura(linhas) {
  const L = linhas.map(l => String(l).replace(/[ \t]+/g, " ").trim()).filter(Boolean), T = L.join("\n"), o = {};
  const d4 = "(\\d{2}/\\d{2}/\\d{4})";
  let m = new RegExp(`${d4}\\s+${d4}\\s+(\\d{1,2})\\s+${d4}`).exec(T);
  if (m) { o.eqIni = dataIso(m[1]); o.data = dataIso(m[2]); o.dias = +m[3]; o.proxLeitura = dataIso(m[4]); }
  m = /(\d{2}\/\d{4})\s+(\d{2}\/\d{2}\/\d{4})\s+R\$\s*([\d.]+,\d{2})/.exec(T);
  if (m) { o.vencimento = dataIso(m[2]); o.valor = num(m[3]); }
  if (o.valor == null) { m = /total a pagar[^\d]*R?\$?\s*([\d.]+,\d{2})/i.exec(T); if (m) o.valor = num(m[1]); }
  if (o.valor == null) { m = /\b\d{5}\.\d{5} \d{5}\.\d{6} \d{5}\.\d{6} \d (\d{4})(\d{10})\b/.exec(T); if (m) o.valor = +m[2] / 100; }
  for (const l of L) {
    if (/ATIVO TOTAL/i.test(l) && /Injetad/i.test(l)) { m = /([\d.]+)\s*kWh/i.exec(l); if (m) o.injetado = num(m[1]); }
    else if (/ATIVO TOTAL/i.test(l) && /Consumo/i.test(l)) { m = /([\d.]+)\s*kWh/i.exec(l); if (m) o.consumido = num(m[1]); }
  }
  if (o.consumido == null) { m = /Consumo Compensado \(kWh\)\s+([\d.]+)/i.exec(T) || /Consumo Ativo \(kWh\)\s+([\d.]+)/i.exec(T); if (m) o.consumido = num(m[1]); }
  m = /Saldo Acumulado Geral Total:?\s*([\d.]+,\d{2}|[\d]+\.\d{2})/i.exec(T); if (m) o.creditoFatura = num(m[1]);
  m = /Saldo do M[eê]s Geral Total:?\s*(-?[\d.]+,\d{2}|-?\d+\.\d{2})/i.exec(T); if (m) o.saldoMes = num(m[1]);
  m = /a expirar de\s*([\d.]+,\d{2}|\d+\.\d{2})\s*na ref\.?\s*(\d{2})\/(\d{2,4})/i.exec(T); if (m) { o.expirar = num(m[1]); o.expirarRef = `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2]}`; }
  m = /Consumo (?:Compensado|Ativo)[^\n]*?\s[\d.]+\s+(\d,\d{4,6})/i.exec(T); if (m) o.tarifa = num(m[1]);
  m = /GD ?2[^\n]*?\s[\d.]+\s+(\d,\d{4,6})/i.exec(T); if (m) o.tarifaGD = num(m[1]);
  m = /\bCip[- ]?[Il1]lum[^\n]*?\s([\d.]+,\d{2})/i.exec(T) || /Ilum[^\n]*?([\d.]+,\d{2})/i.exec(T); if (m) o.cip = num(m[1]);
  return o;
}
