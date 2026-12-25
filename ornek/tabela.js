// Ortak tabela çizici: CanvasTexture ile bina tabelaları (metin+renk+boyut önbellekli).
// Hem oyun (ornek.js) hem düzenleyici (duzenle.js) bu modülü kullanır.
import * as THREE from './lib/three.module.js';
import { levhaCiz, simgeBul } from './levha-cizim.js';

const DOKU_ONBELLEK = new Map();

function hexRenk(deger, yedek) {
  try {
    if (typeof deger === 'string' && /^#[0-9a-f]{6}$/i.test(deger)) return deger.toLowerCase();
    return '#' + new THREE.Color(deger ?? yedek).getHexString();
  } catch {
    return yedek;
  }
}

export function tabelaDokusu(tab, maxAniso = 4) {
  const enM = Math.max(0.4, Number(tab.en) || 2);
  const boyM = Math.max(0.25, Number(tab.boy) || 0.5);
  const w = Math.min(1024, Math.max(128, Math.round((enM * 96) / 16) * 16));
  const h = Math.min(512, Math.max(64, Math.round((boyM * 96) / 16) * 16));
  const yazi = String(tab.yazi ?? '').trim();
  const renk = hexRenk(tab.renk, '#9b2d20');
  const yaziRenk = hexRenk(tab.yaziRenk, '#ffffff');
  const anahtar = `${yazi}\0${renk}\0${yaziRenk}\0${w}x${h}`;

  let tex = DOKU_ONBELLEK.get(anahtar);
  if (tex) {
    if (maxAniso > tex.anisotropy) tex.anisotropy = maxAniso;
    return tex;
  }

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  // tek harfli trafik levhası (P) sade kalır; ötekiler çerçeveli kutu ya da kabartma harf (yazıya göre hep aynı)
  let tohum = 7;
  for (const k of yazi) tohum = (tohum * 31 + k.codePointAt(0)) % 9973;
  levhaCiz(x, 0, 0, w, h, { yazi, zemin: renk, renk: yaziRenk, bicim: yazi.length < 3 ? 'isikli' : tohum % 3 === 0 ? 'harf' : 'isikli', simge: w / h > 3 ? simgeBul(yazi) : null, tohum, kir: 0.6, yaziTipi: 'duz' });

  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  DOKU_ONBELLEK.set(anahtar, tex);
  return tex;
}

// Tek tabela düzlemi: (x,y,z) ön yüz merkezi, (nx,nz) dışa bakan yön, en/boy metre.
export function tabelaMesh(tab, maxAniso = 4) {
  const en = Number(tab?.en), boy = Number(tab?.boy);
  if (!(en > 0 && boy > 0)) return null;
  const L = Math.hypot(tab.nx ?? 0, tab.nz ?? 1) || 1;
  const nx = (tab.nx ?? 0) / L, nz = (tab.nz ?? 1) / L;
  const tex = tabelaDokusu(tab, maxAniso);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  // Çizgi film / minyatür üsluplarında tabelaya kontur çizilmesin
  mat.userData.outlineParameters = { visible: false };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), mat);
  mesh.position.set(tab.x + nx * 0.015, tab.y, tab.z + nz * 0.015);
  mesh.rotation.y = Math.atan2(nx, nz);
  return mesh;
}

export function tabelaGrupKur(tabelalar, maxAniso = 4) {
  const grup = new THREE.Group();
  grup.name = 'tabelalar';
  if (!Array.isArray(tabelalar)) return grup;
  for (const tab of tabelalar) {
    const m = tabelaMesh(tab, maxAniso);
    if (m) grup.add(m);
  }
  return grup;
}

// Doku önbellekte paylaşıldığı için burada yalnız geometri ve malzeme bırakılır.
export function tabelaGrupSil(grup) {
  if (!grup) return;
  grup.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry?.dispose();
    o.material?.dispose();
  });
}
