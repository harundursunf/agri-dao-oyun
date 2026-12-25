// İş makinelerinde sürücü: oyuncunun kendi karakteri (glb-surucu.js) koltukta oturur. Direksiyonlu makinede elleri simidi
// tutar, kollu makinede (kepçe, dozer) iki kumanda kolunu. Makine kullanılmıyorsa kabin boştur.
//   makineSurucu({ kok, goz: [x, y, z], taban, merkez: [x, y, z], egim, R, kollu, operator }) → { guncelle(don), icGorunum(acik), birak() }
//   merkez: simidin ortası ya da iki kumanda kolunun kavrama yerlerinin ortası (kok yerelinde); R: simit yarıçapı / kolların yarı aralığı (m).
import * as THREE from './lib/three.module.js';
import { glbSurucuKur } from './glb-surucu.js';
import { AYAR } from './sahne.js';

export function makineSurucu({ kok, goz, taban, merkez, egim = 0, R, kollu = false, operator, simitKemik = null }) {
  // çerçeve: +X sürücünün sağı, +Y yukarı, +Z sürücüye doğru
  const cerceve = new THREE.Group(), el = new THREE.Object3D(); cerceve.position.set(...merkez); cerceve.rotation.set(egim, Math.PI, 0); cerceve.add(el); kok.add(cerceve);
  // kollu makinede R küçük verilir: dizler kolların arasında durur, simit gibi alttan sınırlanmaz; gerçek aralık yaricap'tan okunur
  const simit = { rotation: { z: 0 }, userData: { yaricap: () => R } };
  operator.visible = false; // çizim sürücü yalnız karakter yüklenene kadar ya da "çizim" seçiliyse görünür
  const s = glbSurucuKur({ grup: kok, goz, yTaban: taban, elKok: el, R: kollu ? 0.1 : R, simit, cizimKafa: operator, mobil: !!AYAR.mobil });
  let aci = 0;
  return {
    // don: −1 (sağ) … 1 (sol) direksiyon isteği; elleri ve simidi birlikte döndürür
    guncelle(don = 0, dt = 0.016) {
      if (!kollu) { aci += (don * 1.5 - aci) * Math.min(1, dt * 3.2); simit.rotation.z = aci; if (simitKemik) simitKemik.rotation.z = aci; }
      s.guncelle();
    },
    icGorunum(acik) { s.icGorunum(acik); },
    birak() { s.icGorunum(false); operator.visible = false; }, // inince kabin boş kalır (karakter birkaç kare sonra kendiliğinden gizlenir)
  };
}
