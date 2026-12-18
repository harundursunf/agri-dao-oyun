// TKGM parsel sınırları (gerçek zemin çizgisi): uydu çatılarının eğik çekim kaymasını ölçmek ve yol genişliğini görmek için.
// Kullanım: node araclar/mahalle-parsel.mjs <mahalle> <parça-id> <u,v> [<u,v> …]
//   Parçanın yerel noktalarındaki parselleri TKGM'den (parselsorgu servisi) tek tek, 1,5 sn arayla çeker;
//   ciktilar/mahalle/parsel/<mahalleId>-<ada>-<parsel>.json olarak saklar. mahalle-iz.mjs --parsel bunları camgöbeği çizer.
//   Az sayıda nokta kullan (servis herkese açık, toplu çekme yapma).
import fs from 'node:fs';
import path from 'node:path';
import { KOK, latlon } from './uydu-ortak.mjs';
import { parcaDonusum } from '../ornek/mahalle.js';
const [MAH, PID, ...noktalar] = process.argv.slice(2);
const parca = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle', MAH + '.json'), 'utf8')).parcalar.find((p) => p.id === PID);
if (!parca || !noktalar.length) { console.error('kullanım: node araclar/mahalle-parsel.mjs <mahalle> <parça-id> <u,v> …'); process.exit(1); }
const D = parcaDonusum(parca), KLAS = path.join(KOK, 'ciktilar/mahalle/parsel'); fs.mkdirSync(KLAS, { recursive: true });
for (const n of noktalar) {
  const [u, v] = n.split(',').map(Number), [lat, lon] = latlon(...D.dunya(u, v));
  try {
    const r = await fetch(`https://cbsapi.tkgm.gov.tr/megsiswebapi.v3/api/parsel/${lat.toFixed(6)}/${lon.toFixed(6)}/`, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) });
    const j = await r.json(), p = j.properties ?? {};
    if (!j.geometry) { console.log(`${n}: parsel yok (${r.status})`); continue; }
    fs.writeFileSync(path.join(KLAS, `${p.mahalleId}-${p.adaNo}-${p.parselNo}.json`), JSON.stringify(j));
    console.log(`${n}: ${p.mahalleAd} ${p.adaNo}/${p.parselNo} ${p.nitelik} ${p.alan} m² ${p.zeminKmdurum ?? ''}`);
  } catch (h) { console.log(`${n}: hata ${h.message}`); }
  await new Promise((c) => setTimeout(c, 1500));
}
