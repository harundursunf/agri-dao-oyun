// Saray çevresinin eşya ve malzeme takımı: döner çerçeve (Cer), oturma grupları, çay takımı, şemsiye, fener, ışık dizisi, ağaç.
// saray-cevre.js, saray-kafe.js ve saray-kale.js kullanır. Bütün ağlar dünya koordinatında, malzeme başına tek çizim.
import * as THREE from './lib/three.module.js';
import { Ag, C, OLCEK, Yuz, donel, rastgele, tuval, tasTakimi } from './saray-ag.js';
import { doku } from './varlik.js';
export { Ag, C, OLCEK, Yuz, donel, rastgele };

export const R = { ahsap: C(0.30, 0.165, 0.085), ahsapKoyu: C(0.115, 0.062, 0.036), ahsapAcik: C(0.46, 0.30, 0.17), celik: C(0.42, 0.44, 0.45), koyu: C(0.035, 0.036, 0.038), krem: C(0.70, 0.60, 0.44), kiremit: C(0.40, 0.10, 0.055), yastik: C(0.44, 0.075, 0.055), yastik2: C(0.10, 0.19, 0.22), hardal: C(0.52, 0.30, 0.06), beyaz: C(0.72, 0.71, 0.68), cay: C(0.36, 0.055, 0.015), bakir: C(0.52, 0.20, 0.09), bordur: C(0.40, 0.38, 0.35) };
export const yayDuz = (t) => t * t * (3 - 2 * t);

// (a sağ, b yukarı, c ön) çerçevesi; yon: önün dünya açısı atan2(dx, dz)
export class Cer {
  constructor(x, y, z, yon = 0) { this.x = x; this.y = y; this.z = z; this.yon = yon; this.c = Math.cos(yon); this.s = Math.sin(yon); }
  P(a, b, c) { return [this.x + a * this.c + c * this.s, this.y + b, this.z - a * this.s + c * this.c]; }
  yerel(x, z) { const dx = x - this.x, dz = z - this.z; return [dx * this.c - dz * this.s, dx * this.s + dz * this.c]; }
  alt(a, b, c, yon = 0) { const p = this.P(a, b, c); return new Cer(p[0], p[1], p[2], this.yon + yon); }
  yuz(a0, c0, a1, c1, b = 0) { const p = this.P(a0, 0, c0), q = this.P(a1, 0, c1); return new Yuz(p[0], p[2], q[0], q[2], this.y + b); }
  kutu(ag, a0, b0, c0, a1, b1, c1, r, { ust = true, alt = false, ustRenk = r } = {}) {
    const p = (a, b, c) => this.P(a, b, c), A = p(a0, b0, c1), B = p(a1, b0, c1), Cc = p(a1, b1, c1), D = p(a0, b1, c1), E = p(a1, b0, c0), F = p(a0, b0, c0), G = p(a0, b1, c0), H = p(a1, b1, c0);
    ag.dortgen(A, B, Cc, D, r); ag.dortgen(E, F, G, H, r); ag.dortgen(B, E, H, Cc, r); ag.dortgen(F, A, D, G, r); if (ust) ag.dortgen(D, Cc, H, G, ustRenk); if (alt) ag.dortgen(F, E, B, A, r);
  }
  // iki nokta arasında kare kesitli çubuk
  cubuk(ag, p, q, k, r) { cubukD(ag, this.P(...p), this.P(...q), k, r); }
}
export function cubukD(ag, A, B, k, r) {
  const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), y = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), s = new THREE.Vector3().crossVectors(d, y).normalize().multiplyScalar(k), u = new THREE.Vector3().crossVectors(s, d).normalize().multiplyScalar(k);
  const q = (P, i, j) => [P[0] + s.x * i + u.x * j, P[1] + s.y * i + u.y * j, P[2] + s.z * i + u.z * j]; for (const [i, j, m, n] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) ag.dortgenYon(q(A, i, j), q(A, m, n), q(B, m, n), q(B, i, j), r, [s.x * (i + m) + u.x * (j + n), s.y * (i + m) + u.y * (j + n), s.z * (i + m) + u.z * (j + n)]);
}

// çakıl: dokunun tekrarı üç ölçekte karıştırılır, uzakta düz renge döner
function cakilBagla(m) {
  const eski = m.onBeforeCompile, eskiK = m.customProgramCacheKey; if (!eski) return;
  m.onBeforeCompile = (s, r) => { eski.call(m, s, r); if (!s.fragmentShader.includes('varying vec3 vDk;')) return;
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
      { vec3 a = texture2D(map, vMapUv).rgb, b = texture2D(map, mat2(0.81, 0.59, -0.59, 0.81) * vMapUv * 0.61 + 0.31).rgb; float w = smoothstep(0.3, 0.7, dkN(vDk.xz / 2.7 + 3.0)), uz = distance(cameraPosition, vDk);
        vec3 t = mix(a, b, w), ort = vec3(dot(textureLod(map, vMapUv, 12.0).rgb, vec3(0.3, 0.55, 0.15))); float iz = dkF(vDk.xz / 13.0 + 5.0), toz = dkF(vDk.xz / 1.9 + 8.0);
        t = mix(vec3(dot(t, vec3(0.3, 0.55, 0.15))), t, 0.45); t = mix(t, ort, 0.45 + 0.5 * smoothstep(8.0, 42.0, uz)) / max(ort.r, 0.02) * vec3(0.57, 0.525, 0.455); // beyaz çakıl güneşte kâğıt gibi yanıyordu; yerin gerçek yansıtma payı (ilce.js YER_KISIK)
        diffuseColor.rgb *= t * mix(0.8, 1.12, iz) * mix(0.9, 1.08, toz); }
#endif`); };
  m.customProgramCacheKey = () => (eskiK ? eskiK.call(m) : '') + '|sarayCakil4';
}

// küp parke yol (İshak Paşa yolu videosu): fotoğraf taşının kendi rengi, derzinde ve kenarında toz, teker izinde cilalanmış taş, aşınmış beyaz çizgiler.
// aYol: (eksenden uzaklık, yol boyu, yarı genişlik; 0: çizgisiz alan, eksi: çizgisiz yol) m. Karda teker izi açılır.
function parkeYol(asil) {
  const m = asil.clone(), eski = asil.onBeforeCompile; m.roughness = 0.88; m.userData.outlineParameters = { visible: false }; if (!eski) return m; m.defaultAttributeValues = { ...(asil.defaultAttributeValues ?? {}), aYol: [0, 0, 0] };
  m.onBeforeCompile = (s, r) => { eski.call(asil, s, r); if (!s.fragmentShader.includes('varying vec3 vDk;') || !s.fragmentShader.includes('float dkT = 1.0;')) return; const kar = s.fragmentShader.includes('float dkKarM');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aYol; varying vec3 vYl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYl = aYol;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vYl;').replace('float dkT = 1.0;', `vec3 pyTas; float pyIz = 0.0; {
        float tn = smoothstep(0.44, 0.56, dkN(vMapUv * vec2(0.83, 1.31) + 4.7)); vec3 px = mix(texture2D(map, vMapUv).rgb, texture2D(map, vMapUv + vec2(0.383, 0.5)).rgb, tn) / 0.118; float pl = dot(px, vec3(0.3, 0.55, 0.15));
        float n1 = dkF(vDk.xz * 0.19 + 2.1), n2 = dkF(vDk.xz * 1.3 + 6.3), yA = abs(vYl.x), yW = abs(vYl.z), yol = step(0.5, yW), kenar = yol * smoothstep(yW - 1.5, yW, yA + (n2 - 0.5) * 1.3);
        float dz = abs(yA - yW * 0.5) - 0.78; pyIz = yol * exp(-dz * dz / 0.14); // iki şeridin teker izleri
        vec3 t = vColor.rgb * mix(vec3(pl), px, 0.45); t *= mix(0.62, 1.1, smoothstep(0.32, 1.0, pl)) * (0.84 + 0.32 * n1); t *= 1.0 - 0.13 * pyIz; // derz koyu, taşın sırtı açık
        vec3 toz = vec3(0.215, 0.172, 0.130) * (0.85 + 0.3 * n2); float derz = 1.0 - smoothstep(0.3, 0.75, pl); // taşın arası: toz dolu
        t = mix(t, toz, clamp(0.05 + 0.26 * smoothstep(0.48, 0.74, n1 * 0.45 + n2 * 0.55) + 0.6 * kenar + 0.06 * derz, 0.0, 0.8) * (1.0 - 0.35 * pyIz));
        if (vYl.z > 0.5) { float fo = max(fwidth(vYl.x), 0.002), orta = (1.0 - smoothstep(0.055 - fo, 0.055 + fo, yA)) * step(fract(vYl.y / 6.0), 0.52), yan = 1.0 - smoothstep(0.06 - fo, 0.06 + fo, abs(yA - yW + 0.55));
          float as = smoothstep(0.30, 0.55, n2 * 0.55 + dkN(vDk.xz * 5.1) * 0.25 + 0.2 * min(pl, 1.4)) * (0.55 + 0.45 * smoothstep(0.3, 0.6, dkN(vec2(vYl.y * 0.07, yA)))); t = mix(t, vec3(0.60, 0.585, 0.54) * (0.75 + 0.25 * min(pl, 1.3)), max(orta * 0.55, yan * 0.72) * as * (1.0 - 0.5 * derz)); }
        diffuseColor.rgb = pyTas = t; }
      float dkT = 1.0;`);
    if (kar) s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', `if (uHavaKar > 0.005 && pyIz > 0.0) { float k1 = dkF(vDk.xz * 0.55 + 3.0), k2 = dkF(vDk.xz * 2.7 + 9.0), kk = 1.0 - 0.9 * smoothstep(0.30, 0.95, pyIz * (0.62 + 0.9 * k1) + (k1 - 0.5) * 1.3 + (k2 - 0.5) * 0.7); diffuseColor.rgb = mix(pyTas * 0.58, diffuseColor.rgb, mix(1.0, kk, smoothstep(0.0, 0.3, uHavaKar))); dkKarM *= kk; } // tekerin geçtiği yerde kar ezilip erir
      #include <alphamap_fragment>`); };
  m.customProgramCacheKey = () => (asil.customProgramCacheKey?.() ?? '') + '|parkeYol1'; return m;
}

// ---- malzeme takımı (bir kez) ----
let _takim = null;
export function esyaTakimi(malzeme, { mobil = false, maxAniso = 4 } = {}) {
  if (_takim) return _takim; const tar = typeof document !== 'undefined', T = tasTakimi(malzeme, { mobil });
  const px = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const foto = (ad, rgb, ek = {}) => { const m = malzeme('bina', { vertexColors: true, map: px(...rgb), ...ek }); if (tar) doku(ad + '_renk').then((t) => { if (t) m.map = t; }); return m; };
  const cakil = foto('cakil', [150, 146, 138]); cakil.roughness = 0.97; cakilBagla(cakil); const ahsap = foto('ic_ahsap', [150, 110, 76]); ahsap.roughness = 0.72;
  const yolparke = parkeYol(T.parke); if (tar) { doku('saray_parke_renk').then((t) => { if (t) yolparke.map = t; }); if (!mobil) doku('saray_parke_normal', { renk: false }).then((t) => { if (t) yolparke.normalMap = t; }); }
  const metal = malzeme('bina', { vertexColors: true, side: THREE.DoubleSide }); metal.roughness = 0.6; metal.metalness = 0.1;
  const cam = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.34, roughness: 0.06, metalness: 0.5, envMapIntensity: 1.3, side: THREE.DoubleSide });
  const isik = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.5 }); // köşe rengi parlamayı da boyar
  isik.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;'); }; isik.customProgramCacheKey = () => 'saray-isik';
  const yaprak = malzeme('agac', { vertexColors: true, map: tar ? yaprakOlustur() : px(90, 110, 50), alphaTest: 0.38, side: THREE.DoubleSide });
  const havuz = new THREE.MeshBasicMaterial({ color: 0xffb46a, map: tar ? radyal() : null, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, fog: false });
  const tabela = malzeme('bina', { map: tar ? tabelaCiz(maxAniso) : null, side: THREE.DoubleSide }); if (tar) { tabela.emissive = new THREE.Color(0xffffff); tabela.emissiveMap = tabela.map; tabela.emissiveIntensity = 0; }
  const S = { tas: OLCEK.tas, moloz: OLCEK.moloz, sur: OLCEK.sur, parke: OLCEK.parke, yolparke: 1.55, kaya: 5, cakil: 2.2, ahsap: 1.6, metal: 1, cam: 1, isik: 1, yaprak: 1, havuz: 1, tabela: 1 };
  const M = { ...T, yolparke, cakil, ahsap, metal, cam, isik, yaprak, havuz, tabela };
  return (_takim = { M, mobil, kume: () => { const A = {}; for (const k in S) { A[k] = new Ag(S[k]); if (['tas', 'moloz', 'sur', 'parke', 'yolparke', 'kaya'].includes(k)) A[k].pat = -6; } return A; },
    ekle: (grup, A, on, golgesiz = []) => { let u = 0; for (const k in A) { const ag = A[k]; if (!ag.k) continue; const m = new THREE.Mesh(ag.geometri(), M[k]); m.name = on + k; const g = !['parke', 'yolparke', 'cakil', 'cam', 'isik', 'havuz', 'tabela', ...golgesiz].includes(k); m.castShadow = g; m.receiveShadow = !['cam', 'isik', 'havuz'].includes(k); if (k === 'havuz') m.renderOrder = 3; if (k === 'cam') m.renderOrder = 2; m.matrixAutoUpdate = false; grup.add(m); u += ag.i.length / 3; } return u; },
    gece: (g) => { isik.emissiveIntensity = 0.05 + 2.4 * g; havuz.opacity = 0.42 * g; havuz.visible = g > 0.02; tabela.emissiveIntensity = 0.75 * g; } });
}
// yaprak öbeği: ince dallar üstünde yüzlerce küçük yaprak (köşe rengi yeşili verir)
function yaprakOlustur() {
  const N = 512, c = tuval(N), g = c.getContext('2d'), Rr = rastgele(4242); g.fillStyle = 'rgba(120,130,70,0)'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  const uc = []; for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + Rr() * 0.5, L = N * (0.26 + Rr() * 0.17); let x = N / 2, y = N / 2, b = a; g.strokeStyle = '#6b5a3c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { b += (Rr() - 0.5) * 0.7; x += (Math.cos(b) * L) / 6; y += (Math.sin(b) * L) / 6; g.lineTo(x, y); uc.push([x, y, b]); } g.stroke(); }
  for (let i = 0; i < 620; i++) { const [ux, uy, b] = uc[Math.floor(Rr() * uc.length)], r = Rr() * 44, t = Rr() * 6.283, x = ux + Math.cos(t) * r, y = uy + Math.sin(t) * r; if (Math.hypot(x - N / 2, y - N / 2) > N * 0.47) continue; const s = 9 + Rr() * 9, k = 0.62 + 0.38 * (i / 620) + (Rr() - 0.5) * 0.16; g.save(); g.translate(x, y); g.rotate(b + (Rr() - 0.5) * 2.6); g.fillStyle = `rgb(${Math.round(205 * k)},${Math.round(225 * k)},${Math.round(165 * k)})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.62, s, 0); g.quadraticCurveTo(0, s * 0.62, -s, 0); g.fill(); g.strokeStyle = `rgba(90,100,60,${0.35 * k})`; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s * 0.8, 0); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function radyal() { const c = tuval(128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.42)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// tabela atlası: 4 satır (0: Seyir Teras Kafe, 1: Müze Cafe, 2: gişe / bilgi, 3: iki kara tahta menü)
function tabelaCiz(an) {
  const c = tuval(1024, 512), g = c.getContext('2d'), yaz = (t, x, y, f, r) => { g.font = f; g.fillStyle = r; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  g.fillStyle = '#3a2314'; g.fillRect(0, 0, 1024, 128); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i % 2 ? '20,10,5' : '120,78,45'},0.16)`; g.fillRect(0, (i * 47) % 128, 1024, 2); } g.strokeStyle = '#d9b27a'; g.lineWidth = 5; g.strokeRect(10, 10, 1004, 108); yaz('SEYİR TERAS KAFE', 512, 68, '700 70px Georgia, serif', '#f3dcae');
  g.fillStyle = '#8e1a30'; g.fillRect(0, 128, 1024, 128); yaz('MÜZE CAFE', 512, 194, '600 78px "Segoe UI", sans-serif', '#f2ede2');
  g.fillStyle = '#0f6a66'; g.fillRect(0, 256, 512, 64); yaz('GİŞE', 256, 290, '700 50px "Segoe UI", sans-serif', '#ffffff'); g.fillStyle = '#7a1220'; g.fillRect(512, 256, 512, 64); yaz('İSHAK PAŞA SARAYI', 768, 290, '700 42px "Segoe UI", sans-serif', '#ffffff');
  for (const [x, bas, l] of [[0, 'ÇAY · KAHVE', ['Semaver çayı', 'Türk kahvesi', 'Ayran', 'Limonata']], [512, 'MUTFAK', ['Gözleme', 'Bal kaymak', 'Abdigör köftesi', 'Katmer']]]) { g.fillStyle = '#20231f'; g.fillRect(x, 320, 512, 192); g.strokeStyle = '#8a5a30'; g.lineWidth = 12; g.strokeRect(x + 6, 326, 500, 180); yaz(bas, x + 256, 356, '700 34px Georgia, serif', '#f0c98a'); l.forEach((s, i) => yaz(s, x + 256, 394 + i * 30, '26px Georgia, serif', '#ece7da')); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; return t;
}
export const TAB = { seyir: [0, 0, 1024, 128], muze: [0, 128, 1024, 128], gise: [0, 256, 512, 64], saray: [512, 256, 512, 64], menu1: [0, 320, 512, 192], menu2: [512, 320, 512, 192] };
export function levhaKoy(A, F, u0, u1, v0, v1, d, ad) { const [x, y, w, h] = TAB[ad], a = x / 1024, b = (x + w) / 1024, t = 1 - y / 512, e = 1 - (y + h) / 512; A.tabela.dortgen(F.P(u0, v0, d), F.P(u1, v0, d), F.P(u1, v1, d), F.P(u0, v1, d), C(1), [[a, e], [b, e], [b, t], [a, t]]); }

// ---- eşyalar (e: Cer; b = 0 zemin) ----
export const ince = (A, e, a, c, r, b0, b1, renk, ag = A.metal, n = 6) => { const p = e.P(a, 0, c); donel(ag, p[0], p[2], [[r, p[1] + b0], [r, p[1] + b1]], n, renk, { kose: true }); };
export function koltuk(A, e, w = 0.78, y1 = R.yastik, y2 = R.krem) { // ahşap gövde, minder, sırt yastığı
  const t = A.ahsap, m = A.metal, h = w / 2; for (const s of [-1, 1]) { e.kutu(t, s * h - 0.035, 0, -0.34, s * h + 0.035, 0.62, -0.28, R.ahsap); e.kutu(t, s * h - 0.035, 0, 0.3, s * h + 0.035, 0.6, 0.36, R.ahsap); e.kutu(t, s * h - 0.055, 0.58, -0.36, s * h + 0.055, 0.63, 0.4, R.ahsap); }
  e.kutu(t, -h, 0.22, -0.34, h, 0.3, 0.36, R.ahsap, { alt: true }); e.kutu(t, -h, 0.3, -0.38, h, 0.86, -0.32, R.ahsap); e.kutu(m, -h + 0.05, 0.3, -0.3, h - 0.05, 0.45, 0.35, y1);
  const n = Math.max(1, Math.round(w / 0.8)); for (let i = 0; i < n; i++) { const a0 = -h + 0.06 + ((w - 0.12) * i) / n, a1 = -h + 0.06 + ((w - 0.12) * (i + 1)) / n - 0.02; e.kutu(m, a0, 0.44, -0.31, a1, 0.84, -0.17, i % 2 ? y1 : y2); }
}
export function cayTakimi(A, e, n, b) { // ince belli bardaklar, tabaklar, demlik
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.4, p = e.P(0.27 * Math.cos(a), 0, 0.2 * Math.sin(a)), y = e.y + b; donel(A.metal, p[0], p[2], [[0.055, y + 0.002], [0.062, y + 0.012]], 7, R.beyaz, { kose: true }); donel(A.metal, p[0], p[2], [[0.022, y + 0.012], [0.026, y + 0.03], [0.018, y + 0.055], [0.027, y + 0.085], [0, y + 0.086]], 6, R.cay); }
  const p = e.P(0, 0, 0), y = e.y + b; donel(A.metal, p[0], p[2], [[0.07, y], [0.085, y + 0.05], [0.075, y + 0.11], [0.05, y + 0.13], [0.06, y + 0.17], [0.05, y + 0.21], [0.015, y + 0.225], [0.012, y + 0.25], [0, y + 0.255]], 8, R.beyaz);
}
export function masa(A, e, w = 0.95, d = 0.6, h = 0.45, cay = 3) { e.kutu(A.ahsap, -w / 2, h - 0.045, -d / 2, w / 2, h, d / 2, R.ahsapKoyu, { alt: true }); for (const s of [-1, 1]) for (const q of [-1, 1]) e.kutu(A.ahsap, s * (w / 2 - 0.06) - 0.03, 0, q * (d / 2 - 0.06) - 0.03, s * (w / 2 - 0.06) + 0.03, h - 0.04, q * (d / 2 - 0.06) + 0.03, R.ahsapKoyu); if (cay) cayTakimi(A, e, cay, h); }
export function sandalye(A, e, r = R.ahsap, mi = R.krem) { const t = A.ahsap; for (const s of [-1, 1]) { e.kutu(t, s * 0.19 - 0.02, 0, -0.21, s * 0.19 + 0.02, 0.9, -0.17, r); e.kutu(t, s * 0.19 - 0.02, 0, 0.17, s * 0.19 + 0.02, 0.44, 0.21, r); } e.kutu(t, -0.21, 0.42, -0.2, 0.21, 0.45, 0.21, r, { alt: true }); e.kutu(A.metal, -0.19, 0.45, -0.17, 0.19, 0.49, 0.2, mi); for (const y of [0.58, 0.72, 0.84]) e.kutu(t, -0.18, y, -0.205, 0.18, y + 0.055, -0.175, r); }
export function yuvarlakMasa(A, e, n = 4, r = 0.42, sr = R.ahsap, mi = R.krem) { const p = e.P(0, 0, 0), y = e.y; donel(A.metal, p[0], p[2], [[0.24, y], [0.24, y + 0.03], [0.035, y + 0.06], [0.035, y + 0.7]], 8, R.koyu); donel(A.ahsap, p[0], p[2], [[r - 0.03, y + 0.7], [r, y + 0.71], [r, y + 0.74], [0, y + 0.742]], 16, R.ahsap); cayTakimi(A, e, 3, 0.742); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.4; sandalye(A, e.alt(Math.sin(a) * 0.78, 0, Math.cos(a) * 0.78, a + Math.PI), sr, mi); } }
export function semsiye(A, e, r = 1.5, renk = R.krem, h = 2.35) { const p = e.P(0, 0, 0), y = e.y; donel(A.metal, p[0], p[2], [[0.32, y], [0.32, y + 0.08], [0.035, y + 0.12], [0.028, y + h + 0.5]], 7, R.ahsapKoyu); const n = 8; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + e.yon, b = ((i + 1) / n) * 6.283 + e.yon, q = (t, rr, yy) => [p[0] + rr * Math.sin(t), y + yy, p[2] + rr * Math.cos(t)], k = i % 2 ? renk : C(renk.r * 0.88, renk.g * 0.88, renk.b * 0.88), T = q(0, 0, h + 0.46); A.metal.ucgen(q(a, r, h), q(b, r, h), T, k); A.metal.dortgen(q(a, r, h - 0.17), q(b, r, h - 0.17), q(b, r, h), q(a, r, h), k); cubukD(A.metal, q(a, r * 0.98, h - 0.01), q(a, 0.04, h + 0.42), 0.008, R.ahsapKoyu); } }
export function saksi(A, e, w = 1, d = 0.34, h = 0.4, cicek = true, tohum = 1) { // ahşap çiçeklik: yeşil öbek ve sardunya
  e.kutu(A.ahsap, -w / 2, 0, -d / 2, w / 2, h, d / 2, R.ahsap); e.kutu(A.metal, -w / 2 + 0.03, h - 0.03, -d / 2 + 0.03, w / 2 - 0.03, h + 0.01, d / 2 - 0.03, C(0.06, 0.04, 0.025)); const Rr = rastgele(tohum * 977 + 3), n = Math.round(w / 0.16);
  for (let i = 0; i < n; i++) { const a = -w / 2 + 0.08 + ((w - 0.16) * (i + 0.5)) / n, q = e.alt(a, h, (Rr() - 0.5) * d * 0.5, Rr() * 3); yaprakKart(A, q.P(0, 0.12, 0), 0.34, C(0.55, 0.75, 0.4), Rr); if (cicek) for (let k = 0; k < 3; k++) { const p = q.P((Rr() - 0.5) * 0.2, 0.2 + Rr() * 0.16, (Rr() - 0.5) * 0.2), s = 0.035 + Rr() * 0.025, r = Rr() < 0.7 ? C(0.52, 0.02, 0.03) : C(0.62, 0.12, 0.2); A.metal.ucgen([p[0] - s, p[1], p[2]], [p[0] + s, p[1], p[2]], [p[0], p[1] + s * 1.4, p[2]], r); A.metal.ucgen([p[0], p[1], p[2] - s], [p[0], p[1], p[2] + s], [p[0], p[1] + s * 1.4, p[2]], r); } }
}
export function yaprakKart(A, p, s, renk, Rr, merkez = null) { // rastgele yönlü yaprak kartı (normal dışa: yumuşak gölge)
  const a = Rr() * 6.283, b = (Rr() - 0.5) * 1.5, ux = Math.cos(a), uz = Math.sin(a), vx = -Math.sin(a) * Math.sin(b), vy = Math.cos(b), vz = Math.cos(a) * Math.sin(b), h = s / 2, ag = A.yaprak, q = (i, j) => [p[0] + ux * h * i + vx * h * j, p[1] + vy * h * j, p[2] + uz * h * i + vz * h * j];
  let n = merkez ? [p[0] - merkez[0], (p[1] - merkez[1]) + s * 0.4, p[2] - merkez[2]] : [ux * 0.2, 1, uz * 0.2]; const L = Math.hypot(...n) || 1; n = n.map((v) => v / L); const i = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y], k) => ag._ekle(q(x, y), n, renk, [[0, 0], [1, 0], [1, 1], [0, 1]][k])); ag.i.push(i[0], i[1], i[2], i[0], i[2], i[3]);
}
// Ağaç: gövde, birkaç dal, yaprak kartları. tur: 'yayvan' | 'kavak' | 'genc'
export function agac(A, x, y, z, h = 5, tohum = 1, tur = 'yayvan', renk = null, mobil = false) {
  const Rr = rastgele(tohum * 7919 + 11), kv = tur === 'kavak', g = h * (kv ? 0.1 : tur === 'genc' ? 0.42 : 0.3), rk = h * (kv ? 0.028 : 0.026) + 0.02, gv = C(0.13, 0.095, 0.065), kr = renk ?? (kv ? C(0.62, 0.72, 0.36) : C(0.30, 0.37, 0.165)), iri = h >= 5 && !kv;
  donel(A.metal, x, z, [[rk * 1.5, y - 0.3], [rk, y + 0.3], [rk * 0.75, y + g], [rk * 0.3, y + h * 0.82]], 6, gv); const ry = h * (kv ? 0.46 : 0.36), rr = kv ? h * 0.115 : h * 0.34, mrk = [x, y + (kv ? h * 0.54 : g + ry * 0.92), z], n = Math.round((kv ? 40 : tur === 'genc' ? 22 : iri ? 110 : 46) * (mobil ? 0.5 : 1)), s = kv ? h * 0.19 : iri ? h * 0.2 : h * 0.3;
  if (!kv) for (let i = 0; i < 4; i++) { const a = Rr() * 6.283; cubukD(A.metal, [x, y + g * (0.8 + 0.3 * Rr()), z], [x + Math.cos(a) * rr * 0.6, mrk[1] + ry * 0.2 * Rr(), z + Math.sin(a) * rr * 0.6], rk * 0.35, gv); }
  for (let i = 0; i < n; i++) { const t = Math.acos(1 - 2 * ((i + 0.5) / n)), a = i * 2.39996 + Rr(), k = 0.62 + 0.38 * Rr(), p = [mrk[0] + Math.sin(t) * Math.cos(a) * rr * k, mrk[1] + Math.cos(t) * ry * k, mrk[2] + Math.sin(t) * Math.sin(a) * rr * k], w = 0.62 + 0.5 * ((p[1] - mrk[1]) / ry * 0.5 + 0.5) + (Rr() - 0.5) * 0.18; yaprakKart(A, p, s * (0.75 + Rr() * 0.5), C(kr.r * w, kr.g * w, kr.b * w), Rr, mrk); }
}
// Sokak lambası: galvaniz direk, kısa kol, düz LED armatür; dibinde gece ışık halkası
export function lamba(A, x, y, z, yon, h = 7.5, zeminY = y, r = 7) {
  const e = new Cer(x, y, z, yon); donel(A.metal, x, z, [[0.13, y - 0.4], [0.13, y + 0.5], [0.085, y + 0.55], [0.05, y + h]], 7, R.celik); e.cubuk(A.metal, [0, h - 0.05, 0], [0, h + 0.25, 1.25], 0.03, R.celik); const b = e.alt(0, h + 0.24, 1.5); b.kutu(A.metal, -0.13, 0, -0.32, 0.13, 0.08, 0.32, C(0.3, 0.31, 0.32)); b.kutu(A.isik, -0.1, -0.02, -0.26, 0.1, 0, 0.26, C(1, 0.82, 0.56), { alt: true }); halka(A, ...((p) => [p[0], zeminY, p[2]])(e.P(0, 0, 1.6)), r);
}
export function halka(A, x, y, z, r) { A.havuz.dortgen([x - r, y + 0.07, z + r], [x + r, y + 0.07, z + r], [x + r, y + 0.07, z - r], [x - r, y + 0.07, z - r], C(1), [[0, 0], [1, 0], [1, 1], [0, 1]]); }
export function ampulDizisi(A, P, Q, n = 9, sark = 0.35) { let on = null; for (let i = 0; i <= n; i++) { const t = i / n, p = [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t - sark * 4 * t * (1 - t), P[2] + (Q[2] - P[2]) * t]; if (on) cubukD(A.metal, on, p, 0.006, R.koyu); if (i && i < n) donel(A.isik, p[0], p[2], [[0.012, p[1] - 0.15], [0.045, p[1] - 0.11], [0.04, p[1] - 0.06], [0.012, p[1] - 0.02]], 5, C(1, 0.66, 0.32)); on = p; } }
export function bank(A, e, w = 1.8, r = R.ahsap) { for (const s of [-1, 1]) e.kutu(A.metal, s * (w / 2 - 0.2) - 0.05, 0, -0.2, s * (w / 2 - 0.2) + 0.05, 0.42, 0.2, C(0.24, 0.23, 0.22)); for (let i = 0; i < 4; i++) e.kutu(A.ahsap, -w / 2, 0.42, -0.23 + i * 0.12, w / 2, 0.47, -0.13 + i * 0.12, r); }
export function kasa(A, e, w = 2.3, h = 0.5, tohum = 1, mobil = false) { // kare ahşap oturma kasası, ortasında genç ağaç
  const q = w / 2; for (const s of [0, 1, 2, 3]) { const k = e.alt(0, 0, 0, (s * Math.PI) / 2); k.kutu(A.ahsap, -q, 0, q - 0.12, q, h - 0.06, q - 0.06, R.ahsapKoyu); k.kutu(A.ahsap, -q, h - 0.06, q - 0.5, q, h, q, R.ahsap, { alt: true }); } e.kutu(A.metal, -q + 0.4, 0.2, -q + 0.4, q - 0.4, h - 0.1, q - 0.4, C(0.09, 0.06, 0.035)); const p = e.P(0, h - 0.1, 0); agac(A, p[0], p[1], p[2], 3.1, tohum, 'genc', null, mobil);
}
// Çokgeni ızgara hücreleriyle örter: yF(x, z) yükseklik, renkF(x, z) köşe rengi
export function doldur(ag, poli, adim, yF, renkF) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poli) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const kes = (p, ek, s, v) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[ek] - v) * s, db = (b[ek] - v) * s; if (da >= 0) o.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  const no = new Map(), S = ag.S, nok = (x, z) => { const k = Math.round(x * 50) + ',' + Math.round(z * 50); let v = no.get(k); if (v === undefined) { const y = yF(x, z), e = 0.6, n = [yF(x - e, z) - yF(x + e, z), 2 * e, yF(x, z - e) - yF(x, z + e)], L = Math.hypot(...n); v = ag._ekle([x, y, z], n.map((q) => q / L), renkF(x, z), [x / S, z / S]); no.set(k, v); } return v; };
  for (let x = Math.floor(x0 / adim) * adim; x < x1; x += adim) { let s = kes(kes(poli, 0, 1, x), 0, -1, x + adim); if (s.length < 3) continue; for (let z = Math.floor(z0 / adim) * adim; z < z1; z += adim) { const p = kes(kes(s, 1, 1, z), 1, -1, z + adim).filter((q, i, a) => i === 0 || Math.abs(q[0] - a[i - 1][0]) + Math.abs(q[1] - a[i - 1][1]) > 1e-4); if (p.length < 3) continue; const V = p.map((q) => new THREE.Vector2(q[0], q[1])), al = THREE.ShapeUtils.area(V); if (Math.abs(al) < 1e-3) continue; const id = p.map((q) => nok(q[0], q[1])); for (const [a, b, c] of p.length === 4 ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(V, [])) { const f = (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]); if (f > 0) ag.i.push(id[a], id[c], id[b]); else ag.i.push(id[a], id[b], id[c]); } } }
}
