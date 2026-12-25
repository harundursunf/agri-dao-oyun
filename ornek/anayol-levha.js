// Şehirlerarası yolun mavi mesafe levhası: iki galvaniz direk, mavi yüz, beyaz çerçeve, "Tutak 34 / AĞRI 73" gibi satırlar (il merkezi büyük harf).
// Mesafe ve yer: veri/[<ilçe>/]anayol-levha.json (araclar/anayol-levha-yaz.mjs; km'ler gerçek yol verisinden). Adlar ve rakamlar tek küçük dokuda (512×256),
// her levha o dokudan dörtgenlerle kurulur: yeni malzeme türü yok (köy tabelasıyla aynı gölgelendirici), yakındaki yol parçası başına tek çizim.
import * as THREE from './lib/three.module.js';

const ADLAR = ['AĞRI', 'Doğubayazıt', 'Diyadin', 'Taşlıçay', 'Eleşkirt', 'Hamur', 'Tutak', 'Patnos'], G = 512, Y = 256, SATIR = 40, RAKAM = 26, MAVI = '#134f9e';
const HUCRE = { mavi: [452, 172, 40, 30], gri: [452, 212, 40, 30], beyaz: [400, 212, 40, 30] }; // düz renkler (x, y, en, boy; piksel)
let M = null; const enler = {};
export function levhaMalzeme() {
  if (M || typeof document === 'undefined') return M;
  const c = document.createElement('canvas'); c.width = G; c.height = Y; const g = c.getContext('2d'), yazi = (b) => `700 ${b}px "Arial Narrow", Arial, sans-serif`;
  g.fillStyle = MAVI; g.fillRect(0, 0, G, Y); g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.font = yazi(34);
  ADLAR.forEach((ad, i) => { const x = (i % 2) * 256, y = Math.floor(i / 2) * SATIR; let b = 34; while (g.measureText(ad).width > 236) g.font = yazi(--b); g.fillText(ad, x + 4, y + SATIR / 2 + 1); enler[ad] = g.measureText(ad).width + 8; g.font = yazi(34); });
  g.textAlign = 'center'; for (let i = 0; i < 10; i++) g.fillText(String(i), i * RAKAM + RAKAM / 2, 172 + SATIR / 2 + 1);
  for (const [k, r] of [['gri', '#9aa0a4'], ['beyaz', '#f2f2ee']]) { const [x, y, w, h] = HUCRE[k]; g.fillStyle = r; g.fillRect(x, y, w, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (M = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0 }));
}

// liste: [{ x, z, yon, satir: [[ad, km], …] }] (yon: yüzün baktığı yön, gelen araca) → tek ağ
export function levhaAgi(liste, yerY) {
  const m = levhaMalzeme(); if (!m) return null; const p = [], u = [], n = [], ix = [];
  for (const { x, z, yon, satir } of liste) {
    const s = Math.sin(yon), c = Math.cos(yon), y0 = yerY(x, z), S = 0.5, EN = 3.1, BOY = satir.length * S + 0.3, ALT = 1.75, nokta = (a, h, e) => [x + c * a + s * e, y0 + h, z - s * a + c * e]; // a: levhaya bakanın sağı
    const dort = (a0, h0, a1, h1, e, [ux, uy, uw, uh], on = true) => { // yüzü e derinlikte, bakana (on) ya da arkaya dönük
      const k = p.length / 3, q = [[a0, h0], [a1, h0], [a1, h1], [a0, h1]], U = [[ux, uy + uh], [ux + uw, uy + uh], [ux + uw, uy], [ux, uy]];
      q.forEach(([a, h], i) => { p.push(...nokta(a, h, e)); u.push(U[i][0] / G, 1 - U[i][1] / Y); n.push(on ? s : -s, 0, on ? c : -c); }); on ? ix.push(k, k + 1, k + 2, k, k + 2, k + 3) : ix.push(k, k + 2, k + 1, k, k + 3, k + 2);
    };
    const duz = (k) => { const [a, b, w, h] = HUCRE[k]; return [a + 8, b + 8, w - 16, h - 16]; };
    dort(-EN / 2, ALT, EN / 2, ALT + BOY, 0, duz('beyaz')); dort(-EN / 2 + 0.05, ALT + 0.05, EN / 2 - 0.05, ALT + BOY - 0.05, 0.012, duz('mavi')); dort(-EN / 2, ALT, EN / 2, ALT + BOY, -0.02, duz('gri'), false);
    for (const a of [-0.95, 0.95]) { // direk: dört yüzlü ince boru
      const R = 0.05, k = p.length / 3, D = [[-R, -R], [R, -R], [R, R], [-R, R]], [gx, gy, gw, gh] = duz('gri'); for (const h of [-0.5, ALT + BOY - 0.1]) for (const [da, de] of D) { p.push(...nokta(a + da, h, -0.08 + de)); u.push((gx + gw / 2) / G, 1 - (gy + gh / 2) / Y); const l = Math.SQRT2; n.push((c * Math.sign(da) + s * Math.sign(de)) / l, 0, (-s * Math.sign(da) + c * Math.sign(de)) / l); }
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; ix.push(k + i, k + 4 + j, k + j, k + i, k + 4 + i, k + 4 + j); }
    }
    satir.forEach(([ad, km], i) => {
      const yazi = ad === 'Ağrı' ? 'AĞRI' : ad, q = ADLAR.indexOf(yazi), h1 = ALT + BOY - 0.15 - i * S, h0 = h1 - S; if (q < 0) return;
      const o = (S * 0.92) / SATIR, w = enler[yazi]; dort(-EN / 2 + 0.16, h0 + 0.02, -EN / 2 + 0.16 + w * o, h1 - 0.02, 0.022, [(q % 2) * 256, Math.floor(q / 2) * SATIR, w, SATIR]);
      const R = String(km); for (let j = 0; j < R.length; j++) { const a = EN / 2 - 0.2 - (R.length - j) * RAKAM * o * 0.86; dort(a, h0 + 0.02, a + RAKAM * o, h1 - 0.02, 0.022 + j * 0.001, [R.charCodeAt(j) * RAKAM - 48 * RAKAM, 172, RAKAM, SATIR]); }
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingSphere();
  return Object.assign(new THREE.Mesh(g, m), { castShadow: true, name: 'anayol_levha' });
}
