// Köyün uydu karesi + oyunda oyulmuş yataklar, haritadaki dereler, yollar, evler ve koordinat ızgarası (yanında yalın uydu). Yatak okurken ve denetlerken bakılır.
//   node araclar/koy-dere-bak.mjs <ilçe> <köy adı | köy kimliği | x,z> [boy=600] [--olcek 1.6] [--kaynak esri|bing] [--izgara 50] [--cik dosya.jpg] [--tek (yalnız çizgili) | --yalin (yalnız uydu)] [--parlak 1.25] [--akis 0.12 (km²; 0 kapatır)]
//   Kırmızı: elle okunan yatak (veri/<ilçe>/koy/dere-el.json, Esnemez'de koy/zemin.json) · sarı: betiğin yatağı (koy/dere.json) · pembe: haritadaki dere (OSM) · açık mavi: yükselti verisine göre suyun toplandığı yer (kalınlaştıkça havzası büyür; 30 m'lik veriden, 10–40 m kayık olabilir, düz yerde güvenilmez) · turuncu: yol (kasabada beyaz: köprü) · yeşil: ev. Çizginin başındaki nokta akışın başıdır.
//   Çıktı: ciktilar/koy-dere/<ilçe>-<yer>.jpg. Uydu karoları ciktilar/mahalle/karo/<kaynak>/ önbelleğinden, eksikse indirilir (yalnız bakılan kare).
import { sunucudan } from './koy-dere-istemci.mjs';
const arg = process.argv.slice(2); let r = await sunucudan('bak', arg); if (!r) { await (await import('./koy-dere-sira.mjs')).yerAl(3); r = await (await import('./koy-dere-cizim.mjs')).bak(arg).then((m) => ({ m }), (e) => ({ hata: e.message })); }
if (r.hata) { console.error(r.hata); process.exitCode = 1; } else console.log(r.m);
