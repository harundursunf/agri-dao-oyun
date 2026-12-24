// Köy verisinin (koyler.json) son adımı: Diyadin modüllerinin çizdiği yerdeki kaba evleri ve yeraltına giren nehir şeridini çıkarır. koyler.js dosyayı kendisi okuduğu için iş oyunda değil burada yapılır.
//   node --import ./araclar/ilce-uc.mjs araclar/diyadin-koyveri.mjs     (ilce-koy.mjs + diyadin-arazi.mjs'ten sonra; ikinci koşu zararsız)
import fs from 'node:fs'; import path from 'node:path';
import { tasKopruDere } from '../ornek/diyadin-kopru.js'; import { kaplicaKoyEv } from '../ornek/diyadin-kaplica.js';
const F = path.join(import.meta.dirname, '../ornek/veri/diyadin/koyler.json'), D = JSON.parse(fs.readFileSync(F, 'utf8')); let once = 0, sonra = 0; const d0 = D.dereler.length;
for (const k of D.koyler) { once += k.binalar.length; k.binalar = kaplicaKoyEv(k.binalar); sonra += k.binalar.length; }
D.dereler = tasKopruDere(D.dereler); fs.writeFileSync(F + '.gecici', JSON.stringify(D)); fs.renameSync(F + '.gecici', F);
console.log(`ev ${once} → ${sonra} · dere ${d0} → ${D.dereler.length}`);
