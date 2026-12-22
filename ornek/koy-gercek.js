// Gerçekçi köy görünümü (önce Esnemez'de denendi, 2026-12-22'de bütün köylere yayıldı; ?gercek=0 kapatır, bir köyün ayrıntı
// dosyasında "uslup.gercek": false o köyü kapatır). Köy alanı: içinde zemin kahverengi toprak, bitkiyi koy-zemin.js çizer.
// GERCEK_U: kameraya en yakın GERCEK_N köy alanı (x, z, yarıçap, açık); arazi gölgelendiricisi yalnız bunlara bakar.
import { Vector4 } from './lib/three.module.js';
const ACIK = typeof location === 'undefined' || new URLSearchParams(location.search).get('gercek') !== '0';
const GERCEK_N = 6, KV = 512;
export const GERCEK_U = { value: Array.from({ length: GERCEK_N }, () => new Vector4(0, 0, 1, 0)) };
export const koyGercekMi = (uslup) => ACIK && uslup?.gercek !== false;
let alanlar = [];
const kova = new Map(), anah = (a, c) => (a + 4096) * 8192 + (c + 4096);
export function gercekAlanlariKur(L) { // [{ x, z, r }]: bütün köyler, bir kez (koyler.js)
  alanlar = ACIK ? L.map((a) => ({ ...a, d: 0 })) : []; kova.clear();
  for (const k of alanlar) for (let a = Math.floor((k.x - k.r) / KV); a <= Math.floor((k.x + k.r) / KV); a++) for (let c = Math.floor((k.z - k.r) / KV); c <= Math.floor((k.z + k.r) / KV); c++) { const n = anah(a, c); if (!kova.has(n)) kova.set(n, []); kova.get(n).push(k); }
}
export function gercekAlanGuncelle(x, z) {
  for (const k of alanlar) k.d = Math.hypot(x - k.x, z - k.z) - k.r;
  alanlar.sort((a, b) => a.d - b.d);
  GERCEK_U.value.forEach((v, i) => { const k = alanlar[i]; if (k) v.set(k.x, k.z, k.r, 1); else v.set(0, 0, 1, 0); });
}
export const gercekAlan = (x, z) => { const L = kova.get(anah(Math.floor(x / KV), Math.floor(z / KV))); if (L) for (const k of L) if (Math.hypot(x - k.x, z - k.z) < k.r) return true; return false; };
// gölgelendiricide: p (dünya xz) bir köyün içindeyse 1, kenarda 60 m'de söner
export const GERCEK_GLSL = `uniform vec4 uGercekAlan[${GERCEK_N}];
float gercekM(vec2 p) { float m = 0.0; for (int i = 0; i < ${GERCEK_N}; i++) { vec4 a = uGercekAlan[i]; m = max(m, a.w * (1.0 - smoothstep(a.z - 60.0, a.z, distance(p, a.xy)))); } return m; }
`;
// toprak yol ve çamur her yerde aynı görünür (köy sınırında renk değiştirmesin)
export const GERCEK_YOL_GLSL = `float gercekM(vec2 p) { return ${ACIK ? '1.0' : '0.0'}; }\n`;
