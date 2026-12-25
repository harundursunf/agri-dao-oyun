// Oyun içi sesli konuşma (hikâyeli sohbet). Genel: her konuşma kendi verisini (ornek/konusmalar/<ad>.js) ve sahnesini verir.
//   const k = konusmaSistemi(ctx);            // ctx.konusma; 'konusma' kipini kaydeder
//   k.baslat({ ad, veri: { KISILER, CUMLELER, AKIS }, durum, sahne, eylemler, bitince })
//     sahne.cekim(ad) → { poz, bak, fov, kayma }   dünya uzayında kamera çekimi ('apo' = Apo konuşuyor, 'oyuncu', 'genis'…)
//     sahne.konum   → { x, y, z, yon }            konuşma sürerken oyuncunun konumu (harita, bölge yükleme)
//     sahne.konusuyor(kim, seviye, dt, { suruyor, kalan }) her kare: konuşanın ses şiddeti 0–1 (ağız, baş sallama, bakış)
//     eylemler[ad](durum)                          akıştaki 'eylem' adları (görev, ipucu, yol tarifi…)
//     bitince(durum)                               konuşma bitti ya da geçildi (oyuncuyu kaldır, kipi geri ver)
//   k.seslen({ ad, veri }, id, { konum: () => Vector3 }) → konuşma dışında tek cümle + baş üstü balon (ör. "Lawo, were…")
// Ekran: üst/alt sinema şeritleri, altta kutu: konuşanın adı (renkli hap), Kurmancî büyük, Türkçe çevirisi küçük ve italik
// (C:\KürtçeReels altyazı düzeni). Satır bir kerede görünür, o an söylenen kelime büyür; dokun / Boşluk / Enter / F: ilerle.
// Seçenekler 1–3 tuşları ya da dokunarak. Sağ üstte "Geç". Ses: ornek/ses/konusma/<ad>/<id>.mp3 (yoksa yazı süresiyle akar).
// Oyunun sessiz ayarına (M) uyar. Konuşma sürerken oyun arayüzü gizlenir, kamera kip içindedir (oyuncu yürümez).
import * as THREE from './lib/three.module.js';
import { dudakOlc } from './konusma-dudak.js';

const STIL = `
#konusmaKatman{position:fixed;inset:0;z-index:60;display:none;pointer-events:auto;font-family:"Segoe UI",Roboto,"Noto Sans",system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation;--renk:#f0b64a}
#konusmaKatman.acik{display:block}
#konusmaKatman .kz-serit{position:absolute;left:0;right:0;height:0;background:#000;transition:height .6s ease}
#konusmaKatman .kz-serit.ust{top:0}#konusmaKatman .kz-serit.alt{bottom:0}
#konusmaKatman.acik.goster .kz-serit{height:7.5vh}
#konusmaKatman .kz-kutu{position:absolute;left:50%;bottom:calc(7.5vh + 14px);transform:translate(-50%,12px);width:min(880px,calc(100vw - 32px));box-sizing:border-box;display:flex;gap:14px;align-items:flex-start;
  padding:14px 20px 16px;border-radius:16px;background:rgba(14,11,8,.80);backdrop-filter:blur(3px);box-shadow:0 6px 24px rgba(0,0,0,.35);opacity:0;transition:opacity .35s,transform .35s;color:#fff}
#konusmaKatman.goster .kz-kutu{opacity:1;transform:translate(-50%,0)}
#konusmaKatman .kz-portre{display:none}
#konusmaKatman .kz-govde{flex:1;min-width:0}
#konusmaKatman .kz-ad{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.12em;padding:3px 10px;border-radius:999px;color:#1a120a;background:var(--renk);margin-bottom:7px}
#konusmaKatman .kz-ku{font-size:clamp(17px,2.4vw,24px);line-height:1.35;font-weight:600;min-height:1.35em}
#konusmaKatman .kz-tr{font-size:clamp(13px,1.6vw,16px);line-height:1.35;color:#d9cdbb;font-style:italic;margin-top:5px;min-height:1.3em;opacity:0;transition:opacity .4s}
#konusmaKatman .kz-tr.gor{opacity:1}
#konusmaKatman .kz-devam{position:absolute;right:16px;bottom:10px;font-size:15px;color:#f0b64a;opacity:0;animation:kzZip 1s infinite}
#konusmaKatman .kz-devam.gor{opacity:1}
@keyframes kzZip{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
#konusmaKatman .kz-sec{display:none;flex-direction:column;gap:8px;margin-top:4px}
#konusmaKatman .kz-sec.gor{display:flex}
#konusmaKatman .kz-sec button{all:unset;cursor:pointer;display:flex;gap:12px;align-items:center;padding:9px 14px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);text-align:left}
#konusmaKatman .kz-sec button:hover,#konusmaKatman .kz-sec button:focus-visible{background:rgba(240,182,74,.22);border-color:#f0b64a}
#konusmaKatman .kz-sec b{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#f0b64a;color:#1a120a;font-size:13px}
#konusmaKatman .kz-sec span{display:block;font-size:clamp(15px,2vw,19px);font-weight:600}
#konusmaKatman .kz-sec i{display:block;font-size:clamp(12px,1.4vw,14px);color:#d9cdbb;margin-top:2px}
#konusmaKatman .kz-gec{all:unset;cursor:pointer;position:absolute;top:calc(7.5vh + 10px);right:14px;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.45);color:#eee;font-size:13px;opacity:0;transition:opacity .4s}
#konusmaKatman.goster .kz-gec{opacity:.85}

/* 1 · Sinema: kutusuz film altyazısı, konturlu beyaz yazı, Türkçesi sarı */
#konusmaKatman.tema-sinema .kz-kutu{background:none;box-shadow:none;backdrop-filter:none;text-align:center;justify-content:center;padding:0 12px;bottom:calc(7.5vh + 10px);width:min(860px,86vw)}
#konusmaKatman.tema-sinema .kz-ad{background:none;color:var(--renk);padding:0;margin-bottom:4px;font-size:12px;letter-spacing:.28em;text-shadow:0 0 3px #000,0 1px 3px #000}
#konusmaKatman.tema-sinema .kz-ku{font-size:clamp(15px,2vw,22px);line-height:1.3;font-weight:700;text-shadow:0 1px 3px #000,0 0 2px #000}
#konusmaKatman.tema-sinema .kz-tr{color:#ffe08a;font-size:clamp(12px,1.45vw,16px);margin-top:3px;text-shadow:0 1px 3px #000}
#konusmaKatman.tema-sinema .kz-sec{align-items:center}
#konusmaKatman.tema-sinema .kz-sec button{background:rgba(0,0,0,.5);border-color:rgba(255,255,255,.2);min-width:min(520px,80vw)}
#konusmaKatman.tema-sinema .kz-devam{display:none}

/* 2 · Badana: büfenin duvarı gibi kirli beyaz sıva, yeşil elle boyanmış yazı */
#konusmaKatman.tema-badana .kz-kutu{color:#226f37;border-radius:5px;padding:16px 22px 18px;
  background:#ebe4d3 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .4 0 0 0 0 .32 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
  box-shadow:0 8px 22px rgba(0,0,0,.45),inset 0 -22px 30px rgba(120,96,64,.22),inset 0 3px 0 rgba(70,66,58,.25);backdrop-filter:none;transform:translate(-50%,12px) rotate(-.6deg)}
#konusmaKatman.tema-badana.goster .kz-kutu{transform:translate(-50%,0) rotate(-.6deg)}
#konusmaKatman.tema-badana .kz-ad{background:#226f37;color:#f3eee0;border-radius:3px;transform:rotate(-2deg);letter-spacing:.16em}
#konusmaKatman.tema-badana .kz-ku{font-family:"Arial Rounded MT Bold","Trebuchet MS","Segoe UI",sans-serif;font-weight:800;font-size:clamp(19px,2.6vw,27px);text-shadow:1px 1px 0 rgba(34,111,55,.28),-.6px .4px 0 rgba(34,111,55,.35)}
#konusmaKatman.tema-badana .kz-tr{color:#5b4c37}
#konusmaKatman.tema-badana .kz-devam{color:#226f37}
#konusmaKatman.tema-badana .kz-sec button{background:rgba(255,255,255,.35);border:2px dashed rgba(34,111,55,.45);color:#226f37}
#konusmaKatman.tema-badana .kz-sec button:hover{background:rgba(34,111,55,.12);border-color:#226f37}
#konusmaKatman.tema-badana .kz-sec b{background:#226f37;color:#f3eee0;border-radius:3px}
#konusmaKatman.tema-badana .kz-sec i{color:#5b4c37}
#konusmaKatman.tema-badana .kz-gec{background:rgba(235,228,211,.85);color:#226f37}

/* 3 · Kilim: bordo zemin, kilim desenli kenar, krem yazı */
#konusmaKatman.tema-kilim .kz-kutu{background:#5a1313;color:#f6e7c8;border-radius:2px;padding:14px 22px 16px;border:9px solid transparent;backdrop-filter:none;
  border-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='27' height='27'%3E%3Crect width='27' height='27' fill='%231c2240'/%3E%3Cg id='d'%3E%3Cpath d='M4.5 0 9 4.5 4.5 9 0 4.5Z' fill='%23d9661f'/%3E%3Cpath d='M4.5 2.2 6.8 4.5 4.5 6.8 2.2 4.5Z' fill='%23f1dfb8'/%3E%3Ccircle cx='4.5' cy='4.5' r='1' fill='%238e1b1b'/%3E%3C/g%3E%3Cuse href='%23d' x='9'/%3E%3Cuse href='%23d' x='18'/%3E%3Cuse href='%23d' y='9'/%3E%3Cuse href='%23d' x='9' y='9'/%3E%3Cuse href='%23d' x='18' y='9'/%3E%3Cuse href='%23d' y='18'/%3E%3Cuse href='%23d' x='9' y='18'/%3E%3Cuse href='%23d' x='18' y='18'/%3E%3C/svg%3E") 9 round;
  box-shadow:0 10px 26px rgba(0,0,0,.5),inset 0 0 0 2px #d9661f}
#konusmaKatman.tema-kilim .kz-ad{background:#f1dfb8;color:#5a1313;border-radius:2px;font-family:Georgia,"Times New Roman",serif;letter-spacing:.2em}
#konusmaKatman.tema-kilim .kz-ad::before,#konusmaKatman.tema-kilim .kz-ad::after{content:"◆";color:#d9661f;margin:0 6px;font-size:10px}
#konusmaKatman.tema-kilim .kz-ku{font-family:Georgia,"Times New Roman",serif;font-weight:700}
#konusmaKatman.tema-kilim .kz-tr{color:#e7c493}
#konusmaKatman.tema-kilim .kz-devam{color:#d9661f}
#konusmaKatman.tema-kilim .kz-sec button{border-radius:2px;background:rgba(241,223,184,.08);border:1px solid #d9661f}
#konusmaKatman.tema-kilim .kz-sec button:hover{background:rgba(217,102,31,.25)}
#konusmaKatman.tema-kilim .kz-sec b{border-radius:2px;transform:rotate(45deg);background:#d9661f;color:#fff}
#konusmaKatman.tema-kilim .kz-sec b::first-letter{display:inline-block}
#konusmaKatman.tema-kilim .kz-sec i{color:#e7c493}

/* 4 · Balon: çizgi roman balonu, konuşanın başının üstünde */
#konusmaKatman.tema-balon .kz-serit{display:none}
#konusmaKatman.tema-balon .kz-kutu{width:max-content;max-width:min(440px,78vw);background:#fffdf7;color:#141414;border:3px solid #141414;border-radius:22px;padding:10px 16px 12px;
  box-shadow:5px 6px 0 rgba(0,0,0,.35);backdrop-filter:none;bottom:auto;top:var(--by,60%);left:var(--bx,50%);transform:translate(-50%,calc(-100% + 10px));transition:opacity .25s,transform .25s}
#konusmaKatman.tema-balon.goster .kz-kutu{transform:translate(-50%,-100%)}
#konusmaKatman.tema-balon .kz-kutu::after{content:"";position:absolute;bottom:-17px;left:calc(50% + var(--kuyruk,0px) - 12px);border:12px solid transparent;border-top:16px solid #141414;border-bottom:0}
#konusmaKatman.tema-balon .kz-kutu::before{content:"";position:absolute;bottom:-11px;left:calc(50% + var(--kuyruk,0px) - 8px);border:8px solid transparent;border-top:11px solid #fffdf7;border-bottom:0;z-index:1}
#konusmaKatman.tema-balon .kz-kutu.serbest{top:auto;bottom:24px;left:50%;transform:translate(-50%,0);width:min(700px,calc(100vw - 32px));max-width:none}
#konusmaKatman.tema-balon .kz-kutu.serbest::after,#konusmaKatman.tema-balon .kz-kutu.serbest::before{display:none}
#konusmaKatman.tema-balon .kz-ad{background:none;color:#141414;padding:0;margin-bottom:2px;font-size:11px;border-bottom:3px solid var(--renk);border-radius:0}
#konusmaKatman.tema-balon .kz-ku{font-family:"Comic Sans MS","Chalkboard SE","Trebuchet MS",sans-serif;font-weight:700;font-size:clamp(16px,2.1vw,21px)}
#konusmaKatman.tema-balon .kz-tr{color:#55504a;font-size:clamp(12px,1.4vw,14px)}
#konusmaKatman.tema-balon .kz-devam{color:#141414;right:12px;bottom:6px;font-size:12px}
#konusmaKatman.tema-balon .kz-sec button{background:#fff;border:2px solid #141414;border-radius:16px;color:#141414;box-shadow:3px 3px 0 rgba(0,0,0,.25)}
#konusmaKatman.tema-balon .kz-sec button:hover{background:#fff3c4}
#konusmaKatman.tema-balon .kz-sec b{background:#141414;color:#fff}
#konusmaKatman.tema-balon .kz-sec i{color:#55504a}
#konusmaKatman.tema-balon .kz-gec{top:10px}

/* 5 · Klasik oyun: portreli panel, altın çerçeve, isim levhası */
#konusmaKatman.tema-klasik .kz-kutu{background:linear-gradient(180deg,rgba(28,36,64,.96),rgba(12,16,32,.96));border:2px solid #c9a24a;border-radius:10px;padding:18px 22px 16px 16px;gap:18px;backdrop-filter:none;
  box-shadow:0 0 0 4px rgba(12,16,32,.92),0 0 0 6px #7a5d22,0 12px 30px rgba(0,0,0,.5)}
#konusmaKatman.tema-klasik .kz-portre{display:block;flex:none;width:clamp(64px,8.5vw,96px);aspect-ratio:1;border-radius:50%;overflow:hidden;border:3px solid #c9a24a;background:radial-gradient(circle at 50% 30%,#5a6a8c,#1a2036);box-shadow:0 0 0 3px rgba(12,16,32,.9)}
#konusmaKatman.tema-klasik .kz-portre svg{width:100%;height:100%;display:block}
#konusmaKatman.tema-klasik .kz-ad{position:absolute;top:-15px;left:calc(clamp(64px,8.5vw,96px) + 28px);margin:0;background:linear-gradient(#ecd07a,#b8892c);color:#1d1406;border-radius:3px;font-family:Georgia,"Times New Roman",serif;letter-spacing:.14em;padding:4px 16px;box-shadow:0 2px 6px rgba(0,0,0,.55)}
#konusmaKatman.tema-klasik .kz-govde{padding-top:6px}
#konusmaKatman.tema-klasik .kz-ku{font-family:Georgia,"Times New Roman",serif;font-weight:600}
#konusmaKatman.tema-klasik .kz-tr{color:#b7c2dc}
#konusmaKatman.tema-klasik .kz-devam{color:#e3c46a}
#konusmaKatman.tema-klasik .kz-sec button{border-radius:6px;background:rgba(201,162,74,.08);border:1px solid rgba(201,162,74,.5)}
#konusmaKatman.tema-klasik .kz-sec button:hover{background:rgba(201,162,74,.24);border-color:#e3c46a}
#konusmaKatman.tema-klasik .kz-sec b{background:linear-gradient(#ecd07a,#b8892c)}
#konusmaKatman.tema-klasik .kz-sec i{color:#b7c2dc}

/* 6 · Karaoke: Reels gibi kalın konturlu yazı, söylenen kelime sarı */
#konusmaKatman.tema-karaoke .kz-serit{display:none}
#konusmaKatman.tema-karaoke .kz-kutu{background:none;box-shadow:none;backdrop-filter:none;text-align:center;justify-content:center;padding:0 12px;bottom:7vh;width:min(960px,calc(100vw - 24px))}
#konusmaKatman.tema-karaoke .kz-ad{font-size:11px;padding:2px 10px;margin-bottom:8px;box-shadow:0 2px 6px rgba(0,0,0,.4)}
#konusmaKatman.tema-karaoke .kz-ku{font-family:"Arial Black","Segoe UI Black","Segoe UI",sans-serif;font-weight:900;font-size:clamp(20px,3vw,33px);line-height:1.55}
#konusmaKatman.tema-karaoke .kz-ku span{color:rgba(255,255,255,.72);text-shadow:0 2px 0 #000,0 0 3px #000,0 0 6px rgba(0,0,0,.8);padding:0 .12em;border-radius:7px;transition:background .1s,color .1s}
#konusmaKatman.tema-karaoke .kz-ku span.gecti{color:#fff}
#konusmaKatman.tema-karaoke .kz-ku span.simdi{background:#ffd23f;color:#141414;text-shadow:none}
#konusmaKatman.tema-karaoke .kz-tr{display:inline-block;background:rgba(0,0,0,.55);color:#fff;padding:3px 12px;border-radius:8px;font-style:normal;margin-top:8px}
#konusmaKatman.tema-karaoke .kz-sec{align-items:center}
#konusmaKatman.tema-karaoke .kz-sec button{background:rgba(0,0,0,.55);border:2px solid rgba(255,255,255,.35);border-radius:999px;min-width:min(520px,80vw)}
#konusmaKatman.tema-karaoke .kz-sec button:hover{border-color:#ffd23f}
#konusmaKatman.tema-karaoke .kz-sec b{background:#ffd23f}
#konusmaKatman.tema-karaoke .kz-devam{display:none}
#konusmaKatman.tema-karaoke .kz-gec{top:10px}

.konusma-acik #ust,.konusma-acik #harita,.konusma-acik #sagDugmeler,.konusma-acik #gosterge,.konusma-acik #tuslar,.konusma-acik #dokunmatik,
.konusma-acik #etkilesim,.konusma-acik #olcum,.konusma-acik #mesafe,.konusma-acik #nefesKutu,.konusma-acik #rotaBilgi,.konusma-acik #etiket,
.konusma-acik #santiyeHud,.konusma-acik #varis{display:none!important}
.kz-balon{position:fixed;z-index:55;transform:translate(-50%,-100%);max-width:min(320px,70vw);padding:8px 12px;border-radius:12px;background:rgba(255,250,240,.95);color:#1a120a;
  font-family:"Segoe UI",Roboto,"Noto Sans",system-ui,sans-serif;font-size:15px;font-weight:600;line-height:1.3;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.25);transition:opacity .3s}
.kz-balon i{display:block;font-weight:400;font-size:12px;color:#5b4a36;margin-top:2px}
.kz-balon::after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:rgba(255,250,240,.95)}
`;

// Altyazı temaları (?altyazi=0…6 ya da adı; seçim localStorage 'agri.altyazi'). Varsayılan 1 · sinema (kullanıcı seçti, 2026-12-17); 'kutu' ilk sürüm.
export const ALTYAZI_TEMALARI = ['kutu', 'sinema', 'badana', 'kilim', 'balon', 'klasik', 'karaoke'];
function temaOku() {
  try {
    const p = new URLSearchParams(location.search).get('altyazi');
    if (p) return ALTYAZI_TEMALARI[Number(p)] ?? (ALTYAZI_TEMALARI.includes(p) ? p : 'sinema');
    const k = localStorage.getItem('agri.altyazi');
    if (ALTYAZI_TEMALARI.includes(k)) return k;
  } catch {}
  return 'sinema';
}

// Klasik temanın portreleri (çizim siluet): yaşlı kasketli bıyıklı, genç
const PORTRE = {
  kasketli: `<svg viewBox="0 0 100 100"><path d="M14 100C17 79 32 70 50 70s33 9 36 30Z" fill="#2c3346"/><path d="M41 70l9 10 9-10" fill="#e9e4d8"/><rect x="43" y="58" width="14" height="14" fill="#b98a68"/><ellipse cx="50" cy="47" rx="17" ry="20" fill="#d3a27c"/><path d="M29 41c0-13 10-20 22-20 13 0 21 6 22 14l6 5c-12 3-38 4-50 1Z" fill="#6b5641"/><path d="M33 39c8 2 26 2 38-1" stroke="#4d3d2e" stroke-width="2" fill="none"/><path d="M39 57c5-4 17-4 22 0-6 3-16 3-22 0Z" fill="#8a8178"/><circle cx="43" cy="48" r="1.9" fill="#2a1d14"/><circle cx="57" cy="48" r="1.9" fill="#2a1d14"/><path d="M38 44h8M54 44h8" stroke="#6f6358" stroke-width="2"/></svg>`,
  genc: `<svg viewBox="0 0 100 100"><path d="M14 100C17 79 32 71 50 71s33 8 36 29Z" fill="#cfe2f2"/><rect x="43" y="59" width="14" height="14" fill="#d9a987"/><ellipse cx="50" cy="46" rx="16" ry="20" fill="#e6b896"/><path d="M33 42c-2-15 7-23 18-23 12 0 20 8 17 22-3-8-9-12-17-12-8 0-15 4-18 13Z" fill="#1f2329"/><circle cx="43" cy="47" r="1.9" fill="#2a1d14"/><circle cx="57" cy="47" r="1.9" fill="#2a1d14"/><path d="M45 57c3 2 7 2 10 0" stroke="#9c5a48" stroke-width="1.8" fill="none"/><path d="M38 42h9M53 42h9" stroke="#2a2522" stroke-width="2"/></svg>`,
};

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function konusmaSistemi(ctx) {
  if (ctx.konusma) return ctx.konusma;
  const { kamera } = ctx;

  // ---- ekran ----
  const stil = document.createElement('style'); stil.textContent = STIL; document.head.appendChild(stil);
  const kat = document.createElement('div'); kat.id = 'konusmaKatman';
  kat.innerHTML = '<div class="kz-serit ust"></div><div class="kz-serit alt"></div><button class="kz-gec" type="button">Geç ⏭</button>'
    + '<div class="kz-kutu"><div class="kz-portre"></div><div class="kz-govde"><div class="kz-ad"></div><div class="kz-ku"></div><div class="kz-tr"></div><div class="kz-sec"></div></div><div class="kz-devam">▼</div></div>';
  document.body.appendChild(kat);
  const $ = (s) => kat.querySelector(s);
  const kutuEl = $('.kz-kutu'), portreEl = $('.kz-portre'), adEl = $('.kz-ad'), kuEl = $('.kz-ku'), trEl = $('.kz-tr'), secEl = $('.kz-sec'), devamEl = $('.kz-devam');
  let tema = 'kutu';
  function temaAyarla(ad, kaydet = false) {
    if (!ALTYAZI_TEMALARI.includes(ad)) return tema;
    kat.classList.remove(`tema-${tema}`); tema = ad; kat.classList.add(`tema-${tema}`);
    if (satir) satirYazisiKur(); else kutuEl.classList.add('serbest');
    if (kaydet) try { localStorage.setItem('agri.altyazi', ad); } catch {}
    return tema;
  }
  // konuşanın görünüşü: renk, ad, portre
  function konusan(kim) {
    const kisi = aktif.tanim.veri.KISILER[kim] ?? {};
    kutuEl.style.setProperty('--renk', kisi.renk ?? '#f0b64a');
    adEl.textContent = kisi.ad ?? kim.toUpperCase(); adEl.style.visibility = '';
    portreEl.innerHTML = kisi.svg ?? PORTRE[kisi.portre] ?? PORTRE.genc;
  }
  // Kurmancî satır bir kerede, olduğu gibi görünür (kullanıcı: harf harf değil, kelime büyümesi de yok).
  // Yalnız karaoke temasında kelimeler ayrı span: söylenen kelime sarı (harf sayısı + noktalama duraklaması sese yayılır).
  function satirYazisiKur() {
    satir.simdi = -2; satir.kelimeler = null;
    if (tema !== 'karaoke') { kuEl.textContent = satir.metin; return; }
    kuEl.textContent = ''; satir.kelimeler = [];
    let top = 0;
    for (const parca of satir.metin.split(/(\s+)/)) {
      if (!parca) continue;
      if (/^\s+$/.test(parca)) { kuEl.append(parca); continue; }
      const sp = document.createElement('span'); sp.textContent = parca; kuEl.append(sp);
      const harf = Math.max(1, Array.from(parca.replace(/[^\p{L}\p{N}]/gu, '')).length);
      const durak = /[.!?…:]$/.test(parca) ? 4 : /[,;]$/.test(parca) ? 2.5 : 0;
      satir.kelimeler.push({ sp, bas: top, son: top + harf }); top += harf + durak;
    }
    satir.toplam = top;
  }
  const _bv = new THREE.Vector3();
  function balonYerlestir() { // balon teması: konuşanın başının üstüne (görünmüyorsa alta)
    if (tema !== 'balon') return;
    const p = satir && aktif?.tanim.sahne.basKonum?.(satir.kim, _bv);
    if (p) p.project(kamera);
    if (!p || p.z > 1 || Math.abs(p.x) > 0.95 || p.y > 0.95 || p.y < -0.9) { kutuEl.classList.add('serbest'); return; }
    kutuEl.classList.remove('serbest');
    const hx = ((p.x + 1) / 2) * innerWidth, hy = ((1 - p.y) / 2) * innerHeight;
    const w = kutuEl.offsetWidth || 300, h = kutuEl.offsetHeight || 80;
    const bx = Math.min(innerWidth - w / 2 - 10, Math.max(w / 2 + 10, hx)), by = Math.max(h + 14, hy - innerHeight * 0.09);
    kutuEl.style.setProperty('--bx', `${bx}px`); kutuEl.style.setProperty('--by', `${by}px`);
    kutuEl.style.setProperty('--kuyruk', `${Math.max(-w / 2 + 24, Math.min(w / 2 - 24, hx - bx))}px`);
  }

  // ---- ses ----
  let ac = null, kazanc = null, analiz = null, analizVeri = null;
  const tamponlar = new Map(); // `${ad}/${id}` → Promise<AudioBuffer|null>
  function sesHazir() {
    if (!ac) {
      const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      kazanc = ac.createGain(); analiz = ac.createAnalyser(); analiz.fftSize = 512;
      analizVeri = new Uint8Array(analiz.fftSize);
      kazanc.connect(analiz); analiz.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    kazanc.gain.value = ctx.ses?.sessiz ? 0 : 1;
    return ac;
  }
  function tampon(ad, id) {
    if (aktif?.tanim.sessiz && aktif.tanim.ad === ad) return Promise.resolve(null); // yazılı konuşma (hikaye.js): ses dosyası aranmaz
    const k = `${ad}/${id}`;
    if (!tamponlar.has(k)) {
      tamponlar.set(k, (async () => {
        try {
          const r = await fetch(`ses/konusma/${ad}/${id}.mp3`);
          if (!r.ok || !sesHazir()) return null;
          const b = await r.arrayBuffer();
          return await new Promise((ok, red) => { const p = ac.decodeAudioData(b, ok, red); if (p?.then) p.then(ok, red); });
        } catch { return null; }
      })());
    }
    return tamponlar.get(k);
  }
  let caliyor = null, seslenen = null; // sohbetteki satırın, seslenmenin (konuşma dışı) sesi
  function cal(buf, sesSeviye = 1) {
    if (!buf || !sesHazir()) return null;
    const kaynak = ac.createBufferSource(); kaynak.buffer = buf;
    const g = ac.createGain(); g.gain.value = sesSeviye;
    kaynak.connect(g); g.connect(kazanc); kaynak.start();
    return kaynak;
  }
  function sesSiddeti() {
    if (!analiz || !(caliyor || seslenen)) return 0;
    analiz.getByteTimeDomainData(analizVeri);
    let t = 0; for (let i = 0; i < analizVeri.length; i++) { const v = (analizVeri[i] - 128) / 128; t += v * v; }
    return Math.min(1, Math.sqrt(t / analizVeri.length) * 5);
  }
  // ses kapalıyken ya da dosyası yokken ağız yine oynasın: hece hızında açılıp kapanan sahte şiddet
  const yapaySiddet = (t) => Math.max(0, Math.sin(t * 15) * 0.5 + Math.sin(t * 9.1 + 1) * 0.35) * (Math.sin(t * 2.3) > -0.8 ? 0.7 : 0.1);

  // ---- durum ----
  let aktif = null;          // { tanim, durum, iptal, oncekiKip }
  let satir = null;          // { id, kim, metin, kelimeler, sure, t, bekle, cozum, kaynak }
  let secim = null;          // { cozum, sayi }
  let siddet = 0;
  temaAyarla(temaOku());
  const cekim = { a: new THREE.Vector3(), b: new THREE.Vector3(), hedefPoz: new THREE.Vector3(), hedefBak: new THREE.Vector3(), basPoz: new THREE.Vector3(), basBak: new THREE.Vector3(), kayma: new THREE.Vector3(), fov: 45, t: 0, gecis: 0 };

  function cekimKur(ad, gecis = 0) {
    const c = aktif?.tanim.sahne.cekim?.(ad);
    if (!c) return;
    cekim.basPoz.copy(kamera.position);
    kamera.getWorldDirection(cekim.basBak).multiplyScalar(5).add(kamera.position);
    cekim.hedefPoz.copy(c.poz); cekim.hedefBak.copy(c.bak);
    cekim.kayma.copy(c.kayma ?? new THREE.Vector3());
    cekim.fov = c.fov ?? 45; cekim.t = 0; cekim.gecis = gecis;
  }

  function ilerle() { // dokun / Boşluk: sıradaki satıra geç
    if (secim || !satir) return;
    satirBitir();
  }
  function satirBitir() {
    if (!satir) return;
    try { satir.kaynak?.stop(); } catch {}
    caliyor = null;
    const c = satir.cozum; satir = null; c();
  }

  async function satirOyna(id, cekimAdi) {
    const { tanim } = aktif;
    const c = tanim.veri.CUMLELER[id], kisi = tanim.veri.KISILER[c.kim];
    cekimKur(cekimAdi ?? c.kim, 0);
    void kisi; konusan(c.kim);
    kuEl.textContent = ''; trEl.textContent = c.tr; trEl.classList.remove('gor'); devamEl.classList.remove('gor');
    const buf = await tampon(tanim.ad, id);
    if (aktif?.iptal) return;
    const sure = buf ? buf.duration : Math.max(1.2, Array.from(c.ku).length * 0.065);
    return new Promise((cozum) => {
      satir = { id, kim: c.kim, metin: c.ku, sure, t: 0, cozum,
        bekle: Math.min(1.1, 0.45 + c.tr.length * 0.006), kaynak: null, kelimeler: null }; // cümle sonu kısa bekleme (kullanıcı: uzun beklemesin)
      satirYazisiKur(); balonYerlestir();
      satir.kaynak = cal(buf); caliyor = satir.kaynak;
      if (satir.kaynak) satir.sesBasi = ac.currentTime;
      const k = satir.kaynak; // atlanan satırın geç gelen 'bitti' olayı yeni satırın sesini kapatmasın
      if (k) k.onended = () => { if (caliyor === k) caliyor = null; };
    });
  }

  function secimBekle(idler) {
    const { tanim } = aktif;
    secEl.innerHTML = '';
    idler.forEach((id, i) => {
      const c = tanim.veri.CUMLELER[id];
      const b = document.createElement('button'); b.type = 'button';
      b.innerHTML = `<b>${i + 1}</b><div><span></span><i></i></div>`;
      b.querySelector('span').textContent = c.ku; b.querySelector('i').textContent = c.tr;
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); sec(i); });
      secEl.appendChild(b);
    });
    konusan('oyuncu'); if (tanim.sessiz) adEl.style.visibility = 'hidden'; // hikâyede "Sen" yazısı karşıdakinin yüzüne düşmesin (yer değişmez)
    if (tema === 'balon') kutuEl.classList.add('serbest');
    kuEl.textContent = ''; trEl.textContent = ''; devamEl.classList.remove('gor'); secEl.classList.add('gor');
    return new Promise((cozum) => { secim = { cozum, sayi: idler.length }; });
  }
  function sec(i) {
    if (!secim || i < 0 || i >= secim.sayi) return;
    const c = secim.cozum; secim = null; secEl.classList.remove('gor'); secEl.innerHTML = ''; c(i);
  }

  async function akis() {
    const { tanim, durum: d } = aktif;
    const { AKIS } = tanim.veri;
    const kullanilan = new Set();
    d.konuSayisi = 0;
    d.eylem = (ad) => { try { tanim.eylemler?.[ad]?.(d); } catch (e) { console.warn('[konuşma] eylem', ad, e); } };
    // sesleri önden indir (ilk cümleler beklenir, kalanı arkada)
    const hepsi = Object.keys(tanim.veri.CUMLELER).filter((id) => id !== 'a0');
    await Promise.race([Promise.all(hepsi.slice(0, 4).map((id) => tampon(tanim.ad, id))), new Promise((r) => setTimeout(r, 2500))]);
    for (const id of hepsi) tampon(tanim.ad, id);
    const coz = (g) => (typeof g === 'function' ? g(d) : g);
    let ad = coz(AKIS.giris), adim = 0;
    while (ad && !aktif.iptal && adim++ < 200) {
      const n = AKIS[ad]; if (!n) break;
      if (n.eylem) d.eylem(n.eylem);
      for (const id of coz(n.soyle) ?? []) { if (aktif.iptal) break; await satirOyna(id, n.kamera?.[id]); }
      if (aktif.iptal) break;
      n.sonra?.(d);
      if (n.konu) d.konuSayisi++;
      if (n.son) break;
      if (n.sec) {
        const secenek = n.sec.filter((s) => !(s.bir && kullanilan.has(s.c)));
        const i = await secimBekle(secenek.map((s) => s.c));
        if (aktif.iptal) break;
        const s = secenek[i]; if (s.bir) kullanilan.add(s.c);
        await satirOyna(s.c);
        ad = coz(s.git);
      } else ad = coz(n.git);
    }
    bitir();
  }

  function tus(e) {
    if (!aktif) return;
    if (aktif.tanim.sessiz && e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); return; } // basılı kalan F yazılı satırları atlamasın
    const k = e.code;
    if (k === 'Space' || k === 'Enter' || k === 'KeyF' || k === 'NumpadEnter') ilerle();
    else if (/^(Digit|Numpad)[1-9]$/.test(k)) sec(Number(k.slice(-1)) - 1);
    else if (k === 'Escape') gec();
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  kat.addEventListener('pointerdown', (e) => { if (e.target.closest('.kz-gec')) return; e.preventDefault(); ilerle(); });
  $('.kz-gec').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); gec(); });

  function gec() {
    if (!aktif) return;
    aktif.iptal = true;
    if (secim) { const c = secim.cozum; secim = null; c(0); }
    if (satir) satirBitir();
  }

  function bitir() {
    if (!aktif) return;
    const a = aktif;
    kat.classList.remove('goster');
    secEl.classList.remove('gor'); secEl.innerHTML = '';
    removeEventListener('keydown', tus, true);
    setTimeout(() => { if (!aktif) kat.classList.remove('acik'); }, 450);
    document.documentElement.classList.remove('konusma-acik');
    aktif = null; satir = null; secim = null; caliyor = null;
    try { a.tanim.bitince?.(a.durum, a.iptal); } catch (e) { console.warn('[konuşma] bitince', e); }
    if (ctx.kip.aktifAd === 'konusma') ctx.kip.gec('yaya', (typeof a.tanim.kalkis === 'function' ? a.tanim.kalkis() : a.tanim.kalkis) ?? null);
  }

  // ---- kip: kamera ve oyuncu konumu konuşmada ----
  const kip = {
    ad: 'konusma',
    gir() {},
    cik() {},
    guncelle(c, dt) {
      if (!aktif) return;
      if (kazanc) kazanc.gain.value = ctx.ses?.sessiz ? 0 : 1;
      const suruyor = !!satir && satir.t < satir.sure, sessiz = suruyor && (!satir.kaynak || !!ctx.ses?.sessiz);
      siddet += ((sessiz ? yapaySiddet(satir.t) : sesSiddeti()) - siddet) * Math.min(1, dt * 18);
      if (satir) {
        if (!api.dondur) satir.t += dt;
        const u = satir.kelimeler ? (satir.t / Math.max(0.3, satir.sure * 0.96)) * satir.toplam : 0;
        const simdi = !satir.kelimeler || u >= satir.toplam ? -1 : satir.kelimeler.findIndex((k) => k.bas <= u && u < k.son);
        if (satir.kelimeler && simdi !== satir.simdi) {
          satir.simdi = simdi;
          satir.kelimeler.forEach((k, i) => { k.sp.classList.toggle('simdi', i === simdi); k.sp.classList.toggle('gecti', k.son <= u); });
        }
        if (satir.t > 0.15) trEl.classList.add('gor');
        if (satir.t >= satir.sure) devamEl.classList.add('gor');
        balonYerlestir();
        if (!api.dondur && satir.t >= satir.sure + satir.bekle) satirBitir();
      }
      const dudak = (satir?.kim === 'oyuncu' || satir?.kim === 'apo') && satir.kaynak
        ? dudakOlc(satir.kaynak.buffer, api.dondur || ac.state !== 'running' ? satir.t : ac.currentTime - satir.sesBasi)
        : null;
      aktif?.tanim.sahne.konusuyor?.(satir?.kim ?? null, satir ? siddet : 0, dt, { suruyor, dudak, kalan: satir ? Math.max(0, satir.sure - satir.t) : 0 });
    },
    kamera(c, dt) {
      if (!aktif) return;
      cekim.t += dt;
      const k = cekim.gecis > 0 ? ease(cekim.t / cekim.gecis) : 1;
      cekim.a.copy(cekim.basPoz).lerp(cekim.hedefPoz, k).addScaledVector(cekim.kayma, cekim.t);
      cekim.b.copy(cekim.basBak).lerp(cekim.hedefBak, k);
      kamera.position.copy(cekim.a); kamera.lookAt(cekim.b);
      if (Math.abs(kamera.fov - cekim.fov) > 0.01) { kamera.fov += (cekim.fov - kamera.fov) * (cekim.gecis > 0 && k < 1 ? k : 1); kamera.updateProjectionMatrix(); }
    },
    konum() {
      const p = aktif?.tanim.sahne.konum ?? { x: 0, y: 0, z: 0, yon: 0 };
      return { x: p.x, y: p.y, z: p.z, yon: p.yon, hiz: 0, vites: '', rpm: 0, nefes: 100 };
    },
  };
  ctx.kip.kaydet('konusma', kip);

  // ---- konuşma dışı tek cümle + baş üstü balon ----
  const _v = new THREE.Vector3();
  // konusuyor(seviye, kalan, dudak) seslenirken her kare çalışır. Bitince (0, 0) gönderilir.
  function seslen(tanim, id, { konum, sesSeviye = 1, konusuyor = null } = {}) {
    const c = tanim.veri.CUMLELER[id]; if (!c) return;
    const balon = document.createElement('div'); balon.className = 'kz-balon';
    balon.innerHTML = '<span></span><i></i>'; balon.querySelector('span').textContent = c.ku; balon.querySelector('i').textContent = c.tr;
    document.body.appendChild(balon);
    let bitis = performance.now() + 4000, bas = 0, sus = 0, kayit = null, sesBasi = 0;
    tampon(tanim.ad, id).then((buf) => {
      const sure = buf ? buf.duration : Math.max(1.2, Array.from(c.ku).length * 0.065);
      if (buf) { const k = seslenen = cal(buf, sesSeviye); if (k) k.onended = () => { if (seslenen === k) seslenen = null; }; bitis = performance.now() + buf.duration * 1000 + 1800; }
      kayit = buf; sesBasi = ac?.currentTime ?? 0;
      bas = performance.now(); sus = bas + sure * 1000;
    });
    const dongu = () => {
      const n = performance.now();
      if (n > bitis || aktif) { balon.remove(); konusuyor?.(0, 0); return; }
      if (konusuyor && bas) {
        const an = seslenen && ac?.state === 'running' ? ac.currentTime - sesBasi : (n - bas) / 1000;
        const seviye = seslenen && !ctx.ses?.sessiz ? sesSiddeti() : yapaySiddet(an);
        konusuyor(n < sus ? seviye : 0, Math.max(0, (sus - n) / 1000), n < sus && kayit ? dudakOlc(kayit, an) : null);
      }
      const p = konum?.();
      if (p) {
        _v.copy(p).project(kamera);
        const gor = _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05;
        balon.style.opacity = gor ? '1' : '0';
        balon.style.left = `${((_v.x + 1) / 2) * innerWidth}px`; balon.style.top = `${((1 - _v.y) / 2) * innerHeight - 8}px`;
      }
      requestAnimationFrame(dongu);
    };
    dongu();
  }

  const api = {
    get aktif() { return !!aktif; },
    // tanim: { ad, veri, durum, sahne, eylemler, bitince, kalkis, sessiz } (sessiz: yazılı, ses dosyasız konuşma; kişide svg: hazır portre yerine)
    baslat(tanim) {
      if (aktif) return false;
      sesHazir();
      aktif = { tanim, durum: tanim.durum, iptal: false, oncekiKip: ctx.kip.aktifAd };
      document.documentElement.classList.add('konusma-acik');
      kat.classList.add('acik'); requestAnimationFrame(() => kat.classList.add('goster'));
      addEventListener('keydown', tus, true);
      ctx.kip.gec('konusma');
      cekimKur('genis', 1.1);
      akis().catch((e) => { console.warn('[konuşma]', e); bitir(); });
      return true;
    },
    seslen,
    gec,
    // büfeye yaklaşırken boşta: bütün sesleri indir ve çöz (sohbet başlarken beklemesin)
    onYukle(tanim) { for (const id of Object.keys(tanim.veri.CUMLELER)) tampon(tanim.ad, id); },
    get tema() { return tema; },
    temaAyarla,
    dondur: false, // deneme: satırı ekranda tut
    satirOrani(r) { if (satir) satir.t = satir.sure * r; }, // deneme: sesin ne kadarı geçmiş
    // denetim için: ekranda ne var
    get ekran() { return aktif ? { ad: adEl.textContent, ku: kuEl.textContent, tr: trEl.textContent, secenek: [...secEl.querySelectorAll('span')].map((s) => s.textContent), satir: satir?.id ?? null } : null; },
    sec, ilerle,
  };
  ctx.konusma = api;
  if (typeof window !== 'undefined') window.__konusma = api; // deneme betikleri
  return api;
}
