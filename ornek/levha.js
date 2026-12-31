// Dükkân levhaları için doku atlası (yalnız tarayıcı): genel esnaf adları × 2 görünüş = 36 ayrı tabela (çizim: levha-cizim.js).
// Atlasın sol şeridi beyaz: binaların geri kalanı oradan örnekler (köşe rengi × beyaz = kendi rengi), yani levhalar
// bina malzemesiyle aynı çizim çağrısında çizilir. Hücre konumları bina.js'teki levhaUV ile aynı (tuval büyüklüğü serbest).
import * as THREE from './lib/three.module.js';
import { LEVHALAR, LEVHA_DUZEN, LEVHA_ATLAS } from './bina.js';
import { levhaCiz } from './levha-cizim.js';

// ad: [alt satır, [zemin, yazı, biçim], [zemin, yazı, biçim]]
export const GORUNUS = {
  BAKKAL: ['EKMEK · SÜT · GAZETE', ['#b3261e', '#ffffff', 'isikli'], ['#2f5d3a', '#f3e6bf', 'teneke']],
  KASAP: ['DANA · KUZU · KIYMA', ['#a01d24', '#ffffff', 'harf'], ['#f1ede4', '#a01d24', 'serit']],
  FIRIN: ['EKMEK · PİDE · SİMİT', ['#7a4422', '#ffe3ad', 'ahsap'], ['#f0c53a', '#6b2d12', 'isikli']],
  BERBER: ['SAÇ · SAKAL', ['#1f3f78', '#ffffff', 'teneke'], ['#22252b', '#e4e7ea', 'harf']],
  'KUAFÖR': ['GELİN BAŞI · FÖN', ['#6d2a63', '#ffffff', 'isikli'], ['#efe3ea', '#8a2f72', 'serit']],
  ECZANE: ['', ['#f6f7f5', '#c8202b', 'isikli'], ['#f6f7f5', '#c8202b', 'isikli']],
  KUYUMCU: ['ALTIN · GÜMÜŞ', ['#17171a', '#e0b64e', 'harf'], ['#5a1420', '#f0cf7c', 'harf']],
  'TERZİ': ['TADİLAT · DİKİM', ['#cfc6b2', '#3b3029', 'teneke'], ['#2b4a66', '#f2ead6', 'serit']],
  'KIRTASİYE': ['DEFTER · FOTOKOPİ', ['#2a62b5', '#ffe14a', 'isikli'], ['#f4f1e8', '#2257a6', 'serit']],
  LOKANTA: ['ÇORBA · KEBAP · PİDE', ['#1c1b1a', '#ecc260', 'harf'], ['#b5371f', '#fff3d6', 'isikli']],
  'ÇAY EVİ': ['ÇAY · OKEY', ['#54361f', '#f2dfb6', 'ahsap'], ['#1e5a4a', '#f4ecd4', 'teneke']],
  MANAV: ['TAZE MEYVE · SEBZE', ['#3a8a34', '#ffffff', 'isikli'], ['#f3c831', '#25602a', 'serit']],
  'ZÜCCACİYE': ['ÇEYİZ · MUTFAK', ['#f1f0ec', '#1e6f63', 'serit'], ['#1f7a72', '#ffffff', 'isikli']],
  'TUHAFİYE': ['İPLİK · DÜĞME', ['#efe6d6', '#7a2d52', 'teneke'], ['#7b2a4f', '#fbeadf', 'isikli']],
  NALBUR: ['HIRDAVAT · BOYA', ['#ef8a1d', '#1c1c1e', 'isikli'], ['#2b3a48', '#ffb03a', 'harf']],
  EMLAK: ['ARSA · KONUT', ['#f3c51d', '#1c1c1e', 'isikli'], ['#16365c', '#ffffff', 'harf']],
  'OPTİK': ['GÖZLÜK · LENS', ['#0f6f86', '#ffffff', 'isikli'], ['#f2f5f6', '#0e6a80', 'serit']],
  PASTANE: ['TATLI · DONDURMA', ['#d25a22', '#fff6e6', 'isikli'], ['#f7e3e1', '#a83252', 'serit']],
};

export function levhaAtlasi(renderer) {
  if (typeof document === 'undefined') return null;
  const { boyut, hucreG, hucreY, sutunX } = LEVHA_ATLAS, k2 = globalThis.innerWidth && Math.min(innerWidth, innerHeight) < 700 ? 1 : 2; // telefonda yarı çözünürlük
  const c = document.createElement('canvas'); c.width = c.height = boyut * k2;
  const x = c.getContext('2d'); x.scale(k2, k2);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, boyut, boyut);
  LEVHALAR.forEach((ad, i) => LEVHA_DUZEN.forEach((duzen, d) => {
    const k = i * LEVHA_DUZEN.length + d, G = GORUNUS[ad], [zemin, renk, bicim] = G?.[1 + d] ?? [...duzen, 'isikli'];
    levhaCiz(x, sutunX[k % 2], Math.floor(k / 2) * hucreY, hucreG, hucreY, { yazi: ad, alt: G?.[0] ?? '', zemin, renk, bicim, tohum: k + 3 });
  }));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer?.capabilities?.getMaxAnisotropy?.() ?? 4;
  return t;
}
