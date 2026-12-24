// araclar/ilce-kanca.mjs + Patnos'a özgü tek fark: mahalle-kur.mjs'nin cephe renkleri. Ortak liste 12 soluk renk; Tutak'ta sokaklar tekdüze kaldı.
// Renkler Patnos videolarında görülen türlerden (krem, bej, somon, açık mavi, fıstık yeşili, limon, vişne, kiremit, gri, beyaz); hangi evin hangi renkte olduğu tahmindir.
import { registerHooks } from 'node:module'; import './ilce-kanca.mjs';
const RENK = ['#e4d7b4', '#ece6d8', '#d8c49a', '#cdbfa6', '#e6cfae', '#c9a77c', '#b9b7b0', '#d99a7e', '#8fb7cd', '#a9c09a', '#e2c667', '#b8776a', '#f0ece2', '#e9b9a0', '#c7d3d8', '#9fb0a4', '#d3a35c', '#a86a55', '#dcd9c6', '#b7a1a8', '#7f9fae', '#cbb48c', '#e8dfc4', '#c4866a'];
registerHooks({ load(url, baglam, sonraki) {
  const r = sonraki(url, baglam); if (!/\/mahalle-kur\.mjs$/.test(url)) return r; let k = String(r.source);
  for (const [a, b] of [[/const CEPHE = \[[^\]]*\]/, `const CEPHE = ${JSON.stringify(RENK)}`], ["BRIKET = ['#9b968e', '#a8a39a', '#b0a898']", "BRIKET = ['#9b968e', '#a8a39a', '#b0a898', '#8f8b85', '#b9aa94', '#a79c8c']"], ['BRIKET[Math.floor(h1 * 3)]', 'BRIKET[Math.floor(h1 * 6)]'], ['Math.floor(h1 * CEPHE.length)]), 0.8)', 'Math.floor(h1 * CEPHE.length)]), 0.95)']]) { const y = k.replace(a, b); if (y === k) throw new Error('mahalle-kur.mjs değişmiş, bulunamadı: ' + a); k = y; }
  return { ...r, source: k };
} });
