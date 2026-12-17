// Oyun içi sesli konuşma (hikâyeli sohbet). Genel: her konuşma kendi verisini (ornek/konusmalar/<ad>.js) ve sahnesini verir.
//   const k = konusmaSistemi(ctx);            // ctx.konusma; 'konusma' kipini kaydeder
//   k.baslat({ ad, veri: { KISILER, CUMLELER, AKIS }, durum, sahne, eylemler, bitince })
//     sahne.cekim(ad) → { poz, bak, fov, kayma }   dünya uzayında kamera çekimi ('apo' = Apo konuşuyor, 'oyuncu', 'genis'…)
//     sahne.konum   → { x, y, z, yon }            konuşma sürerken oyuncunun konumu (harita, bölge yükleme)
//     sahne.konusuyor(kim, seviye, dt)             her kare: konuşanın ses şiddeti 0–1 (baş sallama, bakış)
//     eylemler[ad](durum)                          akıştaki 'eylem' adları (görev, ipucu, yol tarifi…)
//     bitince(durum)                               konuşma bitti ya da geçildi (oyuncuyu kaldır, kipi geri ver)
//   k.seslen({ ad, veri }, id, { konum: () => Vector3 }) → konuşma dışında tek cümle + baş üstü balon (ör. "Lawo, were…")
// Ekran: üst/alt sinema şeritleri, altta kutu: konuşanın adı (renkli hap), Kurmancî büyük, Türkçe çevirisi küçük ve italik
// (C:\KürtçeReels altyazı düzeni). Yazı sesle birlikte akar; dokun / Boşluk / Enter / F: hızlandır, sonra ilerle.
// Seçenekler 1–3 tuşları ya da dokunarak. Sağ üstte "Geç". Ses: ornek/ses/konusma/<ad>/<id>.mp3 (yoksa yazı süresiyle akar).
// Oyunun sessiz ayarına (M) uyar. Konuşma sürerken oyun arayüzü gizlenir, kamera kip içindedir (oyuncu yürümez).
import * as THREE from './lib/three.module.js';

const STIL = `
#konusmaKatman{position:fixed;inset:0;z-index:60;display:none;pointer-events:auto;font-family:"Segoe UI",Roboto,"Noto Sans",system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation}
#konusmaKatman.acik{display:block}
#konusmaKatman .kz-serit{position:absolute;left:0;right:0;height:0;background:#000;transition:height .6s ease}
#konusmaKatman .kz-serit.ust{top:0}#konusmaKatman .kz-serit.alt{bottom:0}
#konusmaKatman.acik.goster .kz-serit{height:7.5vh}
#konusmaKatman .kz-kutu{position:absolute;left:50%;bottom:calc(7.5vh + 14px);transform:translate(-50%,12px);width:min(880px,calc(100vw - 32px));box-sizing:border-box;
  padding:14px 20px 16px;border-radius:16px;background:rgba(14,11,8,.80);backdrop-filter:blur(3px);box-shadow:0 6px 24px rgba(0,0,0,.35);opacity:0;transition:opacity .35s,transform .35s;color:#fff}
#konusmaKatman.goster .kz-kutu{opacity:1;transform:translate(-50%,0)}
#konusmaKatman .kz-ad{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.12em;padding:3px 10px;border-radius:999px;color:#1a120a;margin-bottom:7px}
#konusmaKatman .kz-ku{font-size:clamp(17px,2.4vw,24px);line-height:1.35;font-weight:600;min-height:1.35em}
#konusmaKatman .kz-tr{font-size:clamp(13px,1.6vw,16px);line-height:1.35;color:#d9cdbb;font-style:italic;margin-top:5px;min-height:1.3em;opacity:0;transition:opacity .4s}
#konusmaKatman .kz-tr.gor{opacity:1}
#konusmaKatman .kz-devam{position:absolute;right:16px;bottom:10px;font-size:15px;color:#f0b64a;opacity:0;animation:kzZip 1s infinite}
#konusmaKatman .kz-devam.gor{opacity:1}
@keyframes kzZip{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
#konusmaKatman .kz-sec{display:none;flex-direction:column;gap:8px;margin-top:4px}
#konusmaKatman .kz-sec.gor{display:flex}
#konusmaKatman .kz-sec button{all:unset;cursor:pointer;display:flex;gap:12px;align-items:center;padding:9px 14px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}
#konusmaKatman .kz-sec button:hover,#konusmaKatman .kz-sec button:focus-visible{background:rgba(240,182,74,.22);border-color:#f0b64a}
#konusmaKatman .kz-sec b{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#f0b64a;color:#1a120a;font-size:13px}
#konusmaKatman .kz-sec span{display:block;font-size:clamp(15px,2vw,19px);font-weight:600}
#konusmaKatman .kz-sec i{display:block;font-size:clamp(12px,1.4vw,14px);color:#d9cdbb;margin-top:2px}
#konusmaKatman .kz-gec{all:unset;cursor:pointer;position:absolute;top:calc(7.5vh + 10px);right:14px;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.45);color:#eee;font-size:13px;opacity:0;transition:opacity .4s}
#konusmaKatman.goster .kz-gec{opacity:.85}
.konusma-acik #ust,.konusma-acik #harita,.konusma-acik #sagDugmeler,.konusma-acik #gosterge,.konusma-acik #tuslar,.konusma-acik #dokunmatik,
.konusma-acik #etkilesim,.konusma-acik #olcum,.konusma-acik #mesafe,.konusma-acik #nefesKutu,.konusma-acik #rotaBilgi,.konusma-acik #etiket,
.konusma-acik #santiyeHud,.konusma-acik #varis{display:none!important}
.kz-balon{position:fixed;z-index:55;transform:translate(-50%,-100%);max-width:min(320px,70vw);padding:8px 12px;border-radius:12px;background:rgba(255,250,240,.95);color:#1a120a;
  font-family:"Segoe UI",Roboto,"Noto Sans",system-ui,sans-serif;font-size:15px;font-weight:600;line-height:1.3;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.25);transition:opacity .3s}
.kz-balon i{display:block;font-weight:400;font-size:12px;color:#5b4a36;margin-top:2px}
.kz-balon::after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:rgba(255,250,240,.95)}
`;

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function konusmaSistemi(ctx) {
  if (ctx.konusma) return ctx.konusma;
  const { kamera } = ctx;

  // ---- ekran ----
  const stil = document.createElement('style'); stil.textContent = STIL; document.head.appendChild(stil);
  const kat = document.createElement('div'); kat.id = 'konusmaKatman';
  kat.innerHTML = '<div class="kz-serit ust"></div><div class="kz-serit alt"></div><button class="kz-gec" type="button">Geç ⏭</button>'
    + '<div class="kz-kutu"><div class="kz-ad"></div><div class="kz-ku"></div><div class="kz-tr"></div><div class="kz-sec"></div><div class="kz-devam">▼</div></div>';
  document.body.appendChild(kat);
  const $ = (s) => kat.querySelector(s);
  const adEl = $('.kz-ad'), kuEl = $('.kz-ku'), trEl = $('.kz-tr'), secEl = $('.kz-sec'), devamEl = $('.kz-devam');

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
  let caliyor = null;
  function cal(buf, sesSeviye = 1) {
    if (!buf || !sesHazir()) return null;
    const kaynak = ac.createBufferSource(); kaynak.buffer = buf;
    const g = ac.createGain(); g.gain.value = sesSeviye;
    kaynak.connect(g); g.connect(kazanc); kaynak.start();
    return kaynak;
  }
  function sesSiddeti() {
    if (!analiz || !caliyor) return 0;
    analiz.getByteTimeDomainData(analizVeri);
    let t = 0; for (let i = 0; i < analizVeri.length; i++) { const v = (analizVeri[i] - 128) / 128; t += v * v; }
    return Math.min(1, Math.sqrt(t / analizVeri.length) * 5);
  }

  // ---- durum ----
  let aktif = null;          // { tanim, durum, iptal, oncekiKip }
  let satir = null;          // { id, kim, harfler, sure, t, bekle, bitti, cozum, kaynak }
  let secim = null;          // { cozum, sayi }
  let siddet = 0;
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

  function ilerle() {
    if (secim || !satir) return;
    if (satir.t < satir.yaziSure) { satir.t = satir.yaziSure; return; } // önce yazıyı tamamla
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
    adEl.textContent = kisi.ad; adEl.style.background = kisi.renk;
    kuEl.textContent = ''; trEl.textContent = c.tr; trEl.classList.remove('gor'); devamEl.classList.remove('gor');
    const buf = await tampon(tanim.ad, id);
    if (aktif?.iptal) return;
    const harfler = Array.from(c.ku);
    const sure = buf ? buf.duration : Math.max(1.2, harfler.length * 0.065);
    return new Promise((cozum) => {
      satir = { id, kim: c.kim, harfler, sure, yaziSure: sure * 0.9, t: 0, gosterilen: -1, cozum,
        bekle: Math.max(0.9, c.tr.length * 0.03), kaynak: null };
      satir.kaynak = cal(buf); caliyor = satir.kaynak;
      if (satir.kaynak) satir.kaynak.onended = () => { if (caliyor === satir?.kaynak) caliyor = null; };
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
    adEl.textContent = tanim.veri.KISILER.oyuncu?.ad ?? 'TU'; adEl.style.background = tanim.veri.KISILER.oyuncu?.renk ?? '#7cc8ff';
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
      siddet += (sesSiddeti() - siddet) * Math.min(1, dt * 18);
      if (satir) {
        satir.t += dt;
        const n = Math.min(satir.harfler.length, Math.floor(satir.harfler.length * Math.min(1, satir.t / Math.max(0.25, satir.yaziSure))));
        if (n !== satir.gosterilen) { satir.gosterilen = n; kuEl.textContent = satir.harfler.slice(0, n).join(''); }
        if (satir.t > 0.25) trEl.classList.add('gor');
        if (n >= satir.harfler.length) devamEl.classList.add('gor');
        if (satir.t >= satir.sure + satir.bekle) satirBitir();
      }
      aktif?.tanim.sahne.konusuyor?.(satir?.kim ?? null, satir ? siddet : 0, dt);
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
  function seslen(tanim, id, { konum, sesSeviye = 1 } = {}) {
    const c = tanim.veri.CUMLELER[id]; if (!c) return;
    const balon = document.createElement('div'); balon.className = 'kz-balon';
    balon.innerHTML = '<span></span><i></i>'; balon.querySelector('span').textContent = c.ku; balon.querySelector('i').textContent = c.tr;
    document.body.appendChild(balon);
    let bitis = performance.now() + 4000;
    tampon(tanim.ad, id).then((buf) => { if (buf) { cal(buf, sesSeviye); bitis = performance.now() + buf.duration * 1000 + 1800; } });
    const dongu = () => {
      if (performance.now() > bitis || aktif) { balon.remove(); return; }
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
    // tanim: { ad, veri, durum, sahne, eylemler, bitince, kalkis }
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
    // denetim için: ekranda ne var
    get ekran() { return aktif ? { ad: adEl.textContent, ku: kuEl.textContent, tr: trEl.textContent, secenek: [...secEl.querySelectorAll('span')].map((s) => s.textContent), satir: satir?.id ?? null } : null; },
    sec, ilerle,
  };
  ctx.konusma = api;
  if (typeof window !== 'undefined') window.__konusma = api; // deneme betikleri
  return api;
}
