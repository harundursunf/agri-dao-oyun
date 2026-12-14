// Overpass sorgusunu sırayla birkaç sunucuda, üstel beklemeyle dener (sunucular sık sık dolu oluyor).
// Kullanım: node araclar/osm-indir.mjs <sorgu.overpassql> <çıktı.json> [--dk 40]
import fs from 'node:fs';

const [sorguYolu, cikti] = process.argv.slice(2);
const dk = Number(process.argv[process.argv.indexOf('--dk') + 1] || 40);
if (!sorguYolu || !cikti) { console.error('kullanım: node araclar/osm-indir.mjs <sorgu> <çıktı> [--dk 40]'); process.exit(1); }
const sorgu = fs.readFileSync(sorguYolu, 'utf8');
const SUNUCULAR = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const sinir = Date.now() + dk * 60000;
let bekle = 15000, tur = 0;
while (Date.now() < sinir) {
  for (const s of SUNUCULAR) {
    tur++;
    try {
      const r = await fetch(s, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'agridaoyun-oyun/0.1' }, body: 'data=' + encodeURIComponent(sorgu), signal: AbortSignal.timeout(330000) });
      const metin = await r.text();
      if (r.ok && metin.trimStart().startsWith('{')) {
        const j = JSON.parse(metin);
        if (j.remark && /runtime error|timed out/i.test(j.remark)) throw new Error(j.remark.slice(0, 120));
        fs.writeFileSync(cikti, metin);
        console.log(`tamam (${s}, deneme ${tur}): ${j.elements.length} öğe → ${cikti}`);
        process.exit(0);
      }
      console.log(`[${new Date().toLocaleTimeString('tr-TR')}] olmadı ${s}: ${r.status} ${metin.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 110)}`);
    } catch (h) { console.log(`[${new Date().toLocaleTimeString('tr-TR')}] hata ${s}: ${String(h.message).slice(0, 110)}`); }
  }
  await new Promise((c) => setTimeout(c, bekle));
  bekle = Math.min(bekle * 2, 240000);
}
console.error('süre doldu, indirilemedi'); process.exit(2);
