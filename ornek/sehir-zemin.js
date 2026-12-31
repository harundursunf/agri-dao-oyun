// Kasaba içinin zemini: çizilmiş yapı adalarında (veri/mahalle/*.json) evlerin arası çayır değil kuru toprak, çakıllı otopark, bahçe.
// mahalle.js adaların halkalarını sehir.sehirZemin'e toplar; burada küçük bir haritaya (2 m, telefonda 4 m) boyanır, arazi
// gölgelendiricisi (stiller/ortak.js) onu okur. Kanallar: r yamaç otu, g otopark/beton, b bahçe, a kasaba içi. Ada çizilmemiş yer eskisi gibi.
// Yakında zeminin ayrıntısı fotoğraftan (toprak_yol: sıkışmış toprak, çakıl, taş; CC0 Ground081): iki ölçekte, biri döndürülmüş; yalnız aydınlığı alınır,
// renk buradaki paletten. Kaplı yolların iki yanında yola yaklaştıkça çakıl ve toz (yolKenariBoya).
import { ilceZeminBoya, YENI } from './ilce.js';
import { doku } from './varlik.js';
import { DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, LinearMipmapLinearFilter, Vector4 } from './lib/three.module.js';
const bos = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat); bos.needsUpdate = true;
export const SEHIR_U = { tSehirZ: { value: bos }, uSehirK: { value: new Vector4(0, 0, 1, 1) }, tSehirF: { value: bos }, uSehirF: { value: 0 } };
export const SEHIR_GLSL = 'uniform sampler2D tSehirZ; uniform vec4 uSehirK; uniform sampler2D tSehirF; uniform float uSehirF;\n';
// diffuseColor'ı boyar; sehirM: 1 → yakındaki çayır fotoğrafı burada çizilmez
export const SEHIR_BOYA = `
        vec4 sZ = texture2D(tSehirZ, (vDk.xz - uSehirK.xy) / uSehirK.zw); float sehirM = sZ.a * smoothstep(0.72, 0.9, vDkN.y);
        if (sehirM > 0.002) {
          float sA = dkF(vDk.xz / 19.0 + 8.3), sB = dkF(vDk.xz / 4.3 + 2.9);
          vec3 sF1 = texture2D(tSehirF, vDk.xz * ${YENI ? '0.79' : '0.37'}).rgb, sF2 = texture2D(tSehirF, vec2(vDk.z, -vDk.x) * ${YENI ? '0.41' : '0.151'} + 0.31).rgb; // taşlar 2–12 cm; ikinci ölçek döndürülmüş (yineleme görünmesin)
          float sF = mix(1.0, dot(mix(sF1, sF2, 0.25 + 0.5 * smoothstep(0.4, 0.6, sB)), vec3(0.3, 0.59, 0.11)) / 0.235, uSehirF);
          vec3 sR = mix(vec3(0.262, 0.214, 0.155), vec3(0.372, 0.316, 0.238), smoothstep(0.3, 0.68, sA * 0.6 + sB * 0.4));
          sR = mix(sR, vec3(0.250, 0.226, 0.118), smoothstep(0.56, 0.72, sB) * 0.45); // yer yer kuru ot
          ${YENI ? `sR *= vec3(1.02, 0.9, 0.84); // toprağın kızıllığı: yer-renk.js KIZIL ile aynı
          // Doğubayazıt: paylar uydudan ölçülü (veri/zemin.bin). Pay kadar yer öbek öbek otla kaplanır, düz karışım değil: otun arasında toprak görünür
          float sN = clamp((sB - 0.26) * 2.1, 0.0, 1.0), sM = clamp((sA * 0.45 + (1.0 - sB) * 0.55 - 0.3) * 2.4, 0.0, 1.0);
          sR = mix(sR, mix(vec3(0.150, 0.115, 0.066), vec3(0.272, 0.206, 0.128), sB), 0.9 * smoothstep(sM * 0.78 + 0.03, sM * 0.78 + 0.27, sZ.r)); // kuru ot
          float sK = smoothstep(0.2, 0.5, min(sZ.r, sZ.g)); // yol kenarı bandı (r ile g birlikte, yolKenariBoya): toprağa karışmış ince çakıl; yalnız g: çakıllı, betonlu alan
          sR = mix(sR, mix(mix(vec3(0.262, 0.226, 0.166), vec3(0.346, 0.300, 0.221), sA), mix(vec3(0.206, 0.182, 0.141), vec3(0.272, 0.240, 0.187), sA), sK) * (0.9 + 0.2 * sB), sZ.g); sF = mix(sF, 1.0, mix(0.5, 0.35, sK) * sZ.g);
          sR = mix(sR, mix(vec3(0.088, 0.112, 0.040), vec3(0.196, 0.202, 0.082), smoothstep(0.34, 0.66, sA * 0.4 + sB * 0.6)), 0.92 * smoothstep(sN * 0.78 + 0.03, sN * 0.78 + 0.27, sZ.b));
          sR = mix(sR, mix(vec3(0.232, 0.136, 0.092), vec3(0.330, 0.212, 0.148), smoothstep(0.3, 0.7, sA * 0.55 + sB * 0.45)), 0.9 * smoothstep(0.5, 0.95, min(sZ.r, sZ.b))); // hafriyat: kazılmış kızıl toprak (r ile b birlikte)` : `sR = mix(sR, mix(vec3(0.235, 0.222, 0.120), vec3(0.330, 0.285, 0.165), sB), sZ.r); // yamaç: seyrek ot
          sR = mix(sR, mix(vec3(0.255, 0.244, 0.222), vec3(0.372, 0.352, 0.315), sA) * (0.9 + 0.2 * sB), sZ.g);
          sR = mix(sR, mix(vec3(0.150, 0.172, 0.066), vec3(0.262, 0.250, 0.108), smoothstep(0.36, 0.64, sB)), sZ.b);`}
          sR *= mix(1.0, sF, 0.92); // fotoğrafın ortalaması 1: uzakta renk değişmez
          sR = mix(sR, sR * mix(vec3(1.0), sF1 / vec3(0.30, 0.245, 0.122), 0.35), uSehirF); // taşların kendi rengi (kızıl, gri, sarı) biraz
          dkYuk += (sF - 1.0) * 0.012 * sehirM; dkTumsekK = max(dkTumsekK, 0.9 * sehirM * uSehirF * (1.0 - smoothstep(0.02, 0.12, length(fwidth(vDk.xz)))));
          diffuseColor.rgb = mix(diffuseColor.rgb, sR, sehirM * 0.94);
        }`;
const TUR = { toprak: [0, 0, 0], yamac: [255, 0, 0], otopark: [0, 255, 0], bahce: [0, 0, 255], hafriyat: YENI ? [255, 0, 255] : [0, 0, 0] };

// kaplı yolun iki yanı: yol kenarında tam çakıl (g), dışa doğru PAY metrede toprağa döner. Büyük yolda geniş (araç yanaşan tozlu kenar), sokakta dar
const KAFES = Float32Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); }); // 64 × 64'lük hazır gürültü, 7 m'lik kafes
const dalga = (x, z) => { const u = x / 7 + 4096, v = z / 7 + 4096, i = u | 0, j = v | 0, a = u - i, b = v - j, A = (i & 63) * 64, B = ((i + 1) & 63) * 64, c = j & 63, e = (j + 1) & 63; return (KAFES[A + c] * (1 - a) + KAFES[B + c] * a) * (1 - b) + (KAFES[A + e] * (1 - a) + KAFES[B + e] * a) * b; };
const KENAR_PAY = { ana: 9, ara: 4.5, sokak: 2.6, servis: 2 };
function yolKenariBoya(d, nx, nz, x0, z0, H, yollar) {
  for (const y of yollar) {
    const pay = y.kal ? 2.6 : KENAR_PAY[y.s], duz = y.duz && !y.kal; if (!pay || y.k) continue; // kaldırımsız sokakta çakıl eteğin (sokak-etek.js) dışında da sürer; kaldırımı aralıklı yolda (y.kal) dar
    const ic = y.g / 2 + (duz ? 2.2 : 0.6), R = y.g / 2 + (duz ? pay + 3.4 : pay), p = y.p;
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2], az = p[i - 1], ex = p[i] - ax, ez = p[i + 1] - az, L2 = ex * ex + ez * ez || 1, L = Math.sqrt(L2), tx = ex / L, tz = ez / L;
      const k0 = Math.max(1, Math.ceil((Math.min(az, az + ez) - R - z0) / H - 0.5)), k1 = Math.min(nz - 2, Math.floor((Math.max(az, az + ez) + R - z0) / H - 0.5));
      for (let k = k0; k <= k1; k++) {
        const z = z0 + (k + 0.5) * H - az; let a = Math.min(0, ex) - R, b = Math.max(0, ex) + R; // satırda yalnız yol şeridinin kestiği aralık gezilir
        if (Math.abs(tz) > 1e-3) { const u = (z * tx - R) / tz, v = (z * tx + R) / tz; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
        const i0 = Math.max(1, Math.ceil((ax + a - x0) / H - 0.5)), i1 = Math.min(nx - 2, Math.floor((ax + b - x0) / H - 0.5));
        for (let q = i0, o = (k * nx + i0) * 4; q <= i1; q++, o += 4) {
          if (d[o + 1] >= 235) continue; const x = x0 + (q + 0.5) * H - ax, t = Math.max(0, Math.min(1, (x * ex + z * ez) / L2)), dx = x - ex * t, dz = z - ez * t, m2 = dx * dx + dz * dz; if (m2 >= R * R) continue;
          const m = Math.sqrt(m2) + (duz ? 2.6 * dalga(ax + x, az + z) : 0); if (m >= R) continue; // dış sınırı düz çizgi değil: 0–2,6 m içeri dışarı
          const w = m <= ic ? 1 : 1 - (m - ic) / (R - ic), v = Math.round(235 * w * w * (3 - 2 * w)); if (v <= d[o + 1]) continue;
          d[o + 1] = v; if (d[o] < v) d[o] = v; if (d[o + 3] < v) d[o + 3] = v; const kal = 255 - v; if (d[o + 2] > kal) d[o + 2] = kal; // r = g: yol kenarı bandı
        }
      }
    }
  }
}

// alanlar: [{ p: dünya halkası [x, z, …], t: toprak | yamac | otopark | bahce }]; sıra önemli (sonraki öncekinin üstüne)
export function sehirZeminKur(alanlar, { mobil = false, sinif = null, yollar = null } = {}) {
  if (!alanlar?.length) return null;
  if (typeof document !== 'undefined') doku('toprak_yol_renk').then((t) => { if (t) { SEHIR_U.tSehirF.value = t; SEHIR_U.uSehirF.value = 1; } });
  const H = mobil ? 4 : 2; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const { p } of alanlar) for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  x0 -= 2 * H; z0 -= 2 * H; const nx = Math.ceil((x1 - x0) / H) + 2, nz = Math.ceil((z1 - z0) / H) + 2, d = new Uint8Array(nx * nz * 4);
  const boya = (L) => { for (const { p, t } of L) {
    const c = TUR[t] ?? TUR.toprak, n = p.length / 2; let a = Infinity, b = -Infinity; for (let i = 1; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); }
    for (let k = Math.max(1, Math.floor((a - z0) / H)); k <= Math.min(nz - 2, Math.ceil((b - z0) / H)); k++) {
      const z = z0 + (k + 0.5) * H, kes = [];
      for (let i = 0, j = n - 1; i < n; j = i++) { const zi = p[i * 2 + 1], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z)) kes.push(p[i * 2] + ((z - zi) * (p[j * 2] - p[i * 2])) / (zj - zi)); }
      kes.sort((q, r) => q - r);
      for (let q = 0; q + 1 < kes.length; q += 2) for (let i = Math.max(1, Math.ceil((kes[q] - x0) / H - 0.5)); i <= Math.min(nx - 2, Math.floor((kes[q + 1] - x0) / H - 0.5)); i++) { const o = (k * nx + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    }
  } };
  boya(alanlar); ilceZeminBoya(d, nx, nz, x0, z0, H, sinif); if (YENI) boya(alanlar.filter((q) => q.t === 'hafriyat')); // hafriyat uydunun ölçtüğü ottan yeni // öbür ilçelerde türü uydudan (ilce.js)
  if (yollar && YENI) yolKenariBoya(d, nx, nz, x0, z0, H, yollar);
  const T = new DataTexture(d, nx, nz, RGBAFormat, UnsignedByteType); T.magFilter = LinearFilter; T.minFilter = LinearMipmapLinearFilter; T.generateMipmaps = true; T.needsUpdate = true;
  SEHIR_U.tSehirZ.value = T; SEHIR_U.uSehirK.value.set(x0, z0, nx * H, nz * H);
  return { nx, nz, bayt: d.length };
}
