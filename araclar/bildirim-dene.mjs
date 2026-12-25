// Bildirim şeridinin sırası (ornek/oyun-ui.js bildir): tarayıcısız, bir saniye sürer.
//   node araclar/bildirim-dene.mjs        ESKI=<commit> verilirse o sürümün kodu denenir (önce/sonra)
// Oyuncunun bastığı şeyin cevabı hemen görünmeli, damga ve başarım sırada kalmalı, hiçbir yazı sessizce kaybolmamalı.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const ESKI = process.env.ESKI, OKU = (p) => (ESKI ? execFileSync('git', ['show', `${ESKI}:${p}`], { encoding: 'utf8', maxBuffer: 64e6 }) : readFileSync(new URL('../' + p, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const kod = OKU('ornek/oyun-ui.js'), bas = kod.indexOf("  const bildirimEl = $('bildirim')"), son = kod.indexOf('\n  }\n', kod.indexOf('function bildirimGuncelle(')) + 5;
if (bas < 0 || son < bas) { console.log('HATA  bildirim kodu bulunamadı'); process.exit(1); }
const kur = () => { const el = { textContent: '', style: {} }, a = new Function('$', 'yaziCevir', `${kod.slice(bas, son)}\n return { bildir, guncelle: bildirimGuncelle };`)(() => el, (y) => y);
  const iz = []; let t = 0; const bak = () => { if (iz.at(-1)?.y !== el.textContent) iz.push({ y: el.textContent, t: +t.toFixed(2) }); };
  return { bildir: (...x) => { a.bildir(...x); bak(); }, ak: (sn) => { for (let i = 0; i < sn * 20; i++) { t += 0.05; a.guncelle(0.05); bak(); } }, el, iz, say: (y) => iz.filter((k) => k.y === y).length }; };
let hata = 0; const ol = (ad, tamam, ek = '') => { console.log(`${tamam ? 'tamam' : 'HATA '}  ${ad}  ${ek}`); if (!tamam) hata++; };
const izYaz = (b) => b.iz.map((k) => `${k.t}:${k.y || '-'}`).join(' ');

{ const b = kur(); b.bildir('damga A'); b.ak(0.5); b.bildir('kilit', true); ol('cevap hemen görünür', b.el.textContent === 'kilit', izYaz(b)); b.ak(9); ol('yarıda kesilen yazı geri gelir', b.say('damga A') === 2, izYaz(b)); }
{ const b = kur(); for (const y of ['A', 'B', 'C', 'D']) b.bildir(y); b.bildir('kilit', true); ol('sıra doluyken de cevap hemen', b.el.textContent === 'kilit'); b.ak(14); ol('sıradakiler sonra çıkar', b.say('B') === 1 && b.say('C') === 1, izYaz(b)); }
{ const b = kur(); b.bildir('kilit 1', true); b.ak(0.6); b.bildir('kilit 2', true); ol('yeni cevap eskisinin yerine geçer', b.el.textContent === 'kilit 2'); b.ak(9); ol('eski cevap geri gelmez', b.say('kilit 1') === 1, izYaz(b)); }
{ const b = kur(); b.bildir('satın alındı', true); b.bildir('takıldı', true); b.ak(9); ol('aynı anda gelen iki cevabın ikisi de görünür', b.say('satın alındı') === 2 && b.say('takıldı') === 1, izYaz(b)); }
{ const b = kur(); b.bildir('kilit', true); b.ak(3); b.bildir('kilit', true); b.ak(3); ol('aynı kilide yine basınca yazı ekranda kalır', b.el.textContent === 'kilit' && b.say('kilit') === 1, izYaz(b)); }
{ const b = kur(); b.bildir('A'); b.bildir('kilit'); b.bildir('kilit', true); b.ak(12); ol('sırada bekleyen aynı yazı iki kez çıkmaz', b.say('kilit') === 1, izYaz(b)); }
{ const b = kur(); b.bildir('kilit', true); b.ak(0.4); b.bildir('damga'); ol('damga cevabı silmez', b.el.textContent === 'kilit'); b.ak(1.5); ol('damga sırası gelince çıkar', b.el.textContent === 'damga', izYaz(b)); b.ak(4); ol('sonunda şerit kapanır', b.el.textContent === '' && b.el.style.display === 'none'); }
console.log(hata ? `SONUÇ ${hata} HATA` : 'SONUÇ hepsi tamam'); process.exit(hata ? 1 : 0);
