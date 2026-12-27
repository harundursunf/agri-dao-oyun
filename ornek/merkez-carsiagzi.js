// Ağrı Merkez: Cumhuriyet Caddesi yaya çarşısının güney ağzı, Hanibaba Bulvarı ile Eski Van Caddesi'nin kavşağı (kodla çizim).
//   Refüjün batı parçası ve bariyerleri, yaya geçidi, reklam kulesi, halk WC'si ve üstündeki teras, zabıta kulübesi, çift kollu direkler, dolaplar, dubalar.
//   CARSIAGZI_YER | carsiagziVeri(sehir): caddeVeri, merkezCamiVeri ve carsiVeri'den SONRA | carsiagziBos(x, z) | carsiagziKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: kullanıcının balkondan çektirdiği kavşak videosu (yalnız bakıldı). Kameranın yeri caminin dört minaresi, refüj ve kuyumcu köşesinden çözüldü: Eski Van Caddesi'nin batı köşesi, bakış doğu-kuzeydoğu; ölçülerin payı ±2–3 m.
// Yerler oyundaki yollara oturtuldu: refüj iki kolun arasında (yarı eni 1,1 m) kalır, yola yalnız boya ve parke gelir; engel yoktur. Işıklı direkler köşe rengiyle yanar, yeni ışık kaynağı yok.
// Amblemlerin yeri boş dairedir. Tabelalarda yalnız videoda okunan yazı var.
// TAHMİN: refüjün x 126'nın batısı ve x 186'nın doğusu (videoda görünmüyor, aynı düzende sürdürüldü), gri kamera direğinin boyu, kulenin kuzey yüzü, terasın derinliği ve arka çiti, terasa çıkan basamak,
//   WC'nin içi (yalnız koyu açıklık), kaldırımdan cami meydanına inen eğim (videoda düz zemin; oyunda 0,6 m kot farkı var), kuyumcunun önünde kaldırımdan eşiğe inen döşeme, dubaların kaldırım kenarındaki yeri (videoda yolun üstünde; oyunda oradan araba geçer), refüj direklerinin x 197'deki sonuncusu, çalıların tek tek yeri. Yoldaki geçici "yol çalışması" üçgeni konmadı.
import { bolumKur, icinde, ara, uz, sirala, SICAK, SOGUK } from './eleskirt-ortak.js';
import { cerceve, yuz } from './tutak-ortak.js';
import { korkuluk, merdiven, merkezMi } from './okul-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { caddeler } from './ilce-cadde.js';

const UST = [0, 1, 0], ALT = [0, -1, 0], rast = (i, t = 0) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };

// ================= yerler =================
// bulvarın refüj ekseni (oyundaki caddenin ekseni): x → z
const EKSEN = [[108, 103.78], [113.2, 103.38], [121.1, 102.74], [130.1, 102.06], [135.5, 101.67], [142, 101.29], [150, 101.09], [160, 101.06], [173, 101.06], [186, 100.68], [194, 100.2], [202, 99.5]];
const eksen = (x) => { let i = 1; while (i < EKSEN.length - 1 && EKSEN[i][0] < x) i++; const [a, b] = [EKSEN[i - 1], EKSEN[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
const R = (x, d = 0) => [x, eksen(x) + d]; // refüjün üstünde, eksenin d m güneyi
const BATI = [113, 142.5], GECIT = [142.5, 150.8], DOGU = [151, 199], YARI = 1.08, RY = 0.67; // refüj parçaları; RY: refüjün üstü, araziden
const VDIREK = [135.5, 167, 197.2], KULE = 155.2;
const VAN = [[131.3, 111.9], [128.44, 116.63], [125.74, 124.13], [125.79, 132.12]]; // Eski Van Caddesi'nin ekseni: parke döşeme buradan
// halk WC'si: u cephe boyunca (batıdan doğuya), +v caddeye doğru
const W = cerceve([164, 85.6], 36), SOL = -8.9, SAG = 6, ARKA = -6.4, BU = -6.2, BV = -4.2, ON = 1.5; // BU, BV: terasa çıkan basamağın girintisi
const TERAS = [[[BU, ARKA], [SAG, ARKA], [SAG, 0], [BU, 0]], [[SOL, BV], [BU, BV], [BU, 0], [-7.3, 0], [SOL, -2.2]]].map((P) => P.map((q) => W(...q))); // iki dışbükey parça
const DIS = [[SOL, ARKA], [SAG, ARKA], [SAG, 0], [-7.3, 0], [SOL, -2.2]].map((q) => W(...q));
const KOSE = [[157.2, 82.5], [168.33, 90.6], [154.35, 90.6], [154.5, 88.2], [156.9, 82.5]]; // çarşı döşemesi, kaldırım ve WC arasındaki üçgen
const EGIM = [[169.2, 90.55], [182, 90.35], [182, 86.3], [170.9, 86.3]]; // kaldırımdan cami meydanına
const KY = 0.56; // kaldırım kotu, araziden

export const CARSIAGZI_YER = [{ ad: 'çarşı ağzı kavşağı', x: 150, z: 100, r: 70 }];
export const CARSIAGZI_OLCU = {
  TABAN: { terasWc: DIS },
  // terasa çıkış; WC önündeki koridora iniş ve öbür uçtan çıkış; refüjdeki geçit
  YURU: [[W(-8.3, -5.3), W(-5.4, -5.3), W(-5.4, -2), W(5.2, -1.2)], [[160.5, 88], W(-5.5, 2.2), W(-7.25, 1.8), W(-7.1, 0.7), W(6.35, 0.7), [168.9, 90.35]], [R(142.8, -0.4), R(150.6, -0.6)]],
};
const refujde = (x, z, pay = 0) => ((x > BATI[0] - 0.5 && x < BATI[1]) || (x > GECIT[0] && x < 160)) && Math.abs(z - eksen(x)) < YARI + pay;
export function carsiagziBos(x, z) { if (x < 108 || x > 202 || z < 74 || z > 122) return false; return icinde(x, z, DIS) || icinde(x, z, KOSE) || refujde(x, z, 0.2) || icinde(x, z, [[133.5, 116], [134.7, 116], [134.1, 119.2], [133.2, 119.2]]); }

// ================= veri =================
export function carsiagziVeri(sehir) {
  if (!merkezMi(sehir)) return 0; let n = 0;
  // caminin kazık merdiven çukuru halk WC'sinin yeridir: çarpışma tabanı kalkar, üstünü teras örter
  { const k = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => b.id !== 'ozel-merkez-merdiven'); n += k - sehir.binalar.length; }
  // refüjde videoda ağaç değil çalı var; WC önündeki ağaç da kalkar
  if (sehir.mahalleAgac) { const k = sehir.mahalleAgac.length; sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !((x > 112 && x < 183 && Math.abs(z - eksen(x)) < 1.7) || uz([x, z], [168.6, 87]) < 1.5 || carsiagziBos(x, z))); n += k - sehir.mahalleAgac.length; }
  // bulvarın kaldırımdaki afişli direkleri burada yok; yerine refüjün çift kollu direkleri
  for (const c of caddeler()) { const k = c.direk?.length ?? 0; if (!k) continue; c.direk = c.direk.filter((q) => !(q.x > 118 && q.x < 215 && q.z > 85 && q.z < 115)); n += k - c.direk.length; }
  // köşedeki iki katlı kuyumcu: altı lacivert, üstü gri, damı kahverengi
  const b = sehir.binalar.find((q) => q.id === 'g-cumhuriyet-98'); if (b) b.ek = { ...b.ek, zemin: '#202835', cephe: '#73787d', cati: 'kirma', catiRenk: '#5b4038', tabelaRenk: '#2b3038', dukkanlar: ['KUYUMCU', 'TELEFON', 'GİYİM', 'LOKANTA', 'TERZİ', 'KUYUMCU'] };
  return n;
}

// ================= çizim araçları =================
// dışbükey P'nin içinde kalan kare gözler: f(köşeler, göz sırası)
function gozle(P, adim, f) {
  const X = P.map((q) => q[0]), Z = P.map((q) => q[1]), s = P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1; let k = 0;
  for (let x = Math.min(...X); x < Math.max(...X) - 1e-6; x += adim) for (let z = Math.min(...Z); z < Math.max(...Z) - 1e-6; z += adim) {
    let K = [[x, z], [x + adim, z], [x + adim, z + adim], [x, z + adim]]; k++;
    for (let i = 0; i < P.length && K.length > 2; i++) { const a = P[i], b = P[(i + 1) % P.length], d = (q) => s * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])), Y = []; K.forEach((p, j) => { const q = K[(j + 1) % K.length], u = d(p), v = d(q); if (u >= 0) Y.push(p); if (u >= 0 !== v >= 0) Y.push(ara(p, q, u / (u - v))); }); K = Y; }
    if (K.length > 2) f(K, k);
  }
}
const yuruCok = (B, P, kot) => { const f = (x, z) => (icinde(x, z, P) ? kot(x, z) : null), X = P.map((q) => q[0]), Z = P.map((q) => q[1]); f.yer = []; for (let x = Math.min(...X); x < Math.max(...X) + 6; x += 6) for (let z = Math.min(...Z); z < Math.max(...Z) + 6; z += 6) f.yer.push([x, z]); B.yuru.push(f); };
// ince çubuk: iki yüzlü şerit (n: baktığı yatay yön)
const cubuk = (B, a, b, w, renk, n, G = B.A) => { const d = [0, 1, 2].map((e) => b[e] - a[e]), l = Math.hypot(...d), t = d.map((v) => v / l), y = [t[1] * n[1], t[2] * n[0] - t[0] * n[1], -t[1] * n[0]], q = (p, s) => p.map((v, e) => v + (y[e] * s * w) / 2); for (const s of [-1, 1]) G.cok([q(a, -1), q(b, -1), q(b, 1), q(a, 1)], renk, [n[0] * s, 0, n[1] * s]); };
// çalı: iki halkalı yuvarlak tepe
function cali(B, [x, z], y, r, h, renk, silindir = false) {
  const m = B.mobil ? 5 : 8, H = silindir ? [[0, 0.95], [0.92, 1]] : [[0, 0.72], [0.45, 1], [0.85, 0.62]], q = ([t, k], i) => { const a = ((i + t) / m) * 2 * Math.PI, g = r * k * (0.9 + 0.2 * rast(i % m, x + t)); return [x + g * Math.cos(a), y + h * t, z + g * Math.sin(a)]; };
  const nor = ([t], i) => { const a = ((i + t) / m) * 2 * Math.PI, u = -0.3 + 1.15 * t, k = Math.sqrt(1 - Math.min(0.95, u * u)); return [k * Math.cos(a), u, k * Math.sin(a)]; }; // yuvarlak görünsün: köşe normalleri dışa
  for (let i = 0; i < m; i++) { const a = ((i + 0.5) / m) * 2 * Math.PI, n = [Math.cos(a), 0.35, Math.sin(a)]; for (let j = 1; j < H.length; j++) B.A.cok([q(H[j - 1], i), q(H[j - 1], i + 1), q(H[j], i + 1), q(H[j], i)], renk, n, { nk: [nor(H[j - 1], i), nor(H[j - 1], i + 1), nor(H[j], i + 1), nor(H[j], i)] }); B.A.cok([q(H.at(-1), i), q(H.at(-1), i + 1), [x, y + h, z]], renk, [n[0], 1.4, n[2]], { nk: [nor(H.at(-1), i), nor(H.at(-1), i + 1), [0, 1, 0]] }); }
}

// ================= refüj =================
// refüjün gövdesi: beton kenar, ortası çim (cim) ya da döşeme; üst kotu araziden e
function refuj(B, x0, x1, e, cim, ucu) {
  const n = Math.max(1, Math.round((x1 - x0) / (B.mobil ? 6 : 2))), q = (x, d, h) => { const p = R(x, d); return [p[0], B.Y(...p) + h, p[1]]; }, bt = '#aaa69b';
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
    if (cim) { B.A.cok([q(a, -0.93, e), q(b, -0.93, e), q(b, 0.93, e), q(a, 0.93, e)], ['#5d6a41', '#667347', '#58643d'][i % 3], UST); for (const s of [-1, 1]) B.A.cok([q(a, s * 0.93, e), q(b, s * 0.93, e), q(b, s * YARI, e), q(a, s * YARI, e)], bt, UST); }
    else B.A.cok([q(a, -YARI, e), q(b, -YARI, e), q(b, YARI, e), q(a, YARI, e)], ['#8f8d88', '#989690'][i & 1], UST);
    for (const s of [-1, 1]) B.A.cok([q(a, s * YARI, 0.3), q(b, s * YARI, 0.3), q(b, s * YARI, e), q(a, s * YARI, e)], bt, [0, 0, s]);
  }
  for (const [x, s] of ucu) B.A.cok([q(x, -YARI, 0.3), q(x, YARI, 0.3), q(x, YARI, e), q(x, -YARI, e)], bt, [s, 0, 0]);
  yuruCok(B, [...sirala(n + 1, (i) => R(x0 + ((x1 - x0) * i) / n, -YARI)), ...sirala(n + 1, (i) => R(x1 - ((x1 - x0) * i) / n, YARI))], (x, z) => B.Y(x, z) + e);
}
// kırmızı-beyaz boyalı, yanları eğimli beton bariyer: P çizgisi boyunca ~1 m'lik gözler
function bariyer(B, P, { y = 0.3, h = 0.68, ilk = 0 } = {}, E = P) {
  let k = ilk; for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], l = uz(a, b), n = Math.max(1, Math.round(l / 1.05)), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = [-t[1], t[0]], q = (s, yan, ust) => { const p = ara(a, b, s), g = yan * (ust ? 0.1 : 0.2); return [p[0] + m[0] * g, B.Y(...p) + y + (ust ? h : 0), p[1] + m[1] * g]; };
    for (let j = 0; j < n; j++, k++) { const c = k & 1 ? ['#d6d3cb', '#cbc8bf'][(k >> 1) & 1] : ['#a5342e', '#97302b'][(k >> 1) & 1], u = j / n, v = (j + 1) / n; for (const s of [-1, 1]) B.A.cok([q(u, s, 0), q(v, s, 0), q(v, s, 1), q(u, s, 1)], c, [m[0] * s, 0.2, m[1] * s]); B.A.cok([q(u, -1, 1), q(v, -1, 1), q(v, 1, 1), q(u, 1, 1)], c, UST); }
    for (const [s, w] of [[0, -1], [1, 1]]) B.A.cok([q(s, -1, 0), q(s, 1, 0), q(s, 1, 1), q(s, -1, 1)], '#a5342e', [t[0] * w, 0, t[1] * w]);
  }
  for (let i = 1; i < E.length; i++) B.engel.push([...E[i - 1], ...E[i], 0.18]);
}
// siyah demir çit: topuzlu direkler, iki üst kuşak arasında halkalar, ince parmaklar. halka: halkaların çizildiği x aralığı
function cit(B, x0, x1, d, e, halka) {
  const r = '#23262a', n = Math.round((x1 - x0) / (B.mobil ? 3.2 : 1.6)), N = [0, 1], q = (x, h) => { const p = R(x, d); return [p[0], B.Y(...p) + e + h, p[1]]; };
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, p = q(x, 0); if (B.mobil) cubuk(B, q(x, 0), q(x, 1.12), 0.07, r, N); else { B.kutu(p[0], p[2], 0.032, 0.032, p[1] - 0.05, p[1] + 1.1, r, {}); B.boru([p[0], p[1] + 1.1, p[2]], [p[0], p[1] + 1.22, p[2]], 0.048, r, { m: 4, r2: 0 }); }
    if (i === n) break; const b = x0 + ((x1 - x0) * (i + 1)) / n; for (const h of B.mobil ? [0.72, 1] : [0.13, 0.72, 1]) cubuk(B, q(x, h), q(b, h), 0.04, r, N);
    const m = B.mobil ? 5 : 12; for (let k = 1; k < m; k++) { const c = x + ((b - x) * k) / m; cubuk(B, q(c, 0.13), q(c, 0.72), B.mobil ? 0.022 : 0.016, r, N); }
    if (B.mobil || x < halka[0] || b > halka[1]) continue; for (let k = 0; k < 7; k++) { const c = x + ((b - x) * (k + 0.5)) / 7, g = (t) => { const w = q(c + 0.1 * Math.cos(t), 0.86 + 0.12 * Math.sin(t)); return w; }; for (let t = 0; t < 6; t++) cubuk(B, g((t * Math.PI) / 3), g(((t + 1) * Math.PI) / 3), 0.018, r, N); } }
  for (let x = x0; x < x1 - 0.1; x += 8) B.engel.push([...R(x, d), ...R(Math.min(x1, x + 8), d), 0.05]);
}
// iki yana kavisli kollu ışık direği: altı sarı, üstü beyaz, çatalında boş madalyon
function vDirek(B, x, e) {
  const [X, z] = R(x), y = B.Y(X, z) + e, G = B.mobil ? B.A : B.M, m = B.mobil ? 5 : 10, bz = '#dcdcd6', p = (dz, h) => [X, y + h, z + dz];
  B.kutu(X, z, 0.3, 0.3, y - 0.1, y + 0.22, '#a5a196'); B.boru(p(0, 0.2), p(0, 3.2), 0.15, '#d9bd3c', { m, r2: 0.14 }); B.boru(p(0, 3.2), p(0, 5.5), 0.125, bz, { m, G }); B.boru(p(0, 5.35), p(0, 5.62), 0.19, bz, { m, uc: true, G });
  for (const s of [-1, 1]) { const n = B.mobil ? 3 : 7, q = (t) => p(s * (2 * t * (1 - t) * 1.05 + t * t * 2.9), 5.5 + 2 * t * (1 - t) * 3.1 + t * t * 5.3); for (let i = 0; i < n; i++) B.boru(q(i / n), q((i + 1) / n), 0.075 - (0.03 * i) / n, bz, { m: B.mobil ? 4 : 7, r2: 0.075 - (0.03 * (i + 1)) / n, G });
    const u = q(1); B.kutu(u[0], u[2] + s * 0.28, 0.13, 0.4, u[1] - 0.02, u[1] + 0.07, '#c9cbc8', {}); B.A.cok([[-0.11, -0.36], [0.11, -0.36], [0.11, 0.36], [-0.11, 0.36]].map(([a, b]) => [u[0] + a, u[1] - 0.03, u[2] + s * 0.28 + b]), '#f3f0e4', ALT, { gece: [SICAK, 1] }); B.lamba.push([u[0], u[1] - 0.1, u[2] + s * 0.28]); }
  B.boru([X - 0.07, y + 6.1, z], [X + 0.07, y + 6.1, z], 0.44, '#e6e6e0', { m: B.mobil ? 8 : 18, uc: true, gece: [SOGUK, 0.18] }); B.A.cok(sirala(B.mobil ? 8 : 18, (i) => { const a = (i / (B.mobil ? 8 : 18)) * 2 * Math.PI; return [X - 0.08, y + 6.1 + 0.44 * Math.sin(a), z + 0.44 * Math.cos(a)]; }), '#e6e6e0', [-1, 0, 0], { gece: [SOGUK, 0.18] });
  B.engel.push([X, z, X, z, 0.3]);
}

function refujler(B) {
  refuj(B, ...BATI, RY, true, [[BATI[0], -1]]); refuj(B, ...GECIT, RY + 0.02, false, [[GECIT[1], 1]]);
  const boy = (a, b, d) => { const L = []; for (let x = a; x < b - 1; x += 8) L.push(R(x, d)); L.push(R(b, d)); return L; };
  bariyer(B, boy(...BATI, 0.92), {}, boy(...BATI, 0.7)); bariyer(B, boy(...DOGU, 0.92), { ilk: 1 }, boy(...DOGU, 0.7)); // refüjün boyalı bordürünü örter; çarpışma çizgisi yola taşmasın diye içeride bariyer(B, [R(151.1, -0.7), R(151.1, 0.5)], { y: 0.55, h: 0.45 });
  cit(B, 113.4, 142.3, -0.74, RY, [122, 143]); cit(B, 156.4, 198.6, -0.74, RY, [156, 172]);
  for (const x of VDIREK) vDirek(B, x, RY);
  // çalılar: biri yuvarlak, biri silindir budanmış
  for (let i = 0, x = 115; x < 198; x += B.mobil ? 4.6 : 2.3, i++) { if ((x > 141 && x < 152.6) || Math.abs(x - KULE) < 1.2 || VDIREK.some((v) => Math.abs(v - x) < 1) || rast(i, 2) > 0.86) continue; const p = R(x + rast(i) * 0.6, -0.12 + 0.3 * (rast(i, 1) - 0.5)), k = rast(i, 3); cali(B, p, B.Y(...p) + RY - 0.03, 0.26 + 0.16 * k, 0.45 + 0.4 * k, ['#4d6038', '#57693d', '#435532'][i % 3], i % 4 === 1); }
  // gri kamera direği: kare beton kaide, beline takılı beyaz kutu ve iki kamera
  { const [x, z] = R(140.6, -0.3), y = B.Y(x, z) + RY, G = B.mobil ? B.A : B.M; B.kutu(x, z, 0.34, 0.34, y - 0.1, y + 0.3, '#a19d93'); B.boru([x, y + 0.2, z], [x, y + 9, z], 0.17, '#8b8f92', { m: B.mobil ? 5 : 10, r2: 0.11, G, uc: true }); B.kutu(x, z, 0.36, 0.3, y + 2.75, y + 3.12, '#dcdbd4', { alt: true }); for (const [a, b] of [[-0.5, 0.12], [0.5, 0.05], [0.1, 0.5]]) B.kutu(x + a, z + b, 0.09, 0.06, y + 2.7, y + 2.84, '#f0efe9', { alt: true }); B.engel.push([x, z, x, z, 0.36]); }
  // geçidin ağzındaki ahşap saksılar
  for (const [x, d, a] of [[143.7, 0.5, 0], [146.2, 0.5, 0.06], [149.2, 0.45, -0.05]]) { const [X, z] = R(x, d), y = B.Y(X, z) + RY, U = [Math.cos(a), Math.sin(a)]; B.kutu(X, z, 0.62, 0.3, y + 0.05, y + 0.5, '#6b4936', { U }); if (!B.mobil) for (const h of [0.17, 0.34]) B.kutu(X, z, 0.635, 0.315, y + h, y + h + 0.025, '#4a3226', { U }); B.A.cok([[-0.54, -0.22], [0.54, -0.22], [0.54, 0.22], [-0.54, 0.22]].map(([u, v]) => [X + u, y + 0.505, z + v]), '#4b3d2c', UST); for (const u of [-0.3, 0.05, 0.32]) cali(B, [X + u, z], y + 0.46, 0.15, 0.24, '#566b3a'); B.engel.push([X - 0.5, z, X + 0.5, z, 0.24]); }
  // reklam kulesi: kare ayak, refüje koşut iki yüzlü pano, batı ucunda klima kutusu
  { const [x, z] = R(KULE), y = B.Y(x, z) + RY; B.kutu(x, z, 0.75, 0.75, y - 0.1, y + 0.18, '#8d8a82'); B.kutu(x, z, 0.5, 0.5, y, y + 3.6, '#3c5a5a'); B.kutu(x + 0.55, z, 2.8, 0.4, y + 3.6, y + 8.3, '#33494b', { alt: true, ustRenk: '#6d7472' }); for (const s of [-1, 1]) for (const u of [-2.25, 3.35]) B.kutu(x + u, z + s * 0.4, 0.05, 0.03, y + 3.6, y + 8.32, '#c9ccc9'); B.kutu(x - 2.42, z, 0.2, 0.26, y + 6.6, y + 7.3, '#cfc9b8', { alt: true }); B.engel.push([x, z, x, z, 0.62]); }
  // iki direkli küçük mavi levha (yazısı okunmuyor: boş)
  for (const x of [162.4, 172.6]) { const [X, z] = R(x, 0.1), y = B.Y(X, z) + RY; B.boru([X, y - 0.1, z], [X, y + 2.5, z], 0.035, '#9da1a2', { m: 5 }); B.kutu(X, z, 0.025, 0.34, y + 1.9, y + 2.45, '#2a5a96', { alt: true }); B.engel.push([X, z, X, z, 0.08]); }
}

// ================= yol boyası, parke, kapaklar =================
function boya(B, yol) {
  const q = (x, z, e) => [x, yol(x, z) + e, z], kare = (x0, z0, x1, z1, renk, e = 0.035, k = 0) => B.A.cok([q(x0 + k, z0, e), q(x1 + k, z0, e), q(x1, z1, e), q(x0, z1, e)], renk, UST);
  // yaya geçitleri: aşınmış, kopuk şeritler (şeritler yol boyunca uzanır)
  for (const [X, Z, no] of [[[140, 146], [102.85, 108.6], 0], [[140.2, 145.6], [93.9, 99.7], 50]]) for (let i = 0, z = Z[0]; z < Z[1] - 0.3; z += 0.98, i++) { const n = B.mobil ? 2 : 6; for (let k = 0; k < n; k++) { const s = rast(no + i * 7 + k), a = X[0] + ((X[1] - X[0]) * k) / n + (k ? 0 : 0.25 * s), b = X[0] + ((X[1] - X[0]) * (k + 1)) / n - (s > 0.75 ? 0.3 : 0); if (!B.mobil && s < 0.1) continue; kare(a, z + 0.04 * s, b, z + 0.5 - 0.06 * s, s > 0.7 ? '#a9a8a2' : s > 0.35 ? '#c3c1b9' : '#d2d0c7'); } }
  // Eski Van Caddesi'nin ağzı: iki tonlu gri kilit parke, kenarında açık sıra
  const g = 3.68, L = VAN, yan = (i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = uz(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }; for (let i = 1; i < L.length; i++) { const n = Math.round(uz(L[i - 1], L[i]) / (B.mobil ? 4 : 0.95)), m = B.mobil ? 1 : 7, p = (t, s) => { const c = ara(L[i - 1], L[i], t), y = ara(yan(i - 1), yan(i), t), w = [c[0] + y[0] * s * g, c[1] + y[1] * s * g]; return q(...w, 0.03); };
    for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = (2 * j) / m - 1, b = (2 * (j + 1)) / m - 1; B.A.cok([p(k / n, a), p((k + 1) / n, a), p((k + 1) / n, b), p(k / n, b)], !B.mobil && (j === 0 || j === m - 1) ? '#8a8782' : ['#7a7875', '#777572', '#7d7b77'][Math.floor(rast(i * 90 + k * 11 + j) * 3)], UST); } }
  // rögar kapakları
  for (const [x, z] of [[133.4, 109.2], [138.2, 97.4]]) { const n = B.mobil ? 6 : 14; for (const [r, c, e] of [[0.42, '#6e6d69', 0.036], [0.34, '#4a4947', 0.042]]) B.A.cok(sirala(n, (i) => q(x + r * Math.cos((i / n) * 2 * Math.PI), z + r * Math.sin((i / n) * 2 * Math.PI), e)), c, UST); }
}

// ================= halk WC'si, teras, zabıta kulübesi =================
const ustKot = (Y) => Y(...W(0, 0)) + 2.15, kulubeR = [-4.6, -5.3, 1.2, -3.1];
function wc(B) {
  const Y = B.Y, YT = ustKot(Y), tas = '#8c7f71', kap = '#aaa093', G = B.mobil ? B.A : B.M, w3 = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; }, duvar = (a, b, ren = tas) => { const F = yuz(W(...a), W(...b)), m = Math.min(Y(...F.a), Y(...F.b)) - 0.6; B.A.cok([F.P(0, m), F.P(F.L, m), F.P(F.L, YT), F.P(0, YT)], ren, F.n); return F; }, kutu = (u, v, hu, hv, y0, y1, r, o) => B.kutu(...W(u, v), hu, hv, y0, y1, r, { U: W.U, ...o });
  // teras: iki parça döşeme, çevresinde taş duvar, kenarında açık renk kapak
  for (const P of TERAS) { gozle(P, B.mobil ? 6 : 1.5, (K, k) => B.A.cok(K.map(([x, z]) => [x, YT, z]), ['#a29d93', '#a8a399', '#9d988f'][k % 3], UST)); yuruCok(B, P, () => YT); }
  const ON_Y = duvar([-7.3, 0], [SAG, 0]); duvar([SAG, 0], [SAG, ARKA]); duvar([SAG, ARKA], [SOL, ARKA]); duvar([SOL, BV], [SOL, -2.2]); duvar([SOL, -2.2], [-7.3, 0]); duvar([BU, BV], [SOL, BV]);
  kutu((SOL + BU) / 2, ARKA + 0.07, (BU - SOL) / 2, 0.08, Y(...W(SOL, ARKA)) - 0.6, YT + 0.1, tas, { ustRenk: kap }); B.engel.push([...W(SOL, ARKA + 0.07), ...W(BU, ARKA + 0.07), 0.1]);
  kutu((SAG - 7.3) / 2, -0.06, (SAG + 7.3) / 2, 0.14, YT - 0.1, YT + 0.08, kap, { alt: true });
  // çarşı döşemesinden terasa basamak
  { const S = cerceve(W(BU, (ARKA + BV) / 2), 126), y0 = Math.max(Y(...W(SOL, ARKA)), Y(...W(SOL, BV))) + 0.5; merdiven(B, S, { u0: -1.06, u1: 1.1, v0: 0, ust: YT, alt: y0, bas: (BU - SOL) / (Math.max(2, Math.round((YT - y0) / 0.165)) - 1), renk: ['#a7a298', '#a09b91'], alin: '#847d73' }); }
  yuruCok(B, [[SOL - 0.25, ARKA], [SOL + 0.2, ARKA], [SOL + 0.2, BV], [SOL - 0.25, BV]].map((q) => W(...q)), (x, z) => Y(x, z) + 0.52); // döşeme ile ilk basamak arasında 6 cm'lik yarık kalıyordu
  const ray = [[BU + 0.05, BV + 0.06], [SOL + 0.1, BV + 0.06], [SOL + 0.1, -2.25], [-7.25, -0.1], [SAG - 0.1, -0.1], [SAG - 0.1, ARKA + 0.1]].map(([u, v]) => w3(u, v, YT + 0.06)); korkuluk(B, ray, { h: 1, renk: '#c2c7c9', adim: 1.5, bar: [0.28, 0.52, 0.76, 1] });
  // terasın arkası: koyu yeşil örtü çit
  { const F = yuz(W(BU, ARKA + 0.12), W(SAG - 0.1, ARKA + 0.12)), n = B.mobil ? 2 : 6; for (let i = 0; i < n; i++) for (const s of [-1, 1]) B.A.cok([F.P((F.L * i) / n, YT), F.P((F.L * (i + 1)) / n, YT), F.P((F.L * (i + 1)) / n, YT + 2.3 - 0.05 * (i & 1)), F.P((F.L * i) / n, YT + 2.25)], ['#22322a', '#263830'][i & 1], F.n.map((v) => v * s)); for (let i = 0; i <= n; i++) { const p = F.P((F.L * i) / n, YT); B.boru(p, [p[0], YT + 2.4, p[2]], 0.035, '#8f9392', { m: 4 }); } B.engel.push([...F.a, ...F.b, 0.1]); }
  // koridor: kaldırımdan üç basamak iner, terasın altında koyu açıklıklar
  const K = 4.5, ky = (u, v) => Y(...W(u, v)) + KY, a0 = Math.min(Y(...W(-3.9, 0.7)), Y(...W(3.9, 0.7))) + 0.03;
  { const N = [[-3.9, 0], [3.9, 0], [3.9, ON], [-3.9, ON]], z = (u, v) => Math.max(Y(...W(u, v)) + 0.03, a0); B.A.cok(N.map(([u, v]) => w3(u, v, z(u, v))), '#6a665f', UST); yuruCok(B, N.map((q) => W(...q)), (x, y) => Y(x, y) + 0.03); }
  for (const s of [-1, 1]) { const S = cerceve(W(s * K, 0.65), s < 0 ? -54 : 126); merdiven(B, S, { u0: -0.65, u1: 0.65, v0: 0, ust: ky(s * K, 0.65), alt: Y(...W(s * 3.9, 0.65)) + 0.03, bas: 0.3, renk: ['#98948b', '#918d84'], alin: '#77736b' }); }
  for (const [a, b] of [[-3, -0.8], [0.8, 3]]) B.A.cok([ON_Y.P(a + 7.3, a0, 0.03), ON_Y.P(b + 7.3, a0, 0.03), ON_Y.P(b + 7.3, YT - 1.02, 0.03), ON_Y.P(a + 7.3, YT - 1.02, 0.03)], '#191a1c', ON_Y.n, { gece: [SICAK, 0.3] });
  kutu(0, 0.09, 3.55, 0.09, YT - 1.06, YT + 0.02, '#75695d', { alt: true }); // yazı panosunun gövdesi
  kutu(0, ON - 0.1, K, 0.1, a0 - 0.4, Math.max(ky(-K, ON), ky(K, ON)) + 0.3, tas, { ustRenk: kap }); B.engel.push([...W(-K, ON - 0.1), ...W(K, ON - 0.1), 0.1]);
  for (const [a, b] of [[-6.9, -K], [K, 6]]) korkuluk(B, [w3(a, ON - 0.1, ky(a, ON)), w3(b, ON - 0.1, ky(b, ON))], { h: 0.95, renk: '#c2c7c9', adim: 1.2, bar: [0.3, 0.55, 0.8, 1] });
  for (const [a, b] of [[-K, -3.6], [3.6, K]]) korkuluk(B, [w3(a, ON - 0.1, ky(a, ON) + 0.28), w3(b, ON - 0.1, ky(b, ON) + 0.28)], { h: 0.65, renk: '#c2c7c9', adim: 0.9, bar: [0.5, 1], engel: false });
  // zabıta kulübesi: altı ahşap, camlı üst, geniş beyaz alınlık
  { const [u0, v0, u1, v1] = kulubeR, m = (u0 + u1) / 2, n = (v0 + v1) / 2, hu = (u1 - u0) / 2, hv = (v1 - v0) / 2, F = yuz(W(u0, v1), W(u1, v1)), pn = (a, b, y0, y1, r, gece, o = 0.03) => B.A.cok([F.P(a, YT + y0, o), F.P(b, YT + y0, o), F.P(b, YT + y1, o), F.P(a, YT + y1, o)], r, F.n, gece ? { gece } : {});
    kutu(m, n, hu, hv, YT, YT + 2.55, '#5e3626'); kutu(m, n + 0.12, hu + 0.12, hv + 0.2, YT + 2.5, YT + 3.3, '#e3e3df', { alt: true }); pn(0, F.L, 0, 1.15, '#93492a'); if (!B.mobil) for (const h of [0.28, 0.57, 0.86]) pn(0, F.L, h, h + 0.02, '#6d3520', null, 0.034); pn(1.3, 2.75, 1.2, 2.45, '#1b2023', [SICAK, 0.35]); pn(2.8, 4.45, 1.2, 2.4, '#dfe0dc', [SOGUK, 0.2]);
    B.engel.push([...W(u0 + 1, n), ...W(u1 - 1, n), hv]); for (const [a, b] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]]) B.engel.push([...W(...a), ...W(...b), 0.02]); }
  // kırmızı şemsiye ve kapalı tente
  { const p = W(3.7, -2.4), q = (u, v, y) => w3(3.7 + u, -2.4 + v, YT + y), S = [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]; B.boru([p[0], YT, p[1]], [p[0], YT + 2.75, p[1]], 0.035, '#d2d2cc', { m: 5 }); S.forEach((a, i) => { const b = S[(i + 1) % 4], o = [W.U[0] * (a[0] + b[0]) + W.V[0] * (a[1] + b[1]), 1.5, W.U[1] * (a[0] + b[0]) + W.V[1] * (a[1] + b[1])], T = [q(...a, 2.2), q(...b, 2.2), q(0, 0, 2.8)]; B.A.cok(T, ['#ad262b', '#a02227'][i & 1], o); B.A.cok(T, '#6f171b', o.map((v) => -v)); }); B.engel.push([...p, ...p, 0.12]);
    kutu(4.7, -5, 0.85, 0.75, YT, YT + 1.9, '#96222a', { ustRenk: '#a8282f' }); B.engel.push([...W(4.2, -5), ...W(5.2, -5), 0.75]); }
}
function meydan(B) {
  const Y = B.Y, renk = ['#93918b', '#9a9892', '#8c8a85'], dose = (P, e, adim) => { gozle(P, B.mobil ? 4 : adim, (K, k) => B.A.cok(K.map((q) => [q[0], Y(...q) + e(...q), q[1]]), renk[k % 3], UST)); yuruCok(B, P, (x, z) => Y(x, z) + e(x, z)); }, duz = () => KY;
  dose(KOSE, duz, 1.6); dose([[157.55, 81.3], W(-7.3, 0), W(-4.5, 0), W(-4.5, ON), [156.9, 82.5]], duz, 1.6); dose([W(4.5, 0), W(6.4, 0), [169.2, 90.6], [168.33, 90.6], W(4.5, ON)], duz, 1.6);
  // kaldırımdan cami meydanına eğim
  const e = (x, z) => 0.012 + 0.56 * Math.min(1, Math.max(0, (z - 86.3) / 4.1)); dose(EGIM, e, 2); dose([W(6.35, 0), EGIM[0], EGIM[3], W(6.05, -2.6)], e, 2); { const q = (z, h) => [182, Y(182, z) + h, z]; B.A.cok([q(86.3, -0.1), q(90.35, -0.1), q(90.35, e(0, 90.35)), q(86.3, 0.012)], '#85827a', [1, 0, 0]); }
  // kuyumcunun önü: kaldırımdan dükkân eşiğine inen döşeme (orada kaldırım duvara ulaşmıyordu, arada çukur kalıyordu)
  dose([[134.6, 111.95], [142.35, 111.85], [142.35, 115.25], [136.35, 115.25]], (x, z) => 0.04 + 0.53 * Math.min(1, Math.max(0, (115.2 - z) / 3.2)), 1.6); dose([[134.6, 111.95], [136.35, 115.25], [134.4, 118.9]], (x) => 0.04 + 0.53 * Math.min(1, Math.max(0, (136.35 - x) / 1.75)), 1.6);
  // elektrik dolapları: WC'nin batısında iki, kuyumcunun duvarında iki
  for (const [x, z, a, hu, h] of [[157.4, 86.6, 36, 0.5, 1.45], [156.8, 84.5, 36, 0.42, 1.25], [134.15, 117, 99, 0.45, 1.35], [133.9, 118.7, 99, 0.5, 1.2]]) { const C = cerceve([x, z], a), y = Y(x, z) + 0.58; B.kutu(x, z, hu, 0.24, y - 0.1, y + 0.12, '#8a8780', { U: C.U }); B.kutu(x, z, hu, 0.24, y + 0.12, y + h, '#d3d1c6', { U: C.U }); B.kutu(x, z, hu + 0.04, 0.28, y + h, y + h + 0.05, '#bdbbb0', { U: C.U }); if (!B.mobil) for (const s of [-1, 1]) B.A.cok([[-0.01, y + 0.15], [0.01, y + 0.15], [0.01, y + h - 0.03], [-0.01, y + h - 0.03]].map(([u, k]) => { const p = C(u, s * 0.245); return [p[0], k, p[1]]; }), '#6f6d66', [C.V[0] * s, 0, C.V[1] * s]); B.engel.push([...C(-hu + 0.2, 0), ...C(hu - 0.2, 0), 0.22]); }
  // kırmızı çöp kutusu
  { const [x, z] = [164.9, 91.1], y = Y(x, z) + 0.6; B.kutu(x, z, 0.3, 0.25, y - 0.12, y + 0.85, '#a52a2c'); B.kutu(x, z, 0.33, 0.28, y + 0.85, y + 0.95, '#7c2022'); B.engel.push([x, z, x, z, 0.28]); }
  // Eski Van ağzının iki kaldırımındaki çelik dubalar
  for (const [x, z] of [[133.35, 112.7], [133.1, 114.3], [132.95, 115.9], [124.6, 113.4], [124.2, 115], [123.95, 116.6]]) { const y = Y(x, z) + 0.58; B.boru([x, y - 0.1, z], [x, y + 0.85, z], 0.055, '#b4b8b9', { m: B.mobil ? 5 : 9, uc: true, G: B.mobil ? B.A : B.M }); if (!B.mobil) B.boru([x, y + 0.68, z], [x, y + 0.75, z], 0.06, '#a5342e', { m: 9 }); B.engel.push([x, z, x, z, 0.07]); }
  // park yasağı levhası: yüzü batıya, bulvardan gelene
  { const [x, z] = [139, 111.3], y = Y(x, z) + 0.58, m = B.mobil ? 10 : 20, disk = (o, r, c, yon = -1) => B.A.cok(sirala(m, (i) => [x + o, y + 2.45 + r * Math.sin((i / m) * 2 * Math.PI), z + r * Math.cos((i / m) * 2 * Math.PI)]), c, [yon, 0, 0]); B.boru([x, y - 0.1, z], [x, y + 2.75, z], 0.032, '#a2a6a7', { m: 5 });
    disk(0.036, 0.32, '#8d9192', 1); disk(-0.036, 0.32, '#b02a2e'); disk(-0.042, 0.255, '#27559b'); for (const s of [-1, 1]) cubuk(B, [x - 0.05, y + 2.26, z - 0.19 * s], [x - 0.05, y + 2.64, z + 0.19 * s], 0.06, '#b02a2e', [1, 0]); B.engel.push([x, z, x, z, 0.06]); }
}

// ================= yazılar =================
function levhalar(zemin) {
  const Y = (x, z) => zemin.y(x, z), YT = ustKot(Y), L = [], daire = (g, x, y, r, dolu, cizgi) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = dolu; g.fill(); g.lineWidth = Math.max(1.5, r * 0.09); g.strokeStyle = cizgi; g.stroke(); };
  { const F = yuz(W(-3.5, 0.18), W(3.5, 0.18)); L.push({ F, s: [0, 7], y: [YT - 1.02, YT - 0.02], o: 0.02, px: [1000, 143], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#8a7c6d', 0, 0, w, h); for (const x of [70, w - 70]) { dolgu(g, '#a3968a', x - 48, 14, 96, h - 28); daire(g, x, 50, 19, '#8a7c6d', '#5d4634'); yazi(g, 'WC', x, 100, 40, '#4c3628'); } for (const x of [170, w - 170]) daire(g, x, h / 2, 38, '#978a7c', '#5d4634'); yazi(g, 'AĞRI BELEDİYESİ', w / 2, 40, 36, '#4c3628', { ara: 3 }); yazi(g, "HALK WC'LERİ", w / 2, 95, 60, '#4c3628', { ara: 3 }); } }); }
  { const F = yuz(W(kulubeR[0] - 0.12, kulubeR[3] + 0.32), W(kulubeR[2] + 0.12, kulubeR[3] + 0.32)); L.push({ F, s: [0, F.L], y: [YT + 2.52, YT + 3.28], o: 0.015, px: [800, 101], ciz: (g, w, h) => { dolgu(g, '#eceae4', 0, 0, w, h); for (const x of [60, w - 60]) daire(g, x, h / 2, 34, '#f6f5f1', '#8a8f92'); yazi(g, 'AĞRI BELEDİYESİ', w / 2, 22, 24, '#31404a', { ara: 2 }); yazi(g, 'ZABITA AMİRLİĞİ', w / 2, 65, 56, '#26323b', { ara: 2 }); } });
    const K = yuz(W(kulubeR[0], kulubeR[3]), W(kulubeR[2], kulubeR[3])); for (const s of [0.1, K.L - 1.2]) L.push({ F: K, s: [s, s + 1.1], y: [YT + 1.3, YT + 2.35], o: 0.045, px: [128, 122], ciz: (g, w, h) => { dolgu(g, '#e9e8e3', 0, 0, w, h); daire(g, w / 2, 42, 26, '#f6f5f1', '#8a8f92'); dolgu(g, '#25304a', 0, 80, w, 34); yazi(g, 'ZABITA', w / 2, 98, 27, '#f2f1ec'); } }); }
  { const [x, z] = R(KULE), y = Y(x, z) + RY, buyuk = (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#24393b'); d.addColorStop(0.55, '#35595a'); d.addColorStop(1, '#2b4547'); g.fillStyle = d; g.fillRect(0, 0, w, h); daire(g, w / 2, h * 0.24, h * 0.125, '#3d6162', '#d5dbd8'); yazi(g, 'AĞRI', w / 2, h * 0.56, h * 0.21, '#dfe4e1', { ara: 2 }); yazi(g, 'BELEDİYESİ', w / 2, h * 0.73, h * 0.115, '#dfe4e1', { ara: 2 }); };
    const ayak = (g, w, h) => { dolgu(g, '#3c5a5a', 0, 0, w, h); dolgu(g, '#e4e4df', 0, 0, w, h * 0.42); daire(g, w / 2, h * 0.12, w * 0.24, '#f2f1ed', '#5e6d6d'); yazi(g, 'AĞRI', w / 2, h * 0.28, w * 0.3, '#33484a', { en: w * 0.9 }); yazi(g, 'BELEDİYESİ', w / 2, h * 0.36, w * 0.155, '#33484a', { en: w * 0.9 }); yazi(g, 'İlan', w / 2, h * 0.52, w * 0.26, '#dfe4e1'); for (let i = 0; i < 9; i++) dolgu(g, '#90a6a4', w * 0.2, h * (0.6 + i * 0.034), w * (0.45 + 0.15 * (i % 3 === 0)), 2); };
    L.push({ F: yuz([x - 2.25, z + 0.4], [x + 3.35, z + 0.4]), s: [0.08, 5.52], y: [y + 3.66, y + 8.26], o: 0.02, px: [440, 372], ciz: buyuk }, { F: yuz([x + 3.35, z - 0.4], [x - 2.25, z - 0.4]), s: [0.08, 5.52], y: [y + 3.66, y + 8.26], o: 0.02, px: [440, 372], ciz: buyuk });
    L.push({ F: yuz([x - 2.25, z - 0.4], [x - 2.25, z + 0.4]), s: [0, 0.8], y: [y + 3.62, y + 8.3], o: 0.02, px: [64, 372], ciz: (g, w, h) => { dolgu(g, '#dddcd6', 0, 0, w, h); daire(g, w / 2, h * 0.75, w * 0.36, '#ebeae5', '#5e6d6d'); yazi(g, 'AĞRI', w / 2, h * 0.88, w * 0.36, '#33484a', { en: w * 0.86 }); yazi(g, 'BELEDİYESİ', w / 2, h * 0.94, w * 0.17, '#33484a', { en: w * 0.9 }); } });
    for (const [a, b] of [[[-0.5, 0.5], [0.5, 0.5]], [[-0.5, -0.5], [-0.5, 0.5]], [[0.5, -0.5], [-0.5, -0.5]]]) L.push({ F: yuz([x + a[0], z + a[1]], [x + b[0], z + b[1]]), s: [0, 1], y: [y + 0.2, y + 3.58], o: 0.015, px: [100, 338], ciz: ayak }); }
  // köşedeki tek katlı büfe
  { const y = Y(194.3, 83); L.push({ F: yuz([194.32, 79.6], [194.48, 85.4]), s: [0.4, 5.4], y: [y + 2.55, y + 3.2], o: 0.09, px: [500, 65], ciz: (g, w, h) => { dolgu(g, '#ab2329', 0, 0, w, h); yazi(g, 'MERKEZ BÜFE', w / 2, h / 2 + 2, 48, '#f3efe6', { ara: 4 }); } }); }
  return L;
}

export function carsiagziKur(zemin, { mobil = false } = {}) {
  const yol = (x, z) => zemin.kopruY?.(x, z) ?? zemin.yolYuzey?.y(x, z) ?? zemin.y(x, z) + 0.5;
  const K = bolumKur('merkez_carsiagzi', [['', [150, 100], (B) => { refujler(B); boya(B, yol); wc(B); meydan(B); }]], zemin, mobil);
  return levhaKur(K, 'merkez_carsiagzi', [150, 100], zemin, levhalar(zemin), { mobil });
}
