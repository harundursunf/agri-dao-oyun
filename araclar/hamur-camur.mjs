// Yokuştaki çamur gölünü kaldırır: su %12'den dik yerde durmaz, araba da orada takılıyordu (Karadoğu, 24 Aralık sürüşü). hamur-koy-uygula zincirinin parçası; yeniden koşmak zararsız.
//   node araclar/hamur-camur.mjs [enÇok=12]
import fs from 'node:fs'; import path from 'node:path'; import { oyunYuzeyi } from './hamur-yuzey.mjs';
const DOSYA = path.join(import.meta.dirname, '../ornek/veri/hamur/koyler.json'), D = JSON.parse(fs.readFileSync(DOSYA, 'utf8')), y = oyunYuzeyi(), EN = +(process.argv[2] ?? 12) / 100, once = D.camurlar.length;
const egim = (x, z, r) => { let m = 0; for (let a = 0; a < 8; a++) { const s = Math.sin((a * Math.PI) / 8) * r, c = Math.cos((a * Math.PI) / 8) * r; m = Math.max(m, Math.abs(y(x + s, z + c) - y(x - s, z - c)) / (2 * r)); } return m; };
D.camurlar = D.camurlar.filter(([x, z, r]) => egim(x, z, r) <= EN); if (D.camurlar.length !== once) fs.writeFileSync(DOSYA, JSON.stringify(D));
console.log(`çamur ${once} → ${D.camurlar.length} (%${EN * 100}'den dik yerdekiler kalktı)`);
