// İnce ve duran engeller: ağaç gövdesi, direk, konteyner, park etmiş araba. Araba da yaya da bunların içinden geçmez.
// Hepsi zemin.engelMi zincirine eklenir (Surus burnunun üç noktasını sorar: ara 0,9 m olduğundan gövde yarıçapı 0,45'ten az verilmez).
// inceEngelEkle(zemin, { daire: [[x, z, r], …], kutu: [[x, z, yön, yarı en, yarı boy], …] })
import { kalabalikOlcu } from './arac-kalabalik.js';

const H = 8, no = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H);
export const GOVDE_R = 0.45;

export function inceEngelEkle(zemin, { daire = [], kutu = [] }) {
  const ek = [...daire.map(([x, z, r = GOVDE_R]) => ({ x, z, R: r, r2: r * r })), ...kutu.map(([x, z, yon, en, boy]) => ({ x, z, R: Math.hypot(en, boy), s: Math.sin(yon), c: Math.cos(yon), en, boy }))];
  if (!ek.length || !zemin) return 0;
  if (!zemin.inceKova) { // ilk çağrı: tek kova, tek halka (sonraki çağrılar aynı kovaya ekler)
    const kova = zemin.inceKova = new Map(), eski = zemin.engelMi;
    zemin.inceMi = (x, z) => { // yalnız ince engeller
      for (const e of kova.get(no(x, z)) ?? []) { const dx = x - e.x, dz = z - e.z; if (e.r2 !== undefined ? dx * dx + dz * dz < e.r2 : Math.abs(dx * e.c - dz * e.s) < e.en && Math.abs(dx * e.s + dz * e.c) < e.boy) return true; }
      return false;
    };
    zemin.engelMi = (x, z, ...a) => {
      const l = zemin.inceAtla ? null : kova.get(no(x, z)); // inceAtla: şehrin yayaları hat seçerken gövdeleri saymaz, yürürken yanından dolaşır (yaya-npc.js)
      if (l) for (const e of l) { const dx = x - e.x, dz = z - e.z; if (e.r2 !== undefined ? dx * dx + dz * dz < e.r2 : Math.abs(dx * e.c - dz * e.s) < e.en && Math.abs(dx * e.s + dz * e.c) < e.boy) return true; }
      return eski ? eski.call(zemin, x, z, ...a) : false;
    };
    zemin.inceYakin = (x, z, r, cb) => { for (let a = Math.floor((x - r) / H); a <= Math.floor((x + r) / H); a++) for (let b = Math.floor((z - r) / H); b <= Math.floor((z + r) / H); b++) for (const e of kova.get(a * 65536 + b) ?? []) cb(e); };
  }
  for (const e of ek) for (let a = Math.floor((e.x - e.R) / H); a <= Math.floor((e.x + e.R) / H); a++) for (let b = Math.floor((e.z - e.R) / H); b <= Math.floor((e.z + e.R) / H); b++) {
    const k = a * 65536 + b, l = zemin.inceKova.get(k); if (l) l.push(e); else zemin.inceKova.set(k, [e]);
  }
  return ek.length;
}
// park etmiş araçların (arac-kalabalik.js parkAraci kaydı) taban kutuları
export const parkKutulari = (liste) => liste.map((k) => { const m = k.m.elements, o = kalabalikOlcu(k.tur), yon = Math.atan2(m[8], m[10]), orta = (o.z0 + o.z1) / 2; return [m[12] + Math.sin(yon) * orta, m[14] + Math.cos(yon) * orta, yon, o.en + 0.05, Math.abs(o.z1 - o.z0) / 2 + 0.05]; });
