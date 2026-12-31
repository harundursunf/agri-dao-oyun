// Oyulmuş kasaba deresinin (kasaba-oyuk.js) üstü: akan su, taş duvarlı kıyılar, yolun altına giren beton ağızlar, köprülerin kirişi ve korkuluğu, dipteki taşlar.
// Kuru yatakta (k.kuru) su çizilmez, araç zorlanmaz. Her şey zemin.oyuk'taki kesitlerden kurulur; ~800 m'lik parçalar, parça başına üç çizim (su, taş, beton). Uzaktaki parça çizilmez.
//   dereKur(zemin, { mobil, ad, kopruler: [{ p, g, s }] }) → { grup, sayi, konum, suda }   konum() her karede çağrılır (ilce.js): suda araç zorlanır
import * as THREE from './lib/three.module.js';
import { AYAR, PALET } from './sahne.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { doku } from './varlik.js';
import { inceEngelEkle } from './ince-engel.js';
import { kanalBul } from './kasaba-oyuk.js';
import { DOGU } from './ilce.js';

const PARAPET = 0.42, KALIN = 0.36, KIRIS = 0.55, TAS_BOY = 2.6; // duvarın yerden yüksekliği, kalınlığı, köprü kirişinin boyu, taş dokusunun kapladığı yer (m)
const rast = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const rgb = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

// ---------- su ----------
const U = { uSaat: { value: 0 } };
function suMalzemesi(mobil) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0, transparent: true, depthWrite: false }), su = PALET.su ? '#' + PALET.su.getHexString() : '#4f8796';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uKar: HAVA_U.kar, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSu; attribute vec2 aYon; varying vec3 vSu, vYer; varying vec2 vYon;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = aSu; vYon = aYon; vYer = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSu, vYer; varying vec2 vYon; uniform float uSaat, uKar, uKarFotoVar; uniform sampler2D tKarFoto; float dBuz = 0.0, dKar = 0.0, dOt = 0.0; vec2 dEgim = vec2(0.0);
      ${KAR_RENK_GLSL}
      float dH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float dN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(dH(i), dH(i + vec2(1.0, 0.0)), u.x), mix(dH(i + vec2(0.0, 1.0)), dH(i + vec2(1.0, 1.0)), u.x), u.y); }
      float dDalga(vec2 q) { return dN(vec2(q.x * 0.8 - uSaat * 1.1, q.y * 1.9)) * 0.6 + dN(vec2(q.x * 2.1 - uSaat * 2.3, q.y * 3.7 + 7.0)) * 0.4; } // q: akış boyunca ve enine metre (ağdan gelir; dünya konumu yönle çarpılınca yön azıcık dönse desen savruluyordu)`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p = vYer.xz, q = vSu.yz, akis = normalize(vYon + vec2(1e-4, 0.0)); float px = length(fwidth(p)), orta = 1.0 - smoothstep(0.25, 2.0, px), n1 = dN(p / 4.7 + 11.0), iz = dN(vec2(q.x / 21.0, q.y / 1.6 + 9.0)), kir = dDalga(q);
      float derin = smoothstep(0.0, 1.9, vSu.x + (iz - 0.5) * 0.9); vec3 c = mix(${rgb('#69634a')}, mix(${rgb(su)}, ${rgb('#3f4d43')}, 0.86), derin) * (0.86 + 0.28 * kir * orta) * (0.92 + 0.16 * iz); // sığ kenarda dip görünür, ortası koyu
      c = mix(c, ${rgb('#c3cac2')}, 0.3 * smoothstep(0.7, 0.88, kir) * smoothstep(0.45, 0.8, n1) * orta); // taşların üstünde kırılan akıntı
      float al = mix(0.42, 0.94, derin) * smoothstep(0.0, 0.18, vSu.x);${DOGU ? `
      dOt = smoothstep(0.30, 0.60, dN(p / 1.7 + 3.0) * 0.5 + iz * 0.5 + (0.45 - derin) * 0.6) * (1.0 - smoothstep(0.15, 0.6, uKar)); // Doğubayazıt'ta uyduda açık mavi su yok: içini ot basmış, arada bulanık su duran hendek
      c = mix(c, ${rgb('#676b48')} * (0.5 + 0.6 * dN(p * 3.1) * orta + 0.3 * (1.0 - orta)), dOt * 0.92); al = mix(al, 1.0, dOt);` : ''}
      dBuz = smoothstep(0.2, 0.7, uKar) * (1.0 - smoothstep(0.9, 2.6, vSu.x + (n1 - 0.5) * 2.4 + (iz - 0.5) * 1.4) * 0.85); // kış: kenardan başlayan buz, ortada açık su
      c = mix(c * mix(1.0, 0.62, smoothstep(0.2, 0.7, uKar)), mix(${rgb('#a9bcc4')}, ${rgb('#d5dfe3')}, iz), dBuz); al = mix(al, 1.0, dBuz);
      dKar = dBuz * smoothstep(0.5, 0.9, uKar + (n1 - 0.5) * 0.3); if (dKar > 0.01) c = mix(c, kisKarRengi(p), dKar);
      diffuseColor.rgb = c; diffuseColor.a *= al;
      if (px < 0.5) { float g = 0.14, d0 = kir; dEgim = (akis * (dDalga(q + vec2(g, 0.0)) - d0) + vec2(-akis.y, akis.x) * (dDalga(q + vec2(0.0, g)) - d0)) / g * 0.13 * (1.0 - dBuz) * (1.0 - smoothstep(0.08, 0.5, px)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.34, 0.45, dBuz), 0.9, max(dKar, dOt));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(clamp(dEgim.x, -0.8, 0.8), 0.0, clamp(dEgim.y, -0.8, 0.8), 0.0)).xyz);')
      .replace('#include <lights_fragment_end>', DOGU ? '#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= mix(vec3(0.40, 0.37, 0.30), vec3(1.0), max(dBuz, dKar)); // alçak açıda bütün şerit gök mavisi parlıyordu; dar hendekte su karşı kıyıyı yansıtır' : '#include <lights_fragment_end>');
  };
  m.customProgramCacheKey = () => 'kasaba-dere-4' + (mobil ? 'm' : '') + (DOGU ? 'o' : '') + su; m.userData.outlineParameters = { visible: false }; return m;
}

// taş dokusu sarı kahve: rengi griye çekilir, açılır (derzi ve kabartısı kalır)
function griTas(m) {
  const once = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m); m.onBeforeCompile = function (s, r) { once?.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.97, 0.91) * dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), 0.82) * 1.42;'); };
  m.customProgramCacheKey = () => anahtar() + '|dere-tas'; return m;
}

// ---------- ağ biriktirici ----------
const _r = new THREE.Color();
class Biriktir {
  constructor() { this.P = []; this.N = []; this.C = []; this.V = []; this.I = []; }
  // dört köşe (çevre sırasıyla), dışarı yönü, renk, doku yeri
  dort(q, dis, renk, uv = null, ton = null) {
    const [a, b, c, d] = q, e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n); if (l < 1e-6) return; n = n.map((v) => v / l); const ters = n[0] * dis[0] + n[1] * dis[1] + n[2] * dis[2] < 0, k = this.P.length / 3; if (ters) n = n.map((v) => -v); _r.set(renk);
    q.forEach((p, i) => { this.P.push(...p); this.N.push(...n); const t = ton ? ton[i] : 1; this.C.push(_r.r * t, _r.g * t, _r.b * t); this.V.push(...(uv ? uv[i] : [0, 0])); }); if (ters) this.I.push(k, k + 2, k + 1, k, k + 3, k + 2); else this.I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // u yönünde uzanan kutu: o [x, z], u birim yön; a boyu, b soldan sağa, y alttan üste
  kutu([x, z], [ux, uz], a0, a1, b0, b1, y0, y1, renk, { alt = false, uc = true, y0b = y0, y1b = y1 } = {}) { // y0b, y1b: a1 ucundaki kotlar
    const q = (a, b, y) => [x + ux * a - uz * b, y, z + uz * a + ux * b], s = [-uz, 0, ux], t = [uz, 0, -ux]; this.dort([q(a0, b1, y0), q(a1, b1, y0b), q(a1, b1, y1b), q(a0, b1, y1)], s, renk); this.dort([q(a0, b0, y0), q(a1, b0, y0b), q(a1, b0, y1b), q(a0, b0, y1)], t, renk);
    this.dort([q(a0, b0, y1), q(a1, b0, y1b), q(a1, b1, y1b), q(a0, b1, y1)], [0, 1, 0], renk); if (alt) this.dort([q(a0, b0, y0), q(a1, b0, y0b), q(a1, b1, y0b), q(a0, b1, y0)], [0, -1, 0], renk); if (uc) { this.dort([q(a0, b0, y0), q(a0, b1, y0), q(a0, b1, y1), q(a0, b0, y1)], [-ux, 0, -uz], renk); this.dort([q(a1, b0, y0b), q(a1, b1, y0b), q(a1, b1, y1b), q(a1, b0, y1b)], [ux, 0, uz], renk); }
  }
  geo(kok, su = null) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(this.P.length), n = p.length / 3; for (let i = 0; i < p.length; i++) p[i] = this.P[i] - kok[i % 3]; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3));
    if (su) { g.setAttribute('aSu', new THREE.BufferAttribute(new Float32Array(su[0]), 3)); g.setAttribute('aYon', new THREE.BufferAttribute(new Float32Array(su[1]), 2)); } else { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.C), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.V), 2)); }
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingSphere(); return g;
  }
}

export function dereKur(zemin, { mobil = false, ad = 'dere', kopruler = [] } = {}) {
  const grup = new THREE.Group(); grup.name = ad; const O = zemin.oyuk, sayi = { cizim: 0, ucgen: 0 }; if (!O) return { grup, sayi };
  const { K, parca, D } = O, PB = Math.round(800 / D), par = new Map(), engel = [], bul = kanalBul(O), yer = (k, o, y) => [k.x + k.nx * o, y, k.z + k.nz * o];
  const al = (i) => { const h = Math.floor(i / PB); let t = par.get(h); if (!t) par.set(h, (t = { su: new Biriktir(), aSu: [[], []], tas: new Biriktir(), beton: new Biriktir(), i: h * PB })); return t; };

  // ----- su yüzü: üç sütun (kıyı, orta, kıyı); aSu: kıyıdan uzaklık, akış boyunca ve enine metre. Kapalı ağızda 3 m içeri girer -----
  for (const [i0, i1] of parca) if (!K[i0].kuru) for (let h = Math.floor(i0 / PB); h <= Math.floor((i1 - 1) / PB); h++) {
    const a = Math.max(i0, h * PB), b = Math.min(i1, (h + 1) * PB), t = al(a), S = []; for (let i = a; i <= b; i++) S.push([K[i], 0]); if (a === i0 && !K[i0].uc) S.unshift([K[i0], -3]); if (b === i1 && !K[i1].uc) S.push([K[i1], 3]);
    S.forEach(([k, ek], j) => { const l = O.suKenar(k, 0) + 0.04, r = O.suKenar(k, 1) + 0.04; for (const [o, u] of [[-l, 0], [(r - l) / 2, (l + r) / 2], [r, 0]]) { const p = yer(k, o, k.su); t.su.P.push(p[0] + k.tx * ek, p[1], p[2] + k.tz * ek); t.su.N.push(0, 1, 0); t.aSu[0].push(u, k.s + ek, o); t.aSu[1].push(k.tx, k.tz); } if (j) { const c = t.su.P.length / 3 - 3, d = c - 3; t.su.I.push(d, d + 1, c, c, d + 1, c + 1, d + 1, d + 2, c + 1, c + 1, d + 2, c + 2); } });
  }

  // ----- taş duvar: içte dikey yüz, üstünde beton harpuşta; yerden PARAPET kadar yüksek. Köprünün altında ve evin dibinde yükselmez -----
  const TON = ['#c9bfae', '#bdb3a2', '#c4b8a3'];
  const ust = (k, e) => { const y = k.yan[e]; return y.ky + (k.kopru >= 0 ? -0.03 : y.dar && y.sinir - y.w < 0.5 ? 0.12 : PARAPET); };
  for (const [i0, i1] of parca) for (const e of [0, 1]) for (let i = i0; i < i1; i++) {
    const a = K[i], b = K[i + 1], ya = a.yan[e], yb = b.yan[e]; if (!ya.duvar || !yb.duvar) continue; const m = e ? 1 : -1, t = al(i), ic = [-a.nx * m, 0, -a.nz * m], dis = [a.nx * m, 0, a.nz * m], wa = ya.w - 0.06, wb = yb.w - 0.06, ta = ust(a, e), tb = ust(b, e), ala = a.dip - 0.25, alb = b.dip - 0.25, renk = TON[Math.floor(rast(Math.floor(i / 9), e) * 3)], sa = a.s / TAS_BOY, sb = b.s / TAS_BOY;
    t.tas.dort([yer(a, m * wa, ala), yer(b, m * wb, alb), yer(b, m * wb, tb), yer(a, m * wa, ta)], ic, renk, [[sa, ala / TAS_BOY], [sb, alb / TAS_BOY], [sb, tb / TAS_BOY], [sa, ta / TAS_BOY]], [0.55, 0.55, 1, 1]);
    if (a.kopru < 0 || b.kopru < 0) { const h = 0.11, x = 0.05; // arka yüz ve harpuşta
      if (ta - ya.ky > 0.15 || tb - yb.ky > 0.15) t.tas.dort([yer(a, m * (wa + KALIN), ya.ky - 0.25), yer(b, m * (wb + KALIN), yb.ky - 0.25), yer(b, m * (wb + KALIN), tb), yer(a, m * (wa + KALIN), ta)], dis, renk, [[sa, 0], [sb, 0], [sb, (tb - yb.ky + 0.25) / TAS_BOY], [sa, (ta - ya.ky + 0.25) / TAS_BOY]]);
      t.beton.dort([yer(a, m * (wa - x), ta + h), yer(b, m * (wb - x), tb + h), yer(b, m * (wb + KALIN + x), tb + h), yer(a, m * (wa + KALIN + x), ta + h)], [0, 1, 0], '#b9b3a6'); t.beton.dort([yer(a, m * (wa - x), ta - 0.02), yer(b, m * (wb - x), tb - 0.02), yer(b, m * (wb - x), tb + h), yer(a, m * (wa - x), ta + h)], ic, '#aca698'); if (!mobil) t.beton.dort([yer(a, m * (wa + KALIN + x), ta - 0.02), yer(b, m * (wb + KALIN + x), tb - 0.02), yer(b, m * (wb + KALIN + x), tb + h), yer(a, m * (wa + KALIN + x), ta + h)], dis, '#aca698');
      if (ta - ya.ky > 0.3 && tb - yb.ky > 0.3) { const p = yer(a, m * (wa + KALIN / 2), 0), q = yer(b, m * (wb + KALIN / 2), 0), dx = q[0] - p[0], dz = q[2] - p[2]; engel.push([(p[0] + q[0]) / 2, (p[2] + q[2]) / 2, Math.atan2(dx, dz), 0.28, Math.hypot(dx, dz) / 2 + 0.05]); } }
    for (const [k, y, tt, w, yon, var_] of [[a, ya, ta, wa, -1, i > i0 && K[i - 1].yan[e].duvar], [b, yb, tb, wb, 1, i + 1 < i1 && K[i + 2]?.yan[e].duvar]]) if (!var_) t.tas.dort([yer(k, m * w, k.dip - 0.25), yer(k, m * (w + KALIN), k.dip - 0.25), yer(k, m * (w + KALIN), tt + 0.1), yer(k, m * w, tt + 0.1)], [k.tx * yon, 0, k.tz * yon], renk, [[0, 0], [KALIN / TAS_BOY, 0], [KALIN / TAS_BOY, 1], [0, 1]]); // duvarın başı
  }

  // ----- yolun altına giriş: beton alın, içi kararan kutu menfez -----
  for (const [i0, i1] of parca) for (const [i, yon] of [[i0, 1], [i1, -1]]) {
    if (K[i].uc) continue; const k = K[i], t = al(Math.min(i, i1 - 1)).beton, [l, r] = [-k.yan[0].u - 0.7, k.yan[1].u + 0.7], tepe = Math.max(k.yan[0].ky, k.yan[1].ky) + 0.5, al0 = k.dip - 0.3, a = -Math.max(0.4, k.yan[0].w - 0.25), b = Math.max(0.4, k.yan[1].w - 0.25), ag = Math.min(tepe - 0.75, k.su + 1.35), d = [k.tx * yon, 0, k.tz * yon], B = '#b4aea2';
    const yuz = (o0, o1, y0, y1) => t.dort([yer(k, o0, y0), yer(k, o1, y0), yer(k, o1, y1), yer(k, o0, y1)], d, B, null, [0.72, 0.72, 1, 1]); yuz(l, a, al0, tepe); yuz(b, r, al0, tepe); yuz(a, b, ag, tepe);
    const g = (o, y, u) => { const p = yer(k, o, y); return [p[0] - d[0] * u, y, p[2] - d[2] * u]; }, Z = [0.42, 0.42, 0.03, 0.03], R = 3; // iç: 3 m sonra karanlık
    t.dort([g(a, al0, 0), g(a, ag, 0), g(a, ag, R), g(a, al0, R)], [k.nx, 0, k.nz], '#8d887d', null, Z); t.dort([g(b, al0, 0), g(b, ag, 0), g(b, ag, R), g(b, al0, R)], [-k.nx, 0, -k.nz], '#8d887d', null, Z); t.dort([g(a, ag, 0), g(b, ag, 0), g(b, ag, R), g(a, ag, R)], [0, -1, 0], '#8d887d', null, Z); t.dort([g(a, al0, R), g(b, al0, R), g(b, ag, R), g(a, ag, R)], d, '#050505');
    t.dort([g(l, tepe, -0.06), g(r, tepe, -0.06), g(r, tepe, 0.4), g(l, tepe, 0.4)], [0, 1, 0], '#c4beb2'); const yer0 = Math.min(k.yan[0].ky, k.yan[1].ky) - 0.6; t.dort([g(l, yer0, 0.4), g(r, yer0, 0.4), g(r, tepe, 0.4), g(l, tepe, 0.4)], [-d[0], 0, -d[2]], B); for (const [o, s] of [[l, -1], [r, 1]]) t.dort([g(o, yer0, 0), g(o, yer0, 0.4), g(o, tepe, 0.4), g(o, tepe, 0)], [k.nx * s, 0, k.nz * s], B);
    const c = yer(k, (l + r) / 2, 0); engel.push([c[0] - d[0] * 0.2, c[2] - d[2] * 0.2, Math.atan2(k.nx, k.nz), 0.35, (r - l) / 2]);
  }

  // ----- köprüler: yatağın üstünde kiriş, beton kenar ve borulu korkuluk; iki yanında yolu taşıyan dolgunun yan duvarı -----
  const olcu = [];
  for (const y of kopruler) {
    const p = y.p, S = []; let L = 0; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 1.5)); if (l > 1e-3) for (let j = S.length ? 1 : 0; j <= n; j++) S.push({ x: p[i - 2] + (dx * j) / n, z: p[i - 1] + (dz * j) / n, s: L + (l * j) / n, tx: dx / l, tz: dz / l }); L += l; }
    for (const q of S) { q.y = zemin.kopruY?.(q.x, q.z) ?? zemin.y(q.x, q.z) + 0.44; q.u = bul(q.x, q.z); q.ust = !!q.u && q.u.d < 0.7; } const ic = S.filter((q) => q.ust); if (!ic.length && !S.some((q) => bul(q.x, q.z, true))) continue;
    const a0 = ic.length ? ic[0].s - 2.2 : 1e9, a1 = ic.length ? ic.at(-1).s + 2.2 : -1e9, parT = al((ic[ic.length >> 1]?.u ?? S.map((q) => bul(q.x, q.z, true)).find(Boolean)).i), t = parT.beton, tasT = parT.tas, w = y.g / 2;
    for (const m of [-1, 1]) for (let j = 1; j < S.length; j++) {
      const a = S[j - 1], b = S[j], n = (q, o) => [q.x - q.tz * o * m, q.z + q.tx * o * m], ka = n(a, w), kb = n(b, w), dx = kb[0] - ka[0], dz = kb[1] - ka[1], l = Math.hypot(dx, dz); if (l < 0.05) continue; const u = [dx / l, dz / l], kor = b.s > a0 && a.s < a1, B = m > 0 ? [-0.02, 0.24] : [-0.24, 0.02];
      if (!kor) { const za = Math.min(a.y - 0.05, zemin.y(...ka) - 0.3), zb = Math.min(b.y - 0.05, zemin.y(...kb) - 0.3), sa = a.s / TAS_BOY, sb = b.s / TAS_BOY, o = 0.2 * (m > 0 ? 1 : -1), ex = -u[1] * o, ez = u[0] * o; if (a.y - za > 0.5 || b.y - zb > 0.5) tasT.dort([[ka[0] + ex, za, ka[1] + ez], [kb[0] + ex, zb, kb[1] + ez], [kb[0] + ex, b.y - 0.1, kb[1] + ez], [ka[0] + ex, a.y - 0.1, ka[1] + ez]], [ex, 0, ez], TON[0], [[sa, za / TAS_BOY], [sb, zb / TAS_BOY], [sb, b.y / TAS_BOY], [sa, a.y / TAS_BOY]], [0.7, 0.7, 1, 1]); }
      const yerA = kor ? a.y - KIRIS : a.y - 0.22, yerB = kor ? b.y - KIRIS : b.y - 0.22, h = kor ? 0.28 : 0.1; // yatağın dışında: taş dolgu duvarı, üstünde bordür
      t.kutu(ka, u, 0, l, ...B, yerA, a.y + h, kor ? '#bdb7aa' : '#aea89b', { y0b: yerB, y1b: b.y + h, alt: kor, uc: b.s === L || a.s === 0 || (b.s <= a0) !== (S[Math.min(S.length - 1, j + 1)].s <= a0) });
      if (kor) { const e = m > 0 ? 0.11 : -0.11; for (const hh of mobil ? [0.86] : [0.58, 0.9]) t.kutu(ka, u, 0, l, e - 0.025, e + 0.025, a.y + hh, a.y + hh + 0.05, '#8f979b', { y0b: b.y + hh, y1b: b.y + hh + 0.05, uc: false, alt: !mobil }); if (!(j % (mobil ? 2 : 1))) t.kutu(ka, u, l - 0.03, l + 0.03, e - 0.03, e + 0.03, b.y + 0.26, b.y + 0.95, '#7f878b'); engel.push([(ka[0] + kb[0]) / 2, (ka[1] + kb[1]) / 2, Math.atan2(u[0], u[1]), 0.16, l / 2 + 0.05]); }
      if (kor && m > 0) t.dort([[...n(a, w)], [...n(b, w)], [...n(b, -w)], [...n(a, -w)]].map(([x, z], i) => [x, (i === 0 || i === 3 ? a.y : b.y) - KIRIS + 0.03, z]), [0, -1, 0], '#6d675c'); // tabliyenin altı
    }
    if (ic.length) { // yatakta giden araç tabliyenin kenarında durur (yoksa köprünün üstüne sıçrardı)
      const q = ic[ic.length >> 1], k = q.u.k, h = Math.max(k.yan[0].u, k.yan[1].u) + 0.2, qx = -q.tz, qz = q.tx, uz = (w + 0.6 + h * Math.abs(k.nx * qx + k.nz * qz)) / Math.max(0.4, Math.abs(k.tx * qx + k.tz * qz)), M = Math.round(uz / D);
      for (const s of [-1, 1]) { const c = K[Math.max(0, Math.min(K.length - 1, q.u.i + s * Math.max(1, M)))]; engel.push([c.x + (c.nx * (c.yan[1].u - c.yan[0].u)) / 2, c.z + (c.nz * (c.yan[1].u - c.yan[0].u)) / 2, Math.atan2(c.nx, c.nz), 0.35, (c.yan[0].u + c.yan[1].u) / 2 - 0.2]); }
      olcu.push({ x: q.x, z: q.z, acik: q.y - KIRIS - k.su, boy: a1 - a0 });
    }
  }

  // ----- dipteki taşlar: kuru yatakta sık ve ufak (sel çakılı) -----
  { const G = ['#8a8375', '#77715f', '#9b9484', '#6c675c'], SEYREK = Math.round(K.at(-1).s / (mobil ? 11 : 4)), N = SEYREK + (K.some((k) => k.kuru) ? Math.round(K.at(-1).s / (mobil ? 5 : 1.5)) : 0); for (let n = 0; n < N; n++) {
    const i = Math.floor(rast(n, 1) * (K.length - 1)), k = K[i], cakil = n >= SEYREK; if (k.kapali || k.kopru >= 0 || (cakil ? !k.kuru : k.yan[0].w + k.yan[1].w < 2.4)) continue; const e = rast(n, 2) < 0.5 ? 0 : 1, m = e ? 1 : -1, kiyi = rast(n, 3) ** 0.6, o = m * k.yan[e].w * kiyi * (cakil ? 1.15 : 1), r = cakil ? 0.05 + 0.24 * rast(n, 4) ** 3 : 0.12 + 0.34 * rast(n, 4) ** 2, x = k.x + k.nx * o + k.tx * (rast(n, 5) - 0.5) * D * 0.8, z = k.z + k.nz * o + k.tz * (rast(n, 5) - 0.5) * D * 0.8, y = O.y(x, z); if (y === null) continue;
    const t = al(i).beton, A = rast(n, 6) * 6.28, c = G[n % 4], p = (a, q, h) => [x + Math.cos(a) * r * q * 1.25, y + h * r, z + Math.sin(a) * r * q]; for (let j = 0; j < 5; j++) { const a = A + (j * 6.283) / 5, b = A + ((j + 1) * 6.283) / 5, d = [Math.cos((a + b) / 2), 0.5, Math.sin((a + b) / 2)], f = (v) => 0.85 + 0.3 * rast(n, 10 + (v % 5)); t.dort([p(a, f(j), -0.3), p(b, f(j + 1), -0.3), p(b, 0.62 * f(j + 1), 0.62), p(a, 0.62 * f(j), 0.62)], d, c); } t.dort([p(A, 0.6, 0.62), p(A + 1.5, 0.62, 0.66), p(A + 3.1, 0.6, 0.6), p(A + 4.7, 0.6, 0.64)], [0, 1, 0], c);
  } }

  // ----- ağlar -----
  const yap = (oz) => { const m = AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...oz }); m.userData.outlineParameters = { visible: false }; return m; };
  const bos = new THREE.DataTexture(new Uint8Array([196, 188, 172, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const M = { su: suMalzemesi(mobil), tas: griTas(yap({ vertexColors: true, map: bos })), beton: yap({ vertexColors: true }) }, MENZIL = mobil ? 500 : 1100, parcalar = [];
  if (typeof document !== 'undefined') doku('saray_moloz_renk').then((t) => { if (t) M.tas.map = t; });
  for (const t of par.values()) for (const tur of ['su', 'tas', 'beton']) {
    const b = t[tur]; if (!b.I.length) continue; const k = K[Math.min(K.length - 1, t.i + (PB >> 1))], kok = [k.x, k.dip, k.z], g = b.geo(kok, tur === 'su' ? t.aSu : null), o = new THREE.Mesh(g, M[tur]), r = g.boundingSphere.center.length() + g.boundingSphere.radius, l = new THREE.LOD(); o.name = `${ad}_${tur}`; o.receiveShadow = true; o.castShadow = !mobil && tur !== 'su'; if (tur === 'su') { o.renderOrder = 1; o.onBeforeRender = () => { U.uSaat.value = (performance.now() / 1000) % 3600; }; }
    l.position.set(...kok); l.addLevel(o, 0); l.addLevel(new THREE.Object3D(), (tur === 'su' ? 2.2 : 1) * MENZIL + r); grup.add(l); sayi.cizim++; sayi.ucgen += b.I.length / 3; parcalar.push({ tur, x: k.x, z: k.z, r, ucgen: b.I.length / 3 });
  }
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  inceEngelEkle(zemin, { kutu: engel });

  // ----- sürüş: suda çamur gibi direnç; donunca kayar. koyler.js bu işlevleri sonradan yeniden yazar: her karede yerinde mi bakılır (taslicay-nehir.js ile aynı düzen) -----
  const donmus = () => (zemin.hava?.kar ?? 0) > 0.5, suda = (x, z) => { const q = bul(x, z); if (!q || q.d > 0 || q.k.kuru || zemin.kopruY?.(x, z) != null) return 0; const v = O.suKenar(q.k, q.e) - q.o; return v <= 0.1 ? 0 : 0.6 * Math.min(1, v / 0.8); };
  const SAR = { camur: (e) => (x, z) => { const s = suda(x, z); return s && !donmus() ? Math.max(e(x, z), s) : e(x, z); }, zeminTuru: (e) => (x, z) => (suda(x, z) > 0.25 ? (donmus() ? 'buz' : 'camur') : e(x, z)) };
  let sina = null; for (const k of K) if (!k.kapali && suda(k.x, k.z) >= 0.6) { sina = [k.x, k.z]; break; }
  const yerinde = { camur: () => donmus() || zemin.camur(...sina) >= 0.6 - 1e-6, zeminTuru: () => ['camur', 'buz'].includes(zemin.zeminTuru(...sina)) };
  const konum = () => { if (sina) for (const a in SAR) { const e = zemin[a]; if (typeof e === 'function' && !yerinde[a]()) zemin[a] = SAR[a](e.bind(zemin)); } }; konum();
  return { grup, sayi, parcalar, konum, suda, engel, kopruler: olcu };
}
