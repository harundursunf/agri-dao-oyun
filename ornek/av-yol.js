// Av sahası toprak ve stabilize yolları: köy yolunun (koyler.js) üstüne fotoğraf dokulu şerit (CC0 toprak_yol, ambientCG
// Ground081). Yollar sahanın içinde 12 m'lik ızgarayla yolBul'dan toplanır (asfalt hariç); çizgi 2 m'de yeniden örneklenir.
// Şerit kaplama + banket genişliğinde, kenarda ve saha sınırında saydamlaşır; köy yolu kaplamasının 8 cm üstünde.
// Doku yol boyunca akar (u: enine, v: boyuna). Malzeme sahanın zinciriyle (hava: ıslaklık, kar; gök ışığı) av-saha.js'te.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';

// tabanY: arazinin görünen yüksekliği; köy yolu kaplaması bunun PAY kadar üstünde, bankette araziye iner (koyler.js ile aynı)
const PAY = { stabilize: 0.22, toprak: 0.14 };
export async function yolDokula(sahne, { mobil = false, yolBul, tabanY, sinir, kenarUzak, malzemeYap }) {
  const [renk, normal] = await Promise.all([doku('toprak_yol_renk'), mobil ? Promise.resolve(null) : doku('toprak_yol_normal', { renk: false })]);
  if (!renk) return null;
  const yollar = new Set();
  for (let x = sinir.x0; x <= sinir.x1; x += 12) for (let z = sinir.z0; z <= sinir.z1; z += 12) {
    const r = yolBul(x, z, 6); if (r && r.yol.yuzey !== 'asfalt') yollar.add(r.yol);
  }
  const P = [], U = [], C = [], I = [];
  const SUT = [-1, -0.62, 0, 0.62, 1]; // enine sütunlar (kenar → orta → kenar)
  for (const y of yollar) {
    // yeniden örnekle (2 m)
    const nk = [];
    for (let i = 1; i < y.n.length; i++) {
      const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.ceil(L / 2));
      for (let j = i === 1 ? 0 : 1; j <= k; j++) nk.push([ax + (bx - ax) * (j / k), az + (bz - az) * (j / k)]);
    }
    if (nk.length < 2) continue;
    const yarim = y.gen / 2 + 1.1, kapW = y.gen / 2, pay = PAY[y.yuzey] ?? 0.14; // banketin çoğu dahil; kaplama dışı saydamlaşır
    let s = 0, onceki = null;
    for (let i = 0; i < nk.length; i++) {
      const [x, z] = nk[i], a = nk[Math.max(0, i - 1)], b = nk[Math.min(nk.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      if (i) s += Math.hypot(x - nk[i - 1][0], z - nk[i - 1][1]);
      const ic = kenarUzak(x, z), satir = P.length / 3, ici = ic > -5;
      for (const f of SUT) {
        const o = f * yarim, px = x - tz * o, pz = z + tx * o, ban = Math.max(0, Math.min(1, (Math.abs(o) - kapW) / 1.3));
        P.push(px, tabanY(px, pz) + pay * (1 - ban) + 0.08 - ban * 0.02, pz); // kaplamanın (pürüz dahil) hemen üstü
        U.push((o / 4) + 0.5, s / 4);
        const kenar = Math.abs(o) <= kapW ? 1 : Math.max(0, 1 - (Math.abs(o) - kapW) / (yarim - kapW));
        C.push(1, 1, 1, kenar * Math.max(0, Math.min(1, (ic + 5) / 30)));
      }
      if (onceki !== null && ici) for (let c = 0; c < SUT.length - 1; c++) { const a0 = onceki + c, b0 = satir + c; I.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); } // yüzler yukarı
      onceki = satir;
    }
  }
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = malzemeYap(renk, normal);
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 0; mesh.name = 'av_yol_dokusu';
  sahne.add(mesh);
  return { mesh, yolSayisi: yollar.size };
}
