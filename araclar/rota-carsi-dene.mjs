// Yol tarifi araca kapalı çarşı caddesinden geçiyor mu (yol-agi.js; tarayıcısız, saniyeler). Oyundaki yolAgiKur çağrılır: önce kapalı yer bilgisi
// olmadan (eski hâl), sonra zemin.yayaMi ile. Diyadin ve Merkez'in sonradan sarılan döşemeleri (diyadin-carsi.js, merkez-carsi.js) burada yok.
//   node araclar/rota-carsi-dene.mjs [ilçe ...]   (boşsa sekizi de)
import { readFileSync } from 'node:fs'; import { spawnSync } from 'node:child_process';
const KOK = new URL('../ornek/', import.meta.url), HEPSI = ['dogubayazit', 'merkez', 'taslicay', 'diyadin', 'eleskirt', 'hamur', 'tutak', 'patnos'], ist = process.argv.slice(2);
if (ist.length !== 1) { let hata = 0; for (const i of ist.length ? ist : HEPSI) hata += spawnSync(process.execPath, [import.meta.filename, i], { stdio: 'inherit' }).status ? 1 : 0; console.log(hata ? `${hata} ilçede KUSUR` : 'hepsi tamam'); process.exit(hata ? 1 : 0); }
const ilce = ist[0], oku = (f) => JSON.parse(readFileSync(new URL(f, KOK))); globalThis.location = new URL(`http://x/?ilce=${ilce}`);
globalThis.fetch = async (u) => new Response(readFileSync(new URL(String(u))));
const { VERI } = await import(new URL('ilce.js', KOK)), { yolAgiKur } = await import(new URL('yol-agi.js', KOK)), { yolDizini } = await import(new URL('sahne.js', KOK));
const sehir = oku(VERI + 'sehir.json'), M = await import(new URL('mahalle.js', KOK));
M.mahalleVeriHazirla(sehir, {}, await M.mahalleleriYukle(async (y) => { try { return oku(y); } catch { return null; } })); // uydudan çizilen mahalleler yolları da değiştirir
const yd = yolDizini(sehir.yollar), kip = { aktifAd: 'arac' }; let tohum = 7; const R = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
const kur = async (zemin) => { const t = performance.now(), A = yolAgiKur({ zemin, kip }, { sehir }), ms = performance.now() - t; await A.ilceYukle(); return [A, ms]; };
await kur({}); await kur({ yayaMi: yd.yaya }); // ısınma: süreler kıyaslanabilsin
const [E, msE] = await kur({}), [Y, msY] = await kur({ yayaMi: yd.yaya });
const kes = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let i = 0; i <= n; i++) if (yd.yaya(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return true; return false; };
const gecen = (n) => { let s = 0; for (let i = 2; i < n.length - 1; i++) if (kes(n[i - 1], n[i])) s++; return s; }, boy = (n) => n.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - n[i - 1][0], p[1] - n[i - 1][1]) : 0), 0);
let N = 0, eski = 0, yeni = 0, uz = 0, enUz = 0, yok = 0, yaya = 0; const [mx, mz] = (sehir.yollar.find((y) => y.s === 'yaya' && y.ad) ?? sehir.yollar[0]).p;
for (let i = 0; i < 400; i++) {
  const p = () => [mx + (R() - 0.5) * 1600, mz + (R() - 0.5) * 1600], a = p(), b = p(), r = E.rota(...a, ...b), q = Y.rota(...a, ...b); if (!r) continue; if (!q) { yok++; continue; } N++;
  if (gecen(r.noktalar)) { eski++; const f = boy(q.noktalar) - boy(r.noktalar); uz += f; enUz = Math.max(enUz, f); } if (gecen(q.noktalar)) yeni++;
  kip.aktifAd = 'yaya'; const w = Y.rota(...a, ...b); kip.aktifAd = 'arac'; if (gecen(w.noktalar)) yaya++;
}
let iyi = !yeni && !yok; console.log(`${iyi ? 'tamam' : 'KUSUR'}  ${ilce.padEnd(12)} ${N} rota · çarşıdan geçen: önce ${eski}, şimdi ${yeni} (yürürken ${yaya}) · bulunamayan ${yok} · uzama ortalama ${eski ? Math.round(uz / eski) : 0} m, en çok ${Math.round(enUz)} · kasaba ağı ${msE.toFixed(0)} → ${msY.toFixed(0)} ms`);
if (ilce === 'dogubayazit') { const n = Y.rota(-4046, -3043, -3916.4, -2787.7).noktalar; console.log(`       taksi durağı: ${Math.round(boy(n))} m, kapalı parça ${gecen(n)}, yolun bittiği yer hedefe ${Math.round(Math.hypot(n.at(-2)[0] - n.at(-1)[0], n.at(-2)[1] - n.at(-1)[1]))} m`); }
process.exit(iyi ? 0 : 1);
