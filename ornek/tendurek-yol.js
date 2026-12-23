// Tendürek patikaları: yere serilmiş, basılmaktan açılmış çakıl izi (veri/tendurek-yol.json patikalar; araclar/tendurek-yol.mjs üretir) + park yerinin açıklığı.
// Tek ağ, tek çizim. Araç yolunu bu dosya değil koyler.js çizer. Yükseklik zemin.y'den: krater parçası önce kurulmuş olmalı (krater içini o inceltir).
// Kenar alfayla dağılır (düz şerit görünmez); köşe gölgelendiricisi izi kameraya doğru azıcık çeker (ekrandaki yeri değişmez), araziyle titreşmez.
import * as THREE from './lib/three.module.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { gurultu, smo } from './tendurek-yer.js';

const _r = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, OT = _r('#766c5f'), LAV = _r('#686159'), KUL = _r('#7b736a'); // basılmış toprak: otlukta, lavda, krater dibinde
function malzemeKur() {
  const bos = new THREE.DataTexture(new Uint8Array([150, 145, 138, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const U = { tCakil: { value: bos }, uKar: HAVA_U.kar, uIslak: HAVA_U.islaklik, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, transparent: true, depthWrite: false });
  doku('cakil_renk').then((t) => { if (t) U.tCakil.value = t; }).catch(() => 0);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aIz; varying vec3 vIz; varying vec2 vXz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIz = aIz; vXz = position.xz;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ float uz = length(mvPosition.xyz); mvPosition.xyz *= 1.0 - clamp(0.07 / max(uz, 0.1), 0.0016, 0.03); gl_Position = projectionMatrix * mvPosition; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vIz; varying vec2 vXz; uniform sampler2D tCakil, tKarFoto; uniform float uKar, uIslak, uKarFotoVar;
      ${KAR_RENK_GLSL}
      float pH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float pN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(pH(i), pH(i + vec2(1.0, 0.0)), u.x), mix(pH(i + vec2(0.0, 1.0)), pH(i + vec2(1.0, 1.0)), u.x), u.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float px = length(fwidth(vXz)), yakin = 1.0 - smoothstep(0.03, 0.22, px), n0 = pN(vXz * 0.55), n1 = pN(vXz * 2.3 + 7.0), n2 = pN(vXz * 9.0 + 3.0);
      float k = abs(vIz.x) + (n0 - 0.5) * 0.34 + (n1 - 0.5) * 0.42 + (n2 - 0.5) * 0.3 * yakin; // kenar: ayak ve yağmur yemiş gibi düzensiz
      float al = (1.0 - smoothstep(0.42, 0.86, k)) * vIz.z * (0.62 + 0.38 * smoothstep(0.2, 0.62, pN(vXz * 0.21 + 19.0)));
      vec3 cg = texture2D(tCakil, vXz / 1.35).rgb * 0.6 + texture2D(tCakil, vXz / 4.1 + 0.37).rgb * 0.4; float cl = dot(cg, vec3(0.3, 0.59, 0.11));
      float orta = 1.0 - smoothstep(0.1, 0.62, k), tas = smoothstep(0.72, 0.9, n2) * (1.0 - orta) * yakin;
      diffuseColor.rgb *= mix(1.0, clamp(0.45 + cl * 1.25, 0.5, 1.6), 0.85) * (0.86 + 0.2 * orta) * (0.92 + 0.16 * n0) * (1.0 - 0.3 * tas);
      diffuseColor.rgb *= 1.0 - 0.38 * uIslak * (1.0 - uKar);
      vec3 ezik = kisKarRengi(vXz) * mix(vec3(0.86, 0.89, 0.93), vec3(0.68, 0.71, 0.76), orta * (0.35 + 0.65 * n1)) * (0.94 + 0.12 * n2); // karda: çiğnenmiş, gölgeli iz
      diffuseColor.rgb = mix(diffuseColor.rgb, ezik, uKar * 0.9); al *= mix(1.0, 0.85, uKar);
      diffuseColor.a *= al * mix(1.0, 0.72, smoothstep(0.08, 0.5, px)); if (diffuseColor.a < 0.012) discard;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, uIslak * (1.0 - uKar) * 0.7);');
  };
  m.customProgramCacheKey = () => 'tendurek-patika-2'; return { m, bos };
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
  const kose = (x, z, u, s, a) => { const y = zemin.y(x, z), gx = (zemin.y(x + 1.5, z) - zemin.y(x - 1.5, z)) / 3, gz = (zemin.y(x, z + 1.5) - zemin.y(x, z - 1.5)) / 3, l = Math.hypot(gx, 1, gz), lv = smo(0.15, 0.6, T.lav?.(x, z) ?? 0), kul = dip && x > dip.x0 && x < dip.x1 && z > dip.z0 && z < dip.z1 ? smo(3240, 3160, y) : 0, p = 0.93 + 0.09 * gurultu(x / 17, z / 17);
    poz.push(x - KX, y + 0.035 - KY, z - KZ); nor.push(-gx / l, 1 / l, -gz / l); for (let c = 0; c < 3; c++) { const v = OT[c] + (LAV[c] - OT[c]) * lv; renk.push((v + (KUL[c] - v) * kul) * p); } iz.push(u, s, a); return poz.length / 3 - 1; };
  for (const p of L) {
    const H = hat(p.n, adim), G = (p.gen ?? 1.2) / 2, son = H[H.length - 1][4]; let once = null;
    for (const [x, z, tx, tz, s] of H) { const w = G * (1.72 + 0.3 * gurultu(s / 9, 3.7)), kay = 0.16 * gurultu(s / 6, 11.3), a = Math.min(1, 0.15 + s / 2.5, 0.15 + (son - s) / 2.5), sat = KOL.map((u) => kose(x - tz * (u * w + kay), z + tx * (u * w + kay), u, s, a)); // görünen iz ~ gen; alfanın dağıldığı pay dışarıda
      if (once) for (let q = 0; q < KOL.length - 1; q++) dizin.push(once[q], once[q + 1], sat[q], once[q + 1], sat[q + 1], sat[q]); once = sat; }
  }
  // park yeri: araçların açtığı çakıl düzlük (yolun ucu)
  const pk = T.yollar?.[0]?.n.at(-1); if (pk) { const R = 9.5, hk = mobil ? 4 : 6, dl = mobil ? 14 : 22; let once = null; const o = kose(pk[0], pk[1], 0, 0, 0.8); for (let h = 1; h <= hk; h++) { const sat = []; for (let i = 0; i < dl; i++) { const a = (i / dl) * Math.PI * 2, r = (R * h) / hk * (1 + 0.16 * gurultu(Math.sin(a) * 1.7 + 5, Math.cos(a) * 1.7)); sat.push(kose(pk[0] + Math.sin(a) * r, pk[1] + Math.cos(a) * r, h / hk, 0, 0.8)); } for (let i = 0; i < dl; i++) { const j = (i + 1) % dl; if (!once) dizin.push(o, sat[i], sat[j]); else dizin.push(once[i], sat[i], sat[j], once[i], sat[j], once[j]); } once = sat; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3)); g.setAttribute('aIz', new THREE.Float32BufferAttribute(iz, 3)); g.setIndex(dizin); g.computeBoundingSphere();
  const { m, bos } = malzemeKur(), ag = new THREE.Mesh(g, m); ag.name = 'tendurek_patika'; ag.position.set(KX, KY, KZ); ag.receiveShadow = !mobil; ag.renderOrder = 1; ag.matrixAutoUpdate = false; ag.updateMatrix();
  const grup = new THREE.Group(); grup.name = 'tendurek_yol'; grup.add(ag);
  return { grup, ucgen: dizin.length / 3, birak() { grup.removeFromParent(); g.dispose(); m.dispose(); bos.dispose(); } };
}
export async function kur(T) { return patikaKur(T) ?? {}; } // tendurek.js PARCALAR'a 'yol' olarak eklenince bununla kurulur
