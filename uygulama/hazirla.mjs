// Capacitor için web dosyalarını ve ayarı hazırlar. Kullanım: node hazirla.mjs canli|paket
//   paket: oyun uygulamanın içinde (www), bilgisayarsız ve internetsiz çalışır
//   canli: oyun bilgisayardaki geliştirme sunucusundan yüklenir (gelistirme.json → adres); kod değişince kendiliğinden yenilenir
import fs from 'node:fs';
import path from 'node:path';

const BURA = import.meta.dirname, KAYNAK = path.join(BURA, '..', 'ornek'), WWW = path.join(BURA, 'www');
const surum = process.argv[2];
if (!['canli', 'paket'].includes(surum)) { console.error('kullanım: node hazirla.mjs canli|paket'); process.exit(1); }
const HARIC = new Set(['sunucu.mjs', 'duzenle.html', 'duzenle.js', 'dene.mjs', 'dene-is.mjs', 'hazirla.mjs', 'doldur.mjs', 'sabah', 'indir', 'galeri', 'galeri6', 'galeri7']);
fs.rmSync(WWW, { recursive: true, force: true });
fs.cpSync(KAYNAK, WWW, { recursive: true, filter: (k) => !HARIC.has(path.basename(k)) && !k.endsWith('.tmp') });
const { adres } = JSON.parse(fs.readFileSync(path.join(BURA, 'gelistirme.json'), 'utf8'));
const ayar = {
  appId: surum === 'canli' ? 'com.agridaoyun.canli' : 'com.agridaoyun.oyun',
  appName: surum === 'canli' ? 'Rota Ağrı Canlı' : 'Rota Ağrı',
  webDir: 'www',
  backgroundColor: '#0b0c0f',
  ios: { contentInset: 'never', allowsLinkPreview: false },
  android: { allowMixedContent: true },
  ...(surum === 'canli' ? { server: { url: `${adres}/?canli`, cleartext: true } } : {}),
};
fs.writeFileSync(path.join(BURA, 'capacitor.config.json'), JSON.stringify(ayar, null, 2) + '\n');
let boyut = 0; const say = (d) => { for (const a of fs.readdirSync(d, { withFileTypes: true })) { const y = path.join(d, a.name); if (a.isDirectory()) say(y); else boyut += fs.statSync(y).size; } };
say(WWW);
console.log(`${surum}: www ${(boyut / 1048576).toFixed(1)} MB · ${ayar.appId} · ${ayar.server ? 'canlı → ' + ayar.server.url : 'paket (çevrimdışı)'}`);
