// İskelet yardımcıları (GLB karakterler: glb-karakter.js yaya, glb-surucu.js sürücü). Hepsi dünya uzayında çalışır;
// kemiklerin matrixWorld'ü güncel olmalı (çağıran önce kok.updateMatrixWorld(true) yapar). Her işlem değiştirdiği
// kemiğin ve çocuklarının matrislerini yeniler, böylece zincirde sıradaki adım güncel konumları okur.
//   dunyadaDondur(kemik, q)            kemiği dünya uzayındaki q dönüşü kadar çevirir (kendi ekseninden bağımsız)
//   yonelt(kemik, cocuk, hedef, oran)  kemik→çocuk doğrultusunu hedef noktaya çevirir (en kısa yay, oran ile kısmi)
//   dunyadaOtele(kemik, v)             kemiği dünya uzayında v kadar kaydırır
//   ikiKemikIK(a, b, c, hedef, kutup, agirlik)
//                                      a (uyluk/üst kol) – b (baldır/ön kol) – c (ayak bileği/el bileği): c'yi hedefe
//                                      getirir; diz/dirsek kutup doğrultusu tarafında bükülür (kutup yoksa mevcut büküm
//                                      düzlemi korunur). Erişilemeyen hedefte uzuv dümdüz uzanır.
import * as THREE from './lib/three.module.js';

const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _qp = new THREE.Quaternion(), _qa = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3();
const _d = new THREE.Vector3(), _k = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3();
const _q = new THREE.Quaternion();

export const dunyaKonum = (o, v = new THREE.Vector3()) => v.setFromMatrixPosition(o.matrixWorld);

export function dunyadaDondur(kemik, q) {
  const ust = kemik.parent;
  if (ust) { ust.matrixWorld.decompose(_p, _qp, _s); } else _qp.identity();
  // yerel' = üst⁻¹ · q · üst · yerel
  _qa.copy(_qp).invert().multiply(q).multiply(_qp);
  kemik.quaternion.premultiply(_qa).normalize();
  kemik.updateMatrixWorld(true);
}

export function yonelt(kemik, cocuk, hedef, oran = 1) {
  dunyaKonum(kemik, _a); dunyaKonum(cocuk, _b);
  _u.subVectors(_b, _a); _v.subVectors(hedef, _a);
  if (_u.lengthSq() < 1e-10 || _v.lengthSq() < 1e-10) return;
  _q.setFromUnitVectors(_u.normalize(), _v.normalize());
  if (oran < 1) _q.slerp(_qa.identity(), 1 - oran);
  dunyadaDondur(kemik, _q);
}

export function dunyadaOtele(kemik, v) {
  const ust = kemik.parent;
  if (!ust) { kemik.position.add(v); kemik.updateMatrixWorld(true); return; }
  ust.matrixWorld.decompose(_p, _qp, _s);
  _t.copy(v).applyQuaternion(_qp.invert()).divide(_s);
  kemik.position.add(_t);
  kemik.updateMatrixWorld(true);
}

export function ikiKemikIK(a, b, c, hedef, kutup = null, agirlik = 1) {
  if (agirlik <= 0) return;
  dunyaKonum(a, _a); dunyaKonum(b, _b); dunyaKonum(c, _c);
  const la = _a.distanceTo(_b), lb = _b.distanceTo(_c);
  _t.copy(hedef);
  if (agirlik < 1) _t.lerp(_c, 1 - agirlik);
  _d.subVectors(_t, _a);
  const uz = _d.length();
  if (uz < 1e-6) return;
  _d.multiplyScalar(1 / uz);
  const d = Math.min(la + lb - 1e-4, Math.max(Math.abs(la - lb) + 1e-4, uz));
  // büküm yönü: kutup (verildiyse) ya da mevcut diz/dirsek, hedef doğrultusuna dik bileşeni
  _k.copy(kutup ?? _u.subVectors(_b, _a));
  _k.addScaledVector(_d, -_k.dot(_d));
  if (_k.lengthSq() < 1e-10) { _k.subVectors(_b, _a).addScaledVector(_d, -_v.subVectors(_b, _a).dot(_d)); }
  if (_k.lengthSq() < 1e-10) _k.set(0, 0, 1).addScaledVector(_d, -_d.z);
  _k.normalize();
  const cosA = Math.min(1, Math.max(-1, (la * la + d * d - lb * lb) / (2 * la * d)));
  const sinA = Math.sqrt(1 - cosA * cosA);
  const diz = _v.copy(_a).addScaledVector(_d, la * cosA).addScaledVector(_k, la * sinA);
  yonelt(a, b, diz);
  _t.copy(_a).addScaledVector(_d, d);
  yonelt(b, c, _t);
}
