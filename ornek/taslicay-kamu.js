// Taşlıçay'ın büyük yapıları (kodla çizim), iki ayrı grup: 'taslicay_hastane' ve 'taslicay_karsi' (D100 kıyısındaki iki akaryakıt istasyonu ile okul).
//   TASLICAY_KAMU.hastane | TASLICAY_KAMU.karsi: { yer, veri(sehir), bos(x, z), kur(zemin, { mobil }) } — ilce.js'teki YAPILAR kaydının biçimi.
// Yerler uydudan (dam kayması düşülmüş taban köşeleri), biçim kullanıcının iki havadan videosundan (yalnız bakıldı; kamera oturtulup ölçüldü).
// Uydu videodan eskidir: uyduda yeni hastane bloğu inşaat, okulun önündeki çadır örtülü spor salonu düz kum alandır. Burada videodaki hâl çizilir.
// Yapıların işlevi tahmindir (hastane, okul). Yazı yalnız "HASTANE", "ACİL", "OKUL"; istasyonlarda ad, marka rengi, fiyat yok.
// Tahmin: videoda görünmeyen yüzler (yeni bloğun kuzeyi, batısı, doğusu; eski binanın kuzeyi; okulun kuzeyi ve batısı), yazıların yeri, kapılar, otopark
//   çizgilerinin düzeni, pompaların yeri ve sayısı, sundurma direkleri, tabela direği, kafes direklerin boyu, duvar yükseklikleri, yeni bloğun önündeki kırmızı asılı bayrak (videoda kırmızı leke).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { tuval, bayrakCiz, puruzDoku } from './stadyum.js';
import { cizilendeYuru } from './taslicay-yuru.js';

const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const bir = (v) => Math.round(v * 10) / 10, kis = (t) => Math.min(1, Math.max(0, t)), ara = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], orta = (P) => P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]);
const uz = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), sirala = (n, f) => Array.from({ length: n }, (_, i) => f(i)), es = (L, n, pay = 0) => sirala(n, (i) => pay + ((L - 2 * pay) * (i + 0.5)) / n);
// halka yönü: yuz(P[i], P[i + 1]) dışarı baksın
const halka = (P) => { const [a, b] = P, o = orta(P), m = ara(a, b, 0.5); return -(b[1] - a[1]) * (m[0] - o[0]) + (b[0] - a[0]) * (m[1] - o[1]) > 0 ? P : [...P].reverse(); };

// ================= yerler (dünya x, z) =================
// ---- hastane ----
const BATI = [[-344, -661], [-327.5, -650], [-302.5, -684.5], [-321, -696]], DOGU = [[-320, -634], [-299, -625.5], [-284, -667], [-303, -678.5]], BAG = [[-316.6, -665], [-309.3, -662], [-303, -678.5], [-302.5, -684.5]];
// eski bina çerçevesi: başlangıç batı kolunun kuzey köşesi, u güneydoğuya, v güneybatıya (yola koşut)
const EO = [-372.4, -703.9], E = (u, v) => [EO[0] + 0.81 * u - 0.587 * v, EO[1] + 0.587 * u + 0.81 * v], dik = (u0, v0, u1, v1) => [E(u0, v0), E(u1, v0), E(u1, v1), E(u0, v1)];
const ESKI = { a: [0, 0, 26.2, 14.5], b: [23.5, -21.6, 39.2, 2.5], c: [26.2, 2.5, 43, 15.2] }, SACAK = [7, -7.5, 14.5, 0], MEYDAN = [[-2.6, -21, 15, -11], [6, -11, 15.5, 0]];
const SUNDURMA = { a: [-393, -705], b: [-374.8, -730.6], en: 2.2, kirmizi: 0.1 }; // mavi araç sundurması; güney ucu kırmızı
const CIT = [[-415.5, -707.5], [-390, -686], [-364, -664]]; // uzun çit bitkisi
// park yerleri: [baş, bitiş, derinlik yönü (birim), derinlik]
const PARK = [[E(-2.5, 20.4), E(24, 20.4), [0.587, -0.81], 4.6], [[-383.5, -736.4], [-378.6, -733.3], [-0.534, 0.846], 4.8], [[-371.3, -728.7], [-366.4, -725.6], [-0.534, 0.846], 4.8]]; // ikinci sıra araç sundurmasının iki yanında
// ---- karşı yaka ----
const OKUL = halka([[462.6, -699.8], [482.4, -690.6], [462.6, -651.4], [443.4, -660.8]]), OK_A = [462.6, -699.8], OK_B = [443.4, -660.8], OK_G = [16.6, 26.9, 3.6]; // giriş çıkması: batı yüzünde s0, s1, çıkıntı
const OK_L = uz(OK_A, OK_B), OK_E = [(OK_B[0] - OK_A[0]) / OK_L, (OK_B[1] - OK_A[1]) / OK_L], okulY = (s, o) => [OK_A[0] + OK_E[0] * s - OK_E[1] * o, OK_A[1] + OK_E[1] * s + OK_E[0] * o];
const SALON = { o: [413.95, -649.65], e: [0.9186, 0.3952], L: 43.4, W: 23.6, h: 9.5, kaburga: [0.05, 0.47, 0.57, 0.95] }, salonY = (a, b) => [SALON.o[0] + SALON.e[0] * a - SALON.e[1] * b, SALON.o[1] + SALON.e[1] * a + SALON.e[0] * b];
const SALON_T = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => salonY((a * SALON.L) / 2, (b * SALON.W) / 2));
const OKUL_DUVAR = [[[434.5, -759], [494, -715.3], [474.6, -650]], [[471.2, -640.3], [463.1, -623.5], [430.9, -623.5], [418.2, -629.1]], [[411.6, -632], [378.8, -646.5], [421.6, -757.5]]]; // kapı açıklıkları arada
const IST1 = { sundurma: [[203.1, -569.3], [214.1, -557.3], [203.5, -544.7], [190.8, -556.3]], on: [[205.4, -572.6], [216.8, -562.3], [214.6, -558.1], [203.9, -569.2]], market: [[214.3, -578.9], [225.2, -570.1], [217.8, -562], [208.7, -572.7]], ek: [[225.6, -578.7], [228.7, -577], [224.6, -571.4], [222.4, -573]], buro: [[243.7, -539.1], [253.8, -549.9], [238, -564.5], [228, -553.7]] };
const IST2 = { sundurma: [[164.3, -572.7], [154.8, -583.3], [144.5, -574], [154, -563.5]], market: [[160.8, -582.7], [168.1, -572.8], [174.7, -578], [167.6, -587.7]] };
const KAFES = [[228, -511], [239.4, -522.5]], TABELA = [185.4, -538.6], OKUL_BAYRAK = [431.8, -681.6];

// Yerleşke sınırları: içine ot, kaya, ağaç konmaz (zemin türü ZEMIN'de)
const buyut = (P, d) => { const o = orta(P); return P.map((q) => { const l = uz(o, q); return [q[0] + ((q[0] - o[0]) / l) * d, q[1] + ((q[1] - o[1]) / l) * d]; }); };
const AVLU = [[420, -713], [433, -713], [441, -708], [446.5, -690], [440, -680], [426, -676.5], [414.5, -677.5], [412, -695]];
const SINIR = {
  hastane: [[[-414.5, -713], [-404.5, -714.5], [-383.5, -740], [-366, -729], [-341, -711.5], [-323.5, -701], [-296, -680.5], [-279.5, -668], [-296, -617.5], [-327, -629], [-333, -640], [-352, -652], [-366, -660], [-419, -704.5]]],
  karsi: [[[167, -552], [192, -574], [206, -583], [232, -582], [256.5, -550.5], [246, -536.5], [247, -519], [232, -506], [216, -498], [203, -501], [176, -528]], [[118, -590], [133, -597], [146, -584.5], [156, -588], [168, -590], [176, -580], [164.5, -569], [157, -559], [148, -552], [141, -559], [122, -575]], AVLU, buyut(OKUL, 3.4), buyut(SALON_T, 1.6)],
};
const KUTU = Object.fromEntries(Object.entries(SINIR).map(([k, L]) => [k, L.map((p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))])]));
const alanda = (ad, x, z) => SINIR[ad].some((p, i) => { const k = KUTU[ad][i]; return x > k[0] && x < k[2] && z > k[1] && z < k[3] && icinde(x, z, p); });
const TABAN = { // çarpışmada kalan bina tabanları
  hastane: { bati: BATI, dogu: DOGU, bag: BAG, eskia: dik(...ESKI.a), eskib: dik(...ESKI.b), eskic: dik(...ESKI.c) },
  karsi: { okul: OKUL, okulgiris: [okulY(OK_G[0], 0), okulY(OK_G[1], 0), okulY(OK_G[1], OK_G[2]), okulY(OK_G[0], OK_G[2])], salon: SALON_T, marketon: IST1.on, market: IST1.market, ek: IST1.ek, buro: IST1.buro, market2: IST2.market },
};
const ACIK = { hastane: [dik(...SACAK)], karsi: [IST1.sundurma, IST2.sundurma] }; // altı açık örtüler: otomatik kutusu kalkar, taban konmaz
const ZEMIN = { hastane: [[SINIR.hastane[0], 'otopark'], [[[-417.5, -706.5], [-391.5, -684.3], [-365.5, -662.3], [-362.5, -665.8], [-388.5, -687.8], [-414, -709.3]], 'bahce']], karsi: [[SINIR.karsi[0], 'otopark'], [SINIR.karsi[1], 'otopark'], [AVLU, 'otopark']] };

// park eden arabalar [x, z, yön]: uyduda ve videoda görülen sıralar
const parkYeri = ([a, b, d, h], en = 2.6) => { const n = Math.floor(uz(a, b) / en); return sirala(n, (i) => { const q = ara(a, b, (i + 0.5) / n); return [q[0] + d[0] * h * 0.5, q[1] + d[1] * h * 0.5, Math.atan2(d[0], d[1])]; }); };
const SUN_D = (() => { const l = uz(SUNDURMA.a, SUNDURMA.b); return [(SUNDURMA.b[0] - SUNDURMA.a[0]) / l, (SUNDURMA.b[1] - SUNDURMA.a[1]) / l]; })();
const ARAC = {
  hastane: [...parkYeri(PARK[0]).filter((_, i) => [0, 1, 3, 4, 6, 8, 9].includes(i)), ...parkYeri(PARK[1]), parkYeri(PARK[2])[0], ...[1, 2, 4, 7, 8, 10].map((i) => { const q = ara(SUNDURMA.a, SUNDURMA.b, (i + 0.5) / 12); return [...q, Math.atan2(-SUN_D[1], SUN_D[0])]; })],
  karsi: [[222.6, -553.6, 1.05], [223.8, -540.7, 1.05], [232.5, -535, 0.75], [236.6, -540.6, 0.75], [196.8, -535.2, -0.75]],
};
function kamuVeri(ad, sehir) { // dunyaKur'dan önce: eski kutuları yerinden bulup kaldırır, tabanları ve zemini koyar; başka ilçede ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.binalar) || sehir.taslicayKamu?.[ad]) return 0; const cift = (p) => sirala(p.length / 2, (i) => [p[i * 2], p[i * 2 + 1]]), L = [...Object.values(TABAN[ad]), ...ACIK[ad]], O = L.map(orta), once = sehir.binalar.length;
  sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !(b.p?.length >= 6)) return true; const p = cift(b.p), o = orta(p); if (Math.abs(o[0] - O[0][0]) > 400 || Math.abs(o[1] - O[0][1]) > 400) return true; return !L.some((t) => icinde(...o, t)) && !O.some((q) => icinde(...q, p)); });
  const silinen = once - sehir.binalar.length; if (!silinen) return 0;
  for (const [k, p] of Object.entries(TABAN[ad])) sehir.binalar.push({ id: `ozel-taslicay-${ad}-${k}`, p: p.flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !alanda(ad, x, z)); const okulda = ad === 'karsi' ? OKUL_DUVAR.flat() : null;
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = cift(w.p ?? w), q = orta(p); return !(okulda ? icinde(...q, okulda) : alanda(ad, ...q)); }); // okulun araç yolunun kenarı duvar sanılmış
  for (const [p, t] of ZEMIN[ad]) (sehir.sehirZemin ??= []).push({ p: p.flat().map(bir), t }); for (const p of SINIR[ad]) (sehir.agacOlculu ??= []).push(p.flat().map(bir));
  (sehir.otoparkArac ??= []).push(...ARAC[ad].map(([x, z, y]) => [bir(x), bir(z), y])); (sehir.taslicayKamu ??= {})[ad] = true; return silinen;
}

// ================= örme araçları =================
const _c = new THREE.Color(), UST = [0, 1, 0], ALT = [0, -1, 0];
class Orgu { // köşeler dünya koordinatında toplanır, geo(K) başlangıca göre yazar
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = 0; }
  cok(N, renk, dis, uv, nk = null) { // dışbükey çokgen; dis: dışarı yönü (yaklaşık); uv: köşe başına ya da işlev; nk: köşe normalleri (yumuşak yüzey)
    let nx = 0, ny = 0, nz = 0; for (let i = 0; i < N.length; i++) { const a = N[i], b = N[(i + 1) % N.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l; if (nx * dis[0] + ny * dis[1] + nz * dis[2] < 0) { N = [...N].reverse(); if (Array.isArray(uv)) uv = [...uv].reverse(); if (nk) nk = [...nk].reverse(); nx = -nx; ny = -ny; nz = -nz; }
    _c.set(renk); N.forEach((q, i) => { this.p.push(...q); this.n.push(...(nk ? nk[i] : [nx, ny, nz])); this.c.push(_c.r, _c.g, _c.b); this.u.push(...(typeof uv === 'function' ? uv(q, [nx, ny, nz]) : uv[i])); });
    for (let i = 1; i + 1 < N.length; i++) this.i.push(this.k, this.k + i, this.k + i + 1); this.k += N.length;
  }
  geo(K) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(this.p.length); for (let i = 0; i < p.length; i++) p[i] = this.p[i] - K[i % 3];
    for (const [ad, L, b] of [['position', p, 3], ['normal', new Float32Array(this.n), 3], ['color', new Float32Array(this.c), 3], ['uv', new Float32Array(this.u), 2]]) g.setAttribute(ad, new THREE.BufferAttribute(L, b));
    g.setIndex(new THREE.BufferAttribute(this.k > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
// ---- atlas düzeni (1024 × 1024; telefonda yarısı). Şeritler yatayda döner. ----
const AB = 1024, SERIT = { kenet: [0, 48], serit: [48, 128], perde: [176, 256], zar: [960, 64] };
const HUCRE = {
  pA: [0, 432, 192, 128], pB: [192, 432, 192, 128], tA: [384, 432, 128, 160], tB: [512, 432, 128, 160], kapi: [640, 432, 256, 176], pompa: [896, 432, 128, 192], bod: [0, 560, 192, 64], vitrin: [0, 624, 384, 160], panel: [384, 624, 192, 128],
  cit: [576, 624, 192, 192], bayrakD: [768, 624, 128, 192], bayrak: [896, 624, 126, 84], yaziH: [0, 800, 512, 112], yaziA: [512, 824, 256, 96], yaziO: [768, 824, 256, 96], duz: [4, 926, 24, 24], lamba: [40, 926, 24, 24],
};
const hu = (ad, s, t) => { const [x, y, w, h] = HUCRE[ad]; return [(x + 1.5 + (w - 3) * s) / AB, 1 - (y + 1.5 + (h - 3) * (1 - t)) / AB]; }, sv = (ad, t) => { const [y, h] = SERIT[ad]; return 1 - (y + 2 + (h - 4) * (1 - t)) / AB; };
const DUZ_UV = hu('duz', 0.5, 0.5), LAMBA_UV = hu('lamba', 0.5, 0.5), KARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
const sivaUV = (q, n) => (Math.abs(n[1]) > 0.7 ? [q[0] / 5, q[2] / 5] : [(q[0] * n[2] - q[2] * n[0]) / 5, q[1] / 5]);

function kurucu(mobil, Y) { // Y(x, z): arazi kotu
  const T = new Orgu(), A = new Orgu(), B = { T, A, mobil, Y, engel: [], yuru: [], lamba: [] };
  // cephe çerçevesi: dışarıdan bakınca a sol, b sağ köşe; F(s sağa, y yukarı, o dışarı)
  B.yuz = (a, b, y0 = 0) => { const L = uz(a, b), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, F = (s, y, o = 0) => [a[0] + dx * s - dz * o, y0 + y, a[1] + dz * s + dx * o]; F.L = L; F.y0 = y0; F.n = [-dz, 0, dx]; F.d = [dx, 0, dz]; F.eksi = [-dx, 0, -dz]; F.arka = [dz, 0, -dx]; F.yer = (s, o = 0) => Y(a[0] + dx * s - dz * o, a[1] + dz * s + dx * o) - y0; return F; };
  B.dort = (F, s0, s1, y0, y1, o) => [F(s0, y0, o), F(s1, y0, o), F(s1, y1, o), F(s0, y1, o)];
  B.siva = (N, renk, dis) => T.cok(N, renk, dis, sivaUV); B.duz = (N, renk, dis) => A.cok(N, renk, dis, () => DUZ_UV);
  B.resim = (F, s0, s1, y0, y1, o, ad, renk = '#ffffff') => A.cok(B.dort(F, s0, s1, y0, y1, o), renk, F.n, KARE.map(([s, t]) => hu(ad, s, t)));
  B.serit = (F, s0, s1, y0, y1, o, ad, en, renk = '#ffffff') => A.cok(B.dort(F, s0, s1, y0, y1, o), renk, F.n, [[s0 / en, sv(ad, 0)], [s1 / en, sv(ad, 0)], [s1 / en, sv(ad, 1)], [s0 / en, sv(ad, 1)]]);
  B.kutu = (F, s0, s1, y0, y1, o0, o1, renk, { siva = false, alt = false, arka = false, ust = true, uc = true, on = true } = {}) => {
    const c = siva ? B.siva : B.duz, q = (L, d) => c(L.map((v) => F(...v)), renk, d);
    if (on) q([[s0, y0, o1], [s1, y0, o1], [s1, y1, o1], [s0, y1, o1]], F.n); if (arka) q([[s0, y0, o0], [s1, y0, o0], [s1, y1, o0], [s0, y1, o0]], F.arka);
    if (uc) { q([[s0, y0, o0], [s0, y0, o1], [s0, y1, o1], [s0, y1, o0]], F.eksi); q([[s1, y0, o0], [s1, y0, o1], [s1, y1, o1], [s1, y1, o0]], F.d); }
    if (ust) q([[s0, y1, o0], [s1, y1, o0], [s1, y1, o1], [s0, y1, o1]], UST); if (alt) q([[s0, y0, o0], [s1, y0, o0], [s1, y0, o1], [s0, y0, o1]], ALT);
  };
  B.boru = (p, q, r, renk, m = mobil ? 3 : 6, r2 = r) => { // iki nokta arası prizma
    const d = [0, 1, 2].map((e) => q[e] - p[e]), l = Math.hypot(...d) || 1, t = d.map((v) => v / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; const lu = Math.hypot(...u); u = u.map((v) => v / lu); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const n = (k) => { const s = (k / m) * 6.28318; return [0, 1, 2].map((e) => u[e] * Math.cos(s) + w[e] * Math.sin(s)); }; for (let k = 0; k < m; k++) { const a1 = n(k), b1 = n(k + 1); B.duz([p.map((v, e) => v + a1[e] * r), p.map((v, e) => v + b1[e] * r), q.map((v, e) => v + b1[e] * r2), q.map((v, e) => v + a1[e] * r2)], renk, n(k + 0.5)); }
  };
  B.direk = (x, z, y1, r, renk) => { const y = Y(x, z); B.boru([x, y - 0.4, z], [x, y1, z], r, renk); B.engel.push([x, z, x, z + 0.01, r + 0.08]); };
  // dört köşeli kütle: duvarlar (araziye iner) + koyu subasman; döner: yüzler
  B.kutle = (P, y0, h, renk, { subasman = '#a9a7a2', kot = 0.35 } = {}) => P.map((a, i) => {
    const b = P[(i + 1) % P.length], F = B.yuz(a, b, y0), dip = Math.min(F.yer(0), F.yer(F.L / 2), F.yer(F.L)) - 0.6; if (F.L < 0.5) return F; B.siva(B.dort(F, 0, F.L, Math.min(dip, 0), h, 0), renk, F.n);
    const yk = kot; if (dip < yk - 0.2) B.siva(B.dort(F, -0.05, F.L + 0.05, dip, yk, 0.05), subasman, F.n); if (dip < yk - 0.2 && !mobil) B.siva([F(0, yk, 0), F(F.L, yk, 0), F(F.L + 0.05, yk, 0.05), F(-0.05, yk, 0.05)], subasman, UST); return F; }); // 5 cm çıkıntı köşede birleşir
  // pencere sırası: araziye gömülecek olan atlanır; bilgisayarda denizlik ve lento
  B.pencere = (F, L, y, w, h, [a, b], { denizlik = '#d5d3cd' } = {}) => { L.forEach((s, i) => { if (F.yer(s, 0.3) > y - 0.15) return; B.resim(F, s - w / 2, s + w / 2, y, y + h, 0.03, (i * 7 + Math.round(y * 3)) % 5 < 2 ? a : b); if (mobil && denizlik) B.kutu(F, s - w / 2 - 0.08, s + w / 2 + 0.08, y - 0.1, y, 0, 0.13, denizlik, { uc: false }); if (!mobil && denizlik) { B.kutu(F, s - w / 2 - 0.08, s + w / 2 + 0.08, y - 0.1, y, 0, 0.13, denizlik, { alt: true }); B.kutu(F, s - w / 2 - 0.05, s + w / 2 + 0.05, y + h, y + h + 0.08, 0, 0.09, denizlik, { alt: true, ust: false }); } }); };
  const ac = (P, d) => { const n = P.length, o = P.map((a, i) => { const b = P[(i + 1) % n], l = uz(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); return P.map((q, i) => { const a = o[(i + n - 1) % n], b = o[i], k = d / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]); return [q[0] + (a[0] + b[0]) * k, q[1] + (a[1] + b[1]) * k]; }); }; // halkayı dışarı kaydırır
  B.ac = ac;
  // kırma sac çatı: saçaklı, dörtgen taban üstünde; mahya uzun kenar boyunca
  B.kirma = (P0, y, h, sacak, renk, { alin = '#d9dcdc', kal = 0.22, besik = false, uc = '#e6e6e2' } = {}) => {
    let P = ac(P0, sacak); if (uz(P[0], P[1]) < uz(P[1], P[2])) P = [P[1], P[2], P[3], P[0]]; const [p0, p1, p2, p3] = P, y1 = y + kal, m0 = ara(p0, p3, 0.5), m1 = ara(p1, p2, 0.5), Lm = uz(m0, m1), k = besik ? 0 : Math.min(uz(p0, p3) / 2, Lm * 0.48) / Lm, r0 = ara(m0, m1, k), r1 = ara(m0, m1, 1 - k), N = (q, yy) => [q[0], yy, q[1]];
    const o = orta(P), yuzey = (a, b, U, e) => { const l = uz(a, b), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, uu = (q) => ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / 8, m = ara(a, b, 0.5); A.cok([N(a, y1), N(b, y1), ...U.map((q) => N(q, y1 + h))], renk, [m[0] - o[0], e, m[1] - o[1]], [[uu(a), sv('kenet', 0.1)], [uu(b), sv('kenet', 0.1)], ...U.map((q) => [uu(q), sv('kenet', 0.9)])]); };
    yuzey(p0, p1, [r1, r0], 30); yuzey(p2, p3, [r0, r1], 30); if (besik) for (const [a, b, r] of [[p1, p2, r1], [p3, p0, r0]]) B.siva([N(a, y1), N(b, y1), N(r, y1 + h)], uc, [r[0] - o[0], 0, r[1] - o[1]]); else { yuzey(p1, p2, [r1], 30); yuzey(p3, p0, [r0], 30); }
    P.forEach((a, i) => { const F = B.yuz(a, P[(i + 1) % 4], y); B.duz(B.dort(F, 0, F.L, 0, kal, 0), alin, F.n); }); B.duz(P.map((q) => N(q, y)), '#c9c7c1', ALT); return { r0, r1, y1, P };
  };
  // düz tabla (sundurma örtüsü): alın kuşağı, altı açık renk, üstü şeritli
  B.tabla = (P, y0, y1, alin, ust, { alt = '#e9ebea' } = {}) => { P.forEach((a, i) => { const F = B.yuz(a, P[(i + 1) % P.length], y0); B.duz(B.dort(F, 0, F.L, 0, y1 - y0, 0), alin, F.n); }); B.duz(P.map((q) => [q[0], y0, q[1]]), alt, ALT); const n = ust.length; for (let i = 0; i < n; i++) { const L = [ara(P[0], P[1], i / n), ara(P[0], P[1], (i + 1) / n), ara(P[3], P[2], (i + 1) / n), ara(P[3], P[2], i / n)], l = uz(P[0], P[1]) / n; A.cok(L.map((q) => [q[0], y1, q[1]]), ust[i], UST, [[0, sv('kenet', 0.1)], [l / 8, sv('kenet', 0.1)], [l / 8, sv('kenet', 0.9)], [0, sv('kenet', 0.9)]]); } };
  B.isik = (F, s, y, o, a = 0.45, b = 0.45) => { A.cok([F(s - a, y, o - b), F(s + a, y, o - b), F(s + a, y, o + b), F(s - a, y, o + b)], '#ffffff', ALT, () => LAMBA_UV); const p = F(s, y - 0.1, o); B.lamba.push(p); };
  // araziye uyan döşeme (dörtgen, kenar etekli); yürünür
  B.doseme = (P, e, renk, adim = 5) => { const n = Math.max(1, Math.round(uz(P[0], P[1]) / adim)), m = Math.max(1, Math.round(uz(P[1], P[2]) / adim)), q = (i, j) => { const w = ara(ara(P[0], P[1], i / n), ara(P[3], P[2], i / n), j / m); return [w[0], Y(...w) + e, w[1]]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) B.siva([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], renk, UST);
    const o = orta(P), et = (a, b) => B.siva([a, b, [b[0], b[1] - e - 0.2, b[2]], [a[0], a[1] - e - 0.2, a[2]]], '#b3ada1', [(a[0] + b[0]) / 2 - o[0], 0, (a[2] + b[2]) / 2 - o[1]]); for (let i = 0; i < n; i++) { et(q(i, 0), q(i + 1, 0)); et(q(i, m), q(i + 1, m)); } for (let j = 0; j < m; j++) { et(q(0, j), q(0, j + 1)); et(q(n, j), q(n, j + 1)); } B.yuru.push((x, z) => (icinde(x, z, P) ? Y(x, z) + e : null)); };
  // giriş sahanlığı ve dışarı inen basamaklar; yürüme yüzeyi rampa gibi
  B.basamaklar = []; B.basamak = (F, s0, s1, der, renk) => { const dip = F.yer((s0 + s1) / 2, der + 1.2), H = Math.max(0.12, -dip), n = Math.max(1, Math.round(H / 0.17)), a = 0.32; { const u = [s0, s1].flatMap((s) => [0, der + a * n].map((o) => F(s, 0, o))), X = u.map((v) => v[0]), Z = u.map((v) => v[2]); B.basamaklar.push([Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]); } B.kutu(F, s0, s1, dip - 0.6, 0, 0, der, renk, { siva: true }); for (let i = 1; i < n; i++) B.kutu(F, s0, s1, dip - 0.6, -(H * i) / n, der + a * (i - 1), der + a * i, renk, { siva: true });
    B.yuru.push((x, z) => { const p = F(0, 0, 0), s = (x - p[0]) * F.d[0] + (z - p[2]) * F.d[2], o = (x - p[0]) * F.n[0] + (z - p[2]) * F.n[2], son = der + a * (n - 1) + 0.3; if (s < s0 || s > s1 || o < 0 || o > son) return null; return F.y0 - (o > der ? (H * (o - der)) / (son - der) : 0); }); };
  B.duvar = (P, Q, h, kal, renk, ust, adim = mobil ? 16 : 8) => { // araziye uyan bahçe duvarı
    const F = B.yuz(P, Q), n = Math.max(1, Math.round(F.L / adim)), k = kal / 2; for (let i = 0; i < n; i++) { const a = (F.L * i) / n, b = (F.L * (i + 1)) / n, ya = F.yer(a), yb = F.yer(b); for (const [o, d] of [[k, F.n], [-k, F.arka]]) B.siva([F(a, ya - 0.5, o), F(b, yb - 0.5, o), F(b, yb + h, o), F(a, ya + h, o)], renk, d); B.duz([F(a, ya + h, -k - 0.04), F(b, yb + h, -k - 0.04), F(b, yb + h, k + 0.04), F(a, ya + h, k + 0.04)], ust, UST); }
    for (const [s, d] of [[0, F.eksi], [F.L, F.d]]) B.siva([F(s, F.yer(s) - 0.5, -k), F(s, F.yer(s) - 0.5, k), F(s, F.yer(s) + h, k), F(s, F.yer(s) + h, -k)], renk, d); B.engel.push([...P, ...Q, k + 0.05]); };
  B.bayrak = (x, z, h) => { const y = Y(x, z); B.boru([x, y - 0.3, z], [x, y + h, z], 0.06, '#e6e8e8', mobil ? 3 : 6, 0.04); B.engel.push([x, z, x, z + 0.01, 0.3]); const m = mobil ? 1 : 4, W = 2.1, f = (t) => [x + 0.06 + t * W * 0.93, z + Math.sin(t * 5.2) * 0.16 * t]; for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m, [xa, za] = f(a), [xb, zb] = f(b), t = y + h - 0.15, N = [[xa, t - 1.4 - 0.2 * a, za], [xb, t - 1.4 - 0.2 * b, zb], [xb, t - 0.2 * b, zb], [xa, t - 0.2 * a, za]]; for (const d of [1, -1]) A.cok(N, '#ffffff', [0, 0, d], [hu('bayrak', a, 0), hu('bayrak', b, 0), hu('bayrak', b, 1), hu('bayrak', a, 1)]); } };
  B.cizgi = (a, b, en) => { // yere boyalı ince çizgi
    const l = uz(a, b), nx = (-(b[1] - a[1]) / l) * (en / 2), nz = ((b[0] - a[0]) / l) * (en / 2), q = (p, t) => { const x = p[0] + nx * t, z = p[1] + nz * t; return [x, Y(x, z) + 0.07, z]; }; B.duz([q(a, 1), q(b, 1), q(b, -1), q(a, -1)], '#dfe0dc', UST); };
  B.parkCiz = ([a, b, d, h], en = 2.6) => { const n = Math.floor(uz(a, b) / en); for (let i = 0; i <= n; i++) { const q = ara(a, b, i / n); B.cizgi(q, [q[0] + d[0] * h, q[1] + d[1] * h], 0.12); } };
  return B;
}

// ================= hastane =================
function hastaneCiz(B) {
  const { mobil, Y } = B, BEYAZ = '#eeeeea', KREM = '#ece7dc', DAM = '#b9c8d2', KAT = 3.4, H = 13.6, FY = Y(-333.6, -651.5) + 0.45, pen = ['pA', 'pB'];
  // ---- yeni blok: iki kanat, alçak kırma sac çatı ----
  const W = B.kutle(BATI, FY, H, KREM), D = B.kutle(DOGU, FY, H, BEYAZ); const ca = B.kirma(BATI, FY + H, 2.3, 0.65, DAM); B.kirma(DOGU, FY + H, 2.5, 0.65, DAM);
  const derz = (F, s0 = 0, s1 = F.L) => { if (!mobil) for (let k = 1; k < 4; k++) B.kutu(F, s0, s1, k * KAT - 0.05, k * KAT + 0.05, 0, 0.035, '#d3d2cc', { ust: false, uc: false }); };
  // batı kanadın güney yüzü (videoda net): en üst katta ve ikinci katta ikişer pencere, arada asılı bayrak, altta siyah giriş saçağı
  { const F = W[0], m = 11.2; derz(F); B.pencere(F, [8.3, 13], 3 * KAT + 0.85, 2.7, 1.6, pen); B.pencere(F, [8.3, 13], KAT + 1.1, 2.7, 1.5, pen); B.resim(F, 9.2, 11.9, 2 * KAT - 0.1, 2 * KAT + 3.95, 0.06, 'bayrakD'); B.pencere(F, [3], 1, 2.4, 1.6, pen);
    B.resim(F, m - 2.6, m + 2.6, 0, 3, 0.04, 'kapi'); B.basamak(F, m - 5.4, m + 5.4, 4.6, '#b9b6ae');
    const y0 = 3.45, y1 = 4.25, o = 5, SI = '#23262a'; for (const e of [-1, 1]) { const s = m + e * 6.1, d = [F.d[0] * e, 0, F.d[2] * e]; B.duz([F(s, y0, 0), F(s, y0, o), F(m, y1, o), F(m, y1, 0)], '#3a3f45', [d[0] * 0.2, -1, d[2] * 0.2]); B.duz([F(s, y0 + 0.4, 0), F(s, y0 + 0.4, o), F(m, y1 + 0.4, o), F(m, y1 + 0.4, 0)], SI, [d[0] * 0.2, 1, d[2] * 0.2]); B.duz([F(s, y0, o), F(m, y1, o), F(m, y1 + 0.4, o), F(s, y0 + 0.4, o)], SI, F.n); B.duz([F(s, y0, 0), F(s, y0, o), F(s, y0 + 0.4, o), F(s, y0 + 0.4, 0)], SI, d);
      const p = F(m + e * 5.2, 0, o - 0.5); B.boru([p[0], Y(p[0], p[2]) - 0.4, p[2]], [p[0], FY + y0 + 0.1, p[2]], 0.13, '#cfd2d3'); B.engel.push([p[0], p[2], p[0], p[2] + 0.01, 0.2]); }
    B.kutu(F, m - 3, m + 3, y1 + 0.01, y1 + 1.55, o - 0.55, o - 0.4, '#f2f2ef', { arka: true, alt: true }); B.resim(F, m - 2.95, m + 2.95, y1 + 0.33, y1 + 1.52, o - 0.385, 'yaziH'); for (const s of [m - 2.2, m + 2.2]) B.isik(F, s, 3.72, 2.6, 0.35, 0.35); }
  // girinti: batı kanadın koyu camlı doğu yüzü ve kanatları bağlayan mavi cam
  { const F = W[1], s1 = uz(BATI[1], BAG[0]) - 0.1; for (let k = 0; k < 4; k++) B.serit(F, 0.7, s1, k * KAT + 0.75, k * KAT + 2.95, 0.04, 'serit', 12); derz(F, 0, s1); }
  { const F = B.yuz(BAG[0], BAG[1], FY); for (let k = 0; k < 4; k++) B.serit(F, 0, F.L, k * KAT - (k ? 0 : 0.6), (k + 1) * KAT, 0, 'perde', 12); B.duz(BAG.map((q) => [q[0], FY + H - 0.02, q[1]]), '#aebcc4', UST); const G = B.yuz(BAG[2], BAG[3], FY); B.siva(B.dort(G, 0, G.L, G.yer(0) - 0.6, H, 0), BEYAZ, G.n); }
  // doğu kanadın güney yüzü neredeyse sağır: birkaç küçük pencere (videoda)
  { const F = D[0], L = F.L; derz(F); for (const [t, k] of [[0.47, 1], [0.47, 2], [0.47, 3], [0.36, 0], [0.75, 2]]) B.pencere(F, [L * t], k * KAT + 1.1, 0.95, 1.2, ['tB', 'tB']); }
  // görünmeyen yüzler: düzenli çift pencereler (tahmin)
  const duzen = (F, L) => { derz(F, Math.max(0, L[0] - 2.4), Math.min(F.L, L.at(-1) + 2.4)); for (let k = 0; k < 4; k++) B.pencere(F, L, k * KAT + 1, 2.3, 1.6, pen); };
  duzen(W[2], es(W[2].L, 5, 0.6)); duzen(W[3], es(W[3].L, 11, 0.6)); duzen(D[1], es(D[1].L, 11, 0.8)); duzen(D[2], es(D[2].L, 5, 1)); duzen(D[3], es(D[3].L - 18.6, 7, 0.6).map((s) => s + 18.6));
  // damdaki güneş panelleri: batı kanadın doğu yamacı, kuzey yarısı (videodan ölçüldü)
  { const [p0, p1, p2, p3] = ca.P, dogu = orta([p0, p1])[0] > orta([p2, p3])[0], [a, b, ra, rb] = dogu ? [p0, p1, ca.r0, ca.r1] : [p3, p2, ca.r0, ca.r1], kuzey = (t) => (a[1] < b[1] ? t : 1 - t), n = mobil ? 1 : 3, yy = (t, e) => { const q = ara(ara(a, b, t), ara(ara(ra, rb, -0.35), ara(ra, rb, 1.35), t), e); return [q[0], ca.y1 + 2.3 * e + 0.22, q[1]]; };
    for (let i = 0; i < n; i++) { const e0 = 0.24 + (0.56 * i) / n, e1 = e0 + (0.56 / n) * (mobil ? 1 : 0.84), t0 = kuzey(0.27), t1 = kuzey(0.62), N = [yy(t0, e0), yy(t1, e0), yy(t1, e1), yy(t0, e1)]; B.A.cok(N, '#ffffff', UST, KARE.map(([s, t]) => hu('panel', s, t))); } }
  // ---- eski bina: V biçimli iki kol + güneydoğu eki, gri mavi kırma sac ----
  const EY = Y(...E(11, -1)) + 0.45, EH = 6.9, EK = '#e6e8e8', ED = '#7f9aa8', [a, b, c] = ['a', 'b', 'c'].map((k) => halka(dik(...ESKI[k]))), yuzler = (P) => B.kutle(P, EY, EH, EK, { subasman: '#9fa3a4' }), KA = yuzler(a), KB = yuzler(b), KC = yuzler(c);
  B.kirma(halka(dik(0, 0, 29, 14.5)), EY + EH, 3, 0.6, ED); B.kirma(b, EY + EH, 3.1, 0.6, ED); B.kirma(halka(dik(25.4, 2.5, 43, 15.2)), EY + EH - 0.03, 2, 0.6, '#e2e7e8');
  const icte = (x, z, haric) => ['a', 'b', 'c'].some((k) => k !== haric && icinde(x, z, dik(...ESKI[k])));
  for (const [ad, K] of [['a', KA], ['b', KB], ['c', KC]]) for (const F of K) { const L = es(F.L, Math.max(2, Math.round(F.L / 3.6)), 0.5).filter((s) => { for (const e of [-1.3, 1.3]) { const p = F(s + e, 0, 0.4); if (icte(p[0], p[2], ad)) return false; } return true; }), acik = L.filter((s) => { const p = F(s, 0, 0.6); return !icinde(p[0], p[2], dik(SACAK[0] + 0.6, SACAK[1], SACAK[2] - 0.6, 1)); }); B.pencere(F, acik, 1.05, 2.1, 1.5, pen); B.pencere(F, L, 4.45, 2.1, 1.5, pen); if (!mobil) B.kutu(F, 0, F.L, 3.42, 3.54, 0, 0.05, '#cfd3d3', { alt: true, uc: false }); }
  // giriş saçağı (mavi cam örtü) ve taş meydan
  { const P = halka(dik(...SACAK)), F = B.yuz(E(SACAK[2], SACAK[1]), E(SACAK[0], SACAK[1]), EY), y = 3.1; B.tabla(P, EY + y, EY + y + 0.3, '#eef0f0', ['#5f93b8', '#6ea2c5'], { alt: '#d7e2e8' }); for (const q of [[SACAK[0] + 0.4, SACAK[1] + 0.4], [SACAK[2] - 0.4, SACAK[1] + 0.4]]) { const p = E(...q); B.direk(p[0], p[1], EY + y, 0.1, '#e8eaea'); }
    B.kutu(F, 1.9, 5.6, y - 0.05, y + 1.05, 0.02, 0.14, '#b3262b', { arka: true, alt: true }); B.resim(F, 1.95, 5.55, y, y + 1, 0.15, 'yaziA'); B.isik(F, F.L / 2, y - 0.02, -2.6, 0.5, 0.35); const K = B.yuz(E(SACAK[2], 0), E(SACAK[0], 0), EY); B.resim(K, 1.9, 5.6, 0, 2.6, 0.04, 'kapi'); B.basamak(K, 0.8, K.L - 0.8, 2.2, '#c9c1b0'); }
  for (const q of MEYDAN) B.doseme(dik(...q), 0.12, '#d8cbb2');
  // ---- otopark: çizgiler, mavi sundurma (güney ucu kırmızı) ----
  for (const q of PARK) if (!mobil) B.parkCiz(q);
  { const { a: p, b: q, en } = SUNDURMA, n = 6, nn = [-SUN_D[1], SUN_D[0]], tepe = 0.45, kesit = mobil ? 2 : 4, X = (t, w) => { const m = ara(p, q, t); return [m[0] + nn[0] * w, m[1] + nn[1] * w]; }, yb = (t) => Y(...ara(p, q, t)) + 2.55;
    const D2 = [0, SUNDURMA.kirmizi, ...sirala(n, (i) => SUNDURMA.kirmizi + ((1 - SUNDURMA.kirmizi) * (i + 1)) / n)]; for (let i = 0; i + 1 < D2.length; i++) for (let k = 0; k < kesit; k++) { const N = [[D2[i], k], [D2[i + 1], k], [D2[i + 1], k + 1], [D2[i], k + 1]].map(([t, j]) => { const w = (j / kesit) * 2 - 1, g = X(t, w * en); return [g[0], yb(t) + tepe * (1 - w * w), g[1]]; }), r = i ? '#2f9fc6' : '#c9443f'; B.A.cok(N, r, UST, () => DUZ_UV); B.A.cok(N.map((v) => [v[0], v[1] - 0.06, v[2]]), i ? '#8fc4d8' : '#dc9a96', ALT, () => DUZ_UV);
      const alin = (u, v, d) => { if (!mobil) B.duz([u, v, [v[0], v[1] - 0.06, v[2]], [u[0], u[1] - 0.06, u[2]]], r, d); }; if (!k) alin(N[0], N[1], [-nn[0], 0, -nn[1]]); if (k === kesit - 1) alin(N[3], N[2], [nn[0], 0, nn[1]]); if (!i) alin(N[0], N[3], [-SUN_D[0], 0, -SUN_D[1]]); if (i + 2 === D2.length) alin(N[1], N[2], [SUN_D[0], 0, SUN_D[1]]); }
    for (const t of [0.006, 2 / 12, 4 / 12, 6 / 12, 8 / 12, 10 / 12, 0.994]) for (const w of [-1, 1]) { const g = X(t, w * (en - 0.12)); B.direk(g[0], g[1], yb(t) + 0.06, 0.055, '#dfe3e4'); }
    if (!mobil) for (let i = 0; i <= 12; i++) B.cizgi(X(i / 12, -en - 0.2), X(i / 12, en + 0.2), 0.12); }
  // ---- çit bitkisi: hafif dalgalı üst, iki yan ----
  for (let i = 1; i < CIT.length; i++) { const P = CIT[i - 1], Q = CIT[i], F = B.yuz(P, Q), n = Math.round(F.L / (mobil ? 8 : 2.6)), dal = (k) => 1.5 + 0.28 * Math.sin(k * 2.4 + i) + 0.14 * Math.sin(k * 5.1), yan = (k) => 0.95 + 0.16 * Math.sin(k * 3.7 + i * 2), u = (k) => (k % 2 ? 1 : 0); for (let k = 0; k < n; k++) { const s0 = (F.L * k) / n, s1 = (F.L * (k + 1)) / n, g0 = F.yer(s0), g1 = F.yer(s1), h0 = dal(k), h1 = dal(k + 1), a0 = yan(k), a1 = yan(k + 1); // komşu parçada aynı köşe
      for (const e of [1, -1]) B.A.cok([F(s0, g0 - 0.25, e * a0 * 1.1), F(s1, g1 - 0.25, e * a1 * 1.1), F(s1, g1 + h1, e * a1 * 0.72), F(s0, g0 + h0, e * a0 * 0.72)], '#ffffff', e > 0 ? F.n : F.arka, [hu('cit', u(k), 0), hu('cit', u(k + 1), 0), hu('cit', u(k + 1), 0.8), hu('cit', u(k), 0.8)]); B.A.cok([F(s0, g0 + h0, 0.72 * a0), F(s1, g1 + h1, 0.72 * a1), F(s1, g1 + h1, -0.72 * a1), F(s0, g0 + h0, -0.72 * a0)], '#eef2e2', UST, [hu('cit', u(k), 0.1), hu('cit', u(k + 1), 0.1), hu('cit', u(k + 1), 0.75), hu('cit', u(k), 0.75)]);
      if ((i === 1 && k === 0) || (i === CIT.length - 1 && k === n - 1)) { const [s, g, h, w, d] = k ? [s1, g1, h1, a1, F.d] : [s0, g0, h0, a0, F.eksi]; B.A.cok([F(s, g - 0.25, -w * 1.1), F(s, g - 0.25, w * 1.1), F(s, g + h, w * 0.72), F(s, g + h, -w * 0.72)], '#ffffff', d, KARE.map(([x, y]) => hu('cit', x, y))); } } B.engel.push([...P, ...Q, 1]); }
}

// ================= akaryakıt istasyonları =================
function sundurma(B, P0, { ust, alin, kusak, kot }) { // açık pompa sundurması: dört direk, iki pompa adası
  const { mobil, Y } = B, P = halka(P0), o = orta(P), Lk = [[0, 1], [1, 2]].map(([i, j]) => { const l = uz(P[i], P[j]); return [(P[j][0] - P[i][0]) / l, (P[j][1] - P[i][1]) / l, l]; }), [ea, eb] = Math.abs(Lk[0][0] * 0.7275 + Lk[0][1] * 0.686) > Math.abs(Lk[1][0] * 0.7275 + Lk[1][1] * 0.686) ? Lk : [Lk[1], Lk[0]], X = (a, b) => [o[0] + ea[0] * a + eb[0] * b, o[1] + ea[1] * a + eb[1] * b]; // a: D100 boyunca
  const y0 = Math.max(...P.map((q) => Y(...q))) + kot, y1 = y0 + 0.75; const son = Math.abs(Lk[0][0] * ea[0] + Lk[0][1] * ea[1]) < 0.5 ? [P[1], P[2], P[3], P[0]] : P; B.tabla(halka(son), y0, y1, alin, ust, { alt: '#dfe4e4' });
  P.forEach((q, i) => { const F = B.yuz(q, P[(i + 1) % 4], y0); B.duz(B.dort(F, 0, F.L, 0.5, 0.68, 0.02), kusak, F.n); });
  for (const b of [-3.7, 3.7]) { const uc = [X(-3.4, b), X(3.4, b)], F = B.yuz(...uc), g = [0, F.L / 2, F.L].map((s) => F.yer(s)), tab = Math.max(...g) + 0.16, dip = Math.min(...g) - 0.4; B.kutu(F, 0, F.L, dip, tab, -0.6, 0.6, '#c9c8c3', { siva: true, arka: true }); for (const s of [0.45, F.L - 0.45]) { const p = F(s, 0); B.boru([p[0], p[1] + tab - 0.1, p[2]], [p[0], y0 + 0.02, p[2]], 0.17, '#e8eaea', mobil ? 4 : 8); }
    for (const s of mobil ? [F.L / 2] : [F.L / 2 - 1.1, F.L / 2 + 1.1]) { B.kutu(F, s - 0.5, s + 0.5, tab, tab + 1.75, -0.27, 0.27, '#d9dcdc', { arka: true }); B.resim(F, s - 0.47, s + 0.47, tab + 0.04, tab + 1.7, 0.285, 'pompa'); const G = B.yuz(uc[1], uc[0]); B.resim(G, F.L - s - 0.47, F.L - s + 0.47, tab + 0.04, tab + 1.7, 0.285, 'pompa'); } B.engel.push([...uc[0], ...uc[1], 0.65]); }
  const F = B.yuz(X(-4, 0), X(4, 0), 0); for (const s of [0.6, 4, 7.4]) for (const e of mobil ? [0] : [-3.7, 3.7]) B.isik(F, s, y0 - 0.015, e, 0.45, 0.3);
}
function istasyonlar(B) {
  const { mobil, Y } = B, BEYAZ = '#eceeed', pen = ['pA', 'pB'];
  sundurma(B, IST1.sundurma, { ust: ['#8fb3b8', '#cfdbd8', '#86aebb'], alin: '#eef1f1', kusak: '#7f9aa0', kot: 4.7 }); sundurma(B, IST2.sundurma, { ust: ['#a9c4ba', '#b4cdc3'], alin: '#eef0ee', kusak: '#8b9a94', kot: 4.4 });
  // ---- 1. istasyon: alçak market önü (camlı, sundurmaya bakar), arkada iki katlı bina ----
  { const P = halka(IST1.on), y = Math.max(...P.map((q) => Y(...q))) + 0.15, K = B.kutle(P, y, 3.5, BEYAZ), o1 = orta(IST1.sundurma), F = K.reduce((t, q) => { const s = (f) => { const p = f(f.L / 2, 0, 1); return uz([p[0], p[2]], o1); }; return s(q) < s(t) ? q : t; }); B.serit(F, 0.6, F.L - 0.6, 0.5, 2.7, 0.03, 'serit', 12); B.resim(F, F.L / 2 - 2.6, F.L / 2 + 2.6, 0.05, 2.75, 0.05, 'vitrin'); B.duz(P.map((q) => [q[0], y + 3.5, q[1]]), '#cbbfae', UST); for (const f of K) { B.kutu(f, 0, f.L, 3.4, 3.75, -0.12, 0.08, '#d5d8d7', { arka: true, alt: true }); } }
  { const P = halka(IST1.market), y = Math.max(...P.map((q) => Y(...q))) + 0.1, K = B.kutle(P, y, 6.1, '#e9ebea'); B.kirma(P, y + 6.1, 1.7, 0.35, '#a9c2c8', { besik: true, uc: '#e9ebea' }); for (const F of K) { const L = es(F.L, F.L > 12 ? 4 : 3, 0.6); B.pencere(F, L, 4, 1.7, 1.3, pen); const p = F(F.L / 2, 0, 1); if (!icinde(p[0], p[2], IST1.on) && !icinde(p[0], p[2], IST1.ek)) B.pencere(F, L, 0.95, 1.7, 1.4, pen); } }
  { const P = halka(IST1.ek), y = Math.max(...P.map((q) => Y(...q))) + 0.1; B.kutle(P, y, 2.8, '#dfe3e4'); B.kirma(P, y + 2.8, 0.7, 0.2, '#5b82a8', { besik: true, uc: '#dfe3e4' }); }
  // iki katlı büro: üst katın güneybatı yüzünde boydan pencere şeridi (videoda)
  { const P = halka(IST1.buro), y = Math.max(...P.map((q) => Y(...q))) - 0.1, K = B.kutle(P, y, 6.3, '#eff0ee'); B.kirma(P, y + 6.3, 2.5, 0.5, '#c3d4da'); for (const F of K) { const gb = F.n[0] < -0.4 && F.n[2] > 0.4; if (gb) { B.serit(F, F.L * 0.16, F.L * 0.96, 3.9, 5.5, 0.03, 'serit', 12); B.resim(F, F.L * 0.5 - 1.6, F.L * 0.5 + 1.6, 0.05, 2.4, 0.04, 'kapi'); B.pencere(F, [F.L * 0.2, F.L * 0.8], 1, 2, 1.4, pen); } else { const L = es(F.L, F.L > 18 ? 5 : 4, 0.7); B.pencere(F, L, 4, 1.8, 1.4, pen); B.pencere(F, L, 1, 1.8, 1.4, pen); } } }
  // ---- 2. istasyon: küçük market ----
  { const P = halka(IST2.market), y = Math.max(...P.map((q) => Y(...q))) + 0.05, K = B.kutle(P, y, 3.3, '#ecebe6'); B.kirma(P, y + 3.3, 1.5, 0.3, '#9db9c4', { besik: true, uc: '#ecebe6' }); for (const F of K) { if (F.n[0] < -0.4 && F.n[2] > 0.3) { B.resim(F, F.L / 2 - 3.2, F.L / 2 + 3.2, 0.05, 2.6, 0.04, 'vitrin'); } else if (F.L > 10) B.pencere(F, es(F.L, 3, 1), 1.1, 1.6, 1.2, pen); } }
  // ---- tabela direği (boş levha, ad yok) ----
  { const [x, z] = TABELA, y = Y(x, z), F = B.yuz([x - 0.95, z - 0.9], [x + 0.95, z + 0.9], y); for (const s of [0.35, F.L - 0.35]) B.kutu(F, s - 0.09, s + 0.09, -0.4, 7.4, -0.09, 0.09, '#cfd3d4', { arka: true }); B.kutu(F, 0, F.L, 3.6, 7.6, -0.16, 0.16, '#e9ecec', { arka: true, alt: true }); for (const [f, r] of [[F, 0.17], [B.yuz([x + 0.95, z + 0.9], [x - 0.95, z - 0.9], y), 0.17]]) { B.duz(B.dort(f, 0.15, f.L - 0.15, 6.3, 7.4, r), '#7f9aa0', f.n); for (const k of [3.85, 4.65, 5.45]) B.duz(B.dort(f, 0.2, f.L - 0.2, k, k + 0.6, r), '#3a4146', f.n); } B.engel.push([x - 0.7, z - 0.66, x + 0.7, z + 0.66, 0.3]); }
  // ---- iki kafes haberleşme direği ----
  for (const [i, [x, z]] of KAFES.entries()) {
    const y = Y(x, z), H = i ? 40 : 38, n = mobil ? 5 : 11, r = (t) => 2.1 - 1.65 * Math.min(1, t * 1.12), kose = (t) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * r(t), y + H * t, z + b * r(t)]), GRI = '#a8aeb1', ince = (p, q, w, d) => { const k = Math.abs(d[0]) > 0.5 ? [0, 0, w] : [w, 0, 0], yn = [p, q, q.map((v, e) => v + k[e]), p.map((v, e) => v + k[e])]; for (const s of mobil ? [1] : [1, -1]) B.duz(yn, GRI, d.map((v) => v * s)); };
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { B.boru([x + a * r(0), y - 0.3, z + b * r(0)], [x + a * r(0.893), y + H * 0.893, z + b * r(0.893)], 0.1, GRI, 3, 0.07); B.boru([x + a * r(0.893), y + H * 0.893, z + b * r(0.893)], [x + a * r(1), y + H, z + b * r(1)], 0.07, GRI, 3); }
    for (let k = 0; k < n; k++) { const A = kose(k / n), C = kose((k + 1) / n), Y4 = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]; for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; ince(A[e], C[f], 0.09, Y4[e]); if (!mobil) { ince(A[f], C[e], 0.09, Y4[e]); B.duz([A[e], A[f], A[f].map((v, j) => v + (j === 1 ? 0.09 : 0)), A[e].map((v, j) => v + (j === 1 ? 0.09 : 0))], GRI, Y4[e]); } } }
    if (!mobil) for (const [t, a] of [[0.95, 0], [0.95, 2.1], [0.95, 4.2], [0.86, 1], [0.86, 3.1]]) { const c = [x + Math.cos(a) * 0.75, y + H * t, z + Math.sin(a) * 0.75], F = B.yuz([c[0] + Math.sin(a) * 0.16, c[2] - Math.cos(a) * 0.16], [c[0] - Math.sin(a) * 0.16, c[2] + Math.cos(a) * 0.16], c[1]); B.kutu(F, 0, 0.32, -1, 1, -0.08, 0.08, '#e3e6e6', { arka: true, alt: true }); }
    const s = 2.6, F = B.yuz([x - s, z + s], [x + s, z + s], y), g = Math.min(F.yer(0), F.yer(2 * s), F.yer(0, -2 * s), F.yer(2 * s, -2 * s)); B.kutu(F, 0, 2 * s, g - 0.3, Math.max(F.yer(0), F.yer(2 * s), F.yer(0, -2 * s), F.yer(2 * s, -2 * s)) + 0.12, -2 * s, 0, '#b4b2ac', { siva: true, arka: true }); B.engel.push([x - 1.2, z, x + 1.2, z, 2.4]);
  }
}

// ================= okul ve spor salonu =================
function okulCiz(B) {
  const { mobil, Y } = B, DUVAR = '#eeece4', DAM = '#ab3a40', KAT = 3.35, G0 = okulY((OK_G[0] + OK_G[1]) / 2, OK_G[2] + 3), y = Y(...G0) + 0.95, H = 3 * KAT + 0.2, pen = ['pA', 'pB'], P = B.ac(OKUL, -0.45);
  const K = B.kutle(P, y, H, DUVAR, { subasman: '#a39f97', kot: 0 }); B.kirma(P, y + H, 3.4, 0.75, DAM, { alin: '#e9e6df' });
  const bati = (F) => F.n[0] < -0.5, dolu = (s) => s > OK_G[0] - 1.2 && s < OK_G[1] + 1.2;
  for (const F of K) { const L = es(F.L, F.L > 30 ? 11 : 5, 0.7).filter((s) => !bati(F) || !dolu(s + 0.45)); for (let k = 0; k < 3; k++) B.pencere(F, L, k * KAT + (k === 2 ? 1.25 : 1), 2.5, 1.75, pen); B.pencere(F, L, -0.72, 1.7, 0.5, ['bod', 'bod'], { denizlik: null }); if (!mobil) for (const k of [1, 2]) B.kutu(F, 0, F.L, k * KAT - 0.06, k * KAT + 0.06, 0, 0.05, '#d8d4c9', { ust: false, uc: false }); }
  // giriş çıkması: krem, kendi çatısıyla; kapı, basamak, yazı
  { const [s0, s1, o] = OK_G, Q = halka([okulY(s0, -0.5), okulY(s1, -0.5), okulY(s1, o), okulY(s0, o)]), Z = B.kutle(Q, y, H + 0.55, '#efe6d2', { subasman: '#a39f97', kot: 0 }); B.kirma(halka([okulY(s0, -7), okulY(s1, -7), okulY(s1, o), okulY(s0, o)]), y + H + 0.55, 2.5, 0.5, DAM, { alin: '#e9e6df' });
    const F = Z.find(bati), m = F.L / 2; B.resim(F, m - 2.3, m + 2.3, 0, 2.75, 0.04, 'kapi'); B.kutu(F, m - 3, m + 3, 2.95, 3.2, 0, 1.9, '#dcd8cd', { alt: true }); B.kutu(F, m - 1.7, m + 1.7, 3.4, 4.7, 0, 0.08, '#a53038'); B.resim(F, m - 1.65, m + 1.65, 3.44, 4.66, 0.09, 'yaziO'); B.pencere(F, [m - 2.7, m, m + 2.7], 2 * KAT + 0.95, 2.1, 1.7, pen); B.basamak(F, m - 3, m + 3, 2, '#b7b3aa'); B.isik(F, m, 2.93, 1, 0.5, 0.35); }
  B.bayrak(...OKUL_BAYRAK, 9);
  // ---- çadır örtülü spor salonu: beyaz zar, dört koyu kaburga (videoda) ----
  { const { L, W, h, kaburga } = SALON, n = mobil ? 8 : 16, kot = SALON_T.map((q) => Y(...q)), y0 = Math.min(...kot) - 0.3, h1 = Math.max(...kot) + h - y0, us = 0.8, kes = (k, e = 0) => { const t = Math.PI * (k / n), c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** us * (W / 2 + e), Math.abs(s) ** us * (h1 + e)]; }, nor = (k, e) => { const a = kes(Math.max(0, k - 0.5), e), b = kes(Math.min(n, k + 0.5), e), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy === 0 ? 0 : dy / l, -dx / l]; };
    const dun = (a, [b, yy]) => { const q = salonY(a, b); return [q[0], y0 + yy, q[1]]; }, dn = ([b, yy]) => [-SALON.e[1] * b, yy, SALON.e[0] * b], O = [SALON.o[0], y0 + 2, SALON.o[1]], kabuk = (a0, a1, e, renk, seritli) => { for (let k = 0; k < n; k++) { const p = kes(k, e), q = kes(k + 1, e), N = [dun(a0, p), dun(a1, p), dun(a1, q), dun(a0, q)], dis = [0, 1, 2].map((j) => (N[0][j] + N[2][j]) / 2 - (j === 1 ? O[1] : dun((a0 + a1) / 2, [0, 0])[j])), n0 = nor(k, e), n1 = nor(k + 1, e), D = [n0, n0, n1, n1].map((v) => dn([v[0], v[1]])).map((v) => (v[0] * dis[0] + v[1] * dis[1] + v[2] * dis[2] < 0 ? v.map((w) => -w) : v)), u = [[a0, 0], [a1, 0], [a1, 1], [a0, 1]].map(([a, t]) => (seritli ? [a / 16, sv('zar', 0.3 + 0.4 * t)] : DUZ_UV)); B.A.cok(N, renk, dis, u, D); } };
    kabuk(-L / 2, L / 2, 0, '#ffffff', true); for (const t of kaburga) { const a = -L / 2 + L * t; kabuk(a - 0.36, a + 0.36, 0.07, '#39445c', false); }
    for (const e of [-1, 1]) { const N = sirala(n + 1, (k) => dun((e * L) / 2, kes(k))), d = [SALON.e[0] * e, 0, SALON.e[1] * e]; B.A.cok(N, '#f4f5f4', d, N.map((_, k) => [kes(k)[0] / 16, sv('zar', 0.5)])); const a = salonY((e * L) / 2, e * 6), b = salonY((e * L) / 2, -e * 6), F = B.yuz(a, b, Math.max(Y(...a), Y(...b)) + 0.05); B.resim(F, F.L / 2 - 1.5, F.L / 2 + 1.5, 0, 2.6, 0.05, 'kapi', '#d5dadd'); for (const s of [1.2, F.L - 1.2]) B.serit(F, s - 0.55, s + 0.55, 0.4, 5.4, 0.05, 'serit', 12, '#c2cad2'); } }
  // ---- çevre duvarı ----
  for (const L of OKUL_DUVAR) for (let i = 1; i < L.length; i++) B.duvar(L[i - 1], L[i], 1.5, 0.24, '#d9d0bc', '#c5bca8');
  for (const [x, z] of [[434.5, -759], [421.6, -757.5], [474.6, -650], [471.2, -640.3]]) { const F = B.yuz([x - 0.28, z + 0.28], [x + 0.28, z + 0.28], Y(x, z)); B.kutu(F, 0, 0.56, -0.5, 2.05, -0.56, 0, '#cfc5af', { siva: true, arka: true }); }
}

// ================= dokular =================
const rast = (t) => () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
function atlasYap(mobil) { // renk ve gece ışığı aynı düzende; ışık haritası yarı boy
  const k = mobil ? 0.5 : 1, [c, g] = tuval(AB * k), [ci, e] = tuval((AB * k) / 2); g.scale(k, k); e.scale(k / 2, k / 2); const r = rast(57), dol = (q, renk, x, y, w, h) => { q.fillStyle = renk; q.fillRect(x, y, w, h); }, SICAK = 'rgba(255,216,154,0.9)', AK = 'rgba(232,240,255,0.85)';
  dol(g, '#9a9a9a', 0, 0, AB, AB); dol(e, '#000', 0, 0, AB, AB);
  const cam = (x, y, w, h, a = '#42586a', b = '#1b2833') => { const q = g.createLinearGradient(x, y, x + w * 0.3, y + h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < 2; i++) { g.fillStyle = `rgba(214,228,238,${(0.06 + r() * 0.12).toFixed(3)})`; g.beginPath(); g.ellipse(x + r() * w, y + r() * h, w * 0.35, h * 0.1, -0.3, 0, 7); g.fill(); } g.restore(); };
  { const [y, h] = SERIT.kenet; for (let i = 0; i < 16; i++) { const x = i * 64, v = 226 + ((r() * 12) | 0); dol(g, `rgb(${v},${v},${v})`, x, y, 64, h); dol(g, '#ffffff', x + 4, y, 4, h); dol(g, '#9b9b9b', x, y, 4, h); } }
  { const [y, h] = SERIT.serit; for (let i = 0; i < 8; i++) { cam(i * 128, y, 128, h, '#3a4854', '#161e26'); if (r() < 0.35) dol(g, 'rgba(228,226,218,0.45)', i * 128, y, 128, h * (0.4 + r() * 0.5)); if (r() < 0.45) dol(e, r() < 0.6 ? AK : SICAK, i * 128 + 6, y + 6, 116, h - 12); } for (const [q, rr] of [[g, '#cfd3d5'], [e, '#000']]) { for (let i = 0; i <= 8; i++) dol(q, rr, i * 128 - 4, y, 8, h); dol(q, rr, 0, y, AB, 5); dol(q, rr, 0, y + h - 6, AB, 6); dol(q, rr, 0, y + h * 0.3, AB, 4); } }
  { const [y, h] = SERIT.perde; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { cam(i * 128, y + (j * h) / 2, 128, h / 2, r() < 0.5 ? '#4fa0d2' : '#3f8cc4', '#2467a0'); if (r() < 0.6) dol(e, AK, i * 128 + 5, y + (j * h) / 2 + 5, 118, h / 2 - 10); } for (const [q, rr] of [[g, '#dfe6ea'], [e, '#000']]) { for (let i = 0; i <= 8; i++) dol(q, rr, i * 128 - 3, y, 6, h); for (const j of [0, 0.5, 1]) dol(q, rr, 0, y + j * h - 4, AB, 8); } }
  { const [y, h] = SERIT.zar; dol(g, '#f6f8f8', 0, y, AB, h); for (let i = 0; i < 8; i++) { dol(g, 'rgba(150,164,172,0.45)', i * 128, y, 3, h); dol(g, 'rgba(188,198,204,0.25)', i * 128 + 3, y, 34, h); } }
  const dograma = (ad, n, isik, { ust = 0.3, cer = '#f3f4f2', kal = 7, tul = 0.45 } = {}) => { const [x, y, w, h] = HUCRE[ad]; cam(x, y, w, h); for (let i = 0; i < n; i++) if (r() < tul) dol(g, 'rgba(234,230,220,0.55)', x + (i * w) / n, y, w / n, h * (0.45 + r() * 0.5)); dol(g, 'rgba(0,0,0,0.3)', x, y, w, 7); if (isik) dol(e, isik, x, y, w, h); for (const [q, rr] of [[g, cer], [e, '#000']]) { q.strokeStyle = rr; q.lineWidth = kal; q.strokeRect(x + kal / 2, y + kal / 2, w - kal, h - kal); for (let i = 1; i < n; i++) dol(q, rr, x + (i * w) / n - kal / 2, y, kal, h); if (ust) dol(q, rr, x, y + h * ust - 2.5, w, 5); } };
  dograma('pA', 3, SICAK); dograma('pB', 3, null); dograma('tA', 2, SICAK); dograma('tB', 1, null, { ust: 0 }); dograma('bod', 3, null, { ust: 0, cer: '#d9dad6', tul: 0 });
  { const [x, y, w, h] = HUCRE.kapi; cam(x, y, w, h, '#4b5c69', '#20272d'); dol(e, 'rgba(255,232,196,0.8)', x, y, w, h); for (const [q, rr] of [[g, '#4a4f54'], [e, '#000']]) { for (const t of [0, 0.25, 0.5, 0.75, 1]) dol(q, rr, x + t * w - 4, y, 8, h); dol(q, rr, x, y, w, 8); dol(q, rr, x, y + h * 0.26, w, 6); dol(q, rr, x, y + h - 8, w, 8); } for (const t of [0.46, 0.52]) dol(g, '#d4d8da', x + t * w, y + h * 0.5, 5, h * 0.22); }
  { const [x, y, w, h] = HUCRE.vitrin; cam(x, y, w, h, '#5d6e78', '#262f36'); dol(e, 'rgba(255,244,220,0.9)', x, y, w, h); for (let j = 0; j < 3; j++) for (let i = 0; i < 26; i++) { const a = x + 10 + i * 14; if (a > x + w * 0.42 && a < x + w * 0.6) continue; dol(g, ['#b8a070', '#8c9aa4', '#a8877a', '#7f9384', '#c9c3b4'][(r() * 5) | 0], a, y + 52 + j * 34, 10, 18 + r() * 8); } for (const [q, rr] of [[g, '#e6e8e8'], [e, '#000']]) { for (const t of [0, 0.21, 0.42, 0.51, 0.6, 0.8, 1]) dol(q, rr, x + t * w - 3, y, 6, h); dol(q, rr, x, y, w, 7); dol(q, rr, x, y + 34, w, 5); dol(q, rr, x, y + h - 9, w, 9); } }
  { const [x, y, w, h] = HUCRE.pompa; dol(g, '#e4e7e7', x, y, w, h); dol(g, '#7f9aa0', x, y, w, 26); dol(g, '#20282c', x + 18, y + 36, w - 36, 44); dol(e, 'rgba(190,235,215,0.9)', x + 24, y + 42, w - 48, 32); for (let i = 0; i < 2; i++) dol(g, '#9fd0bd', x + 26, y + 43 + i * 17, w - 52, 11); for (const s of [-1, 1]) { const a = x + w / 2 + s * 40; dol(g, '#2b3033', a - 8, y + 92, 16, 34); g.strokeStyle = '#24282b'; g.lineWidth = 5; g.beginPath(); g.moveTo(a, y + 122); g.bezierCurveTo(a - s * 4, y + 176, a - s * 30, y + 176, a - s * 26, y + 100); g.stroke(); } dol(g, '#b9bebe', x, y + h - 14, w, 14); }
  { const [x, y, w, h] = HUCRE.panel; dol(g, '#c5cacc', x, y, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const a = x + 3 + i * 31.5, b = y + 3 + j * 62; dol(g, '#1d2a3f', a, b, 28, 58); g.strokeStyle = 'rgba(140,160,190,0.35)'; g.lineWidth = 1; for (let k2 = 1; k2 < 4; k2++) { g.beginPath(); g.moveTo(a + k2 * 7, b); g.lineTo(a + k2 * 7, b + 58); g.stroke(); } } }
  { const [x, y, w, h] = HUCRE.cit; dol(g, '#3f5a2c', x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = v < 0.35 ? 'rgba(28,44,20,0.55)' : v < 0.8 ? 'rgba(96,128,58,0.55)' : 'rgba(146,162,84,0.5)'; g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 1.5 + r() * 3, 1 + r() * 2, r() * 3, 0, 7); g.fill(); } g.restore(); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0.55, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(14,18,8,0.6)'); g.fillStyle = q; g.fillRect(x, y, w, h); }
  { const [x, y, w, h] = HUCRE.bayrakD; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w, y); g.rotate(Math.PI / 2); bayrakCiz(g, 0, 0, w); g.restore(); } { const [x, y, w, h] = HUCRE.bayrak; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); bayrakCiz(g, x, y, h); g.restore(); }
  const yaz = (ad, metin, zemin, renk, px, isik) => { const [x, y, w, h] = HUCRE[ad]; dol(g, zemin, x, y, w, h); for (const [q, rr] of [[g, renk], [e, isik]]) { q.font = `800 ${px}px "Barlow SC", Arial, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; if ('letterSpacing' in q) q.letterSpacing = '6px'; q.fillStyle = rr; q.fillText(metin, x + w / 2 + 3, y + h / 2 + 4, w - 24); } };
  yaz('yaziH', 'HASTANE', '#f2f2ef', '#c4242b', 92, 'rgba(255,70,64,0.95)'); yaz('yaziA', 'ACİL', '#b3262b', '#ffffff', 78, 'rgba(255,255,255,0.9)'); yaz('yaziO', 'OKUL', '#a53038', '#f7f4ec', 74, 'rgba(255,240,214,0.5)');
  { const [x, y, w, h] = HUCRE.duz; dol(g, '#ffffff', x - 4, y - 4, w + 8, h + 8); } { const [x, y, w, h] = HUCRE.lamba; for (const q of [g, e]) dol(q, '#fff4dc', x - 4, y - 4, w + 8, h + 8); }
  return [c, ci].map((q) => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = mobil ? 2 : 8; return t; });
}
let ortak = null; // iki grup aynı iki malzemeyi kullanır
function malzemeler(mobil) {
  if (ortak?.mobil === mobil) return ortak; const mal = (o) => AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, ...o }), var_ = typeof document !== 'undefined', [renk, isik] = var_ ? atlasYap(mobil) : [null, null];
  const siva = mal({ vertexColors: true, map: var_ ? puruzDoku() : null }), atlas = mal({ vertexColors: true, map: renk, emissive: '#ffffff', emissiveMap: isik, emissiveIntensity: 0 }); atlas.roughness = 0.62; for (const m of [siva, atlas]) m.userData.outlineParameters = { visible: false }; return (ortak = { mobil, siva, atlas, gece: {} });
}

// ================= kurulum =================
const BOLUM = { hastane: [['', [-345, -675], hastaneCiz]], karsi: [['_istasyon', [200, -555], istasyonlar], ['_okul', [440, -675], okulCiz]] }; // karşı yakada iki parça: ayrı ayrı elenir
function kamuKur(ad, zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(), M = malzemeler(mobil), Yy = (x, z) => zemin.y(x, z), engel = [], yuru = [], basamak = [], lambalar = []; grup.name = 'taslicay_' + ad; let ucgen = 0;
  for (const [ek, [ox, oz], ciz] of BOLUM[ad]) {
    const B = kurucu(mobil, Yy), K = [ox, Yy(ox, oz), oz]; ciz(B); engel.push(...B.engel); yuru.push(...B.yuru); basamak.push(...B.basamaklar); lambalar.push(...B.lamba);
    for (const [A, m, k] of [[B.T, M.siva, 'siva'], [B.A, M.atlas, 'atlas']]) { const o = new THREE.Mesh(A.geo(K), m); o.name = `taslicay_${ad}${ek}_${k}`; o.position.set(...K); o.castShadow = !mobil; o.receiveShadow = true; grup.add(o); ucgen += A.i.length / 3; }
  }
  grup.userData.lambalar = lambalar; grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  // ---- yürünen yüzey ve çarpışma ----
  const kutu = [Infinity, Infinity, -Infinity, -Infinity]; for (const [a, b, c, d] of [...KUTU[ad], ...engel.map(([a, b, c, d]) => [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)])]) { kutu[0] = Math.min(kutu[0], a - 4); kutu[1] = Math.min(kutu[1], b - 4); kutu[2] = Math.max(kutu[2], c + 4); kutu[3] = Math.max(kutu[3], d + 4); }
  const H = 8, kova = new Map(); engel.forEach(([a, b, c, d, r], i) => { for (let p = Math.floor((Math.min(a, c) - r - 0.2) / H); p <= Math.floor((Math.max(a, c) + r + 0.2) / H); p++) for (let q = Math.floor((Math.min(b, d) - r - 0.2) / H); q <= Math.floor((Math.max(b, d) + r + 0.2) / H); q++) { const k = p * 65536 + q; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(i); } });
  const icte = (x, z) => x > kutu[0] && x < kutu[2] && z > kutu[1] && z < kutu[3], yuruY = (x, z) => { let en = null; for (const f of yuru) { const y = f(x, z); if (y !== null && (en === null || y > en)) en = y; } return en; }, eskiY = zemin.yuzeyY, eskiE = zemin.engelMi;
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k); if (!icte(x, z)) return e; const y = yuruY(x, z); return y === null ? e : Math.max(e, y); };
  zemin.engelMi = (x, z, ...k) => { if (icte(x, z)) for (const i of kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []) { const [a, b, c, d, r] = engel[i], dx = c - a, dz = d - b, t = kis(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  cizilendeYuru(zemin, grup, basamak); const geceAyarla = (g = 0) => { M.atlas.emissiveIntensity = Math.round(g * 20) / 22; }; geceAyarla(0); return { grup, geceAyarla, engel, yuruY, sayi: { cizim: grup.children.length, ucgen, lamba: lambalar.length } };
}

const kayit = (ad, yer) => ({ yer, veri: (sehir) => kamuVeri(ad, sehir), bos: (x, z) => alanda(ad, x, z), kur: (zemin, o) => kamuKur(ad, zemin, o) });
export const TASLICAY_KAMU = { hastane: kayit('hastane', [{ x: -345, z: -675, r: 75 }]), karsi: kayit('karsi', [{ x: 200, z: -555, r: 60 }, { x: 440, z: -675, r: 80 }]) };
export const taslicayHastaneKur = TASLICAY_KAMU.hastane.kur, taslicayKarsiKur = TASLICAY_KAMU.karsi.kur; // stüdyo için adlar
export const TASLICAY_KAMU_OLCU = { SINIR, AVLU, TABAN, ACIK, ARAC, OKUL_DUVAR, SALON_T, MEYDAN: MEYDAN.map((q) => dik(...q)), CIT };
