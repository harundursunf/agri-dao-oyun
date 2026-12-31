// Refüjlü caddeler (veri/mahalle/*.json "caddeler"; mahalle.js caddeleriKur → sehir.caddeler): Ağrı Caddesi'nin orta refüjü.
// Kaynak: kullanıcının üç sürüş videosu ve uydu görüntüsü (yalnız bakıldı, kare oyunda kullanılmadı): bordürlü 2,4 m refüj, boydan boya
// ~1 m çit (kışın kahverengi dal, yazın yeşil), 5–6 m'de bir genç ağaç, ~28 m'de bir ~9 m boyunda çift kollu aydınlatma direği,
// direklerin yarısında lale biçimli ışık süsü, refüj başlarında beton blok + mavi "sağdan gidiniz" ve sarı-siyah levha.
// Bordür sokak.js'in kaldırım ağına, ağaçlar ortak ağaç listesine girer; toprak, çit, levha ve süs tek ağ ('refuj', tek çizim).
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { DOGU } from './ilce.js';

const YUK = 0.65; // yol kaplaması 0,5 (YOL_PAY.ana) + bordür 0,15
const BORDUR = 0.2, CIT_BOY = 0.95, CIT_UC = 3.4, DIREK_ARA = 28, AGAC_ARA = 5.6;
const rast = (i, t = 0) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };

// refüj parçaları: [{ c, P: [{ x, z, tx, tz, nx, nz, s }], boy }]; n = eksenin sağı. Uçlarda sık örnek (yuvarlak burun)
export function refujParcalari(sehir) {
  const out = [];
  for (const c of sehir?.caddeler ?? []) {
    let top = 0; const E = c.eksen;
    for (let i = 2; i < E.length; i += 2) top += Math.hypot(E[i] - E[i - 2], E[i + 1] - E[i - 1]);
    let bas = 0; const arali = [];
    for (const [a, b] of [...c.bosluk].sort((p, q) => p[0] - q[0])) { if (a - bas > 8) arali.push([bas, a]); bas = b; }
    if (top - bas > 8) arali.push([bas, top]);
    for (const [s0, s1] of arali) {
      const L = s1 - s0, d = [0, 0.3, 0.7, 1.3], ic = Math.max(1, Math.round((L - 2.6) / 3.5));
      for (let k = 1; k < ic; k++) d.push(1.3 + ((L - 2.6) * k) / ic);
      d.push(L - 1.3, L - 0.7, L - 0.3, L);
      out.push({ c, boy: L, bas: s0, P: d.map((s) => nokta(E, s0 + s, s)) });
    }
  }
  return out;
}
function nokta(E, hedef, s) {
  let t = 0;
  for (let i = 2; i < E.length; i += 2) {
    const dx = E[i] - E[i - 2], dz = E[i + 1] - E[i - 1], L = Math.hypot(dx, dz);
    if (t + L >= hedef || i === E.length - 2) { const u = hedef - t, tx = dx / L, tz = dz / L; return { x: E[i - 2] + tx * u, z: E[i - 1] + tz * u, tx, tz, nx: -tz, nz: tx, s }; }
    t += L;
  }
}
const ara = (R, s) => nokta(R.c.eksen, R.bas + s, s);
// Yuvarlak kesitli çit (Doğubayazıt). KESIT: orta çizgiden uzaklık (m), yükseklik payı, doku payı (0 dip, 1 üst). Yüzey ~0,9 m'de bir bölünür, her halka ayrı şişer.
const KESIT_CIT = [[0.80, 0, 0.0], [0.90, 0.42, 0.46], [0.78, 0.80, 0.90], [0.42, 0.97, 0.44], [0, 1.0, 0.90]];
const citSis = (s, k, y) => 1 + 0.07 * Math.sin(s * 1.31 + k * 2.1 + y) + 0.05 * Math.sin(s * 3.7 + k * 1.3 - y * 2);
// Yaprak kartının iki yüzü de verilen normalle aydınlanır (three arka yüzün normalini çevirir, kartların yarısı kararırdı)
function yapraklikIsik(m) {
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => { eski?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;'); };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + '|citYaprak1';
}
export const refujYakin = (liste, x, z, d) => liste.some((R) => R.P.some((p) => Math.abs(p.x - x) < d && Math.abs(p.z - z) < d));

// ---- doku: 1024 × 1024 (telefonda yarısı). Üst çeyrek çit (4 m, yana döner), ikinci çeyrek toprak, alt yarı levha, süs, beton
function atlas(kis, mobil) {
  const S = mobil && !DOGU ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(S / 1024, S / 1024); g.lineCap = 'round';
  let n = 1; const r = () => rast(n++, kis ? 3 : 5);
  // çit: altta sık, üstte seyrek; yanda kesintisiz (taşan dal öbür uçta yinelenir)
  const renk = kis ? ['#5a4836', '#6d5843', '#7d6850', '#4a3b2d', '#8a7459'] : ['#34412a', '#46552c', '#627235', '#778444', '#98a352'];
  const kez = (x, ciz) => { ciz(x); if (x < 60) ciz(x + 1024); if (x > 964) ciz(x - 1024); };
  g.fillStyle = kis ? 'rgba(74,60,46,0.92)' : '#35432a';
  g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, (kis ? 120 : 69) + 12 * Math.sin((x / 1024) * Math.PI * 14) + 9 * Math.sin((x / 1024) * Math.PI * 46)); g.lineTo(1024, 256); g.fill();
  for (let i = 0; i < (kis ? 1500 : 5200); i++) {
    const x = r() * 1024, y0 = kis ? 256 - r() * 90 : 250 - r() * 217, k = renk[Math.floor(r() * renk.length)];
    if (kis) { const b = 60 + r() * 130, e = (r() - 0.5) * 46; kez(x, (X) => { g.strokeStyle = k; g.lineWidth = 1.6 + r() * 2; g.beginPath(); g.moveTo(X, y0); g.quadraticCurveTo(X + e * 0.2, y0 - b * 0.6, X + e, Math.max(8, y0 - b)); g.stroke(); }); }
    else {
      // Birbirinin üzerine düşen küçük yaprak kümeleri. Üstte taze sürgün, altta gölgeli yaprak.
      const dal = Math.sin(x * Math.PI / 64 + y0 * 0.035) + Math.sin(x * Math.PI / 16 - y0 * 0.07);
      const b = 4 + r() * 6, a = r() * 3, ton = Math.floor(r() * 4.6 + dal * 0.66 + (120 - y0) * 0.012);
      const y = y0 + dal * 9;
      kez(x, (X) => { g.fillStyle = renk[Math.min(4, Math.max(0, ton))]; g.beginPath(); g.ellipse(X, y, b, b * 0.54, a, 0, 7); g.fill(); });
    }
  }
  // toprak: kuru ot ve taş
  g.fillStyle = kis ? '#6e6152' : '#7b6b52'; g.fillRect(0, 256, 1024, 256);
  for (let i = 0; i < 2600; i++) { const x = r() * 1024, y = 262 + r() * 244; g.fillStyle = r() < 0.5 ? 'rgba(50,42,34,0.22)' : kis ? 'rgba(168,154,132,0.25)' : r() < 0.5 ? 'rgba(104,124,62,0.4)' : 'rgba(170,150,116,0.3)'; g.fillRect(x, y, 2 + r() * 7, 2 + r() * 4); }
  const R = {}, yer = (ad, x, y, w, h, pay = 3) => { R[ad] = [(x + pay) / 1024, 1 - (y + h - pay) / 1024, (x + w - pay) / 1024, 1 - (y + pay) / 1024]; };
  // sağdan gidiniz: mavi daire, sağ alta beyaz ok
  g.save(); g.translate(128, 660); g.fillStyle = '#f2f4f5'; g.beginPath(); g.arc(0, 0, 122, 0, 7); g.fill(); g.fillStyle = '#1a55b0'; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fill();
  g.rotate(Math.PI / 4); g.fillStyle = '#f7f8fa'; g.fillRect(-78, -17, 90, 34); g.beginPath(); g.moveTo(84, 0); g.lineTo(6, -58); g.lineTo(6, 58); g.fill(); g.restore(); yer('ok', 0, 532, 256, 256, 2);
  // sarı-siyah eğik çizgi
  g.save(); g.beginPath(); g.rect(272, 532, 192, 256); g.clip(); g.fillStyle = '#f3c81c'; g.fillRect(272, 532, 192, 256); g.strokeStyle = '#17181a'; g.lineWidth = 38; for (let k = -3; k < 6; k++) { g.beginPath(); g.moveTo(250, 560 + k * 84 + 110); g.lineTo(490, 560 + k * 84 - 40); g.stroke(); } g.restore(); yer('serit', 272, 532, 192, 256);
  for (const [ad, x, k] of [['beton', 0, '#9b978e'], ['demir', 128, '#8b9196'], ['arka', 256, '#777c80']]) { g.fillStyle = k; g.fillRect(x, 820, 120, 120); for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,38,34,0.10)' : 'rgba(255,255,255,0.08)'; g.fillRect(x + r() * 112, 820 + r() * 112, 3 + r() * 6, 3 + r() * 5); } yer(ad, x, 820, 120, 120, 20); }
  { g.fillStyle = kis ? '#6b5d45' : '#6c7040'; g.fillRect(0, 942, 512, 82); const ot = kis ? ['#7d6c4c', '#594b36', '#8f7a55', '#6a6a42'] : ['#5d7236', '#7c8a48', '#8b8a55', '#4d5f30', '#86683f']; for (let i = 0; i < 1500; i++) { g.fillStyle = ot[Math.floor(r() * ot.length)]; g.fillRect(r() * 508, 943 + r() * 76, 1.5 + r() * 3, 2 + r() * 4); } yer('cim', 0, 942, 512, 82, 4); } // korkuluklu refüjün otu (yalnız refuj-korkuluk.js'in caddesi)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = mobil ? (DOGU ? 4 : 2) : 8;
  // çit: gerçek yaprak ve dal fotoğrafından şerit (araclar/cit-yaprak.py); gelene dek yukarıda çizilen durur
  if (DOGU) doku(kis ? 'cit_kis.webp' : 'cit_yaz.webp').then((f) => { if (!f) return; g.clearRect(0, 0, 1024, 256); g.drawImage(f.image, 0, 0, 1024, 256, 0, 0, 1024, 256); for (let i = 0; i < 4; i++) g.drawImage(f.image, i * 256, 256, 256, 256, 512 + (i % 2) * 256, 512 + (i >> 1) * 256, 256, 256); f.dispose(); t.needsUpdate = true; });
  return { t, R };
}

// ag: sokak.js'in kaldırım ağı (yonluDortgen); agacYer, direkYer, laleYer: örnek listeleri; malzemeYap(map): üslup malzemesi (alphaTest'li, iki yüzlü)
export function refujKur(liste, zemin, { ag, renkAg = ag, agacYer, direkYer, laleYer, bordurRenk, malzemeYap, mobil = false }) {
  if (!liste.length) return null;
  const P = [], N = [], U = [], I = [], tarayici = typeof document !== 'undefined';
  const A = tarayici ? { yaz: atlas(false, mobil), kis: atlas(true, mobil) } : null, bos = [0, 0, 1, 1], R = A?.yaz.R ?? { ok: bos, serit: bos, beton: bos, demir: bos, arka: bos, cim: bos };
  const yuz = (a, b, c, d, [u0, v0, u1, v1], n) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) N.push(...n); U.push(u0, v0, u1, v0, u1, v1, u0, v1);
    // yüzün sırası normaline uysun: ters yüzü köşe gölgesi geçişi (GTAO) görmez, arkasını simsiyah boyar
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], on = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] >= 0;
    I.push(...(on ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); };
  const kutu = (p, en, boy, y0, y1, uv) => { // p çevresinde, yola paralel; en: yana, boy: yol boyunca
    const q = (a, b, y) => [p.x + p.nx * a + p.tx * b, y, p.z + p.nz * a + p.tz * b], e = en / 2, l = boy / 2;
    yuz(q(e, l, y0), q(e, -l, y0), q(e, -l, y1), q(e, l, y1), uv, [p.nx, 0, p.nz]); yuz(q(-e, -l, y0), q(-e, l, y0), q(-e, l, y1), q(-e, -l, y1), uv, [-p.nx, 0, -p.nz]);
    yuz(q(-e, l, y0), q(e, l, y0), q(e, l, y1), q(-e, l, y1), uv, [p.tx, 0, p.tz]); yuz(q(e, -l, y0), q(-e, -l, y0), q(-e, -l, y1), q(e, -l, y1), uv, [-p.tx, 0, -p.tz]);
    yuz(q(-e, l, y1), q(e, l, y1), q(e, -l, y1), q(-e, -l, y1), uv, [0, 1, 0]);
  };
  let sayac = 0, agac = 0;
  for (const O of liste) {
    const h = O.c.refuj / 2, en = (s) => { const d = Math.min(s, O.boy - s); return d >= 1.3 ? h : h * (0.42 + 0.58 * Math.sqrt(1 - (1 - d / 1.3) ** 2)); };
    const yer = (p, d, y) => { const x = p.x + p.nx * d, z = p.z + p.nz * d; return [x, zemin.y(x, z) + y, z]; };
    const yuvarlakCit = (c0, c1, boy) => {
      const n = Math.max(1, Math.ceil((c1.s - c0.s) / (mobil ? 1.2 : 0.8))), v0 = 0.755, vB = 0.2; let onceki = null;
      const kose = (p, d, y, n3, u, v) => { P.push(...yer(p, d, y)); N.push(...n3); U.push(u, v); return P.length / 3 - 1; };
      for (let i = 0; i <= n; i++) {
        const p = i === 0 ? c0 : i === n ? c1 : ara(O, c0.s + ((c1.s - c0.s) * i) / n), H = boy(p.s), halka = [];
        for (const y of [-1, 1]) KESIT_CIT.forEach(([d, h, v], k) => {
          const w = d * (k < 4 ? citSis(p.s, k, y) : 1), yk = YUK - 0.05 + H * h * (k ? 0.98 + 0.05 * Math.sin(p.s * 2.3 + k * 1.7 + (k < 4 ? y : 0)) : 1), q = [0.99, 0.975, 0.82, 0.28, 0][k] * y, up = Math.sqrt(1 - q * q) + 0.12;
          halka.push(kose(p, w * y, yk, [p.nx * q, up, p.nz * q], p.s / 4 + (y > 0 ? 0.37 : 0) + k * 0.013, v0 + vB * v * 0.98));
        });
        if (onceki) for (const s of [0, 5]) for (let k = 0; k < 4; k++) { const a = onceki[s + k], b = halka[s + k], c = halka[s + k + 1], d = onceki[s + k + 1]; I.push(...(s ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); }
        onceki = halka; if (i === n) break;
        for (let q = 0, kac = Math.round(((c1.s - c0.s) / n) * (mobil ? 20 : 30)); q < kac; q++) { // yüzeyden taşan sürgünler: üst kenarın düz çizgisini kırar (levhanın sağ altındaki dört hücre)
          const r = (m) => rast(p.s * 13.7 + q * 3.1 + i, m), z = ara(O, p.s + (r(1) * (c1.s - c0.s)) / n), y = r(2) < 0.5 ? -1 : 1, ust = r(3) < 0.66, d = y * (ust ? 0.08 + 0.7 * r(4) : 0.8), yk = YUK + boy(z.s) * (ust ? 0.94 - 0.2 * (Math.abs(d) / 0.78) ** 3 : 0.25 + 0.5 * r(5));
          const e = 0.13 + 0.09 * r(6), ac = (r(7) - 0.5) * 1.3, ex = z.tx * Math.cos(ac) + z.nx * Math.sin(ac), ez = z.tz * Math.cos(ac) + z.nz * Math.sin(ac), h = e * (ust ? 1.5 : 1.7), dis = ust ? (Math.abs(d) - 0.2) * 0.25 : 0.2, yat = (r(8) - 0.5) * 0.16;
          const hc = Math.floor(r(9) * 4), u0 = 0.502 + (hc % 2) * 0.25, u1 = u0 + 0.246, v0 = 0.252 - (hc >> 1) * 0.25, v1 = v0 + 0.246, n3 = [z.nx * y * 0.45, 0.93, z.nz * y * 0.45], B = yer(z, d, yk), k0 = P.length / 3;
          for (const [a, b, u, v] of [[-e, 0, u0, v0], [e, 0, u1, v0], [e, 1, u1, v1], [-e, 1, u0, v1]]) { P.push(B[0] + ex * a + (z.nx * y * dis + z.tx * yat) * b, B[1] + h * (b ? 0.62 : -0.38), B[2] + ez * a + (z.nz * y * dis + z.tz * yat) * b); N.push(...n3); U.push(u, v); }
          I.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
        }
      }
    };
    // yaprak kartı: çit dokusunun dört hücresinden biri; m: çalının ortası (normal oradan dışa bakar)
    const kart = (p, d, yk, e, ac, hc, m) => {
      const ex = p.tx * Math.cos(ac) + p.nx * Math.sin(ac), ez = p.tz * Math.cos(ac) + p.nz * Math.sin(ac), u0 = 0.502 + (hc % 2) * 0.25, v0 = 0.252 - (hc >> 1) * 0.25, B = yer(p, d, YUK - 0.03 + yk), n3 = [(B[0] - m.x) * 1.4, 0.9, (B[2] - m.z) * 1.4], k0 = P.length / 3;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(B[0] + ex * a * e, B[1] + b * e, B[2] + ez * a * e); N.push(...n3); U.push(u0 + (a > 0 ? 0.246 : 0), v0 + (b > 0 ? 0.246 : 0)); }
      I.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
    };
    const suslu = false;
    for (let k = 1; k < O.P.length; k++) {
      const a = O.P[k - 1], b = O.P[k], ea = en(a.s), eb = en(b.s);
      for (const y of suslu ? [] : [1, -1]) { // bordür
        ag.yonluDortgen(yer(a, (ea - BORDUR) * y, YUK), yer(b, (eb - BORDUR) * y, YUK), yer(b, eb * y, YUK), yer(a, ea * y, YUK), 0, 1, 0, bordurRenk);
        ag.yonluDortgen(yer(a, ea * y, YUK - 0.2), yer(b, eb * y, YUK - 0.2), yer(b, eb * y, YUK), yer(a, ea * y, YUK), a.nx * y, 0, a.nz * y, bordurRenk);
      }
      const u0 = a.s / 4, u1 = b.s / 4; // toprak
      yuz(yer(a, ea - BORDUR, YUK - 0.03), yer(b, eb - BORDUR, YUK - 0.03), yer(b, BORDUR - eb, YUK - 0.03), yer(a, BORDUR - ea, YUK - 0.03), suslu ? R.cim : [u0, 0.512, u1, 0.738], [0, 1, 0]); if (suslu) continue;
      if (a.s < 1.2 || b.s > O.boy - 1.2) continue;
      // çit: iki yanda birer sıra + ortada bir sıra + üst; uçta beton bloğa kadar
      const c0 = a.s < CIT_UC ? ara(O, Math.min(CIT_UC, b.s)) : a, c1 = b.s > O.boy - CIT_UC ? ara(O, Math.max(O.boy - CIT_UC, a.s)) : b;
      if (c1.s - c0.s < 0.2) continue;
      const v0 = 0.7535, v1 = 0.998, boy = (s) => CIT_BOY * (0.94 + 0.1 * Math.sin(s * 0.37) + 0.05 * Math.sin(s * 1.9));
      // Çitin üstü düz bir şerit çizmesin. İki omuz ortada birleşir, kenardaki sürgünler farklı boylarda biter.
      const tepe = (p, yan) => yer(p, yan * (0.61 + 0.05 * Math.sin(p.s * 1.2 + yan)), YUK + boy(p.s) * (0.81 + 0.08 * Math.sin(p.s * 2.3 + yan)));
      const sirt = (p) => yer(p, 0.15 * Math.sin(p.s), YUK + boy(p.s) * 0.95);
      if (DOGU) { yuvarlakCit(c0, c1, boy); continue; }
      for (const y of [-1, 1]) {
        const t0 = tepe(c0, y), t1 = tepe(c1, y), u = c0.s / 4 + y * 0.19, v = c1.s / 4 + y * 0.19;
        yuz(yer(c0, y * 0.58, YUK - 0.04), yer(c1, y * 0.58, YUK - 0.04), t1, t0, [u, v0, v, 0.946], [c0.nx * y * 0.97, 0.24, c0.nz * y * 0.97]);
        yuz(t0, t1, sirt(c1), sirt(c0), [u + 0.25, 0.805, v + 0.25, 0.96], [c0.nx * y * 0.53, 0.85, c0.nz * y * 0.53]);
      }
      // Dalların üst uçları ortada kesintisiz bir çizgi hâline gelmesin.
      for (const y of [-1, 1]) {
        const uc = (p) => yer(p, y * (0.24 + 0.16 * Math.sin(p.s * 2.6)), YUK + boy(p.s) * (1.04 + 0.09 * Math.sin(p.s * 2.1 + y)));
        yuz(yer(c0, y * 0.53, YUK + 0.38), yer(c1, y * 0.53, YUK + 0.38), uc(c1), uc(c0), [c0.s / 4 + y * 0.09, v0 + 0.08, c1.s / 4 + y * 0.09, v1], [c0.nx * 0.88 * y, 0.47, c0.nz * 0.88 * y]);
      }
    }
    // direkler ve lale süsü
    const nD = Math.max(1, Math.round((O.boy - 10) / DIREK_ARA)), dY = [];
    for (let k = 0; k <= nD; k++) {
      const p = ara(O, 5 + ((O.boy - 10) * k) / nD), y = zemin.y(p.x, p.z) + YUK - 0.05; dY.push(p.s);
      const D = [p.x, y, p.z, Math.atan2(p.nx, p.nz)]; direkYer.push(D);
      if (O.c.lale !== 0 && sayac++ % 2 === 0) laleYer.push(D); // lale süsü yalnız Ağrı Cd.'de (lale: 0 → yok)
    }
    // genç ağaçlar
    for (let s = 5.5; s < O.boy - 5; s += AGAC_ARA) {
      const q = s + (rast(agac, 1) - 0.5) * 1.1; if (dY.some((d) => Math.abs(d - q) < 1.6)) continue;
      const p = ara(O, q), r = rast(agac++, 2); if (r > 0.94) continue; // yer yer kurumuş, eksik
      agacYer.push({ x: p.x, y: zemin.y(p.x, p.z) + YUK, z: p.z, yon: r * 6.28, tur: 2, boy: 4.1 + rast(agac, 7) * 1.65, en: 2.35 + rast(agac, 4) * 1.1 });
    }
    // burunlar: beton blok, direğinde levha; gelen sürücüye bakar
    for (const uc of [0, 1]) {
      const b = ara(O, uc ? O.boy - 2.3 : 2.3), l = ara(O, uc ? O.boy - 1.1 : 1.1), yon = uc ? 1 : -1, y0 = zemin.y(l.x, l.z) + YUK - 0.05;
      kutu(b, 1.25, 1.5, zemin.y(b.x, b.z) + YUK - 0.05, zemin.y(b.x, b.z) + YUK + 0.55, R.beton); kutu(l, 0.07, 0.07, y0, y0 + 2.75, R.demir);
      const q = (d, i, y) => [l.x + l.nx * d * -yon + l.tx * yon * i, y0 + y, l.z + l.nz * d * -yon + l.tz * yon * i], n = [l.tx * yon, 0, l.tz * yon]; // d: sürücünün sağına
      for (const [e, y1, y2, uv] of [[0.31, 2.1, 2.72, R.ok], [0.24, 1.4, 2.04, R.serit]]) { yuz(q(-e, 0.06, y1), q(e, 0.06, y1), q(e, 0.06, y2), q(-e, 0.06, y2), uv, n); }
      yuz(q(0.24, 0.045, 1.4), q(-0.24, 0.045, 1.4), q(-0.24, 0.045, 2.6), q(0.24, 0.045, 2.6), R.arka, [-n[0], 0, -n[2]]);
    }
  }
  const g = new THREE.BufferGeometry(); if (typeof location !== 'undefined' && /cizimdok/.test(location.search)) console.info('refuj üçgen', I.length / 3);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeBoundingSphere();
  const mat = malzemeYap(A?.yaz.t ?? null); if (DOGU) yapraklikIsik(mat); const m = new THREE.Mesh(g, mat); m.name = 'refuj'; m.receiveShadow = true; m.castShadow = !mobil;
  // mevsim: yerde kar varsa kahverengi dal (koy-agac.js ile aynı eşik); doku değişir, gölgelendirici yeniden derlenmez
  if (A) m.onBeforeRender = () => { const t = globalThis.__agridaHavaU?.kar.value > 0.35 ? A.kis.t : A.yaz.t; if (m.material.map !== t) m.material.map = t; };
  return m;
}

// çift kollu direk (yerel z: yola dik) ve lamba başları
export function refujDirekParcalari() {
  const K = '#a3a9ad', kol = (y) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 8.7, 0], [0, 9.12, 0.5 * y], [0, 9.3, 1.7 * y]].map((v) => new THREE.Vector3(...v))), 5, 0.04, 4);
  return [
    [new THREE.BoxGeometry(0.42, 0.06, 0.42).translate(0, 0.05, 0), '#6d7276'],
    [new THREE.CylinderGeometry(0.055, 0.105, 8.9, 7, 1, true).translate(0, 4.45, 0), K],
    [kol(1), K], [kol(-1), K],
    [new THREE.BoxGeometry(0.2, 0.09, 0.62).translate(0, 9.33, 1.85), '#80868a'], [new THREE.BoxGeometry(0.2, 0.09, 0.62).translate(0, 9.33, -1.85), '#80868a'],
  ];
}
export const refujLambaParcalari = () => [[new THREE.BoxGeometry(0.16, 0.04, 0.5).translate(0, 9.27, 1.85), '#ffffff'], [new THREE.BoxGeometry(0.16, 0.04, 0.5).translate(0, 9.27, -1.85), '#ffffff']];
// lale biçimli ışık süsü: direğin iki yanında simetrik, iç içe iki ince boru (yerel z: yola dik). Saydam dokulu yüzey DEĞİL: köşe gölgesi onu dolu
// dörtgen sanıp arkasını karartıyordu.
export function refujLaleParcalari() {
  const L = [];
  for (const y of [1, -1]) for (const b of [1, 0.72]) {
    const n = [], bez = (a, c, d, e, bas) => { for (let i = bas; i <= 7; i++) { const t = i / 7, k = 1 - t, w = [k * k * k, 3 * k * k * t, 3 * k * t * t, t * t * t]; n.push(new THREE.Vector3(0, 5.17 + w[0] * a[1] + w[1] * c[1] + w[2] * d[1] + w[3] * e[1], y * (w[0] * a[0] + w[1] * c[0] + w[2] * d[0] + w[3] * e[0]))); } };
    bez([0.05, 0], [0.86 * b, 0.13], [1.02 * b, 0.63], [0.55 * b, 0.69 + 0.66 * b], 0); bez([0.55 * b, 0.69 + 0.66 * b], [0.53 * b, 0.93], [0.34 * b, 0.78], [0.06, 0.67 + 0.29 * (1 - b)], 1);
    L.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(n), 16, 0.02, 3), '#ffffff']);
  }
  return L;
}
