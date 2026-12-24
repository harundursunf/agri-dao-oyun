// Ekranın (harita, gösterge, kart, düğmeler) telefondaki yükünü ölçer; değişiklikten önce ve sonra koşulup kıyaslanır. Ağır: bu bilgisayarda değil,
// Colab'da (ekran kartı var, FPS anlamlı) ya da GitHub'da (UZAK=1; FPS anlamsız, ms ve sayılar kendi içinde kıyaslanır) koşulur.
//   node araclar/ekran-yuk.mjs <ilçe> <etiket> [x,z,yön …]      yer verilmezse kasabanın düz ana yollarından 5 yer seçilir
//   node araclar/ekran-yuk.mjs kiyas <önce.json> <sonra.json>   iki ölçümün farkı
//   KURU=1 node araclar/ekran-yuk.mjs <ilçe> kuru               tarayıcısız: yer seçimi ve hesap denenir (saniyeler)
//   Ortam: SURE=30 (sürüş, sn), IS=1 (kurye işi alınmış hâlde: iş yazısının yükü), HARITA=10 (aç-kapa), YAVAS=4 (işlemciyi telefon gibi yavaşlat),
//          EK="mkalite=dusuk&…", ISIN_SN=25 (ölçümden önce bekleme), PLAYWRIGHT, TARAYICI, UZAK=1, PORT
// Çıktı: ciktilar/ekran-yuk/<ilçe>-<etiket>.json; son satır aynı JSON (tek satır). Alanlar:
//   is: oyunun kendi kare ölçümü (ms/kare; hud, ui, kip, ciz …) · dosya: ekran dosyalarının işlemci süresi (ms/kare, içinden çağırdıklarıyla) · enPahali: işlev işlev
//   sayfa: yerleşim ve biçem hesabı (sayı/sn, ms/sn) · dom: DOM değişikliği/sn ve en çok yazılan öğeler · uzun: 50/100 ms üstü kare · bellek: MB
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const KOK = path.join(import.meta.dirname, '..'), bekle = (ms) => new Promise((r) => setTimeout(r, ms)), yuv = (v, b = 2) => (Number.isFinite(v) ? +v.toFixed(b) : null), MB = (v) => yuv((v ?? 0) / 1048576, 1), E = process.env;
const [ilce, etiket, ...K] = process.argv.slice(2); if (!etiket) { console.error('kullanım: node araclar/ekran-yuk.mjs <ilçe> <etiket> [x,z,yön …] | kiyas <önce.json> <sonra.json>'); process.exit(1); }
const EKRAN = /\/(harita[\w-]*|navigasyon|oyun-ui|dokunmatik|arac-ekran|arac-isiklari|surus-ekran|ipucu|yola-don|tema-renk|baglam-koru|giris)\.js/;

// ---- kıyas: iki JSON'un sayı alanları yan yana ----
if (ilce === 'kiyas') {
  const duz = (o, on = '', L = {}) => { for (const [k, v] of Object.entries(o ?? {})) { if (typeof v === 'number') L[on + k] = v; else if (v && typeof v === 'object' && !Array.isArray(v)) duz(v, `${on}${k}.`, L); } return L; };
  const [a, b] = [etiket, K[0]].map((f) => duz(JSON.parse(fs.readFileSync(f, 'utf8'))));
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) console.log(k.padEnd(34), String(a[k] ?? '–').padStart(9), '→', String(b[k] ?? '–').padStart(9), a[k] && b[k] !== undefined ? `%${Math.round((b[k] / a[k] - 1) * 100)}` : '');
  process.exit(0);
}

// ---- sürüş yerleri: merkeze en yakın, en az 120 m düz giden ana ve ara yolların sağ şeridi ----
async function yerSec(adet = 5) {
  globalThis.location ??= { search: `?ilce=${ilce}`, href: `http://x/?ilce=${ilce}` };
  const { ILCE, VERI, ILCE_MERKEZ: M } = await import('../ornek/ilce.js'); if (ILCE !== ilce) throw new Error('ilçe yok: ' + ilce);
  const Y = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek', VERI, 'sehir.json'), 'utf8')).yollar, L = [];
  for (const y of Y) { if (y.s !== 'ana' && y.s !== 'ara') continue;
    for (let i = 0; i + 3 < y.p.length; i += 2) { // aynı yönde (±10°) giden en uzun parça
      const x = y.p[i], z = y.p[i + 1], yon = Math.atan2(y.p[i + 2] - x, y.p[i + 3] - z); let j = i + 2, boy = 0;
      for (; j < y.p.length; j += 2) { const a = Math.atan2(y.p[j] - y.p[j - 2], y.p[j + 1] - y.p[j - 1]) - yon; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.17) break; boy += Math.hypot(y.p[j] - y.p[j - 2], y.p[j + 1] - y.p[j - 1]); }
      if (boy >= 120) { const s = y.ty ? 0 : Math.min(1.7, (y.g ?? 6) / 4); L.push({ x: yuv(x - Math.cos(yon) * s, 1), z: yuv(z + Math.sin(yon) * s, 1), yon: yuv(yon), d: Math.hypot(x - M[0], z - M[1]) }); break; }
    } }
  L.sort((a, b) => a.d - b.d); const sec = []; for (const q of L) if (sec.length < adet && sec.every((s) => Math.hypot(s.x - q.x, s.z - q.z) > 150)) sec.push(q);
  return sec;
}
// ---- işlemci örneklemesi: her örnek, yığında en yakın ekran dosyasına yazılır (tuval ve DOM çağrıları çağıranın hesabına) ----
function profilOzet(p, kare) {
  const N = new Map(p.nodes.map((n) => [n.id, n])), ust = new Map(); for (const n of p.nodes) for (const c of n.children ?? []) ust.set(c, n.id);
  const sahip = new Map(), bul = (id) => { if (sahip.has(id)) return sahip.get(id); const n = N.get(id), m = EKRAN.exec(n.callFrame.url ?? ''), s = m ? { d: m[1] + '.js', i: `${m[1]}.js ${n.callFrame.functionName || 'isimsiz'}:${n.callFrame.lineNumber + 1}` } : ust.has(id) ? bul(ust.get(id)) : null; sahip.set(id, s); return s; };
  const D = {}, I = {}; let top = 0; p.samples.forEach((id, i) => { const s = bul(id), t = Math.max(0, p.timeDeltas[i] ?? 0) / 1000; if (!s) return; top += t; D[s.d] = (D[s.d] ?? 0) + t; I[s.i] = (I[s.i] ?? 0) + t; });
  const sir = (o, n, b = 3) => Object.fromEntries(Object.entries(o).sort((a, c) => c[1] - a[1]).slice(0, n).map(([k, v]) => [k, yuv(v / Math.max(1, kare), b)]));
  return { ekranMsKare: yuv(top / Math.max(1, kare), 3), dosya: sir(D, 12), enPahali: sir(I, 8) };
}
const kareOzet = (d) => { const s = [...d].sort((a, b) => a - b); return { ortMs: yuv(d.reduce((a, b) => a + b, 0) / Math.max(1, d.length), 1), p95: yuv(s[Math.floor(s.length * 0.95)] ?? 0, 0), enUzun: yuv(s.at(-1) ?? 0, 0), ust50: s.filter((v) => v > 50).length, ust100: s.filter((v) => v > 100).length }; };
const isOzet = (L) => { const T = {}; for (const e of L) for (const [k, v] of Object.entries(e)) (T[k] ??= []).push(v); return Object.fromEntries(Object.entries(T).map(([k, v]) => [k, yuv(v.reduce((a, b) => a + b, 0) / v.length)])); };

const YER = K.length ? K.map((k) => { const [x, z, yon] = k.split(',').map(Number); return { x, z, yon }; }) : await yerSec();
if (!YER.length || YER.some((q) => !Number.isFinite(q.x + q.z + q.yon))) throw new Error('sürülecek yer yok ya da bozuk');
console.log('yerler', YER.map((q) => `${q.x},${q.z},${q.yon}`).join(' '));
if (E.KURU) { // uydurma örneklerle hesap denemesi
  const c = (url, f) => ({ url: url && `http://x/${url}`, functionName: f, lineNumber: 9 });
  const r = profilOzet({ nodes: [{ id: 1, callFrame: c('', '(root)'), children: [2, 5] }, { id: 2, callFrame: c('ornek.js', 'dongu'), children: [3] }, { id: 3, callFrame: c('harita-tema.js', 'kareCiz'), children: [4] }, { id: 4, callFrame: c('', 'stroke') }, { id: 5, callFrame: c('ornek.js', 'baska') }], samples: [3, 4, 5, 2], timeDeltas: [1000, 3000, 9000, 500] }, 2);
  const k = kareOzet([33, 33, 33, 120, 60]), i = isOzet([{ hud: 0.2 }, { hud: 0.4 }]), iyi = r.ekranMsKare === 2 && r.dosya['harita-tema.js'] === 2 && r.enPahali['harita-tema.js kareCiz:10'] === 2 && k.ust50 === 2 && k.ust100 === 1 && k.enUzun === 120 && i.hud === 0.3;
  console.log(JSON.stringify({ ...r, uzun: k, is: i })); console.log(iyi ? 'kuru deneme tamam' : 'KURU DENEME BOZUK'); process.exit(iyi ? 0 : 1);
}

const PORT = +(E.PORT ?? 8291), SURE = +(E.SURE ?? 30), TUR = +(E.HARITA ?? 10), CIK = path.join(KOK, 'ciktilar/ekran-yuk'), { chromium } = await import(E.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
if (!E.UZAK && !E.YEREL) await (await import('./ilce-sira.mjs')).siraAl(2); // bu bilgisayarda sıra ve boş bellek beklenir
fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...E, PORT: String(PORT) }, stdio: 'ignore' }), hatalar = []; let t, S = null;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: E.TARAYICI ?? 'msedge', args: [...(E.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist', '--mute-audio', '--enable-precise-memory-info'] });
  const s = await (await t.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: E.UZAK ? 1 : 2.625, isMobile: true, hasTouch: true })).newPage();
  const yaz = (m) => { if (!hatalar.includes(m)) { hatalar.push(m); console.log(m); } };
  s.on('pageerror', (e) => yaz('SAYFA HATASI ' + (e.stack ?? e.message).split('\n').slice(0, 3).join(' | ').slice(0, 400)));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|AudioContext/.test(m.text())) yaz('KONSOL ' + m.text().slice(0, 300)); });
  await s.addInitScript(() => {
    const k = (window.__yuk = { d: [], son: 0, is: [], tuval: [] });
    const f = (z) => { if (k.son) k.d.push(z - k.son); k.son = z; requestAnimationFrame(f); }; requestAnimationFrame(f);
    navigator.sendBeacon = (u, b) => { b?.text?.().then((m) => { const v = JSON.parse(m); if (v.tur === 'ozet' && v.is?.ciz !== undefined) k.is.push(v.is); }).catch(() => {}); return true; }; // telefon günlüğü dosyaya gitmez, burada toplanır
    const ce = Document.prototype.createElement; Document.prototype.createElement = function (ad, ...r) { const e = ce.call(this, ad, ...r); if (String(ad).toLowerCase() === 'canvas') k.tuval.push(new WeakRef(e)); return e; };
    window.__tuvalMB = () => { let n = 0, a = 0; k.tuval = k.tuval.filter((w) => { const c = w.deref(); if (!c) return false; n++; a += c.width * c.height * 4; return true; }); return { adet: n, mb: +(a / 1048576).toFixed(1) }; };
  });
  const c = await s.context().newCDPSession(s), b0 = Date.now(), UZ = E.UZAK ? 600000 : 180000; await c.send('Performance.enable'); await c.send('HeapProfiler.enable'); await c.send('Profiler.enable');
  if (+E.YAVAS > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: +E.YAVAS });
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&mobil&dokunmatik&olcum&saat=11&hava=acik&mevsim=yaz&${E.EK ?? ''}`, { timeout: UZ });
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || /Hata:/.test(document.getElementById('yukleMetin')?.textContent ?? ''), null, { timeout: UZ, polling: 500 });
  const acilis = yuv((Date.now() - b0) / 1000, 1), istek = await s.evaluate(() => { const L = performance.getEntriesByType('resource'), say = (u) => L.filter((e) => u.test(e.name)).length; return { hepsi: L.length, js: say(/\.js(\?|$)/), css: say(/\.css(\?|$)/) }; });
  await s.waitForFunction(() => { document.getElementById('menuBasla')?.click(); return !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: UZ, polling: 500 });
  console.log('açılış', acilis, 'sn · istek', JSON.stringify(istek)); await bekle(+(E.ISIN_SN ?? (E.UZAK ? 45 : 25)) * 1000);

  const olcu = async () => Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const bellek = async () => { await c.send('HeapProfiler.collectGarbage'); await bekle(300); await c.send('HeapProfiler.collectGarbage'); const u = await c.send('Runtime.getHeapUsage'), v = await s.evaluate(() => window.__tuvalMB()), m = await olcu(); return { js: MB(u.usedSize), dizi: MB(u.backingStorageSize), tuval: v.mb, tuvalAdet: v.adet, dugum: m.Nodes }; };
  const git = (q) => s.evaluate(([x, z, y]) => window.__oyun.testGit(x, z, 'arac', y), [q.x, q.z, q.yon]);
  // iş (IS=1) ve yol tarifi: kart, rota çizgisi ve dönüş yazısı da ölçülsün
  await git(YER[0]); await bekle(1500); let isVar = false;
  if (E.IS) { await s.keyboard.press('KeyT', { delay: E.UZAK ? 1500 : 120 }); await bekle(E.UZAK ? 3000 : 800); isVar = await s.evaluate(() => { const b = document.querySelector('#telIcerik [data-al]'); b?.click(); return !!b; }); if (!isVar) { console.log('kurye işi bulunamadı'); await s.keyboard.press('KeyT', { delay: E.UZAK ? 1500 : 120 }); } }
  await s.evaluate((q) => window.__nav?.hedefAyarla({ x: q.x, z: q.z, ad: 'Deneme hedefi' }), YER.at(-1)); // sonuncu yer: rota kasabanın içinden geçer
  const sur = async (sure) => { const dilim = Math.max(3, sure / YER.length) * 1000, bas = Date.now(), F = []; await s.keyboard.down('KeyW');
    for (const q of YER) { await git(q); for (const d0 = Date.now(); Date.now() - d0 < dilim;) { await bekle(500); F.push(await s.evaluate(() => window.__oyun.fps)); } } await s.keyboard.up('KeyW'); return { sn: (Date.now() - bas) / 1000, fps: F.reduce((a, b) => a + b, 0) / Math.max(1, F.length) }; };

  const bellekOnce = await bellek(); await s.evaluate(() => { window.__yuk.d = []; window.__yuk.is = []; });
  const m0 = await olcu(); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start');
  const A = await sur(SURE), { profile } = await c.send('Profiler.stop'), m1 = await olcu(), y = await s.evaluate(() => ({ d: window.__yuk.d, is: window.__yuk.is })), sn = (ad, k = 1, b = 1) => yuv(((m1[ad] - m0[ad]) * k) / A.sn, b);
  // DOM değişikliği ayrı turda sayılır (gözlemcinin kendi yükü süreye karışmasın)
  await s.evaluate(() => { const k = (window.__dom = { top: 0, ad: {} }); k.g = new MutationObserver((L) => { for (const m of L) { let e = m.target; while (e && !e.id) e = e.parentNode; const a = `${e?.id || 'belge'} ${m.type === 'attributes' ? m.attributeName : 'yazı'}`; k.top++; k.ad[a] = (k.ad[a] ?? 0) + 1; } }); k.g.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true }); });
  const B = await sur(Math.min(15, SURE)), dom = await s.evaluate(() => { window.__dom.g.disconnect(); return { top: window.__dom.top, ad: window.__dom.ad }; }), bellekSurus = await bellek();

  // büyük harita: aç, bekle, kapat; ilk açılış ayrı yazılır
  const sureler = []; for (let i = 0; i < TUR; i++) { for (const ac of [true, false]) { await s.evaluate(() => document.getElementById('haritaBtn').click()).catch(() => {}); const oldu = await s.waitForFunction((a) => (getComputedStyle(document.getElementById('haritaModal')).display !== 'none') === a, ac, { timeout: 20000, polling: 100 }).then(() => true, () => false);
    if (!oldu) { await s.evaluate(() => document.getElementById('haritaKapat')?.click()); } if (ac) { sureler.push(await s.evaluate(() => window.__haritaSure ?? null)); await bekle(1500); } else await bekle(400); } }
  const bellekHarita = await bellek(), kare = A.fps * A.sn, ek = profilOzet(profile, kare);
  S = { ilce, etiket, uzak: !!E.UZAK, yavas: +(E.YAVAS ?? 1), isVar, acilisSn: acilis, istek, fps: yuv(A.fps, 1), uzun: kareOzet(y.d), is: isOzet(y.is), ...ek,
    sayfa: { yerlesimSn: sn('LayoutCount'), bicemSn: sn('RecalcStyleCount'), yerlesimMsSn: sn('LayoutDuration', 1000), bicemMsSn: sn('RecalcStyleDuration', 1000), betikMsSn: sn('ScriptDuration', 1000, 0), gorevMsSn: sn('TaskDuration', 1000, 0) },
    dom: { sn: yuv(dom.top / B.sn, 1), kare: yuv(dom.top / Math.max(1, B.fps * B.sn), 2), enCok: Object.fromEntries(Object.entries(dom.ad).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, yuv(v / B.sn, 1)])) },
    haritaMs: { ilk: sureler[0] ?? null, sonra: yuv(sureler.slice(1).reduce((a, b) => a + (b ?? 0), 0) / Math.max(1, sureler.length - 1), 0) }, bellek: { once: bellekOnce, surus: bellekSurus, harita: bellekHarita }, hata: hatalar.length };
  if (!y.is.length) console.log("oyunun kendi kare ölçümü (is) gelmedi: sürüş 150 kareden kısa, SURE'yi artır");
} catch (e) { yaz2(e); } finally { await t?.close().catch(() => {}); sunucu.kill(); }
function yaz2(e) { hatalar.push(e.message); console.log('HATA', e.message.slice(0, 400)); }
if (S) { fs.writeFileSync(path.join(CIK, `${ilce}-${etiket}.json`), JSON.stringify(S, null, 1)); console.log(JSON.stringify(S)); }
process.exit(hatalar.length ? 1 : 0);
