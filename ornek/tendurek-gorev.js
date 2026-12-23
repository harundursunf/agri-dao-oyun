// Tendürek Dağı: bilgi panosu, zirve defteri, baca sıcaklığı ve "Tendürek tırmanışı" görevi. Çizim yok: yalnız etkileşim (ctx.etkilesim) ve yol tarifi (ctx.nav).
// Görev: park yerinde F → seyir yeri → zirve → büyük kraterin dibi → göl kıyısı. Oyuncu kendi gider; ışınlanırsa, bölgeden çıkarsa ya da başka göreve başlarsa
// tırmanış ödülsüz biter. Ödül günde bir kez (gerçek takvim günü). Noktalar: veri/tendurek-yol.json duraklar (park, seyir, zirve, dip, golKiyi).
// Dış bağlar (hepsi isteğe bağlı): ctx.tendurekUi = { bildir(yazı), basarimAc(id), bilgiAc(id), kurye() } (ornek.js) · ctx.ekonomi.kazan · ctx.nav.hedefAyarla
// Kayıt: localStorage 'agrida_tendurek_v1' = { surum, defter: 'YYYY-AA-GG' | null, tirmanis: kaç kez, sonGun: 'YYYY-AA-GG' | null }
import { KRATER, YOL_UCU, NOKTALAR } from './tendurek-yer.js';
import { YolAgi } from './yol-agi.js';

const ANAHTAR = 'agrida_tendurek_v1', ODUL = 800; // ₺; Ağrı Dağı zirve görevi kadar (650 + 150 prim)
const VARIS = 26, ISINLANMA = 200; // m: yol tarifi 22 m'de "vardın" der, durak ondan önce sayılır · çeyrek saniyede bundan uzağa gidiş ışınlanmadır
const ARACLI = new Set(['arac', 'arazi', 'minibus', 'santiye', 'balon']); // bu kiplerde durak sayılmaz
export const TENDUREK_DAMGA = { id: 'tendurek', ad: 'Tendürek Zirvesi', x: NOKTALAR.zirve.x, z: NOKTALAR.zirve.z, r: 45 };
export const TENDUREK_BASARIM = [
  { id: 'tendurek-defter', ad: 'Tendürek Defteri', aciklama: 'Tendürek zirvesinde (3.533 m) zirve defterini imzala.' },
  { id: 'tendurek-tirmanis', ad: 'Tendürek Tırmanışı', aciklama: 'Tendürek\'te seyir yeri, zirve, krater dibi ve göl kıyısını gez.' },
];

let bellek = null; // tarayıcı deposu yoksa kayıt oturum boyunca burada durur
function kayit() {
  if (bellek) return bellek;
  bellek = { surum: 1, defter: null, tirmanis: 0, sonGun: null };
  try { const v = JSON.parse(localStorage.getItem(ANAHTAR) ?? 'null'); if (typeof v?.defter === 'string') bellek.defter = v.defter; if (typeof v?.sonGun === 'string') bellek.sonGun = v.sonGun; if (v?.tirmanis > 0) bellek.tirmanis = Math.floor(v.tirmanis) || 0; } catch {}
  return bellek;
}
const kayitYaz = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(bellek)); } catch {} };
const bugun = () => { const d = new Date(), i = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${i(d.getMonth() + 1)}-${i(d.getDate())}`; };
const TL = (v) => `${v.toLocaleString('tr-TR')} ₺`;
const nokta = (p) => { const q = Array.isArray(p) ? { x: p[0], z: p[1] } : p; return Number.isFinite(q?.x) && Number.isFinite(q?.z) ? q : null; };

export async function kur(T) {
  const { ctx } = T, E = ctx?.etkilesim; if (!E?.ekle) return {};
  const K = kayit(), ui = () => ctx.tendurekUi ?? {}, bildir = (y) => { (ui().bildir ?? ctx.bildir)?.(y); }, yaya = (c) => (c ?? ctx).kip?.aktifAd === 'yaya';
  // damga ve başarım adları telefon listesinde yoksa eklenir (oyun-ui.js'te yazılıysa dokunulmaz)
  try { const { DAMGA_YERLERI: Y, BASARIMLAR: B } = await import('./oyun-ui.js'); if (!Y.some((d) => d.id === TENDUREK_DAMGA.id)) Y.push(TENDUREK_DAMGA); for (const b of TENDUREK_BASARIM) if (!B.some((q) => q.id === b.id)) B.push(b); } catch {}
  let dk = T.duraklar; if (!dk) try { dk = (await (await import('./tendurek.js')).tendurekVeri()).yol.duraklar; } catch {}

  // ---- yerler ----
  const yer = (ad, yedek) => nokta(dk?.[ad]) ?? yedek, park = yer('park', { ...YOL_UCU, yon: -1.5 });
  const DURAK = [['Seyir yeri', yer('seyir', NOKTALAR.krater)], ['Tendürek zirvesi', yer('zirve', NOKTALAR.zirve)], ['Krater dibi', yer('dip', KRATER.dip)], ['Göl kıyısı', yer('golKiyi', { x: -17975, z: 17300 })]].map(([ad, p]) => ({ ad, x: p.x, z: p.z }));
  const pano = nokta(T.parca?.kamp?.pano) ?? park, golPano = nokta(T.parca?.kamp?.golPano) ?? NOKTALAR.gol, defter = nokta(T.parca?.kamp?.defter) ?? DURAK[1];
  const bacalar = [T.parca?.buhar?.bacalar, T.parca?.krater?.bacalar].map((L) => (Array.isArray(L) ? L.map(nokta).filter(Boolean) : [])).find((L) => L.length) ?? [KRATER.dip];
  let baca = bacalar[0]; // oyuncuya en yakın baca (guncelle seçer)

  // ---- görev ----
  let aktif = null, sayac = 0, sonX = null, sonZ = null, ag = null; // aktif: { i: sıradaki durak, uyari }
  const rota = (h) => (x, z) => { // krater yolu ve patikalar üstünden güzergâh (navigasyon.js hedef.rota); yoksa null → kuş uçuşu
    try { if (!ag) { ag = new YolAgi(); for (const y of [...(T.yollar ?? []), ...(T.patikalar ?? [])]) if (y.n?.length > 1) ag.hat(y.n); ag.bitir(); } const r = ag.bul(x, z, h.x, h.z); return r ? { noktalar: r.nokta, uzunluk: r.uzunluk } : null; } catch { return null; }
  };
  const yonlendir = () => { const h = DURAK[aktif.i]; ctx.nav?.hedefAyarla?.({ x: h.x, z: h.z, ad: `Tırmanış ${aktif.i + 1}/${DURAK.length} · ${h.ad}`, rota: rota(h) }); };
  const navBirak = () => { const h = ctx.nav?.durum?.()?.hedef; if (h && DURAK.some((d) => d.x === h.x && d.z === h.z)) ctx.nav.iptal?.(); }; // oyuncunun kendi seçtiği hedefe dokunulmaz
  const engel = () => ctx.gorevler?.aktif?.ad ?? (ui().kurye?.() ? 'kurye teslimatı' : ctx.erzak?.mesgul?.() ? 'kış erzağı' : ctx.kurtarma?.mesgul?.() ? 'araç kurtarma' : ctx.tasima?.durum?.().is ? 'ürün taşıma' : ctx.taksi?.durum?.().sefer ? 'taksi yolcusu' : ctx.sofor?.durum?.().asama ? 'köy seferi' : null);
  function basla() {
    if (K.sonGun === bugun()) { bildir('Bugünkü tırmanışı bitirdin. Yarın yine gel.'); return false; }
    const e = engel(); if (e) { bildir(`Önce elindeki işi bitir: ${e}`); return false; }
    aktif = { i: 0, uyari: false }; sonX = sonZ = null; yonlendir();
    bildir(`Tendürek tırmanışı başladı: ${DURAK.map((d) => d.ad).join(' → ')} · ödül ${TL(ODUL)}`); return true;
  }
  function birakGorev(neden) { if (!aktif) return; aktif = null; navBirak(); bildir(`Tendürek tırmanışı bitti: ${neden}`); }
  function durakta() {
    const h = DURAK[aktif.i]; aktif.i++; aktif.uyari = false;
    if (aktif.i < DURAK.length) { yonlendir(); bildir(`${h.ad} tamam (${aktif.i}/${DURAK.length}) · sıradaki: ${DURAK[aktif.i].ad}${aktif.i === 3 ? ' (arabanla göl yoluna in, oradan yürü)' : ''}`); return; }
    aktif = null; navBirak(); K.tirmanis++; K.sonGun = bugun(); kayitYaz(); // önce kayıt: ödül iki kez verilmez
    const tl = ctx.ekonomi?.kazan ? ODUL : 0; if (tl) ctx.ekonomi.kazan(tl, 'tendurek');
    ui().basarimAc?.('tendurek-tirmanis'); bildir(`Tendürek tırmanışı tamamlandı${tl ? ` (+${TL(tl)})` : ''}`);
  }
  if (K.defter) ui().basarimAc?.('tendurek-defter'); // imza var ama başarım yazılamamışsa

  // ---- etkileşimler ----
  const idler = [
    { id: 'tendurek-bilgi', x: pano.x, z: pano.z, r: 4, yazi: 'F · Bilgi: Tendürek Dağı', kosul: (c) => yaya(c) && !!ui().bilgiAc, eylem: () => ui().bilgiAc('tendurek') },
    { id: 'tendurek-bilgi-gol', x: golPano.x, z: golPano.z, r: 8, yazi: 'F · Bilgi: Küçük Tendürek Krateri', kosul: (c) => yaya(c) && !!ui().bilgiAc, eylem: () => ui().bilgiAc('tendurekGol') },
    { id: 'tendurek-defter', x: defter.x, z: defter.z, r: 7, yazi: 'F · Zirve defterini imzala', kosul: (c) => yaya(c) && !K.defter, eylem: () => { if (K.defter) return; K.defter = bugun(); kayitYaz(); ui().basarimAc?.('tendurek-defter'); bildir('Zirve defterini imzaladın: Tendürek, 3.533 m'); } },
    { id: 'tendurek-baca', x: () => baca.x, z: () => baca.z, r: 6, yazi: 'F · Sıcaklığı ölç', kosul: yaya, eylem: () => bildir('Buhar çok sıcak. Haberlere göre bazı bacalarda 84 °C ölçüldü (DHA, Eylül 2026).') },
    { id: 'tendurek-tirmanis', x: park.x + Math.sin(park.yon ?? 0) * 9, z: park.z + Math.cos(park.yon ?? 0) * 9, r: 7, kosul: yaya, // patikanın başı
      yazi: () => (aktif ? 'F · Tırmanışı bırak' : K.sonGun === bugun() ? 'F · Tırmanış (yarın yeniden)' : `F · Tırmanışa başla (${TL(ODUL)})`), eylem: () => { if (aktif) birakGorev('sen bıraktın'); else basla(); } },
  ].map((e) => { E.ekle(e); return e.id; });

  return {
    durum: () => ({ aktif: aktif ? { ...aktif } : null, duraklar: DURAK, kayit: { ...K }, odul: ODUL }), basla, // deneme
    guncelle(dt, D) {
      sayac += dt; if (sayac < 0.25) return; sayac = 0;
      if (bacalar.length > 1) { let en = Infinity; for (const b of bacalar) { const u = (b.x - D.px) ** 2 + (b.z - D.pz) ** 2; if (u < en) { en = u; baca = b; } } }
      if (!aktif) return;
      const atla = sonX !== null && Math.hypot(D.px - sonX, D.pz - sonZ) > ISINLANMA; sonX = D.px; sonZ = D.pz;
      if (atla) return birakGorev('ışınlandın');
      if (ctx.gorevler?.aktif) return birakGorev('başka göreve başladın');
      const h = DURAK[aktif.i]; if (Math.hypot(D.px - h.x, D.pz - h.z) > VARIS) return;
      if (!ARACLI.has(D.kip)) durakta(); else if (!aktif.uyari) { aktif.uyari = true; bildir(`${h.ad}: buraya yürüyerek gel`); }
    },
    birak() { for (const id of idler) E.sil?.(id); birakGorev('bölgeden uzaklaştın'); },
  };
}
