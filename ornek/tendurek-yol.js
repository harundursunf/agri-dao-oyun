// Tendürek patikaları: yere serilmiş, basılmaktan açılmış çakıl izi (veri/tendurek-yol.json patikalar; araclar/tendurek-yol.mjs üretir) + park yerinin açıklığı.
// Tek ağ, tek çizim. Araç yolunu bu dosya değil koyler.js çizer. Yükseklik zemin.y'den: krater parçası önce kurulmuş olmalı (krater içini o inceltir).
// Kenar alfayla dağılır (düz şerit görünmez); köşe gölgelendiricisi izi kameraya doğru azıcık çeker (ekrandaki yeri değişmez), araziyle titreşmez.
import * as THREE from './lib/three.module.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { KRATER, gurultu, smo } from './tendurek-yer.js';

const _r = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, OT = _r('#8f8270'), LAV = _r('#81796f'), KUL = _r('#a59c90'); // çiğnenmiş toprak (çevresinden açık): otlukta, lavda, krater içinde
function malzemeKur() {
  const bos = new THREE.DataTexture(new Uint8Array([150, 145, 138, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const U = { tCakil: { value: bos }, uKar: HAVA_U.kar, uIslak: HAVA_U.islaklik, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }); // krater içi malzemesi de −1/−2 kaydırıyor: iz onun önünde kalmalı
  doku('cakil_renk').then((t) => { if (t) U.tCakil.value = t; }).catch(() => 0);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aIz; varying vec4 vIz; varying vec2 vXz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIz = aIz; vXz = position.xz;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ float uz = length(mvPosition.xyz); mvPosition.xyz *= 1.0 - aIz.w * clamp(0.07 / max(uz, 0.1), 0.0016, 0.03); gl_Position = projectionMatrix * mvPosition; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vIz; varying vec2 vXz; float pYuk = 0.0; uniform sampler2D tCakil, tKarFoto; uniform float uKar, uIslak, uKarFotoVar;
      ${KAR_RENK_GLSL}
      float pH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float pN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(pH(i), pH(i + vec2(1.0, 0.0)), u.x), mix(pH(i + vec2(0.0, 1.0)), pH(i + vec2(1.0, 1.0)), u.x), u.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float px = length(fwidth(vXz)), yakin = 1.0 - smoothstep(0.02, 0.14, px), orM = 1.0 - smoothstep(0.1, 0.5, px), n0 = pN(vXz * 0.55), n1 = pN(vXz * 2.3 + 7.0), n2 = pN(vXz * 9.0 + 3.0);
      vec3 cg = texture2D(tCakil, vXz / 1.35).rgb * 0.6 + texture2D(tCakil, vXz / 4.1 + 0.37).rgb * 0.4; float cl = dot(cg, vec3(0.3, 0.59, 0.11));
      float k = abs(vIz.x) + (n0 - 0.5) * 0.3 + (n1 - 0.5) * 0.34 * orM + (n2 - 0.5) * mix(0.34, 0.12, uKar) * yakin + (0.35 - cl) * 0.5 * yakin * (1.0 - uKar); // kenar düzensiz: taşın üstü açık kalır, arası dolar
      float ic = 1.0 - smoothstep(0.1, 0.6, k), al = (1.0 - smoothstep(mix(0.34, 0.5, yakin), mix(0.9, 0.68, yakin), k)) * vIz.z * (0.8 + 0.2 * smoothstep(0.2, 0.6, pN(vXz * 0.21 + 19.0)));
      diffuseColor.rgb *= mix(1.0, clamp(0.45 + cl * 1.25, 0.5, 1.6), 0.8) * (0.9 + 0.16 * ic) * (0.93 + 0.14 * n0);
      pYuk = -0.05 * ic + cl * 0.02 * (1.0 - 0.6 * ic);
      // kenara itilmiş küçük taşlar: 16 cm'lik hücrede bir taş, yalnız izin iki yanında (karda örtülü)
      float bant = smoothstep(0.4, 0.62, k) * (1.0 - smoothstep(0.95, 1.2, k)) * vIz.z * yakin * (1.0 - uKar);
      if (bant > 0.01) { vec2 q = vXz / 0.16, h0 = floor(q); float en = 9.0, kim = 0.0; for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { vec2 h = h0 + vec2(float(a), float(b)); float t = pH(h + 5.0); if (t < 0.45) continue; vec2 d = q - h - 0.2 - 0.6 * vec2(pH(h + 17.0), pH(h + 41.0)); float ac = t * 40.0; d = vec2(d.x * cos(ac) + d.y * sin(ac), (d.y * cos(ac) - d.x * sin(ac)) * 1.45); float m = length(d) / (0.2 + 0.34 * fract(t * 13.7)); if (m < en) { en = m; kim = fract(t * 91.3); } }
        float tas = (1.0 - smoothstep(0.86, 1.0, en)) * bant, golge = (1.0 - smoothstep(1.0, 1.5, en)) * bant * (1.0 - tas);
        diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.5 * golge), mix(vec3(0.1, 0.092, 0.084), vec3(0.3, 0.28, 0.25), kim) * (0.75 + cl * 0.7), tas); al = max(al, max(tas, golge * 0.6)); pYuk += tas * 0.045 * sqrt(max(0.0, 1.0 - en * en)); }
      diffuseColor.rgb *= 1.0 - 0.38 * uIslak * (1.0 - uKar);
      // karda: çiğnenmiş gri oluk ve üst üste ayak izleri (0,72 m adım, iki sıra)
      if (uKar > 0.02) { float iz = 0.0, yol = vIz.x * 1.03; for (int a = 0; a < 2; a++) { float f = float(a), kay = (f - 0.5) * 0.26 + 0.3 * (pN(vec2(vIz.y * 0.22, f * 9.0)) - 0.5), yan = yol - kay, sg = yan < 0.0 ? -1.0 : 1.0, sb = vIz.y / 0.72 + f * 0.37 + 0.25 * pN(vec2(vIz.y * 0.4, f * 5.0)) + (sg > 0.0 ? 0.5 : 0.0), h = floor(sb); vec2 d = vec2(abs(yan) - 0.12 - 0.05 * pH(vec2(h, f + sg)), (fract(sb) - 0.5) * 0.72 + 0.12 * (pH(vec2(h + 3.0, f - sg)) - 0.5)); d.x += d.y * 0.2 * (pH(vec2(h, f + 9.0)) - 0.2); d += (vec2(n2, pN(vXz * 11.0 + 31.0)) - 0.5) * 0.05; float bo = 0.85 + 0.35 * pH(vec2(h + 7.0, f * 2.0 + sg)), sil = 0.35 + 0.65 * smoothstep(0.15, 0.6, pH(vec2(h + 11.0, f + sg * 3.0))); iz = max(iz, sil * (1.0 - smoothstep(0.35, 1.25, length(d / vec2(0.07, 0.165)) / bo))); } // sil: bir kısmı karla dolmuş, silik
        iz = mix(0.42, iz, 1.0 - smoothstep(0.03, 0.16, px)) * vIz.w; float cukur = max(ic * 0.55, iz * (1.0 - smoothstep(0.5, 0.95, k)));
        vec3 ezik = kisKarRengi(vXz) * mix(vec3(0.9, 0.93, 0.97), vec3(0.56, 0.6, 0.67), cukur) * (0.95 + 0.1 * n2);
        diffuseColor.rgb = mix(diffuseColor.rgb, ezik, uKar * 0.96); al *= mix(1.0, 0.92, uKar); pYuk = mix(pYuk, -0.04 * ic - 0.028 * iz, uKar); }
      diffuseColor.a *= al * mix(1.0, 0.8, smoothstep(0.08, 0.5, px)) * (1.0 - smoothstep(260.0, 520.0, length(vViewPosition))); /* uzakta arazi ağı seyrelir, ince iz kesik kesik görünürdü */ if (diffuseColor.a < 0.012) discard;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1), g = 1.0 - smoothstep(0.03, 0.2, px); vec3 gr = sign(dt) * (dFdx(pYuk) * r1 + dFdy(pYuk) * r2) * g; normal = normalize(abs(dt) * normal - clamp(gr, -abs(dt) * 1.2, abs(dt) * 1.2)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, uIslak * (1.0 - uKar) * 0.7);');
  };
  m.customProgramCacheKey = () => 'tendurek-patika-5'; return { m, bos };
}

// köşe dizisinden pürüzsüz, eşit aralıklı hat (Catmull–Rom): [x, z, tx, tz, boy]
function hat(n, adim) {
  const P = (i) => n[Math.min(n.length - 1, Math.max(0, i))], sik = []; for (let i = 0; i < n.length - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); sik.push([f(0), f(1)]); } } sik.push(P(n.length));
  const top = [0]; for (let i = 1; i < sik.length; i++) top.push(top[i - 1] + Math.hypot(sik[i][0] - sik[i - 1][0], sik[i][1] - sik[i - 1][1])); const L = top[top.length - 1], m = Math.max(2, Math.round(L / adim)), r = []; let i = 1;
  for (let k = 0; k <= m; k++) { const s = (L * k) / m; while (i < sik.length - 1 && top[i] < s) i++; const e = top[i] - top[i - 1] || 1, t = (s - top[i - 1]) / e, a = sik[i - 1], b = sik[i]; r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / e, (b[1] - a[1]) / e, s]); } return r;
}

export function patikaKur(T) {
  const { zemin, mobil } = T, L = T.patikalar ?? []; if (!L.length) return null;
  const top = L.reduce((t, p) => t + p.n.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p.n[i - 1][0], q[1] - p.n[i - 1][1]) : 0), 0), 0), KOL = mobil ? [-1, 0, 1] : [-1, -0.36, 0.36, 1], adim = Math.max(mobil ? 2.4 : 1.6, (top * (KOL.length - 1) * 2) / (mobil ? 4400 : 11200)); // üçgen bütçesi: 5 bin / 12 bin
  const KX = L[0].n[0][0], KZ = L[0].n[0][1], KY = zemin.y(KX, KZ), poz = [], nor = [], renk = [], iz = [], dizin = [], dip = T.parca?.krater?.kutu;
  const kose = (x, z, u, s, a, cek = 1) => { const y = zemin.y(x, z), gx = (zemin.y(x + 1.5, z) - zemin.y(x - 1.5, z)) / 3, gz = (zemin.y(x, z + 1.5) - zemin.y(x, z - 1.5)) / 3, l = Math.hypot(gx, 1, gz), lv = smo(0.15, 0.6, T.lav?.(x, z) ?? 0), kul = dip ? smo(620, 470, Math.hypot(x - KRATER.dip.x, z - KRATER.dip.z)) : 0, p = 0.93 + 0.09 * gurultu(x / 17, z / 17);
    poz.push(x - KX, y + 0.035 - KY, z - KZ); nor.push(-gx / l, 1 / l, -gz / l); for (let c = 0; c < 3; c++) { const v = OT[c] + (LAV[c] - OT[c]) * lv; renk.push((v + (KUL[c] - v) * kul) * p); } iz.push(u, s, a, cek); return poz.length / 3 - 1; };
  for (const p of L) {
    const H = hat(p.n, adim), G = (p.gen ?? 1.2) / 2, son = H[H.length - 1][4]; let once = null;
    for (const [x, z, tx, tz, s] of H) { const w = G * (1.72 + 0.3 * gurultu(s / 9, 3.7)), kay = 0.16 * gurultu(s / 6, 11.3), a = Math.min(1, 0.15 + s / 2.5, 0.15 + (son - s) / 2.5), sat = KOL.map((u) => kose(x - tz * (u * w + kay), z + tx * (u * w + kay), u, s, a)); // görünen iz ~ gen; alfanın dağıldığı pay dışarıda
      if (once) for (let q = 0; q < KOL.length - 1; q++) dizin.push(once[q], once[q + 1], sat[q], once[q + 1], sat[q + 1], sat[q]); once = sat; }
  }
  // park yeri: araçların açtığı çakıl düzlük + yolun son 45 m'sinin yumuşak kenarı (koyler.js'in şeridi bunun üstünde kalır: kameraya çekme payı az)
  const yn = T.yollar?.[0]?.n, pk = yn?.at(-1); if (pk) {
    const R = 9.5, hk = mobil ? 4 : 6, dl = mobil ? 14 : 22; let once = null; const o = kose(pk[0], pk[1], 0, 0, 0.9, 0.3); for (let h = 1; h <= hk; h++) { const sat = []; for (let i = 0; i < dl; i++) { const a = (i / dl) * Math.PI * 2, r = (R * h) / hk * (1 + 0.16 * gurultu(Math.sin(a) * 1.7 + 5, Math.cos(a) * 1.7)); sat.push(kose(pk[0] + Math.sin(a) * r, pk[1] + Math.cos(a) * r, h / hk, 0, 0.9, 0.3)); } for (let i = 0; i < dl; i++) { const j = (i + 1) % dl; if (!once) dizin.push(o, sat[i], sat[j]); else dizin.push(once[i], sat[i], sat[j], once[i], sat[j], once[j]); } once = sat; }
    const H = hat(yn.slice(-6), mobil ? 5 : 3), son = H[H.length - 1][4], bas = son - 45; let on = null; for (const [x, z, tx, tz, s] of H) { if (s < bas) continue; const sat = KOL.map((u) => kose(x - tz * u * 3.4, z + tx * u * 3.4, u, s, 0.9 * smo(bas, bas + 25, s), 0.3)); if (on) for (let q = 0; q < KOL.length - 1; q++) dizin.push(on[q], on[q + 1], sat[q], on[q + 1], sat[q + 1], sat[q]); on = sat; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3)); g.setAttribute('aIz', new THREE.Float32BufferAttribute(iz, 4)); g.setIndex(dizin); g.computeBoundingSphere();
  const { m, bos } = malzemeKur(), ag = new THREE.Mesh(g, m); ag.name = 'tendurek_patika'; ag.position.set(KX, KY, KZ); ag.receiveShadow = !mobil; ag.renderOrder = 1; ag.matrixAutoUpdate = false; ag.updateMatrix();
  const grup = new THREE.Group(); grup.name = 'tendurek_yol'; grup.add(ag);
  return { grup, ucgen: dizin.length / 3, birak() { grup.removeFromParent(); g.dispose(); m.dispose(); bos.dispose(); } };
}
export async function kur(T) { return patikaKur(T) ?? {}; } // tendurek.js PARCALAR'a 'yol' olarak eklenince bununla kurulur
