// Köy komut dosyalarını (araclar/ilce/tutak/koy/*.txt) uygular: ilce-koy → tutak-arazi → kısa denetim. Kilitlidir, ajanlar aynı anda koşabilir (sırasını bekler).
//   node araclar/tutak-koy-uygula.mjs        ~40 sn
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const KOK = path.join(import.meta.dirname, '..'), KILIT = path.join(KOK, 'ciktilar/onbellek/tutak/koy-uygula-kilit'), P = path.join(KILIT, 'pid');
const canli = () => { try { process.kill(+fs.readFileSync(P, 'utf8'), 0); return true; } catch { return Date.now() - (fs.statSync(KILIT, { throwIfNoEntry: false })?.mtimeMs ?? 0) < 3000; } };
for (let yaz = true; ;) { try { fs.mkdirSync(KILIT); fs.writeFileSync(P, String(process.pid)); break; } catch { if (!canli()) { fs.rmSync(KILIT, { recursive: true, force: true }); continue; } if (yaz) { console.log('sıra bekliyor'); yaz = false; } await new Promise((c) => setTimeout(c, 1000)); } }
process.on('exit', () => fs.rmSync(KILIT, { recursive: true, force: true }));
for (const [ad, ...k] of [['ilce-koy.mjs', 'tutak'], ['tutak-arazi.mjs'], ['ilce-denetle.mjs', 'tutak']]) { const r = spawnSync(process.execPath, [path.join(KOK, 'araclar', ad), ...k], { cwd: KOK, encoding: 'utf8' }), s = (r.stdout + r.stderr).trim().split(/\r?\n/); console.log(`— ${ad}: ${r.status ? 'HATA' : 'tamam'}`); console.log(s.slice(ad === 'ilce-denetle.mjs' ? -9 : -3).map((v) => '  ' + v.slice(0, 260)).join('\n')); if (r.status) process.exit(r.status); }
