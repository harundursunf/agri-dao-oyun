// Av sahası çimeni: CC0 ot kartları (ornek/varlik/doku/ot_yesil_1..2, ot_kuru_1..2; Poly Haven grass_medium_01).
// Oyuncunun çevresinde (masaüstü 64 m, telefon 34 m) 8 m'lik hücrelerde, hücre başına sabit (karıştırmalı) konumlarda üç
// çapraz kartlı ot tutamları. Çayırda sık, orman tabanında seyrek, yolda/suda/dik kayada yok. Mevsim: yazın yeşil ağırlıklı,
// sonbaharda kuru, kışın karın içinden çıkan seyrek kuru ot. Uzak kenarda küçülerek kaybolur. Tür başına tek çizim.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';

const KARTLAR = ['ot_yesil_1', 'ot_yesil_2', 'ot_kuru_1', 'ot_kuru_2', 'cicek_1', 'cicek_2']; // 4–5: kır çiçeği (ilkbahar, yaz)
const H = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

function tutamGeometrisi(en, boy) { // üç çapraz dik kart (60° arayla), normaller yukarı (zeminle aynı ışık)
  const P = [], N = [], U = [], I = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI, cx = Math.cos(a) * en / 2, cz = Math.sin(a) * en / 2, b = P.length / 3;
    for (const [s, y, u, v] of [[-1, -0.03, 0, 0], [1, -0.03, 1, 0], [1, boy, 1, 1], [-1, boy, 0, 1]]) { P.push(cx * s, y, cz * s); N.push(0, 1, 0); U.push(u, v); }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}

// sahne: grup · mobil · malzemeYap(map): sahanın zinciriyle (rüzgâr, gök ışığı, hava) malzeme ·
// yogunluk(x, z): 0..1 (çayır 1, orman 0.2, yol/su/dik 0) · yerY(x, z)
export async function cimenKur(sahne, { mobil = false, malzemeYap, yogunluk, yerY }) {
  const dokular = await Promise.all(KARTLAR.map((a) => doku(`${a}.png`, { tekrar: false })));
  if (dokular.some((t) => !t)) return null;
  const R = mobil ? 34 : 64, HC = 8, YOG = mobil ? 7 : 13, KAP = mobil ? 1800 : 5600;
  const meshler = dokular.map((t, i) => {
    const asp = t.image.height / t.image.width, m = new THREE.InstancedMesh(tutamGeometrisi(1.15, asp * 1.15), malzemeYap(t), KAP);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.name = 'av_cimen_' + KARTLAR[i];
    sahne.add(m); return m;
  });
  let sonX = 1e9, sonZ = 1e9, sonMevsim = '', mevsimP = [0.7, 0.3]; // [yeşil payı, kuru payı]
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
  function yaz(px, pz) {
    const say = KARTLAR.map(() => 0), R2 = R * R;
    const i0 = Math.floor((px - R) / HC), i1 = Math.floor((px + R) / HC), j0 = Math.floor((pz - R) / HC), j1 = Math.floor((pz + R) / HC);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const cx = (i + 0.5) * HC, cz = (j + 0.5) * HC, yg = yogunluk(cx, cz); if (yg <= 0.01) continue;
      const n = Math.round(YOG * yg * (0.6 + 0.8 * H(i, j, 1)));
      for (let k = 0; k < n; k++) {
        const x = i * HC + H(i, j, 10 + k) * HC, z = j * HC + H(i, j, 40 + k) * HC, dx = x - px, dz = z - pz, d2 = dx * dx + dz * dz;
        if (d2 > R2 || yogunluk(x, z) < H(i, j, 70 + k) * 0.6) continue;
        const kuru = H(i, j, 90 + k) < mevsimP[1] / (mevsimP[0] + mevsimP[1]), cicek = !kuru && H(i, j, 240 + k) < (mevsimP[3] ?? 0);
        const tur = cicek ? 4 + (H(i, j, 270 + k) < 0.5 ? 0 : 1) : (kuru ? 2 : 0) + (H(i, j, 120 + k) < 0.5 ? 0 : 1);
        if (say[tur] >= KAP) continue;
        const kenar = Math.min(1, (R - Math.sqrt(d2)) / (R * 0.25)), olc = (0.7 + 0.7 * H(i, j, 150 + k)) * (0.35 + 0.65 * kenar) * (mevsimP[2] ?? 1);
        _q.setFromAxisAngle(_y, H(i, j, 180 + k) * 6.283);
        _m.compose(_p.set(x, yerY(x, z), z), _q, _s.set(olc, olc * (0.8 + 0.4 * H(i, j, 210 + k)), olc));
        meshler[tur].setMatrixAt(say[tur]++, _m);
      }
    }
    meshler.forEach((m, t) => { m.count = say[t]; m.instanceMatrix.needsUpdate = true; });
  }
  return {
    meshler,
    // her kare: oyuncu 3 m yürüdüyse ya da mevsim değiştiyse yeniden diz
    guncelle(px, pz, mevsim, gorunur = true) {
      for (const m of meshler) m.visible = gorunur;
      if (!gorunur) return;
      if (mevsim !== sonMevsim) {
        sonMevsim = mevsim; mevsimP = mevsim === 'kis' ? [0, 1, 0.75, 0] : mevsim === 'sonbahar' ? [0.25, 0.75, 1, 0] : mevsim === 'ilkbahar' ? [0.9, 0.1, 1, 0.12] : [0.65, 0.35, 1, 0.07]; // [yeşil, kuru, boy, çiçek]
        sonX = 1e9;
      }
      if (Math.abs(px - sonX) + Math.abs(pz - sonZ) < 3) return;
      sonX = px; sonZ = pz; yaz(px, pz);
    },
  };
}
