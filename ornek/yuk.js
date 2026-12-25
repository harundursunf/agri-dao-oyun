// Taşınan yük: çuval (üstü baskılı), süt güğümü, saman balyası. Biçimi ve dokusu kodla çizilir; her ürün tek InstancedMesh (tek çizim).
// Biçimler birim küpün içindedir (−0,5…0,5); boyu yiginDiz verir. tasima.js ve erzak.js (karisikYuk) kullanır; bakmak için araclar/esya-studyo.mjs.
import * as THREE from './lib/three.module.js';
import { PIKAP_KASA } from './arac-pikap.js';

export const URUNLER = [
  { ad: 'patates çuvalı', kisa: 'patates', renk: '#c8a97c', boy: [0.5, 0.34, 0.78], kg: 50, adet: [10, 18], bicim: 'cuval' },
  { ad: 'buğday çuvalı', kisa: 'buğday', renk: '#e2d9c2', boy: [0.5, 0.34, 0.78], kg: 50, adet: [10, 18], bicim: 'cuval' },
  { ad: 'süt güğümü', kisa: 'süt', renk: '#c6cacd', boy: [0.36, 0.62, 0.36], kg: 40, adet: [8, 15], silindir: true, bicim: 'gugum' },
  { ad: 'saman balyası', kisa: 'saman', renk: '#ecd5a0', boy: [0.5, 0.42, 0.85], kg: 25, adet: [10, 18], bicim: 'balya' },
];
const OTURMA = { cuval: 0.86, balya: 0.97, gugum: 1 }; // üstteki çuval alttakilerin arasına oturur

const rast = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const paket = (P, C, duz, UV = null) => { const g = new THREE.BufferGeometry(); if (UV) g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (duz) g.computeVertexNormals(); return g; };

// Dolu çuval: yastık gibi şişkin, iki ucu dikişle yassılmış, altı düz oturur; doku boydan boya sarılır (u: boy, v: çevre; üst yüz v = 0,75)
export function cuvalGeo(mobil, B = mobil ? 7 : 12, A = mobil ? 10 : 16) { // B: boyuna, A: çevrede dilim (kamyon yükü daha seyrek ister)
  const P = [], C = [], U = [], ix = [];
  for (let i = 0; i <= B; i++) {
    const t = i / B * 2 - 1, z = t * (1 - 0.05 * Math.abs(t)) * 0.525, s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 3.4)), 0.5), h = 0.07 + 0.93 * s, w = 0.84 + 0.16 * s;
    for (let j = 0; j <= A; j++) {
      const a = j / A * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), us = 0.72, jj = j % A, kir = (rast(i * 17 + jj * 3.7) - 0.5) * 0.045 * s;
      const x = Math.sign(c) * Math.pow(Math.abs(c), us) * 0.5 * w * (1 + kir), y = Math.sign(q) * Math.pow(Math.abs(q), us) * 0.54 * h * (1 + kir);
      P.push(x, Math.max(y, -0.5), z); U.push(i / B, 1 - j / A);
      const dikis = i === 0 || i === B ? 0.6 : i === 1 || i === B - 1 ? 0.88 : 1, k = dikis * (0.80 + 0.2 * (q * 0.5 + 0.5)) * (0.95 + 0.10 * rast(i * 5.3 + jj * 11.1)); C.push(k, k, k);
    }
  }
  for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const uc of [0, B]) { const o = P.length / 3, z = P[uc * (A + 1) * 3 + 2]; P.push(0, 0, z); C.push(0.5, 0.5, 0.5); U.push(uc ? 1 : 0, 0.5); for (let j = 0; j < A; j++) { const a = uc * (A + 1) + j; uc ? ix.push(o, a, a + 1) : ix.push(o, a + 1, a); } }
  const g = paket(P, C, false, U); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i <= B; i++) { const a = i * (A + 1), b = a + A, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } // dikişsiz gölge
  return g;
}
// Süt güğümü: geniş gövde, dar boyun, oturan kapak, omuzda iki kulp
function gugumGeo(mobil) {
  const A = mobil ? 10 : 18, K = [[0.44, -0.5, 0.6], [0.47, -0.47, 0.7], [0.47, -0.43, 0.95], [0.455, -0.42, 0.7], [0.455, 0.10, 1], [0.47, 0.115, 1.1], [0.455, 0.13, 0.85], [0.40, 0.21, 1], [0.27, 0.29, 0.95], [0.255, 0.36, 0.7], [0.33, 0.37, 0.6], [0.34, 0.41, 1.1], [0.33, 0.45, 1.05], [0.12, 0.465, 0.95], [0.10, 0.50, 1.05], [0, 0.50, 1.05]];
  const P = [], C = [], uc = (a, b, c) => { for (const [q, k] of [a, b, c]) { P.push(...q); C.push(k, k, k * 1.02); } };
  const nok = (i, j) => { const [r, y, k] = K[i], a = j / A * Math.PI * 2; return [[Math.cos(a) * r, y, Math.sin(a) * r], k * (0.92 + 0.08 * Math.cos(a * 3))]; };
  for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < A; j++) { const a = nok(i, j), b = nok(i, j + 1), c = nok(i + 1, j), d = nok(i + 1, j + 1); uc(a, c, b); if (K[i + 1][0] > 0) uc(b, c, d); }
  const kulp = new THREE.TorusGeometry(0.085, 0.022, mobil ? 4 : 6, mobil ? 6 : 10, Math.PI).toNonIndexed();
  for (const s of [1, -1]) { const k = kulp.clone().rotateZ(-Math.PI / 2 * s).translate(0.40 * s, 0.24, 0), p = k.attributes.position; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(0.7, 0.7, 0.72); } }
  const e = paket(P, C, true), n = e.attributes.normal, p = e.attributes.position, top = new Map(), an = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; // yan yana yüzlerin normali ortalanır (yalnız çevre boyunca yumuşak)
  for (let i = 0; i < p.count; i++) { const k = an(i) + (Math.abs(n.getY(i)) > 0.8 ? 'u' : 'y'), v = top.get(k) ?? new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); top.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = top.get(an(i) + (Math.abs(n.getY(i)) > 0.8 ? 'u' : 'y')), L = v.length() || 1; n.setXYZ(i, v.x / L, v.y / L, v.z / L); }
  return e;
}
// Saman balyası: sıkışmış saman (doku), kenarlarından uçan saplar, iki sıra turuncu ip
function balyaGeo(mobil) {
  const P = [], N = [], C = [], U = [], n = mobil ? [2, 2, 3] : [4, 3, 7], B = [0.5, 0.42, 0.85];
  const tit = (q) => { const k = Math.round(q[0] * 97) * 13.7 + Math.round(q[1] * 89) * 5.1 + Math.round(q[2] * 83) * 2.3; return [q[0] + (rast(k) - 0.5) * 0.032, q[1] + (rast(k + 7) - 0.5) * 0.036, q[2] + (rast(k + 19) - 0.5) * 0.02]; };
  for (let e = 0; e < 3; e++) for (const s of [1, -1]) { const u = (e + 1) % 3, v = (e + 2) % 3, uz = B[u] > B[v] ? u : v, ki = uz === u ? v : u; for (let i = 0; i < n[u]; i++) for (let j = 0; j < n[v]; j++) {
    const nok = (a, b) => { const q = [0, 0, 0]; q[e] = 0.485 * s; q[u] = (a / n[u] - 0.5) * 0.97; q[v] = (b / n[v] - 0.5) * 0.97; return q; }, a = nok(i, j), b = nok(i + 1, j), c = nok(i + 1, j + 1), d = nok(i, j + 1);
    for (const T of s > 0 ? [[a, b, c], [a, c, d]] : [[a, c, b], [a, d, c]]) for (const q of T) { const kn = Math.max(...[u, v].map((x) => Math.abs(q[x]))) > 0.47 ? 0.86 : 1, no = [0, 0, 0]; P.push(...tit(q)); no[e] = s; no[u] = q[u] * 0.5; no[v] = q[v] * 0.5; const l = Math.hypot(...no); N.push(no[0] / l, no[1] / l, no[2] / l); C.push(kn, kn, kn); U.push(q[uz] * B[uz] * 2 + e * 0.37 + s * 0.21, q[ki] * B[ki] * 2 + e * 0.23); }
  } }
  if (!mobil) for (let i = 0; i < 44; i++) { // uçan saplar: kenarlardan dışarı ince üçgenler (iki yüzlü)
    const a = rast(i * 3.3) * Math.PI * 2, z = (rast(i * 7.7) - 0.5) * 0.96, x = Math.sign(Math.cos(a)) * Math.min(0.48, Math.abs(Math.cos(a)) * 0.7), y = Math.sign(Math.sin(a)) * Math.min(0.48, Math.abs(Math.sin(a)) * 0.7), g = [x, y, z], h = [x + 0.012, y, z + 0.012], t = [x * 1.13 + (rast(i) - 0.5) * 0.1, y * 1.12 + (rast(i + 3) - 0.5) * 0.12, z + (rast(i + 9) - 0.5) * 0.14];
    for (const T of [[g, h, t], [g, t, h]]) for (const q of T) { P.push(...q); N.push(0, 1, 0); C.push(1.1, 1.1, 1.05); U.push(0.5, 0.5); }
  }
  for (const z of [-0.2, 0.2]) for (const [w, h, x, y] of [[1.01, 0.016, 0, 0.503], [1.01, 0.016, 0, -0.494], [0.016, 1, 0.501, 0], [0.016, 1, -0.501, 0]]) { const t = new THREE.BoxGeometry(w, h, 0.013).toNonIndexed().translate(x, y, z); P.push(...t.attributes.position.array); N.push(...t.attributes.normal.array); for (let i = 0; i < t.attributes.position.count; i++) { C.push(1.25, 0.42, 0.12); U.push(0.5, 0.5); } } // ip
  const g = paket(P, C, false, U); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}

// ---- dokular ----
const YAZI = '"Barlow C", "Arial Narrow", system-ui, "Segoe UI", sans-serif';
const tuval = (T) => { const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'); g.scale(T / 512, T / 512); return [c, g]; };
const dokuya = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export function cuvalDoku(kisa, mobil) { // x: çuvalın boyu, y: çevresi (üst yüz y = 128). Patates: kaba jüt, buğday: beyaz örgü ve yeşil şerit
  const [c, g] = tuval(mobil ? 256 : 512), jut = kisa === 'patates', ad = jut ? 1 : 2, a = jut ? 6 : 4;
  g.fillStyle = jut ? '#e9e0d2' : '#f6f4ee'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += a) { g.fillStyle = `rgba(60,40,20,${(jut ? 0.10 : 0.04) + rast(y) * (jut ? 0.16 : 0.05)})`; g.fillRect(0, y, 512, a * 0.45); }
  for (let x = 0; x < 512; x += a) { g.fillStyle = `rgba(60,40,20,${(jut ? 0.08 : 0.03) + rast(x + 900) * (jut ? 0.16 : 0.05)})`; g.fillRect(x, 0, a * 0.45, 512); }
  for (let i = 0; i < 26; i++) { const x = rast(i * 2.1) * 512, y = rast(i * 4.7) * 512, r = 20 + rast(i) * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(92,66,36,${0.05 + rast(i + 40) * 0.10})`); q.addColorStop(1, 'rgba(92,66,36,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } // toprak lekesi
  if (ad === 2) for (const y of [66, 184]) { g.fillStyle = 'rgba(38,112,62,0.85)'; g.fillRect(0, y, 512, 9); g.fillStyle = 'rgba(196,60,40,0.8)'; g.fillRect(0, y + (y < 128 ? -7 : 12), 512, 4); }
  g.fillStyle = jut ? 'rgba(70,34,16,0.82)' : 'rgba(28,92,52,0.92)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(256, 128); g.scale(1, 0.62); // çevre yönünde sıkıştırma: 366 / 656 nokta/m
  g.font = `800 104px ${YAZI}`; g.fillText(jut ? 'PATATES' : 'BUĞDAY', 0, -22); g.font = `700 54px ${YAZI}`; g.fillText('50 KG', 0, 52); g.restore();
  for (const x of [14, 498]) { g.strokeStyle = 'rgba(40,30,20,0.75)'; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); g.setLineDash([]); } // ağız dikişi
  return dokuya(c);
}
function samanDoku(mobil) {
  const [c, g] = tuval(mobil ? 256 : 512); g.fillStyle = '#a08a5e'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
  for (let i = 0; i < 2600; i++) {
    const a = rast(i * 1.7) < 0.72 ? Math.PI / 2 + (rast(i * 2.9) - 0.5) * 0.9 : rast(i * 5.1) * 3.14, l = 14 + rast(i * 3.1) * 46, x = rast(i * 7.3) * 512, y = rast(i * 9.7) * 512, k = i / 2600, t = 0.42 + k * 0.5 + rast(i * 11.3) * 0.22;
    g.strokeStyle = `rgb(${Math.min(255, 255 * t) | 0},${Math.min(255, 240 * t) | 0},${Math.min(255, 200 * t) | 0})`; g.lineWidth = 1.6 + rast(i * 13.1) * 2.4;
    for (const [ox, oy] of [[0, 0], [x < 50 ? 512 : x > 462 ? -512 : 0, y < 50 ? 512 : y > 462 ? -512 : 0]]) { g.beginPath(); g.moveTo(x + ox - Math.cos(a) * l / 2, y + oy - Math.sin(a) * l / 2); g.lineTo(x + ox + Math.cos(a) * l / 2, y + oy + Math.sin(a) * l / 2); g.stroke(); }
  }
  return dokuya(c);
}

const KUR = { cuval: cuvalGeo, gugum: gugumGeo, balya: balyaGeo };
export function yukKur({ mobil = false } = {}) {
  const geo = {}, mat = {}, _o = new THREE.Object3D();
  const malzeme = (u) => mat[u.kisa] ??= new THREE.MeshStandardMaterial({ vertexColors: true, ...(u.bicim === 'gugum' ? { roughness: 0.42, metalness: 0.55 } : { roughness: 0.95, metalness: 0, map: u.bicim === 'cuval' ? cuvalDoku(u.kisa, mobil) : samanDoku(mobil) }) });
  function yigin(urun, say) {
    const m = new THREE.InstancedMesh(geo[urun.bicim] ??= KUR[urun.bicim](mobil), malzeme(urun), say);
    m.name = 'yuk_' + urun.bicim; m.castShadow = !mobil; m.receiveShadow = true; m.frustumCulled = false;
    const c = new THREE.Color(urun.renk);
    for (let i = 0; i < say; i++) m.setColorAt(i, c.clone().multiplyScalar(0.88 + ((i * 37) % 10) / 40));
    return m;
  }
  function yiginDiz(m, urun, say, yer) { // yer(i) → [x, y, z, donus]: i. parçanın yeri
    const [bx, by, bz] = urun.boy;
    for (let i = 0; i < m.count; i++) {
      if (i >= say) { _o.scale.set(0, 0, 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); continue; }
      const [x, y, z, r] = yer(i); _o.position.set(x, y + by / 2, z); _o.rotation.set(0, r, 0); _o.scale.set(bx, by, bz); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  const katBoyu = (urun) => urun.boy[1] * OTURMA[urun.bicim] + 0.01;
  const egri = (i, urun) => (urun.silindir ? (rast(i) - 0.5) * 0.7 : (rast(i * 3.1) - 0.5) * 0.10); // elle istiflenmiş gibi hafif çarpık
  const kasaYeri = (urun) => (i) => { // kamyonet kasası (araclar-modeller.js: kasa x ±0,94, taban y 0,82, z −2,42…0,16; önde sabit sandık)
    if (urun.silindir) return [((i % 4) - 1.5) * 0.375, 0.88 + Math.floor(i / 20) * katBoyu(urun), -0.98 - (Math.floor(i / 4) % 5) * 0.375, egri(i, urun)]; // güğümler tek kat, yan yana
    const kat = Math.floor(i / 6), j = i % 6, sut = j % 3, sira = Math.floor(j / 3);
    return [-0.56 + sut * 0.56, 0.88 + kat * katBoyu(urun), -1.95 + sira * 0.86, egri(i, urun)];
  };
  // pikabın kasası kısa (1,47 m) ve tabanda davlumbazlar var (z −2,03…−1,03): ilk kat davlumbazların arasına, üst katlar küpeşteden küpeşteye.
  // Küpeştenin üstüne çıkan katlar takla demirine girmesin diye biraz geriye kayar. Çuval ve balya kasaya sığacak kadar basılır (boy 0,72 m)
  function kasayaDiz(m, urun, say, tur) {
    if (tur !== 'pikap') { yiginDiz(m, urun, say, kasaYeri(urun)); return; }
    const K = PIKAP_KASA, orta = (K.z0 + K.z1) / 2, tb = K.y + 0.012;
    if (urun.silindir) { // tabanda 3 + 3 + 3 + 4 (davlumbazın arkası geniş), kalanı öndekilerin kapağında
      yiginDiz(m, urun, say, (i) => { const ust = i >= 13, s = ust ? 0 : Math.min(3, Math.floor(i / 3)), q = ust ? i - 13 : i - s * 3, n = ust ? Math.max(1, Math.min(3, say - 13)) : s === 3 ? 4 : 3; return [(q - (n - 1) / 2) * 0.372, tb + (ust ? katBoyu(urun) : 0), (ust ? -0.13 : 0) + orta + (1.5 - s) * 0.362, egri(i, urun)]; }); return;
    }
    const u = { ...urun, boy: [urun.boy[0], urun.boy[1] * 0.92, 0.72] }, by = katBoyu(u);
    yiginDiz(m, u, say, (i) => { const kat = i < 4 ? 0 : 1 + Math.floor((i - 4) / 6), n = kat ? 3 : 2, q = kat ? (i - 4) % 6 : i, y = tb + kat * by, ust = y > 1.2; return [((q % n) - (n - 1) / 2) * (ust ? 0.498 : 0.51), y, orta + (0.5 - Math.floor(q / n)) * 0.73 - (ust ? 0.16 : 0), egri(i, u) * (ust ? 0.45 : 0.6)]; });
  }
  return { yigin, yiginDiz, kasayaDiz, katBoyu };
}

// ================= karışık yük (kış erzağı, Kış deposu): un çuvalı, koli, kütük, soğutucu kutu, düz kutu =================
// Bütün parçalar tek ağda birleşir (tek çizim, tek atlas). parça: { bicim, x, y, z, sx, sy, sz, rx, ry, rz, renk, ton }; biçimler birim küp.
// Atlas (dörtte birler): sol üst un çuvalı · sağ üst koli (yan yüz, altında üst yüz) · sol alt kabuk · sağ alt soğutucu, kütük ucu, düz beyaz
function karisikAtlas(mobil) {
  const T = mobil ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'); g.scale(T / 1024, T / 1024);
  const R = rast, yaz = (m, x, y, b, kal = 800, renk = null) => { if (renk) g.fillStyle = renk; g.font = `${kal} ${b}px ${YAZI}`; g.fillText(m, x, y); }; g.textAlign = 'center'; g.textBaseline = 'middle';
  // un çuvalı (x: boy, y: çevre; üst yüz y = 128, alt yüz y = 384)
  g.fillStyle = '#efeadd'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 512; i += 4) { g.fillStyle = `rgba(90,70,40,${0.03 + R(i) * 0.06})`; g.fillRect(0, i, 512, 1.8); g.fillStyle = `rgba(90,70,40,${0.03 + R(i + 77) * 0.06})`; g.fillRect(i, 0, 1.8, 512); }
  g.fillStyle = 'rgba(30,72,140,0.88)'; for (const y of [52, 196]) g.fillRect(0, y, 512, 10); g.save(); g.translate(256, 126); g.scale(1, 0.62); yaz('UN', 0, -20, 132, 800, 'rgba(26,62,126,0.92)'); yaz('50 KG', 0, 66, 46, 700); g.restore();
  // koli yan yüzü 512×300, üst yüzü 512×212
  const karton = (y, h) => { g.fillStyle = '#b58a5a'; g.fillRect(512, y, 512, h); for (let i = 0; i < 512; i += 7) { g.fillStyle = `rgba(70,42,16,${0.02 + R(i + y) * 0.07})`; g.fillRect(512 + i, y, 3, h); } for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(60,36,14,${0.03 + R(i + y) * 0.05})`; g.beginPath(); g.ellipse(512 + R(i * 3 + y) * 512, y + R(i * 5 + y) * h, 20 + R(i) * 50, 8 + R(i + 9) * 20, 0, 0, 7); g.save(); g.clip(); g.fillRect(512, y, 512, h); g.restore(); } };
  karton(0, 300); g.fillStyle = 'rgba(66,36,14,0.82)'; yaz('KURU GIDA', 768, 96, 78); yaz('KIŞ ERZAĞI', 768, 160, 44, 700);
  for (const x of [600, 936]) { g.beginPath(); g.moveTo(x, 200); g.lineTo(x + 24, 232); g.lineTo(x + 9, 232); g.lineTo(x + 9, 268); g.lineTo(x - 9, 268); g.lineTo(x - 9, 232); g.lineTo(x - 24, 232); g.closePath(); g.fill(); } g.lineWidth = 5; g.strokeStyle = 'rgba(66,36,14,0.82)'; g.strokeRect(690, 206, 156, 62); yaz('DİKKAT', 768, 239, 40, 700);
  g.fillStyle = 'rgba(214,190,140,0.75)'; g.fillRect(738, 0, 60, 46); karton(300, 212); g.fillStyle = 'rgba(40,22,8,0.75)'; g.fillRect(512, 404, 512, 4); g.fillStyle = 'rgba(222,200,152,0.72)'; g.fillRect(512, 376, 512, 60); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(512, 380, 512, 6);
  // kabuk (x: kütüğün boyu)
  g.fillStyle = '#6a4c33'; g.fillRect(0, 512, 512, 512); g.lineCap = 'round';
  for (let i = 0; i < 520; i++) { const x = R(i * 1.3) * 512, y = 512 + R(i * 2.9) * 512, l = 26 + R(i * 4.1) * 110, k = R(i * 7.7); g.strokeStyle = k > 0.5 ? `rgba(30,18,9,${0.25 + k * 0.4})` : `rgba(164,128,92,${0.12 + k * 0.4})`; g.lineWidth = 2 + R(i * 5.9) * 6; g.beginPath(); g.moveTo(x, Math.min(1018, Math.max(518, y))); g.quadraticCurveTo(Math.min(508, x + l / 2), Math.min(1018, Math.max(518, y + (R(i) - 0.5) * 14)), Math.min(508, x + l), Math.min(1018, Math.max(518, y))); g.stroke(); }
  // soğutucu yan yüzü 512×256 (512, 512)
  g.fillStyle = '#eef2f3'; g.fillRect(512, 512, 512, 256); g.fillStyle = '#c8322b'; g.fillRect(512, 690, 512, 40); yaz('İLAÇ', 768, 582, 96, 800, '#1d4f86'); yaz('SOĞUK ZİNCİR', 768, 650, 44, 700); g.fillStyle = 'rgba(20,40,60,0.10)'; g.fillRect(512, 744, 512, 24);
  // kütük ucu 256×256 (512, 768): halkalar ve çatlak; düz beyaz 256×256 (768, 768)
  g.fillStyle = '#5a3f29'; g.fillRect(512, 768, 256, 256); g.save(); g.translate(640, 896); g.fillStyle = '#d9b781'; g.beginPath(); g.arc(0, 0, 116, 0, 7); g.fill(); for (let r = 8; r < 114; r += 6 + R(r) * 6) { g.strokeStyle = `rgba(122,78,38,${0.25 + R(r + 3) * 0.35})`; g.lineWidth = 2 + R(r + 8) * 2; g.beginPath(); g.ellipse(R(r) * 4, 0, r, r * (0.94 + R(r + 5) * 0.08), 0, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(70,40,18,0.7)'; g.lineWidth = 3; for (const a of [0.4, 2.3, 4.4]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 96, Math.sin(a) * 96); g.stroke(); } g.restore();
  g.fillStyle = '#ffffff'; g.fillRect(768, 768, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const HUCRE = { un: [0, 0, 512, 512], koliYan: [512, 0, 512, 300], koliUst: [512, 300, 512, 212], kabuk: [0, 512, 512, 512], soguk: [512, 512, 512, 256], uc: [512, 768, 256, 256], duz: [840, 840, 100, 100] };
const hucre = (ad, u, v) => { const [x, y, w, h] = HUCRE[ad], p = 3; return [(x + p + u * (w - 2 * p)) / 1024, 1 - (y + p + (1 - v) * (h - 2 * p)) / 1024]; };
const _parca = {};
function parcaGeo(bicim, mobil) { // indekssiz: position, normal, uv (atlasta), color
  const an = bicim + (mobil ? 'm' : ''); if (_parca[an]) return _parca[an];
  let g, uvAd;
  if (bicim === 'un') { g = cuvalGeo(mobil).toNonIndexed(); uvAd = () => 'un'; }
  else if (bicim === 'kutuk') { // hafif yamuk gövde; eksen x
    g = new THREE.CylinderGeometry(0.5, 0.5, 1, mobil ? 7 : 11, 1).toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const uc = Math.abs(n.getY(i)) > 0.9, a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)) * (0.95 + 0.05 * Math.sin(a * 3 + 1)); p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r); if (!uc) u.setXY(i, u.getY(i), u.getX(i)); }
    g.rotateZ(Math.PI / 2); uvAd = (i) => (Math.abs(g.attributes.normal.getX(i)) > 0.9 ? 'uc' : 'kabuk');
  } else { g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); uvAd = (i) => { const y = Math.abs(g.attributes.normal.getY(i)) > 0.9; return bicim === 'koli' ? (y ? 'koliUst' : 'koliYan') : bicim === 'soguk' && !y ? 'soguk' : 'duz'; }; }
  const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const [a, b] = hucre(uvAd(i), u.getX(i), u.getY(i)); u.setXY(i, a, b); }
  if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(u.count * 3).fill(1), 3));
  return (_parca[an] = g);
}
let _karisik = null;
export function karisikYuk(L, { mobil = false, ad = 'yuk' } = {}) { // dönen ağın `count` değeri görünen parça sayısıdır (yüklenirken artar)
  const P = [], N = [], U = [], C = [], son = [], o = new THREE.Object3D(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), renk = new THREE.Color(); o.rotation.order = 'YXZ'; // önce kendi ekseninde yuvarlanır (kütük), sonra yön
  for (const p of L) {
    const g = parcaGeo(p.bicim ?? 'kutu', mobil), a = g.attributes; o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0); o.scale.set(p.sx, p.sy, p.sz); o.updateMatrix(); nm.getNormalMatrix(o.matrix); renk.set(p.renk ?? '#ffffff').multiplyScalar(p.ton ?? 1);
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(a.uv.getX(i), a.uv.getY(i)); C.push(a.color.getX(i) * renk.r, a.color.getY(i) * renk.g, a.color.getZ(i) * renk.b); }
    son.push(P.length / 3);
  }
  const g = new THREE.BufferGeometry(); for (const [k, d, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n));
  _karisik ??= new THREE.MeshStandardMaterial({ map: karisikAtlas(mobil), vertexColors: true, roughness: 0.93, metalness: 0 });
  const m = new THREE.Mesh(g, _karisik); m.name = ad; m.castShadow = !mobil; m.receiveShadow = true; m.userData.parcali = true;
  let say = L.length; Object.defineProperty(m, 'count', { get: () => say, set: (n) => { say = Math.max(0, Math.min(L.length, Math.round(n))); g.setDrawRange(0, say ? son[say - 1] : 0); m.visible = say > 0; } });
  m.dispose = () => g.dispose(); return m;
}
