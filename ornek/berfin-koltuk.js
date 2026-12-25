// "B Yüzü" hikâyesinde Berfin: arabanın SAĞ ÖN KOLTUĞUNDA oturur (sözleşme: iletisim/berfin-plan.md).
//   const k = koltukKur(ctx, { mobil });
//   k.uygun() → { ok, neden }      şimdiki araçta yolcu koltuğu var mı; neden: 'motor' | 'traktor' | 'otobus' | 'kamyon' | 'koltuk' | 'arac'
//   k.kapi() → { x, z, yon }       sağ ön kapının dışı (yaya yürüyebilir); yon: yüzü arabaya dönük
//   await k.hazirla();  k.otur();  k.kalk();  k.oturuyor
//   k.konus(seviye 0–1, duygu: 'mutlu' | 'uzgun' | 'saskin' | null);  k.bak('yol' | 'sofor' | 'cam' | null);  k.teyp(goster, { donuyor, kapak });  k.guncelle(dt)
// Koltuğun yeri yazılı değildir: aracın iç mekân ağından ('<tür>_ic') ışınlarla ölçülür (koltukOlc): minder, arkalık, başlık, torpido,
// taban, tavan, kapı. Yolcu koltuğu sürücününkinin aynasıdır (−goz.x). Gövdenin kendi ölçüleri (GOVDE) araclar/berfin-koltuk-dene.mjs
// ile bulundu ve her türde onunla denetlenir. Araç yerel ekseni: +Z ileri, +X sol (sürücü), +Y yukarı; model de +Z'ye bakar.
import * as THREE from './lib/three.module.js';
import { glbKopya, gevsekEl, onDerle } from './glb-karakter.js';
import { dunyaKonum, dunyadaDondur, ikiKemikIK, yonelt } from './iskelet-ik.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sinir = (x, a, b) => Math.max(a, Math.min(b, x)), yum = (x) => { const t = sinir(x, 0, 1); return t * t * (3 - 2 * t); };
const _v = V(), _w = V(), _u = V(), _p = V(), _s = V(), _F = V(), _P = V(), _S = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const X = V(1, 0, 0), Y = V(0, 1, 0);

// Berfin'in bu modeldeki ölçüleri (m, ölçek 1): kalça ekleminden oturak altına ve sırta; bilek ekleminden tabana, topuğa, ayak ucuna
const GOVDE = { olcek: 0.92, kalcaAlt: 0.095, sirt: 0.090, taban: 0.151, topuk: -0.075, uc: 0.205, uyluk: 0.084 };
// Yolcu koltuğu olmayan türler (ölçüye bakılmaz)
const OLMAZ = { motor: 'motor', enduro: 'motor', hiper: 'motor', naked: 'motor', traktor: 'traktor', bicerdover: 'traktor', otobus: 'otobus', minibus: 'otobus', tir: 'kamyon', kamyon: 'kamyon' };
// Oturuşu betikle ölçülüp geçen türler. Listede olmayana binmez (neden: 'olculmedi')
export const ACIK = new Set(['sedan', 'taksi', 'hatchback', 'suv', 'makam', 'pikap', 'station', 'kesif', 'spor', 'luks', 'sportif', 'kamyonet', 'panelvan']);
// Türe özel düzeltme: x (koltuğun ortası; yoksa −goz.x), dirsek (dışa açıklık; dar kabinde kapı kolçağına değmesin), on (gövde öne, m), onMobil (sade ağın topuzu daha çıkıntılı)
const EK = { kamyonet: { x: -0.392, dirsek: 0.06, on: 0.005, onMobil: 0.0085 } };

// ---------------------------------------------------------------------------------------------
// Koltuğun ölçüsü: araç yerelinde. null: yolcu koltuğu yok
// ---------------------------------------------------------------------------------------------
const OLCU = new WeakMap();
export function koltukOlc(model, tur = '') {
  if (!model?.grup || !model.kabinGoz) return null;
  if (OLCU.has(model)) return OLCU.get(model);
  const { grup } = model, ters = new THREE.Matrix4();
  grup.updateWorldMatrix(true, true); ters.copy(grup.matrixWorld).invert();
  const goz = model.kabinGoz(V()).applyMatrix4(ters), cx = EK[tur]?.x ?? -goz.x, U = [], D = [], C = [], a = V(), b = V(), c = V(), M = new THREE.Matrix4();
  // koltuğun çevresindeki üçgenler: iç mekân (U), gövde dışı (D: kapının dış yüzü), camlar (C: teybin üstü)
  grup.traverse((o) => {
    const ad = o.name ?? '', g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !g?.attributes?.position) return;
    const L = /_ic$/.test(ad) ? U : /cam$/.test(ad) ? C : /(_boya|^govde)$/.test(ad) ? D : null; if (!L) return;
    const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count; M.multiplyMatrices(ters, o.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      const i0 = ix ? ix.getX(i) : i, x0 = p.getX(i0); if (Math.abs(x0 - cx) > 1.3) continue;
      a.fromBufferAttribute(p, i0).applyMatrix4(M); b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(M); c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(M);
      if (Math.max(a.x, b.x, c.x) < cx - 0.75 || Math.min(a.x, b.x, c.x) > cx + 0.45 || Math.max(a.z, b.z, c.z) < goz.z - 0.8 || Math.min(a.z, b.z, c.z) > goz.z + 1.6) continue;
      L.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
  });
  // ışın: ilk vuruşa uzaklık (iki yüzlü), yoksa Infinity
  const isin = (L, ox, oy, oz, dx, dy, dz) => {
    let en = Infinity;
    for (let i = 0; i < L.length; i += 9) {
      const ax = L[i], ay = L[i + 1], az = L[i + 2], ux = L[i + 3] - ax, uy = L[i + 4] - ay, uz = L[i + 5] - az, vx = L[i + 6] - ax, vy = L[i + 7] - ay, vz = L[i + 8] - az;
      const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) continue;
      const tx = ox - ax, ty = oy - ay, tz = oz - az, s = (tx * px + ty * py + tz * pz) / det; if (s < 0 || s > 1) continue;
      const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, t = (dx * qx + dy * qy + dz * qz) / det; if (t < 0 || s + t > 1) continue;
      const m = (vx * qx + vy * qy + vz * qz) / det; if (m > 1e-4 && m < en) en = m;
    }
    return en;
  };
  const [, ey, ez] = goz.toArray(), asagi = (x, y, z, L = U) => y - isin(L, x, y, z, 0, -1, 0);
  let r = null;
  if (U.length) {
    const minder = (z) => asagi(cx, ey - 0.22, z), m0 = minder(ez + 0.08), arka = (y, x = cx) => ez + 0.12 - isin(U, x, y, ez + 0.12, 0, 0, -1);
    const s1 = arka(m0 + 0.12), s2 = arka(m0 + 0.46), taban = asagi(cx, m0 - 0.02, ez + 0.62);
    const torpido = (y, z0 = ez + 0.34) => z0 + isin(U, cx, y, z0, 0, 0, 1);
    if ([m0, s1, s2, taban].every(Number.isFinite) && m0 > ey - 0.95 && s1 > ez - 0.6 && s2 <= s1 + 0.02 && m0 - taban > 0.08) {
      const egim = Math.atan2(s1 - s2, 0.34);
      const baslik = []; for (let y = m0 + 0.5; y < m0 + 0.95; y += 0.04) { const z = arka(y); if (Number.isFinite(z) && z > ez - 0.62) baslik.push([y, z]); }
      const zT = Math.min(...[0.30, 0.36, 0.42, 0.48, 0.54].map((d) => torpido(m0 + d - 0.24)));
      r = {
        goz, x: cx, minder: m0, sirt: s1 + 0.12 * Math.tan(egim), egim, taban, baslik, torpido: zT, minderY: (z) => { const y = minder(sinir(z, s1 + 0.05, ez + 0.2)); return Number.isFinite(y) ? y : m0; },
        duvar: torpido(taban + 0.05), tavan: ey - 0.1 + isin(U, cx, ey - 0.1, ez - 0.2, 0, 1, 0),
        kapi: cx - isin(U, cx, m0 + 0.28, ez + 0.05, -1, 0, 0), dis: Infinity, U, C, isin, asagi, arka, torpidoZ: torpido,
      };
      let d = 0; for (let i = 0; i < D.length; i += 3) if (D[i + 2] > ez - 0.4 && D[i + 2] < ez + 0.6) d = Math.min(d, D[i]); r.dis = -d;
    }
  }
  OLCU.set(model, r);
  return r;
}

// Kabinde sürücünün çevresini kesen küre (glb-karakter.js KESME, 1,2 m) ortak malzemededir: yandaki koltuğu da keserdi. Berfin'in
// malzemesi kopyalanır, küresi hep kapalıdır; gölgelendirici metni aynı olduğundan anahtar da aynı kalır (yeni derleme olmaz).
const KESMESIZ = { value: new THREE.Vector4(0, 0, 0, 0) };
function malzemeKopyala(k) {
  const yeni = new Map();
  k.model.traverse((o) => {
    if (!o.isMesh) return;
    const kopya = (m) => {
      if (!yeni.has(m)) {
        const y = m.clone(), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey();
        y.onBeforeCompile = (sh, r) => { eski?.call(y, sh, r); sh.uniforms.uKesme = KESMESIZ; };
        y.customProgramCacheKey = () => anahtar; yeni.set(m, y);
      }
      return yeni.get(m);
    };
    o.material = Array.isArray(o.material) ? o.material.map(kopya) : kopya(o.material);
  });
  k.malzemeler.clear(); for (const m of yeni.values()) k.malzemeler.add(m); // glbKopya ortam haritasını bu kümeye bağlar
}

// Yüzün önü (dudak, diş, çene) boyun kemiğine de %15–20 bağlı: baş sürücüye 60–80° dönünce ağız içi dudağın kenarından taşıyordu.
// O pay başa verilir; yalnız ağırlık dizisi yenilenir, öbür diziler ortak kalır (dışarıdaki Berfin değişmez). Model dinlenme duruşunda.
function yuzuBasaBagla(model) {
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const g = o.geometry, I = g.attributes.skinIndex, W = g.attributes.skinWeight, ad = o.skeleton.bones.map((b) => b.name), W2 = W.clone();
    for (let i = 0; i < W.count; i++) {
      let bas = -1, boyun = -1, cene = -1; for (let j = 0; j < 4; j++) if (W.getComponent(i, j) > 0) { const n = ad[I.getComponent(i, j)]; if (n === 'head') bas = j; else if (n === 'cene') cene = j; else if (n === 'neck_01') boyun = j; }
      if (bas < 0) bas = cene; if (bas < 0 || boyun < 0) continue; // çene de başın çocuğu
      o.getVertexPosition(i, _v).applyMatrix4(o.matrixWorld);
      const pay = yum((_v.y - 1.475) / 0.02) * yum((_v.z - 0.01) / 0.04) * W.getComponent(i, boyun); if (pay <= 0) continue;
      W2.setComponent(i, bas, W.getComponent(i, bas) + pay); W2.setComponent(i, boyun, W.getComponent(i, boyun) - pay);
    }
    const y = new THREE.BufferGeometry(); y.name = g.name; y.setIndex(g.index); y.morphAttributes = g.morphAttributes; y.morphTargetsRelative = g.morphTargetsRelative;
    for (const [a, x] of Object.entries(g.attributes)) y.setAttribute(a, a === 'skinWeight' ? W2 : x);
    for (const b of g.groups) y.addGroup(b.start, b.count, b.materialIndex);
    o.geometry = y;
  });
}

export function koltukKur(ctx, { mobil = false } = {}) {
  const kok = new THREE.Group(); kok.name = 'berfin_koltuk'; // araç yerelinde; içindeki her hesap araç yerelinde yapılır
  let ayaklar = null;
  let soz = null, model = null, K = null, aglar = [], morf = [], ilkDurus = null, acikEl = null, gevsek = null, temel = null, eller = [];
  let arac = null, olcu = null, istendi = false, t = 0;
  let dizler = null, elGeri = 0; // uylukların ortak ekseni (araç yereli)
  let teyp = null, teypSoz = null, teypAcik = false, teypDon = true, teypKapak = 0;
  const B = (ad) => K[ad], yer = (ad, v = V()) => dunyaKonum(K[ad], v);
  const tazele = () => { kok.matrixWorld.identity(); model.updateMatrixWorld(true); }; // dünya = araç yereli (ışınlanan aracın eski matrisi karışmaz)

  // ---- araç ----
  const simdiki = () => {
    if (ctx.kip?.aktifAd === 'arazi' && ctx.arazi?.model) return { model: ctx.arazi.model, tur: 'kesif', surus: ctx.arazi.surus, arazi: true };
    const a = ctx.d?.araba; return a?.model ? { model: a.model, tur: a.tur ?? 'sedan', surus: ctx.d.surus } : null;
  };
  function uygun() {
    const a = simdiki(); if (!a) return { ok: false, neden: 'arac' };
    if (OLMAZ[a.tur]) return { ok: false, neden: OLMAZ[a.tur] };
    if (!ACIK.has(a.tur)) return { ok: false, neden: 'olculmedi' };
    return koltukOlc(a.model, a.tur) ? { ok: true, neden: null } : { ok: false, neden: 'koltuk' };
  }
  function kapi() {
    const a = arac ?? simdiki(); if (!a) return null;
    const s = a.surus, r = koltukOlc(a.model, a.tur), g = a.model.grup.parent?.isScene === false ? a.model.grup.parent : a.model.grup;
    const x0 = s?.x ?? g.position.x, z0 = s?.z ?? g.position.z, yon = s?.yon ?? 0, fx = Math.sin(yon), fz = Math.cos(yon);
    const en = (r && Number.isFinite(r.dis) && r.dis > 0.5 ? r.dis : 0.95), oz = r ? r.goz.z + 0.05 : 0;
    const dolu = (x, z) => !!(ctx.zemin?.engelMi?.(x, z) || ctx.d?.dizin?.icinde?.(x, z));
    let ilk = null;
    for (const [u, w] of [[0, 0.55], [-0.35, 0.55], [0.35, 0.6], [-0.7, 0.6], [0, 0.4], [0, 0.85]]) { // u: ileri, w: kapıdan dışarı
      const x = x0 + fx * (oz + u) - fz * (en + w), z = z0 + fz * (oz + u) + fx * (en + w), n = { x, z, yon: yon + Math.PI / 2 };
      ilk ??= n; if (!dolu(x, z)) return n;
    }
    return ilk;
  }

  // ---- model ----
  function hazirla() {
    return soz ??= (async () => {
      const k = await glbKopya('berfin', { mobil, golge: false });
      malzemeKopyala(k); K = k.kemik; model = k.model; kok.add(model); tazele(); yuzuBasaBagla(model);
      model.traverse((o) => { if (!o.isMesh) return; aglar.push(o); if (o.morphTargetDictionary) morf.push({ d: o.morphTargetDictionary, w: o.morphTargetInfluences }); });
      ilkDurus = Object.values(K).map((b) => [b, b.quaternion.clone(), b.position.clone()]);
      ayaklar = { l: [], r: [] }; // ayakkabının köşeleri (ayak ve parmak kemiğine bağlı): taban halıya bunlarla oturtulur
      for (const o of aglar) { const g = o.geometry.attributes, ad = o.skeleton?.bones.map((b) => /^(foot|ball)_([lr])$/.exec(b.name)?.[2]); if (!ad) continue; for (let i = 0; i < g.position.count; i++) { const w = { l: 0, r: 0 }; for (let j = 0; j < 4; j++) { const y = ad[g.skinIndex.getComponent(i, j)]; if (y) w[y] += g.skinWeight.getComponent(i, j); } if (w.l > 0.6) ayaklar.l.push([o, i]); else if (w.r > 0.6) ayaklar.r.push([o, i]); } }
      acikEl = new Map(ilkDurus.filter(([b]) => /^(index|middle|ring|pinky|thumb)_/.test(b.name)).map(([b, q]) => [b, q]));
      gevsek = gevsekEl(K, k.klipler, 0.2, 0.35);
      eller = ['l', 'r'].map((y) => { // elin kendi eksenleri (glb-surucu.js'teki gibi): F bilek → orta parmak kökü, S serçe → işaret
        const w = yer(`hand_${y}`), F = yer(`middle_01_${y}`).sub(w), S = yer(`index_01_${y}`).sub(yer(`pinky_01_${y}`)), L = F.length(), q = new THREE.Quaternion(); F.normalize(); S.addScaledVector(F, -S.dot(F)).normalize();
        B(`hand_${y}`).matrixWorld.decompose(_v, q, _w);
        return { y, sx: y === 'l' ? 1 : -1, L, avuc: y === 'l' ? 1 : -1, ters: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, S, F.clone().cross(S))).invert().multiply(q), p: V(), q: new THREE.Quaternion(), jest: 0, tur: 0, parmak: [...acikEl.keys()].filter((b) => b.name.endsWith('_' + y)) };
      });
      onDerle(kok, ctx).catch(() => {});
      if (istendi) otur();
    })().catch((e) => { soz = null; console.warn('[berfin koltuk] model yüklenemedi:', e?.message ?? e); throw e; });
  }

  // F: bilekten parmaklara, P: avucun baktığı yön → el kemiğinin dönüşü (araç yereli)
  function elDonus(e, F, P, q) {
    P.addScaledVector(F, -P.dot(F)).normalize(); _S.copy(P).multiplyScalar(e.avuc);
    _u.crossVectors(_S, F); return q.setFromRotationMatrix(_m.makeBasis(F, _u, _S)).multiply(e.ters);
  }
  const don = (ad, eksen, aci) => { if (aci) dunyadaDondur(K[ad], _q.setFromAxisAngle(eksen, aci)); };

  // ---- oturuş: bir kez, araç yerelinde ----
  function oturt() {
    const r = olcu, S = GOVDE.olcek, dik = Math.max(0, 0.25 - r.egim), th = r.egim - dik * 0.35; // dik arkalıkta (ticari araç) topuz başlığa değmesin: gövde biraz önde ve dik
    for (const [b, q, p] of ilkDurus) { b.quaternion.copy(q); b.position.copy(p); }
    model.position.set(0, 0, 0); model.scale.setScalar(S); tazele();
    // gövde arkalığa yaslanır, üst sırt ve boyun öne toplar, baş dik
    don('pelvis', X, -th * 0.95); don('spine_02', X, 0.03); don('spine_03', X, 0.06); don('neck_01', X, th * 0.5 + 0.08);
    don('head', X, th * 0.45 - 0.14); tazele();
    const h = yer('thigh_l').add(yer('thigh_r')).multiplyScalar(0.5), zSirt = r.sirt;
    const hz = zSirt + GOVDE.sirt * S + dik * 0.14 + ((mobil ? EK[arac?.tur]?.onMobil : EK[arac?.tur]?.on) ?? 0), hy = r.minderY(hz) + GOVDE.kalcaAlt * S;
    model.position.set(r.x - h.x, hy - h.y, hz - h.z); tazele();
    // bacaklar: uyluk minder boyunca hafif yukarı, baldır ileri ve aşağı; topuk halıda, ayak ucu ön duvarın gerisinde
    for (const e of eller) {
      const { y, sx } = e, u = yer(`thigh_${y}`), diz = yer(`calf_${y}`), a = u.distanceTo(diz), b = diz.distanceTo(yer(`foot_${y}`)), ek = sx < 0 ? 0.02 : -0.02;
      let alfa = 0.21, by = 0, bz = 0, dy = 0, dz = 0, ayak = 0;
      for (let i = 0; i < 12; i++) {
        dy = u.y + a * Math.sin(alfa); dz = u.z + a * Math.cos(alfa);
        ayak = sinir((Math.acos(sinir((dy - r.taban - GOVDE.taban * S) / b, -1, 1)) - 0.55) * 0.35, 0, 0.21); // baldır yatıksa ayak ucu biraz kalkar
        by = r.taban + 0.004 + S * (GOVDE.taban * Math.cos(ayak) - GOVDE.topuk * Math.sin(ayak));
        bz = dz + Math.sqrt(Math.max(0.01, b * b - (dy - by) ** 2)) + ek;
        if (bz + GOVDE.uc * S < r.duvar - 0.02) break; alfa += 0.05; // yer dar: dizler kalkar, ayak geri gelir
      }
const f = B(`foot_${y}`), p = B(`ball_${y}`);
      for (let i = 0; i < 3; i++) {
        ikiKemikIK(B(`thigh_${y}`), B(`calf_${y}`), f, _v.set(r.x + sx * 0.098 + 0.012, by, bz), _w.set(sx * 0.05, 1, 0.3));
        const n = _p.set(sx * 0.016, -0.108 * Math.cos(ayak) + 0.112 * Math.sin(ayak), 0.112 * Math.cos(ayak) + 0.108 * Math.sin(ayak)).normalize();
        yonelt(f, p, dunyaKonum(f, _u).addScaledVector(n, 0.12)); f.updateMatrixWorld(true);
        let alt = Infinity; for (const [o, j] of ayaklar[y]) alt = Math.min(alt, o.getVertexPosition(j, _s).applyMatrix4(o.matrixWorld).y);
        if (!Number.isFinite(alt) || Math.abs(alt - r.taban - 0.002) < 0.001) break; by -= alt - r.taban - 0.002;
      }
    }
    { const u = yer('thigh_l').add(yer('thigh_r')).multiplyScalar(0.5), d = yer('calf_l').add(yer('calf_r')).multiplyScalar(0.5), n = d.clone().sub(u), boy = n.length(); n.x = 0; n.normalize(); dizler = { u, n, boy, ust: V(0, 1, 0).addScaledVector(n, -n.y).normalize() }; }
    // eller kucakta: bilek uyluğun üstünde, avuç aşağıda, parmaklar dize doğru ve içe
    for (const e of eller) {
      const { y, sx } = e, u = yer(`thigh_${y}`), d = yer(`calf_${y}`), n = d.clone().sub(u).normalize(), ust = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
      e.p0 = u.clone().lerp(d, sx > 0 ? 0.40 : 0.46).addScaledVector(ust, GOVDE.uyluk * S + 0.034); e.p0.x += sx * 0.006;
      const F = n.clone().add(V(-sx * 0.36, 0.05, 0)).normalize(), P = ust.clone().negate().add(V(-sx * 0.12, 0, 0));
      e.F0 = F.clone(); e.q0 = elDonus(e, F, P, new THREE.Quaternion()).clone();
      for (const b of e.parmak) b.quaternion.copy(gevsek.get(b) ?? acikEl.get(b));
    }
    tazele(); kollar(0);
    temel = new Map(ilkDurus.map(([b]) => [b, b.quaternion.clone()]));
    // kendi sınır küresi: kabinde ileri bakarken görünmüyorsa çizilmez
    for (const o of aglar) { o.frustumCulled = true; o.boundingSphere = new THREE.Sphere(V(r.x, r.minder + 0.2, hz + 0.32), 0.92).applyMatrix4(_m.copy(o.matrixWorld).invert()); }
  }

  // bilekler hedefe, el yönü hedefe; burulma ön kola dağılır (bilek derisi burkulmasın)
  const JEST = [ // [yukarı, ileri, içe (m), avucun döndüğü yön (x: içe), parmak açıklığı]
    [0.085, 0.045, 0.03, [0.75, 0.15, -0.25], 0.55], [0.13, 0.02, 0.05, [0.55, 0.75, -0.2], 0.7], [0.05, 0.03, 0.0, [0.9, -0.35, 0], 0.4],
  ];
  function kollar(seviye) {
    for (const e of eller) {
      const { y, sx } = e, g = e.jest > 0 ? yum(e.jest) : 0;
      e.p.copy(e.p0); e.q.copy(e.q0); if (elGeri > 0) e.p.addScaledVector(dizler.n, -0.062 * elGeri);
      if (g > 0) {
        const j = JEST[e.tur]; e.p.addScaledVector(_v.set(-sx * j[2], j[0] + 0.012 * Math.sin(t * 5.1) * seviye, j[1]), g);
        _F.copy(e.F0).add(_v.set(-sx * 0.15, 0.32, 0)).normalize(); _P.set(-sx * j[3][0], j[3][1], j[3][2]); e.q.slerp(elDonus(e, _F, _P, _q3), g);
      }
      const ust = K[`upperarm_${y}`], alt = K[`lowerarm_${y}`], uc = K[`hand_${y}`];
      ikiKemikIK(ust, alt, uc, _v.copy(e.p), _w.set(sx * (EK[arac?.tur]?.dirsek ?? 0.28), -0.8, -0.55));
      uc.matrixWorld.decompose(_w, _q2, _s); _q3.copy(e.q).multiply(_q2.invert());
      dunyaKonum(uc, _w); _w.sub(dunyaKonum(alt, _v)).normalize();
      let bur = 2 * Math.atan2(_q3.x * _w.x + _q3.y * _w.y + _q3.z * _w.z, _q3.w); bur -= Math.round(bur / (2 * Math.PI)) * 2 * Math.PI;
      dunyadaDondur(alt, _q.setFromAxisAngle(_w, bur * 0.5));
      uc.matrixWorld.decompose(_w, _q2, _s); dunyadaDondur(uc, _q3.copy(e.q).multiply(_q2.invert()));
      if (g > 0) { const a = JEST[e.tur][4] * g; for (const b of e.parmak) b.quaternion.slerp(acikEl.get(b), a); uc.updateMatrixWorld(true); }
    }
  }

  function otur() {
    if (!model) { istendi = true; hazirla().catch(() => {}); return false; }
    const a = simdiki(); istendi = false;
    if (!a || !uygun().ok) return false;
    if (arac?.model !== a.model) { kok.removeFromParent(); olcu = koltukOlc(a.model, a.tur); arac = a; oturt(); }
    arac = a; kok.position.set(0, 0, 0); a.model.grup.add(kok); model.visible = true;
    Object.assign(H, { yaw: 0, egim: 0, yawV: 0, egimV: 0, on: 0, onV: 0, yan: 0, yanV: 0, hiz: a.surus?.hiz ?? 0 }); hedefSec('sofor', 1.6);
    teypYerlestir(); dunyayaDon();
    return true;
  }
  function kalk() {
    istendi = false; kok.removeFromParent(); arac = null; olcu = null; teypAcik = false; elGeri = 0; if (teyp) teyp.grup.visible = false;
    Object.assign(soz_, { seviye: 0, duygu: null }); for (const e of eller) e.jest = 0;
  }
  const dunyayaDon = () => { kok.parent?.updateWorldMatrix(true, false); kok.updateMatrixWorld(true); };

  // ---- teyp: dizlerinde, sırt üstü yatık (ön yüzü yukarı, tuşları Berfin'e yakın). Ön panele sığmıyor: cam panelin üstünde yalnız
  // 8–10 cm bırakıyor, teyp 15 cm (ölçü: berfin-koltuk-dene). Parmak uçları teybin yakın kenarında durur (elGeri) ----
  function teypYerlestir() {
    if (!teyp || !dizler) return;
    const g = teyp.grup, { u, n, ust, boy } = dizler, [, B_ = 0.15, D_ = 0.074] = teyp.olcu?.kasa ?? []; g.visible = teypAcik; if (g.parent !== kok) kok.add(g);
    const orta = u.clone().addScaledVector(n, boy - 0.112 + B_ / 2).addScaledVector(ust, GOVDE.uyluk * GOVDE.olcek + 0.007 + D_ / 2);
    g.quaternion.setFromRotationMatrix(_m.makeBasis(_v.crossVectors(n, ust), n, ust)); g.position.copy(orta).addScaledVector(n, -B_ / 2);
  }
  function teypGoster(a, { donuyor, kapak } = {}) {
    teypAcik = !!a; if (donuyor !== undefined) teypDon = !!donuyor; if (kapak !== undefined) teypKapak = kapak;
    if (teyp) { teypYerlestir(); if (kok.parent) dunyayaDon(); return; }
    if (a) teypSoz ??= import('./berfin-esya.js').then((m) => { teyp = m.teypModeli?.({ mobil }) ?? null; if (teyp && olcu) { teypYerlestir(); dunyayaDon(); } }).catch((e) => console.warn('[berfin koltuk] teyp modeli yok:', e?.message ?? e));
  }

  // ---- canlılık ----
  const H = { yaw: 0, yawV: 0, egim: 0, egimV: 0, on: 0, onV: 0, yan: 0, yanV: 0, hiz: 0, tur: 'yol', kalan: 2, hx: 0, hy: 0 }, soz_ = { seviye: 0, duygu: null, sus: 9, konustu: 0 };
  const yuz = { kirp: 1.5, acik: 0, hedef: 0, hece: 0, yuvarla: 0, once: 0, m: { Mutlu: 0.1, Uzgun: 0, Saskin: 0, Yuvarla: 0, Yay: 0, Bakis: 0 } };
  let mod = null, jestS = 1.5;
  const yay = (d, hv, hedef, w, dt) => { const e = H[d] - hedef, a = H[hv] + w * e, u = Math.exp(-w * dt); H[d] = hedef + (e + a * dt) * u; H[hv] = (H[hv] - w * a * dt) * u; }; // kritik sönümlü, her kare hızında kararlı
  function hedefSec(tur, sn) { H.tur = tur; H.kalan = sn; H.hx = (Math.random() - 0.5); H.hy = (Math.random() - 0.5); }
  function sonrakiBakis() {
    const R = Math.random(), s = (a, b) => a + Math.random() * (b - a);
    if (soz_.sus < 0.6) return H.tur === 'sofor' ? hedefSec(R < 0.75 ? 'yol' : 'cam', s(0.9, 2.0)) : hedefSec('sofor', s(1.8, 3.6));
    const ana = mod ?? 'yol';
    if (H.tur !== ana) return hedefSec(ana, ana === 'sofor' ? s(2, 4) : s(3.5, 8));
    if (ana === 'cam') return hedefSec(R < 0.7 ? 'yol' : R < 0.85 ? 'sofor' : 'cam', s(1.2, 2.6));
    if (ana === 'sofor') return hedefSec('yol', s(1, 2.4));
    return hedefSec(R < 0.55 ? 'cam' : R < 0.7 ? 'sofor' : teypAcik && R < 0.85 ? 'teyp' : 'yol', R < 0.55 ? s(2.2, 5) : s(0.9, 1.8));
  }
  function guncelle(dt) {
    if (!arac || !kok.parent) return;
    if ((arac.arazi ? ctx.arazi?.model : ctx.d?.araba?.model) !== arac.model) { kalk(); return; } // garajda araç değişti
    dt = Math.min(0.1, Math.max(0, dt)); t += dt;
    if (ctx.kamera && arac.surus) { const k = ctx.kamera.position, u = Math.hypot(k.x - arac.surus.x, k.z - arac.surus.z); model.visible = u < (mobil ? 40 : 70); }
    if (teyp && teypAcik) { if (teypDon) teyp.makara?.(dt); teyp.kapak?.(teypKapak); }
    if (!model.visible) return;
    const s = arac.surus ?? {}, r = olcu, { damp } = THREE.MathUtils;
    // aracın itmesi: frende öne, gazda arkaya, virajda dışa; bozuk yolda küçük titreme
    const ivme = s.ivmeSon ?? 0, yanal = (s.hiz ?? 0) * (s.yawHiz ?? 0), v = Math.abs(s.hiz ?? 0), bozuk = s.zeminTur && s.zeminTur !== 'asfalt' ? Math.min(0.012, v * 0.0012) : Math.min(0.0025, v * 0.0001);
    yay('on', 'onV', sinir(-ivme * 0.0085, -0.018, 0.075), 6, dt); yay('yan', 'yanV', sinir(yanal * 0.010, -0.075, 0.075), 5, dt);
    const tit = bozuk * (Math.sin(t * 21.3) + Math.sin(t * 13.7 + 1) * 0.8);
    // konuşma: seviye düz gelse de ağız hece hece açılır
    soz_.sus = soz_.seviye > 0.03 ? 0 : soz_.sus + dt;
    const konusuyor = soz_.sus < 0.35;
    if (konusuyor && soz_.konustu <= 0) { if (H.tur !== 'sofor') H.kalan = Math.min(H.kalan, 0.25 + Math.random() * 0.4); jestS = Math.min(jestS, 0.8 + Math.random()); }
    soz_.konustu = konusuyor ? 1 : 0;
    if ((yuz.hece -= dt) <= 0) { const ara = Math.random() < 0.13; yuz.hece = ara ? 0.16 + Math.random() * 0.14 : 0.10 + Math.random() * 0.11; yuz.hedef = ara || yuz.hedef > 0.45 ? Math.random() * 0.22 : 0.45 + Math.random() * 0.55; yuz.yuvarla = Math.random(); }
    yuz.acik = damp(yuz.acik, soz_.seviye > 0.03 ? yuz.hedef * Math.min(1, 0.35 + soz_.seviye * 0.75) : 0, 22, dt);
    // bakış
    if ((H.kalan -= dt) <= 0) sonrakiBakis();
    for (const [b, q] of temel) b.quaternion.copy(q);
    tazele();
    const bas = yer('head', _p), g = r.goz; let hx, hy, hz;
    if (H.tur === 'sofor') { hx = g.x; hy = g.y; hz = g.z; } else if (H.tur === 'teyp' && teyp) { hx = r.x + 0.02; hy = teyp.grup.position.y; hz = teyp.grup.position.z + 0.12; }
    else if (H.tur === 'cam') { hx = bas.x - 6; hy = bas.y - 0.5 + H.hy * 0.8; hz = bas.z + 3.4 + H.hx * 3; } else { hx = r.x * 0.4 + H.hx * 1.6; hy = bas.y - 0.45 + H.hy * 0.5; hz = bas.z + 8; }
    const dx = hx - bas.x, dz = hz - bas.z, hy2 = hy - (bas.y + 0.06), uzgun = soz_.duygu === 'uzgun' ? 0.07 : 0;
    const yawH = sinir(Math.atan2(dx, dz), -1.15, 1.37), egimH = sinir(-Math.atan2(hy2, Math.hypot(dx, dz)), -0.3, H.tur === 'teyp' ? 0.62 : 0.4) + uzgun;
    yay('yaw', 'yawV', yawH + Math.sin(t * 0.63) * 0.02, 5.2, dt); yay('egim', 'egimV', egimH + Math.sin(t * 0.47 + 2) * 0.012, 5.5, dt);
    const Z = _s.set(0, 0, 1), govdeYaw = sinir(H.yaw * 0.24, -0.12, 0.32), kalan = sinir(H.yaw - govdeYaw, -1.0, 1.05), nefes = Math.sin(t * 1.55) * 0.006, vurgu = yuz.acik * 0.03 + Math.sin(t * 3.1) * 0.02 * soz_.seviye;
    dunyadaDondur(K.spine_01, _q.setFromAxisAngle(Z, H.yan * 0.5).multiply(_q2.setFromAxisAngle(X, H.on * 0.6 + tit * 0.4)));
    dunyadaDondur(K.spine_02, _q.setFromAxisAngle(Y, govdeYaw * 0.4));
    dunyadaDondur(K.spine_03, _q.setFromAxisAngle(Y, govdeYaw * 0.6).multiply(_q2.setFromAxisAngle(X, H.on * 0.4 - nefes)));
    dunyadaDondur(K.neck_01, _q.setFromAxisAngle(Y, kalan * 0.42).multiply(_q2.setFromAxisAngle(_v.set(0, 0, 1), -H.yan * 0.35)));
    dunyadaDondur(K.head, _q.setFromAxisAngle(Y, kalan * 0.58));
    const by = govdeYaw + kalan; dunyadaDondur(K.head, _q.setFromAxisAngle(_v.set(Math.cos(by), 0, -Math.sin(by)), H.egim + vurgu + H.on * 0.35 + tit + nefes));
    elGeri = damp(elGeri, teyp && teypAcik ? 1 : 0, 6, dt);
    // eller: konuşurken seyrek, küçük hareket
    for (const e of eller) if (e.jest > 0) { e.sn += dt; const n = e.sn / e.sure; e.jest = n >= 1 ? 0 : Math.max(1e-3, Math.min(1, n / 0.28, (1 - n) / 0.34)); }
    if (konusuyor && (jestS -= dt) <= 0) { jestS = 3.2 + Math.random() * 4.5; const e = eller[Math.random() < 0.6 ? 1 : 0]; if (!e.jest) { e.tur = Math.floor(Math.random() * JEST.length); e.sn = 0; e.sure = 1.7 + Math.random() * 1.1; e.jest = 1e-3; } }
    kollar(soz_.seviye);
    yuzGuncelle(dt, by - yawH);
    dunyayaDon();
  }
  function yuzGuncelle(dt, fark) {
    const { damp, smoothstep } = THREE.MathUtils, m = yuz.m, d = soz_.duygu, a = yuz.acik;
    if ((yuz.kirp -= dt) < -0.27) yuz.kirp = 2 + Math.random() * 3.4;
    const kapak = smoothstep(-yuz.kirp, 0, 0.085) * (1 - smoothstep(-yuz.kirp, 0.12, 0.26));
    m.Mutlu = damp(m.Mutlu, d === 'mutlu' ? 0.7 - a * 0.25 : d ? 0 : 0.14, 3.5, dt); m.Uzgun = damp(m.Uzgun, d === 'uzgun' ? 0.7 : 0, 3, dt); m.Saskin = damp(m.Saskin, d === 'saskin' ? 0.8 : a * 0.15, 6, dt);
    m.Yuvarla = damp(m.Yuvarla, yuz.yuvarla * a * 0.8, 17, dt); m.Yay = damp(m.Yay, (1 - yuz.yuvarla) * a * (d === 'mutlu' ? 0.3 : 0.65), 17, dt); m.Bakis = damp(m.Bakis, sinir(-fark * 2.2, -0.85, 0.85), 14, dt); // göz başın önünden gider
    for (const { d: D, w } of morf) { if (D.Kirp !== undefined) w[D.Kirp] = kapak; for (const ad in m) if (D[ad] !== undefined) w[D[ad]] = ad === 'Bakis' || ad === 'Saskin' ? m[ad] * (1 - kapak) : m[ad]; }
    K.cene?.quaternion.copy(temel.get(K.cene)).multiply(_q.setFromAxisAngle(X, 0.131 * a));
  }

  return {
    uygun, kapi, hazirla, otur, kalk, teyp: teypGoster, guncelle,
    konus(seviye = 0, duygu = null) { soz_.seviye = sinir(+seviye || 0, 0, 1); soz_.duygu = duygu ?? null; },
    bak(nereye = null) { mod = nereye; if (nereye) hedefSec(nereye, nereye === 'sofor' ? 2.5 : 5); },
    get oturuyor() { return !!arac && !!kok.parent; },
    grup: kok, get deneme() { return { kemik: K, olcu, model, teyp, H, eller, JEST }; }, // deneme betiği
  };
}
