// Araç stüdyosunu (arac-studyo.mjs) GitHub sunucularında, işler yan yana koşturur; sonuçları tek yerde toplar. Bilgisayarı yormaz.
//   node araclar/arac-uzak.mjs <dal> <etiket> "<stüdyo seçenekleri>" "<stüdyo seçenekleri>" ...     (her tırnak bir iş)
//   örnek: node araclar/arac-uzak.mjs deneme-arac son "sedan --sahne=sizinti" "suv,luks --sahne=sizinti --mobil"
// Dal GitHub'a gönderilmiş olmalı (depo herkese açık: göndermeden önce kullanıcıya sor). Orada ekran kartı yok: akıcılık ölçülmez.
// Görüntüler ciktilar/arac/ altına iner.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), API = 'https://api.github.com/repos/harundursunf/agri-dao-oyun', [dal, etiket, ...isler] = process.argv.slice(2);
if (!isler.length) { console.error('kullanım: node araclar/arac-uzak.mjs <dal> <etiket> "<seçenekler>" ...'); process.exit(2); }
const kimlik = (spawnSync('git', ['-c', 'credential.interactive=never', 'credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8', env: { ...process.env, GCM_INTERACTIVE: 'never' } }).stdout.match(/^password=(.+)$/m) ?? [])[1]?.trim();
if (!kimlik) { console.error('GitHub girişi bulunamadı'); process.exit(2); }
const ist = async (y, ek = {}) => { for (let i = 0; ; i++) { try { const r = await fetch(API + y, { ...ek, headers: { Authorization: `Bearer ${kimlik}`, Accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(`${r.status} ${y}`); return r; } catch (e) { if (i >= 3 || ek.method) throw e; await bekle(3000); } } };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), T0 = Date.now(), kume = Date.now().toString(36), CIK = path.join(KOK, 'ciktilar', 'arac'); fs.mkdirSync(CIK, { recursive: true });
const kosu = isler.map((s, i) => ({ s, ad: `arac-${kume}-${i}` }));
for (const k of kosu) await ist('/actions/workflows/calistir.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { dal, etiket: k.ad, cikti: '', komut: `npm i --no-save --no-audit --no-fund playwright-core >/dev/null && PLAYWRIGHT=playwright-core TARAYICI=chrome node araclar/arac-studyo.mjs ${etiket} ${k.s}` } }) });
console.log(`${kosu.length} iş başladı`); let hata = 0;
while (kosu.some((k) => !k.bitti) && Date.now() - T0 < 25 * 60000) {
  await bekle(10000); const l = (await (await ist('/actions/workflows/calistir.yml/runs?event=workflow_dispatch&per_page=60')).json()).workflow_runs;
  for (const k of kosu) {
    const r = !k.bitti && l.find((q) => q.display_title === `calistir ${k.ad}`); if (!r || r.status !== 'completed') continue; k.bitti = true;
    const ek = (await (await ist(`/actions/runs/${r.id}/artifacts`)).json()).artifacts.find((a) => a.name === 'cikti'), yer = path.join(KOK, 'ciktilar', 'uzak', String(r.id)); fs.mkdirSync(yer, { recursive: true });
    let g = ''; if (ek) { const z = path.join(yer, '_c.zip'); fs.writeFileSync(z, Buffer.from(await (await ist(`/actions/artifacts/${ek.id}/zip`)).arrayBuffer())); spawnSync('C:/Windows/System32/tar.exe', ['-xf', z, '-C', yer]); fs.rmSync(z, { force: true }); const f = path.join(yer, 'arac'); if (fs.existsSync(f)) for (const a of fs.readdirSync(f)) fs.copyFileSync(path.join(f, a), path.join(CIK, a)); const y = path.join(yer, 'calistir-gunluk.txt'); if (fs.existsSync(y)) g = fs.readFileSync(y, 'utf8'); }
    const iyi = r.conclusion === 'success' && /TOPLAM: sorun yok/.test(g); if (!iyi) hata++;
    console.log(`[${((Date.now() - T0) / 1000).toFixed(0)} sn] ${iyi ? 'tamam' : 'SORUN'}  ${k.s}  (${r.conclusion})`); console.log(g.split('\n').filter((q) => (iyi ? /^==|sızıntı yok/.test(q) : !/^komut/.test(q)) && q.trim()).slice(0, iyi ? 8 : 24).map((q) => '    ' + q.slice(0, 260)).join('\n'));
  }
}
for (const k of kosu) if (!k.bitti) { hata++; console.log('BİTMEDİ', k.s); }
console.log(hata ? `TOPLAM ${hata} işte sorun` : 'TOPLAM: bütün işler temiz'); process.exit(hata ? 1 : 0);
