// Köy ayrıntı dosyası (ornek/veri/koy/<ad>.json): uydudan ev ev çizilen köy. Oyun bu köyde koyler.json'daki kaba
// Microsoft tabanları yerine bu dosyayı kullanır (koyler.js, veri/koy/dizin.json'da adı olan köyler).
//
// Dosya biçimi:
//   { id, ad, kaynak,
//     binalar: [{ p: [[x,z],...], tur: ev|ahir|cami|okul, cati?: hipped|gabled|shed|flat, catiRenk?: '#rrggbb', catiMalzeme?,
//                 kat?, duvar?, duvarRenk?, avlu?: false, k: 'm' (Microsoft tabanı) | 'c' (uydudan çizildi), elle?: true }],
//     duvarlar: [[[x,z],...]]   avlu ve tarla duvarları (çizgi)
//     agaclar: [[x,z,r]]        ağaç tepeleri (r: taç yarıçapı, m)
//     yiginlar: [[x,z,r,branda]] ot/tezek yığınları (branda: 0 yok, 1 beyaz, 2 mavi)
//     cesme, cami, okul: [[x,z]] }
//
// Kullanım:
//   node araclar/koy-ayrinti.mjs baslat <köy> <dosya-adı>     koyler.json'daki binalardan dosyayı kurar, dizine ekler
//   node araclar/koy-ayrinti.mjs ozet <dosya-adı>
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), KLASOR = path.join(KOK, 'ornek/veri/koy');
const [islem, a1, a2] = process.argv.slice(2);
const dizinYolu = path.join(KLASOR, 'dizin.json');
const dizin = fs.existsSync(dizinYolu) ? JSON.parse(fs.readFileSync(dizinYolu, 'utf8')) : [];
const yuvarla = (p) => p.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);

if (islem === 'baslat') {
  const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/koyler.json'), 'utf8'));
  const koy = veri.koyler.find((k) => k.ad === a1 || k.adKu === a1 || k.id === a1);
  if (!koy || !a2) { console.error('kullanım: baslat <köy> <dosya-adı>'); process.exit(1); }
  const dosya = path.join(KLASOR, a2 + '.json');
  if (fs.existsSync(dosya)) { console.error('zaten var: ' + dosya); process.exit(1); }
  fs.mkdirSync(KLASOR, { recursive: true });
  const ayrinti = {
    id: koy.id, ad: koy.ad,
    kaynak: 'Bina tabanları: Microsoft (ODbL), uydu görüntüsüyle (Bing) tek tek denetlenip düzeltildi; eksik yapılar, avlu duvarları, ağaçlar ve çatı renkleri uydudan çizildi.',
    binalar: koy.binalar.map((b) => ({ ...b, p: yuvarla(b.p), k: 'm' })),
    duvarlar: [], agaclar: [], yiginlar: [],
    cesme: koy.cesme ?? [], cami: koy.cami ?? [], okul: koy.okul ?? [],
  };
  fs.writeFileSync(dosya, JSON.stringify(ayrinti));
  if (!dizin.includes(a2)) { dizin.push(a2); fs.writeFileSync(dizinYolu, JSON.stringify(dizin)); }
  console.log(`${koy.ad}: ${ayrinti.binalar.length} bina → ${dosya}`);
} else if (islem === 'ozet') {
  const a = JSON.parse(fs.readFileSync(path.join(KLASOR, a1 + '.json'), 'utf8'));
  const say = {}; for (const b of a.binalar) { const k = b.k + '/' + b.tur; say[k] = (say[k] ?? 0) + 1; }
  console.log(a.ad, { bina: a.binalar.length, ...say, duvar: a.duvarlar.length, agac: a.agaclar.length, yigin: a.yiginlar.length, cesme: a.cesme.length, cami: a.cami.length, okul: a.okul.length });
} else console.error('işlem: baslat | ozet');
