// Tutak yapılarının yazılı levhaları ve boyalı yüzleri: hepsi tek tuvale çizilir, modül başına tek ağ ve tek çizim.
//   levhaKur(R, ad, K, zemin, L, { mobil }) → R'nin aynısı, levha ağı ve gece ışığı eklenmiş.   L: [{ F, s: [s0, s1], y: [y0, y1], o, px: [en, boy], ciz(g, en, boy), isiksiz }]
//   F: tutak-ortak.js yuz() yüzü; y dünya kotu; px levhanın tuvaldeki boyu (telefonda yarısı); isiksiz: boyalı duvar, gece parlamaz. Yazılar yalnız fotoğrafta okunan metinlerdir.
import * as THREE from './lib/three.module.js';

export const yazi = (g, metin, x, y, px, renk, { en, hiza = 'center', kalin = 800, ara = 0 } = {}) => { g.font = `${kalin} ${px}px "Barlow SC", Arial, sans-serif`; if ('letterSpacing' in g) g.letterSpacing = ara + 'px'; g.textAlign = hiza; g.textBaseline = 'middle'; g.fillStyle = renk; g.fillText(metin, x, y, en); };
export const dolgu = (g, renk, x, y, w, h) => { g.fillStyle = renk; g.fillRect(x, y, w, h); };

export function levhaKur(R, ad, [ox, oz], zemin, L, { mobil = false, en = 1024, boy = 1024 } = {}) {
  const olc = mobil ? 0.5 : 1, c = typeof document === 'undefined' ? null : document.createElement('canvas'), g = c?.getContext('2d'), K = [ox, zemin.y(ox, oz), oz], P = [], N = [], C = [], U = [], I = []; let x = 0, y = 0, sat = 0;
  if (c) { c.width = en * olc; c.height = boy * olc; } const karanlik = [];
  for (const { F, s: [s0, s1], y: [y0, y1], o = 0.06, px: [w, h], ciz, isiksiz } of L) {
    if (x + w > en) { x = 0; y += sat; sat = 0; } if (y + h > boy) throw new Error(`${ad}: levha tuvali doldu`);
    if (g) { g.save(); g.setTransform(olc, 0, 0, olc, x * olc, y * olc); g.beginPath(); g.rect(0, 0, w, h); g.clip(); ciz(g, w, h); g.restore(); } if (isiksiz) karanlik.push([x, y, w, h]);
    const k = P.length / 3, p = 1.5, u0 = (x + p) / en, u1 = (x + w - p) / en, v1 = 1 - (y + p) / boy, v0 = 1 - (y + h - p) / boy; for (const q of [F.P(s0, y0, o), F.P(s1, y0, o), F.P(s1, y1, o), F.P(s0, y1, o)]) { P.push(q[0] - K[0], q[1] - K[1], q[2] - K[2]); N.push(...F.n); C.push(1, 1, 1); }
    U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); x += w; sat = Math.max(sat, h);
  }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeBoundingSphere();
  const doku = (t) => { const m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = mobil ? 2 : 8; return m; }, map = c ? doku(c) : null; let isik = map;
  if (c && karanlik.length) { const t = document.createElement('canvas'), k = 0.5; t.width = c.width * k; t.height = c.height * k; const q2 = t.getContext('2d'); q2.drawImage(c, 0, 0, t.width, t.height); q2.fillStyle = '#000000'; for (const v of karanlik) q2.fillRect(...v.map((n) => n * olc * k)); isik = doku(t); } // gece ışığının ayrı, yarım boy dokusu
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: isik }); m.userData.outlineParameters = { visible: false }; // dükkân tabelalarıyla aynı kuruluş: yeni gölgelendirici derlenmez
  const a = new THREE.Mesh(q, m); a.name = `${ad}_levha`; a.position.set(...K); a.receiveShadow = true; a.updateMatrix(); a.matrixAutoUpdate = false; R.grup.add(a); a.updateMatrixWorld(true); R.sayi.cizim++; R.sayi.ucgen += I.length / 3;
  const gece = R.geceAyarla; return { ...R, geceAyarla: (n = 0) => { gece(n); m.emissiveIntensity = n * 0.3; } };
}
