// Tendürek Dağı'nın yakın arazisi: 306×306 düğüm, 40 m (T.h). Üçgenler Izgara.yukseklik ile aynı köşegende (fizik oradan okur).
// 16×16 karo, karo başına üç sıklık (40 / 80 / 160 m), hepsi tek çizim (BatchedMesh: görünmeyen karo çizilmez). Karo arası açıklığı etek kapatır,
// KRATER kutusunun dört karosu T.parca.krater varsa hiç kurulmaz. Sıklık, ekrandaki sapma eşiği aşmayacak biçimde uzaklıktan seçilir.
// Görünüm: genel 'arazi' malzemesi + dagYuzeyi. Renkler uydudan ölçülmüş yansımadır (ciktilar/tendurek/renk.txt; Sentinel-2, yaz sonu): lav ottan yalnız ~1,6 kat koyu.
// Normal ve lav payı dokudan (tDagY) okunur: karo seyrekleşince ışık ve renk değişmez. Kutunun kenarında 1.500 m'de genel arazi görünüşüne karışır.
import * as THREE from './lib/three.module.js';
import { AYAR, karistir } from './sahne.js';
import { doku } from './varlik.js';
import { TARLA_U } from './tarla-ortu.js';
import { TENDUREK, TENDUREK_KUTU as B, KRATER, gurultu, smo } from './tendurek-yer.js';

export const MERKEZ = { x: B.x0 + (B.nx - 1) * B.dx / 2, y: 3000, z: B.z0 + (B.nz - 1) * B.dz / 2 }; // köşeler buna göre: dünya kökünden 23 km uzakta titremesin
const N = B.nx, D = B.dx, ADIM = [1, 2, 4];
// karo çizgileri (hücre): KRATER kutusu 105…145 × 130…170 tam dört karoya denk gelir
const dizi = (ilk) => { const o = [0]; for (let i = ilk; i < N - 1; i += 20) o.push(i); o.push(N - 1); return o; };
export const CIZGI = { x: dizi(5), z: dizi(10) };
const nefes = () => new Promise((r) => setTimeout(r, 0));
const dilimleyici = (ms) => { let t = performance.now(); return () => { if (performance.now() - t < ms) return null; return nefes().then(() => { t = performance.now(); }); }; }; // kare donmasın: ms dolunca sırayı bırak

// ---------- yüzey dokusu: normal (x, z), lav payı, akıntı tonu ----------
async function yuzeyDokusu(T, dilim) {
  const h = T.h, Y = new Uint8Array(N * N * 4), at = (i, j) => h[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = B.x0 + i * D, z = B.z0 + j * D, k = j * N + i, gx = (at(i + 1, j) - at(i - 1, j)) / (2 * D), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * D), s = 1 / Math.hypot(gx, 1, gz);
      const kab = h[k] - (at(i + 2, j) + at(i - 2, j) + at(i, j + 2) + at(i, j - 2)) / 4; // çevresinden yüksek mi (akıntı sırtı) çukur mu (toprak birikir)
      // zirveden aşağı ışınsal akıntı izleri: açı boyunca gürültü, ±π'de iki örnek karışır
      const rx = x - TENDUREK.x, rz = z - TENDUREK.z, r = Math.hypot(rx, rz), a = Math.atan2(rz, rx) + gurultu(x / 900, z / 900) * 0.16, iz = (q) => gurultu(q * 13 + 40, r / 1500) * 0.6 + gurultu(q * 31 + 90, r / 800 + 7) * 0.4;
      let sr = iz(a); if (a > 2.6) sr += (iz(a - 2 * Math.PI) - sr) * smo(2.6, 3.4, a) * 0.5; else if (a < -2.6) sr += (iz(a + 2 * Math.PI) - sr) * smo(2.6, 3.4, -a) * 0.5;
      const ton = 0.5 + 0.30 * sr * smo(150, 900, r) + 0.22 * Math.max(-1, Math.min(1, kab / 5)) + 0.10 * gurultu(x / 420 + 3, z / 420);
      Y[k * 4] = Math.round((-gx * s * 0.5 + 0.5) * 255); Y[k * 4 + 1] = Math.round((-gz * s * 0.5 + 0.5) * 255); Y[k * 4 + 2] = Math.round(Math.max(0, Math.min(1, T.lav(x, z))) * 255); Y[k * 4 + 3] = Math.round(Math.max(0, Math.min(1, ton)) * 255);
    }
    const b = dilim(); if (b) await b;
  }
  const t = new THREE.DataTexture(Y, N, N, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, T.maxAniso ?? 4); t.name = 'tendurek_yuzey'; t.needsUpdate = true;
  return t;
}

// ---------- malzeme ----------
// fotoğraf dokuları (CC0): tas = ambientCG Ground081 (taşlı toprak), kaya = Poly Haven rock_face_03. Yalnız aydınlığı kullanılır, renk koddan.
const FOTO = { tas: { value: null }, tasN: { value: null }, kaya: { value: null }, kayaN: { value: null }, var: { value: 0 } };
let fotoIstek = null;
const fotoYukle = (mobil) => (fotoIstek ??= Promise.all([doku('toprak_yol_renk'), doku('saray_kaya_renk'), mobil ? null : doku('toprak_yol_normal', { renk: false }), mobil ? null : doku('saray_kaya_normal', { renk: false })]).then(([a, b, c, d]) => { if (a && b && (mobil || (c && d))) { FOTO.tas.value = a; FOTO.kaya.value = b; FOTO.tasN.value = c; FOTO.kayaN.value = d; FOTO.var.value = 1; } }));
// döşeme ölçekleri: [metre, dönüş]. Ölçekler birbirinin katı değil: yineleme üst üste binmez
const OLCEK = { tas1: [3.3, 0], tas2: [23.7, 0.64], kaya1: [6.1, 0.3], kaya2: [43, 1.07], kaya3: [236, 0.31] }, OAD = Object.keys(OLCEK);
export const DAG_U = { tDagY: { value: null }, uDagO: { value: new THREE.Vector2() }, uDagOfs: { value: OAD.map(() => new THREE.Vector2()) }, uDagGir: { value: 1 }, uDagOtA: { value: new THREE.Vector3() }, uDagOtB: { value: new THREE.Vector3() }, uDagYes: { value: 0 } };
// ot rengi (yansıma, doğrusal) mevsime göre, TARLA_U sırası: zeytin tonu, kuru ton, göl konisinin yeşil çayırının payı
const OT = [[[0.080, 0.088, 0.055], [0.107, 0.098, 0.074], 0.95], [[0.099, 0.094, 0.062], [0.124, 0.105, 0.073], 0.55], [[0.112, 0.098, 0.067], [0.130, 0.105, 0.074], 0.30], [[0.108, 0.090, 0.068], [0.122, 0.098, 0.076], 0.10]];
// kameraya yakın yerel başlangıç: döşeme koordinatı küçük sayılarla hesaplansın (23 km ötede float 2 mm'ye yuvarlanıyor, doku basamaklanıyordu)
function yerelBaslangic(x, z) {
  const ox = Math.round((x - MERKEZ.x) / 40) * 40, oz = Math.round((z - MERKEZ.z) / 40) * 40; if (ox === DAG_U.uDagO.value.x && oz === DAG_U.uDagO.value.y) return; DAG_U.uDagO.value.set(ox, oz);
  OAD.forEach((ad, i) => { const [m, a] = OLCEK[ad], c = Math.cos(a), s = Math.sin(a), u = (c * ox + s * oz) / m, v = (-s * ox + c * oz) / m; DAG_U.uDagOfs.value[i].set(u - Math.floor(u), v - Math.floor(v)); });
}
const f = (v) => v.toFixed(5), donus = (a) => `mat2(${f(Math.cos(a))}, ${f(-Math.sin(a))}, ${f(Math.sin(a))}, ${f(Math.cos(a))})`; // sütun düzeni: M·p = (c·x + s·z, −s·x + c·z); n·M = Mᵀ·n (normali geri çevirir)

// m: malzeme('arazi', { vertexColors: true }). merkez: ağın köşelerinin başlangıcı (mesh.position). normalDoku: false → normal ağdan (ince ağ). kenar: kutu kenarında genel araziye karış
export function dagYuzeyi(m, { mobil = false, merkez = MERKEZ, normalDoku = true, kenar = true } = {}) {
  const eski = m.onBeforeCompile, eskiK = m.customProgramCacheKey, uMer = { value: new THREE.Vector2(merkez.x - MERKEZ.x, merkez.z - MERKEZ.z) }; if (typeof document !== 'undefined') fotoYukle(mobil);
  m.onBeforeCompile = function (s, r) {
    eski?.call(this, s, r); let F = s.fragmentShader; const V = s.vertexShader; if (!F.includes('// Dinamik hava:') || !V.includes('vDk = ')) return; // dokuEkle'siz üslup: dokunma
    Object.assign(s.uniforms, DAG_U, { tDagTas: FOTO.tas, tDagTasN: FOTO.tasN, tDagKaya: FOTO.kaya, tDagKayaN: FOTO.kayaN, uDagFoto: FOTO.var, uDagMer: uMer });
    s.vertexShader = V.replace('#include <common>', () => '#include <common>\nuniform vec2 uDagMer, uDagO; varying vec2 vDagP;').replace('#include <begin_vertex>', () => '#include <begin_vertex>\nvDagP = position.xz + (uDagMer - uDagO);');
    const cayir = F.includes('uniform sampler2D tCayir'), uv = (i) => `(${donus(OLCEK[OAD[i]][1])} * vDagP / ${f(OLCEK[OAD[i]][0])} + uDagOfs[${i}])`, x1 = B.x0 + (N - 1) * D, z1 = B.z0 + (N - 1) * D;
    F = F.replaceAll('vDkN', 'dkNw').replace('varying vec3 dkNw;', () => 'varying vec3 vDkN; vec3 dkNw = vec3(0.0, 1.0, 0.0);'); // kar, kaya ve ıslaklık eğimi de aynı normalden
    F = F.replace('#include <common>', () => `#include <common>
      varying vec2 vDagP; uniform vec2 uDagO, uDagOfs[5]; uniform float uDagGir, uDagFoto, uDagYes; uniform vec3 uDagOtA, uDagOtB; uniform sampler2D tDagY, tDagTas, tDagKaya; ${mobil ? '' : 'uniform sampler2D tDagTasN, tDagKayaN;'}
      float dagM = 0.0, dagLav = 0.0, dagPx = 0.0, dagCikan = 0.0; vec2 dagKy = vec2(0.0), dagKz = vec2(0.0), dagEg = vec2(0.0); vec4 dagD = vec4(0.5, 0.5, 0.0, 0.5);
      // yinelemesiz döşeme: k'ye göre değişen iki kaydırılmış örnek karışır (dagKy: hangi kaydırma, pay)
      vec2 dagKayma(float i) { return fract(sin(vec2(3.0, 7.0) * i + 1.3) * 17.31); }
      vec3 dagOku(sampler2D t, vec2 uv, float i, float w) { vec2 dx = dFdx(uv), dy = dFdy(uv); return mix(textureGrad(t, uv + dagKayma(i), dx, dy).rgb, textureGrad(t, uv + dagKayma(i + 1.0), dx, dy).rgb, w); }`)
      // dkN / dkF'nin değeri (x) ve dünya eksenindeki türevi (yz): rölyef eğimi ekran türeviyle (dFdx) alınınca yatık bakışta 2×2 piksel dörtlüleri lastik izi gibi kesik çizgi veriyordu
      .replace('float dkF(vec2 p)', (q) => `vec3 dagN(vec2 p) { vec2 i = floor(p), u = p - i, s = u * u * (3.0 - 2.0 * u), t = 6.0 * u * (1.0 - u); float a = dkH(i), b = dkH(i + vec2(1.0, 0.0)), c = dkH(i + vec2(0.0, 1.0)), k = a - b - c + dkH(i + vec2(1.0, 1.0)); return vec3(a + (b - a) * s.x + (c - a) * s.y + k * s.x * s.y, t.x * (b - a + k * s.y), t.y * (c - a + k * s.x)); }
        vec3 dagF(vec2 p) { vec3 t = vec3(0.0); float a = 0.5, s = 0.5; for (int i = 0; i < 4; i++) { vec3 n = dagN(p); t += vec3(a * n.x, s * n.yz); p = p * 2.03 + 7.1; a *= 0.5; s *= 1.015; } return t; }
        ` + q)
      .replace('float dkT = 1.0;', () => `dagD = texture2D(tDagY, ((vDk.xz - vec2(${f(B.x0)}, ${f(B.z0)})) / ${f(D)} + 0.5) / ${f(N)}); dagPx = length(fwidth(vDagP));
        ${normalDoku ? 'dkNw.xz = dagD.xy * 2.0 - 1.0039; dkNw.y = sqrt(max(0.04, 1.0 - dot(dkNw.xz, dkNw.xz)));' : 'dkNw = normalize(vDkN);'}
        ${kenar ? `float dagK = min(min(vDk.x - (${f(B.x0)}), (${f(x1)}) - vDk.x), min(vDk.z - (${f(B.z0)}), (${f(z1)}) - vDk.z)); dagM = smoothstep(60.0, 1500.0, dagK + (dkN(vDk.xz / 330.0) - 0.5) * 800.0 * smoothstep(0.0, 800.0, dagK))` : 'dagM = 1.0'}; dagM *= uDagGir;
        float dkT = 1.0;`)
      .replace(/dkT \+= [^;]+;/g, (q) => 'if (dagM < 0.996) ' + q).replace(/diffuseColor\.rgb = mix\(diffuseColor\.rgb, diffuseColor\.rgb \* vec3\(1\.10, 1\.03, 0\.80\)/, (q) => 'if (dagM < 0.996) ' + q)
      .replace(/(float dkYuk = 0\.0, dkTumsekK = 0\.0;\s*)\{/, (q, a) => a + 'if (dagM < 0.996) {') // genel kaya lekeleri yalnız kenarda hesaplanır
      .replace('// Dinamik hava:', () => `if (dagM > 0.004) { // Tendürek yüzeyi
          vec2 dp = vDagP + uDagO; vec3 fB = dagF(dp / 52.0 + 3.1), fO = dagF(dp / 9.7 + 8.2); float nB = fB.x - 0.47, nO = fO.x - 0.47, nI = dkN(dp / 1.7 + 2.2), dik = 1.0 - clamp(dkNw.y, 0.0, 1.0), ton = dagD.a, lh = dagD.b;
          float y1 = 1.0 - smoothstep(0.04, 0.4, dagPx), y2 = 1.0 - smoothstep(0.8, 5.0, dagPx), y3 = 1.0 - smoothstep(8.0, 40.0, dagPx);
          // lav akıntısı: 40 m'lik harita (pay olarak okunur: 0,5 = yarısı otlu) + iki ölçekte kırılan kenar; dik yamaçta çıplak kaya
          float lvS = nB * y3 + nO * 0.55 * y2, lvA = 0.10 + 3.6 * lh * (1.0 - lh), lv = lh + lvS * lvA, kaE = smoothstep(0.12, 0.28, dik + nO * 0.18 * y2) * 0.95;
          float eB = 1.0 - smoothstep(1.0, 4.0, dagPx), eO = 1.0 - smoothstep(0.2, 0.9, dagPx); vec2 gB = fB.yz / 52.0 * eB, gO = fO.yz / 9.7 * eO, uvY = ((vDk.xz - vec2(${f(B.x0)}, ${f(B.z0)})) / ${f(D)} + 0.5) / ${f(N)}; // piksele sığmayan ayrıntı eğimden düşer
          vec2 gL = (vec2(texture2D(tDagY, uvY + vec2(${f(0.5 / N)}, 0.0)).b, texture2D(tDagY, uvY + vec2(0.0, ${f(0.5 / N)})).b) - lh) / ${f(D / 2)} * (1.0 + lvS * 3.6 * (1.0 - 2.0 * lh)) + (gB + 0.55 * gO) * lvA; // lv'nin eğimi (1/m)
          if (kaE > lv) { lv = kaE; gL = vec2(0.0); }
          float lavM = mix(smoothstep(0.20, 0.80, lv), smoothstep(0.42, 0.56, lv), y2);
          // aydınlık dokuları (ortalaması 1; uzakta mip kendisi 1'e gider, titremez)
          const vec3 W = vec3(0.3, 0.59, 0.11); float kk = dkN(dp / 8.3 + 5.0) * 7.0, ki = floor(kk), kw = smoothstep(0.25, 0.75, kk - ki); dagKy = vec2(ki, kw);
          float l1 = 1.0, k1 = 1.0;
          if (dagPx < 1.6) { l1 = dot(dagOku(tDagTas, ${uv(0)}, ki, kw), W) / 0.2546; ${mobil ? '' : `if (lavM > 0.004) k1 = dot(dagOku(tDagKaya, ${uv(2)}, ki, kw), W) / 0.1499;`} }
          float kb = dkN(dp / 67.0 + 1.0) * 5.0, kj = floor(kb), kv = smoothstep(0.25, 0.75, kb - kj); dagKz = vec2(kj, kv);
          float l2 = mix(1.0, dot(texture2D(tDagTas, ${uv(1)}).rgb, W) / 0.2546, 1.0 - smoothstep(0.5, 2.5, dagPx)), k2 = mix(1.0, dot(dagOku(tDagKaya, ${uv(3)}, kj, kv), W) / 0.1499, 1.0 - 0.8 * smoothstep(0.9, 5.0, dagPx)), k3 = ${mobil ? '1.0 + nB * 0.9 * y3' : `dot(texture2D(tDagKaya, ${uv(4)}).rgb, W) / 0.1499`};
          if (uDagFoto < 0.5) { l1 = 1.0 + (nI - 0.5) * 0.7 * y1; l2 = 1.0 + nO * 0.8 * y2; k1 = l1; k2 = l2; k3 = 1.0; }
          // kuru ot, toprak ve kül, göl konisinin yeşil çayırı (uydu: kuzey ve kuzeydoğu yamaç)
          float yuk = smoothstep(3050.0, 3420.0, vDk.y + nB * 420.0 * y3);
          float ot = smoothstep(0.34, 0.64, 0.56 + nB * 0.55 * y3 + nO * 0.70 * y2 + (0.5 - ton) * 0.45 - yuk * 0.22 + (nI - 0.5) * 0.16 * y1) * (1.0 - smoothstep(0.12, 0.26, dik));
          vec3 toprakR = mix(vec3(0.131, 0.108, 0.077), vec3(0.142, 0.119, 0.091), yuk), otR = mix(uDagOtA, uDagOtB, smoothstep(-0.12, 0.14, nB * y3 + (ton - 0.5) * 0.5)) * (0.92 + 0.16 * nI);
          vec2 yq = (vDk.xz - vec2(-17300.0, 15700.0)) / vec2(1500.0, 1700.0); float yes = uDagYes * exp(-1.6 * dot(yq, yq)) * smoothstep(-0.10, 0.12, nB + (0.5 - ton) * 0.5);
          otR = mix(otR, vec3(0.0685, 0.0823, 0.0513), yes);
          vec3 zemin = mix(toprakR, otR, ot * 0.88);
          zemin = mix(zemin, vec3(0.093, 0.078, 0.061), smoothstep(0.50, 0.80, ton + nO * 0.5 * y2 + nB * 0.4 * y3) * 0.55); // otların arasında eski, yıpranmış lav sırtı
          zemin = mix(zemin, vec3(0.088, 0.074, 0.060), smoothstep(0.04, 0.34, lh) * 0.70); // koyu kül: pürüzsüz yamaç, blok yok
          ${cayir ? `if (dagPx < 0.8 && ot > 0.02 && uCayir > 0.5) { // kısa kuru ot: çayır fotoğrafının aydınlığı, tutam tutam açık uç ve koyu dip
            float lo = dot(dagOku(tCayir, ${uv(0)}.yx, ki + 3.0, kw), W) / 0.2451, nT = dkN(dp / 0.46 + 3.3) * 0.6 + dkN(dp / 1.15 + 7.1) * 0.4, oy = ot * (1.0 - smoothstep(0.03, 0.8, dagPx)) * (1.0 - 0.6 * smoothstep(1.24, 1.6, l1));
            l1 = mix(l1, clamp(lo * (0.45 + 0.55 * lo) * (0.72 + 0.34 * l1), 0.35, 1.38), oy * 0.8); zemin = mix(zemin, mix(zemin * 0.62, vec3(0.172, 0.148, 0.092), smoothstep(0.36, 0.66, nT)), oy * 0.50 * (1.0 - 0.7 * yes)); }` : ''}
          float tas = smoothstep(1.24, 1.62, l1) * y1 * (1.0 - 0.7 * ot); // serpilmiş bazalt taşı
          zemin *= mix(1.0, clamp(l1, 0.35, 1.8), 0.9) * mix(1.0, l2, 0.55) * mix(1.0, k3, 0.32); zemin = mix(zemin, vec3(0.098, 0.084, 0.071) * l1 * 0.80, tas * 0.75);
          // bazalt: kahverengi-gri, blok blok; çukurunda toprak, üstünde liken
          float mol = smoothstep(-0.07, 0.09, nO), kl = ${mobil ? 'l1' : 'mix(k1, l1, mol * 0.75)'}, yas = clamp(1.05 - lh * 1.05 + nB * 1.2 * y3 + (ton - 0.5) * 0.5, 0.0, 1.0);
          vec3 lavR = mix(vec3(0.072, 0.0595, 0.0485), vec3(0.096, 0.0805, 0.064), yas) * clamp(kl * (0.55 + 0.45 * kl), 0.34, 2.2) * mix(1.0, k2, 0.80) * mix(1.0, k3, 0.45);
          lavR = mix(lavR, toprakR * 0.80 * l1, smoothstep(0.86, 0.52, k2 + nO * 0.5) * 0.50 * y2);
          lavR = mix(lavR, vec3(0.150, 0.146, 0.118), smoothstep(0.60, 0.86, nI) * smoothstep(0.95, 1.5, kl) * 0.30 * y1);
          zemin *= 1.0 - 0.22 * smoothstep(0.26, 0.42, lv) * y2; // akıntının dibine dökülmüş koyu moloz
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(zemin, lavR, lavM) * 1.32, dagM); dagLav = lavM * dagM; // 1,32: uydu pikseli taş arası gölgeyi içerir (renk.txt)
          // rölyef: H = lavK·2,4 + nB·(0,8 + 4,6·lavM) + nO·(0,22 + 1,25·lavM) metre; eğimi dünya ekseninde (x, z), en çok ~0,45'te yumuşakça sınırlı
          float tK = clamp((lv - 0.32) / 0.32, 0.0, 1.0), tM = clamp((lv - 0.42) / 0.14, 0.0, 1.0);
          vec2 eg = gL * eB * (45.0 * tK * (1.0 - tK) + (nB * 4.6 * eB + nO * 1.25 * eO) * 42.857 * tM * (1.0 - tM)) + gB * (0.8 + 4.6 * lavM) + gO * (0.22 + 1.25 * lavM);
          dagEg = eg * 0.7 / sqrt(1.0 + dot(eg, eg) * 2.4) * dagM * mix(0.45, 1.0, smoothstep(4.0, 30.0, distance(cameraPosition, vDk))); dkTumsekK *= 1.0 - dagM;
          dagCikan = dagLav * mix(smoothstep(1.0, 1.45, k2 * 0.62 + kl * 0.38 + nO * 0.5) * 0.85, 0.20, smoothstep(3.0, 14.0, dagPx)); // karın üstünde kalan bloklar
          dagCikan = max(dagCikan, dagM * max(tas * 0.7, 0.42 * smoothstep(0.62, 0.86, ton + nO * 0.55 * y2 + nB * 0.45 * y3))); // rüzgârın süpürdüğü sırt, tek tek taş
        }
        // Dinamik hava:`)
      .replace('diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);', (q) => 'dkKarM *= 1.0 - dagCikan;\n          ' + q)
      .replace('#include <lights_physical_fragment>', (q) => q + '\n        { float dagP = 1.0 - dagM * (0.75 - 0.12 * uHavaIslak) * (1.0 - dkKarM); material.specularColor *= dagP; material.specularColorBlended *= dagP; } // pürüzlü kaya ve ot: çukurlar mavi gök yansıtmasın')
      .replace('#include <normal_fragment_maps>', () => `#include <normal_fragment_maps>
        { vec3 dn = dkNw; dn.xz -= dagEg * (1.0 - 0.35 * dkKarM);
          ${mobil ? '' : `if (dagM > 0.004 && uDagFoto > 0.5) { // doku normalleri dünya ekseninde: x doğu, z güney
            float dy = 1.0 - smoothstep(0.03, 0.5, dagPx), dl = dagLav / dagM; vec2 e = vec2(0.0);
            if (dy > 0.01) { e += (dagOku(tDagTasN, ${uv(0)}, dagKy.x, dagKy.y).xy * 2.0 - 1.0) * dy * 0.9; if (dl > 0.01) e += ((dagOku(tDagKayaN, ${uv(2)}, dagKy.x, dagKy.y).xy * 2.0 - 1.0) * ${donus(OLCEK.kaya1[1])}) * dy * dl * 1.3; }
            e += ((dagOku(tDagKayaN, ${uv(3)}, dagKz.x, dagKz.y).xy * 2.0 - 1.0) * ${donus(OLCEK.kaya2[1])}) * (0.25 + 1.15 * dl) + ((texture2D(tDagKayaN, ${uv(4)}).xy * 2.0 - 1.0) * ${donus(OLCEK.kaya3[1])}) * (0.30 + 0.5 * dl);
            dn.xz += e * dagM * (1.0 - 0.6 * dkKarM); }`}
          normal = normalize((viewMatrix * vec4(normalize(dn), 0.0)).xyz); }`);
    s.fragmentShader = F;
  };
  m.customProgramCacheKey = function () { return (eskiK?.call(this) ?? '') + 'dag5' + (mobil ? 'm' : '') + (normalDoku ? 'n' : '') + (kenar ? 'k' : ''); };
  return m;
}

// ---------- karo ağı ----------
const ornekler = (n, s) => { const o = []; for (let i = 0; i < n; i += s) o.push(i); o.push(n); return o; };
// karonun s adımlı ağının 40 m'lik ağdan en büyük sapması (m): bütün hücrelerde ve ayrıca kenarlarda (etek boyu)
function sapma(h, i0, i1, j0, j1, s) {
  let en = 0, kenar = 0; const I = ornekler(i1 - i0, s), J = ornekler(j1 - j0, s);
  for (let b = 0; b + 1 < J.length; b++) for (let a = 0; a + 1 < I.length; a++) {
    const u0 = i0 + I[a], u1 = i0 + I[a + 1], v0 = j0 + J[b], v1 = j0 + J[b + 1], A = h[v0 * N + u0], E = h[v0 * N + u1], C = h[v1 * N + u0], G = h[v1 * N + u1];
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const p = (u - u0) / (u1 - u0), q = (v - v0) / (v1 - v0), y = p + q <= 1 ? A + (E - A) * p + (C - A) * q : G + (C - G) * (1 - p) + (E - G) * (1 - q), d = Math.abs(y - h[v * N + u]); if (d > en) en = d; if (d > kenar && (u === i0 || u === i1 || v === j0 || v === j1)) kenar = d; }
  }
  return [en, kenar];
}
// karo geometrisi: üst yüz + dört yanda aşağı etek (yüzü dışarı bakar; kutunun dış kenarında iki yüzlü ve 40 m)
function karoGeo(h, R, i0, i1, j0, j1, s, etek) {
  const I = ornekler(i1 - i0, s), J = ornekler(j1 - j0, s), nx = I.length, nz = J.length, dis = [j0 === 0, j1 === N - 1, i0 === 0, i1 === N - 1], n = nx * nz + 2 * (nx + nz);
  const P = new Float32Array(n * 3), Nr = new Int8Array(n * 4), C = new Uint8Array(n * 4), X = new Uint16Array(((nx - 1) * (nz - 1) * 2 + 2 * ((nx - 1) * (dis[0] + dis[1] + 2) + (nz - 1) * (dis[2] + dis[3] + 2))) * 3);
  let y0 = Infinity, y1 = -Infinity, q = 0, w = nx * nz;
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const u = i0 + I[a], v = j0 + J[b], k = v * N + u, o = b * nx + a, y = h[k], gx = (h[v * N + Math.min(N - 1, u + 1)] - h[v * N + Math.max(0, u - 1)]) / (2 * D), gz = (h[Math.min(N - 1, v + 1) * N + u] - h[Math.max(0, v - 1) * N + u]) / (2 * D), t = 127 / Math.hypot(gx, 1, gz);
    P[o * 3] = B.x0 + u * D - MERKEZ.x; P[o * 3 + 1] = y - MERKEZ.y; P[o * 3 + 2] = B.z0 + v * D - MERKEZ.z; Nr[o * 4] = Math.round(-gx * t); Nr[o * 4 + 1] = Math.round(t); Nr[o * 4 + 2] = Math.round(-gz * t);
    for (let e = 0; e < 3; e++) C[o * 4 + e] = R[k * 3 + e]; C[o * 4 + 3] = 255; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  for (let b = 0; b + 1 < nz; b++) for (let a = 0; a + 1 < nx; a++) { const k = b * nx + a, c = k + nx; X[q++] = k; X[q++] = c; X[q++] = k + 1; X[q++] = k + 1; X[q++] = c; X[q++] = c + 1; } // Izgara.yukseklik ile aynı köşegen
  let enAlt = 0;
  for (let yan = 0; yan < 4; yan++) { // 0 kuzey, 1 güney, 2 batı, 3 doğu
    const m = yan < 2 ? nx : nz, ust = (t) => (yan === 0 ? t : yan === 1 ? (nz - 1) * nx + t : yan === 2 ? t * nx : t * nx + nx - 1), b0 = w, boy = dis[yan] ? Math.max(40, etek) : etek; enAlt = Math.max(enAlt, boy);
    for (let t = 0; t < m; t++, w++) { const k = ust(t); P[w * 3] = P[k * 3]; P[w * 3 + 1] = P[k * 3 + 1] - boy; P[w * 3 + 2] = P[k * 3 + 2]; for (let e = 0; e < 4; e++) { Nr[w * 4 + e] = Nr[k * 4 + e]; C[w * 4 + e] = C[k * 4 + e]; } }
    for (let t = 0; t + 1 < m; t++) { const a = ust(t), b = ust(t + 1), c = b0 + t, d = c + 1, ileri = yan === 0 || yan === 3; for (const yon of dis[yan] ? [ileri, !ileri] : [ileri]) { X[q++] = a; X[q++] = yon ? b : c; X[q++] = yon ? c : b; X[q++] = b; X[q++] = yon ? d : c; X[q++] = yon ? c : d; } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nr, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(X, 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3(P[0], y0 - enAlt - MERKEZ.y, P[2]), new THREE.Vector3(B.x0 + i1 * D - MERKEZ.x, y1 - MERKEZ.y, B.z0 + j1 * D - MERKEZ.z)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
  return g;
}
// köşe rengi (Uint8 doğrusal): kaba ağın (T.uzakAg) kendi köşe renkleri, yoksa genel arazi üslubu. Yalnız kutu kenarında ve belirirken görünür (dagM < 1): geçişte renk sıçramasın
async function genelRenk(T, dilim) {
  const h = T.h, R = new Uint8Array(N * N * 3), ug = T.uzakAg?.geometry?.attributes, K = 5, un = (N - 1) / K + 1;
  const uc = ug?.color && ug.position.count >= un * un && Math.abs(ug.position.getX(un - 1) - (B.x0 + (N - 1) * D)) < 1 && Math.abs(ug.position.getZ(un) - (B.z0 + K * D)) < 1 ? ug.color : null, F = AYAR.araziRengi, c = new THREE.Color('#a8946a'), ek = { kuzey: 0, cukur: 0 };
  for (let j = 0; j < N; j++) {
    const v = Math.min(un - 2, Math.floor(j / K)), q = j / K - v;
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      if (uc) { const u = Math.min(un - 2, Math.floor(i / K)), p = i / K - u, a = v * un + u, s = uc.itemSize, A = uc.array; for (let e = 0; e < 3; e++) R[k * 3 + e] = Math.round(Math.min(1, (A[a * s + e] * (1 - p) + A[(a + 1) * s + e] * p) * (1 - q) + (A[(a + un) * s + e] * (1 - p) + A[(a + un + 1) * s + e] * p) * q) * 255); continue; }
      const e = h[j * N + Math.min(i + 1, N - 1)], w = h[j * N + Math.max(i - 1, 0)], g = h[Math.min(j + 1, N - 1) * N + i], u = h[Math.max(j - 1, 0) * N + i], gx = (e - w) / (2 * D), gz = (g - u) / (2 * D), tan = Math.hypot(gx, gz);
      ek.kuzey = tan > 0.03 ? Math.max(-1, Math.min(1, gz / tan)) * Math.min(1, tan * 3) : 0; ek.cukur = Math.max(0, Math.min(1, (e + w + g + u - 4 * h[k]) / (D * 0.5))); F?.(h[k], tan, karistir(B.x0 + i * D, B.z0 + j * D, 3), c, 0, ek);
      R[k * 3] = Math.round(Math.min(1, c.r) * 255); R[k * 3 + 1] = Math.round(Math.min(1, c.g) * 255); R[k * 3 + 2] = Math.round(Math.min(1, c.b) * 255);
    }
    const b = dilim(); if (b) await b;
  }
  return R;
}

export async function kur(T) {
  const { h, mobil = false } = T; if (!h) throw new Error('tendürek yükselti ızgarası yok');
  const dilim = dilimleyici(mobil ? 10 : 14), R = await genelRenk(T, dilim), tY = await yuzeyDokusu(T, dilim), delik = !!T.parca?.krater, malz = dagYuzeyi((AYAR.malzeme?.('arazi', { vertexColors: true }, THREE)) ?? new THREE.MeshLambertMaterial({ vertexColors: true }), { mobil });
  // karolar
  const K = [], ici = (a, b) => delik && B.x0 + CIZGI.x[a] * D >= KRATER.x0 && B.x0 + CIZGI.x[a + 1] * D <= KRATER.x1 && B.z0 + CIZGI.z[b] * D >= KRATER.z0 && B.z0 + CIZGI.z[b + 1] * D <= KRATER.z1; let nV = 0, nI = 0;
  for (let b = 0; b + 1 < CIZGI.z.length; b++) {
    for (let a = 0; a + 1 < CIZGI.x.length; a++) {
      if (ici(a, b)) continue; const i0 = CIZGI.x[a], i1 = CIZGI.x[a + 1], j0 = CIZGI.z[b], j1 = CIZGI.z[b + 1], s2 = sapma(h, i0, i1, j0, j1, 2), s4 = sapma(h, i0, i1, j0, j1, 4), etek = 1 + 1.15 * Math.max(s2[1], s4[1]) + s2[1];
      const G = ADIM.map((s) => karoGeo(h, R, i0, i1, j0, j1, s, etek)); for (const g of G) { nV += g.attributes.position.count; nI += g.index.count; }
      K.push({ G, sapma: [0, s2[0], s4[0]], b: G[0].boundingBox.clone(), no: 0, id: [], lod: 0 });
    }
    const n = dilim(); if (n) await n;
  }
  const ag = new THREE.BatchedMesh(K.length, nV, nI, malz); ag.name = 'tendurek_arazi_ag'; ag.receiveShadow = true; ag.castShadow = false; ag.frustumCulled = false; ag.sortObjects = false; ag.position.set(MERKEZ.x, MERKEZ.y, MERKEZ.z); ag.matrixAutoUpdate = false; ag.updateMatrix();
  for (const k of K) { k.id = k.G.map((g) => ag.addGeometry(g)); k.G = null; k.no = ag.addInstance(k.id[2]); k.lod = 2; const n = dilim(); if (n) await n; }
  // sıklık seçimi: ekrandaki sapma (m / m) eşiği; histerezis (sınırda gidip gelmesin)
  const ESIK = mobil ? 0.0042 : 0.0016, TAM = mobil ? 420 : 900, son = new THREE.Vector3(Infinity, 0, 0);
  const sec = (x, y, z) => {
    if (Math.abs(x - son.x) + Math.abs(y - son.y) + Math.abs(z - son.z) < 12) return; son.set(x, y, z); const X = x - MERKEZ.x, Y = y - MERKEZ.y, Z = z - MERKEZ.z;
    for (const k of K) {
      const b = k.b, d = Math.hypot(Math.max(b.min.x - X, 0, X - b.max.x), Math.max(b.min.y - Y, 0, Y - b.max.y), Math.max(b.min.z - Z, 0, Z - b.max.z)); let l = 0;
      if (d > TAM * (k.lod > 0 ? 0.87 : 1)) for (let e = 2; e > 0; e--) if (k.sapma[e] < d * ESIK * (k.lod >= e ? 1.15 : 1)) { l = e; break; }
      if (l !== k.lod) { k.lod = l; ag.setGeometryIdAt(k.no, k.id[l]); }
    }
  };
  const birim = (x, z) => { yerelBaslangic(x, z); const o = OT[Math.round(TARLA_U.mevsim.value)] ?? OT[1]; DAG_U.uDagOtA.value.fromArray(o[0]); DAG_U.uDagOtB.value.fromArray(o[1]); DAG_U.uDagYes.value = o[2]; };
  let gir = null, birakti = false; const grup = new THREE.Group(); grup.name = 'tendurek_arazi'; grup.add(ag);
  DAG_U.tDagY.value = tY; sec(TENDUREK.x, 3700, TENDUREK.z); birim(TENDUREK.x, TENDUREK.z); DAG_U.uDagGir.value = 0;
  if (typeof document !== 'undefined') { // fotoğraflar ve gölgelendirici hazır olsun (kaba dağ o ana dek görünür kalır); gecikirse beklemeden sürer
    const c = T.ctx, sure = (ms) => new Promise((r) => setTimeout(r, ms));
    await Promise.race([Promise.all([fotoIstek, c?.renderer?.compileAsync && c.kamera ? c.renderer.compileAsync(grup, c.kamera, T.sahne) : null]).catch(() => {}), sure(3000)]);
  }
  if (T.uzakAg) T.uzakAg.visible = false;
  return { grup, ag, karolar: K, sec,
    guncelle(dt, d) {
      gir ??= d.uzak > 6000 ? 0 : 1; gir = Math.min(1, gir + dt / 4); DAG_U.uDagGir.value = gir * (1 - smo(TENDUREK.birak - 2000, TENDUREK.birak - 200, d.uzak)); // uzaktan yaklaşınca yavaşça belirir, silinmeden önce geri söner
      sec(d.kx, d.ky, d.kz); birim(d.kx, d.kz);
    },
    birak() { if (birakti) return; birakti = true; grup.removeFromParent(); ag.dispose(); malz.dispose(); tY.dispose(); if (DAG_U.tDagY.value === tY) DAG_U.tDagY.value = null; if (T.uzakAg) T.uzakAg.visible = true; } };
}
