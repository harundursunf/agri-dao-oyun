// İş makinesi boyasını eskit: dikine çizikler, pas/kir lekeleri, alttan yukarı çamur (gölgelendiricide, doku dosyası yok).
// Nesne uzayı konumuna göre (makine kökü yerde, y=0): alttaki 1,4 m çamurlu. Var olan onBeforeCompile korunur.
export function eskit(m, { kir = 0.55 } = {}) {
  if (!m || m.userData.eskitildi || m.transparent) return;
  m.userData.eskitildi = true;
  const once = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    once?.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEsP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEsP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vEsP;
      float esH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float esN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(esH(i), esH(i + vec3(1, 0, 0)), f.x), mix(esH(i + vec3(0, 1, 0)), esH(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(esH(i + vec3(0, 0, 1)), esH(i + vec3(1, 0, 1)), f.x), mix(esH(i + vec3(0, 1, 1)), esH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float cizik = smoothstep(0.86, 0.93, esN(vEsP * vec3(22.0, 2.5, 22.0)));      // dikine sürtünme çizikleri
        float leke = smoothstep(0.64, 0.78, esN(vEsP * 2.7 + 7.3));                     // pas / kir lekeleri
        float camur = smoothstep(1.45, 0.15, vEsP.y) * ${kir.toFixed(2)} * (0.55 + 0.45 * esN(vEsP * 5.0 + 3.1)); // alttan çamur
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.22, 0.14), clamp(camur + leke * 0.32, 0.0, 0.85));
        diffuseColor.rgb *= 1.0 - cizik * 0.32;
      }`);
  };
  m.customProgramCacheKey = () => 'eskit' + kir + (anahtar ? anahtar() : '');
  m.needsUpdate = true;
}
