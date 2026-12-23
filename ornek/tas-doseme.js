// Yürüme çarşısının gri taş döşemesi (Ağrı Merkez, Cumhuriyet Caddesi): videodaki gibi yola dik sıralı, düz dikdörtgen açık gri plaklar ve
// caddenin bir yanında boydan boya koyu yağmur oluğu. Doku kodla çizilir; u caddenin eni (0..1), v yol boyu (sokak.js: 18 m'de bir döner).
import * as THREE from './lib/three.module.js';

const BOY = 18, TAS = [0.6, 0.4]; // döşemenin dönme boyu; bir taşın eni (yola dik) ve boyu (m)
export function tasDosemeDokusu(en, mobil = false) {
  const olcek = mobil ? 36 : 72, W = Math.round(en * olcek), H = Math.round(BOY * olcek), t = document.createElement('canvas'); t.width = W; t.height = H;
  const c = t.getContext('2d'), sx = W / en, sy = H / BOY; let k = 9; const r = () => { k = (Math.imul(k, 1664525) + 1013904223) >>> 0; return k / 4294967296; };
  c.fillStyle = '#86847f'; c.fillRect(0, 0, W, H);
  const nx = Math.ceil(en / TAS[0]), nz = Math.round(BOY / TAS[1]), oluk = Math.round(nx * 0.8);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const koyu = i === oluk, a = (koyu ? 122 : 176) + (r() - 0.5) * (koyu ? 14 : 22), s = r() < 0.06 ? -14 : 0; // yer yer ıslak ya da lekeli taş
    c.fillStyle = `rgb(${a + s},${a + s - 2},${a + s - 6})`; c.fillRect(i * TAS[0] * sx + 0.8, j * TAS[1] * sy + 0.8, TAS[0] * sx - 1.6, TAS[1] * sy - 1.6);
    if (koyu) { c.fillStyle = 'rgba(30,30,30,0.7)'; for (let q = 0; q < 4; q++) c.fillRect((i + 0.2) * TAS[0] * sx, (j + 0.16 + q * 0.2) * TAS[1] * sy, TAS[0] * sx * 0.6, Math.max(1, TAS[1] * sy * 0.07)); } // ızgara
  }
  for (let i = 0; i < (mobil ? 500 : 1600); i++) { c.fillStyle = `rgba(${r() < 0.5 ? '60,56,50' : '235,232,224'},${0.03 + r() * 0.07})`; const b = (0.02 + r() * 0.22) * sx; c.fillRect(r() * W, r() * H, b, b * (0.3 + r())); }
  const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; d.wrapS = d.wrapT = THREE.RepeatWrapping; d.anisotropy = 8; return d;
}
