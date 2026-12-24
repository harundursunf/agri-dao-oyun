// BOKS KÖŞESİ: çarşıdaki "BOKS SALONU" kapısından F ile girilen küçük salon (ayrı kat, pasaj.js ve zindan.js düzeni; ilk girişte kurulur).
// İçeride zincirli torba (serbest vuruş ya da 30 sn antrenman) ve ringde üç kademe rakiple 3 kısa raunt. Yumruk, tekme ve gard yalnız burada
// işler: yaya.js tuşları buraya sorar (ctx.boks.yayaKare), salonun dışında hiçbir şey olmaz; sokakta kimseye vurulmaz.
//   boksKoseKur(ctx, { bildir, paraEkle }) → { guncelle(dt), acikMi(), durum() }   (ctx.boks aynı nesne: icerde, giris, yuzeyY, carpti, kameraSinir, yayaKare, kamera)
// Kurallar boks-mac.js, hareket boks-hareket.js, çizim boks-salon.js, ses boks-ses.js, ekran boks-ekran.js.
import * as THREE from './lib/three.module.js';
import { VURUS, boksor, boksorIlerle, siradaki, vurabilir, vur, hamleAdimi, antrenmanKur, macKur, RAKIPLER, RAUNT, odul } from './boks-mac.js';
import { SALON, TORBA_R, salonKur, eldivenKur, cepheKur } from './boks-salon.js';
import { boksSesKur } from './boks-ses.js';
import { boksEkranKur } from './boks-ekran.js';
import { DOGU } from './ilce.js';
import { PROFIL } from './stiller/ortak.js';

// Kapı: Rıfkı Başkaya Cd.'den güneye inen ara sokakta, 3 katlı binanın (g-dogu-1-3) sokağa bakan yüzünde, iki balkonun arasında. n: cephenin dışa bakan yönü
export const BOKS_KAPI = { x: -3895.15, z: -2894.7, nx: 0.8, nz: 0.6, bina: 'g-dogu-1-3' };
const OX = -3895, OY = -2200, OZ = -2905; // salonun tabanının ortası: binanın altında, ayrı katta (haritada aynı yer)
const KAYIT = 'agrida_boks_v1', R = SALON.ring, T = SALON.torba, ISIK = new THREE.Vector3(0.32, 0.9, 0.3).normalize();
const kis = (x, a, b) => Math.max(a, Math.min(b, x)), fark = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const TL = (n) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;

export function boksKoseKur(ctx, { bildir = () => {}, paraEkle = null } = {}) {
  if (!DOGU) return { guncelle() {}, acikMi: () => false, durum: () => ({ icerde: false }) }; // yalnız Doğubayazıt çarşısında
  const { sahne, zemin } = ctx, mobil = !!PROFIL.mobil, ses = boksSesKur(ctx), kok = document.documentElement;
  let icerde = false, mesgul = false, salon = null, ekran = null, gizlenen = [], eski = null, cephe = null, cepheT = 0;
  let mac = null, macSon = 0, sonucAcik = false, antrenman = null, durus = null, bosta = 0, sarsinti = 0, sarsT = 0, birakT = 0, oncekiVy = 0;
  const kayit = (() => { const b = { kademe: 0, galibiyet: [0, 0, 0], torbaRekor: 0 }; try { const k = JSON.parse(localStorage.getItem(KAYIT) ?? '{}') ?? {}; return { kademe: kis(k.kademe | 0, 0, 2), galibiyet: [0, 1, 2].map((i) => Math.max(0, k.galibiyet?.[i] | 0)), torbaRekor: Math.max(0, k.torbaRekor | 0) }; } catch { return b; } })();
  const yaz = () => { try { localStorage.setItem(KAYIT, JSON.stringify(kayit)); } catch { /* gizli pencere */ } };
  const ode = (tl) => (paraEkle ? paraEkle(tl, 'boks') : ctx.ekonomi?.kazan?.(tl, 'boks'));

  // ---------------------------------------------------------------- sokaktaki kapı
  const G = BOKS_KAPI; let kapiY = 0;
  { cephe = cepheKur({ mobil }); const m = cephe.grup; kapiY = zemin.y(G.x + G.nx * 0.9, G.z + G.nz * 0.9); m.position.set(G.x, kapiY, G.z); m.rotation.y = Math.atan2(G.nx, G.nz); m.updateMatrixWorld(true); m.visible = false; sahne.add(m); }

  // ---------------------------------------------------------------- rakip ve eldivenler
  const rakip = { kar: null, kademe: -1, yukleniyor: false, eld: null }, oyEld = { m: null, model: null }, b0 = boksor(R.x, R.z - 0.87, 0);
  async function rakipYukle(kademe) {
    if (rakip.kademe === kademe) return; const eskiK = rakip.kar; rakip.eld?.birak(); rakip.eld = null; if (eskiK) { eskiK.grup.removeFromParent(); eskiK.birak(); }
    rakip.kademe = kademe; rakip.kar = null; const { glbKarakterOlustur } = await import('./glb-karakter.js'); if (rakip.kademe !== kademe) return;
    const k = glbKarakterOlustur({ ad: RAKIPLER[kademe].karakter, mobil, boks: true }); rakip.kar = k; k.grup.position.set(R.x, R.y, R.z - 0.87); salon.grup.add(k.grup);
    try { await k.hazir; if (rakip.kar !== k) return; k.grup.updateMatrixWorld(true); rakip.eld = eldivenKur(kemikler(k.model), RAKIPLER[kademe].eldiven); salon.grup.add(rakip.eld); } catch (h) { console.warn('[boks] rakip yüklenemedi', h?.message ?? h); if (rakip.kar === k) rakip.kademe = -1; }
  }
  const kemikler = (model) => { const k = {}; model.traverse((o) => { if (o.isBone) k[o.name] = o; }); return k; };
  const karakter = () => ctx.yaya?.karakter ?? null;
  function oyuncuEldiveni() { // karakter ya da kıyafet değişince yeniden kurulur; çizim karakterde eldiven yok
    const k = karakter(), m = k?.boks && k.gorunen !== 'cizim' ? k.model : null; if (m === oyEld.model) return;
    oyEld.m?.birak(); oyEld.m = null; oyEld.model = m; if (m) { m.updateMatrixWorld(true); oyEld.m = eldivenKur(kemikler(m), '#b3241c'); salon.grup.add(oyEld.m); }
  }

  // ---------------------------------------------------------------- giriş, çıkış
  function hazirla() { if (!salon) { salon = salonKur({ mobil }); salon.grup.position.set(OX, OY, OZ); salon.grup.visible = false; sahne.add(salon.grup); salon.grup.updateMatrixWorld(true); } ekran ??= boksEkranKur(); }
  const perdeyle = (is) => { if (mesgul) return; mesgul = true; ekran.perde(true); setTimeout(() => { try { is(); } finally { mesgul = false; setTimeout(() => ekran.perde(false), 90); } }, 230); };
  const IPUCU = mobil ? '' : '<b>Boks Salonu</b> · <kbd>U</kbd> sol yumruk · <kbd>O</kbd> sağ yumruk · <kbd>Y</kbd> tekme · <kbd>I</kbd> gard<br><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gez · <kbd>F</kbd> torba, ring, kapı · <kbd>Fare</kbd> kamera';
  const IPUCU_MAC = mobil ? '' : '<kbd>W</kbd>/<kbd>S</kbd> yaklaş, uzaklaş · <kbd>A</kbd>/<kbd>D</kbd> çevresinde dön<br><kbd>U</kbd> sol · <kbd>O</kbd> sağ · <kbd>Y</kbd> tekme · <kbd>I</kbd> gard (gardda <kbd>A</kbd>/<kbd>D</kbd> yana kaç)';
  const saklanir = (ch) => !(ch === salon.grup || ch === karakter()?.grup || ch.isLight || ch.isCamera);
  function gir() {
    if (icerde || mesgul) return; if (ctx.yaya?.tepsiAcik) { bildir('Önce çay servisini bitir, sonra boks'); return; }
    ekran ??= boksEkranKur();
    perdeyle(() => {
      hazirla(); icerde = true; kok.classList.add('boks-acik'); gizlenen = [];
      for (const ch of sahne.children) if (saklanir(ch) && ch.visible) { ch.visible = false; gizlenen.push(ch); }
      salon.grup.visible = true; const o = ctx.o ?? {}, f = sahne.fog;
      eski = { arka: sahne.background, ortam: sahne.environmentIntensity, poz: ctx.renderer?.toneMappingExposure, gi: o.gunes?.intensity, gr: o.gunes?.color.clone(), hi: o.hemi?.intensity, hr: o.hemi?.color.clone(), hg: o.hemi?.groundColor.clone(), yon: o.GUNES?.clone(), sr: f?.color.clone(), sd: f?.density, sn: f?.near, sf: f?.far };
      sahne.background = new THREE.Color('#1a1210'); durus = null; antrenman = null; mac = null; sonucAcik = false;
      ctx.kip.gec('yaya', { x: OX + SALON.kapi.x, z: OZ + SALON.kapi.z - 0.95, yon: Math.PI, y: OY }); ctx.hud?.ipucuAyarla?.(IPUCU); rakipYukle(kayit.kademe);
      ekran.yazi('Boks Salonu', 1.6);
    });
  }
  function temizle() { // salon kapanır, dünya geri gelir (yer değiştirmez)
    icerde = false; kok.classList.remove('boks-acik'); if (salon) salon.grup.visible = false; for (const ch of gizlenen) ch.visible = true; gizlenen = [];
    mac = null; antrenman = null; durus = null; sonucAcik = false; ekran?.temizle();
    if (eski) { const o = ctx.o ?? {}, f = sahne.fog; sahne.background = eski.arka; if (eski.ortam !== undefined) sahne.environmentIntensity = eski.ortam; if (ctx.renderer && eski.poz !== undefined) ctx.renderer.toneMappingExposure = eski.poz;
      if (o.gunes) { o.gunes.intensity = eski.gi; o.gunes.color.copy(eski.gr); } if (o.hemi) { o.hemi.intensity = eski.hi; o.hemi.color.copy(eski.hr); o.hemi.groundColor.copy(eski.hg); } if (eski.yon) o.GUNES.copy(eski.yon);
      if (f && eski.sr) { f.color.copy(eski.sr); if (eski.sd !== undefined) f.density = eski.sd; if (eski.sn !== undefined) { f.near = eski.sn; f.far = eski.sf; } } eski = null; }
    oyEld.m?.birak(); oyEld.m = null; oyEld.model = null;
  }
  const cik = () => { if (icerde && !mesgul) perdeyle(() => { temizle(); ctx.kip.gec('yaya', { x: G.x + G.nx * 1.5, z: G.z + G.nz * 1.5, yon: Math.atan2(G.nx, G.nz) }); }); };

  // ---------------------------------------------------------------- maç
  function macBasla() {
    if (mesgul || mac) return; if (!rakip.eld) { bildir('Rakip ısınıyor, bir saniye'); return; }
    perdeyle(() => { antrenman = null; durus = null; macSon = 0; sonucAcik = false; ekran.sonucKapat();
      mac = macKur({ kademe: kayit.kademe, merkez: { x: R.x, z: R.z }, olay: macOlay }); ctx.hud?.ipucuAyarla?.(IPUCU_MAC); kamera0 = false; ekran.yazi('Selam', 1.6); });
  }
  function macOlay(ad, v) {
    if (ad === 'yazi') ekran.yazi(v.yazi, v.sure); else if (ad === 'zil') ses.zil(v.adet); else if (ad === 'say') { ses.tik(); ekran.yazi(String(v.sayi), 0.6, true); }
    else if (ad === 'temas') { if (v.iska) return; const D = v.kim === 'oyuncu' ? rakip.kar : karakter(), k = D?.boks?.kafa, V = VURUS[v.ad], g = kis((V.guc / 10) * v.guc, 0.15, 1); ses.eldiven(g, v.blok); if (v.kim === 'rakip') sarsinti = Math.max(sarsinti, (v.blok ? 0.35 : 1) * g); else sarsinti = Math.max(sarsinti, 0.25 * g);
      if (k) { const A = v.kim === 'oyuncu' ? mac.oyuncu : mac.rakip, fx = Math.sin(A.yon), fz = Math.cos(A.yon), y = V.tur === 'tekme' ? OY + R.y + (v.ad === 'tekme' ? 0.95 : 0.6) : k.y - 0.05; salon.toz(k.x - OX - fx * 0.12, y - OY, k.z - OZ - fz * 0.12, fx, fz, g * 0.7); } }
    else if (ad === 'bitti') { const k = v.kademe; let tl = 0;
      if (v.sonuc === 'kazandi') { tl = odul(k, kayit.galibiyet[k] > 0); kayit.galibiyet[k]++; if (kayit.kademe === k && k < 2) kayit.kademe = k + 1; yaz(); ode(tl); }
      mac.kart = { kazandi: { baslik: 'Kazandın!', satirlar: [['Rakip', RAKIPLER[k].ad], ['Sayılar', `${v.oyuncu} – ${v.rakip}`], ['Ödül', '+' + TL(tl)]], alt: k < 2 && kayit.galibiyet[k] === 1 ? `Sıradaki rakip: ${RAKIPLER[k + 1].ad}` : 'Güzel maçtı. Rakibin elini sıktı.' },
        kaybetti: { baslik: 'Bu sefer olmadı', satirlar: [['Rakip', RAKIPLER[k].ad], ['Sayılar', `${v.oyuncu} – ${v.rakip}`]], alt: 'Bir daha dene. Gardı (I) vuruş gelmeden kaldır, nefesini koru.' },
        berabere: { baslik: 'Berabere', satirlar: [['Sayılar', `${v.oyuncu} – ${v.rakip}`]], alt: 'Çok yakındı. Bir daha dene.' } }[v.sonuc] ?? null; ekran.yazi({ kazandi: v.sebep === 'pes' ? 'Rakip pes etti!' : 'Kazandın!', kaybetti: 'Maç bitti', berabere: 'Berabere', birakti: 'Maç bırakıldı' }[v.sonuc], 1.8); }
  }
  const macKapat = () => { if (!mac || mesgul) return; perdeyle(() => { mac = null; sonucAcik = false; ekran.temizle(); ctx.kip.gec('yaya', { x: OX + R.x + R.yari + 0.85, z: OZ + R.z - 0.4, yon: -Math.PI / 2, y: OY }); ctx.hud?.ipucuAyarla?.(IPUCU); rakipYukle(kayit.kademe); }); };
  const macBirak = () => { if (!mac || mac.durum === 'bitti') return; const t = performance.now(); if (t - birakT < 2500) mac.birak(); else { birakT = t; bildir('Maçı bırakmak için bir daha F'); } };

  // ---------------------------------------------------------------- torba
  function torbaBasla() { antrenman = antrenmanKur({ rekor: kayit.torbaRekor }); if (!durus) durusBasla(ctx.kip.konum()); bosta = 0; }
  function torbaBitti() {
    const a = antrenman; if (a.yeniRekor) { kayit.torbaRekor = a.puan; yaz(); } ses.zil(2); antrenman = null; ekran.gizle(); sonucAcik = true;
    ekran.sonuc({ baslik: a.yeniRekor ? 'Yeni rekor!' : 'Süre doldu', satirlar: [['Vuruş', a.vurus], ['Kombinasyon', a.kombo], ['Ritim', `%${Math.round(a.ritim * 100)}`], ['Puan', a.puan], ['Rekor', a.rekor]], alt: mobil ? 'Kapatmak için dokun' : 'F · Tamam' }, sonucTamam);
  }
  const sonucTamam = () => { if (mac) return macKapat(); sonucAcik = false; ekran.sonucKapat(); };
  const _t = new THREE.Vector3(), _n = new THREE.Vector3();
  function durusBasla(k) { durus = { b: boksor(k.x - OX, k.z - OZ, k.yon), vx: 0, vz: 0, yon: k.yon, torba: false, t: 0 }; bosta = 0; }
  function torbaTemas(b, a, V) { // vuruş anı: torba menzilde ve karşıda mı
    const y = { direkt: 1.44, krose: 1.42, aparkat: 1.3, tekme: a.ad === 'tekme' ? 0.96 : 0.6 }[V.tur]; salon.torba.eksen(y, _t); const dx = _t.x - b.x, dz = _t.z - b.z, d = Math.hypot(dx, dz), g = a.guc;
    if (d > V.menzil + 0.12 || Math.abs(fark(Math.atan2(dx, dz) - b.yon)) > 0.75) { ses.savur(g); return; }
    const fx = dx / d, fz = dz / d, sx = fz, sz = -fx, s = V.el === 'l' ? 1 : -1; let nx = fx, nz = fz, yanal = 0.02 * s; // s×sol yön: vuran elin yanı
    if (V.tur === 'krose') { nx = fx * 0.5 - sx * s * 0.87; nz = fz * 0.5 - sz * s * 0.87; yanal = -0.09 * s; } else if (a.ad === 'yantekme') { nx = fx * 0.45 + sx * 0.89; nz = fz * 0.45 + sz * 0.89; yanal = 0.08; }
    const L = Math.hypot(nx, nz); nx /= L; nz /= L; const guc = V.guc * g; salon.torba.vur(_t.x - nx * TORBA_R, y, _t.z - nz * TORBA_R, nx, nz, guc, yanal);
    const k = kis(guc / 10, 0.2, 1); ses.torba(k); if (k > 0.45) ses.zincir(k); salon.toz(_t.x - nx * TORBA_R, y, _t.z - nz * TORBA_R, nx, nz, k); sarsinti = Math.max(sarsinti, 0.16 * k);
    const biten = antrenman?.isabet(a.ad, g); if (biten) { ekran.yazi(biten + '!', 0.9); ses.tik(); }
  }

  // Yaya kipinden her kare (yalnız içerideyken): null dönerse yaya normal yürür; dönen nesne o karenin yerini ve hareketini verir
  const cikti = { x: 0, z: 0, y: OY, yon: 0, kamYon: undefined, opts: { hiz: 0, boks: null, yumruk: true, zeminY: null } };
  const yuzeyY = (wx, wz) => OY + (salon?.ringde(wx - OX, wz - OZ) ? R.y : 0);
  cikti.opts.zeminY = yuzeyY;
  function yayaKare(dt, k) {
    if (!icerde || dt <= 0) return null; dt = Math.min(dt, 0.05);
    const g = ctx.girdi, kapali = mesgul || sonucAcik, gard = !kapali && !!g.basili.KeyI, el = kapali ? null : g.tusuAldi('KeyU') ? 'l' : g.tusuAldi('KeyO') ? 'r' : g.tusuAldi('KeyY') ? 't' : null;
    salon.kare(dt); ekran.kare(dt); sarsinti *= Math.exp(-7 * dt); sarsT += dt; oyuncuEldiveni();
    // torba oyuncuya geri sallanınca ondan seker
    const F = salon.torba.F, tx = T.x + F.x, tz = T.z + F.z; if (!mac) { const dx = tx - (k.x - OX), dz = tz - (k.z - OZ), d = Math.hypot(dx, dz); if (d < 0.44 && d > 1e-3) { const v = (F.vx * dx + F.vz * dz) / d; if (v < 0) { F.vx -= (1.3 * v * dx) / d; F.vz -= (1.3 * v * dz) / d; } F.x += (dx / d) * (0.44 - d); F.z += (dz / d) * (0.44 - d); } }
    if (Math.abs(F.vx) + Math.abs(F.vz) > 0.7 && oncekiVy * F.vx < 0) ses.zincir(0.3); oncekiVy = F.vx;
    if (mac) return macKare(dt, k, el, gard);
    rakipBekle(dt, k);
    if (antrenman) { const a = antrenman; a.guncelle(dt); if (a.olay === 'basla') { ses.zil(1); ekran.yazi('Başla!', 0.9); } if (a.durum === 'bitti') torbaBitti(); else ekran.torba(a); }
    // duruş: vuruş ya da gard tuşuyla girilir, bir süre dokunulmayınca ya da koşunca bırakılır
    if (!durus && (el || gard)) durusBasla(k);
    if (!durus) return null;
    const D = durus, b = D.b; b.x = k.x - OX; b.z = k.z - OZ; bosta = el || gard || (antrenman && antrenman.durum !== 'birakildi') ? 0 : bosta + dt * (k.ileri || k.yan ? 1.6 : 1);
    const md = Math.hypot(tx - b.x, tz - b.z); D.torba = md < (D.torba ? 2.6 : 2.2); if (antrenman && md > 3.2) { antrenman.birak(); antrenman = null; ekran.gizle(); bildir('Antrenman bırakıldı'); }
    if (bosta > 2.6 || g.basili.kos || sonucAcik) { if (!b.eylem.l && !b.eylem.r && !b.eylem.t) { durus = null; return null; } }
    b.gard += ((gard && !b.eylem.l && !b.eylem.r && !b.eylem.t ? 1 : 0) - b.gard) * (1 - Math.exp(-20 * dt));
    if (gard && !b.kacT && (g.tusuAldi('KeyA') || g.tusuAldi('KeyD'))) { b.kac = g.tusuAldi('KeyA') ? 1 : -1; b.kacT = 0.42; }
    D.t += dt; const vurus = (e) => { const ad = siradaki(b, e); vur(b, ad, Math.max(VURUS[ad].hz, 0.32 - D.t)); }; // duruşa girerken gelen ilk vuruş gard kurulana kadar bekler
    if (el) { if (vurabilir(b, el)) vurus(el); else D.sira = { el, t: 0.22 }; } if (D.sira) { D.sira.t -= dt; if (vurabilir(b, D.sira.el)) { vurus(D.sira.el); D.sira = null; } else if (D.sira.t <= 0) D.sira = null; }
    boksorIlerle(b, dt, torbaTemas);
    const hedef = D.torba ? Math.atan2(tx - b.x, tz - b.z) : D.yon; b.yon += fark(hedef - b.yon) * (1 - Math.exp(-10 * dt));
    { const vuruyor = b.eylem.l || b.eylem.r || b.eylem.t, fx = Math.sin(k.kamYon), fz = Math.cos(k.kamYon), v = (gard && b.kacT ? 0 : 1.25) * (vuruyor ? 0.45 : 1), L = Math.max(1, Math.hypot(k.ileri, k.yan)); let hx = ((fx * k.ileri + fz * k.yan) / L) * v, hz = ((fz * k.ileri - fx * k.yan) / L) * v;
      const s = 1 - Math.exp(-11 * dt); D.vx += (hx - D.vx) * s; D.vz += (hz - D.vz) * s; let mx = D.vx * dt, mz = D.vz * dt; if (D.torba) { const h = hamleAdimi(b, md - 0.08, dt); if (h > 0) { mx = Math.sin(b.yon) * h; mz = Math.cos(b.yon) * h; } if (md < 0.7) { const c = (0.7 - md) * 0.25 / md; mx -= (tx - b.x) * c; mz -= (tz - b.z) * c; } }
      const bos = (x, z) => !salon.engel(x, z) || (Math.hypot(x - T.x, z - T.z) < 0.6 && Math.hypot(x - tx, z - tz) > 0.44); if (bos(b.x + mx, b.z + mz)) { b.x += mx; b.z += mz; } else if (bos(b.x + mx, b.z)) b.x += mx; else if (bos(b.x, b.z + mz)) b.z += mz; }
    const e = b.eylem.l ?? b.eylem.r ?? b.eylem.t; b.nisan.var = D.torba; if (D.torba && e) { salon.torba.eksen(VURUS[e.ad].tur === 'aparkat' ? 1.3 : 1.44, _t); b.nisan.x = OX + _t.x; b.nisan.y = OY + _t.y; b.nisan.z = OZ + _t.z; b.nisan.r = TORBA_R; }
    return ver(b, 0);
  }
  function ver(b, y) { cikti.x = OX + b.x; cikti.z = OZ + b.z; cikti.y = OY + y; cikti.yon = b.yon; cikti.opts.boks = b; cikti.kamYon = undefined; salon.golge(0, b.x, y + (y ? 0 : 0.0), b.z, 0.42); return cikti; }
  function rakipBekle(dt, k) { // ringde bekler, gelene döner; oyuncunun gölgesi de burada (serbest yürürken)
    salon.golge(0, k.x - OX, 0, k.z - OZ, 0.36); const r = rakip.kar; if (!r?.model) return; const h = Math.atan2(k.x - OX - r.grup.position.x, k.z - OZ - r.grup.position.z), f = fark(h - r.grup.rotation.y); r.grup.rotation.y += kis(Math.abs(f) > 0.5 || rakip.donuyor ? f : 0, -2.4 * dt, 2.4 * dt); rakip.donuyor = Math.abs(f) > 0.06 && (rakip.donuyor || Math.abs(f) > 0.5);
    r.grup.updateMatrixWorld(true); r.animasyon(dt, BEKLE); salon.golge(1, r.grup.position.x, R.y, r.grup.position.z, 0.36);
  }
  const BEKLE = { hiz: 0, yumruk: true, zeminY: yuzeyY }, RAK = { hiz: 0, boks: null, yumruk: true, zeminY: yuzeyY }, GIR = { v: 0, y: 0, gard: false, vurus: null, kac: 0 };
  const KAM = { geri: 1.95, yan: 1.85, yuk: 1.85 }; let kamera0 = false; const kamP = new THREE.Vector3(), kamB = new THREE.Vector3(); let kamA = 0;
  function nisanla(A, D, kar) { // hedef: karşıdakinin başı; yana kaçarsa vuruş başladığı yere gider
    const e = A.eylem.l ?? A.eylem.r ?? A.eylem.t, k = kar?.boks?.kafa, n = A.nisan; n.var = !!k; if (!k || (e && e.t > 0 && D.kac)) return; const t = e && VURUS[e.ad].tur; n.x = k.x; n.y = k.y - (t === 'aparkat' ? 0.05 : 0.03); n.z = k.z; n.r = D.gard > 0.55 ? 0.2 : 0.108;
  }
  let joyYan = 0;
  function macKare(dt, k, el, gard) {
    const g = ctx.girdi, m = mac, yanB = Math.abs(k.yan) > 0.6 ? Math.sign(k.yan) : 0; GIR.v = mesgul || sonucAcik ? 0 : k.ileri; GIR.y = mesgul || sonucAcik ? 0 : k.yan; GIR.gard = gard; GIR.vurus = el; GIR.kac = gard && yanB && yanB !== joyYan ? yanB : 0; joyYan = yanB; if (GIR.kac || (gard && m.oyuncu.kacT)) GIR.y = 0;
    const eo = m.oyuncu.eylem, once = eo.l ?? eo.r ?? eo.t; if (!mesgul) m.guncelle(dt, GIR); m.araKalan = RAUNT.ara - m.t; const simdi = eo.l ?? eo.r ?? eo.t; if (simdi && simdi !== once) ses.savur(simdi.guc);
    const o = m.oyuncu, r = m.rakip, rk = rakip.kar; nisanla(o, r, rk); nisanla(r, o, karakter());
    if (rk?.model) { rk.grup.position.set(r.x, R.y, r.z); rk.grup.rotation.y = r.yon; rk.grup.updateMatrixWorld(true); RAK.boks = r; rk.animasyon(dt, RAK); } salon.golge(1, r.x, R.y, r.z, 0.42);
    ekran.mac(m); if (m.durum === 'bitti') { macSon += dt; if (m.sonuc === 'birakti' && macSon > 1.2) macKapat(); else if (macSon > 2.4 && !sonucAcik && m.kart) { sonucAcik = true; ekran.gizle(); ekran.sonuc({ ...m.kart, alt: m.kart.alt + (mobil ? '<br>Dokun: devam' : '<br>F · Devam') }, macKapat); } }
    return ver(o, R.y);
  }

  // Kamera: maçta oyuncunun sağ omzunun arkasından, ikisini birden görür; öbür zamanlar yaya kamerası (salonun içinde tutulur)
  const sinir = (h) => { h.x = kis(h.x, OX - SALON.en + 0.3, OX + SALON.en - 0.3); h.z = kis(h.z, OZ - SALON.boy + 0.3, OZ + SALON.boy - 0.3); h.y = kis(h.y, OY + 0.4, OY + SALON.tavan - 0.35); return h; };
  function kamera(c, dt) {
    if (!icerde || !mac) return false; const o = mac.oyuncu, r = mac.rakip, K = c.kamera, a = Math.atan2(r.x - o.x, r.z - o.z), s = 1 - Math.exp(-3.4 * dt); if (!kamera0) kamA = a; kamA += fark(a - kamA) * s;
    const fx = Math.sin(kamA), fz = Math.cos(kamA), ox = OX + o.x, oz = OZ + o.z, uz = Math.hypot(r.x - o.x, r.z - o.z); _n.set(ox - fx * KAM.geri - fz * KAM.yan, OY + R.y + KAM.yuk, oz - fz * KAM.geri + fx * KAM.yan); sinir(_n); _t.set(ox + fx * uz * 0.55, OY + R.y + 1.2, oz + fz * uz * 0.55);
    if (!kamera0) { kamP.copy(_n); kamB.copy(_t); kamera0 = true; } else { const p = 1 - Math.exp(-6 * dt); kamP.lerp(_n, p); kamB.lerp(_t, p); }
    K.position.copy(kamP); if (sarsinti > 0.01) { const q = sarsinti * 0.045; K.position.x += Math.sin(sarsT * 71) * q; K.position.y += Math.sin(sarsT * 83 + 1) * q; } K.lookAt(kamB);
    if (Math.abs(K.fov - 48) > 0.05) { K.fov += (48 - K.fov) * Math.min(1, dt * 6); K.updateProjectionMatrix(); } return true;
  }
  const kameraSinir = (px, py, pz, hx, hy, hz) => { // oyuncudan geriye: ilk duvara kadar
    const x0 = OX - SALON.en + 0.3, x1 = OX + SALON.en - 0.3, z0 = OZ - SALON.boy + 0.3, z1 = OZ + SALON.boy - 0.3, y1 = OY + SALON.tavan - 0.3; let t = 1; const by = py + 1.5;
    if (hx < x0) t = Math.min(t, (x0 - px) / (hx - px)); if (hx > x1) t = Math.min(t, (x1 - px) / (hx - px)); if (hz < z0) t = Math.min(t, (z0 - pz) / (hz - pz)); if (hz > z1) t = Math.min(t, (z1 - pz) / (hz - pz)); t = kis(t, 0.12, 1);
    return [px + (hx - px) * t, Math.min(y1, by + (hy - by) * t), pz + (hz - pz) * t];
  };
  const carpti = (wx, wz) => !salon || salon.engel(wx - OX, wz - OZ);

  // ---------------------------------------------------------------- etkileşim: içerideyken yalnız salonun kendi işleri sorulur (dışarıdaki araba ve kapılar aynı haritada kalır)
  const IC = {
    kapi: { id: 'boks-cik', yazi: 'F · Çık', eylem: cik }, ring: { id: 'boks-ring', yazi: () => `F · Ringe çık (${RAKIPLER[kayit.kademe].ad} · 3 kısa raunt)`, eylem: macBasla }, torba: { id: 'boks-torba', yazi: 'F · Torba antrenmanı (30 sn)', eylem: () => { if (!mesgul) torbaBasla(); } },
    torbaBit: { id: 'boks-torba-bit', yazi: 'F · Antrenmanı bırak', eylem: () => { if (antrenman) { antrenman.birak(); antrenman = null; ekran.gizle(); } } }, birak: { id: 'boks-birak', yazi: 'F · Maçı bırak', eylem: macBirak }, devam: { id: 'boks-devam', yazi: () => (mac ? 'F · Devam' : 'F · Tamam'), eylem: sonucTamam },
  };
  function icEtkilesim(x, z) {
    if (mesgul) return null; if (sonucAcik) return IC.devam; if (mac) return mac.durum === 'bitti' ? null : IC.birak; if (antrenman) return IC.torbaBit; const lx = x - OX, lz = z - OZ;
    if (Math.hypot(lx - SALON.kapi.x, lz - SALON.kapi.z) < 1.5) return IC.kapi; if (Math.hypot(lx - T.x - salon.torba.F.x, lz - T.z - salon.torba.F.z) < 1.8) return IC.torba;
    return Math.max(Math.abs(lx - R.x), Math.abs(lz - R.z)) < R.yari + 0.95 ? IC.ring : null;
  }
  const E = ctx.etkilesim; if (E?.enYakin) { const once = E.enYakin.bind(E); E.enYakin = (c, x, z) => (icerde ? icEtkilesim(x, z) : once(c, x, z)); }
  E?.ekle({ id: 'boks-gir', x: G.x + G.nx * 1.3, z: G.z + G.nz * 1.3, r: 2.7, yazi: 'F · Boks salonuna gir', kosul: (c) => !icerde && c.kip.aktifAd === 'yaya', eylem: gir });

  // Her kare (hava ve zamandan sonra): içeride salonun ışığı, dışarıda kapının uzaklığı
  function guncelle(dt) {
    if (!icerde) { cepheT -= dt; if (cepheT <= 0) { cepheT = 0.4; const p = ctx.kamera?.position; cephe.grup.visible = !!p && p.y > -500 && Math.hypot(p.x - G.x, p.z - G.z) < 260; cephe.gece(ctx.o?.zaman?.gece ?? 0); } return; }
    const k = ctx.kip.konum(); if (ctx.kip.aktifAd !== 'yaya' || Math.abs(k.y - OY) > 60 || Math.abs(k.x - OX) > SALON.en + 1 || Math.abs(k.z - OZ) > SALON.boy + 1) { const yaya = ctx.kip.aktifAd === 'yaya'; temizle(); if (yaya) ctx.kip.gec('yaya', { x: k.x, z: k.z, yon: k.yon }); return; } // başka bir iş oyuncuyu taşıdı
    for (const ch of sahne.children) if (ch.visible && saklanir(ch)) { ch.visible = false; if (!gizlenen.includes(ch)) gizlenen.push(ch); } // sonradan açılan (hava, uzak görünüm)
    const o = ctx.o ?? {}; if (o.gunes) { o.gunes.intensity = 1.55; o.gunes.color.setRGB(1, 0.93, 0.82); } if (o.hemi) { o.hemi.intensity = 0.95; o.hemi.color.setRGB(1, 0.94, 0.86); o.hemi.groundColor.setRGB(0.36, 0.24, 0.17); } o.GUNES?.copy(ISIK);
    sahne.environmentIntensity = 0.28; if (ctx.renderer) ctx.renderer.toneMappingExposure = 1; const f = sahne.fog; if (f) { f.color.setRGB(0.05, 0.035, 0.03); if (f.density !== undefined) f.density = 0.0005; else { f.near = 50; f.far = 400; } }
  }

  const api = { guncelle, acikMi: () => icerde, durum: () => ({ icerde, mac: mac?.durum ?? null, kademe: kayit.kademe, galibiyet: [...kayit.galibiyet], torbaRekor: kayit.torbaRekor, antrenman: antrenman?.durum ?? null }),
    get icerde() { return icerde; }, giris: { x: G.x + G.nx * 1.5, z: G.z + G.nz * 1.5 }, yuzeyY, carpti, kameraSinir, yayaKare, kamera, gir, cik,
    kapat() { if (icerde) temizle(); }, // ışınlanmadan önce: salon hemen kapanır, oyuncuyu çağıran taşır
    deneme: { get salon() { return salon; }, get mac() { return mac; }, get durus() { return durus; }, get rakip() { return rakip; }, get antrenman() { return antrenman; }, OX, OY, OZ, kapi: () => ({ ...G, y: kapiY }) } };
  ctx.boks = api; return api;
}
