// Kasaba içinin zemini: çizilmiş yapı adalarında (veri/mahalle/*.json) evlerin arası çayır değil kuru toprak, çakıllı otopark, bahçe.
// mahalle.js adaların halkalarını sehir.sehirZemin'e toplar; burada küçük bir haritaya (2 m, telefonda 4 m) boyanır, arazi
// gölgelendiricisi (stiller/ortak.js) onu okur. Kanallar: r yamaç otu, g otopark/beton, b bahçe, a kasaba içi. Ada çizilmemiş yer eskisi gibi.
import { ilceZeminBoya } from './ilce.js';
import { DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, LinearMipmapLinearFilter, Vector4 } from './lib/three.module.js';
const bos = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat); bos.needsUpdate = true;
export const SEHIR_U = { tSehirZ: { value: bos }, uSehirK: { value: new Vector4(0, 0, 1, 1) } };
export const SEHIR_GLSL = 'uniform sampler2D tSehirZ; uniform vec4 uSehirK;\n';
// diffuseColor'ı boyar; sehirM: 1 → yakındaki çayır fotoğrafı burada çizilmez
export const SEHIR_BOYA = `
        vec4 sZ = texture2D(tSehirZ, (vDk.xz - uSehirK.xy) / uSehirK.zw); float sehirM = sZ.a * smoothstep(0.72, 0.9, vDkN.y);
        if (sehirM > 0.002) {
          float sA = dkF(vDk.xz / 19.0 + 8.3), sB = dkF(vDk.xz / 4.3 + 2.9), sPx = length(fwidth(vDk.xz)), sY = 1.0 - smoothstep(0.05, 0.35, sPx);
          // yakında ince pürüz: çayır fotoğrafının yalnız aydınlığı, iki ayrı ölçekte (yineleme görünmesin)
          float sF = dot(texture2D(tCayir, vDk.xz * 0.23).rgb + texture2D(tCayir, vDk.zx * 0.61 + 0.37).rgb, vec3(0.15, 0.295, 0.055)), sC = mix(0.5, clamp(0.5 + (sF - 0.245) * 3.0, 0.0, 1.0) * 0.7 + dkN(vDk.xz * 3.1 + 1.7) * 0.3, sY * uCayir);
          vec3 sR = mix(vec3(0.285, 0.226, 0.152), vec3(0.420, 0.348, 0.246), smoothstep(0.3, 0.68, sA * 0.6 + sB * 0.4));
          sR = mix(sR, vec3(0.262, 0.236, 0.112), smoothstep(0.56, 0.72, sB) * 0.45); // yer yer kuru ot
          sR = mix(sR, mix(vec3(0.235, 0.222, 0.120), vec3(0.330, 0.285, 0.165), sB), sZ.r); // yamaç: seyrek ot
          sR = mix(sR, mix(vec3(0.255, 0.244, 0.222), vec3(0.372, 0.352, 0.315), sA) * (0.9 + 0.2 * sB), sZ.g);
          sR = mix(sR, mix(vec3(0.150, 0.172, 0.066), vec3(0.262, 0.250, 0.108), smoothstep(0.36, 0.64, sB)), sZ.b);
          sR *= 0.70 + 0.60 * sC;
          diffuseColor.rgb = mix(diffuseColor.rgb, sR, sehirM * 0.94);
        }`;
const TUR = { toprak: [0, 0, 0], yamac: [255, 0, 0], otopark: [0, 255, 0], bahce: [0, 0, 255] };

// alanlar: [{ p: dünya halkası [x, z, …], t: toprak | yamac | otopark | bahce }]; sıra önemli (sonraki öncekinin üstüne)
export function sehirZeminKur(alanlar, { mobil = false, sinif = null } = {}) {
  if (!alanlar?.length) return null;
  const H = mobil ? 4 : 2; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const { p } of alanlar) for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  x0 -= 2 * H; z0 -= 2 * H; const nx = Math.ceil((x1 - x0) / H) + 2, nz = Math.ceil((z1 - z0) / H) + 2, d = new Uint8Array(nx * nz * 4);
  for (const { p, t } of alanlar) {
    const c = TUR[t] ?? TUR.toprak, n = p.length / 2; let a = Infinity, b = -Infinity; for (let i = 1; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); }
    for (let k = Math.max(1, Math.floor((a - z0) / H)); k <= Math.min(nz - 2, Math.ceil((b - z0) / H)); k++) {
      const z = z0 + (k + 0.5) * H, kes = [];
      for (let i = 0, j = n - 1; i < n; j = i++) { const zi = p[i * 2 + 1], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z)) kes.push(p[i * 2] + ((z - zi) * (p[j * 2] - p[i * 2])) / (zj - zi)); }
      kes.sort((q, r) => q - r);
      for (let q = 0; q + 1 < kes.length; q += 2) for (let i = Math.max(1, Math.ceil((kes[q] - x0) / H - 0.5)); i <= Math.min(nx - 2, Math.floor((kes[q + 1] - x0) / H - 0.5)); i++) { const o = (k * nx + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    }
  }
  ilceZeminBoya(d, nx, nz, x0, z0, H, sinif); // öbür ilçelerde türü uydudan (ilce.js)
  const T = new DataTexture(d, nx, nz, RGBAFormat, UnsignedByteType); T.magFilter = LinearFilter; T.minFilter = LinearMipmapLinearFilter; T.generateMipmaps = true; T.needsUpdate = true;
  SEHIR_U.tSehirZ.value = T; SEHIR_U.uSehirK.value.set(x0, z0, nx * H, nz * H);
  return { nx, nz, bayt: d.length };
}
