// Dere okuma ajanlarının ortak yardımcısı: node araclar/koy-dere-sunucu.mjs bak|uret   (yalnız bu bilgisayardan; 8291 uydu kareleri, 8292 üretim). koy-dere-bak ya da koy-zemin-uret işlerini sırayla yapar;
// bellek az olduğundan kırk ayrı süreç yerine iki süreç. Ctrl+C ile kapanır; kapalıyken betikler kendi başına da çalışır.
import http from 'node:http'; import path from 'node:path'; import { KAPI } from './koy-dere-istemci.mjs'; 
const TUR = process.argv[2] ?? 'bak', bak = TUR === 'bak' ? (await import('./koy-dere-cizim.mjs')).bak : null, calistir = TUR === 'uret' ? (await import('./koy-zemin-uret.mjs')).calistir : null;
let uretim = Promise.resolve(), acik = 0; const bekleyen = [], say = { bak: 0, uret: 0, hata: 0, ms: 0 };
const yer = async (kac) => { while (acik >= kac) await new Promise((r) => bekleyen.push(r)); acik++; }, birak = () => { acik--; bekleyen.shift()?.(); };
http.createServer((q, c) => { let t = ''; q.setEncoding('utf8'); q.on('data', (d) => { t += d; }); q.on('end', async () => {
  if (q.method === 'GET') { c.end(JSON.stringify({ ...say, acik, bekleyen: bekleyen.length, bellekMB: Math.round(process.memoryUsage().rss / 1048576) })); return; }
  let r; const b = performance.now(); try { const { is, arg, yer: klasor } = JSON.parse(t);
    if (is !== TUR) r = { hata: 'bu sunucu ' + TUR };
    else if (is === 'bak') { const i = arg.indexOf('--cik'), A = [...arg]; if (i >= 0 && A[i + 1]) A[i + 1] = path.resolve(klasor, A[i + 1]); await yer(3); const b1 = performance.now(); try { r = { m: await bak(A) }; say.is = (say.is ?? 0) + performance.now() - b1; } finally { birak(); } say.bak++; }
    else { const u = uretim.then(async () => { const b1 = performance.now(), m = await calistir(arg); say.is = (say.is ?? 0) + performance.now() - b1; return m; }); uretim = u.catch(() => {}); r = { m: await u }; say.uret++; } } catch (e) { say.hata++; r = { hata: e.message }; } say.ms += performance.now() - b; c.end(JSON.stringify(r)); }); }).listen(KAPI[TUR], '127.0.0.1', () => console.log('hazır', TUR, KAPI[TUR]));
