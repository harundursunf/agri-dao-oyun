// Modern kokpit (2020'ler kompakt/sportif otomobil içi; markasız, özgün). Yeni gerçekçi araçların (arac-sportif.js ve
// sonrakiler) ortak iç mekânı; sürücü gözünden görünüş, sürücü koltuğundaki gerçek bir otomobil kabinine benzesin diye:
//  · torpido: ön cam tabanından sürücüye uzanan yumuşak üst yüzey, yuvarlak dudak, boydan boya süs bandı (parlak siyah +
//    ince gümüş çıta + ortam ışığı), ince yatay havalandırmalar, alt torpido, diz bölgesi; uçları kapı döşemesine oturur
//  · dijital gösterge (10,25"): direksiyonun üst açıklığından görünen serbest ekran ve ince siperlik; hız, devir yayı, vites,
//    saat, dış sıcaklık, menzil, kilometre (CanvasTexture; yalnız değer değişince ve en çok 8 kez/sn yeniden çizilir)
//  · orta ekran (10"): torpido üstünde yüzen dokunmatik ekran; radyo kartı, harita ve rota, alt simge şeridi (dakikada bir)
//  · klima dokunmatik şeridi, dörtlü düğmesi, kablosuz şarj yuvası, kısa otomatik vites seçici (P R N D S ışıklı), çalıştırma
//    düğmesi, elektronik el freni, bardaklıklar, deri kolçak
//  · ön kapı döşemeleri: yuvarlak üst kenar, ortam ışığı çizgisi, kumaş üst panel, kolçak (sürücüde cam düğmeleri ve ayna
//    ayarı), krom iç kapı kolu, hoparlör ızgarası
//  · spor koltuklar (yanaklı, tümleşik başlık, kırmızı dikiş), iki pedal (otomatik: fren + gaz), taban halısı, iç dikiz aynası,
//    güneşlikler, tavan konsolu
//  · direksiyon: düz tabanlı 3 kollu spor direksiyon (kalın deri simit, kollarda parlak siyah düğme panelleri, alt kolda
//    kırmızı şerit, vites kulakçıkları, amblemsiz göbek) — arac-ic.js simidinin geometrisi yerine geçer (eller ve dönme aynı)
// Kullanım (araç dosyasında, aracIciKur'dan önce):
//   const kok = kokpitKur({ ic, grup, korunan, mobil, az, cfg });
//   const icSon = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, { ...ölçüler, yalnizSurucu: true,
//     ibreler: kok.ibreler, icGorunum: kok.icGorunum }, sec);
//   kok.direksiyonuGiydir(icSon.direksiyon);
// cfg: goz [ex, ey, ez], yTaban, zCamAlt (ön cam tabanı z), camTabanY(x) (ön cam tabanında kaporta y), duvarX(z, y) (kabin iç
//   duvarı yarı genişliği; belin üstünde cam), yBel(z), zKapiArka (B direği), zZeminArka, yTavan, zOnCamUst, direksiyonR,
//   direksiyonIleri, direksiyonAsagi, kolonEgim, maxKmh, maxRpm, tema { vurgu, ortam, dikis, koltukYan, koltukOrta, desen }
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı.
import * as THREE from './lib/three.module.js';
import { M, K, Yigin, izgaraNormal, hucreYaz } from './arac-ortak.js';
import { gercekciDireksiyonGeometrisi } from './arac-ic.js';

const smax = (a, b, k) => k * Math.log(Math.exp(a / k) + Math.exp(b / k));

// Tekdüze Catmull-Rom: noktalar arası her parçaya n örnek → [{ p: [z, y], seg }]
function yumusakYol(nok, n) {
  const out = [];
  for (let i = 0; i < nok.length - 1; i++) {
    const p0 = nok[Math.max(0, i - 1)], p1 = nok[i], p2 = nok[i + 1], p3 = nok[Math.min(nok.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ p: [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])], seg: i });
    }
  }
  out.push({ p: [...nok[nok.length - 1]], seg: nok.length - 2 });
  return out;
}

// Sürücüye bakan düzlem tabanı: n (sürücüye doğru), u (sürücünün gözünde sağa), v (yukarı)
// yatay / dikey: göze doğru dönmenin oranı (0: düz arkaya bakar, 1: tam göze)
function ekranTabani(merkez, goz, yatay = 1, dikey = 1) {
  const d = new THREE.Vector3().subVectors(goz, merkez).normalize();
  const n = new THREE.Vector3(d.x * yatay, d.y * dikey, d.z).normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(n).normalize();
  const v = new THREE.Vector3().crossVectors(n, u).normalize();
  return { n, u, v };
}
const tabanMatris = (c, t, geri = 0) => new THREE.Matrix4().makeBasis(t.u, t.v, t.n).setPosition(c.clone().addScaledVector(t.n, -geri));

// ---------------------------------------------------------------------------------------------
// Direksiyon (yerel: düzlem XY, +Z sürücüye; -X saat 9 (sürücünün solu), +X saat 3, +Y saat 12)
// ---------------------------------------------------------------------------------------------
export function direksiyonYigini(R, L, tema = {}) {
  const y = new Yigin();
  const DERI = '#151619', DERI_DELIK = '#1c1d21', VURGU = tema.vurgu ?? '#c8141e', DIKIS = tema.dikis ?? '#b3121b';
  const n = [28, 40, 64][L], kes = [6, 8, 12][L];
  const duzTaban = tema.duzTaban !== false; // false: yuvarlak simit (lüks araçlar)
  const yAlt = duzTaban ? -R * 0.84 : -R * 1.6;
  // simit yolu (düz taban) ve kesit (iç-dış a, eksenel b; saat 9 ve 3'te kavrama bölgesi kalın)
  const yol = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = R * Math.cos(t), yy = smax(R * Math.sin(t), yAlt, 0.012);
    yol.push([x, yy, t]);
  }
  const halka = [];
  for (let i = 0; i < n; i++) {
    const [x, yy, t] = yol[i], [xa, ya] = yol[(i + n - 1) % n], [xb, yb] = yol[(i + 1) % n];
    let tx = xb - xa, ty = yb - ya; const Lt = Math.hypot(tx, ty) || 1; tx /= Lt; ty /= Lt;
    const rx = ty, ry = -tx; // dışa (merkezden uzağa) dik
    const kavra = Math.max(Math.exp(-((Math.cos(t) - 1) ** 2 + Math.sin(t) ** 2) * 9), Math.exp(-((Math.cos(t) + 1) ** 2 + Math.sin(t) ** 2) * 9));
    const a = 0.0165 + kavra * 0.002, b = 0.0205 + kavra * 0.0035;
    const sira = [];
    for (let k = 0; k < kes; k++) {
      const f = (k / kes) * Math.PI * 2, cf = Math.cos(f), sf = Math.sin(f);
      sira.push({ p: [x + rx * a * cf, yy + ry * a * cf, b * sf], nn: [rx * cf / a, ry * cf / a, sf / b], f });
    }
    halka.push({ sira, t, kavra });
  }
  for (let i = 0; i < n; i++) {
    const A = halka[i], B = halka[(i + 1) % n];
    const tm = (A.t + (i + 1 < n ? B.t : B.t + Math.PI * 2)) * 0.5;
    const ust = duzTaban && Math.abs(Math.atan2(Math.sin(tm - Math.PI / 2), Math.cos(tm - Math.PI / 2))) < 0.07; // saat 12 işareti (spor)
    for (let k = 0; k < kes; k++) {
      const k2 = (k + 1) % kes;
      const fm = ((k + 0.5) / kes) * Math.PI * 2;
      const icKenar = Math.cos(fm) < -0.85; // iç kenar: dikiş çizgisi (kavrama bölgesinde)
      const renk = ust ? VURGU : (icKenar && (A.kavra > 0.3 || L === 0) ? DIKIS : (A.kavra > 0.35 ? DERI_DELIK : DERI));
      y.ayar(renk, ust ? M.PLASTIK : M.DERI);
      const nrm = (q) => { const L2 = Math.hypot(...q.nn) || 1; return [q.nn[0] / L2, q.nn[1] / L2, q.nn[2] / L2]; };
      const a0 = A.sira[k], a1 = A.sira[k2], b0 = B.sira[k], b1 = B.sira[k2];
      y.ucgen(a0.p, b0.p, b1.p, nrm(a0), nrm(b0), nrm(b1));
      y.ucgen(a0.p, b1.p, a1.p, nrm(a0), nrm(b1), nrm(a1));
    }
  }
  const sg = L === 2 ? 2 : 1;
  // göbek (hava yastığı kapağı): yuvarlak köşeli, hafif bombeli; amblemsiz ince krom halka
  y.ayar('#17181b', M.DERI);
  y.yKutu(0, -0.004, 0.006, 0.118, 0.092, 0.036, 0.016, sg + 1);
  y.ayar('#1e1f23', M.YUMUSAK);
  y.yKutu(0, -0.004, 0.022, 0.100, 0.074, 0.008, 0.012, sg);
  if (L > 0) {
    y.ayar('#c9cdd2', M.KROM);
    y.geo(new THREE.TorusGeometry(0.019, 0.0022, 4, L === 2 ? 24 : 12).translate(0, 0.0, 0.0275));
    y.ayar('#0c0d0f', M.PARLAK_SIYAH);
    y.geo(new THREE.CircleGeometry(0.0175, L === 2 ? 20 : 10).translate(0, 0, 0.0262));
  }
  // yatay kollar: göbekten simide; sürücüye bakan yüzde parlak siyah düğme paneli, gümüş çerçeve
  for (const s of [-1, 1]) {
    const x0 = s * 0.052, x1 = s * (R - 0.006);
    const m = new THREE.Matrix4().makeTranslation((x0 + x1) / 2, -0.008, 0.004).multiply(new THREE.Matrix4().makeRotationZ(-s * 0.06));
    y.ayar('#1a1b1e', M.DERI);
    y.yKutu(0, 0, 0, Math.abs(x1 - x0), 0.046, 0.026, 0.01, sg, m);
    y.ayar('#08090a', M.PARLAK_SIYAH);
    y.yKutu(0, 0.002, 0.0115, Math.abs(x1 - x0) * 0.72, 0.034, 0.006, 0.006, 1, m);
    if (L > 0) {
      y.ayar('#9aa0a7', M.SATEN);
      y.yKutu(0, -0.0185, 0.012, Math.abs(x1 - x0) * 0.74, 0.003, 0.004, 0.0012, 1, m);
      // düğmeler (dokunmatik simgeler: ince açık gri işaretler)
      y.ayar('#80868d', M.PLASTIK, K.IC);
      for (let q = 0; q < 3; q++) {
        const bx = (q - 1) * 0.024;
        y.kutu(bx - 0.006, bx + 0.006, 0.0005, 0.0035, 0.0145, 0.0155);
        if (q !== 1) y.kutu(bx - 0.0015, bx + 0.0015, -0.003, 0.007, 0.0145, 0.0155);
      }
    }
    // vites kulakçıkları (simidin arkasında, direksiyonla döner)
    if (L > 0) {
      y.ayar('#b9bec4', M.ALU_MAT);
      y.yKutu(s * (R - 0.05), 0.005, -0.03, 0.05, 0.075, 0.006, 0.006, 1);
    }
  }
  // alt kol: iki ayaklı, gümüş çerçeve + kırmızı şerit
  const yAltK = Math.max(yAlt, -R); // alt kolun simide değdiği yükseklik
  for (const s of [-1, 1]) {
    const a = [s * 0.02, -0.045, 0.004], b = [s * 0.045, yAltK + 0.012, 0.0];
    y.ayar('#9da2a8', M.SATEN);
    y.boru(a, b, 0.0075, L === 2 ? 8 : 5, 0.007);
  }
  y.ayar('#26282c', M.DERI);
  y.yKutu(0, (-0.045 + yAltK) / 2, 0.002, 0.07, Math.abs(yAltK + 0.045) * 0.8, 0.016, 0.006, 1);
  y.ayar(tema.vurgu ?? '#c8141e', duzTaban ? M.PARLAK_SIYAH : M.SATEN);
  y.yKutu(0, (-0.045 + yAltK) / 2 - 0.004, 0.0105, 0.05, 0.005, 0.003, 0.0015, 1);
  return y;
}

// ---------------------------------------------------------------------------------------------
// Ekranlar: dijital gösterge ve orta ekran (CanvasTexture; kabin kamerasında görünür)
// ---------------------------------------------------------------------------------------------
const yuvarlak = (x, X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
function oyunSaati() {
  const t = typeof document !== 'undefined' ? document.getElementById('saatGosterge')?.textContent : null;
  if (t && /^\d\d:\d\d$/.test(t.trim())) return t.trim();
  const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function ekranlarKur({ mobil, tema, maxKmh, maxRpm }) {
  if (typeof document === 'undefined') return null;
  const olc = mobil ? 0.5 : 1;
  const VURGU = tema.ekranVurgu ?? '#ff2b2b';
  // gösterge: 1024 × 384 (telefonda yarısı)
  const gc = document.createElement('canvas'); gc.width = 1024 * olc; gc.height = 384 * olc;
  const gx = gc.getContext('2d');
  const gT = new THREE.CanvasTexture(gc); gT.colorSpace = THREE.SRGBColorSpace; gT.anisotropy = 4; gT.generateMipmaps = false; gT.minFilter = THREE.LinearFilter;
  // orta ekran: 1024 × 576
  const oc = document.createElement('canvas'); oc.width = 1024 * olc; oc.height = 576 * olc;
  const ox = oc.getContext('2d');
  const oT = new THREE.CanvasTexture(oc); oT.colorSpace = THREE.SRGBColorSpace; oT.anisotropy = 4; oT.generateMipmaps = false; oT.minFilter = THREE.LinearFilter;
  const durum = { kmh: 0, rpm: 850, vites: 'P', saat: '', yakit: 0.78, km: 12480 + Math.floor(Math.random() * 9000) };
  let sonG = '', sonO = '', sonCizim = 0;

  function gostergeCiz() {
    const x = gx; x.setTransform(olc, 0, 0, olc, 0, 0);
    const W = 1024, H = 384;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#080b10'); g.addColorStop(1, '#030405');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // devir yayı (ortada, hızın çevresinde)
    const cx = W / 2, cy = 236, r = 150, a0 = Math.PI * 0.80, a1 = Math.PI * 2.20;
    x.lineCap = 'butt';
    x.lineWidth = 16; x.strokeStyle = '#1b1f26';
    x.beginPath(); x.arc(cx, cy, r, a0, a1); x.stroke();
    const oran = Math.max(0, Math.min(1, durum.rpm / maxRpm));
    const kirmizi = 0.82;
    x.strokeStyle = '#e8edf3';
    x.beginPath(); x.arc(cx, cy, r, a0, a0 + (a1 - a0) * Math.min(oran, kirmizi)); x.stroke();
    if (oran > kirmizi) { x.strokeStyle = VURGU; x.beginPath(); x.arc(cx, cy, r, a0 + (a1 - a0) * kirmizi, a0 + (a1 - a0) * oran); x.stroke(); }
    // kırmızı bölge işareti ve çentikler
    x.lineWidth = 3; x.strokeStyle = VURGU;
    x.beginPath(); x.arc(cx, cy, r + 14, a0 + (a1 - a0) * kirmizi, a1); x.stroke();
    x.fillStyle = '#8a93a0'; x.font = '600 20px Barlow SC, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const adim = Math.round(maxRpm / 1000);
    for (let i = 0; i <= adim; i++) {
      const a = a0 + (a1 - a0) * (i * 1000 / maxRpm);
      x.fillText(String(i), cx + Math.cos(a) * (r - 34), cy + Math.sin(a) * (r - 34));
    }
    // hız
    x.fillStyle = '#ffffff'; x.font = '700 128px Barlow C, system-ui, sans-serif'; x.textBaseline = 'alphabetic';
    x.fillText(String(Math.round(durum.kmh)), cx, cy + 30);
    x.fillStyle = '#9aa3ae'; x.font = '600 26px Barlow SC, system-ui, sans-serif';
    x.fillText('km/sa', cx, cy + 70);
    x.fillStyle = '#5d6672'; x.font = '600 18px Barlow SC, system-ui, sans-serif';
    x.fillText('x1000 dev/dk', cx, cy - 92);
    // sol: saat, sıcaklık, sürüş kipi, yakıt
    x.textAlign = 'left';
    x.fillStyle = '#e8edf3'; x.font = '600 34px Barlow SC, system-ui, sans-serif'; x.fillText(durum.saat, 58, 92);
    x.fillStyle = '#9aa3ae'; x.font = '500 24px Barlow SC, system-ui, sans-serif'; x.fillText('4 °C', 60, 130);
    x.fillStyle = VURGU; x.font = '800 24px Barlow SC, system-ui, sans-serif'; x.fillText(tema.surusKipi ?? 'SPOR', 60, 190);
    x.fillStyle = '#7c8591'; x.font = '600 18px Barlow SC, system-ui, sans-serif'; x.fillText('YAKIT', 60, 268);
    x.fillStyle = '#1b1f26'; yuvarlak(x, 60, 282, 190, 12, 6); x.fill();
    x.fillStyle = '#e8edf3'; yuvarlak(x, 60, 282, 190 * durum.yakit, 12, 6); x.fill();
    // sağ: vites, menzil, kilometre
    x.textAlign = 'right';
    const v = durum.vites;
    x.font = '800 92px Barlow C, system-ui, sans-serif'; x.fillStyle = v === 'R' ? '#ffd23f' : '#ffffff';
    x.fillText(v.startsWith('D') ? 'D' : v, W - 92, 152);
    if (v.startsWith('D') && v.length > 1) { x.font = '700 34px Barlow SC, system-ui, sans-serif'; x.fillStyle = '#9aa3ae'; x.fillText(v.slice(1), W - 58, 152); }
    x.fillStyle = '#7c8591'; x.font = '600 18px Barlow SC, system-ui, sans-serif'; x.fillText('MENZİL', W - 60, 220);
    x.fillStyle = '#e8edf3'; x.font = '600 30px Barlow SC, system-ui, sans-serif'; x.fillText(`${Math.round(520 * durum.yakit)} km`, W - 60, 256);
    x.fillStyle = '#5d6672'; x.font = '500 20px Barlow SC, system-ui, sans-serif'; x.fillText(`${durum.km.toLocaleString('tr-TR')} km`, W - 60, 300);
    // üst kenar ince vurgu çizgisi
    x.fillStyle = VURGU; x.globalAlpha = 0.85; x.fillRect(W / 2 - 60, 18, 120, 3); x.globalAlpha = 1;
    gT.needsUpdate = true;
  }

  function ortaCiz() {
    const x = ox; x.setTransform(olc, 0, 0, olc, 0, 0);
    const W = 1024, H = 576;
    x.fillStyle = '#0b0e13'; x.fillRect(0, 0, W, H);
    // harita (sağ bölüm)
    const mx = 360, my = 56, mw = W - mx - 18, mh = H - my - 96;
    x.save(); yuvarlak(x, mx, my, mw, mh, 18); x.clip();
    x.fillStyle = '#1d232b'; x.fillRect(mx, my, mw, mh);
    x.fillStyle = '#26303a';
    for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 3) % 4) { yuvarlak(x, mx + 14 + i * 92, my + 12 + j * 84, 78, 70, 6); x.fill(); }
    x.strokeStyle = '#3c4754'; x.lineWidth = 9; x.lineCap = 'round';
    const yol = (pts) => { x.beginPath(); x.moveTo(pts[0][0] + mx, pts[0][1] + my); for (const p of pts.slice(1)) x.lineTo(p[0] + mx, p[1] + my); x.stroke(); };
    yol([[0, 98], [640, 70]]); yol([[0, 270], [640, 250]]); yol([[100, 0], [130, 430]]); yol([[380, 0], [350, 430]]); yol([[520, 0], [600, 430]]);
    x.strokeStyle = '#2f9bff'; x.lineWidth = 11;
    yol([[300, 420], [338, 262], [350, 160], [560, 132], [612, 40]]);
    x.fillStyle = '#ffffff';
    x.beginPath(); x.moveTo(mx + 300, my + 330); x.lineTo(mx + 322, my + 384); x.lineTo(mx + 300, my + 372); x.lineTo(mx + 278, my + 384); x.closePath(); x.fill();
    x.fillStyle = VURGU; x.beginPath(); x.arc(mx + 612, my + 40, 11, 0, Math.PI * 2); x.fill();
    x.restore();
    // rota kartı
    x.fillStyle = 'rgba(8,10,14,0.88)'; yuvarlak(x, mx + 18, my + 16, 300, 84, 14); x.fill();
    x.fillStyle = '#ffffff'; x.font = '700 30px Barlow SC, system-ui, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('↱  350 m', mx + 36, my + 54);
    x.fillStyle = '#a7b0bb'; x.font = '500 21px Barlow SC, system-ui, sans-serif'; x.fillText('İshak Paşa Sarayı · 5,2 km', mx + 36, my + 86);
    // radyo kartı (sol)
    x.fillStyle = '#151a21'; yuvarlak(x, 18, 56, 324, H - 152, 18); x.fill();
    const kg = x.createLinearGradient(40, 80, 160, 200); kg.addColorStop(0, VURGU); kg.addColorStop(1, '#5a0d12');
    x.fillStyle = kg; yuvarlak(x, 40, 78, 112, 112, 12); x.fill();
    x.fillStyle = '#ffffff'; x.font = '800 44px Barlow C, system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('FM', 96, 150);
    x.textAlign = 'left';
    x.fillStyle = '#ffffff'; x.font = '700 50px Barlow C, system-ui, sans-serif'; x.fillText('90,7', 170, 128);
    x.fillStyle = '#a7b0bb'; x.font = '600 24px Barlow SC, system-ui, sans-serif'; x.fillText('FM', 280, 128);
    x.fillStyle = '#d5dbe2'; x.font = '600 24px Barlow SC, system-ui, sans-serif'; x.fillText('Radyo Ağrı', 170, 170);
    x.fillStyle = '#7c8591'; x.font = '500 20px Barlow SC, system-ui, sans-serif'; x.fillText('Türkü saati', 40, 236);
    for (let i = 0; i < 4; i++) { x.fillStyle = i === 1 ? '#2a323d' : '#1d232b'; yuvarlak(x, 40 + i * 74, 258, 62, 62, 12); x.fill(); }
    x.fillStyle = '#e8edf3'; x.font = '700 26px Barlow SC, system-ui, sans-serif'; x.textAlign = 'center';
    ['⏮', '❚❚', '⏭', '♥'].forEach((t, i) => x.fillText(t, 71 + i * 74, 298));
    x.fillStyle = '#1d232b'; yuvarlak(x, 40, 346, 282, 8, 4); x.fill();
    x.fillStyle = VURGU; yuvarlak(x, 40, 346, 120, 8, 4); x.fill();
    // üst durum çubuğu
    x.textAlign = 'left'; x.fillStyle = '#e8edf3'; x.font = '600 26px Barlow SC, system-ui, sans-serif'; x.fillText(durum.saat, 22, 38);
    x.textAlign = 'right'; x.fillStyle = '#a7b0bb'; x.font = '500 22px Barlow SC, system-ui, sans-serif'; x.fillText('4 °C   ⚑ 04 Ağrı', W - 22, 38);
    // alt simge şeridi
    x.fillStyle = '#10141a'; x.fillRect(0, H - 80, W, 80);
    const simge = ['⌂', '➤', '✆', '♫', '❄', '⚙'];
    x.textAlign = 'center'; x.font = '600 34px Barlow SC, system-ui, sans-serif';
    simge.forEach((t, i) => { const sx = 92 + i * 168; x.fillStyle = i === 1 ? '#2f9bff' : '#c4ccd5'; x.fillText(t, sx, H - 28); });
    x.fillStyle = VURGU; x.fillRect(92 + 168 - 30, H - 8, 60, 4);
    oT.needsUpdate = true;
  }

  // ağ: iki dörtgen, iki malzeme (gösterge, orta ekran)
  const gMat = new THREE.MeshBasicMaterial({ map: gT, toneMapped: false, fog: false });
  const oMat = new THREE.MeshBasicMaterial({ map: oT, toneMapped: false, fog: false });
  for (const m of [gMat, oMat]) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; m.userData.outlineParameters = { visible: false }; }
  const P = [], U = [];
  const dortgen = (c, t, w, h) => {
    const k = (su, sv) => c.clone().addScaledVector(t.u, su * w / 2).addScaledVector(t.v, sv * h / 2);
    const a = k(-1, -1), b = k(1, -1), cc = k(1, 1), d = k(-1, 1);
    P.push(a.x, a.y, a.z, b.x, b.y, b.z, cc.x, cc.y, cc.z, a.x, a.y, a.z, cc.x, cc.y, cc.z, d.x, d.y, d.z);
    U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };
  let mesh = null;
  return {
    yerlestir(gosterge, orta) {
      dortgen(gosterge.c, gosterge.t, gosterge.w, gosterge.h);
      dortgen(orta.c, orta.t, orta.w, orta.h);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      geo.computeVertexNormals(); geo.computeBoundingSphere();
      geo.addGroup(0, 6, 0); geo.addGroup(6, 6, 1);
      mesh = new THREE.Mesh(geo, [gMat, oMat]);
      mesh.name = 'kokpit_ekranlar'; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false;
      return mesh;
    },
    deger(ad, v) { durum[ad] = v; },
    guncelle(zorla = false) {
      if (!mesh?.visible && !zorla) return;
      const simdi = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (!zorla && simdi - sonCizim < 125) return;
      durum.saat = oyunSaati();
      const gA = `${Math.round(durum.kmh)}|${Math.round(durum.rpm / 120)}|${durum.vites}|${durum.saat}`;
      if (gA !== sonG || zorla) { sonG = gA; gostergeCiz(); sonCizim = simdi; }
      if (durum.saat !== sonO || zorla) { sonO = durum.saat; ortaCiz(); sonCizim = simdi; }
    },
    get mesh() { return mesh; },
  };
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function kokpitKur({ ic, grup, korunan, mobil = false, az = false, cfg }) {
  const L = az ? 1 : 2;
  const [ex, ey, ez] = cfg.goz;
  const goz = new THREE.Vector3(ex, ey, ez);
  const yT = cfg.yTaban;
  const tema = cfg.tema ?? {};
  const VURGU = tema.vurgu ?? '#c8141e', ORTAM = tema.ortam ?? '#ff3a30', DIKIS = tema.dikis ?? '#b3121b';
  const TORP = tema.torpido ?? '#2a2b2f', TORP_ALT = '#232427', SERT = '#1d1e21', HALI = '#151618';
  const KUMAS = tema.kumas ?? '#38393d', GUMUS = '#aeb3b9';
  const R = cfg.direksiyonR ?? 0.185, kolon = cfg.kolonEgim ?? 0.40;
  const sx = ex, sy = ey - (cfg.direksiyonAsagi ?? 0.32), sz = ez + (cfg.direksiyonIleri ?? 0.60);
  const zL = sz + (cfg.torpidoDerin ?? 0.25); // torpido dudağı (sürücüye en yakın üst kenar); dik ön camlı araçta daha yakın
  const yD = ey - (cfg.torpidoAsagi ?? 0.135); // dudak yüksekliği (SUV'da göz torpidodan daha yüksekte)
  const zW = cfg.zCamAlt - 0.03;     // ön cam tabanının hemen altı
  const duvar = (z, y) => Math.max(0.3, cfg.duvarX(z, y));
  const zKapiArka = cfg.zKapiArka ?? (ez - 0.25);

  // ============================ TORPİDO GÖVDESİ (yumuşak loft) ============================
  const PROF = (x) => {
    const yw = cfg.camTabanY(x) - 0.012;
    return [
      [zW, yw],
      [zL + (zW - zL) * 0.45, Math.min(Math.max(yw, yD + 0.004), cfg.onCamY ? cfg.onCamY(zL + (zW - zL) * 0.45) - 0.03 : 9)],
      [zL + 0.05, yD + 0.002],
      [zL - 0.004, yD - 0.026],
      [zL + 0.004, yD - 0.080],
      [zL + 0.016, yD - 0.150],
      [zL + 0.060, yD - 0.235],
      [zL + 0.190, yD - 0.360],
      [zL + 0.330, yT + 0.10],
    ];
  };
  const ns = az ? 2 : 5, nx = az ? 12 : 28;
  const hwTaban = duvar(zW, cfg.camTabanY(0) - 0.05) - 0.01;
  const satirlar = []; // her sütun için örnekler
  let ornek0 = null;
  for (let j = 0; j <= nx; j++) {
    const u = -1 + 2 * j / nx;
    const yol = yumusakYol(PROF(u * hwTaban), ns);
    if (j === Math.round(nx / 2)) ornek0 = yol;
    satirlar.push(yol);
  }
  const nr = satirlar[0].length;
  const pos = new Float32Array(nr * (nx + 1) * 3);
  for (let r = 0; r < nr; r++) {
    for (let j = 0; j <= nx; j++) {
      const u = -1 + 2 * j / nx, [z, y] = satirlar[j][r].p;
      const hw = duvar(z, y) - 0.004;
      const o = (r * (nx + 1) + j) * 3;
      pos[o] = u * hw; pos[o + 1] = y; pos[o + 2] = z;
    }
  }
  const sutun = nx + 1, hucreler = [];
  for (let r = 0; r < nr - 1; r++) for (let j = 0; j < nx; j++) hucreler.push([r, j]);
  let ters = false;
  {
    const nT = izgaraNormal(pos, nr, sutun, hucreler, false);
    const o = (Math.floor(ns * 1.5) * sutun + Math.round(nx / 2)) * 3; // üst yüzey: normal yukarı bakmalı
    if (nT[o + 1] < 0) ters = true;
  }
  const nor = izgaraNormal(pos, nr, sutun, hucreler, ters);
  for (const [r, j] of hucreler) {
    const seg = satirlar[j][r].seg;
    if (seg <= 2) ic.ayar(TORP, M.YUMUSAK);
    else if (seg <= 4) ic.ayar('#262729', M.YUMUSAK);
    else if (seg <= 6) ic.ayar(TORP_ALT, M.PLASTIK);
    else ic.ayar(SERT, M.DOKULU);
    hucreYaz(ic, pos, nor, sutun, r, j, ters);
  }
  // uç kapaklar (kapıya oturan profil yüzü)
  for (const j of [0, nx]) {
    const sgn = j === 0 ? -1 : 1;
    const pts = []; for (let r = 0; r < nr; r++) { const o = (r * sutun + j) * 3; pts.push([pos[o], pos[o + 1], pos[o + 2]]); }
    const mz = pts.reduce((a, p) => a + p[2], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length + sgn * 0.01;
    ic.ayar(SERT, M.DOKULU);
    for (let r = 0; r < nr - 1; r++) {
      if (sgn > 0) ic.ucgen([mx, my, mz], pts[r + 1], pts[r], [1, 0, 0]); else ic.ucgen([mx, my, mz], pts[r], pts[r + 1], [-1, 0, 0]);
    }
  }
  // dudak bölgesinde yüzün z'si (y'ye göre; orta sütun)
  const yuzZ = (y) => {
    for (let r = 2 * ns; r < ornek0.length - 1; r++) {
      const [za, ya] = ornek0[r].p, [zb, yb] = ornek0[r + 1].p;
      if ((ya - y) * (yb - y) <= 0 && ya !== yb) return za + (zb - za) * (y - ya) / (yb - ya);
    }
    return zL;
  };
  const hwYuz = (y) => duvar(yuzZ(y), y) - 0.01;

  // ============================ SÜS BANDI, HAVALANDIRMALAR ============================
  const yB0 = yD - 0.122, yB1 = yD - 0.088; // parlak siyah bant
  const yuzQuad = (x0, x1, y0, y1, ofs) => { // sürücüye bakan yüzde dörtgen (x0 > x1 sırası zorunlu)
    if (x0 < x1) [x0, x1] = [x1, x0];
    const z0 = yuzZ(y0) - ofs, z1 = yuzZ(y1) - ofs;
    ic.dortgen([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]);
  };
  {
    const hb = hwYuz((yB0 + yB1) / 2) - 0.02;
    const n = az ? 1 : 6;
    for (let i = 0; i < n; i++) {
      const xa = hb - 2 * hb * i / n, xb = hb - 2 * hb * (i + 1) / n;
      ic.ayar('#0a0b0d', M.PARLAK_SIYAH); yuzQuad(xa, xb, yB0, yB1, 0.004);
      ic.ayar(GUMUS, M.SATEN); yuzQuad(xa, xb, yB1, yB1 + 0.004, 0.0055);
      ic.ayar(ORTAM, M.LED, K.IC); yuzQuad(xa, xb, yB0 - 0.004, yB0, 0.005);
    }
    // ince yatay havalandırmalar: dış (kapı yanı) ve orta (ekranın altı); koyu yuva + 3 çıta + krom ayar düğmesi
    const delik = (xc, w) => {
      const h = 0.03, y0 = yB0 + 0.002, y1 = y0 + h;
      ic.ayar('#050506', M.SIYAH); yuzQuad(xc + w / 2, xc - w / 2, y0, y1, 0.007);
      if (!az) {
        ic.ayar('#2a2c30', M.PLASTIK);
        for (let q = 1; q <= 3; q++) { const yy = y0 + h * q / 4; yuzQuad(xc + w / 2 - 0.004, xc - w / 2 + 0.004, yy - 0.0018, yy + 0.0018, 0.0095); }
        ic.ayar(GUMUS, M.KROM); yuzQuad(xc + 0.008, xc - 0.008, y0 + h * 0.3, y0 + h * 0.7, 0.012);
      }
    };
    const dx = hwYuz(yB0) - 0.13;
    delik(dx, 0.15); delik(-dx, 0.15);
    delik(0.078, 0.13); delik(-0.078, 0.13);
  }
  // klima dokunmatik şeridi + dörtlü düğmesi (bandın altında, ortada)
  {
    const y0 = yD - 0.19, y1 = yD - 0.155;
    ic.ayar('#08090a', M.PARLAK_SIYAH); yuzQuad(0.135, -0.135, y0, y1, 0.006);
    if (!az) {
      ic.ayar('#cfd5dc', M.PLASTIK, K.IC);
      for (const x of [0.11, 0.07, -0.07, -0.11]) yuzQuad(x + 0.008, x - 0.008, y0 + 0.012, y0 + 0.022, 0.0075);
      ic.ayar('#3c4048', M.PLASTIK);
      for (const s of [1, -1]) yuzQuad(s * 0.045, s * 0.02, y0 + 0.016, y0 + 0.019, 0.0075);
      ic.ayar('#e0262b', M.LED, K.IC); yuzQuad(0.009, -0.009, y0 + 0.01, y0 + 0.025, 0.008);
    }
  }

  // ============================ DİJİTAL GÖSTERGE VE ORTA EKRAN ============================
  const ekr = ekranlarKur({ mobil, tema, maxKmh: cfg.maxKmh ?? 240, maxRpm: cfg.maxRpm ?? 7000 });
  // cfg.ekran (isteğe bağlı; 4x4'ün geniş panoramik ekranı): { gW, gH, gY, oW, oH, oX, oY, oZ, oDon, siperlikYok }; verilmezse eskisi
  const E = cfg.ekran ?? {};
  const gC = new THREE.Vector3(sx, yD + (E.gY ?? -0.036), zL - 0.02);
  const gTab = ekranTabani(gC, goz, 0, 1);
  const gW = E.gW ?? 0.285, gH = E.gH ?? 0.105;
  const oC = new THREE.Vector3(E.oX ?? -0.004, yD + (E.oY ?? -0.022), zL + (E.oZ ?? -0.040));
  const oTab = ekranTabani(oC, goz, E.oDon ?? 0.45, 0.8);
  const oW = E.oW ?? 0.27, oH = E.oH ?? 0.152;
  for (const [c, t, w, h] of [[gC, gTab, gW, gH], [oC, oTab, oW, oH]]) {
    // çerçeve (parlak siyah) + ince gümüş kenar + arkadan torpidoya inen ayak
    ic.ayar('#0b0c0e', M.PARLAK_SIYAH);
    ic.yKutu(0, 0, 0, w + 0.014, h + 0.014, 0.016, 0.005, az ? 1 : 2, tabanMatris(c, t, 0.0085));
    if (!az) { ic.ayar('#5d6168', M.SATEN); ic.yKutu(0, 0, 0, w + 0.017, h + 0.017, 0.006, 0.006, 1, tabanMatris(c, t, 0.013)); }
    ic.ayar('#111214', M.PLASTIK);
    const ayak = c.clone().addScaledVector(t.n, -0.03).addScaledVector(t.v, -h * 0.2);
    ic.yKutu(ayak.x, ayak.y, ayak.z + 0.02, w * 0.5, h * 0.55, 0.06, 0.01, 1);
    // dış görünüm için durağan ekran (her zaman yanık ekran kanalı; kabinde canlı ekran önüne biner)
    ic.ayar('#0b1626', M.EKRAN, K.EKRAN);
    const k = (su, sv) => c.clone().addScaledVector(t.u, su * w / 2).addScaledVector(t.v, sv * h / 2).addScaledVector(t.n, 0.0004);
    const a = k(-1, -1), b = k(1, -1), cc = k(1, 1), d = k(-1, 1);
    ic.dortgen(a.toArray(), b.toArray(), cc.toArray(), d.toArray(), t.n.toArray());
  }
  // gösterge siperliği (ekranın üstünde ince kaş, torpidoya oturur)
  if (!E.siperlikYok) {
    ic.ayar(TORP, M.YUMUSAK);
    ic.yKutu(sx, yD + 0.036, zL + 0.0, 0.36, 0.022, 0.11, 0.01, az ? 1 : 2);
    ic.yKutu(sx, yD + 0.006, zL + 0.05, 0.38, 0.03, 0.12, 0.012, 1);
  }
  let ekranMesh = null;
  if (ekr) {
    const ileri = (c, t) => c.clone().addScaledVector(t.n, 0.0016);
    ekranMesh = ekr.yerlestir({ c: ileri(gC, gTab), t: gTab, w: gW, h: gH }, { c: ileri(oC, oTab), t: oTab, w: oW, h: oH });
    grup.add(ekranMesh); korunan?.add?.(ekranMesh);
  }

  // ============================ DİREKSİYON KOLONU ============================
  {
    const kx = Math.sin(kolon), ky = Math.cos(kolon);
    // kolon: göbekten torpidoya (koyu, eğimli koni)
    const a = [sx, sy - 0.03 * ky, sz + 0.035], b = [sx, sy - 0.11, zL + 0.10];
    ic.ayar('#101113', M.DOKULU);
    ic.boru(a, b, 0.034, az ? 8 : 14, 0.05);
    // sinyal ve silecek kolları
    ic.ayar('#141517', M.PLASTIK);
    ic.boru([sx + 0.05, sy + 0.012, sz + 0.075], [sx + 0.17, sy + 0.03, sz + 0.06], 0.0075, 6);
    ic.boru([sx - 0.05, sy + 0.012, sz + 0.075], [sx - 0.17, sy + 0.03, sz + 0.06], 0.0075, 6);
    void kx;
  }

  // ============================ ORTA KONSOL ============================
  const yTun = yT + 0.30;
  {
    // ön konsol yüzü: klima şeridinin altından tünele, sürücüye doğru eğimli; kablosuz şarj yuvası
    const yA = yD - 0.205, zA = yuzZ(yA) - 0.004, yB = yTun + 0.02, zB = zL - 0.12;
    const w = 0.125;
    const nE = az ? 1 : 4;
    const kenar = (t) => [zA + (zB - zA) * t + Math.sin(t * Math.PI) * -0.018, yA + (yB - yA) * t];
    ic.ayar('#1a1b1e', M.PLASTIK);
    for (let i = 0; i < nE; i++) {
      const [z0, y0] = kenar(i / nE), [z1, y1] = kenar((i + 1) / nE);
      ic.dortgen([w, y0, z0], [w, y1, z1], [-w, y1, z1], [-w, y0, z0]);
      // yanlar: ön yüzden ileri torpidoya
      for (const s of [1, -1]) {
        const p = [[s * w, y0, z0], [s * w, y1, z1], [s * w, y1, z1 + 0.30], [s * w, y0, z0 + 0.30]];
        if (s > 0) ic.dortgen(p[0], p[3], p[2], p[1], [1, 0, 0]); else ic.dortgen(p[0], p[1], p[2], p[3], [-1, 0, 0]);
      }
    }
    // kablosuz şarj yuvası (koyu oyuk + ince ışıklı kenar)
    const [zs0, ys0] = kenar(0.22), [zs1, ys1] = kenar(0.62);
    ic.ayar('#0b0c0d', M.DOKULU);
    ic.dortgen([0.095, ys0, zs0 - 0.003], [0.095, ys1, zs1 - 0.003], [-0.095, ys1, zs1 - 0.003], [-0.095, ys0, zs0 - 0.003]);
    if (!az) {
      ic.ayar(ORTAM, M.LED, K.IC);
      ic.dortgen([0.097, ys0 + 0.003, zs0 - 0.0035], [0.097, ys0, zs0 - 0.0035], [-0.097, ys0, zs0 - 0.0035], [-0.097, ys0 + 0.003, zs0 - 0.0035], [0, 0.3, -1]);
    }
    // tünel konsolu (koltuklar arası), üstünde parlak siyah panel
    const zK0 = zB + 0.005, zK1 = ez - 0.10;
    ic.ayar('#1c1d20', M.PLASTIK);
    ic.yKutu(0, (yT + 0.02 + yTun) / 2, (zK0 + zK1) / 2, 0.24, yTun - yT - 0.02, zK0 - zK1, 0.02, az ? 1 : 2);
    ic.ayar('#0a0b0c', M.PARLAK_SIYAH);
    ic.yKutu(0, yTun + 0.002, (zK0 + zK1) / 2 + 0.02, 0.19, 0.006, zK0 - zK1 - 0.08, 0.003, 1);
    // otomatik vites seçici (kısa kol) + P R N D S ışıklı harfler
    const zV = ez + 0.42;
    ic.ayar('#121315', M.DERI);
    ic.yKutu(0.005, yTun + 0.03, zV, 0.034, 0.05, 0.058, 0.012, az ? 1 : 2);
    ic.ayar('#b4b9bf', M.ALU_MAT);
    ic.yKutu(0.005, yTun + 0.056, zV + 0.004, 0.036, 0.008, 0.06, 0.004, 1);
    if (!az) {
      ic.ayar('#e6ebf0', M.LED, K.IC);
      for (let q = 0; q < 5; q++) ic.kutu(-0.040, -0.030, yTun + 0.0055, yTun + 0.0065, zV + 0.035 - q * 0.017, zV + 0.042 - q * 0.017);
      ic.ayar('#ff3a30', M.LED, K.IC);
      ic.kutu(-0.042, -0.028, yTun + 0.0058, yTun + 0.0068, zV + 0.035 - 3 * 0.017 - 0.001, zV + 0.043 - 3 * 0.017);
    }
    // çalıştırma düğmesi, elektronik el freni ve otomatik bekletme
    ic.ayar('#b4b9bf', M.KROM);
    ic.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.008, az ? 10 : 20).translate(0.06, yTun + 0.006, zV + 0.02));
    ic.ayar('#2a0a0c', M.PARLAK_SIYAH, K.IC);
    ic.geo(new THREE.CylinderGeometry(0.0135, 0.0135, 0.004, az ? 10 : 20).translate(0.06, yTun + 0.011, zV + 0.02));
    ic.ayar('#25262a', M.PLASTIK);
    for (const s of [1, -1]) ic.yKutu(s * 0.03, yTun + 0.008, zV - 0.11, 0.026, 0.01, 0.034, 0.004, 1);
    // bardaklıklar
    ic.ayar('#050506', M.DOKULU);
    for (const q of [0, 1]) ic.geo(new THREE.CircleGeometry(0.036, az ? 10 : 20).rotateX(-Math.PI / 2).translate(0, yTun + 0.0062, zV - 0.19 - q * 0.085));
    if (!az) { ic.ayar('#3b3d42', M.SATEN); for (const q of [0, 1]) ic.geo(new THREE.TorusGeometry(0.037, 0.0025, 4, 20).rotateX(Math.PI / 2).translate(0, yTun + 0.0066, zV - 0.19 - q * 0.085)); }
    // kolçak (deri, kırmızı dikişli)
    const zA0 = ez - 0.02, zA1 = ez - 0.44, yK = yT + 0.43;
    ic.ayar('#1c1d20', M.PLASTIK);
    ic.yKutu(0, (yTun + yK) / 2 - 0.02, (zA0 + zA1) / 2, 0.23, yK - yTun, zA0 - zA1, 0.02, 1);
    ic.ayar('#141518', M.DERI);
    ic.yKutu(0, yK + 0.012, (zA0 + zA1) / 2, 0.21, 0.05, zA0 - zA1 + 0.01, 0.022, az ? 1 : 3);
    if (!az) { ic.ayar(DIKIS, M.DERI); for (const s of [1, -1]) ic.kutu(s * 0.072 - 0.0012, s * 0.072 + 0.0012, yK + 0.0372, yK + 0.0378, zA1 + 0.03, zA0 - 0.03); }
  }

  // ============================ ALT TORPİDO: torpido gözü, diz paneli, pedallar, taban ============================
  {
    const yG0 = yD - 0.33, yG1 = yD - 0.24;
    const xg0 = -hwYuz(yG1) + 0.06, xg1 = -0.15;
    ic.ayar('#08090a', M.SIYAH);
    for (const yy of [yG0, yG1]) yuzQuad(xg1, xg0, yy - 0.0015, yy + 0.0015, 0.003);
    if (!az) { ic.ayar(GUMUS, M.SATEN); yuzQuad(-0.30, -0.36, yG1 - 0.025, yG1 - 0.018, 0.006); }
  }
  // pedallar (otomatik: geniş fren, tabana bağlı gaz)
  {
    const zP = zL + 0.09;
    ic.ayar('#2b2d31', M.DOKULU);
    ic.boru([ex - 0.03, yT + 0.40, zP + 0.10], [ex - 0.03, yT + 0.17, zP], 0.008, 6);
    ic.yKutu(0, 0, 0, 0.11, 0.07, 0.014, 0.008, 1, new THREE.Matrix4().makeRotationX(-0.25).setPosition(ex - 0.03, yT + 0.16, zP - 0.01));
    ic.yKutu(ex + 0.12, yT + 0.12, zP + 0.04, 0.05, 0.16, 0.012, 0.008, 1);
    if (!az) { ic.ayar('#8d939a', M.ALU_MAT); ic.kutu(ex - 0.08, ex + 0.02, yT + 0.175, yT + 0.18, zP - 0.03, zP - 0.02); }
  }
  // taban halısı
  {
    const hw = duvar(ez, yT + 0.1) - 0.02;
    ic.ayar(HALI, M.HALI);
    ic.kutu(-hw, hw, yT, yT + 0.012, cfg.zZeminArka ?? (ez - 1.0), zL + 0.34);
  }

  // ayak bölmesi yan duvarları (torpido ile kapı döşemesinin önü arasında) ve ön taban perdesi: torpidonun alt kavisi tabana
  // inerken yanlarda kapı döşemesinin önüyle arasında üçgen bir açıklık, önde tabanla arasında ~10 cm aralık kalıyordu;
  // kabin kamerasında oradan yol görünüyordu (kullanıcı: "arabayı sürerken yer gözüküyor"). Parçalar iki yüzlü çizilir.
  {
    const altY = (z) => { // torpidonun alt profilinde (orta sütun) z'deki y; dudaktan aşağı inen kısım
      for (let r = 2 * ns; r < ornek0.length - 1; r++) {
        const [za, ya] = ornek0[r].p, [zb, yb] = ornek0[r + 1].p;
        if ((za - z) * (zb - z) <= 0 && za !== zb) return ya + (yb - ya) * (z - za) / (zb - za);
      }
      return z > ornek0[ornek0.length - 1].p[0] ? yT + 0.10 : yD - 0.15;
    };
    const ikiYuz = (a, b, c, d) => { ic.dortgen(a, b, c, d); ic.dortgen(d, c, b, a); };
    ic.ayar(SERT, M.DOKULU);
    const zA = zL + 0.10, zB = zL + 0.345, n = az ? 4 : 10;
    for (const sg of [1, -1]) for (let i = 0; i < n; i++) {
      const za = zA + (zB - zA) * i / n, zb = zA + (zB - zA) * (i + 1) / n;
      const ya = Math.min(yD - 0.12, altY(za) + 0.02), yb = Math.min(yD - 0.12, altY(zb) + 0.02); // üstü torpidonun içinde kalır
      const xa = sg * (duvar(za, yT + 0.1) - 0.006), xb = sg * (duvar(zb, yT + 0.1) - 0.006);
      ikiYuz([xa, yT - 0.005, za], [xb, yT - 0.005, zb], [xb, yb, zb], [xa, ya, za]);
    }
    const hw = duvar(zB, yT + 0.1) - 0.004;
    ic.ayar(HALI, M.HALI); // ön taban perdesi (halı tabandan torpidonun alt ucuna kıvrılır)
    ikiYuz([-hw, yT - 0.005, zB], [hw, yT - 0.005, zB], [hw, yT + 0.14, zB], [-hw, yT + 0.14, zB]);
    // kapı eşiği: kapı döşemesinin alt kenarı ile taban halısı arasında ince bir şerit açık kalıyordu (halı sabit genişlikte,
    // gövde duvarı z'ye göre daralıp genişler). Duvar boyunca dikey eşik + duvara kadar halı şeridi
    const hwHali = duvar(ez, yT + 0.1) - 0.02, z0 = cfg.zZeminArka ?? (ez - 1.0), m = az ? 6 : 16;
    for (const sg of [1, -1]) for (let i = 0; i < m; i++) {
      const za = z0 + (zB - z0) * i / m, zb = z0 + (zB - z0) * (i + 1) / m;
      const wa = duvar(za, yT + 0.05) - 0.005, wb = duvar(zb, yT + 0.05) - 0.005;
      ic.ayar(SERT, M.DOKULU);
      ikiYuz([sg * wa, yT - 0.005, za], [sg * wb, yT - 0.005, zb], [sg * wb, yT + 0.075, zb], [sg * wa, yT + 0.075, za]);
      if (Math.max(wa, wb) > hwHali) { ic.ayar(HALI, M.HALI); ikiYuz([sg * (hwHali - 0.01), yT + 0.011, za], [sg * (hwHali - 0.01), yT + 0.011, zb], [sg * wb, yT + 0.011, zb], [sg * wa, yT + 0.011, za]); }
    }
  }

  // ============================ ÖN KAPI DÖŞEMELERİ ============================
  {
    const z0 = zL + 0.12, z1 = zKapiArka + 0.01;
    const nz = az ? 5 : 16;
    // satırlar: [y(z), içe çekilme, renk, malzeme, kanal]
    const SAT = (yb) => [
      [yb - 0.004, 0.004], [yb - 0.014, 0.020], [yb - 0.050, 0.026], [yb - 0.062, 0.018], [yb - 0.068, 0.018],
      [yb - 0.074, 0.020], [yb - 0.19, 0.026], [yb - 0.20, 0.018], [yT + 0.22, 0.022], [yT + 0.03, 0.008],
    ];
    const RENK = [[TORP, M.YUMUSAK], [TORP, M.YUMUSAK], [TORP, M.YUMUSAK], [ORTAM, M.LED, K.IC], [TORP, M.YUMUSAK], [KUMAS, M.ALCANTARA], ['#1b1c1f', M.YUMUSAK], [TORP_ALT, M.PLASTIK], [SERT, M.DOKULU]];
    for (const s of [1, -1]) {
      const sat = [];
      for (let i = 0; i <= nz; i++) {
        const z = z0 + (z1 - z0) * i / nz, yb = Math.min(cfg.yBel(z), yD + 0.02);
        sat.push(SAT(yb).map(([y, ic_]) => [s * (duvar(z, Math.min(y, yb - 0.01)) - ic_), y, z]));
      }
      for (let i = 0; i < nz; i++) {
        for (let r = 0; r < SAT(1).length - 1; r++) {
          const [renk, m, k] = RENK[r];
          ic.ayar(renk, m, k ?? K.YOK);
          const a = sat[i][r], b = sat[i + 1][r], c = sat[i + 1][r + 1], d = sat[i][r + 1];
          if (s > 0) ic.dortgen(a, b, c, d); else ic.dortgen(a, d, c, b);
        }
      }
      // kolçak (kapı boyunca, deri) + cam düğmeleri (sürücüde 4 + ayna ayarı, yolcuda 1)
      const zA0 = ez + 0.28, zA1 = ez - 0.30, yA = cfg.yBel(ez) - 0.235;
      const xA = s * (duvar(ez, yA) - 0.05);
      ic.ayar('#18191c', M.DERI);
      ic.yKutu(xA, yA, (zA0 + zA1) / 2, 0.085, 0.05, zA0 - zA1, 0.02, az ? 1 : 2);
      if (!az) {
        ic.ayar(DIKIS, M.DERI); ic.kutu(xA - 0.035, xA + 0.035, yA + 0.0252, yA + 0.0258, zA1 + 0.04, zA0 - 0.04);
        ic.ayar('#0a0b0c', M.PARLAK_SIYAH);
        ic.yKutu(xA, yA + 0.027, zA0 - 0.075, 0.06, 0.006, 0.11, 0.004, 1);
        ic.ayar('#9da2a8', M.SATEN);
        const sayi = s > 0 ? 4 : 1;
        for (let q = 0; q < sayi; q++) {
          const zq = zA0 - 0.045 - q * 0.022, xq = xA + (s > 0 ? -0.012 : 0);
          ic.yKutu(xq, yA + 0.034, zq, 0.016, 0.008, 0.014, 0.003, 1);
        }
        if (s > 0) { ic.ayar('#b4b9bf', M.KROM); ic.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12).translate(xA + 0.018, yA + 0.033, zA0 - 0.06)); }
      }
      // iç kapı kolu (krom, koyu oyukta)
      const zH = zL - 0.02, yH = Math.min(cfg.yBel(zH), yD) - 0.115, xH = s * (duvar(zH, yH) - 0.026);
      ic.ayar('#060607', M.SIYAH);
      ic.yKutu(xH, yH, zH, 0.012, 0.034, 0.12, 0.012, 1);
      ic.ayar('#c9cdd2', M.KROM);
      ic.yKutu(xH - s * 0.008, yH, zH + 0.005, 0.008, 0.016, 0.09, 0.006, 1);
      // hoparlör ızgarası (ön alt)
      if (!az) {
        const zS = zL - 0.06, yS = yT + 0.17, xS = s * (duvar(zS, yS) - 0.026);
        const mt = new THREE.Matrix4().makeRotationY(-s * Math.PI / 2).setPosition(xS, yS, zS);
        ic.ayar('#0e0f11', M.DOKULU); ic.geo(new THREE.CircleGeometry(0.075, 24), mt);
        ic.ayar('#8f959c', M.SATEN); ic.geo(new THREE.TorusGeometry(0.077, 0.004, 4, 24), mt);
      }
    }
  }

  // ============================ SPOR KOLTUKLAR ============================
  const koltuk = (cx) => {
    const sg = az ? 1 : 3, zS = ez - 0.20, yO = yT + 0.06;
    const YAN = tema.koltukYan ?? '#141518', ORTA = tema.koltukOrta ?? '#2d2e33', DESEN = tema.desen ?? '#5a1418';
    // oturak + yanaklar + ön uyluk desteği
    ic.ayar(YAN, M.DERI);
    ic.yKutu(cx, yO + 0.07, zS + 0.26, 0.50, 0.10, 0.52, 0.04, sg);
    for (const s of [-1, 1]) ic.yKutu(cx + s * 0.205, yO + 0.14, zS + 0.25, 0.085, 0.11, 0.48, 0.035, sg);
    ic.ayar(ORTA, M.KUMAS);
    ic.yKutu(cx, yO + 0.125, zS + 0.25, 0.30, 0.02, 0.44, 0.008, 1);
    // sırtlık: eğik; yanaklar öne sarılır, tümleşik başlık
    const egim = new THREE.Matrix4().makeRotationX(-0.20);
    const kok = new THREE.Matrix4().makeTranslation(cx, yO + 0.12, zS + 0.0);
    const m = (dx, dy, dz) => kok.clone().multiply(egim).multiply(new THREE.Matrix4().makeTranslation(dx, dy, dz));
    const sh = 0.62;
    ic.ayar(YAN, M.DERI);
    ic.yKutu(0, sh / 2, -0.03, 0.48, sh, 0.12, 0.05, sg, m(0, 0, 0));
    for (const s of [-1, 1]) ic.yKutu(0, 0, 0, 0.09, sh - 0.12, 0.17, 0.04, sg, m(s * 0.20, sh / 2 - 0.02, 0.03));
    ic.yKutu(0, 0, 0, 0.27, 0.22, 0.11, 0.05, sg, m(0, sh + 0.10, -0.03)); // tümleşik başlık
    ic.ayar(ORTA, M.KUMAS);
    ic.geo(new THREE.BoxGeometry(0.27, sh - 0.12, 0.012), m(0, sh / 2 - 0.02, 0.032));
    if (!az) {
      // orta panelde ince kareli desen + kırmızı dikiş çizgileri
      ic.ayar(DESEN, M.KUMAS);
      for (let q = 0; q < 5; q++) ic.geo(new THREE.BoxGeometry(0.262, 0.004, 0.003), m(0, 0.08 + q * 0.09, 0.0395));
      for (let q = -1; q <= 1; q++) ic.geo(new THREE.BoxGeometry(0.004, sh - 0.16, 0.003), m(q * 0.085, sh / 2 - 0.02, 0.0395));
      ic.ayar(DIKIS, M.DERI);
      for (const s of [-1, 1]) ic.geo(new THREE.BoxGeometry(0.003, sh - 0.12, 0.003), m(s * 0.142, sh / 2 - 0.02, 0.04));
      ic.geo(new THREE.BoxGeometry(0.003, 0.003, 0.40), new THREE.Matrix4().makeTranslation(cx + 0.158, yO + 0.137, zS + 0.25));
      ic.geo(new THREE.BoxGeometry(0.003, 0.003, 0.40), new THREE.Matrix4().makeTranslation(cx - 0.158, yO + 0.137, zS + 0.25));
      // başlıkta omuz kemeri boşluğu (koyu) ve kırmızı şerit
      ic.ayar(VURGU, M.DERI);
      ic.geo(new THREE.BoxGeometry(0.18, 0.006, 0.004), m(0, sh + 0.04, 0.026));
      // koltuk rayları
      ic.ayar('#1a1b1d', M.PLASTIK);
      for (const s of [-1, 1]) ic.kutu(cx + s * 0.18 - 0.015, cx + s * 0.18 + 0.015, yT, yO + 0.02, zS - 0.05, zS + 0.50);
    }
  };
  for (const cx of [ex, -ex]) koltuk(cx);

  // ============================ TAVAN: dikiz aynası, güneşlikler, konsol ============================
  if (cfg.yTavan) {
    const yTv = cfg.yTavan, zU = cfg.zOnCamUst;
    // ayna gövdesi (sensör yuvası) + çerçevesiz ayna, sürücüye dönük (cfg.aynaYok: araç kendi aynasını kurar)
    if (!cfg.aynaYok) {
      ic.ayar('#111214', M.PLASTIK);
      ic.yKutu(0, yTv - 0.03, zU - 0.035, 0.085, 0.055, 0.06, 0.015, az ? 1 : 2);
      ic.boru([0, yTv - 0.05, zU - 0.045], [0, yTv - 0.09, zU - 0.055], 0.007, 6);
      const am = new THREE.Matrix4().makeRotationY(-0.16).setPosition(0, yTv - 0.115, zU - 0.06);
      ic.ayar('#0d0e10', M.PARLAK_SIYAH);
      ic.yKutu(0, 0, 0, 0.255, 0.072, 0.022, 0.02, az ? 1 : 2, am);
      ic.ayar('#8fa1b2', M.KROM);
      ic.yKutu(0, 0, -0.0105, 0.245, 0.062, 0.003, 0.018, 1, am);
    }
    // güneşlikler (koyu tavan döşemesi rengi)
    ic.ayar(tema.tavan ?? '#2c2d30', M.KUMAS);
    for (const s of [1, -1]) {
      const x = s * 0.33;
      const vm = new THREE.Matrix4().makeRotationX(0.08).setPosition(x, yTv - 0.022, zU - 0.12);
      ic.yKutu(0, 0, 0, 0.38, 0.016, 0.17, 0.007, az ? 1 : 2, vm);
    }
    // tavan konsolu (iki okuma lambası + acil çağrı düğmesi)
    ic.ayar('#18191b', M.PLASTIK);
    ic.yKutu(0, yTv - 0.018, zU - 0.19, 0.20, 0.028, 0.12, 0.01, 1);
    if (!az) {
      ic.ayar('#ece6d6', M.LENS, K.IC);
      for (const s of [1, -1]) ic.yKutu(s * 0.055, yTv - 0.033, zU - 0.19, 0.05, 0.004, 0.05, 0.002, 1);
      ic.ayar('#c01a1e', M.PLASTIK); ic.yKutu(0, yTv - 0.033, zU - 0.17, 0.022, 0.004, 0.016, 0.002, 1);
    }
  }

  // ============================ ARAYÜZ ============================
  const ibreler = {
    hiz(kmh) { if (ekr) { ekr.deger('kmh', Number(kmh) || 0); ekr.guncelle(); } },
    devir(rpm) { ekr?.deger('rpm', Number(rpm) || 0); },
    vites(v) {
      if (!ekr) return;
      const yazi = v === 'R' ? 'R' : v === 'N' ? 'N' : typeof v === 'number' ? `D${v}` : String(v ?? 'P');
      ekr.deger('vites', yazi);
    },
  };
  return {
    ibreler,
    icGorunum(acik) {
      if (ekranMesh) ekranMesh.visible = !!acik;
      if (acik) ekr?.guncelle(true);
    },
    // arac-ic.js simidinin geometrisini spor direksiyonla değiştir (eller, dönme ve kollar aynı kalır)
    direksiyonuGiydir(simit) {
      if (!simit?.geometry) return;
      // fotoğraf dokulu simit (arac-ic.js fotoIcMalzemesi): deri, delikli kavrama bölgeleri, dikiş ve saten metal köşe başına
      // aMalz ister; o malzeme yoksa eski yığın
      const g = simit.userData.fotoMalz && simit.material === simit.userData.fotoMalz
        ? gercekciDireksiyonGeometrisi(R, mobil ? 1 : 2, { ...tema, duzTaban: tema.duzTaban !== false })
        : direksiyonYigini(R, mobil ? 1 : 2, tema).geometri();
      simit.geometry.dispose();
      simit.geometry = g;
      // düz taban: ellerin tuttuğu kenar (glb-surucu.js), simit ekseninde açıya göre yarıçap (direksiyonYigini ile aynı eğri)
      if (tema.duzTaban !== false) simit.userData.yaricap = (a) => Math.hypot(R * Math.cos(a), smax(R * Math.sin(a), -R * 0.84, 0.012));
    },
    ekranMesh,
    olcu: { zL, yD, sz, sy },
    ekranYer: { g: { c: gC, t: gTab, w: gW, h: gH }, o: { c: oC, t: oTab, w: oW, h: oH } }, // ekranların yeri (araç ek cam/ışık kurabilsin)
  };
}
