// Uzun yol otobüsünün şoför yeri (markasız, özgün): sürücüyü saran konsol, gösterge kovanı, orta ekran, düğme sıraları, el freni,
// vites, pedallar, direksiyon kolonu, mikrofon, güneş perdesi, ön üst kasa, dikiz aynası, havalı şoför koltuğu. otobus-ic.js çağırır.
//   otobusEkranKur({ mobil, uL, hat }) → { yerlestir(gosterge, orta), degis(alan, deger), ibreler, gorunum(acik), guncelle(zorla), mesh }
//     Göstergeler ibrelidir (ibre gölgelendiricide döner), ortasında dijital hız, vites, kapı/bagaj uyarısı, yakıt ve hava basıncı.
//     Orta ekran: sefer bilgisi + oyunun gerçek haritası (arac-ekran.js). İki doku tek ağ ve tek çizimdir.
//   soforYeriKur(ic, { az, goz, R, kolon, dis }) → { gosterge, orta, icAyna } (ekranların ve aynanın yeri)
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı. Ölçüler otobus-olcu.js'ten.
import * as T from './lib/three.module.js';
import { Yigin, M, K } from './arac-ortak.js';
import { MALZ } from './arac-ic.js';
import { yuzeyOr, ekranTabani, koltukKur } from './arac-kokpit.js';
import { ekranVerisi, haritaAlani } from './arac-ekran.js';
import { OLCU, onYuz, yanYuz } from './otobus-olcu.js';

// ---------------------------------------------------------------------------------------------
// Canlı ekranlar
// ---------------------------------------------------------------------------------------------
const G_EN = 1024, G_BOY = 448, O_EN = 1024, O_BOY = 576, AC0 = -2.18, AC1 = 2.18; // ibre açısı: yukarı = 0, saat yönünde
const KAD = [{ x: 206, y: 236, r: 186 }, { x: 818, y: 236, r: 186 }], KEHRIBAR = '#ffb03a', YAZI = '#f3f1ea', SOLUK = '#8f9aa6';
const F = (kalin, boy, dar = false) => `${kalin} ${boy}px "Barlow ${dar ? 'C' : 'SC'}", system-ui, sans-serif`;
const uzaklik = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`);

export function otobusEkranKur({ mobil = false, uL = null, hat = 'AĞRI - ANKARA', maxKmh = 140, maxRpm = 3000 }) {
  const olc = mobil ? 0.5 : 1;
  const tuval = (w, h) => {
    if (typeof document === 'undefined') return [null, null];
    const c = document.createElement('canvas'); c.width = w * olc; c.height = h * olc;
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter;
    return [c.getContext('2d'), t];
  };
  const [gx, gT] = tuval(G_EN, G_BOY), [ox, oT] = tuval(O_EN, O_BOY);
  const d = { kmh: 0, rpm: 600, vites: 'N', km: 284300 + Math.floor(Math.random() * 60000), hat: String(hat), sefer: null, kapi: false, bagaj: false, yolcu: 0, park: false, v: null };
  const uIbre = { value: new T.Vector2(AC0, AC0) };
  let yuz = null, sonG = '', sonO = '', gZaman = 0, oZaman = 0, sonT = 0, konum = null, mesh = null;
  const lamba = (i) => uL?.value?.[i] ?? 0;
  const kutu = (x, X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); };
  const sigdir = (x, t, en) => { let s = String(t); while (s.length > 3 && x.measureText(s).width > en) s = s.slice(0, -1); return s === String(t) ? s : s.trimEnd() + '…'; };

  function kadranYuzu(x, k, son, adim, ince, yazi, kirmizi, birim) {
    let g = x.createRadialGradient(k.x, k.y - 50, 20, k.x, k.y, k.r * 1.03); g.addColorStop(0, '#1d2025'); g.addColorStop(0.8, '#101216'); g.addColorStop(1, '#07080a');
    x.fillStyle = g; x.beginPath(); x.arc(k.x, k.y, k.r, 0, 6.2832); x.fill();
    x.lineWidth = 5; x.strokeStyle = '#8b9097'; x.stroke(); x.lineWidth = 1.5; x.strokeStyle = '#2b2f36'; x.beginPath(); x.arc(k.x, k.y, k.r * 0.56, 0, 6.2832); x.stroke();
    const yer = (t, r) => { const a = AC0 + (AC1 - AC0) * t; return [k.x + Math.sin(a) * r, k.y - Math.cos(a) * r]; };
    if (kirmizi < 1) { x.lineWidth = 9; x.strokeStyle = '#d8231a'; x.beginPath(); x.arc(k.x, k.y, k.r * 0.92, -Math.PI / 2 + AC0 + (AC1 - AC0) * kirmizi, -Math.PI / 2 + AC1); x.stroke(); }
    const n = Math.round(son / ince);
    for (let i = 0; i <= n; i++) {
      const ana = i % Math.round(adim / ince) === 0, t = i / n, k1 = t >= kirmizi - 1e-6; x.strokeStyle = k1 ? '#ff5a48' : YAZI; x.lineWidth = ana ? 5.5 : 2.2;
      x.beginPath(); x.moveTo(...yer(t, k.r * (ana ? 0.80 : 0.875))); x.lineTo(...yer(t, k.r * 0.945)); x.stroke();
      if (ana) { x.fillStyle = k1 ? '#ff7a68' : YAZI; x.font = F(600, 33); x.fillText(String(yazi(i * ince)), ...yer(t, k.r * 0.655)); }
    }
    x.fillStyle = SOLUK; x.font = F(600, 23); x.fillText(birim, k.x, k.y + k.r * 0.36);
  }
  function yuzCiz() {
    const c = document.createElement('canvas'); c.width = G_EN * olc; c.height = G_BOY * olc; const x = c.getContext('2d'); x.setTransform(olc, 0, 0, olc, 0, 0);
    x.fillStyle = '#060708'; x.fillRect(0, 0, G_EN, G_BOY); x.textAlign = 'center'; x.textBaseline = 'middle';
    kadranYuzu(x, KAD[0], maxKmh, 20, 5, (v) => v, 2, 'km/sa'); kadranYuzu(x, KAD[1], maxRpm / 100, 5, 1, (v) => v, 0.8, '×100 dev/dk');
    return c;
  }
  // uyarı simgeleri
  function simge(x, ad, X, Y, renk) {
    x.save(); x.translate(X, Y); x.fillStyle = x.strokeStyle = renk; x.lineWidth = 3.4; x.lineJoin = x.lineCap = 'round'; x.beginPath();
    if (ad === 'sol' || ad === 'sag') { const s = ad === 'sol' ? -1 : 1; x.moveTo(s * 20, 0); x.lineTo(s * 2, -15); x.lineTo(s * 2, -7); x.lineTo(-s * 15, -7); x.lineTo(-s * 15, 7); x.lineTo(s * 2, 7); x.lineTo(s * 2, 15); x.closePath(); x.fill(); }
    else if (ad === 'kisa' || ad === 'uzun') { x.arc(4, 0, 11, -Math.PI / 2, Math.PI / 2); x.closePath(); x.fill(); x.beginPath(); for (const q of [-8, 0, 8]) { x.moveTo(-3, q); x.lineTo(-16, q + (ad === 'kisa' ? 4 : 0)); } x.stroke(); }
    else if (ad === 'kapi') { x.rect(-13, -14, 11, 28); x.rect(3, -14, 11, 28); x.stroke(); }
    else if (ad === 'park') { x.arc(0, 0, 12, 0, 6.2832); x.stroke(); x.font = F(700, 20); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', 0, 1); }
    x.restore();
  }
  function gostergeCiz() {
    const x = gx; if (!x) return; yuz ??= yuzCiz(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(yuz, 0, 0); x.setTransform(olc, 0, 0, olc, 0, 0); x.textBaseline = 'middle';
    const X = 404, Y = 92, W = 216, H = 330, orta = X + W / 2, far = lamba(0);
    const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#131a22'); g.addColorStop(1, '#090c10'); x.fillStyle = g; kutu(x, X, Y, W, H, 12); x.fill(); x.lineWidth = 2; x.strokeStyle = '#2c343e'; x.stroke();
    const sonuk = '#1b2025';
    simge(x, 'sol', 392, 44, lamba(3) > 0.6 ? '#35f05c' : sonuk); simge(x, 'sag', 632, 44, lamba(4) > 0.6 ? '#35f05c' : sonuk);
    simge(x, 'kisa', 446, 44, far > 0.6 && far < 3 ? '#3ad46e' : sonuk); simge(x, 'uzun', 490, 44, far >= 3 ? '#4aa0ff' : sonuk); simge(x, 'kapi', 534, 44, d.kapi ? '#ff4a3a' : sonuk); simge(x, 'park', 579, 44, d.park ? '#ff4a3a' : sonuk);
    x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = F(700, 104, true); x.fillText(String(Math.round(d.kmh)), orta, Y + 66);
    x.fillStyle = SOLUK; x.font = F(500, 21); x.fillText('km/sa', orta, Y + 120);
    x.fillStyle = '#232b35'; x.fillRect(X + 16, Y + 138, W - 32, 2);
    x.fillStyle = d.vites === 'R' ? '#ffd23f' : KEHRIBAR; x.font = F(700, 52, true); x.fillText(d.vites, X + 46, Y + 172); x.textAlign = 'right'; x.fillStyle = '#dfe5ec'; x.font = F(600, 27); x.fillText(d.v?.saatYazi ?? '--:--', X + W - 18, Y + 162); x.fillStyle = SOLUK; x.font = F(500, 22); x.fillText(`${d.v?.sicak ?? 0} °C`, X + W - 18, Y + 190);
    const uyari = d.kapi ? 'KAPI AÇIK' : d.bagaj ? 'BAGAJ AÇIK' : '';
    if (uyari) { x.fillStyle = d.kapi ? '#c8281c' : '#c98312'; kutu(x, X + 14, Y + 214, W - 28, 38, 7); x.fill(); x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.font = F(700, 25); x.fillText(uyari, orta, Y + 234); }
    else { x.textAlign = 'center'; x.fillStyle = '#aab3bd'; x.font = F(500, 23); x.fillText(`${Math.floor(d.km).toLocaleString('tr-TR')} km`, orta, Y + 234); }
    for (const [ad, yy, o, uy] of [['YAKIT', 276, d.v?.yakit ?? 0.7, 0.12], ['HAVA', 306, 0.86, 0.4]]) { x.textAlign = 'left'; x.fillStyle = SOLUK; x.font = F(600, 18); x.fillText(ad, X + 16, Y + yy); x.fillStyle = '#232b35'; kutu(x, X + 80, Y + yy - 6, W - 98, 11, 5); x.fill(); x.fillStyle = o < uy ? '#ff9d1e' : '#dfe5ec'; kutu(x, X + 80, Y + yy - 6, Math.max(11, (W - 98) * o), 11, 5); x.fill(); }
    gT.needsUpdate = true;
  }
  function ortaCiz() {
    const x = ox; if (!x) return; const v = d.v, S = d.sefer, sol = 372, ust = 52, alt = 74; x.setTransform(olc, 0, 0, olc, 0, 0); x.textBaseline = 'middle';
    x.fillStyle = '#0b0f14'; x.fillRect(0, 0, O_EN, O_BOY);
    haritaAlani(x, sol, ust, O_EN - sol, O_BOY - ust - alt, v, { mobil, olcek: 1.7 - 0.6 * Math.min(1, d.kmh / 90) });
    x.fillStyle = '#0b0f14'; x.fillRect(0, 0, O_EN, ust); x.fillRect(0, ust, sol, O_BOY); x.fillRect(0, O_BOY - alt, O_EN, alt);
    x.textAlign = 'left'; x.fillStyle = KEHRIBAR; x.font = F(700, 27); x.fillText('ROTA AĞRI TURİZM', 22, 28); x.textAlign = 'right'; x.fillStyle = '#c9d1da'; x.font = F(500, 26); x.fillText(`${v.hava}  ${v.sicak} °C`, O_EN - 130, 28); x.fillStyle = '#ffffff'; x.font = F(700, 32); x.fillText(v.saatYazi, O_EN - 20, 28);
    // sefer kartı: kalkış → varış, sıradaki durak, kalan yol, yolcu
    x.fillStyle = '#161c24'; kutu(x, 14, ust + 6, sol - 28, O_BOY - ust - alt - 14, 16); x.fill(); x.textAlign = 'left';
    const uc = d.hat.split(/\s*[-–→]\s*/), X = 34, en = sol - 72;
    x.fillStyle = KEHRIBAR; for (const y of [ust + 48, ust + 112]) { x.beginPath(); x.arc(X + 9, y, 8, 0, 6.2832); x.fill(); } x.fillRect(X + 7.5, ust + 48, 3, 64);
    x.fillStyle = '#ffffff'; x.font = F(700, 33); x.fillText(sigdir(x, uc[0] ?? '', en - 34), X + 34, ust + 49); x.fillText(sigdir(x, uc[1] ?? '', en - 34), X + 34, ust + 113);
    x.fillStyle = '#2a323d'; x.fillRect(X, ust + 146, en, 2); x.fillStyle = SOLUK; x.font = F(600, 21); x.fillText('SIRADAKİ DURAK', X, ust + 172);
    x.fillStyle = '#ffffff'; x.font = F(700, 32); x.fillText(sigdir(x, S?.durak ?? 'Sefer bekleniyor', en), X, ust + 208);
    x.fillStyle = '#9fd8ff'; x.font = F(600, 30); x.fillText(S?.kalan != null ? uzaklik(S.kalan) : '—', X, ust + 250); if (S?.varis) { x.textAlign = 'right'; x.fillText(S.varis, X + en, ust + 250); x.textAlign = 'left'; }
    x.fillStyle = '#2a323d'; x.fillRect(X, ust + 282, en, 2); x.fillStyle = SOLUK; x.font = F(600, 21); x.fillText('YOLCU', X, ust + 312);
    x.fillStyle = '#ffffff'; x.font = F(700, 46); x.fillText(String(d.yolcu), X, ust + 354); x.fillStyle = SOLUK; x.font = F(500, 26); x.fillText(`/ ${S?.kapasite ?? 45}`, X + 68, ust + 358); if (S?.not) { x.textAlign = 'right'; x.fillStyle = KEHRIBAR; x.font = F(600, 23); x.fillText(sigdir(x, S.not, en - 150), X + en, ust + 356); }
    // alt çubuk: kapılar ve bagaj
    [['KAPILAR', d.kapi], ['BAGAJ', d.bagaj], ['FARLAR', lamba(0) > 0.6], ['İÇ AYDINLATMA', lamba(6) > 0.6]].forEach(([ad, a], i) => { const w = (O_EN - 28 - 36) / 4, bx = 14 + i * (w + 12), by = O_BOY - alt + 8; x.fillStyle = a ? (i < 2 ? '#a5271c' : '#1d5b3a') : '#1a212a'; kutu(x, bx, by, w, alt - 18, 12); x.fill(); x.textAlign = 'center'; x.fillStyle = a ? '#ffffff' : '#aab3bd'; x.font = F(600, 24); x.fillText(ad, bx + w / 2, by + (alt - 18) / 2 + 1); });
    oT.needsUpdate = true;
  }

  const mat = new T.MeshBasicMaterial({ toneMapped: false, fog: false }); if (gT) mat.map = gT;
  mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2; mat.userData.outlineParameters = { visible: false };
  const s3 = (v) => v.toFixed(3), IB = new T.Color('#ff6a26');
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uOrta = { value: oT }; sh.uniforms.uIbre = uIbre;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uOrta; uniform vec2 uIbre;
void ibre(inout vec3 r, vec2 p, vec2 m, float R, float a, float e) {
  vec2 q = p - m, d = vec2(sin(a), cos(a)), sg = q - vec2(3.0, -4.0); float w = 5.2, u = dot(sg, d), n = abs(dot(sg, vec2(d.y, -d.x)));
  r *= 1.0 - 0.45 * (1.0 - smoothstep(w, w + 6.0, n)) * step(-R * 0.18, u) * step(u, R * 0.84);
  u = dot(q, d); n = abs(dot(q, vec2(d.y, -d.x))); float kal = mix(w, w * 0.38, clamp(u / (R * 0.86), 0.0, 1.0));
  r = mix(r, vec3(${s3(IB.r)}, ${s3(IB.g)}, ${s3(IB.b)}) * (1.0 + 0.25 * step(n, kal * 0.4)), (1.0 - smoothstep(kal - e, kal + e, n)) * step(-R * 0.2, u) * step(u, R * 0.88));
  float g = length(q), gr = R * 0.135; r = mix(r, mix(vec3(0.17), vec3(0.02), clamp(g / gr, 0.0, 1.0)), (1.0 - smoothstep(gr - e, gr + e, g)));
}`).replace('#include <map_fragment>', `#ifdef USE_MAP
{ vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv); float ortaMi = step(1.5, vMapUv.x);
  vec4 a = textureGrad(map, vMapUv, dx, dy), b = textureGrad(uOrta, vMapUv - vec2(2.0, 0.0), dx, dy); vec3 r = mix(a.rgb, b.rgb, ortaMi);
  vec2 p = vMapUv * vec2(${s3(G_EN)}, ${s3(G_BOY)}), pf = (abs(dx) + abs(dy)) * vec2(${s3(G_EN)}, ${s3(G_BOY)}); float e = max(pf.x, pf.y) * 1.2;
  if (ortaMi < 0.5) {
    ibre(r, p, vec2(${s3(KAD[0].x)}, ${s3(G_BOY - KAD[0].y)}), ${s3(KAD[0].r)}, uIbre.x, e); ibre(r, p, vec2(${s3(KAD[1].x)}, ${s3(G_BOY - KAD[1].y)}), ${s3(KAD[1].r)}, uIbre.y, e); }
  diffuseColor.rgb *= r; }
#endif`);
  };
  mat.customProgramCacheKey = () => 'agrida-otobus-ekran-v1';

  function guncelle(zorla = false) {
    if (!mesh || (!mesh.visible && !zorla)) return;
    const simdi = performance.now(), dt = Math.min(0.2, (simdi - (sonT || simdi)) / 1000); sonT = simdi; d.km += d.kmh * dt / 3600;
    const u = uIbre.value, k = zorla ? 1 : Math.min(1, dt * 14), aci = (o) => AC0 + (AC1 - AC0) * Math.max(0, Math.min(1.02, o)); u.x += (aci(d.kmh / maxKmh) - u.x) * k; u.y += (aci(d.rpm / maxRpm) - u.y) * k;
    if (zorla || !d.v || simdi - gZaman > (mobil ? 160 : 70)) {
      gZaman = simdi; d.v = ekranVerisi();
      if (typeof window !== 'undefined') window.__aracEkran = () => ({ ekran: Math.round(d.kmh), vites: d.vites, rpm: d.rpm, x: konum?.[0] ?? NaN, z: konum?.[1] ?? NaN }); // deneme (araclar/arac-oyun.mjs)
      const a = [Math.round(d.kmh), d.vites, d.v.saatYazi, d.v.sicak, d.kapi, d.bagaj, d.park, lamba(3) > 0.6, lamba(4) > 0.6, Math.round(lamba(0)), Math.floor(d.km), Math.round(d.v.yakit * 50)].join('|'); if (zorla || a !== sonG) { sonG = a; gostergeCiz(); }
    }
    const v = d.v, yol = konum ? Math.hypot(v.x - konum[0], v.z - konum[1]) + Math.abs(v.yon - konum[2]) * 30 : 1e9;
    if (zorla || (simdi - oZaman > (mobil ? 450 : 120) && (yol > 0.35 || simdi - oZaman > 1000))) {
      oZaman = simdi; const S = d.sefer, a = [Math.round(v.x * 3), Math.round(v.z * 3), Math.round(v.yon * 60), v.saatYazi, d.hat, d.yolcu, d.kapi, d.bagaj, lamba(0) > 0.6, lamba(6) > 0.6, S?.durak, S?.varis, S?.not, S?.kalan != null ? uzaklik(S.kalan) : ''].join('|');
      if (zorla || a !== sonO) { sonO = a; konum = [v.x, v.z, v.yon]; ortaCiz(); }
    }
  }
  return {
    get mesh() { return mesh; }, guncelle, malzeme: mat, durum: d,
    yerlestir(g, o) {
      const P = [], U = [];
      for (const [e, k] of [[g, 0], [o, 2]]) { const q = (a, b) => e.c.clone().addScaledVector(e.t.u, a * e.w / 2).addScaledVector(e.t.v, b * e.h / 2); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(...q(a, b).toArray()); U.push(k + (a + 1) / 2, (b + 1) / 2); } }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.computeVertexNormals(); geo.computeBoundingSphere();
      mesh = new T.Mesh(geo, mat); mesh.name = 'otobus_ekranlar'; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; return mesh;
    },
    gorunum(acik) { if (!mesh) return; const ilk = acik && !mesh.visible; mesh.visible = !!acik; if (ilk) guncelle(true); },
    // alan: hat, kapi, bagaj, yolcu, park, sefer ({ durak, kalan (m), varis, kapasite, not }); far ve sinyal lamba kanallarından okunur
    degis(alan, deger) { if (alan in d && alan !== 'v') d[alan] = deger; },
    ibreler: {
      hiz(kmh) { d.kmh = Math.abs(Number(kmh) || 0); guncelle(); },
      devir(rpm) { d.rpm = Number(rpm) || 0; },
      vites(v) { d.vites = v === 'R' || v < 0 ? 'R' : v === 'N' || v === 0 ? 'N' : typeof v === 'number' ? `D${v}` : String(v ?? 'N'); },
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Şoför yeri
// ---------------------------------------------------------------------------------------------
const D = MALZ.DUZ;
// yüzü verilen yöne bakan dörtgen (sarım kendiliğinden); iki: iki yüzlü
export function yuz(Y, a, b, c, d, n) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
  let nx = uy * vz - uz * vy + vy * wz - vz * wy, ny = uz * vx - ux * vz + vz * wx - vx * wz, nz = ux * vy - uy * vx + vx * wy - vy * wx; const L = Math.hypot(nx, ny, nz) || 1, s = nx * n[0] + ny * n[1] + nz * n[2] < 0 ? -1 : 1; nx *= s / L; ny *= s / L; nz *= s / L;
  if (s > 0) { Y.ucgen(a, b, c, [nx, ny, nz]); Y.ucgen(a, c, d, [nx, ny, nz]); } else { Y.ucgen(a, c, b, [nx, ny, nz]); Y.ucgen(a, d, c, [nx, ny, nz]); }
}
export function ikiYuz(Y, a, b, c, d, n = [0.3, 0.5, 0.8]) { yuz(Y, a, b, c, d, n); yuz(Y, a, b, c, d, n.map((q) => -q)); }
const mat4 = (c, t, geri = 0) => new T.Matrix4().makeBasis(t.u, t.v, t.n).setPosition(c.clone().addScaledVector(t.n, -geri));
const nokta = (m, x, y, z) => new T.Vector3(x, y, z).applyMatrix4(m).toArray();

// Konsolun üstten görünüşü, sol duvardan ön kapıya: [iç kenar x, z, y, dış kenar x, z (null: ön cam), y, diz payı, dibin y'si]
const PLAN = [
  [1.140, 5.00, 1.385, 1.246, 5.00, 1.352, 0, 0.74], [1.122, 5.28, 1.405, 1.246, 5.30, 1.352, 0, 0.74], [1.078, 5.51, 1.430, 1.246, 5.60, 1.352, 0.1, 0.74], [1.002, 5.69, 1.448, 1.246, 5.90, 1.354, 0.35, 0.74],
  [0.935, 5.81, 1.425, 1.205, null, 1.376, 0.7, 0.74], [0.885, 5.858, 1.378, 1.02, null, 1.374, 1, 0.74], [0.640, 5.872, 1.366, 0.70, null, 1.372, 1, 0.74], [0.395, 5.858, 1.378, 0.38, null, 1.374, 1, 0.74],
  [0.312, 5.805, 1.425, 0.20, null, 1.376, 0.75, 0.74], [0.195, 5.715, 1.445, 0.05, null, 1.376, 0.4, 0.74], [0.100, 5.668, 1.446, -0.06, null, 1.376, 0.15, 0.74], [0.012, 5.682, 1.440, -0.16, null, 1.376, 0, 0.74],
  [-0.062, 5.76, 1.428, -0.27, null, 1.376, 0, 0.74], [-0.102, 5.90, 1.414, -0.39, null, 1.376, 0, 0.74], [-0.155, 6.045, 1.402, -0.55, null, 1.376, 0, 0.74], [-0.285, 6.135, 1.394, -0.72, null, 1.376, 0, 0.74],
  [-0.580, 6.165, 1.390, -0.90, null, 1.376, 0, 0.30], [-0.760, 6.150, 1.389, -1.02, null, 1.376, 0, 0.30], [-0.940, 6.125, 1.388, -1.12, null, 1.376, 0, 0.30], [-1.200, 6.040, 1.386, -1.232, 6.12, 1.376, 0, 0.30],
];
const kat = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
function planOku(t) {
  const i = Math.min(PLAN.length - 2, Math.max(0, Math.floor(t))), u = t - i, A = PLAN[Math.max(0, i - 1)], B = PLAN[i], C = PLAN[i + 1], E = PLAN[Math.min(PLAN.length - 1, i + 2)], q = B.map((v, k) => (v === null || C[k] === null || k === 7 ? (u > 0.5 ? C[k] : v) : k === 6 ? v + (C[k] - v) * u : kat(A[k] ?? v, v, C[k], E[k] ?? C[k], u)));
  const zc = onYuz(q[3], q[5], -0.014)[2]; const sinir = (v) => (v[4] === null ? onYuz(v[3], v[5], -0.014)[2] : v[4]); q[4] = B[4] === null && C[4] === null ? zc : sinir(B) + (sinir(C) - sinir(B)) * u; return q;
}
// kesit: iç kenardan dışa uzaklık d (dizde açılır) ve kot
const KESIT = [[0, 0, 0], [0.30, 0, 0.012], [0.62, 0, 0.018], [0.045, 1, 0.003], [0.004, 1, -0.012], [0.010, 1, -0.034], [0.026, 1, -0.046], [0.018, 1, -0.150], [0.004, 1, -0.172], [0.006, 1, -0.235], [0.055, 1, -0.330], [0.115, 1, -0.430], [0.135, 1, -9]];
function kesitNokta(q, r, dizY = 0) {
  const [ex, ez, ey, gx, gz, gy, diz, yAlt] = q, dx = gx - ex, dz = gz - ez, L = Math.hypot(dx, dz) || 1, [a, tur, b] = KESIT[r];
  if (!tur) { const t = a; return [gx - dx * t, gy + (ey - gy) * Math.min(1, t * 1.35) + b, gz - dz * t]; }
  const geri = Math.max(0, r - 7) / 5, di = Math.min(L * 0.92, a + diz * geri * 0.34 + dizY), y = b < -5 ? yAlt : Math.max(yAlt, ey + b + diz * (r >= 7 && r < 12 ? -0.02 + 0.055 * geri : 0));
  return [ex + dx / L * di, y, ez + dz / L * di];
}

export function soforYeriKur(ic, { az = false, goz, R, kolon, dis = {} }) {
  const G = new T.Vector3(...goz), [ex, ey, ez] = goz, { sx, sy, sz, k } = kolon, tb = OLCU.SOFOR_TABAN, sg = az ? 1 : 3;
  const ay = (r, m, kn = K.YOK, mz = null) => ic.ayar(r, m, kn, mz), yk = (m, x, y, z, w, h, d, r, s = 1) => ic.yKutu(x, y, z, w, h, d, r, az ? 1 : s, m);
  const UST = '#2a2c30', YUZ = '#1c1d21', ALT = '#57534d', GUMUS = '#a9afb6', DIKIS = '#c98a3c', KOYU = '#121317';

  // ============================ KONSOL ============================
  const ara = az ? 1 : 3, ns = (PLAN.length - 1) * ara + 1, kol = Array.from({ length: ns }, (_, i) => planOku(i / ara));
  const satir = az ? [0, 2, 3, 5, 7, 9, 11, 12] : KESIT.map((_, i) => i);
  yuzeyOr(ic, satir.length, ns, (r, c) => kesitNokta(kol[c], satir[r]), { bak: [ex, ey + 0.2, ez - 0.1], boya: (r) => { const s = satir[r]; if (s < 5) ay(UST, M.YUMUSAK, K.YOK, MALZ.DERI); else if (s < 8) ay(YUZ, M.DOKULU); else if (s < 10) ay(ALT, M.DERI); else ay('#3a3835', M.PLASTIK); } });
  { // sağ uç kapağı: açık ön kapıdan konsolun yanı görünür
    const q = kol[ns - 1], L = satir.map((r) => kesitNokta(q, r)), m = L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length, a[2] + p[2] / L.length], [0, 0, 0]); ay(KOYU, M.DOKULU);
    for (let i = 0; i < L.length - 1; i++) { ic.ucgen(m, L[i], L[i + 1], [-1, 0, 0]); ic.ucgen(m, L[i + 1], L[i], [-1, 0, 0]); }
    yuz(ic, [q[3], q[5], q[4]], [q[3], 0.30, q[4]], [q[0], 0.30, q[1]], [q[0], q[2], q[1]], [-1, 0, 0]);
  }
  // yüzde çerçeve: t (plan sütunu), h (iç kenardan aşağı); u sürücünün sağı, v yukarı, n sürücüye
  const cerceve = (t, h, on = 0, yat = 0.12) => {
    const q = planOku(t), a = planOku(Math.max(0, t - 0.12)), b = planOku(Math.min(PLAN.length - 1, t + 0.12)), tx = b[0] - a[0], tz = b[1] - a[1], n = new T.Vector3(tz, 0, -tx).normalize(); if (n.z > 0 && Math.abs(n.z) > 0.3) n.negate(); if (n.dot(new T.Vector3(ex - q[0], 0, ez - q[1])) < 0) n.negate();
    n.y = yat; n.normalize(); const u = new T.Vector3(0, 1, 0).cross(n).normalize(), v = new T.Vector3().crossVectors(n, u); const p = new T.Vector3(q[0], q[2] - h, q[1]).addScaledVector(n, on - 0.012);
    return new T.Matrix4().makeBasis(u, v, n).setPosition(p);
  };
  if (!az) { // üst ped dikişi ve yüzü ikiye bölen saten çıta; cam dibinde buğu yarıkları
    for (let i = 0; i < ns - 1; i++) {
      const A = kol[i], B = kol[i + 1], p = (q, r, y, o) => { const v = kesitNokta(q, r), dx = q[0] - q[3], dz = q[1] - q[4], L = Math.hypot(dx, dz) || 1; return [v[0] + dx / L * o, v[1] + y, v[2] + dz / L * o]; };
      ay(GUMUS, M.SATEN); yuz(ic, p(A, 7, 0.006, 0.004), p(B, 7, 0.006, 0.004), p(B, 7, 0.013, 0.004), p(A, 7, 0.013, 0.004), [ex - A[0], 0, ez - A[1]]);
      if (i > ns - 8) continue; ay(DIKIS, M.DERI, K.YOK, D); const g = p(A, 3, 0.0028, -0.012), h = p(B, 3, 0.0028, -0.012), a = 0.12, b = 0.72, l = (s) => [g[0] + (h[0] - g[0]) * s, Math.max(g[1], h[1]), g[2] + (h[2] - g[2]) * s], w = 0.0012, w1 = l(a), w2 = l(b); yuz(ic, [w1[0], w1[1], w1[2] - w], [w2[0], w2[1], w2[2] - w], [w2[0], w2[1], w2[2] + w], [w1[0], w1[1], w1[2] + w], [0, 1, 0]);
    }
    ay('#08080a', M.SIYAH, K.YOK, D); for (let i = 0; i < 14; i++) { const xa = 1.02 - i * 0.148, xb = xa - 0.128, z = (x) => onYuz(x, 1.376, -0.052)[2]; yuz(ic, [xa, 1.3835, z(xa) - 0.012], [xb, 1.3835, z(xb) - 0.012], [xb, 1.3835, z(xb) + 0.008], [xa, 1.3835, z(xa) + 0.008], [0, 1, 0]); }
  }

  // ============================ GÖSTERGE KOVANI ============================
  const zG = ez + 0.805, ck = Math.cos(k), sk = Math.sin(k), egim = (d) => (ey - (sy + d * ck)) / (sz + d * sk - ez), ustT = egim(R - 0.028), gH = 0.190, gW = gH * G_EN / G_BOY;
  const gC = new T.Vector3(sx, ey - ustT * (zG - ez) - 0.012 - gH / 2, zG), gT = ekranTabani(gC, G, 0, 0.92), gM = mat4(gC, gT);
  {
    const hw = gW / 2 + 0.020, yU = gC.y + gH / 2 + 0.016, yA = 1.362, nA = az ? 9 : 25, e = 0.34, zk = zG + 0.20;
    const kemer = (t, w, u, a) => { const f = Math.PI * t, c = Math.cos(f), s = Math.sin(f), cy = a + (u - a) * 0.45; return [sx + w * Math.sign(c) * Math.pow(Math.abs(c), e), t < 0.001 || t > 0.999 ? a : cy + (u - cy) * Math.pow(Math.max(0, s), 0.40) - (Math.abs(c) > 0.985 ? (cy - a) * (Math.abs(c) - 0.985) / 0.015 : 0)]; };
    const on = (y) => zG - 0.030 - 0.045 * Math.max(0, Math.min(1, (y - yA) / (yU - yA))), kes = [[0.050, -0.060, 0.004, () => zk], [0.034, -0.006, 0.004, () => zG + 0.075], [0.020, 0.004, 0.004, on], [0.013, -0.002, 0.002, (y) => on(y) - 0.006], [0.004, -0.010, 0.0, (y) => on(y) + 0.002], [-0.004, -0.015, 0.0, () => zG + 0.022]], sat = az ? [0, 1, 2, 4, 5] : [0, 1, 2, 3, 4, 5];
    yuzeyOr(ic, sat.length, nA, (r, c) => { const [dw, du, da, z] = kes[sat[r]], [x, y] = kemer(c / (nA - 1), hw + dw, yU + du, yA - da); return [x, y, z(y)]; }, { bak: [sx, yU + 0.6, zG - 0.1], boya: (r) => (sat[r] >= 3 ? ay(KOYU, M.DOKULU) : ay(UST, M.YUMUSAK, K.YOK, MALZ.DERI)) });
    ay('#0b0c0e', M.DOKULU); { const m = [sx, (yU + yA) / 2, zG + 0.0225], n = nA - 1; for (let i = 0; i < n; i++) { const a = kemer(i / n, hw - 0.004, yU - 0.015, yA), b = kemer((i + 1) / n, hw - 0.004, yU - 0.015, yA), A = [a[0], a[1], m[2]], B = [b[0], b[1], m[2]]; ic.ucgen(m, B, A, [0, 0, -1]); ic.ucgen(m, A, B, [0, 0, -1]); } } ay(KOYU, M.DOKULU); yuz(ic, [sx - hw - 0.01, yA - 0.004, zG - 0.05], [sx + hw + 0.01, yA - 0.004, zG - 0.05], [sx + hw + 0.01, yA - 0.004, zG + 0.03], [sx - hw - 0.01, yA - 0.004, zG + 0.03], [0, 1, 0]);
    ay('#0a0b0d', M.PARLAK_SIYAH, K.YOK, D); yk(gM, 0, 0, -0.012, gW + 0.012, gH + 0.012, 0.020, 0.006);
    if (!az) { ay('#b7bcc2', M.KROM); for (const q of KAD) ic.geo(new T.TorusGeometry((q.r + 3) * gW / G_EN, 0.0022, 3, 36), gM.clone().multiply(new T.Matrix4().makeTranslation((q.x / G_EN - 0.5) * gW, (0.5 - q.y / G_BOY) * gH, 0.001))); }
  }

  // ============================ ORTA EKRAN ============================
  const oW = 0.300, oH = oW * O_BOY / O_EN, oC = new T.Vector3(0.088, 1.558, ez + 0.612), oT = ekranTabani(oC, G, 0.82, 0.75), oM = mat4(oC, oT);
  ay(UST, M.YUMUSAK, K.YOK, MALZ.DERI); yk(oM, 0, -0.012, -0.045, oW + 0.052, oH + 0.062, 0.080, 0.026, 4);
  ay('#0a0b0d', M.PARLAK_SIYAH, K.YOK, D); yk(oM, 0, 0, -0.006, oW + 0.018, oH + 0.018, 0.012, 0.005); if (!az) { ay(GUMUS, M.SATEN); yk(oM, 0, 0, -0.008, oW + 0.023, oH + 0.023, 0.010, 0.007, 2); }

  // ============================ DÜĞMELER, HAVALANDIRMA, KOLLAR ============================
  const dugme = (m, x, y, renk = '#26282d', isik = '#ffc37a', w = 0.027, h = 0.036) => { ay(renk, M.PLASTIK, K.YOK, renk === '#26282d' ? null : D); yk(m, x, y, 0.004, w, h, 0.012, 0.0035); if (az) return; ay(isik, M.LED, K.IC); ic.dortgen(nokta(m, x - 0.006, y + 0.008, 0.0106), nokta(m, x + 0.006, y + 0.008, 0.0106), nokta(m, x + 0.006, y + 0.0105, 0.0106), nokta(m, x - 0.006, y + 0.0105, 0.0106)); };
  const izgara = (m, x, y, w, h) => {
    ay('#040405', M.SIYAH, K.YOK, D); ic.dortgen(nokta(m, x - w / 2, y - h / 2, 0.002), nokta(m, x + w / 2, y - h / 2, 0.002), nokta(m, x + w / 2, y + h / 2, 0.002), nokta(m, x - w / 2, y + h / 2, 0.002));
    ay('#7f858c', M.SATEN); const c = 0.006; for (const s of [1, -1]) { yk(m, x, y + s * h / 2, 0.006, w + c, c, 0.014, 0.002); yk(m, x + s * w / 2, y, 0.006, c, h, 0.014, 0.002); }
    ay('#1d1e22', M.PLASTIK); const n = az ? 2 : 5; for (let i = 1; i < n; i++) yk(m, x, y - h / 2 + h * i / n, 0.006, w - 0.004, 0.0026, 0.010, 0.001); if (!az) { ay(GUMUS, M.KROM); yk(m, x, y, 0.014, 0.012, 0.007, 0.007, 0.002); }
  };
  const topuz = (m, x, y, r = 0.0165) => { ay('#0b0c0e', M.PARLAK_SIYAH); ic.geo(new T.CircleGeometry(r * 1.35, az ? 8 : 16).translate(x, y, 0.003), m); ay('#2a2b30', M.YUMUSAK); ic.geo(new T.CylinderGeometry(r * 0.86, r, 0.018, az ? 8 : 16).rotateX(Math.PI / 2).translate(x, y, 0.011), m); if (az) return; ay(GUMUS, M.KROM); ic.geo(new T.RingGeometry(r * 0.76, r * 0.88, 16).translate(x, y, 0.0204), m); ay('#ffc37a', M.LED, K.IC); yk(m, x, y + r * 0.45, 0.0205, 0.0016, r * 0.7, 0.001, 0.0004); };
  // sol kanat: far topuzu, düğmeler, havalandırma; üstünde el freni kolu
  { const a = cerceve(1.05, 0.098), b = cerceve(2.05, 0.098), c = cerceve(3.05, 0.098); izgara(c, 0, 0, 0.115, 0.066); topuz(b, 0.035, 0.012, 0.018); for (let i = 0; i < 3; i++) dugme(a, (i - 1) * 0.036, 0.022); for (let i = 0; i < 3; i++) dugme(a, (i - 1) * 0.036, -0.024); for (let i = 0; i < 2; i++) dugme(b, -0.045, 0.022 - i * 0.046); }
  { // el freni: konsolun üstünde yuva, geriye yatık kısa kol, kırmızı halkalı topuz
    // taban konsolun eğimine oturur: yerel x dışa, y yüzeyin dikine, z öne
    const nk = (t, r) => new T.Vector3(...kesitNokta(planOku(t), r)), o = nk(1.40, 1).lerp(nk(1.40, 2), 0.45), z0 = nk(1.62, 2).sub(nk(1.18, 2)).normalize(), x0 = nk(1.40, 1).sub(nk(1.40, 2)).normalize(), y0 = z0.clone().cross(x0).normalize(); x0.crossVectors(y0, z0); const m = new T.Matrix4().makeBasis(x0, y0, z0).setPosition(o), n = (x, y, z) => nokta(m, x, y, z);
    ay('#0c0d0f', M.DOKULU); yk(m, 0, 0.003, 0, 0.066, 0.020, 0.124, 0.008, 3); ay(GUMUS, M.SATEN); yk(m, 0, 0.0132, 0, 0.030, 0.002, 0.092, 0.0009, 1); ay('#050506', M.SIYAH, K.YOK, D); yk(m, 0, 0.0140, -0.004, 0.012, 0.002, 0.070, 0.0009, 1);
    ay('#1a1b1e', M.PLASTIK); ic.boru(n(0, 0.008, 0.012), n(0, 0.082, -0.028), 0.0085, az ? 6 : 12, 0.0070); ay('#c5281c', M.PLASTIK, K.YOK, D); ic.boru(n(0, 0.070, -0.0215), n(0, 0.077, -0.0252), 0.0115, az ? 6 : 14); ay('#131416', M.YUMUSAK); ic.geo(new T.SphereGeometry(0.0165, az ? 7 : 12, az ? 4 : 8).scale(1, 1.25, 1).translate(0, 0.096, -0.034), m);
  }
  // sağ kanat: iki sıra düğme, dörtlü, klima topuzları, havalandırma, sürüş düğmeleri ve vites kolu
  { const a = cerceve(9.0, 0.098), b = cerceve(10.15, 0.098), c = cerceve(8.05, 0.10), n = az ? 3 : 4; for (let i = 0; i < n; i++) { dugme(b, (i - (n - 1) / 2) * 0.031, 0.024); dugme(b, (i - (n - 1) / 2) * 0.031, -0.022); } dugme(a, 0.045, 0.022, '#b3231a', '#ffffff', 0.032, 0.038); dugme(a, 0.045, -0.024); for (const s of [0, 1]) topuz(a, -0.030 + s * 0.041 - 0.012, 0.018 - s * 0.040, 0.0155); izgara(c, -0.012, 0.004, 0.072, 0.072); }
  { const m = cerceve(12.0, 0.10); izgara(m, 0, 0, 0.13, 0.066); }
  { // vites: konsolun sağ kanadında körüklü kısa kol
    const q = planOku(8.35), x = q[0] + 0.012, y = q[2] - 0.215, z = q[1] - 0.015; ay(YUZ, M.DOKULU); ic.yKutu(x, y - 0.020, z + 0.035, 0.092, 0.052, 0.130, 0.018, az ? 1 : 3); ay('#17181b', M.DERI); ic.geo(new T.ConeGeometry(0.036, 0.062, az ? 7 : 16, 1, true).translate(0, 0.031, 0), new T.Matrix4().makeRotationX(-0.42).setPosition(x, y + 0.002, z));
    ay('#c2c7cd', M.KROM); ic.boru([x, y + 0.040, z - 0.018], [x - 0.004, y + 0.100, z - 0.045], 0.0058, az ? 5 : 10); ay('#141518', M.DERI); ic.geo(new T.SphereGeometry(0.0235, az ? 8 : 14, az ? 5 : 9).scale(1, 1.18, 1).translate(x - 0.005, y + 0.118, z - 0.053)); if (!az) { ay('#e9e4d8', M.PLASTIK, K.IC); ic.kutu(x - 0.011, x + 0.001, y + 0.1452, y + 0.1462, z - 0.0585, z - 0.0475); }
  }
  // sağ alçak konsol: eşya gözü, sefer defteri, tutamak
  ay('#141518', M.HALI); { const q = onYuz(-0.55, 1.39, -0.10); ic.yKutu(-0.60, 1.402, q[2] - 0.040, 0.46, 0.016, 0.085, 0.006, 1); if (!az) { const m = new T.Matrix4().makeRotationY(0.22).setPosition(-0.52, 1.415, q[2] - 0.045); ay('#3b2c20', M.DERI); yk(m, 0, 0, 0, 0.21, 0.010, 0.075, 0.003); ay('#efe9da', M.KUMAS, K.YOK, D); yk(m, -0.004, 0.006, 0, 0.19, 0.004, 0.066, 0.001); ay('#2f5f9a', M.PLASTIK, K.YOK, D); ic.boru(nokta(m, -0.05, 0.012, -0.02), nokta(m, 0.07, 0.012, 0.018), 0.0036, 6); } }
  ay('#b98f55', M.SATEN); { const p = (t, h, o) => { const m = cerceve(t, h, 0.030 + o); return nokta(m, 0, 0, 0); }, n = az ? 5 : 10, L = [p(15.4, 0.06, 0)]; void n; ic.boru(L[0], p(17.6, 0.06, 0), 0.012, az ? 6 : 12); for (const t of [15.4, 17.6]) ic.boru(p(t, 0.06, 0), p(t, 0.06, -0.034), 0.010, az ? 5 : 8); }

  // ============================ KOLON, KOLLAR, PEDALLAR ============================
  const eks = (a, u = 0, v = 0) => [sx - u, sy - a * sk + v * ck, sz + a * ck + v * sk], nb = az ? 8 : 14; // direksiyon ekseni boyunca a (ileri), u sağa, v yukarı
  ay(KOYU, M.PLASTIK); ic.boru(eks(0.030), eks(0.062), 0.052, nb, 0.064); { const m = new T.Matrix4().makeRotationX(k).setPosition(...eks(0.125)); yk(m, 0, 0, 0, 0.128, 0.112, 0.130, 0.036, 4); }
  ay('#0e0f11', M.LASTIK); ic.boru(eks(0.185), eks(0.29), 0.058, nb, 0.070); ay('#24262b', M.PLASTIK); ic.boru(eks(0.27), [sx, tb - 0.01, sz + 0.44], 0.066, nb, 0.082);
  for (const [s, y] of [[1, 0.022], [-1, 0.016]]) { ay('#17181b', M.PLASTIK); ic.boru(eks(0.085, -s * 0.055, y), eks(0.078, -s * 0.155, y + 0.022), 0.0085, az ? 5 : 10, 0.0070); ay('#2b2d32', M.PLASTIK); ic.boru(eks(0.078, -s * 0.155, y + 0.022), eks(0.074, -s * 0.200, y + 0.032), 0.0115, az ? 5 : 10, 0.0100); if (!az) { ay('#d8dadd', M.PLASTIK, K.IC); const q = eks(0.066, -s * 0.180, y + 0.028); ic.yKutu(...q, 0.012, 0.003, 0.0015, 0.0006, 1); } }
  const pedal = (x, w, h, y, z, eg) => { const m = new T.Matrix4().makeRotationX(eg).setPosition(x, y, z); ay('#15161a', M.LASTIK); yk(m, 0, 0, 0, w, h, 0.016, 0.006); if (!az) { ay('#5b6067', M.SATEN); for (let i = -2; i <= 2; i++) yk(m, 0, i * h * 0.17, -0.0095, w * 0.82, 0.005, 0.004, 0.0015); } ay('#2a2c30', M.ALU_MAT); ic.boru([x, y - 0.01, z + 0.012], [x, y - 0.075, z + 0.10], 0.010, az ? 4 : 8); };
  pedal(ex - 0.150, 0.075, 0.190, tb + 0.105, ez + 0.905, 0.62); pedal(ex - 0.015, 0.110, 0.130, tb + 0.135, ez + 0.880, 0.55); { ay('#1b1c1f', M.LASTIK); const m = new T.Matrix4().makeRotationX(-0.5).setPosition(ex + 0.20, tb + 0.055, ez + 0.88); yk(m, 0, 0, 0, 0.115, 0.022, 0.26, 0.008); }

  // ============================ ŞOFÖR KOLTUĞU (havalı süspansiyon), kemer ============================
  const zS = ez - 0.200; const kk = koltukKur(ic, { x: ex, yT: tb, zS, az: true, renk: '#23262c', orta: '#31445c', dikis: DIKIS, vurgu: null, baslik: 'ayri', yanak: 1, genis: 0.52, sirtBoy: 0.62, egim: -0.12, yukselti: 0.165, ray: false, ortaMalz: [[0.9, 0], MALZ.KUMAS] }); void kk;
  ay('#1a1b1e', M.PLASTIK); ic.yKutu(ex, tb + 0.150, zS + 0.23, 0.44, 0.045, 0.44, 0.014, sg); ic.yKutu(ex, tb + 0.014, zS + 0.23, 0.40, 0.028, 0.46, 0.010, 1); ay('#0c0d0f', M.LASTIK); { const n = az ? 3 : 9, c = az ? 8 : 24; yuzeyOr(ic, n, c, (r, i) => { const t = r / (n - 1), f = i / c * Math.PI * 2, w = 1 - 0.10 * Math.abs(Math.sin(t * Math.PI * 4)), p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.4); return [ex + 0.175 * w * p(Math.cos(f)), tb + 0.026 + 0.105 * t, zS + 0.23 + 0.185 * w * p(Math.sin(f))]; }, { kapali: true }); }
  ay('#23262c', M.DERI); ic.yKutu(ex - 0.300, tb + 0.475, zS + 0.16, 0.052, 0.040, 0.31, 0.017, sg); ay('#1a1b1e', M.PLASTIK); ic.boru([ex - 0.300, tb + 0.47, zS + 0.02], [ex - 0.245, tb + 0.44, zS - 0.035], 0.014, az ? 5 : 8);
  { ay('#17181b', M.KUMAS, K.YOK, MALZ.ALCANTARA); const x = OLCU.IC_EN - 0.026, z = 4.80, w = 0.022; yuz(ic, [x, tb + 0.10, z - w], [x, tb + 1.10, z - w], [x, tb + 1.10, z + w], [x, tb + 0.10, z + w], [-1, 0, 0]); yuz(ic, [x, tb + 0.10, z + w], [x, tb + 1.10, z + w], [x + 0.02, tb + 1.10, z + w], [x + 0.02, tb + 0.10, z + w], [0, 0, 1]); ay('#1a1b1e', M.PLASTIK); ic.yKutu(x + 0.006, tb + 1.12, z, 0.034, 0.075, 0.066, 0.012, sg); ic.yKutu(x + 0.008, tb + 0.10, z, 0.050, 0.120, 0.080, 0.010, 1); ay('#c9ccd0', M.SATEN); ic.yKutu(x - 0.004, tb + 0.74, z, 0.010, 0.055, 0.040, 0.004, 1); ay('#c4161c', M.PLASTIK, K.YOK, D); ic.yKutu(ex - 0.262, tb + 0.330, zS + 0.075, 0.016, 0.050, 0.028, 0.004, 1); }

  // ============================ ÖN ÜST KASA, GÜNEŞ PERDESİ, DİKİZ AYNASI ============================
  const TV = OLCU.TAVAN, yK = 2.845, X = OLCU.ON_CAM_X, nx = az ? 8 : 24; let kx = Array.from({ length: nx + 1 }, (_, i) => X - 2 * X * i / nx);
  const kasa = (x, r) => { const t = (x / X) ** 2; return [[x, yK, onYuz(x, yK, -0.018)[2]], [x, yK - 0.004, 6.03 - 0.10 * t], [x, yK + 0.025, 5.985 - 0.10 * t], [x, yK + 0.20, 5.90 - 0.08 * t], [x, yK + 0.40, 5.72 - 0.04 * t], [x, TV + 0.002, 5.60]][r]; };
  yuzeyOr(ic, 6, nx + 1, (r, c) => kasa(kx[c], r), { bak: [0, 1.9, 4.6], boya: (r) => (r < 2 ? ay('#1b1c20', M.DOKULU) : ay('#b9b4a8', M.PLASTIK)) });
  for (const s of [1, -1]) { ay('#1b1c20', M.DOKULU); const L = [0, 1, 2, 3, 4, 5].map((r) => kasa(s * X, r)); const yan = (p) => { const x = s * (yanYuz(p[1]) - 0.014); return [x, p[1], Math.min(p[2], onYuz(x, p[1], -0.030)[2])]; }; for (let i = 0; i < 5; i++) ikiYuz(ic, L[i], L[i + 1], yan(L[i + 1]), yan(L[i]), [0, -0.6, -0.8]); }
  if (!az) { ay('#17181b', M.PLASTIK); const kz = (x, y, o = 0.0035) => { const t = (x / X) ** 2, u = (y - yK - 0.20) / 0.20; return [x, y, 5.90 - 0.08 * t + (-0.18 + 0.04 * t) * u - o]; }, kn = [0, -0.6, -0.8]; // kasanın yüzü üstünde nokta (kavisi izler, gömülmez)
    for (const s of [1, -1]) { for (let i = 0; i < 6; i++) { const p = (j) => s * (0.32 + 0.60 * j / 6), y = yK + 0.296; yuz(ic, kz(p(i), y), kz(p(i + 1), y), kz(p(i + 1), y + 0.008), kz(p(i), y + 0.008), kn); } const h = (f) => kz(s * 1.055 + Math.cos(f) * 0.060, yK + 0.300 + Math.sin(f) * 0.048, 0.004), m = kz(s * 1.055, yK + 0.300, 0.004), nn = 20; for (let i = 0; i < nn; i++) { const A = h(i / nn * Math.PI * 2), B = h((i + 1) / nn * Math.PI * 2); ic.ucgen(m, B, A, kn); } } ay('#0d1a2a', M.EKRAN, K.EKRAN); ic.yKutu(0, yK + 0.115, 5.930, 0.22, 0.052, 0.02, 0.004, 1); ay('#ffb03a', M.LED, K.IC); for (const x of [-0.07, -0.04, 0.04, 0.07]) ic.kutu(x - 0.010, x + 0.010, yK + 0.100, yK + 0.130, 5.916, 5.919); }
  // güneş perdesi: rulo + sarkan koyu tül
  { const z = 6.01, y = yK - 0.022; ay('#2a2c30', M.PLASTIK); ic.boru([1.10, y, z], [0.10, y, z], 0.017, az ? 6 : 12); ay('#1e2126', M.KUMAS, K.YOK, D); ikiYuz(ic, [1.08, y, z + 0.012], [0.12, y, z + 0.012], [0.12, y - 0.105, z + 0.014], [1.08, y - 0.105, z + 0.014], [0, 0, 1]); ay('#4a4d53', M.SATEN); ic.boru([1.09, y - 0.108, z + 0.014], [0.11, y - 0.108, z + 0.014], 0.006, az ? 5 : 8); }
  // dikiz aynası: yolcu salonunu gösterir; ayak kasadan iner, ucunda nazar boncuğu
  const aC = new T.Vector3(0.015, 2.335, ez + 1.135), aw = 0.370, ah = 0.128, hedef = new T.Vector3(0.028, -0.048, -1).normalize(), an = G.clone().sub(aC).normalize().add(hedef).normalize(), au = new T.Vector3(0, 1, 0).cross(an).normalize(), av = new T.Vector3().crossVectors(an, au), aM = new T.Matrix4().makeBasis(au, av, an).setPosition(aC);
  { const n = az ? 12 : 28, hal = (f, w, h) => { const p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.34); return [w / 2 * p(Math.cos(f)), h / 2 * p(Math.sin(f))]; }, kes = [[0.003, 0], [0.005, 0.008], [-0.004, 0.012], [-0.022, 0.006], [-0.032, -0.03]];
    ay('#121316', M.PLASTIK); yuzeyOr(ic, kes.length, n, (r, i) => { const [z, g] = kes[r], [x, y] = hal(i / n * Math.PI * 2, aw + g * 2, ah + g * 2); return [x, y, z]; }, { kapali: true, mat: aM, uc: 'son' });
    ay('#7c8a96', M.KROM); for (let i = 0; i < n; i++) { const a = hal(i / n * Math.PI * 2, aw, ah), b = hal((i + 1) / n * Math.PI * 2, aw, ah); ic.ucgen(nokta(aM, 0, 0, 0.0028), nokta(aM, a[0], a[1], 0.0028), nokta(aM, b[0], b[1], 0.0028), an.toArray()); }
    ay('#17181b', M.PLASTIK); for (const q of az ? [0] : [-0.055, 0.055]) ic.boru(nokta(aM, q, 0.01, -0.026), [aC.x - q * 0.5, yK - 0.002, aC.z - 0.030], 0.0085, az ? 5 : 8); ic.yKutu(aC.x, yK - 0.012, aC.z - 0.030, 0.13, 0.024, 0.055, 0.008, 1);
    if (!az) { const y0 = aC.y - ah / 2 - 0.012, z = aC.z - 0.004, d = new T.Vector3(G.x - aC.x, 0, G.z - z).normalize(), m = new T.Matrix4().lookAt(d, new T.Vector3(), new T.Vector3(0, 1, 0)).setPosition(aC.x, y0 - 0.068, z); ay('#8a6a3a', M.KUMAS, K.YOK, D); ic.boru([aC.x, y0 + 0.01, z], [aC.x, y0 - 0.048, z], 0.0012, 4); [['#12389a', 0.021], ['#f4f6f8', 0.0135], ['#3fa7e0', 0.0095], ['#0b0c10', 0.005]].forEach(([r, q], i) => { ay(r, M.PARLAK_SIYAH, K.YOK, D); ic.geo(new T.CylinderGeometry(q, q, 0.004 + i * 0.0012, 14).rotateX(Math.PI / 2), m); }); }
  }
  // mikrofon: sol ön köşeden uzanan ince boyunlu kol
  { const q = planOku(3.75), L = [[q[0] + 0.03, q[2] - 0.004, q[1] + 0.055], [q[0] + 0.02, q[2] + 0.115, q[1] + 0.045], [q[0] - 0.02, q[2] + 0.185, q[1] - 0.01], [q[0] - 0.055, q[2] + 0.180, q[1] - 0.075]], e = new T.CatmullRomCurve3(L.map((p) => new T.Vector3(...p))); ay('#15161a', M.PLASTIK); ic.geo(new T.TubeGeometry(e, az ? 5 : 16, 0.0042, az ? 4 : 8)); ic.boru(L[0], [L[0][0], L[0][1] + 0.018, L[0][2]], 0.014, az ? 6 : 14); ay('#0b0c0e', M.LASTIK); ic.boru(L[3], [L[3][0] - 0.012, L[3][1] - 0.006, L[3][2] - 0.030], 0.0125, az ? 6 : 14, 0.0150); }
  return { gosterge: { c: gC.clone().addScaledVector(gT.n, 0.0005), t: gT, w: gW, h: gH }, orta: { c: oC.clone().addScaledVector(oT.n, 0.0008), t: oT, w: oW, h: oH }, icAyna: { c: aC.clone().addScaledVector(an, 0.0034), u: au, v: av, n: an, w: aw, h: ah, kose: 0.34 } };
}
