// Eleşkirt denemesini GitHub'da koşar: dosyaları deneme-eleskirt dalına koyar, komutları yan yana çalıştırır, görüntüler ciktilar/ilce-oyun/eleskirt/ altına iner. Bu bilgisayarda tarayıcı açılmaz.
//   node araclar/eleskirt-uzak.mjs "<komut>" ["<komut>" …]     (tırnak başına bir sunucu; aynı anda bütün ajanlarla birlikte en çok 6)
// Sıra kendiliğinden beklenir ("sıra bekliyor" yazarsa öldürme).
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync, spawn } from 'node:child_process';
const KOK = path.join(import.meta.dirname, '..'), D = path.join(KOK, 'ciktilar/ilce-video/eleskirt/sira'), is = process.argv.slice(2), env = { ...process.env, DAL: 'deneme-eleskirt', DK: process.env.DK ?? '45', EKLE: `${fs.readFileSync(path.join(KOK, 'araclar/ilce/oyna-ekle.txt'), 'utf8').split(/\s+/).join(' ')} ${process.env.EKLE ?? ''}` }; fs.mkdirSync(D, { recursive: true }); // oyna-ekle.txt: denemeye giden, commit'lenmemiş ortak dosyalar
if (!is.length || is.length > 3) { console.error('kullanım: node araclar/eleskirt-uzak.mjs "<komut>" … (en çok 3)'); process.exit(2); }
if (is.some((s) => /bing|virtualearth|karo|sayfa|baslat|mozaik|cati/i.test(s))) { console.error('uydu işi GitHub\'da koşmaz'); process.exit(2); }
const tut = []; process.on('exit', () => tut.forEach((d) => { try { fs.rmSync(d, { recursive: true }); } catch {} })); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const canli = (d) => { try { process.kill(+fs.readFileSync(path.join(d, 'pid'), 'utf8'), 0); return true; } catch { return Date.now() - (fs.statSync(d, { throwIfNoEntry: false })?.mtimeMs ?? 0) < 5000; } };
const al = (ad) => { const d = path.join(D, ad); try { fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'pid'), String(process.pid)); tut.push(d); return true; } catch { if (!canli(d)) try { fs.rmSync(d, { recursive: true }); } catch {} return false; } }, birak = (d) => { fs.rmSync(d, { recursive: true, force: true }); tut.splice(tut.indexOf(d), 1); };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)); let yazdi = false;
for (;;) { const once = tut.length; for (let i = 0; i < 6 && tut.length < is.length; i++) al('yuva-' + i); if (tut.length >= is.length) break; while (tut.length) birak(tut[0]); if (!yazdi) { console.log('sıra bekliyor'); yazdi = true; } await bekle(3000 + Math.random() * 4000); }
while (!al('gonder')) await bekle(1500);
const g = spawnSync(process.execPath, ['araclar/ilce-uzak.mjs', 'gonder'], { cwd: KOK, env, encoding: 'utf8' }); birak(path.join(D, 'gonder')); if (g.status || !/gönderildi/.test(g.stdout)) { console.log('GÖNDERİLEMEDİ', (g.stdout + g.stderr).slice(-600)); process.exit(1); }
const p = spawn(process.execPath, ['araclar/ilce-uzak.mjs', 'kos', ...is], { cwd: KOK, env, stdio: 'inherit' }); p.on('exit', (k) => process.exit(k ?? 1));
