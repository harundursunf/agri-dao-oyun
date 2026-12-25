// Tutak dükkânlarının tabelaları ve kaldırımdaki malları. Kasabada orta refüj olmadığı için ortak düzen (sokak.js) cadde tabelası çizmez; burada çizilir.
// Tabelalar genel iş kolu adıdır (cadde-tabela.js), gerçek işletme adı değil; hangi dükkânın hangi iş kolu olduğu TAHMİN. Dükkânlar mahalle verisinden gelir.
//   dukkanVeri(sehir): dunyaKur'dan önce | dukkanKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engelMi } ya da null.   Çağıran: tutak-carsi.js
import * as THREE from './lib/three.module.js';
import { AYAR, binaDizini } from './sahne.js';
import { varsayilanTanim } from './bina.js';
import { caddeTabelalari } from './cadde-tabela.js';
import { dukkanOnuKur } from './sokak-esya.js';
import { kapiOnunde } from './merkez-cephe.js';

let SEHIR = null; export const dukkanVeri = (sehir) => { SEHIR = sehir; for (const b of sehir?.binalar ?? []) if (b.ek?.dukkan && b.ek.caddeTabela && duzMu(b)) { const [x, z] = orta(b.p); if (Math.hypot(x + 200, z) <= 1500) b.ek.tabelaVar = Math.hypot(x + 60, z) > 450 ? 2 : 1; } }; // tabelaVar: merkez-cephe.js bu binaya ikinci levha koymasın (2: telefonda koysun)
const duzMu = (b) => Array.isArray(b.p) && typeof b.p[0] === 'number';
const orta = (p) => { let x = 0, z = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { x += p[i * 2] / n; z += p[i * 2 + 1] / n; } return [x, z]; };

export function dukkanKur(zemin, { mobil = false } = {}) {
  if (!SEHIR) return null; const L = [], cevre = [];
  for (const b of SEHIR.binalar ?? []) { if (!duzMu(b)) continue; const [x, z] = orta(b.p); if (Math.hypot(x + 200, z) > 1500) continue; cevre.push(b); const E = b.ek; if (E?.dukkan && E.caddeTabela && Array.isArray(E.onYuz) && !(mobil && Math.hypot(x + 60, z) > 450)) L.push({ ...varsayilanTanim(b), ...E, taban: b.p }); }
  if (!L.length) return null;
  const evler = binaDizini(cevre), evde = (x, z) => !!evler.icinde(x, z), grup = new THREE.Group(); grup.name = 'tutak_dukkan'; let tm = null;
  const tabela = caddeTabelalari(L, zemin, (map) => (tm = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: map })), { mobil, kapali: evde }); if (!tabela) return null;
  { // kutunun yanları kendi zemin renginde kalsın, gece beyaz parlamasın (diyadin-carsi.js ile aynı çözüm)
    const U = tabela.ag.geometry.attributes.uv, C = tabela.ag.geometry.attributes.color; let u = 0, v = 0; for (let i = 0; i < U.count; i += 4) { if (U.getX(i) !== 0.5 || U.getY(i) >= 0.06) { u = U.getX(i); v = U.getY(i); continue; } for (let k = i; k < i + 4; k++) { U.setXY(k, u + 0.004, v + 0.002); C.setXYZ(k, 0.8, 0.8, 0.8); } } }
  tm.userData.outlineParameters = { visible: false }; tabela.ag.name = 'tutak_dukkan_tabela'; grup.add(tabela.ag);
  // kaldırımdaki mal: yolun ve binaların dışında; önünde yayaya en az 1,2 m kalır, kapı önü boştur
  const H = 24, kova = new Map(); for (const y of SEHIR.yollar ?? []) for (let i = 2; i < y.p.length; i += 2) { const q = [y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1], y.g / 2]; for (let a = Math.floor((Math.min(q[0], q[2]) - 8) / H); a <= Math.floor((Math.max(q[0], q[2]) + 8) / H); a++) for (let c = Math.floor((Math.min(q[1], q[3]) - 8) / H); c <= Math.floor((Math.max(q[1], q[3]) + 8) / H); c++) { const k = a * 65536 + c; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(q); } }
  const yolda = (x, z, pay) => (kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []).some(([ax, az, bx, bz, g]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z) < g + pay; });
  const onu = mobil ? null : dukkanOnuKur(tabela.liste, zemin, AYAR.malzeme?.('bina', { vertexColors: true }, THREE) ?? new THREE.MeshStandardMaterial({ vertexColors: true }), { mobil, bos: (x, z, gecit) => !evde(x, z) && !yolda(x, z, gecit ? 0.4 : 0.6) && !zemin.engelMi?.(x, z) && !kapiOnunde(x, z) });
  if (onu) { onu.ag.name = 'tutak_dukkan_onu'; onu.ag.material.userData.outlineParameters = { visible: false }; grup.add(onu.ag); }
  grup.updateMatrixWorld(true);
  return { grup, liste: tabela.liste, engelMi: (x, z) => !!onu?.engelMi(x, z), geceAyarla: (g = 0) => { tm.emissiveIntensity = g * 0.35; }, sayi: { cizim: grup.children.length, ucgen: tabela.ag.geometry.index.count / 3, tabela: tabela.sayi, dukkanOnu: onu?.yer?.length ?? 0 } };
}
