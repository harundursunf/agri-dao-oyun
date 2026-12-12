// Videodaki gibi kazı ocağı: kazı alanını üç yandan saran basamaklı toprak teraslar ve teras duvarlarına gömülü,
// küçük kürelerden yapılmış koyu kaya kümeleri.
// - terasKur(kazi): kazi.h'yi yükseltir; teraslar gerçek kazılabilir topraktır, küre zemin kendiliğinden kaplar.
//   Basamak yüzleri dik, sekiler ve en üst düzlük çimli; alttan üste toprak katmanları (taban = sanal tepe yüzeyi).
//   Açık taraf (+x, döküm alanı yönü) boştur; yayların uçları 20 m'de alçalıp rampa olur (hesapta en dik ~27°).
// - kayaKumeleriKur(kazi, THREE) → { grup, kaz(x, y, z, r, enCok), enYakin(x, y, z), guncelle(dt, engeller) }
//   Kaya = sık dizilmiş küreler (tek InstancedMesh). kaz: kova kesici kenarının r yakınındaki küreleri söker, hacmi
//   (m³) döndürür. Altı kazılan kaya düşer, yamaçtan yuvarlanır, başka kayaya çarpar, durunca yine oturur.
import * as THREE_ from './lib/three.module.js';
import { PROFIL } from './stiller/ortak.js';

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const gur = (x, z) => Math.sin(x * 0.083 + z * 0.031) * 0.5 + Math.sin(x * 0.027 - z * 0.071) * 0.5 + Math.sin(x * 0.19 + z * 0.23) * 0.2;
const gur2 = (x, z) => Math.sin(x * 0.31 - z * 0.17 + 1.3) * 0.6 + Math.sin(x * 0.11 + z * 0.43) * 0.4;

// Teras ölçüleri (m). Uzaklık: merkezden "yuvarlatılmış kare" (|dx|⁴+|dz|⁴)^¼; eksenlerde kenara en az ~10 m kalır.
export const OCAK = { TOPUK: 55, BASAMAK: 3, YUZ: 1.7, SEKI: 3.0, YUK: 2.3, SIRT: 3.0, ARKA: 8.5, PUR: 1.8 };
const P = OCAK.YUZ + OCAK.SEKI, UST = OCAK.BASAMAK * OCAK.YUK;
const SIRT_BAS = (OCAK.BASAMAK - 1) * P + OCAK.YUZ, ARKA_BAS = SIRT_BAS + OCAK.SIRT, SON = ARKA_BAS + OCAK.ARKA;

// açık taraf: +x yönünde dz ∈ [-12, 48] boş (döküm alanı ve giriş), 20 m'lik geçişte teraslar rampa olup biter
export const ocakMaske = (dx, dz) => 1 - smooth(20, 40, dx) * (1 - smooth(30, 50, Math.abs(dz - 18)));
const etekUzak = (dx, dz) => Math.pow(dx * dx * dx * dx + dz * dz * dz * dz, 0.25) + gur(dx, dz) * OCAK.PUR;
const sKaydir = (dx, dz) => 0.45 * gur2(dx * 0.9, dz * 0.9); // basamak çizgileri hafif dalgalı

// s: etekten dışa uzaklık → [yükseklik, sanal tepe (katman rengi için taban), yüz payı 0..1, seki payı 0..1]
function profil(s) {
  if (s <= -0.5 || s >= SON) return null;
  let h = 0, yuz = 0, seki = 0;
  if (s > 0) {
    if (s < SIRT_BAS) {
      const k = Math.min(OCAK.BASAMAK - 1, Math.floor(s / P)), f = s - k * P;
      h = k * OCAK.YUK + OCAK.YUK * smooth(0, OCAK.YUZ, f);
      if (f < OCAK.YUZ) yuz = Math.sin((Math.PI * f) / OCAK.YUZ); else seki = smooth(OCAK.YUZ, OCAK.YUZ + 0.5, f) * (1 - smooth(P - 0.35, P, f));
    } else if (s < ARKA_BAS) h = UST;
    else h = UST * (1 - smooth(ARKA_BAS, SON, s));
  }
  const T = s < SIRT_BAS ? Math.max(h, UST * smooth(-0.5, OCAK.YUZ * 1.3, s)) : h;
  return [h, T, yuz, seki];
}

// merkezden aci yönünde, etekten s uzaklıktaki nokta (kaya ve ağaç yerleşimi için)
export function ocakNoktasi(cx, cz, aci, s) {
  const c = Math.cos(aci), n = Math.sin(aci), taban = Math.pow(c ** 4 + n ** 4, 0.25);
  let r = (OCAK.TOPUK + s) / taban;
  for (let t = 0; t < 5; t++) { const dx = r * c, dz = r * n; r = (OCAK.TOPUK + s - gur(dx, dz) * OCAK.PUR + sKaydir(dx, dz)) / taban; }
  return { x: cx + r * c, z: cz + r * n, maske: ocakMaske(r * c, r * n) };
}

export function terasKur(kazi) {
  if (kazi.teras) return kazi.teras;
  const cx = (kazi.x0 + kazi.x1) / 2, cz = (kazi.z0 + kazi.z1) / 2, n = kazi.nx;
  for (let j = 1; j < kazi.nz - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i;
    if (kazi.sabit[k]) continue;
    const dx = kazi.x0 + i * kazi.adim - cx, dz = kazi.z0 + j * kazi.adim - cz;
    const m = ocakMaske(dx, dz);
    if (m < 0.003) continue;
    const s = etekUzak(dx, dz) - OCAK.TOPUK - sKaydir(dx, dz);
    const p = profil(s);
    if (!p) continue;
    const [h, T, yuz, seki] = p;
    // pürüz: sekide hafif tümsek, yüzde topak topak çıkıntı, tepede yumuşak dalga
    const pur = (0.1 * gur(dx * 2.3 + 5, dz * 2.3) + 0.07 * (hash(i, j) - 0.5)) * Math.min(1, h) + yuz * 0.2 * gur2(dx * 1.9 + 3, dz * 1.9 - 7);
    const ek = Math.max(0, h * m + pur);
    if (ek < 0.005 && T * m < 0.005) continue;
    kazi.h[k] += ek;
    kazi.taban[k] += s >= SIRT_BAS ? ek : Math.min(Math.max(ek, T * m), ek + 2.1); // katman en çok 2,1 m: duvarlar kızıl-kahve, alttaki gri kaya kuşağı yok
    if (ek > 0.05) {
      kazi.islak[k] *= 0.25; // teras duvarları kuru
      const c0 = kazi.cim[k];
      if (s >= SIRT_BAS) kazi.cim[k] = Math.max(c0, 0.35 + 0.6 * smooth(-0.3, 0.35, gur(dx * 0.7 + 3, dz * 0.7))); // tepe çimli (yer yer toprak)
      else kazi.cim[k] = seki * 0.9 * smooth(-0.15, 0.45, gur(dx * 1.1 + 9, dz * 1.1 + 2)) * (1 - yuz); // sekide çim lekeleri, yüz çıplak
    }
  }
  kazi.cimSurum = (kazi.cimSurum ?? 0) + 1;
  kazi._topSurum = (kazi._topSurum ?? 0) + 1;
  kazi._yaz(0, 0, n - 1, kazi.nz - 1);
  kazi._normalYaz?.(0, 0, n - 1, kazi.nz - 1);
  kazi.teras = { cx, cz, ...OCAK, P, UST, SIRT_BAS, SON };
  return kazi.teras;
}

// ---------------------------------------------------------------------------------------------------------------
// Küre kümesi kayalar
const KAYA_RENK = ['#2b3341', '#333c4b', '#3b4454', '#262d39'];

export function kayaKumeleriKur(kazi, THREE = THREE_) {
  const mobil = !!(PROFIL.mobil || kazi.mobil);
  const t = kazi.teras ?? terasKur(kazi);
  const grup = new THREE.Group();
  grup.name = 'santiye_kayalar';
  const zemin = (x, z) => kazi.y(x, z) + (kazi.mesh?.position.y ?? 0); // kazı ağı dünyada biraz kaldırılmış olabilir
  // tohumlu rastgele (her açılışta aynı yerleşim)
  let tohum = 20261212;
  const rnd = () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };

  // 1) yerleşim: teras eteğinde ya da ilk sekide 2–3'lü sıralar, yarısı duvara gömülü
  const KUME = mobil ? [2, 2, 2, 3] : [3, 2, 3, 2, 3, 2, 2];
  const S = mobil ? 0.21 : 0.18; // küre yarıçapı (telefonda biraz iri: kaya başına ~70 küre)
  const kayalar = [];
  const kullanilan = [];
  for (const adet of KUME) {
    let a0 = 0, deneme = 0;
    do { a0 = rnd() * Math.PI * 2; deneme++; } while (deneme < 40 && (ocakNoktasi(t.cx, t.cz, a0, 0).maske < 0.97 || kullanilan.some((u) => Math.abs(Math.atan2(Math.sin(u - a0), Math.cos(u - a0))) < 0.32)));
    kullanilan.push(a0);
    const sKat = rnd() < 0.7 ? 0 : t.P; // etek ya da ilk seki
    let a = a0;
    for (let q = 0; q < adet; q++) {
      const R = (mobil ? 0.85 : 0.95) + rnd() * (mobil ? 0.25 : 0.4);
      const ic = ocakNoktasi(t.cx, t.cz, a, sKat + R * 0.25), on = ocakNoktasi(t.cx, t.cz, a, sKat - R * 0.6);
      if (ic.maske > 0.95) {
        const yOn = zemin(on.x, on.z), c = new THREE.Vector3(ic.x, yOn + R * 0.62, ic.z);
        kayalar.push({ R, c, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28)), v: new THREE.Vector3(), mod: 0, ofs: Math.max(-0.6, Math.min(0.85, (c.y - zemin(c.x, c.z)) / R)), kirli: true, sakin: 0 });
      }
      const r = Math.hypot(ic.x - t.cx, ic.z - t.cz);
      a += (R * 2.15 + 0.25 + rnd() * 0.9) / r;
    }
  }

  // 2) küreler: yüzey merkezli kübik kafes (FCC), kaya küresinin içinde kalanlar; hafif oynatılmış
  const off = [], rad = [], ait = [];
  const ARA = S * 2 * 0.97, K = ARA / Math.SQRT2;
  for (let b = 0; b < kayalar.length; b++) {
    const k = kayalar[b]; k.bas = rad.length;
    const N = Math.ceil(k.R / K) + 1;
    for (let x = -N; x <= N; x++) for (let y = -N; y <= N; y++) for (let z = -N; z <= N; z++) {
      if ((x + y + z) & 1) continue;
      const px = x * K + (rnd() - 0.5) * S * 0.18, py = y * K + (rnd() - 0.5) * S * 0.18, pz = z * K + (rnd() - 0.5) * S * 0.18;
      if (Math.hypot(px, py, pz) > k.R - S * 0.45) continue;
      off.push(px, py, pz); rad.push(S * (0.92 + rnd() * 0.18)); ait.push(b);
    }
    k.adet = rad.length - k.bas; k.kalan = k.adet;
    k.birim = ((4 / 3) * Math.PI * k.R ** 3) / Math.max(1, k.adet); // bir kürenin taşıdığı hacim (m³)
  }
  const TOPLAM = rad.length, OFF = new Float32Array(off), RAD = new Float32Array(rad), CANLI = new Uint8Array(TOPLAM).fill(1);
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0.04 });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, TOPLAM));
  Object.assign(mesh, { name: 'santiye_kaya_kure', castShadow: !mobil, receiveShadow: true, frustumCulled: false });
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const renk = new THREE.Color(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _bir = new THREE.Quaternion();
  for (let q = 0; q < TOPLAM; q++) {
    const k = kayalar[ait[q]], d = Math.hypot(OFF[q * 3], OFF[q * 3 + 1], OFF[q * 3 + 2]) / k.R;
    renk.set(KAYA_RENK[(q * 7 + ait[q]) % KAYA_RENK.length]).multiplyScalar(0.8 + rnd() * 0.35 + d * 0.12);
    mesh.setColorAt(q, renk);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  grup.add(mesh);

  function kayaYaz(k) {
    for (let q = k.bas; q < k.bas + k.adet; q++) {
      if (!CANLI[q]) continue;
      _p.set(OFF[q * 3], OFF[q * 3 + 1], OFF[q * 3 + 2]).applyQuaternion(k.q).add(k.c);
      _m.compose(_p, _bir, _s.setScalar(RAD[q]));
      mesh.setMatrixAt(q, _m);
    }
    mesh.instanceMatrix.addUpdateRange(k.bas * 16, k.adet * 16);
    mesh.instanceMatrix.needsUpdate = true;
    k.kirli = false;
  }
  for (const k of kayalar) kayaYaz(k);

  // sökülen küreler kova ağzına doğru küçülerek gider (0,22 sn)
  const gidenler = [];
  function sil(q, k, x, y, z) {
    CANLI[q] = 0; k.kalan--;
    _p.set(OFF[q * 3], OFF[q * 3 + 1], OFF[q * 3 + 2]).applyQuaternion(k.q).add(k.c);
    gidenler.push({ q, x0: _p.x, y0: _p.y, z0: _p.z, x, y, z, s: RAD[q], t: 0 });
  }

  const _v = new THREE.Vector3(), _qi = new THREE.Quaternion();
  // kova kesici kenarı (x, y, z) çevresinde r içindeki küreleri söker; en çok `enCok` m³. Sökülen hacmi döndürür.
  function kaz(x, y, z, r = 0.6, enCok = Infinity) {
    let hacim = 0;
    for (const k of kayalar) {
      if (!k.kalan || hacim >= enCok) continue;
      const dx = x - k.c.x, dy = y - k.c.y, dz = z - k.c.z;
      if (dx * dx + dy * dy + dz * dz > (k.R + r) ** 2) continue;
      _v.set(dx, dy, dz).applyQuaternion(_qi.copy(k.q).invert());
      const aday = [];
      for (let q = k.bas; q < k.bas + k.adet; q++) {
        if (!CANLI[q]) continue;
        const ex = OFF[q * 3] - _v.x, ey = OFF[q * 3 + 1] - _v.y, ez = OFF[q * 3 + 2] - _v.z, d2 = ex * ex + ey * ey + ez * ez;
        if (d2 < (r + RAD[q]) ** 2) aday.push([d2, q]);
      }
      aday.sort((a, b) => a[0] - b[0]); // yakından uzağa
      for (const [, q] of aday) { if (hacim >= enCok) break; sil(q, k, x, y, z); hacim += k.birim; }
      if (k.kalan && k.kalan < k.adet * 0.18) { // kalan kırıntılar da kovaya gelir (havada asılı küre kalmasın)
        for (let q = k.bas; q < k.bas + k.adet; q++) if (CANLI[q]) { sil(q, k, x, y, z); hacim += k.birim; }
      }
      if (k.mod === 0 && k.kalan < k.adet * 0.65) { k.mod = 1; k.omur = 0; } // yarıdan çoğu söküldü: gevşedi, kendi ağırlığıyla oturur
      k.kirli = true;
    }
    return hacim;
  }
  // en yakın kaya yüzeyine uzaklık (m; kaya yoksa Infinity) — kova kayaya değdi mi?
  function enYakin(x, y, z) {
    let en = Infinity;
    for (const k of kayalar) if (k.kalan) en = Math.min(en, Math.hypot(x - k.c.x, y - k.c.y, z - k.c.z) - k.R * Math.cbrt(k.kalan / k.adet));
    return en;
  }

  const _n = new THREE.Vector3(), _w = new THREE.Vector3();
  function zeminNormal(x, z, hedef) {
    const e = 0.6;
    return hedef.set(zemin(x - e, z) - zemin(x + e, z), 2 * e, zemin(x, z - e) - zemin(x, z + e)).normalize();
  }
  let sira = 0;
  function guncelle(dt, engeller = null) {
    dt = Math.min(dt, 0.05);
    // sökülen küreler
    if (gidenler.length) {
      for (let i = gidenler.length - 1; i >= 0; i--) {
        const g = gidenler[i]; g.t += dt / 0.22;
        const u = Math.min(1, g.t), e = u * u;
        _p.set(g.x0 + (g.x - g.x0) * e, g.y0 + (g.y - g.y0) * e, g.z0 + (g.z - g.z0) * e);
        _m.compose(_p, _bir, _s.setScalar(u >= 1 ? 0 : g.s * (1 - u * 0.85)));
        mesh.setMatrixAt(g.q, _m);
        mesh.instanceMatrix.addUpdateRange(g.q * 16, 16);
        mesh.instanceMatrix.needsUpdate = true;
        if (u >= 1) gidenler.splice(i, 1);
      }
    }
    // destek denetimi (sırayla, karede 2 kaya): altı kazılan kaya düşer
    for (let n = 0; n < 2 && kayalar.length; n++) {
      const k = kayalar[sira++ % kayalar.length];
      if (!k.kalan || k.mod === 1) continue;
      const g = zemin(k.c.x, k.c.z);
      if (k.c.y - g > k.R * (k.mod === 0 ? 1.0 : 0.95) + 0.05) { k.mod = 1; k.omur = 0; }
    }
    // makine gövdeleri gevşek kayaları iter
    if (engeller) for (const e of engeller) for (const k of kayalar) {
      if (!k.kalan || k.mod === 0) continue;
      const dx = k.c.x - e.x, dz = k.c.z - e.z, d = Math.hypot(dx, dz), en = e.r + k.R * 0.9;
      if (d < en && d > 1e-4) { k.c.x += (dx / d) * (en - d); k.c.z += (dz / d) * (en - d); k.v.x += (dx / d) * 1.5; k.v.z += (dz / d) * 1.5; if (k.mod !== 1) k.omur = 0; k.mod = 1; k.kirli = true; }
    }
    // yuvarlanan kayalar
    for (const k of kayalar) {
      if (!k.kalan || k.mod !== 1) continue;
      const Rk = k.R * Math.cbrt(k.kalan / k.adet);
      for (let a = 0; a < 2; a++) {
        const h = dt / 2;
        k.v.y -= 9.81 * h;
        _w.copy(k.v).multiplyScalar(h); k.c.add(_w);
        const hedefY = zemin(k.c.x, k.c.z) + Rk * k.ofs, pen = hedefY - k.c.y;
        if (pen > 0) {
          zeminNormal(k.c.x, k.c.z, _n);
          k.c.y += pen;
          const vn = k.v.dot(_n);
          if (vn < 0) k.v.addScaledVector(_n, -1.25 * vn); // sekme katsayısı 0,25
          k.v.multiplyScalar(1 - Math.min(0.6, (1.6 + Math.max(0, k.omur - 4) * 1.5) * h)); // yuvarlanma sürtünmesi (uzun süre kıpırdayan kaya yavaş yavaş durur)
          // yuvarlanma dönüşü: ω = n × v / R
          _w.crossVectors(_n, k.v); const w = _w.length();
          if (w > 1e-4) { _q1.setFromAxisAngle(_w.multiplyScalar(1 / w), (w / Rk) * h); k.q.premultiply(_q1); }
          if (k.v.lengthSq() > 0.04) k.ofs += (0.85 - k.ofs) * Math.min(1, h * 1.5); // hareket ettikçe topraktan sıyrılır
          const v2 = k.v.lengthSq();
          if ((v2 < 0.09 && _n.y > 0.85) || v2 < 0.012) k.sakin += h; else k.sakin = 0; // düzde yavaşladı ya da dik çukurda sıkıştı
        } else k.sakin = 0;
      }
      k.omur = (k.omur ?? 0) + dt;
      if (k.sakin > 0.6 || k.omur > 14) { k.mod = 2; k.v.set(0, 0, 0); k.sakin = 0; k.omur = 0; }
      if (!kazi.icinde(k.c.x, k.c.z, 1)) { k.c.x = Math.min(kazi.x1 - 1, Math.max(kazi.x0 + 1, k.c.x)); k.c.z = Math.min(kazi.z1 - 1, Math.max(kazi.z0 + 1, k.c.z)); k.v.x = k.v.z = 0; }
      k.kirli = true;
    }
    // kaya–kaya çarpışması
    for (let i = 0; i < kayalar.length; i++) {
      const a = kayalar[i];
      if (!a.kalan || a.mod !== 1) continue;
      for (let j = 0; j < kayalar.length; j++) {
        const b = kayalar[j];
        if (i === j || !b.kalan) continue;
        _w.subVectors(a.c, b.c); const d = _w.length(), en = (a.R * Math.cbrt(a.kalan / a.adet) + b.R * Math.cbrt(b.kalan / b.adet)) * 0.92;
        if (d >= en || d < 1e-4) continue;
        _w.multiplyScalar(1 / d);
        // esnek olmayan çarpışma: iç içe geçme kısmen düzeltilir, yaklaşma hızı sönümlenir (enerji eklenmez)
        const ikisi = b.mod === 1, vr = _w.dot(a.v) - (ikisi ? _w.dot(b.v) : 0);
        a.c.addScaledVector(_w, (en - d) * (ikisi ? 0.4 : 0.8));
        if (ikisi) b.c.addScaledVector(_w, -(en - d) * 0.4);
        if (vr < 0) {
          if (b.mod === 0) a.v.addScaledVector(_w, -vr); // gömülü kaya duvar gibi
          else { a.v.addScaledVector(_w, -vr * 0.5); b.v.addScaledVector(_w, vr * 0.5); if (b.mod === 2 && vr < -0.6) { b.mod = 1; b.omur = 0; } }
          a.v.multiplyScalar(0.9); if (ikisi) b.v.multiplyScalar(0.9);
        }
        a.kirli = true; b.kirli = true;
      }
    }
    for (const k of kayalar) if (k.kirli && k.kalan) kayaYaz(k);
  }

  return { grup, kayalar, kaz, enYakin, guncelle, mesh };
}
