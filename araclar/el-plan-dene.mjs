// Sürücünün el planı (ornek/surucu-eller.js), tarayıcısız: eller simidin dışında sıçramaz, tur atar, yerine döner, çakışmaz.
import { elPlaniKur } from '../ornek/surucu-eller.js';
let hata = 0; const D = 180 / Math.PI, bak = (ad, iyi, n) => { if (!iyi) hata++; console.log(`${iyi ? 'tamam' : 'HATA '} ${ad.padEnd(46)} ${n}`); };
const kos = (hedefler, fps = 60, hizMax = 12.5) => { // hedefler: [süre, açı°]
  const p = elPlaniKur(); let f = 0, t = 0, enHiz = 0, enYakin = 9, tur = 0, son = null, o = null, avucEn = 0; const dt = 1 / fps;
  for (const [sure, h] of hedefler) for (let q = 0; q < sure; q += dt) {
    f += Math.max(-hizMax * dt, Math.min(hizMax * dt, h / D - f)); o = p.guncelle(dt, f); t += dt;
    const g = [o.sol, o.sag].map((e) => ({ a: e.aci, w: e.birak, v: e.avuc }));
    if (son) for (let i = 0; i < 2; i++) { let d = g[i].a - son[i].a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; if (g[i].w < 0.5) enHiz = Math.max(enHiz, Math.abs(d) / dt); }
    if (g[0].w < 0.15 && g[1].w < 0.15) { let d = Math.PI + g[0].a - g[1].a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; enYakin = Math.min(enYakin, Math.abs(d)); }
    tur = Math.max(tur, Math.abs(o.sol.aci), Math.abs(o.sag.aci)); avucEn = Math.max(avucEn, o.sol.avuc, o.sag.avuc); son = g;
  }
  return { p, o, enHiz, enYakin, tur, avucEn, f };
};
for (const fps of [20, 60, 144]) {
  let r = kos([[1, 40], [1, -40], [1, 0]], fps); bak(`${fps} kare: küçük dönüşte iki el kavramış`, r.avucEn === 0 && r.o.sol.birak === 0, `avuç ${r.avucEn}`);
  r = kos([[1.5, 540]], fps); bak(`${fps} kare: tam sola, sağ avuç tur atar`, r.p.ceviren === 'sag' && r.tur > 9 && r.o.sol.birak === 1 && r.o.sag.avuc === 1, `sağ el ${(r.o.sag.aci * D).toFixed(0)}°`);
  r = kos([[1.5, 540], [1.6, 0]], fps); bak(`${fps} kare: toplayınca iki el yerinde`, !r.p.ceviren && Math.abs(r.o.sag.aci) < 0.03 && Math.abs(r.o.sol.aci) < 0.03 && r.o.sol.birak === 0 && r.o.sag.avuc === 0, `sol ${(r.o.sol.aci * D).toFixed(1)}° sağ ${(r.o.sag.aci * D).toFixed(1)}°`);
  bak(`${fps} kare: el simitten hızlı gitmez`, r.enHiz < 22, `en çok ${(r.enHiz * D).toFixed(0)}°/sn (simit 716)`); bak(`${fps} kare: iki el üst üste binmez`, r.enYakin > 0.9, `en yakın ${(r.enYakin * D).toFixed(0)}°`);
  r = kos([[1.2, 540], [2, -540]], fps); bak(`${fps} kare: soldan sağa, eller yer değiştirir`, r.p.ceviren === 'sol' && r.o.sag.birak === 1 && r.enHiz < 26, `en çok ${(r.enHiz * D).toFixed(0)}°/sn`);
  r = kos([[0.5, 200], [0.15, 120], [0.3, 300], [0.1, 250], [0.5, 400], [1.5, 0]], fps); bak(`${fps} kare: kararsız dönüşte sıçrama yok`, r.enHiz < 26 && Math.abs(r.o.sag.aci) < 0.03, `en çok ${(r.enHiz * D).toFixed(0)}°/sn`);
}
console.log(hata ? `${hata} HATA` : 'hepsi tamam'); process.exit(hata ? 1 : 0);
