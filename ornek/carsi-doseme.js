// Yürüme çarşısının döşemesi: yelpaze desenli kesme taş, iki yanda su oluğu, koyu bordür, açık çizgi ve yükseltilmiş kaldırım;
// kavşak ağızlarında çerçeve ile yuvarlak göbek taşı, taş kaplı kavşak, rögar kapakları.
// Kaynak: v10 (drone; kare kuşbakışına düzeltilip ölçüldü, yelpaze uçlarında sapma 0,5 pikselden az), v02 ve v06 (taş boyu, oluk, çizgiler),
// iki eski yürüyüş videosu (235'in Belediye yanı ve 102 ağzı). TAHMİN: kavşağın arabaların altında kalan taşları, rögarların yarım metresi.
//   carsiDosemeDokusu(en, mobil): tek atlas. Sol parça cadde boyunca dikişsiz döner; sağdakiler ağız, kavşak, düz koyu taş, kapaklar.
//   carsiDosemeSer(ag, K, …): ağı kurar, K.yuk(s) kaldırım yüksekliğini (0–1) bırakır, yürünen yüksekliği (zemin.yuzeyY) döşemeye oturtur.
// s: Belediye ucundan metre; o: eksenden metre, + kuzey (soldaki sıra).
import * as THREE from './lib/three.module.js';

// desenin dönme boyu; orta yolun yarısı, oluğun, koyu bordürün ve açık çizginin dışı; caddenin yarısı; dükkânlara uzanan şeridin dışı; kaldırım yüksekliği
export const OLCU = { des: 9.4, orta: 4.2, oluk: 4.55, bordur: 5, cizgi: 5.2, yari: 6.8, dis: 9.2, yuk: 0.08 };
const { des: D, orta: OR, oluk: OL, bordur: BO, cizgi: CZ, yari: YA, dis: DI, yuk: YK } = OLCU, KD = 7.6; // KD: kaldırım yelpazesinin dükkân yanındaki ortası
const ACIK = '#b3a990', KOYU = '#54575a', TAS = '#474b4d', CIZGI = '#bdb49d', OLUK = '#72675a';
const W0 = 2560, H0 = 1024; // atlasın bilgisayardaki boyu; telefonda 1024 x 512
// atlas parçaları: [x, y, en, boy, s0, s1, yarı en (m)]
const P_ = { ana: [0, 0, 1472, 1024, 0, D, DI], agiz: [1484, 4, 410, 1016, 240.4, 262.6, OL], kavsak: [1906, 4, 648, 500, 229.6, 240.4, YA], koyu: [1906, 516, 410, 140, 0, 3.1, OL], kapak: [1906, 672, 160, 160, -0.5, 0.5, 0.5], izgara: [2078, 672, 180, 110, -0.28, 0.28, 0.46] };
// caddenin özel yerleri: [s0, s1, parça, s farkı]; gerisi 'ana'
const BOLGE = [[98, 108.8, 'kavsak', 131.6], [108.8, 131, 'agiz', 131.6], [213.4, 224.4, 'agiz', 31.2], [224.4, 227, 'koyu', -224.4], [227, 229.6, 'koyu', -226.5], [229.6, 240.4, 'kavsak', 0], [240.4, 262.6, 'agiz', 0]];
const ROGAR = [[34, 6.1], [36, 0.4], [63, -6.1], [84, 1.3], [110, -6.1], [124, -6.2], [152, -6], [171, 1.2], [176, -1.4], [201, 6.1], [232.5, 0.8], [231.2, -1.6], [247.1, -5.95], [286.7, 0.9], [312, -5.95], [331, 1.1], [352, 0.2]], IZGARA = [[35.2, 3.62], [71, -3.62], [147.6, 3.62], [189, -3.62], [265, 3.62], [303, -3.62], [344, 3.62]];

// ================= doku =================
const FA = 1.8, FB = 6.5, RY = 9.1; // yelpazelerin alt ucu (s, D'de bir): güney kenarından açık renkli, kuzey kenarından koyu renkli
const YEL_A = [[RY, ACIK], [7.67, KOYU], [7.23, ACIK], [4.98, KOYU], [4.6, ACIK]], YEL_B = [[RY, KOYU], [7.67, ACIK], [7.25, KOYU], [5.25, ACIK], [4.8, KOYU]];
const KAL_A = [[2.5, ACIK], [2.28, KOYU], [2.2, ACIK], [2.1, KOYU], [2.02, ACIK]], KAL_B = [[2.72, KOYU], [2.62, ACIK], [2.49, KOYU], [2.37, ACIK], [2.24, KOYU]];
const teker = (c, x, y, L) => { for (const [r, renk] of L) { c.fillStyle = renk; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); } };

export function carsiDosemeDokusu(en, mobil = false) {
  const t = document.createElement('canvas'), W = (t.width = mobil ? 1024 : W0), H = (t.height = mobil ? 512 : H0), fx = W / W0, fy = H / H0, c = t.getContext('2d');
  let tohum = 7; const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  c.fillStyle = KOYU; c.fillRect(0, 0, W, H);
  // bir parçada çalış: x sağa doğru eksenden güneye (yarı en − o), y aşağı doğru azalan s (s1 − s), metre
  const parcada = (ad, ciz) => { const [x, y, w, h, s0, s1, ya] = P_[ad], kx = (w * fx) / (2 * ya), ky = (h * fy) / (s1 - s0); c.save(); c.beginPath(); c.rect(x * fx, y * fy, w * fx, h * fy); c.clip(); c.setTransform(kx, 0, 0, ky, x * fx, y * fy); ciz(ya, s0, s1, kx, ky, x * fx, y * fy); c.restore(); };
  // taşlar: yola dik düz sıralar, şaşırtmalı derz; kemerler yalnız rengi böler. 2,35 m'lik kare desen, 1:1 basılır
  const tasla = (x0, x1, s0, s1, ya, kx, ky, px, py, guc = 1) => {
    const p = document.createElement('canvas'), w = (p.width = Math.max(8, Math.round(2.35 * kx))), h = (p.height = Math.max(8, Math.round(2.35 * ky))), q = p.getContext('2d'), a = w / 18, b = h / 20, d = (k) => [Math.max(1, 0.011 * k), Math.min(1, 0.011 * k)];
    const [ex, ax] = d(kx), [ey, ay] = d(ky);
    for (let j = 0; j < 20; j++) for (let i = 0; i < 18; i++) {
      const v = rnd() - 0.5, x = (i + (j % 2) * 0.5 + (rnd() - 0.5) * 0.12) * a, y = j * b; q.fillStyle = v < 0 ? `rgba(20,18,16,${-v * 0.42 * guc})` : `rgba(255,250,236,${v * 0.3 * guc})`; q.fillRect(x, y, a, b); if (x + a > w) q.fillRect(x - w, y, a, b); if (x < 0) q.fillRect(x + w, y, a, b);
      q.fillStyle = `rgba(34,30,25,${0.62 * ax * guc})`; q.fillRect((x + w) % w, y, ex, b);
    }
    q.fillStyle = `rgba(34,30,25,${0.62 * ay * guc})`; for (let j = 0; j < 20; j++) q.fillRect(0, j * b, w, ey);
    c.save(); c.setTransform(1, 0, 0, 1, px, py); c.fillStyle = c.createPattern(p, 'repeat'); c.fillRect((ya - x1) * kx, 0, (x1 - x0) * kx, (s1 - s0) * ky); c.restore();
  };
  const orta = (ya, s0, s1, altta = -1e9) => { // orta yolun yelpazeleri: s'si büyük olan küçüğün üstüne biner
    const L = []; for (let k = Math.floor((s0 - 2 * RY) / D) - 1; k * D < s1; k++) L.push([k * D + FA, -1], [k * D + FB, 1]);
    c.save(); c.beginPath(); c.rect(ya - OR, 0, 2 * OR, s1 - s0); c.clip(); c.fillStyle = KOYU; c.fillRect(ya - OR, 0, 2 * OR, s1 - s0);
    for (const [b, yan] of L.sort((p, q) => p[0] - q[0])) if (b < s1 && b > altta) teker(c, ya - yan * OR, s1 - b - RY, yan < 0 ? YEL_A : YEL_B);
    c.restore();
  };
  const serit = (ya, o0, o1, yan, renk, boy) => { c.fillStyle = renk; const a = ya - yan * o0, b = ya - yan * o1; c.fillRect(Math.min(a, b), 0, Math.abs(b - a), boy); }; // cadde boyunca şerit: |o| o0…o1
  const olukla = (ya, boy) => { for (const yan of [1, -1]) { // tozlu oluk: yola değen kenarı düz, bordürün dibi gölgeli
    serit(ya, OR, OL, yan, OLUK, boy); serit(ya, OR, OR + 0.03, yan, 'rgba(30,26,22,0.7)', boy); serit(ya, OL - 0.12, OL, yan, 'rgba(24,18,12,0.45)', boy); serit(ya, OL - 0.05, OL, yan, 'rgba(14,10,6,0.6)', boy); serit(ya, OR + 0.09, OR + 0.17, yan, 'rgba(214,196,168,0.22)', boy);
    c.fillStyle = 'rgba(20,16,12,0.4)'; for (let y = 0.2; y < boy; y += 0.47) c.fillRect(ya - yan * (OR + OL) / 2 - (OL - OR) / 2, y, OL - OR, 0.014);
    for (let i = 0; i < boy * 5; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(40,30,20,0.25)' : 'rgba(200,182,150,0.2)'; const y = rnd() * boy, l = 0.05 + rnd() * 0.4; c.fillRect(ya - yan * (OR + 0.04 + rnd() * 0.24), y, 0.05, l); }
  } };
  const leke = (x0, x1, boy, n, guc = 1) => { for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), y = rnd() * boy, r = 0.2 + rnd() * 0.8; for (const k of [1, 0.7, 0.4]) { c.fillStyle = `rgba(52,44,34,${0.045 * guc})`; c.beginPath(); c.ellipse(x, y, r * k, r * k * 0.7, i, 0, 6.2832); c.fill(); } } for (let i = 0; i < n * 5; i++) { c.fillStyle = 'rgba(36,34,32,0.3)'; c.fillRect(x0 + rnd() * (x1 - x0), rnd() * boy, 0.035, 0.03); } };

  parcada('ana', (ya, s0, s1, kx, ky, px, py) => {
    orta(ya, s0, s1);
    for (const yan of [1, -1]) { // kaldırım: açık yelpazeler dükkân yanından, koyular bordür yanından
      const X0 = Math.min(ya - yan * CZ, ya - yan * KD), L = [], P = D / 3; for (let k = -3; k < 4; k++) L.push([k * P + (yan > 0 ? 0.6 : 1.7), 1], [(k + 0.5) * P + (yan > 0 ? 0.6 : 1.7), 0]);
      serit(ya, KD, DI, yan, '#6c6961', D);
      c.save(); c.beginPath(); c.rect(X0, 0, KD - CZ, D); c.clip(); c.fillStyle = KOYU; c.fillRect(X0, 0, KD - CZ, D);
      for (const [b, acik] of L.sort((p, q) => p[0] - q[0])) if (b < D) teker(c, ya - yan * (acik ? KD : CZ), s1 - b - (acik ? 2.5 : 2.72), acik ? KAL_A : KAL_B);
      c.restore(); serit(ya, KD, KD + 0.1, yan, CIZGI, D);
    }
    tasla(-DI, DI, s0, s1, ya, kx, ky, px, py);
    for (let i = 0; i < 900; i++) { const v = rnd(); c.fillStyle = v < 0.55 ? `rgba(26,22,18,${0.08 + v * 0.22})` : `rgba(255,248,230,${(v - 0.5) * 0.3})`; c.fillRect(Math.floor((rnd() * 2 * DI) / 0.1306) * 0.1306, Math.floor(rnd() * 80) * 0.1175, 0.1306, 0.1175); } // tekrarı bozan tek tek taşlar
    leke(0, 2 * DI, D, 22);
    olukla(ya, D);
    for (const yan of [1, -1]) { // koyu düz bordür taşı ve açık çizgi
      serit(ya, OL, BO, yan, TAS, D); serit(ya, OL, OL + 0.035, yan, 'rgba(190,190,184,0.35)', D); serit(ya, BO, CZ, yan, CIZGI, D);
      c.fillStyle = 'rgba(14,14,14,0.6)'; for (let y = 0.3; y < D; y += 0.94) c.fillRect(Math.min(ya - yan * OL, ya - yan * BO), y, BO - OL, 0.013);
      c.fillStyle = 'rgba(60,54,44,0.5)'; for (let y = 0; y < D; y += 0.235) c.fillRect(Math.min(ya - yan * BO, ya - yan * CZ), y, CZ - BO, 0.011);
      for (let i = 0; i < 40; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(150,146,138,0.16)' : 'rgba(10,10,10,0.18)'; c.fillRect(Math.min(ya - yan * OL, ya - yan * BO) + rnd() * 0.35, rnd() * D, 0.03 + rnd() * 0.1, 0.05 + rnd() * 0.3); }
    }
  });
  parcada('agiz', (ya, s0, s1, kx, ky, px, py) => { // kavşaktan: çizgi ve babalar, çerçeve, göbek taşı, sonra ilk yelpaze (alt ucu 255,6)
    const Y = (s) => s1 - s, X = (o) => ya - o, yol = (L) => { L.forEach(([o, s], i) => (i ? c.lineTo(X(o), Y(s)) : c.moveTo(X(o), Y(s)))); c.closePath(); }, yay = (s, r, e, ust) => Array.from({ length: 21 }, (_, i) => { const o = -e + (2 * e * i) / 20; return [o, s + (ust ? 1 : -1) * Math.sqrt(r * r - o * o)]; });
    orta(ya, s0, s1, 255);
    c.fillStyle = CIZGI; c.fillRect(X(OR), Y(244.35), 2 * OR, 0.1);
    c.beginPath(); yol([...yay(243.38, 3.87, 2.42, true), ...yay(253.4, 2.66, 2.42, false).reverse()]); yol([...yay(243.38, 4.27, 2, true), ...yay(253.4, 3.08, 2, false).reverse()]); c.fill('evenodd');
    tasla(-OR, OR, s0, s1, ya, kx, ky, px, py);
    teker(c, X(0), Y(253.4), [[2.2, ACIK]]); // göbek taşının sıraları ortasından halka halka
    for (let r = 2.2, j = 0; r > 0.1; r -= 0.13, j++) { const n = Math.max(5, Math.round((6.2832 * r) / 0.14)); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * 6.2832, v = rnd() - 0.5; c.fillStyle = v < 0 ? `rgba(20,18,16,${-v * 0.36})` : `rgba(255,250,236,${v * 0.3})`; c.beginPath(); c.arc(X(0), Y(253.4), r, a, a + 6.2832 / n); c.arc(X(0), Y(253.4), Math.max(0.01, r - 0.13), a + 6.2832 / n, a, true); c.fill(); } c.strokeStyle = 'rgba(34,30,25,0.42)'; c.lineWidth = 0.02; c.beginPath(); c.arc(X(0), Y(253.4), r, 0, 6.2832); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * 6.2832; c.moveTo(X(0) + Math.cos(a) * r, Y(253.4) + Math.sin(a) * r); c.lineTo(X(0) + Math.cos(a) * (r - 0.13), Y(253.4) + Math.sin(a) * (r - 0.13)); } c.stroke(); }
    teker(c, X(0), Y(253.4), [[0.11, '#7d776a'], [0.07, '#a39a86']]);
    leke(X(OR), X(-OR), s1 - s0, 26, 1.3); olukla(ya, s1 - s0);
  });
  parcada('kavsak', (ya, s0, s1, kx, ky, px, py) => { // taş kaplı kavşak: kuzey köşesinden açılan üç açık kuşak, güney kenarında açık yelpazeler, tekerin çamuru
    const Y = (s) => s1 - s, X = (o) => ya - o; c.fillStyle = KOYU; c.fillRect(0, 0, 2 * ya, s1 - s0);
    teker(c, X(-6.8), Y(233.6), [[4.3, ACIK], [3.3, KOYU], [2.95, ACIK]]); teker(c, X(-6.8), Y(241.2), [[4.1, ACIK], [3.1, KOYU], [2.75, ACIK]]);
    for (const r of [12.5, 9.4, 5.6]) teker(c, X(4.55), Y(242), [[r, ACIK], [r - 0.72, KOYU]]);
    tasla(-YA, YA, s0, s1, ya, kx, ky, px, py, 1.15);
    for (const [s, e] of [[232.9, 1.15], [236.3, 1.25], [234.6, 2.6]]) for (let x = 0; x < 2 * ya; x += 0.25) for (let k = 0; k < 3; k++) { c.fillStyle = `rgba(96,78,56,${e > 2 ? 0.05 : 0.13})`; const b = e * (0.5 + 0.5 * rnd()); c.fillRect(x, Y(s) - b / 2 + (rnd() - 0.5) * 0.3, 0.27, b); }
    leke(0, 2 * ya, s1 - s0, 24, 1.6);
    c.fillStyle = '#2f3132'; c.fillRect(X(-6.2), 0, 0.6, s1 - s0); c.strokeStyle = '#b9b6ad'; c.lineWidth = 0.045; c.beginPath(); for (let y = -0.6; y < s1 - s0; y += 0.13) { c.moveTo(X(-6.24), y); c.lineTo(X(-6.76), y + 0.52); } c.stroke(); // boydan boya yağmur ızgarası
  });
  parcada('koyu', (ya, s0, s1, kx, ky, px, py) => { c.fillStyle = CIZGI; c.fillRect(ya - OR, s1 - 2.87, 2 * OR, 0.1); tasla(-OR, OR, s0, s1, ya, kx, ky, px, py); leke(ya - OR, ya + OR, s1, 6, 1.3); olukla(ya, s1); });
  parcada('kapak', () => { // döküm kapak: tozlu, halkalı ve ışınlı kabartma
    teker(c, 0.5, 0.5, [[0.72, '#8d877a'], [0.47, '#3a3a37'], [0.455, '#8b887e'], [0.39, '#6e6c65'], [0.375, '#96938a'], [0.12, '#6e6c65'], [0.105, '#96938a']]); c.strokeStyle = 'rgba(60,58,52,0.7)'; c.lineWidth = 0.018; c.beginPath();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; for (const [p, q] of [[0.14, 0.24], [0.27, 0.36]]) { c.moveTo(0.5 + Math.cos(a) * p, 0.5 + Math.sin(a) * p); c.lineTo(0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q); } } c.stroke(); c.strokeStyle = 'rgba(60,58,52,0.6)'; c.beginPath(); c.arc(0.5, 0.5, 0.255, 0, 6.2832); c.stroke();
  });
  parcada('izgara', () => { c.fillStyle = '#8b8375'; c.fillRect(0, 0, 0.92, 0.56); c.fillStyle = '#4c4d4b'; c.fillRect(0.06, 0.05, 0.8, 0.46); c.fillStyle = '#0f100f'; for (let i = 0; i < 9; i++) for (const y of [0.09, 0.3]) c.fillRect(0.1 + i * 0.083, y, 0.04, 0.17); });
  const map = new THREE.CanvasTexture(t);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapT = THREE.RepeatWrapping; map.anisotropy = mobil ? 4 : 8;
  return map;
}
// Kışın çarşı (v06): ortası ıslak taş, üstünde yürüyenlerin ezdiği ince, taneli boz kar (yürüyüş yönünde uzar, en çok gezilen orta yer açık), süpürülen kar iki yanda oluğun ve bordürün üstünde sırt yapar. m: üslubun döşeme malzemesi (dokuEkle)
export function carsiKisBagla(m) {
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m), hedef = 'diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);';
  m.onBeforeCompile = function (s, r) {
    eski?.call(this, s, r); if (!s.fragmentShader.includes(hedef)) return;
    s.fragmentShader = s.fragmentShader.replace(hedef, () => `#ifdef USE_MAP
          { float cX = vMapUv.x * ${W0}.0, cO = cX < 1478.0 ? abs(1.0 - cX / 736.0) * ${DI.toFixed(1)} : 0.0, cU = dot(vDk.xz, vec2(0.79, 0.61)), cV = dot(vDk.xz, vec2(-0.61, 0.79)), cA = dkF(vec2(cU * 0.3, cV * 1.05) + 3.7), cB = dkN(vDk.xz * 3.3 + 1.9), cP = clamp(length(fwidth(vDk.xz)) * 9.0, 0.0, 1.0), cG = mix((dkN(vDk.xz * 8.7 + 4.4) * 0.6 + dkN(vDk.xz * 21.0) * 0.4), 0.5, cP), cY = smoothstep(0.86, 1.0, uHavaKar);
            float cS = smoothstep(${(OR - 1.1).toFixed(1)}, ${(OR - 0.3).toFixed(1)}, cO + (cA - 0.5) * 1.8) * (1.0 - smoothstep(${(CZ - 0.2).toFixed(1)}, ${(CZ + 0.5).toFixed(1)}, cO + (cB - 0.5) * 0.8)), cK = smoothstep(-0.1 - 0.1 * cP, 0.16 + 0.1 * cP, cA * 0.82 + cB * 0.18 + (cG - 0.5) * 0.5 - mix(0.6, 0.5, cY) - 0.07 * (1.0 - smoothstep(0.8, 3.4, cO))); // cU, cV: caddenin boyu ve eni · cG: ayak izinin ufaladığı kar taneleri (uzakta ortalaması)
            dkKarM *= max(cS * (0.8 + 0.2 * cB), mix(mix(0.04, 0.16, cY) * (0.4 + 1.2 * cG), mix(0.5, 0.74, cY), cK));
            diffuseColor.rgb *= 1.0 - 0.38 * (1.0 - dkKarM) * smoothstep(0.0, 0.3, uHavaKar);
            karRenk *= mix(vec3(0.66, 0.64, 0.61), vec3(0.96), max(cS * (0.45 + 0.55 * cB), cK * (0.25 + 0.5 * cB))); }
          #endif
          ` + hedef);
  };
  m.customProgramCacheKey = () => (anahtar?.() ?? '') + '|carsiKis2';
  return m;
}
const uvAl = (ad, s, o) => { const [x, y, w, h, s0, s1, ya] = P_[ad], u = (x + ((ya - o) / (2 * ya)) * w) / W0; return ad === 'ana' ? [u, s / D] : [u, 1 - (y + ((s1 - s) / (s1 - s0)) * h) / H0]; };

// ================= ağ =================
// K: 3 m'de bir eksen noktaları { x, z, s, nx, nz } (sahne.js'in yol şeridiyle aynı duraklar). kot(x, z): döşemenin yüksekliği, uygun(x, z): araç yolundan uzak mı, ic(x, z): çarşı kutusunda mı
export function carsiDosemeSer(ag, K, { kot, uygun, ic = () => true, zemin = null }) {
  const n = K.length, L = K[n - 1].s, uc = (P, o) => [P.x + P.nx * o, P.z + P.nz * o], N = K.map((P) => kot(...uc(P, YA))), G = K.map((P) => kot(...uc(P, -YA))), DN = K.map((P) => kot(...uc(P, DI))), DG = K.map((P) => kot(...uc(P, -DI))), acikN = K.map((P) => uygun(...uc(P, DI))), acikG = K.map((P) => uygun(...uc(P, -DI)));
  const bul = (s) => { let i = Math.min(n - 2, Math.max(0, Math.floor((s / L) * (n - 1)))); while (i > 0 && K[i].s > s) i--; while (i < n - 2 && K[i + 1].s < s) i++; return [i, Math.max(0, Math.min(1, (s - K[i].s) / (K[i + 1].s - K[i].s || 1)))]; };
  const nokta = (i, t, o) => { const A = K[i], B = K[i + 1]; return [A.x + (B.x - A.x) * t + (A.nx + (B.nx - A.nx) * t) * o, A.z + (B.z - A.z) * t + (A.nz + (B.nz - A.nz) * t) * o]; };
  // alttaki yol şeridinin iki üçgeniyle aynı düzlem: şerit döşemenin üstüne çıkmaz
  const duz = (i, t, o) => { const a = N[i], b = N[i + 1], c = G[i + 1], d = G[i], w = (YA - Math.max(-YA, Math.min(YA, o))) / (2 * YA), y = t + w <= 1 ? a + t * (b - a) + w * (d - a) : c + (1 - t) * (d - c) + (1 - w) * (b - c); if (Math.abs(o) <= YA) return y; const Q = o > 0 ? DN : DG; return y + (Q[i] + (Q[i + 1] - Q[i]) * t - y) * ((Math.abs(o) - YA) / (DI - YA)); };
  // kaldırım kavşakta ve uçlarda yola iner: araç yolunun 1,15 m yakınında 0, 0,8 m'de tam yükseklik
  const AD = 0.5, dolu = Array.from({ length: Math.ceil(L / AD) + 1 }, (_, k) => { const [i, t] = bul(Math.min(L, k * AD)); return uygun(...nokta(i, t, 5.6)) && uygun(...nokta(i, t, -5.6)) && k * AD > 0.4 && k * AD < L - 0.4; }), kes = [], alcak = [];
  for (let k = 0, b = -1; k <= dolu.length; k++) { const d = k < dolu.length && !dolu[k]; if (d && b < 0) b = k; if (!d && b >= 0) { alcak.push([b * AD, (k - 1) * AD]); b = -1; } }
  const yuk = (K.yuk = (s) => { let f = 1; for (const [a, b] of alcak) f = Math.min(f, s < a ? (a - s) / 0.8 : s > b ? (s - b) / 0.8 : 0); return Math.max(0, f); });
  for (const P of K) kes.push(P.s); for (const [a, b] of BOLGE) kes.push(a, b); for (const [a, b] of alcak) kes.push(a - 0.8, a, b, b + 0.8);
  const S = kes.filter((s) => s >= 0 && s <= L).sort((a, b) => a - b).filter((s, i, d) => !i || s - d[i - 1] > 0.02), rast = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, renk = new THREE.Color(), kose = new Map();
  const ver = (j, s, o, ust, ad, ds, kat) => { // kat: aynı yerde ayrı duran köşeler (yol, bordürün yüzü, kaldırım)
    const an = `${j}|${o}|${ust}|${ad}|${ds}|${kat}`; let v = kose.get(an); if (v !== undefined) return v;
    const [i, t] = bul(s), [x, z] = nokta(i, t, o), q = uvAl(ad, s + ds, kat === 2 ? Math.sign(o) * (OL + (ust ? 0.12 : 0.04)) : o); renk.setScalar(0.95 + 0.08 * rast(j, Math.round(o)));
    v = ag.nokta(x, duz(i, t, o) + (ust ? YK * yuk(s) : 0), z, renk, ...q); kose.set(an, v); return v;
  };
  for (let j = 1; j < S.length; j++) {
    const a = S[j - 1], b = S[j], m = (a + b) / 2, [i] = bul(m); if (!ic((K[i].x + K[i + 1].x) / 2, (K[i].z + K[i + 1].z) / 2)) continue;
    const [, , ad = 'ana', ds = 0] = BOLGE.find(([p, q]) => m > p && m < q) ?? [], yan = ad === 'kavsak' ? ad : 'ana', yd = ad === 'kavsak' ? ds : 0;
    const dort = (o1, o0, ust, A, dd, kat) => { const p = ver(j - 1, a, o1, ust, A, dd, kat), q = ver(j, b, o1, ust, A, dd, kat), r = ver(j, b, o0, ust, A, dd, kat), t = ver(j - 1, a, o0, ust, A, dd, kat); ag.i.push(p, q, t, t, q, r); };
    dort(OL, -OL, 0, ad, ds, 0); dort(YA, OL, 1, yan, yd, 1); dort(-OL, -YA, 1, yan, yd, 1);
    if (acikN[i] && acikN[i + 1]) dort(DI, YA, 1, 'ana', 0, 1); if (acikG[i] && acikG[i + 1]) dort(-YA, -DI, 1, 'ana', 0, 1);
    if (yuk(m) > 0) for (const o of [OL, -OL]) { const p = ver(j - 1, a, o, 0, 'ana', 0, 2), q = ver(j, b, o, 0, 'ana', 0, 2), r = ver(j, b, o, 1, 'ana', 0, 2), t = ver(j - 1, a, o, 1, 'ana', 0, 2); if (o > 0) ag.i.push(p, t, q, q, t, r); else ag.i.push(p, q, t, t, q, r); } // bordürün yola bakan yüzü
  }
  const serp = (s, o) => { const [i, t] = bul(s), [x, z] = nokta(i, t, o); return [x, duz(i, t, o) + (Math.abs(o) > OL ? YK * yuk(s) : 0) + 0.007, z]; };
  renk.setScalar(1);
  for (const [s, o] of ROGAR) { const m = ag.nokta(...serp(s, o), renk, ...uvAl('kapak', 0, 0)), H = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.2832, ds = Math.sin(a) * 0.46, d = Math.cos(a) * 0.46; return ag.nokta(...serp(s + ds, o + d), renk, ...uvAl('kapak', ds, d)); }); H.forEach((v, i) => ag.i.push(m, H[(i + 1) % 14], v)); }
  for (const [s, o] of IZGARA) { const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => ag.nokta(...serp(s + a * 0.45, o + b * 0.27), renk, ...uvAl('izgara', b * 0.27, a * 0.45))); ag.i.push(q[0], q[1], q[3], q[3], q[1], q[2]); }
  if (zemin?.yuzeyY) yuzeySar(zemin, K, { nokta, duz, yuk, acikN, acikG });
}
// yürünen yükseklik: kavşakların dışında çizilen döşemenin kendisi (yol şeridi döşemenin 4 cm, kaldırımın 12 cm altında)
function yuzeySar(zemin, K, { nokta, duz, yuk, acikN, acikG }) {
  const n = K.length, A = K[0], B = K[n - 1], dx = B.x - A.x, dz = B.z - A.z, l2 = dx * dx + dz * dz, X = K.map((P) => P.x), Z = K.map((P) => P.z), x0 = Math.min(...X) - DI, x1 = Math.max(...X) + DI, z0 = Math.min(...Z) - DI, z1 = Math.max(...Z) + DI, uzak = 14 * Math.sqrt(l2), eski = zemin.yuzeyY;
  zemin.yuzeyY = (x, z, k) => {
    if (x < x0 || x > x1 || z < z0 || z > z1 || Math.abs((x - A.x) * dz - (z - A.z) * dx) > uzak) return eski.call(zemin, x, z, k);
    let i = Math.max(0, Math.min(n - 2, Math.floor((((x - A.x) * dx + (z - A.z) * dz) / l2) * (n - 1)))), t = 0;
    for (let d = 0; d < 6; d++) { const p = K[i], q = K[i + 1], ex = q.x - p.x, ez = q.z - p.z; t = ((x - p.x) * ex + (z - p.z) * ez) / (ex * ex + ez * ez); if (t < 0 && i > 0) i--; else if (t > 1 && i < n - 2) i++; else break; }
    if (t < 0 || t > 1) return eski.call(zemin, x, z, k);
    const [px, pz] = nokta(i, t, 0), o = (x - px) * K[i].nx + (z - pz) * K[i].nz, u = Math.abs(o), e = eski.call(zemin, x, z, k); if (u > DI || (u > YA && !(o > 0 ? acikN[i] && acikN[i + 1] : acikG[i] && acikG[i + 1]))) return e;
    const f = yuk(K[i].s + (K[i + 1].s - K[i].s) * t); return f > 0 ? e + (duz(i, t, o) + (u > OL - 2e-4 ? YK : 0) - e) * f : e; // bordürün tam çizgisi kaldırımdan sayılır
  };
}
