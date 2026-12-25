// Telefon uygulamalarını (APK + IPA) GitHub'da derletir ve indirir (.github/workflows/uygulama.yml).
// Kullanım: node araclar/uygulama.mjs [--baslat] [--bekle-dk 40]   (DAL=deneme-telefon: main yerine o daldan derler)
//   Son commit için koşu varsa onu bekler, yoksa (ya da --baslat ile) yeni koşu başlatır. Bitince ekleri
//   ciktilar/uygulama/<koşu>/ altına açar; APK ve IPA'ları ornek/indir/ altına kopyalar (telefondan ev ağıyla indirilir:
//   http://<bilgisayar>:8080/indir/). Kimlik: kayıtlı GitHub girişi (git credential), ekrana yazılmaz.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const KOK = path.join(import.meta.dirname, '..'), DEPO = 'harundursunf/agri-dao-oyun', API = `https://api.github.com/repos/${DEPO}`;
const argv = process.argv.slice(2);
const baslat = argv.includes('--baslat'), bekleDk = Number(argv[argv.indexOf('--bekle-dk') + 1] || 40);
const anahtar = (() => {
  const r = spawnSync('git', ['-c', 'credential.interactive=never', 'credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8', env: { ...process.env, GCM_INTERACTIVE: 'never' } });
  const m = (r.stdout || '').match(/^password=(.+)$/m);
  if (!m) { console.error('GitHub girişi bulunamadı (git credential)'); process.exit(2); }
  return m[1].trim();
})();
const ist = async (yol, ek = {}) => {
  const r = await fetch(yol.startsWith('http') ? yol : `${API}${yol}`, { ...ek, headers: { Authorization: `Bearer ${anahtar}`, Accept: 'application/vnd.github+json', ...(ek.headers || {}) } });
  if (!r.ok && r.status !== 204) throw new Error(`${r.status} ${yol}: ${(await r.text()).slice(0, 300)}`);
  return r;
};
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const saat = () => new Date().toLocaleTimeString('tr-TR');
const sha = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: KOK, encoding: 'utf8' }).stdout.trim();

async function kosuBul() {
  const j = await (await ist('/actions/workflows/uygulama.yml/runs?per_page=10')).json();
  return j.workflow_runs.find((r) => r.head_sha === sha) ?? null;
}
let kosu = baslat ? null : await kosuBul();
if (!kosu) {
  const once = Date.now();
  await ist('/actions/workflows/uygulama.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: process.env.DAL ?? 'main' }) });
  for (let i = 0; i < 30 && !kosu; i++) {
    await bekle(4000);
    const j = await (await ist('/actions/workflows/uygulama.yml/runs?event=workflow_dispatch&per_page=5')).json();
    kosu = j.workflow_runs.find((r) => Date.parse(r.created_at) > once - 60000) ?? null;
  }
  if (!kosu) { console.error('başlatılan koşu bulunamadı'); process.exit(1); }
}
console.log(`koşu ${kosu.id}: ${kosu.html_url}`);
const sinir = Date.now() + bekleDk * 60000;
let onceki = '';
for (;;) {
  const c = await (await ist(`/actions/runs/${kosu.id}`)).json();
  const isler = (await (await ist(`/actions/runs/${kosu.id}/jobs`)).json()).jobs.map((j) => `${j.name}: ${j.conclusion ?? j.status}`).join(' · ');
  if (isler !== onceki) { console.log(`[${saat()}] ${isler}`); onceki = isler; }
  if (c.status === 'completed') { kosu = c; break; }
  if (Date.now() > sinir) { console.log('hâlâ sürüyor; yeniden çalıştır: node araclar/uygulama.mjs'); process.exit(3); }
  await bekle(20000);
}
// başarısız işlerin günlük sonu (sebebi görmek için)
for (const j of (await (await ist(`/actions/runs/${kosu.id}/jobs`)).json()).jobs.filter((j) => j.conclusion === 'failure')) {
  try {
    const metin = await (await ist(`/actions/jobs/${j.id}/logs`)).text();
    console.log(`--- ${j.name} günlüğünün sonu ---\n${metin.trimEnd().split('\n').slice(-45).join('\n')}`);
  } catch (h) { console.log(`${j.name}: günlük alınamadı (${h.message.slice(0, 80)})`); }
}
const hedef = path.join(KOK, 'ciktilar', 'uygulama', String(kosu.id)), indir = path.join(KOK, 'ornek', 'indir');
fs.mkdirSync(hedef, { recursive: true }); fs.mkdirSync(indir, { recursive: true });
const ekler = (await (await ist(`/actions/runs/${kosu.id}/artifacts`)).json()).artifacts;
for (const a of ekler) {
  const zip = path.join(hedef, `${a.name}.zip`);
  fs.writeFileSync(zip, Buffer.from(await (await ist(a.archive_download_url)).arrayBuffer()));
  let r = spawnSync('tar', ['-xf', zip, '-C', hedef]);
  if (r.status !== 0) r = spawnSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Force '${zip}' '${hedef}'`]);
  fs.rmSync(zip, { force: true });
}
const dosyalar = fs.readdirSync(hedef).filter((f) => /\.(apk|ipa)$/.test(f));
for (const f of dosyalar) fs.copyFileSync(path.join(hedef, f), path.join(indir, f));
const ip = Object.values(os.networkInterfaces()).flat().find((a) => a?.family === 'IPv4' && !a.internal)?.address ?? 'localhost';
fs.writeFileSync(path.join(indir, 'index.html'), `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ağrı · uygulamalar</title><body style="font:18px system-ui;background:#181411;color:#eee;padding:20px"><h2>Ağrı · telefon uygulamaları</h2><p>Koşu ${kosu.id} · ${new Date().toLocaleString('tr-TR')}</p>${dosyalar.map((f) => `<p><a style="color:#f0b21a" href="${f}">${f}</a> · ${(fs.statSync(path.join(indir, f)).size / 1048576).toFixed(1)} MB</p>`).join('')}<p style="color:#aaa">APK: Android'de dokun → kur (bilinmeyen kaynaklara izin ver). IPA: bilgisayarda Sideloadly ile iPhone'a kur.</p></body>`);
console.log(`sonuç: ${kosu.conclusion} · dosyalar: ${dosyalar.join(', ') || 'yok'}\nçıktı: ${hedef}\ntelefondan: http://${ip}:8080/indir/`);
process.exit(kosu.conclusion === 'success' ? 0 : 1);
