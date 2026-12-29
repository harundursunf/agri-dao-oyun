// Araç Garajı & Oto Galeri: araç seçim ekranı (masaüstü ve yatay telefon; kendi 3B stüdyo sahnesi, kendi çizicisi).
// Sözleşme: garajKur(ctx, { araclar?, sec(tur, renk, plaka, ek)?, onKapat?, ekonomi? }) → { ac(baslangic?), kapat(), acikMi(), secili(), yokEt() }
//   ac({ kip: 'garaj' | 'galeri', tur?, renk?, plaka? }) · ekonomi: ctx.ekonomi (para, sahipMi, fiyat, satinAl, degisince)
// Kayıt: localStorage['agrida_garaj_v2'] = { tur, renk, plaka }
// Tasarım (2026-12-18, kullanıcı seçti): koyu showroom; tavandaki ışık şeritleri boyada parlar, cilalı zeminde yansıma (ayna kopya,
// yalnız alt yarısı) ve temas gölgesi; araba döner tablada (kamera sabit, ışık sabit). Solda sınıf, büyük ad, değerler ve boya;
// altta küçük resimli araç şeridi (resimler aynı stüdyoda, açılışta kare kare çizilir ve saklanır); sağ altta plaka ve tek eylem düğmesi.
// Oyunun kendi çizimi garaj açıkken durur (ornek.js), bu yüzden yansıma için ikinci geçiş ve kenar yumuşatma telefonda da açık.
import * as THREE from './lib/three.module.js';
import { PROFIL } from './stiller/ortak.js';
import { ILCE_AD } from './ilce.js';
import { ARAC_TURLERI, GARAJ_RENKLERI, aracBilgiAl, aracModeliOlustur, rastgelePlaka } from './araclar-modeller.js';
import { aracKaydet, aracBirak } from './arac-birak.js';

export const GARAJ_ANAHTAR = 'agrida_garaj_v2';

function plakaBicimle(yazi, yedek = '04 AGR 04') {
  let s = String(yazi ?? '').toUpperCase().replace(/[^0-9A-ZÇĞİÖŞÜ ]/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return yedek;
  if (!s.startsWith('04')) s = '04 ' + s.replace(/^0+/, '').trim();
  return s.slice(0, 12).trim() || yedek;
}

export function garajKayitOku() {
  const varsayilan = { tur: 'sedan', renk: ARAC_TURLERI[0].varsayilanRenk, plaka: '04 AGR 04' };
  try { // site verisi kapalı tarayıcıda localStorage'ın adını anmak bile hata verir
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

// Kategoriler ve şeritteki sıra (listede olmayan türler sona eklenir)
const KATEGORI = [
  ['tumu', 'TÜMÜ', null],
  ['oto', 'OTOMOBİL', ['sedan', 'station', 'hatchback', 'taksi', 'sportif', 'makam', 'suv', 'kesif', 'spor', 'luks', 'buyuksuv']],
  ['ticari', 'TİCARİ', ['kamyonet', 'pikap', 'panelvan', 'kamyon', 'minibus', 'otobus']],
  ['motor', 'MOTOSİKLET', ['enduro', 'naked', 'motor', 'hiper']],
  ['tarim', 'TARIM', ['traktor', 'bicerdover']],
];
const SIRA = KATEGORI.flatMap(([, , l]) => l ?? []);
// Sınıf satırına ek (açıklamalardaki gerçek bilgiden)
const SINIF_EK = { station: 'ESKİ USUL · PORT BAGAJ', kesif: 'DÖRT ÇEKER · 4H / 4L', luks: '2+2 GRAN TURİZMO', buyuksuv: 'V8 · DÖRT ÇEKER', sportif: '5 KAPI · OTOMATİK', makam: '4 KAPI · OTOMATİK', pikap: 'ÇİFT KABİN · DÖRT ÇEKER', kamyon: 'KASALI · ARKA ÇİFT TEKER', otobus: '2+1 · 45 YOLCU', suv: 'DÖRT ÇEKER', spor: 'ÜSTÜ AÇIK · İKİ KİŞİLİK', motor: '1000 CC', hiper: 'V4 MOTOR', enduro: '450 CC', naked: '900 CC', taksi: 'ŞEHİR TAKSİSİ' };
const buyuk = (s) => String(s ?? '').toLocaleUpperCase('tr-TR');

const IKON = {
  geri: '<svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
  dondur: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14.2-5M20 12a8 8 0 0 1-14.2 5M18.5 3v4h-4M5.5 21v-4h4"/></svg>',
  kilit: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>',
  tik: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  zar: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.6" cy="8.6" r=".9" fill="currentColor"/><circle cx="15.4" cy="15.4" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="15.4" cy="8.6" r=".9" fill="currentColor"/><circle cx="8.6" cy="15.4" r=".9" fill="currentColor"/></svg>',
};

const STIL_ID = 'agrida-garaj-stil';
const STIL_CSS = `
.ag-garaj{--u:1px;--gfg:#f4f1ea;--gmut:rgba(244,241,234,.6);--galt:var(--alt,#f5b041);position:fixed;inset:0;z-index:9000;display:none;overflow:hidden;
  background:radial-gradient(120% 90% at 56% 40%,#2a2d33 0%,#17191d 42%,#0b0c0e 78%,#070809 100%);color:var(--gfg);font:600 calc(12*var(--u)) var(--yazi);
  user-select:none;-webkit-user-select:none;touch-action:none;-webkit-font-smoothing:antialiased}
.ag-garaj.acik{display:block}
:where(.ag-garaj) button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;text-shadow:none;box-shadow:none;min-height:0;min-width:0}
.ag-garaj svg{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ag-g-sahne{position:absolute;inset:0;cursor:grab;touch-action:none}
.ag-g-sahne:active{cursor:grabbing}
.ag-g-sahne canvas{display:block;width:100%;height:100%;opacity:0;transition:opacity .5s ease}
.ag-g-sahne.hazir canvas{opacity:1}
.ag-g-perde{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(5,6,8,.72) 0%,rgba(5,6,8,.25) 30%,rgba(5,6,8,0) 46%),linear-gradient(0deg,rgba(5,6,8,.78) 0%,rgba(5,6,8,0) 30%)}

.ag-g-ust{position:absolute;left:0;right:0;top:0;height:calc(52*var(--u));display:flex;align-items:center;gap:calc(14*var(--u));padding:0 calc(16*var(--u)) 0 calc(10*var(--u));z-index:3}
.ag-g-geri{width:calc(40*var(--u));height:calc(40*var(--u));display:grid;place-items:center;border-radius:50%;flex:0 0 auto}
.ag-g-geri svg{width:calc(22*var(--u));height:calc(22*var(--u))}
.ag-g-geri:active{background:rgba(255,255,255,.08)}
.ag-g-baslik{display:flex;flex-direction:column;line-height:1;margin-right:calc(10*var(--u));flex:0 0 auto}
.ag-g-baslik small{font:700 calc(9*var(--u)) var(--yazi);letter-spacing:.28em;color:var(--galt)}
.ag-g-baslik b{font:700 calc(21*var(--u)) var(--yaziDar);letter-spacing:.06em;margin-top:calc(3*var(--u));white-space:nowrap}
.ag-g-sekme{display:flex;gap:calc(18*var(--u));align-self:stretch;align-items:stretch;border-left:1px solid rgba(255,255,255,.12);padding-left:calc(18*var(--u));min-width:0;overflow:hidden}
.ag-g-sekme button{position:relative;font:700 calc(10.5*var(--u)) var(--yazi);letter-spacing:.18em;color:var(--gmut);white-space:nowrap}
.ag-g-sekme sup{font-size:.78em;letter-spacing:0;margin-left:3px;opacity:.7;vertical-align:.35em}
.ag-g-sekme button.aktif{color:var(--gfg)}
.ag-g-sekme button.aktif::after{content:'';position:absolute;left:0;right:0;bottom:calc(9*var(--u));height:2px;background:var(--galt)}
.ag-g-bakiye{margin-left:auto;text-align:right;line-height:1;flex:0 0 auto}
.ag-g-bakiye small{display:block;font:700 calc(8.5*var(--u)) var(--yazi);letter-spacing:.28em;color:var(--gmut)}
.ag-g-bakiye b{display:block;font:700 calc(19*var(--u)) var(--yaziDar);letter-spacing:.04em;margin-top:calc(3*var(--u));transition:color .3s}
.ag-g-bakiye.dus b{color:var(--galt)}

.ag-g-bilgi{position:absolute;left:calc(24*var(--u));top:calc(66*var(--u));width:calc(268*var(--u));z-index:2;text-shadow:0 1px 10px rgba(0,0,0,.5);pointer-events:none}
.ag-g-bilgi button,.ag-g-bilgi input{pointer-events:auto}
.ag-g-sinif{font:700 calc(10*var(--u)) var(--yazi);letter-spacing:.26em;color:var(--galt)}
.ag-g-ad{margin:calc(5*var(--u)) 0 0;font:700 calc(40*var(--u))/.92 var(--yaziDar);letter-spacing:.01em}
.ag-g-acik{margin:calc(7*var(--u)) 0 0;font:500 calc(11*var(--u))/1.38 var(--yazi);color:var(--gmut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ag-g-deger{margin-top:calc(14*var(--u));display:grid;gap:calc(8*var(--u))}
.ag-g-dg{display:grid;grid-template-columns:calc(70*var(--u)) 1fr calc(54*var(--u));align-items:center;gap:calc(10*var(--u))}
.ag-g-dg span{font:700 calc(9*var(--u)) var(--yazi);letter-spacing:.2em;color:var(--gmut);white-space:nowrap}
.ag-g-dg .iz{height:3px;background:rgba(255,255,255,.14);position:relative}
.ag-g-dg .iz i{position:absolute;left:0;top:0;bottom:0;background:var(--gfg);transition:width .35s cubic-bezier(.2,.8,.2,1)}
.ag-g-dg .iz i.ust{background:var(--galt)}
.ag-g-dg b{font:700 calc(15*var(--u))/1 var(--yaziDar);text-align:right;letter-spacing:.02em;white-space:nowrap}
.ag-g-dg b em{font:700 calc(8*var(--u)) var(--yazi);font-style:normal;letter-spacing:.14em;color:var(--gmut);margin-left:2px}
.ag-g-boya{margin-top:calc(16*var(--u));display:flex;flex-direction:column;align-items:flex-start;gap:calc(8*var(--u))}
.ag-g-boya>small{font:700 calc(8.5*var(--u)) var(--yazi);letter-spacing:.26em;color:var(--gmut)}
.ag-g-renkler{display:flex;gap:calc(5*var(--u))}
.ag-g-rk{width:calc(17.5*var(--u));height:calc(17.5*var(--u));border-radius:50%;position:relative;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),inset 0 -3px 6px rgba(0,0,0,.25);flex:0 0 auto}
.ag-g-rk::before{content:'';position:absolute;inset:calc(-6*var(--u))}
.ag-g-rk.secili::after{content:'';position:absolute;inset:calc(-4*var(--u));border-radius:50%;border:1.5px solid var(--galt)}
.ag-g-rk.fabrika{display:none}.ag-g-rk.fabrika.var{display:block}
.ag-g-rk.ozel{background:conic-gradient(#e5484d,#f5b041,#3fd47f,#3b82f6,#a855f7,#e5484d);overflow:visible}
.ag-g-rk.ozel input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0}

.ag-g-ipucu{position:absolute;right:calc(20*var(--u));top:calc(62*var(--u));display:flex;align-items:center;gap:6px;font:700 calc(8.5*var(--u)) var(--yazi);letter-spacing:.26em;color:rgba(244,241,234,.42);z-index:2;pointer-events:none;transition:opacity .6s}
.ag-g-ipucu svg{width:calc(14*var(--u));height:calc(14*var(--u))}
.ag-g-ipucu.gizli{opacity:0}

.ag-g-sag{position:absolute;right:calc(20*var(--u));bottom:calc(104*var(--u));display:flex;flex-direction:column;align-items:flex-end;gap:calc(10*var(--u));z-index:2}
.ag-g-ek{height:calc(32*var(--u));padding:0 calc(14*var(--u));border-radius:calc(16*var(--u));background:rgba(14,16,20,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);font:700 calc(10*var(--u)) var(--yazi);letter-spacing:.16em;display:none;align-items:center}
.ag-g-ek.aktif{box-shadow:inset 0 0 0 1px var(--galt);color:var(--galt)}
.ag-g-eylem{display:flex;align-items:stretch;gap:calc(8*var(--u))}
.ag-g-zar{width:calc(40*var(--u));height:calc(40*var(--u));border-radius:4px;display:grid;place-items:center;background:rgba(14,16,20,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.ag-g-zar svg{width:calc(19*var(--u));height:calc(19*var(--u));stroke-width:1.6}
.ag-g-zar:active{background:rgba(255,255,255,.12)}
.ag-g-plaka{display:flex;align-items:stretch;height:calc(40*var(--u));border-radius:4px;overflow:hidden;background:#f3f2ec;box-shadow:0 0 0 1.5px #101114,0 4px 14px rgba(0,0,0,.35);color:#121212}
.ag-g-plaka .tr{width:calc(15*var(--u));background:#1d4aa3;color:#fff;font:700 calc(7.5*var(--u)) var(--yazi);display:flex;align-items:flex-end;justify-content:center;padding-bottom:calc(4*var(--u));flex:0 0 auto}
.ag-g-plaka input{width:calc(118*var(--u));border:0;outline:0;background:transparent;color:#121212;font:700 calc(19*var(--u)) var(--yaziDar);letter-spacing:.06em;padding:0 calc(9*var(--u));text-transform:uppercase;user-select:text;-webkit-user-select:text}
.ag-g-plaka:focus-within{box-shadow:0 0 0 2px var(--galt),0 4px 14px rgba(0,0,0,.35)}
.ag-g-cta{height:calc(40*var(--u));display:flex;align-items:center;gap:calc(12*var(--u));padding:0 calc(18*var(--u));border-radius:4px;background:var(--galt);color:#16120a;box-shadow:0 6px 22px rgba(245,176,65,.25),0 3px 10px rgba(0,0,0,.35);white-space:nowrap;transition:filter .15s,transform .1s}
.ag-g-cta:active:not(:disabled){transform:scale(.97)}
.ag-g-cta span{font:700 calc(13.5*var(--u)) var(--yazi);letter-spacing:.16em}
.ag-g-cta i{width:1px;align-self:stretch;margin:calc(10*var(--u)) 0;background:rgba(22,18,10,.28)}
.ag-g-cta b{font:700 calc(19*var(--u)) var(--yaziDar);letter-spacing:.02em}
.ag-g-cta:disabled{background:rgba(255,255,255,.1);color:rgba(244,241,234,.55);box-shadow:none;cursor:not-allowed}
.ag-g-cta:disabled i{background:rgba(255,255,255,.18)}

.ag-g-serit{position:absolute;left:0;right:0;bottom:0;height:calc(92*var(--u));padding:0 calc(16*var(--u)) calc(10*var(--u));display:flex;gap:calc(6*var(--u));align-items:flex-end;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;z-index:3;touch-action:pan-x;-webkit-overflow-scrolling:touch}
.ag-g-serit::-webkit-scrollbar{display:none}
.ag-g-kart{flex:0 0 calc(112*var(--u));height:calc(80*var(--u));position:relative;display:flex;flex-direction:column;justify-content:flex-end;padding:0 calc(9*var(--u)) calc(7*var(--u));background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.07));border-radius:3px;overflow:hidden;text-align:left;transition:background .15s}
.ag-g-kart::before{content:'';position:absolute;left:0;right:0;top:0;height:2px;background:transparent}
.ag-g-kart.secili{background:linear-gradient(180deg,rgba(245,176,65,.08),rgba(245,176,65,.17))}
.ag-g-kart.secili::before{background:var(--galt)}
.ag-g-kart img{position:absolute;left:50%;top:calc(2*var(--u));width:calc(108*var(--u));height:calc(54*var(--u));transform:translateX(-50%);object-fit:contain;opacity:0;transition:opacity .3s}
.ag-g-kart img.var{opacity:1}
.ag-g-kart .ka{position:relative;font:700 calc(10.5*var(--u))/1.1 var(--yazi);letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ag-g-kart .kf{position:relative;display:flex;align-items:center;gap:4px;margin-top:2px;font:700 calc(11*var(--u))/1 var(--yaziDar);letter-spacing:.04em;color:var(--gmut);white-space:nowrap}
.ag-g-kart .kf svg{width:calc(10*var(--u));height:calc(10*var(--u));stroke-width:2.2;flex:0 0 auto}
.ag-g-kart.sahip .kf{color:#8fdcab}
.ag-g-kart.surulen .kf{color:var(--galt)}

.ag-g-kutla{position:absolute;left:50%;top:calc(96*var(--u));transform:translate(-50%,-8px);text-align:center;pointer-events:none;opacity:0;transition:opacity .35s,transform .35s;z-index:4;text-shadow:0 2px 16px rgba(0,0,0,.7)}
.ag-g-kutla.acik{opacity:1;transform:translate(-50%,0)}
.ag-g-kutla b{display:block;font:700 calc(30*var(--u))/1 var(--yaziDar);letter-spacing:.1em;color:var(--galt)}
.ag-g-kutla span{display:block;margin-top:calc(5*var(--u));font:700 calc(10*var(--u)) var(--yazi);letter-spacing:.26em}

@media (max-height:559px){
  .ag-garaj{--u:clamp(.86px,calc(100vh/390),1.12px)}
  .ag-g-acik{display:none}
  .ag-g-deger{margin-top:calc(12*var(--u));gap:calc(7*var(--u))}
  .ag-g-ad{font-size:calc(36*var(--u))}
}
@media (min-height:560px){
  .ag-garaj{--u:clamp(1.1px,calc(100vh/507),2.2px)}
  .ag-g-serit{height:calc(96*var(--u))}
}
@media (max-width:700px){ .ag-g-sekme{display:none} }
`;

function stilEkle() {
  if (typeof document === 'undefined' || document.getElementById(STIL_ID)) return;
  const s = document.createElement('style');
  s.id = STIL_ID;
  s.textContent = STIL_CSS;
  document.head.appendChild(s);
}

// Vitrin modeli: yalnız kendisinin olanlar bırakılır. Sonradan içine yüklenen GLB sürücü ile motosiklet plakası oyundaki
// karakter ve araçla ortaktır; bırakılınca oyunun çizicisi onları yeniden derleyip yüklüyordu.
function modelSil(model, renderer, malzeme = true) { aracBirak(model, { renderer, malzeme }); }

function aracListesiniDuzenle(araclar) {
  const ham = !Array.isArray(araclar) || !araclar.length ? ARAC_TURLERI : araclar.map((a) => {
    if (typeof a === 'string') return aracBilgiAl(a);
    const temel = aracBilgiAl(a?.tur);
    return { ...temel, ...a, surusAyar: { ...temel.surusAyar, ...(a?.surusAyar ?? {}) } };
  });
  const sira = (t) => { const i = SIRA.indexOf(t); return i < 0 ? 999 : i; };
  return [...ham].sort((a, b) => sira(a.tur) - sira(b.tur));
}

// Stüdyo ortamı: koyu kubbe, tavanda iki uzun ışık şeridi ve geniş yumuşak kutu, iki yanda dikey kutular, arkada sıcak çizgi → PMREM
function studyoOrtami(renderer) {
  const s = new THREE.Scene();
  const kubbe = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; void main(){ float y = vP.y; vec3 ust = vec3(0.2, 0.205, 0.22), ufuk = vec3(0.15, 0.15, 0.16), yer = vec3(0.02, 0.02, 0.022);
      vec3 c = y > 0.0 ? mix(ufuk, ust, pow(y, 0.5)) : mix(ufuk * 0.5, yer, pow(-y, 0.3)); gl_FragColor = vec4(c, 1.0); }`,
  }));
  s.add(kubbe);
  const gecici = [kubbe];
  const pan = (w, h, x, y, z, rx, ry, g) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(g[0], g[1], g[2]), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); gecici.push(m);
  };
  pan(0.9, 26, -2.6, 9, 0, Math.PI / 2, 0, [9, 9, 9]);
  pan(0.9, 26, 2.6, 9, 0, Math.PI / 2, 0, [9, 9, 9]);
  pan(16, 12, 0, 11, 0, Math.PI / 2, 0, [2.6, 2.6, 2.75]);
  pan(6, 9, -16, 5, 4, 0, Math.PI / 2, [2.2, 2.25, 2.4]);
  pan(6, 9, 16, 5, -4, 0, -Math.PI / 2, [2.0, 2.05, 2.2]);
  pan(24, 1.2, 0, 2.2, -18, 0, 0, [3.2, 2.5, 1.7]);
  pan(18, 2.5, 0, 3, 18, 0, Math.PI, [0.9, 0.9, 0.95]);
  const gen = new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(s, 0.02).texture;
  gen.dispose();
  for (const m of gecici) { m.geometry.dispose(); m.material.dispose(); }
  return tex;
}

export function garajKur(ctx = {}, secenek = {}) {
  const { araclar: hamAraclar, sec, onKapat } = secenek ?? {};
  const liste = aracListesiniDuzenle(hamAraclar);
  const enCok = (k) => Math.max(...liste.map((a) => Number(a.surusAyar?.[k]) || 0), 1e-6);
  let kayit = garajKayitOku();
  if (!liste.some((a) => a.tur === kayit.tur)) kayit = { tur: liste[0].tur, renk: liste[0].varsayilanRenk, plaka: liste[0].varsayilanPlaka };

  let acik = false;
  let aktifKip = 'garaj'; // 'garaj' | 'galeri'
  let aktifKategori = 'tumu';
  let aktifTur = kayit.tur;
  let aktifRenk = kayit.renk;
  let aktifPlaka = kayit.plaka;
  let romorkAcik = false;
  let kapiAcik = false;
  let yukAcik = false;
  let kapiAnim = 0;
  let kutlamaSure = 0, kutlamaZaman = 0;
  let ekoBirak = null;

  const tlBicim = (n) => `${Math.max(0, Math.round(Number(n) || 0)).toLocaleString('tr-TR')} ₺`;
  const ekoAl = () => secenek?.ekonomi ?? ctx?.ekonomi ?? null;
  const sahipMi = (tur) => { const e = ekoAl(); return !e || typeof e.sahipMi !== 'function' ? true : !!e.sahipMi(tur); };
  const fiyatAl = (tur) => { const e = ekoAl(); return !e || typeof e.fiyat !== 'function' ? 0 : Math.max(0, Number(e.fiyat(tur)) || 0); };
  // Boya paketi ve özel plaka satın alınmış mı: fabrika rengi ve plakası (ya da zaten kayıtlı olan) bedava; başkası ek paket ister.
  // Dönen: satın alınması gereken ilk hak ('boya' | 'plaka') ya da null
  const ekGerek = (bilgi) => {
    const e = ekoAl(); if (!e || typeof e.sahipMi !== 'function') return null;
    const renk = String(aktifRenk).toLowerCase(), ayni = aktifTur === kayit.tur;
    const renkBedava = renk === String(bilgi.varsayilanRenk ?? '').toLowerCase() || (ayni && renk === String(kayit.renk).toLowerCase());
    if (!renkBedava && !e.sahipMi('boya')) return 'boya';
    const plakaBedava = aktifPlaka === bilgi.varsayilanPlaka || (aktifTur === 'taksi' && String(aktifPlaka).startsWith('04 T ')) || (ayni && aktifPlaka === kayit.plaka);
    if (!plakaBedava && !e.sahipMi('plaka')) return 'plaka';
    return null;
  };
  const EK_ETIKET = { boya: 'BOYA PAKETİ', plaka: 'ÖZEL PLAKA' };
  const paraAl = () => { const e = ekoAl(); return e && typeof e.para === 'function' ? Number(e.para()) || 0 : 0; };

  // ---- DOM (ilk ac() çağrısında kurulur) ----
  let kok = null, sahneKutu = null;
  const el = {};
  const kucukResim = new Map(); // tur → dataURL (oturum boyunca saklanır)
  let resimKuyrugu = [];
  // Telefonda bu resimler hazır dosyadan gelir (varlik/garaj/<tür>.webp): 22 aracın modelini kurup çizmek garajın ilk açılışını 10 sn donduruyordu.
  // Dosyası olmayan araç eskisi gibi çizilir. Bir aracın görünüşü değişince dosyalar araclar/garaj-resim-al.mjs ile yenilenir (resimCizdir).
  let hazirResim = PROFIL.mobil;
  const resimOku = (t) => {
    const img = el.serit.querySelector(`.ag-g-kart[data-tur="${t}"] img`); if (!img) return;
    img.onload = () => img.classList.add('var');
    img.onerror = () => { img.onload = img.onerror = null; img.removeAttribute('src'); kucukResim.delete(t); resimKuyrugu.push(t); };
    kucukResim.set(t, (img.src = new URL(`./varlik/garaj/${t}.webp`, import.meta.url).href));
  };

  // ---- 3B ----
  let renderer = null, sahne = null, kamera = null, tabla = null, golge = null, zemin = null, anahtarIsik = null, ortam = null;
  let resimSahne = null, resimKamera = null, resimTuval = null;
  let aktifModel = null, yansima = null;
  const boy = new THREE.Vector3(3, 1.4, 4.6);
  const kes = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let rafId = 0, sonT = 0;
  let yaw = -0.72, hedefYaw = -0.72, surukle = false, sonX = 0, otoDurakla = 0;

  function sahneKur() {
    if (renderer || !sahneKutu) return;
    const mobil = window.innerWidth < 920 || window.innerHeight < 500;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobil ? 1.75 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.autoClear = false;
    sahneKutu.appendChild(renderer.domElement);

    ortam = studyoOrtami(renderer);
    sahne = new THREE.Scene();
    sahne.environment = ortam;
    sahne.environmentIntensity = 0.16; // gerçekçi araçlar ortamı ×7 güçle bağlar (≈1,1); eski araçlar ışıklarla aydınlanır
    anahtarIsik = new THREE.DirectionalLight('#fff3e2', 2.3); anahtarIsik.position.set(-5, 9, 7);
    const arka = new THREE.DirectionalLight('#cfe0ff', 1.7); arka.position.set(6, 4.5, -8);
    const dolgu = new THREE.HemisphereLight('#dde6f2', '#141518', 0.45);
    sahne.add(anahtarIsik, arka, dolgu);

    // zemin: koyu cilalı beton; arabanın çevresinde yansıma görünür, uzakta arka plana karışır
    zemin = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU; void main(){ float r = length(vU * vec2(1.0, 1.25));
        vec3 c = mix(vec3(0.095, 0.1, 0.11), vec3(0.03, 0.032, 0.036), smoothstep(1.5, 9.0, r));
        float a = mix(0.8, 0.97, smoothstep(2.4, 7.5, r)) * (1.0 - smoothstep(13.0, 26.0, r));
        gl_FragColor = vec4(c, a); }`,
    }));
    zemin.rotation.x = -Math.PI / 2; zemin.renderOrder = 1;
    sahne.add(zemin);

    // temas gölgesi (her telefonda ucuz; gölge haritası yok)
    const gt = document.createElement('canvas'); gt.width = gt.height = 128;
    { const x = gt.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.55, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    golge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gt), transparent: true, depthWrite: false }));
    golge.rotation.x = -Math.PI / 2; golge.position.y = 0.004; golge.renderOrder = 2;

    tabla = new THREE.Group();
    tabla.add(golge);
    sahne.add(tabla);
    kamera = new THREE.PerspectiveCamera(22, 1, 0.1, 140);

    // küçük resim stüdyosu (aynı ortam ve ışıklar)
    resimSahne = new THREE.Scene();
    resimSahne.environment = ortam; resimSahne.environmentIntensity = 0.16;
    resimSahne.add(anahtarIsik.clone(), arka.clone(), dolgu.clone());
    resimKamera = new THREE.PerspectiveCamera(20, 2, 0.1, 100);
    resimTuval = document.createElement('canvas'); resimTuval.width = 216; resimTuval.height = 108;
    boyutla();
  }

  // ---- telefon belleği (denetim: araclar/garaj-bellek.mjs) ----
  // Garaj opak ve tam ekran: açıkken oyunun çizim yüzeyi, kapalıyken garajınki tek noktaya iner. Araç dokuları (iç mekân fotoğrafları, 1024'lük) iki
  // çizicide birden durmaz: garaja geçen oyununkinden, garaj kapanınca garajınkinden silinir; three.js gerekince resimden yeniden yükler. iPhone sayfayı ~2 GB'ta öldürüyor.
  const HAFIF = PROFIL.mobil && !!ctx.renderer?.properties, garajDoku = new Set();
  const anaYuzey = (acikMi) => { if (HAFIF) { if (acikMi) ctx.renderer.setSize(window.innerWidth, window.innerHeight); else ctx.renderer.setSize(1, 1, false); } };
  function dokuGecir(grup) { // grup: vitrindeki araç; null: hepsi bırakılır
    if (!HAFIF) return;
    const D = new Set(), ekle = (t) => { if (t?.isTexture && !t.isRenderTargetTexture && t !== ortam) D.add(t); };
    grup?.traverse((o) => { for (const m of [o.material].flat()) if (m) {
      for (const k in m) ekle(m[k]);
      const u = renderer.properties.has(m) ? renderer.properties.get(m).uniforms : null; // onBeforeCompile ile eklenen dokular
      for (const k in u) for (const v of [u[k]?.value].flat()) ekle(v);
    } });
    for (const t of garajDoku) if (!D.has(t)) { garajDoku.delete(t); t.dispose(); }
    for (const t of D) if (!garajDoku.has(t)) { garajDoku.add(t); if (ctx.renderer.properties.has(t)) t.dispose(); }
  }

  function yerlestir(grup) {
    grup.position.set(0, 0, 0);
    const b = new THREE.Box3().setFromObject(grup), c = b.getCenter(new THREE.Vector3());
    grup.position.set(-c.x, -b.min.y, -c.z);
    return b.getSize(new THREE.Vector3());
  }
  const surucuGizle = (g) => g.traverse((o) => { if (o.visible && (o.isSkinnedMesh || /^surucu/i.test(o.name))) o.visible = false; }); // showroom aracı boş (çizim ve GLB sürücü)

  function boyutla() {
    if (!renderer || !kamera || !kok) return;
    const w = Math.max(120, kok.clientWidth), h = Math.max(120, kok.clientHeight);
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    const mob = h < 560, dik = w < h * 0.8, r = Math.hypot(boy.x, boy.z) * 0.5; // dik: dikey ekran (tanıtım çekimi, dik tutulan tablet)
    kamera.fov = dik ? 30 : mob ? 22 : 21;
    const yatayYarim = Math.atan(Math.tan(THREE.MathUtils.degToRad(kamera.fov) * 0.5) * kamera.aspect);
    const yer = dik ? 0.96 : mob ? 0.43 : 0.5; // arabanın kapladığı yatay oran
    const dYatay = r / Math.tan(yatayYarim) / yer;
    const dDikey = (boy.y * 0.5 + r * 0.25) / Math.tan(THREE.MathUtils.degToRad(kamera.fov) * 0.5) / (dik ? 0.9 : 0.42); // uzun araçlar (biçerdöver) sığsın
    const d = Math.max(6, dYatay, dDikey), egim = 0.085;
    kamera.position.set(0, Math.sin(egim) * d + boy.y * 0.45, Math.cos(egim) * d);
    kamera.lookAt(0, boy.y * 0.42, 0);
    kamera.far = d + 60;
    // araba sol bilgi bloğunun sağında, şeridin üstünde dursun
    if (dik) kamera.setViewOffset(w, h, 0, h * 0.03, w, h); else kamera.setViewOffset(w, h, -w * (mob ? 0.1 : 0.08), h * (mob ? 0.15 : 0.1), w, h);
    kamera.updateProjectionMatrix();
  }

  function yansimaSil() { // geometrisi modelinkidir; yalnız kopyalanan ağların (teker) kendi tamponu var
    if (!yansima) return; tabla?.remove(yansima); yansima.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); yansima = null;
  }
  function yansimaYenile() {
    yansimaSil();
    if (!aktifModel?.grup) return;
    yansima = aktifModel.grup.clone(true); surucuGizle(yansima); // model derlenirken gelen GLB sürücü yansımada çiziliyor, dokularıyla 25 MB tutuyordu
    yansima.scale.y = -1;
    yansima.position.y = -aktifModel.grup.position.y;
    tabla.add(yansima);
  }

  // Yeni araç: model kurulur, gölgelendiricileri arka planda derlenir (iki hâl: yansıma kesimli ve kesimsiz), hazır olunca
  // eskisiyle değişir. Böylece ilk açılışta ve yeni türe geçişte ekran donmaz; arayüz hemen güncellenir.
  let yuklemeNo = 0, hazir = false;
  async function onizlemeYukle(tur) {
    const no = ++yuklemeNo;
    const bilgi = liste.find((a) => a.tur === tur) ?? liste[0];
    aktifTur = bilgi.tur;
    kapiAcik = false; kapiAnim = 0; yukAcik = false;
    if (kutlamaSure > 0 || el.kutla?.classList.contains('acik')) { kutlamaSure = 0; el.kutla?.classList.remove('acik'); if (anahtarIsik) anahtarIsik.intensity = 2.3; }
    let m = null;
    try {
      m = aracKaydet(aracModeliOlustur(aktifTur, { renk: aktifRenk, plaka: aktifPlaka, mobil: PROFIL.mobil && aktifTur === 'buyuksuv', romork: aktifTur === 'traktor' && romorkAcik }));
      surucuGizle(m.grup);
    } catch (h) { console.warn('garaj: araç kurulamadı', aktifTur, h); m = null; }
    arayuzGuncelle(m?.surusAyar);
    if (m?.grup && renderer?.compileAsync) {
      try {
        renderer.clippingPlanes = [kes];
        const p1 = renderer.compileAsync(m.grup, kamera, sahne);
        renderer.clippingPlanes = [];
        await Promise.all([p1, renderer.compileAsync(m.grup, kamera, sahne)]);
      } catch { renderer.clippingPlanes = []; }
    }
    if (no !== yuklemeNo || !renderer) { if (m) modelSil(m, renderer); return; } // bu arada başka araç seçildi
    if (aktifModel) { tabla.remove(aktifModel.grup); modelSil(aktifModel, renderer); aktifModel = null; }
    aktifModel = m;
    if (aktifModel?.grup) {
      aktifModel.renkAyarla?.(aktifRenk); aktifModel.plakaAyarla?.(aktifPlaka); // derleme sırasında değişmiş olabilir
      boy.copy(yerlestir(aktifModel.grup));
      tabla.add(aktifModel.grup);
      dokuGecir(aktifModel.grup);
      yansimaYenile();
      golge.scale.set(boy.x * 1.45, boy.z * 1.22, 1);
    } else yansimaYenile();
    boyutla();
    // yeni araç vitrin açısına (3/4 ön) yumuşakça döner
    hedefYaw = -0.72 + Math.round((yaw + 0.72) / (Math.PI * 2)) * Math.PI * 2; otoDurakla = Math.max(otoDurakla, 1.2);
    if (!hazir) { hazir = true; sahneKutu.classList.add('hazir'); }
  }

  // ---- küçük resimler: ana çizicinin köşesine çizilir, hemen 2B tuvale kopyalanır (aynı görev içinde) ----
  function resimCiz(tur) {
    const a = liste.find((q) => q.tur === tur);
    if (!a || !renderer) return;
    let m = null;
    try { m = aracKaydet(aracModeliOlustur(a.tur, { renk: a.varsayilanRenk, plaka: a.varsayilanPlaka, mobil: true })); } catch { return; }
    surucuGizle(m.grup);
    const g = new THREE.Group(); g.add(m.grup);
    const bb = yerlestir(m.grup);
    g.rotation.y = 0.95;
    resimSahne.add(g);
    const w = resimTuval.width, h = resimTuval.height, dpr = renderer.getPixelRatio();
    resimKamera.aspect = w / h;
    const rr = Math.hypot(bb.x, bb.z) * 0.5;
    const dd = Math.max(rr / Math.tan(THREE.MathUtils.degToRad(10) * resimKamera.aspect) * 1.02, (bb.y * 0.62) / Math.tan(THREE.MathUtils.degToRad(10)));
    resimKamera.position.set(0, bb.y * 0.5 + dd * 0.16, dd); resimKamera.lookAt(0, bb.y * 0.45, 0); resimKamera.updateProjectionMatrix();
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, w / dpr, h / dpr); renderer.setViewport(0, 0, w / dpr, h / dpr);
    renderer.clear(); renderer.render(resimSahne, resimKamera);
    const x = resimTuval.getContext('2d');
    x.clearRect(0, 0, w, h);
    x.drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, w, h);
    renderer.setScissorTest(false);
    const url = resimTuval.toDataURL('image/png');
    kucukResim.set(tur, url);
    const img = el.serit?.querySelector(`.ag-g-kart[data-tur="${tur}"] img`);
    if (img) { img.src = url; img.classList.add('var'); }
    resimSahne.remove(g);
    modelSil(m, renderer);
  }

  // ---- arayüz ----
  function kartlariYaz() {
    const eko = ekoAl();
    for (const b of el.serit.querySelectorAll('.ag-g-kart')) {
      const t = b.dataset.tur, a = liste.find((q) => q.tur === t);
      const sahip = sahipMi(t), sur = kayit.tur === t && sahip;
      const kat = KATEGORI.find(([k]) => k === aktifKategori)?.[2];
      b.style.display = !kat || kat.includes(t) ? '' : 'none';
      b.classList.toggle('secili', t === aktifTur);
      b.classList.toggle('sahip', !!eko && sahip && !sur);
      b.classList.toggle('surulen', sur);
      const kf = b.querySelector('.kf');
      kf.innerHTML = sur ? `${IKON.tik}SÜRÜYORSUN` : (!eko || sahip) ? `${IKON.tik}SENİN` : `${IKON.kilit}${tlBicim(fiyatAl(t))}`;
      b.querySelector('.ka').textContent = buyuk(a.ad);
    }
  }

  function arayuzGuncelle(yeniAyar = null) {
    if (!kok) return;
    const bilgi = liste.find((a) => a.tur === aktifTur) ?? aracBilgiAl(aktifTur);
    const eko = ekoAl(), sahip = sahipMi(bilgi.tur), fiyat = fiyatAl(bilgi.tur), para = paraAl();

    el.baslikB.textContent = aktifKip === 'galeri' ? 'OTO GALERİ' : 'GARAJ';
    el.bakiye.style.display = eko ? '' : 'none';
    if (eko) el.bakiyeB.textContent = tlBicim(para);

    el.sinif.textContent = buyuk(bilgi.etiket ?? 'ARAÇ') + (SINIF_EK[bilgi.tur] ? ` · ${SINIF_EK[bilgi.tur]}` : '');
    el.ad.textContent = buyuk(bilgi.ad);
    el.acik.textContent = bilgi.aciklama ?? '';

    const s = yeniAyar ?? (aktifModel?.tur === bilgi.tur ? aktifModel?.surusAyar : null) ?? bilgi.surusAyar;
    const puan = (k) => Math.max(0.8, (10 * s[k]) / enCok(k));
    const satir = (ad, oran, deger, birim = '') => `<div class="ag-g-dg"><span>${ad}</span><div class="iz"><i class="${oran > 0.82 ? 'ust' : ''}" style="width:${(Math.min(1, oran) * 100).toFixed(1)}%"></i></div><b>${deger}${birim ? `<em>${birim}</em>` : ''}</b></div>`;
    el.deger.innerHTML =
      satir('AZAMİ HIZ', s.maxHiz / enCok('maxHiz'), Math.round((s.maxHiz * 3.6) / 5) * 5, 'KM/SA') +
      satir('HIZLANMA', puan('ivme') / 10, puan('ivme').toFixed(1)) +
      satir('FREN', puan('fren') / 10, puan('fren').toFixed(1)) +
      satir('YOL TUTUŞ', puan('donus') / 10, puan('donus').toFixed(1)) +
      satir('AĞIRLIK', s.agirlik / enCok('agirlik'), Math.round(s.agirlik).toLocaleString('tr-TR'), 'KG');

    // eylem düğmesi: Satın al · fiyat / Eksik · tutar / Bu aracı sür
    const cta = el.cta;
    const ek = sahip ? ekGerek(bilgi) : null;
    if (ek) { const ef = fiyatAl(ek); if (para >= ef) { cta.disabled = false; cta.innerHTML = `<span>${EK_ETIKET[ek]}</span><i></i><b>${tlBicim(ef)}</b>`; } else { cta.disabled = true; cta.innerHTML = `<span>EKSİK · ${EK_ETIKET[ek]}</span><i></i><b>${tlBicim(ef - para)}</b>`; } }
    else if (!eko || sahip) { cta.disabled = false; cta.innerHTML = '<span>BU ARACI SÜR</span>'; }
    else if (para >= fiyat) { cta.disabled = false; cta.innerHTML = `<span>SATIN AL</span><i></i><b>${tlBicim(fiyat)}</b>`; }
    else { cta.disabled = true; cta.innerHTML = `<span>EKSİK</span><i></i><b>${tlBicim(fiyat - para)}</b>`; }

    // fabrika rengi paletteki renklerden değilse ilk daire olarak görünür
    const fab = el.renkler.querySelector('.ag-g-rk.fabrika'), fabHex = String(bilgi.varsayilanRenk ?? '').toLowerCase();
    const paletteVar = (h) => GARAJ_RENKLERI.some((r) => r.hex.toLowerCase() === h);
    fab.classList.toggle('var', !!fabHex && !paletteVar(fabHex));
    fab.dataset.hex = bilgi.varsayilanRenk ?? ''; fab.style.background = bilgi.varsayilanRenk ?? 'transparent';
    for (const r of el.renkler.querySelectorAll('.ag-g-rk[data-hex]')) r.classList.toggle('secili', r.dataset.hex.toLowerCase() === String(aktifRenk).toLowerCase());
    const ozel = el.renkler.querySelector('.ag-g-rk.ozel'), ak = String(aktifRenk).toLowerCase();
    ozel.classList.toggle('secili', !paletteVar(ak) && ak !== fabHex);
    el.ozelIn.value = /^#[0-9a-fA-F]{6}$/.test(aktifRenk) ? aktifRenk : bilgi.varsayilanRenk;
    if (document.activeElement !== el.plakaIn) el.plakaIn.value = aktifPlaka;

    // araca özel düğme (minibüs kapısı / traktör römorku)
    if (bilgi.tur === 'minibus' || bilgi.tur === 'traktor') {
      el.ek.style.display = 'inline-flex';
      el.ek.textContent = bilgi.tur === 'minibus' ? (kapiAcik ? 'KAPIYI KAPAT' : 'SÜRGÜLÜ KAPIYI AÇ') : (romorkAcik ? 'RÖMORK TAKILI' : 'RÖMORK TAK');
      el.ek.classList.toggle('aktif', bilgi.tur === 'minibus' ? kapiAcik : romorkAcik);
    } else if (bilgi.tur === 'otobus' || bilgi.tur === 'kamyon') { // otobüs: yolcu kapıları; kamyon: kasada saman önizlemesi
      const ac = bilgi.tur === 'otobus' ? kapiAcik : yukAcik;
      el.ek.style.display = 'inline-flex';
      el.ek.textContent = bilgi.tur === 'otobus' ? (ac ? 'KAPILARI KAPAT' : 'KAPILARI AÇ') : (ac ? 'KASAYI BOŞALT' : 'SAMAN YÜKLE');
      el.ek.classList.toggle('aktif', ac);
    } else el.ek.style.display = 'none';

    kartlariYaz();
  }

  function kutlamaYap(ad) {
    kutlamaSure = 1.3;
    el.kutlaS.textContent = `${buyuk(ad)} ARTIK SENİN`;
    el.kutla.classList.add('acik');
    clearTimeout(kutlamaZaman);
    kutlamaZaman = setTimeout(() => el.kutla?.classList.remove('acik'), 2600);
  }

  function domKur() {
    if (kok || typeof document === 'undefined') return;
    stilEkle();
    kok = document.createElement('div');
    kok.className = 'ag-garaj';
    kok.id = 'agridaGaraj';
    kok.setAttribute('role', 'dialog');
    kok.setAttribute('aria-label', 'Araç seçimi');
    kok.innerHTML = `
      <div class="ag-g-sahne"></div>
      <div class="ag-g-perde"></div>
      <header class="ag-g-ust">
        <button type="button" class="ag-g-geri" aria-label="Kapat">${IKON.geri}</button>
        <div class="ag-g-baslik"><small>${ILCE_AD.toLocaleUpperCase('tr')}</small><b>GARAJ</b></div>
        <nav class="ag-g-sekme">${KATEGORI.map(([k, ad, l]) => `<button type="button" data-kat="${k}" class="${k === 'tumu' ? 'aktif' : ''}">${ad}<sup>${l ? liste.filter((a) => l.includes(a.tur)).length : liste.length}</sup></button>`).join('')}</nav>
        <div class="ag-g-bakiye"><small>BAKİYE</small><b>0 ₺</b></div>
      </header>
      <section class="ag-g-bilgi">
        <div class="ag-g-sinif"></div>
        <h1 class="ag-g-ad"></h1>
        <p class="ag-g-acik"></p>
        <div class="ag-g-deger"></div>
        <div class="ag-g-boya"><small>BOYA</small><div class="ag-g-renkler"></div></div>
      </section>
      <div class="ag-g-ipucu">${IKON.dondur}SÜRÜKLE · DÖNDÜR</div>
      <section class="ag-g-sag">
        <button type="button" class="ag-g-ek"></button>
        <div class="ag-g-eylem">
          <button type="button" class="ag-g-zar" aria-label="Rastgele 04 plaka" title="Rastgele 04 plaka">${IKON.zar}</button>
          <label class="ag-g-plaka"><span class="tr">TR</span><input type="text" maxlength="12" autocomplete="off" spellcheck="false" aria-label="Plaka"></label>
          <button type="button" class="ag-g-cta"></button>
        </div>
      </section>
      <div class="ag-g-serit">${liste.map((a) => `<button type="button" class="ag-g-kart" data-tur="${a.tur}"><img alt=""><div class="ka"></div><div class="kf"></div></button>`).join('')}</div>
      <div class="ag-g-kutla"><b>HAYIRLI OLSUN</b><span></span></div>`;

    const q = (s) => kok.querySelector(s);
    sahneKutu = q('.ag-g-sahne');
    Object.assign(el, {
      baslikB: q('.ag-g-baslik b'), bakiye: q('.ag-g-bakiye'), bakiyeB: q('.ag-g-bakiye b'), sinif: q('.ag-g-sinif'), ad: q('.ag-g-ad'), acik: q('.ag-g-acik'),
      deger: q('.ag-g-deger'), renkler: q('.ag-g-renkler'), ipucu: q('.ag-g-ipucu'), ek: q('.ag-g-ek'), plakaIn: q('.ag-g-plaka input'), cta: q('.ag-g-cta'),
      serit: q('.ag-g-serit'), kutla: q('.ag-g-kutla'), kutlaS: q('.ag-g-kutla span'),
    });

    // renkler + özel renk (renk seçici, gökkuşağı dairenin üstünde görünmez durur)
    el.renkler.innerHTML = '<button type="button" class="ag-g-rk fabrika" title="Fabrika rengi" aria-label="Fabrika rengi"></button>' + GARAJ_RENKLERI.map((r) => `<button type="button" class="ag-g-rk" data-hex="${r.hex}" title="${r.ad}" aria-label="${r.ad}" style="background:${r.hex}"></button>`).join('')
      + '<span class="ag-g-rk ozel" title="Özel renk"><input type="color" aria-label="Özel renk"></span>';
    el.ozelIn = el.renkler.querySelector('input');
    for (const b of el.renkler.querySelectorAll('.ag-g-rk[data-hex], .ag-g-rk.fabrika')) {
      b.addEventListener('click', () => { aktifRenk = b.dataset.hex; aktifModel?.renkAyarla?.(aktifRenk); arayuzGuncelle(); });
    }
    el.ozelIn.addEventListener('input', () => { aktifRenk = el.ozelIn.value; aktifModel?.renkAyarla?.(aktifRenk); arayuzGuncelle(); });

    // kategoriler
    for (const b of kok.querySelectorAll('.ag-g-sekme button')) {
      b.addEventListener('click', () => {
        aktifKategori = b.dataset.kat;
        for (const o of kok.querySelectorAll('.ag-g-sekme button')) o.classList.toggle('aktif', o === b);
        kartlariYaz();
        const ilk = [...el.serit.querySelectorAll('.ag-g-kart')].find((k) => k.style.display !== 'none');
        if (ilk && ilk.style.display !== 'none' && el.serit.querySelector('.ag-g-kart.secili')?.style.display === 'none') ilk.click();
        el.serit.scrollTo({ left: 0, behavior: 'smooth' });
      });
    }

    // araç kartları
    for (const b of el.serit.querySelectorAll('.ag-g-kart')) {
      b.addEventListener('click', () => {
        const a = liste.find((q2) => q2.tur === b.dataset.tur);
        if (a.tur === aktifTur) return;
        aktifRenk = a.tur === kayit.tur ? kayit.renk : a.varsayilanRenk;
        aktifPlaka = a.tur === kayit.tur ? kayit.plaka : (a.tur === 'taksi' && !aktifPlaka.startsWith('04 T ') ? rastgelePlaka('T') : aktifPlaka);
        onizlemeYukle(a.tur);
        b.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      });
    }

    // plaka
    el.plakaIn.addEventListener('input', () => {
      const ham = el.plakaIn.value.toUpperCase().replace(/[^0-9A-ZÇĞİÖŞÜ ]/g, '').slice(0, 12);
      if (el.plakaIn.value !== ham) el.plakaIn.value = ham;
      aktifPlaka = plakaBicimle(ham, aracBilgiAl(aktifTur).varsayilanPlaka);
      aktifModel?.plakaAyarla?.(aktifPlaka);
      arayuzGuncelle(); // düğme: özel plaka hakkı gerekiyorsa fiyatı yazar
    });
    el.plakaIn.addEventListener('blur', () => { el.plakaIn.value = aktifPlaka; });
    el.plakaIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.plakaIn.blur(); });
    q('.ag-g-zar').addEventListener('click', () => {
      aktifPlaka = rastgelePlaka(aktifTur === 'taksi' ? 'T' : '');
      el.plakaIn.value = aktifPlaka;
      aktifModel?.plakaAyarla?.(aktifPlaka);
      arayuzGuncelle();
    });

    // araca özel önizleme düğmesi
    el.ek.addEventListener('click', () => {
      if (aktifTur === 'minibus' || aktifTur === 'otobus') kapiAcik = !kapiAcik;
      else if (aktifTur === 'kamyon') {
        yukAcik = !yukAcik;
        if (yukAcik) aktifModel?.yukKoy?.({ tur: 'saman', adet: 60 }); else aktifModel?.yukBosalt?.();
      }
      else if (aktifTur === 'traktor') {
        romorkAcik = !romorkAcik;
        aktifModel?.romorkAyarla?.(romorkAcik);
        if (aktifModel?.grup) { boy.copy(yerlestir(aktifModel.grup)); yansimaYenile(); golge.scale.set(boy.x * 1.45, boy.z * 1.22, 1); boyutla(); }
      }
      arayuzGuncelle();
    });

    // kapat, satın al / sür
    q('.ag-g-geri').addEventListener('click', () => kapat());
    el.cta.addEventListener('click', () => {
      const eko = ekoAl(), bilgi = aracBilgiAl(aktifTur);
      if (eko && !sahipMi(aktifTur)) {
        if (typeof eko.satinAl === 'function' && eko.satinAl(aktifTur)) {
          kutlamaYap(bilgi.ad);
          el.bakiye.classList.add('dus'); setTimeout(() => el.bakiye?.classList.remove('dus'), 900);
        }
        arayuzGuncelle();
        return;
      }
      aktifPlaka = plakaBicimle(el.plakaIn.value, bilgi.varsayilanPlaka);
      const ek = ekGerek(bilgi); // özel renk / plaka için paket gerekir: önce satın alınır, sonra seçilir
      if (ek) { if (eko?.satinAl?.(ek)) { el.bakiye.classList.add('dus'); setTimeout(() => el.bakiye?.classList.remove('dus'), 900); } arayuzGuncelle(); return; }
      const secim = { tur: aktifTur, renk: aktifRenk, plaka: aktifPlaka };
      garajKayitYaz(secim);
      kayit = secim;
      sec?.(secim.tur, secim.renk, secim.plaka, { romork: aktifTur === 'traktor' && romorkAcik, surusAyar: aktifModel?.surusAyar });
      kapat();
    });

    // sürükleyip döndürme (döner tabla; kamera ve ışık sabit)
    sahneKutu.addEventListener('pointerdown', (e) => {
      surukle = true; sonX = e.clientX; otoDurakla = 3;
      el.ipucu.classList.add('gizli');
      sahneKutu.setPointerCapture?.(e.pointerId);
    });
    sahneKutu.addEventListener('pointermove', (e) => {
      if (!surukle) return;
      hedefYaw += (e.clientX - sonX) * 0.0105; sonX = e.clientX; otoDurakla = 3;
    });
    const birak = () => { surukle = false; };
    sahneKutu.addEventListener('pointerup', birak);
    sahneKutu.addEventListener('pointercancel', birak);
    sahneKutu.addEventListener('wheel', (e) => { hedefYaw += e.deltaY * 0.002; otoDurakla = 3; e.preventDefault(); }, { passive: false });

    // oyunun klavye tuşlarıyla çakışmasın
    kok.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); kapat(); }
      e.stopPropagation();
    });
    document.body.appendChild(kok);
  }

  function pencereBoyut() { if (acik) { anaYuzey(false); boyutla(); } } // oyun da aynı olayda kendi yüzeyini büyütür (ornek.js)
  function tusDinle(e) {
    if (!acik || e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation(); kapat();
  }

  function ciz() {
    if (aktifModel?.grup) surucuGizle(aktifModel.grup); // GLB sürücü sonradan yüklenir (glb-surucu.js): vitrinde araba boş kalsın
    renderer.setViewport(0, 0, kok.clientWidth, kok.clientHeight);
    renderer.clear();
    if (aktifModel?.grup && yansima && yansima.parent) {
      // 1) zeminin altındaki ayna kopya: yalnız alt yarısı (yansıma zemine yakın yerde biter)
      kes.constant = boy.y * 0.42;
      aktifModel.grup.visible = zemin.visible = golge.visible = false; yansima.visible = true;
      renderer.clippingPlanes = [kes];
      renderer.render(sahne, kamera);
      renderer.clippingPlanes = [];
      aktifModel.grup.visible = zemin.visible = golge.visible = true; yansima.visible = false;
    }
    renderer.render(sahne, kamera); // 2) zemin, gölge, araba
  }

  function dongu(t) {
    if (!acik) return;
    rafId = requestAnimationFrame(dongu);
    if (PROFIL.kareSinir && t - sonT < 1000 / PROFIL.kareSinir - 4) return; // telefonda oyunun kare sınırı (30) burada da geçerli: her kare iki çizimdir (yansıma ve araç)
    const dt = sonT ? Math.min(0.05, (t - sonT) / 1000) : 0.016;
    sonT = t;

    if (hazir && resimKuyrugu.length) resimCiz(resimKuyrugu.shift()); // ana araç göründükten sonra kare başına bir küçük resim

    if (kutlamaSure > 0) { // satın alınca tabla hızla bir tur döner, anahtar ışık nabız atar
      kutlamaSure = Math.max(0, kutlamaSure - dt);
      hedefYaw += dt * 4.8;
      anahtarIsik.intensity = 2.3 + Math.sin((1.3 - kutlamaSure) * Math.PI / 1.3) * 1.4;
      if (kutlamaSure === 0) anahtarIsik.intensity = 2.3;
    } else if (otoDurakla > 0) otoDurakla = Math.max(0, otoDurakla - dt);
    else hedefYaw += dt * 0.16; // yavaş vitrin dönüşü
    yaw += (hedefYaw - yaw) * Math.min(1, dt * 7);
    tabla.rotation.y = yaw;

    if ((aktifTur === 'minibus' || aktifTur === 'otobus') && aktifModel?.kapiAc) {
      const hedef = kapiAcik ? 1 : 0;
      if (Math.abs(hedef - kapiAnim) > 0.002) {
        kapiAnim += Math.sign(hedef - kapiAnim) * Math.min(Math.abs(hedef - kapiAnim), dt * 1.8);
        aktifModel.kapiAc(kapiAnim);
      }
    }
    ciz();
  }

  function ac(baslangic = null) {
    if (typeof document === 'undefined') return;
    domKur();
    kayit = garajKayitOku();
    aktifKip = baslangic?.kip === 'galeri' ? 'galeri' : 'garaj';
    if (baslangic?.tur) aktifTur = baslangic.tur;
    else if (aktifKip === 'galeri' && ekoAl()) aktifTur = liste.find((a) => !sahipMi(a.tur))?.tur ?? kayit.tur;
    else aktifTur = kayit.tur;
    const bilgi = aracBilgiAl(aktifTur);
    aktifRenk = baslangic?.renk ?? (aktifTur === kayit.tur ? kayit.renk : bilgi.varsayilanRenk);
    aktifPlaka = plakaBicimle(baslangic?.plaka ?? (aktifTur === kayit.tur ? kayit.plaka : bilgi.varsayilanPlaka), bilgi.varsayilanPlaka);
    aktifKategori = 'tumu';
    for (const o of kok.querySelectorAll('.ag-g-sekme button')) o.classList.toggle('aktif', o.dataset.kat === 'tumu');

    acik = true;
    kok.classList.add('acik');
    sahneKur(); anaYuzey(false); boyutla();
    hedefYaw = yaw = -0.72; otoDurakla = 0;
    el.ipucu.classList.remove('gizli');
    onizlemeYukle(aktifTur);
    // küçük resimler: önce seçili araç ve yanındakiler
    const i0 = liste.findIndex((a) => a.tur === aktifTur);
    resimKuyrugu = liste.map((a, i) => [a.tur, Math.abs(i - i0)]).sort((a, b) => a[1] - b[1]).map(([t]) => t).filter((t) => !kucukResim.has(t));
    if (hazirResim) resimKuyrugu.splice(0).forEach(resimOku);
    for (const [t, url] of kucukResim) { const img = el.serit.querySelector(`.ag-g-kart[data-tur="${t}"] img`); if (img && !img.src) { img.src = url; img.classList.add('var'); } }
    requestAnimationFrame(() => el.serit.querySelector('.ag-g-kart.secili')?.scrollIntoView?.({ block: 'nearest', inline: 'center' }));

    const eko = ekoAl();
    ekoBirak?.();
    ekoBirak = typeof eko?.degisince === 'function' ? eko.degisince(() => { if (acik) arayuzGuncelle(); }) : null;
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
    if (!HAFIF) kok?.classList.remove('acik');
    ekoBirak?.(); ekoBirak = null;
    window.removeEventListener('resize', pencereBoyut);
    window.removeEventListener('keydown', tusDinle, true);
    if (document.activeElement && kok?.contains(document.activeElement)) document.activeElement.blur();
    // vitrin modeli kapalıyken ekran kartında durmasın; ac() aynı aracı yeniden kurar. Malzemeler bırakılmaz: gölgelendiriciler kalsın, yeniden açılış derleme beklemesin
    yuklemeNo++; // süren yükleme kendi modelini bırakır
    if (aktifModel) { tabla?.remove(aktifModel.grup); modelSil(aktifModel, renderer, false); aktifModel = null; }
    yansimaSil();
    renderer?.renderLists?.dispose(); // son çizim listesi modeli tutuyordu
    if (HAFIF) {
      dokuGecir(null); renderer?.setSize(1, 1, false); anaYuzey(true);
      // oyunun yüzeyi boş başlar: garaj, arkada ilk kare çizilene dek perde olarak kalır
      const { render } = ctx.renderer.info, kare = render.frame, bas = performance.now();
      const bak = () => { if (acik) return; if (render.frame > kare || performance.now() - bas > 1500) kok?.classList.remove('acik'); else requestAnimationFrame(bak); };
      requestAnimationFrame(bak);
    }
    hazir = false; sahneKutu?.classList.remove('hazir');
    onKapat?.();
  }

  function yokEt() {
    kapat();
    if (aktifModel) { tabla?.remove(aktifModel.grup); modelSil(aktifModel, renderer); aktifModel = null; }
    yansimaSil();
    ortam?.dispose();
    renderer?.dispose();
    renderer = null;
    kok?.remove();
    kok = null;
  }

  function resimCizdir() { hazirResim = false; kucukResim.clear(); for (const i of kok?.querySelectorAll('.ag-g-kart img') ?? []) { i.classList.remove('var'); i.removeAttribute('src'); } } // araclar/garaj-resim-al.mjs: sonraki açılışta hepsi çizilsin

  return { ac, kapat, acikMi: () => acik, secili: () => ({ ...kayit }), yokEt, resimCizdir };
}
