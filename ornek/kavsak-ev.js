// Iğdır kavşağının ve çevre yolunun iki yanı (x −6070 … −2490): yola bakan dükkânların tabelaları, akaryakıt istasyonları, tır ve hurda bahçeleri, üst geçitler, elektrik hattı, kavşağın kendine özgü evleri.
//   KAVSAK_EV: ilce.js yapı dizisi. İlk öğe yalnız veridir (kavsak-veri.js: binaların düzeltmesi, zemin türü, duvarlar, park eden arabalar); öbürleri 14 bölgenin çizimidir, yaklaşınca birer birer kurulur.
//   Bölge başına en çok dört çizim (telefonda üç): yapı, metal, cephe, levha. Uzaklaşan bölgenin ağları kapanır (konum). Parçalar: kavsak-yapi.js, kavsak-ozel.js, kavsak-arac.js, kavsak-levha.js.
import * as THREE from './lib/three.module.js';
import { bolumKur } from './tutak-ortak.js';
import { ladin } from './okul-ortak.js';
import { ISTASYON, SACAK, TEK, GECIT, KONVEYOR, KABIN, ISKELET, DIREK, ESYA, KAPI_ONU, CIT, KAPI, ARAC, LADIN, DUKKAN, aracYeri, kavsakVeri, kavsakBos } from './kavsak-veri.js';
import { aracKoy, kalipBosalt } from './kavsak-arac.js';
import { NO, levhaAg, levhaGece } from './kavsak-levha.js';
import { cerceve, istasyon, direkliLevha, ustGecit, elektrikDirek, teller, telCit, surguKapi, iskelet, durak, bufe, izler } from './kavsak-yapi.js';
import { sacak, kule, konveyor, silo, kulubeKoy, esyaKoy, dukkanTabela, pembeEv, camliDukkan, kuzeydoguBalkon, yesilHol, buyukAgri, batiOtelleri, agaOtel, kemerliBlok, pembeOrta, kemerDamli, kuleCevresi } from './kavsak-ozel.js';

// [ad, x0, x1, kuzeyde mi (z < −3950), bölge dairesinin ortası x, z, yarıçapı]
export const BOLGE = [
  ['bati', -6070, -5820, , -5940, -3560, 150], ['sanayi', -5820, -5600, , -5715, -3700, 150], ['kavsakbati', -5600, -5455, 0, -5525, -3810, 130], ['kavsakdogu', -5455, -5290, 0, -5385, -3850, 120], ['igdir', -5600, -5290, 1, -5455, -4090, 130],
  ['ocak', -5290, -5000, , -5140, -3940, 160], ['hurriyet', -5000, -4690, , -4845, -4015, 165], ['gecit', -4690, -4430, , -4560, -4055, 150], ['aga', -4430, -4130, , -4280, -4060, 165],
  ['ishakpasa', -4130, -3800, , -3950, -4070, 170], ['galeri', -3800, -3480, , -3630, -4050, 170], ['hasankeyf', -3480, -3180, , -3330, -4110, 170], ['cakil', -3180, -2840, , -3000, -4090, 180], ['tirpark', -2840, -2490, , -2665, -4070, 180],
];
const yr = (t) => [t[0], t[1]]; // TEK öğesi [x, z, açı, yer yarıçapı] → yeri
const bolgeNo = (x, z) => BOLGE.findIndex(([, a, b, k]) => x >= a && x < b && (k === undefined || k === (z < -3950 ? 1 : 0)));

// ---- bölgelerin yalnız kendine ait parçaları ----
const IZ = { // lastik izi yayları: [x, z, yarıçap, açı aralığı]
  sanayi: [[-5806, -3706, 7, 0.2, 2.6], [-5625, -3726, 8.5, 0, 6.1]], kavsakdogu: [[-5362, -3817, 9, 2.4, 5], [-5366, -3824, 7, 0.6, 3.2], [-5358, -3830, 11, 2.8, 4.6]], kavsakbati: [[-5475, -3780, 8, 3.4, 5.6], [-5540, -3760, 9, 0.4, 2.2]],
  ocak: [[-5154, -3907, 6.5, 2.6, 5.4], [-5150, -3909, 9, 3.2, 5.2], [-5235, -3942, 8, 0.4, 2.9]], hurriyet: [[-4780, -3990, 8, 0, 2.7]], cakil: [[-3108, -4048, 7, 0.2, 2.4], [-2888, -4084, 10, 1.2, 3.8]], tirpark: [[-2756, -4048, 10, 0.4, 3], [-2634, -4056, 9, 2.4, 5.2]],
};
const OZEL = {
  bati(B) {
    batiOtelleri(B); const t = TEK; direkliLevha(B, yr(t.totem), t.totem[2], [[10.2, 13.8, 3.25, 'pompa']], { ara: 0.62, h: 14, r: 0.16 }); direkliLevha(B, yr(t.totemFiyat), t.totemFiyat[2], [[1.2, 6.4, 2.2, 'fiyat']], { ara: 0.7, h: 6.4, r: 0.09 });
    direkliLevha(B, yr(t.ertur), t.ertur[2], [[9.7, 12.5, 5.4, 'ertur'], [7.8, 9.4, 1.6, 'nisan'], [5.95, 7.5, 2.3, 'fiyat-ak'], [4.15, 5.7, 2.3, 'fiyat-ak']], { ara: 1.1, h: 12.7, r: 0.17 }); direkliLevha(B, yr(t.pano), t.pano[2], [[2.9, 5.9, 6, null]], { ara: 2, h: 5.9, r: 0.1, renk: '#4d5255' });
  },
  sanayi(B) { buyukAgri(B); },
  kavsakbati(B) { pembeEv(B); camliDukkan(B); yesilHol(B); },
  kavsakdogu(B) {
    kuzeydoguBalkon(B); const t = TEK; bufe(B, yr(t.bufe), t.bufe[2], { en: 2.1, boy: 1.4, renk: '#2c6a50' }); elektrikDirek(B, yr(t.kafes), t.kafes[2], 'kafes', { h: 11 });
    direkliLevha(B, yr(t.kosePano), t.kosePano[2], [[1.2, 2.5, 4.3, null, '#22262b']], { ara: 1.7, h: 2.5, r: 0.06, renk: '#3f4447' }); const W = cerceve(t.kosePano, t.kosePano[2]), y = B.Y(...yr(t.kosePano)); for (const s of [1, -1]) { const a = W(-1.9 * s, 0.18 * s), b = W(1.9 * s, 0.18 * s), L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; B.levha.push({ F: { n: [-dz, 0, dx], P: (q, h, o = 0) => [a[0] + dx * q - dz * o, h, a[1] + dz * q + dx * o] }, s: [0.1, L - 0.1], y: [y + 1.5, y + 2.2], o: 0.01, no: NO['YEDEK PARÇA'], solgun: 0.8 }); }
  },
  igdir(B) { const t = TEK.igdirTotem; direkliLevha(B, yr(t), t[2], [[6.3, 8, 1.7, 'pompa'], [3.2, 6.1, 1.7, 'fiyat']], { ara: 0.45, h: 8.1, r: 0.09 }); },
  ocak(B) { for (const q of KONVEYOR) konveyor(B, q); silo(B, TEK.silo); },
  gecit(B) { ustGecit(B, GECIT[0].a, GECIT[0].b, GECIT[0].inis, GECIT[0]); durak(B, yr(TEK.durak), TEK.durak[2]); agaOtel(B); kemerliBlok(B, 'kv-ustgecit-a', [1, 0]); kemerliBlok(B, 'kv-ustgecit-b', [3, 0]); pembeOrta(B); },
  aga(B) { kemerDamli(B); kuleCevresi(B); const t = TEK.maviTotem; direkliLevha(B, yr(t), t[2], [[6.2, 8.2, 2, null, '#4a9fc6']], { ara: 0.45, h: 8.3, r: 0.1 }); },
  ishakpasa(B) { ustGecit(B, GECIT[1].a, GECIT[1].b, GECIT[1].inis, GECIT[1]); },
  galeri(B) { const t = TEK.ortaTotem; direkliLevha(B, yr(t), t[2], [[13.9, 15.8, 1.9, 'pompa'], [10.75, 13.8, 1.9, 'fiyat'], [8.9, 10.6, 1.9, null, '#b3322d']], { ara: 0.6, h: 15.9, r: 0.13 }); },
  hasankeyf(B) { kule(B, yr(TEK.kule), { h: 30 }); },
  tirpark(B) { const t = TEK; direkliLevha(B, yr(t.doguLevha), t.doguLevha[2], [[2.1, 5.3, 2, 'fiyat']], { ara: 0.7, h: 5.4, r: 0.08 }); direkliLevha(B, yr(t.doguDirek), t.doguDirek[2], [[4.7, 5.4, 2.6, 'otogaz']], { ara: 0.2, h: 5.6, r: 0.06 }); },
};

// ---- bölgenin çizimi ----
export function ciz(B, no) {
  const ad = BOLGE[no][0], burada = (x, z) => bolgeNo(x, z) === no, M0 = B.M, orta = (q) => burada(...q.o); if (B.mobil) B.M = B.A; // telefonda metal ayrı çizim olmaz
  for (const q of Object.values(ISTASYON)) if (orta(q)) istasyon(B, cerceve(q.o, q.aci), q.r, q); for (const q of SACAK) if (orta(q)) sacak(B, q); for (const q of KABIN) if (burada(q[0], q[1])) kulubeKoy(B, q); for (const q of ISKELET) if (orta(q)) iskelet(B, cerceve(q.o, q.aci), q.r, q);
  for (const q of ARAC) { const a = aracYeri(q); if (burada(a.x, a.z)) aracKoy(B, a.tur, a.x, a.z, a.aci, a.ek); } for (const q of CIT) if (burada(...q.p[0])) telCit(B, q.p, { h: q.h }); for (const q of KAPI) if (burada(...q.a)) surguKapi(B, q.a, q.b, q); for (const [x, z, h] of LADIN) if (burada(x, z)) ladin(B, [x, z], h);
  for (const L of [ESYA, KAPI_ONU]) for (const e of L) if (burada(e[1], e[2])) esyaKoy(B, e); for (const q of DUKKAN) if (burada(q.x, q.z)) dukkanTabela(B, q); if (IZ[ad]) izler(B, IZ[ad]);
  const bosB = { ...B, boru() {}, kutu() {}, engel: [] }; // komşu bölgenin direği: yalnız tel uçları için
  for (const H of DIREK) { let once = null; H.forEach((q, i) => { const a = H[Math.max(0, i - 1)], b = H[Math.min(H.length - 1, i + 1)], aci = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, tur = q[2] ?? (Math.abs(Math.round(q[0])) % 3 === 0 ? 'kafes' : 'beton'), bu = burada(q[0], q[1]); if (!bu && !(b !== q && burada(b[0], b[1]))) { once = null; return; } const uc = elektrikDirek(bu ? B : bosB, [q[0], q[1]], aci, tur); if (bu && once) teller(B, [once, uc]); once = uc; }); }
  OZEL[ad]?.(B); B.M = M0;
}

// ---- çarpışma: bütün bölgeler tek dizinde; zemin.engelMi bir kez sarılır ----
const H = 8, KOVA = new Map(); let sarili = null;
function engelKoy(zemin, L) {
  for (const e of L) { const [a, b, c, d, r] = e; for (let p = Math.floor((Math.min(a, c) - r - 0.2) / H); p <= Math.floor((Math.max(a, c) + r + 0.2) / H); p++) for (let q = Math.floor((Math.min(b, d) - r - 0.2) / H); q <= Math.floor((Math.max(b, d) + r + 0.2) / H); q++) { const k = p * 65536 + q; if (KOVA.has(k)) KOVA.get(k).push(e); else KOVA.set(k, [e]); } }
  if (sarili === zemin) return; sarili = zemin; const eski = zemin.engelMi;
  zemin.engelMi = (x, z, ...k) => { const L = KOVA.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (L) for (const [a, b, c, d, r] of L) { const dx = c - a, dz = d - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eski ? eski.call(zemin, x, z, ...k) : false; };
}

function bolgeKur(no, zemin, { mobil = false } = {}) {
  const [ad, , , , ox, oz, r] = BOLGE[no], L = [], tel = [], K = [ox, zemin.y(ox, oz), oz], R = bolumKur('kavsak', [[ad, [ox, oz], (B) => { B.levha = L; B.tel = tel; ciz(B, no); }]], { y: (x, z) => zemin.y(x, z) }, mobil), lv = levhaAg(`kavsak_${ad}`, L, K, mobil, tel), grup = R.grup; grup.name = 'kavsak_ev';
  if (lv) { grup.add(lv.ag); lv.ag.updateMatrixWorld(true); } engelKoy(zemin, R.engel); kalipBosalt(); const sayi = { ...R.sayi, cizim: R.sayi.cizim + (lv ? 1 : 0), ucgen: R.sayi.ucgen + (lv?.ucgen ?? 0), engel: R.engel.length }, [uzakG, uzakL] = mobil ? [420, 230] : [1500, 750]; let durum = -1;
  const konum = (px, pz) => { const d = Math.hypot(px - ox, pz - oz) - r, y = d > uzakG ? 0 : d > uzakL ? 1 : 2; if (y === durum) return; durum = y; for (const c of grup.children) c.visible = y === 2 || (y === 1 && c !== lv?.ag); }; // uzak bölge çizilmez, levhası daha erken kapanır
  return { grup, sayi, konum, geceAyarla: (g = 0) => { R.geceAyarla(g); levhaGece(g); } };
}
export const KAVSAK_EV = [
  { yer: BOLGE.map(([, , , , x, z, r]) => ({ x, z, r: r + 90 })), veri: kavsakVeri, bos: kavsakBos, kur: () => ({ grup: new THREE.Group(), sayi: { cizim: 0, ucgen: 0 } }) },
  ...BOLGE.map(([, , , , x, z, r], i) => ({ yer: [{ x, z, r }], kur: (zemin, o) => bolgeKur(i, zemin, o) })),
];
