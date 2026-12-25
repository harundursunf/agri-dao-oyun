// Yaya ile araç çarpışması: oyuncu yürürken araçların içinden geçmez. Her araç kendi ekseninde bir taban dikdörtgeni
// (OBB) ve yükseklik aralığıyla temsil edilir; yaya bu kutulara girerse en kısa yoldan dışarı itilir (duvara sürtünür gibi
// kayar). Hareket eden araç yayaya çarparsa yaya itilir.
//   aracKaynagiEkle(fn): fn(cb) görünür her araç grubu için cb(grup) çağırır (şehir trafiği, kır trafiği, minibüs işi).
//     Grubun kutusu ilk gerektiğinde ağlarının sınır kutularından bir kez ölçülür (iskeletli ağlar, yani GLB sürücü hariç)
//     ve grup.userData'da saklanır; araç modeli değişince yeni grup yeniden ölçülür.
//   aracKutusuOlc(grup): aynı ölçüm (grup kimlik dönüşümündeyken çağrılırsa yerel kutu); birleştirilen sergi araçları için.
//   sabitAracEkle(ebeveyn, { x, z, yon, kutu }): ebeveynin yerel uzayında duran araç (galeri, taksi durağı: ağları birleşik).
//   aracEngelCoz(x, y, z, r, ekGrup) → { x, z, carpti }. ekGrup: kayıtlı olmayan bir araç (oyuncunun park etmiş arabası).
import * as THREE from './lib/three.module.js';

const kaynaklar = new Set();
const sabitler = [];
export function aracKaynagiEkle(fn) { kaynaklar.add(fn); return () => kaynaklar.delete(fn); }
export function sabitAracEkle(ebeveyn, { x = 0, z = 0, yon = 0, kutu }) {
  if (!ebeveyn || !kutu) return () => {};
  const k = { ebeveyn, x, z, yon, kutu };
  sabitler.push(k);
  return () => { const i = sabitler.indexOf(k); if (i >= 0) sabitler.splice(i, 1); };
}

const _ters = new THREE.Matrix4(), _m = new THREE.Matrix4(), _im = new THREE.Matrix4();
const _k = new THREE.Box3(), _kb = new THREE.Box3();

// Grubun yerel uzayında taban kutusu: { cx, cz, hx, hz, ymin, ymax }
export function aracKutusuOlc(grup) {
  grup.updateMatrixWorld(true);
  _ters.copy(grup.matrixWorld).invert();
  _k.makeEmpty();
  grup.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position) return;
    const g = o.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    _m.multiplyMatrices(_ters, o.matrixWorld);
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _im); _k.union(_kb.copy(g.boundingBox).applyMatrix4(_im).applyMatrix4(_m)); }
    } else _k.union(_kb.copy(g.boundingBox).applyMatrix4(_m));
  });
  if (_k.isEmpty()) return null;
  return {
    cx: (_k.min.x + _k.max.x) / 2, cz: (_k.min.z + _k.max.z) / 2,
    hx: (_k.max.x - _k.min.x) / 2, hz: (_k.max.z - _k.min.z) / 2,
    ymin: _k.min.y, ymax: _k.max.y,
  };
}
const grupKutusu = (grup) => (grup.userData._yayaKutu ??= aracKutusuOlc(grup) ?? { yok: true });

// İki araç kutusu (merkez, yön, yarı en, yarı boy) iç içeyse A'nın çıkacağı en kısa yol: { nx, nz, d } | null. Yan yana geçen araçlar birbirine değmez (daire değil, gerçek kutu).
const _kutuN = { nx: 0, nz: 0, d: 0 };
export function kutuCakisma(ax, az, ayon, aen, aboy, bx, bz, byon, ben, bboy) {
  const as = Math.sin(ayon), ac = Math.cos(ayon), bs = Math.sin(byon), bc = Math.cos(byon), dx = ax - bx, dz = az - bz; let en = Infinity;
  for (let i = 0; i < 4; i++) {
    const nx = i === 0 ? as : i === 1 ? ac : i === 2 ? bs : bc, nz = i === 0 ? ac : i === 1 ? -as : i === 2 ? bc : -bs;
    const ra = Math.abs(as * nx + ac * nz) * aboy + Math.abs(ac * nx - as * nz) * aen, rb = Math.abs(bs * nx + bc * nz) * bboy + Math.abs(bc * nx - bs * nz) * ben, m = dx * nx + dz * nz, g = ra + rb - Math.abs(m);
    if (g <= 0) return null;
    if (g < en) { en = g; const k = m < 0 ? -1 : 1; _kutuN.nx = nx * k; _kutuN.nz = nz * k; _kutuN.d = g; }
  }
  return _kutuN;
}

const sonuc = { x: 0, z: 0, carpti: false };
let R = 0.3, Y = 0, BOY = 1.7;

// m: dünya matrisi (elements), kutu yerel; (sonuc.x, sonuc.z) kutunun içindeyse dışarı itilir
function it(e, kutu, x0 = 0, z0 = 0, yon = 0) {
  if (kutu.yok) return;
  // yerel eksenler (ölçek dahil) ve kutu merkezi; sabit araçta ebeveyn içinde ek öteleme ve dönüş
  let ax = e[0], az = e[2], bx = e[8], bz = e[10];
  if (yon) { const c = Math.cos(yon), s = Math.sin(yon); [ax, az, bx, bz] = [ax * c - bx * s, az * c - bz * s, ax * s + bx * c, az * s + bz * c]; }
  const ox = e[12] + e[0] * x0 + e[8] * z0, oz = e[14] + e[2] * x0 + e[10] * z0;
  const mx = ox + ax * kutu.cx + bx * kutu.cz, mz = oz + az * kutu.cx + bz * kutu.cz;
  const sx = Math.hypot(ax, az) || 1, sz = Math.hypot(bx, bz) || 1;
  const hx = kutu.hx * sx, hz = kutu.hz * sz;
  const dx = sonuc.x - mx, dz = sonuc.z - mz;
  const yaricap = Math.hypot(hx, hz) + R;
  if (dx * dx + dz * dz > yaricap * yaricap) return;
  // yükseklik: yaya aracın üstündeyse (köprü) ya da çok altındaysa çarpışmaz
  const sy = Math.hypot(e[4], e[5], e[6]) || 1, y0 = e[13] + kutu.ymin * sy, y1 = e[13] + kutu.ymax * sy;
  if (Y > y1 - 0.1 || Y + BOY < y0) return;
  const ux = ax / sx, uz = az / sx, vx = bx / sz, vz = bz / sz;
  const u = dx * ux + dz * uz, w = dx * vx + dz * vz;
  const ou = hx + R - Math.abs(u), ow = hz + R - Math.abs(w);
  if (ou <= 0 || ow <= 0) return;
  if (ou < ow) { const k = Math.sign(u) || 1; sonuc.x += ux * k * ou; sonuc.z += uz * k * ou; }
  else { const k = Math.sign(w) || 1; sonuc.x += vx * k * ow; sonuc.z += vz * k * ow; }
  sonuc.carpti = true;
}
// sabit araçlar: ebeveyn zinciri görünür ve sahneye bağlı mı (galeri uzakta gizlenir, kaldırılınca sahneden çıkar)
function sahnede(o) {
  for (; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; }
  return false;
}
const grupIt = (grup) => {
  if (!grup?.visible || !grup.parent) return;
  it(grup.matrixWorld.elements, grupKutusu(grup));
};

// deneme betikleri için: şu an engel olan araç grupları
export function kayitliAraclar() { const l = []; for (const fn of kaynaklar) fn((g) => { if (g?.visible && g.parent) l.push(g); }); return l; }

export function aracEngelCoz(x, y, z, r = 0.3, ekGrup = null, boy = 1.7) {
  sonuc.x = x; sonuc.z = z; sonuc.carpti = false; R = r; Y = y; BOY = boy;
  // iki tur: köşede iki kutu (ya da iki araç) arasında sıkışınca ikinci itme birinciyi bozmasın
  for (let tur = 0; tur < 2; tur++) {
    for (const fn of kaynaklar) fn(grupIt);
    if (ekGrup) grupIt(ekGrup);
    for (const s of sabitler) if (sahnede(s.ebeveyn)) it(s.ebeveyn.matrixWorld.elements, s.kutu, s.x, s.z, s.yon);
    if (!sonuc.carpti) break;
  }
  return sonuc;
}
