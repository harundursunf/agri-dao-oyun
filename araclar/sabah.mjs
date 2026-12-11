// Sabah özeti: tüm özelliklerin görüntülerini bu bilgisayarda (Edge) çeker ve ciktilar/sabah/index.html yazar.
// Sunucu gerekmeden açılır (resimler aynı klasörde). Kullanım: node araclar/sabah.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), HEDEF = path.join(KOK, 'ciktilar', 'sabah'), GECICI = path.join(KOK, 'ciktilar', 'stiller');
fs.mkdirSync(HEDEF, { recursive: true });
const KARELER = [
  ['carsi', '', 'Yaya çarşısı', 'Taş plak döşeme, levhalı dükkânlar, bank, saksı, direk'],
  ['mahalle', '', 'Mahalle sokağı', 'Kilit taşı kaldırım, park araçları, konteyner, elektrik telleri, kasis'],
  ['sokak', '', 'Ana yol', 'Bitişik nizam apartmanlar, dükkân levhaları, şerit çizgileri'],
  ['sokak', 'saat=21.5', 'Gece', 'Yanan pencereler, sokak lambaları, araç farları'],
  ['mahalle', 'mevsim=kis', 'Kış', 'Karlı Doğubayazıt, kar yağışı'],
  ['sokak', 'hava=yagmur', 'Yağmur', 'Islak asfalt, yağmur çizgileri'],
  ['araba', '', 'Araba', 'Kodla 80\'ler sedanı, 04 plaka'],
  ['karakter', '', 'Karakter', 'Her açılışta rastgele; arabadan inip her yeri yürür'],
  ['saray', '', 'İshak Paşa Sarayı', 'Saray v2, avlulara girilir'],
  ['kale', '', 'Saray çevresi', 'Kale, Eski Bayezıd Camii, Ahmed-i Hani Türbesi, kayalar'],
  ['dag', '', 'Ağrı Dağı kampı', 'Çadırlar, at, katır, eşek; arkada zirve'],
  ['kayak', '', 'Kayak', '3.900 m üstü karlı yamaçta'],
  ['balon', '', 'Balon turu', 'Brülörle yüksel, rüzgârla süzül'],
  ['pasaj', '', 'Pasaj içi', 'İki katlı, vitrinli dükkânlar'],
  ['santiye', '', 'Şantiye', 'Kepçe, dozer, kamyon; kazılabilir çamurlu zemin'],
  ['meteor', '', 'Meteor Çukuru', 'Seyir iskelesi, bilgi kartı'],
  ['nuh', '', 'Durupınar', 'Nuh\'un Gemisi izi, ziyaretçi merkezi'],
];
const sonuc = [];
for (const [gorus, ek, ad, aciklama] of KARELER) {
  fs.rmSync(GECICI, { recursive: true, force: true });
  const r = spawnSync(process.execPath, [path.join(KOK, 'araclar', 'goruntu-yerel.mjs')], { env: { ...process.env, STILLER: 'canli', GORUSLER: gorus, EK: ek }, encoding: 'utf8', timeout: 240000 });
  const kaynak = path.join(GECICI, `canli-${gorus}.png`), dosya = `${gorus}${ek ? '-' + ek.replace(/[^a-z0-9]+/gi, '') : ''}.png`;
  const tamam = fs.existsSync(kaynak);
  if (tamam) fs.copyFileSync(kaynak, path.join(HEDEF, dosya));
  sonuc.push({ dosya, ad, aciklama, tamam, gunluk: (r.stdout + r.stderr).split('\n').filter((l) => /HATA|hata:|pageerror/.test(l)).slice(0, 3) });
  console.log(`${tamam ? 'tamam' : 'YOK  '} ${ad}`);
}
const kart = (k) => `<figure>${k.tamam ? `<a href="${k.dosya}"><img src="${k.dosya}" loading="lazy"></a>` : '<div class="yok">çekilemedi</div>'}<figcaption><b>${k.ad}</b><span>${k.aciklama}</span></figcaption></figure>`;
fs.writeFileSync(path.join(HEDEF, 'index.html'), `<!doctype html><html lang="tr"><meta charset="utf-8"><title>Ağrı · Doğubayazıt — sabah özeti</title>
<style>body{margin:0;background:#15171a;color:#e8e6e1;font:14px/1.45 system-ui,sans-serif}main{max-width:1400px;margin:0 auto;padding:28px}
h1{font-size:22px;margin:0 0 4px}p.alt{margin:0 0 20px;color:#9aa0a6}.izgara{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
figure{margin:0;background:#1f2226;border:1px solid #2c3035;border-radius:6px;overflow:hidden}img{width:100%;display:block}
figcaption{padding:8px 10px;display:flex;flex-direction:column;gap:2px}figcaption span{color:#9aa0a6;font-size:13px}.yok{aspect-ratio:16/9;display:grid;place-items:center;color:#777}</style>
<main><h1>Ağrı · Doğubayazıt — gece boyunca yapılanlar</h1><p class="alt">Görüntüler oyunun kendisinden, bu bilgisayarda çekildi (${new Date().toLocaleString('tr-TR')}). Resme tıklayınca tam boy açılır.</p>
<div class="izgara">${sonuc.map(kart).join('')}</div></main></html>`);
console.log('sabah özeti:', path.join(HEDEF, 'index.html'));
