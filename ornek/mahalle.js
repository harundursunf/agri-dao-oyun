// Mahalle çizimleri: uydu görüntüsünden elle çizilmiş gerçek binalar (veri/mahalle/<ad>.json).
// Bir dosya "parça"lardan oluşur. Parça, caddeye hizalı döndürülmüş bir çalışma alanıdır:
//   { id, merkez: [x, z], aci: derece (u ekseni, +x'ten +z'ye), alan: [u0, v0, u1, v1],
//     binalar: [{ k: [u0, v0, u1, v1] | p: [u, v, u, v, …], kat, cati, catiRenk, cephe, tur, dukkan, … }] }
// Alanın içindeki eski binalar (Microsoft tabanı, üretilmiş dolgu, OSM) silinir, yerine parçadaki binalar girer.
// durum: 'taslak' olan parça oyuna girmez (çizimi bitince 'tamam' yapılır).
// Bina alanları bina.js SEMA'sıyla aynı; yazılmayanlar varsayilanTanim'dan gelir.
// Araçlar: araclar/mahalle-iz.mjs (döndürülmüş uydu görünümü + çizim denetimi).
export const MAHALLELER = ['ciftepinar'];

export function parcaDonusum(parca) {
  const [cx, cz] = parca.merkez, a = (parca.aci * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return { dunya: (u, v) => [cx + u * c - v * s, cz + u * s + v * c], yerel: (x, z) => [(x - cx) * c + (z - cz) * s, -(x - cx) * s + (z - cz) * c] };
}
const r1 = (v) => Math.round(v * 10) / 10;
// bina tanımının yerel (u, v) tabanı → dünya halkası [x, z, x, z, …] (saat yönü fark etmez; bina.js düzeltir)
export function binaTabani(parca, b, D = parcaDonusum(parca)) {
  const yerel = b.k ? [b.k[0], b.k[1], b.k[2], b.k[1], b.k[2], b.k[3], b.k[0], b.k[3]] : b.p;
  const out = [];
  for (let i = 0; i < yerel.length; i += 2) { const [x, z] = D.dunya(yerel[i], yerel[i + 1]); out.push(r1(x), r1(z)); }
  return out;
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

// Oyun açılışında, dunyaKur'dan önce (avmVeriHazirla'dan da önce: AVM kendi tabanındakileri yine siler).
// mahalleler: [{ ad, parcalar }] (veri/mahalle/*.json). Döner: { silinen, eklenen }.
export function mahalleVeriHazirla(sehir, duzen, mahalleler) {
  if (!Array.isArray(sehir?.binalar) || !mahalleler?.length) return { silinen: 0, eklenen: 0 };
  const alanlar = [], yeni = [];
  for (const m of mahalleler) for (const parca of m?.parcalar ?? []) {
    if (!parca?.merkez || !parca.alan || parca.durum === 'taslak') continue; // taslak: çizimi bitmemiş, oyuna girmez
    const D = parcaDonusum(parca), [u0, v0, u1, v1] = parca.alan;
    alanlar.push(binaTabani(parca, { k: [u0, v0, u1, v1] }, D));
    (parca.binalar ?? []).forEach((b, i) => {
      const p = binaTabani(parca, b, D);
      if (p.length < 6) return;
      const { k: _k, p: _p, ...ek } = b;
      yeni.push({ id: `g-${parca.id}-${i}`, p, kat: b.kat ?? 0, tarihi: 0, osm: 0, dukkan: !!b.dukkan, mahalle: m.ad, ek });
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
  sehir.binalar = sehir.binalar.filter((b) => b.ozel || b.tarihi || !kalkar(b.p));
  let silinen = once - sehir.binalar.length;
  for (const [id, b] of Object.entries(duzen?.binalar ?? {})) if (b?.taban?.length >= 6 && kalkar(b.taban)) { delete duzen.binalar[id]; silinen++; }
  sehir.binalar.push(...yeni);
  return { silinen, eklenen: yeni.length };
}

// veri/mahalle/<ad>.json dosyalarını getirir (olmayan atlanır)
export async function mahalleleriYukle(getir) {
  const d = await Promise.all(MAHALLELER.map((ad) => getir(`veri/mahalle/${ad}.json`, true)));
  return d.filter((m) => m && Array.isArray(m.parcalar));
}
