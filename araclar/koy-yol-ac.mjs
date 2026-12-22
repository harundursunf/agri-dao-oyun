// Köylerde yola taşan evleri yolun dışına alır. Bina tabanları (Microsoft) ile yollar (OSM) ayrı kaynaklardan geldiği için
// bazı evler yolun üstüne biniyordu. Ev, komşusuna, dereye ve başka yola girmeden en kısa mesafe kaydırılır; sığmıyorsa önce biraz
// küçültülür, o da olmazsa yola giren ucu kesilir. Evlerin sırası (düzenleme kimliği) değişmez, ev silinmez.
// Kullanım: node araclar/koy-yol-ac.mjs          yalnız sayar, dosyaya yazmaz
//           node araclar/koy-yol-ac.mjs --yaz    ornek/veri/koyler.json ve veri/koy/<ayrıntı>.json dosyalarını düzeltir
// koyler-hazirla.mjs yeniden çalıştırılırsa ardından bu da çalıştırılır (ikinci kez çalışınca değişecek ev bulmaz).
import fs from 'node:fs';
const V_KOK = new URL('../ornek/veri/', import.meta.url), oku = (a) => JSON.parse(fs.readFileSync(new URL(a + '.json', V_KOK)));
const YAZ = process.argv.includes('--yaz'), PAY = 0.6, KOMSU = 0.8, EN_COK = 7;
const V = oku('koyler'), ekler = new Map(oku('koy/dizin').map((ad) => [ad, oku('koy/' + ad)]));
let yollar = V.yollar;
for (const a of ekler.values()) if (!a.ekBinalar) { if (a.osmYolSil) yollar = yollar.filter((y) => !a.osmYolSil.some(([x, z]) => Math.abs(y.n[0][0] - x) < 0.05 && Math.abs(y.n[0][1] - z) < 0.05)); yollar = [...yollar, ...(a.yollar ?? [])]; }
const gen = (y) => y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : y.tur === 'sokak' ? 5 : y.yuzey === 'stabilize' ? 4.6 : 3.6); // koyler.js ile aynı

// engel parçaları (yol: yarı genişlik, dere: 2 m) 40 m'lik gözlerde
const GOZ = 40, kova = new Map(), anah = (a, c) => a * 100003 + c;
const ekle = (n, r, yol) => { for (let i = 1; i < n.length; i++) { const s = [...n[i - 1], ...n[i], r, yol]; for (let a = Math.floor((Math.min(s[0], s[2]) - r - 12) / GOZ); a <= Math.floor((Math.max(s[0], s[2]) + r + 12) / GOZ); a++) for (let c = Math.floor((Math.min(s[1], s[3]) - r - 12) / GOZ); c <= Math.floor((Math.max(s[1], s[3]) + r + 12) / GOZ); c++) { const k = anah(a, c); if (!kova.has(k)) kova.set(k, []); kova.get(k).push(s); } } };
for (const y of yollar) ekle(y.n, gen(y) / 2, true);
for (const d of V.dereler ?? []) ekle(d.n, 2, false);
for (const k of [...V.koyler, ...ekler.values()]) for (const [x, z] of k.cesme ?? []) ekle([[x, z], [x + 0.1, z]], 1.5, false);

const nokSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const kesisir = (a, b, c, d, e, f, g, h) => { const q = (x1, y1, x2, y2, x3, y3) => (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1); return q(a, b, c, d, e, f) * q(a, b, c, d, g, h) < 0 && q(e, f, g, h, a, b) * q(e, f, g, h, c, d) < 0; };
const segSeg = (a, b, c, d, e, f, g, h) => (kesisir(a, b, c, d, e, f, g, h) ? 0 : Math.min(nokSeg(a, b, e, f, g, h), nokSeg(c, d, e, f, g, h), nokSeg(e, f, a, b, c, d), nokSeg(g, h, a, b, c, d)));
const icinde = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const alan = (p) => Math.abs(p.reduce((s, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - z * u; }, 0)) / 2;
const merkez = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
// çokgenin engellere en az boşluğu (yol kenarından; eksi: içinde). yalniz: 'yol' ya da hepsi
function bosluk(p, yalnizYol = false) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  let en = 99; const S = new Set();
  for (let a = Math.floor(x0 / GOZ); a <= Math.floor(x1 / GOZ); a++) for (let c = Math.floor(z0 / GOZ); c <= Math.floor(z1 / GOZ); c++) for (const s of kova.get(anah(a, c)) ?? []) S.add(s);
  for (const s of S) { if (yalnizYol && !s[5]) continue; if (Math.max(s[0], s[2]) < x0 - 12 || Math.min(s[0], s[2]) > x1 + 12 || Math.max(s[1], s[3]) < z0 - 12 || Math.min(s[1], s[3]) > z1 + 12) continue;
    let d = icinde(p, s[0], s[1]) || icinde(p, s[2], s[3]) ? 0 : 99; for (let i = 0; i < p.length && d > 0; i++) d = Math.min(d, segSeg(...p[i], ...p[(i + 1) % p.length], s[0], s[1], s[2], s[3])); en = Math.min(en, d - s[4]); }
  return en;
}
const uzaklik = (p, q) => { if (icinde(p, ...q[0]) || icinde(q, ...p[0])) return 0; let d = 99; for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) d = Math.min(d, segSeg(...p[i], ...p[(i + 1) % p.length], ...q[j], ...q[(j + 1) % q.length])); return d; };
const tasi = (p, dx, dz) => p.map(([x, z]) => [x + dx, z + dz]);
const yuv = (p) => p.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
// yarım düzlemle kesme (Sutherland-Hodgman): nokta m, normal n yönünde kalan parça
const kes = (p, mx, mz, nx, nz) => { const c = [], f = ([x, z]) => (x - mx) * nx + (z - mz) * nz; p.forEach((a, i) => { const b = p[(i + 1) % p.length], u = f(a), v = f(b); if (u >= 0) c.push(a); if (u * v < 0) { const t = u / (u - v); c.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return c; };

const say = { kaydir: 0, kucult: 0, kes: 0, kalan: 0 }, mesafe = [0, 0, 0, 0, 0, 0, 0], koySay = {}, kalanlar = [];
for (const k of V.koyler) {
  const ad = [...ekler].find(([, a]) => a.id === k.id && !a.ekBinalar)?.[0], ek = [...ekler.values()].find((a) => a.id === k.id && a.ekBinalar)?.ekBinalar ?? [];
  const B = ad ? ekler.get(ad).binalar : k.binalar, hepsi = [...B, ...ek];
  for (const b of B) {
    if (bosluk(b.p, true) > -0.05) continue;
    const [cx, cz] = merkez(b.p), boy = Math.max(...b.p.map(([x, z]) => Math.hypot(x - cx, z - cz)));
    const komsu = hepsi.filter((q) => q !== b && Math.hypot(q.p[0][0] - cx, q.p[0][1] - cz) < boy + 60).map((q) => [q.p, uzaklik(b.p, q.p)]);
    const uygun = (p) => bosluk(p) >= PAY && komsu.every(([q, d0]) => uzaklik(p, q) >= Math.min(KOMSU, d0)); // eskiden de bitişikse bitişik kalabilir
    const ara = (p, enCok) => { for (let d = 0; d <= enCok; d += 0.25) for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, q = yuv(tasi(p, Math.cos(a) * d, Math.sin(a) * d)); if (uygun(q)) return [q, d]; if (!d) break; } return null; };
    let r = ara(b.p, EN_COK), tur = 'kaydir';
    if (!r) { tur = 'kucult'; for (const [o, en] of [[0.88, 9], [0.76, 9], [0.65, 9], [1, 16], [0.8, 16], [0.6, 16]]) if ((r = ara(b.p.map(([x, z]) => [cx + (x - cx) * o, cz + (z - cz) * o]), en))) break; }
    if (!r) { tur = 'kes'; let en = null; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a); for (let d = -boy; d < boy; d += 0.5) { const p = kes(b.p, cx + nx * d, cz + nz * d, nx, nz); if (p.length < 3 || alan(p) < 24) break; const q = yuv(p); if (bosluk(q) >= PAY) { if (!en || alan(q) > alan(en)) en = q; break; } } } if (en) r = [en, 0]; }
    koySay[k.ad ?? k.id] = (koySay[k.ad ?? k.id] ?? 0) + 1;
    if (!r) { say.kalan++; kalanlar.push(`${k.ad ?? k.id} ${b.p[0]} ${alan(b.p).toFixed(0)} m²`); continue; }
    say[tur]++; if (tur === 'kaydir') mesafe[Math.min(6, Math.floor(r[1]))]++;
    b.p = r[0];
  }
}
console.log(say, 'kaydırma 0-1,1-2..6-7 m:', mesafe.join(' '));
console.log(Object.entries(koySay).sort((a, b) => b[1] - a[1]).slice(0, 12).map((q) => q.join(' ')).join(', '), '…', Object.keys(koySay).length, 'yerleşim'); if (kalanlar.length) console.log('kalan:', kalanlar.join(' | '));
if (YAZ) {
  const yaz = (a, v) => fs.writeFileSync(new URL(a + '.json', V_KOK), JSON.stringify(v));
  yaz('koyler', V); for (const [ad, a] of ekler) if (!a.ekBinalar) yaz('koy/' + ad, a); console.log('yazıldı');
}
