// Kamyon kasasının iç ölçüsü ve kasaya dizilen yükler.
// Yükün tamamı 2 çizim: bütün parçalar tek ağda (adet arttıkça drawRange uzar, ağ yeniden kurulmaz) + saman yükünün halatları.
// Denemek için: node araclar/agir-yuk-dene.mjs (çakışma, sınır, destek; 'ciz' ile görüntü).
import * as THREE from './lib/three.module.js';
import { cuvalGeo, cuvalDoku } from './yuk.js';

// Kasa (araç yerel ekseni, metre): iç yarı en x, taban üstü y, ön duvar z1, arka kapak z0; kapak: yan kapakların boyu, kafes: kapağın üstündeki parmaklığın tepesi.
export const KAMYON_KASA = { x: 1.08, y: 1.12, z0: -3.90, z1: 1.00, kapak: 0.56, kafes: 2.25 };
// Saman halatı kasanın DIŞINDAN iner: x parmaklığın dış yüzü, kanca halatın bağlandığı yer (kasa altı kenarı), z: üç halatın sol ve sağ ucu
export const KAMYON_HALAT = { x: 1.15, kancaX: 1.165, kancaY: 1.07, z: [[0.02, 0.10], [-1.42, -1.50], [-2.88, -2.78]], enAz: 60 };

const K = KAMYON_KASA, TABAN = K.y + 0.002;
const rast = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ================= istif: parçalar yükleme sırasıyla (kat kat, her kat ön duvardan arkaya) =================
// Parça, payına düşen dikdörtgene (hücre) hafif çarpık oturur ve hücreden taşmayacak kadar kısalır: komşusunun içine giremez.
function yerlestir(t, cx, cz, hx, hz, enine, aci, bosluk) {
  const r = (k) => rast(t * 7.31 + k * 1.913), a = (r(1) - 0.5) * 2 * aci, sn = Math.abs(Math.sin(a)), cs = Math.cos(a), hu = (enine ? hx : hz) - bosluk, he = (enine ? hz : hx) - bosluk;
  let uzun = (hu - he * sn) / cs, en = (he - uzun * sn) / cs; uzun -= r(2) * 0.018; en -= r(3) * 0.008;
  const du = (hu - uzun * cs - en * sn) * (r(4) - 0.5), de = (he - uzun * sn - en * cs) * (r(5) - 0.5);
  return { x: cx + (enine ? du : de), z: cz + (enine ? de : du), en, uzun, ry: a + (enine ? Math.PI / 2 : 0) + (r(6) < 0.5 ? Math.PI : 0), r };
}
// Saman: katlar birbirine bağlansın diye bir kat boyuna, bir kat enine; parmaklığın üstüne çıkan iki kat içe toplanır. g: katın eni, u: boyu, on: ön duvardan açıklık, kay: tek sayılı sütunlar bu kadar geride (araları aynı hizaya gelip yükün arkasını göstermesin)
const SAMAN_KAT = [
  { enine: false, yan: 4, sira: 5, g: 2.05, u: 4.80, on: 0.012, kay: 0.075 },
  { enine: true, yan: 2, sira: 10, g: 2.04, u: 4.80, on: 0.012, kay: 0.075 },
  { enine: false, yan: 4, sira: 5, g: 2.03, u: 4.79, on: 0.02, kay: 0.08 },
  { enine: true, yan: 2, sira: 9, g: 1.97, u: 4.34, on: 0.10, kay: 0.10 },
  { enine: false, yan: 4, sira: 4, g: 1.90, u: 3.86, on: 0.30, kay: 0.11 },
], SAMAN_BOY = 0.378, SAMAN_TOHUM = 1; // tohum: dizilişin rastlantısı; deneme betiği yükün içinden arkasının görünmediğini sayar
function samanIstif() {
  const L = [];
  SAMAN_KAT.forEach(({ enine, yan, sira, g, u, on, kay = 0 }, kat) => {
    for (let s = 0; s < sira; s++) for (let q = 0; q < yan; q++) {
      const hx = g / yan, hz = u / sira, w = s % 2 ? yan - 1 - q : q, p = yerlestir(L.length + SAMAN_TOHUM, (w + 0.5) * hx - g / 2, K.z1 - on - (w % 2) * kay - (s + 0.5) * hz, hx, hz, enine, 0.034, 0.008), r = p.r;
      if (s === 1 && w < yan - 1) p.dil = Math.sign(enine ? Math.sin(p.ry) : Math.cos(p.ry)) * (enine ? 2 : 1); // sütunların arasını kapatan dil (boydan boya aralıktan arkası görünmesin)
      p.boy = 0.364 + 0.008 * r(7); p.rx = (r(8) - 0.5) * 0.006; p.rz = (r(9) - 0.5) * 0.008;
      p.y = TABAN + kat * SAMAN_BOY + p.boy / 2 + Math.abs(p.rx) * p.uzun / 2 + Math.abs(p.rz) * p.en / 2;
      p.renk = new THREE.Color('#ecd5a0').lerp(new THREE.Color(r(10) < 0.25 ? '#cdb98c' : r(10) < 0.5 ? '#e2c478' : '#f2dfb2'), r(11) * 0.75).multiplyScalar(1.06 + r(12) * 0.22); L.push(p);
    }
  });
  return L;
}
// Çuval: bir kat dördü yan yana boyuna, bir kat iki sütun enine + bir sütun boyuna (bir sağda bir solda); son kat içe toplanır. Üstteki çuval alttakilerin arasına oturur
function cuvalIstif(renk) {
  const L = [], koy = (kat, s) => { for (const [cx, cz, hx, hz, enine] of s.sort((a, b) => b[1] - a[1] || a[0] - b[0])) {
    const p = yerlestir(L.length + 1, cx, cz, hx, hz, enine, 0.05, 0.004); p.olcek = [p.en, 0.34, p.uzun]; p.boy = 0.34; p.rx = p.rz = 0; p.y = TABAN + kat * 0.302 + 0.17; p.renk = new THREE.Color(renk).multiplyScalar(0.86 + p.r(10) * 0.22); L.push(p); } };
  const on = K.z1 - 0.04, sutun = (cx, hx, n, hz, enine, bas = 0) => Array.from({ length: n }, (_, i) => [cx, on - bas - (i + 0.5) * hz, hx, hz, enine]);
  const duz = (yan, bas = 0, n = 6) => [].concat(...Array.from({ length: yan }, (_, q) => sutun((q - (yan - 1) / 2) * 0.525, 0.525, n, 0.80, false, bas))), capraz = (y) => [...sutun(-0.66 * y, 0.80, 9, 0.533, true), ...sutun(0.14 * y, 0.80, 9, 0.533, true), ...sutun(0.80 * y, 0.52, 6, 0.80, false)];
  koy(0, duz(4)); koy(1, capraz(1)); koy(2, duz(4)); koy(3, [...sutun(-0.42, 0.80, 9, 0.52, true, 0.06), ...sutun(0.42, 0.80, 9, 0.52, true, 0.06)]);
  return L;
}
// Süt güğümü: tek kat, sıralar bir sağa bir sola kayık (birbirinin arasına yanaşır)
function gugumIstif() {
  const L = [];
  for (let s = 0; s < 12; s++) for (let q = 0; q < 5; q++) { const r = (k) => rast(L.length * 5.7 + k * 2.3), t = 0.96 + r(1) * 0.04;
    L.push({ x: (q - 2) * 0.405 + (s % 2 ? 0.055 : -0.055) + (r(2) - 0.5) * 0.02, z: K.z1 - 0.21 - s * 0.402 + (r(3) - 0.5) * 0.02, y: TABAN, en: 0.34, uzun: 0.34, boy: 0.62, alt: true, rx: 0, rz: 0, ry: r(4) * Math.PI * 2, renk: new THREE.Color('#c6cacd').multiplyScalar(t * (0.9 + r(5) * 0.14)), r }); }
  return L;
}

// ================= parçaların biçimi (metre; uzun kenar z, ortası sıfırda) =================
// Saman balyası: kenarları yuvarlak, yüzü pürüzlü gövde; boyuna iki ip üstteki oluğa gömülü gider, iki uçtan aşağı iner; uçlardan ve üst kenardan saman telleri çıkar.
// Bütün köşeler verilen kutunun içindedir (tel ve alttaki etek dışında). Alt yüz çizilmez: balya hep bir şeyin üstünde durur.
function balya({ en, boy, uzun, dil = 0 }, tohum, mobil) {
  const P = [], N = [], C = [], U = [], ix = [], r = (k) => rast(tohum * 31.7 + k * 1.37), a = en / 2, b = boy / 2, l = uzun / 2, c = 0.036, d = c * 0.293, ip = en * 0.23, ou = r(901), ov = r(902);
  const ekle = (x, y, z, nx, ny, nz, t, u, v) => { const m = Math.hypot(nx, ny, nz) || 1, k = Array.isArray(t) ? t : [t, t, t]; P.push(x, y, z); N.push(nx / m, ny / m, nz / m); C.push(...k); U.push(u, v); return P.length / 3 - 1; };
  // kesit, sol alttan sağ alta: [x, y, nx, ny, ton]; köşe uçları koyu (balyaların arası gölgeli görünsün)
  // en alttaki nokta kutunun biraz altına, alttaki balyanın içine iner: katların arasından arkası görünmez
  const etek = 0.024, sol = [[-a + 0.034, -b - etek, -0.7, -0.7, 0.40], [-a, -b + c, -1, -0.12, 0.84], ...(mobil ? [] : [[-a, 0, -1, 0, 1]]), [-a, b - c, -1, 0.2, 0.94], [-a + d, b - d, -0.7, 0.7, 0.74], [-a + c, b, -0.2, 1, 0.96], ...(mobil ? [] : [[-ip, b - 0.013, 0, 1, 0.80]])];
  const kes = [...sol, ...(mobil ? [] : [[0, b, 0, 1, 1.04]]), ...sol.slice().reverse().map(([x, y, nx, ny, t]) => [-x, y, -nx, ny, t])], S = kes.length;
  const cev = [0]; for (let i = 1; i < S; i++) cev.push(cev[i - 1] + Math.hypot(kes[i][0] - kes[i - 1][0], kes[i][1] - kes[i - 1][1]));
  const hal = mobil ? [-l + 0.014, -l + 0.04, l - 0.04, l - 0.014] : [-l + 0.014, -l + 0.036, -l * 0.52, l * 0.04, l * 0.5, l - 0.036, l - 0.014], R = hal.length, nokta = [];
  hal.forEach((z, j) => { const uc = j === 0 ? -1 : j === R - 1 ? 1 : 0, ic = uc ? 0.026 : 0; kes.forEach(([x, y, nx, ny, t], i) => {
    const et = i === 0 || i === S - 1, g = (mobil ? 0.003 : 0) + r(j * 37 + i * 3.1) * (mobil ? 0.004 : ny > 0.9 ? 0.008 : 0.015) + ic, X = x - nx * g, Y = et ? y : y - ny * g, Z = z + (uc ? 0 : (r(j * 11 + i * 7.7) - 0.5) * 0.012); nokta.push([X, Y, Z]);
    ekle(X, Y, Z, nx, ny, uc * 0.8, t * (uc ? 0.70 : 0.94 + r(j * 5 + i * 13) * 0.12), Z * 2 + ou, cev[i] * 2 + ov); }); });
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < S - 1; i++) { const q = j * S + i, w = q + S; ix.push(q, w, q + 1, q + 1, w, w + 1); }
  for (const s of [-1, 1]) { // uçlar: ortası hafif dışarı
    const j = s < 0 ? 0 : (R - 1) * S, o = ekle(0, 0.01, s * (l - 0.006), 0, 0, s, 1, ou + 0.3 * s, ov), ilk = o + 1;
    for (let i = 0; i < S; i++) { const [X, Y, Z] = nokta[j + i]; ekle(X, Y, Z, kes[i][2] * 0.5, kes[i][3] * 0.5, s, kes[i][4] * 0.76, ou + 0.3 * s + Y * 2, ov + X * 2); }
    for (let i = 0; i < S; i++) { const q = ilk + i, w = ilk + (i + 1) % S; s > 0 ? ix.push(o, w, q) : ix.push(o, q, w); }
  }
  const IP = [1.15, 0.40, 0.12], ipU = 0.31;
  for (const s of [-1, 1]) { // ip: [y, z, normal y, normal z]
    const i = mobil ? -1 : s < 0 ? kes.findIndex((q) => q[0] === -ip) : kes.findIndex((q) => q[0] === ip), y0 = -b + 0.03, h = 0.007, w = mobil ? 0.006 : 0.005, x = s * ip;
    const yol = mobil ? [[y0, -l + 0.003, 0, -1], [b - 0.0005, -l + 0.004, 0.5, -0.8], [b - 0.0005, l - 0.004, 0.5, 0.8], [y0, l - 0.003, 0, 1]] : [[y0, -l + 0.010, 0, -1], ...hal.map((_, j) => { const q = nokta[j * S + i]; return [q[1], q[2], j === 0 || j === R - 1 ? 0.7 : 1, j === 0 ? -0.7 : j === R - 1 ? 0.7 : 0]; }), [y0, l - 0.010, 0, 1]];
    let on = null;
    for (const [y, z, ny, nz] of yol) { const q = mobil ? [ekle(x - w, y, z, -0.3, ny, nz, IP, ipU, ipU), ekle(x + w, y, z, 0.3, ny, nz, IP, ipU, ipU)] : [ekle(x - w, y - ny * 0.002, z - nz * 0.002, -0.8, ny * 0.6, nz * 0.6, IP, ipU, ipU), ekle(x, y + ny * h, z + nz * h, 0, ny, nz, IP, ipU, ipU), ekle(x + w, y - ny * 0.002, z - nz * 0.002, 0.8, ny * 0.6, nz * 0.6, IP, ipU, ipU)];
      if (on) for (let k = 0; k < q.length - 1; k++) ix.push(on[k], q[k], on[k + 1], on[k + 1], q[k], q[k + 1]); on = q; }
  }
  if (dil) { const s = Math.sign(dil), Y = [-b - etek, b - 0.012], q = []; for (const o of [-0.03, 0.05]) for (const y of Y) for (const n of [1, -1]) q.push(Math.abs(dil) > 1 ? ekle(0, y, s * (l + o), n, 0, 0, 0.4, ou, ov) : ekle(s * (a + o), y, 0, 0, 0, n, 0.4, ou, ov)); const [A, a1, B, b1, D, d1, E, e1] = q, t = (Math.abs(dil) > 1 ? -s : s) > 0; ix.push(...(t ? [A, D, E, A, E, B, a1, e1, d1, a1, b1, e1] : [A, E, D, A, B, E, a1, d1, e1, a1, e1, b1])); }
  if (!mobil) for (let i = 0; i < 96; i++) { // saman telleri: ince tek üçgen (malzeme iki yüzlü)
    const f = (k) => r(200 + i * 9 + k), uc = i < 70, s = f(0) < 0.5 ? -1 : 1, boyu = 0.03 + f(1) * f(1) * 0.08; let g, y;
    if (uc) { const kn = f(2) < 0.6, x = kn && f(3) < 0.5 ? Math.sign(f(4) - 0.5) * (a - 0.03) : (f(4) - 0.5) * (en - 0.06), yy = kn && f(3) >= 0.5 ? (f(5) < 0.7 ? 1 : -1) * (b - 0.03) : (f(5) - 0.5) * (boy - 0.06); g = [x, yy, s * (l - 0.016)]; y = [(f(6) - 0.5) * 1.2, (f(7) - 0.62) * 1.2, s * (0.35 + f(8) * 0.6)]; }
    else { g = [s * (a - 0.016), b - 0.012, (f(4) - 0.5) * (uzun - 0.08)]; y = [s * (0.3 + f(6) * 0.7), (f(7) - 0.35) * 0.9, (f(8) - 0.5) * 1.6]; }
    const e = [y[1] * 0.3 + 0.7, -y[0], y[1]], el = Math.hypot(...e) || 1, t = 1.25 + f(5) * 0.4, k = 0.0026 + f(6) * 0.0012, m = [ou + f(2), ov + f(3)];
    const q = [0, 1, 2].map((n) => ekle(...(n === 2 ? g.map((v, z) => v + y[z] * boyu) : g.map((v, z) => v + e[z] / el * k * (n ? 1 : -1))), y[0] * 0.6, 0.35, y[2] * 0.6, t, m[0] + (n === 2 ? 0.02 : 0), m[1])), [A, B, D] = q.map((n) => new THREE.Vector3().fromArray(P, n * 3)), ters = B.sub(A).cross(D.sub(A)).dot(A.fromArray(N, q[0] * 3)) < 0; ix.push(q[0], q[ters ? 2 : 1], q[ters ? 1 : 2]); // yukarı bakan yüzü aydınlık
  }
  return { P, N, C, U, ix };
}
// Süt güğümü: geniş gövde, omuz, dar boyun, oturan kapak, iki kulp (altı sıfırda)
function gugum(mobil) {
  const A = mobil ? 8 : 14, KES = mobil ? [[0.155, 0, 0.55], [0.165, 0.03, 0.9], [0.163, 0.37, 1], [0.142, 0.445, 1], [0.095, 0.50, 0.75], [0.12, 0.545, 0.8], [0.114, 0.587, 1.05], [0, 0.605, 1.05]]
    : [[0.152, 0, 0.5], [0.167, 0.016, 0.75], [0.167, 0.045, 0.95], [0.161, 0.054, 0.7], [0.161, 0.368, 1], [0.168, 0.378, 1.1], [0.161, 0.392, 0.82], [0.143, 0.445, 1], [0.099, 0.494, 0.92], [0.092, 0.532, 0.6], [0.118, 0.538, 0.6], [0.122, 0.568, 1.1], [0.113, 0.588, 1.05], [0.03, 0.598, 0.95], [0, 0.612, 1.05]];
  const P = [], C = [], ix = [], S = KES.length;
  KES.forEach(([q, y, t], i) => { for (let j = 0; j < (i === S - 1 ? 1 : A); j++) { const f = j / A * Math.PI * 2; P.push(Math.cos(f) * q, y, Math.sin(f) * q); C.push(t, t, t * 1.02); } });
  for (let i = 0; i < S - 1; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A; if (i === S - 2) ix.push(a, (S - 1) * A, b); else ix.push(a, a + A, b, b, a + A, b + A); }
  const nk = mobil ? 3 : 5, ks = mobil ? 3 : 4, kr = mobil ? 0.010 : 0.008;
  for (const s of [-1, 1]) { const bas = P.length / 3; // kulp: omuzdan çıkıp gövdeye dönen yay
    for (let i = 0; i <= nk; i++) { const f = (i / nk - 0.5) * Math.PI, X = 0.128 + Math.cos(f) * 0.050, Y = 0.432 + Math.sin(f) * 0.046; for (let j = 0; j < ks; j++) { const w = j / ks * Math.PI * 2, n = Math.cos(w) * kr, z = Math.sin(w) * kr * 1.6; P.push(s * (X + Math.cos(f) * n), Y + Math.sin(f) * n, z * s); C.push(0.7, 0.7, 0.72); } }
    for (let i = 0; i < nk; i++) for (let j = 0; j < ks; j++) { const a = bas + i * ks + j, b = bas + i * ks + (j + 1) % ks; ix.push(a, a + ks, b, b, a + ks, b + ks); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = Array.from(g.attributes.normal.array); g.dispose();
  return { P, N, C, U: null, ix };
}

// Sıkışmış saman (0,5 m'lik kare, kenarları birbirini sürdürür): altta koyu dolgu, üstte ince saplar; saplar balyanın boyuna dik yatar, 8 cm'de bir balya dilimlerinin koyu arası
function balyaDoku(mobil) {
  const B = mobil ? 256 : 512, c = document.createElement('canvas'); c.width = c.height = B; const g = c.getContext('2d'); g.scale(B / 512, B / 512); g.fillStyle = '#6e5a36'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
  const sap = (x, y, a, l, en, renk) => { const dx = Math.cos(a) * l / 2, dy = Math.sin(a) * l / 2, X = Math.abs(dx) + en, Y = Math.abs(dy) + en; g.strokeStyle = renk; g.lineWidth = en; for (const ox of x < X ? [0, 512] : x > 512 - X ? [0, -512] : [0]) for (const oy of y < Y ? [0, 512] : y > 512 - Y ? [0, -512] : [0]) { g.beginPath(); g.moveTo(x + ox - dx, y + oy - dy); g.lineTo(x + ox + dx, y + oy + dy); g.stroke(); } };
  const r = (i, k) => rast(i * 3.17 + k * 17.3), ton = (t, k) => `rgb(${Math.min(255, (k < 0.12 ? 218 : 255) * t) | 0},${Math.min(255, (k < 0.12 ? 216 : 236) * t) | 0},${Math.min(255, (k < 0.12 ? 176 : k < 0.5 ? 178 : 196) * t) | 0})`, n = mobil ? 1500 : 3000;
  for (let i = 0; i < 900; i++) sap(r(i, 1) * 512, r(i, 2) * 512, Math.PI / 2 + (r(i, 3) - 0.5) * 1.1, 26 + r(i, 4) * 60, 4 + r(i, 5) * 6, ton(0.36 + r(i, 6) * 0.26, r(i, 7)));
  for (let i = 0; i < 260; i++) sap((Math.floor(r(i, 21) * 6) + 0.5) * 85.33 + (r(i, 22) - 0.5) * 9, r(i, 23) * 512, Math.PI / 2 + (r(i, 24) - 0.5) * 0.2, 14 + r(i, 25) * 34, 2 + r(i, 26) * 2.5, 'rgba(62,46,22,0.55)');
  for (let i = 0; i < n; i++) sap(r(i, 11) * 512, r(i, 12) * 512, r(i, 13) < 0.8 ? Math.PI / 2 + (r(i, 14) - 0.5) * 0.7 : r(i, 14) * 3.14, 12 + r(i, 15) * 52, (mobil ? 2 : 1.3) + r(i, 16) * 1.7, ton(0.50 + i / n * 0.38 + r(i, 17) * 0.18, r(i, 18)));
  for (let i = 0; i < 230; i++) sap((Math.floor(r(i, 31) * 6) + 0.5) * 85.33 + (r(i, 32) - 0.5) * 8, r(i, 33) * 512, Math.PI / 2 + (r(i, 34) - 0.5) * 0.24, 10 + r(i, 35) * 26, 1.4 + r(i, 36) * 2, 'rgba(58,42,20,0.42)');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ================= türler =================
const TURLER = {
  saman: { istif: samanIstif, parca: (mobil) => (p, i) => balya(p, i + 1, mobil), halat: true, malzeme: (mobil) => ({ map: balyaDoku(mobil), roughness: 0.95, metalness: 0, ...(mobil ? {} : { side: THREE.DoubleSide, shadowSide: THREE.BackSide }) }) },
  patates: { istif: () => cuvalIstif('#c8a97c'), cuval: 'patates' }, bugday: { istif: () => cuvalIstif('#e2d9c2'), cuval: 'buğday' },
  sut: { istif: gugumIstif, parca: (mobil) => { const g = gugum(mobil); return () => g; }, malzeme: () => ({ roughness: 0.42, metalness: 0.55 }) },
};
for (const T of Object.values(TURLER)) if (T.cuval) { // yuk.js'teki dolu çuval, daha seyrek dilimle
  T.parca = (mobil) => { const g = mobil ? cuvalGeo(true, 5, 8) : cuvalGeo(false, 10, 14), a = g.attributes, s = { P: a.position.array, N: a.normal.array, C: a.color.array, U: a.uv.array, ix: Array.from(g.index.array) }; g.dispose(); return () => s; };
  T.malzeme = (mobil) => ({ map: cuvalDoku(T.cuval, mobil), roughness: 0.95, metalness: 0 });
}
const turBul = (ad) => { const s = String(ad ?? '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'); return /saman|balya/.test(s) ? 'saman' : /patates/.test(s) ? 'patates' : /bugday|cuval/.test(s) ? 'bugday' : /\bsut|gugum/.test(s) ? 'sut' : null; };
export const kamyonIstif = (tur) => TURLER[turBul(tur)]?.istif() ?? []; // deneme betiği için: parçaların yeri ve kutusu

const sik = (v, a, b) => Math.min(b - 0.004, Math.max(a + 0.004, v)); // uzun bir saman teli kapağın dışından görünmesin
function birlestir(L, parca) { // bütün parçalar tek ağda; son[i]: ilk i parçanın indeks sayısı
  const P = [], N = [], U = [], C = [], ix = [], son = [0], o = new THREE.Object3D(), v = new THREE.Vector3(), nm = new THREE.Matrix3(); o.rotation.order = 'YXZ';
  L.forEach((p, i) => {
    const g = parca(p, i), bas = P.length / 3, n = g.P.length / 3, { r, g: ye, b } = p.renk; o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx, p.ry, p.rz); o.scale.set(...(p.olcek ?? [1, 1, 1])); o.updateMatrix(); nm.getNormalMatrix(o.matrix);
    for (let k = 0; k < n; k++) { v.set(g.P[k * 3], g.P[k * 3 + 1], g.P[k * 3 + 2]).applyMatrix4(o.matrix); P.push(sik(v.x, -K.x, K.x), Math.max(v.y, K.y + 0.001), sik(v.z, K.z0, K.z1)); v.set(g.N[k * 3], g.N[k * 3 + 1], g.N[k * 3 + 2]).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(g.C[k * 3] * r, g.C[k * 3 + 1] * ye, g.C[k * 3 + 2] * b); if (g.U) U.push(g.U[k * 2], g.U[k * 2 + 1]); }
    for (const k of g.ix) ix.push(bas + k); son.push(ix.length);
  });
  const g = new THREE.BufferGeometry(); for (const [ad, d, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) if (d.length) g.setAttribute(ad, new THREE.Float32BufferAttribute(d, n)); g.setIndex(ix);
  return { g, son };
}
const kutusu = (p) => { const c = Math.abs(Math.cos(p.ry)), s = Math.abs(Math.sin(p.ry)), hx = (p.en * c + p.uzun * s) / 2, hz = (p.en * s + p.uzun * c) / 2, hy = p.boy / 2 + Math.abs(p.rx) * p.uzun / 2 + Math.abs(p.rz) * p.en / 2, y = p.alt ? p.y + p.boy / 2 : p.y; return { x0: p.x - hx, x1: p.x + hx, y0: y - hy, y1: y + hy, z0: p.z - hz, z1: p.z + hz }; };

// ================= halat: yükün üstünden gergin geçer, parmaklığın dışından inip kasanın kenarına bağlanır =================
// Yolu, o kesitteki balyaların ve parmaklığın üst dış köşelerinin dışbükey kabuğu: hiçbir balyanın içinden geçemez.
function halatYolu(kutular, n, [zs, zk]) {
  const h = KAMYON_HALAT, lo = Math.min(zs, zk) - 0.015, hi = Math.max(zs, zk) + 0.015, H = [], c = 0.03;
  for (const s of [-1, 1]) H.push([s * h.kancaX, h.kancaY], [s * h.x, K.kafes], [s * h.x, K.y + K.kapak]);
  for (let i = 0; i < n; i++) { const b = kutular[i]; if (b.z1 < lo || b.z0 > hi || b.y1 < K.y + K.kapak) continue; for (const s of [-1, 1]) for (const f of [0.15, 0.6, 1, 1.42]) H.push([(s < 0 ? b.x0 : b.x1) - s * c + s * c * Math.cos(f), b.y1 - c + c * Math.sin(f)]); }
  H.sort((a, b) => a[0] - b[0] || (a[0] < 0 ? a[1] - b[1] : b[1] - a[1])); const Y = [];
  for (const p of H) { while (Y.length > 1) { const a = Y[Y.length - 2], b = Y[Y.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < 0) break; Y.pop(); } if (!Y.length || Math.hypot(p[0] - Y[Y.length - 1][0], p[1] - Y[Y.length - 1][1]) > 0.006) Y.push(p); }
  return Y;
}
function halatKur(mobil) {
  const A = mobil ? 3 : 6, EN = 1600, P = new Float32Array(EN * 3), N = new Float32Array(EN * 3), U = new Float32Array(EN * 2), I = new Uint16Array(EN * 6), g = new THREE.BufferGeometry(), YC = mobil ? 0.011 : 0.010;
  for (const [ad, d, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(ad, new THREE.BufferAttribute(d, n)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const D = new Uint8Array(16 * 16 * 4); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const t = Math.sin(((x + y) % 8 + 0.5) / 8 * Math.PI), k = 110 + 145 * t; D.set([k, k, k, 255], (y * 16 + x) * 4); } // bükümlü ip
  const map = new THREE.DataTexture(D, 16, 16); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true;
  const ag = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, color: '#4f86b8', roughness: 0.78, metalness: 0 })), T = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1); ag.name = 'yuk_halat'; ag.castShadow = !mobil; ag.receiveShadow = true;
  let v = 0, k = 0; const bak = new THREE.Box3();
  const boru = (Y, kesit = A) => { let u = 0; Y.forEach((p, i) => { // Y: [x, y, z, yarıçap]
    const a = Y[Math.max(0, i - 1)], c = Y[Math.min(Y.length - 1, i + 1)]; T.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(); n.crossVectors(Z, T).normalize(); b.crossVectors(T, n); if (i) u += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
    for (let j = 0; j <= kesit; j++) { const f = j / kesit * Math.PI * 2, x = Math.cos(f), y = Math.sin(f), q = v * 3; for (let e = 0; e < 3; e++) { const m = n.getComponent(e) * x + b.getComponent(e) * y; N[q + e] = m; P[q + e] = p[e] + m * p[3]; } bak.expandByPoint(T.fromArray(P, q)); U[v * 2] = u / 0.05; U[v * 2 + 1] = j / kesit; if (i && j) { const s = kesit + 1; for (const w of [v - s - 1, v - s, v - 1, v - 1, v - s, v]) I[k++] = w; } v++; } }); };
  const guncelle = (kutular, adet) => { v = k = 0; bak.makeEmpty();
    for (const zz of KAMYON_HALAT.z) { const H = halatYolu(kutular, adet, zz), boy = [0]; for (let i = 1; i < H.length; i++) boy.push(boy[i - 1] + Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1])); const z = (i) => zz[0] + (zz[1] - zz[0]) * boy[i] / boy[boy.length - 1];
      boru(H.map((p, i) => { const a = H[Math.max(0, i - 1)], c = H[Math.min(H.length - 1, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], m = Math.hypot(dx, dy) || 1; return [p[0] - dy / m * YC * 0.8, p[1] + dx / m * YC * 0.8, z(i), YC]; }));
      for (const s of [-1, 1]) { const x = s * (KAMYON_HALAT.kancaX + YC), y = KAMYON_HALAT.kancaY, q = zz[s < 0 ? 0 : 1], w = s * (q > -1 ? 1 : -1); // düğüm ve sarkan uç
        boru([[x, y + 0.055, q, YC], [x + s * 0.003, y + 0.035, q, YC * 2.1], [x + s * 0.003, y - 0.005, q, YC * 2.1], [x, y - 0.03, q, YC * 0.6]], mobil ? 3 : 6);
        boru([[x, y, q, YC * 0.8], [x + s * 0.012, y - 0.07, q + w * 0.02, YC * 0.8], [x + s * 0.006, y - 0.15, q + w * 0.012, YC * 0.8], ...(mobil ? [] : [[x + s * 0.010, y - 0.21, q + w * 0.022, YC * 0.9]])], mobil ? 3 : 5); } }
    g.setDrawRange(0, k); for (const a of [g.attributes.position, g.attributes.normal, g.attributes.uv, g.index]) a.needsUpdate = true; g.boundingBox = bak.clone(); g.boundingSphere = bak.getBoundingSphere(new THREE.Sphere()); };
  return { ag, guncelle, birak() { g.dispose(); map.dispose(); ag.material.dispose(); } };
}

// ================= kamyona bağlanan yük =================
export function kamyonYukKur({ grup, mobil = false }) {
  let y = null; // { ad, T, adet, kutular, ag, son, halat }
  function yukBosalt() {
    if (!y) return; y.ag.removeFromParent(); y.ag.geometry.dispose(); y.ag.material.map?.dispose(); y.ag.material.dispose(); if (y.halat) { y.halat.ag.removeFromParent(); y.halat.birak(); } y = null;
  }
  function yukKoy({ tur, adet } = {}) { // adet toplam sayıdır (üstüne eklemez); dönen: kasadaki adet. Tanınmayan tür kasaya dokunmaz, 0 döner
    const ad = turBul(tur); if (!ad) return 0; const T = TURLER[ad];
    if (adet !== undefined && !(adet > 0)) { yukBosalt(); return 0; }
    if (y && y.ad !== ad) yukBosalt();
    if (!y) {
      const L = T.istif(), { g, son } = birlestir(L, T.parca(mobil)), ag = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, ...T.malzeme(mobil) })); ag.name = 'yuk_' + ad; ag.castShadow = !mobil; ag.receiveShadow = true; grup.add(ag);
      y = { ad, T, adet: 0, kutular: L.map(kutusu), ag, son, halat: null };
    }
    const n = Math.min(y.kutular.length, Math.max(1, Math.floor(adet ?? Infinity))); if (n === y.adet) return n; y.adet = n;
    const g = y.ag.geometry, B = g.boundingBox ??= new THREE.Box3(); B.makeEmpty(); g.setDrawRange(0, y.son[n]); for (let i = 0; i < n; i++) { const k = y.kutular[i]; B.min.set(Math.min(B.min.x, k.x0), Math.min(B.min.y, k.y0), Math.min(B.min.z, k.z0)); B.max.set(Math.max(B.max.x, k.x1), Math.max(B.max.y, k.y1), Math.max(B.max.z, k.z1)); } g.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 0.1;
    if (T.halat && n >= KAMYON_HALAT.enAz) { if (!y.halat) { y.halat = halatKur(mobil); grup.add(y.halat.ag); } y.halat.ag.visible = true; y.halat.guncelle(y.kutular, n); } else if (y.halat) y.halat.ag.visible = false;
    return n;
  }
  return { yukKoy, yukBosalt, yukDurum: () => (y ? { tur: y.ad, adet: y.adet, kapasite: y.kutular.length } : null) };
}
