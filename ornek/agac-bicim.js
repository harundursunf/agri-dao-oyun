// Ağaç biçimleri (yalnız geometri; malzeme ve yerleşim koy-agac.js'te). Dört tür: 0 kavak (sütun taç), 1 söğüt (sarkan sürgünler),
// 2 sokak ağacı (açık gövde, yuvarlak dağınık taç), 3 meyve ağacı (alçak dallanan, yayvan taç).
// Her ağaç: gövde ve dal boruları + dal kartları (doku/agac_dal.webp: gerçek yaprak fotoğraflarından dallar, araclar/agac-yaprak.py).
// Uzak görünüm resimleri de (doku/agac_uzak.webp, araclar/agac-uzak.mjs) bu geometriden çekilir; ikisi birbirine benzer kalır.
import * as THREE from './lib/three.module.js';

export const TURLER = [ // doğal ölçü (m): boy, taç eni; kart: dal kartının eni, boyu (m); n: kart sayısı (ayrıntı 1)
  { ad: 'kavak', boy: 13, en: 3.9, kart: [1.2, 1.6], n: 205, kabuk: 0 },
  { ad: 'sogut', boy: 8.5, en: 9.4, kart: [2.4, 3.0], n: 120, kabuk: 1 },
  { ad: 'sokak', boy: 7.2, en: 6, kart: [1.45, 1.55], n: 300, kabuk: 1 },
  { ad: 'meyve', boy: 5, en: 5.6, kart: [1.2, 1.3], n: 125, kabuk: 1 },
];
const rastgele = (tohum) => { let a = tohum >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

// iskelet: { dal: [[noktalar, r0, r1, yüz sayısı]], uc: [[yer, yön, büyüklük]] (dal kartının oturduğu yerler), orta, yari (taç elipsoidi) }
function iskelet(tur, r) {
  const T = TURLER[tur], dal = [], uc = [], ek = (p, d, b = 1) => uc.push([p, d.clone().normalize(), b]);
  const kol = (p0, d, boy, r0, r1, yuz, n, buk) => { // yönü adım adım buk'a dönen dal; noktaları döndürür
    const p = [p0.clone()], q = p0.clone(), y = d.clone().normalize();
    for (let i = 0; i < n; i++) { y.addScaledVector(buk, 1 / n).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.22)).normalize(); q.addScaledVector(y, boy / n); p.push(q.clone()); }
    dal.push([p, r0, r1, yuz]); p.son = y; return p;
  };
  if (tur === 0) {
    const g = kol(V(0, -0.3, 0), V(0, 1, 0), 12.6, 0.14, 0.02, 7, 9, V(0, 1.2, 0)), ara = (y) => { const k = Math.min(8.99, ((y + 0.3) / 12.6) * 9), i = Math.floor(k); return g[i].clone().lerp(g[i + 1], k - i); };
    for (let i = 0; i < 46; i++) {
      const t = i / 45, y = 1.3 + 10.6 * t, a = i * 2.4 + r() * 0.8, prof = Math.min(1, 0.55 + t * 2.2) * Math.pow(1 - t, 0.62) + 0.05, boy = (0.75 + 2.2 * prof) * (0.8 + r() * 0.4), eg = 0.42 + 0.14 * (1 - t);
      const p = kol(ara(y), V(Math.cos(a) * eg, 1, Math.sin(a) * eg), boy, 0.045 * prof + 0.012, 0.008, 3, 2, V(0, 0.35, 0));
      for (const [k, b] of [[0.35, 0.85], [0.7, 1], [1, 0.9]]) { const s = k * 2, j = Math.min(1, Math.floor(s)); ek(p[j].clone().lerp(p[j + 1], s - j), V(Math.cos(a) * (0.35 + r() * 0.5), 1, Math.sin(a) * (0.35 + r() * 0.5)), b * (0.6 + 0.5 * prof)); }
    }
    for (let i = 0; i < 8; i++) ek(V((r() - 0.5) * 0.12, 10.6 + i * 0.2, (r() - 0.5) * 0.12), V((r() - 0.5) * 0.22, 1, (r() - 0.5) * 0.22), 0.66);
    return { dal, uc, orta: V(0, 6.6, 0), yari: V(1.7, 6.2, 1.7) };
  }
  // öbür üçü: gövde → ana dallar → taç kabuğundaki hedeflere uzanan ince dallar (hedef en yakın dal noktasına bağlanır: taç yuvarlak, kışın da bütün)
  const A = [null,
    { govde: 2.5, r: [0.4, 0.28], orta: V(0, 4.7, 0), yari: V(4.2, 3.5, 4.2), ana: 8, hedef: 64, ic: [0.72, 0.98], alt: -0.05 },
    { govde: 2.3, r: [0.13, 0.095], orta: V(0, 4.55, 0), yari: V(2.55, 2.35, 2.55), ana: 7, hedef: 58, ic: [0.5, 0.95], alt: -0.85 },
    { govde: 1.0, r: [0.15, 0.12], orta: V(0, 2.75, 0), yari: V(2.4, 1.95, 2.4), ana: 6, hedef: 50, ic: [0.5, 0.95], alt: -0.7 }][tur];
  const g = kol(V(0, -0.3, 0), V((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12), A.govde + 0.3, A.r[0], A.r[1], 7, 3, V(0, 0.25, 0)), tepe = g.at(-1), dugum = [];
  for (let i = 0; i < A.ana; i++) { // sonuncusu ortadan yukarı
    const son = i === A.ana - 1, a = i * 2.4 + r() * 0.5, yk = son ? 0.62 : [0.12, 0.42, -0.12][i % 3] + r() * 0.12, ya = son ? 0.08 : Math.sqrt(1 - yk * yk) * 0.6, h = V(A.orta.x + Math.cos(a) * A.yari.x * ya, A.orta.y + A.yari.y * yk, A.orta.z + Math.sin(a) * A.yari.z * ya);
    const d = h.clone().sub(tepe), L = d.length(); d.normalize(); const yat = V(d.x, 0, d.z), p = kol(tepe.clone().add(V(0, son ? 0 : -r() * 0.25, 0)), d.clone().addScaledVector(yat, -0.25).add(V(0, 0.25, 0)), L * 1.03, A.r[1] * 0.72, A.r[1] * 0.26, 5, 4, yat.multiplyScalar(0.35));
    p.forEach((q, k) => k && dugum.push(q));
  }
  const topak = Array.from({ length: 9 }, () => { const y = A.alt + (0.95 - A.alt) * r(), a = r() * TAU, k = Math.sqrt(1 - y * y); return V(Math.cos(a) * k, y, Math.sin(a) * k); }); // tacın öbekleri: siluet düz top gibi olmasın
  for (let i = 0; i < A.hedef; i++) {
    const y = A.alt + (1 - A.alt) * ((i + r()) / A.hedef), a = i * 2.39996 + r() * 0.5, k = Math.sqrt(Math.max(0, 1 - y * y)), e = V(Math.cos(a) * k, y, Math.sin(a) * k), top = Math.max(...topak.map((q) => q.dot(e)));
    const uz = (A.ic[0] + (A.ic[1] - A.ic[0]) * Math.sqrt(r())) * (0.8 + 0.24 * Math.max(0, (top - 0.7) / 0.3)), h = e.clone().multiplyScalar(uz).multiply(A.yari); if (tur === 2) { const dar = 1.06 - 0.42 * Math.max(0, y) ** 1.3 - 0.16 * Math.max(0, -y); h.x *= dar; h.z *= dar; h.y *= y > 0 ? 1.14 : 1; } h.add(A.orta); // sokak ağacı: tepesi sivrilen yumurta taç
    let en = dugum[0], enD = 1e9; for (const q of dugum) { const m = q.distanceToSquared(h) + (q.y > h.y ? 1.5 : 0); if (m < enD) { enD = m; en = q; } }
    const d = h.clone().sub(en), L = Math.max(0.3, d.length()), p = kol(en, d.normalize().add(V(0, 0.25, 0)), L, 0.03 * (tur === 1 ? 1.6 : 1), 0.009, 3, 2, V(0, -0.25, 0)), yat = V(e.x, 0, e.z); if (yat.lengthSq() < 1e-4) yat.set(1, 0, 0); yat.normalize();
    if (tur === 1) { // sürgün, taç yüzeyi boyunca dışarı kıvrılıp sarkar
      for (let m = 0; m < 2; m++) { const c = a + (r() - 0.5) * 1.8, tepede = Math.max(0, y - 0.25); ek(h.clone().add(V(0, 0.25 - m * 0.9, 0)), V(Math.cos(c) * (0.12 + tepede * 1.5), -1 + tepede * 0.75, Math.sin(c) * (0.12 + tepede * 1.5)), 0.72 + r() * 0.35); }
    } else for (let m = 0; m < 3; m++) { const c = r() * TAU, q = m === 2 ? p[1] : p[2]; ek(q, V(e.x * 0.9 + Math.cos(c) * 0.7, e.y * 0.7 + 0.35 + (r() - 0.5) * 0.5, e.z * 0.9 + Math.sin(c) * 0.7), (m === 2 ? 0.75 : 0.85) + r() * 0.3); }
  }
  return { dal, uc, orta: A.orta, yari: A.yari };
}

// birim ağaç: boy 1, taç eni 1 (örnek ölçeği en, boy, en). ayrinti: kart sayısı çarpanı (kart buna göre büyür, taç dolu kalır); yuz: boru yüz azaltma
// nitelikler: position, normal (yaprakta taç merkezinden dışarı), uv (agac_dal atlası, yaz satırı), color (iç gölge), aYap (1 yaprak kartı, 0 kabuk)
export function agacGeometrisi(tur, { tohum = 1, ayrinti = 1, ince = true } = {}) {
  const T = TURLER[tur], r = rastgele(tohum * 977 + tur * 131), K = iskelet(tur, r), P = [], N = [], U = [], C = [], Y = [], I = [], ex = V(0, 0, 0), ey = V(0, 0, 0), t = V(0, 0, 0), n = V(0, 0, 0);
  const u0 = (1922 + T.kabuk * 64) / 2048, u1 = u0 + 60 / 2048;
  for (const [p, r0, r1, yuz] of K.dal) {
    if (!ince && yuz <= 3) continue; const b0 = P.length / 3, S = ince ? yuz : Math.max(3, yuz - 3);
    p.forEach((q, i) => {
      t.copy(p[Math.min(i + 1, p.length - 1)]).sub(p[Math.max(i - 1, 0)]).normalize(); ex.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); ey.crossVectors(t, ex); const k = i / (p.length - 1), rr = (r0 + (r1 - r0) * k) * (i === 0 && yuz >= 7 ? 1.45 : 1), ic = 0.62 + 0.38 * Math.max(0, 1 - q.y / (T.boy * 0.45));
      for (let s = 0; s <= S; s++) { const a = (s / S) * TAU; n.copy(ex).multiplyScalar(Math.cos(a)).addScaledVector(ey, Math.sin(a)); P.push(q.x + n.x * rr, q.y + n.y * rr, q.z + n.z * rr); N.push(n.x, n.y, n.z); U.push(u0 + (u1 - u0) * Math.abs(((s / S) * 2) % 2 - 1), 0.02 + 0.96 * k); C.push(ic, ic, ic); Y.push(0); }
    });
    for (let i = 0; i < p.length - 1; i++) for (let s = 0; s < S; s++) { const a = b0 + i * (S + 1) + s, b = a + S + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const sayi = Math.round(T.n * ayrinti), buyut = (tur === 2 ? 0.74 : 0.94) / Math.sqrt(Math.min(1.6, tur === 2 ? Math.max(0.72, ayrinti) : ayrinti)), cu = (tur * 480 + 3) / 2048, cw = 474 / 2048, sark = tur === 1;
  for (let i = 0; i < sayi; i++) {
    const [p, d, b] = K.uc[Math.floor(((i + 0.5) / sayi) * K.uc.length + r() * 0.5) % K.uc.length], w = T.kart[0] * b * buyut * (0.85 + r() * 0.3), h = T.kart[1] * b * buyut * (0.85 + r() * 0.3), a = r() * TAU, ayna = r() < 0.5;
    ex.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(); ey.crossVectors(d, ex); const yan = ex.clone().multiplyScalar(Math.cos(a)).addScaledVector(ey, Math.sin(a)), dik = V(0, 0, 0).crossVectors(yan, d), b0 = P.length / 3;
    // Aynı daldaki yapraklar birlikte aydınlanır. Dıştaki sürgünler açık, içteki dallar serin tonda.
    // Kartlar küçülünce güneşin geçeceği boşluklar ve ağacın kendi dalları görünür.
    const p0 = p.clone().addScaledVector(d, sark ? 0 : -h * 0.22);
    const dalTonu = 0.5 + 0.5 * Math.sin(a * 9.0 + i * 2.4);
    for (let j = 0; j < 3; j++) for (let s = 0; s < 2; s++) { // boyuna iki parça, ortası hafif bombeli (yandan da incelmez)
      const v = j / 2, q = p0.clone().addScaledVector(d, v * h).addScaledVector(yan, (s - 0.5) * w).addScaledVector(dik, (v * (1 - v) * 4 - 0.5) * h * 0.13);
      n.set(q.x - K.orta.x, q.y - K.orta.y, q.z - K.orta.z).divide(K.yari); const uz = n.length(), ic = Math.min(1, 0.42 + 0.62 * Math.min(1, uz) ** 1.6) * (0.86 + 0.14 * Math.max(-1, Math.min(1, n.y))); n.y += 0.35; n.normalize();
      P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); U.push(cu + cw * (ayna ? 1 - s : s), sark ? 0.998 - v * 0.496 : 0.502 + v * 0.496); const acik = ic * (0.66 + dalTonu * 0.76) * (0.74 + 0.55 * v);
      C.push(acik * (0.93 + dalTonu * 0.18), acik, acik * (1.05 - dalTonu * 0.19)); Y.push(1);
    }
    for (let j = 0; j < 2; j++) { const q = b0 + j * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  }
  let ust = 0, yar = 0; for (let i = 0; i < P.length; i += 3) { ust = Math.max(ust, P[i + 1]); yar = Math.max(yar, Math.abs(P[i]), Math.abs(P[i + 2])); }
  for (let i = 0; i < P.length; i += 3) { P[i] /= yar * 2; P[i + 1] /= ust; P[i + 2] /= yar * 2; }
  const g = new THREE.BufferGeometry(); for (const [ad, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['aYap', Y, 1]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(a, k));
  g.setIndex(I); return g;
}
// uzak görünüm atlası (2048×1024: sol yarı yaz, sağ yarı kış): türün hücreleri [x, y, en, boy] (px, üstten)
export const UZAK = [0, 1, 2, 3].map((tur) => Array.from({ length: tur === 1 ? 2 : 4 }, (_, i) => tur === 0 ? [i * 128, 512, 128, 512] : tur === 1 ? [512 + i * 256, 512, 256, 256] : tur === 2 ? [i * 256, 0, 256, 256] : [i * 256, 256, 256, 256]));
export const UZAK_PAY = 1.12; // hücre ağacın eninden bu kadar geniş (uçtaki dallar kesilmesin)
