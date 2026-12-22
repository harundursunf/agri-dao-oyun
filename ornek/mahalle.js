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
// Araçlar: araclar/mahalle-iz.mjs (döndürülmüş uydu görünümü + çizim denetimi).
export const MAHALLELER = ['ciftepinar', 'yollar']; // yollar.json: parçaya bağlı olmayan yol düzeltmeleri (x, z, dx, dz, g)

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

const icindeMi = (x, z, p) => {
  let ic = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
};
const merkez = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / (p.length / 2), z / (p.length / 2)]; };

const YOL_R = 70;
export function yollariDuzelt(sehir, mahalleler) {
  const kontrol = [];
  const parcalar = mahalleler.flatMap((m) => m?.parcalar ?? []);
  for (const m of mahalleler) for (const k of m?.yollar ?? []) {
    if (Number.isFinite(k.x) && Number.isFinite(k.z)) { kontrol.push({ x: k.x, z: k.z, dx: k.dx ?? 0, dz: k.dz ?? 0, g: k.g, s: k.s }); continue; } // dünya koordinatı
    const parca = parcalar.find((p) => p.id === k.parca);
    if (!parca || !Number.isFinite(k.u) || !Number.isFinite(k.v)) continue;
    const D = parcaDonusum(parca), [x, z] = D.dunya(k.u, k.v), [x2, z2] = D.dunya(k.u + (k.du ?? 0), k.v + (k.dv ?? 0));
    kontrol.push({ x, z, dx: x2 - x, dz: z2 - z, g: k.g, s: k.s });
  }
  if (!kontrol.length) return { kaydirilan: 0, genislik: 0, etkilenen: [] };
  const kaymaVar = kontrol.some((k) => Math.hypot(k.dx, k.dz) > 0.05);
  const kayma = (x, z) => {
    let sx = 0, sz = 0, sw = 0;
    for (const k of kontrol) { const d = Math.hypot(x - k.x, z - k.z); if (d >= YOL_R) continue; const w = (1 - d / YOL_R) ** 2; sx += w * k.dx; sz += w * k.dz; sw += w; }
    const n = Math.max(1, sw); return [sx / n, sz / n];
  };
  const yakin = (p) => { for (let i = 0; i < p.length; i += 2) for (const k of kontrol) if (Math.abs(p[i] - k.x) < YOL_R + 150 && Math.abs(p[i + 1] - k.z) < YOL_R + 150) return true; return false; };
  const etkilenen = new Set(); let kaydirilan = 0, genislik = 0;
  for (const y of sehir.yollar ?? []) {
    if (!kaymaVar || !y.p?.length || !yakin(y.p)) continue;
    // uzun kenarları 8 m'lik parçalara böl (kayma yalnız köşelere uygulanır)
    const yeni = [y.p[0], y.p[1]];
    for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8)); for (let t = 1; t <= n; t++) yeni.push(ax + ((bx - ax) * t) / n, az + ((bz - az) * t) / n); }
    let degisti = false;
    for (let i = 0; i < yeni.length; i += 2) { const [dx, dz] = kayma(yeni[i], yeni[i + 1]); if (dx || dz) { yeni[i] = Math.round((yeni[i] + dx) * 100) / 100; yeni[i + 1] = Math.round((yeni[i + 1] + dz) * 100) / 100; degisti = true; } }
    if (degisti) { y.p = yeni; etkilenen.add(y); kaydirilan++; }
  }
  for (const k of kontrol) {
    if (k.g == null && !k.s) continue;
    let en = null, enD = 8;
    for (const y of sehir.yollar ?? []) for (let i = 2; i < (y.p?.length ?? 0); i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], ex = y.p[i] - ax, ez = y.p[i + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((k.x + k.dx - ax) * ex + (k.z + k.dz - az) * ez) / L2));
      const d = Math.hypot(ax + ex * t - k.x - k.dx, az + ez * t - k.z - k.dz); if (d < enD) { enD = d; en = y; }
    }
    if (!en) continue;
    if (k.g != null) en.g = k.g; if (k.s) en.s = k.s;
    etkilenen.add(en); genislik++;
  }
  return { kaydirilan, genislik, etkilenen: [...etkilenen] };
}
// kaydırılan ya da genişleyen yolun üstünde kalan eski binalar (dolgu, Microsoft, OSM) kalkar; çizilmiş binalara dokunulmaz
function yoldakileriSil(sehir, yollar) {
  if (!yollar.length) return 0;
  const H = 32, kova = new Map();
  sehir.binalar.forEach((b, k) => {
    if (b.ozel || b.tarihi || b.mahalle || !b.p?.length) return;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); }
    for (let a = Math.floor(x0 / H); a <= Math.floor(x1 / H); a++) for (let c = Math.floor(z0 / H); c <= Math.floor(z1 / H); c++) { const key = a + ',' + c; if (!kova.has(key)) kova.set(key, []); kova.get(key).push(k); }
  });
  const sil = new Set();
  for (const y of yollar) {
    if (y.s === 'toprak') continue;
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L, yari = y.g / 2;
      for (let s = 0; s <= L; s += 2) for (const o of [0, yari * 0.7, -yari * 0.7]) {
        const x = ax + tx * s - tz * o, z = az + tz * s + tx * o;
        for (const k of kova.get(Math.floor(x / H) + ',' + Math.floor(z / H)) ?? []) if (!sil.has(k) && icindeMi(x, z, sehir.binalar[k].p)) sil.add(k);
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
  const alanlar = [], yeni = [];
  for (const m of mahalleler) for (const parca of m?.parcalar ?? []) {
    if (!parca?.merkez || !parca.alan || parca.durum === 'taslak') continue; // taslak: çizimi bitmemiş, oyuna girmez
    const D = parcaDonusum(parca), [u0, v0, u1, v1] = parca.alan;
    alanlar.push(alanHalka(parca, D));
    (parca.binalar ?? []).forEach((b, i) => {
      const p = binaZemini(m, parca, b, D);
      if (p.length < 6) return;
      const { k: _k, p: _p, ...ek } = b;
      yeni.push({ id: `g-${parca.id}-${i}`, p, kat: b.kat ?? 0, tarihi: 0, osm: 0, dukkan: !!b.dukkan, mahalle: m.ad, ek: { ...ek, mahalle: m.ad } });
    });
  }
  // eski bina: merkezi bir çalışma alanında ya da yeni bir binayla örtüşüyor
  const yeniKutu = yeni.map((b) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } return [x0, x1, z0, z1]; });
  const ortusur = (p) => {
    const [mx, mz] = merkez(p);
    for (let k = 0; k < yeni.length; k++) {
      const [x0, x1, z0, z1] = yeniKutu[k];
      if (mx < x0 - 30 || mx > x1 + 30 || mz < z0 - 30 || mz > z1 + 30) continue;
      const q = yeni[k].p;
      if (icindeMi(mx, mz, q)) return true;
      for (let i = 0; i < p.length; i += 2) if (icindeMi(p[i], p[i + 1], q)) return true;
      for (let i = 0; i < q.length; i += 2) if (icindeMi(q[i], q[i + 1], p)) return true;
    }
    return false;
  };
  const kalkar = (p) => { if (!p || p.length < 6) return false; const [mx, mz] = merkez(p); return alanlar.some((a) => icindeMi(mx, mz, a)) || ortusur(p); };
  const once = sehir.binalar.length;
  // tarihî kayıtlar (OSM cami, kale…) korunur; ancak çizilmiş bir binayla çakışıyorsa (aynı yapının eski çizimi) kalkar
  sehir.binalar = sehir.binalar.filter((b) => b.ozel || (b.tarihi && !ortusur(b.p)) || !kalkar(b.p));
  let silinen = once - sehir.binalar.length;
  for (const [id, b] of Object.entries(duzen?.binalar ?? {})) if (b?.taban?.length >= 6 && kalkar(b.taban)) { delete duzen.binalar[id]; silinen++; }
  sehir.binalar.push(...yeni);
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
  const d = await Promise.all([...MAHALLELER, 'sinirlar'].map((ad) => getir(`veri/mahalle/${ad}.json`, true)));
  return d.filter((m) => m && (Array.isArray(m.parcalar) || Array.isArray(m.sinirlar)));
}
