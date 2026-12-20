// İş noktaları (omurga işi 4): her işin başladığı yer. Kasabada dört nokta (taksi durağı, çay ocağı, minibüs garajı, hal),
// her köyde meydanda, caminin ya da çeşmenin yanında bir iş tahtası (uzaktan okunan sarı levha).
//   - Noktalar kayıt defterinde tutulur (koordinat + iş listesi): telefon (İşler) ve harita buradan okur; tahta ağı yalnız yakın köyde kurulur.
//   - İş yerinde F ile pano açılır: işin adı, ücreti, gereken araç; araç varsa "Başla", yoksa kilit cümlesi
//     ("Bu iş için kamyonet lazım. Fiyatı 9.000 ₺, 3.400 ₺ daha biriktirmen gerek.").
//   - İşi telefon başlatmaz; yalnız gösterir. Başlatma ilgili modülü çağırır (taksi.vardiyaAc, tasima.isAc, tarla.koyIsiBaslat, gorevler, av).
// Çizim: tahta başına 2 ağ (ahşap iskelet + iki yüzlü levha), toplam 40 üçgen; geometri ve ahşap malzeme ortak.
import * as THREE from './lib/three.module.js';
import { IS_ARAC } from './ekonomi.js';
import { GOREV_LISTE } from './gorevler.js';
import { TL } from './meslek-ortak.js';
import { yolKm, erzakUcret, ILAC_PRIM } from './kis-fizik.js';

const CARSI = { x: -3950, z: -2880 }; // tasima.js ile aynı: çarşı (teslim noktası)
const GEREKEN_YAKINLIK = 16; // pano açıkken bu kadar uzaklaşınca kapanır (m)

// ---- iş bilgisi: telefonda, haritada ve panoda aynı satırlar ----
// ucret(nokta): kısa metin; nasil: başlatınca ne yapılır; yakinda: iş henüz yok (sonraki sohbet)
const caySonuc = () => GOREV_LISTE.find((g) => g.id === 'cay')?.odul ?? 240;
const tasimaUcret = (n) => {
  const km = n?.tur === 'koy' ? (Math.hypot(n.x - CARSI.x, n.z - CARSI.z) * 1.3) / 1000 : null;
  const t = (kg) => Math.round((150 + 42 * km + kg * 0.12) / 5) * 5;
  return km == null ? 'sefer başı ~400–900 ₺' : `sefer başı ~${TL(t(500))}–${TL(t(900))}`;
};
const kisUcret = (n) => { // erzak.js: (500 ₺ + 80 ₺ × yol km) × tür; depo çarşıda (hal yanı)
  if (n?.tur !== 'koy') return 'köye göre ~1.300–4.500 ₺ (500 ₺ + 80 ₺/km)';
  const km = yolKm(CARSI.x, CARSI.z, n.x, n.z);
  return `~${TL(erzakUcret(km, 'erzak'))}–${TL(erzakUcret(km, 'ilac') * ILAC_PRIM)}`;
};
export const IS_BILGI = {
  taksi: { ad: 'Taksi', ikon: '🚕', ucret: () => 'açılış 30 ₺ + 26 ₺/km (yeni taksiyle 45 ₺ + 40 ₺/km)', gerekli: () => 'Taksi ya da eski taksi (sedan)', nasil: 'Taksiye bin; kaldırımda el kaldıranı al' },
  cay: { ad: 'Çay ocağı servisi', ikon: '🍵', ucret: () => `${TL(caySonuc())} (tepsiyle 3 dükkân)`, gerekli: () => 'araç gerekmez, yürüyerek', nasil: 'Yürüyerek tepsiyle çay götür; koşarsan dökülür' },
  tasima: { ad: 'Ürün taşıma', ikon: '📦', ucret: tasimaUcret, nasil: 'Kamyonetle köydeki evden ürün al, kasabaya (hale) götür' },
  tarla: { ad: 'Tarla işi (sürme, ekme)', ikon: '🚜', ucret: () => 'tarla başı 240–720 ₺', nasil: 'Traktöre bin, alet tak, tarlayı sür ya da ek' },
  hasat: { ad: 'Hasat', ikon: '🌾', ucret: () => 'hasat primi 180–540 ₺ + tahıl satışı', nasil: 'Biçerdöverle olgun tarlayı biç, römorka boşalt' },
  yolcu: { ad: 'Köy yolcu seferi', ikon: '🚐', ucret: () => 'yolcu başı 30 ₺ + 9 ₺/km', nasil: 'Minibüsle durakta yolcu al, köylere bırak' },
  av: { ad: 'Av', ikon: '🎯', ucret: () => 'avı Av Bayii’ne satarsın', nasil: 'Tüfekle Yiğityatağı av sahasına çık' },
  kis: { ad: 'Kış erzağı', ikon: '❄️', mevsim: 'kis', ucret: kisUcret,
    nasil: (n) => (n?.tur === 'koy' ? 'Erzak, odun ya da ilaç kasabadaki Kış deposunda 4x4’e yüklenir, bu tahtaya teslim edilir' : '4x4’e erzak, odun ya da ilaç yükle; karla kapanan dağ köyünün tahtasına götür') },
  cekme: { ad: 'Araç kurtarma (vinç)', ikon: '🪝', ucret: () => '700–1.500 ₺, çekmede + 40 ₺/km', gerekli: () => 'Keşif 4x4 + 4x4 vinci',
    nasil: 'Köy yolunda kara, çamura saplanan ya da şarampole kayan arabayı vinçle çıkar; arızalıysa buraya çek' },
};

// ---- ortak geometri ve malzeme ----
const _geo = {};
function parcaBirlestir(parcalar) { // [{ g, m }] → tek indeksiz geometri (konum, normal, uv)
  const P = [], N = [], U = [];
  for (const { g, m } of parcalar) {
    const t = g.index ? g.toNonIndexed() : g.clone(); t.applyMatrix4(m);
    P.push(...t.attributes.position.array); N.push(...t.attributes.normal.array); U.push(...(t.attributes.uv?.array ?? new Float32Array((t.attributes.position.count) * 2)));
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return r;
}
function geometriler() {
  if (_geo.iskelet) return _geo;
  const mat = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
  _geo.iskelet = parcaBirlestir([
    { g: new THREE.BoxGeometry(0.2, 5.3, 0.2), m: mat(-1.95, 1.35, 0) }, // direkler yamaçta havada kalmasın diye 1,3 m gömülü
    { g: new THREE.BoxGeometry(0.2, 5.3, 0.2), m: mat(1.95, 1.35, 0) },
    { g: new THREE.BoxGeometry(4.3, 0.14, 0.7), m: mat(0, 4.1, 0) }, // küçük saçak (yağmur ve kar)
    { g: new THREE.BoxGeometry(3.7, 0.12, 0.12), m: mat(0, 2.25, 0) }, // alt kuşak
  ]);
  _geo.levha = parcaBirlestir([
    { g: new THREE.PlaneGeometry(3.7, 1.5), m: mat(0, 3.15, 0.115) },
    { g: new THREE.PlaneGeometry(3.7, 1.5), m: mat(0, 3.15, -0.115, Math.PI) },
  ]);
  _geo.ahsap = new THREE.MeshLambertMaterial({ color: '#6a4a2c' });
  return _geo;
}
const _doku = new Map();
function levhaDokusu(ad) {
  const anahtar = String(ad);
  let t = _doku.get(anahtar); if (t) return t;
  const W = 512, H = 208, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#f2c230'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#2b211a'; g.lineWidth = 12; g.strokeRect(6, 6, W - 12, H - 12);
  g.fillStyle = '#2b211a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let b1 = 88; g.font = `800 ${b1}px system-ui, "Segoe UI", sans-serif`;
  { const w1 = g.measureText('İŞ TAHTASI').width; if (w1 > W - 70) { b1 = Math.floor(b1 * (W - 70) / w1); g.font = `800 ${b1}px system-ui, "Segoe UI", sans-serif`; } }
  g.fillText('İŞ TAHTASI', W / 2, 76);
  let punto = 54; const yazi = anahtar.toLocaleUpperCase('tr-TR');
  g.font = `700 ${punto}px system-ui, "Segoe UI", sans-serif`;
  const gen = g.measureText(yazi).width; if (gen > W - 56) { punto = Math.max(22, Math.floor(punto * (W - 56) / gen)); g.font = `700 ${punto}px system-ui, "Segoe UI", sans-serif`; }
  g.fillText(yazi, W / 2, 156);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  _doku.set(anahtar, t); return t;
}

// bina ve yol dışında boş bir nokta (kasaba noktaları için): (x,z) çevresinde halkalar. yolaYakin (m): araçla gelinen iş
// (kış deposu) için yol en çok bu kadar uzakta olmalı (araç tahtanın yanında durabilsin)
export function bosNokta(x, z, { dizin, zemin, uzak = 5, enCok = 40, yolaYakin = 0 } = {}) {
  const bos = (px, pz) => ![[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([a, b]) => dizin?.icinde?.(px + a, pz + b) || zemin?.yolUstunde?.(px + a, pz + b));
  const yolVar = (px, pz) => { for (let r = 3; r <= yolaYakin; r += 1.5) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (zemin?.yolUstunde?.(px + Math.cos(a) * r, pz + Math.sin(a) * r)) return true; } return false; };
  for (let r = uzak; r <= enCok; r += 2.5) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + r * 0.41, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (bos(px, pz) && (!yolaYakin || yolVar(px, pz))) return { x: px, z: pz };
  }
  return { x, z };
}

export function isNoktalariKur(ctx, { sahne, zemin, mobil = false, bildir = () => {} } = {}) {
  const kayit = new Map(); // id → nokta { id, tur: 'koy'|'kasaba', ad, alt, x, z, yon, isler: [is…], koyId, nesne, etk }
  const dinleyiciler = new Set();
  const haber = () => { for (const f of dinleyiciler) { try { f(); } catch {} } };
  const E = () => ctx.ekonomi;

  // ---- satırlar: bir noktadaki işler, ücret ve kilit ----
  function satir(n, is) {
    const b = IS_BILGI[is]; if (!b) return null;
    const e = E(), t = IS_ARAC[is];
    const aracVar = !e || e.isAcikMi(is), mevsimDisi = !!b.mevsim && (ctx.hava?.durum?.()?.mevsim ?? b.mevsim) !== b.mevsim; // kış erzağı yalnız kışın
    const acik = !b.yakinda && aracVar && !mevsimDisi;
    return {
      is, ad: b.ad, ikon: b.ikon, ucret: b.ucret(n), nasil: typeof b.nasil === 'function' ? b.nasil(n) : b.nasil, yakinda: !!b.yakinda, acik,
      gerekli: b.gerekli ? b.gerekli() : t && e ? e.ad(t.oner) : null,
      fiyat: t && e ? e.fiyat(t.oner) : null,
      mesaj: acik || b.yakinda ? null : [mevsimDisi ? 'Yalnız kışın açılır (yollar karla kapanınca; başlangıçta mevsimi Kış seçebilirsin).' : null, aracVar ? null : e?.isMesaji?.(is) ?? null].filter(Boolean).join(' ') || null,
    };
  }
  const satirlar = (n) => n.isler.map((is) => satir(n, is)).filter(Boolean);

  // ---- işi başlatma: ilgili modülü çağırır ----
  const arabaTuru = () => ctx.d?.araba?.tur;
  const BASLAT = {
    taksi: () => {
      ctx.taksi?.vardiyaAc?.();
      bildir(['sedan', 'taksi'].includes(arabaTuru()) ? 'Vardiya açık: taksine bin (F), kaldırımda el kaldıran müşteriyi al' : 'Vardiya açık: Garaj’dan (K) taksini ya da eski taksini seç, müşteri bekle');
    },
    tasima: (n) => {
      ctx.tasima?.isAc?.(n.koyId);
      bildir(['kamyonet', 'panelvan'].includes(arabaTuru()) ? 'Taşıma işleri açıldı: teklifler üst kartta (1/2/3)' : 'Taşıma işleri açıldı: kamyonete (ya da panelvana) bin, teklifler üst kartta çıkar');
    },
    yolcu: (n) => {
      const d = ctx.sofor?.durak?.();
      if (d && ctx.nav?.hedefAyarla && Math.hypot(d.x - n.x, d.z - n.z) > 80) ctx.nav.hedefAyarla({ x: d.x, z: d.z, ad: 'Köy minibüs durağı' });
      bildir('Yolcu seferi: minibüs durağında köy minibüsüne bin (F); durakta dur, 1/2/3 ile sefer seç');
    },
    tarla: (n) => ctx.tarla?.koyIsiBaslat?.(n.koyId, 'tarla'),
    hasat: (n) => ctx.tarla?.koyIsiBaslat?.(n.koyId, 'hasat'),
    av: () => ctx.avaCik?.(),
    cay: () => ctx.gorevler?.baslat?.('cay'),
    kis: (n) => ctx.erzak?.isAc?.(n), // erzak.js: depo siparişleri açar; köy tahtası depoya yön verir
    cekme: () => ctx.kurtarma?.isAc?.(), // kurtarma.js: çağrılar üst kartta
  };
  function baslat(n, is) {
    const s = satir(n, is); if (!s) return false;
    if (s.yakinda) { bildir(`${s.ad}: yakında`); return false; }
    if (!s.acik) { bildir(s.mesaj ?? 'Bu iş şimdilik kilitli'); return false; }
    const f = BASLAT[is]; if (!f) return false;
    f(n); return true;
  }

  // ---- pano (DOM) ----
  let pano = null, acikNokta = null, izleyici = 0;
  function panoYap() {
    pano = document.createElement('div'); pano.id = 'isPano';
    Object.assign(pano.style, { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 9, display: 'none', width: 'min(440px, 92vw)', maxHeight: '80vh', overflowY: 'auto', padding: '12px 14px', background: 'rgba(30,24,19,0.94)', border: '2px solid #e2b74a', borderRadius: '10px', color: '#f4ead6', font: '14px/1.35 system-ui, sans-serif', boxShadow: '0 8px 30px rgba(0,0,0,0.5)' });
    document.body.appendChild(pano);
    pano.addEventListener('click', (e) => {
      if (e.target.closest('[data-kapat]')) { kapat(); return; }
      const b = e.target.closest('[data-bas]'); if (!b || !acikNokta) return;
      if (baslat(acikNokta, b.dataset.bas)) kapat(); else ciz();
    });
  }
  function ciz() {
    if (!pano || !acikNokta) return;
    const n = acikNokta, e = E();
    const kart = (s) => {
      const durum = s.yakinda ? '<span style="color:#b9a98a">yakında</span>'
        : s.acik ? `<button type="button" data-bas="${s.is}" style="margin-top:6px;min-height:32px;padding:3px 16px;border-radius:6px;border:1px solid #e2b74a;background:#e2b74a;color:#2b211a;font-weight:700;cursor:pointer">Başla</button>`
        : `<div style="margin-top:4px;color:#ff9d8a">🔒 ${s.mesaj ?? ''}</div>`;
      return `<div style="padding:8px 0;border-top:1px solid rgba(226,183,74,0.25);${s.acik || s.yakinda ? '' : 'opacity:0.92'}">` +
        `<div style="display:flex;justify-content:space-between;gap:8px"><b>${s.ikon} ${s.ad}</b><span style="color:#ffe7a8;text-align:right">${s.ucret}</span></div>` +
        `<div style="color:#cdbf9f;font-size:12px">${s.nasil}${s.gerekli ? ` · gereken: ${s.gerekli}` : ''}</div>${durum}</div>`;
    };
    pano.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px;color:#ffe7a8">📋 ${n.ad}</b><button type="button" data-kapat style="border:0;background:none;color:#f4ead6;font-size:20px;cursor:pointer">✕</button></div>` +
      `<div style="color:#cdbf9f;font-size:12px;margin-bottom:2px">${n.alt ?? 'İş tahtası'}${e ? ` · bakiye ${TL(e.para())}` : ''}</div>` + satirlar(n).map(kart).join('');
  }
  function ac(id) {
    const n = kayit.get(id); if (!n) return;
    if (!pano) panoYap();
    ekoBagla();
    acikNokta = n; ciz(); pano.style.display = 'block';
    clearInterval(izleyici);
    izleyici = setInterval(() => { // uzaklaşınca ya da yürümeyi bırakınca kapanır
      const k = ctx.kip?.konum?.(); if (!k || Math.hypot(k.x - n.x, k.z - n.z) > GEREKEN_YAKINLIK || ctx.kip.aktifAd !== 'yaya') kapat();
    }, 400);
  }
  function kapat() { acikNokta = null; clearInterval(izleyici); if (pano) pano.style.display = 'none'; }
  // ekonomi sonradan kurulur (ctx.ekonomi): ilk kullanımda dinleyici bağlanır
  let ekoBagli = false;
  const ekoBagla = () => { if (!ekoBagli && ctx.ekonomi?.degisince) { ekoBagli = true; ctx.ekonomi.degisince(() => { if (acikNokta) ciz(); haber(); }); } };

  // ---- tahta ağı ve etkileşim ----
  function yapiKur(id) {
    const n = kayit.get(id); if (!n || n.nesne) return;
    ekoBagla();
    const G = geriBul(); const y = zemin.y(n.x, n.z);
    const grup = new THREE.Group(); grup.name = 'is_tahtasi_' + id;
    const iskelet = new THREE.Mesh(G.iskelet, G.ahsap);
    const lm = new THREE.MeshBasicMaterial({ map: levhaDokusu(n.ad), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    lm.userData.outlineParameters = { visible: false };
    const levha = new THREE.Mesh(G.levha, lm);
    iskelet.castShadow = !mobil; iskelet.frustumCulled = true;
    grup.add(iskelet, levha);
    grup.position.set(n.x, y - 0.05, n.z); grup.rotation.y = n.yon ?? 0;
    sahne.add(grup);
    n.nesne = { grup, lm };
    n.etk = ctx.etkilesim.ekle({
      id: 'is-' + id, x: () => n.x, z: () => n.z, r: 6.5,
      yazi: () => `F · İş tahtası · ${n.ad}`,
      kosul: (c) => c.kip.aktifAd === 'yaya',
      eylem: () => { if (acikNokta === n) kapat(); else ac(id); },
    });
  }
  const geriBul = () => geometriler();
  function yapiKaldir(id) {
    const n = kayit.get(id); if (!n?.nesne) return;
    if (acikNokta === n) kapat();
    n.nesne.grup.removeFromParent(); n.nesne.lm.dispose();
    if (n.etk) ctx.etkilesim.sil(n.etk);
    n.nesne = null; n.etk = null;
  }

  // ---- kayıt defteri ----
  const api = {
    IS_BILGI,
    ekle(n) { // { id, tur, ad, alt?, x, z, yon?, isler, koyId? }
      kayit.set(n.id, { yon: 0, ...n, nesne: null, etk: null }); haber(); return n.id;
    },
    isEkle(id, is) { const n = kayit.get(id); if (n && !n.isler.includes(is)) { n.isler.push(is); haber(); } },
    yerGuncelle(id, x, z, yon) { const n = kayit.get(id); if (!n) return; Object.assign(n, { x, z, yon: yon ?? n.yon }); haber(); },
    bul: (id) => kayit.get(id) ?? null,
    noktalar: () => [...kayit.values()], // harita: hafif liste (satır hesabı yok)
    acikMi: (n) => n.isler.some((is) => !IS_BILGI[is]?.yakinda && (!E() || E().isAcikMi(is))), // en az bir işi açık mı (haritada soluk/canlı)
    yapiKur, yapiKaldir, ac, kapat, satirlar, baslat,
    panoAcikMi: () => !!acikNokta, // (eskiden acikMi adıyla üstteki acikMi(n)'yi eziyordu: haritada bütün iş yerleri soluk görünüyordu)
    // uzaklığa göre sıralı liste (telefon, harita): { ...nokta, uzaklik, satirlar }
    liste(x, z) {
      return [...kayit.values()].map((n) => ({ id: n.id, tur: n.tur, ad: n.ad, alt: n.alt, x: n.x, z: n.z, koyId: n.koyId, uzaklik: Math.hypot(n.x - x, n.z - z), satirlar: satirlar(n) }))
        .sort((a, b) => (a.tur === b.tur ? a.uzaklik - b.uzaklik : a.tur === 'kasaba' ? -1 : 1));
    },
    sayi: () => kayit.size,
    degisince(f) { dinleyiciler.add(f); return () => dinleyiciler.delete(f); },
  };
  return api;
}
