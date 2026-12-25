// Uç uca eklenen aynı cins köy yollarını tek yol yapar: iki ayrı şeridin birleştiği dönüşte asfalt kama gibi açılıyordu (Ceylanlı girişi (−2806,−3055) ve 26 yer daha); tek yolda köşeyi oyun yumuşatır.
//   node araclar/hamur-yol-birlestir.mjs     ornek/veri/hamur/koyler.json'daki yollar; hamur-koy-uygula.mjs ilce-koy'dan hemen sonra çağırır. İkinci kez koşunca değiştirmez. Kavşak (üçüncü yolun da değdiği nokta) ve cinsi, adı, yönü ayrı yollar birleşmez.
import fs from 'node:fs'; import path from 'node:path';
const F = path.join(import.meta.dirname, '../ornek/veri/hamur/koyler.json'), D = JSON.parse(fs.readFileSync(F, 'utf8')), no = (p) => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10), cins = (r) => JSON.stringify([r.tur, r.yuzey, r.ad ?? null, r.ty ?? 0, Object.keys(r).filter((k) => !['tur', 'yuzey', 'ad', 'ty', 'n'].includes(k)).map((k) => [k, r[k]])]);
// bölünmüş yolun iki şeridini birbirine bağlayan kısa geçit (60 m'den kısa, iki ayrı asfalt ana yola değen): haritada kaplaması yazmadığı için stabilize sayılıyor, asfaltın üstüne toprak şerit çiziliyordu
const anaNokta = new Map(); D.yollar.forEach((r) => { if (r.tur === 'ana' && r.yuzey === 'asfalt') for (const p of r.n) (anaNokta.get(no(p)) ?? anaNokta.set(no(p), new Set()).get(no(p))).add(r); }); let gecit = 0;
for (const r of D.yollar) if (r.yuzey === 'stabilize' && r.n.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - r.n[i - 1][0], p[1] - r.n[i - 1][1]) : 0), 0) < 60) { const S = new Set(r.n.flatMap((p) => [...(anaNokta.get(no(p)) ?? [])])); if (S.size > 1) { r.yuzey = 'asfalt'; gecit++; } }
const say = new Map(), uc = new Map(), ekle = (r) => { for (const p of [r.n[0], r.n.at(-1)]) (uc.get(no(p)) ?? uc.set(no(p), new Set()).get(no(p))).add(r); }, sil = (r) => { for (const p of [r.n[0], r.n.at(-1)]) uc.get(no(p))?.delete(r); };
for (const r of D.yollar) { for (const p of r.n) say.set(no(p), (say.get(no(p)) ?? 0) + 1); ekle(r); } const once = D.yollar.length, kalk = new Set();
const boy = (n) => n.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - n[i - 1][0], p[1] - n[i - 1][1]) : 0), 0), b0 = D.yollar.reduce((t, r) => t + boy(r.n), 0);
for (const k of [...uc.keys()]) { const L = [...uc.get(k)]; if (L.length !== 2 || say.get(k) !== 2) continue; let [a, b] = L; if (cins(a) !== cins(b)) continue;
  if (no(a.n.at(-1)) !== k) [a, b] = [b, a]; const as = no(a.n.at(-1)) === k, bb = no(b.n[0]) === k; if (!(as && bb) && a.ty) continue; // tek yön: yalnız biri biterken öbürü başlıyorsa
  if (no(a.n[0]) === no(b.n[0]) && no(a.n.at(-1)) === no(b.n.at(-1))) continue; const An = as ? a.n : [...a.n].reverse(), Bn = bb ? b.n : [...b.n].reverse(); if (no(An[0]) === no(Bn.at(-1))) continue; // halka kapanmasın
  sil(a); sil(b); a.n = [...An, ...Bn.slice(1)]; kalk.add(b); ekle(a); }
D.yollar = D.yollar.filter((r) => !kalk.has(r)); const b1 = D.yollar.reduce((t, r) => t + boy(r.n), 0); if (Math.abs(b1 - b0) > 1) throw new Error(`yol boyu değişti: ${b0} → ${b1}`);
if (kalk.size || gecit) { fs.writeFileSync(F + '.gecici', JSON.stringify(D)); fs.renameSync(F + '.gecici', F); } console.log(`asfalt olan geçit ${gecit}, uç uca yol ${once} → ${D.yollar.length}, toplam ${(b1 / 1000).toFixed(1)} km`);
