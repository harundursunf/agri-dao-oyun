// Dükkân tabelası çizimi (tuval): iş kolunun simgesi, kabartma ya da folyo harf, alüminyum çerçeve, ahşap, boyalı teneke
// ve hafif kir. levha.js (kasaba atlası), cadde-tabela.js (cadde atlası) ve tabela.js (tek tabelalar) kullanır.
// Simgeler elle çizilmiş genel işaretlerdir; marka ya da gerçek işletme adı yoktur.

// 24×24 kutuda: d dolgu, c yazı renginde çizgi, s zemin renginde çizgi (dolgunun üstüne)
const SIMGE = {
  ekmek: { d: 'M2 14c0-4.5 4.5-8 10-8s10 3.5 10 8c0 2-1.2 3.5-3 3.5H5C3.2 17.5 2 16 2 14z', s: 'M7 9.5l1.8 4M11.5 8.5l1.8 4M16 9.5l1.6 3.6' },
  satir: { d: 'M2 5h14c1.5 0 2.5 1 2.5 2.5V13H6c-2.2 0-4-2-4-4zM16.5 13h3v8.5h-3z', s: 'M5 7.8h.8' },
  makas: { c: 'M6 3.5l9.4 12.8M18 3.5L8.6 16.3M9 18.6a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0M20.2 18.6a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0' },
  direk: { d: 'M7.5 2.5h9v2.8h-9zM7.5 18.7h9v2.8h-9z', c: 'M9 5v14M15 5v14M9 10l6-4M9 14.2l6-4M9 18.4l6-4' },
  fon: { d: 'M3 4h11c3 0 5 1.8 5 4.5S17 13 14 13h-3l1 8H8l-1.4-8.4L3 12z', s: 'M14 8.5h.6' },
  e: { d: 'M3.5 2.5h17v19h-17zM7.5 6.2v11.6h9v-2.6h-5.9V13h5v-2.5h-5V8.8h5.8V6.2z' },
  yuzuk: { d: 'M8.3 2.6h7.4l2.4 3.4L12 9.8 5.9 6z', c: 'M17.8 15.2a5.8 5.8 0 1 1-11.6 0a5.8 5.8 0 1 1 11.6 0' },
  igne: { d: 'M3 12h8v2H9.8v5H11v2H3v-2h1.2v-5H3z', c: 'M21 3L12.5 14M9.8 16c3 0 3-4 5-4' },
  kalem: { d: 'M16.5 2.8l4.7 4.7L8.5 20.2 2.8 21.2l1-5.7z', s: 'M13.8 5.6l4.6 4.6' },
  catal: { d: 'M18 3c-2.6 1-3.6 4.7-3.4 10.5H18z', c: 'M7 3v7M4.5 3v4.5c0 1.6 1 2.7 2.5 2.7s2.5-1.1 2.5-2.7V3M7 10v11M17 13v8' },
  cay: { d: 'M7 3.5h10c-.4 3-1.6 4-1.6 6.2 0 2.6 1.4 3.6 1.2 6.3-.1 1.6-1 2.5-2.2 2.5H9.6c-1.2 0-2.1-.9-2.2-2.5-.2-2.7 1.2-3.7 1.2-6.3C8.6 7.5 7.4 6.5 7 3.5zM4 19.6h16v1.8H4z', s: 'M8.2 7h7.6' },
  elma: { d: 'M12 8c-1-1.2-2.6-1.8-4.2-1.5C5 7 3.6 9.6 4 12.8 4.6 17 7 21 9.4 21c1 0 1.6-.5 2.6-.5s1.6.5 2.6.5c2.4 0 4.8-4 5.4-8.2.4-3.2-1-5.8-3.8-6.3C14.6 6.2 13 6.8 12 8z', c: 'M12 7.5c0-2 .8-3.6 2.6-4.5' },
  surahi: { d: 'M8 3h8l-1 3c3 2 4.5 4.6 4.5 8 0 4-3 7-7.5 7s-7.5-3-7.5-7c0-3.4 1.5-6 4.5-8z', s: 'M5.5 13h13' },
  gomlek: { d: 'M8 3L2.5 6.5 5 11l2-1v11h10V10l2 1 2.5-4.5L16 3c-.6 1.6-2.2 2.5-4 2.5S8.6 4.6 8 3z' },
  cekic: { d: 'M4 4h10c2.7 0 4.4 1.4 5.5 3.8H15V9H4zM8 9h4v12.5H8z' },
  ev: { d: 'M12 2.8L1.8 11.5H5V21h5.2v-6h3.6v6H19v-9.5h3.2z' },
  gozluk: { c: 'M10.7 13.5a4.2 4.2 0 1 1-8.4 0a4.2 4.2 0 1 1 8.4 0M21.7 13.5a4.2 4.2 0 1 1-8.4 0a4.2 4.2 0 1 1 8.4 0M10.5 12.5c1-1 2-1 3 0M2.5 12L5 6M21.5 12L19 6' },
  pasta: { d: 'M3 13h18v8H3zM5 9.5h14V13H5zM11.2 4.5h1.6v5h-1.6z', s: 'M3 16.5c1.5 1.6 3 1.6 4.5 0s3-1.6 4.5 0 3 1.6 4.5 0 3-1.6 4.5 0' },
  sepet: { d: 'M1.5 3h3.9l.8 3H22l-2.2 8.8H7.3L4.5 5h-3zM9 17a2 2 0 1 0 .01 0zM17.5 17a2 2 0 1 0 .01 0z' },
  dolap: { d: 'M6 2.5h12v19H6z', s: 'M6 9.5h12M9 5v2.5M9 12v4' },
  koltuk: { d: 'M4 10c-1.4 0-2.4 1-2.4 2.3V19h2v1.7h2V19h12.8v1.7h2V19h2v-6.7C22.4 11 21.4 10 20 10s-2 .9-2 2.3V14H6v-1.7C6 11 5.4 10 4 10zM5 8.6V7c0-1.8 1-3 3-3h8c2 0 3 1.2 3 3v1.6c-1.6.3-2.4 1.4-2.4 3v1H7.4v-1c0-1.6-.8-2.7-2.4-3z' },
  telefon: { d: 'M7 2h10c.8 0 1.4.6 1.4 1.4v17.2c0 .8-.6 1.4-1.4 1.4H7c-.8 0-1.4-.6-1.4-1.4V3.4C5.6 2.6 6.2 2 7 2z', s: 'M7.5 5h9M7.5 18h9M11.5 20h1' },
  semsiye: { d: 'M12 3c5.5 0 9.5 3.8 9.5 9-1.2-1.3-3.4-1.3-4.7 0-1.3-1.3-3.5-1.3-4.8 0-1.3-1.3-3.5-1.3-4.8 0-1.3-1.3-3.5-1.3-4.7 0C2.5 6.8 6.5 3 12 3z', c: 'M12 11v7.5c0 3-4 3-4 .3' },
  doner: { d: 'M11 1.5h2v3h5l-1.2 3.7.7.6-1.6 3.6.4.8-2.1 4H13v5h-2v-5H9.8l-2.1-4 .4-.8L6.5 8.8l.7-.6L6 4.5h5z' },
  ayakkabi: { d: 'M2.5 7.5h6l3 3.8c2.7 1 5.6 1.3 8.2 2 1.5.5 2.1 1.5 2.1 3.5H2.5zM2.5 17.8h19.3v2H2.5z' },
  hali: { d: 'M3.5 3.5h17v17h-17z', s: 'M6.2 6.2h11.6v11.6H6.2zM12 8l4 4-4 4-4-4z' },
  ampul: { d: 'M12 2.5c4 0 7 2.8 7 6.6 0 3.4-2.6 4.6-3.2 7.4H8.2C7.6 13.7 5 12.5 5 9.1c0-3.8 3-6.6 7-6.6zM8.6 17.8h6.8v1.6H8.6zM9.8 20.3h4.4v1.5H9.8z' },
  cark: { d: 'M10.4 2h3.2l.5 2.8 1.9.8 2.3-1.6 2.3 2.3-1.6 2.3.8 1.9 2.8.5v3.2l-2.8.5-.8 1.9 1.6 2.3-2.3 2.3-2.3-1.6-1.9.8-.5 2.8h-3.2l-.5-2.8-1.9-.8-2.3 1.6-2.3-2.3 1.6-2.3-.8-1.9-2.8-.5V11l2.8-.5.8-1.9-1.6-2.3 2.3-2.3 2.3 1.6 1.9-.8zM12 9.1a3.5 3.5 0 1 0 .01 0z' },
  firca: { d: 'M3.5 3h14v6h-14zM18.5 5h2.7v6.2h-8V14h-2.4V9.2h7.7zM9.8 14h4.4v7.5H9.8z' },
  ekran: { d: 'M2 4h20v13H2zM9 18h6v2H9zM6 20h12v1.5H6z', s: 'M4.8 6.8h14.4v7.4H4.8z' },
  findik: { d: 'M12 3c5 0 8.5 3 8.5 6.5h-17C3.5 6 7 3 12 3zM4.5 11h15c-.5 5-3.5 8-7.5 10.5C8 19 5 16 4.5 11z' },
  cuval: { d: 'M8.5 2.5h7l-1.6 3.6c3.6 1.6 6.1 5.4 6.1 9.6 0 4-2 5.8-4.4 5.8H8.4C6 21.5 4 19.7 4 15.7c0-4.2 2.5-8 6.1-9.6z', s: 'M8 7.2h8' },
  cicek: { d: 'M12 2a3.5 3.5 0 0 1 3.4 4.4 3.5 3.5 0 1 1 .5 6.6 3.5 3.5 0 1 1-7.8 0 3.5 3.5 0 1 1 .5-6.6A3.5 3.5 0 0 1 12 2z', s: 'M12.6 9.8h.1', c: 'M12 16v6' },
  top: { d: 'M12 8l3.8 2.8-1.4 4.4H9.6l-1.4-4.4z', c: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 8V3M15.8 10.8l4.6-1.6M14.4 15.2l2.8 4M9.6 15.2l-2.8 4M8.2 10.8L3.6 9.2' },
  balon: { d: 'M12 2.5c4 0 6.8 3 6.8 6.8 0 4-3 7.2-6.8 7.2s-6.8-3.2-6.8-7.2c0-3.8 2.8-6.8 6.8-6.8z', c: 'M12 16.5c-1.4 2 1.6 3 0 5.2' },
  fincan: { d: 'M4 8h13v6.5c0 2.6-2 4.5-4.5 4.5h-4C6 19 4 17.1 4 14.5zM3 20h15v1.8H3z', c: 'M17 9.5h2c1.6 0 2.4 1 2.4 2.4s-.8 2.6-2.4 2.6h-2M8 5.8c-1-1.4 1-2 0-3.6M12.5 5.8c-1-1.4 1-2 0-3.6' },
  baret: { d: 'M3 16c0-5.5 3.6-9.5 9-9.5s9 4 9 9.5zM1.8 17h20.4v2.5H1.8z', s: 'M9.5 7.5V13M14.5 7.5V13' },
  damla: { d: 'M12 2.5c3.5 4.6 6.6 8 6.6 12 0 4-2.9 7-6.6 7s-6.6-3-6.6-7c0-4 3.1-7.4 6.6-12z', s: 'M9 15c.2 1.8 1.2 2.9 2.8 3.2' },
  rulo: { d: 'M3.5 4h4.5v16H3.5zM8 6h12.5v12H8z', s: 'M11 6v12M14 6v12M17 6v12' },
  dis: { d: 'M7.5 3c1.8 0 2.8 1 4.5 1s2.7-1 4.5-1C19.2 3 21 5.2 21 8c0 3.6-2 5-2.6 8.4-.4 2.6-.8 5-2.4 5-2 0-1.4-6.4-4-6.4s-2 6.4-4 6.4c-1.6 0-2-2.4-2.4-5C5 13 3 11.6 3 8c0-2.8 1.8-5 4.5-5z' },
  pompa: { d: 'M4 3h10v18.5H4zM2.5 20h13v1.8h-13z', s: 'M6 5.5h6v5H6z', c: 'M14 11h2c1 0 1.5.6 1.5 1.5v4c0 2.6 3.5 2.6 3.5 0V9l-3-3.5' },
};
// Yazıdan simge: ilk uyan sözcük
const ADDAN = [['ECZANE', 'e'], ['MARKET', 'sepet'], ['BAKKAL', 'sepet'], ['GIDA', 'cuval'], ['LOKANTA', 'catal'], ['KEBAP', 'catal'], ['BEYAZ EŞYA', 'dolap'], ['ÇOCUK', 'balon'], ['SPOR', 'top'], ['GİYİM', 'gomlek'], ['TUHAFİYE', 'gomlek'], ['PASTANE', 'pasta'],
  ['MOBİLYA', 'koltuk'], ['TELEFON', 'telefon'], ['FIRIN', 'ekmek'], ['BERBER', 'direk'], ['KUAFÖR', 'makas'], ['EMLAK', 'ev'], ['SİGORTA', 'semsiye'], ['NALBUR', 'cekic'], ['KASAP', 'satir'], ['MANAV', 'elma'], ['DÖNER', 'doner'], ['ÇAY', 'cay'], ['OPTİK', 'gozluk'],
  ['KUYUMCU', 'yuzuk'], ['AYAKKABI', 'ayakkabi'], ['KIRTASİYE', 'kalem'], ['HALI', 'hali'], ['ZÜCCACİYE', 'surahi'], ['ELEKTRİK', 'ampul'], ['OTO', 'cark'], ['LASTİK', 'cark'], ['TAMİR', 'cark'], ['BOYA', 'firca'], ['BİLGİSAYAR', 'ekran'], ['KURUYEMİŞ', 'findik'], ['TERZİ', 'igne'],
  ['KAHVALTI', 'fincan'], ['CAFE', 'fincan'], ['KAFE', 'fincan'], ['ÇİÇEK', 'cicek'], ['İNŞAAT', 'baret'], ['SU BAYİİ', 'damla'], ['TEKSTİL', 'rulo'], ['DİŞ', 'dis'], ['AKARYAKIT', 'pompa']];
export const simgeBul = (yazi) => ADDAN.find(([a]) => yazi.includes(a))?.[1] ?? null;

const kari = (hex, t, hedef) => { const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), b = [1, 3, 5].map((i) => parseInt(hedef.slice(i, i + 2), 16)); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const koyult = (h, t) => kari(h, t, '#000000'), acik = (h, t) => kari(h, t, '#ffffff');
const parlak = (h) => (parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11) / 255;
const YAZI = {
  kalin: (p) => `900 ${p}px "Arial Black", Arial, Helvetica, sans-serif`, duz: (p) => `700 ${p}px Arial, Helvetica, sans-serif`,
  dar: (p) => `700 ${p}px "Barlow C", "Arial Narrow", "Roboto Condensed", sans-serif-condensed, Arial, sans-serif`, tirnakli: (p) => `700 ${p}px Georgia, "Noto Serif", "Times New Roman", serif`,
};
function simgeCiz(g, ad, cx, cy, boy, renk, zemin, golge) {
  const q = SIMGE[ad]; if (!q || typeof Path2D === 'undefined') return;
  const k = boy / 24, bas = (dx, dy, r, z) => {
    g.save(); g.translate(cx - boy / 2 + dx, cy - boy / 2 + dy); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = r;
    if (q.d) g.fill(new Path2D(q.d), 'evenodd');
    if (q.c) { g.lineWidth = 2; g.stroke(new Path2D(q.c)); }
    if (q.s && z) { g.strokeStyle = z; g.lineWidth = 1.5; g.stroke(new Path2D(q.s)); }
    g.restore();
  };
  if (golge) bas(golge[0], golge[1], golge[2], null);
  bas(0, 0, renk, zemin);
}

// (x, y, w, h) alanına tabela çizer. bicim: 'isikli' (alüminyum çerçeveli kutu), 'harf' (kompozit pano + kabartma harf),
// 'serit' (iki renkli folyo), 'ahsap', 'teneke' (elde boyanmış, solmuş). simge: SIMGE adı ya da null
export function levhaCiz(g, x, y, w, h, { yazi = '', alt = '', zemin = '#9b2d20', renk = '#ffffff', bicim = 'isikli', simge = simgeBul(yazi), tohum = 1, kir = 1, yaziTipi = null } = {}) {
  let t = (tohum * 7919 + 13) >>> 0; const r = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const koyuZ = parlak(zemin) < 0.45;
  // zemin
  const z = g.createLinearGradient(0, y, 0, y + h);
  if (bicim === 'isikli') { z.addColorStop(0, koyult(zemin, 0.12)); z.addColorStop(0.45, acik(zemin, koyuZ ? 0.1 : 0.25)); z.addColorStop(1, koyult(zemin, 0.16)); }
  else { z.addColorStop(0, acik(zemin, 0.08)); z.addColorStop(0.5, zemin); z.addColorStop(1, koyult(zemin, 0.14)); }
  g.fillStyle = z; g.fillRect(x, y, w, h);
  if (bicim === 'ahsap') {
    for (let k = 0; k < 4; k++) { const by = y + (h * k) / 4; g.fillStyle = r() < 0.5 ? koyult(zemin, 0.05 + r() * 0.12) : acik(zemin, r() * 0.07); g.fillRect(x, by, w, h / 4); g.fillStyle = koyult(zemin, 0.55); g.fillRect(x, by - h * 0.006, w, Math.max(1, h * 0.016)); }
    g.strokeStyle = koyult(zemin, 0.35); g.lineWidth = Math.max(0.6, h * 0.007); g.globalAlpha = 0.5;
    for (let k = 0; k < 26; k++) { const yy = y + r() * h, xx = x + r() * w, u = w * (0.1 + r() * 0.3); g.beginPath(); g.moveTo(xx, yy); g.bezierCurveTo(xx + u * 0.3, yy + h * 0.03 * (r() - 0.5), xx + u * 0.7, yy + h * 0.03 * (r() - 0.5), xx + u, yy); g.stroke(); }
    g.globalAlpha = 1;
  } else if (bicim === 'harf') { // kompozit pano ek yerleri
    const n = Math.max(2, Math.round(w / h / 1.6)); for (let k = 1; k < n; k++) { const xx = x + (w * k) / n; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(xx, y, Math.max(1, h * 0.012), h); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(xx + h * 0.012, y, Math.max(1, h * 0.01), h); }
  } else if (bicim === 'serit') { // altta ince renkli şerit
    g.fillStyle = renk; g.fillRect(x, y + h * 0.9, w, h * 0.1); g.fillRect(x, y, w, h * 0.045);
  }
  // çerçeve
  const cer = bicim === 'isikli' ? 0.055 : bicim === 'teneke' ? 0.03 : 0;
  if (cer) {
    const k = h * cer, a = bicim === 'isikli' ? ['#d5d8db', '#8d9297', '#eceef0'] : [koyult(renk, 0.1), renk, renk], ic = bicim === 'teneke' ? h * 0.05 : 0;
    g.lineWidth = k; g.strokeStyle = a[1]; g.strokeRect(x + ic + k / 2, y + ic + k / 2, w - 2 * ic - k, h - 2 * ic - k);
    if (bicim === 'isikli') { g.fillStyle = a[2]; g.fillRect(x, y, w, k * 0.45); g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x + k, y + k, w - 2 * k, k * 0.5); g.fillRect(x + k, y + k, k * 0.35, h - 2 * k); }
  }
  // yazı + simge yerleşimi
  const tip = YAZI[yaziTipi ?? (bicim === 'teneke' ? 'tirnakli' : bicim === 'harf' ? 'kalin' : bicim === 'ahsap' ? 'tirnakli' : r() < 0.4 ? 'dar' : 'duz')];
  const icY = y + h * (bicim === 'serit' ? 0.045 : cer), icH = h * (bicim === 'serit' ? 0.855 : 1 - 2 * cer), genis = w / h > 5;
  const altYanda = alt && genis && yazi.length < 11, altAltta = alt && !altYanda, buyuk = icH * (altAltta ? 0.52 : 0.62), sb = simge ? icH * (altAltta ? 0.74 : 0.72) : 0, ara = simge ? h * 0.2 : 0;
  g.textBaseline = 'middle'; g.textAlign = 'left';
  let punto = buyuk; g.font = tip(punto); let en = g.measureText(yazi).width;
  const altS = []; let altEn = 0, altP = icH * 0.26; // yandaki alt satırlar
  if (altYanda) { const L = alt.split(' · '), n = Math.ceil(L.length / 2); altS.push(...[L.slice(0, n).join(' · '), L.slice(n).join(' · ')].filter(Boolean)); g.font = YAZI.duz(altP); altEn = Math.max(...altS.map((q) => g.measureText(q).width)); if (altEn > w * 0.27) { altP *= (w * 0.27) / altEn; altEn = w * 0.27; } g.font = tip(punto); }
  const yer = w * 0.9 - sb - ara - altEn - (altYanda ? h * 0.25 : 0);
  if (en > yer) { punto *= yer / en; g.font = tip(punto); en = g.measureText(yazi).width; }
  const toplam = sb + ara + en + (altYanda ? altEn + h * 0.25 : 0), x0 = x + (w - toplam) / 2, cy = icY + icH * (altAltta ? 0.38 : 0.52);
  const kab = bicim === 'harf' ? h * 0.035 : bicim === 'ahsap' ? h * 0.018 : bicim === 'isikli' ? h * 0.012 : 0;
  if (simge) simgeCiz(g, simge, x0 + sb / 2, icY + icH * 0.5, sb, renk, zemin, kab ? [kab, kab, 'rgba(0,0,0,0.42)'] : null);
  const tx = x0 + sb + ara;
  if (bicim === 'harf') { // kabartma: gölge, yan yüz, ön yüz
    g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = h * 0.07; g.shadowOffsetX = h * 0.045; g.shadowOffsetY = h * 0.06; g.fillStyle = koyult(renk, 0.5); g.fillText(yazi, tx + kab, cy + kab); g.restore();
    for (let k = 3; k > 0; k--) { g.fillStyle = koyult(renk, 0.52); g.fillText(yazi, tx + (kab * k) / 3, cy + (kab * k) / 3); }
    const f = g.createLinearGradient(0, cy - punto / 2, 0, cy + punto / 2); f.addColorStop(0, acik(renk, 0.25)); f.addColorStop(0.6, renk); f.addColorStop(1, koyult(renk, 0.12)); g.fillStyle = f; g.fillText(yazi, tx, cy);
  } else {
    if (kab) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillText(yazi, tx + kab, cy + kab); }
    if (bicim === 'teneke' && koyuZ) { g.lineJoin = 'round'; g.lineWidth = punto * 0.12; g.strokeStyle = koyult(zemin, 0.45); g.strokeText(yazi, tx, cy); }
    g.fillStyle = renk; g.fillText(yazi, tx, cy);
  }
  if (alt) {
    g.fillStyle = renk; g.globalAlpha = 0.92;
    if (altAltta) { let p = icH * 0.2; g.font = YAZI.duz(p); let e = g.measureText(alt).width; const sinir = Math.max(en, w * 0.86 - sb - ara); if (e > sinir) { p *= sinir / e; g.font = YAZI.duz(p); e = g.measureText(alt).width; } g.fillText(alt, tx + Math.max(0, (en - e) / 2), icY + icH * 0.79); }
    else { // yanda iki satır
      const ax = tx + en + h * 0.25; g.fillRect(ax - h * 0.12, icY + icH * 0.2, Math.max(1, h * 0.02), icH * 0.6); g.font = YAZI.duz(altP);
      altS.forEach((q, i) => g.fillText(q, ax, icY + icH * (altS.length === 1 ? 0.52 : 0.34 + i * 0.36)));
    }
    g.globalAlpha = 1;
  }
  // kir: üstten akan izler, alt kenarda toz, solma
  if (kir) {
    for (let k = 0; k < 9; k++) { const xx = x + r() * w, b = h * (0.2 + r() * 0.7), kk = h * (0.02 + r() * 0.06), q = g.createLinearGradient(0, y, 0, y + b); q.addColorStop(0, `rgba(48,40,30,${0.22 * kir * r()})`); q.addColorStop(1, 'rgba(48,40,30,0)'); g.fillStyle = q; g.fillRect(xx, y, kk, b); }
    const q = g.createLinearGradient(0, y + h * 0.72, 0, y + h); q.addColorStop(0, 'rgba(92,78,58,0)'); q.addColorStop(1, `rgba(92,78,58,${0.24 * kir})`); g.fillStyle = q; g.fillRect(x, y + h * 0.7, w, h * 0.3);
    if (bicim === 'teneke') for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${r() < 0.6 ? '112,62,34' : '225,218,200'},${0.25 + r() * 0.35})`; const rr = h * (0.008 + r() * 0.03), kx = r() < 0.6 ? x + (r() < 0.5 ? r() * h * 0.2 : w - r() * h * 0.2) : x + r() * w; g.beginPath(); g.ellipse(kx, y + (r() < 0.5 ? r() * h * 0.15 : h - r() * h * 0.15), rr * 1.6, rr, r() * 3, 0, 7); g.fill(); }
  }
  g.restore();
}
