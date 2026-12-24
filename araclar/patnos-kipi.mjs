// Patnos'un mahalle zinciri: araclar/ilce-kipi.mjs'nin kopyası (ortak betikler değişmez). Farkları: mozaik Esri 2025'ten ve oyun koordinatına oturtulmuş (patnos-mozaik.py), hazır tabanlar
// bugünkü dam çizgisine taşınmış ve yıkılanlar atılmış (patnos-damolc.py + patnos-damson.py → bina-esri.json), kat yükseklikten, ağaç ve bahçe yaz görüntüsünden (patnos-agac.py), cephe rengi bol (patnos-kanca.mjs).
//   node araclar/patnos-kipi.mjs <betik> [değer …]     tek betik: mahalle-duzelt (komutlar stdin'den), mahalle-yakin, bina-cakisma …
//   node araclar/patnos-kipi.mjs baslat <ad>           parçayı kurar (sınır araclar/ilce/patnos/parca.json'dan)
//   node araclar/patnos-kipi.mjs toplu [ad …]          hepsini (ya da adları verilenleri, 'kalan' = kurulmamışları) art arda kurar; günlük ciktilar/onbellek/patnos/toplu.log
//   node araclar/patnos-kipi.mjs hepsi|ayikla|denetle <ad>
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { pathToFileURL } from 'node:url'; import { siraAl } from './ilce-sira.mjs';
const KOK = path.join(import.meta.dirname, '..'), ilce = 'patnos', [komut, ...D] = process.argv.slice(2);
if (!komut) { console.error('kullanım: node araclar/patnos-kipi.mjs <betik|baslat|toplu|hepsi|ayikla|denetle> …'); process.exit(1); }
const { default: AYAR } = await import(`./ilce/${ilce}.mjs`);
if (!['mahalle-duzelt', 'toplu', 'tazele'].includes(komut)) await siraAl(1); // ağır adımlar sıraya girer
const KANCA = pathToFileURL(path.join(import.meta.dirname, 'patnos-kanca.mjs')).href;
function kos(betik, a = [], { girdi, sessiz } = {}) {
  const b = ['.mjs', '.py'].map((u) => betik + u).find((f) => fs.existsSync(path.join(import.meta.dirname, f))); if (!b) throw new Error('betik yok: ' + betik);
  const [prog, bas] = b.endsWith('.py') ? ['python', ['-B', 'araclar/patnos-kanca.py', 'araclar/' + b]] : [process.execPath, ['--import', KANCA, 'araclar/' + b]];
  return new Promise((ol) => { const p = spawn(prog, [...bas, ...a.map(String)], { cwd: KOK, env: { ...process.env, ILCE: ilce, ILCE_GOLGE: AYAR.golge, PYTHONIOENCODING: 'utf-8' }, stdio: [girdi === undefined ? 'inherit' : 'pipe', 'pipe', 'pipe'] }); let c = ''; p.stdout.on('data', (q) => (c += q)); p.stderr.on('data', (q) => (c += q)); if (girdi !== undefined) p.stdin.end(girdi);
    p.on('close', (kod) => { if (sessiz !== 'tam' && (!sessiz || kod)) process.stdout.write(sessiz === 'son' && !kod ? c.trim().split('\n').pop() + '\n' : c); ol({ kod, c }); }); });
}
const tamam = async (s) => { const r = await s; if (r.kod) process.exit(r.kod); return r; }, U = (ad) => `ciktilar/mahalle/${ad}`, VM = path.join(KOK, 'ornek/veri', ilce, 'mahalle');
async function hepsi(ad, kaba) { // kaba: yalnız bina ve sokak (ayıklamadan önceki tur)
  await tamam(kos('mahalle-bina-olc', [U(ad), `araclar/mahalle-el/${ad}.py`])); await tamam(kos('ilce-yol-orta', [ad])); await tamam(kos('mahalle-kur', [ad, '--yol'])); if (kaba) for (const [f, v] of [['yesil', '{"agac":[],"bahce":[]}'], ['duvar', '[]']]) { const q = path.join(KOK, 'ciktilar/mahalle', ilce, ad, f + '.json'); if (!fs.existsSync(q)) fs.writeFileSync(q, v); }
  if (kaba) return tamam(kos('mahalle-kur', [ad], { sessiz: 'tam' }));
  for (const r of await Promise.all([kos('mahalle-yesil-olc', [U(ad)]).then((r) => (r.kod ? r : kos('patnos-agac', [ad]))), kos('mahalle-duvar-olc', [U(ad)])])) if (r.kod) process.exit(r.kod);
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
const PARCA = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar/ilce/patnos/parca.json'), 'utf8')), LF = path.join(VM, 'liste.json');
function listele(adlar) { // liste.json ve boş veri dosyaları: hepsi baştan yazılır, art arda kurulumlar aynı listeyi değiştirmez
  fs.mkdirSync(VM, { recursive: true }); const L = fs.existsSync(LF) ? JSON.parse(fs.readFileSync(LF)) : ['yollar'], yeni = adlar.filter((a) => !L.includes(a)); if (yeni.length) { L.splice(L.length - 1, 0, ...yeni); fs.writeFileSync(LF, JSON.stringify(L)); }
  for (const [f, v] of [['yollar', { ad: 'yol düzeltmeleri', parcalar: [], yollar: [] }], ['sinirlar', { kaynak: '', sinirlar: [] }], ...[...new Set([...adlar, ...L.filter((a) => PARCA[a])])].map((a) => [a, { ad: PARCA[a].mah, parcalar: [] }])]) if (!fs.existsSync(path.join(VM, f + '.json'))) fs.writeFileSync(path.join(VM, f + '.json'), JSON.stringify(v));
}
function damYaz(ad) { // ms.json: hazır tabanlar bugünkü dam çizgisine (Esri karesi: p Bing zemininde yazılı, g onu Esri'ye taşır); yıkılanlar (d=0) düşer
  const f = path.join(KOK, 'ciktilar/mahalle/patnos', ad, 'ms.json'), J = JSON.parse(fs.readFileSync(f)), E = JSON.parse(fs.readFileSync(path.join(KOK, 'ciktilar/onbellek/patnos/bina-esri.json'))), n = J.binalar.length;
  J.binalar = J.binalar.flatMap((b) => { const e = E[b.id]; if (!e) return [b]; if (!e.d && !b.tarihi) return []; return [{ ...b, p: e.p.map((v, i) => Math.round((v + e.g[i & 1]) * 10) / 10), d: e.d, ...(e.d === 1 ? { h: e.h } : {}) }]; }); fs.writeFileSync(f, JSON.stringify(J)); console.log(`hazır taban ${n}, bugün yok ${n - J.binalar.length}, yalnız kenardan ${J.binalar.filter((b) => b.d === 2).length}`);
}
if (komut === 'baslat') {
  const [ad] = D, q = PARCA[ad]; if (!q) throw new Error('parca.json içinde yok: ' + ad); const K = q.p.map((v) => v.join(',')), xs = q.p.map((v) => v[0]), zs = q.p.map((v) => v[1]), kutu = [Math.floor((Math.min(...xs) - 80) / 10) * 10, Math.floor((Math.min(...zs) - 80) / 10) * 10, Math.ceil((Math.max(...xs) + 80) / 10) * 10, Math.ceil((Math.max(...zs) + 80) / 10) * 10];
  listele([ad]); fs.mkdirSync(path.join(KOK, 'ciktilar/mahalle', ilce, ad), { recursive: true });
  await tamam(kos('mahalle-duzelt', [ad], { girdi: `baslik ${q.mah} (${ad})\nmahalle ${q.mah}\nkare 0 0 1\nsinir : ${K.join(' ')}\n`, sessiz: 'son' }));
  await Promise.all([tamam(kos('patnos-mozaik', [ad, ...kutu])), tamam(kos('mahalle-yol-dok', ['@' + ad, `${U(ad)}/yollar.json`, ad])), tamam(kos('mahalle-bina-dok', ['@' + ad, `${U(ad)}/ms.json`, ad], { sessiz: 1 }))]); damYaz(ad);
  const af = path.join(KOK, 'ciktilar/mahalle', ilce, ad, 'ayar.json'); if (!fs.existsSync(af)) fs.writeFileSync(af, '{"asfalt":[],"serbest":[],"sinir":{}}');
  await tamam(kos('mahalle-yol-olc', [`${U(ad)}/moz.npy`, kutu[0], kutu[1], 4, `${U(ad)}/yollar.json`, `${U(ad)}/olculen-ham.json`, `${U(ad)}/ayar.json`], { sessiz: 1 }));
  await hepsi(ad, true); await ayikla(ad); await hepsi(ad);
} else if (komut === 'toplu') {
  const kurulu = (a) => { try { return JSON.parse(fs.readFileSync(path.join(VM, a + '.json'))).parcalar.length > 0; } catch { return false; } }, L = !D.length ? Object.keys(PARCA) : D[0] === 'kalan' ? Object.keys(PARCA).filter((a) => !kurulu(a)) : D; listele(L); const G = path.join(KOK, 'ciktilar/onbellek/patnos/toplu.log'), olmadi = [];
  // aynı anda YAN (2) parça; komşusunun yol ucunu eski hâliyle okuyup kopan parça sonunda tek başına yeniden kurulur
  const kur1 = (is, a) => new Promise((ol) => { const t = Date.now(), p = spawn(process.execPath, ['araclar/patnos-kipi.mjs', is, a], { cwd: KOK }); let c = ''; p.stdout.on('data', (q) => (c += q)); p.stderr.on('data', (q) => (c += q)); p.on('close', (kod) => { const s = ((Date.now() - t) / 1e3).toFixed(0), k = Math.max(0, ...[...c.trim().split('kopan ').slice(-1)].map((q) => parseInt(q) || 0)); fs.appendFileSync(G, `\n==== ${a} (${kod}) ${s} s\n${c.trim()}\n`); ol({ kod, c, s, kopan: k }); }); });
  const S = [...L.entries()], kopuk = []; await Promise.all(Array.from({ length: +(process.env.YAN ?? 2) }, async () => { for (let q; (q = S.shift());) { const [i, a] = q, r = await kur1('baslat', a); if (r.kod) olmadi.push(a); if (r.kopan) kopuk.push(a); console.log(`${i + 1}/${L.length} ${a} ${r.kod ? 'OLMADI: ' + r.c.trim().split('\n').slice(-3).join(' | ') : 'tamam'} ${r.s} s${r.kopan ? ' kopan ' + r.kopan : ''}`); } }));
  for (const a of kopuk) { const r = await kur1('hepsi', a); console.log('yeniden', a, r.kod ? 'OLMADI' : 'tamam', 'kopan', r.kopan); }
  console.log('bitti; olmayan:', olmadi.join(' ') || 'yok');
} else if (komut === 'tazele') { // verilen parçaları baştan kurar (ADIM=hepsi: yalnız ölçüm ve yazım; komşunun düzelttiği yolu bırakmak için baslat gerekir): aynı anda 2, ama birbirine komşu iki parça hiçbir zaman birlikte değil (ortak yolu ikisi birden düzeltmesin)
  const kutu = (a) => { const p = PARCA[a].p, x = p.map((v) => v[0]), z = p.map((v) => v[1]); return [Math.min(...x) - 120, Math.min(...z) - 120, Math.max(...x) + 120, Math.max(...z) + 120]; }, komsu = (a, b) => { const p = kutu(a), q = kutu(b); return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]; };
  const bekle = [...D], suren = new Set(), uyan = [], sonuc = []; const is = async () => { while (bekle.length) { const i = bekle.findIndex((a) => ![...suren].some((b) => komsu(a, b))); if (i < 0) { await new Promise((ol) => uyan.push(ol)); continue; } const [a] = bekle.splice(i, 1); suren.add(a); const t = Date.now();
    await new Promise((ol) => { const p = spawn(process.execPath, ['araclar/patnos-kipi.mjs', process.env.ADIM ?? 'baslat', a], { cwd: KOK }); let c = ''; p.stdout.on('data', (q) => (c += q)); p.stderr.on('data', (q) => (c += q)); p.on('close', (kod) => { fs.appendFileSync(path.join(KOK, 'ciktilar/onbellek/patnos/toplu.log'), `\n==== tazele ${a} (${kod})\n${c.trim()}\n`); console.log(a, kod ? 'OLMADI: ' + c.trim().split('\n').slice(-3).join(' | ') : 'tamam', ((Date.now() - t) / 1e3).toFixed(0) + ' s', (c.match(/kopan \d+/g) ?? []).at(-1) ?? ''); sonuc.push(kod); ol(); }); });
    suren.delete(a); for (const f of uyan.splice(0)) f(); } };
  await Promise.all([is(), is()]); process.exit(sonuc.some(Boolean) ? 1 : 0);
} else if (komut === 'hepsi') await hepsi(D[0]);
else if (komut === 'ayikla') { if (await ayikla(D[0], D.includes('--kirp'))) await hepsi(D[0]); }
else if (komut === 'denetle') {
  const L = [['mahalle-yol-acik', [D[0]]], ['mahalle-denetle', [D[0]]], ['bina-cakisma', [`g-${D[0]}`]]], R = await Promise.all(L.map(([b, a]) => kos(b, a, { sessiz: 'tam' })));
  { const f = path.join(KOK, 'ciktilar/mahalle', ilce, D[0], 'taban.json'), T = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : []; // sıra numarasının yanına düzeltmede kullanılan bina numarası
    R[1].c = R[1].c.split('\n').filter((q) => !/ 0\.[0-7] m içinde/.test(q)).map((q) => q.replace(/#(\d+)/g, (_, n) => `#${n} (no ${T[n]?.no}, ${T[n]?.dam?.slice(0, 2).map(Math.round)})`)).join('\n'); }
  { const r = spawnSync(process.execPath, ['araclar/ilce-yolda.mjs', ilce, D[0]], { cwd: KOK, encoding: 'utf8' }); console.log('== ilce-yolda\n' + (r.stdout + r.stderr).trim()); }
  R.forEach((r, i) => console.log(`== ${L[i][0]} (${r.kod})\n${r.c.trim().split('\n').slice(-25).join('\n')}`)); process.exit(R.some((r) => r.kod) ? 1 : 0);
} else { let girdi; if (komut === 'mahalle-duzelt') girdi = temizle(fs.readFileSync(0, 'utf8'), D[0]); process.exit((await kos(komut, D, { girdi })).kod ?? 1); }
