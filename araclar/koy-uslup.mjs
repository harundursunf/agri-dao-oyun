// Köy evlerine duvar türü ve rengi: köyün kendi üslubundan (ayrıntı dosyasında "uslup", köyün fotoğraflarından derlenir).
// Tek tek evin duvarı bilinmiyor; çatıdan evin eski mi yeni mi olduğu anlaşılır (toprak dam → eski taş ev, renkli saç → yeni ev),
// duvar o grubun fotoğraflardaki dağılımından, binanın yerine bağlı kararlı bir sayıyla seçilir. Seçilen binaya duvarTahmin: true
// yazılır. Elle düzeltilmiş (elle: true) ya da duvarı tahmin olmayan binalara dokunulmaz.
// Kullanım: node araclar/koy-uslup.mjs <dosya-adı>
//   uslup: { avlu: '#hex', eski: [[duvar, renk, pay], ...], yeni: [...], galvaniz: [...], ahir: [...] }
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..');
const AD = process.argv[2];
const DOSYA = path.join(KOK, 'ornek/veri/koy', AD + '.json');
const a = JSON.parse(fs.readFileSync(DOSYA, 'utf8'));
const U = a.uslup; if (!U) { console.error('dosyada "uslup" yok'); process.exit(1); }
const H = (x, z, s) => { let h = Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453; return h - Math.floor(h); };
const sec = (L, r) => { const top = L.reduce((t, q) => t + q[2], 0); let s = r * top; for (const q of L) { s -= q[2]; if (s <= 0) return q; } return L[L.length - 1]; };
const say = {};
for (const b of a.binalar) {
  if (b.elle || (b.duvar && !b.duvarTahmin) || b.tur === 'cami' || b.tur === 'okul') continue;
  let cx = 0, cz = 0; for (const [x, z] of b.p) { cx += x; cz += z; } cx /= b.p.length; cz /= b.p.length;
  const m = b.catiMalzeme, grup = b.tur === 'ahir' ? 'ahir' : ['kirmizi', 'mavi', 'yesil', 'pasli'].includes(m) ? 'yeni' : m === 'galvaniz' ? 'galvaniz' : 'eski';
  const [duvar, renk] = sec(U[grup] ?? U.eski, H(cx, cz, 7));
  // aynı renkten evler birbirinin aynısı olmasın: parlaklıkta ±%6
  const k = 0.94 + 0.12 * H(cz, cx, 9), c = renk.match(/\w\w/g).map((h) => Math.min(255, Math.round(parseInt(h, 16) * k)));
  Object.assign(b, { duvar, duvarRenk: '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''), duvarTahmin: true });
  say[grup + '/' + duvar] = (say[grup + '/' + duvar] ?? 0) + 1;
}
fs.writeFileSync(DOSYA, JSON.stringify(a));
console.log(a.ad, say);
