// node araclar/cadde-dene.mjs — refüjlü çift yollar (veri/mahalle/*.json "caddeler"): kollar üst üste biniyor mu, sokaklar kola bağlı mı,
// trafik tek yönde dönüp dolaşabiliyor mu, yol tarifi ters yöne sokuyor mu, bina yola giriyor mu. Tarayıcısız, birkaç saniye.
import fs from 'node:fs';
import { mahalleVeriHazirla, icindeMi, MAHALLELER } from '../ornek/mahalle.js';
import { YolAgi } from '../ornek/yolbul.js';
import { yolAgiKur } from '../ornek/yol-agi.js';

const oku = (f) => JSON.parse(fs.readFileSync(new URL('../ornek/veri/' + f, import.meta.url)));
const sorun = [], sehir = oku('sehir.json'), eski = structuredClone(sehir.yollar);
const veri = [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`));
console.log('kurulum', JSON.stringify(mahalleVeriHazirla(sehir, {}, veri)));
const mes = (p, x, z) => { let en = Infinity; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / (dx * dx + dz * dz || 1))); en = Math.min(en, Math.hypot(p[i - 2] + dx * t - x, p[i - 1] + dz * t - z)); } return en; };
if (!sehir.caddeler?.length) sorun.push('hiç cadde kurulamadı');
for (const c of sehir.caddeler ?? []) {
  const kol = sehir.yollar.filter((y) => y.ty && y.cadde === c.ad); let boy = 0;
  for (let i = 2; i < c.eksen.length; i += 2) boy += Math.hypot(c.eksen[i] - c.eksen[i - 2], c.eksen[i + 1] - c.eksen[i - 1]);
  // 1) refüj boyunca iki kolun eksene uzaklığı
  let en = Infinity, cok = 0;
  for (let i = 0; i < c.eksen.length; i += 2) for (const y of kol) { const d = mes(y.p, c.eksen[i], c.eksen[i + 1]) - y.g / 2; en = Math.min(en, d); cok = Math.max(cok, d); }
  console.log(`${c.ad}: ${kol.length} kol, ${boy.toFixed(0)} m, refüjün yarısı ${en.toFixed(2)}–${cok.toFixed(2)} m, boşluk ${c.bosluk.length}, köşe ${kol.map((y) => y.p.length / 2).join(' + ')}`);
  if (en < c.refuj / 2 - 0.15 || cok > c.refuj / 2 + 0.15) sorun.push(`${c.ad}: kollar refüjden ayrık ya da üstünde`);
  // 2) keskin kırık (araç zıplar)
  for (const y of kol) for (let i = 4; i < y.p.length; i += 2) { const a = Math.atan2(y.p[i - 1] - y.p[i - 3], y.p[i - 2] - y.p[i - 4]), b = Math.atan2(y.p[i + 1] - y.p[i - 1], y.p[i] - y.p[i - 2]), f = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) * 57.3; if (f > 45) sorun.push(`${c.ad}: ${f.toFixed(0)}° kırık ${y.p[i - 2]},${y.p[i - 1]}`); }
}
// 3) sokak bağlantıları: kolun üstünde biten her sokak ucu kolun bir köşesinde; ağın parça sayısı artmamış, en büyük parça küçülmemiş
const kose = new Set(); for (const y of sehir.yollar) if (y.ty) for (let i = 0; i < y.p.length; i += 2) kose.add(y.p[i] + ',' + y.p[i + 1]);
let bagli = 0; const kollar = sehir.yollar.filter((y) => y.ty);
for (const y of sehir.yollar) if (!y.ty && y.s !== 'yaya') for (const j of [0, y.p.length - 2]) {
  if (kose.has(y.p[j] + ',' + y.p[j + 1])) { bagli++; continue; }
  for (const k of kollar) if (mes(k.p, y.p[j], y.p[j + 1]) < 5) { sorun.push(`kola bağlanmayan sokak ucu: ${y.ad || y.s} ${y.p[j]},${y.p[j + 1]}`); break; }
}
const parcalar = (yollar) => { const u = new Map(), bul = (k) => { while (u.get(k) !== k) { u.set(k, u.get(u.get(k))); k = u.get(k); } return k; }; for (const y of yollar) { let o = null; for (let i = 0; i < y.p.length; i += 2) { const k = y.p[i] + ',' + y.p[i + 1]; if (!u.has(k)) u.set(k, k); if (o) u.set(bul(o), bul(k)); o = k; } } const say = new Map(); for (const k of u.keys()) { const r = bul(k); say.set(r, (say.get(r) ?? 0) + 1); } return [...say.values()].sort((a, b) => b - a); };
const Po = parcalar(eski), Ps = parcalar(sehir.yollar);
console.log(`kola bağlı sokak ucu ${bagli} · yol ağı: ${Po.length} parça → ${Ps.length}, en büyüğü ${Po[0]} → ${Ps[0]} köşe`);
if (Ps.length > Po.length || Ps[0] < Po[0] * 0.98) sorun.push('yol ağı koptu');
// 3b) haritada başka sokağa bağlı olan her sokak ucu düzeltmeden sonra da bağlı mı (sıra korunur: düzeltme sokağı yerinde değiştirir, yenileri sona ekler)
{ const tara = (yollar) => { const m = new Map(); yollar.forEach((y, n) => { for (let i = 0; i < y.p.length; i += 2) { const k = y.p[i].toFixed(1) + ',' + y.p[i + 1].toFixed(1); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(n); } }); return m; };
  const E = tara(eski), Y = tara(sehir.yollar), uc = (y, j) => y.p[j].toFixed(1) + ',' + y.p[j + 1].toFixed(1); let bak = 0, kopuk = 0;
  const hiza = sehir.yollar.slice(); for (const i of sehir.kaldirilanYol ?? []) hiza.splice(i, 0, null); // kaldırılan yol eski sırada boş kalır
  const yeniNo = new Map(sehir.yollar.map((y, i) => [y, i]));
  eski.forEach((y, m) => { const q = hiza[m], n = yeniNo.get(q); if (!q) return; for (const son of [0, 1]) { if ([...E.get(uc(y, son ? y.p.length - 2 : 0))].filter((t) => hiza[t]).length < 2) continue; bak++;
    // ucu ayrı genişlikte yola bölünmüş olabilir: o zaman kalan parçanın ucu yeni yola bağlıdır
    const k = uc(q, son ? q.p.length - 2 : 0), [x, z] = k.split(',').map(Number), komsu = [-0.1, 0, 0.1].some((a) => [-0.1, 0, 0.1].some((b) => { const g = Y.get((x + a).toFixed(1) + ',' + (z + b).toFixed(1)); return g && [...g].some((t) => t !== n); }));
    if (!komsu) { kopuk++; sorun.push(`bağı kopan sokak ucu: ${y.ad || y.s} #${m} ${k}`); } } });
  console.log(`haritada bağlı sokak ucu ${bak}, kopan ${kopuk}`); }
// 4) trafik ağı: caddedeki her düğümden 400 adım; hep ileri gidecek yol var mı, caddeye geri dönülebiliyor mu
const ag = new YolAgi(sehir.yollar), kd = ag.dugum.map(([x, z], i) => (kose.has(x + ',' + z) ? i : -1)).filter((i) => i >= 0);
const ulas = (bas) => { const g = new Set([bas]), k = [bas]; while (k.length) for (const [v] of ag.komsu[k.pop()]) if (!g.has(v)) { g.add(v); k.push(v); } return g; };
let cikmaz = 0, donemez = 0; const ilk = kd[0]; for (const i of kd) { const g = ulas(i); if (g.size < 200) cikmaz++; if (!g.has(ilk)) donemez++; }
console.log(`trafik ağı: caddede ${kd.length} düğüm, tek yönlü kenar ${ag.tek.size}, çıkmaz ${cikmaz}, geri dönemeyen ${donemez}`);
if (cikmaz || donemez) sorun.push('trafik ağında çıkmaz düğüm');
// 5) yol tarifi: caddenin iki ucu arasında gidiş ve dönüş; ters kol oranı
globalThis.fetch ??= () => Promise.reject(); const agi = yolAgiKur({}, { sehir });
for (const c of sehir.caddeler ?? []) {
  const E = c.eksen, n = E.length, B = [E[4], E[5]], D = [E[n - 6], E[n - 5]];
  for (const [ad, a, b, yon] of [['doğuya', B, D, 'dogu'], ['batıya', D, B, 'bati']]) {
    const r = agi.rota(...a, ...b); if (!r) { sorun.push(`${c.ad} ${ad}: yol bulunamadı`); continue; }
    let ters = 0, top = 0; const N = r.noktalar;
    for (let i = 2; i < N.length - 1; i++) { const L = Math.hypot(N[i][0] - N[i - 1][0], N[i][1] - N[i - 1][1]), x = (N[i][0] + N[i - 1][0]) / 2, z = (N[i][1] + N[i - 1][1]) / 2; const y = kollar.find((q) => mes(q.p, x, z) < 0.3); if (!y) continue; top += L; if ((y.p[y.p.length - 2] > y.p[0]) !== (N[i][0] > N[i - 1][0])) ters += L; }
    console.log(`yol tarifi ${ad}: ${r.uzunluk.toFixed(0)} m, caddede ${top.toFixed(0)} m, ters yönde ${ters.toFixed(0)} m`);
    if (ters > 70) sorun.push(`${c.ad} ${ad}: yol tarifi ${ters.toFixed(0)} m ters yönde`);
  }
}
// 6) kolun ve kaldırımın üstünde bina
let yolda = 0, kaldirimda = 0;
for (const b of sehir.binalar) for (const y of sehir.yollar) if (y.ty) { let d = Infinity; for (let i = 0; i < b.p.length; i += 2) d = Math.min(d, mes(y.p, b.p[i], b.p[i + 1]) - y.g / 2); if (d < -0.2) { yolda++; if (yolda < 9) console.log('  yolda', b.id, b.mahalle ?? '', b.p.slice(0, 2).map(Math.round).join(','), d.toFixed(1)); } else if (d < 1) kaldirimda++; }
console.log(`binadan yola giren ${yolda}, kaldırıma 1 m'den çok giren ${kaldirimda}`);
if (yolda) sorun.push(`${yolda} bina yolda`);
// 7) tabelalar: önü boş, arkası bina; caddenin iki yanında da var
{ const THREE = await import('../ornek/lib/three.module.js'), { varsayilanTanim } = await import('../ornek/bina.js'), { binaDizini } = await import('../ornek/sahne.js'), { caddeTabelalari } = await import('../ornek/cadde-tabela.js');
  const dizin = binaDizini(sehir.binalar), tanim = sehir.binalar.filter((b) => b.mahalle).map((b) => Object.assign(varsayilanTanim(b), b.ek)), T = caddeTabelalari(tanim, { y: () => 0 }, () => new THREE.MeshBasicMaterial(), { kapali: (x, z) => dizin.icinde(x, z) });
  const kapali = T?.liste.filter((q) => dizin.icinde(q.x + q.nx * 0.5, q.z + q.nz * 0.5)) ?? [], bosta = T?.liste.filter((q) => !dizin.icinde(q.x - q.nx * 0.4, q.z - q.nz * 0.4)) ?? [];
  console.log(`tabela ${T?.sayi ?? 0}, önü kapalı ${kapali.length}, arkası boş ${bosta.length}, üçgen ${(T?.ag.geometry.index.count ?? 0) / 3}`);
  if (!T || T.sayi < 100) sorun.push('tabela az'); if (bosta.length) sorun.push('duvarsız tabela'); if (kapali.length > T?.sayi * 0.05) sorun.push('önü kapalı tabela çok'); }
console.log(sorun.length ? 'SORUN:\n  ' + sorun.join('\n  ') : 'sorun yok'); process.exit(sorun.length ? 1 : 0);
