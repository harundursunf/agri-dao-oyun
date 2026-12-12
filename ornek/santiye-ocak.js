// Videodaki gibi kazı ocağı: kazı alanını üç yandan saran basamaklı toprak teraslar ve teras duvarlarına gömülü,
// küçük kürelerden yapılmış koyu bazalt kayalar.
// - terasKur(kazi): kazi.h'yi yükseltir; teraslar gerçek kazılabilir topraktır, küre zemin kendiliğinden kaplar.
//   Basamak yüzleri dik, sekiler ve en üst düzlük çimli; alttan üste toprak katmanları (taban = sanal tepe yüzeyi).
//   Açık taraf (+x, döküm alanı yönü) boştur. Batı ve kuzeyde tabandan tepeye 7 m genişliğinde, 13° eğimli rampa.
// - kayaKumeleriKur(kazi, THREE) → { grup, kaz, enYakin, engelMi, kavra, tasi, birak, hacim, kasaHacim, guncelle }
//   Kaya = sık dizilmiş küreler (tek InstancedMesh). kaz: kova kesici kenarının r yakınındaki küreleri söker, hacmi
//   (m³) döndürür. Altı kazılan kaya düşer, yamaçtan yuvarlanır, başka kayaya çarpar, durunca yine oturur.
//   engelMi: büyük kaya makineyi durdurur. kavra/tasi/birak: kova kayayı tek parça taşır, kamyon kasasına bırakır;
//   kasadaki kaya damper kalkınca kayıp dökülür (guncelle'nin dönüşündeki dokulen m³).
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

// Rampalar: tabandan en üst düzlüğe çapraz çıkan düz yol (7 m geniş, 13°), basamakları keser ya da doldurur; tepede
// 7 m'lik düz sahanlık. İki yanında 3 m'lik omuz terasa karışır. Makine tırmanma sınırı (30°) ve gömülme denetimine uyar.
const RAMPA = { W: 7, OMUZ: 3, EGIM: Math.tan((13 * Math.PI) / 180), SAHANLIK: 7, BAS_S: -3 };
function rampaKur(cx, cz, aci, yon) {
  const L = UST / RAMPA.EGIM, A = ocakNoktasi(cx, cz, aci, RAMPA.BAS_S);
  let B = null, enIyi = Infinity;
  for (let d = 0.15; d < 1.2; d += 0.01) { // bitiş açısı: AB uzunluğu L olacak biçimde
    const b = ocakNoktasi(cx, cz, aci + yon * d, SIRT_BAS + 1.5), f = Math.abs(Math.hypot(b.x - A.x, b.z - A.z) - L);
    if (f < enIyi) { enIyi = f; B = b; }
  }
  const ux = (B.x - A.x) / L, uz = (B.z - A.z) / L;
  return { ax: A.x, az: A.z, ux, uz, L, maske: Math.min(A.maske, B.maske) };
}
// (x, z) noktasının rampa şeridine (omuz dahil) uzaklığı; içindeyse 0
export function rampaUzak(teras, x, z) {
  let en = Infinity;
  for (const r of teras?.rampalar ?? []) {
    const rx = x - r.ax, rz = z - r.az, t = rx * r.ux + rz * r.uz, q = Math.abs(-rx * r.uz + rz * r.ux);
    const boy = r.L + RAMPA.SAHANLIK, dt = t < 0 ? -t : t > boy ? t - boy : 0, dq = Math.max(0, q - RAMPA.W / 2 - RAMPA.OMUZ);
    en = Math.min(en, Math.hypot(dt, dq));
  }
  return en;
}
function rampaYuk(r, x, z) { // → [yol yüksekliği, karışım ağırlığı 0..1] ya da null
  const rx = x - r.ax, rz = z - r.az, t = rx * r.ux + rz * r.uz, q = Math.abs(-rx * r.uz + rz * r.ux);
  const boy = r.L + RAMPA.SAHANLIK;
  if (t < -2 || t > boy + RAMPA.OMUZ || q > RAMPA.W / 2 + RAMPA.OMUZ) return null;
  const w = smooth(RAMPA.W / 2 + RAMPA.OMUZ, RAMPA.W / 2, q) * smooth(boy + RAMPA.OMUZ, boy, t) * smooth(-2, 0, t);
  return [UST * Math.min(1, Math.max(0, t / r.L)), w];
}

export function terasKur(kazi) {
  if (kazi.teras) return kazi.teras;
  const cx = (kazi.x0 + kazi.x1) / 2, cz = (kazi.z0 + kazi.z1) / 2, n = kazi.nx;
  // batı ve kuzey yanında birer rampa (açık taraftan uzak, makinelerin olduğu merkeze bakan yüzde)
  const rampalar = [rampaKur(cx, cz, Math.PI + 0.35, -1), rampaKur(cx, cz, -Math.PI / 2 - 0.3, 1)].filter((r) => r.maske > 0.95);
  for (let j = 1; j < kazi.nz - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i;
    if (kazi.sabit[k]) continue;
    const x = kazi.x0 + i * kazi.adim, z = kazi.z0 + j * kazi.adim, dx = x - cx, dz = z - cz;
    const m = ocakMaske(dx, dz);
    let ek = 0, tb = 0, s = -1, yuz = 0, seki = 0;
    if (m >= 0.003) {
      s = etekUzak(dx, dz) - OCAK.TOPUK - sKaydir(dx, dz);
      const p = profil(s);
      if (p) {
        const [h, T, yz, sk] = p; yuz = yz; seki = sk;
        // pürüz: sekide hafif tümsek, yüzde topak topak çıkıntı, tepede yumuşak dalga
        const pur = (0.1 * gur(dx * 2.3 + 5, dz * 2.3) + 0.07 * (hash(i, j) - 0.5)) * Math.min(1, h) + yuz * 0.2 * gur2(dx * 1.9 + 3, dz * 1.9 - 7);
        ek = Math.max(0, h * m + pur);
        tb = s >= SIRT_BAS ? ek : Math.min(Math.max(ek, T * m), ek + 2.1); // katman en çok 2,1 m: duvarlar kızıl-kahve, gri kaya kuşağı yok
      }
    }
    let yol = 0;
    for (const r of rampalar) {
      const ry = rampaYuk(r, x, z);
      if (!ry || ry[1] <= yol) continue;
      yol = ry[1]; ek = ek + (ry[0] - ek) * ry[1]; tb = tb + (ek + 0.8 - tb) * ry[1]; // yol yüzeyi sıkışmış alt toprak
    }
    if (ek < 0.005 && tb < 0.005) continue;
    kazi.h[k] += ek;
    kazi.taban[k] += Math.max(tb, ek);
    if (ek > 0.05 || yol > 0) {
      kazi.islak[k] *= 0.25; // teras duvarları kuru
      let cim = kazi.cim[k]; // taban (s ≤ 0): olduğu gibi
      if (s >= SIRT_BAS) cim = Math.max(cim, 0.35 + 0.6 * smooth(-0.3, 0.35, gur(dx * 0.7 + 3, dz * 0.7))); // tepe çimli (yer yer toprak)
      else if (s > 0) cim = seki * 0.9 * smooth(-0.15, 0.45, gur(dx * 1.1 + 9, dz * 1.1 + 2)) * (1 - yuz); // sekide çim lekeleri, yüz çıplak
      kazi.cim[k] = cim * (1 - yol); // yolda çim yok
    }
  }
  kazi.cimSurum = (kazi.cimSurum ?? 0) + 1;
  kazi._topSurum = (kazi._topSurum ?? 0) + 1;
  kazi._yaz(0, 0, n - 1, kazi.nz - 1);
  kazi._normalYaz?.(0, 0, n - 1, kazi.nz - 1);
  kazi.teras = { cx, cz, ...OCAK, P, UST, SIRT_BAS, SON, rampalar };
  return kazi.teras;
}

// ---------------------------------------------------------------------------------------------------------------
// Küre kümesi kayalar. Kaya durumu (mod): 0 gömülü · 1 yuvarlanıyor · 2 duruyor · 3 kovada · 4 kamyon kasasında
const KAYA_RENK = ['#2e3033', '#35373a', '#3b3d40', '#3a3530', '#302d2a']; // bazalt: koyu gri, yer yer kahve
const KASA = { x: 1.13, z0: 0.1, z1: 4.33, taban: 0.19 }; // kamyon damper kasası iç ölçüsü (damper yerel ekseni; menteşe z=0, ön duvar z≈4,4)

export function kayaKumeleriKur(kazi, THREE = THREE_) {
  const mobil = !!(PROFIL.mobil || kazi.mobil);
  const t = kazi.teras ?? terasKur(kazi);
  const grup = new THREE.Group();
  grup.name = 'santiye_kayalar';
  const zemin = (x, z) => kazi.y(x, z) + (kazi.mesh?.position.y ?? 0); // kazı ağı dünyada biraz kaldırılmış olabilir
  // tohumlu rastgele (her açılışta aynı yerleşim)
  let tohum = 20261212;
  const rnd = () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };

  // 1) yerleşim: teras eteğinde ya da ilk sekide 2–3'lü sıralar, yarısı duvara gömülü; rampalardan uzak
  const KUME = mobil ? [2, 2, 2, 3] : [3, 2, 3, 2, 3, 2, 2];
  const S = mobil ? 0.21 : 0.18; // küre yarıçapı
  const kayalar = [];
  const kullanilan = [];
  const uygun = (a) => { const nk = ocakNoktasi(t.cx, t.cz, a, 0); return nk.maske >= 0.97 && rampaUzak(t, nk.x, nk.z) > 6; };
  for (const adet of KUME) {
    let a0 = 0, deneme = 0;
    do { a0 = rnd() * Math.PI * 2; deneme++; } while (deneme < 60 && (!uygun(a0) || kullanilan.some((u) => Math.abs(Math.atan2(Math.sin(u - a0), Math.cos(u - a0))) < 0.32)));
    kullanilan.push(a0);
    const sKat = rnd() < 0.7 ? 0 : t.P; // etek ya da ilk seki
    let a = a0;
    for (let q = 0; q < adet; q++) {
      const R = (mobil ? 0.85 : 0.95) + rnd() * (mobil ? 0.25 : 0.4);
      const ic = ocakNoktasi(t.cx, t.cz, a, sKat + R * 0.25), on = ocakNoktasi(t.cx, t.cz, a, sKat - R * 0.6);
      if (ic.maske > 0.95 && rampaUzak(t, ic.x, ic.z) > R + 4) {
        const yOn = zemin(on.x, on.z), c = new THREE.Vector3(ic.x, yOn + R * 0.62, ic.z);
        kayalar.push({ R, c, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28)), v: new THREE.Vector3(), mod: 0, ofs: Math.max(-0.6, Math.min(0.85, (c.y - zemin(c.x, c.z)) / R)), kirli: true, sakin: 0, omur: 0 });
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
  const geo = new THREE.IcosahedronGeometry(1, mobil ? 0 : 1); // telefonda 20 üçgen
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0.02, flatShading: mobil });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, TOPLAM));
  Object.assign(mesh, { name: 'santiye_kaya_kure', castShadow: !mobil, receiveShadow: true, frustumCulled: false });
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const renk = new THREE.Color(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _bir = new THREE.Quaternion();
  for (let q = 0; q < TOPLAM; q++) {
    const k = kayalar[ait[q]], d = Math.hypot(OFF[q * 3], OFF[q * 3 + 1], OFF[q * 3 + 2]) / k.R;
    renk.set(KAYA_RENK[(q * 7 + ait[q]) % KAYA_RENK.length]).multiplyScalar(0.82 + rnd() * 0.32 + d * 0.1);
    mesh.setColorAt(q, renk);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  grup.add(mesh);

  const yaricap = (k) => k.R * Math.cbrt(k.kalan / k.adet); // söküldükçe küçülen etkin yarıçap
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
  const uyandir = (k) => { if (k.mod !== 1) k.omur = 0; k.mod = 1; };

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
      if (!k.kalan || k.mod >= 3 || hacim >= enCok) continue;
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
      if (k.mod === 0 && k.kalan < k.adet * 0.65) uyandir(k); // yarıdan çoğu söküldü: gevşedi, kendi ağırlığıyla oturur
      k.kirli = true;
    }
    return hacim;
  }
  // en yakın kaya yüzeyine uzaklık (m; içindeyse eksi; kaya yoksa Infinity). Kovadaki ve kasadaki kayalar sayılmaz.
  function enYakin(x, y, z) {
    let en = Infinity;
    for (const k of kayalar) if (k.kalan && k.mod < 3) en = Math.min(en, Math.hypot(x - k.c.x, y - k.c.y, z - k.c.z) - yaricap(k));
    return en;
  }
  // makine engeli: (x, z) merkezli r yarıçaplı çember büyük bir kayaya (yarıdan fazlası duran, zeminden çıkıntılı) giriyor mu?
  // → null ya da { nx, nz, derinlik, id }: çemberi kayanın dışına itecek birim yön ve gereken mesafe (en derini)
  function engelMi(x, z, r) {
    let en = null;
    for (let i = 0; i < kayalar.length; i++) {
      const k = kayalar[i];
      if (!k.kalan || k.mod >= 3 || k.kalan < k.adet * 0.5) continue;
      const Rk = yaricap(k);
      if (k.c.y + Rk < zemin(k.c.x, k.c.z) + 0.35) continue; // toprağa gömülmüş, çıkıntı yok
      const dx = x - k.c.x, dz = z - k.c.z, d = Math.hypot(dx, dz), sinir = r + Rk * 0.95;
      if (d >= sinir) continue;
      const derinlik = sinir - d;
      if (!en || derinlik > en.derinlik) en = d > 1e-4 ? { nx: dx / d, nz: dz / d, derinlik, id: i } : { nx: 1, nz: 0, derinlik, id: i };
    }
    return en;
  }

  // ---- tek parça taşıma: kavra → (her karede) tasi → birak (kasa üstündeyse kasaya oturur)
  // kavra: kova (x, y, z) noktasına yüzeyi r içinde olan, yarıçapı enBuyukR'yi aşmayan kayayı kovaya alır → kimlik ya da -1
  function kavra(x, y, z, r = 0.6, enBuyukR = 1.45) {
    let en = Infinity, id = -1;
    for (let i = 0; i < kayalar.length; i++) {
      const k = kayalar[i];
      if (!k.kalan || k.mod >= 3) continue;
      const Rk = yaricap(k), d = Math.hypot(x - k.c.x, y - k.c.y, z - k.c.z) - Rk;
      if (d < r && Rk <= enBuyukR && d < en) { en = d; id = i; }
    }
    if (id >= 0) { const k = kayalar[id]; k.mod = 3; k.hedef = k.c.clone(); k.v.set(0, 0, 0); k.kasa = null; }
    return id;
  }
  // tasi: kovadaki kayanın merkezinin gideceği dünya noktası (her karede; kaya 0,1 sn içinde yumuşakça yetişir)
  function tasi(id, x, y, z) { const k = kayalar[id]; if (k?.mod === 3) k.hedef.set(x, y, z); }
  // birak: kova açılınca. kamyon (model ya da damper nesnesi) verilir ve kaya kasanın üstündeyse kasaya düşer → 'kasa';
  // değilse elde edilen hızla yere düşer → 'yer'. Geçersizse null.
  function birak(id, kamyon = null) {
    const k = kayalar[id];
    if (!k || k.mod !== 3) return null;
    const damper = kamyon?.damper ?? kamyon?.model?.damper ?? (kamyon?.isObject3D ? kamyon : null);
    if (damper) {
      damper.updateWorldMatrix(true, false);
      const lp = damper.worldToLocal(k.c.clone());
      if (Math.abs(lp.x) < KASA.x + 0.4 && lp.z > KASA.z0 - 0.3 && lp.z < KASA.z1 + 0.3 && lp.y > KASA.taban - 0.6 && lp.y < KASA.taban + 5) {
        damper.getWorldQuaternion(_q1);
        Object.assign(k, { mod: 4, kasa: damper, lp, lv: new THREE.Vector3(), qYerel: _q1.clone().invert().multiply(k.q) });
        return 'kasa';
      }
    }
    if (k.v.length() > 4) k.v.setLength(4);
    k.ofs = 0.85; k.omur = 0; k.mod = 1;
    return 'yer';
  }
  const hacim = (id) => { const k = kayalar[id]; return k ? (4 / 3) * Math.PI * yaricap(k) ** 3 : 0; };
  // kasadaki kayaların toplam hacmi (m³); damper verilirse yalnız o kamyonunki
  const kasaHacim = (kamyon = null) => {
    const d = kamyon?.damper ?? kamyon?.model?.damper ?? kamyon;
    return kayalar.reduce((t, k, i) => t + (k.kalan && k.mod === 4 && (!d || k.kasa === d) ? hacim(i) : 0), 0);
  };

  const _n = new THREE.Vector3(), _w = new THREE.Vector3(), _g = new THREE.Vector3(), _dq = new THREE.Quaternion();
  function zeminNormal(x, z, hedef) {
    const e = 0.6;
    return hedef.set(zemin(x - e, z) - zemin(x + e, z), 2 * e, zemin(x, z - e) - zemin(x, z + e)).normalize();
  }
  // kasadaki kaya: damper yerel ekseninde yerçekimi, taban/duvar, sürtünme; damper kalkıp arka kapak açılınca kayıp düşer
  function kasaAdim(k, dt) {
    const d = k.kasa, Rk = yaricap(k);
    d.updateWorldMatrix(true, false); d.getWorldQuaternion(_dq);
    _g.set(0, -9.81, 0).applyQuaternion(_qi.copy(_dq).invert());
    k.lv.addScaledVector(_g, dt); k.lp.addScaledVector(k.lv, dt);
    const tabanY = KASA.taban + Rk * 0.92;
    if (k.lp.y <= tabanY) {
      k.lp.y = tabanY; if (k.lv.y < 0) k.lv.y = 0;
      const gt = Math.hypot(_g.x, _g.z), gn = Math.max(0.01, -_g.y);
      if (gt < 0.42 * gn) { k.lv.x = 0; k.lv.z = 0; } // durgun sürtünme: damper ~23°'den az eğikse kaymaz
      else k.lv.multiplyScalar(1 - Math.min(0.5, 2 * dt));
    }
    const xs = Math.max(0, KASA.x - Rk * 0.95);
    if (Math.abs(k.lp.x) > xs) { k.lp.x = Math.sign(k.lp.x) * xs; k.lv.x = 0; }
    const on = Math.max(KASA.z0 + 0.5, KASA.z1 - Rk * 0.95);
    if (k.lp.z > on) { k.lp.z = on; k.lv.z = Math.min(0, k.lv.z); }
    const kapakAcik = -d.rotation.x > 0.3;
    if (!kapakAcik) { const ar = Math.min(on, KASA.z0 + Rk * 0.95); if (k.lp.z < ar) { k.lp.z = ar; k.lv.z = Math.max(0, k.lv.z); } }
    else if (k.lp.z < -Rk * 0.25) { // kasadan çıktı: dünyaya geç
      k.c.copy(k.lp); d.localToWorld(k.c);
      k.v.copy(k.lv).applyQuaternion(_dq);
      k.q.copy(_dq).multiply(k.qYerel);
      Object.assign(k, { mod: 1, kasa: null, ofs: 0.85, omur: 0, sakin: 0 });
      return true;
    }
    k.c.copy(k.lp); d.localToWorld(k.c);
    k.q.copy(_dq).multiply(k.qYerel);
    k.kirli = true;
    return false;
  }
  let sira = 0;
  const sonuc = { dokulen: 0, x: 0, z: 0 };
  // guncelle(dt, engeller?) → { dokulen: bu karede kasadan dökülen kaya hacmi (m³), x, z: döküldüğü yer }
  function guncelle(dt, engeller = null) {
    dt = Math.min(dt, 0.05);
    sonuc.dokulen = 0;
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
    // kovadaki ve kasadaki kayalar
    for (let i = 0; i < kayalar.length; i++) {
      const k = kayalar[i];
      if (!k.kalan) continue;
      if (k.mod === 3) {
        _w.copy(k.c); k.c.lerp(k.hedef, Math.min(1, dt * 14));
        k.v.subVectors(k.c, _w).multiplyScalar(1 / Math.max(dt, 1e-3));
        k.kirli = true;
      } else if (k.mod === 4 && kasaAdim(k, dt)) { sonuc.dokulen += hacim(i); sonuc.x = k.c.x; sonuc.z = k.c.z; }
    }
    // kasada üst üste binen kayalar (damper yerel ekseninde) birbirinden ayrılır
    for (let i = 0; i < kayalar.length; i++) {
      const a = kayalar[i];
      if (!a.kalan || a.mod !== 4) continue;
      for (let j = i + 1; j < kayalar.length; j++) {
        const b = kayalar[j];
        if (!b.kalan || b.mod !== 4 || b.kasa !== a.kasa) continue;
        _w.subVectors(a.lp, b.lp); const d = _w.length(), en = (yaricap(a) + yaricap(b)) * 0.9;
        if (d >= en) continue;
        if (d < 1e-4) _w.set(0, 1, 0); else _w.multiplyScalar(1 / d);
        a.lp.addScaledVector(_w, (en - d) * 0.5); b.lp.addScaledVector(_w, -(en - d) * 0.5);
      }
    }
    // destek denetimi (sırayla, karede 2 kaya): altı kazılan kaya düşer
    for (let n = 0; n < 2 && kayalar.length; n++) {
      const k = kayalar[sira++ % kayalar.length];
      if (!k.kalan || (k.mod !== 0 && k.mod !== 2)) continue;
      const g = zemin(k.c.x, k.c.z);
      if (k.c.y - g > k.R * (k.mod === 0 ? 1.0 : 0.95) + 0.05) uyandir(k);
    }
    // makine gövdeleri küçülmüş (yarısından azı kalan) gevşek kayaları iter; büyükler engelMi ile makineyi durdurur
    if (engeller) for (const e of engeller) for (const k of kayalar) {
      if (!k.kalan || (k.mod !== 1 && k.mod !== 2) || k.kalan >= k.adet * 0.5) continue;
      const dx = k.c.x - e.x, dz = k.c.z - e.z, d = Math.hypot(dx, dz), en = e.r + yaricap(k) * 0.9;
      if (d < en && d > 1e-4) { k.c.x += (dx / d) * (en - d); k.c.z += (dz / d) * (en - d); k.v.x += (dx / d) * 1.5; k.v.z += (dz / d) * 1.5; uyandir(k); k.kirli = true; }
    }
    // yuvarlanan kayalar
    for (const k of kayalar) {
      if (!k.kalan || k.mod !== 1) continue;
      const Rk = yaricap(k);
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
      k.omur += dt;
      if (k.sakin > 0.6 || k.omur > 14) { k.mod = 2; k.v.set(0, 0, 0); k.sakin = 0; k.omur = 0; }
      if (!kazi.icinde(k.c.x, k.c.z, 1)) { k.c.x = Math.min(kazi.x1 - 1, Math.max(kazi.x0 + 1, k.c.x)); k.c.z = Math.min(kazi.z1 - 1, Math.max(kazi.z0 + 1, k.c.z)); k.v.x = k.v.z = 0; }
      k.kirli = true;
    }
    // kaya–kaya çarpışması (kovadaki ve kasadaki kayalar katılmaz)
    for (let i = 0; i < kayalar.length; i++) {
      const a = kayalar[i];
      if (!a.kalan || a.mod !== 1) continue;
      for (let j = 0; j < kayalar.length; j++) {
        const b = kayalar[j];
        if (i === j || !b.kalan || b.mod >= 3) continue;
        _w.subVectors(a.c, b.c); const d = _w.length(), en = (yaricap(a) + yaricap(b)) * 0.92;
        if (d >= en || d < 1e-4) continue;
        _w.multiplyScalar(1 / d);
        // esnek olmayan çarpışma: iç içe geçme kısmen düzeltilir, yaklaşma hızı sönümlenir (enerji eklenmez)
        const ikisi = b.mod === 1, vr = _w.dot(a.v) - (ikisi ? _w.dot(b.v) : 0);
        a.c.addScaledVector(_w, (en - d) * (ikisi ? 0.4 : 0.8));
        if (ikisi) b.c.addScaledVector(_w, -(en - d) * 0.4);
        if (vr < 0) {
          if (b.mod === 0) a.v.addScaledVector(_w, -vr); // gömülü kaya duvar gibi
          else { a.v.addScaledVector(_w, -vr * 0.5); b.v.addScaledVector(_w, vr * 0.5); if (b.mod === 2 && vr < -0.6) uyandir(b); }
          a.v.multiplyScalar(0.9); if (ikisi) b.v.multiplyScalar(0.9);
        }
        a.kirli = true; b.kirli = true;
      }
    }
    for (const k of kayalar) if (k.kirli && k.kalan) kayaYaz(k);
    return sonuc;
  }

  return { grup, kayalar, kaz, enYakin, engelMi, kavra, tasi, birak, hacim, kasaHacim, yaricap: (id) => (kayalar[id] ? yaricap(kayalar[id]) : 0), guncelle, mesh };
}
