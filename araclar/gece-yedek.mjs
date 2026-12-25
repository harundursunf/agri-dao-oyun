// Gece çalışması için yedek ve sınır denetimi: commit'siz dosyaları ciktilar/yedek/gece/<saat>/ altına kopyalar (git'e girmez), hiçbir şeyi değiştirmez.
//   node araclar/gece-yedek.mjs     kaç dosya yedeklendi, hangi dosya kimsenin payında değil, commit'li dosyalarda kaç satır silinmiş
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), git = (...a) => execFileSync('git', a, { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 28 });
const m = git('ls-files', '-z', '-m').split('\0').filter(Boolean), y = git('ls-files', '-z', '--others', '--exclude-standard').split('\0').filter(Boolean), s = new Date(), ad = `${String(s.getDate()).padStart(2, '0')}-${String(s.getHours()).padStart(2, '0')}${String(s.getMinutes()).padStart(2, '0')}`, D = path.join(KOK, 'ciktilar/yedek/gece', ad);
const PAY = { Hikâye: /^ornek\/(hikaye[\w-]*|gorevler|is-noktasi|taksi|tasima|tarla)\.js$|^ornek\/konusmalar\//, Araç: /^ornek\/(arac-[\w-]+|araclar-modeller|otobus-[\w-]+|yuk|sofor|glb-karakter|boks[\w-]*)\.(js|html|json)$|^ornek\/kipler\/yaya\.js$/, Ekran: /^ornek\/(harita[\w-]*|ekran-[\w-]+|tema-[\w-]+|oyun-ui|dokunmatik|giris)\.(js|css)$|^ornek\/index\.html$/ };
let n = 0; for (const f of [...m, ...y]) { const k = path.join(KOK, f); if (!fs.existsSync(k) || !/^(ornek|araclar|iletisim)\//.test(f)) continue; const h = path.join(D, f); fs.mkdirSync(path.dirname(h), { recursive: true }); fs.copyFileSync(k, h); n++; }
console.log(`${n} dosya yedeklendi: ${path.relative(KOK, D)}`);
const sil = m.filter((f) => !fs.existsSync(path.join(KOK, f))); if (sil.length) console.log('SİLİNMİŞ commit\'li dosya:', sil.join(' '));
for (const sat of git('-c', 'core.safecrlf=false', 'diff', '--numstat').split('\n').filter(Boolean)) { const [e, k, f] = sat.split('\t'), kim = Object.entries(PAY).find(([, r]) => r.test(f))?.[0]; console.log(`${kim ?? 'ORTAK '}  +${e} −${k}  ${f}${+k > 150 ? '   ÇOK SATIR SİLİNMİŞ' : ''}`); }
console.log('yeni:', y.filter((f) => /^ornek\//.test(f)).map((f) => f.slice(6)).join(' '));
