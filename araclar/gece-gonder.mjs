// Deneme dalını herkese açık depoya TEMİZ gönderir: yerel geçmiş gitmez (tek commit, GitHub'daki main'in üstüne), yer notları ve notlu betikler ağaçtan çıkar.
//   node araclar/gece-gonder.mjs denetle deneme-ekran ornek/index.html ornek/harita.js 'ornek/ekran-*.css'     hiçbir şey göndermez
//   node araclar/gece-gonder.mjs gonder  deneme-ekran <aynı liste>
//   node araclar/gece-gonder.mjs gonder  deneme-gece HEPSI                                                     ornek/ altındaki bütün commit'siz iş (birleşik deneme)
// Listede olmayan dosya son commit'teki hâliyle gider. Taban HEAD'dir; çalışma ağacına ve asıl dizine dokunmaz. DUR yazarsa göndermez: sebebi giderilir, dolanılmaz.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const KOK = path.join(import.meta.dirname, '..'), [is, dal, ...istek] = process.argv.slice(2);
if (!/^(denetle|gonder)$/.test(is ?? '') || !/^deneme-(hikaye|otobus|ekran|gece)$/.test(dal ?? '') || !istek.length) { console.error('kullanım: node araclar/gece-gonder.mjs denetle|gonder deneme-hikaye|deneme-otobus|deneme-ekran|deneme-gece <dosyalar…>|HEPSI'); process.exit(2); }
const git = (a, ek = {}) => { const r = spawnSync('git', a, { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 29, ...ek }); if (r.status) throw new Error(`git ${a[0]}: ${r.stderr.slice(-400)}`); return r.stdout; };
const bol = (s) => s.split('\0').filter(Boolean), dur = []; // dur: göndermeyi engelleyen sebepler

// ağaçtan çıkanlar: oyunu ve denemeleri çalıştırmaya gerekmeyen, yer notu taşıyan harita işleme dosyaları
const CIKAR = [/^araclar\/ilce\//, /^araclar\/mahalle-el\//, /^araclar\/[\w-]+-parca\.mjs$/, /^araclar\/ilce-hazirla\.mjs$/, /^araclar\/patnos-gonder\.sh$/, /^iletisim\//, /^tanitim\//, /^araclar\/.*\.md$/];
const YASAK = /"tur":"military"|garnizon|\btugay|kışlası|anzavur|aznavur|çitli (askerî|askeri|alan[aıd]|yerleşke)/iu;
const UZANTI = /\.(js|mjs|json|css|html|bin|glb|py|sh|txt)$/;

const env = { ...process.env, GIT_INDEX_FILE: path.join(os.tmpdir(), `gece-gonder-${process.pid}.index`) }, D = fs.mkdtempSync(path.join(os.tmpdir(), 'gece-gonder-'));
try {
  const degisen = [...new Set([...bol(git(['ls-files', '-z', '-m'])), ...bol(git(['ls-files', '-z', '--others', '--exclude-standard']))])].filter((f) => fs.existsSync(path.join(KOK, f)));
  const desen = istek.map((q) => q.replaceAll('\\', '/')).map((q) => ({ q, r: new RegExp('^' + q.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '[^/]*') + '$') }));
  let L = istek[0] === 'HEPSI' ? degisen.filter((f) => /^ornek\//.test(f)) : degisen.filter((f) => desen.some((d) => d.r.test(f)));
  if (istek[0] !== 'HEPSI') for (const d of desen) if (!L.some((f) => d.r.test(f))) console.log('uyarı: değişen dosya yok →', d.q);
  for (const f of L) { if (CIKAR.some((k) => k.test(f))) dur.push(`yayımlanmayacak dosya: ${f}`); else if (!UZANTI.test(f) && !/^ornek\/.*(KAYNAKLAR|LISANSLAR)\.md$/.test(f)) dur.push(`bu tür gönderilmez (görüntü, video, ses; Harun'a sorulur): ${f}`); }

  git(['read-tree', 'HEAD'], { env });
  const cik = bol(git(['ls-files', '-z'], { env })).filter((f) => CIKAR.some((k) => k.test(f))); git(['update-index', '--force-remove', '-z', '--stdin'], { env, input: cik.join('\0') + '\0' });
  if (L.length) git(['update-index', '--add', '-z', '--stdin'], { env, input: L.join('\0') + '\0' });
  for (const f of ['ornek/veri/merkez/sehir.json', 'ornek/veri/eleskirt/sehir.json']) { // oyunun kullanmadığı alan kaydı: adı ve sınırı yayımlanmaz
    const j = JSON.parse(git(['cat-file', 'blob', `:${f}`], { env })); j.alanlar = j.alanlar.filter((a) => a.tur !== 'military');
    const h = git(['hash-object', '-w', '--stdin'], { input: JSON.stringify(j) }).trim(); git(['update-index', '--cacheinfo', `100644,${h},${f}`], { env });
  }
  const A = git(['write-tree'], { env }).trim();

  // ağacın kendisi taranır (yalnız eklenenler değil)
  const bul = spawnSync('git', ['grep', '-nIiP', '"tur":"military"|garnizon|\\btugay|kışlası|anzavur|aznavur|çitli (askerî|askeri|alan[aıd]|yerleşke)', A, '--', '.'], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (bul.status > 1) dur.push('tarama koşmadı: ' + bul.stderr.slice(0, 200));
  for (const s of (bul.stdout ?? '').split('\n').filter(Boolean)) if (!/^[0-9a-f]+:araclar\/gece-gonder\.mjs:/.test(s)) dur.push('yer notu: ' + s.replace(/^[0-9a-f]+:/, '').slice(0, 160));
  for (const f of L) if (/\.(js|mjs|json|css|html|py|sh|txt)$/.test(f)) { const t = fs.readFileSync(path.join(KOK, f), 'utf8'); if (YASAK.test(t)) dur.push('yer notu: ' + f); if (/[\w.+-]+@[\w-]+\.(com|net|org)|C:[\\/]+Users[\\/]/i.test(t)) dur.push('e-posta ya da kişisel yol: ' + f); }

  // yükleme denetimi: eksik dosya, eksik export ve yazım hatası bütün oyunu açılmaz yapar. Node modülleri çalıştırmadan bağlar (vm.SourceTextModule), hatayı kendisi söyler.
  const z = path.join(D, 'a.tar'); git(['archive', '-o', z, A, 'ornek', ':!ornek/modeller', ':!ornek/ses', ':!ornek/varlik', ':!ornek/veri']); spawnSync('C:/Windows/System32/tar.exe', ['-xf', z, '-C', D]);
  const html = fs.readFileSync(path.join(D, 'ornek/index.html'), 'utf8'), kok = ['ornek/ornek.js', ...L.filter((f) => /^ornek\/.*\.js$/.test(f))];
  for (const m of html.matchAll(/(?:src|href)="(?:\.\/)?([\w-]+\.(?:js|css))(?:\?[^"]*)?"/g)) { if (!fs.existsSync(path.join(D, 'ornek', m[1]))) dur.push(`index.html → ${m[1]} yok (dosyayı listeye ekle)`); else if (/\.js$/.test(m[1])) kok.push('ornek/' + m[1]); }
  fs.writeFileSync(path.join(D, 'bagla.mjs'), `import vm from 'node:vm'; import fs from 'node:fs'; import path from 'node:path';
const M = new Map(), hata = new Set(), sira = ${JSON.stringify([...new Set(kok)])}.map((f) => path.resolve(f)), gorulen = new Set(), kisa = (f) => path.relative('.', f).replaceAll('\\\\', '/');
const harita = JSON.parse((fs.readFileSync('ornek/index.html', 'utf8').match(/<script type="importmap">([^]*?)<\\/script>/) ?? [, '{}'])[1]).imports ?? {};
const coz = (y, f) => { y = y.split('?')[0]; for (const [a, b] of Object.entries(harita)) if (y === a || (a.endsWith('/') && y.startsWith(a))) return path.resolve('ornek', b + y.slice(a.length)); return path.resolve(path.dirname(f), y); };
const kur = (f, kimden) => { if (M.has(f)) return M.get(f); if (!fs.existsSync(f)) throw new Error(kisa(f) + ' yok (' + kimden + ' istiyor; dosyayı listeye ekle)');
  const t = fs.readFileSync(f, 'utf8'); for (const m of t.matchAll(/import\\s*\\(\\s*['"](\\.[^'"$]+)['"]\\s*\\)/g)) { const h = coz(m[1], f); if (!fs.existsSync(h)) hata.add(kisa(f) + ' → ' + m[1] + ' yok (dosyayı listeye ekle)'); else sira.push(h); }
  const m = new vm.SourceTextModule(t, { identifier: f, initializeImportMeta: () => {}, importModuleDynamically: () => {} }); M.set(f, m); return m; };
for (let i = 0; i < sira.length; i++) { const f = sira[i]; if (gorulen.has(f)) continue; gorulen.add(f); if (!fs.existsSync(f)) { hata.add(kisa(f) + ' yok'); continue; }
  try { const m = kur(f, 'kök'); if (m.status === 'unlinked') await m.link((y, b) => kur(coz(y, b.identifier), kisa(b.identifier))); } catch (e) { hata.add(kisa(f) + ': ' + String(e.message).slice(0, 220) + ' ' + (String(e.stack).split('\\n')[0].match(/[^\\\\/]+\\.js:\\d+/) ?? [''])[0]); } }
console.log(JSON.stringify({ n: M.size, hata: [...hata] }));`);
  const y = spawnSync(process.execPath, ['--no-warnings', '--experimental-vm-modules', 'bagla.mjs'], { cwd: D, encoding: 'utf8', maxBuffer: 1 << 26 }); let S = { n: 0, hata: [] };
  try { S = JSON.parse(y.stdout.trim().split('\n').at(-1)); } catch { dur.push('yükleme denetimi koşmadı: ' + (y.stderr || y.stdout).slice(0, 300)); } for (const h of S.hata) dur.push(h); if (!S.hata.length && S.n < 300) dur.push(`yalnız ${S.n} modül bağlandı, denetime güvenilmez`);

  console.log(`${L.length} dosya:`, L.join(' ')); console.log(`bağlanan modül ${S.n}, ağaçtan çıkan not/betik ${cik.length}`);
  if (dur.length) { console.log([...new Set(dur)].map((q) => 'DUR: ' + q).join('\n')); process.exitCode = 1; }
  else if (is === 'denetle') console.log('temiz, gönderilebilir');
  else { const c = git(['commit-tree', A, '-p', 'origin/main', '-m', 'Deneme (geçici dal)']).trim(); git(['push', '--force', 'origin', `${c}:refs/heads/${dal}`]); console.log('gönderildi:', dal, c.slice(0, 8)); }
} finally { fs.rmSync(env.GIT_INDEX_FILE, { force: true }); fs.rmSync(D, { recursive: true, force: true }); }
