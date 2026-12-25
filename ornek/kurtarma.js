// Araç kurtarma (omurga işi 5b, 4x4 + vinç): kasabanın batı çıkışındaki "Oto kurtarma" noktasından çağrı alınır; köylerin
// toprak yolunda kara (kışın), çamura (bahar, güz) saplanmış ya da şarampole kaymış (yaz) bir araba vinçle yola çıkarılır.
//   1) Oto kurtarma panosunda "Başla" → 4x4'teyken üst kartta üç çağrı (1/2/3): yer, durum, ücret, çekme gerekiyor mu.
//   2) Arabaya git (rota, halka). 4x4'ün burnunu arabaya çevir (en çok 25 m), in; arabanın yanında F: vinç kancasını tak.
//   3) 4x4'e bin, G basılı tut (telefonda "Vinç" düğmesi): vinç sarar, araba yavaşça yola çıkar. El freni (Boşluk) çekili
//      değilse 4x4 arabaya doğru kayar; halat arabanın ekseniyle 45°'den çok açı yaparsa araba çıkmaz (önüne/arkasına geç).
//   4) a) araba çalışır, sürücü teşekkür eder, gider: ödeme. b) motoru arızalı: 4x4'ün arkasını arabaya yanaştır, arabanın
//      yanında F: çeki halatını tak; Oto kurtarmaya çek (4x4 ağırlaşır, 65 km/sa üstünde halat kopar), orada dur, F: teslim.
// Ücret: durum tabanı (kar 700, çamur 900, şarampol 1.100) + 12 ₺ × yol km; çekmede + 40 ₺ × yol km.
// Fizik: kis-fizik.js (vincAdim, cekiAdim; tarayıcısız denenir: araclar/kis-is-fizik.mjs). Kasaba arabalarının fiziğine
// dokunulmaz: yolda kalan araba fiziksiz bir modeldir (yere oturur, halatı izler); 4x4'e yalnız kütle eklenir ve vinç onu
// arabaya doğru kaydırır.
// Çizim: araba modeli (ic: false, ≤ 10 çizim) + kar/çamur yığını (1) + halat (1 InstancedMesh, 10 parça).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { TL, KM, kartKur, dugme, isaretKur, rotaTakipKur } from './meslek-ortak.js';
import { aracModeliOlustur } from './araclar-modeller.js';
import { VINC, vincAdim, cekiAdim, yolKm } from './kis-fizik.js';

const VINC_UCU = new THREE.Vector3(0, 0.655, 2.5), CEKI_UCU = new THREE.Vector3(0, 0.47, -2.48); // 4x4 modelinde (arac-kesif2.js)
const CEKI_HALAT = 4.5, CEKI_EN_COK = 9;           // çeki halatı boyu ve bağlamak için en çok uzaklık (m)
const KOPMA_HIZ = 65 / 3.6, KOPMA_SURE = 1.5, UYARI_HIZ = 50 / 3.6;
const TESLIM_YAKIN = 20;                           // çekilen araba Oto kurtarma tahtasına bu kadar yakınken teslim (m)
export const KURTARMA = { taban: { kar: 700, camur: 900, sarampol: 1100 }, km: 12, cekmeKm: 40 };
export const kurtarmaUcret = (durum, km, cekme) => Math.round((KURTARMA.taban[durum] + KURTARMA.km * km + (cekme ? KURTARMA.cekmeKm * km : 0)) / 5) * 5;
const DURUM_AD = { kar: 'kara saplanmış', camur: 'çamura saplanmış', sarampol: 'şarampole kaymış' };
const BATMA = { kar: 0.26, camur: 0.3, sarampol: 0.2 }, YATIS = { kar: 0.1, camur: 0.12, sarampol: 0.4 }, BURUN = { kar: 0.03, camur: 0.05, sarampol: 0.12 }; // m, rad (yol kenarında hendek yok: şarampol yatışla ve batmayla anlatılır)
const ARABALAR = [{ tur: 'sedan', ad: 'otomobil', kg: 1200 }, { tur: 'hatchback', ad: 'otomobil', kg: 1100 }, { tur: 'kamyonet', ad: 'kamyonet', kg: 1700 }, { tur: 'panelvan', ad: 'panelvan', kg: 1600 }];
const RENKLER = ['#8f2a24', '#d8d4cc', '#2d4a6e', '#5a5d61', '#3f5f3a', '#b9a07a', '#1e1f22'];
const mevsimDurum = (m) => (m === 'kis' ? 'kar' : m === 'yaz' ? 'sarampol' : Math.random() < 0.7 ? 'camur' : 'sarampol');
const sm = (t) => t * t * (3 - 2 * t);

export function kurtarmaKur(ctx, { bildir = () => {} } = {}) {
  const { sahne, zemin } = ctx, mobil = !!AYAR.mobil;
  const A = () => ctx.arazi, IN = () => ctx.isNoktalari;
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const yerY = (x, z) => Math.max(yuzey(x, z), zemin.gorunurY?.(x, z) ?? -1e9); // görünen zemin (ezilen-zemin.js ile aynı)
  // çekilirken teker yüksekliği: 4x4'ün yanındaki ezilen kar/çamur katmanının üstü (teker %85'ini ezer: ez.bas ile aynı)
  const tekerY = (x, z) => {
    const ez = A()?.ezilen, s = A()?.surus;
    if (ez && s && Math.hypot(x - s.x, z - s.z) < 14) { const k = ez.katman(x, z); if (k.D > 0.01) return k.y + 0.15 * k.D; }
    return yerY(x, z);
  };
  const nokta = () => IN()?.bul?.('kasaba:kurtarma') ?? null;
  const kart = kartKur('kurtarmaKart', (e) => { if (e === 'birak') birak('Kurtarma işi bırakıldı'); else if (e.startsWith('teklif')) teklifKabul(+e.slice(6)); else if (e === 'yenile') teklifler = null; });
  const isaret = isaretKur(sahne, { renk: '#ff9b3d', ad: 'kurtarma_hedef' });
  const rota = rotaTakipKur(ctx, { mobil });
  let isAcik = false, teklifler = null, is = null, ozet = null, ozetSure = 0, uyariBekle = 0;
  const TUS = mobil ? { el: 'el freni (P) düğmesini basılı tut', g: '"Vinç" düğmesini basılı tut', elKisa: 'P: el freni', gKisa: 'Vinç düğmesi: sar' }
    : { el: 'el frenini çek (Boşluk)', g: "G'yi basılı tut", elKisa: 'Boşluk: el freni', gKisa: 'G basılı: vinci sar' };

  // ---- çağrılar: toprak/stabilize köy yolunda bir yer (köy merkezlerinden uzak, eğimi az) ----
  function yerBul(kx, kz) {
    const Y = (ctx.koyler?.yollar ?? []).filter((y) => y.yuzey !== 'asfalt' && y.n.length >= 2);
    const koyler = ctx.koyler?.koyler ?? [];
    for (let deneme = 0; deneme < 80 && Y.length; deneme++) {
      const y = Y[Math.floor(Math.random() * Y.length)], i = 1 + Math.floor(Math.random() * (y.n.length - 1));
      const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az); if (L < 14) continue;
      const t = 0.25 + Math.random() * 0.5, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      const uz = Math.hypot(px - kx, pz - kz); if (uz < 2500 || uz > 24000) continue;
      if (koyler.some((k) => Math.hypot(k.x - px, k.z - pz) < 140)) continue; // köyün içi değil, yolda
      const ex = (bx - ax) / L, ez = (bz - az) / L;
      const ileri = yuzey(px + ex * 4, pz + ez * 4), geri = yuzey(px - ex * 4, pz - ez * 4);
      if (Math.abs(ileri - geri) > 1.3) continue; // dik yokuşta değil
      return { x: px, z: pz, ex, ez, gen: y.gen ?? 4, yuzey: y.yuzey };
    }
    return null;
  }
  function teklifUret() {
    const n = nokta(); if (!n || !ctx.koyler?.yollar) return [];
    const m = ctx.hava?.durum?.()?.mevsim ?? 'kis', sonuc = [];
    for (let k = 0; k < 3; k++) {
      const yer = yerBul(n.x, n.z); if (!yer) continue;
      const durum = mevsimDurum(m), cekme = k === 1 || Math.random() < 0.3, km = yolKm(n.x, n.z, yer.x, yer.z);
      const koy = (ctx.koyler.koyler ?? []).reduce((a, q) => (q.ad && (!a || Math.hypot(q.x - yer.x, q.z - yer.z) < Math.hypot(a.x - yer.x, a.z - yer.z)) ? q : a), null);
      const araba = ARABALAR[Math.floor(Math.random() * ARABALAR.length)];
      sonuc.push({ yer, durum, cekme, km, koy: koy?.ad ?? 'köy', araba, renk: RENKLER[Math.floor(Math.random() * RENKLER.length)], ucret: kurtarmaUcret(durum, km, cekme) });
    }
    return sonuc;
  }
  const teklifYazi = (t, i) => `${i + 1}) ${t.koy} yolu · ${t.araba.ad} ${DURUM_AD[t.durum]}${t.cekme ? ' · arızalı, çekilecek' : ''} · ${KM(t.km * 1000)} · ~${TL(t.ucret)}`;

  // ---- yolda kalan araba: model + kar/çamur yığını; duruşu ilerlemeye (0 saplanmış … 1 yolda) göre ----
  const _k = new THREE.Vector3(), _b = new THREE.Box3();
  let yiginGeo = null;
  function arabaKur(t) {
    const m = aracModeliOlustur(t.araba.tur, { ic: false, mobil, renk: t.renk });
    m.grup.name = 'kurtarma_araba';
    m.grup.updateMatrixWorld(true); _b.setFromObject(m.grup);
    const on = _b.max.z, arka = _b.min.z, yari = (_b.max.x - _b.min.x) / 2;
    sahne.add(m.grup);
    const { yer } = t, yan = Math.random() < 0.5 ? 1 : -1, ters = Math.random() < 0.5; // yolun hangi yanı; araba hangi yöne bakıyor
    const nx = yer.ez, nz = -yer.ex; // yolun sağa dik yönü
    const a = {
      model: m, on, arka, yari, kg: t.araba.kg, R: m.surusAyar?.tekerYaricap ?? 0.33, ad: t.araba.ad,
      yolX: yer.x, yolZ: yer.z, ex: yer.ex, ez: yer.ez, nx, nz, yan, ters,
      off0: yer.gen / 2 + yari * 0.55 + 0.35, // yoldan yana açıklık: yarısı yolun dışında (şarampolde)
      sapma: (ters ? -1 : 1) * yan * (0.12 + Math.random() * 0.15), // yola göre açı (burun şarampole doğru)
      x: 0, z: 0, yon: 0, ceki: null, gidis: 0, dortlu: 0,
    };
    // kar/çamur yığını (şarampolde yok): tekerlerin gömüldüğü yer, araba çıkınca da kalır
    if (t.durum !== 'sarampol') {
      yiginGeo ??= new THREE.IcosahedronGeometry(1, mobil ? 1 : 2);
      const yg = new THREE.Mesh(yiginGeo, new THREE.MeshLambertMaterial({ color: t.durum === 'kar' ? '#eef2f5' : '#4a3826' }));
      yg.name = 'kurtarma_yigin'; yg.receiveShadow = true;
      a.yigin = yg; sahne.add(yg);
    }
    is.araba = a;
    a.x = a.yolX + a.nx * a.yan * a.off0; a.z = a.yolZ + a.nz * a.yan * a.off0;
    a.yon = Math.atan2(a.ex, a.ez) + (a.ters ? Math.PI : 0) + a.sapma;
    a.yatis0 = -YATIS[t.durum] * a.yan * (a.ters ? -1 : 1); // arabanın sol yanı (yerel +X) dünyada n yönüne bakar (ters değilse): dış yanı aşağıda
    poz(0);
    if (a.yigin) {
      const L = (on - arka) / 2;
      a.yigin.position.set(a.x, yerY(a.x, a.z) - 0.18, a.z); a.yigin.rotation.set(0, a.yon, 0); a.yigin.scale.set(yari + 0.45, 0.5, L + 0.4);
    }
  }
  // saplanmış/çıkış duruşu (p: 0 saplanmış … 1 çıktı): batma, şarampol yatışı ve burun eğimi çıktıkça kalkar
  function poz(p) {
    const a = is.araba, q = sm(Math.min(1, Math.max(0, p))), D = is.durum;
    yereOtur(BATMA[D] * (1 - q), a.yatis0 * (1 - q), BURUN[D] * (1 - q));
  }
  const aciFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  // modeli yere oturt: dört teker noktasından eğim ve yatış + ek (batma, şarampol yatışı, burun)
  function yereOtur(bat = 0, ekYatis = 0, ekBurun = 0, iz = false) {
    const a = is.araba, fx = Math.sin(a.yon), fz = Math.cos(a.yon), lx = fz, lz = -fx; // l: sol (+X)
    const u = Math.max(0.9, ((a.on - a.arka) / 2) - 0.85), w = Math.max(0.6, a.yari - 0.15), Y = iz ? tekerY : yerY;
    const T = [[u, w], [u, -w], [-u, w], [-u, -w]].map(([p, q]) => { const x = a.x + fx * p + lx * q, z = a.z + fz * p + lz * q; return [x, z, Y(x, z)]; });
    const yO = (T[0][2] + T[1][2]) / 2, yA = (T[2][2] + T[3][2]) / 2, ySol = (T[0][2] + T[2][2]) / 2, ySag = (T[1][2] + T[3][2]) / 2;
    if (iz) { const ez = A()?.ezilen; if (ez) T.forEach(([x, z, y], i) => ez.bas('kurtarma' + i, x, z, y)); } // çekilen arabanın tekerleri de karda/çamurda iz açar
    const g = a.model.grup;
    g.position.set(a.x, (yO + yA) / 2 - bat, a.z);
    g.rotation.set(-(Math.atan2(yO - yA, 2 * u) - ekBurun), a.yon, Math.atan2(ySol - ySag, 2 * w) + ekYatis, 'YXZ');
    g.updateMatrixWorld();
  }
  // kanca uçları (dünya): ön ya da arka
  const ucDunya = (onUc, hedef = new THREE.Vector3()) => is.araba.model.grup.localToWorld(hedef.set(0, 0.36, onUc ? is.araba.on + 0.02 : is.araba.arka - 0.02));
  const dortUc = (yerel, hedef = new THREE.Vector3()) => A().model.grup.localToWorld(hedef.copy(yerel));

  // ---- halat görünüşü: sarkan zincir eğrisi, 10 ince silindir ----
  const N = 10;
  const halat = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 5, 1, true), new THREE.MeshLambertMaterial({ color: '#d4532e' }), N); // sentetik vinç halatı (turuncu-kırmızı: karda seçilsin)
  halat.name = 'kurtarma_halat'; halat.frustumCulled = false; halat.visible = false; sahne.add(halat);
  const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _a = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3();
  function halatCiz(P, Q, L, kalin = 0.034) {
    const d = P.distanceTo(Q), sark = Math.min(1.6, Math.sqrt(Math.max(0, L * L - d * d)) * 0.5);
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N;
      _p0.lerpVectors(P, Q, t0); _p0.y -= sark * 4 * t0 * (1 - t0);
      _p1.lerpVectors(P, Q, t1); _p1.y -= sark * 4 * t1 * (1 - t1);
      _a.subVectors(_p1, _p0); const l = _a.length() || 1e-3;
      _q.setFromUnitVectors(_y, _a.multiplyScalar(1 / l)); _c.addVectors(_p0, _p1).multiplyScalar(0.5); _s.set(kalin, l, kalin);
      halat.setMatrixAt(i, _m.compose(_c, _q, _s));
    }
    halat.instanceMatrix.needsUpdate = true; halat.visible = true;
  }

  // ---- telefon: "Vinç" basılı tutma düğmesi (dokunmatik sağ sütununda) ----
  let dugmeBasili = false, vincDugme = null;
  function dugmeKur() {
    const sut = document.getElementById('dokSag'); if (!sut || vincDugme) return;
    vincDugme = document.createElement('button'); vincDugme.type = 'button'; vincDugme.id = 'dokVinc';
    vincDugme.innerHTML = '<span>⟲ Vinç (basılı tut)</span>'; vincDugme.style.display = 'none';
    const bas = (e) => { e.preventDefault(); dugmeBasili = true; try { vincDugme.setPointerCapture(e.pointerId); } catch {} };
    const birakD = () => { dugmeBasili = false; };
    vincDugme.addEventListener('pointerdown', bas); vincDugme.addEventListener('pointerup', birakD); vincDugme.addEventListener('pointercancel', birakD); vincDugme.addEventListener('lostpointercapture', birakD);
    sut.prepend(vincDugme);
  }
  const dugmeGoster = (g) => { if (!vincDugme) dugmeKur(); if (vincDugme) vincDugme.style.display = g ? '' : 'none'; if (!g) dugmeBasili = false; };

  // ---- iş akışı ----
  function teklifKabul(i) {
    const t = teklifler?.[i]; if (!t || is) return;
    if (ctx.erzak?.mesgul?.()) { bildir('Önce elindeki kış erzağı işini bitir'); return; }
    is = { ...t, asama: 'git', ilerleme: 0, v: null, L: 0, gecen: 0, kopma: 0, araba: null };
    arabaKur(t);
    teklifler = null; rota.temizle();
    bildir(`Çağrı alındı: ${t.koy} yolunda ${t.araba.ad} ${DURUM_AD[t.durum]}. Rota haritada`);
  }
  function arabaKaldir() {
    const a = is?.araba; if (!a) return;
    a.model.grup.removeFromParent(); a.model.grup.traverse((o) => { if (o.isMesh) { o.geometry?.dispose?.(); } });
    if (a.yigin) { a.yigin.removeFromParent(); a.yigin.material.dispose(); }
    is.araba = null;
  }
  function temizle() {
    for (let i = 0; i < 4; i++) A()?.ezilen?.birak?.('kurtarma' + i);
    arabaKaldir(); halat.visible = false; dugmeGoster(false);
    A()?.yukAyarla?.('cekme', 0); A()?.vincSes?.(false);
    is = null; rota.temizle(); isaret.gizle();
  }
  function birak(neden) { temizle(); if (neden) bildir(neden); }
  function ode(not = '') {
    const ucret = is.ucret;
    ctx.ekonomi?.kazan(ucret, 'kurtarma');
    ozet = { koy: is.koy, durum: is.durum, cekme: is.cekme, ucret, dk: Math.max(1, Math.round(is.gecen / 60)), not };
    ozetSure = 7;
    bildir(`Kurtarma tamam: ${TL(ucret)}${not}`);
  }

  // F (yayayken, arabanın yanında): vinç kancası ya da çeki halatı
  function kancaTak() {
    const a = is.araba, s = A()?.surus; if (!s) return;
    const W = dortUc(VINC_UCU), onU = ucDunya(true), arU = ucDunya(false);
    const on = W.distanceTo(onU) <= W.distanceTo(arU), H = on ? onU : arU, d = Math.hypot(W.x - H.x, W.z - H.z);
    const fx = Math.sin(s.yon), fz = Math.cos(s.yon), burun = (fx * (H.x - W.x) + fz * (H.z - W.z)) / (d || 1);
    if (d > VINC.menzil) { bildir(`Halat yetmez (${Math.round(d)} m): 4x4'ü arabaya en çok ${VINC.menzil} m yaklaştır`); return; }
    if (burun < 0.5) { bildir("Vinç önde: 4x4'ün burnunu arabaya çevir"); return; }
    const enAz = VINC.cikis[is.durum] - is.ilerleme + VINC.enYakin + 0.5; // araba çekildikçe yaklaşır: 4x4'e dayanmasın
    if (d < enAz) { bildir(`4x4 çok yakın: arabanın en az ${Math.ceil(enAz)} m uzağında dur (şimdi ${Math.round(d)} m)`); return; }
    const ay = on ? 1 : -1, ex = Math.sin(a.yon) * ay, ez = Math.cos(a.yon) * ay; // kancalı ucun yönü
    is.v = { durum: is.durum, ilerleme: is.ilerleme, L: d + 0.3, H: [H.x, H.z], eksen: [ex, ez] };
    is.kancaOn = on; is.asama = 'kanca';
    bildir(`Kanca takıldı. 4x4'e bin, ${TUS.el} ve ${TUS.g}: vinç sarar`);
  }
  function cekiTak() {
    const a = is.araba, s = A()?.surus; if (!s) return;
    const P = dortUc(CEKI_UCU), onU = ucDunya(true), arU = ucDunya(false);
    const on = P.distanceTo(onU) <= P.distanceTo(arU), F = on ? onU : arU, d = Math.hypot(P.x - F.x, P.z - F.z);
    if (d > CEKI_EN_COK) { bildir(`Çeki halatı yetmez: 4x4'ün arkasını arabanın ${on ? 'önüne' : 'arkasına'} yanaştır (en çok ${CEKI_EN_COK} m; şimdi ${Math.round(d)} m)`); return; }
    const hf = (on ? a.on : -a.arka) + 0.02, ra = Math.max(0.9, (on ? -a.arka : a.on) - 0.85), ay = on ? 1 : -1; // model kökünden kancalı uca / öbür dingile
    const ux = Math.sin(a.yon) * ay, uz = Math.cos(a.yon) * ay;
    a.ceki = { Fx: F.x, Fz: F.z, Rx: a.x - ux * ra, Rz: a.z - uz * ra, A: hf + ra, v: 0, hf, on, L: Math.min(CEKI_EN_COK, Math.max(CEKI_HALAT, d + 0.2)) };
    is.asama = 'cekme'; is.kopma = 0; rota.temizle();
    A()?.yukAyarla?.('cekme', a.kg * 0.7);
    bildir("Çeki halatı takıldı. 4x4'e bin, Oto kurtarmaya çek: yavaş git, 65 km/sa üstünde halat kopar");
  }
  ctx.etkilesim.ekle({
    id: 'kurtarma-araba', x: () => is?.araba?.x ?? 1e9, z: () => is?.araba?.z ?? 1e9, r: 4.6,
    yazi: () => (is?.asama === 'git' ? 'F · Vinç kancasını tak' : 'F · Çeki halatını tak'),
    kosul: (c) => c.kip.aktifAd === 'yaya' && !!is?.araba && (is.asama === 'git' || is.asama === 'cekiBagla' || is.asama === 'kopuk'),
    eylem: () => { if (is.asama === 'git') kancaTak(); else cekiTak(); },
  });
  // F (4x4'te, Oto kurtarmada): teslim
  A()?.fOzelEkle?.(() => {
    if (is?.asama !== 'cekme') return null;
    const n = nokta(), s = A().surus; if (!n || Math.abs(s.hiz) > 1) return null;
    if (Math.hypot(is.araba.x - n.x, is.araba.z - n.z) > TESLIM_YAKIN && Math.hypot(s.x - n.x, s.z - n.z) > TESLIM_YAKIN) return null;
    return { yazi: 'F · Teslim et: Oto kurtarma', eylem: () => { halat.visible = false; A()?.yukAyarla?.('cekme', 0); ode(' (sanayiye çekildi)'); temizle(); } };
  });

  function cikti() {
    is.asama = is.cekme ? 'cekiBagla' : 'gidiyor'; is.v = null; halat.visible = false; dugmeGoster(false); A()?.vincSes?.(false);
    A()?.halatSes?.(0.5);
    if (is.cekme) bildir("Araba yolda ama motoru arızalı: 4x4'ün arkasını arabaya yanaştır, in, arabanın yanında F: çeki halatını tak");
    else { is.araba.gidis = 0; bildir('Araba yola çıktı, motoru çalıştı. Sürücü teşekkür etti'); ode(); }
  }

  // ---- her kare ----
  const yuzeyTur = (s) => s.zeminTur ?? 'toprak';
  function guncelle(dt) {
    const s = A()?.surus, arazide = ctx.kip.aktifAd === 'arazi';
    uyariBekle = Math.max(0, uyariBekle - dt);
    const uyar = (m) => { if (uyariBekle === 0) { bildir(m); uyariBekle = 3.5; } };
    if (is?.asama === 'gidiyor') { // kurtarılan araba yoluna devam eder, sonra kaybolur
      const a = is.araba; a.gidis += dt;
      if (a.gidis > 1.5) {
        if (!a.gidYon) { // yol boyunca, burnuna yakın yön; o yönde 4x4 duruyorsa öbür yön (geri geri)
          const hx = Math.sin(a.yon), hz = Math.cos(a.yon); let gx = a.ex, gz = a.ez; if (gx * hx + gz * hz < 0) { gx = -gx; gz = -gz; }
          if (s) { const rx = s.x - a.x, rz = s.z - a.z, on = rx * gx + rz * gz, yan = Math.abs(rx * gz - rz * gx); if (on > 0 && on < 14 && yan < 3.5) { gx = -gx; gz = -gz; } }
          a.gidYon = [gx, gz, gx * hx + gz * hz >= 0 ? 1 : -1];
        }
        const [gx, gz, ileri] = a.gidYon, v = Math.min(6, (a.gidis - 1.5) * 2.5);
        a.x += gx * v * dt; a.z += gz * v * dt;
        const hedefYon = Math.atan2(gx, gz) + (ileri > 0 ? 0 : Math.PI); a.yon += Math.max(-dt * 0.8, Math.min(dt * 0.8, aciFark(hedefYon, a.yon)));
        yereOtur(); for (const t of a.model.tekerler ?? []) t.rotation.x += (ileri * v * dt) / a.R;
      }
      if (a.gidis > 9) { arabaKaldir(); is = null; }
    }
    if (ozetSure > 0) {
      ozetSure -= dt;
      if (ozet) kart.yaz(`<b style="color:#ffe7a8">Kurtarma tamam</b> · ${ozet.koy} yolu<br>${DURUM_AD[ozet.durum]} araba${ozet.cekme ? ', sanayiye çekildi' : ''} · ${TL(ozet.ucret)} · ${ozet.dk} dk`);
      if (ozetSure <= 0) { ozetSure = 0; ozet = null; kart.gizle(); }
      return;
    }
    if (!is) {
      if (!isAcik || !arazide || !s || ctx.erzak?.mesgul?.()) { kart.gizle(); return; }
      teklifler ??= teklifUret();
      if (!teklifler.length) { teklifler = null; kart.yaz(`<b style="color:#ffe7a8">Oto kurtarma</b><br>${ctx.koyler ? 'Şu an çağrı yok' : 'Köy verisi yükleniyor…'}`); return; }
      for (let i = 0; i < 3; i++) if (ctx.girdi?.tusuAldi?.('Digit' + (i + 1))) { teklifKabul(i); return; }
      kart.yaz(`<b style="color:#ffe7a8">Oto kurtarma · çağrı seç</b> <small>(1/2/3)</small><br>` + teklifler.map((t, i) => dugme('teklif' + i, teklifYazi(t, i))).join('<br>') + `<br>${dugme('yenile', 'Başka çağrılar')}`);
      return;
    }
    if (is.asama === 'gidiyor') { kart.gizle(); return; }
    is.gecen += dt;
    const a = is.araba;
    // araba uzaktayken kurulur; çevresinin zemini sonradan incelince havada kalmasın: kanca takılana dek saniyede bir yeniden oturur
    if (is.asama === 'git' && a && (a.otur = (a.otur ?? 0) - dt) < 0) { a.otur = 1; poz(0); if (a.yigin) a.yigin.position.y = yerY(a.x, a.z) - 0.18; }
    // dörtlüler (yolda kalan araba)
    a.dortlu += dt; a.model.lambalar?.({ sinyal: is.asama === 'cekme' || is.asama === 'git' || is.asama === 'kanca' || is.asama === 'cekiBagla' || is.asama === 'kopuk' ? 2 : 0, sinyalYanik: a.dortlu % 0.9 < 0.45 });
    let durumYazi = '';
    if (is.asama === 'kanca' && s) {
      const W = dortUc(VINC_UCU), H = ucDunya(is.kancaOn);
      is.v.H[0] = H.x; is.v.H[1] = H.z;
      const sar = arazide && (!!ctx.girdi?.basili?.KeyG || dugmeBasili), elFreni = arazide && !!ctx.girdi?.basili?.elFreni;
      const r = vincAdim(is.v, [W.x, W.z], dt, { sar, elFreni, m: s.oz.agirlik ?? 2100, zeminTur: yuzeyTur(s) });
      is.son = r.durum; is.zemin = yuzeyTur(s);
      if (r.araba > 0) { // araba halat yönünde gelir; kancalı ucu halata döner (metrede ~0,5 rad): açı çekildikçe küçülür
        const dx = W.x - H.x, dz = W.z - H.z, d = Math.hypot(dx, dz) || 1;
        a.x += (dx / d) * r.araba; a.z += (dz / d) * r.araba;
        const hedefYon = Math.atan2(dx, dz) + (is.kancaOn ? 0 : Math.PI), don = 0.5 * r.araba;
        a.yon += Math.max(-don, Math.min(don, aciFark(hedefYon, a.yon)));
        is.ilerleme = is.v.ilerleme; poz(is.ilerleme / VINC.cikis[is.durum]);
      }
      { const ay = is.kancaOn ? 1 : -1; is.v.eksen[0] = Math.sin(a.yon) * ay; is.v.eksen[1] = Math.cos(a.yon) * ay; } // kancalı ucun yönü
      if (r.dort > 0) { // 4x4 arabaya doğru kayar (fizik kodu değişmez: yalnız konum)
        const dx = H.x - W.x, dz = H.z - W.z, d = Math.hypot(dx, dz) || 1;
        s.x += (dx / d) * r.dort; s.z += (dz / d) * r.dort;
      }
      if (r.d > is.v.L + 30) { // 4x4 ışınlandı (harita, kurtar): halat çözülür, 4x4 geri çekilmez
        is.asama = 'git'; is.v = null; halat.visible = false; dugmeGoster(false); A()?.vincSes?.(false);
        bildir('Vinç halatı çözüldü: arabaya dönüp kancayı yeniden tak'); return;
      }
      if (!sar && r.d > is.v.L + 0.05) { // halat gergin: 4x4 uzaklaşamaz (araba saplı, çapa gibi tutar)
        const dx = W.x - H.x, dz = W.z - H.z, d = Math.hypot(dx, dz) || 1, fazla = d - is.v.L;
        s.x -= (dx / d) * fazla; s.z -= (dz / d) * fazla;
        const fx = Math.sin(s.yon), fz = Math.cos(s.yon); if (s.hiz * (fx * dx + fz * dz) > 0) s.hiz *= 0.2;
        if (arazide && Math.abs(s.hiz) > 0.3) uyar(`Halat gergin: ${TUS.g}`);
      }
      if (sar && r.durum === 'yakin') uyar("4x4 arabaya dayandı: biraz geri çekil (halat en az 3 m)");
      if (sar && r.durum === 'aci') uyar("Halat çok yandan çekiyor: 4x4'ü arabanın önüne ya da arkasına al");
      if (sar && r.durum === 'kayiyor') uyar(elFreni ? '4x4 tutunamıyor: daha sağlam zemine geç' : `4x4 arabaya doğru kayıyor: ${TUS.el}`);
      A()?.vincSes?.(sar && r.durum !== 'aci' && r.durum !== 'bitti' && r.durum !== 'yakin', r.durum === 'cekiyor' || r.durum === 'kayiyor' ? 1 : 0.2);
      if (r.durum === 'cekiyor' && Math.random() < dt * 0.6) A()?.halatSes?.(0.4);
      halatCiz(W, H, is.v.L, 0.034);
      dugmeGoster(arazide);
      durumYazi = r.durum === 'cekiyor' ? ' · çekiyor' : r.durum === 'kayiyor' ? ' · 4x4 kayıyor!' : r.durum === 'aci' ? ' · açı çok yan!' : r.durum === 'yakin' ? ' · çok yakın!' : sar ? ' · halat toplanıyor' : '';
      if (r.durum === 'bitti' || is.ilerleme >= VINC.cikis[is.durum]) cikti();
    } else if ((is.asama === 'cekme') && s) {
      const P = dortUc(CEKI_UCU), c = a.ceki, onceX = a.x, onceZ = a.z;
      const r = cekiAdim(c, [P.x, P.z], dt, c.L);
      const ux = c.Fx - c.Rx, uz = c.Fz - c.Rz, U = Math.hypot(ux, uz) || 1;
      a.yon = Math.atan2(ux / U, uz / U) + (c.on ? 0 : Math.PI);
      a.x = c.Fx - (ux / U) * c.hf; a.z = c.Fz - (uz / U) * c.hf;
      yereOtur(0, 0, 0, true);
      const yol = Math.hypot(a.x - onceX, a.z - onceZ) * Math.sign(c.v || 1) * (c.on ? 1 : -1);
      for (const t of a.model.tekerler ?? []) t.rotation.x += yol / a.R;
      halatCiz(P, ucDunya(c.on), c.L, 0.04);
      const v = Math.abs(s.hiz);
      if (arazide && v > UYARI_HIZ) uyar('Çekerken yavaş git: 65 km/sa üstünde halat kopar');
      is.kopma = r.gergin && v > KOPMA_HIZ ? is.kopma + dt : Math.max(0, is.kopma - dt);
      if (is.kopma > KOPMA_SURE) {
        is.asama = 'kopuk'; a.ceki = null; halat.visible = false; A()?.yukAyarla?.('cekme', 0); A()?.halatSes?.(1);
        bildir('Halat koptu! Geri dön, arabanın yanında F ile yeniden bağla');
      }
    } else halat.visible = is.asama === 'kanca';
    if (is.asama !== 'kanca') { dugmeGoster(false); }
    // hedef ve rota
    const n = nokta(), hedef = is.asama === 'cekme' && n ? n : a;
    const k = arazide && s ? s : ctx.kip.konum?.() ?? s;
    if (k) rota.guncelle(dt, k.x, k.z, hedef.x, hedef.z);
    if (is.asama === 'kanca' || (hedef === a && k && Math.hypot(a.x - k.x, a.z - k.z) < 35)) isaret.gizle(); // yanındayken halka ve sütun arabayı örtmesin
    else { isaret.goster(hedef.x, yerY(hedef.x, hedef.z), hedef.z); isaret.nabiz(dt); }
    const duz = k ? Math.hypot(hedef.x - k.x, hedef.z - k.z) : 0, kalan = duz < 60 ? duz : rota.kalan() || duz; // yanındayken düz uzaklık
    const bas = `<b style="color:#ffe7a8">Oto kurtarma · ${{ git: 'ARABAYA GİT', kanca: 'VİNÇ', cekiBagla: 'ÇEKİ HALATI', kopuk: 'HALAT KOPTU', cekme: 'ÇEKME' }[is.asama] ?? ''}</b>`;
    const ipucu = {
      git: Math.hypot(a.x - k.x, a.z - k.z) < 40 ? "4x4'ün burnunu arabaya çevir (≤ 25 m), in, arabanın yanında F" : `${is.koy} yolunda ${a.ad} ${DURUM_AD[is.durum]}`,
      kanca: `${arazide ? '' : "4x4'e bin · "}${TUS.elKisa} · ${TUS.gKisa} · %${Math.round((is.ilerleme / VINC.cikis[is.durum]) * 100)}${durumYazi}`,
      cekiBagla: "4x4'ün arkasını arabaya yanaştır, in, arabanın yanında F",
      kopuk: "Arabanın yanında F ile halatı yeniden bağla",
      cekme: `Oto kurtarma · yavaş git (≤ 50 km/sa)${Math.abs(s?.hiz ?? 0) > UYARI_HIZ ? ' · <b style="color:#ff9d8a">YAVAŞLA</b>' : ''}`,
    }[is.asama] ?? '';
    kart.yaz(`${bas} · ${KM(kalan)}<br>${ipucu} · ~${TL(is.ucret)} ${dugme('birak', 'Bırak')}`);
  }

  return {
    guncelle,
    rota: () => (is && is.asama !== 'gidiyor' ? rota.noktalar : null),
    isAc() {
      if (is && is.asama !== 'gidiyor') { bildir('Önce elindeki kurtarma işini bitir (ya da üst karttan bırak)'); return false; }
      isAcik = true; teklifler = null; ctx.erzak?.isKapat?.(); // kış erzağı siparişleri kapanır (iki kart üst üste binmesin)
      bildir(ctx.kip.aktifAd === 'arazi' ? 'Oto kurtarma: çağrılar üst kartta (1/2/3)' : "Oto kurtarma: 4x4'üne bin, çağrılar üst kartta (1/2/3)");
      return true;
    },
    birak: () => birak(null),
    isKapat() { isAcik = false; teklifler = null; },
    mesgul: () => !!is && is.asama !== 'gidiyor',
    // deneme kancaları (araclar/kurtarma-dene.mjs)
    durum: () => ({
      isAcik, teklif: teklifler?.map((t) => ({ koy: t.koy, durum: t.durum, cekme: t.cekme, km: Math.round(t.km * 10) / 10, ucret: t.ucret, tur: t.araba.tur })) ?? null,
      is: is ? { asama: is.asama, durum: is.durum, cekme: is.cekme, ucret: is.ucret, ilerleme: Math.round(is.ilerleme * 100) / 100, son: is.son, zemin: is.zemin, L: is.v ? Math.round(is.v.L * 100) / 100 : is.araba?.ceki?.L ?? null, kopma: is.kopma,
        araba: is.araba ? { x: is.araba.x, z: is.araba.z, yon: is.araba.yon, y: is.araba.model.grup.position.y, egim: is.araba.model.grup.rotation.x, yatis: is.araba.model.grup.rotation.z, on: is.araba.on, arka: is.araba.arka } : null } : null,
      ozet, yuk: A()?.yuk ?? 0, halat: halat.visible, dugme: vincDugme?.style.display !== 'none' && !!vincDugme,
    }),
    teklifSec: (i) => teklifKabul(i),
    vincBas: (b) => { dugmeBasili = !!b; }, // deneme: G yerine
  };
}
