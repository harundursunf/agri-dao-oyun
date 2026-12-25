// Gerçek telefonda ölçüm: USB'den bağlı Android'deki uygulamaya (APK, hata ayıklama imzalı) bağlanır, oyunu açar, sürer, sayıları yazar.
//   node araclar/telefon-olc.mjs ac [etiket]                 uygulamayı baştan açar: menüye kadar geçen süre, donmalar, yükleme dökümü; sonra "Devam et"e basar ve 20 sn bekler
//   node araclar/telefon-olc.mjs sur [etiket] [sn]           açık oyunda olduğu yerden gaza basıp sürer (varsayılan 25 sn): FPS, kare dağılımı, çizim, bellek
//   node araclar/telefon-olc.mjs profil [etiket] [sn]        sürerken işlemci profili (hangi işlev kaç ms)
//   EK="mkalite=dusuk&fps=0" (yalnız ac): oyunun adres seçenekleriyle açar
//   ADRES="http://localhost:8080/" (yalnız ac): oyunu uygulamanın içindeki dosyalar yerine bilgisayardan yükler; kod değişikliği yeni APK yapmadan denenir
//     (önce node ornek/sunucu.mjs; betik adb reverse'i kendisi kurar; PAKET=com.agridaoyun.canli gerekir, asıl uygulama http açmaz)
//   KAYIT=<yedek dosyası> (yalnız ac): oyun bu kayıtla açılır (hep aynı yer ve saat: önce/sonra kıyası)
//   node araclar/telefon-olc.mjs cokme                       Android'in yazdığı son kapanma nedenleri
//   node araclar/telefon-olc.mjs js "<ifade>"                sayfada ifade çalıştırır
// Oyuncunun kaydına yazmaz: "ac" ile açılan oyunda localStorage'a yazılanlar bellekte kalır, uygulama kapanınca gider (kaydın yedeği de ciktilar/telefon/yedek-*.json'da). Önkoşul: USB hata ayıklama açık, adb: ADB ortam değişkeni ya da %LOCALAPPDATA%/Android/platform-tools
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const ADB = process.env.ADB ?? path.join(process.env.LOCALAPPDATA ?? '', 'Android/platform-tools/adb.exe'), PAKET = process.env.PAKET ?? 'com.agridaoyun.oyun', PORT = +(process.env.PORT ?? 9333), CIK = path.join(import.meta.dirname, '../ciktilar/telefon'); fs.mkdirSync(CIK, { recursive: true });
const [is = 'sur', etiket = is, sn = '25'] = process.argv.slice(2), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...a) => { const r = spawnSync(ADB, a, { encoding: 'utf8', maxBuffer: 1 << 26 }); return (r.stdout ?? '').replaceAll('\r', ''); }, kabuk = (k) => adb('shell', k);
if (!/\tdevice/.test(adb('devices'))) { console.error('telefon bağlı değil ya da izin verilmemiş'); process.exit(2); }

// --- sayfaya girmeden önce: kare sayacı, uzun iş kaydı, oyunun kendi günlüğünü (gunluk.js) yakalama
const EK = `(() => { if (window.__tel) return; const t = window.__tel = { kare: [], uzun: [], gunluk: [], bas: performance.now() }; let son = 0;
  const uyanik = () => navigator.wakeLock?.request('screen').then((k) => { t.uyanik = true; k.addEventListener('release', () => { t.uyanik = false; }); }).catch((h) => { t.uyanik = String(h); }); addEventListener('load', uyanik); document.addEventListener('visibilitychange', () => { if (!document.hidden) uyanik(); }); // ölçerken ekran kapanmasın
  const f = (z) => { if (son) t.kare.push(+(z - son).toFixed(1)); son = z; requestAnimationFrame(f); }; requestAnimationFrame(f);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) t.uzun.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch {}
  const sb = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, b) => { if (String(u).includes('/api/gunluk')) { b.text().then((x) => t.gunluk.push([Math.round(performance.now()), JSON.parse(x)])); return true; } return sb(u, b); }; })()`;
// kayıt koruması: okuma ilk içerikten, yazma belleğe
const KORU = (icerik) => `(() => { if (window.top !== window || window.__koru) return; let ls; try { ls = localStorage; } catch { return; } window.__koru = true; const D = new Map(Object.entries(${icerik ? JSON.stringify(icerik) : '{ ...ls }'})), P = Storage.prototype, g = P.getItem, s = P.setItem, r = P.removeItem, c = P.clear;
  P.getItem = function (k) { return this === ls ? D.get(String(k)) ?? null : g.call(this, k); }; P.setItem = function (k, v) { if (this === ls) D.set(String(k), String(v)); else s.call(this, k, v); }; P.removeItem = function (k) { if (this === ls) D.delete(String(k)); else r.call(this, k); }; P.clear = function () { if (this === ls) D.clear(); else c.call(this); }; })()`;
async function baglan() {
  let soket = null; for (let i = 0; i < 100 && !soket; i++) { const pid = kabuk(`pidof ${PAKET}`).trim(); if (pid && kabuk('cat /proc/net/unix').includes(`webview_devtools_remote_${pid}`)) soket = `webview_devtools_remote_${pid}`; else await bekle(150); }
  if (!soket) throw new Error('uygulamanın hata ayıklama bağlantısı bulunamadı (uygulama açık mı?)');
  adb('forward', `tcp:${PORT}`, `localabstract:${soket}`); let L = []; for (let i = 0; i < 40 && !L.length; i++) { try { L = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).filter((q) => q.type === 'page' && q.webSocketDebuggerUrl); } catch {} if (!L.length) await bekle(150); }
  const ws = new WebSocket(L[0].webSocketDebuggerUrl), bek = new Map(), din = new Map(); let no = 0; await new Promise((r, h) => { ws.onopen = r; ws.onerror = () => h(new Error('bağlantı kurulamadı')); });
  if (kabuk('dumpsys power').includes('mWakefulness=Asleep')) { console.error('TELEFONUN EKRANI KAPALI: ölçüm yapılamaz, kilidi açın'); process.exit(3); }
  ws.onclose = () => { if (bitti) return; console.log('BAĞLANTI KOPTU: uygulama kapandı ya da çöktü'); setTimeout(() => { console.log(cokme()); process.exit(4); }, 2500); };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const b = bek.get(m.id); bek.delete(m.id); m.error ? b[1](new Error(m.error.message)) : b[0](m.result); } else din.get(m.method)?.(m.params); };
  const cdp = (method, params = {}) => new Promise((r, h) => { const id = ++no; bek.set(id, [r, h]); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (ifade) => { const r = await cdp('Runtime.evaluate', { expression: ifade, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  for (let i = 0; i < 100 && !(await js(`/^https?:/.test(location.protocol)`).catch(() => false)); i++) await bekle(100); // uygulama yeni açıldıysa sayfa önce boştur
  await cdp('Runtime.enable'); await cdp('Page.enable'); return { ws, cdp, js, din };
}
async function yedek(js) { const y = await js('JSON.stringify(Object.fromEntries(Object.entries(localStorage)))').catch(() => null); // canlı uygulamada sayfa henüz açılmamış olabilir
  if (y && y.length > 4) fs.writeFileSync(path.join(CIK, `yedek-${new Date().toISOString().replace(/[:.]/g, '-')}.json`), y); }
let bitti = false; const kapat = (ws) => { bitti = true; ws.close(); };
const cokme = () => kabuk(`dumpsys activity exit-info ${PAKET}`).split('ApplicationExitInfo #').slice(1, 4).map((q) => { const al = (a) => (q.match(new RegExp(`${a}=([^\\n]*?)(?=\\s{2}|\\n|$)`)) ?? [])[1]; return `  ${al('timestamp')} ${al('reason')} · önem ${al('importance')} · ${al('pss')}`; }).join('\n');
const dagilim = (k) => { const s = [...k].sort((a, b) => a - b), t = s.reduce((a, b) => a + b, 0), q = (o) => s[Math.min(s.length - 1, Math.floor(s.length * o))]; return s.length ? `${(s.length / t * 1000).toFixed(1)} FPS · kare ortanca ${q(0.5).toFixed(0)} ms, %90 ${q(0.9).toFixed(0)}, %99 ${q(0.99).toFixed(0)}, en uzun ${s.at(-1).toFixed(0)} · 100 ms üstü ${s.filter((x) => x > 100).length}, 500 ms üstü ${s.filter((x) => x > 500).length} (${(t / 1000).toFixed(0)} sn)` : 'kare yok'; };
const makine = () => { const m = kabuk(`dumpsys meminfo ${PAKET}`), al = (a) => +(m.match(new RegExp(`${a}:?\\s+(\\d+)`)) ?? [])[1] / 1024, wv = kabuk('ps -A -o PID,RSS,NAME').split('\n').filter((l) => /sandboxed_process.*webview|webview.*sandboxed/i.test(l)).map((l) => +l.trim().split(/\s+/)[1] / 1024), b = kabuk('dumpsys battery'), bos = kabuk('grep MemAvailable /proc/meminfo'); return `uygulama ${al('TOTAL PSS')?.toFixed(0)} MB (grafik ${al('Graphics')?.toFixed(0)}) · web işlemi ${wv.map((x) => x.toFixed(0)).join('+') || '?'} MB · telefonda boş ${(+bos.match(/\d+/)?.[0] / 1024).toFixed(0)} MB · pil ${+(b.match(/temperature: (\d+)/) ?? [])[1] / 10}°C`; };
const goruntu = (ad) => { const r = spawnSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 }); const f = path.join(CIK, `${etiket}-${ad}.png`); fs.writeFileSync(f, r.stdout); return path.relative(path.join(import.meta.dirname, '..'), f); };
const durum = `(() => { const o = window.__oyun ?? {}; return { olcum: document.getElementById('olcum')?.textContent, kip: o.kip, x: Math.round(o.x), z: Math.round(o.z), js: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, ilce: new URLSearchParams(location.search).get('ilce'), kalite: localStorage.getItem('agri_mkalite') }; })()`;
const ozet = (g) => g.filter(([, q]) => q.tur === 'ozet').slice(-1).map(([, q]) => `çizim ${q.cizim} · üçgen ${(q.ucgen / 1e6).toFixed(2)} M · PR ${q.pr} · iş ms/kare ${JSON.stringify(q.is ?? {})}`)[0] ?? '';

if (is === 'ac') {
  kabuk('input keyevent KEYCODE_WAKEUP'); kabuk(`am force-stop ${PAKET}`); await bekle(600); const T0 = Date.now(); kabuk(`am start -n ${PAKET}/.MainActivity`); const { ws, cdp, js, din } = await baglan(); await yedek(js); console.log('bağlandı', Date.now() - T0, 'ms · ekran kartı', await js(`(() => { const c = document.createElement('canvas').getContext('webgl2'), e = c?.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })()`));
  const hata = []; din.set('Runtime.exceptionThrown', (p) => hata.push(p.exceptionDetails.exception?.description?.slice(0, 200) ?? p.exceptionDetails.text));
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: EK }); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: KORU(process.env.KAYIT ? JSON.parse(fs.readFileSync(process.env.KAYIT, 'utf8')) : null) });
  const ADRES = process.env.ADRES ?? 'https://localhost/'; if (ADRES.startsWith('http:')) { const p = new URL(ADRES).port || '80'; adb('reverse', `tcp:${p}`, `tcp:${p}`); await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true }); } const T1 = Date.now(); await cdp('Page.navigate', { url: ADRES + (process.env.EK ? '?' + process.env.EK : '') }); let menu = 0;
  for (let i = 0; i < 400; i++) { await bekle(500); if (await js(`!!document.getElementById('menuBasla') && !!window.__tel`).catch(() => false)) { menu = Date.now() - T1; break; } } if (!menu) { console.log('200 sn\'de menü gelmedi', goruntu('menusuz')); process.exit(1); }
  await bekle(3000); console.log(`menü ${(menu / 1000).toFixed(1)} sn`, JSON.stringify(await js(durum)), makine()); goruntu('menu');
  const a = await js(`(() => { const t = window.__tel, r = { kare: t.kare.splice(0), uzun: t.uzun.splice(0), g: t.gunluk.filter(([, q]) => q.tur !== 'ozet') }; return r; })()`);
  console.log('açılışta:', dagilim(a.kare)); console.log('en uzun işler [başlangıç, ms]:', JSON.stringify(a.uzun.sort((p, q) => q[1] - p[1]).slice(0, 8))); for (const [t, q] of a.g.slice(0, 8)) console.log('  ', t, JSON.stringify(q).slice(0, 900));
  await js(`(() => { const D = document.getElementById('menuDevam'); if (D) return D.click(); document.getElementById('menuBasla').click(); document.getElementById('ilceDevam')?.click(); document.getElementById('basBasla')?.click(); })()`); await bekle(20000); const b = await js(`(() => { const t = window.__tel, r = { kare: t.kare.splice(0), uzun: t.uzun.splice(0), g: t.gunluk.slice(-60) }; return r; })()`);
  console.log('Devam\'dan sonraki 20 sn:', dagilim(b.kare)); console.log('en uzun işler:', JSON.stringify(b.uzun.sort((p, q) => q[1] - p[1]).slice(0, 8))); for (const [t, q] of b.g.filter(([, q]) => q.tur !== 'ozet' && q.tur !== 'basla').slice(-6)) console.log('  ', t, JSON.stringify(q).slice(0, 500));
  console.log(ozet(b.g)); console.log(JSON.stringify(await js(durum)), makine()); console.log(goruntu('oyun'), hata.length ? 'HATA ' + [...new Set(hata)].join(' | ') : 'sayfa hatası yok'); kapat(ws);
} else if (is === 'js') { const { ws, js } = await baglan(); console.log(JSON.stringify(await js(etiket), null, 1)); kapat(ws); }
else if (is === 'cokme') console.log(cokme());
else if (is === 'sur' || is === 'profil') {
  const { ws, cdp, js } = await baglan(); await js(EK); await js(`(() => { const t = window.__tel; t.kare.length = t.uzun.length = t.gunluk.length = 0; })()`); const once = await js(durum), tus = (t) => js(`window.dispatchEvent(new KeyboardEvent('${t}', { code: 'KeyW', key: 'w', bubbles: true }))`);
  if (is === 'profil') { await cdp('Profiler.enable'); await cdp('Profiler.setSamplingInterval', { interval: 1000 }); await cdp('Profiler.start'); } await tus('keydown'); await bekle(+sn * 1000); await tus('keyup');
  if (is === 'profil') { const { profile: p } = await cdp('Profiler.stop'), k = new Map(p.nodes.map((n) => [n.id, n])), O = new Map(); let top = 0; p.samples.forEach((s, i) => { const n = k.get(s), d = (p.timeDeltas[i] ?? 0) / 1000, c = n.callFrame, a = `${c.functionName || '(adsız)'} ${path.basename(c.url || '')}:${c.lineNumber + 1}`; O.set(a, (O.get(a) ?? 0) + d); top += d; }); fs.writeFileSync(path.join(CIK, `${etiket}.cpuprofile`), JSON.stringify(p)); for (const [a, d] of [...O].sort((x, y) => y[1] - x[1]).slice(0, 28)) console.log(`${(100 * d / top).toFixed(1).padStart(5)}%  ${a}`); }
  const r = await js(`(() => { const t = window.__tel; return { kare: t.kare.splice(0), uzun: t.uzun.splice(0), g: t.gunluk.splice(0) }; })()`), son = await js(durum);
  console.log(etiket + ':', dagilim(r.kare)); console.log(ozet(r.g)); console.log(`yol ${Math.hypot(son.x - once.x, son.z - once.z).toFixed(0)} m`, JSON.stringify(son), makine()); console.log('en uzun işler:', JSON.stringify(r.uzun.sort((p, q) => q[1] - p[1]).slice(0, 6)), goruntu('son')); kapat(ws);
}
