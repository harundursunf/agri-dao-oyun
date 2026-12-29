// Mahallelerin sokak boyundaki bahçe duvarları (veri/mahalle/*.json "duvarlar"): yeri uydudan ölçülmüş çizgiler (araclar/mahalle-duvar-olc.py).
// Briket, sıva ya da badana duvar, üstünde harpuşta; aralıklarla sac bahçe kapısı. Araç ve yaya duvarı geçemez (zemin.engelMi).
// Ağ KARO metrelik karolara bölünür ve yalnız kameranın yakınında üretilir, uzaklaşınca silinir: 14 mahallenin duvarı tek ağken her karede
// ~380 bin üçgen çiziliyor, bellekte 37 MB duruyordu. Açılışta yalnız hangi çizginin hangi karoya değdiği bulunur;
// kesme, bahçe kapısı ve engel, karo ilk üretilirken ya da orada ilk engelMi sorulunca hesaplanır (açılış uzamasın). Sonuç hangi karoya önce bakıldığına bağlı değildir.
// Evin cephesine yapışık (1,6 m'den yakın ve koşut) giden parça çizilmez, engel de olmaz; kesilen uç evin köşesine bir dönüşle bağlanır. { p, tur } kaydı (mezarlık) kesilmez.
import * as THREE from './lib/three.module.js';
const TUR = [ // [duvar, harpuşta, yükseklik, payı, doku şeridi]; renkler gri-bej
  ['#a7a197', '#bdb7ab', 1.75, 0.46, 0], ['#c2baac', '#b1aa9c', 1.7, 0.57, 0], ['#bdb4a5', '#aca596', 1.7, 0.72, 1], ['#d2cdc2', '#aaa498', 1.8, 0.82, 2], ['#aba79e', '#98948b', 1.65, 0.91, 1], ['#ab9f8d', '#978d7e', 1.55, 1, 2]];
const BOYALI = ['#46695a', '#4a6079', '#7a4038', '#6d7073', '#6b5747', '#3f4a45', '#5d7280'], KAPI_EN = 3.1, KAPI_BOY = 2.05;
const KAPI = [[0.3, 0, BOYALI], [0.54, 3, BOYALI], [0.72, 1, ['#8d9090', '#7c858a', '#6f7f78', '#8a7f74']], [0.88, 4, ['#3f4246', '#4b5a52', '#5a463c', '#6d7073']], [1, 2, ['#8a7a66', '#76654f', '#94897a']]]; // [payı, tür, renkler]: 0 düz sac, 1 oluklu sac, 2 ahşap, 3 göbekli sac, 4 çubuklu
const YAKIN = 1.6, ARTIK = 1.2, TARA = 2, ALCAK = 0.7, ALCAK_BOY = 1.4; // cepheye bundan yakın ve koşut duvar kesilir · bundan kısa artık atılır · tarama aralığı (m) · cephenin ortasına dik dayanan duvarın son 1,4 m'si alçak: pencereyi kesmesin
const KARO = 256, SAYI = 12; // karo boyu (m); parça başına sayı: tür (0 duvar, 1 kapı), ax, az, bx, bz, e0 (kapıda yanındaki duvarın renk sırası), yükseklik, doku şeridi ya da kapı türü, uçlar, renk sırası, renk çarpanı, kalınlık
const hash = (x, z, t) => { const s = Math.sin(x * 12.9898 + z * 78.233 + t * 37.719) * 43758.5453; return s - Math.floor(s); };

// Tek doku (kodla), renk köşe renginden gelir: yatayda 3,2 m yinelenir, düşeyde şeritler (alttan üste, 1024 satır): briket · sıva · badana · kapı kanatları (yan yana dört resim) · harpuşta.
// Duvar şeridi duvarın tamamıdır: altı 35 cm toprağın altında, üstü harpuştanın dibi. Böylece dipteki toprak kiri ve harpuşta gölgesi her boyda yerine oturur.
const SERIT = [[0, 288], [288, 576], [576, 800], [800, 992], [992, 1024]].map(([a, b]) => [(a + 2) / 1024, (b - 2) / 1024]), GOMULU = 0.35;
const kis = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), gecis = (a, b, v) => { const q = kis((v - a) / (b - a)); return q * q * (3 - 2 * q); }, cizgi = (v, m, w) => Math.abs(v - m) < w, UST = 1.75;
// Hız: satır satır, küçük işlevlerle (tek büyük piksel döngüsü ilk açılışta 250 ms tutuyordu). Gürültü yatayda bütün genişlikte p adım (yinelenir); satırın kafes değerleri bir kez karışır.
function gurSatir(o, T, p, y, en) { const j = Math.floor(y), v = y - j, b = v * v * (3 - 2 * v), j0 = (j & 63) * 64, j1 = ((j + 1) & 63) * 64, w = en / p; let n = 0, k = 0, c = 0, d = T[j0] + (T[j1] - T[j0]) * b; const ilk = d;
  for (; k < p; k++) { c = d; d = k + 1 < p ? T[j0 + k + 1] + (T[j1 + k + 1] - T[j0 + k + 1]) * b : ilk; const son = Math.ceil((k + 1) * w - 0.5); for (; n < son; n++) { const u = (n + 0.5) / w - k; o[n] = c + (d - c) * u * u * (3 - 2 * u); } } return o; }
function briketSatir(o, T, y, en, kum) { const s = Math.floor((y + GOMULU) / 0.19), fy = y + GOMULU - s * 0.19, bd = Math.min(fy, 0.19 - fy), w = en / 8, kay = (s & 1) * 0.5, T0 = (s & 63) * 64 + 9; for (let i = 0; i < en; i++) { const q = (i + 0.5) / w + kay, f = Math.floor(q), fx = (q - f) * 0.4; o[i] = fx < 0.0075 || fx > 0.3925 || bd < 0.0075 ? 0.68 + kum[i] * 0.12 : 0.85 + T[T0 + (f & 7)] * 0.13; } return o; }
function duvarSatir(V, o, no, y, en, j, T, G) { const { iri, orta, kum, akma, cat, bri } = G, esik = (no === 1 ? 0.71 : 0.68) + 0.1 * kis(y / 0.7), eA = 0.16 * Math.exp(-(UST - y) / 0.6), golge = 1 - 0.5 * Math.exp(-(UST - y) / 0.05), dip = 0.62 - y > 0;
  for (let i = 0; i < en; i++, o += 4) { const m = orta[i], q = kum[i]; let r, g, b;
    if (!no) r = g = b = bri[i] + (m - 0.5) * 0.08 + (q - 0.5) * 0.08;
    else { const f = iri[i] * 0.5 + m * 0.38 + q * 0.12; r = g = b = 0.93 + (iri[i] - 0.5) * 0.1 + (m - 0.5) * 0.08 + (q - 0.5) * 0.05; // esik: dökülen yer, dipte sık
      if (f > esik) { if (no === 1) { r = bri[i] * 0.86; g = r * 0.985; b = r * 0.96; } else { r = 0.85 + (q - 0.5) * 0.12; g = r * 0.97; b = r * 0.93; } } // sıva briketi, badana alttaki sıvayı gösterir
      else if (f > esik - 0.016) { const c = no === 1 ? 0.82 : 0.9; r *= c; g *= c; b *= c; } // dökülenin kenarı
      else if (iri[i] > 0.52 && Math.abs(cat[i] + (m - 0.5) * 0.3 + (q - 0.5) * 0.1 - 0.5) < 0.007) { r *= 0.84; g *= 0.84; b *= 0.84; } } // kılcal çatlak
    const kr = dip ? kis((0.26 + m * 0.36 - y) / 0.46) : 0, kir = kr > 0 ? 0.55 * kr * Math.sqrt(kr) : 0, k = (1 - eA * gecis(0.5, 0.95, akma[i] * 0.7 + q * 0.3)) * golge * (1 + (T[(i * 7 + j * 13) & 4095] - 0.5) * 0.05) * 255; // yağmur izi, harpuşta gölgesi, dipte toprak
    V[o] = r * k * (1 - kir * 0.36); V[o + 1] = g * k * (1 - kir * 0.45); V[o + 2] = b * k * (1 - kir * 0.56); V[o + 3] = 255; } }
function kapiSatir(V, o, y, en, j, T, G) { const { orta, kum, akma, tahta } = G; // dört kanat yan yana: u 0 menteşe, 1,55 kilit yanı
  for (let i = 0; i < en; i++, o += 4) { const x = ((i + 0.5) / en) * 4, t = Math.floor(x), u = (x - t) * 1.55, kenar = Math.min(u, 1.55 - u, KAPI_BOY - y); let c;
    if (t === 1) c = 0.74 + 0.24 * Math.abs(((u / 0.11) % 1) * 2 - 1); // oluklu sac
    else if (t === 2) { const m = u / 0.129, s = Math.floor(m); c = m - s < 0.09 ? 0.45 : 0.82 + T[s * 64 + 7] * 0.13 + (tahta[i] - 0.5) * 0.16; if (cizgi(y, 0.45, 0.06) || cizgi(y, 1.6, 0.06)) c = 0.9; else if (cizgi(y, 0.375, 0.018) || cizgi(y, 1.525, 0.018)) c *= 0.7; } // tahta, iki kuşak
    else { c = 0.92 + (orta[i] - 0.5) * 0.08; if (t === 0) { if (cizgi(y, 1, 0.035)) c = 1; else if (cizgi(y, 0.955, 0.012)) c = 0.66; } else { const a = Math.abs(u - 0.775) - 0.46, b1 = Math.max(a, Math.abs(y - 0.55) - 0.3), b2 = Math.max(a, Math.abs(y - 1.5) - 0.3); if (Math.abs(b1) < 0.02) c = b1 < 0 ? 1 : 0.68; else if (Math.abs(b2) < 0.02) c = b2 < 0 ? 1 : 0.68; } } // düz: orta kuşak · göbekli: iki çıkma
    if (t !== 2) { if (kenar < 0.045) c = 1; else if (kenar < 0.062) c = 0.62; } if (Math.min(u, 1.55 - u) < 0.012) c = 0.35; // çerçeve, kanat arası
    if (u > 1.4 && u < 1.46 && cizgi(y, 1.08, 0.075)) c = 0.32; // kol
    const pr = kis((0.05 + orta[i] * 0.3 + kum[i] * 0.1 - y) / 0.4), pas = pr * pr * (t === 2 ? 0.6 : 0.85), k = c * (1 - 0.1 * gecis(0.5, 0.95, akma[i])) * (1 + (T[(i * 7 + j * 13) & 4095] - 0.5) * 0.04) * 255; V[o] = k * (1 - pas * 0.24); V[o + 1] = k * (1 - pas * 0.36); V[o + 2] = k * (1 - pas * 0.45); V[o + 3] = 255; } }
export function duvarDokusu(mobil = false) { // { veri, en, boy } RGBA; ilk satır v = 0
  const en = mobil ? 256 : 512, boy = en * 2, veri = new Uint8ClampedArray(en * boy * 4), T = new Float32Array(4096); for (let i = 0; i < 4096; i++) T[i] = hash(i & 63, i >> 6, 5);
  const G = {}; for (const ad of ['iri', 'orta', 'kum', 'akma', 'cat', 'bri', 'tahta']) G[ad] = new Float32Array(en);
  for (let j = 0; j < boy; j++) {
    const satir = ((j + 0.5) / boy) * 1024, no = satir < 288 ? 0 : satir < 576 ? 1 : satir < 800 ? 2 : satir < 992 ? 3 : 4, o = j * en * 4;
    if (no === 4) { gurSatir(G.orta, T, 16, (satir - 992) * 0.12, en); gurSatir(G.kum, T, 64, (satir - 992) * 0.4, en); for (let i = 0; i < en; i++) { let c = 0.9 + (G.orta[i] - 0.5) * 0.18 + (G.kum[i] - 0.5) * 0.12 + (T[(i * 7 + j * 13) & 4095] - 0.5) * 0.05; if ((((i + 0.5) / en) * 3.2 + 0.6) % 1.6 < 0.012) c *= 0.62; veri[o + i * 4] = c * 255; veri[o + i * 4 + 1] = c * 253.7; veri[o + i * 4 + 2] = c * 248.6; veri[o + i * 4 + 3] = 255; } continue; } // harpuşta: 1,6 m'de bir ek
    const y = no < 2 ? ((satir - no * 288) / 288) * (UST + GOMULU) - GOMULU : no === 2 ? ((satir - 576) / 224) * (UST + GOMULU) - GOMULU : ((satir - 800) / 192) * (KAPI_BOY + GOMULU) - GOMULU; // yerden yükseklik (m)
    gurSatir(G.orta, T, 16, y * 5 + no * 11, en); gurSatir(G.kum, T, 64, y * 20 + 5, en); gurSatir(G.akma, T, 32, y * 0.7 + no * 5, en); if (no === 3) { gurSatir(G.tahta, T, 64, y * 2.2, en); kapiSatir(veri, o, y, en, j, T, G); continue; }
    if (no) { gurSatir(G.iri, T, 4, y * 1.4 + no * 17, en); gurSatir(G.cat, T, 6, y * 1.7 + 30 + no * 7, en); } if (no < 2) briketSatir(G.bri, T, y, en, G.kum); duvarSatir(veri, o, no, y, en, j, T, G);
  }
  return { veri: new Uint8Array(veri.buffer), en, boy };
}
function doku(mobil) {
  const { veri, en, boy } = duvarDokusu(mobil), t = new THREE.DataTexture(veri, en, boy, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = mobil ? 2 : 4; t.needsUpdate = true; return t;
}

// Çizginin kesilecek yerleri [{ a, b, ya, yb }] (a, b: çizgi boyunca metre; ya, yb: o uçta evin yönü, uzaklığı ve cephedeki noktası [±1, m, x, z], dönüş duvarı için; yoksa null).
// Bina tabanı burada yok: duvara dik iki yana 1,6 m'den bakılır, binaya düşüyorsa uzaklık ölçülür. Uzaklık çizgi boyunca yavaş değişiyorsa duvar cepheye koşuttur;
// cepheye dik gelip biten duvar bu yoklamaya takılmaz. kapiAl(x, z): yakındaki kapılar (varsa).
function kesimler(p, ic, kapiAl) {
  const K = [];
  const derin = (x, z, nx, nz) => { if (!ic(x + nx * YAKIN, z + nz * YAKIN)) return -1; let a = 0, b = YAKIN; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (ic(x + nx * m, z + nz * m)) b = m; else a = m; } return b; };
  const yapisik = (x, z, tx, tz) => { let sonuc = null; for (const o of [1, -1]) { const nx = -tz * o, nz = tx * o; if (!ic(x + nx * YAKIN, z + nz * YAKIN)) continue; if (ic(x, z)) return [0, 0, x, z];
    const d = derin(x, z, nx, nz); if (sonuc && sonuc[1] <= d) continue; for (let g = 0.3; g > -0.4; g -= 0.6) { const X = x + tx * g, Z = z + tz * g, ust = Math.min(YAKIN, d + 0.15), alt = d - 0.175; if (ic(X + nx * ust, Z + nz * ust) && (alt < 0.01 || !ic(X + nx * alt, Z + nz * alt)) && (ust === YAKIN || ic(X + nx * YAKIN, Z + nz * YAKIN))) { sonuc = [o, d, x + nx * d, z + nz * d]; break; } } } return sonuc; }; // komşu noktada uzaklık 15 cm'den az değişmişse koşut (0,3 m'de 0,15: 27 derece)
  for (let i = 2, s0 = 0; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], L = Math.hypot(p[i] - ax, p[i + 1] - az); if (L < 0.05) { s0 += L; continue; } const tx = (p[i] - ax) / L, tz = (p[i + 1] - az) / L, n = Math.max(1, Math.ceil(L / TARA)), bak = (s) => yapisik(ax + tx * s, az + tz * s, tx, tz);
    let os = 0, ov = null, acik = null; for (let k = 0; k <= n; k++) { const s = (L * k) / n, v = bak(s);
      if (!!v !== !!ov) { let a = os, b = s, w = v ?? ov; if (k) for (let q = 0; q < 5; q++) { const m = (a + b) / 2, y = bak(m); if (y) w = y; if (!!y === !!v) b = m; else a = m; } if (v) acik = { a: k ? b : 0, ya: k ? w : null }; else { K.push({ a: s0 + acik.a, b: s0 + a, ya: acik.ya, yb: w }); acik = null; } } os = s; ov = v; }
    if (acik) K.push({ a: s0 + acik.a, b: s0 + L, ya: acik.ya, yb: null });
    if (kapiAl) for (const c of kapiAl(ax, az, p[i], p[i + 1])) { // kapının önündeki en × 1,6 m'lik yer
      const w = Math.max(0.8, c.en / 2) + 0.1, yan = (ax - c.x) * c.nz - (az - c.z) * c.nx, dy = tx * c.nz - tz * c.nx, on = (ax - c.x) * c.nx + (az - c.z) * c.nz, dn = tx * c.nx + tz * c.nz; let a = 0, b = L;
      for (const [q, d, e0, e1] of [[yan, dy, -w, w], [on, dn, -0.15, YAKIN + 0.1]]) if (Math.abs(d) < 1e-6) { if (q < e0 || q > e1) b = -1; } else { const u = (e0 - q) / d, v = (e1 - q) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
      if (b - a > 0.02) K.push({ a: s0 + a, b: s0 + b, ya: null, yb: null, kapi: 1 }); }
    s0 += L; }
  K.sort((u, v) => u.a - v.a); const R = []; for (const k of K) { const o = R.at(-1); if (o && (k.a - o.b < ARTIK || (o.yb && k.ya && Math.hypot(o.yb[2] - k.ya[2], o.yb[3] - k.ya[3]) < ARTIK))) { // artık kısa ya da evin aynı köşesini dolanıyor
      if (k.b > o.b) { o.b = k.b; o.yb = k.yb; } o.kapi ||= k.kapi; } else R.push({ ...k }); }
  return R.filter((k) => k.kapi || k.b - k.a > 0.35);
}

// duvarlar: [[x, z, x, z, …] ya da { p: [x, z, …], tur: [duvar, harpuşta, yükseklik], serit } (kapısız, tek tür: mezarlık, düz cadde duvarı; serit 0 briket, 1 sıva, 2 badana), …].
// kapilar (isteğe bağlı): { tanimlar, bul(tanım) → kapılar } (bul: bina.js binaKapilari; yalnız duvarın yanındaki binalara sorulur) ya da hazır kapı dizisi; verilirse kapının önüne dik gelen duvar da kesilir, bahçe kapısı evin kapısının karşısına konur.
// Döner: { ag, engelMi(x, z), sayi, hepsi() } ya da null; sayi ve hepsi bütün karoları hesaplatır (deneme betikleri için)
export function bahceDuvarKur(duvarlar, zemin, { mobil = false, malzemeYap, binaIcinde = () => false, kapilar = null } = {}) {
  if (!duvarlar?.length || typeof document === 'undefined') return null;
  let P = [], N = [], C = [], U = [], I = []; const kova = new Map(), H = 8, ADIM = mobil ? 14 : 8; let kapi = 0, boy = 0, ucgen = 0, kesilen = 0, donus = 0;
  const SG = [], karolar = new Map(), yolda = zemin.yolUstunde, anahtar = (i, j) => i * 65536 + j, RENK = [], renkNo = new Map(); // SG: engel parçaları (ax, az, bx, bz); kovalar yalnız sıra numarası tutar
  const renkAl = (a, b) => { const k = a + b; let n = renkNo.get(k); if (n === undefined) { renkNo.set(k, (n = RENK.length)); RENK.push([new THREE.Color(a), new THREE.Color(b)]); } return n; };
  const ekle = (...q) => { const k = anahtar(Math.floor((q[1] + q[3]) / 2 / KARO), Math.floor((q[2] + q[4]) / 2 / KARO)); let l = karolar.get(k); if (!l) karolar.set(k, (l = [])); l.push(...q); ucgen += 6 + ((q[8] & 1) + (q[8] >> 1)) * 2; };
  const dort = (a, b, c, d, n, r, uv) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { N.push(...n); C.push(r.r, r.g, r.b); } U.push(...uv); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // levha: iki düşey yüz, alt..ust yerden; ya/yb uçlarda ayrı (yokuşta eğimli) · tepe: üstü
  const levha = (ax, az, bx, bz, k, ya, yb, alt, ust, r, u0, u1, v0, v1) => {
    const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L, X = nx * k, Z = nz * k, uv = [u0, v0, u1, v0, u1, v1, u0, v1];
    dort([ax + X, ya + alt, az + Z], [bx + X, yb + alt, bz + Z], [bx + X, yb + ust, bz + Z], [ax + X, ya + ust, az + Z], [nx, 0, nz], r, uv);
    dort([bx - X, yb + alt, bz - Z], [ax - X, ya + alt, az - Z], [ax - X, ya + ust, az - Z], [bx - X, yb + ust, bz - Z], [-nx, 0, -nz], r, [u1, v0, u0, v0, u0, v1, u1, v1]);
  };
  const tepe = (ax, az, bx, bz, e, ya, yb, ust, r, u0, u1) => { const L = Math.hypot(bx - ax, bz - az) || 1, X = (-(bz - az) / L) * e, Z = ((bx - ax) / L) * e, [a, b] = SERIT[4]; dort([ax + X, ya + ust, az + Z], [bx + X, yb + ust, bz + Z], [bx - X, yb + ust, bz - Z], [ax - X, ya + ust, az - Z], [0, 1, 0], r, [u0, a, u1, a, u1, b, u0, b]); };
  const uc = (x, z, tx, tz, k, y, h, r, [a, b]) => dort([x + tz * k, y - GOMULU, z - tx * k], [x - tz * k, y - GOMULU, z + tx * k], [x - tz * k, y + h, z + tx * k], [x + tz * k, y + h, z - tx * k], [-tx, 0, -tz], r, [0, a, (k * 2) / 3.2, a, (k * 2) / 3.2, b, 0, b]);
  const engel = (ax, az, bx, bz) => { const no = SG.length / 4; SG.push(Math.fround(ax), Math.fround(az), Math.fround(bx), Math.fround(bz)); for (let i = Math.floor((Math.min(ax, bx) - 0.5) / H); i <= Math.floor((Math.max(ax, bx) + 0.5) / H); i++) for (let j = Math.floor((Math.min(az, bz) - 0.5) / H); j <= Math.floor((Math.max(az, bz) + 0.5) / H); j++) { const a = anahtar(i, j), l = kova.get(a); if (l === undefined) kova.set(a, no); else if (typeof l === 'number') kova.set(a, [l, no]); else l.push(no); } };
  // kapılar 16 m'lik kovalarda; bina tanımları 64 m'lik kovalarda bekler, kapısı yanındaki duvar işlenirken sorulur
  const kapiKova = new Map(), bekleyen = new Map(), kapiKoy = (c) => { const r = 7 + c.en / 2; for (let i = Math.floor((c.x - r) / 16); i <= Math.floor((c.x + r) / 16); i++) for (let j = Math.floor((c.z - r) / 16); j <= Math.floor((c.z + r) / 16); j++) { const a = anahtar(i, j), l = kapiKova.get(a); if (l) l.push(c); else kapiKova.set(a, [c]); } };
  if (Array.isArray(kapilar)) kapilar.forEach(kapiKoy); else if (kapilar) for (const T of kapilar.tanimlar) { const p = T.taban; if (!p || p.length < 6) continue; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } const o = { T };
    for (let i = Math.floor((x0 - 8) / 64); i <= Math.floor((x1 + 8) / 64); i++) for (let j = Math.floor((z0 - 8) / 64); j <= Math.floor((z1 + 8) / 64); j++) { const a = anahtar(i, j), l = bekleyen.get(a); if (l) l.push(o); else bekleyen.set(a, [o]); } }
  const kapiAl = kapilar ? (ax, az, bx, bz) => { const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz), l = new Set();
    if (bekleyen.size) for (let i = Math.floor(x0 / 64); i <= Math.floor(x1 / 64); i++) for (let j = Math.floor(z0 / 64); j <= Math.floor(z1 / 64); j++) { const a = anahtar(i, j), b = bekleyen.get(a); if (!b) continue; bekleyen.delete(a); for (const o of b) if (o.T) { for (const c of kapilar.bul(o.T)) kapiKoy(c); o.T = null; } }
    for (let i = Math.floor(x0 / 16); i <= Math.floor(x1 / 16); i++) for (let j = Math.floor(z0 / 16); j <= Math.floor(z1 / 16); j++) for (const c of kapiKova.get(anahtar(i, j)) ?? []) l.add(c); return l; } : null;
  const isle = (q) => { const p = q.p ?? q, ozel = q.p ? q.tur : null, ozelSerit = q.serit ?? 0, KAL = ozel ? 0.32 : 0.2;
    const S = [0]; for (let i = 2; i < p.length; i += 2) S.push(S.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); const top = S.at(-1), yer = (s) => { let k = 1; while (k < S.length - 1 && S[k] < s) k++; const t = (s - S[k - 1]) / (S[k] - S[k - 1] || 1); return [p[k * 2 - 2] + (p[k * 2] - p[k * 2 - 2]) * t, p[k * 2 - 1] + (p[k * 2 + 1] - p[k * 2 - 1]) * t]; };
    const K = ozel ? [] : kesimler(p, binaIcinde, kapiAl), kal = []; let bas = 0, ucB = null; // kalan parçalar: [a, b, a ucundaki ev, b ucundaki ev]
    for (const k of K) { if (k.a - bas >= ARTIK) kal.push([bas, k.a, ucB, k.ya]); bas = k.b; ucB = k.yb; } if (!K.length || top - bas >= ARTIK) kal.push([bas, top, ucB, null]);
    // kapılar: ~28 m'de bir; kesilen yere düşen kapı en yakın kalan parçaya kayar. Kapısı bilinen evde bahçe kapısı evinkinin karşısında
    const aday = []; if (kapiAl && top > 6 && !ozel) for (let k = 1; k < S.length; k++) { const ax = p[k * 2 - 2], az = p[k * 2 - 1], L = S[k] - S[k - 1] || 1, tx = (p[k * 2] - ax) / L, tz = (p[k * 2 + 1] - az) / L; for (const c of kapiAl(ax, az, p[k * 2], p[k * 2 + 1])) { const dn = tx * c.nx + tz * c.nz, dy = tx * c.nz - tz * c.nx; if (Math.abs(dn) > 0.5) continue; const s = -((ax - c.x) * c.nz - (az - c.z) * c.nx) / dy, o = (ax + tx * s - c.x) * c.nx + (az + tz * s - c.z) * c.nz; if (s > 0 && s < L && o > YAKIN && o < 6) aday.push(S[k - 1] + s - KAPI_EN / 2); } }
    aday.sort((a, b) => a - b); const istek = aday.length; if (top > 9 && !ozel) for (let s = 4 + hash(p[0], p[1], 2) * Math.min(14, top - 9); s < top - KAPI_EN - 1.5; s += 20 + hash(p[0] + s, p[1], 4) * 18) aday.push(s);
    const kp = []; aday.forEach((s, no) => { let en = 8, yeni = null; for (const [a, b] of kal) { const x = a > 0 || no < istek ? a + ARTIK : a, y = (b < top || no < istek ? b - ARTIK : b) - KAPI_EN; if (y < x) continue; const c = Math.min(Math.max(s, x), y), d = Math.abs(c - s); if (d < (no < istek ? 1.2 : en)) { en = d; yeni = c; } } if (yeni !== null && kp.every((k) => Math.abs(k - yeni) > (no < istek ? KAPI_EN + ARTIK : 9))) kp.push(yeni); }); kp.sort((a, b) => a - b);
    let kalan = 0;
    for (const [bas0, son0, evA, evB] of kal) { const kes = [bas0]; for (const s of kp) if (s >= bas0 && s < son0) kes.push(s, s + KAPI_EN); kes.push(son0); kalan += son0 - bas0; let duvarRenk = -1; // Duvar türü parsel gibi kapıdan kapıya değişir
    for (let q = 0; q + 1 < kes.length; q++) {
      const s0 = kes[q], s1 = kes[q + 1], k = q % 2 === 1, [hx, hz] = yer((s0 + s1) / 2); if (s1 - s0 < 0.3) continue;
      if (k) { const [ax, az] = yer(s0), [bx, bz] = yer(s1), h0 = hash(hx, hz, 6), [, tur, R] = KAPI.find((t) => h0 < t[0]), r = R[Math.floor(hash(hx, hz, 11) * R.length)]; ekle(1, ax, az, bx, bz, duvarRenk, KAPI_BOY - 0.15 + hash(hx, hz, 12) * 0.25, tur, 0, renkAl(r, r), 0.92 + hash(hx, hz, 13) * 0.14, 0.07); engel(ax, az, bx, bz); kapi++; continue; }
      const h0 = hash(hx, hz, 7), T = ozel ?? TUR.find((t) => h0 < t[3]), rn = renkAl(T[0], T[1]), rk = ozel ? 1 : 0.9 + hash(hx, hz, 8) * 0.18, h = T[2] + (ozel ? 0 : (hash(hx, hz, 9) - 0.5) * 0.3), serit = ozel ? ozelSerit : T[4], pay = hash(hx, hz, 10) * 3.2; duvarRenk = rn;
      const orta = (s, yon) => { const [x, z] = yer(s), [x2, z2] = yer(s - yon * 0.3), L = Math.hypot(x - x2, z - z2) || 1, tx = (x - x2) / L, tz = (z - z2) / L, X = x + tx * 0.8, Z = z + tz * 0.8; return binaIcinde(X, Z) && binaIcinde(X - tz * 0.9, Z + tx * 0.9) && binaIcinde(X + tz * 0.9, Z - tx * 0.9); }; // uç cephenin ortasına mı dayanıyor (köşe değil)
      const al = !ozel && s0 === bas0 && !evA?.[0] && orta(s0, -1), am = !ozel && s1 === son0 && !evB?.[0] && orta(s1, 1), al1 = al ? (s1 - s0 < 2.2 ? s1 : s0 + ALCAK_BOY) : s0, am0 = am && al1 < s1 ? (s1 - al1 < 2.2 ? al1 : s1 - ALCAK_BOY) : s1; boy += s1 - s0;
      for (const [s0_, s1_, h_] of [[s0, al1, ALCAK], [al1, am0, h], [am0, s1, ALCAK]]) { if (s1_ - s0_ < 0.05) continue; const nok = [s0_, ...S.filter((s) => s > s0_ + 0.4 && s < s1_ - 0.4), s1_];
      for (let a = 1; a < nok.length; a++) { const n = Math.max(1, Math.ceil((nok[a] - nok[a - 1]) / ADIM)); for (let b = 0; b < n; b++) {
        const e0 = nok[a - 1] + ((nok[a] - nok[a - 1]) * b) / n, e1 = nok[a - 1] + ((nok[a] - nok[a - 1]) * (b + 1)) / n, [ax, az] = yer(e0), [bx, bz] = yer(e1); if (ozel && binaIcinde((ax + bx) / 2, (az + bz) / 2)) continue;
        ekle(0, ax, az, bx, bz, e0 - s0 + pay, h_, serit, (e0 === s0_ ? 1 : 0) + (e1 === s1_ ? 2 : 0), rn, rk, KAL); engel(ax, az, bx, bz); } } }
      for (const [s, ev, yon] of [[s0, s0 === bas0 ? evA : null, 1], [s1, s1 === son0 ? evB : null, -1]]) { if (!ev || ev[1] < 0.25) continue; // dönüş: kesilen uçtan evin köşesine
        const [x, z] = yer(s), [x2, z2] = yer(s + yon * 0.3), L = Math.hypot(x2 - x, z2 - z) || 1, tx = ((x2 - x) / L) * yon, tz = ((z2 - z) / L) * yon, nx = -tz * ev[0], nz = tx * ev[0], d = ev[1] + 0.03;
        if (binaIcinde(x2 + nx * (d + 0.2), z2 + nz * (d + 0.2)) || yolda?.(x + (nx * d) / 2, z + (nz * d) / 2)) continue; // evin köşesi değil ya da arası yol
        const ax = x - nx * 0.12, az = z - nz * 0.12, bx = x + nx * d, bz = z + nz * d; ekle(0, ax, az, bx, bz, pay, h + 0.02, serit, 1, rn, rk, KAL); engel(ax, az, bx, bz); donus++; }
    } }
    kesilen += top - kalan;
  };
  // hangi çizgi hangi karoya değiyor (2 m pay: dönüş duvarı ve engel payı); hazirla: karoya değen bütün çizgiler işlenir, o karoya sonradan parça gelmez
  const sira = new Map(), bitti = new Uint8Array(duvarlar.length), hazirla = (k) => { const l = sira.get(k); if (!l) return; sira.delete(k); for (const no of l) if (!bitti[no]) { bitti[no] = 1; isle(duvarlar[no]); } }, hepsi = () => { for (const k of [...sira.keys()]) hazirla(k); for (const k of ag.children) k.q ??= ayar.al(k.k); };
  duvarlar.forEach((q, no) => { const p = q.p ?? q; for (let n = 2; n < p.length; n += 2) for (let i = Math.floor((Math.min(p[n - 2], p[n]) - 2) / KARO), i1 = Math.floor((Math.max(p[n - 2], p[n]) + 2) / KARO); i <= i1; i++) for (let j = Math.floor((Math.min(p[n - 1], p[n + 1]) - 2) / KARO), j1 = Math.floor((Math.max(p[n - 1], p[n + 1]) + 2) / KARO); j <= j1; j++) { const k = anahtar(i, j), l = sira.get(k); if (!l) sira.set(k, [no]); else if (l[l.length - 1] !== no) l.push(no); } });
  const mat = malzemeYap(doku(mobil)), ag = new THREE.Group(); ag.name = 'mahalle_duvar';
  const r = new THREE.Color(), rh = new THREE.Color(), uret = (q, ince = false) => { // karonun ağı; dünya koordinatında. ince: yakın karo (kapı kanatları, direkler; bilgisayarda çubuk ve harpuşta dudağı)
    for (let a = 0; a < q.length; a += SAYI) {
      const ax = q[a + 1], az = q[a + 2], bx = q[a + 3], bz = q[a + 4], h = q[a + 6], tur = q[a + 7], u = q[a + 8], [r0, ru] = RENK[q[a + 9]], kal = q[a + 11], k = kal / 2, L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L; let ya = zemin.y(ax, az), yb = zemin.y(bx, bz); r.copy(r0).multiplyScalar(q[a + 10]);
      if (q[a]) { // kapı
        const y = Math.min(ya, yb), [v0, v1] = SERIT[3], cubuk = tur === 4 && ince && !mobil, c = (tur === 4 ? 0 : tur) / 4 + 0.004, c1 = c + 0.242, mx = (ax + bx) / 2, mz = (az + bz) / 2, ust = cubuk ? 0.9 : h, vu = v0 + ((v1 - v0) * (cubuk ? 1.25 : KAPI_BOY + GOMULU)) / (KAPI_BOY + GOMULU);
        if (!ince) { levha(ax, az, bx, bz, k, y, y, -GOMULU, h, r, c, c1, v0, v1); tepe(ax, az, bx, bz, k, y, y, h, r, 0, 1); continue; }
        levha(ax, az, mx, mz, k, y, y, -GOMULU, ust, r, c, c1, v0, vu); levha(mx, mz, bx, bz, k, y, y, -GOMULU, ust, r, c1, c, v0, vu); tepe(ax, az, bx, bz, k, y, y, ust, r, 0, 1);
        if (cubuk) { const [d0, d1] = SERIT[4]; for (let i = 0; i < 15; i++) { const s = 0.05 + ((L - 0.1) * i) / 14, e = i % 7 ? 0.011 : 0.03; levha(ax + tx * (s - e), az + tz * (s - e), ax + tx * (s + e), az + tz * (s + e), 0.012, y, y, 0.9, h - 0.04, r, 0.1, 0.11, d0, d1); } levha(ax, az, bx, bz, 0.02, y, y, h - 0.05, h, r, 0, 1, d0, d1); tepe(ax, az, bx, bz, 0.02, y, y, h, r, 0, 1); }
        if (q[a + 5] >= 0) { const [w0, w1] = RENK[q[a + 5]], H2 = h + 0.14; for (const [x, z, g, t] of [[ax, az, ya, -1], [bx, bz, yb, 1]]) { const x0 = x, z0 = z, x1 = x + tx * t * 0.3, z1 = z + tz * t * 0.3, y1 = Math.max(H2 + y - g, 2); rh.copy(w0).multiplyScalar(0.94); // direkler: duvarın ucunun üstüne oturur
          const [p0, q0, p1, q1] = t < 0 ? [x1, z1, x0, z0] : [x0, z0, x1, z1]; levha(p0, q0, p1, q1, 0.17, g, g, -GOMULU, y1, rh, 0.3, 0.394, ...SERIT[1]); uc(p0, q0, tx, tz, 0.17, g, y1, rh, SERIT[1]); uc(p1, q1, -tx, -tz, 0.17, g, y1, rh, SERIT[1]); tepe(p0, q0, p1, q1, 0.17, g, g, y1, w1, 0, 0.1); } }
        continue; }
      const u0 = q[a + 5] / 3.2, u1 = u0 + L / 3.2, [v0, v2] = SERIT[tur], V = [v0, h < 1.2 ? v0 + ((v2 - v0) * (h + GOMULU)) / 2.1 : v2]; levha(ax, az, bx, bz, k, ya, yb, -GOMULU, h, r, u0, u1, ...V); tepe(ax, az, bx, bz, k + 0.05, ya, yb, h, ru, u0, u1); if (ince && !mobil) levha(ax, az, bx, bz, k + 0.05, ya, yb, h - 0.07, h, ru, u0, u1, SERIT[4][0], SERIT[4][0] + 0.007);
      if (u & 1) uc(ax, az, tx, tz, k, ya, h, r, V); if (u & 2) uc(bx, bz, -tx, -tz, k, yb, h, r, V);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
    P = []; N = []; C = []; U = []; I = []; return g;
  };
  const ayar = { mobil, uret, mat, al: (k) => { hazirla(k); const l = karolar.get(k); karolar.delete(k); return Float32Array.from(l ?? []); } };
  for (const k of sira.keys()) { const i = Math.round(k / 65536); ag.add(new DuvarKarosu(i, k - i * 65536, k, ayar)); }
  let sonK = NaN; const engelMi = (x, z) => { const k = anahtar(Math.floor(x / KARO), Math.floor(z / KARO)); if (k !== sonK) { hazirla(k); sonK = k; } const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (l === undefined) return false; const tek = typeof l === 'number', n = tek ? 1 : l.length;
    for (let a = 0; a < n; a++) { const i = (tek ? l : l[a]) * 4, ax = SG[i], az = SG[i + 1], dx = SG[i + 2] - ax, dz = SG[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 0.16) return true; } return false; };
  return { ag, engelMi, hepsi, get sayi() { hepsi(); return { parca: duvarlar.length, metre: Math.round(boy), kapi, ucgen, kesilen: Math.round(kesilen), donus }; } };
}

// Bir karonun duvarları: LOD gibi davranır (çizici her karede update çağırır). Kamera R'ye girince ağ üretilir (karede en çok bir karo), 1,3 R'de silinir; Y'den yakında ince hâli kurulur.
let _son = 0;
class DuvarKarosu extends THREE.LOD {
  constructor(i, j, k, ayar) { super(); Object.assign(this, { k, q: null, ayar, cx: (i + 0.5) * KARO, cz: (j + 0.5) * KARO, ag: null, ince: false, name: 'mahalle_duvar_karo' }); }
  update(kamera) {
    const e = kamera.matrixWorld.elements, dx = Math.max(0, Math.abs(e[12] - this.cx) - KARO / 2), dz = Math.max(0, Math.abs(e[14] - this.cz) - KARO / 2), d = Math.hypot(dx, dz), R = this.ayar.mobil ? 420 : 1300, Y = (this.ayar.mobil ? 35 : 110) * (this.ince ? 1.35 : 1), ince = d < Y;
    if (d > R) { if (this.ag) { this.ag.visible = false; if (d > R * 1.3) { this.remove(this.ag); this.ag.geometry.dispose(); this.ag = null; } } return; }
    if (!this.ag || ince !== this.ince) { const t = performance.now(), bekle = t - _son < (this.ayar.mobil ? 50 : 12); if (bekle && (this.ag || d > 60)) { if (this.ag) this.ag.visible = true; return; } this.q ??= this.ayar.al(this.k); if (!this.q.length) return; _son = t; this.ince = ince; const g = this.ayar.uret(this.q, ince);
      if (this.ag) { this.ag.geometry.dispose(); this.ag.geometry = g; }
      else { this.ag = new THREE.Mesh(g, this.ayar.mat); this.ag.name = 'mahalle_duvar_ag'; this.ag.castShadow = !this.ayar.mobil; this.ag.receiveShadow = true; this.add(this.ag); this.ag.updateMatrixWorld(true); this.ag.matrixAutoUpdate = false; } }
    this.ag.visible = true;
  }
}
