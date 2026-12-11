// Dükkân levhaları için doku atlası (yalnız tarayıcı): genel esnaf adları × 2 renk düzeni = 36 hücre.
// Atlasın sol şeridi beyaz: binaların geri kalanı oradan örnekler (köşe rengi × beyaz = kendi rengi), yani levhalar
// bina malzemesiyle aynı çizim çağrısında çizilir. Hücre konumları bina.js'teki levhaUV ile aynı.
import * as THREE from './lib/three.module.js';
import { LEVHALAR, LEVHA_DUZEN, LEVHA_ATLAS } from './bina.js';

export function levhaAtlasi(renderer) {
  if (typeof document === 'undefined') return null;
  const { boyut, serit, hucreG, hucreY, sutunX } = LEVHA_ATLAS;
  const c = document.createElement('canvas'); c.width = c.height = boyut;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, boyut, boyut);
  LEVHALAR.forEach((ad, i) => LEVHA_DUZEN.forEach(([zemin, yazi], d) => {
    const k = i * LEVHA_DUZEN.length + d, sutun = k % 2, sira = Math.floor(k / 2), px = sutunX[sutun], py = sira * hucreY;
    x.fillStyle = zemin; x.fillRect(px, py, hucreG, hucreY);
    x.fillStyle = yazi; x.fillRect(px + 4, py + 4, hucreG - 8, 2); x.fillRect(px + 4, py + hucreY - 6, hucreG - 8, 2); // ince çerçeve
    let font = 40; x.font = `700 ${font}px system-ui, sans-serif`;
    while (x.measureText(ad).width > hucreG - 30 && font > 18) { font -= 2; x.font = `700 ${font}px system-ui, sans-serif`; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ad, px + hucreG / 2, py + hucreY / 2 + 1);
  }));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer?.capabilities?.getMaxAnisotropy?.() ?? 4;
  return t;
}
