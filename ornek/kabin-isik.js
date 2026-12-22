// Kabin ışığı: iç mekânda her noktanın camlardan ne kadar gök gördüğü (yönlü ortam kapanması).
// Gök ışığı ve gök yansıması gövdenin altına da eşit vurunca iç mekân plastik ve mavimsi duruyordu. Burada kabin küçük hücrelere
// (voksel) bölünür; gövde, tavan, torpido, koltuk hücreleri doldurulur; aralardaki noktalardan çepeçevre ışın yürütülür, camdan
// çıkabilen ışınlar sayılır. Sonuç üç boyutlu küçük bir dokuda saklanır (a: ortalama görüş, rgb: hangi yönden geldiği) ve iç
// malzeme gölgelendiricisi ortam ışığını bununla çarpar: ön cama yakın torpido aydınlık, ayak boşluğu ve koltuk altı karanlık.
// Hesap bir kez, araç ilk çizildikten sonra parça parça yapılır (oyun takılmaz); bitene kadar nötr değer kullanılır.
import * as THREE from './lib/three.module.js';

export function kabinIsikUniform() {
  const d = new Uint8Array([128, 128, 128, 118]);
  const t = new THREE.Data3DTexture(d, 1, 1, 1); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.needsUpdate = true;
  return { uKIsik: { value: t }, uKMin: { value: new THREE.Vector3(-1, 0, -2) }, uKBoy: { value: new THREE.Vector3(2, 2, 4) }, uKGuc: { value: 1 }, uKNotr: { value: 1 }, uKPoz: { value: 1 } };
}

// kutu: { x0, x1, y0, y1, z0, z1 } (araç yerel, m); engeller: köşe dizileri (üçgen üçgen; cam verilmez)
export function kabinIsikHesapla(u, { kutu, engeller, mobil = false, bitti = null }) {
  const h = mobil ? 0.062 : 0.042, nx = Math.ceil((kutu.x1 - kutu.x0) / h), ny = Math.ceil((kutu.y1 - kutu.y0) / h), nz = Math.ceil((kutu.z1 - kutu.z0) / h);
  const dolu = new Uint8Array(nx * ny * nz), K = mobil ? 1.9 : 1.75, gx = Math.max(2, Math.round(nx / K)), gy = Math.max(2, Math.round(ny / K)), gz = Math.max(2, Math.round(nz / K));
  const RN = mobil ? 26 : 56, R = []; // eşit dağılmış yönler (altın açı)
  for (let i = 0; i < RN; i++) { const y = 1 - (2 * i + 1) / RN, r = Math.sqrt(1 - y * y), f = i * 2.399963; R.push([Math.cos(f) * r, y, Math.sin(f) * r]); }
  const cikti = new Uint8Array(gx * gy * gz * 4), gecer = new Uint8Array(gx * gy * gz);
  const doldur = (P) => {
    for (let i = 0; i < P.length; i += 9) {
      const ax = (P[i] - kutu.x0) / h, ay = (P[i + 1] - kutu.y0) / h, az = (P[i + 2] - kutu.z0) / h, bx = (P[i + 3] - kutu.x0) / h, by = (P[i + 4] - kutu.y0) / h, bz = (P[i + 5] - kutu.z0) / h, cx = (P[i + 6] - kutu.x0) / h, cy = (P[i + 7] - kutu.y0) / h, cz = (P[i + 8] - kutu.z0) / h;
      if (Math.max(ax, bx, cx) < 0 || Math.min(ax, bx, cx) > nx || Math.max(ay, by, cy) < 0 || Math.min(ay, by, cy) > ny || Math.max(az, bz, cz) < 0 || Math.min(az, bz, cz) > nz) continue;
      const L = Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - ax, cy - ay, cz - az), Math.hypot(cx - bx, cy - by, cz - bz)), n = Math.min(400, Math.max(1, Math.ceil(L * 1.3)));
      for (let q = 0; q <= n; q++) for (let w = 0; w <= n - q; w++) { const s = q / n, t = w / n, x = (ax + (bx - ax) * s + (cx - ax) * t) | 0, y = (ay + (by - ay) * s + (cy - ay) * t) | 0, z = (az + (bz - az) * s + (cz - az) * t) | 0; if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) dolu[(z * ny + y) * nx + x] = 1; }
    }
  };
  let asama = 0, k = 0;
  const parca = () => {
    const t0 = performance.now(), sure = mobil ? 5 : 9;
    while (performance.now() - t0 < sure) {
      if (asama === 0) { if (k < engeller.length) { doldur(engeller[k++]); continue; } asama = 1; k = 0; }
      if (asama === 1) {
        if (k >= gz) { asama = 2; break; }
        const pz = (k + 0.5) / gz * nz;
        for (let b = 0; b < gy; b++) for (let a = 0; a < gx; a++) {
          const px = (a + 0.5) / gx * nx, py = (b + 0.5) / gy * ny, i = (k * gy + b) * gx + a;
          if (dolu[((pz | 0) * ny + (py | 0)) * nx + (px | 0)]) continue;
          let v0 = 0, vx = 0, vy = 0, vz = 0;
          for (const [dx, dy, dz] of R) {
            let x = px, y = py, z = pz, acik = 1;
            for (;;) { x += dx; y += dy; z += dz; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) break; if (dolu[((z | 0) * ny + (y | 0)) * nx + (x | 0)]) { acik = 0; break; } }
            if (acik) { v0++; vx += dx; vy += dy; vz += dz; }
          }
          gecer[i] = 1; const o = i * 4, e = (v) => Math.max(0, Math.min(255, Math.round((v * 3 / RN / 1.5 * 0.5 + 0.5) * 255)));
          cikti[o] = e(vx); cikti[o + 1] = e(vy); cikti[o + 2] = e(vz); cikti[o + 3] = Math.round((v0 / RN) * 255);
        }
        k++;
      }
    }
    if (asama < 2) { setTimeout(parca, 0); return; }
    // dolu hücreler: komşulardan yayılır (yüzeye yakın örneklemede karanlık sızmasın)
    for (let tur = 0; tur < 4; tur++) {
      const eski = gecer.slice();
      for (let c = 0; c < gz; c++) for (let b = 0; b < gy; b++) for (let a = 0; a < gx; a++) {
        const i = (c * gy + b) * gx + a; if (eski[i]) continue; let n = 0; const s = [0, 0, 0, 0];
        for (const [da, db, dc] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = a + da, y = b + db, z = c + dc; if (x < 0 || y < 0 || z < 0 || x >= gx || y >= gy || z >= gz) continue; const j = (z * gy + y) * gx + x; if (!eski[j]) continue; n++; for (let q = 0; q < 4; q++) s[q] += cikti[j * 4 + q]; }
        if (n) { gecer[i] = 1; for (let q = 0; q < 4; q++) cikti[i * 4 + q] = s[q] / n; }
      }
    }
    const t = new THREE.Data3DTexture(cikti, gx, gy, gz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    u.uKIsik.value.dispose?.(); u.uKIsik.value = t; u.uKMin.value.set(kutu.x0, kutu.y0, kutu.z0); u.uKBoy.value.set(kutu.x1 - kutu.x0, kutu.y1 - kutu.y0, kutu.z1 - kutu.z0);
    bitti?.({ gx, gy, gz });
  };
  setTimeout(parca, 0);
}

// Oyunun ton eğrisi (Neutral) en küçük kanalı siyaha çeker: koyu iç mekân ezilir ve lacivert/yeşil görünür. Eğrinin bu bölümü
// tam tersi alınarak önceden geri eklenir; ekranda malzemenin kendi koyu tonu kalır (uKNotr: 0 = başka ton eğrisi). Ton ister
// malzemede ister son işlem zincirinde uygulansın aynıdır: TONE_MAPPING tanımına bakılmaz (oyunda zincir uygular; bakılınca kabin karanlıktı)
export const KABIN_TON = `
{ float e = max(uKPoz, 0.001); vec3 c = max(gl_FragColor.rgb * e, vec3(0.0)); float x = min(c.r, min(c.g, c.b)); float y = x < 0.04 ? 0.4 * sqrt(x) : x + 0.04; gl_FragColor.rgb = (c + (y - x) * uKNotr * 0.9) / e; }
#include <tonemapping_fragment>`;
// Gölgelendirici parçası: vKabP / vKabN araç yerel konum ve normal; ışık toplanınca (lights_fragment_end'den önce) çarpılır
export const KABIN_ISIK_TANIM = `
uniform highp sampler3D uKIsik; uniform vec3 uKMin, uKBoy; uniform float uKGuc, uKNotr, uKPoz;
varying vec3 vKabP; varying vec3 vKabN;
vec4 kabinOku(vec3 p) { vec4 t = texture(uKIsik, clamp((p - uKMin) / uKBoy, 0.004, 0.996)); return vec4((t.rgb * 2.0 - 1.0) * 1.5, t.a); }`;
export const KABIN_ISIK_CARP = `
{
  vec3 kN = normalize(vKabN); vec4 kV = kabinOku(vKabP + kN * 0.05);
  float kD = clamp(kV.a + 0.667 * dot(kV.rgb, kN), 0.0, 1.0);
  vec3 kG = normalize((uKabinTers * vec4(inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix), 0.0)).xyz);
  float kS = clamp(kV.a + dot(kV.rgb, kG) * mix(1.25, 0.7, material.roughness), 0.0, 1.0); kS = mix(kS * kS * (3.0 - 2.0 * kS), kD, material.roughness * 0.6);
  float kDif = mix(1.0, 0.055 + 0.945 * kD, uKGuc), kSpe = mix(1.0, 0.02 + 0.98 * kS, uKGuc) * mix(0.55, 1.0, material.metalness);
  // içeri giren gök ışığı döşemeden seke seke renksizleşir: camdan ne kadar az gök görünüyorsa o kadar nötr ve ılık
  vec3 kTon = vec3(1.05, 1.0, 0.93); const vec3 kPar = vec3(0.2126, 0.7152, 0.0722); float kSaf = uKGuc * mix(0.92, 0.55, kD);
  // camın geçirgenliği: doğrudan güneş içeride zayıflar
  reflectedLight.directDiffuse *= mix(1.0, 0.62, uKGuc); reflectedLight.directSpecular *= mix(1.0, 0.45, uKGuc);
  #if defined( RE_IndirectDiffuse )
    irradiance = mix(irradiance, dot(irradiance, kPar) * kTon, kSaf) * kDif;
    #if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
      iblIrradiance = mix(iblIrradiance, dot(iblIrradiance, kPar) * kTon, kSaf) * kDif;
    #endif
  #endif
  #if defined( RE_IndirectSpecular )
    radiance = mix(radiance, dot(radiance, kPar) * kTon, kSaf) * kSpe;
  #endif
}
#include <lights_fragment_end>`;
