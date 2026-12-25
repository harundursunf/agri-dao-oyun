// node araclar/yaya-devral-dene.mjs — yaya altyapısının devralma arayüzü (ornek/yaya-npc.js: ekle, al, birak, dogur, klip, davet, itildi). Tarayıcısız, birkaç saniye.
import { canliArabaCoz } from '../ornek/canli-engel.js';
import { yayaNpcKur } from '../ornek/yaya-npc.js';
let kotu = 0; const kontrol = (ad, iyi, ek = '') => { console.log(iyi ? 'TAMAM' : 'HATA ', ad, ek); if (!iyi) kotu++; };
let tohum = 11; const rasgele = () => { tohum = (tohum * 1664525 + 1013904223) >>> 0; return tohum / 4294967296; };
// 400 m düz cadde, 60 m'de bir ev; duvar: x 20–24, z 10–30
const yollar = [{ p: [-200, 0, 200, 0], g: 8, s: 'ana', cadde: 1, ty: 1 }, { p: [0, -200, 0, 200], g: 6, s: 'yaya' }], zemin = { y: () => 5, engelMi: (x, z) => x > 20 && x < 24 && z > 10 && z < 30 };
const klip = (hiz = 0, tek = false) => ({ n: 20, ks: 10, hiz, tek }); let bas = 0; const kisi = () => { const y = { yuru: klip(1.3), gez: klip(0.9), bekle: klip(), konus: klip(), dinle: klip(), telefon: klip(), dus: klip(0, true) }; for (const a in y) { y[a].bas = bas; bas += 20; } return y; }, veri = { yer: Array.from({ length: 8 }, kisi) };
let sonN = null; const kur = () => { if (sonN) sonN.grup.visible = false; /* eski denemenin yayaları arabayı durdurmasın */ return (sonN = kurN()); }, kurN = () => yayaNpcKur(null, { yollar }, zemin, { carsi: { kutu: [-100, -100, 100, 100] } }, 60, { veri, rasgele }), O = { x: 0, z: 0 }, kos = (N, sn) => { for (let t = 0; t < sn; t += 1 / 30) N.guncelle(1 / 30, O, null, false); };
{
  const N = kur(); kos(N, 1); const gor = () => N.yayalar.filter((w) => !w.gizli); kontrol('yayalar doğdu', gor().length > 10, gor().length);
  let birakildi = 0, son = null; const m = N.ekle({ ad: 'deneme', sur: (w, dt) => { w.x += dt; return 1; }, birak: (w, g) => { birakildi++; son = g; } }), m2 = N.ekle({ ad: 'öbürü', sur: () => 0 });
  const w = gor().find((q) => q.tur === 'yuru'), x0 = w.x + w.kx; kontrol('al', N.al(w, m) && w.sahip === m && w.tur === 'ozel'); kos(N, 1); kontrol('yeri mod sürüyor', Math.abs(w.x - x0 - 1) < 0.1, (w.x - x0).toFixed(2)); kontrol('yüzeye oturuyor', Math.abs(w.y - 5) < 0.05);
  kontrol('başkasındayken alınmaz', !N.al(w, m2) && w.sahip === m); kontrol('zorla alınır, eski sahibe haber gider', N.al(w, m2, true) && w.sahip === m2 && birakildi === 1 && son === false);
  N.klip(w, 'dus'); kos(N, 1); kontrol('tek klip bitmeden bitti denmez', !w.bitti); kos(N, 2); kontrol('tek klip son karede durur', w.bitti && w.k1 === veri.yer[w.kisi].dus.bas + 19); kontrol('klipVar', N.klipVar('dus') && !N.klipVar('yok'));
  N.birak(w); kontrol('bırakınca kaldırımda yürür', w.tur === 'yuru' && !w.sahip && w.klip !== 'dus'); const a = [w.x, w.z]; kos(N, 4); kontrol('gerçekten yürüyor', w.gizli || Math.hypot(w.x - a[0], w.z - a[1]) > 1);
  const c = gor().find((q) => q.es); if (c) { const e = c.es; N.al(c, m); kontrol('konuşan alınınca karşıdaki serbest', !e.es && !c.es && e.tur === 'bekle'); kos(N, 1); N.birak(c); } else kontrol('konuşan çift bulundu', false);
  const d = N.dogur(m, 6, 6, 0); kontrol('doğar', !!d && d.sahip === m && !d.gizli); kontrol('duvarda doğmaz', N.dogur(m, 22, 20) === null); kontrol('birinin üstünde doğmaz', N.dogur(m, d.x, d.z) === null);
  O.x = 5000; birakildi = 0; kos(N, 1); kontrol('uzaklaşınca saklanır, sahibe "gizlendi" gider', d.gizli && !d.sahip && birakildi > 0 && son === true); O.x = 0; kos(N, 1); kontrol('geri gelince yeniden dolar, sahipli kalıntı yok', gor().length > 10 && !gor().some((q) => q.sahip));
}
{
  const N = kur(); kos(N, 1); const w = N.yayalar.find((q) => !q.gizli), eski = console.error; let yazdi = 0; console.error = () => yazdi++; const b = N.ekle({ ad: 'bozuk', sur: () => { throw new Error('x'); } }); N.al(w, b); kos(N, 1); console.error = eski;
  kontrol('bozuk mod oyunu durdurmaz, bir kez yazar, yayayı bırakır', yazdi === 1 && w.sahip !== b, yazdi);
}
{ // davet: uzaktaki yürüyen, yola inmeden o noktaya gelir; araba itince sahibine "itildi" gider
  const N = kur(); kos(N, 3); let geldi = 0, denenen = 0, indi = 0, uzunluk = 0; for (const x of [-60, -45, -30, -12, 12, 34, 60]) { const z = 4.95; /* caddenin tek kaldırım hattı */ const cagir = () => N.davet(x, z, 60, (w) => !w.sahip && Math.hypot(w.x - x, w.z - z) > 12); let v = cagir(); if (!v) { kos(N, 5); v = cagir(); } /* durak ağı ilk soruda ölçülmeye başlar */ if (!v) continue; denenen++; uzunluk = Math.max(uzunluk, v[1]); const [w, yol] = v; for (let t = 0; t < yol / 0.8 + 10 && !w.gizli; t += 1 / 30) { N.guncelle(1 / 30, O, null, false); if (Math.abs(w.z) < 3.6 && Math.abs(w.x) > 4) indi++; if (Math.hypot(w.x - x, w.z - z) < 3) { geldi++; break; } } }
  kontrol('davet edilen geliyor', denenen >= 4 && geldi >= denenen - 1, `${geldi}/${denenen}, en uzun yol ${uzunluk.toFixed(0)} m`); kontrol('gelirken araç yoluna inmiyor', indi === 0, indi); kontrol('uygun kimse yoksa null', N.davet(0, 4.95, 60, () => false) === null);
  let itilen = null; const m = N.ekle({ ad: 'deneme', sur: () => 0, itildi: (w) => { itilen = w; } }), w = N.yayalar.find((q) => !q.gizli && !q.sahip && q.gor > 0.5 && q.tur === 'yuru' && !(q.x > 17 && q.x < 27)); N.al(w, m); canliArabaCoz({ x: w.x + w.kx - 3, z: w.z + w.kz + 0.2, yon: Math.PI / 2, hiz: 6, yanalHiz: 0 }, 1 / 30); kontrol('araba itince sahibine haber gidiyor', itilen === w);
}
console.log(kotu ? `${kotu} HATA` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
