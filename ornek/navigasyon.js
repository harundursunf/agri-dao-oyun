// Yol tarifi (navigasyon): hedefe ortak yol ağıyla (ctx.yolAgi) rota; ekranda yön kartı ("Karabulak · 12,4 km · ↱ 300 m sonra sağa"),
// küçük haritada ve büyük haritada rota çizgisi, 3B dünyada yolun üstünde kayan ok şeridi (tek çizim). Rotadan 24 m'den fazla
// sapınca yeniden hesaplanır; hedefe varınca biter.
// Arayüz (ctx.nav):
//   hedefAyarla({ x, z, ad, rota?, varisYazi?, iptalde? })  rota(x, z): hedefin kendi güzergâhı · varisYazi: varınca yazılacak söz ('' = sessiz) · iptalde(): oyuncu ✕ ile bitirince
//   iptal(kullanici), aktif(), guncelle(dt), rotaNoktalari(), miniCiz(m, Y, S, zoom), haritaCiz(g, cevir), kartGizle(evet)
//   durum() → null ya da { hedef, kalan (m), nokta, ilerS, donus: { ok, ne, mesafe, yazi, aci, tip }, sapti, yolYok, yon, hedefYon }
//     yon: yolda gidilecek yön, hedefYon: hedefin kuş uçuşu yönü (araca göre rad; 0 ileri, + sağ). Saniyede 5 kez yenilenir, her karede çağrılabilir.
//     yolYok: hedefe yol bulunamadı, çizgi kuş uçuşu; kalan da öyle
//   sonVaris() → son 30 sn içinde varılan yer { ad, x, z, sure (varalı kaç sn) } ya da null; yeni hedef ve ✕ siler
// Dönüş uyarısı: yalnız başka yolun da çıktığı yerde (kavşak) yön değişiyorsa ya da viraj çok keskinse (donusleriBul); kıvrılan köy yolu susar.
import * as THREE from './lib/three.module.js';
import { temaRenk } from './tema-renk.js';

const KM = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`);
const PI2 = Math.PI * 2, aciFark = (a) => a - PI2 * Math.round(a / PI2);

function okDokusu() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  g.globalAlpha = 0.3; g.fillStyle = temaRenk('--rota', '#32c5ff'); g.fillRect(6, 0, 52, 64); g.globalAlpha = 1; // şerit zemini
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(14, 44); g.lineTo(32, 24); g.lineTo(50, 44); g.stroke(); // ileri ok (v yönünde)
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---- rota hesabı: saf işlevler (araclar/harita-il-dene.mjs nav bunları gerçek yol verisinde dener) ----
export function kumHesapla(n) { const k = new Float64Array(n.length); for (let i = 1; i < n.length; i++) k[i] = k[i - 1] + Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); return k; }
function noktaBul(n, kum, s, bas = 0) { // rota üstünde s uzaklığındaki nokta ve yön
  s = Math.max(0, Math.min(kum[kum.length - 1], s));
  let i = Math.max(0, Math.min(n.length - 2, bas));
  while (i < n.length - 2 && kum[i + 1] < s) i++;
  while (i > 0 && kum[i] > s) i--;
  const L = kum[i + 1] - kum[i] || 1, t = (s - kum[i]) / L;
  return [n[i][0] + (n[i + 1][0] - n[i][0]) * t, n[i][1] + (n[i + 1][1] - n[i][1]) * t, (n[i + 1][0] - n[i][0]) / L, (n[i + 1][1] - n[i][1]) / L];
}
// Rota en yakın düğümden başlayıp biter; düğüm arkada (ya da hedefin ötesinde) kalınca "geri dön" çıkıyordu: uç, yolun üstündeki izdüşüme çekilir.
export function ucDuzelt(n) {
  if (n.length < 3) return n;
  const cek = (p, a, b, sinir) => { const ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1, t = ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / L2; if (t <= 0 || t > 1) return null; const x = a[0] + ex * t, z = a[1] + ez * t; return Math.hypot(x - p[0], z - p[1]) < sinir ? [x, z] : null; };
  const b = cek(n[0], n[1], n[2], 30); if (b) n[1] = b;
  const k = n.length - 1; if (k >= 2) { const q = cek(n[k], n[k - 1], n[k - 2], 60); if (q) n[k - 1] = q; }
  return n;
}
// rotanın ilk ~40 m'si aracın arkasına mı gidiyor
export const arkayaMi = (n, k) => { const [x, z] = noktaBul(n, kumHesapla(n.length > 40 ? n.slice(0, 40) : n), 40), dx = x - k.x, dz = z - k.z; return (dx * Math.sin(k.yon) + dz * Math.cos(k.yon)) / (Math.hypot(dx, dz) || 1) < -0.5; };
// Duran uzun araç (perondaki otobüs) yerinde dönemez: rota P arkaya gidiyorsa öndeki sokaklardan dolanıp P'ye bağlanan en kısa yol (en çok 500 m uzar); yoksa null.
const DOLAN = [[0, 25], [60, 25], [-60, 25], [0, 80], [60, 80], [-60, 80], [120, 80], [-120, 80]]; // aday sokaklar: aracın sağı, önü (m)
export function ondenDolan(ag, k, P) {
  const sn = Math.sin(k.yon), cs = Math.cos(k.yon), kumP = kumHesapla(P), boy = (n) => kumHesapla(n)[n.length - 1], gorulen = []; let en = null;
  const uzak = (n) => { for (let i = 1; i < n.length; i++) { const [ax, az] = n[i - 1], ex = n[i][0] - ax, ez = n[i][1] - az, t = Math.min(1, Math.max(0, ((k.x - ax) * ex + (k.z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * t - k.x, az + ez * t - k.z) < 25) return false; } return true; }; // peronun önünden geri geçmesin
  const donusOlur = (n) => { let a = null; for (let i = 1; i < n.length; i++) { const x = n[i][0] - n[i - 1][0], z = n[i][1] - n[i - 1][1], L = Math.hypot(x, z); if (L < 1) continue; if (a && (a[0] * x + a[1] * z) / L < -0.7) return false; a = [x / L, z / L]; } return true; }; // 135 dereceden keskin dönüş yok
  for (const [sag, on] of DOLAN) { if (en?.fazla < 320) break; // kısa bir dolanma yeter: her arama telefonda birkaç ms
    const hx = k.x - cs * sag + sn * on, hz = k.z + sn * sag + cs * on, r = ag.rota(k.x, k.z, hx, hz); if (!r || r.kapali) continue;
    const g = r.noktalar, V = g[g.length - 2]; g[g.length - 1] = V; ucDuzelt(g).pop(); if (Math.hypot(V[0] - hx, V[1] - hz) > 45 || gorulen.some((q) => Math.hypot(q[0] - V[0], q[1] - V[1]) < 8)) continue; gorulen.push(V);
    const [wx, wz] = noktaBul(g, kumHesapla(g), 40), dx = wx - k.x, dz = wz - k.z, gb = boy(g); if ((dx * sn + dz * cs) / (Math.hypot(dx, dz) || 1) < 0.3) continue;
    for (const uz of [120, 300]) { // P'ye bağlandığı yer. V de J de ağın düğümüdür: ara nokta verilirse arama başka sokağa atlayıp binanın içinden geçirebilir
      const ji = kumP.findIndex((q) => q >= uz), J = P[ji], j = kumP[ji]; if (ji < 2 || ji > P.length - 3 || en?.fazla < 320) continue; const o = ag.rota(V[0], V[1], J[0], J[1]); if (!o || o.kapali) continue;
      const n = o.noktalar.slice(1, -1), fazla = gb + boy(n) - j; if (fazla > 500 || (en && fazla >= en.fazla) || !uzak(n)) continue;
      const T = [...g, ...n.slice(1), ...P.slice(ji + 1)]; if (donusOlur(T.slice(0, g.length + n.length + 2))) en = { fazla, T };
    }
  }
  return en?.T ?? null;
}
const anahtar = (x, z) => (Math.round(x * 2) + 262144) * 524288 + (Math.round(z * 2) + 262144); // yol-agi.js düğüm anahtarı ile aynı
const ONEM = { ana: 5, ara: 4, sokak: 3, tas: 3, servis: 2, toprak: 1 }, onemi = (y) => (y.yuzey === 'toprak' ? 1 : y.yuzey === 'stabilize' ? Math.min(2, ONEM[y.tur] ?? 2) : ONEM[y.tur] ?? 3);
// Rotanın her köşesinden çıkan yollar: köşe sırası → [{ x, z (birim yön), onem }]. Ağın kendisi dışarı açık değil; çizilen yolların ortak köşeleri aynı bilgiyi verir.
const kutular = new WeakMap(); // yol → [x0, z0, x1, z1]
export function yolKutu(y) { let k = kutular.get(y); if (!k) { k = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, z] of y.n) { if (x < k[0]) k[0] = x; if (z < k[1]) k[1] = z; if (x > k[2]) k[2] = x; if (z > k[3]) k[3] = z; } kutular.set(y, k); } return k; }
export function kollariBul(yollar, n) {
  const K = new Map(); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of n) { K.set(anahtar(x, z), null); x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  for (const y of yollar) {
    const k = yolKutu(y); if (k[2] < x0 - 1 || k[0] > x1 + 1 || k[3] < z0 - 1 || k[1] > z1 + 1) continue;
    const p = y.n;
    for (let i = 0; i < p.length; i++) {
      const a = anahtar(p[i][0], p[i][1]); let L = K.get(a); if (L === undefined) continue; if (!L) K.set(a, (L = []));
      for (const d of [-1, 1]) { // iki yana ~10 m ilerideki yön (ilk köşe çok yakın olabilir)
        let j = i + d; if (j < 0 || j >= p.length) continue;
        while (j + d >= 0 && j + d < p.length && Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) < 8) j += d;
        const ex = p[j][0] - p[i][0], ez = p[j][1] - p[i][1], l = Math.hypot(ex, ez); if (l < 0.6) continue;
        const o = onemi(y), v = L.find((q) => (q.x * ex + q.z * ez) / l > 0.98); if (v) v.onem = Math.max(v.onem, o); else L.push({ x: ex / l, z: ez / l, onem: o }); // üst üste iki kayıt tek kol
      }
    }
  }
  return n.map(([x, z]) => K.get(anahtar(x, z)) ?? null);
}
const YAYAN = new Set(['yaya', 'binek', 'kayak', 'av']); // yolun kenarında durması gerekmeyen kipler
const SAPMA = 24; // m: rotadan bu kadar uzaklaşan araç rotadan çıkmış sayılır
const YAKLAS = 12, KAVSAK_ACI = 0.96, HAFIF_ACI = 0.35, VIRAJ_ACI = 1.2;
// Rotadaki söylenecek dönüşler: [{ s, aci (+ sağ), tip: 'kavsak' | 'viraj', sonra? (hemen ardından gelen ikinci dönüşün açısı) }], s sırasında
export function donusleriBul(n, kum, kollar) {
  const son = kum[kum.length - 1], L = [];
  for (let i = 1; i < n.length - 1; i++) {
    const s = kum[i], K = kollar[i]; if (!K || K.length < 2 || s < 6 || s > son - 8) continue;
    const a = noktaBul(n, kum, s - YAKLAS, i), c = noktaBul(n, kum, s + YAKLAS, i), b = n[i];
    const gx = b[0] - a[0], gz = b[1] - a[1], cx = c[0] - b[0], cz = c[1] - b[1], gl = Math.hypot(gx, gz) || 1, cl = Math.hypot(cx, cz) || 1;
    const don = (x, z) => Math.atan2(gx * z - gz * x, gx * x + gz * z), aci = don(cx, cz), m = Math.abs(aci); if (m < HAFIF_ACI) continue;
    let enDuz = Infinity, baska = 0, gelen = 0, giden = 0; // öbür kollar: ne kadar düz, ne kadar önemli
    for (const q of K) {
      if ((-q.x * gx - q.z * gz) / gl > 0.88) { gelen = Math.max(gelen, q.onem); continue; }
      if ((q.x * cx + q.z * cz) / cl > 0.92) { giden = Math.max(giden, q.onem); continue; }
      enDuz = Math.min(enDuz, Math.abs(don(q.x, q.z))); baska = Math.max(baska, q.onem);
    }
    if (!baska && !(K.length > 2 && m > KAVSAK_ACI)) continue; // kavşak değil, yolun kendi kıvrımı
    if (gelen && gelen === giden && baska < gelen && m < 1.3 && enDuz > m - 0.15) continue; // ana yol kıvrılıyor, yanından küçük yol ayrılıyor
    if (m < KAVSAK_ACI && enDuz > m + 0.3) continue; // en düz kol bizimki
    L.push({ s, aci, tip: 'kavsak' });
  }
  // çok keskin viraj (dağ yolu dirseği): kavşak olmasa da söylenir
  for (let s = 16, i = 0; s < son - 16; s += 6) {
    while (i < n.length - 2 && kum[i + 1] < s) i++;
    const olc = (q) => { const a = noktaBul(n, kum, q - 14, i), b = noktaBul(n, kum, q, i), c = noktaBul(n, kum, q + 14, i), ax = b[0] - a[0], az = b[1] - a[1], bx = c[0] - b[0], bz = c[1] - b[1]; return Math.atan2(ax * bz - az * bx, ax * bx + az * bz); };
    let aci = olc(s); if (Math.abs(aci) < VIRAJ_ACI) continue;
    let en = s; for (let q = s + 3; q < s + 24; q += 3) { const v = olc(q); if (Math.abs(v) > Math.abs(aci)) { aci = v; en = q; } }
    if (!L.some((d) => Math.abs(d.s - en) < 40)) L.push({ s: en, aci, tip: 'viraj' });
    s = en + 30;
  }
  L.sort((a, b) => a.s - b.s);
  // birbirine çok yakın iki dönüş tek harekettir: refüjlü yolda karşıya geçiş, kaydırılmış kavşak. Toplam yön değişimi azsa hiç söylenmez.
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1]; if (b.s - a.s > 24 || a.tip === 'viraj' || b.tip === 'viraj') continue;
    const g = noktaBul(n, kum, a.s - YAKLAS), h = noktaBul(n, kum, a.s), u = noktaBul(n, kum, b.s), v = noktaBul(n, kum, b.s + YAKLAS);
    const t = aciFark(Math.atan2(v[1] - u[1], v[0] - u[0]) - Math.atan2(h[1] - g[1], h[0] - g[0]));
    if (Math.abs(t) < 0.4) { // ikisi de keskinse gerçek bir "sola, hemen sağa"dır; değilse düz geçiliyor
      if (Math.abs(a.aci) > KAVSAK_ACI && Math.abs(b.aci) > KAVSAK_ACI) { a.sonra = b.aci; L.splice(i + 1, 1); } else { L.splice(i, 2); i -= 1; }
    } else { L.splice(i, 2, { s: a.s, aci: Math.abs(t) > 2.6 ? Math.sign(a.aci) * Math.abs(t) : t, tip: 'kavsak' }); i -= 1; }
  }
  return L;
}
function donusYaz(d, mesafe) { // araç içi ekran ve kart aynı sözü kullanır
  if (!d) return { ok: '↑', yazi: 'Yolu izle', aci: 0, tip: 'duz' };
  const a = Math.abs(d.aci), sag = d.aci > 0;
  const ok = a > 2.4 ? '↶' : a > 0.8 ? (sag ? '↱' : '↰') : (sag ? '↗' : '↖');
  let ne = d.tip === 'viraj' ? `keskin ${sag ? 'sağ' : 'sol'} viraj` : a > 2.4 ? 'geri dön' : a > 0.8 ? (sag ? 'sağa dön' : 'sola dön') : (sag ? 'hafif sağa' : 'hafif sola');
  if (d.sonra) ne += d.sonra > 0 ? ', hemen sağa' : ', hemen sola';
  return { ok, ne, mesafe, yazi: mesafe < 30 ? (d.tip === 'viraj' ? ne[0].toLocaleUpperCase('tr') + ne.slice(1) : `Şimdi ${ne}`) : `${KM(mesafe)} sonra ${ne}`, aci: d.aci, tip: d.tip };
}

export function navigasyonKur(ctx, { bildir = () => {} } = {}) {
  const { sahne, zemin } = ctx;
  let hedef = null, rota = null, kum = null, donusler = null, ilerS = 0, ilerI = 0, sapmaSure = 0, sapti = false, tersSure = 0, sonHesap = -1e9, bekleme = 1.5, donusBekle = false, zaman = 0, adimSure = 0, kartKapali = false, sonDurum = null, yolYok = false, disari = 0, sonuDendi = false, varis = null, varisT = 0; // disari: yolun bittiği yerden hedefe (m)
  const hesapYer = { x: Infinity, z: Infinity }; let hesapYaya = false, hesapSurum;
  // --- yön kartı (sürüş ekranı kendi kartını gösterince kartGizle ile kapanır) ---
  const kart = document.createElement('div');
  kart.id = 'navKart';
  kart.innerHTML = '<span id="navOk">↑</span><span id="navYazi"><b id="navAd"></b><span id="navYon"></span></span><button id="navIptal" type="button" title="Yol tarifini bitir" aria-label="Yol tarifini bitir">✕</button>';
  document.body.appendChild(kart);
  const stil = document.createElement('style');
  stil.textContent = `
  #navKart{position:fixed;left:50%;top:58px;transform:translateX(-50%);display:none;z-index:8;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:5px 6px 5px 12px;background:var(--cam);color:var(--fg);border-left:3px solid var(--rota);border-radius:var(--kose);font:600 13px var(--yazi);text-shadow:var(--golge)}
  #navKart.acik{display:flex}
  #navOk{min-width:26px;font-size:26px;line-height:1;text-align:center} #navYazi{display:flex;flex-direction:column;min-width:0} #navAd{color:var(--rota);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #navIptal{min-width:34px;min-height:34px;margin-left:4px;background:transparent;color:var(--mut);border:1px solid var(--cizgi);border-radius:var(--kose);font:600 13px var(--yazi);cursor:pointer}
  html.foto-mod #navKart{display:none!important}
  html.dok-acik #navKart{top:calc(52px + env(safe-area-inset-top,0px))} html.dok-acik #navIptal{min-width:var(--dokun);min-height:var(--dokun)}`;
  document.head.appendChild(stil);
  const $ = (id) => kart.querySelector('#' + id), kAd = $('navAd'), kYon = $('navYon'), kOk = $('navOk');
  $('navIptal').addEventListener('click', () => iptal(true));
  const yaz = (el, y) => { if (el._son !== y) el.textContent = el._son = y; }; // DOM'a yalnız değişince
  const kartGoster = () => kart.classList.toggle('acik', !!hedef && !kartKapali);

  // --- 3B ok şeridi: önümüzdeki ~260 m, yolun üstünde, kayan oklar (tek çizim) ---
  const N = 90, ADIM = 3, YARI = 1.15;
  const P = new Float32Array(N * 2 * 3), U = new Float32Array(N * 2 * 2), I = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; I.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(U, 2).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(I); geo.setDrawRange(0, 0);
  const doku = okDokusu();
  const serit = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: doku, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10 }));
  Object.assign(serit, { name: 'nav_serit', frustumCulled: false, renderOrder: 5, visible: false });
  sahne.add(serit);

  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const konum = () => ctx.kip.konum();

  function rotaKur(r) {
    rota = r; ilerS = 0; ilerI = 0; sapmaSure = 0; sapti = false; tersSure = 0; donusler = null; donusBekle = true;
    kum = kumHesapla(r.noktalar);
    disari = r.disari ?? 0;
  }
  // Hedefin yola en yakın noktası rotaya girer (son düğüm hedefin gerisinde kalabilir); döner: oradan hedefe kaç metre yol dışı
  function sonuBagla(n) {
    const t = n[n.length - 1], u = n[n.length - 2], d = Math.hypot(u[0] - t[0], u[1] - t[1]), y = ctx.yolAgi.enYakinYol?.(t[0], t[1], 150);
    if (y && y.d < d - 3) { n.splice(n.length - 1, 0, [y.x, y.z]); return y.d; }
    return d;
  }
  function rotaBul(k) {
    if (hedef.rota) { const r = hedef.rota(k.x, k.z); if (r) return r; }
    const A = ctx.yolAgi, r = A?.rota(k.x, k.z, hedef.x, hedef.z); if (!r) return null;
    ucDuzelt(r.noktalar); const dis = r.disari = sonuBagla(r.noktalar);
    // giderken rota geriye çıkıyorsa: önden dolaşan yol çok uzamıyorsa o seçilir (her sapmada "geri dön" demesin)
    if ((k.hiz ?? 0) > 3 && arkayaMi(r.noktalar, k)) {
      const y = A.enYakinYol(k.x + Math.sin(k.yon) * 45, k.z + Math.cos(k.yon) * 45, 60), o = y && y.d < 25 ? A.rota(y.x, y.z, hedef.x, hedef.z) : null;
      if (o && o.uzunluk + 45 < r.uzunluk + 500) { const n = [[k.x, k.z], ...ucDuzelt(o.noktalar)]; sonuBagla(n); if (!arkayaMi(n, k)) return { noktalar: n, uzunluk: o.uzunluk + 45, disari: dis }; }
    }
    return r;
  }
  function hesapla() {
    if (!hedef) return false;
    const k = konum(); sonHesap = zaman; hesapYer.x = k.x; hesapYer.z = k.z; hesapYaya = YAYAN.has(ctx.kip.aktifAd); hesapSurum = ctx.yolAgi?.surum;
    const r = rotaBul(k); yolYok = !r;
    rotaKur(r ?? { noktalar: [[k.x, k.z], [hedef.x, hedef.z]], uzunluk: Math.hypot(hedef.x - k.x, hedef.z - k.z) }); // yol yoksa kuş uçuşu
    if (!r) bekleme = 15; // hedefin yolu ağdan kopuk: sonuçsuz arama bütün ağı gezer, sık yinelenmez
    return !!r;
  }
  const noktaS = (s) => noktaBul(rota.noktalar, kum, s, ilerI);
  // oyuncunun rota üstündeki yeri: son bilinen yerin çevresinde; uzaktaysa bütün rotada (kestirmeden rotaya geri girince yeniden hesap gerekmez)
  function yakinParca(x, z, i0, i1, en) {
    const n = rota.noktalar;
    for (let i = i0; i <= i1; i++) {
      const ax = n[i][0], az = n[i][1], ex = n[i + 1][0] - ax, ez = n[i + 1][1] - az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2));
      const d = Math.hypot(ax + ex * t - x, az + ez * t - z);
      if (d < en.d) { en.d = d; en.i = i; en.s = kum[i] + Math.sqrt(L2) * t; }
    }
    return en;
  }
  function ilerlemeBul(x, z) {
    const son = rota.noktalar.length - 2;
    const en = yakinParca(x, z, Math.max(0, ilerI - 3), Math.min(son, ilerI + 60), { d: Infinity, i: ilerI, s: ilerS });
    if (en.d > SAPMA) { const h = yakinParca(x, z, ilerI, son, { d: 12, i: -1, s: 0 }); if (h.i >= 0) { ilerI = h.i; ilerS = h.s; return h.d; } }
    ilerI = en.i; ilerS = Math.max(ilerS - 5, en.s);
    return en.d;
  }
  function siradakiDonus() { // kavşağın içindeyken (8 m) söz değişmez
    if (donusBekle) { donusBekle = false; return null; } // dönüşler bir sonraki adımda (0,2 sn): rota hesabıyla aynı kareye binmesin
    donusler ??= donusleriBul(rota.noktalar, kum, kollariBul(ctx.yolAgi?.yollar ?? [], rota.noktalar));
    for (const d of donusler) if (d.s > ilerS - 8) return d.s - ilerS < 2000 ? d : null;
    return null;
  }
  function durumTazele(k) {
    if (!hedef || !rota) { sonDurum = null; return; }
    const sn = Math.sin(k.yon ?? 0), cs = Math.cos(k.yon ?? 0), aci = (x, z) => { const dx = x - k.x, dz = z - k.z; return Math.atan2(dz * sn - dx * cs, dx * sn + dz * cs); };
    const [ix, iz] = noktaS(ilerS + 35), yon = aci(ix, iz), d = siradakiDonus();
    tersSure = Math.abs(yon) > 2.3 ? tersSure + 0.2 : 0;
    const bitti = disari > 60 && ilerS > kum[kum.length - 1] - disari - 12; // yol burada bitiyor, gerisi arazi
    const donus = yolYok ? { ok: '↑', yazi: 'Yol yok, oku izle', aci: 0, tip: 'duz' } : bitti ? { ok: '↑', yazi: `Yol bitti, hedef ${KM(Math.hypot(hedef.x - k.x, hedef.z - k.z))}`, aci: 0, tip: 'duz' } : tersSure > 1 && !sapti ? { ok: '↶', ne: 'geri dön', mesafe: 0, yazi: 'Geri dön', aci: yon, tip: 'geri' } : donusYaz(d, d ? Math.max(0, d.s - ilerS) : 0);
    sonDurum = { hedef: { ...hedef }, kalan: Math.max(0, kum[kum.length - 1] - ilerS), nokta: rota.noktalar.length, ilerS, donus, sapti: sapti && !yolYok, yolYok, yon, hedefYon: aci(hedef.x, hedef.z) };
  }

  function seritKur() {
    const son = kum[kum.length - 1];
    let m = 0;
    for (let i = 0; i < N; i++) {
      const s = ilerS + 4 + i * ADIM; if (s > son) break;
      const [x, z, tx, tz] = noktaS(s), nx = -tz, nz = tx;
      const xl = x + nx * YARI, zl = z + nz * YARI, xr = x - nx * YARI, zr = z - nz * YARI;
      P.set([xl, yuzey(xl, zl) + 0.14, zl, xr, yuzey(xr, zr) + 0.14, zr], i * 6);
      U.set([0, s / 4, 1, s / 4], i * 4);
      m = i + 1;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
    geo.setDrawRange(0, Math.max(0, (m - 1) * 6));
    serit.visible = m > 1;
  }

  function hedefAyarla(h) {
    hedef = { ...h, x: h.x, z: h.z, ad: h.ad ?? 'İşaretli yer', rota: h.rota ?? null }; bekleme = 1.5; sonuDendi = false; varis = null; // rota: hedefin kendi güzergâhı (Tendürek patikaları)
    const k = konum();
    if (ctx.yolAgi && !ctx.yolAgi.ilceVar && Math.hypot(h.x - k.x, h.z - k.z) > 500) ctx.yolAgi.ilceYukle().then(() => { if (hedef) { hesapla(); durumTazele(konum()); } });
    hesapla(); durumTazele(k);
    kartYaz(); kartGoster(); adimSure = 0;
    return rota;
  }
  function iptal(kullanici = false) {
    const eski = hedef;
    hedef = null; rota = null; varis = null; kum = null; donusler = null; sonDurum = null; kartGoster(); serit.visible = false;
    if (kullanici) { bildir('Yol tarifi bitti'); eski?.iptalde?.(); }
  }
  function kartYaz() { if (kartKapali || !sonDurum) return; yaz(kAd, `${hedef.ad} · ${KM(sonDurum.kalan)}`); yaz(kYon, sonDurum.sapti ? 'Rotadan çıktın' : sonDurum.donus.yazi); yaz(kOk, sonDurum.donus.ok); }
  return {
    hedefAyarla, iptal,
    aktif: () => !!hedef,
    durum: () => sonDurum, // araç içi ekran (arac-ekran.js), sürüş ekranı (surus-ekran.js)
    rotaNoktalari: () => (rota ? rota.noktalar : null),
    sonVaris() { if (!varis) return null; varis.sure = zaman - varisT; return varis.sure < 30 ? varis : (varis = null); },
    kartGizle(evet = true) { kartKapali = !!evet; kartYaz(); kartGoster(); },
    guncelle(dt) {
      zaman += dt;
      if (!hedef || !rota) return;
      doku.offset.y -= dt * 1.2; // oklar ileri kayar
      adimSure -= dt; if (adimSure > 0) return;
      adimSure = 0.2;
      const k = konum();
      const sapma = ilerlemeBul(k.x, k.z);
      // Varış: hedefin yanında (22 m) ya da, araçta, yolun hedefe en yakın yerinde (hedef yoldan en çok 60 m içeride).
      // Hedef daha içerideyse "vardın" denmez: yolun bittiği ve hedefe kalan söylenir, tarif sürer.
      const uzak = Math.hypot(hedef.x - k.x, hedef.z - k.z), kalan = kum[kum.length - 1] - ilerS, yolda = sapma < SAPMA, yolSonu = yolda && !yolYok && kalan < disari + 12;
      if (uzak < 22 || (yolda && kalan < 12) || (yolSonu && disari <= 60 && !YAYAN.has(ctx.kip.aktifAd))) {
        const h = hedef, y = h.varisYazi ?? `${h.ad}: vardın`; iptal(); varis = { ad: h.ad, x: h.x, z: h.z, sure: 0 }; varisT = zaman; if (y) bildir(y); return;
      }
      if (yolSonu && disari > 60 && !sonuDendi) { sonuDendi = true; bildir(`En yakın yol burası, hedef ${KM(uzak)}${uzak < 400 && !YAYAN.has(ctx.kip.aktifAd) ? ': inip yürü' : ''}`); }
      // Rotadan sapma: 24 m'den uzak 0,4 sn (50 m'den uzakta hemen) kalırsa yeniden hesap. Arka arkaya saparsa aralık açılır (yolda en çok 3 sn,
      // tarlada 12 sn) ve araç yer değiştirmeden yinelenmez: tarlada dolaşırken ya da dururken rota titremesin, telefon takılmasın.
      sapmaSure = sapma > SAPMA ? sapmaSure + 0.2 : 0; sapti = sapmaSure > 0.3;
      const gecen = zaman - sonHesap;
      if (gecen > 1 && (hesapYaya !== YAYAN.has(ctx.kip.aktifAd) || hesapSurum !== ctx.yolAgi?.surum)) hesapla(); // inip binince (araba çarşıya giremez, yürüyen girer) ve ağ genişleyince yol yenilenir
      if (sapmaSure > (sapma > 50 ? 0.1 : 0.3) && gecen > Math.min(bekleme, 3) && Math.hypot(k.x - hesapYer.x, k.z - hesapYer.z) > 25 && (gecen > bekleme || (!yolYok && ctx.yolAgi?.enYakinYol?.(k.x, k.z, 60)?.d < 12))) {
        bekleme = gecen < 14 ? Math.min(12, bekleme * 2) : 1.5; hesapla(); // hesapla, yol bulamazsa aralığı kendisi uzatır
      }
      durumTazele(k); kartYaz();
      seritKur();
    },
    // mini harita (çağıran dönüşümü kurmuştur: dünya → (v - Y.x0) * S). Y.menzil (m): rotanın bu kadarı çizilir (uzun rotanın görünmeyen ucu boşa çizilmesin)
    miniCiz(m, Y, S, zoom) {
      if (!rota) return;
      const n = rota.noktalar, i0 = Math.max(0, ilerI), son = ilerS + (Y.menzil ?? Infinity), [px, pz] = noktaS(ilerS);
      m.lineCap = 'round'; m.lineJoin = 'round';
      m.beginPath(); m.moveTo((px - Y.x0) * S, (pz - Y.z0) * S);
      for (let i = i0 + 1; i < n.length; i++) { m.lineTo((n[i][0] - Y.x0) * S, (n[i][1] - Y.z0) * S); if (kum[i] > son) break; }
      m.strokeStyle = temaRenk('--rotaKenar', 'rgba(8,30,44,0.85)'); m.lineWidth = 6.8 / zoom; m.stroke();
      m.strokeStyle = temaRenk('--rota', '#32c5ff'); m.lineWidth = 4 / zoom; m.stroke();
      hedefNokta(m, (hedef.x - Y.x0) * S, (hedef.z - Y.z0) * S, 5 / zoom, 2 / zoom);
    },
    // büyük harita: cevir(x, z) → [px, py]
    haritaCiz(g, cevir) {
      if (!rota) return;
      const n = rota.noktalar, i0 = Math.max(0, ilerI);
      g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
      for (let i = i0; i < n.length; i++) { const [px, py] = i === i0 ? cevir(...noktaS(ilerS)) : cevir(n[i][0], n[i][1]); if (i === i0) g.moveTo(px, py); else g.lineTo(px, py); }
      g.strokeStyle = temaRenk('--rotaKenar', 'rgba(8,30,44,0.8)'); g.lineWidth = 7.5; g.stroke();
      g.strokeStyle = temaRenk('--rota', '#32c5ff'); g.lineWidth = 4.5; g.stroke();
      hedefNokta(g, ...cevir(hedef.x, hedef.z), 7, 2.5);
    },
  };
}
function hedefNokta(g, x, y, r, w) { g.fillStyle = temaRenk('--hedef', '#ff5a3c'); g.strokeStyle = '#fff'; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill(); g.stroke(); }
