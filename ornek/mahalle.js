// Mahalle çizimleri: uydu görüntüsünden elle çizilmiş gerçek binalar (veri/mahalle/<ad>.json).
// Bir dosya "parça"lardan oluşur. Parça, caddeye hizalı döndürülmüş bir çalışma alanıdır:
//   { id, merkez: [x, z], aci: derece (u ekseni, +x'ten +z'ye), alan: [u0, v0, u1, v1],
//     binalar: [{ k: [u0, v0, u1, v1] | p: [u, v, u, v, …], kat, cati, catiRenk, cephe, tur, dukkan, … }] }
// Alanın içindeki eski binalar (Microsoft tabanı, üretilmiş dolgu, OSM) silinir, yerine parçadaki binalar girer.
// durum: 'taslak' olan parça oyuna girmez (çizimi bitince 'tamam' yapılır). sinir: [u, v, …] verilirse silme alanı bu çokgendir
// (üçgen, yamuk adalar); alan o zaman yalnız görünüm kutusudur.
// Bina alanları bina.js SEMA'sıyla aynı; yazılmayanlar varsayilanTanim'dan gelir.
// Yol düzeltmeleri (dosyanın "yollar" listesi): { parca, u, v, du, dv, g?, s? } ya da dünya koordinatıyla { x, z, dx, dz, g?, s? }. (u, v) parçanın yerel çerçevesinde
//   OSM yol ekseni üstünde bir nokta; (du, dv) eksenin uydudaki gerçek yerine kayması. Kayma çevreye yumuşakça yayılır
//   (YOL_R metrede sıfıra iner); kavşaklar kopmaz. g / s verilirse noktaya en yakın yol parçasının genişliği / sınıfı.
// Refüjlü çift yollar (dosyanın "caddeler" listesi): aşağıda caddeleriKur.
// Yanlış yerdeki ya da eksik sokaklar ("sokaklar" listesi): aşağıda sokaklariDuzelt.
// Araçlar: araclar/mahalle-iz.mjs (döndürülmüş uydu görünümü + çizim denetimi).
import { DOGU, VERI } from './ilce.js';
export const MAHALLELER = ['ciftepinar', 'agri-caddesi', 'ciftepinar-guney', 'uluyol', 'kockiran', 'abdigor', 'ishakpasa', 'vatan', 'sarigul', 'ahmedi-hani', 'ahmedi-hani-dogu', 'ahmedi-hani-kuzey', 'ahmedi-hani-kd', 'vatan-bati', 'baris-bati', 'baris', 'sanayi', 'sanayi-orta', 'sanayi-bati', 'buyuk-agri', 'buyuk-agri-orta', 'buyuk-agri-bati', 'buyuk-agri-kuzey', 'buyuk-agri-kb', 'hurriyet', 'hurriyet-orta', 'hurriyet-kuzey', 'yeni-mahalle', 'yeni-mahalle-orta', 'yeni-mahalle-kuzey', 'yeni-mahalle-kk', 'hasankeyf', 'hasankeyf-dogu', 'hasankeyf-kuzey', 'hasankeyf-kd', 'hasankeyf-ky', 'ishakpasa-kd', 'bati-kume', 'toki', 'yollar']; // yollar.json: parçaya bağlı olmayan yol düzeltmeleri (x, z, dx, dz, g)

export function parcaDonusum(parca) {
  const [cx, cz] = parca.merkez, a = (parca.aci * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return { dunya: (u, v) => [cx + u * c - v * s, cz + u * s + v * c], yerel: (x, z) => [(x - cx) * c + (z - cz) * s, -(x - cx) * s + (z - cz) * c] };
}
const r1 = (v) => Math.round(v * 10) / 10;
// parçanın silme alanı (dünya halkası): sinir çokgeni ya da alan dikdörtgeni
export const alanHalka = (parca, D = parcaDonusum(parca)) => (parca.sinir?.length >= 6 ? binaTabani(parca, { p: parca.sinir }, D) : binaTabani(parca, { k: parca.alan }, D));
// bina tanımının yerel (u, v) tabanı → dünya halkası [x, z, x, z, …] (saat yönü fark etmez; bina.js düzeltir)
export function binaTabani(parca, b, D = parcaDonusum(parca)) {
  const yerel = b.k ? [b.k[0], b.k[1], b.k[2], b.k[1], b.k[2], b.k[3], b.k[0], b.k[3]] : b.p;
  const out = [];
  for (let i = 0; i < yerel.length; i += 2) { const [x, z] = D.dunya(yerel[i], yerel[i + 1]); out.push(r1(x), r1(z)); }
  return out;
}

// Uydu görüntüsü dik değil: dam, tabanından bina boyuyla orantılı kaymış görünür. Dosyadaki "egiklik": { aci, k } →
// dam k × yükseklik metre, aci + 90° yönüne (aci'li çerçevenin +v'si) kaymış. Zemin tabanı = çizilen dam geri kaydırılmış.
// Ölçüm (Çiftepınar, Bing): çarşıdaki 7 katlı binada dam parsel cephesinden 2,9 m, 3 katlıda 1,3 m dışarıda → k ≈ 0,14.
export function binaZemini(m, parca, b, D) {
  const p = binaTabani(parca, b, D), E = m?.egiklik;
  if (!E?.k || b.zeminde) return p;
  const h = (b.kat || 2) * 3 + (b.dukkan ? 0.8 : 0), a = (E.aci * Math.PI) / 180, dx = E.k * h * Math.sin(a), dz = -E.k * h * Math.cos(a);
  for (let i = 0; i < p.length; i += 2) { p[i] = r1(p[i] + dx); p[i + 1] = r1(p[i + 1] + dz); }
  return p;
}

export const icindeMi = (x, z, p) => {
  let ic = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
};
const merkez = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / (p.length / 2), z / (p.length / 2)]; };

// ---- refüjlü çift yol ----
// "caddeler": [{ ad (adsiz: 1 → haritada adı yok), refuj (m), g (kol genişliği), kaldirim (m), lale (0: direklerde ışık süsü yok), eksen: [x, z, …] (refüjün ortası, batıdan doğuya), bosluk: [[s0, s1], …] (eksen
//   boyunca refüjün kesildiği yerler: kavşak ya da refüjsüz kesim), kollar: [{ yon: 'dogu' | 'bati', eski: [x0, z0, x1, z1] (sehir.json'daki kolun
//   uçları), bas, son: [x, z, …] (kolu eski uçlarına bağlayan ara noktalar) }] }]
// Haritadaki iki kol eksenin iki yanına oturur (sağdan akış: doğuya giden güneyde); kola bağlanan sokakların ortak köşesi de kolla birlikte
// taşınır, ağ kopmaz. Yeni kol: ty = 1 (tek yön), cadde = ad. Boşluklar sehir.yolDolgu'ya (yalnız çizim ve sürüş yüzeyi) asfalt parça olarak girer.
export function kesit(p, s0, s1) { // çizginin s0..s1 arası
  const o = []; let s = 0;
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = Math.hypot(dx, dz), a = Math.max(s0, s), b = Math.min(s1, s + L);
    if (b > a) { const q = (t) => [p[i - 2] + (dx * (t - s)) / L, p[i - 1] + (dz * (t - s)) / L]; if (!o.length) o.push(...q(a)); o.push(...q(b)); }
    s += L;
  }
  return o;
}
export function yanaKay(p, d) { // çizginin sağına (gidiş yönünde) d metre
  const o = [], n = p.length;
  for (let i = 0; i < n; i += 2) {
    const a = Math.max(0, i - 2), b = Math.min(n - 2, i + 2), tx = p[b] - p[a], tz = p[b + 1] - p[a + 1], L = Math.hypot(tx, tz) || 1;
    o.push(p[i] - (tz / L) * d, p[i + 1] + (tx / L) * d);
  }
  return o;
}
function caddeleriKur(sehir, mahalleler) {
  const yeniler = [], r2 = (v) => Math.round(v * 100) / 100;
  // bütün yol köşeleri 1 m'lik kovalarda: ortak köşe araması her seferinde 80 bin köşeyi gezmesin. Taşınan köşe yeni yerine de
  // yazılır; eskiyen kayıt zararsızdır, uzaklık her zaman köşenin şimdiki yerinden ölçülür
  const kose = new Map(), kaydet = (q, j) => { const key = Math.floor(q.p[j]) * 65536 + Math.floor(q.p[j + 1]), l = kose.get(key); if (l) l.push(q, j); else kose.set(key, [q, j]); };
  if (mahalleler.some((m) => m?.caddeler?.length)) for (const q of sehir.yollar) for (let j = 0; j < q.p.length; j += 2) kaydet(q, j);
  const koseler = (x, z) => { const o = []; for (let a = Math.floor(x - 0.05); a <= Math.floor(x + 0.05); a++) for (let b = Math.floor(z - 0.05); b <= Math.floor(z + 0.05); b++) o.push(...(kose.get(a * 65536 + b) ?? [])); return o; };
  for (const m of mahalleler) for (const c of m?.caddeler ?? []) {
    const uzak = c.refuj / 2 + c.g / 2, ters = (p) => { const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; };
    let kurulan = 0;
    for (const k of c.kollar) {
      const [ax, az, bx, bz] = k.eski;
      const y = sehir.yollar.find((q) => (q.ad || '') === (c.adsiz ? '' : c.ad) && !q.ty && Math.hypot(q.p[0] - ax, q.p[1] - az) < 1 && Math.hypot(q.p[q.p.length - 2] - bx, q.p[q.p.length - 1] - bz) < 1);
      if (!y) continue;
      const eski = y.p, p = [eski[0], eski[1], ...k.bas, ...(k.yon === 'dogu' ? yanaKay(c.eksen, uzak) : yanaKay(ters(c.eksen), uzak)), ...k.son, eski[eski.length - 2], eski[eski.length - 1]].map(r2);
      // kola bağlanan sokaklar: ortak köşe yeni kolun en yakın noktasına
      for (let i = 2; i < eski.length - 2; i += 2) {
        let yer = null;
        const adaylar = koseler(eski[i], eski[i + 1]);
        for (let n = 0; n < adaylar.length; n += 2) {
          const q = adaylar[n], j = adaylar[n + 1];
          if (q === y || !(Math.hypot(q.p[j] - eski[i], q.p[j + 1] - eski[i + 1]) <= 0.05)) continue;
          if (!yer) {
            let en = [Infinity];
            for (let a = 2; a < p.length; a += 2) { const dx = p[a] - p[a - 2], dz = p[a + 1] - p[a - 1], t = Math.max(0, Math.min(1, ((eski[i] - p[a - 2]) * dx + (eski[i + 1] - p[a - 1]) * dz) / (dx * dx + dz * dz || 1))), X = p[a - 2] + dx * t, Z = p[a - 1] + dz * t, d = Math.hypot(X - eski[i], Z - eski[i + 1]); if (d < en[0]) en = [d, a, r2(X), r2(Z)]; }
            const [, a, X, Z] = en, uc = [a - 2, a].find((e) => Math.hypot(p[e] - X, p[e + 1] - Z) < 1.5);
            if (uc !== undefined) yer = [p[uc], p[uc + 1]]; else { p.splice(a, 0, X, Z); yer = [X, Z]; }
          }
          q.p[j] = yer[0]; q.p[j + 1] = yer[1]; kaydet(q, j);
        }
      }
      Object.assign(y, { p, g: c.g, ty: 1, cadde: c.ad }); for (let j = 0; j < p.length; j += 2) kaydet(y, j); yeniler.push(y); kurulan++;
    }
    if (kurulan !== c.kollar.length) { console.warn('cadde kurulamadı (kollar bulunamadı):', c.ad); continue; }
    (sehir.caddeler ??= []).push(c);
    for (const [s0, s1] of c.bosluk) (sehir.yolDolgu ??= []).push({ s: 'ana', g: c.refuj + 0.4, p: kesit(c.eksen, s0 - 0.6, s1 + 0.6).map(r2), ty: 1, dolgu: 1 });
  }
  return yeniler;
}

// "sokaklar": [{ eski: [x0, z0, x1, z1] (sehir.json'daki sokağın iki ucu), uc: 'bas' | 'son', sil: o uçtan atılan köşe, tut: önce korunan köşe,
//   p: [x, z, …] (uçtan içeri yeni köşeler), kol: [caddeye bağlanan p sıraları], g ve s (yalnız yeni kesimin genişliği ve yüzeyi) }] ya da { yeni: 1, s, g, p, kol }
//   (haritada hiç olmayan sokak) ya da { eski, kaldir: 1 } (gerçekte yok). sabit: 1 → yeri uydudan tam ölçüldü, "yollar" kaydırması bu sokağa uygulanmaz. Uydudaki gerçek yerine taşır; iki sokağın ortak köşesine iki kayıtta da aynı sayı yazılır. caddeleriKur'dan önce.
function sokaklariDuzelt(sehir, mahalleler) {
  const degisen = [], is = []; // önce bütün sokaklar bulunur (uçlar değişmeden), sonra taşınır
  // yolların ilk köşeleri 1 m'lik kovalarda (kayıt sırasıyla): her sokak için bütün yol listesi baştan taranmasın
  const ilk = new Map(), ilkKova = (x, z) => Math.floor(x) * 65536 + Math.floor(z);
  if (mahalleler.some((m) => m?.sokaklar?.length)) sehir.yollar.forEach((q, i) => { const k = ilkKova(q.p[0], q.p[1]), l = ilk.get(k); if (l) l.push(i); else ilk.set(k, [i]); });
  const sokakBul = (ax, az, bx, bz) => { // listede bu iki uca uyan ilk yol
    let en = Infinity;
    for (let a = Math.floor(ax - 0.5); a <= Math.floor(ax + 0.5); a++) for (let b = Math.floor(az - 0.5); b <= Math.floor(az + 0.5); b++) for (const i of ilk.get(a * 65536 + b) ?? []) {
      if (i >= en) break;
      const p = sehir.yollar[i].p;
      if (Math.hypot(p[0] - ax, p[1] - az) < 0.5 && Math.hypot(p[p.length - 2] - bx, p[p.length - 1] - bz) < 0.5) en = i;
    }
    return sehir.yollar[en];
  };
  for (const m of mahalleler) for (const e of m?.sokaklar ?? []) {
    if (e.yeni) { is.push([m, e, null]); continue; }
    const y = sokakBul(...e.eski);
    if (y && e.kaldir) y.kaldir = 1; // gerçekte olmayan ya da iki kez kayıtlı yol: mahalleVeriHazirla en sonda listeden çıkarır (sıra numaraları o ana dek değişmez)
    else if (y) is.push([m, e, y]); else console.warn('sokak bulunamadı:', e.not ?? e.eski.join(','));
  }
  const cift = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
  for (const [m, e, y] of is) {
    let yol = y;
    if (!y) sehir.yollar.push((yol = { s: e.s ?? 'sokak', g: e.g, p: e.p.slice(), ...(e.ad ? { ad: e.ad } : {}) }));
    else {
      let K = cift(y.p); if (e.uc === 'son') K.reverse();
      const tut = e.tut ?? 0; K = [...K.slice(0, tut), ...cift(e.p), ...K.slice(tut + e.sil)];
      if (e.g && e.g !== y.g && K.length > tut + e.p.length / 2 + 1) { // yeni kesim kendi genişliğiyle ayrı yol; ortak köşeden bağlı
        const n = tut + e.p.length / 2; sehir.yollar.push((yol = { ...y, g: e.g, p: K.slice(0, n + 1).flat() })); degisen.push(yol); K = K.slice(n);
      } else if (e.g) y.g = e.g;
      if (e.uc === 'son') K.reverse(); y.p = K.flat();
    }
    if (e.s) yol.s = e.s; // yüzeyi de düzeltilebilir (haritada sokak, gerçekte toprak patika)
    degisen.push(y ?? yol); if (e.sabit) { yol.sabit = 1; if (y) y.sabit = 1; }
    // caddeye bağlanan köşeler caddenin eski koluna da yazılır: caddeleriKur ikisini birlikte yeni kola oturtur
    for (const i of e.kol ?? []) {
      const x = e.p[i * 2], z = e.p[i * 2 + 1]; let en = [Infinity];
      for (const c of m.caddeler ?? []) for (let k = 2; k < c.eksen.length; k += 2) { const E = c.eksen, dx = E[k] - E[k - 2], dz = E[k + 1] - E[k - 1], L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - E[k - 2]) * dx + (z - E[k - 1]) * dz) / (L * L))), d = Math.hypot(E[k - 2] + dx * t - x, E[k - 1] + dz * t - z); if (d < en[0]) en = [d, c, ((z - E[k - 1]) * dx - (x - E[k - 2]) * dz) / L]; }
      if (!en[1]) continue;
      const [ax, az, bx, bz] = en[1].kollar.find((k) => k.yon === (en[2] > 0 ? 'dogu' : 'bati')).eski;
      const kol = sehir.yollar.find((q) => (q.ad || '') === (en[1].adsiz ? '' : en[1].ad) && Math.hypot(q.p[0] - ax, q.p[1] - az) < 1 && Math.hypot(q.p[q.p.length - 2] - bx, q.p[q.p.length - 1] - bz) < 1);
      kol?.p.splice(2, 0, x, z);
    }
  }
  return degisen;
}

const YOL_R = 70;
export function yollariDuzelt(sehir, mahalleler) {
  const caddeler = sokaklariDuzelt(sehir, mahalleler); caddeler.push(...caddeleriKur(sehir, mahalleler));
  const kontrol = [];
  const parcalar = mahalleler.flatMap((m) => m?.parcalar ?? []);
  for (const m of mahalleler) for (const k of m?.yollar ?? []) {
    if (Number.isFinite(k.x) && Number.isFinite(k.z)) { kontrol.push({ x: k.x, z: k.z, dx: k.dx ?? 0, dz: k.dz ?? 0, g: k.g, s: k.s }); continue; } // dünya koordinatı
    const parca = parcalar.find((p) => p.id === k.parca);
    if (!parca || !Number.isFinite(k.u) || !Number.isFinite(k.v)) continue;
    const D = parcaDonusum(parca), [x, z] = D.dunya(k.u, k.v), [x2, z2] = D.dunya(k.u + (k.du ?? 0), k.v + (k.dv ?? 0));
    kontrol.push({ x, z, dx: x2 - x, dz: z2 - z, g: k.g, s: k.s });
  }
  if (!kontrol.length) return { kaydirilan: 0, genislik: 0, etkilenen: caddeler };
  const kaymaVar = kontrol.some((k) => Math.hypot(k.dx, k.dz) > 0.05);
  const kayma = (x, z) => {
    let sx = 0, sz = 0, sw = 0;
    for (const k of kontrol) { const ex = x - k.x, ez = z - k.z; if (ex > YOL_R + 1 || ex < -YOL_R - 1 || ez > YOL_R + 1 || ez < -YOL_R - 1) continue; const d = Math.hypot(ex, ez); if (d >= YOL_R) continue; const w = (1 - d / YOL_R) ** 2; sx += w * k.dx; sz += w * k.dz; sw += w; }
    const n = Math.max(1, sw); return [sx / n, sz / n];
  };
  let kx0 = Infinity, kx1 = -Infinity, kz0 = Infinity, kz1 = -Infinity; const YK = YOL_R + 150;
  for (const k of kontrol) { kx0 = Math.min(kx0, k.x - YK - 1); kx1 = Math.max(kx1, k.x + YK + 1); kz0 = Math.min(kz0, k.z - YK - 1); kz1 = Math.max(kz1, k.z + YK + 1); }
  const yakin = (p) => { for (let i = 0; i < p.length; i += 2) { const x = p[i], z = p[i + 1]; if (x < kx0 || x > kx1 || z < kz0 || z > kz1) continue; for (const k of kontrol) if (Math.abs(x - k.x) < YK && Math.abs(z - k.z) < YK) return true; } return false; };
  const etkilenen = new Set(); let kaydirilan = 0, genislik = 0;
  for (const y of sehir.yollar ?? []) {
    if (!kaymaVar || y.sabit || !y.p?.length || !yakin(y.p)) continue;
    // uzun kenarları 8 m'lik parçalara böl (kayma yalnız köşelere uygulanır)
    const yeni = [y.p[0], y.p[1]];
    for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8)); for (let t = 1; t <= n; t++) yeni.push(ax + ((bx - ax) * t) / n, az + ((bz - az) * t) / n); }
    let degisti = false;
    for (let i = 0; i < yeni.length; i += 2) { const [dx, dz] = kayma(yeni[i], yeni[i + 1]); if (dx || dz) { yeni[i] = Math.round((yeni[i] + dx) * 100) / 100; yeni[i + 1] = Math.round((yeni[i + 1] + dz) * 100) / 100; degisti = true; } }
    if (degisti) { y.p = yeni; etkilenen.add(y); kaydirilan++; }
  }
  let kutular = null; // yolların kutuları (yalnız genişlik ya da sınıf düzeltmesi varsa): 8 m'den uzak yola hiç bakılmaz
  const kutula = () => { const Y = sehir.yollar ?? [], K = new Float64Array(Y.length * 4); Y.forEach((y, n) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; const p = y.p ?? []; for (let i = 0; i < p.length; i += 2) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < z0) z0 = p[i + 1]; if (p[i + 1] > z1) z1 = p[i + 1]; } K[n * 4] = x0 - 9; K[n * 4 + 1] = x1 + 9; K[n * 4 + 2] = z0 - 9; K[n * 4 + 3] = z1 + 9; }); return K; };
  for (const k of kontrol) {
    if (k.g == null && !k.s) continue;
    let en = null, enD = 8, n = -4; const K = (kutular ??= kutula()), qx = k.x + k.dx, qz = k.z + k.dz;
    for (const y of sehir.yollar ?? []) if (n += 4, qx >= K[n] && qx <= K[n + 1] && qz >= K[n + 2] && qz <= K[n + 3]) for (let i = 2; i < (y.p?.length ?? 0); i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], ex = y.p[i] - ax, ez = y.p[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((k.x + k.dx - ax) * ex + (k.z + k.dz - az) * ez) / L2));
      const d = Math.hypot(ax + ex * t - k.x - k.dx, az + ez * t - k.z - k.dz); if (d < enD) { enD = d; en = y; }
    }
    if (!en || en.sabit) continue;
    if (k.g != null) en.g = k.g; if (k.s) en.s = k.s;
    etkilenen.add(en); genislik++;
  }
  return { kaydirilan, genislik, etkilenen: [...new Set([...caddeler, ...etkilenen])] };
}
// kaydırılan ya da genişleyen yolun üstünde kalan eski binalar (dolgu, Microsoft, OSM) kalkar; çizilmiş binalara dokunulmaz
function yoldakileriSil(sehir, yollar) {
  if (!yollar.length) return 0;
  const H = 32, kova = new Map(), KU = new Float64Array(sehir.binalar.length * 4); // KU: tabanın kutusu (1 cm payla); sayı anahtar: a × 65536 + c
  sehir.binalar.forEach((b, k) => {
    if (b.ozel || b.tarihi || b.mahalle || !b.p?.length) return;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); }
    KU[k * 4] = x0 - 0.01; KU[k * 4 + 1] = x1 + 0.01; KU[k * 4 + 2] = z0 - 0.01; KU[k * 4 + 3] = z1 + 0.01;
    for (let a = Math.floor(x0 / H); a <= Math.floor(x1 / H); a++) for (let c = Math.floor(z0 / H); c <= Math.floor(z1 / H); c++) { const key = a * 65536 + c, l = kova.get(key); if (l) l.push(k); else kova.set(key, [k]); }
  });
  const sil = new Set();
  for (const y of yollar) {
    if (y.s === 'toprak') continue;
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L, yari = y.g / 2;
      for (let s = 0; s <= L; s += 2) for (const o of [0, yari * 0.7, -yari * 0.7]) {
        const x = ax + tx * s - tz * o, z = az + tz * s + tx * o;
        const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (!l) continue;
        for (const k of l) if (x >= KU[k * 4] && x <= KU[k * 4 + 1] && z >= KU[k * 4 + 2] && z <= KU[k * 4 + 3] && !sil.has(k) && icindeMi(x, z, sehir.binalar[k].p)) sil.add(k);
      }
    }
  }
  if (sil.size) sehir.binalar = sehir.binalar.filter((_, k) => !sil.has(k));
  return sil.size;
}

// Oyun açılışında, dunyaKur'dan önce (avmVeriHazirla'dan da önce: AVM kendi tabanındakileri yine siler).
// mahalleler: [{ ad, parcalar, yollar }] (veri/mahalle/*.json). Döner: { silinen, eklenen, yolKayan, yolGenislik }.
export function mahalleVeriHazirla(sehir, duzen, mahalleler) {
  if (!Array.isArray(sehir?.binalar) || !mahalleler?.length) return { silinen: 0, eklenen: 0 };
  const sinirlar = mahalleler.find(m => Array.isArray(m?.sinirlar))?.sinirlar;
  if (sinirlar) sehir.mahalleSinirlari = sinirlar;
  const yolSonuc = yollariDuzelt(sehir, mahalleler);
  const alanlar = [], yeni = [], zeminler = [], agac = [], arac = [], duvar = [], olculu = [], mezar = []; // zemin türü, uydudaki ağaçlar, otoparktaki araçlar (sehir-zemin.js, sokak.js)
  for (const m of mahalleler) for (const parca of m?.parcalar ?? []) {
    if (!parca?.merkez || !parca.alan || parca.durum === 'taslak') continue; // taslak: çizimi bitmemiş, oyuna girmez
    const D = parcaDonusum(parca), [u0, v0, u1, v1] = parca.alan;
    alanlar.push(alanHalka(parca, D));
    zeminler.push({ p: alanHalka(parca, D), t: parca.zemin ?? 'toprak' }); for (const q of parca.zeminler ?? []) zeminler.push({ p: binaTabani(parca, q, D), t: q.t });
    for (const [u, v, tur, boy] of parca.agaclar ?? []) agac.push([...D.dunya(u, v), tur, boy]);
    for (const [a0, b0, a1, b1, n, yon] of parca.araclar ?? []) for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5; arac.push([...D.dunya(a0 + (a1 - a0) * t, b0 + (b1 - b0) * t), ((90 - yon - parca.aci) * Math.PI) / 180]); } // yon: aracın baktığı yer, u ekseninden saat yönünde derece
    if (parca.duvarlar) olculu.push(binaTabani(parca, { p: parca.sinir }, D)); // ağacı uydudan ölçülmüş mahalle: yol boyuna rastgele ağaç dikilmez
    for (const q of parca.duvarlar ?? []) duvar.push(binaTabani(parca, { p: q }, D)); // sokak boyundaki bahçe duvarı (bahce-duvar.js)
    for (const q of parca.mezarliklar ?? []) { const c = (p) => binaTabani(parca, { p }, D); // mezarlik.js; duvarı bahçe duvarlarıyla aynı ağda
      for (const p of q.duvar) duvar.push({ p: c(p), tur: ['#b3a78f', '#c9c0ad', 1.65] });
      mezar.push({ kapi: q.kapi.map(([x, z, dx, dz]) => { const [a, b] = D.dunya(x, z), [e, f] = D.dunya(x + dx, z + dz); return [a, b, e - a, f - b]; }), yapi: (q.yapi ?? []).map(([x, z, r]) => [...D.dunya(x, z), r]), yol: q.yol.map((y) => ({ g: y.g, p: c(y.p) })), bos: (q.bos ?? []).map(c), bolum: q.bolum.map((b) => ({ tur: b.tur, p: c(b.p) })) }); }
    (parca.binalar ?? []).forEach((b, i) => {
      const p = binaZemini(m, parca, b, D);
      if (p.length < 6) return;
      const { k: _k, p: _p, ...ek } = b;
      yeni.push({ id: `g-${parca.id}-${i}`, p, kat: b.kat ?? 0, tarihi: 0, osm: 0, dukkan: !!b.dukkan, mahalle: m.ad, ek: { ...ek, mahalle: m.ad } });
    });
  }
  // eski bina: merkezi bir çalışma alanında ya da yeni bir binayla örtüşüyor
  const yeniKutu = yeni.map((b) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } return [x0, x1, z0, z1]; });
  // 64 m'lik kovalar: her eski bina yalnız yakınındaki yeni binalarla karşılaştırılır (20 bin × 6,5 bin çift telefonda saniyeler sürüyordu)
  const KH = 64, kovalar = new Map();
  yeniKutu.forEach(([x0, x1, z0, z1], k) => {
    for (let a = Math.floor((x0 - 30) / KH); a <= Math.floor((x1 + 30) / KH); a++) for (let c = Math.floor((z0 - 30) / KH); c <= Math.floor((z1 + 30) / KH); c++) { const key = a * 4096 + c; const l = kovalar.get(key); if (l) l.push(k); else kovalar.set(key, [k]); }
  });
  const ortusur = (p) => {
    const [mx, mz] = merkez(p);
    for (const k of kovalar.get(Math.floor(mx / KH) * 4096 + Math.floor(mz / KH)) ?? []) {
      const [x0, x1, z0, z1] = yeniKutu[k];
      if (mx < x0 - 30 || mx > x1 + 30 || mz < z0 - 30 || mz > z1 + 30) continue;
      const q = yeni[k].p;
      if (icindeMi(mx, mz, q)) return true;
      for (let i = 0; i < p.length; i += 2) if (icindeMi(p[i], p[i + 1], q)) return true;
      for (let i = 0; i < q.length; i += 2) if (icindeMi(q[i], q[i + 1], p)) return true;
    }
    return false;
  };
  const alanKutu = alanlar.map((p) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return [x0 - 0.01, x1 + 0.01, z0 - 0.01, z1 + 0.01]; });
  const alanda = (x, z) => { for (let i = 0; i < alanlar.length; i++) { const k = alanKutu[i]; if (x >= k[0] && x <= k[1] && z >= k[2] && z <= k[3] && icindeMi(x, z, alanlar[i])) return true; } return false; };
  const kalkar = (p) => { if (!p || p.length < 6) return false; const [mx, mz] = merkez(p); return alanda(mx, mz) || ortusur(p); };
  Object.assign(sehir, { sehirZemin: zeminler, mahalleAgac: agac, otoparkArac: arac, mahalleDuvar: duvar, agacOlculu: olculu, mezarliklar: mezar });
  const once = sehir.binalar.length;
  // tarihî kayıtlar (OSM cami, kale…) korunur; ancak çizilmiş bir binayla çakışıyorsa (aynı yapının eski çizimi) kalkar
  sehir.binalar = sehir.binalar.filter((b) => b.ozel || (b.tarihi && !ortusur(b.p)) || !kalkar(b.p));
  let silinen = once - sehir.binalar.length;
  for (const [id, b] of Object.entries(duzen?.binalar ?? {})) if (b?.taban?.length >= 6 && kalkar(b.taban)) { delete duzen.binalar[id]; silinen++; }
  sehir.binalar.push(...yeni);
  sehir.kaldirilanYol = sehir.yollar.flatMap((y, i) => (y.kaldir ? [i] : [])); // deneme betikleri eski sırayı buradan kurar
  sehir.yollar = sehir.yollar.filter((y) => !y.kaldir);
  const yoldaSilinen = yoldakileriSil(sehir, yolSonuc.etkilenen);
  return { silinen: silinen + yoldaSilinen, eklenen: yeni.length, yolKayan: yolSonuc.kaydirilan, yolGenislik: yolSonuc.genislik };
}

// Çarşı çevresindeki veri boşluklarında da şehir dokusunu sürdür.
export function merkezdeMi(p, sinirlar, kutu) {
  const [x, z] = merkez(p);
  return (kutu && x >= kutu[0] - 300 && x <= kutu[2] + 300 && z >= kutu[1] - 300 && z <= kutu[3] + 300) ||
    !!sinirlar?.some(s => s.p?.length >= 6 && icindeMi(x, z, s.p));
}

// veri/mahalle/<ad>.json dosyalarını getirir (olmayan atlanır)
export async function mahalleleriYukle(getir) {
  const liste = DOGU ? MAHALLELER : (await getir(`${VERI}mahalle/liste.json`, true)) ?? []; // öbür ilçelerin listesi verisiyle gelir
  const d = await Promise.all([...liste, 'sinirlar'].map((ad) => getir(`${VERI}mahalle/${ad}.json`, true)));
  return d.filter((m) => m && (Array.isArray(m.parcalar) || Array.isArray(m.sinirlar)));
}
