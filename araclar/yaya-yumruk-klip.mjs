// Yumruk yiyen yayanın hareketleri (ornek/yaya-yumruk.js): modeller/yaya/yaya-ek-yumruk.json + .bin
//   node araclar/yaya-yumruk-klip.mjs            üretir, denetler (yere batma, ayak kayması, kare bütçesi)
//   node araclar/yaya-yumruk-klip.mjs bak [klip …]   ayrıca kare kare resim: ciktilar/yaya-yumruk/<klip>-<kişi>.png (tarayıcısız çizici)
// kos: Rocketbox m/f_run_neutral (MIT). Düşme, yerde yatma, kalkma, irkilme pakette yok: aşağıdaki duruş anahtarlarından, kol ve bacak
// iki kemik çözümüyle kurulur. Kök hep kalçanın altındadır; kalçanın ileri geri yolu "yol" dizisine yazılır, aynı sayılar ornek/yaya-yumruk.js YOL'da durur.
// Eksen: +z öne, +x kişinin soluna, y yukarı; metre (bacağı 0,77 m olan kişi). Açı sırası [öne eğilme, dönme, yana yatma].
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from '../ornek/lib/three.module.js';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PROJE = 'C:/agrioyun', HAR = path.join(KOK, 'ciktilar/karakter/rocketbox/hareket'), YY = path.join(KOK, 'ornek/modeller/yaya');
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, J = JSON.parse(fs.readFileSync(path.join(YY, 'yaya.json'))), BIN = fs.readFileSync(path.join(YY, 'yaya.bin')), KEM = J.kemik;
const [PEL, S0, S1, S2, BOY, BAS] = [0, 1, 2, 3, 4, 5], KOL = [6, 14], BAC = [10, 18]; // köprücük+0 üst kol+1 ön kol+2 el+3 · uyluk+0 baldır+1 ayak+2 parmak+3
const BUTCE = 80;

// ---------------------------------------------------------------- iskelet
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), v3 = (a) => new V3(...a), kis = (x, a, b) => Math.max(a, Math.min(b, x));
const don = ([p = 0, y = 0, r = 0]) => new Q4().setFromAxisAngle(Y, y).multiply(new Q4().setFromAxisAngle(X, p)).multiply(new Q4().setFromAxisAngle(Z, r));
const cerceve = (a, b) => { const x = a.clone().normalize(), z = new V3().crossVectors(x, b).normalize(), y = new V3().crossVectors(z, x); return new Q4().setFromRotationMatrix(new M4().makeBasis(x, y, z)); };
function iskelet(k) {
  const p0 = [...Array(KEM).keys()].map((b) => new V3().fromArray(k.p, b * 3)), q0 = [...Array(KEM).keys()].map((b) => new Q4().fromArray(k.q, b * 4)), yon = (a, b) => p0[b].clone().sub(p0[a]).normalize();
  const kol = KOL.map((c, i) => { const s = i ? -1 : 1, u = yon(c + 1, c + 2), l = yon(c + 2, c + 3), dir = new V3(0, 0, -1), avuc = new V3(-s * 0.72, -0.62, -0.1); return { c, s, la: p0[c + 1].distanceTo(p0[c + 2]), lb: p0[c + 2].distanceTo(p0[c + 3]), uT: cerceve(u, dir).invert().multiply(q0[c + 1]), lT: cerceve(l, dir).invert().multiply(q0[c + 2]), eT: cerceve(l, avuc).invert().multiply(q0[c + 3]), eR: cerceve(l, dir).invert().multiply(q0[c + 3]) }; });
  const bac = BAC.map((c, i) => ({ c, s: i ? -1 : 1, la: p0[c].distanceTo(p0[c + 1]), lb: p0[c + 1].distanceTo(p0[c + 2]), uT: cerceve(yon(c, c + 1), Z).invert().multiply(q0[c]), lT: cerceve(yon(c + 1, c + 2), Z).invert().multiply(q0[c + 1]) }));
  const ofs = J.ust.map((u, b) => (u < 0 ? null : p0[b].clone().sub(p0[u])));
  // duruş → 22 kemiğin dünya dönüşü ve kalçanın yeri
  function coz(d) {
    const Q = Array(KEM), P = Array(KEM), pr = don(d.pr), gr = don(d.gr), br = don(d.br), R = Array(KEM); R[PEL] = pr; R[S0] = pr.clone().slerp(gr, 0.12); R[S1] = pr.clone().slerp(gr, 0.6); R[S2] = gr; R[BOY] = gr.clone().slerp(br, 0.4); R[BAS] = br;
    P[PEL] = v3(d.p); for (const b of [S0, S1, S2, BOY, BAS]) P[b] = P[J.ust[b]].clone().add(ofs[b].clone().applyQuaternion(R[J.ust[b]])); for (const b of [PEL, S0, S1, S2, BOY, BAS]) Q[b] = R[b].clone().multiply(q0[b]);
    const yer = (h) => (Array.isArray(h) ? v3(h) : h.g ? v3(h.g).applyQuaternion(gr).add(P[S2]) : v3(h.b).applyQuaternion(br).add(P[BAS])); // {g}: göğse göre · {b}: başa göre
    const ikil = (E, hedef, kutup, la, lb) => { const a = hedef.clone().sub(E); let L = a.length(); a.divideScalar(L); L = kis(L, Math.abs(la - lb) + 0.03, (la + lb) * 0.995); const k = kutup.clone().addScaledVector(a, -kutup.dot(a)).normalize(), c = kis((la * la + L * L - lb * lb) / (2 * la * L), -1, 1), s = Math.sqrt(1 - c * c), u = a.clone().multiplyScalar(c).addScaledVector(k, s), l = a.clone().multiplyScalar(L).addScaledVector(u, -la).normalize(); return { u, l, k }; };
    // bu iskelette köprücük boyna, uyluk ilk omura bağlı: yerleri J.ust'ten
    d.el.forEach((h, i) => {
      const K = kol[i], c = K.c; P[c] = P[J.ust[c]].clone().add(ofs[c].clone().applyQuaternion(R[J.ust[c]])); const kal = new Q4().setFromAxisAngle(Z, K.s * (d.omuz?.[i] ?? 0)); R[c] = gr.clone().multiply(kal); Q[c] = R[c].clone().multiply(q0[c]); P[c + 1] = P[c].clone().add(ofs[c + 1].clone().applyQuaternion(R[c]));
      const { u, l, k } = ikil(P[c + 1], yer(h), v3(d.dr[i]), K.la, K.lb); Q[c + 1] = cerceve(u, k).multiply(K.uT); Q[c + 2] = cerceve(l, k).multiply(K.lT); P[c + 2] = P[c + 1].clone().addScaledVector(u, K.la); P[c + 3] = P[c + 2].clone().addScaledVector(l, K.lb);
      const e = d.av?.[i]; Q[c + 3] = cerceve(l, k).multiply(K.eR); if (e) { const yn = e[3] !== undefined ? new V3(e[3], e[4], e[5]) : l, h2 = cerceve(yn, v3(e)).multiply(K.eT); Q[c + 3].slerp(h2, d.avG?.[i] ?? 1); } // avuç: baktığı yön (3), istenirse parmakların yönü (3)
    });
    d.ay.forEach((h, i) => {
      const K = bac[i], c = K.c; P[c] = P[J.ust[c]].clone().add(ofs[c].clone().applyQuaternion(R[J.ust[c]])); const { u, l, k } = ikil(P[c], yer(h), v3(d.dz[i]), K.la, K.lb); Q[c] = cerceve(u, k).multiply(K.uT); Q[c + 1] = cerceve(l, k).multiply(K.lT); P[c + 1] = P[c].clone().addScaledVector(u, K.la); P[c + 2] = P[c + 1].clone().addScaledVector(l, K.lb);
      const a = don(d.ar[i]); Q[c + 2] = a.clone().multiply(q0[c + 2]); P[c + 3] = P[c + 2].clone().add(ofs[c + 3].clone().applyQuaternion(a)); Q[c + 3] = a.multiply(new Q4().setFromAxisAngle(X, d.uc?.[i] ?? 0)).multiply(q0[c + 3]);
    });
    return { Q, p: P[PEL], P };
  }
  return { k, coz, bacak: k.bacak, p0 };
}

// ---------------------------------------------------------------- duruş anahtarları. t: saniye. Verilmeyen alan öncekinden sürer
const SOL = 0, AY = 0.099, dik = { p: [0, 0.85, 0], pr: [0, 0, 0], gr: [0.04, 0, 0], br: [0.05, 0, 0], omuz: [0, 0], el: [[0.27, 0.86, 0.06], [-0.27, 0.86, 0.06]], dr: [[0.3, 0, -1], [-0.3, 0, -1]], av: [null, null], ay: [[0.1, AY, 0.03], [-0.1, AY, -0.03]], ar: [[0, 0.15, 0], [0, -0.15, 0]], uc: [0, 0], dz: [[0.15, 0, 1], [-0.15, 0, 1]] };
const yer = [0, -1, 0];
const ANAHTAR = {
  // önden yumruk: baş savrulur, bir adım geri, dizler çözülür, oturur, sırtüstü devrilir, eli yüzünde kalır
  dus: { sn: 1.2, n: 16, k: [
    { t: 0, ...dik },
    { t: 0.08, p: [0, 0.845, -0.03], gr: [-0.12, 0.1, 0], br: [-0.5, 0.35, 0.08], el: [[0.3, 0.92, 0.1], [-0.3, 0.92, 0.1]] },
    { t: 0.24, p: [-0.02, 0.8, -0.2], pr: [-0.1, 0.12, 0], gr: [-0.3, 0.22, 0.05], br: [-0.42, 0.3, 0.05], omuz: [0.15, 0.15], el: [[0.5, 1.2, 0.16], [-0.46, 1.16, 0.12]], dr: [[0.6, -0.7, -0.5], [-0.6, -0.7, -0.5]], ay: [[0.1, AY + 0.01, 0.0], [-0.12, AY + 0.07, -0.3]], ar: [[-0.1, 0.15, 0], [0.25, -0.2, 0]] },
    { t: 0.42, p: [-0.02, 0.62, -0.42], pr: [-0.16, 0.1, 0], gr: [-0.36, 0.12, 0], br: [-0.15, 0.1, 0], el: [[0.5, 0.92, -0.35], [-0.5, 0.86, -0.42]], dr: [[0.6, 0.2, -1], [-0.6, 0.2, -1]], ay: [[0.11, AY + 0.02, 0.02], [-0.13, AY, -0.34]], ar: [[-0.3, 0.2, 0], [0, -0.2, 0]], dz: [[0.25, 0.4, 1], [-0.25, 0.4, 1]] },
    { t: 0.6, p: [0, 0.28, -0.66], pr: [-0.35, 0.05, 0], gr: [-0.45, 0.05, 0], br: [0.05, 0.05, 0], el: [[0.4, 0.2, -0.92], [-0.42, 0.14, -0.95]], dr: [[0.8, 0.5, -0.8], [-0.8, 0.5, -0.8]], av: [[...yer, 0.5, -0.1, -0.6], [...yer, -0.5, -0.1, -0.6]], ay: [[0.12, AY + 0.06, 0.0], [-0.15, AY + 0.01, -0.3]], ar: [[-0.5, 0.25, 0], [-0.15, -0.25, 0]], dz: [[0.3, 1, 0.6], [-0.3, 1, 0.6]] },
    { t: 0.7, p: [0, 0.135, -0.74], pr: [-0.7, 0.03, 0], gr: [-0.72, 0, 0], br: [-0.1, 0, 0], el: [[0.46, 0.06, -1.0], [-0.46, 0.06, -1.0]], ay: [[0.13, AY + 0.14, -0.1], [-0.15, AY + 0.07, -0.26]], ar: [[-0.6, 0.25, 0], [-0.4, -0.25, 0]], dz: [[0.3, 1, 0.3], [-0.3, 1, 0.3]] },
    { t: 0.86, p: [0, 0.13, -0.8], pr: [-1.25, 0, 0], gr: [-1.32, 0, 0], br: [-0.85, 0, 0], el: [[0.55, 0.06, -1.06], [-0.5, 0.1, -1.05]], ay: [[0.14, AY + 0.36, -0.24], [-0.14, AY + 0.26, -0.2]], ar: [[-0.75, 0.25, 0], [-0.7, -0.25, 0]] },
    { t: 1.0, p: [0, 0.12, -0.82], pr: [-1.5, 0, 0], gr: [-1.55, 0, 0.03], br: [-1.38, -0.05, 0], el: [[0.6, 0.06, -1.02], { b: [-0.17, -0.06, 0.24] }], dr: [[0.8, 0.5, -0.4], [-1, -0.1, 0.35]], av: [[...yer, 0.8, 0, 0.1], [0.5, 0, -0.9]], avG: [1, 0.6], ay: [[0.15, AY + 0.14, -0.26], [-0.13, AY + 0.14, -0.1]], ar: [[-0.35, 0.25, 0], [-0.75, -0.3, 0]] },
    { t: 1.2, p: [0, 0.118, -0.82], pr: [-1.53, 0, 0], gr: [-1.55, 0, 0.04], br: [-1.45, -0.28, 0], el: [[0.6, 0.05, -1.0], { b: [-0.09, 0.04, 0.15] }], avG: [1, 1], ay: [[0.16, AY, -0.24], [-0.15, AY - 0.02, -0.06]], ar: [[0, 0.25, 0], [-0.95, -0.45, 0]], dz: [[0.35, 1, 0.4], [-0.5, 1, 0.2]] },
  ] },
  // sırtüstünden: doğrulur, sol elle yerden destek alır, çömelir, ayağa kalkar
  kalk: { sn: 1.55, n: 14, bas: 'dus', k: [
    { t: 0.26, p: [0, 0.125, -0.8], pr: [-1.2, 0, 0], gr: [-0.95, 0.06, 0], br: [-0.45, 0, 0], el: [[0.5, 0.05, -1.02], [-0.42, 0.28, -0.72]], dr: [[0.7, 0.6, -0.8], [-1, 0.3, -0.3]], av: [[...yer, 0.6, 0, -0.6], null], ay: [[0.14, AY, -0.26], [-0.14, AY, -0.22]], ar: [[0, 0.2, 0], [-0.1, -0.2, 0]], dz: [[0.3, 1, 0.5], [-0.3, 1, 0.5]] },
    { t: 0.52, p: [0, 0.14, -0.74], pr: [-0.42, 0, 0], gr: [0.12, 0.1, 0.05], br: [0.1, 0, 0], el: [[0.42, 0.05, -0.92], [-0.24, 0.52, -0.3]], ay: [[0.13, AY, -0.28], [-0.13, AY, -0.32]], ar: [[0, 0.2, 0], [0, -0.2, 0]] },
    { t: 0.78, p: [0.03, 0.3, -0.56], pr: [0.35, 0.1, 0.05], gr: [0.72, 0.15, 0.12], br: [0.3, 0, 0], el: [[0.38, 0.05, -0.62], [-0.2, 0.55, -0.16]], av: [[...yer, 0.4, 0, 0.7], [...yer, 0.1, -0.2, 0.9]], ay: [[0.12, AY + 0.02, -0.34], [-0.13, AY, -0.32]], ar: [[0.15, 0.2, 0], [0, -0.2, 0]], uc: [-0.15, 0], dz: [[0.35, 0.3, 1], [-0.35, 0.3, 1]] },
    { t: 1.0, p: [0.01, 0.5, -0.42], pr: [0.55, 0.05, 0], gr: [0.85, 0.05, 0.03], br: [0.35, 0, 0], el: [[0.24, 0.48, -0.12], [-0.22, 0.54, -0.1]], dr: [[1, 0, -0.5], [-1, 0, -0.5]], av: [[...yer, -0.1, -0.2, 0.9], [...yer, 0.1, -0.2, 0.9]], ay: [[0.12, AY, -0.34], [-0.12, AY, -0.32]], ar: [[0, 0.2, 0], [0, -0.2, 0]], uc: [0, 0] },
    { t: 1.28, p: [0, 0.74, -0.35], pr: [0.3, 0, 0], gr: [0.42, 0, 0], br: [0.12, 0, 0], el: [[0.3, 0.76, -0.12], [-0.3, 0.76, -0.14]], dr: [[0.5, 0, -1], [-0.5, 0, -1]], av: [null, null] },
    { t: 1.55, p: [0, 0.84, -0.32], pr: [0.05, 0, 0], gr: [0.14, 0, 0], br: [0.05, 0, 0], el: [[0.28, 0.9, -0.2], [-0.28, 0.9, -0.2]], ay: [[0.11, AY, -0.31], [-0.11, AY, -0.34]] },
  ] },
  // arkadan yumruk: öne sendeler, diz üstü düşer, elleriyle tutunur, yüzükoyun kalır
  duson: { sn: 1.05, n: 14, k: [
    { t: 0, ...dik },
    { t: 0.1, p: [0, 0.84, 0.06], pr: [0.08, 0, 0], gr: [0.12, -0.1, 0], br: [0.5, -0.1, 0], el: [[0.33, 0.95, -0.02], [-0.33, 0.95, -0.02]] },
    { t: 0.28, p: [0, 0.76, 0.28], pr: [0.3, 0, 0], gr: [0.55, -0.05, 0], br: [0.35, 0, 0], el: [[0.34, 0.92, 0.55], [-0.34, 0.95, 0.6]], dr: [[0.8, -0.6, -0.3], [-0.8, -0.6, -0.3]], ay: [[0.1, AY + 0.05, 0.02], [-0.12, AY + 0.03, 0.4]], ar: [[0.5, 0.12, 0], [-0.1, -0.15, 0]], uc: [-0.4, 0] },
    { t: 0.46, p: [0, 0.5, 0.48], pr: [0.45, 0, 0], gr: [0.8, 0, 0], br: [0.4, 0, 0], el: [[0.3, 0.42, 0.98], [-0.3, 0.42, 1.0]], av: [[0, -0.7, 0.7, 0.1, 0.5, 0.5], [0, -0.7, 0.7, -0.1, 0.5, 0.5]], ay: [[0.11, AY + 0.06, 0.06], [-0.12, AY + 0.07, 0.34]], ar: [[0.9, 0.1, 0], [0.4, -0.12, 0]], uc: [-0.7, -0.3], dz: [[0.2, -0.3, 1], [-0.2, -0.3, 1]] },
    { t: 0.62, p: [0, 0.36, 0.62], pr: [0.85, 0, 0], gr: [1.1, 0, 0], br: [0.55, 0, 0], el: [[0.32, 0.07, 1.12], [-0.32, 0.07, 1.14]], dr: [[1, 0.5, -0.3], [-1, 0.5, -0.3]], av: [[...yer, -0.1, 0, 1], [...yer, 0.1, 0, 1]], ay: [[0.12, AY + 0.03, 0.1], [-0.12, AY + 0.04, 0.16]], ar: [[1.2, 0.1, 0], [1.2, -0.1, 0]], uc: [-0.9, -0.9] },
    { t: 0.8, p: [0, 0.16, 0.8], pr: [1.4, 0, 0], gr: [1.45, 0, 0], br: [1.0, 0.1, 0], el: [[0.36, 0.06, 1.2], [-0.36, 0.06, 1.22]], ay: [[0.13, AY + 0.02, 0.06], [-0.13, AY + 0.03, 0.06]], ar: [[1.9, 0.1, 0], [1.8, -0.1, 0]], uc: [-0.4, -0.4], dz: [[0.25, -1, 0.1], [-0.25, -1, 0.1]] },
    { t: 1.05, p: [0, 0.128, 0.84], pr: [1.55, 0, 0], gr: [1.56, 0.0, 0.03], br: [1.5, 0.75, 0], el: [[0.4, 0.05, 1.22], [-0.36, 0.05, 1.32]], ay: [[0.15, 0.085, 0.08], [-0.13, 0.085, 0.09]], ar: [[2.6, 0.25, 0], [2.6, -0.2, 0]], uc: [0, 0] },
  ] },
  // yüzükoyundan: kollarla iter, dizlerinin üstüne gelir, sağ ayağını öne basıp kalkar
  kalkon: { sn: 1.4, n: 12, bas: 'duson', k: [
    { t: 0.28, p: [0, 0.2, 0.8], pr: [1.25, 0, 0], gr: [1.08, 0, 0], br: [0.7, 0.1, 0], el: [[0.32, 0.05, 1.2], [-0.32, 0.05, 1.22]], dr: [[1, 0.4, -0.6], [-1, 0.4, -0.6]], ay: [[0.13, AY, 0.12], [-0.13, AY, 0.13]], ar: [[1.9, 0.15, 0], [1.9, -0.15, 0]], uc: [-0.4, -0.4] },
    { t: 0.55, p: [0, 0.44, 0.66], pr: [0.95, 0, 0], gr: [1.05, 0, 0], br: [0.55, 0, 0], el: [[0.26, 0.05, 1.16], [-0.26, 0.05, 1.16]], ay: [[0.13, AY + 0.03, 0.26], [-0.13, AY + 0.1, 0.46]], ar: [[1.2, 0.1, 0], [0.5, -0.1, 0]], uc: [-1.0, -0.3], dz: [[0.15, -0.6, 1], [-0.4, 0.2, 1]] },
    { t: 0.82, p: [0, 0.52, 0.74], pr: [0.55, 0, 0], gr: [0.8, 0, 0], br: [0.35, 0, 0], el: [[0.3, 0.3, 1.02], [-0.22, 0.56, 1.0]], dr: [[1, 0, -0.6], [-1, 0, -0.5]], av: [null, [...yer, 0.1, -0.2, 0.9]], ay: [[0.13, AY + 0.05, 0.5], [-0.13, AY, 0.86]], ar: [[0.7, 0.1, 0], [0, -0.12, 0]], uc: [-0.7, 0], dz: [[0.25, 0, 1], [-0.25, 0.2, 1]] },
    { t: 1.1, p: [0, 0.74, 0.82], pr: [0.25, 0, 0], gr: [0.4, 0, 0], br: [0.12, 0, 0], el: [[0.3, 0.78, 0.98], [-0.3, 0.78, 1.0]], dr: [[0.5, 0, -1], [-0.5, 0, -1]], av: [null, null], ay: [[0.12, AY + 0.03, 0.72], [-0.12, AY, 0.86]], ar: [[0.25, 0.12, 0], [0, -0.12, 0]], uc: [-0.25, 0] },
    { t: 1.4, p: [0, 0.845, 0.86], pr: [0.04, 0, 0], gr: [0.12, 0, 0], br: [0.05, 0, 0], el: [[0.28, 0.9, 0.96], [-0.28, 0.9, 0.96]], ay: [[0.11, AY, 0.87], [-0.11, AY, 0.86]], ar: [[0, 0.15, 0], [0, -0.15, 0]], uc: [0, 0] },
  ] },
  // yanındaki irkilir: omuzlar kalkar, eller yüzün önüne gelir, gövde geri çekilir, sonra gevşer
  irkil: { sn: 0.8, n: 8, k: [
    { t: 0, ...dik },
    { t: 0.16, p: [0, 0.8, -0.05], pr: [0.05, 0, 0], gr: [-0.05, 0, 0], br: [0.18, 0.25, 0], omuz: [0.3, 0.3], el: [{ g: [0.13, 0.2, 0.34] }, { g: [-0.15, 0.14, 0.36] }], dr: [[0.8, -1, 0], [-0.8, -1, 0]], av: [[0, 0.1, 1, 0, 1, 0], [0, 0.1, 1, 0, 1, 0]] },
    { t: 0.42, p: [0, 0.8, -0.07], pr: [0.05, 0, 0], gr: [-0.08, 0, 0], br: [0.1, 0.1, 0], omuz: [0.25, 0.25], el: [{ g: [0.15, 0.14, 0.36] }, { g: [-0.17, 0.08, 0.38] }] },
    { t: 0.8, p: [0, 0.835, -0.03], gr: [0.02, 0, 0], br: [0.05, 0, 0], omuz: [0.05, 0.05], el: [{ g: [0.17, -0.12, 0.3] }, { g: [-0.17, -0.16, 0.3] }], avG: [0.6, 0.6] },
  ] },
};

// anahtarlar arası: yerler Catmull-Rom (zaman ağırlıklı), dönüşler küresel
function duruslar(ad) {
  const A = ANAHTAR[ad]; if (A.tam) return A.tam; const l = []; let o = A.bas ? { ...duruslar(A.bas).at(-1), t: 0 } : null; if (o) l.push(o); for (const k of A.k) { o = { ...(o ?? {}), ...k }; l.push(o); } return (A.tam = l);
}
function ara(ad, t, I) {
  const L = duruslar(ad); let i = 0; while (i < L.length - 2 && t > L[i + 1].t) i++; const a = L[i], b = L[i + 1], z = L[i - 1] ?? a, c = L[i + 2] ?? b, h = b.t - a.t, u = kis((t - a.t) / h, 0, 1);
  const say = (A, B, Z0, C0) => { const eg = (x0, x1, x2, t0, t1, t2) => { const s1 = (x1 - x0) / ((t1 - t0) || 1e9), s2 = (x2 - x1) / ((t2 - t1) || 1e9); return s1 * s2 <= 0 ? 0 : (2 * s1 * s2) / (s1 + s2); }, m0 = z === a ? 0 : eg(Z0, A, B, z.t, a.t, b.t), m1 = c === b ? 0 : eg(A, B, C0, a.t, b.t, c.t), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * A + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * B + (u3 - u2) * h * m1; }; // tek yönlü: anahtarı aşmaz
  const diz = (A, B, Z0, C0) => A.map((x, k) => say(x, B[k], Z0[k], C0[k])), hed = (q, d) => (Array.isArray(d) ? d : I.coz(q).P && null);
  const cik = {}; for (const f of ['p', 'pr', 'gr', 'br', 'omuz', 'uc']) cik[f] = diz(a[f] ?? [0, 0], b[f] ?? [0, 0], z[f] ?? [0, 0], c[f] ?? [0, 0]);
  const dunya = (q, i2) => { const e = q.el[i2]; if (Array.isArray(e)) return e; const gr = don(q.gr), br = don(q.br), P = I.coz({ ...q, el: [[0.3, 0.8, 0], [-0.3, 0.8, 0]] }).P; return (e.g ? v3(e.g).applyQuaternion(gr).add(P[S2]) : v3(e.b).applyQuaternion(br).add(P[BAS])).toArray(); };
  cik.el = [0, 1].map((s) => diz(dunya(a, s), dunya(b, s), dunya(z, s), dunya(c, s))); for (const f of ['dr', 'ay', 'ar', 'dz']) cik[f] = [0, 1].map((s) => diz(a[f][s], b[f][s], z[f][s], c[f][s]));
  const yum = u * u * (3 - 2 * u); cik.av = [0, 1].map((s) => { const A = a.av?.[s], B = b.av?.[s]; if (!A && !B) return null; if (!A || !B) return A ?? B; const A6 = A.length === 6, B6 = B.length === 6; return A6 && B6 ? A.map((x, k) => x + (B[k] - x) * yum) : [0, 1, 2].map((k) => A[k] + (B[k] - A[k]) * yum); }); cik.avG = [0, 1].map((s) => { const g = (q) => (q.av?.[s] ? q.avG?.[s] ?? 1 : 0); return g(a) + (g(b) - g(a)) * yum; });
  return cik;
}

// ---------------------------------------------------------------- ağ (yere batma denetimi ve çizim için)
const agOku = (k, ad) => { const m = k[ad], al = (T, o, n) => new T(BIN.buffer.slice(BIN.byteOffset + o, BIN.byteOffset + o + n * T.BYTES_PER_ELEMENT)); return { P: al(Int16Array, m.konum, m.kose * 3), U: al(Uint16Array, m.uv, m.kose * 2), X: al(Uint8Array, m.ek, m.kose * 8), I: al(Uint16Array, m.dizin, m.ucgen * 3), n: m.kose }; };
function giydir(k, ag, Q, p) { // yükleyicideki (yaya-kalabalik.js) hesabın aynısı → köşelerin dünya yeri
  const M = [], W = []; for (let b = 0; b < KEM; b++) { const u = J.ust[b], ters = (i) => new Q4().fromArray(k.q, i * 4).invert(), v = u < 0 ? p.clone() : new V3(k.p[b * 3] - k.p[u * 3], k.p[b * 3 + 1] - k.p[u * 3 + 1], k.p[b * 3 + 2] - k.p[u * 3 + 2]).applyQuaternion(ters(u)).applyQuaternion(Q[u]).add(W[u]); W.push(v); const m = new M4().makeRotationFromQuaternion(Q[b].clone().multiply(ters(b))), o = new V3().fromArray(k.p, b * 3).applyMatrix4(m); M.push(m.setPosition(v.clone().sub(o))); }
  const o = new Float32Array(ag.n * 3), a = new V3(), b = new V3(); for (let i = 0; i < ag.n; i++) { a.set(ag.P[i * 3], ag.P[i * 3 + 1], ag.P[i * 3 + 2]).divideScalar(1e4); b.copy(a); const w = ag.X[i * 8 + 5] / 255; a.applyMatrix4(M[ag.X[i * 8 + 3]]).multiplyScalar(w).addScaledVector(b.applyMatrix4(M[ag.X[i * 8 + 4]]), 1 - w); if (ag.X[i * 8 + 6] === 4) a.set(0, 0.5, 0); o.set([a.x, a.y, a.z], i * 3); } return { o, W };
}

// ---------------------------------------------------------------- üretim
const parca = []; let bayt = 0; const yaz = (d) => { const b = Buffer.from(d.buffer, d.byteOffset, d.byteLength), y = bayt; parca.push(b); bayt += b.length; const e = (4 - (bayt % 4)) % 4; if (e) { parca.push(Buffer.alloc(e)); bayt += e; } return y; };
const cikti = { kaynak: 'kos: Microsoft Rocketbox (MIT); dus, kalk, duson, kalkon, irkil: kodla (araclar/yaya-yumruk-klip.mjs)', klip: { e: {}, k: {} } }, KARE = { e: {}, k: {} }, YOL = {};
const paketle = (c, ad, kareler, ks, ek) => { const n = kareler.length, Q = new Int16Array(n * KEM * 4), P = new Float32Array(n * 3), once = []; kareler.forEach((f, i) => { P.set(f.p, i * 3); f.Q.forEach((q, k) => { q = q.clone().normalize(); if (once[k] && once[k].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); once[k] = q; Q.set(q.toArray().map((v) => Math.round(v * 32767)), (i * KEM + k) * 4); }); }); KARE[c][ad] = kareler; cikti.klip[c][ad] = { n, ks: +ks.toFixed(3), hiz: 0, ...ek, q: yaz(Q), p: yaz(P) }; };

const { FBXLoader } = await (async () => { globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) }; const w = console.warn; console.warn = (...a) => { if (!/THREE/.test(String(a[0]))) w(...a); }; return import(pathToFileURL(`${PROJE}/node_modules/three/examples/jsm/loaders/FBXLoader.js`).href); })(), T2 = await import(pathToFileURL(`${PROJE}/node_modules/three/build/three.module.js`).href);
const KEMIK = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['L', 'R'].flatMap((y) => ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0'].map((k) => `${y}_${k}`))].map((k) => `Bip01_${k}`);
for (const c of ['e', 'k']) { // koşma: bir çevrim, ilerleme çıkarılır (yaya-uret.mjs ile aynı hesap)
  const b = fs.readFileSync(path.join(HAR, `${c === 'e' ? 'm' : 'f'}_run_neutral.fbx`)), g = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''), klip = g.animations.sort((x, y) => y.tracks.length - x.tracks.length)[0]; g.scale.setScalar(0.01);
  const kb = new Map(); g.traverse((o) => { if (/^Bip01/.test(o.name) && !kb.has(o.name)) kb.set(o.name, o); }); const mk = new T2.AnimationMixer(g); mk.clipAction(klip).play(); const T = klip.duration, n = 16, P = (ad) => new V3().copy(kb.get(`Bip01_${ad}`).getWorldPosition(new T2.Vector3()));
  const an = (z) => { mk.setTime(Math.min(z, T * 0.99999)); g.updateMatrixWorld(true); return { q: KEMIK.map((k) => new Q4().copy(kb.get(k).getWorldQuaternion(new T2.Quaternion()))), p: P('Pelvis') }; }, l = []; for (let i = 0; i <= n; i++) l.push(an((T * i) / n)); an(0); const bacak = P('L_Thigh').distanceTo(P('L_Calf')) + P('L_Calf').distanceTo(P('L_Foot'));
  const hiz = l[n].p.clone().sub(l[0].p).divideScalar(T); hiz.y = 0; const orta = new V3(); for (let i = 0; i < n; i++) orta.add(l[i].p.clone().addScaledVector(hiz, (-T * i) / n)); orta.divideScalar(n); const dn = new Q4().setFromUnitVectors(hiz.clone().normalize(), Z);
  paketle(c, 'kos', l.slice(0, n).map((f, i) => ({ Q: f.q.map((q) => dn.clone().multiply(q)), p: f.p.clone().addScaledVector(hiz, (-T * i) / n).sub(new V3(orta.x, 0, orta.z)).applyQuaternion(dn).divideScalar(bacak).toArray() })), n / T, { hiz: +(hiz.length() / bacak).toFixed(4) });
  console.log(c, 'kos', 'süre', T.toFixed(2), 'kare', n, 'hız', hiz.length().toFixed(2), 'm/sn');
}
const kisiler = (c) => J.kisi.filter((k) => k.c === c), aglar = new Map(J.kisi.map((k) => [k, agOku(k, 'uzak')]));
for (const ad in ANAHTAR) {
  const A = ANAHTAR[ad], bz = A.bas ? duruslar(A.bas).at(-1).p[2] : 0; let yol = null;
  for (const c of ['e', 'k']) {
    const I = iskelet(kisiler(c)[0]), l = []; let enBat = 0, enHava = 0;
    for (let i = 0; i < A.n; i++) {
      const d = ara(ad, (A.sn * i) / (A.n - 1), I), s = I.coz(d), z = s.p.z; (yol ??= []).length < A.n && yol.push(+((z - bz) / I.bacak).toFixed(4)); s.p.z = 0; const p = s.p.clone().divideScalar(I.bacak);
      // yere oturt: en az batan kişiye göre (uzun mantonun eteği yere girebilir, gövde havada kalmasın)
      const alt = () => kisiler(c).map((k) => { const { o } = giydir(k, aglar.get(k), s.Q, p.clone().multiplyScalar(k.bacak)); let m = 9; for (let q = 1; q < o.length; q += 3) if (o[q] < m) m = o[q]; return m; }), a0 = alt(), ort = Math.max(...a0); const duz = ort < 0.002 ? 0.002 - ort : ad === 'irkil' || i === 0 || i === A.n - 1 || /^dus/.test(ad) && i > A.n * 0.8 ? 0.002 - ort : 0; p.y += duz / I.bacak; enBat = Math.min(enBat, ...a0.map((x) => x + duz)); enHava = Math.max(enHava, ort + duz);
      l.push({ Q: s.Q, p: p.toArray(), duz });
    }
    paketle(c, ad, l, (A.n - 1) / A.sn, { tek: true }); console.log(c, ad.padEnd(6), 'kare', A.n, 'en çok batma', enBat.toFixed(3), 'en çok boşluk', enHava.toFixed(3), 'düzeltme', l.map((f) => f.duz.toFixed(2)).join(' '));
  }
  if (ad !== 'irkil') YOL[ad] = yol;
}
const top = Object.values(cikti.klip.e).reduce((a, k) => a + k.n, 0); console.log('kişi başına kare', top, top <= BUTCE ? 'TAMAM' : 'HATA: bütçe aşıldı');
cikti.yol = YOL; fs.writeFileSync(path.join(YY, 'yaya-ek-yumruk.bin'), Buffer.concat(parca)); fs.writeFileSync(path.join(YY, 'yaya-ek-yumruk.json'), JSON.stringify(cikti)); console.log('yaya-ek-yumruk', Math.round(bayt / 1024), 'KB'); console.log('YOL', JSON.stringify(YOL));

// ---------------------------------------------------------------- resim
if (process.argv[2] === 'bak') {
  const sharp = createRequire(pathToFileURL(`${PROJE}/package.json`))('sharp'), R = await sharp(path.join(YY, '512/yaya.webp')).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), CIK = path.join(KOK, 'ciktilar/yaya-yumruk'); fs.mkdirSync(CIK, { recursive: true });
  const istenen = process.argv.slice(3), H = 210, OL = 100, SUT = 6;
  for (const ad of istenen.length ? istenen : Object.keys(cikti.klip.e)) for (const no of [0, 6]) {
    const k = J.kisi[no], l = KARE[k.c][ad], ag = agOku(k, 'yakin'), sat = Math.ceil(l.length / SUT), G = SUT * H, B = sat * H * 2, img = Buffer.alloc(G * B * 3, 205), zt = new Float32Array(G * B).fill(-1e9);
    l.forEach((f, i) => { for (const gor of [0, 1]) { // 0: yandan, 1: önden çaprazdan yukarıdan
      const { o } = giydir(k, ag, f.Q, v3(f.p).multiplyScalar(k.bacak)), ox = (i % SUT) * H + H / 2, oy = (Math.floor(i / SUT) * 2 + gor) * H + H * (gor ? 0.72 : 0.94), yw = gor ? 0.75 : Math.PI / 2, eg = gor ? 0.45 : 0, cy = Math.cos(yw), sy = Math.sin(yw), ce = Math.cos(eg), se = Math.sin(eg), pr = new Float32Array(ag.n * 3);
      for (let q = 0; q < ag.n; q++) { const x = o[q * 3], y = o[q * 3 + 1], z = o[q * 3 + 2], a = x * cy - z * sy, b = x * sy + z * cy; pr[q * 3] = ox + a * OL; pr[q * 3 + 1] = oy - (y * ce - b * se) * OL; pr[q * 3 + 2] = b * ce + y * se; }
      if (!gor) for (let x = ox - H / 2; x < ox + H / 2; x++) img.fill(90, (Math.round(oy) * G + x) * 3, (Math.round(oy) * G + x) * 3 + 3);
      for (let t = 0; t < ag.I.length; t += 3) { const [a, b, c] = [ag.I[t], ag.I[t + 1], ag.I[t + 2]], al = (pr[b * 3] - pr[a * 3]) * (pr[c * 3 + 1] - pr[a * 3 + 1]) - (pr[c * 3] - pr[a * 3]) * (pr[b * 3 + 1] - pr[a * 3 + 1]); if (al >= 0) continue; const n = new V3(o[b * 3] - o[a * 3], o[b * 3 + 1] - o[a * 3 + 1], o[b * 3 + 2] - o[a * 3 + 2]).cross(new V3(o[c * 3] - o[a * 3], o[c * 3 + 1] - o[a * 3 + 1], o[c * 3 + 2] - o[a * 3 + 2])).normalize(), is = 0.62 + 0.5 * Math.max(0, n.y * 0.7 + n.x * 0.4 + n.z * 0.4);
        const X0 = Math.max((i % SUT) * H, Math.floor(Math.min(pr[a * 3], pr[b * 3], pr[c * 3]))), X1 = Math.min((i % SUT) * H + H - 1, Math.ceil(Math.max(pr[a * 3], pr[b * 3], pr[c * 3]))), y0 = (Math.floor(i / SUT) * 2 + gor) * H, Y0 = Math.max(y0, Math.floor(Math.min(pr[a * 3 + 1], pr[b * 3 + 1], pr[c * 3 + 1]))), Y1 = Math.min(y0 + H - 1, Math.ceil(Math.max(pr[a * 3 + 1], pr[b * 3 + 1], pr[c * 3 + 1])));
        for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const w1 = ((x - pr[a * 3]) * (pr[c * 3 + 1] - pr[a * 3 + 1]) - (pr[c * 3] - pr[a * 3]) * (y - pr[a * 3 + 1])) / al, w2 = ((pr[b * 3] - pr[a * 3]) * (y - pr[a * 3 + 1]) - (x - pr[a * 3]) * (pr[b * 3 + 1] - pr[a * 3 + 1])) / al; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; const w0 = 1 - w1 - w2, z = pr[a * 3 + 2] * w0 + pr[b * 3 + 2] * w1 + pr[c * 3 + 2] * w2, q = y * G + x; if (z <= zt[q]) continue; const u = (ag.U[a * 2] * w0 + ag.U[b * 2] * w1 + ag.U[c * 2] * w2) / 65535, vv = 1 - (ag.U[a * 2 + 1] * w0 + ag.U[b * 2 + 1] * w1 + ag.U[c * 2 + 1] * w2) / 65535, r = (Math.min(R.info.height - 1, Math.floor(vv * R.info.height)) * R.info.width + Math.min(R.info.width - 1, Math.floor(u * R.info.width))) * 4; if (ag.X[a * 8 + 7] && R.data[r + 3] < 100) continue; zt[q] = z; for (let e = 0; e < 3; e++) img[q * 3 + e] = Math.min(255, (R.data[r + e] * 0.8 + 45) * is); } } } });
    await sharp(img, { raw: { width: G, height: B, channels: 3 } }).png().toFile(path.join(CIK, `${ad}-${no}.png`));
  }
  console.log('resimler', CIK);
}
