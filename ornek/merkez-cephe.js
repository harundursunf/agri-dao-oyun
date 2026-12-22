import { alan, karistir, tersCevir } from './bina.js';
import { merkezdeMi } from './mahalle.js';

// Sıva, zemin kat, söve ve kat bandı birlikte seçilir.
const RENKLER = [
  ['#d5c8b3', '#a99e90', '#f0e8da', '#816251'],
  ['#c1bdb3', '#918f88', '#e6e3db', '#5d6669'],
  ['#d2ab93', '#b28b75', '#f2e5d6', '#874e40'],
  ['#e0d6c5', '#bfb4a5', '#afa397', '#69625b'],
  ['#b2bbbe', '#878e90', '#e0e3e1', '#566673'],
  ['#c8c3a9', '#a29d88', '#ede8d8', '#6e705c'],
  ['#d6bb94', '#ae967b', '#f1e6d2', '#795141'],
];
const BRIKET = new Set(['#9b968e', '#a8a39a', '#8f8a83', '#b0a898']);
const aracYolu = q => q.sinif !== 'yaya';

// bina.js ile aynı kenar sırası, kapı merkezi ve basamak ölçüleri.
function girisBos(t, yd, dizin, zemin) {
  const ters = alan(t.taban) > 0, p = ters ? tersCevir(t.taban) : t.taban;
  let kot = -Infinity, uzun = null, on = null, yolVar = false;
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i], z = p[i + 1], j = (i + 2) % p.length;
    kot = Math.max(kot, zemin.y(x, z));
    const dx = p[j] - x, dz = p[j + 1] - z, L = Math.hypot(dx, dz);
    if (L < 0.2) continue;
    const ex = dx / L, ez = dz / L, e = { x, z, L, ex, ez };
    if (!uzun || L > uzun.L) uzun = e;
    const k = ters ? (p.length - 4 - i + p.length) % p.length : i;
    if (Array.isArray(t.onYuz) ? !t.onYuz.includes(k / 2) :
        L < 2.5 || yd.mesafe(x + dx / 2 - ez * 1.5, z + dz / 2 + ex * 1.5) >= 4) continue;
    yolVar = true;
    if (!on && L >= (t.dukkan ? 9 : t.pEn + 0.6)) on = e;
  }
  if (!yolVar && !Array.isArray(t.onYuz)) on = uzun;
  if (!on || on.L < (t.dukkan ? 9 : 2.5)) return false;
  const { x, z, L, ex, ez } = on;
  const n = Math.max(1, Math.floor(L / t.pAralik)), bolum = Math.round((L - 0.6) / 4);
  const s = t.dukkan ? 1.5 + Math.ceil(bolum / 2) * (L - 3) / bolum :
    L / 2 + (n % 2 ? 0 : t.pAralik / 2);
  for (let j = 0; j < (t.dukkan ? 12 : 16); j++) {
    const d = t.dukkan ? 0.35 + j * 0.3 : 0.94 + j * 0.31;
    const mx = x + ex * s - ez * d, mz = z + ez * s + ex * d;
    const yer = zemin.y(mx, mz), h = kot + (t.dukkan ? 0.04 : 0) - j * 0.17;
    if (j && !t.dukkan && yer >= h) break;
    for (const a of [-1, 0, 1]) {
      const bx = mx + a * ex, bz = mz + a * ez;
      if (dizin.icinde(bx, bz) || yd.mesafe(bx, bz, aracYolu) < 0.2) return false;
    }
    if (yer >= h - (t.dukkan ? 0.17 : 0)) break;
  }
  return true;
}

export function merkezCepheleri(tanimlar, sehir, duzen, kutu, yd, dizin, zemin) {
  const elle = new Map(), bos = {};
  for (const b of sehir.binalar) if (b.ek) elle.set(b.id, b.ek);
  for (const t of tanimlar.values()) {
    if (!['apartman', 'mustakil', 'depo'].includes(t.tur)) continue;
    if (!t.mahalle && !merkezdeMi(t.taban, sehir.mahalleSinirlari, kutu)) continue;
    const ek = elle.get(t.id) ?? bos, ayar = duzen?.binalar?.[t.id] ?? bos;
    const ata = (k, v) => {
      if (!Object.hasOwn(ek, k) && !Object.hasOwn(ayar, k)) t[k] = v;
    };
    const [x, z] = t.taban, sec = k => karistir(x, z, k);
    const [cephe, alt, sove, bant] = RENKLER[Math.floor(sec(101) * RENKLER.length)];
    const briket = BRIKET.has(t.cephe), apartman = t.tur === 'apartman';
    if (!briket && !ek?.cephe && !ayar?.cephe) {
      ata('cephe', cephe);
      ata('zemin', alt);
    }
    if (briket || t.tur === 'depo') {
      // Sıvasız duvarı koru. Sacın yaşına göre mat gri, oksit ve soluk kiremit.
      if (t.cati !== 'duz') ata('catiRenk', ['#727a7f', '#906050', '#977266', '#949895'][Math.floor(sec(107) * 4)]);
      if (t.tur === 'depo') continue;
    }
    if (briket || t.yarim) ata('cerceve', sec(108) < 0.5 ? '#cfcac0' : '#efece6');
    if (!briket && !t.yarim) {
      ata('silme', t.kat > 1 && (apartman || sec(102) < 0.35));
      ata('silmeRenk', sec(103) < 0.45 ? bant : sove);
      if (apartman && t.kat >= 3 && sec(104) < 0.4) {
        ata('pEn', 1.55);
        ata('pBoy', 1.58);
        ata('pAlt', 0.8);
      }
      if (t.dukkan || girisBos(t, yd, dizin, zemin)) ata('sove', sove);
    }
    if (t.dukkan) {
      if (t.kat > 1 && girisBos(t, yd, dizin, zemin)) ata('giris', true);
      ata('kepenk', ['#858b8c', '#9f9f99', '#737b80'][Math.floor(sec(105) * 3)]);
      ata('tenteRenk', ['#833d35', '#305a54', '#35506a', '#955e34'][Math.floor(sec(106) * 4)]);
    }
  }
}
