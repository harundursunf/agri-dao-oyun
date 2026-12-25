// 5. Reels çekiminde sayfaya eklenen yardımcılar (reels5-cek.mjs okur): kemik yöneltme, videoya özel duruşlar, kamera kancası.
// Oyun dosyası değildir; oyunda çalışmaz.
window.__T = window.__T ?? await import('/lib/three.module.js');
const T = window.__T, a = new T.Vector3(), b = new T.Vector3(), q = new T.Quaternion(), qp = new T.Quaternion(), qw = new T.Quaternion();
const kemik = (kok, ad) => { let k = null; kok.traverse((o) => { if (!k && o.isBone && o.name === ad) k = o; }); return k; };
// kemiği, çocuğuna giden doğrultu dünyada 'yon' olacak biçimde döndürür (oran: 0 klip duruşu … 1 hedef)
window.__yonelt = (kok, ad, cocuk, yon, oran = 1) => {
  const k = kemik(kok, ad), c = kemik(kok, cocuk); if (!k || !c) return false;
  k.getWorldPosition(a); c.getWorldPosition(b); b.sub(a).normalize(); q.setFromUnitVectors(b, new T.Vector3(...yon).normalize());
  if (oran < 1) q.slerp(new T.Quaternion(), 1 - oran);
  k.getWorldQuaternion(qw); k.parent.getWorldQuaternion(qp); k.quaternion.copy(qp.invert().multiply(q).multiply(qw)); k.updateMatrixWorld(true); return true;
};
window.__burk = (kok, ad, cocuk, aci) => { // kemiği kendi uzun ekseni çevresinde burar (avuç yönü)
  const k = kemik(kok, ad), c = kemik(kok, cocuk); if (!k || !c) return; k.getWorldPosition(a); c.getWorldPosition(b); b.sub(a).normalize(); q.setFromAxisAngle(b, aci);
  k.getWorldQuaternion(qw); k.parent.getWorldQuaternion(qp); k.quaternion.copy(qp.invert().multiply(q).multiply(qw)); k.updateMatrixWorld(true);
};
// yerel (sağ, yukarı, ileri) → dünya; yon: karakterin baktığı yön (ileri = sin, cos). Karakterin SOLU = +(cos, -sin)
window.__yerel = (yon, sol, yuk, ileri) => [Math.cos(yon) * sol + Math.sin(yon) * ileri, yuk, -Math.sin(yon) * sol + Math.cos(yon) * ileri];
// Apo sol eliyle cama vurur (kamera o yanda; sağ el gövdenin arkasında kalıyordu): v 0 geri, 1 camda
window.__camaVur = (kok, yon, v, cam) => { const y = (...p) => window.__yerel(yon, ...p);
  if (cam) { window.__yonelt(kok, 'upperarm_l', 'lowerarm_l', y(0.10, -0.95 + 0.13 * v, 0.20 + 0.32 * v)); window.__yonelt(kok, 'lowerarm_l', 'hand_l', y(-0.10, 0.36 - 0.34 * v, 0.88 + 0.1 * v)); window.__yonelt(kok, 'hand_l', 'middle_01_l', y(-0.06, 0.3 - 0.4 * v, 0.9)); return; } // cama vuruş
  window.__yonelt(kok, 'upperarm_l', 'lowerarm_l', y(0.30, -0.66 + 0.1 * v, 0.5 + 0.12 * v)); window.__yonelt(kok, 'lowerarm_l', 'hand_l', y(-0.02, 0.42 - 0.26 * v, 0.66 + 0.26 * v)); window.__yonelt(kok, 'hand_l', 'middle_01_l', y(-0.05, 0.2 - 0.2 * v, 0.9)); }; // konuşurken el
window.__apoGetir = async () => { // ayakta duran ikinci Apo (oyundaki yerinde oturur; o çekimde gizlenir)
  if (window.__apo2) return window.__apo2; const { glbKarakterOlustur } = await import('/glb-karakter.js'), A = glbKarakterOlustur({ ad: 'apo' }); await A.hazir; window.__sahne.add(A.grup); A.grup.visible = false; return (window.__apo2 = A); };
window.__ikizApo = (gizle) => { const p = new T.Vector3(), O = window.__apo2?.grup; if (!window.__ikiz?.length) { const L = (window.__ikiz = []); window.__sahne.traverse((o) => { if (!o.isSkinnedMesh) return; let k = o; while (k && k !== O) k = k.parent; if (k) return; o.getWorldPosition(p); if (Math.hypot(p.x + 61.6, p.z + 21524.1) < 5) L.push(o); }); } for (const o of window.__ikiz) o.visible = !gizle; };
// başı çevirir (yan: + kendi soluna) ve eğer (egim: + aşağı); canlandırmanın üstüne, üst üste binmeden
const basHafiza = new Map();
window.__basDon = (kok, yon, yan, egim) => { for (const [ad, pay] of [['neck_01', 0.4], ['head', 0.6]]) { const k = kemik(kok, ad); if (!k) continue; const e = basHafiza.get(k); if (e && k.quaternion.angleTo(e.son) < 1e-4) k.quaternion.copy(e.ham); const ham = k.quaternion.clone(); k.updateWorldMatrix(true, false);
  k.getWorldQuaternion(qw); k.parent.getWorldQuaternion(qp); q.setFromAxisAngle(new T.Vector3(0, 1, 0), yan * pay); const y = yon + yan * pay; q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(Math.cos(y), 0, -Math.sin(y)), egim * pay)); k.quaternion.copy(qp.invert().multiply(q).multiply(qw)); k.updateMatrixWorld(true); basHafiza.set(k, { ham, son: k.quaternion.clone() }); } };
window.__cene = (kok, acik) => { const k = kemik(kok, 'cene'); if (!k) return false; k.userData.temel ??= k.quaternion.clone(); k.quaternion.copy(k.userData.temel).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), (13 * Math.PI / 180) * acik)); return true; };
window.__saat = (h) => { const e = [...document.querySelectorAll('input[type=range]')].find((x) => /saat/i.test(x.id)); e.value = h; e.dispatchEvent(new Event('input')); return window.__oyun.zaman.saat; };
window.__yy = (x, z) => (window.__zemin.yuzeyY ?? window.__zemin.y).call(window.__zemin, x, z);
// oyunun sarı hedef ışınları çekimde görünmez
let isin = null; const isinSakla = () => { if (!isin) { isin = []; window.__sahne.traverse((o) => { const g = o.isMesh && o.geometry?.parameters; if (g && o.material?.transparent && g.height > 12 && /Cylinder|Cone/.test(o.geometry.type)) isin.push(o); }); } for (const o of isin) o.visible = false; };
window.__temiz = () => { window.__K = null; window.__once = []; window.__poz = 1; isin = null; };
const arac = () => (window.__oyun.kip === 'arazi' ? { r: window.__arazi.surus, g: window.__arazi.model.grup } : { r: window.__surus, g: window.__araba.model.grup });
window.__surucuKok = () => window.__araba.model.grup;
// kamera: K { bas, son, bak, bakSon, fov, fovSon, yay, sabit, dunya, dogrusal }; noktalar araca göre [sol, yukarı, ileri] m.
// sabit: çekimin başındaki araç yerine çakılı; dunya: dünya noktaları; yalnız fov: oyunun kendi kamerası
const D = { K: null, t: 0 }, aci = (x) => Math.atan2(Math.sin(x), Math.cos(x)); let poz0 = null, pozSon = null;
window.__hu = 0; window.__ht = 0;
window.__sahne.onBeforeRender = (r, _s, kam, hedef) => {
  if (hedef || !kam.isPerspectiveCamera || Math.abs(kam.aspect - innerWidth / innerHeight) > 0.02) return;
  if (r.toneMappingExposure !== pozSon) poz0 = r.toneMappingExposure; r.toneMappingExposure = pozSon = poz0 * window.__poz;
  isinSakla(); for (const f of window.__once) f(window.__ht, window.__hu);
  const K = window.__K; if (!K) return; const u0 = window.__hu, u = K.dogrusal ? u0 : u0 * u0 * (3 - 2 * u0), ara = (p, q2) => p.map((v, i) => v + ((q2 ?? p)[i] - v) * u);
  if (K.bas) { let P, B;
    if (K.dunya) { P = ara(K.bas, K.son); B = ara(K.bak, K.bakSon); if (K.hizliYuksel) P[1] = K.bas[1] + (K.son[1] - K.bas[1]) * Math.sqrt(u); }
    else { const { r: S } = arac(), t = performance.now() / 1000, y = Number.isFinite(S.y) ? S.y : window.__yy(S.x, S.z);
      if (D.K !== K) Object.assign(D, { K, t, yon: S.yon, x: S.x, y, z: S.z }); const dt = Math.min(0.1, t - D.t); D.t = t;
      if (!K.sabit) { D.yon += aci(S.yon - D.yon) * (1 - Math.exp(-dt * (K.yay ?? 4))); D.y += (y - D.y) * (1 - Math.exp(-dt * 6)); D.x = S.x; D.z = S.z; }
      const f = [Math.sin(D.yon), Math.cos(D.yon)], N = ([sol, yuk, il]) => [D.x + f[1] * sol + f[0] * il, D.y + yuk, D.z - f[0] * sol + f[1] * il]; P = N(ara(K.bas, K.son)); B = N(ara(K.bak, K.bakSon));
      if (K.izle) { const k = K.izle * u; B = B.map((v, i) => v + ([S.x, y + 0.7, S.z][i] - v) * k); } P[1] = Math.max(P[1], window.__yy(P[0], P[2]) + 0.3); }
    kam.position.set(...P); kam.up.set(0, 1, 0); kam.lookAt(...B); }
  if (K.fov) { const f = K.fov + ((K.fovSon ?? K.fov) - K.fov) * u; if (Math.abs(kam.fov - f) > 0.01) { kam.fov = f; kam.updateProjectionMatrix(); } } kam.updateMatrixWorld();
};
{ const alan = (c) => { const r = c.getBoundingClientRect(); return r.width * r.height; }, t = [...document.querySelectorAll('canvas')].sort((x, y) => alan(y) - alan(x)); window.__sahneTuval = t[0]; for (const c of t.slice(1)) c.classList.add('gizli'); }
window.__temiz();
