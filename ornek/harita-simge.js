// Harita simgeleri: büyük harita (harita.js), küçük harita (harita-tema.js) ve listeler aynı çizimi kullanır. Emoji ve harf yok (telefondan
// telefona değişiyordu): renkli yuvarlak ya da iğne zemin + sade beyaz şekil. Tarayıcısız denenebilir (node).
//   simgeCiz(g, tur, x, y, { boy = 22, renk, soluk, secili })  → tuvale çizer; boy 12'nin altındaysa yalnız renkli nokta. İğnede (x, y) uçtur.
//   simgeDamga(g, tur, x, y, secenek, dpr)                     → aynısı, saklanan küçük resimden (yüzlerce simge ucuz çizilsin)
//   simgeKutu(tur, x, y, boy)                                  → kapladığı kutu [x0, y0, x1, y1] (yazı yerleştirme için)
//   simgeSvg(tur, boy)                                         → aynı simge, sayfadaki listeler için <svg> yazısı
//   durakTuru(durak)                                           → hızlı durağın (harita.js HIZLI_DURAKLAR, ilce.js) simge türü
import { temaRenk } from './tema-renk.js';

// ---- renkler: tek tablo (türler kümelenir; '--' ile başlayan temadan gelir) ----
const RENK = {
  gorev: ['--alt', '#f5b041'], hedef: ['--hedef', '#ff5a3c'], is: ['--isRota', '#ff8a1f'],
  ulasim: '#2563a8', yakit: '#0c7a6b', alisveris: '#7746b0', yemek: '#a8480f', saglik: '#c22f45', kamu: '#53657a', gezi: '#2c7a3f', tarim: '#66791d', av: '#4a5f2b', koy: '#7d5a36',
};
const IGNE = new Set(['gorev', 'hedef']);

// ---- şekiller: 24×24 kutuda, zemin yuvarlağı ortada. d: dolgu, c: çizgi (kalınlık), o: yuvarlak, oc: çember; k ile biten: zemin renginde oyuk ----
const TEKER = (a, b, y, r = 1.9) => [['ok', a, y, r + 0.7], ['ok', b, y, r + 0.7], ['o', a, y, r], ['o', b, y, r]];
const SEKIL = {
  durak: ['ulasim', ['c', 'M8.4 6.2 V18', 1.7], ['d', 'M9 6.4 H17.6 L15.4 9.6 L17.6 12.8 H9 Z']],
  gorev: ['gorev', ['d', 'M10.5 5.6 H13.5 L13 13.6 H11 Z'], ['o', 12, 16.8, 1.6]],
  hedef: ['hedef', ['o', 12, 12, 4]],
  benzin: ['yakit', ['d', 'M6.8 7.4 Q6.8 6.2 8 6.2 H12.4 Q13.6 6.2 13.6 7.4 V17.6 H6.8 Z'], ['dk', 'M8.3 7.8 H12.1 V10.8 H8.3 Z'], ['c', 'M13.6 12 H14.6 Q15.4 12 15.4 12.9 V15.6 Q15.4 16.8 16.5 16.8 Q17.6 16.8 17.6 15.6 V9.8 L15.4 7.4', 1.3]],
  galeri: ['alisveris', ['c', 'M5.8 9.4 L12 6 L18.2 9.4', 1.7], ['d', 'M6 16 V13.7 L7.6 13.1 L9.2 10.6 H14.4 L16.4 13.1 L18 13.7 V16 Z'], ...TEKER(8.9, 15.1, 16.2, 1.4)],
  araba: ['ulasim', ['d', 'M5 15.2 V12.4 L7 11.7 L9 8.2 H14.6 L17 11.7 L19 12.4 V15.2 Z'], ['dk', 'M9.9 9.5 H11.5 V11.7 H8.7 Z M12.7 9.5 H14 L15.4 11.7 H12.7 Z'], ...TEKER(8.5, 15.5, 15.3)],
  arazi: ['ulasim', ['d', 'M5.2 14.8 V7.6 H14 L15.6 10.8 H18.8 V14.8 Z'], ['dk', 'M6.6 8.9 H9.4 V10.9 H6.6 Z M10.7 8.9 H13.2 L14.2 10.9 H10.7 Z'], ...TEKER(8.6, 15.6, 15.2, 2.2)],
  taksi: ['ulasim', ['d', 'M10.2 7.6 V5.6 H13.6 V7.6 Z'], ['d', 'M5 15.6 V12.8 L7 12.1 L9 8.6 H14.6 L17 12.1 L19 12.8 V15.6 Z'], ['dk', 'M9.9 9.9 H11.5 V12.1 H8.7 Z M12.7 9.9 H14 L15.4 12.1 H12.7 Z'], ...TEKER(8.5, 15.5, 15.7)],
  minibus: ['ulasim', ['d', 'M5 15.4 V8.2 Q5 7 6.2 7 H15 Q16.2 7 16.8 8.2 L19 12 V15.4 Z'], ['dk', 'M6.4 8.4 H9.2 V11.2 H6.4 Z M10.4 8.4 H13 V11.2 H10.4 Z M14.2 8.4 H15.4 L16.9 11.2 H14.2 Z'], ...TEKER(8.6, 15.4, 15.5, 1.8)],
  otogar: ['ulasim', ['d', 'M7 7.2 Q7 5.6 8.6 5.6 H15.4 Q17 5.6 17 7.2 V16.2 H7 Z'], ['d', 'M8 16 H10 V18 H8 Z M14 16 H16 V18 H14 Z'], ['dk', 'M8.4 7.6 H15.6 V11.6 H8.4 Z'], ['ok', 9.4, 13.9, 0.9], ['ok', 14.6, 13.9, 0.9]],
  otopark: ['ulasim', ['d', 'M8.6 6.2 H13 Q16.8 6.2 16.8 9.9 Q16.8 13.6 13 13.6 H11 V17.8 H8.6 Z'], ['dk', 'M11 8.3 H12.8 Q14.4 8.3 14.4 9.9 Q14.4 11.5 12.8 11.5 H11 Z']],
  kapi: ['ulasim', ['c', 'M6.4 6.2 V17.8', 1.8], ['d', 'M8.8 10.6 H13.2 V7.4 L18.8 12 L13.2 16.6 V13.4 H8.8 Z']],
  ucak: ['ulasim', ['d', 'M11 5.8 Q12 4.4 13 5.8 V9.6 L19 13.4 V15.2 L13 13.4 V16.6 L14.8 18 V19.2 L12 18.4 L9.2 19.2 V18 L11 16.6 V13.4 L5 15.2 V13.4 L11 9.6 Z']],
  is: ['is', ['d', 'M7 7.2 H17 V18 H7 Z'], ['d', 'M9.8 5.4 H14.2 V8.6 H9.8 Z'], ['ck', 'M9 11 H15 M9 13.4 H15 M9 15.8 H13', 1.2], ['ck', 'M9.8 8.6 H14.2', 0.9]],
  kazi: ['is', ['c', 'M7 17 L13 11', 1.9], ['d', 'M11.4 9.6 L14.4 12.6 L17.8 11.6 Q18.6 7.6 17 7 Q16.4 5.4 12.4 6.2 Z']],
  av: ['av', ['oc', 12, 12, 4, 1.5], ['c', 'M12 5 V9.6 M12 14.4 V19 M5 12 H9.6 M14.4 12 H19', 1.5]],
  boks: ['gezi', ['d', 'M7 13.6 V9.4 Q7 6 10.6 6 H13.6 Q17.4 6 17.4 9.8 Q17.4 12.4 15.4 14 V14.6 H8.2 Q7 14.6 7 13.6 Z'], ['d', 'M8.6 15.6 H15.2 V18.2 H8.6 Z'], ['ck', 'M9.4 10.6 Q11.6 11.8 13.2 10.2', 1.2]],
  avbayi: ['av', ['d', 'M9.4 12.4 H14.6 L13 18 H11 Z'], ['c', 'M10.4 12.4 L8.2 9.8 L7.6 6 M8.2 9.8 L5.6 8.8 M13.6 12.4 L15.8 9.8 L16.4 6 M15.8 9.8 L18.4 8.8', 1.4]],
  koy: ['koy', ['d', 'M5.2 12.2 L12 6 L18.8 12.2 H16.8 V17.4 H7.2 V12.2 Z'], ['dk', 'M10.6 17.4 V13.6 H13.4 V17.4 Z']],
  mezra: ['koy', ['d', 'M7 12.4 L12 8 L17 12.4 H15.4 V16 H8.6 V12.4 Z']],
  eczane: ['saglik', ['c', 'M9 15 L15 9', 5.4], ['ck', 'M9.9 9.9 L14.1 14.1', 1.2]],
  hastane: ['saglik', ['d', 'M10.2 6.2 H13.8 V10.2 H17.8 V13.8 H13.8 V17.8 H10.2 V13.8 H6.2 V10.2 H10.2 Z']],
  otel: ['alisveris', ['c', 'M5.8 7.6 V17 M18.2 13 V17', 1.5], ['d', 'M5.8 12.4 H18.8 V15 H5.8 Z'], ['o', 8.8, 10.3, 1.5], ['d', 'M11 8.8 H15.6 Q18.6 8.8 18.6 11.6 H11 Z']],
  cami: ['kamu', ['d', 'M6 17.6 V13.2 Q6 9.4 10.4 7.6 Q14.8 9.4 14.8 13.2 V17.6 Z'], ['c', 'M10.4 8 V5.4', 1.1], ['d', 'M16.2 17.6 V8.6 L17.3 5.6 L18.4 8.6 V17.6 Z'], ['dk', 'M9 17.6 V14.8 Q10.4 13 11.8 14.8 V17.6 Z']],
  okul: ['kamu', ['d', 'M12 6.6 L19.4 10.2 L12 13.8 L4.6 10.2 Z'], ['d', 'M7.6 12.8 L12 15 L16.4 12.8 V15.6 Q12 18.6 7.6 15.6 Z'], ['c', 'M18.4 10.6 V15', 1.1]],
  lokanta: ['yemek', ['c', 'M7 6 V9 Q7 10.8 8.8 10.8 Q10.6 10.8 10.6 9 V6 M8.8 6 V18', 1.3], ['d', 'M14 18 V5.8 Q17.2 7.2 17.2 12.2 H15.6 V18 Z']],
  kafe: ['yemek', ['d', 'M8 6 H16 Q15.6 9.4 14.2 11 Q15.8 13.2 14.8 16 H9.2 Q8.2 13.2 9.8 11 Q8.4 9.4 8 6 Z'], ['c', 'M7 17.8 H17', 1.5]],
  ptt: ['kamu', ['d', 'M5.6 7.8 H18.4 V16.6 H5.6 Z'], ['ck', 'M6 8.4 L12 13.2 L18 8.4', 1.3]],
  belediye: ['kamu', ['d', 'M5.4 10.2 L12 5.8 L18.6 10.2 Z'], ['d', 'M7 11.2 H9 V15.4 H7 Z M11 11.2 H13 V15.4 H11 Z M15 11.2 H17 V15.4 H15 Z'], ['d', 'M5.8 16.2 H18.2 V18 H5.8 Z']],
  adliye: ['kamu', ['c', 'M12 5.6 V17.6 M7 8 H17 M8.8 17.8 H15.2', 1.4], ['c', 'M7 8 L5.2 12.8 M7 8 L8.8 12.8 M17 8 L15.2 12.8 M17 8 L18.8 12.8', 0.8], ['d', 'M4.6 12.8 H9.4 Q9 15.2 7 15.2 Q5 15.2 4.6 12.8 Z M14.6 12.8 H19.4 Q19 15.2 17 15.2 Q15 15.2 14.6 12.8 Z']],
  kamp: ['gezi', ['d', 'M12 6.2 L19 17.4 H5 Z'], ['dk', 'M12 11.6 L15.2 17.4 H8.8 Z']],
  seyir: ['gezi', ['d', 'M4.8 12 Q12 4.8 19.2 12 Q12 19.2 4.8 12 Z'], ['ok', 12, 12, 3.1], ['o', 12, 12, 1.6]],
  gezi: ['gezi', ['d', 'M12 5 L13.9 9.4 L18.7 9.8 L15.1 13 L16.2 17.7 L12 15.2 L7.8 17.7 L8.9 13 L5.3 9.8 L10.1 9.4 Z']],
  kale: ['gezi', ['d', 'M6.2 6.2 H8.6 V8 H10.8 V6.2 H13.2 V8 H15.4 V6.2 H17.8 V10.6 H16.4 V17.8 H7.6 V10.6 H6.2 Z'], ['dk', 'M10.6 17.8 V14.4 Q12 12.4 13.4 14.4 V17.8 Z']],
  turbe: ['gezi', ['d', 'M12 5 L17 10.4 H7 Z'], ['d', 'M8 11.2 H16 V17.8 H8 Z'], ['dk', 'M10.8 17.8 V14.6 Q12 13 13.2 14.6 V17.8 Z']],
  balon: ['gezi', ['d', 'M12 4.8 Q17 5 17 9.8 Q16.6 12.6 13.6 15 H10.4 Q7.4 12.6 7 9.8 Q7 5 12 4.8 Z'], ['d', 'M10.6 16.2 H13.4 V18.8 H10.6 Z']],
  park: ['gezi', ['o', 12, 9.8, 4.4], ['d', 'M11.1 13 H12.9 V18.4 H11.1 Z']],
  stat: ['gezi', ['oc', 12, 12, 5.4, 1.5], ['d', 'M12 9 L14.9 11.1 L13.8 14.4 H10.2 L9.1 11.1 Z'], ['c', 'M12 9 V6.6 M14.9 11.1 L17.1 10.4 M13.8 14.4 L15.2 16.3 M10.2 14.4 L8.8 16.3 M9.1 11.1 L6.9 10.4', 1]],
  zirve: ['gezi', ['d', 'M4.4 17.2 L10.4 6.8 L13.4 11.8 L14.8 9.8 L19.6 17.2 Z'], ['ck', 'M8.5 10.9 L10 12.1 L11 10.9 L12.4 12', 1.1]],
  market: ['alisveris', ['d', 'M6.4 6.4 H17.6 L19 11 H5 Z'], ['d', 'M6.6 11.8 H17.4 V17.8 H6.6 Z'], ['dk', 'M13 13.6 H15.8 V17.8 H13 Z M8 13.4 H11.4 V15.8 H8 Z']],
  tarla: ['tarim', ['c', 'M12 18.4 V8', 1.2], ['d', 'M12 8.4 Q10.2 6.6 12 4.6 Q13.8 6.6 12 8.4 Z M11.6 11.6 Q7.8 11.2 7.8 7.8 Q11.4 8.2 11.6 11.6 Z M12.4 11.6 Q16.2 11.2 16.2 7.8 Q12.6 8.2 12.4 11.6 Z M11.6 15.4 Q7.8 15 7.8 11.6 Q11.4 12 11.6 15.4 Z M12.4 15.4 Q16.2 15 16.2 11.6 Q12.6 12 12.4 15.4 Z']],
  at: ['tarim', ['d', 'M7.4 18 Q7.4 12.2 9.8 9.2 L9.4 5.6 L12 7.2 Q16.6 8.4 18.2 13 L16.4 14.8 L13.2 13 Q12.6 15.2 14.8 18 Z'], ['ok', 13, 10.2, 0.8]],
};
SEKIL.is.koyu = SEKIL.gorev.koyu = true;
const NOKTA = ['ulasim'];
export const SIMGE_TURLERI = Object.keys(SEKIL);
export const igneMi = (tur) => IGNE.has(tur);
export function simgeRenk(tur) { const r = RENK[(SEKIL[tur] ?? NOKTA)[0]]; return typeof r === 'string' ? r : temaRenk(r[0], r[1]); }

// açık zeminde koyu, koyu zeminde beyaz şekil (sarı üstünde beyaz okunmaz)
const sekilRengi = new Map();
function ustRenk(zemin) {
  let v = sekilRengi.get(zemin); if (v) return v;
  let r = 0, y = 0, b = 0; const h = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(zemin), n = /^rgba?\(([^)]+)\)/.exec(zemin);
  if (h) { const s = h[1].length === 3 ? [...h[1]].map((c) => c + c).join('') : h[1]; [r, y, b] = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)); } else if (n) [r, y, b] = n[1].split(/[ ,/]+/).map(Number);
  v = 0.299 * r + 0.587 * y + 0.114 * b > 150 ? temaRenk('--altYazi', '#15110a') : '#fff'; sekilRengi.set(zemin, v); return v;
}

// ---- yol yazısı (SVG alt kümesi: M L H V Q Z) → çizim adımları; bir kez çözülür ----
const cozulmus = new Map();
function coz(yazi) {
  let L = cozulmus.get(yazi); if (L) return L; L = [];
  let x = 0, y = 0;
  for (const m of yazi.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const s = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [];
    if (m[1] === 'H') { x = s[0]; L.push(['L', x, y]); } else if (m[1] === 'V') { y = s[0]; L.push(['L', x, y]); } else if (m[1] === 'Z') L.push(['Z']); else { L.push([m[1], ...s]); x = s.at(-2); y = s.at(-1); }
  }
  cozulmus.set(yazi, L); return L;
}
function yol(g, yazi) { g.beginPath(); for (const a of coz(yazi)) { if (a[0] === 'M') g.moveTo(a[1], a[2]); else if (a[0] === 'L') g.lineTo(a[1], a[2]); else if (a[0] === 'Q') g.quadraticCurveTo(a[1], a[2], a[3], a[4]); else g.closePath(); } }
const TAM = Math.PI * 2, IGNE_BOY = 0.86; // iğnede yuvarlağın ortası ucun bu kadar (×boy) üstünde
function sekilCiz(g, S, zemin, on) {
  g.lineCap = g.lineJoin = 'round';
  for (let i = 1; i < S.length; i++) {
    const p = S[i], oyuk = p[0].endsWith('k'), t = oyuk ? p[0].slice(0, -1) : p[0];
    g.fillStyle = g.strokeStyle = oyuk ? zemin : on;
    if (t === 'd') { yol(g, p[1]); g.fill(); } else if (t === 'c') { yol(g, p[1]); g.lineWidth = p[2]; g.stroke(); } else { g.beginPath(); g.arc(p[1], p[2], p[3], 0, TAM); if (t === 'oc') { g.lineWidth = p[4]; g.stroke(); } else g.fill(); }
  }
}

export function simgeCiz(g, tur, x, y, { boy = 22, renk, soluk = false, secili = false } = {}) {
  const S = SEKIL[tur] ?? NOKTA, zemin = renk ?? simgeRenk(tur), r = boy / 2;
  g.save(); if (soluk) g.globalAlpha *= 0.5;
  if (boy < 12 || S.length < 2) { // uzakta ya da bilinmeyen tür: nokta
    const q = boy < 12 ? r : Math.min(r, 5); g.beginPath(); g.arc(x, y, q, 0, TAM); g.fillStyle = zemin; g.fill(); g.strokeStyle = secili ? temaRenk('--alt', '#f5b041') : '#fff'; g.lineWidth = Math.max(1, q * 0.32); g.stroke(); g.restore(); return;
  }
  let cy = y;
  if (IGNE.has(tur)) { // iğne: uç (x, y)'de
    cy = y - boy * IGNE_BOY; const a = 0.62, ux = Math.sin(a) * r, uy = Math.cos(a) * r;
    g.beginPath(); g.arc(x, cy, r, Math.PI / 2 + a, Math.PI / 2 - a + TAM); g.quadraticCurveTo(x + ux * 0.55, cy + uy + boy * 0.14, x, y); g.quadraticCurveTo(x - ux * 0.55, cy + uy + boy * 0.14, x - ux, cy + uy); g.closePath();
  } else { g.beginPath(); g.arc(x, cy, r - 0.75, 0, TAM); }
  if (secili) { g.lineJoin = 'round'; g.strokeStyle = temaRenk('--alt', '#f5b041'); g.lineWidth = 6; g.stroke(); }
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 3.4; g.stroke(); // ince koyu dış hat: açık ve koyu haritada seçilsin
  g.fillStyle = zemin; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke();
  g.translate(x, cy); g.scale(boy / 25, boy / 25); g.translate(-12, -12);
  sekilCiz(g, S, zemin, S.koyu ? ustRenk(zemin) : '#fff');
  g.restore();
}

export function simgeKutu(tur, x, y, boy = 22) {
  const r = boy / 2 + 1.5; return IGNE.has(tur) && boy >= 12 ? [x - r, y - boy * IGNE_BOY - r, x + r, y + 1] : [x - r, y - r, x + r, y + r];
}

// ---- saklanan küçük resim: aynı tür ve boy bir kez çizilir ----
const damgalar = new Map();
export function simgeDamga(g, tur, x, y, secenek = {}, dpr = 1) {
  const { boy = 22, soluk = false, secili = false } = secenek, renk = secenek.renk ?? simgeRenk(tur), k = `${tur}|${boy}|${renk}|${soluk ? 1 : 0}${secili ? 1 : 0}|${dpr}|${secili ? temaRenk('--alt', '#f5b041') : ''}`;
  let d = damgalar.get(k);
  if (!d) {
    if (damgalar.size > 400) damgalar.clear(); // tema ve ekran değişince eskiler birikmesin
    const b = simgeKutu(tur, 0, 0, boy).map((v, i) => Math.floor(v) + (i < 2 ? -4 : 5)), c = document.createElement('canvas'); c.width = Math.ceil((b[2] - b[0]) * dpr); c.height = Math.ceil((b[3] - b[1]) * dpr);
    const h = c.getContext('2d'); h.setTransform(dpr, 0, 0, dpr, 0, 0); simgeCiz(h, tur, -b[0], -b[1], { boy, renk, soluk, secili });
    damgalar.set(k, (d = { c, x: b[0], y: b[1], w: c.width / dpr, h: c.height / dpr }));
  }
  g.drawImage(d.c, Math.round((x + d.x) * dpr) / dpr, Math.round((y + d.y) * dpr) / dpr, d.w, d.h);
}

export function simgeSvg(tur, boy = 26) {
  const S = SEKIL[tur] ?? NOKTA, zemin = simgeRenk(tur), on = S.koyu ? ustRenk(zemin) : '#fff', p = [`<circle cx="12" cy="12" r="12" fill="${zemin}"/>`];
  for (let i = 1; i < S.length; i++) {
    const q = S[i], oyuk = q[0].endsWith('k'), t = oyuk ? q[0].slice(0, -1) : q[0], R = oyuk ? zemin : on;
    p.push(t === 'd' ? `<path d="${q[1]}" fill="${R}"/>` : t === 'c' ? `<path d="${q[1]}" fill="none" stroke="${R}" stroke-width="${q[2]}" stroke-linecap="round" stroke-linejoin="round"/>` : t === 'oc' ? `<circle cx="${q[1]}" cy="${q[2]}" r="${q[3]}" fill="none" stroke="${R}" stroke-width="${q[4]}"/>` : `<circle cx="${q[1]}" cy="${q[2]}" r="${q[3]}" fill="${R}"/>`);
  }
  return `<svg viewBox="0 0 24 24" width="${boy}" height="${boy}" aria-hidden="true">${p.join('')}</svg>`;
}

// ---- hızlı durak → simge: önce kimlik, sonra adındaki söz ----
const DURAK_ID = {
  carsi: 'market', saray: 'kale', balon: 'balon', santiye: 'kazi', eli: 'at', kamp1: 'kamp', kamp2: 'kamp', zirveYakin: 'zirve', kucukAgriZirve: 'zirve', tendurekZirve: 'zirve', kucukAgriEtek: 'gezi', agriUcurum: 'seyir', tendurekGol: 'seyir', tendurekKrater: 'seyir',
  nuh: 'gezi', meteor: 'gezi', cayocagi: 'kafe', av: 'av', galeri: 'galeri', taksi: 'taksi', avbayi: 'avbayi', boks: 'boks', sofor: 'minibus', kumbet: 'turbe', okullar: 'okul', stat: 'stat', kiyi: 'seyir', kanal: 'seyir', kanyon: 'seyir', selale: 'seyir', toklucak: 'seyir', viyaduk: 'durak', havalimani: 'ucak',
  meya: 'gezi', kaplica: 'gezi', kule: 'gezi', kopru: 'gezi', balikgolu: 'seyir', 'balikgolu-bati': 'seyir',
};
const DURAK_SOZ = [[/cami/i, 'cami'], [/hastane/i, 'hastane'], [/otogar/i, 'otogar'], [/adalet|adliye/i, 'adliye'], [/belediye/i, 'belediye'], [/okul/i, 'okul'], [/stad?[ıi]|stat/i, 'stat'], [/park|bahçe/i, 'park'], [/zirve/i, 'zirve'], [/kale/i, 'kale'], [/kümbet|türbe/i, 'turbe'], [/havaliman/i, 'ucak'], [/çarşı/i, 'market'], [/göl|şelale|kanyon|kıyı|seyir/i, 'seyir'], [/kamp/i, 'kamp']];
export function durakTuru(d) {
  if (!d) return 'durak'; if (d.ilce) return 'kapi'; if (d.av) return 'av'; if (d.sofor) return 'minibus';
  return DURAK_ID[d.id] ?? DURAK_SOZ.find(([r]) => r.test(d.ad ?? ''))?.[1] ?? 'durak';
}
