// İshak Paşa Sarayı zindanı: 1. avlunun (birun) kuzey kanadındaki kapıdan taş merdivenle inilen bodrum. İleride korku evine
// dönüşecek; her şeyi bu dosyada. Pasaj gibi ayrı katta (y = ZINDAN_Y) kurulur, ilk girişte tembel.
// Kaynaklar (kesin kroki yok): Archnet — dış avlu muhafız odaları, depolar ve bodrumdaki hapis odalarıyla çevrili;
// Turkish Archaeo News — saray kısmen bodrumla düzlenmiş platformda; gezi yazısı (Sailing Stone Travel) — inen bir
// merdivenle ulaşılır, karanlık, altı hücre, her hücrede tek lamba. Düzen, ölçüler ve eşyalar görsel tahmindir.
//
// Yerel çerçeve: x enine (- sol), z içeri (merdiven başı z ≈ -1,5 → kiler sonu z = 37), y döşeme 0 (merdiven başı 4,2).
// Dünya: (OX + x, ZINDAN_Y + y, OZ + z). Karanlık yeni ışık açmadan yapılır (gölgelendirici yeniden derlenmez): dış ışıklar
// kısılır, kandil ve meşalelerin ışığı sahte (toplamalı ışık lekeleri, alev parıltısı, titreme).
import * as THREE from './lib/three.module.js';
import { Ag, C, OLCEK, acikKemer, yuzKutu, kayaUcgenleri, rastgele } from './saray.js';

export const ZINDAN_Y = -2400;
const OX = -60000, OZ = 60000; // dünya haritasının dışında boş bir yer (dış etkileşim noktaları içeride çıkmasın)

// ---- Düzen (korku evi için büyütülecek yer burası) ----
export const ZINDAN = {
  sahanlik: { x0: -1.1, x1: 1.1, z0: -1.5, z1: 1.2, y: 4.2 },
  merdiven: { x0: -1.1, x1: 1.1, z0: 1.2, z1: 6.0 },
  koridor: { x0: -1.5, x1: 1.5, z0: 6, z1: 30, kemer: 2.2, tepe: 3.4 },
  // altı hücre (üç sol, üç sağ); kapı: 'acik' | 'kilitli'
  hucreler: [
    { ad: 'Hücre 1', x0: -5.3, x1: -1.9, z0: 7.5, z1: 11.0, kapi: 'acik' },
    { ad: 'Hücre 2', x0: -5.3, x1: -1.9, z0: 12.5, z1: 16.0, kapi: 'acik' },
    { ad: 'Hücre 3', x0: -5.3, x1: -1.9, z0: 17.5, z1: 21.0, kapi: 'kilitli' },
    { ad: 'Hücre 4', x0: 1.9, x1: 5.3, z0: 7.5, z1: 11.0, kapi: 'acik' },
    { ad: 'Hücre 5', x0: 1.9, x1: 5.3, z0: 12.5, z1: 16.0, kapi: 'acik' },
    { ad: 'Hücre 6', x0: 1.9, x1: 5.3, z0: 17.5, z1: 21.0, kapi: 'acik' },
  ],
  hucreTavan: 2.5,
  kiler: { x0: -4, x1: 4, z0: 30, z1: 37, tavan: 3.0 },
  kilitliKapi: { x: 0, z: 37 }, // kilerin dibinde, ileride açılacak (korku evinin devamı)
};

const DUVAR = 0.45;
const R = { tas: C(0.55, 0.48, 0.42), duvar: C(0.44, 0.39, 0.35), nem: C(0.26, 0.25, 0.22), zemin: C(0.42, 0.4, 0.37), tavan: C(0.36, 0.32, 0.28),
  demir: C(0.07, 0.065, 0.06), tahta: C(0.3, 0.19, 0.11), saman: C(0.62, 0.5, 0.24), kil: C(0.55, 0.32, 0.18), cuval: C(0.58, 0.5, 0.36) };

// sahte ışık dokusu (radyal), alev
let _isikDoku = null;
function isikDokusu() {
  if (_isikDoku || typeof document === 'undefined') return _isikDoku;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 63);
  gr.addColorStop(0, 'rgba(255,196,120,0.9)'); gr.addColorStop(0.35, 'rgba(255,150,70,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _isikDoku = new THREE.CanvasTexture(c); _isikDoku.colorSpace = THREE.SRGBColorSpace;
  return _isikDoku;
}

// ---- İç mekânın ağları (yerel çerçevede) ----
function icKur(MZ) {
  const T = new Ag(OLCEK.tas), M = new Ag(OLCEK.moloz), Dz = new Ag(OLCEK.doseme), G = new Ag(OLCEK.cam), K = new Ag(1);
  for (const a of [T, M, Dz, G, K]) a.pat = -6; // köşe rengi = taşın kendi rengi (saray-ag.js tasMalzeme)
  const Rr = rastgele(1453);
  const { sahanlik: S, merdiven: MD, koridor: KR, hucreler: HC, kiler: KL } = ZINDAN;
  // döşeme (ıslak, koyu) ve merdiven
  Dz.kutu([-5.8, -0.4, S.z0 - 0.5], [5.8, 0, KL.z1 + 0.5], R.zemin);
  Dz.kutu([S.x0, 0, S.z0], [S.x1, S.y, S.z1], R.zemin);
  const ad = 16, adim = (MD.z1 - MD.z0) / ad;
  for (let i = 0; i < ad; i++) Dz.kutu([MD.x0, 0, MD.z0 + i * adim], [MD.x1, S.y * (1 - (i + 1) / ad) + 0.001, MD.z0 + (i + 1) * adim], R.zemin);
  // duvar kutusu (moloz), alt kısmı nemli koyu
  const duvar = (x0, x1, z0, z1, y0, y1) => T.kutu([x0, y0, z0], [x1, y1, z1], R.duvar, R.duvar); // koyu kesme taş
  // merdiven ve sahanlık yan duvarları, arka (çıkış) duvarı, eğimli tavan
  duvar(S.x0 - DUVAR, S.x0, S.z0, MD.z1, 0, S.y + 2.6); duvar(S.x1, S.x1 + DUVAR, S.z0, MD.z1, 0, S.y + 2.6);
  duvar(S.x0 - DUVAR, S.x1 + DUVAR, S.z0 - DUVAR, S.z0, 0, S.y + 2.6);
  T.dortgenYon([S.x0, S.y + 2.5, S.z0], [S.x1, S.y + 2.5, S.z0], [S.x1, S.y + 2.5, S.z1], [S.x0, S.y + 2.5, S.z1], R.tavan, [0, -1, 0]);
  T.dortgenYon([S.x0, S.y + 2.5, MD.z0], [S.x1, S.y + 2.5, MD.z0], [S.x1, KR.tepe, MD.z1], [S.x0, KR.tepe, MD.z1], R.tavan, [0, -1, 0.4]);
  // çıkış kapısı (merdiven başında, avluya): demir çivili ahşap kanat
  tahtaKapi(T, G, 0, S.z0 + 0.02, S.y, 1.4, 2.2, '+Z');
  // koridor yan duvarları (hücre kapı boşluklu) ve tonoz
  const kapiZ = (h) => (h.z0 + h.z1) / 2;
  for (const s of [-1, 1]) {
    const xa = s < 0 ? KR.x0 - DUVAR : KR.x1, xb = s < 0 ? KR.x0 : KR.x1 + DUVAR;
    const kapilar = HC.filter((h) => Math.sign(h.x0) === s).map(kapiZ).sort((a, b) => a - b);
    let bas = KR.z0;
    for (const kz of kapilar) { duvar(xa, xb, bas, kz - 0.55, 0, KR.kemer); duvar(xa, xb, kz - 0.55, kz + 0.55, 1.95, KR.kemer); bas = kz + 0.55; }
    duvar(xa, xb, bas, KR.z1, 0, KR.kemer);
    duvar(xa, xb, MD.z1, KR.z0, 0, KR.kemer); // merdiven dibi ile koridor başı arası
  }
  const N = 8;
  for (let i = 0; i < N; i++) { // beşik tonoz (içeriden)
    const a0 = (Math.PI * i) / N, a1 = (Math.PI * (i + 1)) / N, w = (KR.x1 - KR.x0) / 2, h = KR.tepe - KR.kemer;
    const p0 = [-w * Math.cos(a0), KR.kemer + h * Math.sin(a0)], p1 = [-w * Math.cos(a1), KR.kemer + h * Math.sin(a1)];
    T.dortgenYon([p0[0], p0[1], MD.z1], [p1[0], p1[1], MD.z1], [p1[0], p1[1], KR.z1], [p0[0], p0[1], KR.z1], R.tavan, [-(p0[0] + p1[0]) / 2, -1, 0]);
  }
  for (let z = KR.z0 + 2; z < KR.z1; z += 4) { // tonoz kuşak kemerleri
    for (let i = 0; i < N; i++) {
      const a0 = (Math.PI * i) / N, a1 = (Math.PI * (i + 1)) / N, w = (KR.x1 - KR.x0) / 2 - 0.12, h = KR.tepe - KR.kemer - 0.12;
      T.kutu([Math.min(-w * Math.cos(a0), -w * Math.cos(a1)) - 0.05, KR.kemer + h * Math.min(Math.sin(a0), Math.sin(a1)) - 0.05, z - 0.25], [Math.max(-w * Math.cos(a0), -w * Math.cos(a1)) + 0.05, KR.kemer + h * Math.max(Math.sin(a0), Math.sin(a1)) + 0.12, z + 0.25], R.tas, R.tas, true);
    }
  }
  // hücreler: duvarlar, alçak tavan, parmaklıklı kapı, zincir, saman, seki, kova, kandil nişi
  const lambalar = [];
  for (const h of HC) {
    const s = Math.sign(h.x0), dis = s < 0 ? h.x0 : h.x1, kz = kapiZ(h);
    duvar(s < 0 ? dis - DUVAR : dis, s < 0 ? dis : dis + DUVAR, h.z0 - DUVAR, h.z1 + DUVAR, 0, ZINDAN.hucreTavan + 0.4);
    duvar(Math.min(h.x0, h.x1), Math.max(h.x0, h.x1), h.z0 - DUVAR, h.z0, 0, ZINDAN.hucreTavan + 0.4);
    duvar(Math.min(h.x0, h.x1), Math.max(h.x0, h.x1), h.z1, h.z1 + DUVAR, 0, ZINDAN.hucreTavan + 0.4);
    T.kutu([Math.min(h.x0, h.x1), ZINDAN.hucreTavan, h.z0], [Math.max(h.x0, h.x1), ZINDAN.hucreTavan + 0.4, h.z1], R.tavan, R.tavan, true);
    // kapı: koridor duvarında (x = ±1,5..±1,9); kilitli kapalı, öbürleri hücre içine tam açık
    const kx = s < 0 ? KR.x0 - DUVAR / 2 : KR.x1 + DUVAR / 2;
    if (h.kapi === 'kilitli') parmaklik(G, kx, kz, 'z', 1.1, 1.95);
    else parmaklik(G, s < 0 ? KR.x0 - DUVAR - 0.55 : KR.x1 + DUVAR + 0.55, kz + 0.55 - 0.02, 'x', 1.1, 1.95);
    // seki (taş yatak) arka duvar boyunca, üstünde saman
    const sx0 = s < 0 ? h.x0 : h.x1 - 0.9, sx1 = sx0 + 0.9;
    T.kutu([sx0, 0, h.z0 + 0.3], [sx1, 0.45, h.z1 - 0.3], R.tas, R.tas);
    for (let k = 0; k < 7; k++) K.ucgenler(kayaUcgenleri(Rr, 0.35 + Rr() * 0.25, 0.07, 0.3 + Rr() * 0.2, Rr() * 6, (sx0 + sx1) / 2 + (Rr() - 0.5) * 0.5, 0.5, h.z0 + 0.6 + Rr() * (h.z1 - h.z0 - 1.2)), R.saman);
    for (let k = 0; k < 5; k++) K.ucgenler(kayaUcgenleri(Rr, 0.25 + Rr() * 0.2, 0.05, 0.25, Rr() * 6, (h.x0 + h.x1) / 2 + (Rr() - 0.5) * 2, 0.04, h.z0 + 0.5 + Rr() * (h.z1 - h.z0 - 1)), R.saman);
    // duvarda halka ve sarkan zincir
    const zx = s < 0 ? h.x0 + 0.06 : h.x1 - 0.06;
    for (const zz of [h.z0 + 1.0, h.z1 - 1.0]) {
      G.sabitUV = [0.01, 0.5];
      G.kutu([zx - 0.05, 1.55, zz - 0.09], [zx + 0.05, 1.7, zz + 0.09], R.demir, R.demir, true);
      for (let k = 0; k < 9; k++) { const y = 1.5 - k * 0.12, ox = s * (k > 6 ? (k - 6) * 0.06 : 0); G.kutu([zx + ox - 0.025, y - 0.1, zz - 0.035], [zx + ox + 0.025, y, zz + 0.035], R.demir, R.demir, true); }
      G.sabitUV = null;
    }
    // kova
    T.silindir((h.x0 + h.x1) / 2 + s * 0.6, h.z1 - 0.55, 0.2, 0.24, 0, 0.38, 10, R.tahta, { altK: true });
    // kandil: arka duvarda küçük nişin önünde kil kandil
    const lx = s < 0 ? h.x0 + 0.12 : h.x1 - 0.12, lz = (h.z0 + h.z1) / 2, ly = 1.75;
    yuzKutu(T, s < 0 ? '+X' : '-X', s < 0 ? h.x0 : h.x1, lz, -0.25, 0.25, ly - 0.08, ly, 0, 0.3, R.tas);
    T.silindir(lx + s * 0.08, lz, 0.1, 0.07, ly, ly + 0.07, 8, R.kil, { ust: true });
    lambalar.push({ x: lx + s * 0.08, y: ly + 0.16, z: lz, guc: 1, tur: 'kandil' });
  }
  // koridor meşaleleri (duvarda demir kol)
  for (const [x, z] of [[KR.x0 + 0.05, 9.25], [KR.x1 - 0.05, 19.25], [KR.x0 + 0.05, 26.5], [KR.x1 - 0.05, 6.8]]) {
    const s = x < 0 ? 1 : -1;
    G.sabitUV = [0.01, 0.5]; G.kutu([Math.min(x, x + s * 0.35), 1.85, z - 0.04], [Math.max(x, x + s * 0.35), 1.93, z + 0.04], R.demir, R.demir, true); G.sabitUV = null;
    T.silindir(x + s * 0.38, z, 0.05, 0.07, 1.85, 2.25, 6, R.tahta, { ust: true });
    lambalar.push({ x: x + s * 0.38, y: 2.38, z, guc: 1.6, tur: 'mesale' });
  }
  // kiler: duvarlar, kirişli tavan, fıçılar, çuvallar, raf; dipte kilitli ağır kapı
  duvar(KL.x0 - DUVAR, KL.x0, KL.z0, KL.z1, 0, KL.tavan + 0.4); duvar(KL.x1, KL.x1 + DUVAR, KL.z0, KL.z1, 0, KL.tavan + 0.4);
  duvar(KL.x0 - DUVAR, KR.x0, KL.z0 - DUVAR, KL.z0, 0, KL.tavan + 0.4); duvar(KR.x1, KL.x1 + DUVAR, KL.z0 - DUVAR, KL.z0, 0, KL.tavan + 0.4);
  duvar(KR.x0, KR.x1, KL.z0 - DUVAR, KL.z0, KR.tepe - 0.4, KL.tavan + 0.4); // koridor-kiler kemeri üstü
  duvar(KL.x0 - DUVAR, KL.x1 + DUVAR, KL.z1, KL.z1 + DUVAR, 0, KL.tavan + 0.4);
  T.kutu([KL.x0, KL.tavan, KL.z0], [KL.x1, KL.tavan + 0.4, KL.z1], R.tavan, R.tavan, true);
  for (let z = KL.z0 + 0.8; z < KL.z1; z += 1.6) T.kutu([KL.x0, KL.tavan - 0.25, z - 0.14], [KL.x1, KL.tavan, z + 0.14], R.tahta, R.tahta, true);
  for (const [x, z] of [[-3.3, 31.2], [-3.3, 32.6], [-2.1, 31.4], [3.3, 35.8], [3.3, 34.4]]) { // fıçılar
    T.silindir(x, z, 0.45, 0.52, 0, 0.6, 12, R.tahta, {}); T.silindir(x, z, 0.52, 0.45, 0.6, 1.2, 12, R.tahta, { ust: true });
    G.sabitUV = [0.01, 0.5]; for (const y of [0.18, 1.02]) G.silindir(x, z, 0.5, 0.5, y, y + 0.06, 12, R.demir, {}); G.sabitUV = null;
  }
  for (let k = 0; k < 9; k++) K.ucgenler(kayaUcgenleri(Rr, 0.35, 0.3, 0.3, Rr() * 6, 2.4 + (Rr() - 0.5) * 1.4, 0.28 + (k > 5 ? 0.5 : 0), 31 + Rr() * 2.2), R.cuval);
  T.kutu([KL.x0, 1.4, 35.2], [KL.x0 + 0.5, 1.48, 36.8], R.tahta, R.tahta, true); T.kutu([KL.x0, 2.2, 35.2], [KL.x0 + 0.5, 2.28, 36.8], R.tahta, R.tahta, true);
  tahtaKapi(T, G, ZINDAN.kilitliKapi.x, ZINDAN.kilitliKapi.z - 0.02, 0, 1.5, 2.3, '-Z', true);
  lambalar.push({ x: 0, y: 2.4, z: KL.z0 + 1.0, guc: 1.3, tur: 'kandil' });

  const parca = (ag, m, ad) => { if (!ag.k) return null; const ms = new THREE.Mesh(ag.geometri(), m); ms.name = ad; ms.receiveShadow = true; return ms; };
  const grup = new THREE.Group(); grup.name = 'zindan';
  for (const ms of [parca(T, MZ.tas, 'zindan_tas'), parca(M, MZ.moloz, 'zindan_moloz'), parca(Dz, MZ.doseme, 'zindan_doseme'), parca(G, MZ.cam, 'zindan_demir'), parca(K, MZ.kaya, 'zindan_saman')]) if (ms) grup.add(ms);
  return { grup, lambalar };
}

// demir çivili ahşap kapı (yüz +Z ya da -Z, merkez x, düzlem z, taban y)
function tahtaKapi(T, G, x, z, y, w, h, yuz, asma = false) {
  const s = yuz === '+Z' ? 1 : -1, d0 = 0, d1 = 0.08;
  T.kutu([x - w / 2, y, Math.min(z + s * d0, z + s * d1)], [x + w / 2, y + h, Math.max(z + s * d0, z + s * d1)], R.tahta, R.tahta);
  G.sabitUV = [0.01, 0.5];
  for (const yy of [0.3, h / 2, h - 0.35]) G.kutu([x - w / 2, y + yy - 0.05, Math.min(z + s * 0.08, z + s * 0.11)], [x + w / 2, y + yy + 0.05, Math.max(z + s * 0.08, z + s * 0.11)], R.demir, R.demir, true);
  if (asma) { G.kutu([x + 0.35, y + 1.0, Math.min(z + s * 0.1, z + s * 0.2)], [x + 0.5, y + 1.18, Math.max(z + s * 0.1, z + s * 0.2)], R.demir, R.demir, true); }
  G.sabitUV = null;
}
// demir parmaklık: (x, z) çerçevenin ortası; eksen 'z' → kanat Z boyunca (kapalı, koridor duvarında), 'x' → X boyunca (açık)
function parmaklik(G, x, z, eksen, w, h) {
  G.sabitUV = [0.01, 0.5];
  const bar = (a0, a1, y0, y1, k = 0.035) => { if (eksen === 'z') G.kutu([x - k, y0, z + a0], [x + k, y1, z + a1], R.demir, R.demir, true); else G.kutu([x + a0, y0, z - k], [x + a1, y1, z + k], R.demir, R.demir, true); };
  bar(-w / 2, w / 2, 0, 0.07); bar(-w / 2, w / 2, h - 0.07, h); bar(-w / 2, w / 2, 0.95, 1.01);
  for (let i = 0; i <= 7; i++) { const a = -w / 2 + (i * w) / 7; bar(a - 0.02, a + 0.02, 0, h); }
  G.sabitUV = null;
}

// ---- Sistem: giriş kapısı (sarayda), iç mekân, ışık, çarpışma ----
export function zindanSistemiKur(ctx, { saray, mobil = false } = {}) {
  const { sahne, etkilesim, o } = ctx;
  const ud = saray?.userData, giris = ud?.zindanGirisi;
  if (!ud?.malzemeler || !giris) return null;
  // 1) Saraydaki giriş: 1. avlunun kuzey kanadında, kör kemerin içinde demir çivili kapı (saray grubunun yerel çerçevesi)
  const gT = new Ag(OLCEK.tas), gG = new Ag(OLCEK.cam); gT.pat = gG.pat = -6;
  const { lx, lz, v0, w, h } = giris;
  yuzKutu(gT, '-X', lx, lz, -w / 2 + 0.1, w / 2 - 0.1, v0, v0 + h, 0.02, 0.1, R.tahta);
  gG.sabitUV = [0.01, 0.5];
  for (const yy of [0.35, h / 2, h - 0.4]) yuzKutu(gG, '-X', lx, lz, -w / 2 + 0.1, w / 2 - 0.1, v0 + yy - 0.06, v0 + yy + 0.06, 0.1, 0.14, R.demir);
  for (const uu of [-w / 2 + 0.25, w / 2 - 0.25]) yuzKutu(gG, '-X', lx, lz, uu - 0.05, uu + 0.05, v0 + 1.1, v0 + 1.4, 0.1, 0.16, R.demir);
  gG.sabitUV = null;
  const girisGrup = new THREE.Group(); girisGrup.name = 'zindan_kapisi';
  for (const [ag, m] of [[gT, ud.malzemeler.tas], [gG, ud.malzemeler.cam]]) { const ms = new THREE.Mesh(ag.geometri(), m); ms.castShadow = true; ms.receiveShadow = true; girisGrup.add(ms); }
  saray.add(girisGrup); girisGrup.updateMatrixWorld(true);
  const [gx, gz] = ud.dunyaya(lx - 1.6, lz), [cx2, cz2] = ud.dunyaya(lx - 4, lz); // kapının önü, çıkışta bakılacak yer

  // 2) İç mekân (tembel)
  let ic = null, isikGrup = null, alevler = [], havuzlar = [];
  function icHazirla() {
    if (ic) return ic;
    ic = icKur(ud.malzemeler);
    ic.grup.position.set(OX, ZINDAN_Y, OZ);
    isikGrup = new THREE.Group(); isikGrup.name = 'zindan_isiklari';
    const doku = isikDokusu();
    const havuzM = new THREE.MeshBasicMaterial({ map: doku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6, fog: false });
    const aleM = new THREE.SpriteMaterial({ map: doku, color: '#ffcf8a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const alevM = new THREE.MeshBasicMaterial({ color: '#ffb347', fog: false });
    const alevG = new THREE.ConeGeometry(0.045, 0.16, 6);
    for (const L of ic.lambalar) {
      const yer = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), havuzM); // yere düşen ışık
      yer.position.set(L.x, 0.02, L.z); yer.scale.setScalar(L.tur === 'mesale' ? 6.5 : 4.5); isikGrup.add(yer);
      const tav = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), havuzM); // tavana vuran ışık
      tav.position.set(L.x, L.tur === 'mesale' ? ZINDAN.koridor.tepe - 0.05 : ZINDAN.hucreTavan - 0.02, L.z); tav.scale.setScalar(L.tur === 'mesale' ? 3.5 : 2.6); isikGrup.add(tav);
      const hale = new THREE.Sprite(aleM); hale.position.set(L.x, L.y + 0.05, L.z); hale.scale.setScalar(L.tur === 'mesale' ? 1.6 : 1.0); isikGrup.add(hale);
      const alev = new THREE.Mesh(alevG, alevM); alev.position.set(L.x, L.y, L.z); alev.scale.setScalar(L.tur === 'mesale' ? 1.8 : 1); isikGrup.add(alev);
      alevler.push({ alev, hale, yer, tav, faz: Math.random() * 10, taban: { hale: hale.scale.x, yer: yer.scale.x } });
      havuzlar.push(yer);
    }
    ic.grup.add(isikGrup);
    ic.grup.visible = false;
    sahne.add(ic.grup);
    ic.grup.updateMatrixWorld(true);
    return ic;
  }

  // 3) Çarpışma ve zemin (yerel), kamera sınırı
  const { sahanlik: S, merdiven: MD, koridor: KR, hucreler: HC, kiler: KL } = ZINDAN;
  const alanlar = [ // [x0, x1, z0, z1, payX, payZ]; komşu alanlar paylar düşülünce de en az 0,3 m üst üste binmeli (yürürken bir karede 3 cm gidilir)
    [S.x0, S.x1, S.z0, MD.z1 + 0.6, 0.3, 0.3], [KR.x0, KR.x1, MD.z1 - 0.5, KR.z1 + 1.1, 0.3, 0.3], [KL.x0, KL.x1, KL.z0, KL.z1, 0.3, 0.3],
  ];
  for (const h of HC) {
    if (h.kapi === 'kilitli') continue;
    alanlar.push([Math.min(h.x0, h.x1), Math.max(h.x0, h.x1), h.z0, h.z1, 0.3, 0.3]);
    const kz = (h.z0 + h.z1) / 2, s = Math.sign(h.x0);
    alanlar.push([s < 0 ? h.x1 - 0.4 : KR.x1 - 0.4, s < 0 ? KR.x0 + 0.4 : h.x0 + 0.4, kz - 0.5, kz + 0.5, 0, 0.32]);
  }
  // eşya: [x, z, yarı en, yarı boy] kutu (oyuncu payı içinde); hücrelerdeki taş sekinin üstüne çıkılır
  const ESYA = [[-3.3, 31.2, 0.74, 0.74], [-3.3, 32.6, 0.74, 0.74], [-2.1, 31.4, 0.74, 0.74], [3.3, 35.8, 0.74, 0.74], [3.3, 34.4, 0.74, 0.74], [2.4, 32.1, 1.05, 1.3]], SEKI = [];
  for (const h of HC) { const s = Math.sign(h.x0), a = s < 0 ? h.x0 : h.x1 - 0.9; SEKI.push([a, a + 0.9, h.z0 + 0.3, h.z1 - 0.3]); if (h.kapi === 'kilitli') continue;
    ESYA.push([(h.x0 + h.x1) / 2 + s * 0.6, h.z1 - 0.55, 0.44, 0.44], [s < 0 ? KR.x0 - DUVAR - 0.55 : KR.x1 + DUVAR + 0.55, (h.z0 + h.z1) / 2 + 0.53, 0.75, 0.24]); } // kova, açık duran parmaklık kanadı
  const esyada = (x, z) => ESYA.some(([a, b, en, boy]) => Math.abs(x - a) < en && Math.abs(z - b) < boy);
  const yerel = (wx, wz) => [wx - OX, wz - OZ];
  const serbest = (x, z, pay = 1) => alanlar.some(([x0, x1, z0, z1, px, pz]) => x >= x0 + px * pay && x <= x1 - px * pay && z >= z0 + pz * pay && z <= z1 - pz * pay);
  const zeminYerel = (x, z) => {
    if (x >= S.x0 - 0.1 && x <= S.x1 + 0.1 && z <= MD.z1) return z <= S.z1 ? S.y : S.y * Math.max(0, (MD.z1 - z) / (MD.z1 - MD.z0));
    for (const [a, b, c, e] of SEKI) if (x >= a && x <= b && z >= c && z <= e) return 0.45;
    return 0;
  };
  const tavanYerel = (x, z) => {
    if (z <= MD.z1 && Math.abs(x) <= S.x1 + 0.1) return z <= S.z1 ? S.y + 2.5 : S.y + 2.5 + ((KR.tepe - S.y - 2.5) * (z - MD.z0)) / (MD.z1 - MD.z0);
    if (z >= KL.z0) return KL.tavan;
    if (Math.abs(x) <= KR.x1) return KR.tepe;
    return ZINDAN.hucreTavan;
  };
  const yuzeyY = (wx, wz) => { const [x, z] = yerel(wx, wz); return ZINDAN_Y + zeminYerel(x, z); };
  const carpti = (wx, wz) => { const [x, z] = yerel(wx, wz); return !serbest(x, z) || esyada(x, z); };
  function kameraSinir(px, py, pz, hx, hy, hz) { // oyuncudan kameraya ilerle; duvar ya da tavandan önce dur
    const [x0, z0] = yerel(px, pz), [x1, z1] = yerel(hx, hz);
    let son = [px, py + 1.5, pz];
    for (let i = 1; i <= 24; i++) {
      const t = i / 24, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = py + 1.5 + (hy - py - 1.5) * t;
      if (!serbest(x, z, 0.5)) break;
      son = [OX + x, Math.min(y, ZINDAN_Y + tavanYerel(x, z) - 0.25), OZ + z];
    }
    return son;
  }

  // 4) Giriş / çıkış
  let icerde = false, gizlenenler = [], eskiIsik = null;
  function gir() {
    if (icerde) return;
    icHazirla();
    icerde = true; ud.karanlik = true;
    gizlenenler = [];
    for (const ch of sahne.children) {
      if (ch === ic.grup || ch === ctx.yaya?.karakter?.grup || ch.isLight || ch.isCamera) continue;
      if (ch.visible) { ch.visible = false; gizlenenler.push(ch); }
    }
    ic.grup.visible = true;
    const f = sahne.fog;
    eskiIsik = { arka: sahne.background, fogRenk: f?.color?.clone(), fogYog: f?.density, fogNear: f?.near, fogFar: f?.far };
    sahne.background = new THREE.Color('#030202');
    ctx.kip.gec('yaya', { x: OX, z: OZ + (S.z0 + S.z1) / 2 - 0.4, yon: 0, y: ZINDAN_Y + S.y });
    ctx.hud?.ipucuAyarla?.('<b>İshak Paşa Sarayı · Zindan</b> · <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gez · <kbd>F</kbd> merdiven başından avluya çık');
  }
  function cik() {
    if (!icerde) return;
    icerde = false; ud.karanlik = false;
    ic.grup.visible = false;
    for (const ch of gizlenenler) ch.visible = true;
    gizlenenler = [];
    if (eskiIsik) {
      sahne.background = eskiIsik.arka;
      const f = sahne.fog;
      if (f && eskiIsik.fogRenk) f.color.copy(eskiIsik.fogRenk);
      if (f && eskiIsik.fogYog !== undefined) f.density = eskiIsik.fogYog;
      if (f && eskiIsik.fogNear !== undefined) { f.near = eskiIsik.fogNear; f.far = eskiIsik.fogFar; }
    }
    ctx.kip.gec('yaya', { x: gx, z: gz, yon: Math.atan2(cx2 - gx, cz2 - gz) });
  }
  etkilesim?.ekle({ id: 'zindan-gir', x: gx, z: gz, r: 3.2, yazi: 'F · Zindana in', kosul: (c) => !icerde && c.kip.aktifAd === 'yaya', eylem: () => gir() });
  etkilesim?.ekle({ id: 'zindan-cik', x: OX, z: OZ + S.z0 + 0.9, r: 2.4, yazi: 'F · Avluya çık', kosul: () => icerde, eylem: () => cik() });
  etkilesim?.ekle({ id: 'zindan-kilit', x: OX + ZINDAN.kilitliKapi.x, z: OZ + ZINDAN.kilitliKapi.z - 1.0, r: 2.0, yazi: 'Kapı kilitli… içeriden bir ses geliyor', kosul: () => icerde, eylem: () => ctx.hud?.bildir?.('Kapı kilitli. Anahtar başka bir yerde olmalı…') });

  // 5) Her kare: içerideyken dış ışıkları kıs (hava/zaman her karede yazar; bu onlardan sonra çağrılır), alevleri titret
  let zaman = 0;
  function guncelle(dt) {
    if (!icerde) return;
    zaman += dt;
    for (const ad of ['hava_kar', 'hava_yagmur']) { const y = sahne.getObjectByName(ad); if (y) y.visible = false; } // hava.js her karede açar: zindana kar yağmasın
    if (o?.gunes) o.gunes.intensity = 0;
    if (o?.hemi) o.hemi.intensity = 0.11;
    sahne.environmentIntensity = 0.05;
    if (ctx.renderer) ctx.renderer.toneMappingExposure = 1.0;
    const f = sahne.fog;
    if (f) { f.color.set('#060403'); if (f.density !== undefined) f.density = 0.07; else { f.near = 2; f.far = 24; } }
    for (const a of alevler) {
      const t = zaman * 9 + a.faz, k = 0.82 + 0.1 * Math.sin(t) + 0.06 * Math.sin(t * 2.7 + 1.3) + 0.04 * Math.sin(t * 6.1);
      a.hale.scale.setScalar(a.taban.hale * k); a.yer.scale.setScalar(a.taban.yer * (0.92 + 0.08 * k));
      a.alev.scale.y = (a.alev.scale.x) * (0.85 + 0.35 * k);
      a.yer.material.opacity = 1;
    }
  }

  if (typeof window !== 'undefined') window.__zindanTest = (wx, wz) => ({ serbest: !carpti(wx, wz), y: +(yuzeyY(wx, wz) - ZINDAN_Y).toFixed(2) }); // deneme
  return {
    get icerde() { return icerde; },
    gir, cik, guncelle, yuzeyY, carpti, kameraSinir,
    get grup() { return icHazirla().grup; },
    giris: { x: gx, z: gz },
  };
}
