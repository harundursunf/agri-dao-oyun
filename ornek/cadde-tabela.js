// Cadde dükkân tabelaları: mahalle çizimindeki dükkânlı binaların (T.mahalle, T.dukkan, T.onYuz) ön yüzü 4–6 m'lik dükkânlara bölünür,
// her birine ayrı renkte tabela konur (kaynak: sürüş videoları; Ağrı Cd.'de tabelalar bitişik sıra hâlinde). Yazılar genel iş kolu
// adlarıdır, gerçek işletme adı değil. T.dukkanlar: ['ECZANE', …] verilirse o bina o adlarla başlar. Tek doku, tek çizim.
import * as THREE from './lib/three.module.js';
import { levhaCiz } from './levha-cizim.js';
import { TABELA_YER } from './vitrin-tur.js';

// [yazı, zemin, yazı rengi, alt satır]
export const IS_KOLLARI = [
  ['ECZANE', '#f4f5f2', '#c4202a'], ['MARKET', '#1f7a3f', '#ffffff', 'GIDA · İÇECEK · TEMİZLİK'], ['LOKANTA', '#1b1a19', '#e7bd55', 'ÇORBA · KEBAP · PİDE'], ['BEYAZ EŞYA', '#c4242b', '#ffffff'],
  ['GİYİM', '#18191c', '#f1efe9'], ['PASTANE', '#d3571f', '#fff6e6', 'TATLI · PASTA · DONDURMA'], ['MOBİLYA', '#e9e6de', '#2c2c2e', 'YATAK · KOLTUK · HALI'], ['TELEFON', '#1d56a8', '#ffffff', 'AKSESUAR · TAMİR'],
  ['FIRIN', '#8a4a22', '#ffe9c4'], ['BERBER', '#20242b', '#d8dde2'], ['KUAFÖR', '#6a2c66', '#ffffff'], ['EMLAK', '#f3c51d', '#1c1c1e', 'ARSA · KONUT · İŞYERİ'],
  ['SİGORTA', '#e8eef4', '#1f4f94'], ['NALBUR', '#f08a1c', '#1c1c1e', 'HIRDAVAT · BOYA'], ['KASAP', '#a51f26', '#ffffff', 'ET · SUCUK'], ['MANAV', '#3c8a34', '#ffffff'],
  ['TAVUK DÖNER', '#e2a017', '#7a1410'], ['ÇAY EVİ', '#56371f', '#f2dfb6'], ['OPTİK', '#0f6f86', '#ffffff'], ['KUYUMCU', '#1a1a1c', '#dcb24a', 'ALTIN · GÜMÜŞ'],
  ['AYAKKABI', '#efece4', '#8c2323'], ['KIRTASİYE', '#2a62b5', '#ffe14a', 'FOTOKOPİ · KİTAP'], ['HALI · PERDE', '#7b1e2f', '#f3e3c2'], ['ZÜCCACİYE', '#f1f0ec', '#1e6f63', 'ÇEYİZ · MUTFAK'],
  ['ELEKTRİK', '#1a3f77', '#ffd634', 'TESİSAT · AYDINLATMA'], ['OTO PARÇA', '#26282c', '#ff8b2b'], ['BOYA', '#e4e8ea', '#c2362b', 'YAPI MALZEMELERİ'], ['BİLGİSAYAR', '#173a5e', '#8fd0f2'],
  ['KURUYEMİŞ', '#6b3f1d', '#f8d98a'], ['TOPTAN GIDA', '#f2f1ec', '#1d6b35'], ['TERZİ', '#cfc7b6', '#3a3230'], ['KAHVALTI SALONU', '#24513a', '#f4ecd4'],
  ['ÇİÇEKÇİ', '#e9f0e4', '#a3275d'], ['SPOR GİYİM', '#101215', '#f2f2f2'], ['ÇOCUK GİYİM', '#f6d7de', '#7d2f63'], ['CAFE', '#232021', '#e8dccb'],
  ['İNŞAAT', '#d8dadb', '#15426f', 'PROJE · TAAHHÜT'], ['SU BAYİİ', '#cfe6f2', '#12589a'], ['TEKSTİL', '#ded8ca', '#352f6b', 'KUMAŞ · TUHAFİYE'], ['DİŞ KLİNİĞİ', '#f3f7f8', '#127e9e'],
];
const BICIM = { ECZANE: 'isikli', 'ÇAY EVİ': 'ahsap', 'KAHVALTI SALONU': 'ahsap', 'KURUYEMİŞ': 'ahsap', FIRIN: 'ahsap', BERBER: 'harf', KUYUMCU: 'harf', LOKANTA: 'harf', CAFE: 'harf', 'GİYİM': 'harf', 'SPOR GİYİM': 'harf', 'TERZİ': 'teneke', 'HALI · PERDE': 'harf' }; // ötekiler sırayla
const SUTUN = 4, SATIR = 10; // hücre 4:1
const rast = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

function atlas(mobil) {
  const W = mobil ? 1024 : 2048, w = W / SUTUN, h = w / 4, H = W / 2; // 10 satır × (w/4) = 0,625 W → 2'nin kuvveti için W
  const c = document.createElement('canvas'); c.width = W; c.height = H * 2;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H * 2);
  IS_KOLLARI.forEach(([yazi, zemin, renk, alt], i) => {
    const x = (i % SUTUN) * w, y = Math.floor(i / SUTUN) * h;
    levhaCiz(g, x, y, w, h, { yazi, alt, zemin, renk, bicim: BICIM[yazi] ?? ['isikli', 'harf', 'serit'][i % 3], tohum: i + 1 });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = mobil ? 2 : 8;
  return t;
}
// hücrenin iç köşeleri (kenardan 2 piksel içeride: komşu hücre sızmasın)
const hucre = (i) => { const k = 0.004, x = (i % SUTUN) / SUTUN, y = Math.floor(i / SUTUN) / (SUTUN * 4); return [x + k / SUTUN, 1 - y - 1 / (SUTUN * 4) + k / 8, x + 1 / SUTUN - k / SUTUN, 1 - y - k / 8]; };

// binalar: binaTanim değerleri. Döner: { ag, sayi, liste: [{ x, z, nx, nz, en, ad }] } ya da null (liste deneme içindir)
export function caddeTabelalari(binalar, zemin, malzemeYap, { mobil = false, kapali = null } = {}) {
  const P = [], N = [], C = [], U = [], I = [], liste = [], beyaz = [1, 1, 1], renk = new THREE.Color();
  const yuz = (a, b, c, d, n, [u0, v0, u1, v1], r) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { N.push(...n); C.push(...r); } U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  let onceki = -1;
  for (const T of binalar) {
    if (!T.mahalle || !T.dukkan || !Array.isArray(T.onYuz) || !T.caddeTabela) continue;
    const p = T.taban, n = p.length / 2; let A2 = 0, yMax = -Infinity;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; A2 += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; yMax = Math.max(yMax, zemin.y(p[i * 2], p[i * 2 + 1])); }
    const yon = A2 > 0 ? 1 : -1, ozel = (T.dukkanlar ?? []).map((ad) => IS_KOLLARI.findIndex((q) => q[0] === ad)).filter((k) => k >= 0); let sira = 0; const yerler = []; TABELA_YER.set(T, yerler); // camın içi tabelaya uysun (bina.js)
    for (const e of T.onYuz) {
      const j = (e + 1) % n; let ax = p[e * 2], az = p[e * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
      const L = Math.hypot(bx - ax, bz - az); if (L < 2.6) continue;
      const nx = (yon * (bz - az)) / L, nz = (-yon * (bx - ax)) / L; // dışa bakan yön
      // dışarıdan bakana soldan sağa: sağ = (nz, −nx)
      if ((bx - ax) * nz - (bz - az) * nx < 0) [ax, az, bx, bz] = [bx, bz, ax, az];
      const sx = (bx - ax) / L, sz = (bz - az) / L, kac = Math.max(1, Math.round((L - 0.4) / 5.1)), taban = yMax + (T.dYuk ?? 3.8);
      const pay = Array.from({ length: kac }, (_, i) => 0.8 + 0.4 * rast(ax + i * 3.1, az)), topPay = pay.reduce((a, b) => a + b, 0); let s = 0.2;
      for (let i = 0; i < kac; i++) {
        const en = ((L - 0.4) * pay[i]) / topPay, r = rast(ax + s, bz); let k = sira < ozel.length ? ozel[sira] : Math.floor(rast(az + s * 1.7, ax) * IS_KOLLARI.length); if (k === onceki) k = (k + 7) % IS_KOLLARI.length; onceki = k; sira++;
        const h = T.sacakAlti ? 0.56 : T.balkon ? 0.76 : en < 3.4 ? 0.72 : r < 0.18 ? 1.15 : 0.78 + r * 0.22, y0 = taban - (T.balkon ? 0.95 : 0.8 + (r > 0.7 ? 0.06 : 0)), y1 = y0 + h, // balkonlu binada tabela balkon döşemesinin altında biter; sacakAlti (tutak-dukkan.js): tek katlı, eğik damlı dükkânda saçağın altında
          o = 0.2 + rast(s, ax) * 0.1, a = s + 0.05, b = s + en - 0.05;
        const q = (t, y, d = o) => [ax + sx * t + nx * d, y, az + sz * t + nz * d], uv = hucre(k), om = (a + b) / 2, yari = Math.min((b - a) / 2, h * 2), n3 = [nx, 0, nz];
        if (kapali?.(ax + sx * om + nx * 0.6, az + sz * om + nz * 0.6)) { s += en; continue; } // önünde başka bina var
        const dar = (b - a) / 2 < h * 2 ? 1 : 0; // dar tabelada yazı hücresi yana sığdırılır
        yuz(q(om - yari, y0), q(om + yari, y0), q(om + yari, y1), q(om - yari, y1), n3, uv, beyaz);
        const kenar = [uv[0], uv[1], uv[0] + 0.002, uv[3]];
        if (!dar) { yuz(q(a, y0), q(om - yari, y0), q(om - yari, y1), q(a, y1), n3, kenar, beyaz); yuz(q(om + yari, y0), q(b, y0), q(b, y1), q(om + yari, y1), n3, kenar, beyaz); }
        renk.set(IS_KOLLARI[k][1]).multiplyScalar(0.6); const yan = [renk.r, renk.g, renk.b], bos = [0.5, 0.05, 0.5, 0.05];
        yuz(q(a, y1), q(b, y1), q(b, y1, 0), q(a, y1, 0), [0, 1, 0], bos, yan); yuz(q(a, y0, 0), q(b, y0, 0), q(b, y0), q(a, y0), [0, -1, 0], bos, yan);
        yuz(q(a, y0, 0), q(a, y0), q(a, y1), q(a, y1, 0), [-sx, 0, -sz], bos, yan); yuz(q(b, y0), q(b, y0, 0), q(b, y1, 0), q(b, y1), [sx, 0, sz], bos, yan);
        { const q = { x: ax + sx * om, z: az + sz * om, nx, nz, en: b - a, ad: IS_KOLLARI[k][0] }; liste.push(q); yerler.push(q); } s += en;
      }
    }
  }
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeBoundingSphere();
  const ag = new THREE.Mesh(g, malzemeYap(typeof document === 'undefined' ? null : atlas(mobil))); ag.name = 'cadde_tabela'; ag.receiveShadow = true;
  return { ag, sayi: liste.length, liste };
}
