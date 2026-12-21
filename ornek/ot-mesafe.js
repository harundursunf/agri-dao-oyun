import { Vector4 } from './lib/three.module.js';

// Öbekler sabit kalır. Yakın ve uzak katmanların boyu her karede kameraya göre değişir.
export function otMesafe(m, son, bas = 0, cim = false) {
  const aralik = new Vector4(), derle = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m);
  const ayarla = (bitis, giris = 0) => aralik.set(giris * 0.56, giris, bitis * 0.56, bitis);
  ayarla(son, bas);
  m.onBeforeCompile = (s, r) => {
    derle.call(m, s, r);
    s.uniforms.uOtMesafe = { value: aralik };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uOtMesafe;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float otD = distance(cameraPosition.xz, (modelMatrix * instanceMatrix[3]).xz);
        float otK = 1.0 - smoothstep(uOtMesafe.z, uOtMesafe.w, otD);
        if (uOtMesafe.y > 0.0) otK *= smoothstep(uOtMesafe.x, uOtMesafe.y, otD);
        ${cim ? 'transformed *= sqrt(otK);' : 'transformed *= otK;'}`);
  };
  m.customProgramCacheKey = () => anahtar() + '|ot-mesafe2-' + cim;
  return ayarla;
}
