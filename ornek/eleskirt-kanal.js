// Eleşkirt çarşısının içinden geçen beton duvarlı dere kanalı (kuzeyde köprüden çevre yoluna ~830 m), korkulukları ve cadde geçişleri (kodla çizim).
//   KANAL_YER | kanalVeri(sehir): dunyaKur'dan önce, haritadaki dere çizgisini ölçülen eksene çeker | kanalBos(x, z) | kanalKur(zemin, { mobil }) → { grup, geceAyarla, sayi }
// Uydudan: eksen ve üstü kapalı geçişlerin yeri. Videodan (2026 havadan, yaz gezisi yerden): düz beton duvar, siyah demir korkuluk, kuru taban, ortada ince su.
// TAHMİN: derinlik (2,6 m), en (6 m; uydu eski, geniş yatağı gösteriyor), z −112'nin kuzeyi (eski doğal yatak, haritadaki gibi bırakıldı).
// Arazi ağı 16 m'lik: 6 m'lik kanal kazılamaz. Ağız tek yüzeydir; gölgelendirici bakış ışınını duvar ve tabanla kesiştirir, içi gerçek derinlikte görünür.
import * as THREE from './lib/three.module.js';
import { HAVA_U } from './stiller/ortak.js';
import { bolumKur, cift, bir, uz, ara } from './eleskirt-ortak.js';

const EN = 3, DER = 2.6, AGIZ = 0.34; // yarı en, derinlik, ağız yüzeyinin araziden yüksekliği (dere şeridi 0,30; yollar 0,36+)
const HAM = [ // üstü açık parçalar, kuzeyden güneye
  [[-126.8, -112], [-124.5, -60], [-120, -25], [-112.5, 5], [-105, 25], [-96, 46], [-80.5, 78], [-68, 102], [-60, 123], [-57.6, 131]],
  [[-51.5, 160], [-45, 172], [-37.5, 181], [-20, 199.5], [0, 209], [12, 213.4]],
  [[29.5, 224], [38, 231], [49, 241], [66, 260], [74.6, 269.3]], // 103 numaralı sokağın üstü kapalı geçişi (uydu, 2026 videosu)
  [[86.3, 281.3], [102.2, 297.3], [147, 327.4], [195, 367], [215, 385.2]],
  [[240.5, 394.6], [260, 404], [282, 417], [310, 430.5], [338, 447], [349, 456]],
  [[358.5, 466], [382, 494], [404.5, 519.5]],
];
const yumusat = (P) => { let L = P; for (let k = 0; k < 2; k++) L = L.flatMap((q, i) => (i ? [ara(L[i - 1], q, 0.25), ara(L[i - 1], q, 0.75)] : [])).filter(Boolean).reduce((t, q, i, D) => (i === 0 ? [L[0], q] : i === D.length - 1 ? [...t, q, L.at(-1)] : [...t, q]), []); return L; };
const ornekle = (P, adim) => { const u = [0]; for (let i = 1; i < P.length; i++) u.push(u[i - 1] + uz(P[i - 1], P[i])); const n = Math.max(2, Math.round(u.at(-1) / adim)), L = []; let j = 1; for (let k = 0; k <= n; k++) { const s = (u.at(-1) * k) / n; while (j < P.length - 1 && u[j] < s) j++; L.push(ara(P[j - 1], P[j], (s - u[j - 1]) / (u[j] - u[j - 1] || 1))); } L.boy = u.at(-1); return L; };
const PARCA = HAM.map(yumusat), EKSEN = PARCA.flat(), KUTU = PARCA.map((P) => [Math.min(...P.map((q) => q[0])) - 5, Math.min(...P.map((q) => q[1])) - 5, Math.max(...P.map((q) => q[0])) + 5, Math.max(...P.map((q) => q[1])) + 5]);
const mesafe = (x, z, P) => { let e = 1e9; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], dx = P[i][0] - a, dz = P[i][1] - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); e = Math.min(e, Math.hypot(a + dx * t - x, b + dz * t - z)); } return e; };
export const KANAL_YER = [{ x: -92, z: 10, r: 130 }, { x: 80, z: 275, r: 190 }, { x: 320, z: 455, r: 110 }];
export const kanalBos = (x, z) => PARCA.some((P, i) => { const k = KUTU[i]; return x > k[0] && x < k[2] && z > k[1] && z < k[3] && mesafe(x, z, P) < EN + 1; });

export function kanalVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.dereler) || sehir.eleskirtKanal) return 0; const yakin = (d) => { const p = cift(d.p); return d.g < 4 && p.some(([x, z]) => mesafe(x, z, EKSEN) < 14); }, E = sehir.dereler.filter(yakin); if (!E.length) return 0;
  const kuzey = E.map((d) => cift(d.p)).filter((p) => Math.min(...p.map((q) => q[1])) < -200).map((p) => (p[0][1] < p.at(-1)[1] ? p : [...p].reverse()).filter((q) => q[1] < -122))[0] ?? [], guney = [[424, 545], [444, 570]];
  sehir.dereler = [...sehir.dereler.filter((d) => !yakin(d)), { ...E[0], p: [...kuzey, ...EKSEN, ...guney].flat().map(bir) }];
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !kanalBos(x, z)); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => !cift(w.p ?? w).some((q, i, L) => kanalBos(...q) || (i && kanalBos(...ara(L[i - 1], q, 0.5)))));
  sehir.eleskirtKanal = true; return E.length;
}

const AG = `vec2 kd = vec2(dot(vKanB.xz, vKanT), dot(vKanB.xz, vec2(-vKanT.y, vKanT.x))); float asagi = max(-vKanB.y, 1e-3), tZ = ${DER.toFixed(2)} / asagi, tD = abs(kd.y) > 1e-4 ? ((kd.y > 0.0 ? ${EN.toFixed(2)} : -${EN.toFixed(2)}) - vKan.y) / kd.y : 1e6, tU = abs(kd.x) > 1e-4 ? ((kd.x > 0.0 ? vKan.z : 0.0) - vKan.x) / kd.x : 1e6;
  float tK = min(tZ, min(tD, tU)), kS = vKan.x + kd.x * tK, kV = vKan.y + kd.y * tK, kY = asagi * tK; vec3 kR; float kG = kN(vec2(kS, kV) * 0.7) * 0.6 + kN(vec2(kS, kV + kY) * 3.1) * 0.4;
  if (tK == tZ) { // taban: beton, kenarda mil ve ot, ortada ince su
    float su = smoothstep(0.75, 0.5, abs(kV + sin(kS * 0.13) * 0.9 + (kN(vec2(kS * 0.5, 3.0)) - 0.5) * 0.9)), ot = smoothstep(0.55, 0.8, kN(vec2(kS * 0.35, kV * 0.9 + 9.0)) + 0.25 * smoothstep(1.4, 2.9, abs(kV)));
    kR = mix(vec3(0.27, 0.25, 0.21), vec3(0.36, 0.34, 0.29), kG); kR = mix(kR, vec3(0.13, 0.19, 0.07), ot * 0.8); kR = mix(kR, vec3(0.07, 0.1, 0.1), su); kR = mix(kR, vec3(0.75, 0.8, 0.88), uKanKar * (1.0 - su) * 0.95); kR *= 0.62 + 0.2 * smoothstep(${EN.toFixed(1)}, 0.6, abs(kV)); nKanSu = su;
  } else { // duvar: beton, kalıp izi, dipte ıslak şerit
    float b = (tK == tD) ? kS : kV; kR = mix(vec3(0.4, 0.39, 0.36), vec3(0.52, 0.51, 0.47), kN(vec2(b * 0.6, kY * 1.7)) * 0.7 + kG * 0.3); kR *= 1.0 - 0.22 * smoothstep(0.05, 0.0, abs(fract(b / 6.0) - 0.5) * 6.0) - 0.1 * smoothstep(0.03, 0.0, abs(kY - 1.3)); kR *= 1.0 - 0.35 * smoothstep(1.6, 2.6, kY + kG * 0.4); kR *= 0.95 - 0.13 * kY; }
  diffuseColor.rgb = kR;`;
function agizMalzeme() { // bakış ışını kanalın yerel çerçevesinde çözülür
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }); m.userData.outlineParameters = { visible: false };
  m.onBeforeCompile = (s) => { s.uniforms.uKanKar = HAVA_U.kar;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aKan; attribute vec2 aYon; varying vec3 vKan, vKanB; varying vec2 vKanT;').replace('#include <project_vertex>', '#include <project_vertex>\nvKan = aKan; vKanT = aYon; vKanB = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vKan, vKanB; varying vec2 vKanT; uniform float uKanKar; float nKanSu = 0.0;
      float kH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float kN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1.0, 0.0)), f.x), mix(kH(i + vec2(0.0, 1.0)), kH(i + 1.0), f.x), f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>\n{ ${AG} }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.18, nKanSu * (1.0 - 0.7 * uKanKar));'); };
  m.customProgramCacheKey = () => 'eleskirt-kanal-1'; return m;
}

const yonler = (L) => L.map((_, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = uz(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
function agizKur(zemin, mobil) { const p = [], n = [], k = [], y = [], ind = []; for (const P of PARCA) { const L = ornekle(P, mobil ? 6 : 3), T = yonler(L), b0 = p.length / 3; L.forEach(([x, z], i) => { const [tx, tz] = T[i], e = zemin.y(x, z) + AGIZ, s = (L.boy * i) / (L.length - 1); for (const v of [-EN, EN]) { p.push(x - tz * v, Math.max(e, zemin.y(x - tz * v, z + tx * v) + AGIZ), z + tx * v); n.push(0, 1, 0); k.push(s, v, L.boy); y.push(tx, tz); } if (i) { const a = b0 + i * 2; ind.push(a - 2, a - 1, a, a - 1, a + 1, a); } }); }
  const g = new THREE.BufferGeometry(); for (const [ad, d, m] of [['position', p, 3], ['normal', n, 3], ['aKan', k, 3], ['aYon', y, 2]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(d, m)); g.setIndex(ind); g.computeBoundingSphere(); const o = new THREE.Mesh(g, agizMalzeme()); o.name = 'eleskirt_kanal_agiz'; o.receiveShadow = true; o.matrixAutoUpdate = false; return o; }

const BETON = '#b4b1a8', KAPAK = '#c6c3ba', DEMIR = '#23262a';
function kenarCiz(B, P) { // iki yanda bordür duvar ve korkuluk, uçlarda enine korkuluk
  const { mobil, Y, A } = B, L = ornekle(P, mobil ? 8 : 4), T = yonler(L), O = EN + 0.32, nk = (i, v) => [L[i][0] - T[i][1] * v, L[i][1] + T[i][0] * v], kot = (i, v) => Math.max(Y(...nk(i, v)), Y(...L[i])), H = 0.72, n = L.length - 1;
  const hat = (a, b, ya, yb, dis) => { // a → b korkuluk: iki yatay demir, dikme, bilgisayarda ince çubuk
    const l = uz(a, b), q = (t, y) => { const w = ara(a, b, t); return [w[0], ya + (yb - ya) * t + y, w[1]]; }; for (const y of mobil ? [0.95] : [0.12, 0.95]) { const u = [q(0, y), q(1, y)]; A.cok([u[0], u[1], u[1].map((v, e) => v + (e === 1 ? 0.06 : 0)), u[0].map((v, e) => v + (e === 1 ? 0.06 : 0))], DEMIR, dis); A.cok([u[0], u[1], u[1].map((v, e) => v + (e === 1 ? 0.06 : 0)), u[0].map((v, e) => v + (e === 1 ? 0.06 : 0))], DEMIR, dis.map((v) => -v)); }
    B.boru(q(0, 0), q(0, 1.04), 0.035, DEMIR, { m: 4 }); if (mobil) return; const c = Math.max(1, Math.round(l / 0.42)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let i = 1; i < c; i++) { const w = q(i / c, 0.12), e = 0.014; for (const s of [1, -1]) A.cok([[w[0] - d[0] * e, w[1], w[2] - d[1] * e], [w[0] + d[0] * e, w[1], w[2] + d[1] * e], [w[0] + d[0] * e, w[1] + 0.84, w[2] + d[1] * e], [w[0] - d[0] * e, w[1] + 0.84, w[2] - d[1] * e]], DEMIR, dis.map((v) => v * s)); } };
  for (const s of [-1, 1]) for (let i = 1; i <= n; i++) { const a = nk(i - 1, s * EN), b = nk(i, s * EN), c = nk(i, s * O), d = nk(i - 1, s * O), ya = kot(i - 1, s * O), yb = kot(i, s * O), dis = [-T[i][1] * s, 0, T[i][0] * s], g = (p, y) => [p[0], y, p[1]];
    A.cok([g(d, ya - 0.4), g(c, yb - 0.4), g(c, yb + H), g(d, ya + H)], BETON, dis); A.cok([g(a, ya + AGIZ - 0.05), g(b, yb + AGIZ - 0.05), g(b, yb + H), g(a, ya + H)], BETON, dis.map((v) => -v)); A.cok([g(a, ya + H), g(b, yb + H), g(c, yb + H), g(d, ya + H)], KAPAK, [0, 1, 0]); hat(nk(i - 1, s * (EN + 0.16)), nk(i, s * (EN + 0.16)), ya + H, yb + H, dis); B.engel.push([...nk(i - 1, s * (EN + 0.16)), ...nk(i, s * (EN + 0.16)), 0.2]); }
  for (const [i, s] of [[0, -1], [n, 1]]) { const a = nk(i, -O), b = nk(i, O), y = Math.max(kot(i, -O), kot(i, O)), t = T[i], o = (p, d) => [p[0] + t[0] * d * s, p[1] + t[1] * d * s], g = (p, h) => [p[0], y + h, p[1]], dis = [t[0] * s, 0, t[1] * s];
    A.cok([g(o(a, 0.3), -0.4), g(o(b, 0.3), -0.4), g(o(b, 0.3), H), g(o(a, 0.3), H)], BETON, dis); A.cok([g(a, AGIZ - 0.05), g(b, AGIZ - 0.05), g(b, H), g(a, H)], BETON, dis.map((v) => -v)); A.cok([g(a, H), g(b, H), g(o(b, 0.3), H), g(o(a, 0.3), H)], KAPAK, [0, 1, 0]); hat(o(a, 0.15), o(b, 0.15), y + H, y + H, dis); const e = o(b, 0.15); B.boru(g(e, H), g(e, H + 1.04), 0.035, DEMIR, { m: 4 }); B.engel.push([...o(a, 0.15), ...e, 0.2]); }
}
function gecitCiz(B, a, b) { // üstü kapalı geçiş: iki parçanın ucu arasındaki beton döşeme (cadde bunun üstünden geçer)
  const l = uz(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = (p, v) => [p[0] - t[1] * v, p[1] + t[0] * v], O = EN + 0.3; B.yama([w(a, -O), w(b, -O), w(b, O), w(a, O)], 0.32, '#a9a69d', { adim: 4 });
}
export function kanalKur(zemin, { mobil = false } = {}) {
  const G = [[0], [1, 2, 3], [4, 5]], R = bolumKur('eleskirt_kanal', G.map((L, k) => ['kenar' + k, PARCA[L[0]][0], (B) => { for (const i of L) { kenarCiz(B, PARCA[i]); if (i) gecitCiz(B, PARCA[i - 1].at(-1), PARCA[i][0]); } }]), zemin, mobil), a = agizKur(zemin, mobil); R.grup.add(a); R.sayi.cizim++; R.sayi.ucgen += a.geometry.index.count / 3; return R;
}
export const KANAL_OLCU = { PARCA, EN, YURU: [[[-66, 146], [-44, 150]], [[219, 398], [240, 401]]] }; // deneme betiği için
