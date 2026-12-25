// Kasaba yollarının SON düzeltme katmanı: kendi üstüne geri dönen köşe, kavşağı birkaç metre aşan kuyruk, yola değdiği hâlde bağlanmamış uç. Tarayıcısız, ~3 sn.
//   node --import ./araclar/ilce-uc.mjs araclar/patnos-yol-son.mjs [--yaz | --sil]     yazmazsa yalnız sayar ve listeler
//   Parça dosyalarına ve sehir.json'a dokunmaz: sonucu mahalle/yollar.json "sokaklar" içine tam çizgi olarak yazar (oyunda en son o işlenir). Her koşuda bu katman yokmuş gibi baştan hesaplar (ikinci koşu aynı sonucu verir).
//   Bir parça yeniden kurulacaksa ÖNCE --sil (kurulum komşu yolları ham katmandan okusun), parçalar bitince --yaz, sonra patnos-kirp ve patnos-cakisma-son.
//   ELLE: uyduda (Esri 2025) açıkça görülen birkaç bağ; yer noktayla bulunur, yol numarası zincir koşunca değişir.
import fs from 'node:fs'; import path from 'node:path';
const YAZ = process.argv.includes('--yaz'), SIL = process.argv.includes('--sil'), D = path.join(import.meta.dirname, '../ornek/veri/patnos'), F = path.join(D, 'mahalle/yollar.json'), oku = (a) => JSON.parse(fs.readFileSync(path.join(D, a)));
const J = oku('mahalle/yollar.json'), onceki = J.sokaklar?.length ?? 0; if (SIL) { delete J.sokaklar; fs.writeFileSync(F, JSON.stringify(J)); console.log(`katman silindi (${onceki} yol)`); process.exit(0); }
const ELLE = {
  kaldir: [[3026.5, -2219.6]], // dere üstünde, iki yanında yolu olmayan 4,6 m'lik köprü
  uzat: [{ uc: [1885.3, -709.2], g: 9 }], // beton ev yolu kuzeydeki toprak yola çıkıyor
  yeni: [{ s: 'toprak', g: 4, p: [[411.8, -1135.6], [425, -1133.6], [437.9, -1134.8]] }], // iki evin arasından beyaz yola çıkan toprak yol
  tasi: [{ yer: [-477.2, -1589], yeni: [-470, -1588.2] }, // kavşak uydudaki toprak yolun üstüne: yol oraya gidip geri dönüyordu
    { yer: [885.7, -510.1], yeni: [888.66, -509.63] }, { yer: [883.4, -527.9], yeni: [888.28, -526.81] }], // iki şeridin köprü ağzı dere yamacının başında bitiyordu: arabanın önünde 0,7–1 m'lik basamak
  birlestir: [[[-121.2, 424.6], [-121.5, 427.4], [-121.4, 426]], [[804.2, 2779.8], [804.8, 2780.2], [804.5, 2780]]], // aynı kavşağın 1–3 m arayla iki kez yazılmış köşesi
  sil: [[-1444.1, 836.9], [801.2, 2781.2]], // yola gidip geri dönen tek köşe
};
const ham = oku('sehir.json'), s = { yollar: structuredClone(ham.yollar), binalar: [] }, { yollariDuzelt } = await import('../ornek/mahalle.js');
yollariDuzelt(s, [...new Set(oku('mahalle/liste.json'))].filter((a) => a !== 'yollar').map((a) => oku(`mahalle/${a}.json`)));
const r2 = (v) => Math.round(v * 100) / 100, an = (q) => q[0].toFixed(2) + ',' + q[1].toFixed(2), uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const Y = s.yollar.map((y, i) => ({ i, s: y.s, g: y.g, k: y.k, yok: !!y.kaldir || y.s === 'yaya', p: Array.from({ length: y.p.length / 2 }, (_, j) => [y.p[2 * j], y.p[2 * j + 1]]), not: new Set() })); if (Y.length !== ham.yollar.length) throw new Error('yeni ya da bölünmüş yol var: katman ham sırayla eşleşmiyor');
const V = Y.filter((y) => !y.yok), say = () => { const m = new Map(); for (const y of V) if (!y.yok) for (const k of new Set(y.p.map(an))) m.set(k, (m.get(k) ?? 0) + 1); return m; }, kapali = (y) => uz(y.p[0], y.p.at(-1)) < 0.05;
const don = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(...u) * Math.hypot(...v); return l < 1e-6 ? 0 : Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / l))) * 57.2958; };
const izd = (q, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))), n = [a[0] + dx * t, a[1] + dz * t]; return [uz(q, n), n]; };
const cizgi = (q, p) => { let en = [1e9]; for (let i = 1; i < p.length; i++) { const [d, n] = izd(q, p[i - 1], p[i]); if (d < en[0]) en = [d, n, i]; } return en; }, L = { kose: [], kuyruk: [], bag: [], elle: [], kalan: [] }, yer = (q) => `(${q.map(Math.round)})`;
// 0) elle
for (const q of ELLE.kaldir) { const y = V.find((y) => y.p.some((a) => uz(a, q) < 1)); if (y) { y.yok = true; L.elle.push(`kaldır ${y.i} ${yer(q)}`); } }
for (const { yer: q, yeni } of ELLE.tasi) for (const y of V) y.p.forEach((a, i) => { if (uz(a, q) < 0.3) { y.p[i] = [...yeni]; y.not.add('kavşak'); L.elle.push(`kavşak ${y.i} ${yer(q)}`); } });
for (const [a, b, c] of ELLE.birlestir) for (const y of V) { let n = 0; y.p.forEach((q, i) => { if (uz(q, a) < 0.3 || uz(q, b) < 0.3) { y.p[i] = [...c]; n++; } }); if (!n) continue; const i0 = y.p.findIndex((q) => an(q) === an(c)), i1 = y.p.findLastIndex((q) => an(q) === an(c)); if (i1 > i0) y.p.splice(i0, i1 - i0); y.not.add('kavşak'); L.elle.push(`birleşen köşe ${y.i} ${yer(c)}`); }
for (const q of ELLE.sil) for (const y of V) { const i = y.p.findIndex((a) => uz(a, q) < 0.3); if (i > 0 && i < y.p.length - 1) { y.p.splice(i, 1); y.not.add('köşe'); L.elle.push(`köşe ${y.i} ${yer(q)}`); } }
// bir noktayı yola köşe olarak oturtur; 1,5 m içinde köşe varsa onu verir
const oturt = (y, q) => { const [, n, i] = cizgi(q, y.p), v = [i - 1, i].find((k) => uz(y.p[k], n) < 1.5); if (v !== undefined) return [...y.p[v]]; const c = n.map(r2); y.p.splice(i, 0, c); y.not.add('köşe'); return [...c]; };
const yakinYol = (y, q, sinir) => { let en = null; for (const r of V) { if (r === y || r.yok || r.k) continue; const [d] = cizgi(q, r.p); if (d < (en?.d ?? sinir(r))) en = { d, r }; } return en; };
// 1) kavşağı aşan kuyruk: ucu boşta, 10 m içinde başka yolla ortak köşesi olan son parça atılır
{ const m = say(); for (const y of V) { if (y.yok || y.k || kapali(y)) continue; for (const bas of [true, false]) { const p = bas ? y.p : [...y.p].reverse(); if (m.get(an(p[0])) > 1) continue; let u = 0, i = 1; for (; i < p.length - 1; i++) { u += uz(p[i], p[i - 1]); if (u > 10 || m.get(an(p[i])) > 1) break; } if (i < p.length - 1 && u <= 10) { L.kuyruk.push(`${y.i} ${yer(p[0])} ${u.toFixed(1)} m`); const n = p.slice(i); y.p = bas ? n : n.reverse(); y.not.add('kuyruk'); } } } }
// 2) yola değen ama bağlanmamış uç: yakındaki boş uçla birleşir ya da karşı yola köşe açılır
{ const m = say(); for (const y of V) { if (y.yok || y.k || kapali(y)) continue; for (const j of [0, -1]) { const q = y.p.at(j); if (m.get(an(q)) > 1) continue; const uzat = ELLE.uzat.find((e) => uz(e.uc, q) < 1), en = yakinYol(y, q, (r) => (uzat ? uzat.g : r.g / 2 + 1.6)); if (!en) continue;
  const p = j ? [...y.p].reverse() : y.p; let u = 0, bagli = false; const R = new Set(en.r.p.map(an)); for (let i = 1; i < p.length && u < 25; i++) { u += uz(p[i], p[i - 1]); if (u < 25 && R.has(an(p[i]))) bagli = true; } if (bagli) continue; // aynı yola zaten yakında bağlı
  const bos = [en.r.p[0], en.r.p.at(-1)].find((e) => uz(e, q) < 4 && !(m.get(an(e)) > 1)), h = bos ? [...bos] : oturt(en.r, q); const once = [...q];
  const deneme = [...p]; if (uz(h, q) < 2.2) deneme[0] = h; else deneme.unshift(h); if (deneme.length > 2 && don(deneme[0], deneme[1], deneme[2]) > 100 && !(m.get(an(deneme[1])) > 1)) deneme.splice(1, 1);
  y.p = j ? deneme.reverse() : deneme; y.not.add('bağ'); m.set(an(h), 2); L.bag.push(`${y.i}→${en.r.i} ${yer(once)} ${en.d.toFixed(1)} m`); } } }
// 3) geri dönen köşe: çevredeki ortak olmayan köşelerden en azı çıkarılır; çıkan köşe yeni çizgiden en çok 3,5 m uzakta kalır
{ const m = say(); for (const y of V) { if (y.yok || kapali(y)) continue; for (let tur = 0; tur < 6; tur++) { const p = y.p; let i0 = -1, en0 = 115; for (let i = 1; i < p.length - 1; i++) { const a = don(p[i - 1], p[i], p[i + 1]); if (a > en0 && Math.min(uz(p[i], p[i - 1]), uz(p[i], p[i + 1])) < 25) { en0 = a; i0 = i; } } if (i0 < 0) break;
  if (en0 > 150 && m.get(an(p[i0])) > 1 && m.get(an(p[i0 + 1])) > 1 && cizgi(p[i0 + 1], p.slice(0, i0 + 1))[0] < 1) { const q = p.splice(i0 + 1, 1)[0]; let k = cizgi(q, p.slice(0, i0 + 1))[2]; p.splice(k, 0, q); if (uz(p[k - 1], q) < 1.5 && !(m.get(an(p[k - 1])) > 1) && k > 1) { p.splice(k - 1, 1); k--; } if (uz(p[k + 1], q) < 1.5 && !(m.get(an(p[k + 1])) > 1)) p.splice(k + 1, 1); y.not.add('köşe'); L.kose.push(`${y.i} ${yer(q)} ${en0.toFixed(0)}° sıra`); continue; } // iki ortak köşe ters sırada
  const lo = Math.max(1, i0 - 3), hi = Math.min(p.length - 2, i0 + 3), A = []; for (let i = lo; i <= hi; i++) if (!(m.get(an(p[i])) > 1)) A.push(i); let iyi = null; const a0 = Math.max(0, lo - 2), b0 = Math.min(p.length - 1, hi + 2);
  for (let b = 1; b < 1 << A.length; b++) { const cik = new Set(A.filter((_, k) => b & (1 << k))), w = []; for (let i = a0; i <= b0; i++) if (!cik.has(i)) w.push(p[i]); let t = 0; for (let i = 1; i < w.length - 1; i++) t = Math.max(t, don(w[i - 1], w[i], w[i + 1])); let sap = 0; for (const c of cik) sap = Math.max(sap, cizgi(p[c], w)[0]); if (sap > 3.5) continue; const puan = Math.max(0, t - 80) / 8 + cik.size + sap * 0.6; if (!iyi || puan < iyi.puan) iyi = { puan, cik, t, sap }; }
  if (!iyi || iyi.t > en0 - 10) { L.kalan.push(`${y.i} ${yer(p[i0])} ${en0.toFixed(0)}°`); break; } L.kose.push(`${y.i} ${yer(p[i0])} ${en0.toFixed(0)}°→${iyi.t.toFixed(0)}°, ${iyi.cik.size} köşe, ${iyi.sap.toFixed(1)} m`); y.p = p.filter((_, i) => !iyi.cik.has(i)); y.not.add('köşe'); } } }
// 4) elle yeni bağ: iki ucu da var olan yolların köşesine oturur
const yeni = ELLE.yeni.map((e) => { const p = e.p.map((q) => [...q]); for (const j of [0, p.length - 1]) { const m = say(), b = V.map((y) => ({ y, d: cizgi(p[j], y.p)[0] })).filter((c) => !c.y.yok).sort((a, c) => a.d - c.d)[0]; if (b.d > 4) throw new Error('yeni yolun ucu yola uzak ' + p[j]); p[j] = oturt(b.y, p[j]); void m; } L.elle.push(`yeni ${yer(p[0])} → ${yer(p.at(-1))}`); return { ...e, p }; });
const cik = []; for (const y of Y) { const h = ham.yollar[y.i].p, eski = [h[0], h[1], h.at(-2), h.at(-1)]; if (ELLE.kaldir.length && y.yok && !s.yollar[y.i].kaldir && y.s !== 'yaya') { cik.push({ not: 'son: tek parça', eski, kaldir: 1 }); continue; } if (!y.not.size) continue; cik.push({ not: 'son: ' + [...y.not].join(', '), eski, uc: 'bas', sil: 9999, p: y.p.flat().map(r2), sabit: 1 }); }
for (const e of yeni) cik.push({ not: 'son: yeni bağ', yeni: 1, s: e.s, g: e.g, p: e.p.flat().map(r2), sabit: 1 });
for (const [k, v] of Object.entries(L)) console.log(`${k.padEnd(7)} ${v.length}: ${v.join(' · ')}`); console.log(`katmandaki yol ${cik.length} (önce ${onceki}), ${(JSON.stringify(cik).length / 1024).toFixed(1)} KB${YAZ ? ' · yazıldı' : ' · YAZILMADI'}`);
if (YAZ) { J.sokaklar = cik; fs.writeFileSync(F, JSON.stringify(J)); }
