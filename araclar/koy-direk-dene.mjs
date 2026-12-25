// Köy elektriği (ornek/koyler.js koyElektrigi) denemesi, tarayıcısız: ev önüne, kapıya, binaya, yola düşen direk, sıklık, tel bağı. İlçe başına 15–60 sn.
//   node araclar/koy-direk-dene.mjs <ilçe> [köy] [--eski HEAD|dosya] [--liste] [--mobil]     PARCA=0/3: köylerin üçte biri (kapı önbelleği uzun ilçede bölünerek doldurulur) · --eski: o sürümün koyler.js'i (önce/sonra kıyası) · --liste: kusurlu direkler tek tek
//   cephe önü: evin duvarına 5 m'den yakın ve duvarın iki ucundan 0,6 m'den içeride · kapı önü: gerçek kapının (koy-yapilari.js) 5 m önü, eninin 0,6 m yanına dek
import fs from 'node:fs'; import path from 'node:path'; import { koyDunya, ILCELER, KOK } from './koy-dunya.mjs';
const A = process.argv.slice(2), ei = A.indexOf('--eski'), ESKI = ei >= 0 ? A.splice(ei, 2)[1] : null, [ilce, KOY] = A.filter((a) => !a.startsWith('--')), mobil = A.includes('--mobil'), [PI, PN] = (process.env.PARCA ?? '0/1').split('/').map(Number);
if (!ILCELER.includes(ilce)) { console.error('kullanım: node araclar/koy-direk-dene.mjs <ilçe> [köy] [--eski HEAD] [--liste]'); process.exit(2); }
const sus = console.info; console.info = () => {}; const w = await koyDunya(ilce, { surum: ESKI, mobil }), { ic } = w, icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [q, d] = p[j]; if ((b > z) !== (d > z) && x < ((q - a) * (z - b)) / (d - b) + a) c = !c; } return c; };
const T = { köy: 0, direk: 0, lamba: 0, ucgen: 0, bina: 0, yol: 0, kapi: 0, cephe: 0, sik: 0, telsiz: 0, ustuste: 0 }, hepsi = [], satir = [];
// kapıların yeri önbellekte (ciktilar/onbellek; koy-yapilari.js değişince yeniden): ilk koşu ilçe başına 0,5–2 dk, sonrası saniyeler
const KF = path.join(KOK, `ciktilar/onbellek/kapi-${ilce}.json`), KAPI = fs.existsSync(KF) && fs.statSync(KF).mtimeMs > fs.statSync(path.join(KOK, 'ornek/koy-yapilari.js')).mtimeMs - 36e5 ? JSON.parse(fs.readFileSync(KF, 'utf8')) : {}; let yeniKapi = false;
const tumBina = ic.koyler.flatMap((k) => k.binalar.map((b) => b.p));
for (const [no, k] of ic.koyler.entries()) {
  if ((KOY && k.ad !== KOY) || no % PN !== PI) continue; if (!k.binalar.length) continue;
  let r; if (!KAPI[k.id]) { const g = ic.koyKurAdim(k); do r = g.next(); while (!r.done && r.value !== 'ağaç'); KAPI[k.id] = k.__girdi.binalar.map((b) => b.kapi).filter(Boolean).map(({ x, z, nx, nz, w }) => ({ x, z, nx, nz, w })); yeniKapi = true; k.dizin = null; } // evler (kapılar) kurulur; ağaç, hayat atlanır
  k.dizin ??= w.binaDizini(k.binalar.map((b) => ({ p: b.p.flat() })));
  const e = ic.koyElektrigi(k, ic.koyYaricap(k)); do r = e.next(); while (!r.done); const m = r.value; if (!m) continue;
  const D = m.userData.direkler, tel = m.children.find((q) => q.name === 'tel')?.geometry.attributes.position.array ?? [], kapilar = KAPI[k.id], s = { köy: 1, direk: D.length, lamba: m.userData.lambalar.length, ucgen: m.geometry.index.count / 3, bina: 0, yol: 0, kapi: 0, cephe: 0, sik: 0, telsiz: 0, ustuste: 0 }, kotu = [];
  const RB = ic.koyYaricap(k) + 60, yakinBina = tumBina.filter((p) => Math.hypot(p[0][0] - k.x, p[0][1] - k.z) < RB);
  for (const [x, z] of D) {
    const not = []; let cep = false;
    for (const p of yakinBina) { if (Math.abs(p[0][0] - x) > 60 || Math.abs(p[0][1] - z) > 60) continue; if (icinde(x, z, p)) { not.push('bina'); continue; }
      for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 2) continue; const tx = (bx - ax) / L, tz = (bz - az) / L, u = (x - ax) * tx + (z - az) * tz, v = Math.abs((x - ax) * tz - (z - az) * tx); if (u > 0.6 && u < L - 0.6 && v < 5) cep = true; } }
    if (cep) not.push('cephe');
    const q = ic.yolBul(x, z, 0.3); if (q || (ic.kasabada(x, z) && ic.zemin.yolUstunde(x, z))) not.push('yol');
    if (kapilar.some((d) => { const on = (x - d.x) * d.nx + (z - d.z) * d.nz, yan = Math.abs((x - d.x) * -d.nz + (z - d.z) * d.nx); return on > -0.3 && on < 5 && yan < d.w / 2 + 0.6; })) not.push('kapi');
    if (D.some(([a, b]) => (a !== x || b !== z) && Math.hypot(a - x, b - z) < 20)) not.push('sik');
    if (hepsi.some(([a, b]) => Math.hypot(a - x, b - z) < 3)) not.push('ustuste');
    let bagli = false; for (let i = 0; i < tel.length && !bagli; i += 3) if (Math.abs(tel[i] - x) < 0.9 && Math.abs(tel[i + 2] - z) < 0.9) bagli = true; if (!bagli) not.push('telsiz');
    for (const n of not) s[n]++; if (not.some((n) => n !== 'sik' && n !== 'telsiz')) kotu.push(`${x.toFixed(1)},${z.toFixed(1)} ${not.join('+')}`);
  }
  hepsi.push(...D); for (const n in T) T[n] += s[n] ?? 0; satir.push([k.ad ?? k.id, k.x, k.z, s, kotu]);
}
if (yeniKapi) { fs.mkdirSync(path.dirname(KF), { recursive: true }); fs.writeFileSync(KF, JSON.stringify(KAPI)); }
const yaz = (s) => `direk ${s.direk} · cephe önü ${s.cephe} · kapı önü ${s.kapi} · binada ${s.bina} · yolda ${s.yol} · 20 m'den sık ${s.sik} · üst üste ${s.ustuste} · telsiz ${s.telsiz} · lamba ${s.lamba} · üçgen ${s.ucgen}`;
if (A.includes('--liste') || KOY) for (const [ad, x, z, s, kotu] of satir.sort((a, b) => b[3].cephe - a[3].cephe)) { console.log(`${ad} (${Math.round(x)},${Math.round(z)}): ${yaz(s)}`); if (KOY) for (const q of kotu) console.log('   ' + q); }
let hat = 0, hatYol = 0; for (const h of ic.hucreler.values()) for (const d of h.direk ?? []) { hat++; if (ic.yolBul(d.x, d.z, d.tur === 'line' ? 2.7 : 0.3)) hatYol++; } // haritadaki elektrik hattı (OSM): direğin ayağı köy yolunda mı
fs.writeSync(1, `${ilce}${ESKI ? ' [' + ESKI + ']' : ''}: köy ${T.köy} · ${yaz(T)} · harita hattı ${hat}, yolda ${hatYol}\n`); process.exit(0);
