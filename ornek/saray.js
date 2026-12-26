// İshak Paşa Sarayı (2026-12-22, baştan): kullanıcının iki videosundaki yapı. Dış surlar, ana taçkapı, 1. ve 2. avlu, selamlık
// cephesi, türbe, cami (kubbe, minare), harem taçkapısı, koruma çatıları ve batı terası burada; oda içleri saray-ic.js'te.
// Yerel çerçeve: +X kuzey, +Z doğu (ana kapı), y = 1. avlu döşemesinden yükseklik. Ölçüler: OSM dış halkası, uydu ve video kareleri.
import * as THREE from './lib/three.module.js';
import { C, Ag, OLCEK, rastgele, yuzE, dislikUst, donel, sutunce, kavsara, camTonoz, acikKemer, yuzKutu, kayaUcgenleri, kesmeTasDokusu, TAS_U } from './saray-ag.js';
import { takimKur, K, GOLGE, SOLUK, HAM, BLOK, BAZALT, BAZALT2, KOYU, DOSEME, ICDOSEME, KUBBE, TURUNCU, KULAH, CELIK, CELIKKOYU, DEMIR, MAVI,
  Yuz, acikCizgi, oteleC, tepeY, duvar, yuzeyP, yanak, levha, silmeYol, silmeDuz, kutuY, kabartma, kabartmaSerit } from './saray-kur.js';
import { AZIMUT, MRK, KOT, TERAS_KOT, dunyaya, yerele, icindePoli } from './saray-yer.js';
import { icMekanKur } from './saray-ic.js';
export { Ag, C, OLCEK, acikKemer, yuzKutu, kayaUcgenleri, rastgele, kesmeTasDokusu };

const AVLU2 = 0.4, HAREM = 1.2; // döşeme kotları
export function sarayKur(saray, zemin, malzeme, PALET, { mobil = false } = {}) {
  void PALET; void zemin;
  const T = takimKur(malzeme, { mobil }), { N, sur, kafes, koyu, cerceve, SILME, pencere, ham, patla, carp, carpKutu, der } = T;
  const D = T.kume('dis'), t = D.tas, o = D.oyma, me = D.metal;
  const yatay = (ag, P, y, renk, alt = false) => { const tri = THREE.ShapeUtils.triangulateShape(P.map((q) => new THREE.Vector2(q[0], q[1])), []); for (const [a, b, c] of tri) { const V = [P[a], P[b], P[c]].map((q) => [q[0], y, q[1]]), n = ag._nor(...V); if ((n[1] < 0) !== alt) V.reverse(); ag.ucgen(...V, renk); } };
  const kutuM = (ag, x0, y0, z0, x1, y1, z1, r, ust = r, alt = false) => ag.kutu([Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], r, ust, alt);
  const bazalt = (F, u0, u1, v0, v1, d = 0.06) => ham(t, () => kutuY(t, F, u0, u1, v0, v1, 0, d, BAZALT, { alt: false }));
  // kaş kemerli çerçeveli pencere (selamlık): niş, oyma çerçeve, lento kuşağı, alınlık. Duvar deliğini döndürür
  const kasPencere = (F, u, v0, { w = 1.9, h = 2.1, pw = 1.14, ph = 1.55, pv = 0.36, d = 0.2, band = 'orgu', bandEn = null, acik = false, k = 0.95, lento = true, alinlik = 'alinlik', cift = false } = {}) => {
    const c = oteleC(acikCizgi(w, h, 'kas', { k, n: N(8) }), u, v0), p = oteleC(acikCizgi(pw, ph), u, v0 + pv), b = bandEn ?? Math.max(0.12, (w - pw) / 2 - 0.2), ust = v0 + pv + ph;
    yanak(t, F, c, 0, -d, K); yuzeyP(t, F, c, [p], K, -d); yanak(t, F, p, -d, -d - 0.5, SOLUK);
    cerceve(t, F, p, [[0, -d], [0.012, -d + 0.05], [0.12, -d + 0.05], [0.15, -d]], SOLUK, { kapali: true });
    const s0 = u - w / 2 + 0.03, s1 = u + w / 2 - 0.03, n = Math.max(2, Math.round((ust - v0) / (b * 1.05)));
    for (const [a0, a1] of [[s0, s0 + b], [s1 - b, s1]]) kabartma(o, F, a0, a1, v0 + 0.03, ust + 0.16, band, K, { d: -d + 0.03, tekrar: [1, Math.max(1, Math.round(n / 1.6))] });
    kabartma(o, F, s0 + b, s1 - b, v0 + 0.03, v0 + pv - 0.16, 'zencerek', K, { d: -d + 0.03, tekrar: [2, 1] });
    if (lento) kabartma(o, F, s0, s1, ust + 0.17, ust + 0.41, 'zencerek', K, { d: -d + 0.05, tekrar: [3, 1] });
    const tz = tepeY(c) - 0.12, aw = Math.min(0.5, w * 0.27); if (alinlik) kabartma(o, F, u - aw, u + aw, ust + 0.44, Math.min(tz, ust + 0.44 + aw * 1.7), alinlik, K, { d: -d + 0.03, der: der(0.05), nu: 8, nv: 7 });
    cerceve(t, F, c, SILME.ince, SOLUK); if (cift) cerceve(t, F, c, [[0.17, 0], [0.2, 0.05], [0.27, 0.05], [0.3, 0]], K);
    kafes(D, F, u - pw / 2, u + pw / 2, v0 + pv, ust, -d - 0.12); if (!acik) koyu(D, F, p, -d - 0.5);
    return { c, tip: 'kor', der: 0.001 };
  };
  const panel = (F, u, v0, w, h, ad, { cer = 0.12, derin = 0.06, dd = 0.07, nu = 12, nv = 20, kemer = null, tek = [1, 1] } = {}) => { // çerçeve içinde kabartma levha (yüze bindirilir)
    const c = oteleC(kemer ? acikCizgi(w, h - w * 0.55, kemer, { n: N(6) }) : acikCizgi(w, h), u, v0);
    cerceve(t, F, c, [[-0.02, derin * 0.2], [0, derin], [cer * 0.6, derin], [cer, 0]], SOLUK, { kapali: true });
    kabartma(o, F, u - w / 2 + 0.02, u + w / 2 - 0.02, v0 + 0.02, v0 + h - (kemer ? w * 0.12 : 0.02), ad, K, { d: 0.02, der: der(dd), nu, nv, tekrar: tek });
  };
  const bilgi = (x, z, yon, y0) => { // bilgi levhası: beyaz, üstü kırmızı, altı mavi
    const F = new Yuz(x - Math.cos(yon) * 0.68, z + Math.sin(yon) * 0.68, x + Math.cos(yon) * 0.68, z - Math.sin(yon) * 0.68, y0), B = (u0, u1, v0, v1, d0, d1, r) => { kutuY(me, F, u0, u1, v0, v1, d0, d1, r, { alt: false }); me.dortgen(F.P(u1, v0, d0), F.P(u0, v0, d0), F.P(u0, v1, d0), F.P(u1, v1, d0), r); };
    B(-0.08, 1.44, 0, 0.36, -0.14, 0.16, C(0.07, 0.17, 0.24)); B(0, 1.36, 0.36, 2.16, -0.05, 0.05, C(0.66, 0.66, 0.63)); B(0, 1.36, 2.16, 2.24, -0.055, 0.055, C(0.34, 0.02, 0.05));
    for (let i = 0; i < 9; i++) me.dortgen(...[[0.16, 0.72 + i * 0.12], [1.2 - (i % 3) * 0.12, 0.72 + i * 0.12], [1.2 - (i % 3) * 0.12, 0.76 + i * 0.12], [0.16, 0.76 + i * 0.12]].map((q) => F.P(q[0], q[1], 0.054)), C(0.34, 0.33, 0.32));
  };
  // çelik koruma çatısı parçaları
  const panjur = (F, u0, u1, v0, v1, d = 0) => { me.dortgen(F.P(u0, v0, d), F.P(u1, v0, d), F.P(u1, v1, d), F.P(u0, v1, d), C(0.42, 0.44, 0.45)); const n = Math.round((v1 - v0) / (mobil ? 0.4 : 0.2)); for (let i = 0; i < n; i++) { const v = v0 + ((v1 - v0) * i) / n; me.dortgen(F.P(u0, v, d + 0.07), F.P(u1, v, d + 0.07), F.P(u1, v + 0.13, d + 0.015), F.P(u0, v + 0.13, d + 0.015), CELIK); } };
  const camLevha = (P4) => D.cam.dortgen(...P4, C(1));
  const kiris = (x0, y0, z0, x1, y1, z1, r = CELIK) => kutuM(me, x0, y0, z0, x1, y1, z1, r, r, true);

  // ================= Dış surlar =================
  // Alttaki moloz duvar + bazalt kuşak + üstteki kesme taş cephe. pen: { v, w, h, u: [...] }
  const disCephe = (a, b, ust, alt, { bz = -0.5, kal = 1.4, pen = null, slit = 0, slitV = -3.5, pat = 0, dis = 0.12, tohum = 5, oyna = 0.2, ek = {} } = {}) => {
    const F0 = new Yuz(a[0], a[1], b[0], b[1]), L = F0.L, U = typeof ust === 'number' ? dislikUst(0, L, ust, oyna, tohum, 1.7) : ust, delik = [];
    patla(t, pat, () => {
      if (pen) for (const u of pen.u) delik.push(pencere(D, F0, u, pen.v, pen.w, pen.h, { der: 0.55, kapali: !pen.acik, tip: pen.tip ?? 'duz' }));
      sur(D, a, b, kal, bz, U, { delik, ...ek });
    });
    const F = F0.kay(dis), dm = [];
    for (let i = 0; i < slit; i++) { const u = ((i + 0.5) / slit) * L, c = oteleC(acikCizgi(0.38, 0.6), u, slitV + ((i * 37) % 5) * 0.16); dm.push(c); yanak(D.moloz, F, c, 0, -0.4, K); koyu(D, F, c, -0.4); }
    duvar(D.moloz, F, -dis, L + dis, alt, bz, dm, K); ham(t, () => silmeDuz(t, F0, 0, L, bz, [[-0.32, dis], [-0.3, dis + 0.05], [0, dis + 0.05], [0.04, 0]], BAZALT)); return F0;
  };
  const aralik = (L, n, bas = 1.6, son = bas) => Array.from({ length: n }, (_, i) => bas + ((L - bas - son) * i) / Math.max(1, n - 1));
  { // doğu cephesi (meydana bakan): güney kolu kızıl, kuzey kolu onarılmış krem
    patla(t, (q) => -0.12 + q[1] * 0.085, () => sur(D, [-16.4, 62.4], [-0.3, 62.05], 2.3, -1.2, dislikUst(0, 16.1, 6.6, 0.24, 3, 2.2)));
    patla(t, -0.42, () => { const F = sur(D, [9.5, 61.8], [33.4, 59], 2.2, -1, dislikUst(0, 24.06, 5.9, 0.4, 8, 1.3)); duvar(D.moloz, F.kay(0.1), 9, 24.2, -11, -1, [], K); ham(t, () => silmeDuz(t, F, 9, 24.1, -1, [[-0.3, 0.1], [-0.28, 0.16], [0, 0.16], [0.04, 0]], BAZALT)); });
  }
  // kuzey yüzü (dere tarafı): moloz bodrum üstünde pencere sıralı kesme taş
  disCephe([33.4, 59], [33.25, -7.4], 5.9, -12, { pen: { v: 2.1, w: 0.95, h: 1.35, u: aralik(66.4, 15, 3) }, slit: N(16), pat: -0.05, tohum: 12, kal: 1 });
  // güney yüzü: 1. avlu suru (sağır), kırık köşe, güney kanadının pencereli cephesi
  patla(t, -0.12, () => { const F = sur(D, [-18.9, 24], [-16.4, 62.4], 1.7, -1.6, [[0, 5.0], [9, 5.35], [9, 5.5], [21, 5.9], [21, 6.1], [38.48, 6.6]]); duvar(D.moloz, F.kay(0.12), 0, 26, -7.5, -1.55, [], K); ham(t, () => silmeDuz(t, F, 0, 26, -1.55, [[-0.35, 0.12], [-0.33, 0.17], [0, 0.17], [0.04, 0]], BAZALT)); });
  disCephe([-33.4, -7], [-18.9, 24], [[0, 4.5], [7, 4.5], [7, 4.75], [16, 4.75], [16, 4.9], [34.22, 5.0]], -11, { pen: { v: 0.75, w: 0.92, h: 1.25, u: [3, 5.6, 8.2, 11.6, 14.2, 16.8, 22, 24.6, 29, 31.4] }, slit: 7, slitV: -2.6, pat: 0.1, kal: 1.5 });
  disCephe([-33.1, -20.7], [-33.4, -7], [[0, 3.4], [2.4, 3.4], [2.4, 4.3], [13.7, 4.5]], -13, { pen: { v: 0.75, w: 0.92, h: 1.25, u: [2.4, 5.4, 8.4, 11.4] }, slit: 3, slitV: -3, pat: 0.05, kal: 1.5 });
  disCephe([-12.6, -20.7], [-33.1, -20.7], [[0, 5.2], [3, 5.2], [3, 4.4], [8, 4.4], [8, 3.6], [20.5, 3.4]], -13, { pen: { v: 0.9, w: 0.8, h: 1.1, u: [5, 9, 13, 17] }, kal: 1.2 });
  // haremin dış yüzleri: yüksek moloz bodrum + 10'lu pencere sırası
  const hp = (L, n) => ({ v: 4.5, w: 0.95, h: 1.55, u: aralik(L, n, 2.4), acik: true });
  disCephe([-12.5, -62.4], [-12.5, -20.7], 8.5, -16, { bz: 0, pen: hp(41.7, 11), slit: 9, slitV: -2.6, pat: 0.06, tohum: 31, kal: 1.3 });
  disCephe([25.9, -61.3], [-12.5, -62.4], 8.5, -18, { bz: 0, pen: hp(38.4, 10), slit: 8, slitV: -3, pat: -0.08, tohum: 32, kal: 1.3 });
  disCephe([25.4, -18.6], [25.9, -61.3], 8.5, -16, { bz: 0, pen: hp(42.7, 11), slit: 9, slitV: -3.2, pat: 0.08, tohum: 33, kal: 1.3 });
  // batı terası: alçak kota oturan çimenli set ve dış suru
  { const P = [[27, -61], [23.5, -91.5], [-37.8, -61.8], [-34.4, -20.6]];
    for (let i = 0; i < 3; i++) { const F = new Yuz(...P[i], ...P[i + 1]), L = F.L, U = dislikUst(0, L, -5.7, 0.5, 60 + i, 1.8), I = F.ters().kay(1.3); duvar(D.sur, F, 0, L, -19, U, [], K); duvar(D.sur, I, 0, L, -7.4, U.map((q) => [L - q[0], q[1]]).reverse(), [], K); for (let k = 1; k < U.length; k++) t.dortgen(F.P(U[k - 1][0], U[k - 1][1], 0), F.P(U[k][0], U[k][1], 0), F.P(U[k][0], U[k][1], -1.3), F.P(U[k - 1][0], U[k - 1][1], -1.3), GOLGE); }
    ham(D.moloz, () => yatay(D.moloz, [...P, [-12.4, -20.6], [-12.4, -62.6], [26, -61.5]], TERAS_KOT, C(0.155, 0.135, 0.065))); }

  // ================= Ana taçkapı =================
  { const F = yuzE('+Z', 63.3, -0.3, 9.5), uc = 4.9, H = 10.6, R = -0.42, gk = (q) => Math.min(0.55, -0.3 + q[1] * 0.2);
    patla(t, gk, () => { patla(o, gk, () => {
      const dK = oteleC(acikCizgi(5.7, 5.7, 'sivri', { k: 1.2, n: N(12) }), uc, -0.1), nK = oteleC(acikCizgi(3.7, 5.05, 'sivri', { k: 1.25, n: N(10) }), uc, -0.1), kp = oteleC(acikCizgi(2.2, 1.95, 'yuvarlak', { n: N(9) }), uc, 0);
      const U = [[0, 10.2], [0.7, 10.2], [0.7, 10.6], [8.9, 10.6], [8.9, 10.35], [9.8, 10.35]];
      duvar(t, F, 0, 9.8, -0.8, U, [dK], K); yanak(t, F, dK, 0, R, K); yuzeyP(t, F, dK, [nK], K, R); yanak(t, F, nK, R, -2.4, GOLGE); yuzeyP(t, F, nK, [kp], K, -2.4);
      cerceve(t, F, dK, SILME.orta, SOLUK); cerceve(t, F, nK, [[0, R], [0.03, R + 0.12], [0.13, R + 0.17], [0.22, R + 0.1], [0.3, R + 0.1], [0.36, R]], SOLUK);
      // oyma kemer kuşağı (dış kemerin içinde)
      const ic = oteleC(acikCizgi(4.62, 5.66, 'sivri', { k: 1.2, n: N(12) }), uc, -0.1), ds = oteleC(acikCizgi(5.6, 5.7, 'sivri', { k: 1.2, n: N(12) }), uc, -0.1);
      kabartmaSerit(o, F, ic.slice(2), ds.slice(2), 'yildiz', K, { d: R + 0.05, boy: 0.52 }); silmeYol(t, F, ic.slice(2), [[-0.03, R], [-0.02, R + 0.08], [0.05, R + 0.08], [0.07, R + 0.04]], SOLUK);
      // mukarnas kavsara
      kavsara(t, F, uc, 3.75, 3.62, 3.35, 1.98, mobil ? 6 : 9, K, { d0: R - 0.02, hucre: mobil ? 7 : 11, sarkit: 0.55 });
      for (const s of [-1, 1]) { sutunce(t, F, uc + s * 2.12, R + 0.1, 0.95, 4.6, 0.13, K, { n: N(10) }); sutunce(t, F, uc + s * 1.72, R - 0.12, 0.95, 4.0, 0.1, K, { n: N(10) });
        const Y = s < 0 ? new Yuz(...((q) => [q[0], q[2]])(F.P(uc - 1.85, 0, R)), ...((q) => [q[0], q[2]])(F.P(uc - 1.85, 0, -2.4))) : new Yuz(...((q) => [q[0], q[2]])(F.P(uc + 1.85, 0, -2.4)), ...((q) => [q[0], q[2]])(F.P(uc + 1.85, 0, R))); // niş yan yüzleri: oyma pano
        panel(Y, 1.0, 1.7, 0.62, 2.0, 'sarmasik', { nu: 8, nv: 18, tek: [1, 3], dd: 0.05 }); }
      // kapı: yuvarlak kemerli söve, demir kafesli çelik kanatlar (sağ kanat açık)
      cerceve(t, F, kp, [[0, -2.4], [0.03, -2.3], [0.16, -2.3], [0.2, -2.4]], SOLUK); yanak(t, F, kp, -2.4, -3.3, SOLUK);
      const kanat = (G, w, ters) => { const kol = (u0, u1, v0, v1) => { kutuY(me, G, u0, u1, v0, v1, -0.03, 0.03, MAVI); me.dortgen(G.P(u1, v0, -0.03), G.P(u0, v0, -0.03), G.P(u0, v1, -0.03), G.P(u1, v1, -0.03), MAVI); }; const ym = (u) => { const x = ters ? w - u : u; return 1.95 + Math.sqrt(Math.max(0, 1.1 * 1.1 - (1.1 - x) * (1.1 - x))); };
        kol(0, 0.07, 0.04, ym(0.05)); kol(w - 0.09, w, 0.04, ym(w - 0.05)); kol(0, w, 0.04, 0.5); kol(0, w, 1.0, 1.1); for (let i = 0; i < 6; i++) { const u0 = (w * i) / 6, u1 = (w * (i + 1)) / 6, y0 = ym(u0), y1 = ym(u1); D.demir.dortgen(G.P(u0, 0.5, 0), G.P(u1, 0.5, 0), G.P(u1, y1, 0), G.P(u0, y0, 0), C(0.10, 0.145, 0.18), [[u0 / 0.115, 0.5 / 0.115], [u1 / 0.115, 0.5 / 0.115], [u1 / 0.115, y1 / 0.115], [u0 / 0.115, y0 / 0.115]]); } };
      const ka = F.P(uc - 1.08, 0, -2.75), kb = F.P(uc, 0, -2.75), ma = F.P(uc + 1.06, 0, -2.8), mb = F.P(uc + 0.96, 0, -3.88); kanat(new Yuz(ka[0], ka[2], kb[0], kb[2]), 1.08, false); kanat(new Yuz(mb[0], mb[2], ma[0], ma[2]), 1.08, true);
      // yan ayaklar: ikiz sütunceler, geometrik oyma pano, küçük mukarnas, üst kat panosu
      for (const s of [-1, 1]) { const m = uc + s * 3.88, u0 = Math.min(uc + s * 2.92, uc + s * 4.9), u1 = Math.max(uc + s * 2.92, uc + s * 4.9);
        for (const x of [2.98, 4.44, 4.74]) { sutunce(t, F, uc + s * x, 0.1, 1.62, 5.15, 0.145, K, { n: N(12), kaide: 0.4, baslik: 0.36 }); sutunce(t, F, uc + s * x, 0.07, 5.62, 9.5, 0.12, K, { n: N(10), kaide: 0.25, baslik: 0.25 }); }
        panel(F, m, 1.85, 0.7, 2.6, 'yildiz', { tek: [1, 3], nu: 9, nv: 12, dd: 0.05 }); kavsara(t, F, m, 4.55, 0.86, 0.55, 0.16, 2, SOLUK, { d0: 0.18, hucre: 5, sarkit: 0.3 });
        ham(t, () => { kutuY(t, F, u0 - (s < 0 ? 0.42 : 0.1), u1 + (s < 0 ? 0.1 : 0.42), -0.8, 0.52, 0, 0.44, BAZALT); });
        patla(t, -0.4, () => { silmeDuz(t, F, u0 - (s < 0 ? 0.3 : 0), u1 + (s < 0 ? 0 : 0.3), 0.52, [[0, 0.36], [0.34, 0.36], [0.5, 0.27], [0.58, 0.33], [0.72, 0.31], [0.84, 0.2], [0.98, 0.22], [1.1, 0.04], [1.14, 0]], SOLUK); });
        silmeDuz(t, F, u0 - (s < 0 ? 0.12 : 0), u1 + (s < 0 ? 0 : 0.12), 5.15, [[0, 0.1], [0.1, 0.3], [0.2, 0.33], [0.26, 0.24], [0.4, 0.26], [0.47, 0.08], [0.5, 0]], SOLUK);
        kabartma(o, F, m - 0.42, m + 0.42, 5.78, 6.5, 'alinlik', K, { d: 0.03, der: der(0.07), nu: 9, nv: 8 }); panel(F, m, 6.85, 0.62, 2.3, 'duz', { kemer: 'sivri', dd: 0, nu: 1, nv: 1 });
        silmeDuz(t, F, u0 - (s < 0 ? 0.1 : 0), u1 + (s < 0 ? 0 : 0.1), 9.5, [[0, 0.04], [0.1, 0.24], [0.22, 0.26], [0.3, 0.08], [0.34, 0]], SOLUK); }
      // geçidin arkası ve gövdenin yanları
      const ar = F.ters().kay(5.7), g2 = oteleC(acikCizgi(3.1, 2.6, 'basik', { n: N(8) }), 4.9, 0);
      duvar(t, ar, 0, 9.8, -0.6, [[0, 10.2], [2, 10.2], [2, 9.7], [6, 9.7], [6, 10.3], [9.8, 10.3]], [g2], K); yanak(t, ar, g2, 0, -2.4, GOLGE); yuzeyP(t, ar, g2, [kp.map((q) => [9.8 - q[0], q[1]]).reverse()], K, -2.4); cerceve(t, ar, g2, SILME.orta, SOLUK);
      duvar(t, yuzE('-X', -0.3, 57.6, 63.3), 0, 5.7, -0.6, 10.2, [], K); duvar(t, yuzE('+X', 9.5, 63.3, 57.6), 0, 5.7, -0.6, 10.3, [], K); yatay(t, [[-0.3, 57.6], [9.5, 57.6], [9.5, 63.3], [-0.3, 63.3]], 10.18, SOLUK);
      silmeDuz(t, yuzE('+X', 9.5, 63.3, 57.6), 0, 5.7, 5.15, [[0, 0.02], [0.1, 0.2], [0.4, 0.18], [0.5, 0]], SOLUK); silmeDuz(t, yuzE('-X', -0.3, 57.6, 63.3), 0, 5.7, 5.15, [[0, 0.02], [0.1, 0.2], [0.4, 0.18], [0.5, 0]], SOLUK);
      for (const [y, x, a, b] of [['+X', 9.5, 63.3, 57.6], ['-X', -0.3, 57.6, 63.3]]) ham(t, () => kutuY(t, yuzE(y, x, a, b), 0, 5.7, -0.6, 0.52, 0, 0.3, BAZALT)); }); });
    ham(t, () => { t.S = 1.6; yatay(t, [[-1.2, 60.8], [10.4, 60.8], [10.4, 64.4], [-1.2, 64.4]], 0.035, BAZALT2); yatay(t, [[3.2, 57], [6, 57], [6, 61], [3.2, 61]], 0.04, DOSEME); t.S = OLCEK.tas; });
    // koruma çatısı: panjurlu çelik kasa ve taşan cam-çelik tabla
    for (const [y, x, a, b] of [['+Z', 63.0, 0.1, 9.1], ['-Z', 57.9, 9.1, 0.1], ['+X', 9.1, 63, 57.9], ['-X', 0.1, 57.9, 63]]) { const G = yuzE(y, x, a, b); panjur(G, 0, G.L, 10.75, 11.55); kutuY(me, G, 0, G.L, 10.6, 10.78, -0.1, 0.12, CELIK); }
    kiris(-0.9, 11.55, 56.9, 10.1, 11.72, 64.1, CELIKKOYU); camLevha([[-1.1, 11.74, 64.3], [10.3, 11.74, 64.3], [10.3, 11.98, 56.7], [-1.1, 11.98, 56.7]]); for (const x of [-0.7, 2.2, 4.6, 7, 9.9]) kiris(x - 0.07, 11.3, 57, x + 0.07, 11.56, 64.1, CELIKKOYU);
    carpKutu(-0.3, 57.6, 3.4, 63.3); carpKutu(5.8, 57.6, 9.5, 63.3); bilgi(-3.4, 63.0, 0, 0); // levha doğuya bakar
    { const B = C(0.035, 0.30, 0.27); kutuM(me, 13.2, 0.12, 62.2, 15.3, 1.5, 63.4, B, B); kutuM(me, 13.1, 1.5, 62.1, 15.4, 1.58, 63.5, C(0.05, 0.36, 0.33)); carpKutu(13.2, 62.2, 15.3, 63.4); } // jeneratör kutusu
    for (const x of [-15.9, 33]) { me.kutu([x - 0.05, 6.4, 61.9], [x + 0.05, 7.4, 62], CELIK); me.kutu([x - 0.16, 7.2, 61.95], [x + 0.16, 7.4, 62.35], C(0.05)); } // güvenlik kamerası
  }

  // ================= 1. avlu =================
  ham(t, () => { t.S = 1.55; yatay(t, [[-16, 28.4], [21.6, 28.4], [21.6, 60], [-15, 60.2]], 0, DOSEME); t.S = OLCEK.tas; });
  { // kuzey duvarı (−X yüzü): alçak kapılar, kör kemer (zindan girişi), üstte çelik saçak
    const F = yuzE('-X', 21.5, 28.5, 59.7), dl = []; patla(t, 0.02, () => {
      for (const [u, w, h, tip] of [[2.0, 1.1, 1.9, 'duz'], [5.2, 1.2, 1.5, 'yuvarlak'], [16.4, 1.2, 1.5, 'yuvarlak'], [21.8, 1.1, 1.9, 'duz'], [27.2, 1.2, 1.5, 'yuvarlak']]) { const c = oteleC(acikCizgi(w, h, tip, { n: N(6) }), u, 0.02); dl.push({ c, tip: 'kor', der: 0.5 }); koyu(D, F, c, -0.5); cerceve(t, F, c, [[0, 0], [0.01, 0.04], [0.16, 0.04], [0.18, 0]], SOLUK); }
      for (const u of [12.9, 19.4, 24.6]) dl.push(pencere(D, F, u, 2.5, 0.6, 0.8));
      sur(D, [21.5, 28.5], [21.5, 59.7], 0.9, -0.6, dislikUst(0, 31.2, 5.9, 0.2, 21, 2), { delik: dl });
      const zk = oteleC(acikCizgi(2.6, 3.2), 38.25 - 28.5, 0); cerceve(t, F, zk, SILME.orta, SOLUK); bazalt(F, 6.2, 8.2, -0.1, 0.42); bazalt(F, 11.3, 15.6, -0.1, 0.42); bazalt(F, 17.2, 21, -0.1, 0.42); bazalt(F, 28, 31.2, -0.1, 0.42); }); }
  bilgi(21.0, 33.0, -Math.PI / 2, 0); bilgi(15.6, 29.35, 0, 0); bilgi(20.9, 45.6, -Math.PI / 2, 0);
  ham(t, () => { for (const z of [35.2, 41.4, 47.8]) { kutuM(t, 20.4, 0.36, z - 1.2, 21, 0.48, z + 1.2, C(0.26, 0.20, 0.17)); for (const s of [-0.9, 0.9]) kutuM(t, 20.5, 0, z + s - 0.12, 20.9, 0.36, z + s + 0.12, BAZALT2); } }); // taş banklar
  // avlular arası duvar (+Z yüzü)
  { const tx = (x) => x;
    patla(t, -0.05, () => { const F = yuzE('+Z', 28.5, -15.4, -9.2), c = oteleC(acikCizgi(1.9, 1.95, 'yuvarlak', { n: N(8) }), 3.4, 0.02); cerceve(t, F, c, SILME.orta, SOLUK); ham(t, () => levha(t, F, c, -0.7, C(0.12, 0.085, 0.07))); sur(D, [-15.4, 28.5], [-9.2, 28.5], 1.2, -0.6, [[0, 5.5], [2.2, 5.5], [2.2, 5.1], [6.2, 5.1]], { delik: [{ c, tip: 'kor', der: 0.7 }] }); });
    { const F = yuzE('+Z', 28.5, -9.2, 1.7), dl = [pencere(D, F, 4.2, 2.05, 0.6, 0.95), pencere(D, F, 6.9, 2.05, 0.6, 0.95), pencere(D, F, 9.5, 2.2, 1.05, 1.0)]; const kp = oteleC(acikCizgi(1.0, 1.75), 9.5, 0.02); dl.push({ c: kp, tip: 'kor', der: 0.5 }); koyu(D, F, kp, -0.5);
      patla(t, -0.12, () => sur(D, [-9.2, 28.5], [1.7, 28.5], 0.9, -0.6, 3.75, { delik: dl })); kutuY(me, F, 0, 10.9, 3.75, 4.05, -0.5, 0.06, C(0.36, 0.45, 0.50)); panjur(F, 0, 10.9, 4.05, 5.0, -0.1); kiris(-9.6, 5.2, 14.8, 1.9, 5.34, 29.5, CELIKKOYU); camLevha([[-9.8, 5.36, 29.7], [2, 5.36, 29.7], [2, 5.8, 15.4], [-9.8, 5.8, 15.4]]); for (let x = -9.2; x < 2; x += 2.7) kiris(x - 0.09, 5.02, 15.4, x + 0.09, 5.22, 29.6, CELIKKOYU);
      sur(D, [-9.2, 15.4], [-9.2, 28], 0.8, -0.5, 4.9, { renk: K }); }
    // yıkık ikinci taçkapı bloğu
    const F = yuzE('+Z', 28.95, 1.7, 9.1), uc = 3.7, H = 10.6; patla(t, (q) => -0.25 + q[1] * 0.075, () => {
      const pn = oteleC(acikCizgi(2.7, 3.0, 'sivri', { k: 1.22, n: N(10) }), uc, 4.2), dk = oteleC(acikCizgi(4.3, 3.05, 'sivri', { k: 1.15, n: N(10) }), uc, 4.05), gc = oteleC(acikCizgi(3.0, 3.6), uc, 0);
      const U = [[0, 7.4], [0.25, 7.4], [0.25, 8.3], [0, 8.3], [0, 8.7], [0.35, 8.7], [0.35, 9.4], [0.12, 9.4], [0.12, 10.2], [0.9, 10.2], [0.9, 10.6], [6.4, 10.6], [6.4, 10.15], [7.4, 10.15]].filter((q, i, a) => !i || q[0] >= a[i - 1][0] - 0.4);
      const Us = [[0, 7.4], [0.25, 7.4], [0.25, 8.8], [0.36, 8.8], [0.36, 10.1], [0.9, 10.1], [0.9, 10.6], [6.4, 10.6], [6.4, 10.15], [7.4, 10.15]]; void U;
      duvar(t, F, 0, 7.4, -0.6, Us, [dk, gc], K); yanak(t, F, dk, 0, -0.32, K); yuzeyP(t, F, dk, [pn], K, -0.32); yanak(t, F, gc, 0, -1.6, GOLGE);
      const A = F.ters().kay(1.65), mir = (c) => c.map((q) => [7.4 - q[0], q[1]]).reverse(); duvar(t, A, 0, 7.4, -0.6, Us.map((q) => [7.4 - q[0], q[1]]).reverse(), [mir(pn), mir(gc)], K); yanak(t, F, pn, -0.32, -1.65, SOLUK); for (let i = 1; i < Us.length; i++) t.dortgen(F.P(Us[i - 1][0], Us[i - 1][1], 0), F.P(Us[i][0], Us[i][1], 0), F.P(Us[i][0], Us[i][1], -1.65), F.P(Us[i - 1][0], Us[i - 1][1], -1.65), SOLUK);
      duvar(t, yuzE('-X', 1.7, 27.3, 28.95), 0, 1.65, -0.6, 7.4, [], K); duvar(t, yuzE('+X', 9.1, 28.95, 27.3), 0, 1.65, -0.6, 10.15, [], K);
      cerceve(t, F, dk, SILME.orta, SOLUK); cerceve(t, F, pn, [[0, -0.32], [0.02, -0.25], [0.14, -0.25], [0.17, -0.32]], SOLUK); silmeDuz(t, F, 0.8, 6.6, 3.72, [[0, 0], [0.06, 0.1], [0.2, 0.12], [0.26, 0.02]], SOLUK);
      for (const s of [-1, 1]) { sutunce(t, F, uc + s * 1.78, 0.05, 0.5, 4.1, 0.1, K, { n: N(8) }); kabartma(o, F, uc + s * 2.2 - 0.17, uc + s * 2.2 + 0.17, 1.0, 5.2, 'orgu', K, { d: 0.03, tekrar: [1, 8] }); sutunce(t, F, uc + s * 2.62, 0.05, 0.5, 8.6, 0.11, K, { n: N(8) }); silmeDuz(t, F, uc + s * 2.62 - 0.35, uc + s * 2.62 + 0.35, 0, [[0, 0.2], [0.35, 0.2], [0.5, 0.08], [0.55, 0]], SOLUK); }
      // geçit: ikinci küçük kemer ve tonozlu tünel (2. avluya)
      const G = yuzE('+Z', 27.0, 3.7, 7.1), kk = oteleC(acikCizgi(2.4, 2.1, 'basik', { n: N(8) }), 1.7, AVLU2 - 0.1); duvar(t, G, 0, 3.4, -0.2, 5.2, [kk], K); yanak(t, G, kk, 0, -0.9, GOLGE); cerceve(t, G, kk, SILME.ince, SOLUK); duvar(t, G.ters().kay(0.9), 0, 3.4, -0.2, 5.2, [kk], GOLGE); });
    { // tünel: beşik tonoz (iç yüz), yan duvarlar
      const n = N(12), z0 = 15.2, z1 = 26.2, r = 1.7, yk = 2.95, P = [[3.7, 0]]; for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI * i) / n; P.push([5.4 + r * Math.cos(a), yk + r * Math.sin(a)]); } P.push([7.1, 0]);
      patla(t, 0.05, () => { for (let i = 1; i < P.length; i++) t.dortgenYon([P[i - 1][0], P[i - 1][1], z0], [P[i][0], P[i][1], z0], [P[i][0], P[i][1], z1], [P[i - 1][0], P[i - 1][1], z1], GOLGE, [5.4 - (P[i][0] + P[i - 1][0]) / 2, 1.5 - (P[i][1] + P[i - 1][1]) / 2, 0]); }); }
    ham(t, () => { t.S = 1.6; yatay(t, [[2.1, 27.6], [8.7, 27.6], [8.7, 30.0], [2.1, 30.0]], 0.2, BAZALT2); for (const [z, y] of [[30.0, 0.2], [28.95, AVLU2]]) kutuM(t, z > 29 ? 2.1 : 3.9, 0, z - 0.4, z > 29 ? 8.7 : 6.9, y, z, BAZALT2); yatay(t, [[3.7, 15], [7.1, 15], [7.1, 28.95], [3.7, 28.95]], AVLU2, C(0.17, 0.135, 0.13)); t.S = OLCEK.tas; });
    carpKutu(1.7, 27, 3.9, 28.95); carpKutu(6.9, 27, 9.1, 28.95); carpKutu(1.7, 15.3, 3.7, 27); carpKutu(7.1, 15.3, 9.1, 27);
    // sağ kol: çerçeveli büyük pencere, iki küçük kemerli pencere, dipte onarım
    patla(t, 0.12, () => { const Fr = yuzE('+Z', 28.5, 9.1, 21.5), dl = []; const c = oteleC(acikCizgi(2.3, 2.15, 'yuvarlak', { n: N(8) }), 2.05, 4.25), p = oteleC(acikCizgi(1.45, 1.8, 'yuvarlak', { n: N(8) }), 2.05, 4.35);
      yanak(t, Fr, c, 0, -0.35, K); yuzeyP(t, Fr, c, [p], K, -0.35); cerceve(t, Fr, c, SILME.orta, SOLUK); silmeDuz(t, Fr, 0.7, 3.4, 4.08, [[0, 0], [0.04, 0.12], [0.14, 0.12], [0.18, 0]], SOLUK);
      dl.push({ c, tip: 'kor', der: 0.001 }); for (const u of [6.4, 9.7]) dl.push(pencere(D, Fr, u, 7.05, 0.72, 1.45, { tip: 'yuvarlak', kapali: false, kafesli: false })); dl.push(pencere(D, Fr, 7.7, 1.35, 0.6, 0.7));
      const U = [[0, 10.1], [1.1, 10.1], [1.1, 9.7], ...dislikUst(1.1, 12.4, 9.65, 0.22, 44, 1.6).slice(1)]; sur(D, [9.1, 28.5], [21.5, 28.5], 1.3, -0.6, U, { delik: dl, arka: false }); const I = Fr.ters().kay(1.3); duvar(t, I, 0, 12.4, -0.6, U.map((q) => [12.4 - q[0], q[1]]).reverse(), [p.map((q) => [12.4 - q[0], q[1]]).reverse(), ...dl.slice(1, 3).map((d) => d.c.map((q) => [12.4 - q[0], q[1]]))], GOLGE); yanak(t, Fr, p, -0.35, -1.3, SOLUK); });
    void tx; }

  // ================= 2. avlu =================
  ham(t, () => { t.S = 1.55; yatay(t, [[-4.2, -18.8], [11.4, -18.8], [11.4, 15.4], [-4.2, 15.4]], AVLU2, DOSEME); t.S = OLCEK.tas; });
  patla(t, -0.16, () => { // doğu duvarı (tünel ağzı)
    const F = yuzE('-Z', 15.3, 11.2, -4), tn = oteleC(acikCizgi(3.6, 2.55, 'yuvarlak', { n: N(12) }), 5.8, AVLU2 - 0.06), hv = oteleC(acikCizgi(1.05, 0.2, 'sivri', { n: N(5) }), 5.85, 5.28);
    const dl = [{ c: tn, tip: 'gec' }, { c: hv, tip: 'gec' }, pencere(D, F, 1.05, 1.35, 0.55, 0.75), pencere(D, F, 3.0, 1.35, 0.72, 0.92), pencere(D, F, 9.5, 2.75, 0.85, 1.1), pencere(D, F, 12.4, 2.75, 0.85, 1.1)];
    sur(D, [11.2, 15.3], [-4, 15.3], 1.1, -0.3, [[0, 8.9], [1.7, 8.9], [1.7, 7.7], [2.2, 7.7], [2.2, 6.9], [2.7, 6.9], [2.7, 6.1], [3.3, 6.1], [3.3, 5.5], [4.0, 5.5], [4.0, 6.45], [7.7, 6.45], [7.7, 5.4], [15.2, 5.35]], { delik: dl, gecit: [[4.1, 7.5]] });
    cerceve(t, F, tn, [[0, 0], [0.01, 0.05], [0.4, 0.05], [0.42, 0]], SOLUK); bazalt(F, 0, 3.9, 0.3, 0.98); bazalt(F, 7.7, 15.2, 0.3, 0.98); });
  bilgi(1.6, 14.75, Math.PI, AVLU2); bilgi(10.55, 4.3, -Math.PI / 2, AVLU2); bilgi(5.7, -17.7, 0, AVLU2); bilgi(10.3, -5.6, -Math.PI / 2, AVLU2);
  // selamlık cephesi (−X yüzü): 5 kaş kemerli pencere, taçkapı, 3 pencere
  { const F = yuzE('-X', 11.2, -7.6, 15.3), U = (z) => z + 7.6, dl = [];
    patla(t, (q) => -0.62 + q[1] * 0.2, () => { patla(o, (q) => -0.45 + q[1] * 0.2, () => {
      const zs = [4.75, 6.95, 9.15, 11.35, 13.55]; for (const z of zs) dl.push(kasPencere(F, U(z), 2.8, { acik: true }));
      for (const z of [3.65, 5.85, 8.05, 10.25, 12.45, 14.65]) { sutunce(t, F, U(z), 0.03, 2.75, 4.95, 0.1, K, { n: N(8), kaide: 0.3, baslik: 0.26 }); kutuY(t, F, U(z) - 0.16, U(z) + 0.16, 2.55, 2.78, 0, 0.17, SOLUK); }
      for (const z of [4.75, 6.95, 9.15, 11.35, 13.55]) dl.push(pencere(D, F, U(z), 6.75, 0.62, 0.72, { kapali: true }));
      for (const z of [-3.2, -5.15, -7.0]) dl.push(kasPencere(F, U(z), 2.75, { w: z < -6 ? 1.15 : 1.5, h: 2.15, pw: z < -6 ? 0.6 : 0.82, ph: 1.35, pv: 0.42, band: 'zencerek', cift: true, k: 1.1, alinlik: 'madalyon' }));
      silmeDuz(t, F, U(3.5), 22.9, 2.42, [[0, 0], [0.03, 0.05], [0.1, 0.05], [0.13, 0]], SOLUK);
      // taçkapı
      const uc = U(0.45), dK = oteleC(acikCizgi(4.3, 5.0, 'sivri', { k: 1.16, n: N(12) }), uc, AVLU2 - 0.05), nK = oteleC(acikCizgi(2.0, 3.35, 'sivri', { k: 1.25, n: N(9) }), uc, AVLU2 + 0.05), kp = oteleC(acikCizgi(1.05, 2.2), uc, AVLU2 + 0.2), R = -0.5;
      dl.push({ c: dK, tip: 'kor', der: 0.5 }); yuzeyP(t, F, dK, [nK], K, R); yanak(t, F, nK, R, R - 0.95, GOLGE); yuzeyP(t, F, nK, [kp], K, R - 0.95); yanak(t, F, kp, R - 0.95, R - 1.5, GOLGE);
      silmeYol(t, F, [...dK.slice(1), dK[0]], [[0.02, 0], [0.05, 0.15], [0.16, 0.24], [0.28, 0.24], [0.39, 0.15], [0.42, 0]], K); // kalın yuvarlak kemer ve ayak sütunu
      const ds = oteleC(acikCizgi(4.24, 5.0, 'sivri', { k: 1.16, n: N(12) }), uc, AVLU2 - 0.05), ic = oteleC(acikCizgi(3.5, 4.96, 'sivri', { k: 1.16, n: N(12) }), uc, AVLU2 - 0.05); kabartmaSerit(o, F, [[ic[2][0], AVLU2 + 0.4], ...ic.slice(2), [ic[ic.length - 1][0], AVLU2 + 0.4]], [[ds[2][0], AVLU2 + 0.4], ...ds.slice(2), [ds[ds.length - 1][0], AVLU2 + 0.4]], 'sarmasik', K, { d: R + 0.05, boy: 0.74 });
      cerceve(t, F, nK, [[0, R], [0.02, R + 0.08], [0.1, R + 0.12], [0.18, R + 0.06], [0.26, R + 0.05], [0.28, R]], SOLUK); kavsara(t, F, uc, 3.35, 1.96, 1.62, 0.92, mobil ? 5 : 7, K, { d0: R - 0.01, hucre: mobil ? 6 : 9, sarkit: 0.5 });
      for (const s of [-1, 1]) { for (const x of [1.24, 1.47]) sutunce(t, F, uc + s * x, R + 0.06, AVLU2 + 0.2, 3.85, 0.1, K, { n: N(10) }); kavsara(t, F, uc + s * 1.78, 4.35, 0.42, 0.42, 0.14, 2, SOLUK, { d0: R + 0.1, hucre: 4 }); sutunce(t, F, uc + s * 2.72, 0.04, AVLU2, 5.6, 0.2, K, { n: N(12), kaide: 0.5, baslik: 0.4 }); kabartma(o, F, uc + s * 1.05 - 0.17, uc + s * 1.05 + 0.17, 5.95, 6.29, 'yildiz', K, { d: R + 0.03 }); }
      const Fk = F.kay(R - 0.95); kabartma(o, Fk, uc - 0.86, uc - 0.55, AVLU2 + 0.2, 2.95, 'sarmasik', K, { d: 0.03, tekrar: [1, 7] }); kabartma(o, Fk, uc + 0.55, uc + 0.86, AVLU2 + 0.2, 2.95, 'sarmasik', K, { d: 0.03, tekrar: [1, 7] }); for (let i = 0; i < 6; i++) kabartma(o, Fk, uc - 0.86 + i * 0.2867, uc - 0.86 + (i + 1) * 0.2867, 2.62, 2.95, 'sarmasik', K, { d: 0.035, dondur: true });
      kabartma(o, F, uc - 0.5, uc + 0.5, 6.0, 6.55, 'kartus', K, { d: R + 0.03 }); ham(t, () => { kutuY(t, F, uc - 2.3, uc + 2.3, 0.2, AVLU2 + 0.14, -1.6, 0.25, BAZALT2); });
      sur(D, [11.2, -7.6], [11.2, 15.3], 1.0, -0.2, 8.7, { delik: dl, gecit: [[uc - 0.5, uc + 0.5]], arka: false });
      const I = F.ters().kay(1.0); duvar(t, I, 0, 22.9, -0.2, 8.7, [...zs.map((z) => oteleC(acikCizgi(1.14, 1.55), 22.9 - U(z), 3.16)), oteleC(acikCizgi(1.05, 2.2), 22.9 - uc, AVLU2 + 0.2)], GOLGE);
      bazalt(F, 0, uc - 2.95, 0.3, 0.98); bazalt(F, uc + 2.95, 22.9, 0.3, 0.98); }); });
    kiris(10.95, 8.7, -7.4, 11.5, 8.86, 26.8); }
  // cami gövdesi: 12,4 × 11,3 m küp, koyu saçak
  const CX = 17.3, CZ = -13.2;
  patla(t, 0.45, () => { patla(o, 0.45, () => {
    const F = yuzE('-X', 11.1, -18.9, -7.5), dl = [];
    for (const u of [2.5, 8.6]) dl.push(kasPencere(F, u, 7.55, { w: 1.35, h: 1.75, pw: 0.68, ph: 1.15, pv: 0.4, band: 'zencerek', k: 1.35, lento: false, alinlik: null }));
    dl.push(kasPencere(F, 2.2, 2.6, { w: 1.5, h: 2.0, pw: 0.66, ph: 1.15, pv: 0.5, band: 'orgu', k: 1.2 }));
    { const c = Array.from({ length: N(16) }, (_, i) => [5.5 + 0.2 * Math.cos((i / N(16)) * 6.283), 7.0 + 0.24 * Math.sin((i / N(16)) * 6.283)]); dl.push({ c, tip: 'kor', der: 0.35 }); koyu(D, F, c, -0.35); kabartma(o, F, 5.1, 5.9, 6.55, 7.45, 'madalyon', K, { d: 0.012 }); }
    panel(F, 10.3, 7.7, 0.7, 1.7, 'petek', { tek: [1, 2], kemer: 'sivri', nu: 6, nv: 6 }); for (let i = 0; i < 3; i++) kabartma(o, F, 4.0 + i * 1.0, 5.0 + i * 1.0, 9.55, 9.95, 'kartus', K, { d: 0.02 }); panel(F, 9.6, 2.4, 0.8, 1.7, 'yildiz', { tek: [1, 2] });
    sur(D, [11.1, -18.9], [11.1, -7.5], 1.3, -0.2, 11.9, { delik: dl, icPat: -1.4 }); bazalt(F, 0, 11.4, 0.3, 0.98);
    const yan = (a, b, v0, kapi) => { const G = new Yuz(...a, ...b), d2 = [0.27, 0.73].map((q) => pencere(D, G, G.L * q, 9.3, 0.7, 1.1, { kapali: true })); if (kapi) d2.push({ c: oteleC(acikCizgi(1.5, 2.3), kapi, 0.6), tip: 'gec' }); sur(D, a, b, 1.3, v0, 11.9, { delik: d2, icPat: -1.4, gecit: kapi ? [[kapi - 0.75, kapi + 0.75]] : [] }); };
    yan([11.1, -7.5], [23.5, -7.5], -0.2, 6.2); yan([23.5, -7.5], [23.5, -18.9], -0.2); yan([23.5, -18.9], [11.1, -18.9], -0.2);
    for (const [y, x, a, b] of [['-X', 11.1, -18.9, -7.5], ['+Z', -7.5, 11.1, 23.5], ['+X', 23.5, -7.5, -18.9], ['-Z', -18.9, 23.5, 11.1]]) { const G = yuzE(y, x, a, b), n = Math.round(G.L / 0.5); kabartma(o, G, 0, G.L, 11.35, 11.75, 'zencerek', K, { d: 0.03, tekrar: [Math.round(n / 2), 1] }); ham(t, () => silmeDuz(t, G, -0.4, G.L + 0.4, 11.75, [[0, 0], [0.12, 0.16], [0.24, 0.2], [0.36, 0.4], [0.82, 0.46], [0.92, 0.4], [0.94, -0.6]], BAZALT)); }
    yatay(t, [[10.8, -19.2], [23.8, -19.2], [23.8, -7.2], [10.8, -7.2]], 12.74, GOLGE); }); });
  { // kasnak: 16 kör kemer, 8 pencere; taş sıralı sivri kubbe
    const r = 4.95, n = 16; patla(t, 0.3, () => { for (let i = 0; i < n; i++) { const a = ((i - 0.5) / n) * Math.PI * 2, b = ((i + 0.5) / n) * Math.PI * 2, F = new Yuz(CX + r * Math.sin(a), CZ + r * Math.cos(a), CX + r * Math.sin(b), CZ + r * Math.cos(b)), L = F.L, c = oteleC(acikCizgi(1.1, 0.75, 'yuvarlak', { n: N(5) }), L / 2, 13.2); duvar(t, F, 0, L, 12.6, 15.0, [c], K); yanak(t, F, c, 0, -0.14, K);
      if (i % 2) { const p = oteleC(acikCizgi(0.52, 0.8), L / 2, 13.35); yuzeyP(t, F, c, [p], K, -0.14); koyu(D, F, p, -0.3); kafes(D, F, L / 2 - 0.26, L / 2 + 0.26, 13.35, 14.15, -0.2); } else { levha(t, F, c, -0.14, K); kabartma(o, F, L / 2 - 0.28, L / 2 + 0.28, 13.35, 14.3, 'yildiz', K, { d: -0.12 }); }
      kabartma(o, F, 0, L, 14.72, 15.06, 'palmet', K, { d: 0.06, tekrar: [2, 1] }); }
      donel(t, CX, CZ, [[5.0, 15.04], [5.16, 15.12], [5.16, 15.26], [4.9, 15.34]], N(40), SOLUK); });
    patla(t, BLOK, () => { const prof = [], nk = N(16); for (let i = 0; i <= nk; i++) { const q = (i / nk) * (Math.PI / 2); prof.push([4.92 * Math.pow(Math.cos(q), 0.86) + (i === nk ? 0 : 0), 15.26 + 6.0 * Math.sin(q) + 0.35 * Math.pow(i / nk, 6)]); } prof[nk][0] = 0; donel(t, CX, CZ, prof, N(48), KUBBE); });
    donel(me, CX, CZ, [[0.42, 21.5], [0.46, 21.62], [0.2, 21.75], [0.07, 21.95], [0.05, 22.3], [0.15, 22.45], [0.15, 22.6], [0.04, 22.75], [0.03, 23.2]], 8, C(0.045, 0.055, 0.05)); { const m = []; for (let i = 0; i <= 10; i++) { const a = -0.9 + (i / 10) * (Math.PI + 1.8); m.push([CX + 0.2 * Math.cos(a), 23.42 - 0.2 * Math.sin(a) * -1]); } for (let i = 1; i < m.length; i++) me.kutu([Math.min(m[i - 1][0], m[i][0]) - 0.02, Math.min(m[i - 1][1], m[i][1]) - 0.02, CZ - 0.03], [Math.max(m[i - 1][0], m[i][0]) + 0.02, Math.max(m[i - 1][1], m[i][1]) + 0.02, CZ + 0.03], C(0.045, 0.055, 0.05)); }
    const Rr = rastgele(9); for (let i = 0; i < (mobil ? 10 : 26); i++) { const a = Rr() * 6.283, q = 0.35 + Rr() * 0.85, rr = 4.92 * Math.pow(Math.cos(q), 0.86), y = 15.26 + 6 * Math.sin(q), x = CX + rr * Math.sin(a), z = CZ + rr * Math.cos(a), s = 0.12 + Rr() * 0.22, c = Rr() < 0.5 ? C(0.10, 0.075, 0.045) : C(0.13, 0.10, 0.05); for (let k = 0; k < 6; k++) { const b = Rr() * 6.283, w = s * 0.22; me.ucgen([x - w * Math.cos(b), y - 0.05, z - w * Math.sin(b)], [x + w * Math.cos(b), y - 0.05, z + w * Math.sin(b)], [x + s * 0.9 * Math.sin(b * 1.7) + Math.sin(a) * s * 0.5, y + s * (0.7 + Rr() * 0.6), z + s * 0.9 * Math.cos(b * 1.7) + Math.cos(a) * s * 0.5], c); } } }
  // köşe kulecikleri: soğan (turuncu) ya da külah (kızıl) tepeli
  const kulecik = (x, z, y0, r, h, tip) => patla(t, 0.3, () => { donel(t, x, z, [[r * 1.18, y0], [r * 1.18, y0 + 0.25], [r, y0 + 0.34]], 8, K, { kose: true, a0: Math.PI / 8, a1: Math.PI * 2.125 });
    for (let i = 0; i < 8; i++) { const a = (i - 0.5) * Math.PI / 4, b = (i + 0.5) * Math.PI / 4, F = new Yuz(x + r * Math.sin(a), z + r * Math.cos(a), x + r * Math.sin(b), z + r * Math.cos(b)); if (i % 2 || mobil) duvar(t, F, 0, F.L, y0 + 0.3, y0 + h, [], K); else { const c = oteleC(acikCizgi(F.L * 0.36, h * 0.24, tip === 'sogan' ? 'yuvarlak' : 'duz', { n: 4 }), F.L / 2, y0 + h * 0.52); duvar(t, F, 0, F.L, y0 + 0.3, y0 + h, [c], K); yanak(t, F, c, 0, -0.12, K); koyu(D, F, c, -0.12); } }
    if (tip === 'sogan') patla(t, BLOK, () => donel(t, x, z, [[r * 1.02, y0 + h - 0.08], [r * 1.3, y0 + h + 0.12], [r * 1.38, y0 + h + 0.3], [r * 1.3, y0 + h + 0.62], [r * 1.02, y0 + h + 0.98], [r * 0.6, y0 + h + 1.24], [r * 0.2, y0 + h + 1.38], [0, y0 + h + 1.42]], N(16), TURUNCU));
    else { donel(t, x, z, [[r, y0 + h - 0.1], [r * 1.22, y0 + h + 0.05], [r * 1.22, y0 + h + 0.16]], 8, SOLUK, { kose: true, a0: Math.PI / 8, a1: Math.PI * 2.125 }); patla(t, BLOK, () => donel(t, x, z, [[r * 1.24, y0 + h + 0.14], [r * 0.6, y0 + h + 0.14 + r * 1.35], [0, y0 + h + 0.14 + r * 2.65]], 8, KULAH, { kose: true, a0: Math.PI / 8, a1: Math.PI * 2.125 })); } });
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) kulecik(CX + sx * 4.95, CZ + sz * 4.55, 12.6, 0.72, 2.1, 'sogan');
  { // minare: kızıl ve krem taş bilezikli gövde
    const x = 25.0, z = -16.6, S = N(24); patla(t, 0.2, () => { donel(t, x, z, [[1.75, 8], [1.75, 11.9], [1.6, 12.2], [1.3, 13.0]], 8, K, { kose: true }); });
    ham(t, () => { const KR = C(0.50, 0.325, 0.215), KZ = C(0.30, 0.088, 0.055); let y = 13.0; const serit = (y1, r0, r1, a) => { const n = Math.round((y1 - y) / 0.46), h = (y1 - y) / n, ya = y; for (let i = 0; i < n; i++) donel(t, x, z, [[r0 + ((r1 - r0) * i) / n, ya + i * h], [r0 + ((r1 - r0) * (i + 1)) / n, ya + (i + 1) * h]], S, (i + a) % 2 ? KR : KZ); y = y1; };
      serit(25.4, 1.22, 1.04, 0); donel(t, x, z, [[1.04, 25.4], [1.18, 25.55], [1.18, 25.7], [1.34, 25.95], [1.34, 26.08], [1.54, 26.32], [1.54, 26.42], [1.72, 26.6], [1.72, 26.78], [1.66, 26.8], [1.66, 27.62], [1.72, 27.64], [1.72, 27.78], [1.55, 27.78], [1.55, 26.85], [0.8, 26.85]], S, (k) => (k % 4 < 2 ? KZ : KR)); y = 26.85; serit(30.4, 0.8, 0.74, 1); donel(t, x, z, [[0.74, 30.4], [0.92, 30.52], [0.92, 30.66], [0.4, 32.6], [0, 33.7]], S, KULAH); });
    donel(me, x, z, [[0.12, 33.6], [0.05, 33.9], [0.1, 34.05], [0.02, 34.2], [0.015, 34.7]], 6, C(0.05)); const F = yuzE('-X', x - 0.76, z - 0.3, z + 0.3); ham(t, () => t.dortgen(F.P(0.05, 26.9, 0.03), F.P(0.55, 26.9, 0.03), F.P(0.55, 28.5, 0.03), F.P(0.05, 28.5, 0.03), KOYU)); }
  // caminin kuzeyindeki ek kütle, dişli korkuluk ve külahlı kuleler
  patla(t, 0.2, () => { disCephe([33.25, -7.4], [33.2, -18.6], [[0, 11.4], [2.6, 11.4], [2.6, 10.8], [7, 10.8], [7, 11.6], [11.2, 11.6]], -12, { pen: { v: 3.2, w: 0.9, h: 1.3, u: [2.8, 8.4] }, slit: 2, pat: 0.2 }); disCephe([33.2, -18.6], [23.5, -18.7], [[0, 11.6], [3, 11.6], [3, 10.9], [9.7, 10.9]], -12, { bz: -0.4, pen: { v: 4.2, w: 0.9, h: 1.3, u: [2.6, 6.8] }, slit: 2, pat: 0.2 }); sur(D, [23.5, -7.4], [33.25, -7.4], 1.0, -0.6, [[0, 11.2], [4, 11.2], [4, 10.5], [9.75, 10.7]], { delik: [] }); yatay(t, [[23.3, -18.6], [33.1, -18.6], [33.1, -7.4], [23.3, -7.4]], 10.3, SOLUK); });
  kulecik(27.0, -8.6, 10.7, 0.95, 2.3, 'kulah'); kulecik(32.2, -8.7, 11.0, 0.95, 2.3, 'kulah'); kulecik(32.0, -17.4, 11.2, 0.95, 2.2, 'kulah');

  // ================= Harem cephesi (+Z yüzü) =================
  { const X = (x) => x + 12.5, z0 = -18.7; patla(t, 0.8, () => { patla(o, 0.8, () => {
      const F = yuzE('+Z', z0, -12.5, 11.2), Fp = yuzE('+Z', -18.25, -1.75, 4.55), uc = 3.15;
      // sol kanat, sağ kanat (yarım daire krem onarım), kemerli pencereli yüksek köşe
      sur(D, [-12.5, z0], [-1.75, z0], 1.2, -0.2, [[0, 8.3], [6.7, 8.3], [6.7, 9.0], [7.9, 9.0], [7.9, 9.9], [9.4, 9.9], [9.4, 10.7], [10.75, 10.7]], {});
      const yar = Array.from({ length: 13 }, (_, i) => { const a = Math.PI - (Math.PI * i) / 12; return [X(6.25) + 1.68 * Math.cos(a), 7.25 + 1.95 * Math.sin(-a)]; }), sag = oteleC(acikCizgi(1.5, 1.85, 'yuvarlak', { n: N(8) }), X(9.7), 6.6), sL = X(4.55);
      const U = [[sL, 7.25], ...yar, [X(8), 7.25], [X(8), 8.3], [X(8.12), 8.3], [X(8.12), 9.5], [X(8.35), 9.5], [X(8.35), 10.9], [X(8.55), 10.9], [X(8.55), 12.2], [23.7, 12.2]].map((q) => [q[0] - sL, q[1]]);
      sur(D, [4.55, z0], [11.2, z0], 1.2, -0.2, U.filter((q, i, a) => !i || q[0] > a[i - 1][0] - 1e-6), { delik: [{ c: sag.map((q) => [q[0] - sL, q[1]]), tip: 'gec' }], kapak: false }); patla(t, -1.2, () => { yuzeyP(t, F, yar, [], SOLUK); yuzeyP(t, F.ters().kay(1.2), yar.map((q) => [23.7 - q[0], q[1]]), [], SOLUK); });
      t.dortgen(F.P(sL, 7.25, 0), F.P(X(8), 7.25, 0), F.P(X(8), 7.25, -1.2), F.P(sL, 7.25, -1.2), SOLUK); for (let i = 15; i < U.length; i++) { const a = U[i - 1], b = U[i], q = [F.P(a[0] + sL, a[1], 0), F.P(b[0] + sL, b[1], 0), F.P(b[0] + sL, b[1], -1.2), F.P(a[0] + sL, a[1], -1.2)]; t.dortgen(...q, K); }
      cerceve(t, F, sag, SILME.orta, SOLUK); kavsara(t, F, X(9.7), 9.3, 2.1, 1.1, 0.1, 3, K, { d0: 0.12, hucre: 7, sarkit: 0.25 }); silmeDuz(t, F, X(8.7), X(10.8), 6.38, [[0, 0], [0.05, 0.14], [0.18, 0.14], [0.22, 0]], SOLUK); ham(t, () => silmeDuz(t, F, X(8.5), 23.7, 12.2, [[0, 0.02], [0.1, 0.22], [0.5, 0.26], [0.52, -1.2]], BAZALT));
      silmeDuz(t, F, sL, X(8), 7.1, [[0, 0], [0.06, 0.1], [0.16, 0.12], [0.2, 0]], SOLUK); kutuY(t, F, X(6.0), X(6.7), 7.25, 7.6, -0.5, 0.1, K); silmeDuz(t, F, 0, X(-3.6), 6.4, [[0, 0], [0.08, 0.14], [0.2, 0.14], [0.24, 0]], GOLGE); bazalt(F, 0, X(-1.75), 0.3, 1.1); bazalt(F, X(4.55), 23.7, 0.3, 1.1);
      for (const x of [-3.05, 5.85]) panel(F, X(x), 2.0, 1.15, 4.0, 'vazo', { cer: 0.16, derin: 0.07, dd: 0.24, nu: 20, nv: 44 });
      // taçkapı kütlesi
      const nK = oteleC(acikCizgi(1.95, 3.25, 'sivri', { k: 1.25, n: N(9) }), uc, HAREM - 0.05), kp = oteleC(acikCizgi(1.2, 2.35), uc, HAREM), pn = oteleC(acikCizgi(0.82, 1.25), uc, 7.35);
      const Up = [[0, 10.5], [0.15, 10.5], [0.15, 10.9], [6.15, 10.9], [6.15, 10.45], [6.3, 10.45]]; duvar(t, Fp, 0, 6.3, -0.2, Up, [nK, pn], K); yanak(t, Fp, nK, 0, -1.05, GOLGE); yuzeyP(t, Fp, nK, [kp], K, -1.05); yanak(t, Fp, kp, -1.05, -1.65, GOLGE); yanak(t, Fp, pn, 0, -1.65, SOLUK); kafes(D, Fp, uc - 0.41, uc + 0.41, 7.35, 8.6, -0.3);
      const A = Fp.ters().kay(1.65); duvar(t, A, 0, 6.3, 0.8, 10.45, [oteleC(acikCizgi(1.2, 2.35), uc, HAREM), pn], GOLGE); duvar(t, yuzE('-X', -1.75, -19.9, -18.25), 0, 1.65, 0, 10.5, [], K); duvar(t, yuzE('+X', 4.55, -18.25, -19.9), 0, 1.65, 0, 10.45, [], K); yatay(t, [[-1.75, -19.9], [4.55, -19.9], [4.55, -18.25], [-1.75, -18.25]], 10.44, SOLUK);
      for (const s of [-1, 1]) { const c = Fp.P(uc + s * 2.87, 0, 0.1); // testi kaideli iri sütunlar
        ham(t, () => donel(t, c[0], c[2], [[0.4, 0.38], [0.4, 0.62], [0.3, 0.72], [0.36, 0.9], [0.4, 1.12], [0.33, 1.36], [0.25, 1.46], [0.33, 1.54], [0.33, 1.64], [0.24, 1.72]], N(16), BAZALT)); donel(t, c[0], c[2], [[0.235, 1.72], [0.225, 9.9], [0.3, 10.0], [0.26, 10.12], [0.36, 10.3], [0.36, 10.45]], N(14), K);
        const u0 = uc + s * 1.98 - 0.4, u1 = u0 + 0.8; kabartma(o, Fp, u0, u1, 1.32, 2.12, 'aslan', K, { d: 0.03, der: der(0.15), nu: 14, nv: 14, ters: s > 0 }); kabartma(o, Fp, u0, u1, 2.16, 9.36, 'sarmasik', K, { d: 0.03, der: der(0.13), nu: 9, nv: 10, tekrar: [1, 9] }); for (const e of [u0 - 0.07, u1 + 0.01]) kutuY(t, Fp, e, e + 0.06, 1.3, 10.2, 0, 0.08, SOLUK); }
      for (let i = 0; i < 6; i++) kabartma(o, Fp, uc - 2.38 + i * 0.7933, uc - 2.38 + (i + 1) * 0.7933, 9.4, 10.18, 'sarmasik', K, { d: 0.03, der: der(0.12), nu: 9, nv: 8, dondur: true });
      for (const [w, h, v, d] of [[2.2, 2.7, 6.6, 0.1], [1.72, 2.2, 6.86, 0.07]]) cerceve(t, Fp, oteleC(acikCizgi(w, h), uc, v), [[-0.02, 0], [0, d], [0.09, d], [0.12, 0]], SOLUK, { kapali: true }); cerceve(t, Fp, pn, SILME.ince, SOLUK, { kapali: true }); for (const s of [-1, 1]) sutunce(t, Fp, uc + s * 0.98, 0.06, 6.3, 9.2, 0.07, K, { n: 6 }); kabartma(o, Fp, uc - 0.32, uc + 0.32, 5.9, 6.45, 'kartus', K, { d: 0.05 });
      cerceve(t, Fp, nK, SILME.orta, SOLUK); kavsara(t, Fp, uc, 4.55, 1.9, 1.2, 1.0, mobil ? 4 : 6, K, { d0: -0.02, hucre: mobil ? 6 : 9, sarkit: 0.4 });
      const Fk = Fp.kay(-1.05); for (let i = 0; i < 2; i++) kabartma(o, Fk, uc - 0.96 + i * 0.96, uc + i * 0.96, 3.98, 4.5, 'kartus', K, { d: 0.03 }); for (const s of [-1, 1]) kabartma(o, Fk, uc + s * 0.78 - 0.17, uc + s * 0.78 + 0.17, HAREM, 3.9, 'sarmasik', K, { d: 0.05, tekrar: [1, 8] }); for (let i = 0; i < 5; i++) kabartma(o, Fk, uc - 0.6 + i * 0.24, uc - 0.6 + (i + 1) * 0.24, 3.56, 3.9, 'sarmasik', K, { d: 0.05, dondur: true });
      ham(t, () => { kutuY(t, Fp, 0, uc - 1.0, 0.3, 1.25, 0, 0.12, BAZALT); kutuY(t, Fp, uc + 1.0, 6.3, 0.3, 1.25, 0, 0.12, BAZALT); });
      silmeDuz(t, Fp, -0.05, 6.35, 10.3, [[0, 0], [0.08, 0.2], [0.2, 0.34], [0.34, 0.34], [0.46, 0.2], [0.5, 0]], GOLGE); kutuY(t, Fp, 0.6, 5.7, 10.8, 11.55, -1.4, -0.1, GOLGE); for (let i = 0; i < 3; i++) kabartma(o, Fp, 0.8 + i * 1.6, 2.3 + i * 1.6, 10.92, 11.45, 'kartus', GOLGE, { d: -0.08 }); }); });
    // yarım daire basamaklar
    ham(t, () => { t.S = 1.4; const n = N(18), cz = -18.3; for (const [r, y] of [[2.75, 0.6], [2.3, 0.8], [1.85, 1.0], [1.4, 1.2]]) { const P = Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / n; return [1.4 + r * Math.sin(a), cz + r * Math.cos(a)]; }); for (let i = 1; i < P.length; i++) { t.dortgen([P[i - 1][0], y - 0.22, P[i - 1][1]], [P[i][0], y - 0.22, P[i][1]], [P[i][0], y, P[i][1]], [P[i - 1][0], y, P[i - 1][1]], C(0.15, 0.142, 0.14)); t.ucgen([1.4, y, cz], [P[i - 1][0], y, P[i - 1][1]], [P[i][0], y, P[i][1]], C(0.19, 0.18, 0.175)); } } yatay(t, [[0.4, -20.2], [2.4, -20.2], [2.4, -18.2], [0.4, -18.2]], HAREM, C(0.2, 0.17, 0.16)); t.S = OLCEK.tas; });
    carpKutu(-1.75, -19.9, 0.48, -18.25); carpKutu(2.32, -19.9, 4.55, -18.25); }
  // ================= Türbe, taş ayak, ışıklıklar =================
  { const cx = 7.5, cz = -9.4, y0 = AVLU2, R = 1.72; patla(t, 0.7, () => { patla(o, 0.7, () => {
      const hal = (r, a) => [cx + r * Math.sin(a), cz + r * Math.cos(a)]; ham(t, () => donel(t, cx, cz, [[2.12, y0 - 0.1], [2.12, y0 + 0.42], [2.02, y0 + 0.48]], 8, BAZALT2, { kose: true, a0: Math.PI / 8, a1: Math.PI * 2.125 })); donel(t, cx, cz, [[2.02, y0 + 0.46], [1.98, y0 + 0.62], [1.84, y0 + 0.72], [1.9, y0 + 0.82], [1.72, y0 + 0.96]], 8, SOLUK, { kose: true, a0: Math.PI / 8, a1: Math.PI * 2.125 });
      for (let i = 0; i < 8; i++) { const a = (i - 0.5) * Math.PI / 4, b = (i + 0.5) * Math.PI / 4, F = new Yuz(...hal(R, a), ...hal(R, b)), L = F.L, m = L / 2, kapi = i === 7; // i=0: +Z; 7: +Z−X (kapı)
        const kc = oteleC(acikCizgi(0.62, 1.75, 'sivri', { n: 4 }), m, y0 + 0.5); duvar(t, F, 0, L, y0 + 0.4, 5.75, kapi ? [kc] : [], K); if (kapi) { yanak(t, F, kc, 0, -0.25, GOLGE); ham(t, () => levha(t, F, kc, -0.2, C(0.03, 0.045, 0.05))); cerceve(t, F, kc, SILME.ince, SOLUK); } else panel(F, m, 1.72, 0.52, 0.78, 'madalyon', { cer: 0.09, dd: 0.06, nu: 9, nv: 12 });
        silmeDuz(t, F, 0, L, 2.68, [[0, 0], [0.04, 0.07], [0.12, 0.07], [0.16, 0]], SOLUK, { uc: false }); panel(F, m, 2.98, 0.56, 1.72, 'agac', { cer: 0.09, derin: 0.05, dd: 0.14, nu: 14, nv: 34, kemer: 'kas' }); kavsara(t, F, m, 4.86, 0.7, 0.5, 0.12, 2, K, { d0: 0.14, hucre: 5, sarkit: 0.3 });
        for (const e of [0.13, L - 0.13]) sutunce(t, F, e, 0.06, y0 + 0.92, 4.95, 0.1, K, { n: N(10), kaide: 0.24, baslik: 0.24 }); for (const [e0, e1] of [[-0.04, 0.27], [L - 0.27, L + 0.04]]) kutuY(t, F, e0, e1, 4.95, 5.55, 0, 0.2, i === 0 && e0 > 0 ? C(1.5, 1.5, 1.55) : SOLUK);
        silmeYol(t, F, [[L + 0.16, 5.5], [m, 6.15], [-0.16, 5.5]], [[-0.1, 0.02], [-0.08, 0.16], [0.02, 0.24], [0.1, 0.34], [0.2, 0.36], [0.24, 0.1]], K); yuzeyP(t, F, [[0, 5.5], [L, 5.5], [m, 6.1]], [], K, 0.02); kabartma(o, F, m - 0.2, m + 0.2, 5.45, 5.85, 'yildiz', K, { d: 0.05 });
        // taş külah: her yüzde kırık (üçgen alınlıklarla birleşen) dilim
        const T0 = [cx, 9.0, cz], q0 = hal(2.14, a), q1 = hal(2.14, b), mm = hal(2.0, (a + b) / 2); patla(t, BLOK, () => { const c = C(0.255, 0.155, 0.105), c2 = C(0.30, 0.20, 0.13); t.ucgen([q0[0], 5.62, q0[1]], [mm[0], 6.3, mm[1]], T0, c); t.ucgen([mm[0], 6.3, mm[1]], [q1[0], 5.62, q1[1]], T0, c2); }); } }); });
    for (let i = 0; i < 1; i++) carp(Array.from({ length: 8 }, (_, k) => { const a = (k + 0.5) * Math.PI / 4; return [cx + 2.0 * Math.sin(a), cz + 2.0 * Math.cos(a)]; }));
    const px = 9.55, pz = -12.95, hw = 0.78; patla(t, 0.15, () => { for (const [y, x, a, b] of [['+Z', pz + hw, px - hw, px + hw], ['-Z', pz - hw, px + hw, px - hw], ['-X', px - hw, pz - hw, pz + hw], ['+X', px + hw, pz + hw, pz - hw]]) { const F = yuzE(y, x, a, b), L = F.L; duvar(t, F, 0, L, 0.3, 4.9, [], K); panel(F, L / 2, 1.5, 0.75, 2.4, 'lale', { nu: 6, nv: 10, tek: [1, 2] }); sutunce(t, F, 0.08, 0.04, 0.9, 4.3, 0.09, K, { n: N(8) }); sutunce(t, F, L - 0.08, 0.04, 0.9, 4.3, 0.09, K, { n: N(8) }); kabartma(o, F, 0, L, 4.36, 4.62, 'zencerek', K, { d: 0.08, tekrar: [3, 1] }); silmeDuz(t, F, -0.1, L + 0.1, 4.62, [[0, 0.05], [0.12, 0.24], [0.28, 0.26], [0.32, 0]], SOLUK); }
      ham(t, () => { t.piramit(px, pz, 1.5, 4.92, 6.5, 4, BAZALT2, Math.PI / 4); }); }); carpKutu(px - hw, pz - hw, px + hw, pz + hw);
    for (const [x, z, a] of [[5.3, -14.5, 0], [3.7, -15.7, 0]]) { const w = 0.72, l = 0.95, y = AVLU2; patla(t, -0.1, () => { for (const [yy, dz, p, q] of [['+Z', z + l, x - w, x + w], ['-Z', z - l, x + w, x - w]]) { const F = yuzE(yy, dz, p, q), c = pencere(D, F, w, y + 0.55, 0.4, 0.62, { der: 0.2, goz: 0.1 }); yuzeyP(t, F, [[0, y], [2 * w, y], [2 * w, y + 1.35], [w, y + 1.95], [0, y + 1.35]], [c.c], SOLUK); yanak(t, F, c.c, 0, -0.2, SOLUK); } duvar(t, yuzE('+X', x + w, z + l, z - l), 0, 2 * l, y, y + 1.35, [], SOLUK); duvar(t, yuzE('-X', x - w, z - l, z + l), 0, 2 * l, y, y + 1.35, [], SOLUK); });
      ham(D.moloz, () => { const m = D.moloz, e = 0.13, g = C(0.20, 0.185, 0.17); for (const s of [-1, 1]) { m.dortgenYon([x + s * (w + e), y + 1.28, z - l - e], [x + s * (w + e), y + 1.28, z + l + e], [x, y + 2.06, z + l + e], [x, y + 2.06, z - l - e], g, [s, 1, 0]); for (const q of [-1, 1]) m.dortgenYon([x + s * (w + e), y + 1.18, z + q * (l + e)], [x + s * (w + e), y + 1.28, z + q * (l + e)], [x, y + 2.06, z + q * (l + e)], [x, y + 1.94, z + q * (l + e)], g, [0, 0, q]); m.dortgenYon([x + s * (w + e), y + 1.18, z - l - e], [x + s * (w + e), y + 1.18, z + l + e], [x + s * (w + e), y + 1.28, z + l + e], [x + s * (w + e), y + 1.28, z - l - e], g, [s, 0, 0]); } }); carpKutu(x - w, z - l, x + w, z + l); void a; } }

  // ================= Güney kanadı (yıkık odalar, cam örtü) =================
  { ham(D.moloz, () => yatay(D.moloz, [[-33, -20], [-4, -20], [-4, 28], [-18.4, 28], [-18.6, 24], [-33, -7]], -0.9, C(0.10, 0.075, 0.06)));
    sur(D, [-4.0, 15.4], [-4.0, -18.7], 0.6, -1, 1.25, { renk: SOLUK }); kutuM(me, -4.62, 1.25, -18.5, -4.5, 2.05, 15.2, C(0.07, 0.17, 0.15)); kiris(-4.7, 2.02, -18.6, -4.42, 2.12, 15.3);
    camLevha([[-10, 2.75, 14.6], [-4.6, 2.1, 14.6], [-4.6, 2.1, -18.5], [-10, 2.75, -18.5]]); D.cam.ucgen([-20.5, 1.9, -18.5], [-10, 2.75, -18.5], [-10, 2.75, 13.4], C(1)); D.cam.ucgen([-20.5, 1.9, -18.5], [-10, 2.75, 13.4], [-20.5, 1.9, -1.5], C(1)); D.cam.i.push(); for (const z of [-18.6, 14.7]) kiris(-10.1, 1.9, z - 0.06, -4.5, 2.1, z + 0.06); kiris(-10.12, 2.62, -18.6, -9.92, 2.86, 14.7);
    patla(D.moloz, 0, () => { for (const [z, x0, x1, h] of [[-18.0, -32, -21.4, 3.3], [-13.0, -32, -21.4, 3.7], [-8.2, -31.6, -21.4, 3.9]]) { sur(D, [x0, z + 0.45], [x1, z + 0.45], 0.9, -1, dislikUst(0, x1 - x0, h, 0.5, 80 + (z | 0), 1.2), { ag: D.moloz }); } sur(D, [-21.4, -19], [-21.4, 2], 0.8, -1, dislikUst(0, 21, 2.6, 0.7, 71, 1.3), { ag: D.moloz }); sur(D, [-22, 3], [-10, 16.6], 0.9, -1, dislikUst(0, 18.1, 3.6, 0.8, 72, 1.4), { ag: D.moloz }); sur(D, [-14, 27], [-14, 16], 0.8, -1, dislikUst(0, 11, 4.6, 0.8, 73, 1.2), { ag: D.moloz }); }); }

  // ================= Koruma çatıları =================
  const tonoz = (x0, x1, z0, z1, y0, yuk, eks, { panjurlu = false, uc = [1, 1] } = {}) => { camTonoz(D.cam, x0, x1, z0, z1, y0, yuk, eks, C(1)); if (panjurlu) for (const s of [0, 1]) if (uc[s]) { const z = s ? z1 + 0.05 : z0 - 0.05, F = s ? yuzE('+Z', z, x0, x1) : yuzE('-Z', z, x1, x0), L = F.L, gen = (v) => { const q = Math.max(0, (v - y0) / yuk); return q >= 1 ? 0 : v <= y0 ? L / 2 : (L / 2) * Math.sqrt(1 - q); }, h = mobil ? 0.4 : 0.2, n = Math.floor((yuk + 0.9) / h); for (let i = 0; i < n; i++) { const v = y0 - 0.9 + i * h, w0 = gen(v), w1 = gen(v + h); me.dortgen(F.P(L / 2 - w0, v, 0.08), F.P(L / 2 + w0, v, 0.08), F.P(L / 2 + w1, v + h * 0.72, 0.02), F.P(L / 2 - w1, v + h * 0.72, 0.02), CELIK); me.dortgen(F.P(L / 2 - w0, v + h * 0.7, 0), F.P(L / 2 + w0, v + h * 0.7, 0), F.P(L / 2 + w1, v + h, 0), F.P(L / 2 - w1, v + h, 0), C(0.3, 0.32, 0.33)); } for (let u = L / 6; u < L - 0.1; u += L / 6) { const q = y0 + yuk * (1 - (2 * u / L - 1) ** 2); kutuY(me, F, u - 0.04, u + 0.04, y0 - 0.9, q, 0, 0.12, CELIK); } } };
  { tonoz(21.7, 33.2, -7, 58.6, 6.35, 2.15, 'z'); // kuzey kanadı
    for (let i = 0; i <= 9; i++) { const x = 21.8 + i * 1.255; kiris(x - 0.05, 5.9, 58.55, x + 0.05, 6.35 + 2.1 * (1 - ((i / 9) * 2 - 1) ** 2), 58.7); } kiris(21.6, 5.85, 58.5, 33.3, 6.1, 58.75); kiris(21.45, 5.9, -7, 21.7, 6.3, 59, C(0.36, 0.45, 0.5));
    ham(t, () => yatay(t, [[21.5, -7.4], [33.2, -7.4], [33.3, 59], [21.5, 59.6]], -0.2, C(0.24, 0.20, 0.18))); for (const [z, h] of [[2, 4.4], [11, 4.9], [19, 4.2], [28, 5.2], [38, 4.4], [48, 4.7]]) sur(D, [21.6, z], [32.6, z], 0.8, -0.6, dislikUst(0, 11, h, 0.6, 90 + z, 1.3), { ag: D.moloz });
    // selamlık üstü: alçak eğik cam, dik camlı bölüm, basık tonoz
    camLevha([[11.5, 8.88, 26.6], [14.2, 8.98, 26.6], [14.2, 8.98, -7], [11.5, 8.88, -7]].reverse()); { const F = yuzE('-X', 14.2, -7, 26.8); D.cam.dortgen(F.P(0, 9), F.P(33.8, 9), F.P(33.8, 10), F.P(0, 10), C(1)); for (let u = 0; u <= 33.8; u += 2.6) kutuY(me, F, u - 0.06, u + 0.06, 8.9, 10.05, -0.05, 0.08, CELIK); }
    tonoz(14.2, 21.8, -7, 26.8, 10.0, 1.35, 'z'); for (let i = 0; i <= 6; i++) { const x = 14.3 + i * 1.24; kiris(x - 0.05, 9, 26.75, x + 0.05, 10.0 + 1.3 * (1 - ((i / 6) * 2 - 1) ** 2), 26.9); } sur(D, [21.5, -7], [21.5, 27.2], 0.8, -0.6, 9.7, { pat: 0 });
    // harem: tören salonu üstünde yüksek tonoz (doğu ucu panjurlu), kuzey ve batı kolları, mutfak önü
    tonoz(-2.9, 12.4, -51, -24.6, 9.5, 3.3, 'z', { panjurlu: true, uc: [0, 1] }); tonoz(12.4, 25.2, -61, -28, 8.9, 1.9, 'z', { panjurlu: true, uc: [0, 1] }); tonoz(-12.2, 12.4, -61.6, -51, 8.9, 1.9, 'x'); tonoz(-12.2, -2.9, -32.6, -20.2, 8.9, 1.5, 'z', { panjurlu: true, uc: [0, 1] }); camLevha([[-12.2, 8.9, -43.6], [-2.9, 9.2, -43.6], [-2.9, 9.2, -51], [-12.2, 8.9, -51]]); }
  { // mutfak kütlesi ve feneri
    const x0 = -12.3, x1 = -2.9, z0 = -43.6, z1 = -32.7, y = 12.1; for (const [a, b] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) sur(D, a, b, 0.9, 7.5, y, { ag: D.moloz, carpis: false });
    ham(t, () => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = C(0.42, 0.37, 0.32); for (const [a, b] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) t.ucgen([a[0], y, a[1]], [b[0], y, b[1]], [cx, y + 0.85, cz], r); }); kulecik(-7.6, -38.2, 12.5, 1.55, 2.1, 'kulah'); }

  // ================= Oda içleri =================
  const ic = icMekanKur(T, { yatay, kutuM, kiris, HAREM, AVLU2 });

  ham(t, () => { t.S = 1.7; yatay(t, [[-12, -61.5], [25, -61], [25, -19.9], [-12, -19.9]], HAREM - 0.015, ICDOSEME); yatay(t, [[12.2, -7.5], [21.5, -7.5], [21.5, 27.2], [12.2, 27.2]], 0.585, ICDOSEME); t.S = OLCEK.tas; });
  // ================= Ağlar, çarpışma, yüzey =================
  const grup = new THREE.Group(); grup.name = 'saray'; grup.position.set(MRK[0], KOT, MRK[1]); grup.rotation.y = Math.PI - AZIMUT; TAS_U.taban.value = KOT - 4;
  const icLod = new THREE.LOD(), icGrup = new THREE.Group(); icGrup.name = 'saray_ic'; icLod.position.set(6, 4, -26); icGrup.position.set(-6, -4, 26); icLod.addLevel(icGrup, 0); icLod.addLevel(new THREE.Object3D(), mobil ? 75 : 170); grup.add(icLod); for (const m of ic.meshler ?? []) icGrup.add(m); // uzaktan içerisi çizilmez
  let ucgen = 0; for (const A of T.parcalar) for (const k of ['tas', 'moloz', 'sur', 'oyma', 'parke', 'demir', 'metal', 'cam']) { const ag = A[k]; if (!ag.k) continue; const m = new THREE.Mesh(ag.geometri(), T.M[k]); m.name = 'saray_' + A.ad + '_' + k; m.castShadow = k !== 'cam' && k !== 'oyma' && k !== 'demir' && A.ad === 'dis'; m.receiveShadow = k !== 'cam'; if (k === 'cam') m.renderOrder = 2; ucgen += ag.i.length / 3; (A.ad === 'ic' ? icGrup : grup).add(m); for (const q of ['p', 'n', 'c', 'u', 'a', 'i']) ag[q] = []; /* ağ kuruldu: ham listeler bellekte durmasın */ }
  const duvarlar = T.carpisma.map((P) => ({ p: P.flatMap((q) => dunyaya(q[0], q[1])) }));
  const DIS = [[33.4, 59], [33.2, -18.6], [25.4, -18.5], [25.9, -61.3], [-12.5, -62.4], [-12.6, -20.7], [-33.1, -20.7], [-33.4, -7], [-18.9, 24], [-16.4, 62.4], [-0.3, 62], [-0.3, 63.3], [9.5, 63.3], [9.5, 61.8]], TERAS = [[27, -61], [23.5, -91.5], [-37.8, -61.8], [-34.4, -20.6], [-12.5, -20.7], [-12.5, -62.4]];
  const yuzeyY = (wx, wz) => { // yürünen döşeme (dünya y) ya da null
    const dx = wx - MRK[0], dz = wz - MRK[1]; if (dx * dx + dz * dz > 11000) return null; const [x, z] = yerele(wx, wz);
    if (!icindePoli(x, z, DIS)) return icindePoli(x, z, TERAS) ? KOT + TERAS_KOT : null;
    let y = 0; if (z < 30 && z > 28.95 && x > 2.1 && x < 8.7) y = 0.2; else if (z <= 28.95 && z > -18.3) y = AVLU2; else if (z <= -18.3) y = HAREM;
    if (z > -18.3 && z < -15.4) { const r = Math.hypot(x - 1.4, z + 18.3); if (r < 1.4) y = HAREM; else if (r < 1.85) y = 1.0; else if (r < 2.3) y = 0.8; else if (r < 2.75) y = 0.6; }
    const yi = ic.yuzey?.(x, z); return KOT + (yi ?? y);
  };
  Object.assign(grup.userData, { duvarlar, yuzeyY, dunyaya, yAvlu: KOT, ucgen, ic: icGrup, malzemeler: { tas: T.M.tas, moloz: T.M.moloz, oyma: T.M.oyma, doseme: T.M.tas, kaya: T.M.kaya, cam: T.M.metal },
    renk: { duvar: K, silme: SOLUK, oyma: K, cati: SOLUK, koyu: KOYU, nis: GOLGE, kubbe: KUBBE, kirmizi: KULAH, kulah: KULAH, nisTas: GOLGE }, kot: { dogu: 0, avlu1Bati: 0 }, zindanGirisi: { lx: 21.5, lz: 38.25, v0: 0, w: 2.6, h: 3.2 },
    guncelle: (gece) => { const k = grup.userData.karanlik; TAS_U.isik.value = k ? 0 : gece * 0.5; TAS_U.dolgu.value = k ? 0 : 0.16 * (1 - gece); } });
  void saray; return grup;
}
