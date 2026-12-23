// Ağrı Dağı: Küçük Ağrı tırmanışı, uçurum (Ahura Vadisi) seyir yerleri, Büyük Ağrı zirve defteri, bilgi kartları ve var olan zirve görevine patikadan giden yol tarifi.
// Çizim yok: yalnız etkileşim (ctx.etkilesim) ve yol tarifi (ctx.nav). Tırmanış: etekte F → Küçük Ağrı zirvesi → yeniden etek. Işınlanan, bölgeden çıkan ya da başka göreve
// başlayan ödülsüz bitirir; ödül günde bir kez (gerçek takvim günü). gorevler.js'teki "Zirve Görevi" değişmez: buradan yalnız yol tarifi verilir (hedef noktasından okunur).
// Noktalar: veri/agridagi-yol.json duraklar (kucukEtek, kucukZirve, ucurumSeyir, ucurumUst); yokken aşağıdaki sabitler ve KORU (agridagi-yer.js).
// Dış bağlar (hepsi isteğe bağlı): ctx.tendurekUi = { bildir(yazı), basarimAc(id), bilgiAc(id), kurye() } (ornek.js) · ctx.ekonomi.kazan · ctx.gorevler · ctx.nav
// Kayıt: localStorage 'agrida_agridagi_v1' = { surum, defter: 'YYYY-AA-GG' | null, seyir: 'YYYY-AA-GG' | null, tirmanis: kaç kez, sonGun: 'YYYY-AA-GG' | null }
import { KORU } from './agridagi-yer.js';
import { YolAgi } from './yol-agi.js';

const koru = (ad) => KORU.find((k) => k.ad === ad), ETEK = koru('kucukAgriEtek'), KUCUK_ZIRVE = koru('kucukAgriZirve'), ZIRVE = koru('zirve'), KAMP2 = koru('kamp2');
// Haritadaki duraklar (harita.js HIZLI_DURAKLAR) ve damga yeri; yön: 0 güney, π/2 doğu
export const AGRIDAGI_DURAK = {
  kucuk: { ad: 'Küçük Ağrı Zirvesi', x: KUCUK_ZIRVE.x - 6, z: KUCUK_ZIRVE.z + 5, yon: -2.11, arac: false }, // taş babanın yanı, Büyük Ağrı'ya bakar
  seyir: { ad: 'Ahura Vadisi Seyir Yeri', x: 17420, z: -23188, yon: -1.056, arac: false }, // vadinin doğu omzu (veri/agridagi-yol.json ucurumSeyir; harita dosyadaki yeri kullanır)
};
const ANAHTAR = 'agrida_agridagi_v1', ODUL = 800; // ₺; zirve görevi (650 + 150) ve Tendürek kadar: patika 5,7 km, 1.370 m tırmanış, bir o kadar da dönüş
const VARIS = 26, ISINLANMA = 200; // m: yol tarifi 22 m'de "vardın" der, durak ondan önce sayılır · çeyrek saniyede bundan uzağa gidiş ışınlanmadır
const YAKIN = 3.4; // m: 3.900 m üstünde "Kayak tak" oyuncunun 3,5 m yanında durur (kipler/kayak.js); etkileşim ondan yakınken seçilir
const ARACLI = new Set(['arac', 'arazi', 'minibus', 'santiye', 'balon']); // bu kiplerde durak sayılmaz

let bellek = null; // tarayıcı deposu yoksa kayıt oturum boyunca burada durur
function kayit() {
  if (bellek) return bellek;
  bellek = { surum: 1, defter: null, seyir: null, tirmanis: 0, sonGun: null };
  try { const v = JSON.parse(localStorage.getItem(ANAHTAR) ?? 'null'); for (const a of ['defter', 'seyir', 'sonGun']) if (typeof v?.[a] === 'string') bellek[a] = v[a]; if (v?.tirmanis > 0) bellek.tirmanis = Math.floor(v.tirmanis) || 0; } catch {}
  return bellek;
}
const kayitYaz = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(bellek)); } catch {} };
const bugun = () => { const d = new Date(), i = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${i(d.getMonth() + 1)}-${i(d.getDate())}`; };
const TL = (v) => `${v.toLocaleString('tr-TR')} ₺`;
const nokta = (p) => { const q = Array.isArray(p) ? { x: p[0], z: p[1] } : p; return Number.isFinite(q?.x) && Number.isFinite(q?.z) ? q : null; };
const ayni = (a, b) => !!a && !!b && a.x === b.x && a.z === b.z;

export function kur(T) {
  const { ctx } = T, E = ctx?.etkilesim; if (!E?.ekle) return {};
  const K = kayit(), ui = () => ctx.tendurekUi ?? {}, bildir = (y) => { (ui().bildir ?? ctx.bildir)?.(y); }, yaya = (c) => (c ?? ctx).kip?.aktifAd === 'yaya';

  // ---- yerler ----
  const yer = (ad, yedek) => nokta(T.duraklar?.[ad]) ?? yedek, etek = yer('kucukEtek', ETEK), kucuk = yer('kucukZirve', KUCUK_ZIRVE);
  const DURAK = [['Küçük Ağrı zirvesi', kucuk], ['Etek (başlangıç)', { x: etek.x + 1, z: etek.z - 12 }]].map(([ad, p]) => ({ ad, x: p.x, z: p.z })), bas = DURAK[1];
  const seyirler = [yer('ucurumSeyir', AGRIDAGI_DURAK.seyir), nokta(T.duraklar?.ucurumUst)].filter(Boolean);
  const defter = nokta(T.parca?.kamp?.defter) ?? { x: ZIRVE.x - 2, z: ZIRVE.z + 1.3 }; // zirvedeki kırmızı defter kutusu (dag-yerleri.js)

  // ---- yol tarifi: patikaların üstünden (navigasyon.js hedef.rota); yakında patika yoksa null → kuş uçuşu ----
  let ag = null;
  const rota = (h) => (x, z) => {
    try { if (!ag) { ag = new YolAgi(); for (const y of [...(T.yollar ?? []), ...(T.patikalar ?? [])]) if (y.n?.length > 1) ag.hat(y.n); ag.bitir(); } const r = ag.bul(x, z, h.x, h.z); return r ? { noktalar: r.nokta, uzunluk: r.uzunluk } : null; } catch { return null; }
  };
  const navHedef = () => ctx.nav?.durum?.()?.hedef ?? null;

  // ---- Küçük Ağrı tırmanışı ----
  let aktif = null, sayac = 0, sonX = null, sonZ = null; // aktif: { i: sıradaki durak, uyari }
  const yonlendir = () => { const h = DURAK[aktif.i]; ctx.nav?.hedefAyarla?.({ x: h.x, z: h.z, ad: `Küçük Ağrı ${aktif.i + 1}/${DURAK.length} · ${h.ad}`, rota: rota(h) }); };
  const navBirak = () => { const h = navHedef(); if (DURAK.some((d) => ayni(d, h))) ctx.nav.iptal?.(); }; // oyuncunun kendi seçtiği hedefe dokunulmaz
  const engel = () => ctx.gorevler?.aktif?.ad ?? (ui().kurye?.() ? 'kurye teslimatı' : ctx.erzak?.mesgul?.() ? 'kış erzağı' : ctx.kurtarma?.mesgul?.() ? 'araç kurtarma' : ctx.tasima?.durum?.().is ? 'ürün taşıma' : ctx.taksi?.durum?.().sefer ? 'taksi yolcusu' : ctx.sofor?.durum?.().asama ? 'köy seferi' : null);
  function basla() {
    if (K.sonGun === bugun()) { bildir('Bugünkü Küçük Ağrı tırmanışını bitirdin. Yarın yine gel.'); return false; }
    const e = engel(); if (e) { bildir(`Önce elindeki işi bitir: ${e}`); return false; }
    aktif = { i: 0, uyari: false }; sonX = sonZ = null; yonlendir();
    bildir(`Küçük Ağrı tırmanışı başladı: zirveye (3.896 m) çık, sonra buraya dön · ödül ${TL(ODUL)}`); return true;
  }
  function birakGorev(neden) { if (!aktif) return; aktif = null; navBirak(); bildir(`Küçük Ağrı tırmanışı bitti: ${neden}`); }
  function durakta() {
    aktif.i++; aktif.uyari = false;
    if (aktif.i < DURAK.length) { yonlendir(); bildir('Küçük Ağrı zirvesindesin (3.896 m) · şimdi eteğe dön'); return; }
    aktif = null; navBirak(); K.tirmanis++; K.sonGun = bugun(); kayitYaz(); // önce kayıt: ödül iki kez verilmez
    const tl = ctx.ekonomi?.kazan ? ODUL : 0; if (tl) ctx.ekonomi.kazan(tl, 'kucuk-agri');
    ui().basarimAc?.('agridagi-kucuk'); bildir(`Küçük Ağrı tırmanışı tamamlandı${tl ? ` (+${TL(tl)})` : ''}`);
  }

  // ---- var olan zirve görevi (gorevler.js): sıradaki noktaya patikadan yol tarifi ----
  let zirveNav = null, zirveKapali = false; // verdiğimiz son hedef · oyuncu yol tarifini kapattıysa görev bitene kadar yeniden açılmaz
  function zirveTarifi(D) {
    const g = ctx.gorevler; if (g?.aktif?.id !== 'zirveGorev') { if (zirveNav && ayni(navHedef(), zirveNav)) ctx.nav.iptal?.(); zirveNav = null; zirveKapali = false; return; }
    if (zirveKapali || !ctx.nav?.hedefAyarla) return;
    const n = navHedef(), h = nokta(g.hedef?.()); if (!h) return;
    if (zirveNav && !n && Math.hypot(D.px - zirveNav.x, D.pz - zirveNav.z) > 70) { zirveKapali = true; return; } // görev noktası 65 m'de sayılır: uzakta kapanmışsa oyuncu kapattı
    if (ayni(h, zirveNav)) return;
    if (n && !ayni(n, zirveNav)) return; // oyuncunun kendi hedefi var
    zirveNav = { x: h.x, z: h.z }; ctx.nav.hedefAyarla({ ...zirveNav, ad: h.ad ?? 'Zirve görevi', rota: rota(h) });
  }
  if (K.defter) ui().basarimAc?.('agridagi-defter'); // imza var ama başarım yazılamamışsa

  // ---- etkileşimler ----
  const kart = (id) => ui().bilgiAc?.(id), kartli = (c) => yaya(c) && !!ui().bilgiAc;
  const idler = [
    { id: 'agridagi-tirmanis', x: bas.x, z: bas.z, r: 5, kosul: yaya, // patikanın başı; etekteki katır ve levha 8 m'den uzak
      yazi: () => (aktif ? 'F · Tırmanışı bırak' : K.sonGun === bugun() ? 'F · Küçük Ağrı tırmanışı (yarın yeniden)' : `F · Küçük Ağrı'ya tırman (${TL(ODUL)})`), eylem: () => { if (aktif) birakGorev('sen bıraktın'); else basla(); } },
    { id: 'agridagi-bilgi-etek', x: etek.x + 1.6, z: etek.z + 4.6, r: 4, yazi: 'F · Bilgi: Küçük Ağrı', kosul: kartli, eylem: () => kart('agridagiKucuk') }, // sarı levha (dag-yerleri.js etek)
    { id: 'agridagi-bilgi-kucuk', x: kucuk.x, z: kucuk.z, r: 7, yazi: 'F · Bilgi: Küçük Ağrı', kosul: kartli, eylem: () => kart('agridagiKucuk') },
    { id: 'agridagi-bilgi-buzul', x: KAMP2.x + 3, z: KAMP2.z + 9.4, r: YAKIN, yazi: 'F · Bilgi: Ağrı Dağı buzulu', kosul: kartli, eylem: () => kart('agridagiBuzul') }, // 2. kamp levhası
    { id: 'agridagi-defter', x: defter.x, z: defter.z, r: YAKIN, yazi: 'F · Zirve defterini imzala', kosul: (c) => yaya(c) && !K.defter,
      eylem: () => { if (K.defter) return; K.defter = bugun(); kayitYaz(); ui().basarimAc?.('agridagi-defter'); bildir('Zirve defterini imzaladın: Büyük Ağrı, 5.137 m'); } },
    ...seyirler.map((p, i) => ({ id: `agridagi-seyir${i ? '-ust' : ''}`, x: p.x, z: p.z, r: (T.zemin?.y?.(p.x, p.z) ?? 0) > 3850 ? YAKIN : 9, yazi: 'F · Ahura Vadisi\'ne bak', kosul: yaya,
      eylem: () => { if (!K.seyir) { K.seyir = bugun(); kayitYaz(); } ui().basarimAc?.('agridagi-seyir'); if (ui().bilgiAc) kart('agridagiAhura'); else bildir('Ahura Vadisi'); } })),
  ].map((e) => { E.ekle(e); return e.id; });

  return {
    durum: () => ({ aktif: aktif ? { ...aktif } : null, duraklar: DURAK, seyirler, defter, kayit: { ...K }, odul: ODUL, zirveNav, zirveKapali }), basla, rota, // deneme
    guncelle(dt, D) {
      sayac += dt; if (sayac < 0.25) return; sayac = 0;
      zirveTarifi(D);
      if (!aktif) return;
      const atla = sonX !== null && Math.hypot(D.px - sonX, D.pz - sonZ) > ISINLANMA; sonX = D.px; sonZ = D.pz;
      if (atla) return birakGorev('ışınlandın');
      if (ctx.gorevler?.aktif) return birakGorev('başka göreve başladın');
      const h = DURAK[aktif.i]; if (Math.hypot(D.px - h.x, D.pz - h.z) > VARIS) return;
      if (!ARACLI.has(D.kip)) durakta(); else if (!aktif.uyari) { aktif.uyari = true; bildir(`${h.ad}: buraya yürüyerek gel`); }
    },
    birak() { for (const id of idler) E.sil?.(id); birakGorev('bölgeden uzaklaştın'); if (zirveNav && ayni(navHedef(), zirveNav)) ctx.nav.iptal?.(); zirveNav = null; },
  };
}
