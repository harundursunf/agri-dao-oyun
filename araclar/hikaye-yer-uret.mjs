// Önsözün yerlerini gerçek veriden hesaplar (ornek/hikaye-onsoz.js içindeki YER tablosunun satırı): node araclar/hikaye-yer-uret.mjs hamur
// Harita verisi değişip denetim yer hatası verirse yeniden koşulur; çıktı satırı tabloya elle yazılır.
import { hikayeVeriKur } from './hikaye-veri.mjs';
import { kenarBul, yayaBasla, yuruAcik, bakisKapali } from '../ornek/hikaye-yer.js'; import { engelKur } from './hikaye-engel.mjs';
const SEC = { // [ad, x, z] iniş (ilce.js'teki adlı duraklar) · köy adı
  dogubayazit: [['Taksi durağı', -3916.4, -2787.7], 'Yanoba'], merkez: [['Çarşı Durağı', 84, 101], 'Yoncalı'], diyadin: [['Göl Mahallesi Durağı', -412, -700], 'Boyalan'],
  taslicay: [['Stat Durağı', -303, -467], 'Geçitveren'], eleskirt: [['Hastane Durağı', 444, 61], 'Süzgeçli'], hamur: [['Hamur Kümbeti', 390, -82], 'Sarıbuğday'],
  tutak: [['Köprü Başı Durağı', 119, 302], 'Aşağı Külecik'], patnos: [['Taksi durağı', -350.1, -233.7], 'Gökoğlu'],
};
const V = await hikayeVeriKur(process.argv[2]), Z = await engelKur(V), [[inAd, ix, iz], koyAd] = SEC[V.ilce], B = V.baslangic;
const D = { yolda: (x, z) => V.arabaYol.mesafe(x, z) < 0.25, dolu: (x, z) => V.bina.icinde(x, z) || V.koyD.icinde(x, z) || V.su(x, z) || Z.engelMi(x, z), ince: Z.inceYakin, yuk: V.yuk };
const genis = (q, r = 0.9) => Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).every((a) => [0.4, 0.65, r].every((u) => !D.dolu(q.x + Math.sin(a) * u, q.z + Math.cos(a) * u)) && Math.abs(V.yuk(q.x + Math.sin(a) * 0.5, q.z + Math.cos(a) * 0.5) - V.yuk(q.x, q.z)) < 0.25), // duvara, direğe yapışık, basamağın kıyısında durmasın
  arabaya = (q) => { const L = Math.hypot(q.x - B.x, q.z - B.z) || 1; return yuruAcik({ dolu: D.dolu }, q, { x: B.x + ((q.x - B.x) / L) * 1.2, z: B.z + ((q.z - B.z) / L) * 1.2 }); }; // kişiyle araba arasında duvar yok
// U: yol uzunluğu; yol ağı çıkmaz uçları 30 m içindeki yola bağlar, bu kısayol binanın içinden ya da yolsuz yerden geçiyorsa yol yok sayılır
const saglam = (N) => { for (let i = 1; i < N.length - 1; i++) { const L = Math.hypot(N[i][0] - N[i - 1][0], N[i][1] - N[i - 1][1]); for (let s = 0; s < L; s += 1.5) { const x = N[i - 1][0] + ((N[i][0] - N[i - 1][0]) * s) / L, z = N[i - 1][1] + ((N[i][1] - N[i - 1][1]) * s) / L; if (V.bina.icinde(x, z) || (i > 1 && V.arabaYol.mesafe(x, z) > 4)) return false; } } return true; };
const U = (a, b) => { const r = V.yolAgi.rota(a.x, a.z, b.x, b.z); return r && saglam(r.noktalar) ? r.uzunluk : 1e9; }, Y = (p, r = 300) => V.yolAgi.enYakinYol(p.x, p.z, r), y1 = (v) => Math.round(v * 10) / 10, N = (q) => ({ x: y1(q.x), z: y1(q.z), ...(q.yon === undefined ? {} : { yon: Math.round(q.yon * 100) / 100 }) });
const fx = Math.sin(B.yon), fz = Math.cos(B.yon), sag = { x: B.x - fz * 3, z: B.z + fx * 3 };
const arabaDis = { ...D, dolu: (x, z) => { const dx = x - B.x, dz = z - B.z; return (Math.abs(dx * fx + dz * fz) < 2.9 && Math.abs(dx * fz - dz * fx) < 1.75) || D.dolu(x, z); } };
let kisi = kenarBul(arabaDis, { x: B.x + fx * 1.2, z: B.z + fz * 1.2 }, { yakin: sag, enAz: 2.4 }), oyuncu = yayaBasla(D, kisi, B);
if (!oyuncu || !genis(kisi) || !arabaya(kisi) || !yuruAcik(D, oyuncu, kisi) || D.yolda(oyuncu.x, oyuncu.z) || bakisKapali(D, oyuncu, kisi) > 0.15) { // oyuncu yolda kalıyor, önünde direk, duvar ya da basamak var: kişi arabanın çevresinde başka yere alınır
  let enP = 1e9; for (let a = -8; a <= 8; a += 0.5) for (let b = -8; b <= 8; b += 0.5) { const q = { x: B.x + a, z: B.z + b, yon: Math.atan2(-a, -b) }, d = Math.hypot(a, b); if (d < 2.6 || d > 8 || !genis(q) || !arabaya(q) || D.yolda(q.x, q.z) || [[0, 0], [0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]].some(([u, w]) => arabaDis.dolu(q.x + u, q.z + w))) continue; const p = yayaBasla(D, q, B); if (!p || D.yolda(p.x, p.z) || !yuruAcik(D, p, q)) continue; const puan = bakisKapali(D, p, q) * 10 + Math.abs(d - 4.2) * 0.5; if (puan < enP) { enP = puan; kisi = q; oyuncu = p; } }
}
if (process.argv[3] === 'baslangic') { console.log(`  ${V.ilce}: ${JSON.stringify({ kisi: N(kisi), oyuncu: oyuncu && N(oyuncu) })}`, 'arabaya', Math.hypot(kisi.x - B.x, kisi.z - B.z).toFixed(1), 'yolda', D.yolda(oyuncu.x, oyuncu.z), 'düz yürür', yuruAcik(D, oyuncu, kisi), 'bakış', bakisKapali(D, oyuncu, kisi).toFixed(2)); process.exit(0); } // yalnız açılış yerleri
const inis = Y({ x: ix, z: iz }), inisKisi = kenarBul(D, inis, { yakin: { x: ix, z: iz } });
// yolda kalan araba: inişten 500–1200 m ötede, geniş yolun kenarında, binadan uzak, yanında kişi duracak yer var
let en = null; const GEVSEK = V.ilce === 'taslicay'; const E = V.yerler.filter((q) => /pharmacy/.test(q.tur)).map((q) => Y(q)).filter((q) => q && q.d < 40);
for (const y of V.yolAgi.yollar) { if (!y.kasaba || y.tur === 'servis' || y.yuzey !== 'asfalt' || (y.g ?? 0) < (GEVSEK ? 5 : 6)) continue;
  for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az); if (L < (GEVSEK ? 12 : 24)) continue; const m = { x: (ax + bx) / 2, z: (az + bz) / 2 }, k = Math.hypot(m.x - inis.x, m.z - inis.z); if (k < 220 || k > 1150) continue;
    const tx = (bx - ax) / L, tz = (bz - az) / L; for (const s of [1, -1]) { const nx = -tz * s, nz = tx * s, of = y.g / 2 + 1.15, px = m.x + nx * of, pz = m.z + nz * of, yon = Math.atan2(tx * s, tz * s);
      const kose = [-2.6, -1.3, 0, 1.3, 2.6].flatMap((u) => [-1.3, 0, 1.3].map((w) => [px + tx * u + nx * w, pz + tz * u + nz * w])); if (kose.some(([a, b]) => D.dolu(a, b)) || V.arabaYol.mesafe(px, pz) < 0.2 || [-2.4, 0, 2.4].some((u) => V.arabaYol.mesafe(px + tx * u + nx * 0.6, pz + tz * u + nz * 0.6) < 0.4)) continue;
      const u = U(inis, m); if (u < (GEVSEK ? 350 : 500) || u > (GEVSEK ? 1500 : 1200)) continue; const e = Math.min(...E.map((q) => U(m, q))); const puan = Math.abs(u - 750) / 100 + Math.min(20, e / 200) + (y.g < 8 ? 2 : 0) + (e < 150 ? 4 : 0) + (e > 5000 ? 30 : 0); if (!en || puan < en.puan) en = { puan, m, araba: { x: px, z: pz, yon }, u, n: [nx, nz], t: [tx, tz] }; } } }
const kal = en && kenarBul(D, { x: en.araba.x + en.t[0] * 3.4, z: en.araba.z + en.t[1] * 3.4 }, { yakin: { x: en.araba.x + en.t[0] * 3.6 + en.n[0], z: en.araba.z + en.t[1] * 3.6 + en.n[1] }, enAz: 0.5 });
const ec = E.sort((a, b) => U(en.m, a) - U(en.m, b)).find((q) => U(en.m, q) > 120 && Math.hypot(q.x - en.m.x, q.z - en.m.z) > 100) ?? E[0], K = V.koyler.find((k) => k.ad === koyAd), koy = Y({ x: K.x, z: K.z }), koyKisi = kenarBul(D, koy, { yakin: { x: K.x, z: K.z } });
console.log(`  ${V.ilce}: ${JSON.stringify({ kisi: N(kisi), oyuncu: oyuncu && N(oyuncu), inis: { ...N(inis), ad: inAd }, inisKisi: N(inisKisi), kalan: N(en.m), araba: N(en.araba), kalanKisi: N(kal), eczane: N(ec), koy: { ...N(koy), ad: koyAd }, koyKisi: N(koyKisi) }).replaceAll('"', "'").replace(/'(\w+)':/g, '$1: ').replaceAll(',', ', ').replaceAll("', ad", "', ad")},`);
console.error(`${V.ilce}: iniş ${U(B, inis) | 0} m · kalan ${en.u | 0} m · eczane ${U(en.m, ec) | 0} m · köy ${U(ec, koy) | 0} m`);
