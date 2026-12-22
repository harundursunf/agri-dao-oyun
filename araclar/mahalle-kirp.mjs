// Mahalle parça parça yapılacaksa 3. adımdan hemen sonra: node araclar/mahalle-kirp.mjs <ad>
// mahalle-el/<ad>.mjs içindeki SINIR'ın dışında kalan binaları ms.json'dan, sokakları yollar.json'dan (ic = 0: ölçülmez, yerinde kalır) çıkarır.
// Bina numaraları değişir: SIL ve KAT yazmadan önce bir kez koş. Ham dosyalar ms-ham.json, yollar-ham.json diye saklanır; yeniden koşunca onlardan okunur.
import fs from 'node:fs';
const ad = process.argv[2], K = new URL(`../ciktilar/mahalle/${ad}/`, import.meta.url), { SINIR } = await import(`./mahalle-el/${ad}.mjs`), { icindeMi } = await import('../ornek/mahalle.js');
const ham = (f) => { const h = new URL(f.replace('.json', '-ham.json'), K); if (!fs.existsSync(h)) fs.copyFileSync(new URL(f, K), h); return JSON.parse(fs.readFileSync(h, 'utf8')); }, yaz = (f, v) => fs.writeFileSync(new URL(f, K), JSON.stringify(v));
const m = ham('ms.json'), y = ham('yollar.json'), n = m.binalar.length;
m.binalar = m.binalar.filter(({ p }) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return icindeMi(x / (p.length / 2), z / (p.length / 2), SINIR); });
m.sinir = SINIR; // renkten bina, yeşillik ve duvar da yalnız bu parçada aranır
let ic = 0; for (const q of y.yollar) { if (!q.ic) continue; let k = 0; for (let i = 0; i < q.p.length; i += 2) if (icindeMi(q.p[i], q.p[i + 1], SINIR)) k++; q.ic = k / (q.p.length / 2) >= 0.6 ? q.ic : 0; if (q.ic) ic++; }
yaz('ms.json', m); yaz('yollar.json', y); console.log(`bina ${n} → ${m.binalar.length}, ölçülecek sokak ${ic}`);
