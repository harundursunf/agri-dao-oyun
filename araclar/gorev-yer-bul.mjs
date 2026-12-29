// Görev yazarken yer seçmek için: verilen noktaların arabayla durulacak yol noktasını, kişinin duracağı boş kenarı ve aralarındaki yolu yazar (tarayıcısız, ilçe başına ~2 sn).
//   node araclar/gorev-yer-bul.mjs hamur kumbet=390,-81 okul=-448,890 "koy=Kamışlı"      ad=x,z ya da ad=Köy adı (köyün girişindeki yol)
//   yaya: ad=x,z! → nokta yola çekilmez, yalnız denetlenir (yürüyerek gidilen yer, topla noktası)
// Çıktı: ad · araç { x, z } · kişi { x, z, yon } · önceki yerden yol (m) · uyarı (bina, su, yola uzak, araca kapalı)
import { hikayeVeriKur } from './hikaye-veri.mjs'; import { kenarBul } from '../ornek/hikaye-yer.js';
const [ilce, ...L] = process.argv.slice(2), V = await hikayeVeriKur(ilce), r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const D = { yolda: (x, z) => V.arabaYol.mesafe(x, z) < 0.25, dolu: (x, z) => V.bina.icinde(x, z) || V.koyD.icinde(x, z) || V.su(x, z) };
const metre = (a, b) => { const N = V.yolAgi.rota(a.x, a.z, b.x, b.z)?.noktalar; return N ? N.reduce((t, n, i) => (i ? t + Math.hypot(n[0] - N[i - 1][0], n[1] - N[i - 1][1]) : 0), 0) : null; };
let once = V.baslangic; console.log(`${ilce}: başlangıç ${r1(once.x)}, ${r1(once.z)}`);
for (const s of L) {
  const [ad, yer] = s.split('='), yaya = yer.endsWith('!'), t = yer.replace('!', '').split(',').map(Number); let q;
  if (Number.isFinite(t[0]) && t.length === 2) q = { x: t[0], z: t[1] }; else { const k = V.koyler.find((n) => n.ad?.toLocaleLowerCase('tr') === yer.toLocaleLowerCase('tr')); if (!k) { console.log(`${ad}: köy yok: ${yer}`); continue; } q = { x: k.x, z: k.z }; }
  const u = []; if (yaya) { if (V.bina.icinde(q.x, q.z)) u.push('BİNA İÇİ'); if (V.koyD.icinde(q.x, q.z)) u.push('KÖY EVİ İÇİ'); if (V.su(q.x, q.z)) u.push('SU'); const y = V.arabaYol.mesafe(q.x, q.z), b = V.bina.enYakinKenar?.(q.x, q.z, 6)?.mesafe; console.log(`${ad}: { x: ${r1(q.x)}, z: ${r1(q.z)} } · yola ${Number.isFinite(y) ? r1(y) : '?'} m · duvara ${b === undefined ? '>6' : r1(b)} m${u.length ? ' · ' + u.join(', ') : ''}`); continue; }
  const p = V.yolAgi.enYakinYol(q.x, q.z, 900); if (!p) { console.log(`${ad}: 900 m içinde yol yok`); continue; }
  const k = kenarBul(D, p, { yakin: q }), m = metre(once, p); if (V.yolD.yaya(p.x, p.z)) u.push('ARACA KAPALI'); if (V.bina.icinde(p.x, p.z)) u.push('BİNA İÇİ'); if (Math.hypot(p.x - q.x, p.z - q.z) > 25) u.push(`istenen yerden ${Math.round(Math.hypot(p.x - q.x, p.z - q.z))} m`);
  console.log(`${ad}: araç { x: ${r1(p.x)}, z: ${r1(p.z)} } · kişi ${k ? `{ x: ${r1(k.x)}, z: ${r1(k.z)}, yon: ${r2(k.yon)} }` : 'BOŞ KENAR YOK'} · ${m === null ? 'yol yok' : `${Math.round(m)} m`}${u.length ? ' · ' + u.join(', ') : ''}`); once = p;
}
