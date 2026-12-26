// Gün saati: güneşin yeri (Doğubayazıt ~39,5° K), gök, ışık rengi/gücü, pus, gece ay ışığı ve sokak lambaları.
// Kullanım: const z = zamanKur(o, { saat: 15 }); her karede z.guncelle(dt) (oyun dakikası hızı: z.hiz).
// o: üslup ortam nesnesi (gokKur çağrılmış olmalı: o.gokMesh).
import * as THREE from 'three';
import { PALET } from './sahne.js';
import { ortamDilimKur } from './ortam-dilim.js';

const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SICAK = new THREE.Color('#ffb26b'), BEYAZ = new THREE.Color('#fff0d8'), AY = new THREE.Color('#9fb6e8');
const SIS_GUN = new THREE.Color('#cdd8e0'), SIS_AKSAM = new THREE.Color('#d9b48f'), SIS_GECE = new THREE.Color('#1a2233');

// saat → güneş yüksekliği ve pusula azimutu (yaz ortası, sade model: 05:30 doğuş, 19:30 batış)
export function gunesKonumu(saat) {
  const g = (saat - 5.5) / 14; // 0 doğuş, 1 batış
  const yukseklik = Math.sin(Math.PI * g) * 72 - (g < 0 || g > 1 ? 12 : 0);
  const azimut = 60 + 240 * Math.min(1, Math.max(0, g)); // doğu-kuzeydoğu → güney → batı-kuzeybatı
  return { yukseklik, azimut };
}

export function zamanKur(o, { saat = 15, hiz = 1 } = {}) {
  const { THREE: T = THREE, renderer, sahne, gunes, hemi } = o;
  const u = o.gokMesh?.material.uniforms, c = new T.Color();
  const pmrem = new T.PMREMGenerator(renderer), ortamSahnesi = new T.Scene();
  let sonOrtamYuk = null, envHedef = null, ortamGirdi = '';
  const dilim = ortamDilimKur(T, pmrem); // akan zamanda ortam ışığı karelere bölünerek yenilenir
  const ilk = { pozlama: renderer.toneMappingExposure, gunes: gunes.intensity, ortam: sahne.environmentIntensity ?? 1 };
  const lambalar = []; // sokak lambası başları (gece yanar)
  // yalnız lamba başları (direk gövdesi değil); paylaşılan malzemeyi bozmamak için kopyası
  o.dunya?.gruplar?.sokak?.traverse((n) => { if (/lamba/i.test(n.name) && n.material) { n.material = Array.isArray(n.material) ? n.material.map((m) => m.clone()) : n.material.clone(); lambalar.push(n); } });
  // gece pencere ışıkları: bina malzemesinde, cam rengindeki yüzeylerin yaklaşık yarısı sıcak ışıkla yanar
  const geceU = { value: 0 }, binaM = o.dunya?.bina?.malzeme, cam = PALET.pencereCam;
  if (binaM && cam) {
    const once = binaM.onBeforeCompile, anahtar = binaM.customProgramCacheKey?.bind(binaM);
    binaM.onBeforeCompile = (sh, r) => {
      once?.call(binaM, sh, r);
      sh.uniforms.uGece = geceU; sh.uniforms.uCam = { value: new T.Vector3(cam.r, cam.g, cam.b) };
      const dk = sh.fragmentShader.includes('varying vec3 vDk;'), yer = dk ? 'vDk' : 'vZk'; // dünya konumunu dokuEkle (stiller/ortak.js) zaten taşıyorsa ikinci kez taşınmaz
      if (!dk) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vZk;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvZk = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + (dk ? '' : 'varying vec3 vZk;\n') + 'uniform float uGece;\nuniform vec3 uCam;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef USE_COLOR
        if (uGece > 0.0) { // gündüz çarpan 0: nokta başına ~60 işlem boşa gitmesin
          // yalnız dik yüzey yanar: koyu çatı cam rengine yakın olunca damalı ışık veriyordu
          float camMi = (1.0 - smoothstep(0.015, 0.05, distance(vColor.rgb, uCam))) * (1.0 - smoothstep(0.25, 0.4, abs((vec4(normal, 0.0) * viewMatrix).y)));
          vec3 h = floor(vec3(${yer}.x / 1.6, ${yer}.y / 3.0, ${yer}.z / 1.6));
          float rs = fract(sin(dot(h, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          totalEmissiveRadiance += uGece * camMi * step(0.5, rs) * mix(vec3(1.0, 0.72, 0.38), vec3(0.85, 0.9, 1.0), step(0.85, rs)) * 1.4;
        }
        #endif`);
    };
    binaM.customProgramCacheKey = () => (anahtar ? anahtar() : '') + '|gece3';
    binaM.needsUpdate = true;
  }

  const z = {
    saat, hiz, ilk, // ilk: gündüz tabanı (hava.js bunu taban alır; gece açılışta karanlık birikmesin)
    ayarla(s) { z.saat = ((s % 24) + 24) % 24; uygula(true); },
    guncelle(dt) { if (z.hiz) { z.saat = (z.saat + (dt * z.hiz) / 60) % 24; uygula(); } dilim?.adim(); },
  };
  function uygula(hemen = false) {
    const { yukseklik, azimut } = gunesKonumu(z.saat);
    const gun = yumusak(-4, 8, yukseklik), alcak = 1 - yumusak(4, 25, yukseklik); // gündüz oranı, alçak güneş oranı
    const yon = new T.Vector3().setFromSphericalCoords(1, T.MathUtils.degToRad(90 - Math.max(yukseklik, -2)), T.MathUtils.degToRad(180 - azimut));
    if (u) { u.sunPosition.value.copy(yon); u.turbidity.value = 2.4 + 3 * alcak; u.rayleigh.value = 1.3 + 1.2 * alcak; }
    // güneş (gündüz) / ay (gece): ay güneşin karşısında, alçak ve soğuk
    if (gun > 0.02) { o.GUNES.copy(yon); gunes.color.copy(BEYAZ).lerp(SICAK, alcak * 0.85); gunes.intensity = ilk.gunes * (0.15 + 0.85 * gun); }
    else { o.GUNES.set(-yon.x, 0.55, -yon.z).normalize(); gunes.color.copy(AY); gunes.intensity = 0.62; } // ay ışığı: kırda yol ve arazi seçilsin (simsiyah olmasın)
    hemi.color.set('#8fa6d6'); hemi.groundColor.set('#2a2430'); hemi.intensity = 0.42 * (1 - gun);
    renderer.toneMappingExposure = ilk.pozlama * (0.75 + 0.25 * gun) + 0.25 * (1 - gun);
    if (sahne.fog) { c.copy(SIS_GECE).lerp(SIS_AKSAM, gun).lerp(SIS_GUN, gun * (1 - alcak)); sahne.fog.color.copy(c); }
    // gökten ortam ışığı: güneş 3°'den fazla değişince yeniden üret (pahalı)
    if (u && (sonOrtamYuk === null || Math.abs(yukseklik - sonOrtamYuk) > 3)) {
      sonOrtamYuk = yukseklik;
      // girdi aynıysa (gece güneş ufkun altında sabit, kapalı havada gök çizilmiyor) sonuç da aynıdır: üretilmez
      const girdi = o.gokMesh.visible ? `${yon.x} ${yon.y} ${yon.z} ${u.turbidity.value} ${u.rayleigh.value}` : 'gök yok';
      if (hemen || !envHedef || girdi !== ortamGirdi) {
        ortamGirdi = girdi;
        const eski = o.gokMesh.parent; ortamSahnesi.add(o.gokMesh);
        if (dilim && envHedef && !hemen) dilim.basla(ortamSahnesi, envHedef);
        else { dilim?.iptal(); envHedef?.dispose(); envHedef = pmrem.fromScene(ortamSahnesi); sahne.environment = envHedef.texture; }
        eski?.add(o.gokMesh);
      }
    }
    sahne.environmentIntensity = ilk.ortam * (0.2 + 0.8 * gun);
    // sokak lambaları: akşamdan sabaha yanar
    const gece = 1 - yumusak(-2, 6, yukseklik);
    for (const n of lambalar) {
      const ms = Array.isArray(n.material) ? n.material : [n.material];
      for (const m of ms) if (m.emissive) { m.emissive.set('#ffd9a0'); m.emissiveIntensity = 2.5 * gece; }
    }
    geceU.value = gece;
    z.gece = gece; z.yukseklik = yukseklik;
  }
  uygula();
  return z;
}
