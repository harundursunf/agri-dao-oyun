// Oyunun tamamını açan ilçe denemelerini GitHub sunucularında, yan yana koşturur; bilgisayarı yormaz. Sonuç ciktilar/ilce-oyun/ altına iner.
//   node araclar/ilce-uzak.mjs denetle                      gönderilecek ağacı kurar, her ilçe yapısı orada yükleniyor mu bakar (hiçbir şey göndermez)
//   node araclar/ilce-uzak.mjs gonder                       deneme dalına gönderir (main'e ve çalışma ağacına dokunmaz)
//   DAL=deneme-diyadin node araclar/ilce-uzak.mjs …         aynı anda çalışan ikinci sohbet kendi dalını kullanır (yoksa birbirinin üstüne yazar)
//   node araclar/ilce-uzak.mjs kos "<komut>" "<komut>" …    her tırnak ayrı sunucuda koşar. Örnek: "node araclar/ilce-goruntu.mjs merkez a 0,112,5,120,100"
// Dala yalnız ilçe dosyaları girer (aşağıdaki KENDI), geri kalanı commit'lenmiş hâliyle: öbür sohbetlerin bitmemiş işi gitmez (depo herkese açık). Orada ekran kartı yok: FPS ölçülmez.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const KOK = path.join(import.meta.dirname, '..'), DAL = /^deneme-[\w-]+$/.test(process.env.DAL ?? '') ? process.env.DAL : 'deneme-ilce', API = 'https://api.github.com/repos/harundursunf/agri-dao-oyun', [is, ...isler] = process.argv.slice(2), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const KENDI = [/^araclar\/ilce(-[\w-]+)?\.(mjs|py|sh)$/, /^araclar\/ilce\//, /^araclar\/(merkez|millet|taslicay|balikgolu|diyadin|eleskirt|hamur|tutak|patnos)-[\w-]+\.(mjs|py)$/, /^ornek\/(ilce|ilce-cadde|ince-engel|canli-engel|havalimani|millet-bahcesi|tas-doseme|merkez-(?!cephe)[\w-]+|taslicay-[\w-]+|(?:diyadin|eleskirt|hamur|tutak|patnos)-[\w-]+|balikgolu(-[\w-]+)?)\.js$/, /^ornek\/veri\/(merkez|taslicay|diyadin|eleskirt|hamur|tutak|patnos)\//];
const EKLE = new Set((process.env.EKLE ?? '').split(/\s+/).filter(Boolean)); // EKLE="ornek/a.js araclar/b.mjs": commit'lenmemiş bu dosyalar da denensin
const git = (a, ek = {}) => { const r = spawnSync('git', a, { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 28, ...ek }); if (r.status) throw new Error(`git ${a[0]}: ${r.stderr.slice(-300)}`); return r.stdout; };
function agac() { // ayrı dizin dosyasıyla (GIT_INDEX_FILE): asıl dizin ve çalışma ağacı değişmez
  const dz = path.join(os.tmpdir(), `ilce-uzak-${process.pid}.index`), env = { ...process.env, GIT_INDEX_FILE: dz }; try {
    git(['read-tree', 'HEAD'], { env }); const L = [...new Set([...git(['ls-files', '-z', '--others', '--exclude-standard']).split('\0'), ...git(['ls-files', '-z', '-m']).split('\0')])].filter((f) => f && (KENDI.some((k) => k.test(f)) || EKLE.has(f)) && fs.existsSync(path.join(KOK, f)));
    git(['update-index', '--add', '-z', '--stdin'], { env, input: L.join('\0') + '\0' }); return { agac: git(['write-tree'], { env }).trim(), L };
  } finally { fs.rmSync(dz, { force: true }); }
}
if (is === 'denetle' || is === 'gonder') {
  const { agac: A, L } = agac(), D = fs.mkdtempSync(path.join(os.tmpdir(), 'ilce-uzak-')); console.log(L.length, 'dosya:', L.filter((f) => !/^(ornek\/veri\/merkez|araclar\/ilce)\//.test(f)).join(' '));
  try { const z = path.join(D, 'a.tar'); git(['archive', '-o', z, A, 'ornek', 'araclar', ':!ornek/modeller', ':!ornek/ses', ':!ornek/varlik']); spawnSync('C:/Windows/System32/tar.exe', ['-xf', z, '-C', D]); fs.rmSync(z); fs.writeFileSync(path.join(D, 'package.json'), '{"type":"module"}'); // geçici kopyada: her ilçe yapısı commit'li dosyalarla yüklenebiliyor mu (eksik export oyunda sessizce yapıyı düşürür)
      const M = [...fs.readFileSync(path.join(D, 'ornek/ilce.js'), 'utf8').matchAll(/import\('(\.\/[\w-]+\.js)'\)/g)].map((m) => m[1]), y = spawnSync(process.execPath, ['--import', './araclar/ilce-uc.mjs', '--input-type=module', '-e', M.map((m) => `await import('./ornek/${m.slice(2)}').catch((h) => { process.exitCode = 1; console.log('YÜKLENMİYOR ${m}:', h.message.slice(0, 200)); });`).join('')], { cwd: D, encoding: 'utf8' });
      console.log(y.status ? (y.stdout + y.stderr).slice(0, 1500) : `${M.length} ilçe yapısı yükleniyor`); if (y.status) process.exitCode = 1; } finally { fs.rmSync(D, { recursive: true, force: true }); }
  if (is === 'gonder' && !process.exitCode) { const c = git(['commit-tree', A, '-p', 'HEAD', '-m', 'Deneme: ilçeler (geçici dal, GitHub üzerinde koşan denemeler için)']).trim(); git(['push', '--force', 'origin', `${c}:refs/heads/${DAL}`]); console.log('gönderildi:', DAL, c.slice(0, 8)); }
} else if (is === 'kos' && isler.length) {
  const kimlik = (spawnSync('git', ['-c', 'credential.interactive=never', 'credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8', env: { ...process.env, GCM_INTERACTIVE: 'never' } }).stdout.match(/^password=(.+)$/m) ?? [])[1]?.trim(); if (!kimlik) { console.error('GitHub girişi bulunamadı'); process.exit(2); }
  const ist = async (y, ek = {}) => { for (let i = 0; ; i++) { try { const r = await fetch(API + y, { ...ek, headers: { Authorization: `Bearer ${kimlik}`, Accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(`${r.status} ${y}`); return r; } catch (e) { if (i >= 3 || ek.method) throw e; await bekle(3000); } } };
  const T0 = Date.now(), kume = Date.now().toString(36), K = isler.map((s, i) => ({ s, ad: `ilce-${kume}-${i}` })); let hata = 0;
  for (const k of K) await ist('/actions/workflows/calistir.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { dal: DAL, etiket: k.ad, cikti: '', komut: `npm i --no-save --no-audit --no-fund playwright-core >/dev/null && export PLAYWRIGHT=playwright-core TARAYICI=chrome UZAK=1 && ${k.s}` } }) });
  console.log(`${K.length} iş başladı`);
  while (K.some((k) => !k.bitti) && Date.now() - T0 < +(process.env.DK ?? 25) * 60000) {
    await bekle(25000); const l = await ist('/actions/workflows/calistir.yml/runs?event=workflow_dispatch&per_page=100').then((r) => r.json()).then((q) => q.workflow_runs).catch(() => null); if (!l) continue; // ağ koptu: sonraki turda yeniden sor
    for (const k of K) { const r = !k.bitti && l.find((q) => q.display_title === `calistir ${k.ad}`); if (!r || r.status !== 'completed') continue; k.bitti = true;
      const ek = (await (await ist(`/actions/runs/${r.id}/artifacts`)).json()).artifacts.find((a) => a.name === 'cikti'), yer = path.join(KOK, 'ciktilar/uzak', String(r.id)); fs.mkdirSync(yer, { recursive: true }); let g = '';
      if (ek) { const z = path.join(yer, '_c.zip'); fs.writeFileSync(z, Buffer.from(await (await ist(`/actions/artifacts/${ek.id}/zip`)).arrayBuffer())); spawnSync('C:/Windows/System32/tar.exe', ['-xf', z, '-C', yer]); fs.rmSync(z, { force: true }); const bul = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? bul(path.join(d, e.name)) : [path.join(d, e.name)])); for (const f of bul(yer)) { if (/gunluk\.txt$/.test(f)) g = fs.readFileSync(f, 'utf8'); const m = f.replaceAll('\\', '/').match(/ilce-oyun\/.+$/); if (m) { const h = path.join(KOK, 'ciktilar', m[0]); fs.mkdirSync(path.dirname(h), { recursive: true }); fs.copyFileSync(f, h); } } }
      const iyi = r.conclusion === 'success'; if (!iyi) hata++; console.log(`[${((Date.now() - T0) / 1000).toFixed(0)} sn] ${iyi ? 'tamam' : 'SORUN'}  ${k.s}  (${r.id})`); console.log(g.split('\n').filter((q) => q.trim() && !/^komut/.test(q)).slice(-14).map((q) => '    ' + q.slice(0, 260)).join('\n')); }
  }
  for (const k of K) if (!k.bitti) { hata++; console.log('BİTMEDİ', k.s); } process.exit(hata ? 1 : 0);
} else { console.error('kullanım: node araclar/ilce-uzak.mjs denetle | gonder | kos "<komut>" …'); process.exit(2); }
