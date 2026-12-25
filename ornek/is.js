// Kurye işleri: gerçek binalardan (dükkânlardan) alıp gerçek konutlara teslim. Saf mantık; arayüz ayrı.
// Ücret: taban + yol mesafesi; süre: mesafe / ortalama şehir hızı + pay; puan: zamanında ve hasarsız → 3 yıldız.
import { YolAgi } from './yolbul.js';
import { LEVHALAR } from './bina.js';

const KATEGORI = ['Fırın', 'Manav', 'Kasap', 'Eczane', 'Kırtasiye', 'Lokanta', 'Pastane', 'Tuhafiye', 'Züccaciye', 'Kuruyemiş', 'Terzi', 'Çay Ocağı'];
const YUK = [
  { tur: 'paket', ad: 'Paket', carpan: 1, kirilacak: false },
  { tur: 'yemek', ad: 'Sıcak yemek', carpan: 1.25, kirilacak: false, acil: true },
  { tur: 'kirilacak', ad: 'Kırılacak eşya', carpan: 1.5, kirilacak: true },
  { tur: 'evrak', ad: 'Evrak', carpan: 0.9, kirilacak: false },
];
// dükkân adına göre yük türü (kullanıcının yazdığı tabelada da anahtar sözcük aranır)
const YUK_BUL = [[/lokanta|pide|kebap|döner|yemek|fırın|pastane|simit|çay/i, 1], [/züccaciye|cam|porselen|hediyelik|kuyumcu/i, 2], [/kırtasiye|noter|banka|evrak|matbaa/i, 3]];
const yukSec = (ad, r) => { const k = String(ad).toLocaleLowerCase('tr-TR'); for (const [re, i] of YUK_BUL) if (re.test(k)) return YUK[i]; return r() < 0.75 ? YUK[0] : YUK[2]; };
const rastgele = (t) => () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };

// Binanın kapı noktası: yola en yakın kenarın ortası, 1,5 m dışarıda
function kapi(T, yolMesafe) {
  const p = T.taban, n = p.length / 2;
  let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } cx /= n; cz /= n;
  let en = null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, mx = (p[i * 2] + p[j * 2]) / 2, mz = (p[i * 2 + 1] + p[j * 2 + 1]) / 2;
    let dx = mx - cx, dz = mz - cz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const x = mx + dx * 1.5, z = mz + dz * 1.5, d = yolMesafe ? yolMesafe(x, z) : 0;
    if (!en || d < en.d) en = { x, z, d };
  }
  return en;
}

const yolBoyu = (n) => { let L = 0; for (let i = 1; i < n.length; i++) L += Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); return L; }; // ağın uzunluğu yol türüne göre ağırlıklı

export class IsYoneticisi {
  // d: dunyaKur sonucu; yollar: sehir.yollar
  constructor(d, { yollar = [], tohum = Date.now() } = {}) {
    this.ag = new YolAgi(yollar); // trafik de bu ağda yürür (dugum, komsu, kova)
    this.tarif = null; // yol tarifi için ortak ağ (yol-agi.js; oyun-ui.js verir): araca kapalı çarşıyı bilir. Yoksa this.ag
    this.r = rastgele(tohum | 0);
    const ym = d.bina?.baglam?.yolMesafe;
    this.dukkanlar = []; this.konutlar = [];
    for (const T of d.binaTanim?.values() ?? []) {
      if (T.tur === 'cami' || T.tur === 'tarihi' || T.tur === 'depo') continue;
      const k = kapi(T, ym);
      if (!k || k.d > 6) continue; // yola uzak binalar iş noktası olmaz
      const yer = { id: T.id, x: k.x, z: k.z, ad: T.ad || '' };
      if (T.dukkan) { yer.ad = T.tabela || T.ad || (T.levha >= 0 ? LEVHALAR[T.levha % LEVHALAR.length] : KATEGORI[Math.floor(this.r() * KATEGORI.length)]); this.dukkanlar.push(yer); }
      else if (T.tur === 'apartman' || T.tur === 'mustakil') this.konutlar.push(yer);
    }
    this.etkin = null; this.gecmis = []; this.para = 0;
  }
  // araba kapıya 6 m yaklaşabilir mi (varış ölçüsü): kapalı çarşıdaki ve yola uzak kapılar iş olmaz. Ağ genişleyince yeniden bakılır
  arabaVarir(p) {
    const A = this.tarif; if (!A?.enYakinYol) return true;
    if (p.surum !== A.surum) { p.surum = A.surum; p.varir = (A.enYakinYol(p.x, p.z, 200, true)?.d ?? Infinity) < 8; }
    return p.varir;
  }
  // oyuncunun çevresinden alış, uzağından teslim noktası seçerek teklifler
  teklifler(x, z, adet = 5) {
    const sonuc = [], yakin = this.dukkanlar.filter((d) => Math.hypot(d.x - x, d.z - z) < 900);
    const havuz = yakin.length >= adet ? yakin : this.dukkanlar;
    for (let deneme = 0; sonuc.length < adet && deneme < adet * 8; deneme++) {
      const alis = havuz[Math.floor(this.r() * havuz.length)], teslim = this.konutlar[Math.floor(this.r() * this.konutlar.length)];
      if (!alis || !teslim) break;
      if (!this.arabaVarir(alis) || !this.arabaVarir(teslim)) continue;
      const kus = Math.hypot(teslim.x - alis.x, teslim.z - alis.z);
      if (kus < 250 || kus > 2600) continue;
      const rota = this.tarif ? this.tarif.bul(alis.x, alis.z, teslim.x, teslim.z, true) : this.ag.bul(alis.x, alis.z, teslim.x, teslim.z); // true: yayayken de araba yolu ölçülür
      if (!rota) continue;
      const yuk = yukSec(alis.ad, this.r), mesafe = yolBoyu(rota.nokta);
      const ucret = Math.round((40 + mesafe * 0.09) * yuk.carpan / 5) * 5;
      const sure = Math.round(mesafe / (yuk.acil ? 9 : 7.5) + 45);
      const sanaUzaklik = Math.hypot(alis.x - x, alis.z - z);
      sonuc.push({ id: `${alis.id}>${teslim.id}>${deneme}`, alis, teslim, yuk, mesafe: Math.round(mesafe), ucret, sure, sanaUzaklik: Math.round(sanaUzaklik), dakikaBasi: Math.round(ucret / Math.max(1, (sure + sanaUzaklik / 8) / 60)) });
    }
    return sonuc.sort((a, b) => b.dakikaBasi - a.dakikaBasi);
  }
  kabul(teklif) { this.etkin = { ...teklif, asama: 'alis', baslangic: null, hasar: 0 }; return this.etkin; }
  // her karede: oyuncu konumu ve süre; aşama değişince olay döndürür
  guncelle(x, z, zaman) {
    const e = this.etkin;
    if (!e) return null;
    if (e.asama === 'alis' && Math.hypot(e.alis.x - x, e.alis.z - z) < 6) { e.asama = 'teslim'; e.baslangic = zaman; return { olay: 'alindi', is: e }; }
    if (e.asama === 'teslim' && Math.hypot(e.teslim.x - x, e.teslim.z - z) < 6) {
      const gecen = zaman - e.baslangic, zamaninda = gecen <= e.sure;
      const prim = zamaninda ? Math.round(e.ucret * 0.15) : 0, kesinti = Math.round(e.ucret * Math.min(0.6, e.hasar * (e.yuk.kirilacak ? 0.08 : 0.03)));
      const toplam = e.ucret + prim - kesinti, yildiz = 1 + (zamaninda ? 1 : 0) + (e.hasar < 2 ? 1 : 0);
      const fis = { is: e, gecen: Math.round(gecen), zamaninda, prim, kesinti, toplam, yildiz };
      this.para += toplam; this.gecmis.push(fis); this.etkin = null;
      return { olay: 'teslim', fis };
    }
    return null;
  }
  darbe(siddet = 1) { if (this.etkin?.asama === 'teslim') this.etkin.hasar += siddet; }
  hedef() { const e = this.etkin; return e ? (e.asama === 'alis' ? e.alis : e.teslim) : null; }
  yol(x, z, h) { const r = (this.tarif ?? this.ag).bul(x, z, h.x, h.z); return r && { ...r, uzunluk: yolBoyu(r.nokta) }; } // h'ye yol, uzunluk gerçek metre
  rota(x, z) { const h = this.hedef(); return h ? this.yol(x, z, h) : null; }
}
