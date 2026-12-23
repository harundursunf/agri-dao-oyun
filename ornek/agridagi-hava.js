// Ağrı Dağı'nın havası: zirveyi saran bulut şapkası (şehirden görünür), tepede savrulan kar, zirvenin kar bayrağı, aşağıda bulut denizi, dağ rüzgârı.
//   uzakKur(ek): bulut şapkası; 1 çizim. Küçük bir hacim gölgelendiricide adım adım okunur (üst üste binen yarı saydam katman yok); arazinin yüksekliğini dokudan bilir,
//     bu yüzden yamaca yumuşak oturur ve 24 bitlik derinliğin uzaktaki kabalığından etkilenmez. Kamera yaklaştıkça çevresindeki bulut açılır (içinden geçerken kesik görünmez).
//   kur(T): savrulan kar + kar bayrağı + uçuşan taneler tek örneklenmiş çizim; bulut denizi 1 çizim; rüzgâr sesi oyunun ses bağlamında, kodla üretilir.
// Işık eklemez, gök kubbesine ve sahne.fog'a dokunmaz: güneşi, sis rengini ve hava durumunu yalnız okur. Yağan kar kar.js'te, teker ve kayak tozu kar-tozu.js'te; burada yalnız rüzgârın yerden kaldırdığı kar var.
import * as THREE from './lib/three.module.js';
import { AGRIDAGI, AGRIDAGI_KUTU, gurultu, korunan, rastgele, smo } from './agridagi-yer.js';
import { HARITA_UFUK, HAVA_U } from './stiller/ortak.js';
// köşe gölgesi geçişi (GTAO) saydam gök katmanını katı cisim sanıp gökte dikey kenar bırakıyordu: o geçişte çizilmez (agridagi-buzul.js ile aynı)
const aoAtla = (ag) => { ag.onBeforeRender = (r, s, k, g, mal) => { if (mal?.isMeshNormalMaterial) { ag.userData.say = g.drawRange.count; g.setDrawRange(0, 0); } }; ag.onAfterRender = (r, s, k, g) => { if (ag.userData.say !== undefined) { g.setDrawRange(0, ag.userData.say); delete ag.userData.say; } }; };

const M = { x: AGRIDAGI.x, z: AGRIDAGI.z }; // yerel koordinatın kökü (büyük sayıda hassasiyet kaybolmasın); y mutlak metre
const RUZ = new THREE.Vector2(0.94, 0.34).normalize(); // rüzgâr batıdan doğuya (tendurek-buhar.js ile aynı yön)
const nefes = () => new Promise((r) => setTimeout(r, 0)), f1 = (v) => v.toFixed(1);
// gölgelendiriciler ilk görünüşte kareyi dondurmasın: önceden, arka planda derlenir (sahneye eklenmeden önce çağrılır)
const derle = async (ctx, sahne, nesne) => { if (!ctx?.renderer?.compileAsync || !ctx.kamera) return; try { await Promise.race([ctx.renderer.compileAsync(nesne, ctx.kamera, sahne), new Promise((r) => setTimeout(r, 4000))]); } catch { /* ilk çizimde derlenir */ } };

// ---------- ortak dokular: 3B gürültü (R yumuşak küme, G kabarık bulut) ve arazinin yüksekliği ----------
const YUK = { taban: 700, boy: 4500 }; let _ortak = null, _say = 0;
async function gurultuDokusu(S) {
  const D = new Uint8Array(S * S * S * 2), r = rastgele(4711), yon = (F) => { const g = new Float32Array(F * F * F * 3); for (let i = 0; i < g.length; i += 3) { const y = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - y * y); g[i] = Math.cos(a) * q; g[i + 1] = y; g[i + 2] = Math.sin(a) * q; } return g; };
  const F1 = 4, F2 = 8, F3 = 6, g1 = yon(F1), g2 = yon(F2), nok = new Float32Array(F3 * F3 * F3 * 3).map(() => r()), e = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const perlin = (g, F, x, y, z) => { // döşenebilir eğim gürültüsü
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = e(u), b = e(v), c = e(w); let t = 0;
    for (let n = 0; n < 8; n++) { const p = n & 1, q = (n >> 1) & 1, s = n >> 2, o = ((((k + s) % F) * F + ((j + q) % F)) * F + ((i + p) % F)) * 3; t += (g[o] * (u - p) + g[o + 1] * (v - q) + g[o + 2] * (w - s)) * (p ? a : 1 - a) * (q ? b : 1 - b) * (s ? c : 1 - c); }
    return t; };
  let t0 = performance.now(), n = 0;
  for (let k = 0; k < S; k++) {
    if (performance.now() - t0 > 7) { await nefes(); t0 = performance.now(); }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++, n += 2) {
      const x = i / S, y = j / S, z = k / S, a = perlin(g1, F1, x * F1, y * F1, z * F1) + 0.5 * perlin(g2, F2, x * F2, y * F2, z * F2);
      const X = x * F3, Y = y * F3, Z = z * F3, ci = Math.floor(X), cj = Math.floor(Y), ck = Math.floor(Z); let en = 9;
      for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) { const o = ((((ck + c + F3) % F3) * F3 + ((cj + b + F3) % F3)) * F3 + ((ci + d + F3) % F3)) * 3, ux = ci + d + nok[o] - X, uy = cj + b + nok[o + 1] - Y, uz = ck + c + nok[o + 2] - Z, m = ux * ux + uy * uy + uz * uz; if (m < en) en = m; }
      D[n] = Math.min(255, Math.max(0, (0.5 + a * 0.72) * 255)); D[n + 1] = Math.min(255, Math.max(0, (1 - Math.sqrt(en) * 0.95) * 255));
    }
  }
  const t = new THREE.Data3DTexture(D, S, S, S); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
function yerDokusu(h) { // dag.bin'in yarısı (90 m): uzak dağ ağının köşeleriyle aynı örnekler
  const b = AGRIDAGI_KUTU, nx = Math.ceil(b.nx / 2), nz = Math.ceil(b.nz / 2), D = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) D[j * nx + i] = Math.min(255, Math.max(0, Math.round((h[Math.min(b.nz - 1, j * 2) * b.nx + Math.min(b.nx - 1, i * 2)] - YUK.taban) / YUK.boy * 255)));
  const t = new THREE.DataTexture(D, nx, nz, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
function ortakAl(h, mobil) { // uzak bulut ve yakın parça aynı dokuları kullanır; son kullanan bırakınca silinir
  _say++; _ortak ??= (async () => ({ tG: await gurultuDokusu(mobil ? 32 : 48), tYer: yerDokusu(h) }))(); const bu = _ortak; let bitti = false;
  return { soz: bu, birak() { if (bitti) return; bitti = true; if (--_say <= 0) { _ortak = null; _say = 0; bu.then((o) => { o.tG.dispose(); o.tYer.dispose(); }); } } };
}
const YER_GLSL = (() => { const b = AGRIDAGI_KUTU, nx = Math.ceil(b.nx / 2), nz = Math.ceil(b.nz / 2), dx = b.dx * 2, dz = b.dz * 2, x0 = b.x0 - M.x, z0 = b.z0 - M.z, x1 = b.x1 - M.x, z1 = b.z1 - M.z; return `
uniform sampler2D tYer;
float yer(vec2 p) { // arazinin yüksekliği (m); kutunun dışında yumuşakça alçalır
  vec2 k = clamp(p, vec2(${f1(x0)}, ${f1(z0)}), vec2(${f1(x1)}, ${f1(z1)}));
  float h = texture2D(tYer, ((k - vec2(${f1(x0)}, ${f1(z0)})) / vec2(${f1(dx)}, ${f1(dz)}) + 0.5) / vec2(${f1(nx)}, ${f1(nz)})).r * ${f1(YUK.boy)} + ${f1(YUK.taban)};
  return h - length(p - k) * 0.25;
}`; })();

// ---------- ışık ve hava: güneşin yönü ve rengi, ortam, sis; hepsi sahneden okunur ----------
const _v = new THREE.Vector3(), _c = new THREE.Color(), SAFAK = new THREE.Color(1.0, 0.36, 0.17), SAFAK_GOLGE = new THREE.Color(0.40, 0.28, 0.39), AY = new THREE.Color(0.35, 0.45, 0.75);
const isikU = () => ({ uGunes: { value: new THREE.Vector3(0.4, 0.7, 0.5) }, uGun: { value: new THREE.Color(0.6, 0.58, 0.54) }, uOrtam: { value: new THREE.Color(0.55, 0.62, 0.7) }, uSis: { value: new THREE.Color(0.6, 0.66, 0.72) }, uSisY: { value: 2.6e-5 } });
function isikYaz(U, sahne, ctx, gece, kapali) {
  const gn = ctx?.o?.gunes ?? (isikYaz.gn?.parent ? isikYaz.gn : (isikYaz.gn = sahne.children.find((q) => q.isDirectionalLight))), ref = ctx?.o?.zaman?.ilk?.gunes || 3.4;
  if (gn) {
    _v.copy(gn.position).sub(gn.target.position).normalize(); U.uGunes.value.copy(_v); const yuk = Math.asin(Math.max(-1, Math.min(1, _v.y))) * 57.3, alcak = (1 - smo(3, 22, yuk)) * (1 - gece * gece), k = Math.min(1.1, gn.intensity / ref);
    U.uGun.value.copy(gn.color).lerp(SAFAK, alcak * 0.75).multiplyScalar(Math.max(k, alcak * 0.75) * 0.74 * (1 - 0.6 * kapali)); if (gece > 0.01) U.uGun.value.lerp(_c.copy(AY).multiplyScalar(0.05), gece);
    if (sahne.fog) { _c.copy(sahne.fog.color); const l = _c.r * 0.3 + _c.g * 0.59 + _c.b * 0.11; U.uOrtam.value.setRGB((_c.r + l) / 2, (_c.g + l) / 2, (_c.b * 1.5 + l * 0.5) / 2).lerp(SAFAK_GOLGE, alcak * 0.6 * (1 - kapali)); }
  }
  if (sahne.fog) { U.uSis.value.copy(sahne.fog.color); U.uSisY.value = sahne.fog.density ?? 2.6e-5; }
}
function havaOku(ctx) { // bugünkü hava; hava sistemi yoksa (stüdyo) yerdeki kardan tahmin
  const d = ctx?.hava?.durum?.(), kar = HAVA_U.kar?.value ?? 0;
  if (!d) return { ruzgar: 0.25 + 0.4 * kar, kapali: 0.55 * kar, yagan: 0, kis: kar };
  return { ruzgar: Number.isFinite(d.ruzgar) ? d.ruzgar : 0.25, kapali: Math.min(1, Math.max(d.bulutluluk ?? 0, d.tur === 'sis' ? 0.8 : 0)), yagan: d.tur === 'kar' ? 1 : 0, kis: Math.max(kar, d.mevsim === 'kis' ? 0.7 : 0) };
}
const IGN = 'float serp(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';

// ---------- 1) zirvenin bulut şapkası (şehirden görünen) ----------
const ORTA = { x: -150, z: -500 }, YARI = 5300, ALT = 3340, UST = 5350; // hacim: zirvenin çevresinde silindir (m)
export async function uzakKur(ek) {
  const { sahne, zemin, mobil, ctx } = ek, h = zemin.ekler?.find((e) => e.ad === 'dag')?.h; if (!h) return null;
  const doku = ortakAl(h, mobil), { tG, tYer } = await doku.soz, N = mobil ? 18 : 36, BUYU = mobil ? 1.09 : 1.04;
  const U = { ...isikU(), tG: { value: tG }, tYer: { value: tYer }, uKam: { value: new THREE.Vector3() }, uYakin: { value: 9000 }, uDelik: { value: 700 }, uOrtu: { value: 0.42 }, uAkis: { value: new THREE.Vector3() }, uGorun: { value: 1 }, uAdim: { value: mobil ? 190 : 150 }, uInce: { value: 0 }, uAcik: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.BackSide, toneMapped: false, fog: false, // renk ekran uzayında (bulut-gok.js gibi)
    vertexShader: `
uniform vec3 uKam; uniform float uYakin; varying vec3 vP;
void main() { // köşe kameraya doğru çekilir: ekrandaki yeri değişmez, derinliği hacmin en yakın noktası olur (önündeki ev, ağaç, tepe örter; dağın kendisini gölgelendirici hesaplar)
  vec3 d = position - uKam; vP = uKam + d * min(1.0, uYakin / length(d));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);
}`,
    fragmentShader: `
precision highp sampler3D;
uniform sampler3D tG; uniform vec3 uKam, uGunes, uGun, uOrtam, uSis, uAkis; uniform float uYakin, uDelik, uOrtu, uGorun, uAdim, uSisY, uInce, uAcik; varying vec3 vP;
${YER_GLSL}
${IGN}
const vec2 RZ = vec2(${RUZ.x.toFixed(4)}, ${RUZ.y.toFixed(4)}), ORT = vec2(${f1(ORTA.x)}, ${f1(ORTA.z)});
float yogun(vec3 p, bool ince) { // bulutun yoğunluğu 0..1; arazinin içindeyse -1
  vec2 o = p.xz - ORT; float r = length(o); if (r > ${f1(YARI)}) return 0.0;
  float a = p.y - yer(p.xz); if (a < -25.0) return -1.0;
  float rz = dot(o, RZ) / max(r, 400.0), arka = max(rz, 0.0); // rüzgâr altı (doğu): bulut orada kalın ve uzun
  vec3 q = vec3(p.x - uAkis.x, p.y + uAkis.z, p.z - uAkis.y);
  float L = texture(tG, q / 11500.0).r - 0.5;                 // bulutun toplandığı büyük bölgeler
  float tb = 3930.0 + 420.0 * L - uAcik * (300.0 - 170.0 * arka), kal = 210.0 + 950.0 * uOrtu * uOrtu + 240.0 * rz;  // açık havada buzulun altında ince kuşak, rüzgâr altında dağın omzundan sarkar: doruk ve buz örtüsü açık kalır
  if (p.y < tb - 90.0 || p.y > tb + kal * 1.5) return 0.0;
  float z = smoothstep(tb - 90.0, tb + 130.0, p.y) * smoothstep(-10.0, 150.0, a) * (1.0 - smoothstep(420.0 + 500.0 * arka, 1250.0 + 1300.0 * arka, a)) * (1.0 - smoothstep(${f1(YARI * 0.7)}, ${f1(YARI)}, r));
  float e = z * clamp(uOrtu * (1.0 + (0.38 + 0.22 * uAcik) * rz) + L * 1.15, 0.0, 1.0); if (e < 0.03) return 0.0;
  vec2 g = texture(tG, q * vec3(1.0, 1.6, 1.0) / 3900.0).rg; float n = g.r * 0.58 + g.g * 0.42, tv = tb + kal * (0.62 + 0.85 * g.g); // tepesi küme küme kabarır
  e *= 1.0 - smoothstep(mix(tb, tv, 0.35), tv, p.y);
  if (ince) { vec2 k = texture(tG, q * vec3(1.0, 1.35, 1.0) / 1270.0 + 0.37).rg; n -= (0.62 - k.g * 0.7 - k.r * 0.3) * 0.34;${mobil ? '' : ' if (uInce > 0.01) n -= (0.5 - texture(tG, q / 410.0 + 0.71).g) * 0.13 * uInce;'} }
  return smoothstep(0.0, 0.42 - 0.08 * uInce, n - 0.92 + e * 0.95);
}
void main() {
  vec3 d = normalize(vP - uKam); vec2 o = uKam.xz - ORT; float A = max(dot(d.xz, d.xz), 1e-6), B = dot(o, d.xz), C = dot(o, o) - ${f1(YARI * YARI)}, K = B * B - A * C; if (K < 0.0) discard;
  K = sqrt(K); float dy = abs(d.y) < 1e-4 ? 1e-4 : d.y, y0 = (${f1(ALT)} - uKam.y) / dy, y1 = (${f1(UST)} - uKam.y) / dy, t0 = max(max((-B - K) / A, min(y0, y1)), uDelik * 0.5), t1 = min((-B + K) / A, max(y0, y1)); if (t1 <= t0) discard;
  if (t0 > uYakin * 1.2) for (int i = 1; i < 6; i++) { vec3 p = uKam + d * mix(uYakin, t0, float(i) / 6.0); if (p.y < yer(p.xz) - 15.0) discard; } // aradaki sırt örtüyorsa
  float ds = uAdim, t = t0 + ds * ${mobil ? '(0.25 + 0.5 * serp(gl_FragCoord.xy))' : 'serp(gl_FragCoord.xy)'}, T = 1.0, on = pow(max(dot(d, uGunes), 0.0), 5.0); vec3 S = vec3(0.0);
  for (int i = 0; i < ${N}; i++) {
    if (t > t1 || T < 0.03) break; vec3 p = uKam + d * t; float q = yogun(p, true); if (q < 0.0) break;
    if (q > 0.004) {
      float s1 = yogun(p + uGunes * 190.0, false)${mobil ? '' : ', s2 = yogun(p + uGunes * 520.0, false)'}, tau = (s1 < 0.0 ? 0.8 : s1)${mobil ? ' * 1.7' : ' + (s2 < 0.0 ? 0.8 : s2) * 1.1'} + q * 0.35;
      float gn = exp(-tau * 1.55), al = 1.0 - exp(-q * smoothstep(uDelik * 0.5, uDelik * 1.7, t) * ds * 0.0052);
      vec3 c = uOrtam * (0.62 + 0.36 * smoothstep(3880.0 - 280.0 * uAcik, 4600.0 - 200.0 * uAcik, p.y) + 0.12 * (1.0 - q)) + uGun * (0.10 + gn * (0.86 + 1.1 * on));
      S += T * al * c; T *= 1.0 - al;
    }
    t += ds; ds *= ${BUYU.toFixed(3)};
  }
  float a = 1.0 - T; if (a < 0.004) discard; vec3 c = min(S / a, vec3(0.97));
  float k = uSisY * mix(1.0, 0.08, smoothstep(uKam.y + 200.0, uKam.y + 2200.0, 4300.0)) * t0, hv = 1.0 - exp(-t0 / 160000.0); // dağın sisi (stiller/ortak.js) + hafif hava pusu
  c = mix(c, uSis, max(1.0 - exp(-k * k), hv));
  gl_FragColor = vec4(c, a * uGorun);
  #include <colorspace_fragment>
}` });
  const g = new THREE.CylinderGeometry(YARI * 1.03, YARI * 1.03, UST - ALT, 28, 1); g.translate(ORTA.x, (ALT + UST) / 2, ORTA.z); g.computeBoundingSphere();
  const ag = new THREE.Mesh(g, m), grup = new THREE.Group(); ag.name = 'agridagi_bulut'; aoAtla(ag); ag.renderOrder = -5; ag.raycast = () => {}; grup.name = 'agridagi_bulut_grup'; grup.position.set(M.x, 0, M.z); grup.add(ag); await derle(ctx, sahne, grup); sahne.add(grup);
  const s = { t: 0, bekle: 0, hv: havaOku(ctx), ortu: null, kapali: 0 }, SOL = mobil ? [4600, 7200] : [3400, 6200]; // zirveye bu uzaklıkta bulut açılır (m): tepede bulut denizi ve savrulan kar başlar
  return { grup, U, get ortu() { return s.ortu; },
    guncelle(dt, kamera, gece = 0, saat = 12) {
      const dk = Math.min(dt, 0.25), k = kamera.position, x = k.x - M.x, z = k.z - M.z, uz = Math.hypot(x, z, (k.y - 4500) * 1.2); s.t += dk;
      if ((s.bekle -= dt) <= 0) { s.bekle = 1; s.hv = havaOku(ctx); }
      const V = s.hv, ogle = smo(10, 15, saat) * (1 - smo(18, 21, saat)), hedef = Math.min(0.95, 0.40 + 0.07 * ogle + 0.05 * V.kis + 0.42 * V.kapali + 0.09 * Math.sin(s.t / 173 + 0.6) + 0.05 * Math.sin(s.t / 61)); // açık havada seyrek; öğleden sonra biraz artar
      s.ortu = s.ortu === null ? hedef : s.ortu + (hedef - s.ortu) * Math.min(1, dk / 12); s.kapali += (V.kapali - s.kapali) * Math.min(1, s.t < 1 ? 1 : dk / 12);
      { const a = (1 - smo(0.30, 0.55, s.kapali)) * (1 - Math.min(1, gece)); HARITA_UFUK.value.set(1 + 0.215 * a, 1 + 0.185 * a, 1 + 0.14 * a); } // veri kenarındaki pus açık günde gökle aynı renk (stiller/ortak.js)
      const hiz = 3 + 6 * V.ruzgar; U.uAkis.value.x += RUZ.x * hiz * dk; U.uAkis.value.y += RUZ.y * hiz * dk; U.uAkis.value.z += 0.9 * dk; // çok yavaş akar, akarken biçimi de değişir
      const gor = smo(SOL[0], SOL[1], uz); ag.visible = gor > 0.01; if (!ag.visible) return;
      const ya = 1 - smo(7000, 15000, uz); U.uGorun.value = gor; U.uInce.value = ya; if (!mobil) U.uAdim.value = 150 - 58 * ya; U.uOrtu.value = s.ortu; U.uAcik.value = 1 - smo(0.08, 0.5, s.kapali); U.uKam.value.set(x, k.y, z); isikYaz(U, sahne, ctx, gece, s.kapali);
      const yan = Math.max(0, Math.hypot(x - ORTA.x, z - ORTA.z) - YARI * 1.03), dik = Math.max(0, ALT - k.y, k.y - UST); U.uYakin.value = Math.max(250, Math.hypot(yan, dik) * 0.97);
    },
    birak() { grup.removeFromParent(); g.dispose(); m.dispose(); doku.birak(); } };
}

// ---------- 2) savrulan kar, kar bayrağı, uçuşan taneler (tek çizim) ----------
const KR = { x0: 10900, x1: 18100, z0: -24300, z1: -17100 }; // yüksek bölgenin yüksekliği köşe gölgelendiricisine birebir verilir (kar şeritleri yere oturur)
function savrulmaKur(T, tG) {
  const { h, mobil, zemin } = T, b = AGRIDAGI_KUTU, i0 = Math.round((KR.x0 - b.x0) / b.dx), j0 = Math.round((KR.z0 - b.z0) / b.dz), n = Math.round((KR.x1 - KR.x0) / b.dx) + 1, nz = Math.round((KR.z1 - KR.z0) / b.dz) + 1, D = new Float32Array(n * nz);
  for (let j = 0; j < nz; j++) D.set(h.subarray((j + j0) * b.nx + i0, (j + j0) * b.nx + i0 + n), j * n);
  const tIri = new THREE.DataTexture(D, n, nz, THREE.RedFormat, THREE.FloatType); tIri.needsUpdate = true; // R32F: süzmesiz okunur, üçgen ara değeri gölgelendiricide
  // sırtlar: rüzgâr üstü düz ya da alçak, rüzgâr altı dik inen yerler; kar tülü buradan uçar
  const Y = (x, z) => zemin.y(x, z), r = rastgele(909), A = [];
  for (let j = 4; j < nz - 4; j += 2) for (let i = 4; i < n - 4; i += 2) { const y = D[j * n + i]; if (y < 3960) continue; const x = b.x0 + (i + i0) * b.dx, z = b.z0 + (j + j0) * b.dz, on = Y(x - RUZ.x * 90, z - RUZ.y * 90) - y, in_ = y - Y(x + RUZ.x * 110, z + RUZ.y * 110); if (on < 6 && in_ > 38 && in_ - on > 48 && !korunan(x, z, 25)) A.push([x, z, y, in_ - on + (y - 3960) * 0.05]); }
  A.sort((p, q) => q[3] - p[3]); const SIRT = []; for (const a of A) { if (SIRT.length >= (mobil ? 14 : 34)) break; if (SIRT.every((q) => Math.hypot(q[0] - a[0], q[1] - a[1]) > 230)) SIRT.push(a); }
  const aA = [], aB = [], ek = (a, c) => { aA.push(...a); aB.push(...c); }, SERIT = mobil ? 56 : 210, TANE = mobil ? 60 : 200, BAY = mobil ? 7 : 16;
  for (let q = 0; q < SERIT; q++) { const iri = q % 6 === 0; ek([r(), r(), r(), 0], iri ? [20 + r() * 18, 1.2 + r() * 1.4, 0.6, r()] : [7 + r() * 13, 0.22 + r() * 0.5, 1, r()]); } // tür 0: yere yakın şerit; altıda biri büyük tül
  for (const [x, z, y] of SIRT) for (let q = 0; q < (mobil ? 1 : 2); q++) { const u = (r() - 0.5) * 70, px = x - RUZ.y * u, pz = z + RUZ.x * u; ek([px - M.x, Y(px, pz), pz - M.z, 1], [90 + r() * 150, 2 + r() * 3, 15 + r() * 22, r()]); } // tür 1: sırttan uçan kar tülü
  for (let q = 0; q < BAY; q++) { const u = ((q + 0.5) / BAY - 0.5) * 210 + (r() - 0.5) * 14, px = M.x + RUZ.x * (22 + r() * 30) - RUZ.y * u, pz = M.z + RUZ.y * (22 + r() * 30) + RUZ.x * u; ek([px - M.x, Y(px, pz), pz - M.z, 2], [260 + r() * 380 * (1 - Math.abs(u) / 160), 5 + r() * 6, 34 + r() * 40, r()]); } // tür 2: zirvenin kar bayrağı
  for (let q = 0; q < TANE; q++) ek([r(), r(), r(), 3], [0.16 + r() * 0.5, 0.008 + r() * 0.012, 1, r()]); // tür 3: uçuşan taneler
  const SEG = mobil ? 6 : 10, P = [], I = []; for (let i = 0; i <= SEG; i++) { P.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(aA), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(aB), 4)); g.instanceCount = aA.length / 4;
  const U = { ...isikU(), tG: { value: tG }, tIri: { value: tIri }, uKam: { value: new THREE.Vector3() }, uAkis: { value: new THREE.Vector2() }, uZaman: { value: 0 }, uYerde: { value: 0 }, uTul: { value: 0 }, uTane: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: `
uniform sampler2D tIri; uniform vec3 uKam; uniform vec2 uAkis; uniform float uZaman, uYerde, uTul, uTane;
attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB; varying vec4 vC; varying float vUst;
const vec2 RZ = vec2(${RUZ.x.toFixed(4)}, ${RUZ.y.toFixed(4)}); const float L = ${mobil ? '70.0' : '96.0'}, K = 22.0;
float yer(vec2 p) { // Izgara.yukseklik ile aynı üçgenler
  vec2 f = clamp((p - vec2(${(b.x0 + i0 * b.dx - M.x).toFixed(3)}, ${(b.z0 + j0 * b.dz - M.z).toFixed(3)})) / vec2(${b.dx.toFixed(6)}, ${b.dz.toFixed(6)}), vec2(0.0), vec2(${(n - 1.001).toFixed(3)}, ${(nz - 1.001).toFixed(3)})); ivec2 i = ivec2(floor(f)); vec2 t = f - vec2(i);
  float a = texelFetch(tIri, i, 0).r, b = texelFetch(tIri, i + ivec2(1, 0), 0).r, c = texelFetch(tIri, i + ivec2(0, 1), 0).r, d = texelFetch(tIri, i + ivec2(1, 1), 0).r;
  return t.x + t.y <= 1.0 ? a + (b - a) * t.x + (c - a) * t.y : d + (c - d) * (1.0 - t.x) + (b - d) * (1.0 - t.y);
}
void main() {
  float s = position.x, v = position.y, tur = aA.w, f = aB.w, boy = aB.x, en = aB.y, al = 0.0, acik = 1.0; vec2 yan = vec2(-RZ.y, RZ.x); vec3 c, tg = vec3(RZ.x, 0.0, RZ.y);
  if (tur < 0.5) {
    vec2 rel = mod(aA.xy * L + uAkis * (0.75 + 0.5 * aA.z) - uKam.xz, L) - 0.5 * L;
    vec2 q = uKam.xz + rel + RZ * (s - 0.5) * boy + yan * (sin(s * 4.6 + uZaman * 1.9 + f * 6.28) * 0.45 + sin(s * 10.0 - uZaman * 3.1 + f * 21.0) * 0.16) * min(1.0, 0.4 + en);
    float h = yer(q); tg = normalize(vec3(RZ.x, (yer(q + RZ * 2.0) - h) * 0.5, RZ.y)); en *= 0.55 + 0.85 * s;
    c = vec3(q.x, h + 0.08 + en * 0.55 + 0.35 * s * en, q.y);
    float om = fract(uZaman / (1.9 + 2.2 * f) + f * 7.3); al = sin(3.1416 * om) * uYerde * aB.z * (1.0 - smoothstep(0.30, 0.49, length(rel) / L)) * smoothstep(3760.0, 3960.0, h);
  } else if (tur < 2.5) {
    float w = (sin(s * 4.3 - uZaman * 0.8 + f * 6.28) * 0.55 + sin(s * 9.5 - uZaman * 1.7 + f * 17.0) * 0.25) * s; en = mix(aB.y, aB.z, pow(s, 0.75)); boy *= 0.7 + 0.45 * uTul;
    c = aA.xyz; c.xz += RZ * boy * s + yan * w * en * 0.9; c.y += en * 0.55 + boy * (0.13 * s - 0.15 * s * s) + w * en * 0.35;
    tg = normalize(vec3(RZ.x, 0.13 - 0.30 * s, RZ.y)); vec3 e = uKam - aA.xyz; e.xz -= RZ * clamp(dot(e.xz, RZ), 0.0, boy); al = uTul * (tur > 1.5 ? 0.95 : 0.8) * smoothstep(45.0, 170.0, length(e)); // kamera tülün dibindeyken şerit bükülür: söner, yerini yakın şeritler alır
  } else {
    vec3 rel = mod(aA.xyz * K + vec3(uAkis.x, -uZaman * 0.8, uAkis.y) * vec3(1.0 + 0.5 * f, 1.0, 1.0 + 0.5 * f) - uKam, K) - 0.5 * K; c = uKam + rel; c.y += sin(uZaman * 2.3 + f * 40.0) * 0.3; c.xz += RZ * (s - 0.5) * boy; tg = normalize(vec3(RZ.x, -0.06, RZ.y));
    float ust = c.y - yer(c.xz); al = uTane * (1.0 - smoothstep(0.32, 0.49, length(rel) / K)) * smoothstep(0.0, 0.1, ust) * (1.0 - 0.7 * smoothstep(1.0, 9.0, ust));
  }
  vec3 bak = uKam - c; float uz = max(length(bak), 0.01); vec3 yn = cross(tg, bak / uz); float sn = length(yn); yn /= max(sn, 0.001);
  if (tur > 2.5) en = max(en, uz * 0.0011); // tane bir noktadan ince olmasın (titremesin)
  vec3 p = c + yn * v * en; if (tur < 0.5) p.y = max(p.y, yer(p.xz) + 0.05); else if (tur < 2.5) acik = (p.y - yer(p.xz)) / (1.0 + 0.22 * en);
  al *= smoothstep(0.05, 0.35, sn) * (tur < 0.5 ? smoothstep(1.6, 6.0, uz) : tur < 2.5 ? smoothstep(12.0, 75.0, uz) : smoothstep(0.9, 2.6, uz));
  vA = vec4(s, v, al, tur); vB = vec4(boy, en, f, acik); vC = vec4(p - uKam, uz); vUst = yn.y * v; // şeridin göğe bakan yanı +
  gl_Position = al < 0.003 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `
precision highp sampler3D;
uniform sampler3D tG; uniform vec3 uGunes, uGun, uOrtam, uSis; uniform float uZaman, uSisY; varying vec4 vA; varying vec4 vB; varying vec4 vC; varying float vUst;
void main() {
  float s = clamp(vA.x, 0.0, 1.0), v = clamp(vA.y, -1.0, 1.0), a = max(vA.z, 0.0), kn = max(0.0, 1.0 - v * v), n = 0.5; // sınırla: kenar yumuşatmada ara değer taşar, pow/sqrt NaN verip nokta nokta parlar
  if (vA.w < 0.5) { // yerde akan şerit: rüzgâr boyunca uzayan lifler
    n = texture(tG, vec3(s * vB.x / 26.0 - uZaman * 0.16, v * vB.y * 0.16 + vB.z * 5.0, vB.z * 3.0 + uZaman * 0.05)).r;
    a *= kn * kn * smoothstep(0.0, 0.25, s) * (1.0 - smoothstep(0.5, 1.0, s)) * smoothstep(0.28, 0.66, n);
  } else if (vA.w < 2.5) { // sırttan uçan tül: kökte sık, uca doğru dağılır
    float w = s * vB.x, y = v * vB.y; vec2 k = texture(tG, vec3((w - uZaman * 17.0) / 620.0, y / 260.0 + vB.z * 5.0, vB.z * 3.0 + uZaman * 0.03)).rg; float k2 = mix(texture(tG, vec3((w - uZaman * 21.0) / 210.0, y / 95.0 + vB.z * 9.0, uZaman * 0.06)).r, 0.5, smoothstep(900.0, 3500.0, vC.w)); // ince dalga uzakta söner (nokta nokta titreşmesin)
    n = k.r * 0.6 + k2 * 0.4; a *= kn * sqrt(kn) * smoothstep(0.0, 0.05, s) * pow(1.0 - s, 1.25) * smoothstep(0.30 + 0.16 * s, 0.68 + 0.1 * s, n) * smoothstep(0.0, 1.0, vB.w);
  } else a *= kn * (1.0 - abs(2.0 * s - 1.0));
  if (a < 0.004) discard;
  vec3 d = vC.xyz / vC.w; float on = pow(max(dot(d, uGunes), 0.0), 4.0);
  float ay = smoothstep(-0.75, 0.55, vUst + (n - 0.5) * 0.9); // üstü güneşte parlak, altı mavi gölgeli: karın üstünde de seçilir
  vec3 c = min(mix(uOrtam * vec3(0.78, 0.85, 0.94), uOrtam * 0.88 + uGun * 0.55, ay) + uGun * 0.6 * on, vec3(0.97)); float k = uSisY * vC.w; c = mix(c, uSis, 1.0 - exp(-k * k));
  gl_FragColor = vec4(c, min(a, 0.9) * exp(-k * k * 0.7));
  #include <colorspace_fragment>
}` });
  const ag = new THREE.Mesh(g, m); ag.name = 'agridagi_savrulan_kar'; aoAtla(ag); ag.frustumCulled = false; ag.renderOrder = 2; ag.raycast = () => {};
  return { ag, U, sirt: SIRT.length, birak() { g.dispose(); m.dispose(); tIri.dispose(); } };
}

// ---------- 3) bulut denizi: 2. kamptan yukarıda, ara sıra (tek çizim) ----------
const DZ = { ust: 2960, kal: 460 };
function denizKur(T, o) {
  const N = T.mobil ? 7 : 15, U = { ...isikU(), tG: { value: o.tG }, tYer: { value: o.tYer }, uKam: { value: new THREE.Vector3() }, uVar: { value: 0 }, uOrtu: { value: 0.6 }, uAkis: { value: new THREE.Vector2() }, uDegis: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'varying vec3 vP; uniform vec3 uKam; void main() { vP = vec3(position.x + uKam.x, position.y, position.z + uKam.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
precision highp sampler3D;
uniform sampler3D tG; uniform vec3 uKam, uGunes, uGun, uOrtam, uSis; uniform vec2 uAkis; uniform float uVar, uOrtu, uDegis, uSisY; varying vec3 vP;
${YER_GLSL}
${IGN}
float kabar(vec2 p, float ay) { vec2 q = p - uAkis; float n = texture(tG, vec3(q / 15000.0, uDegis)).r * 0.46 + texture(tG, vec3(q / 5200.0, uDegis * 1.7 + 0.3)).g * 0.31; if (ay < 0.02) return n + 0.115; vec2 k = texture(tG, vec3(q / 1700.0, uDegis * 3.0 + 0.6)).rg; return n + mix(0.115, k.g * 0.15 + k.r * 0.08, ay); } // 0..1 bulut tepesinin yüksekliği
void main() {
  vec3 d = normalize(vP - uKam); if (d.y > -0.004) discard;
  float t = (${f1(DZ.ust)} - uKam.y) / d.y; if (t > 33000.0) discard;
  float boy = min(${f1(DZ.kal)} / -d.y, ${T.mobil ? '2400.0' : '3600.0'}), ds = boy / ${f1(N)}, ay = 1.0 - smoothstep(5000.0, 14000.0, t), es = 0.60 - 0.42 * uOrtu, dus = ds * -d.y, tt = t + ds * (0.41 + 0.18 * serp(gl_FragCoord.xy)), T = 1.0, top = 0.0, tn = 0.0; vec2 tp = vec2(0.0);
  for (int i = 0; i < ${N}; i++) { // bulutun içinde kısa yürüyüş: kenarlar yumuşak, öndeki kabartı arkadakini örter; ışık yalnız ortalama noktada hesaplanır
    vec3 q = uKam + d * tt; float n = kabar(q.xz, ay), b = smoothstep(es, es + 0.40, n), yg = clamp((${f1(DZ.ust - DZ.kal)} + ${f1(DZ.kal)} * b - q.y + dus * 0.5) / (dus + 80.0), 0.0, 1.0) * smoothstep(0.0, 0.06, b), al = T * (1.0 - exp(-yg * ds / 85.0));
    top += al; tn += al * n; tp += al * q.xz; T *= 1.0 - (al / T); if (T < 0.03) break; tt += ds;
  }
  float a = 1.0 - T; if (a < 0.004) discard; tn /= top; tp /= top;
  a *= smoothstep(20.0, 330.0, ${f1(DZ.ust - DZ.kal * 0.5)} - yer(tp) + (tn - 0.5) * 500.0); // dağın eteğine yumuşak değer
  a *= uVar * (1.0 - smoothstep(24000.0, 33000.0, t)); if (a < 0.004) discard;
  vec2 g = uGunes.xz / max(length(uGunes.xz), 0.05); float s1 = kabar(tp + g * 420.0, ay), s2 = kabar(tp + g * 1100.0, ay * 0.5), isk = clamp(0.56 + (tn - s1) * 3.6 + (tn - s2) * 1.5, 0.0, 1.1);${T.mobil ? '' : ' if (ay > 0.02) isk = clamp(isk + (tn - kabar(tp + g * 130.0, ay)) * 4.0 * ay, 0.0, 1.1);'}
  vec3 c = uOrtam * (0.54 + 0.55 * smoothstep(0.25, 0.8, tn)) + uGun * (0.06 + 0.80 * isk); float k = uSisY * t; c = mix(min(c, vec3(0.97)), uSis, max(1.0 - exp(-k * k), 1.0 - exp(-t / 34000.0)));
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}` });
  const P = [0, DZ.ust, 0], I = [], S = 40, H = [900, 2600, 7000, 16000, 34000]; H.forEach((r) => { for (let i = 0; i < S; i++) { const a = i / S * Math.PI * 2; P.push(Math.cos(a) * r, DZ.ust, Math.sin(a) * r); } });
  for (let i = 0; i < S; i++) { const j = (i + 1) % S; I.push(0, 1 + j, 1 + i); for (let k = 0; k < H.length - 1; k++) { const a = 1 + k * S + i, b = 1 + k * S + j; I.push(a, b, a + S, b, b + S, a + S); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const ag = new THREE.Mesh(g, m); ag.name = 'agridagi_bulut_denizi'; aoAtla(ag); ag.frustumCulled = false; ag.renderOrder = -6; ag.raycast = () => {}; ag.visible = false;
  return { ag, U, birak() { g.dispose(); m.dispose(); } };
}

// ---------- 4) ses: hamleli dağ rüzgârı, zirvede uğultu ve ıslık, savrulan karın hışırtısı ----------
// ses.js 2.900 m üstünde kendi rüzgârını (280–670 Hz) zaten çalar; burada onun altı (uğultu) ve üstü (ıslık, hışırtı) ile hamleler eklenir, aynı bant iki kez binmez.
// Kazançlar kısa vadeli verilir: oyun durur ya da bölge güncellenmez olursa (iç mekân, ışınlanma) ses 1,5 saniyede kendiliğinden söner.
export function dagSesi(ctx) {
  let ac = null, d = null, bekle = 0, sus = 0, t = 0;
  const kapat = () => { if (!d) return; for (const s of d.kaynak) { try { s.stop(); } catch {} } for (const x of d.hepsi) { try { x.disconnect(); } catch {} } d = null; ac = null; };
  const kur = (b) => {
    ac = b.ctx; const hepsi = [], kaynak = [], al = (x) => (hepsi.push(x), x);
    const kay = (hiz) => { const s = al(ac.createBufferSource()); s.buffer = b.gurultu; s.loop = true; s.playbackRate.value = hiz; s.start(0, Math.random() * 1.6); kaynak.push(s); return s; };
    const kol = (s, tip, f, q) => { const flt = al(ac.createBiquadFilter()), g = al(ac.createGain()); flt.type = tip; flt.frequency.value = f; flt.Q.value = q; g.gain.value = 0; s.connect(flt); flt.connect(g); g.connect(b.ana); return { f: flt, g }; };
    const s1 = kay(0.47), s2 = kay(0.91); d = { hepsi, kaynak, ugultu: kol(s1, 'lowpass', 110, 1.1), hamle: kol(s1, 'bandpass', 210, 0.9), islik: kol(s2, 'bandpass', 980, 8), hisir: kol(s2, 'highpass', 3600, 0.5) };
  };
  const ver = (x, kaz, frek, s = 0.3) => { const z = ac.currentTime, g = x.g.gain; g.cancelScheduledValues(z); g.setTargetAtTime(kaz, z, s); g.setTargetAtTime(0, z + 1.5, 0.35); if (frek) x.f.frequency.setTargetAtTime(frek, z, s); };
  return {
    get dugum() { return d?.hepsi.length ?? 0; }, kapat,
    guncelle(dt, D, ruzgar, hamle, savrulma) {
      t += dt; if ((bekle -= dt) > 0) return; bekle = 0.1; // saniyede 10 kez yeter
      const yuk = smo(3200, 4900, D.ky), acik = !ctx?.ses?.sessiz && yuk > 0.01 && D.kip !== 'balon'; // balonun kendi rüzgârı var (kipler/balon.js)
      if (!acik) { if (d && (sus += 0.1) > 2.5) { kapat(); sus = 0; } return; } sus = 0; // verilen kazanç kendiliğinden söner, sonra düğümler kapanır
      const b = ctx?.ses?.baglam; if (!b?.ctx || !b.gurultu || b.ctx.state === 'closed') { if (d) kapat(); return; } if (d && ac !== b.ctx) kapat(); if (!d) { try { kur(b); } catch (h) { console.warn('dağ rüzgârı sesi', h); kapat(); return; } }
      const zirve = 1 - smo(120, 900, Math.hypot(D.kx - M.x, D.kz - M.z, D.ky - 5114)), kabin = D.kip === 'arac' || D.kip === 'arazi' ? 0.45 : 1, guc = yuk * (0.45 + 0.75 * Math.min(1, ruzgar)) * kabin, hm = hamle, h2 = 0.7 + 0.45 * gurultu(t * 0.41, 7.7);
      ver(d.ugultu, guc * (0.10 + 0.13 * zirve) * (0.55 + 0.6 * hm), 85 + 60 * hm); ver(d.hamle, guc * 0.075 * hm * hm, 170 + 120 * hm);
      ver(d.islik, guc * guc * (0.012 + 0.030 * zirve) * Math.max(0, hm - 0.45) * h2, 760 + 420 * hm + 90 * gurultu(t * 0.9, 3.3), 0.45); ver(d.hisir, kabin * savrulma * 0.011 * hm * h2, 3200 + 900 * hm);
    },
  };
}

// ---------- yakın parça ----------
export async function kur(T) {
  const { ctx, sahne, mobil, h } = T; if (!h) return {};
  const doku = ortakAl(h, mobil), o = await doku.soz; await nefes(); const sv = savrulmaKur(T, o.tG); await nefes(); const dz = denizKur(T, o), ses = dagSesi(ctx);
  const grup = new THREE.Group(); grup.name = 'agridagi_hava'; grup.position.set(M.x, 0, M.z); grup.add(sv.ag, dz.ag); dz.ag.visible = true; await derle(ctx, sahne, grup); dz.ag.visible = false;
  const s = { bekle: 0, hv: havaOku(ctx), ruz: null, hamle: 0.7, kapali: 0, deniz: 0 };
  return { grup, ses, sirt: sv.sirt, get deniz() { return s.deniz; }, get hamle() { return s.hamle; },
    guncelle(dt, D) {
      const dk = Math.min(dt, 0.25), t = D.t; if ((s.bekle -= dt) <= 0) { s.bekle = 1; s.hv = havaOku(ctx); }
      const V = s.hv, gec = Math.min(1, dk / 6); if (s.ruz === null) { s.ruz = V.ruzgar; s.kapali = V.kapali; } s.ruz += (V.ruzgar - s.ruz) * gec; s.kapali += (V.kapali - s.kapali) * gec;
      s.hamle = Math.min(1.1, Math.max(0.25, 0.68 + 0.42 * gurultu(t * 0.17, 1.5) + 0.22 * gurultu(t * 0.53, 8.2))); // hamle görüntüde ve seste aynı anda gelir
      const guc = Math.min(1, 0.34 + 0.55 * s.ruz + 0.30 * V.kis) , dunyaUz = Math.hypot(D.kx - M.x, D.kz - M.z, D.ky - 4600), yerde = guc * smo(3700, 3980, D.ky) * (0.45 + 0.65 * s.hamle), tul = Math.min(1, guc * (0.85 + 0.5 * s.hamle)) * (1 - smo(6500, 9000, dunyaUz));
      ses.guncelle(dt, D, s.ruz, s.hamle, yerde);
      sv.ag.visible = tul > 0.01 || yerde > 0.01;
      if (sv.ag.visible) { const U = sv.U, hiz = 7 + 13 * s.ruz + 4 * s.hamle; U.uZaman.value += dk; U.uAkis.value.x += RUZ.x * hiz * dk; U.uAkis.value.y += RUZ.y * hiz * dk; U.uYerde.value = yerde; U.uTul.value = tul; U.uTane.value = Math.min(1, yerde * 1.1) * (1 - 0.65 * V.yagan); U.uKam.value.set(D.kx - M.x, D.ky, D.kz - M.z); isikYaz(U, sahne, ctx, D.gece, s.kapali); }
      // bulut denizi: açık havada yaklaşık dokuz dakikada bir, üç dakika kadar; sabah, kışın ve kapalı havada daha sık
      const eg = Math.min(1, 0.55 * smo(4, 5.5, D.saat) * (1 - smo(8.5, 11, D.saat)) + 0.9 * s.kapali + 0.2 * V.kis), dal = 0.5 + 0.5 * Math.sin(t * 6.2832 / 560 + 1.2), hedef = smo(0.48 - 0.4 * eg, 0.8 - 0.4 * eg, dal);
      s.deniz = t < 1 ? hedef : s.deniz + (hedef - s.deniz) * Math.min(1, dk / 15); const gor = s.deniz * smo(DZ.ust + 450, DZ.ust + 1050, D.ky); dz.ag.visible = gor > 0.01;
      if (dz.ag.visible) { const U = dz.U; dz.ag.position.set(D.kx - M.x, 0, D.kz - M.z); U.uKam.value.set(D.kx - M.x, D.ky, D.kz - M.z); U.uVar.value = gor; U.uOrtu.value = Math.min(1, 0.42 + 0.3 * s.deniz + 0.3 * s.kapali); U.uAkis.value.x += RUZ.x * 5 * dk; U.uAkis.value.y += RUZ.y * 5 * dk; U.uDegis.value += dk * 0.0011; isikYaz(U, sahne, ctx, D.gece, s.kapali); }
    },
    birak() { ses.kapat(); grup.removeFromParent(); sv.birak(); dz.birak(); doku.birak(); } };
}
