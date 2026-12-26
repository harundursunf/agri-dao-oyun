// Ağrı Spor Lisesi (Ağrı Merkez, eğitim kampüsü, ortak avlunun doğusu): bodrumlu dört kat, öne çıkan orta blok, iki bej niş, geniş taş merdiven, cephe boyunca dönüşlü rampa, koyu saçaklı kırmızı dam (kodla çizim).
//   SPOR_YER | sporVeri(sehir): dunyaKur'dan önce, merkez-guzelsanat.js'ten SONRA (sokak, kapı ve avlunun batısı onun dosyasında) | sporBos(x, z) | sporKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe foto-merkez/14 ve 55 (karşıdan, bütün cephe), yeni tabela, merdiven ve gerçek renkler foto-merkez/56; ölçüler 55'in kamerası çözülerek; taban, çatı, çatı katı, rampa, arka çukurlar uydudan (±1 m).
//   Yerin kanıtı: Bakanlığın noktası yapının üstünde; uyduda merdiven, onun güneyindeki dönüşlü rampa, öne çıkan orta çatı fotoğraftaki düzenle aynı; komşu okulun 2026-10 fotoğrafında ve kampüsün açılış haberinde (2015-10) aynı yapı aynı yerde görünür.
// TAHMİN: arka ve yan cepheler, rampanın güney ucundaki basamaklar, arkadaki iki çukurun içi, kulübenin görünüşü, çitin biçimi. Tabeladaki amblem çizilmedi, yerinde boş daire var.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, kirma, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kulube, merkezMi, yuvarla } from './okul-ortak.js';

const O = [-3290.5, 135.95], ACI = 80.4, W = cerceve(O, ACI), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u güneye, +v batıya (avluya); v = 0 kanatların ön yüzü
const GRI = '#998988', BEJ = '#cbb5a7', PEMBE = '#bda89d', TAS = '#625a56', DAM = '#8f4540', SACAK = '#3b3030', TAVAN = '#75676a', BEYAZ = '#f1efe9', BASAMAK = ['#b7b2a8', '#aaa59b'], ALIN = '#7f7a71', DEMIR = '#3d3a3a';
const KOT = 2.05, KH = 3.4, HK = 13.15, CV = 1.4, CU = 8.2, KU = 18.95, UC = 22.35, ARK = -17, GR = 2.93; // KOT: zemin katın yerden yüksekliği; öbür kotlar zemin kattan: HK saçak, GR gri kuşağın üstü. CV, CU: orta blok; KU: merdiven bölümlerinin başı
const MER = [-5.2, 5.5, 1.6, 5.25], RA = { v: [0.2, 1.95, 2.15, 4.15], u: [5.5, 17.4, 19.2, 7.6], son: 21.9, h: -1.15 }; // RA: üst kol, dönüş sahanlığı, alt kol
const CIZGI = [[-UC, -0.55], [-KU, -0.55], [-KU, 0], [KU, 0], [KU, -0.55], [UC, -0.55], [UC, ARK], [-UC, ARK]];
const TABAN = { ana: CIZGI.map((q) => W(...q)), teras: dunya(W, [MER[0], 0, RA.u[2], RA.v[3]]) };
const KAMPUS = [[-3297, 100], [-3264.5, 95], [-3249.5, 167.5], [-3285.6, 178], [-3297, 180.4]]; // ortak avlunun x > -3297 şeridi, doğu ve güney çiti
const AVLU = [[-3297, 100.6], [-3279, 97.8], W(-25, -3), W(-25, -20.5), W(25, -20.5), [-3260.5, 170.5], [-3285.6, 178], [-3297, 180.4]];
const CIM = [W(-20.5, 0.1), W(-20.5, 3.9), W(-6, 3.9), W(-6, 0.1)], KULUBE = cerceve([-3281.3, 172.4], -16), KUL = [-1.8, -1.8, 1.8, 1.8];
TABAN.kulube = dunya(KULUBE, KUL);
export const SPOR_YER = [{ x: -3282, z: 137, r: 52 }];
export const sporBos = (x, z) => x > -3297.1 && x < -3249 && z > 94 && z < 181 && icinde(x, z, KAMPUS);
export function sporVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezSpor) return 0; const n = yerAc(sehir, 'spor', TABAN); duvarAyikla(sehir, sporBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(CIM), t: 'bahce' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); sehir.merkezSpor = true; return n;
}

let ON = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const z0 = B.Y(...W(0, 5.4)) + 0.03, y0 = z0 + KOT, y = (h) => y0 + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = (F, s, h, w = 0.7, b = 1.65, renk = h < GR ? GRI : BEJ) => { const o = h < -1 ? 0.06 : 0.05; if (ince) { parca(B, F, s - w / 2 - 0.05, s + w / 2 + 0.05, y(h) - 0.05, y(h + b) + 0.05, BEYAZ, o - 0.02); parca(B, F, s - w / 2 - 0.09, s + w / 2 + 0.09, y(h) - 0.12, y(h) - 0.05, renk === BEJ ? '#b7a498' : '#85787a', 0.075); if (b > 1.2) parca(B, F, s - w / 2, s + w / 2, y(h + b * 0.73), y(h + b * 0.73) + 0.055, BEYAZ, o + 0.02); } tekPencere(B, F, s, y(h), w, b, { stil: 1, cerceve: BEYAZ, sove: renk, sadeCam: true, o }); };
  const kutu = (r, a, b, renk, { ust = null, yok = [], alt = null } = {}) => { yuzler(dunya(W, r)).forEach((F, i) => { if (!yok.includes(i)) parca(B, F, 0, F.L, y(a), y(b), renk, 0); }); const K = [[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]]; if (ust) cokgen(B, K.map(([u, v]) => q(u, v, b)), ust, UST); if (alt) cokgen(B, K.map(([u, v]) => q(u, v, a)), alt, ALT); };
  // gövde: gri zemin kuşağı, üstü bej, ince beyaz derzler, dipte koyu moloz taş
  const L = duvarlar(B, TABAN.ana, y0, HK, BEJ, { borusuz: true }), [solUc, , on, , sagUc, sagYan, arka, solYan] = L;
  L.forEach((F) => { const Y = [0, 0.5, 1].map((s) => { const p = F.P(F.L * s, 0); return B.Y(p[0], p[2]); }), g = Math.min(...Y), t = Math.max(...Y); parca(B, F, 0, F.L, g - 0.8, y(GR), GRI, 0.012); parca(B, F, 0, F.L, g - 0.8, t + 0.42, TAS, 0.045, TIP.TAS); if (ince) for (let k = 0; k < 3; k++) if (F !== arka || k) parca(B, F, 0, F.L, y(GR + k * KH) - 0.025, y(GR + k * KH) + 0.035, '#efe9df', 0.02); });
  // kanatlar: her katta dörder çift pencere; bodrumda içeri çekik gözler
  const cift = (F, su, u, bod = true) => { for (let k = 0; k < 4; k++) for (const d of [-0.55, 0.55]) pen(F, su(u + d), k * KH + 0.87); if (bod) { const s = su(u); parca(B, F, s - 1.1, s + 1.1, y(-1.95), y(-0.45), '#7d6e6c', 0.05); if (ince) parca(B, F, s - 1.1, s + 1.1, y(-0.62), y(-0.45), '#5f5351', 0.056); pen(F, s, -1.72, 1.67, 0.72); } };
  const so = (u) => u + KU, sa = (u) => UC - u; for (const u of [9.35, 12.02, 14.69, 17.36]) for (const s of [-1, 1]) { cift(on, so, s * u); cift(arka, sa, s * u, false); }
  { const s = so(-6.7); parca(B, on, s - 1.1, s + 1.1, y(-1.95), y(-0.45), '#7d6e6c', 0.05); pen(on, s, -1.72, 1.67, 0.72); }
  // uçlardaki merdiven bölümleri: kat aralarında küçük pencere, yerde bej kapı
  for (const [F, dis] of [[solUc, 1], [sagUc, -1]]) { const s = F.L / 2 + dis * 0.05, t = F === solUc ? B.Y(...W(-20.6, 0)) - y0 + 0.08 : RA.h; for (const h of [2.55, 5.95, 9.35]) pen(F, s, h, 1.04, 1, h < 3 ? GRI : BEJ); parca(B, F, s - 0.6, s + 0.6, y(t), y(t + 2.2), '#d3c4b2', 0.07, TIP.METAL); }
  for (const F of [solYan, sagYan]) for (let k = 0; k < 4; k++) for (const s of [F.L / 2 - 0.55, F.L / 2 + 0.55]) pen(F, s, k * KH + 0.87);
  // arka orta bölüm (tahmin): gri kuşak saçağa kadar çıkar, altı pencere
  { parca(B, arka, sa(CU), sa(-CU), y(GR - 0.1), y(HK), GRI, 0.014); for (let k = 0; k < 4; k++) for (const u of [-6.42, -3.85, -1.28, 1.28, 3.85, 6.42]) pen(arka, sa(u), k * KH + 0.87, 1, 1.6, GRI); for (const u of [-UC + 1.7, UC - 1.7]) for (const h of [2.55, 5.95, 9.35]) pen(arka, sa(u), h, 1.04, 1, h < 3 ? GRI : BEJ); }
  // orta blok: üstte bütün kat, altında iki geniş pencereli yan çıkma ve tabelalı orta çıkma; aralarında bej niş
  const NIS = 9.55, F = yuz(W(-CU, CV), W(CU, CV)), sf = (u) => u + CU; kutu([-CU, 0, CU, CV], NIS, HK + 0.06, GRI, { yok: [2], alt: TAVAN }); for (const [a, b] of [[-CU, -4.85], [-2.7, 2.7], [4.85, CU]]) kutu([a, 0, b, CV], 2.75, NIS, GRI, { yok: [2], alt: TAVAN });
  for (const u of [-6.42, -3.85, -1.28, 1.28, 3.85, 6.42]) pen(F, sf(u), 3 * KH + 0.87, 1, 1.62, GRI); if (ince) parca(B, F, 0, F.L, y(9.78), y(9.84), '#e6dfd8', 0.02);
  for (let k = 1; k < 3; k++) { for (const u of [-1.28, 1.28]) pen(F, sf(u), k * KH + 0.87, 1, 1.62, GRI); for (const u of [-3.88, 3.88]) pen(on, so(u), k * KH + 0.87, 1, 1.62); for (const [a, b] of [[-7.72, -5.36], [5.36, 7.72]]) { const h = k * KH + 0.87; camKapi(B, F, sf(a), sf(b), y(h), y(h + 1.6), { cerceve: BEYAZ, kanat: 0.78 }); parca(B, F, sf(a) - 0.06, sf(b) + 0.06, y(h - 0.09), y(h), '#d9d3ca', 0.1); if (ince) parca(B, F, sf(a), sf(b), y(h + 1.1), y(h + 1.16), BEYAZ, 0.08); } }
  // giriş: iki çift kanatlı kapı, iki yanda altı beyaz panolu camekân, aralarda gri ayaklar; çıkmaların altında ikişer dar pencere
  const CAMLI = [[-5.12, -2.88], [-2.45, -0.18], [0.32, 2.66], [3.08, 5.32]]; CAMLI.forEach(([a, b], i) => { const kapi = i === 1 || i === 2; camKapi(B, on, so(a), so(b), y(0), y(2.6), { cerceve: '#efede8', kanat: (b - a) / (kapi ? 4 : 3) }); if (kapi) { for (let k = 0; k < 4; k++) if (i === 2 || k === 0 || k === 3) { const s = so(a) + ((k + 0.5) * (b - a)) / 4; parca(B, on, s - 0.25, s + 0.25, y(0.05), y(0.85), '#eeebe5', 0.075); } } else parca(B, on, so(a), so(b), y(0), y(0.95), '#e9e6e0', 0.075); parca(B, on, so(a), so(b), y(kapi ? 2 : 1.95), y(kapi ? 2.07 : 2.01), '#efede8', 0.08); });
  for (const u of [-5.4, -2.66, 0.07, 2.87, 5.6]) B.kutu(...W(u, 0.1), 0.2, 0.14, y(0), y(2.75), GRI, { U: W.U, ust: false }); for (const u of [6.13, 7.22]) for (const s of [-1, 1]) pen(on, so(s * u), 0.87);
  for (const u of [-3.8, 3.8]) B.lamba.push(q(u, 1, 2.6));
  // dam: koyu saçaklı kırma, öne çıkan orta çatı, mahyada kendi saçağı olan çatı katı
  const cati = (r, h, t, yuk) => { kirma(B, W, r, y(h), t, yuk, DAM, SACAK, TAVAN); if (ince) yuzler(dunya(W, [r[0] - t, r[1] - t, r[2] + t, r[3] + t])).forEach((K) => { parca(B, K, 0, K.L, y(h) - 0.24, y(h) + 0.01, SACAK, 0.12, TIP.METAL); cokgen(B, [K.P(0, y(h) + 0.01, 0.12), K.P(K.L, y(h) + 0.01, 0.12), K.P(K.L, y(h) + 0.01, 0), K.P(0, y(h) + 0.01, 0)], SACAK, UST, TIP.METAL); }); }; // saçak alnı ve oluk koyu
  cati([-UC, ARK, UC, -0.05], HK, 0.65, 2.75); cati([-CU, -16.6, CU, CV], HK + 0.1, 0.5, 2.65);
  { const r = [-7.8, -12.2, -2.4, -4.8]; kutu(r, HK + 0.6, 16.2, '#6d5b57'); cati(r, 16.45, 0.5, 0.95); const p = W(5.8, -8.5); if (ince) B.boru([p[0], y(15.6), p[1]], [p[0], y(18.2), p[1]], 0.04, '#6b6f72', { m: 4 }); }
  giris(B, z0, y0, y, q); ON = { F, y };
}
// merdiven ve rampa
function giris(B, z0, y0, y, q) {
  const [m0, m1, mv, uc] = MER, yer = B.Y(...W(0, uc)), low = z0 - 1.1, ince = !B.mobil, K = { renk: DEMIR, engel: false, bar: ince ? [0.12, 0.62, 0.95] : [0.95], adim: 1.5 };
  cokgen(B, [q(m0, 0, 0), q(m1, 0, 0), q(m1, mv, 0), q(m0, mv, 0)], '#b1b0a7', UST, TIP.MERMER); yuruAlan(B, W, [m0, -0.02, m1, mv + 0.02], y0); merdiven(B, W, { u0: m0, u1: m1, v0: mv, ust: y0, alt: yer, bas: 0.304, h: 0.158, renk: BASAMAK, alin: ALIN });
  for (const [a, b] of [[m0 - 0.22, m0], [m1, m1 + 0.22]]) prizma(B, W, [[0, low], [uc, low], [uc, yer + 0.06], [mv, y0 + 0.02], [0, y0 + 0.02]], a, b, '#9c9b92', { tip: TIP.BETON });
  const kor = (P) => { korkuluk(B, P, K); for (let i = 1; i < P.length; i++) B.engel.push([P[i - 1][0], P[i - 1][2], P[i][0], P[i][2], 0.08]); };
  kor([q(m0 - 0.1, 0.1, 0), q(m0 - 0.1, mv, 0), [W(m0 - 0.1, uc)[0], yer + 0.05, W(m0 - 0.1, uc)[1]]]); const sagAlt = W(m1 + 0.12, uc); kor([q(m1 + 0.12, RA.v[1] + 0.12, -0.13), [sagAlt[0], yer + 0.05, sagAlt[1]]]);
  // rampa: X'in +v ekseni güneye bakar; üst kol cepheye bitişik, alt kol avlu yanında geri döner
  const X = cerceve(O, ACI - 90), [v0, v1, v2, v3] = RA.v, [a, b, c, d] = RA.u, h = RA.h, dip = Math.min(B.Y(...W(RA.son + 1.5, 1)), z0) - 0.8, ay = B.Y(...W(d - 0.3, (v2 + v3) / 2)) + 0.02, bt = { tip: TIP.BETON, ust: '#a8a29a' }, s = m1 + 0.22;
  prizma(B, X, [[a, dip], [b, dip], [b, y(h)], [a, y0]], -v1, 0, PEMBE, bt); prizma(B, X, [[s, dip], [b, dip], [b, y(h) + 0.12], [s, y0 + 0.12]], -v2, -v1, PEMBE); prizma(B, X, [[d, dip], [b, dip], [b, y(h)], [d, ay]], -v3, -v2, PEMBE, bt); prizma(B, X, [[d, dip], [c, dip], [c, y(h) + 0.12], [b, y(h) + 0.12], [d, ay + 0.12]], -v3 - 0.18, -v3, PEMBE);
  prizma(B, X, [[b, dip], [c, dip], [c, y(h)], [b, y(h)]], -v3, 0, PEMBE, bt); prizma(B, X, [[c, dip], [RA.son, dip], [RA.son, y(h)], [c, y(h)]], -v1, 0.56, PEMBE, bt);
  yuruAlan(B, W, [a - 0.05, 0, b, v1], (u) => y0 + (h * (u - a)) / (b - a)); yuruAlan(B, W, [d, v2 - 0.2, b, v3], (u) => ay + ((y(h) - ay) * (u - d)) / (b - d)); yuruAlan(B, W, [b - 0.02, 0, c, v3], y(h)); yuruAlan(B, W, [c - 0.02, -0.55, RA.son, v1], y(h));
  const g = (v1 + v2) / 2, e = v3 + 0.09; kor([q(s, g, 0.12), q(b, g, h + 0.12)]); kor([q(c, v1 - 0.06, h), q(c, e, h + 0.12), q(b, e, h + 0.12), [W(d, e)[0], ay + 0.12, W(d, e)[1]]]); kor([q(c, v1 - 0.06, h), q(RA.son, v1 - 0.06, h)]);
  { const alt = B.Y(...W(RA.son + 2.2, 0.7)); merdiven(B, X, { u0: -v1, u1: 0.55, v0: RA.son, ust: y(h), alt, bas: 0.29, renk: BASAMAK, alin: ALIN }); const n = Math.max(1, Math.round((y(h) - alt) / 0.165)), z = RA.son + (n - 1) * 0.29, N = [[RA.son, dip], [z, dip], [z, alt + 0.05], [RA.son, y(h) + 0.02]]; prizma(B, X, N, -v1 - 0.18, -v1, PEMBE); prizma(B, X, N, 0.55, 0.7, PEMBE); const p = W(z, v1 + 0.08); kor([q(RA.son, v1 + 0.08, h), [p[0], alt + 0.05, p[1]]]); }
}

function avlu(B) {
  const D = { h: 1.7, dh: 0.5, duvar: '#b9b1a4', ust: '#c7c0b3', demir: '#5a605e', adim: 3.2, ince: false }, K = KAMPUS; tel(B, [K[1], K[2]], D); tel(B, [K[2], K[3]], { ...D, duvar: '#cbbcae', dh: 1.1, h: 1.6 });
  kulube(B, KULUBE, KUL, { duvar: BEJ, dam: DAM, sacak: SACAK, pencere: [0, 3], kapi: 2 });
  // cephenin önündeki çim, bordürü ve bayrak direği
  B.yama(CIM, 0.05, '#7f8a55'); for (let i = 1; i < 4; i++) B.duvar(CIM[i - 1], CIM[i], 0.16, 0.16, '#bdb7ab', { ust: '#cbc5ba', engel: false }); { const p = W(-7.3, 4.6); bayrak(B, p, 5.6, 0.85, 2.7); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
  // arkada bodruma inen iki çukurun alçak duvarları
  for (const u of [-6, 2]) { const P = [W(u, ARK - 0.1), W(u, ARK - 5.4), W(u + 4, ARK - 5.4), W(u + 4, ARK - 0.1)]; B.yama([P[0], P[1], P[2], P[3]], 0.05, '#77736d'); for (let i = 1; i < 4; i++) B.duvar(P[i - 1], P[i], 0.95, 0.22, '#c5b6a8', { ust: '#d3c8bc' }); }
}
const levhalar = ({ F, y }) => [{ F, s: [CU - 2.78, CU + 2.78], y: [y(2.76), y(3.96)], o: 0.14, px: [1024, 221], ciz: (g, w, h) => {
  const kose = (x, r, renk) => { g.fillStyle = renk; g.beginPath(); g.moveTo(x + r, x); g.lineTo(w - x - r, x); g.arcTo(w - x, x, w - x, x + r, r); g.arcTo(w - x, h - x, w - x - r, h - x, r); g.lineTo(x + r, h - x); g.arcTo(x, h - x, x, h - x - r, r); g.arcTo(x, x, x + r, x, r); g.fill(); };
  dolgu(g, '#e2783f', 0, 0, w, h); kose(9, 74, '#f4f2ee'); g.strokeStyle = '#e3cfc4'; g.lineWidth = 5; g.fillStyle = '#faf8f5'; g.beginPath(); g.arc(100, h / 2, 76, 0, 7); g.fill(); g.stroke();
  yazi(g, 'AĞRI / MERKEZ', 204, 54, 36, '#4c4b4d', { hiza: 'left', en: 260, kalin: 700 }); yazi(g, 'AĞRI SPOR LİSESİ', 202, 136, 104, '#4c4b4d', { hiza: 'left', en: 752, kalin: 900 }); } }];
export const sporKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_spor', mobil ? [['yapi', O, (B) => { yapi(B); avlu(B); }]] : [['yapi', O, yapi], ['avlu', [-3280, 160], avlu]], zemin, mobil); return levhaKur(R, 'merkez_spor', O, zemin, levhalar(ON), { mobil, boy: 256 }); };
export const SPOR_OLCU = { TABAN, YURU: [[W(0.5, 6.2), W(0.5, 4), W(0.5, 1.2), W(1.5, 0.45)], [W(6.7, 6), W(6.7, 3.3), W(9, 3.15), W(18.3, 3.15), W(18.3, 1.05), W(12, 1.05), W(4.6, 1.05), W(1.5, 0.6)], [W(18.3, 1.05), W(20.6, 0.6), W(21.7, 0.6), W(24.6, 0.6)]] };
