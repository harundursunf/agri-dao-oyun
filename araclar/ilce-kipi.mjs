// Mahalle zincirini (araclar/MAHALLE-KILAVUZ.md) Doğubayazıt dışındaki bir ilçede koşar. Betiklerin kendisi değişmez (ilce-kanca).
//   node araclar/ilce-kipi.mjs <ilçe> <betik> [değer …]            tek betik: mahalle-kur, mahalle-denetle, bina-cakisma, mahalle-duzelt (komutlar stdin'den)…
//   node araclar/ilce-kipi.mjs <ilçe> baslat <ad> "<Mahalle>" x,z x,z …   yeni parça: sınır, liste, karo, mozaik, yol ve bina dökümü, ölçüm, ilk kurulum, bakma kareleri
//   node araclar/ilce-kipi.mjs <ilçe> hepsi <ad>                     elle düzeltmeden sonra: binalar → sokaklar → ağaç ve duvar → veri dosyası
//   node araclar/ilce-kipi.mjs <ilçe> ayikla <ad>                   üst üste binen ve yolda kalan ölçülmüş küçükleri siler, sonra hepsi
//   node araclar/ilce-kipi.mjs <ilçe> denetle <ad>                   bütün tarayıcısız denetimler (yan yana)
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { pathToFileURL } from 'node:url'; import { siraAl } from './ilce-sira.mjs';
const KOK = path.join(import.meta.dirname, '..'), [ilce, komut, ...D] = process.argv.slice(2);
if (!/^[a-z-]+$/.test(ilce ?? '') || !komut) { console.error('kullanım: node araclar/ilce-kipi.mjs <ilçe> <betik|baslat|hepsi|denetle> …'); process.exit(1); }
const { default: AYAR } = await import(`./ilce/${ilce}.mjs`);
if (komut !== 'mahalle-duzelt') await siraAl(1); // ağır adımlar sıraya girer
const KANCA = pathToFileURL(path.join(import.meta.dirname, 'ilce-kanca.mjs')).href;
function kos(betik, a = [], { girdi, sessiz } = {}) {
  const b = ['.mjs', '.py'].map((u) => betik + u).find((f) => fs.existsSync(path.join(import.meta.dirname, f))); if (!b) throw new Error('betik yok: ' + betik);
  const [prog, bas] = b.endsWith('.py') ? ['python', ['-B', 'araclar/ilce-kanca.py', 'araclar/' + b]] : [process.execPath, ['--import', KANCA, 'araclar/' + b]];
  return new Promise((ol) => { const p = spawn(prog, [...bas, ...a.map(String)], { cwd: KOK, env: { ...process.env, ILCE: ilce, ILCE_GOLGE: AYAR.golge, PYTHONIOENCODING: 'utf-8' }, stdio: [girdi === undefined ? 'inherit' : 'pipe', 'pipe', 'pipe'] }); let c = ''; p.stdout.on('data', (q) => (c += q)); p.stderr.on('data', (q) => (c += q)); if (girdi !== undefined) p.stdin.end(girdi);
    p.on('close', (kod) => { if (sessiz !== 'tam' && (!sessiz || kod)) process.stdout.write(sessiz === 'son' && !kod ? c.trim().split('\n').pop() + '\n' : c); ol({ kod, c }); }); });
}
const tamam = async (s) => { const r = await s; if (r.kod) process.exit(r.kod); return r; }, U = (ad) => `ciktilar/mahalle/${ad}`, VM = path.join(KOK, 'ornek/veri', ilce, 'mahalle');
async function hepsi(ad, kaba) { // kaba: yalnız bina ve sokak (ayıklamadan önceki tur)
  await tamam(kos('mahalle-bina-olc', [U(ad), `araclar/mahalle-el/${ad}.py`])); await tamam(kos('ilce-yol-orta', [ad])); await tamam(kos('mahalle-kur', [ad, '--yol'])); if (kaba) for (const [f, v] of [['yesil', '{"agac":[],"bahce":[]}'], ['duvar', '[]']]) { const q = path.join(KOK, 'ciktilar/mahalle', ilce, ad, f + '.json'); if (!fs.existsSync(q)) fs.writeFileSync(q, v); }
  if (kaba) return tamam(kos('mahalle-kur', [ad], { sessiz: 'tam' }));
  for (const r of await Promise.all([kos('mahalle-yesil-olc', [U(ad)]), kos('mahalle-duvar-olc', [U(ad)])])) if (r.kod) process.exit(r.kod);
  await tamam(kos('mahalle-kur', [ad]));
}
// 'temiz u,v u,v … | no no': ortası o alanda kalan ölçülmüş binaların hepsini siler (| sonrası kalır); elle okunan bloktan önce yazılır
function temizle(g, ad) {
  let k = [0, 0, 1]; const f = path.join(KOK, 'ciktilar/mahalle', ilce, ad, 'bina.json');
  return g.split('\n').map((q) => {
    const s = q.trim(); if (s.startsWith('kare ')) k = s.split(/\s+/).slice(1, 4).map(Number); if (!s.startsWith('temiz ')) return q;
    const [c, h = ''] = s.slice(6).split('|'), kal = new Set(h.trim().split(/\s+/)), C = c.trim().split(/\s+/).map((v) => v.split(',').map((w, i) => k[i] + w / k[2]));
    const ic = (x, z) => C.reduce((t, [a, b], i) => { const [d, e] = C.at(i - 1); return (b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a ? !t : t; }, false);
    const N = JSON.parse(fs.readFileSync(f)).binalar.filter((b) => { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } return !kal.has(String(b.no)) && ic(x * 2 / b.p.length, z * 2 / b.p.length); }).map((b) => b.no);
    return N.length ? 'sil ' + N.join(' ') : '';
  }).join('\n');
}
async function ayikla(ad, kirp) { // fazlalık binaları siler (araclar/ilce-ayikla.mjs); silinen olduysa true
  const c = spawnSync(process.execPath, ['araclar/ilce-ayikla.mjs', `ciktilar/mahalle/${ilce}/${ad}`, ...(kirp ? ['--kirp'] : [])], { cwd: KOK, encoding: 'utf8' }); if (c.status) throw new Error(c.stderr);
  console.log('ayıklanan:', c.stderr.trim() || 'yok'); if (c.stdout.trim()) await tamam(kos('mahalle-duzelt', [ad], { girdi: c.stdout, sessiz: 'son' })); return !!c.stdout.trim();
}
if (komut === 'baslat') {
  const [ad, mah, ...K] = D, P = K.flatMap((q) => q.split(',').map(Number)); if (!/^[a-z0-9-]+$/.test(ad) || P.length < 6 || P.some((v) => !Number.isFinite(v))) throw new Error('köşeler x,z x,z x,z …');
  const xs = P.filter((_, i) => i % 2 === 0), zs = P.filter((_, i) => i % 2), kutu = [Math.floor((Math.min(...xs) - 80) / 10) * 10, Math.floor((Math.min(...zs) - 80) / 10) * 10, Math.ceil((Math.max(...xs) + 80) / 10) * 10, Math.ceil((Math.max(...zs) + 80) / 10) * 10];
  fs.mkdirSync(VM, { recursive: true }); fs.mkdirSync(path.join(KOK, 'araclar/ilce', ilce), { recursive: true }); fs.mkdirSync(path.join(KOK, 'ciktilar/mahalle', ilce, ad), { recursive: true });
  const lf = path.join(VM, 'liste.json'), L = fs.existsSync(lf) ? JSON.parse(fs.readFileSync(lf)) : ['yollar']; if (!L.includes(ad)) L.splice(L.length - 1, 0, ad); fs.writeFileSync(lf, JSON.stringify(L));
  for (const [f, v] of [['yollar', { ad: 'yol düzeltmeleri', parcalar: [], yollar: [] }], ['sinirlar', { kaynak: '', sinirlar: [] }], [ad, { ad: mah, parcalar: [] }]]) if (!fs.existsSync(path.join(VM, f + '.json'))) fs.writeFileSync(path.join(VM, f + '.json'), JSON.stringify(v));
  await tamam(kos('mahalle-duzelt', [ad], { girdi: `baslik ${mah} (${ad})\nmahalle ${mah}\nkare 0 0 1\nsinir : ${K.join(' ')}\n` }));
  await Promise.all([ // karolar inerken dökümler de çıkar; mozaik karoları bekler
    tamam(kos('mahalle-karo', kutu)).then(() => tamam(kos('mahalle-mozaik', [`${U(ad)}/moz.npy`, ...kutu, 4]))),
    tamam(kos('mahalle-yol-dok', ['@' + ad, `${U(ad)}/yollar.json`, ad])), tamam(kos('mahalle-bina-dok', ['@' + ad, `${U(ad)}/ms.json`, ad])),
  ]);
  const af = path.join(KOK, 'ciktilar/mahalle', ilce, ad, 'ayar.json'); if (!fs.existsSync(af)) fs.writeFileSync(af, '{"asfalt":[],"serbest":[],"sinir":{}}');
  await tamam(kos('mahalle-yol-olc', [`${U(ad)}/moz.npy`, kutu[0], kutu[1], 4, `${U(ad)}/yollar.json`, `${U(ad)}/olculen-ham.json`, `${U(ad)}/ayar.json`]));
  await hepsi(ad, true); await ayikla(ad); await hepsi(ad); await tamam(kos('mahalle-kare', [ad, 260, 230, 3]));
} else if (komut === 'hepsi') await hepsi(D[0]);
else if (komut === 'ayikla') { if (await ayikla(D[0], D.includes('--kirp'))) await hepsi(D[0]); }
else if (komut === 'denetle') {
  const L = [['mahalle-yol-acik', [D[0]]], ['mahalle-denetle', [D[0]]], ['bina-cakisma', [`g-${D[0]}`]]], R = await Promise.all(L.map(([b, a]) => kos(b, a, { sessiz: 'tam' })));
  { const f = path.join(KOK, 'ciktilar/mahalle', ilce, D[0], 'taban.json'), T = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : []; // sıra numarasının yanına düzeltmede kullanılan bina numarası
    R[1].c = R[1].c.split('\n').filter((q) => !/ 0\.[0-7] m içinde/.test(q)).map((q) => q.replace(/#(\d+)/g, (_, n) => `#${n} (no ${T[n]?.no}, ${T[n]?.dam?.slice(0, 2).map(Math.round)})`)).join('\n'); }
  { const r = spawnSync(process.execPath, ['araclar/ilce-yolda.mjs', ilce, D[0]], { cwd: KOK, encoding: 'utf8' }); console.log('== ilce-yolda\n' + (r.stdout + r.stderr).trim()); }
  R.forEach((r, i) => console.log(`== ${L[i][0]} (${r.kod})\n${r.c.trim().split('\n').slice(-25).join('\n')}`)); process.exit(R.some((r) => r.kod) ? 1 : 0);
} else { let girdi; if (komut === 'mahalle-duzelt') girdi = temizle(fs.readFileSync(0, 'utf8'), D[0]); process.exit((await kos(komut, D, { girdi })).kod ?? 1); }
