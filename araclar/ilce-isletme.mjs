// Haritadaki gerçek işletme adları oyuna yazılmaz: dükkân, banka, eczane, akaryakıt, otel, kafe adı genel ada çevrilir ("Market (Cumhuriyet Cd.)").
// Kamu yerleri (otogar, okul, cami, hastane, öğretmenevi, belediye …) kendi adıyla kalır. ilce-hazirla.mjs kullanır; elde duran veriye: node araclar/ilce-isletme.mjs <ilçe>
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const GENEL = { 'hizmet:fuel': 'Benzinlik', 'hizmet:pharmacy': 'Eczane', 'hizmet:taxi': 'Taksi Durağı', 'hizmet:cafe': 'Kafe', 'hizmet:restaurant': 'Lokanta', 'hizmet:fast_food': 'Lokanta', 'hizmet:bank': 'Banka', 'hizmet:atm': 'Banka', 'hizmet:parking': 'Otopark',
  'turizm:hotel': 'Otel', 'turizm:guest_house': 'Otel', 'dukkan:supermarket': 'Market', 'dukkan:convenience': 'Market', 'dukkan:department_store': 'Mağaza', 'dukkan:bakery': 'Fırın', 'dukkan:confectionery': 'Pastane', 'dukkan:jewelry': 'Kuyumcu', 'dukkan:clothes': 'Giyim Mağazası', 'dukkan:tyres': 'Lastikçi', 'dukkan:hardware': 'Hırdavatçı' };
const KAMU = /öğretmenevi|polis ?evi|belediye|yemekhane/i, KISA = [[/ Caddesi$/, ' Cd.'], [/ Sokağı?$/, ' Sk.'], [/ Bulvarı$/, ' Blv.']];
export function isletmeAdlari(yerler, yollar) {
  let n = 0; const adli = yollar.filter((r) => r.ad);
  for (const y of yerler) {
    const g = GENEL[y.tur] ?? (y.tur?.startsWith('dukkan:') ? 'Dükkân' : null); if (!g || !y.ad || KAMU.test(y.ad)) continue;
    let en = 90, ad = ''; for (const r of adli) for (let i = 0; i + 3 < r.p.length; i += 2) { const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2] - ax, bz = r.p[i + 3] - az, t = Math.max(0, Math.min(1, ((y.x - ax) * bx + (y.z - az) * bz) / (bx * bx + bz * bz || 1))), d = Math.hypot(y.x - ax - bx * t, y.z - az - bz * t); if (d < en) { en = d; ad = r.ad; } }
    for (const [a, b] of KISA) ad = ad.replace(a, b); y.ad = ad ? `${g} (${ad})` : g; n++;
  }
  return n;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const K = path.join(import.meta.dirname, '../ornek/veri', process.argv[2] ?? '?'), f = path.join(K, 'yerler.json'); if (!process.argv[2] || !fs.existsSync(f)) { console.error('kullanım: node araclar/ilce-isletme.mjs <ilçe>'); process.exit(1); }
  const y = JSON.parse(fs.readFileSync(f, 'utf8')), n = isletmeAdlari(y, JSON.parse(fs.readFileSync(path.join(K, 'sehir.json'), 'utf8')).yollar); fs.writeFileSync(f, JSON.stringify(y)); console.log(`${n} işletme adı genel ada çevrildi`);
}
