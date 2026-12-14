// Araç Garajı & Seçim Arayüzü (masaüstü ve dokunmatik telefon uyumlu, bağımsız 3B döner önizleme sahnesi).
// Sözleşme: garajKur(ctx, { araclar?, sec(tur, renk, plaka, ek)?, onKapat? }) → { ac(), kapat(), acikMi(), secili(), yokEt() }
// Kayıt: localStorage['agrida_garaj_v2'] = { tur, renk, plaka }
import * as THREE from './lib/three.module.js';
import { ARAC_TURLERI, GARAJ_RENKLERI, aracBilgiAl, aracModeliOlustur, rastgelePlaka } from './araclar-modeller.js';

export const GARAJ_ANAHTAR = 'agrida_garaj_v2';

function plakaBicimle(yazi, yedek = '04 AGR 04') {
  let s = String(yazi ?? '').toUpperCase().replace(/[^0-9A-ZÇĞİÖŞÜ ]/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return yedek;
  if (!s.startsWith('04')) s = '04 ' + s.replace(/^0+/, '').trim();
  return s.slice(0, 12).trim() || yedek;
}

export function garajKayitOku() {
  const varsayilan = { tur: 'sedan', renk: ARAC_TURLERI[0].varsayilanRenk, plaka: '04 AGR 04' };
  if (typeof localStorage === 'undefined') return varsayilan;
  try {
    const ham = localStorage.getItem(GARAJ_ANAHTAR);
    if (!ham) return varsayilan;
    const v = JSON.parse(ham);
    const bilgi = aracBilgiAl(v?.tur);
    return {
      tur: bilgi.tur,
      renk: typeof v?.renk === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.renk) ? v.renk : bilgi.varsayilanRenk,
      plaka: plakaBicimle(v?.plaka, bilgi.varsayilanPlaka),
    };
  } catch {
    return varsayilan;
  }
}

export function garajKayitYaz(veri) {
  if (typeof localStorage === 'undefined') return;
  try {
    const bilgi = aracBilgiAl(veri?.tur);
    const kayit = {
      tur: bilgi.tur,
      renk: typeof veri?.renk === 'string' ? veri.renk : bilgi.varsayilanRenk,
      plaka: plakaBicimle(veri?.plaka, bilgi.varsayilanPlaka),
    };
    localStorage.setItem(GARAJ_ANAHTAR, JSON.stringify(kayit));
  } catch {
    // depolama kapalıysa sessiz geç
  }
}

const STIL_ID = 'agrida-garaj-stil';
const STIL_CSS = `
.ag-garaj{position:fixed;inset:0;z-index:9000;display:none;background:radial-gradient(circle at 34% 48%,#2a2f39 0%,#14171d 68%,#0c0e13 100%);color:#f2efe8;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}
.ag-garaj.acik{display:flex}
.ag-g-sahne{position:relative;flex:1 1 auto;min-width:0;height:100%;overflow:hidden;cursor:grab}
.ag-g-sahne:active{cursor:grabbing}
.ag-g-sahne canvas{display:block;width:100%;height:100%}
.ag-g-ust{position:absolute;top:16px;left:18px;right:18px;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none;gap:12px}
.ag-g-baslik{background:rgba(15,18,24,.72);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.11);border-radius:12px;padding:10px 14px;max-width:420px}
.ag-g-etiket{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#f0b24a;font-weight:700}
.ag-g-ad{font-size:22px;font-weight:800;line-height:1.18;margin-top:2px;color:#fff}
.ag-g-acik{font-size:12.5px;color:#c7cbd4;margin-top:4px;line-height:1.35}
.ag-g-ipucu{background:rgba(15,18,24,.66);border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:6px 12px;font-size:12px;color:#c9cdd6;white-space:nowrap}
.ag-g-alt{position:absolute;left:18px;right:18px;bottom:16px;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;pointer-events:none}
.ag-g-ozellik{background:rgba(15,18,24,.76);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.11);border-radius:12px;padding:10px 14px;display:grid;grid-template-columns:repeat(2,minmax(125px,155px));gap:7px 14px}
.ag-g-cubuk{display:flex;flex-direction:column;gap:3px}
.ag-g-cubuk-ust{display:flex;justify-content:space-between;font-size:11px;color:#cfd4de}
.ag-g-cubuk-ust b{color:#fff;font-weight:700}
.ag-g-iz{height:5px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}
.ag-g-dolgu{height:100%;border-radius:99px;background:linear-gradient(90deg,#d9822b,#f4c44e);transition:width .25s ease}
.ag-g-ek-btn{pointer-events:auto;min-height:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(240,178,74,.45);background:rgba(22,26,34,.86);color:#f7d188;font-size:13px;font-weight:700;cursor:pointer;transition:background .15s,transform .1s}
.ag-g-ek-btn:hover{background:rgba(42,48,62,.95)}
.ag-g-ek-btn:active{transform:scale(.97)}
.ag-g-ek-btn.aktif{background:#e49b2e;color:#14161b;border-color:#f6c76b}

.ag-g-panel{width:348px;flex:0 0 348px;height:100%;background:rgba(15,18,24,.94);border-left:1px solid rgba(255,255,255,.11);display:flex;flex-direction:column;overflow:hidden}
.ag-g-p-ust{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.09);flex:0 0 auto}
.ag-g-p-ust h2{margin:0;font-size:15px;letter-spacing:.08em;text-transform:uppercase;color:#f0b24a;flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ag-g-cuzdan{display:none;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;background:rgba(240,178,74,.16);border:1px solid rgba(240,178,74,.45);color:#ffd982;font-size:13px;font-weight:800;white-space:nowrap}
.ag-g-cuzdan.gorunur{display:inline-flex}
.ag-g-kapat{min-width:44px;min-height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#f2efe8;font-size:18px;font-weight:700;cursor:pointer;display:grid;place-items:center}
.ag-g-kapat:hover{background:rgba(255,255,255,.14)}

.ag-g-liste{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 12px;display:flex;flex-direction:column;gap:7px;touch-action:pan-y}
.ag-g-kart{min-height:52px;width:100%;text-align:left;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.04);color:#eef1f6;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;transition:background .14s,border-color .14s,opacity .14s}
.ag-g-kart:hover{background:rgba(255,255,255,.09)}
.ag-g-kart.kilitli{opacity:.74;background:rgba(255,255,255,.025)}
.ag-g-kart.kilitli:hover{opacity:.92}
.ag-g-kart.secili{opacity:1;background:linear-gradient(135deg,rgba(232,155,44,.22),rgba(232,155,44,.08));border-color:#f0b24a;box-shadow:inset 0 0 0 1px rgba(240,178,74,.35)}
.ag-g-k-ad{font-size:14px;font-weight:700;color:#fff;display:flex;align-items:center;gap:6px}
.ag-g-k-alt{font-size:11.5px;color:#aeb5c2;margin-top:2px}
.ag-g-k-hiz{font-size:12px;font-weight:700;color:#f3c46c;white-space:nowrap;background:rgba(240,178,74,.12);padding:4px 8px;border-radius:7px}
.ag-g-kart.kilitli .ag-g-k-hiz{color:#e6eef8;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.14)}
.ag-g-kart.sahip .ag-g-k-hiz{color:#8ff0b6;background:rgba(46,184,106,.16)}

.ag-g-ayar{flex:0 0 auto;border-top:1px solid rgba(255,255,255,.09);padding:11px 12px 12px;display:flex;flex-direction:column;gap:10px;background:rgba(10,12,17,.6)}
.ag-g-bolum-ad{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#a5adbc;margin-bottom:5px}
.ag-g-renkler{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.ag-g-renk{width:34px;height:34px;border-radius:50%;border:2px solid rgba(255,255,255,.22);cursor:pointer;padding:0;transition:transform .12s,border-color .12s}
.ag-g-renk:hover{transform:scale(1.1)}
.ag-g-renk.secili{border-color:#fff;box-shadow:0 0 0 2px #f0b24a;transform:scale(1.08)}
.ag-g-renk-ozel{width:34px;height:34px;border-radius:50%;border:2px dashed rgba(255,255,255,.35);background:transparent;cursor:pointer;padding:2px}

.ag-g-plaka-satir{display:flex;gap:6px;align-items:center;min-width:0}
.ag-g-plaka-kutu{flex:1 1 auto;min-width:0;display:flex;align-items:center;border-radius:8px;overflow:hidden;border:2px solid #2b303a;background:#f5f4ee;min-height:42px}
.ag-g-plaka-tr{background:#1b479e;color:#fff;font-size:11px;font-weight:800;padding:0 7px;align-self:stretch;display:flex;align-items:flex-end;padding-bottom:5px;flex:0 0 auto}
.ag-g-plaka-in{border:0;outline:0;background:transparent;color:#141414;font-weight:800;font-size:15px;letter-spacing:.05em;padding:6px 8px;width:100%;min-width:0;text-transform:uppercase;font-family:system-ui,sans-serif}
.ag-g-zar{flex:0 0 auto;min-width:44px;min-height:44px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#f2efe8;font-size:13px;font-weight:700;cursor:pointer;padding:0 10px;white-space:nowrap}
.ag-g-zar:hover{background:rgba(255,255,255,.16)}

.ag-g-sec{min-height:48px;width:100%;border:0;border-radius:10px;background:linear-gradient(135deg,#e79c2d,#f4c24d);color:#14161b;font-size:15px;font-weight:800;letter-spacing:.02em;cursor:pointer;box-shadow:0 6px 18px rgba(231,156,45,.28);transition:filter .14s,transform .1s}
.ag-g-sec:hover:not(:disabled){filter:brightness(1.06)}
.ag-g-sec:active:not(:disabled){transform:scale(.98)}
.ag-g-sec.satin-al{background:linear-gradient(135deg,#2da866,#4ad88a);color:#0d1a12;box-shadow:0 6px 18px rgba(45,168,102,.32)}
.ag-g-sec:disabled,.ag-g-sec.yetersiz{background:rgba(255,255,255,.10);color:#9aa3b2;box-shadow:none;cursor:not-allowed}
.ag-g-kutlama{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:20}
.ag-g-parca{position:absolute;top:-14px;width:9px;height:14px;border-radius:2px;opacity:.95;animation:agKonfeti 1.45s cubic-bezier(.16,.7,.35,1) forwards}
@keyframes agKonfeti{0%{transform:translate3d(0,0,0) rotate(0deg);opacity:1}80%{opacity:1}100%{transform:translate3d(var(--dx),78vh,0) rotate(520deg);opacity:0}}
.ag-g-mesaj{position:absolute;top:122px;left:50%;transform:translateX(-50%) scale(.92);padding:9px 18px;border-radius:999px;background:rgba(25,135,84,.94);color:#fff;font-size:14px;font-weight:800;box-shadow:0 8px 26px rgba(0,0,0,.38);pointer-events:none;opacity:0;transition:opacity .2s,transform .2s;z-index:25;white-space:nowrap}
.ag-g-mesaj.acik{opacity:1;transform:translateX(-50%) scale(1)}

/* Yatay telefon ekranı (360–460 px yükseklik) ve dokunmatik cihazlar */
@media (max-height:500px), (max-width:920px){
  .ag-g-ust{top:8px;left:10px;right:10px}
  .ag-g-baslik{padding:7px 10px}
  .ag-g-ad{font-size:16px}
  .ag-g-acik{display:none}
  .ag-g-ipucu{display:none}
  .ag-g-alt{left:10px;right:10px;bottom:8px}
  .ag-g-ozellik{padding:7px 10px;grid-template-columns:repeat(2,minmax(92px,120px));gap:4px 10px}
  .ag-g-panel{width:288px;flex:0 0 288px}
  .ag-g-p-ust{padding:6px 10px}
  .ag-g-liste{padding:6px 8px;gap:5px}
  .ag-g-kart{min-height:44px;padding:6px 9px}
  .ag-g-k-ad{font-size:13px}
  .ag-g-k-alt{font-size:10.5px}
  .ag-g-ayar{padding:7px 9px 8px;gap:6px;overflow-y:auto;max-height:54%}
  .ag-g-renkler{gap:5px}
  .ag-g-renk,.ag-g-renk-ozel{width:26px;height:26px}
  .ag-g-plaka-kutu{min-height:38px}
  .ag-g-plaka-in{font-size:13px;padding:4px 6px}
  .ag-g-zar{min-height:38px;font-size:12px;padding:0 8px}
  .ag-g-sec{min-height:44px;font-size:14px}
  .ag-g-mesaj{top:54px;font-size:12.5px;padding:7px 14px}
}

/* Dikey telefon ekranı */
@media (max-width:620px) and (orientation:portrait){
  .ag-garaj.acik{flex-direction:column}
  .ag-g-sahne{height:44%;flex:0 0 44%}
  .ag-g-panel{width:100%;flex:1 1 56%;border-left:0;border-top:1px solid rgba(255,255,255,.12)}
  .ag-g-ozellik{display:none}
  .ag-g-ayar{max-height:none}
}
`;

function stilEkle() {
  if (typeof document === 'undefined' || document.getElementById(STIL_ID)) return;
  const s = document.createElement('style');
  s.id = STIL_ID;
  s.textContent = STIL_CSS;
  document.head.appendChild(s);
}

function modelSil(model) {
  if (!model?.grup) return;
  const matSet = new Set();
  model.grup.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list) {
        // Plaka CanvasTexture önbellekte tutulur; yalnız malzemeyi bırak
        if (m && !matSet.has(m)) matSet.add(m);
      }
    }
  });
  for (const m of matSet) m.dispose();
}

function aracListesiniDuzenle(araclar) {
  if (!Array.isArray(araclar) || !araclar.length) return ARAC_TURLERI;
  return araclar.map((a) => {
    if (typeof a === 'string') return aracBilgiAl(a);
    const temel = aracBilgiAl(a?.tur);
    return { ...temel, ...a, surusAyar: { ...temel.surusAyar, ...(a?.surusAyar ?? {}) } };
  });
}

export function garajKur(ctx = {}, secenek = {}) {
  const { araclar: hamAraclar, sec, onKapat } = secenek ?? {};
  const liste = aracListesiniDuzenle(hamAraclar);
  let kayit = garajKayitOku();
  if (!liste.some((a) => a.tur === kayit.tur)) {
    kayit = { tur: liste[0].tur, renk: liste[0].varsayilanRenk, plaka: liste[0].varsayilanPlaka };
  }

  let acik = false;
  let aktifKip = 'garaj'; // 'garaj' | 'galeri'
  let aktifTur = kayit.tur;
  let aktifRenk = kayit.renk;
  let aktifPlaka = kayit.plaka;
  let romorkAcik = false;
  let kapiAcik = false;
  let kapiAnim = 0;
  let kutlamaSure = 0;
  let mesajZaman = 0;

  const tlBicim = (n) => `${Math.max(0, Math.round(Number(n) || 0)).toLocaleString('tr-TR')} ₺`;
  const ekoAl = () => secenek?.ekonomi ?? ctx?.ekonomi ?? null;
  const sahipMi = (tur) => {
    const e = ekoAl();
    if (!e || typeof e.sahipMi !== 'function') return true;
    return !!e.sahipMi(tur);
  };
  const fiyatAl = (tur) => {
    const e = ekoAl();
    if (!e || typeof e.fiyat !== 'function') return 0;
    return Math.max(0, Number(e.fiyat(tur)) || 0);
  };

  // DOM ve 3B sahne durumları (ilk ac() çağrısında tembel kurulur)
  let kok = null;
  let sahneKutu = null;
  let adEl = null, acikEl = null, etiketEl = null, ozellikEl = null, ekBtnEl = null;
  let baslikH2El = null, cuzdanEl = null, secBtnEl = null, kutlamaEl = null, mesajEl = null;
  let listeEl = null, renklerEl = null, ozelRenkIn = null, plakaIn = null;
  let renderer = null, scene = null, camera = null, platformGrup = null, aracKoku = null, pHalkaMat = null, anaIsik = null;
  let aktifModel = null;
  let rafId = 0, sonT = 0;
  let yaw = 0.62, pitch = 0.24, mesafe = 6.2, hedefMesafe = 6.2;
  let surukle = false, sonX = 0, sonY = 0, otoDurakla = 0;

  function sahneKur() {
    if (renderer || !sahneKutu) return;
    const mobil = window.innerWidth < 920 || window.innerHeight < 500;
    renderer = new THREE.WebGLRenderer({ antialias: !mobil, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobil ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !mobil;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sahneKutu.insertBefore(renderer.domElement, sahneKutu.firstChild);

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#191d25');
    scene.fog = new THREE.Fog('#191d25', 14, 34);

    camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80);

    // Sıcak stüdyo 3 nokta ışıklandırması
    const hemi = new THREE.HemisphereLight('#dce8ff', '#3a342c', 1.15);
    scene.add(hemi);

    const ana = new THREE.DirectionalLight('#fff2da', 2.05);
    anaIsik = ana;
    ana.position.set(6.5, 9.5, 7.5);
    if (!mobil) {
      ana.castShadow = true;
      ana.shadow.mapSize.set(1024, 1024);
      ana.shadow.camera.near = 2;
      ana.shadow.camera.far = 26;
      const d = 6.5;
      ana.shadow.camera.left = -d; ana.shadow.camera.right = d;
      ana.shadow.camera.top = d; ana.shadow.camera.bottom = -d;
      ana.shadow.bias = -0.0005;
    }
    scene.add(ana);

    const rim = new THREE.DirectionalLight('#8ab8ff', 0.85);
    rim.position.set(-7, 4.5, -6.5);
    scene.add(rim);

    // Döner beton/asfalt sergi platformu + çevre zemin
    const zemin = new THREE.Mesh(
      new THREE.CircleGeometry(24, 36).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.92, metalness: 0.05 }),
    );
    zemin.position.y = -0.14;
    zemin.receiveShadow = true;
    scene.add(zemin);

    platformGrup = new THREE.Group();
    const pDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(4.45, 4.65, 0.14, 48),
      new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.78, metalness: 0.12 }),
    );
    pDisk.position.y = -0.07;
    pDisk.receiveShadow = true;
    platformGrup.add(pDisk);

    pHalkaMat = new THREE.MeshBasicMaterial({ color: '#f0b24a' });
    const pHalka = new THREE.Mesh(
      new THREE.RingGeometry(4.32, 4.44, 64).rotateX(-Math.PI / 2),
      pHalkaMat,
    );
    pHalka.position.y = 0.003;
    platformGrup.add(pHalka);

    const icHalka = new THREE.Mesh(
      new THREE.RingGeometry(3.25, 3.29, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#555d6d' }),
    );
    icHalka.position.y = 0.002;
    platformGrup.add(icHalka);

    aracKoku = new THREE.Group();
    platformGrup.add(aracKoku);
    scene.add(platformGrup);

    boyutla();
  }

  function boyutla() {
    if (!renderer || !camera || !sahneKutu) return;
    const w = Math.max(120, sahneKutu.clientWidth);
    const h = Math.max(120, sahneKutu.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function kameraMesafesiniHesapla() {
    if (!aktifModel?.grup) { hedefMesafe = 6.2; return; }
    const box = new THREE.Box3().setFromObject(aktifModel.grup);
    const size = new THREE.Vector3();
    box.getSize(size);
    const r = Math.max(size.x, size.y * 1.15, size.z) * 0.5;
    hedefMesafe = Math.max(4.8, Math.min(11.5, r * 2.55 + 1.3));
  }

  function onizlemeYukle(tur) {
    const bilgi = liste.find((a) => a.tur === tur) ?? liste[0];
    aktifTur = bilgi.tur;
    kapiAcik = false;
    kapiAnim = 0;

    if (aktifModel) {
      aracKoku.remove(aktifModel.grup);
      modelSil(aktifModel);
      aktifModel = null;
    }

    const mobil = typeof window !== 'undefined' && (window.innerWidth < 920 || window.innerHeight < 500);
    aktifModel = aracModeliOlustur(aktifTur, {
      renk: aktifRenk,
      plaka: aktifPlaka,
      mobil,
      romork: aktifTur === 'traktor' && romorkAcik,
    });
    // Platform merkezine oturt (römorklu traktör uzunsa Z ortalansın)
    const box = new THREE.Box3().setFromObject(aktifModel.grup);
    const cz = (box.min.z + box.max.z) * 0.5;
    aktifModel.grup.position.set(0, -box.min.y, -cz);
    aracKoku.add(aktifModel.grup);

    kameraMesafesiniHesapla();
    mesafe = hedefMesafe;
    arayuzGuncelle(bilgi);
  }

  function kutlamaYap(aracAdi) {
    kutlamaSure = 1.6;
    otoDurakla = 0;
    if (kutlamaEl) {
      kutlamaEl.innerHTML = '';
      const renkler = ['#f4c24d', '#4ad88a', '#f26b4e', '#6cb6ff', '#ffffff', '#ffd966'];
      for (let i = 0; i < 28; i++) {
        const p = document.createElement('span');
        p.className = 'ag-g-parca';
        p.style.left = `${14 + Math.random() * 72}%`;
        p.style.background = renkler[i % renkler.length];
        p.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 220)}px`);
        p.style.animationDelay = `${(Math.random() * 0.28).toFixed(2)}s`;
        kutlamaEl.appendChild(p);
      }
    }
    if (mesajEl) {
      mesajEl.textContent = `Hayırlı olsun! ${aracAdi} artık senin.`;
      mesajEl.classList.add('acik');
      clearTimeout(mesajZaman);
      mesajZaman = setTimeout(() => mesajEl?.classList.remove('acik'), 2400);
    }
  }

  function arayuzGuncelle(bilgi) {
    if (!kok) return;
    const eko = ekoAl();
    const sahip = sahipMi(bilgi.tur);
    const fiyat = fiyatAl(bilgi.tur);
    const para = eko && typeof eko.para === 'function' ? Number(eko.para()) || 0 : 0;

    if (baslikH2El) baslikH2El.textContent = aktifKip === 'galeri' ? 'Oto Galeri' : 'Garaj · Doğubayazıt';
    if (cuzdanEl) {
      if (eko && typeof eko.para === 'function') {
        cuzdanEl.textContent = tlBicim(para);
        cuzdanEl.classList.add('gorunur');
      } else {
        cuzdanEl.classList.remove('gorunur');
      }
    }

    etiketEl.textContent = `${aktifKip === 'galeri' ? 'OTO GALERİ' : 'GARAJ'} · ${bilgi.etiket ?? 'ARAÇ'}`;
    adEl.textContent = bilgi.ad;
    acikEl.textContent = bilgi.aciklama ?? '';

    // Kart vurgusu, kilit ve fiyat rozetleri
    for (const el of listeEl.querySelectorAll('.ag-g-kart')) {
      const t = el.dataset.tur;
      const a = liste.find((q) => q.tur === t) ?? bilgi;
      const aSahip = sahipMi(t);
      const aFiyat = fiyatAl(t);
      el.classList.toggle('secili', t === bilgi.tur);
      el.classList.toggle('kilitli', !!eko && !aSahip);
      el.classList.toggle('sahip', !!eko && aSahip);
      const adSpan = el.querySelector('.ag-g-k-ad');
      const rozet = el.querySelector('.ag-g-k-hiz');
      if (adSpan) adSpan.textContent = (!aSahip && eko) ? `🔒 ${a.ad}` : a.ad;
      if (rozet) {
        if (eko && !aSahip) rozet.textContent = tlBicim(aFiyat);
        else if (eko && aSahip) rozet.textContent = 'Sahip';
        else rozet.textContent = `${Math.round(a.surusAyar.maxHiz * 3.6)} km/sa`;
      }
    }

    // Ana işlem düğmesi (Satın al / Eksik TL / Aracı seç)
    if (secBtnEl) {
      secBtnEl.classList.remove('satin-al', 'yetersiz');
      if (!eko || sahip) {
        secBtnEl.disabled = false;
        secBtnEl.textContent = eko ? 'Aracı Seç' : 'Aracı Seç ve Çık';
      } else if (para >= fiyat) {
        secBtnEl.disabled = false;
        secBtnEl.classList.add('satin-al');
        secBtnEl.textContent = `Satın al · ${tlBicim(fiyat)}`;
      } else {
        secBtnEl.disabled = true;
        secBtnEl.classList.add('yetersiz');
        secBtnEl.textContent = `Eksik ${tlBicim(fiyat - para)}`;
      }
    }

    // Renk vurgusu
    for (const el of renklerEl.querySelectorAll('.ag-g-renk')) {
      el.classList.toggle('secili', el.dataset.hex.toLowerCase() === aktifRenk.toLowerCase());
    }
    ozelRenkIn.value = /^#[0-9a-fA-F]{6}$/.test(aktifRenk) ? aktifRenk : bilgi.varsayilanRenk;
    if (document.activeElement !== plakaIn) plakaIn.value = aktifPlaka;

    // Özellik çubukları
    const s = aktifModel?.surusAyar ?? bilgi.surusAyar;
    const kmh = Math.round(s.maxHiz * 3.6);
    const satirlar = [
      ['Azami Hız', `${kmh} km/sa`, Math.min(100, (s.maxHiz / 33) * 100)],
      ['Hızlanma', `${s.ivme.toFixed(1)}`, Math.min(100, (s.ivme / 11) * 100)],
      ['Frenleme', `${s.fren.toFixed(1)}`, Math.min(100, (s.fren / 19) * 100)],
      ['Ağırlık', `${s.agirlik} kg`, Math.min(100, (s.agirlik / 3500) * 100)],
    ];
    ozellikEl.innerHTML = satirlar.map(([k, v, y]) =>
      `<div class="ag-g-cubuk"><div class="ag-g-cubuk-ust"><span>${k}</span><b>${v}</b></div><div class="ag-g-iz"><div class="ag-g-dolgu" style="width:${Math.round(y)}%"></div></div></div>`,
    ).join('');

    // Araca özel etkileşim düğmesi (minibüs kapısı / traktör römorku)
    if (bilgi.tur === 'minibus') {
      ekBtnEl.style.display = 'inline-flex';
      ekBtnEl.style.alignItems = 'center';
      ekBtnEl.textContent = kapiAcik ? 'Sürgülü Kapıyı Kapat' : 'Sürgülü Kapıyı Aç';
      ekBtnEl.classList.toggle('aktif', kapiAcik);
    } else if (bilgi.tur === 'traktor') {
      ekBtnEl.style.display = 'inline-flex';
      ekBtnEl.style.alignItems = 'center';
      ekBtnEl.textContent = romorkAcik ? 'Römork: Takılı' : 'Römork Tak';
      ekBtnEl.classList.toggle('aktif', romorkAcik);
    } else {
      ekBtnEl.style.display = 'none';
    }
  }

  function domKur() {
    if (kok || typeof document === 'undefined') return;
    stilEkle();
    kok = document.createElement('div');
    kok.className = 'ag-garaj';
    kok.id = 'agridaGaraj';
    kok.setAttribute('role', 'dialog');
    kok.setAttribute('aria-label', 'Araç Garajı');

    kok.innerHTML = `
      <div class="ag-g-sahne">
        <div class="ag-g-ust">
          <div class="ag-g-baslik">
            <div class="ag-g-etiket">GARAJ</div>
            <div class="ag-g-ad">Eski Tip Sedan</div>
            <div class="ag-g-acik"></div>
          </div>
          <div class="ag-g-ipucu">Sürükle · Döndür</div>
        </div>
        <div class="ag-g-alt">
          <div class="ag-g-ozellik"></div>
          <button type="button" class="ag-g-ek-btn" style="display:none"></button>
        </div>
        <div class="ag-g-kutlama"></div>
        <div class="ag-g-mesaj"></div>
      </div>
      <aside class="ag-g-panel">
        <div class="ag-g-p-ust">
          <h2>Garaj · Doğubayazıt</h2>
          <span class="ag-g-cuzdan" aria-label="Cüzdan">0 ₺</span>
          <button type="button" class="ag-g-kapat" aria-label="Garajı kapat">✕</button>
        </div>
        <div class="ag-g-liste"></div>
        <div class="ag-g-ayar">
          <div>
            <div class="ag-g-bolum-ad">Boya Rengi</div>
            <div class="ag-g-renkler"></div>
          </div>
          <div>
            <div class="ag-g-bolum-ad">Plaka (04 Ağrı)</div>
            <div class="ag-g-plaka-satir">
              <div class="ag-g-plaka-kutu">
                <span class="ag-g-plaka-tr">TR</span>
                <input type="text" class="ag-g-plaka-in" maxlength="12" autocomplete="off" spellcheck="false" aria-label="Araç plakası" />
              </div>
              <button type="button" class="ag-g-zar" title="Rastgele 04 plaka üret">Rastgele</button>
            </div>
          </div>
          <button type="button" class="ag-g-sec">Aracı Seç ve Çık</button>
        </div>
      </aside>
    `;

    sahneKutu = kok.querySelector('.ag-g-sahne');
    etiketEl = kok.querySelector('.ag-g-etiket');
    adEl = kok.querySelector('.ag-g-ad');
    acikEl = kok.querySelector('.ag-g-acik');
    ozellikEl = kok.querySelector('.ag-g-ozellik');
    ekBtnEl = kok.querySelector('.ag-g-ek-btn');
    baslikH2El = kok.querySelector('.ag-g-p-ust h2');
    cuzdanEl = kok.querySelector('.ag-g-cuzdan');
    secBtnEl = kok.querySelector('.ag-g-sec');
    kutlamaEl = kok.querySelector('.ag-g-kutlama');
    mesajEl = kok.querySelector('.ag-g-mesaj');
    listeEl = kok.querySelector('.ag-g-liste');
    renklerEl = kok.querySelector('.ag-g-renkler');
    plakaIn = kok.querySelector('.ag-g-plaka-in');

    // Araç listesi kartları
    for (const a of liste) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ag-g-kart';
      b.dataset.tur = a.tur;
      const kmh = Math.round(a.surusAyar.maxHiz * 3.6);
      b.innerHTML = `<div><div class="ag-g-k-ad">${a.ad}</div><div class="ag-g-k-alt">${a.etiket ?? ''} · ${a.surusAyar.agirlik} kg</div></div><span class="ag-g-k-hiz">${kmh} km/sa</span>`;
      b.addEventListener('click', () => {
        aktifRenk = a.varsayilanRenk;
        if (a.tur === 'taksi' && !aktifPlaka.startsWith('04 T ')) aktifPlaka = rastgelePlaka('T');
        onizlemeYukle(a.tur);
      });
      listeEl.appendChild(b);
    }

    // Renk düğmeleri + özel renk seçici
    for (const r of GARAJ_RENKLERI) {
      const rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'ag-g-renk';
      rb.dataset.hex = r.hex;
      rb.title = r.ad;
      rb.setAttribute('aria-label', r.ad);
      rb.style.background = r.hex;
      rb.addEventListener('click', () => {
        aktifRenk = r.hex;
        aktifModel?.renkAyarla(aktifRenk);
        arayuzGuncelle(aracBilgiAl(aktifTur));
      });
      renklerEl.appendChild(rb);
    }
    ozelRenkIn = document.createElement('input');
    ozelRenkIn.type = 'color';
    ozelRenkIn.className = 'ag-g-renk-ozel';
    ozelRenkIn.title = 'Özel renk';
    ozelRenkIn.setAttribute('aria-label', 'Özel renk');
    ozelRenkIn.addEventListener('input', () => {
      aktifRenk = ozelRenkIn.value;
      aktifModel?.renkAyarla(aktifRenk);
      for (const el of renklerEl.querySelectorAll('.ag-g-renk')) el.classList.remove('secili');
    });
    renklerEl.appendChild(ozelRenkIn);

    // Plaka girişi + rastgele 04 plaka düğmesi
    plakaIn.addEventListener('input', () => {
      const ham = plakaIn.value.toUpperCase().replace(/[^0-9A-ZÇĞİÖŞÜ ]/g, '').slice(0, 12);
      if (plakaIn.value !== ham) plakaIn.value = ham;
      aktifPlaka = plakaBicimle(ham, aracBilgiAl(aktifTur).varsayilanPlaka);
      aktifModel?.plakaAyarla(aktifPlaka);
    });
    plakaIn.addEventListener('blur', () => {
      plakaIn.value = aktifPlaka;
    });
    kok.querySelector('.ag-g-zar').addEventListener('click', () => {
      aktifPlaka = rastgelePlaka(aktifTur === 'taksi' ? 'T' : '');
      plakaIn.value = aktifPlaka;
      aktifModel?.plakaAyarla(aktifPlaka);
    });

    // Araca özel önizleme düğmesi (minibüs kapısı / traktör römorku)
    ekBtnEl.addEventListener('click', () => {
      if (aktifTur === 'minibus') {
        kapiAcik = !kapiAcik;
        arayuzGuncelle(aracBilgiAl(aktifTur));
      } else if (aktifTur === 'traktor') {
        romorkAcik = !romorkAcik;
        aktifModel?.romorkAyarla?.(romorkAcik);
        // Yeni sınırlayıcı kutuya göre merkezle ve kamerayı uzaklaştır/yaklaştır
        if (aktifModel?.grup) {
          aktifModel.grup.position.set(0, 0, 0);
          const box = new THREE.Box3().setFromObject(aktifModel.grup);
          aktifModel.grup.position.set(0, -box.min.y, -(box.min.z + box.max.z) * 0.5);
          kameraMesafesiniHesapla();
        }
        arayuzGuncelle(aracBilgiAl(aktifTur));
      }
    });

    // Kapat ve Satın al / Seç düğmeleri
    kok.querySelector('.ag-g-kapat').addEventListener('click', () => kapat());
    secBtnEl.addEventListener('click', () => {
      const eko = ekoAl();
      const bilgi = aracBilgiAl(aktifTur);
      if (eko && !sahipMi(aktifTur)) {
        if (typeof eko.satinAl === 'function' && eko.satinAl(aktifTur)) {
          kutlamaYap(bilgi.ad);
          arayuzGuncelle(bilgi);
        } else {
          arayuzGuncelle(bilgi);
        }
        return;
      }
      aktifPlaka = plakaBicimle(plakaIn.value, bilgi.varsayilanPlaka);
      const secim = { tur: aktifTur, renk: aktifRenk, plaka: aktifPlaka };
      garajKayitYaz(secim);
      kayit = secim;
      sec?.(secim.tur, secim.renk, secim.plaka, { romork: aktifTur === 'traktor' && romorkAcik, surusAyar: aktifModel?.surusAyar });
      kapat();
    });

    // Fare & dokunmatik döndürme (3B önizleme)
    sahneKutu.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      surukle = true;
      sonX = e.clientX;
      sonY = e.clientY;
      otoDurakla = 2.8;
      sahneKutu.setPointerCapture?.(e.pointerId);
    });
    sahneKutu.addEventListener('pointermove', (e) => {
      if (!surukle) return;
      const dx = e.clientX - sonX, dy = e.clientY - sonY;
      sonX = e.clientX; sonY = e.clientY;
      yaw -= dx * 0.009;
      pitch = Math.max(0.08, Math.min(0.85, pitch + dy * 0.006));
      otoDurakla = 2.8;
    });
    const birak = () => { surukle = false; };
    sahneKutu.addEventListener('pointerup', birak);
    sahneKutu.addEventListener('pointercancel', birak);

    // Oyun klavye tuşlarıyla çakışmasın
    kok.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        kapat();
      } else {
        e.stopPropagation();
      }
    });

    document.body.appendChild(kok);
  }

  function pencereBoyut() {
    if (acik) boyutla();
  }

  function tusDinle(e) {
    if (!acik) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      kapat();
    }
  }

  function dongu(t) {
    if (!acik) return;
    rafId = requestAnimationFrame(dongu);
    const dt = sonT ? Math.min(0.05, (t - sonT) / 1000) : 0.016;
    sonT = t;

    if (kutlamaSure > 0) {
      kutlamaSure = Math.max(0, kutlamaSure - dt);
      const nabiz = Math.sin(kutlamaSure * 14) * 0.5 + 0.5;
      yaw += dt * 1.45;
      if (pHalkaMat) pHalkaMat.color.set(nabiz > 0.5 ? '#5af09d' : '#ffe37a');
      if (anaIsik) anaIsik.intensity = 2.05 + nabiz * 0.9;
      if (kutlamaSure === 0) {
        if (pHalkaMat) pHalkaMat.color.set('#f0b24a');
        if (anaIsik) anaIsik.intensity = 2.05;
      }
    } else if (otoDurakla > 0) otoDurakla = Math.max(0, otoDurakla - dt);
    else yaw += dt * 0.34;

    mesafe += (hedefMesafe - mesafe) * Math.min(1, dt * 6);

    // Minibüs sürgülü kapısı yumuşak açılsın/kapansın
    if (aktifTur === 'minibus' && aktifModel?.kapiAc) {
      const hedef = kapiAcik ? 1 : 0;
      if (Math.abs(hedef - kapiAnim) > 0.002) {
        kapiAnim += Math.sign(hedef - kapiAnim) * Math.min(Math.abs(hedef - kapiAnim), dt * 1.8);
        aktifModel.kapiAc(kapiAnim);
      }
    }

    const rYatay = Math.cos(pitch) * mesafe;
    camera.position.set(
      Math.sin(yaw) * rYatay,
      0.95 + Math.sin(pitch) * mesafe,
      Math.cos(yaw) * rYatay,
    );
    camera.lookAt(0, 0.92, 0);
    renderer.render(scene, camera);
  }

  function ac(baslangic = null) {
    if (typeof document === 'undefined') return;
    domKur();
    sahneKur();
    kayit = garajKayitOku();
    aktifKip = baslangic?.kip === 'galeri' ? 'galeri' : 'garaj';
    if (baslangic?.tur) {
      aktifTur = baslangic.tur;
    } else if (aktifKip === 'galeri' && ekoAl()) {
      const kilitliIlk = liste.find((a) => !sahipMi(a.tur));
      aktifTur = kilitliIlk?.tur ?? kayit.tur;
    } else {
      aktifTur = kayit.tur;
    }
    const bilgi = aracBilgiAl(aktifTur);
    aktifRenk = baslangic?.renk ?? (aktifTur === kayit.tur ? kayit.renk : bilgi.varsayilanRenk);
    aktifPlaka = plakaBicimle(baslangic?.plaka ?? (aktifTur === kayit.tur ? kayit.plaka : bilgi.varsayilanPlaka), bilgi.varsayilanPlaka);

    acik = true;
    kok.classList.add('acik');
    boyutla();
    onizlemeYukle(aktifTur);

    window.addEventListener('resize', pencereBoyut);
    window.addEventListener('keydown', tusDinle, true);
    sonT = 0;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(dongu);
  }

  function kapat() {
    if (!acik) return;
    acik = false;
    cancelAnimationFrame(rafId);
    rafId = 0;
    kok?.classList.remove('acik');
    window.removeEventListener('resize', pencereBoyut);
    window.removeEventListener('keydown', tusDinle, true);
    onKapat?.();
  }

  function yokEt() {
    kapat();
    if (aktifModel) {
      aracKoku?.remove(aktifModel.grup);
      modelSil(aktifModel);
      aktifModel = null;
    }
    renderer?.dispose();
    renderer = null;
    kok?.remove();
    kok = null;
  }

  return {
    ac,
    kapat,
    acikMi: () => acik,
    secili: () => ({ ...kayit }),
    yokEt,
  };
}
