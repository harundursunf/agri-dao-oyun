// İlçe merkezinin içinden geçen dereler (Patnos: Gevi Çayı …): yatağı ornek/kasaba-oyuk.js oyar, suyu, duvarları ve köprüleri ornek/kasaba-dere.js çizer; burada
// yalnız kasabanın verisi onlara göre hazırlanır. Yerin okuması veri/<ilçe>/dere.json'da (Patnos'ta gevi.json), uydudan gözle:
//   { dereler: [{ ad, hat: [[x, z, dibin yarı eni, sol duvarlı mı, sağ duvarlı mı], …] akış yönünde, kapali: [[[x, z], [x, z]], …] yolun altında kalan parçalar, derin: çarpan, kuru: 1 (uyduda su yok: çakıllı boş yatak) }],
//     yol: [{ p }] uydudaki yerine alınan köprüler (iki ucu haritadakiyle aynı), sil: [[x, z, r], …] haritada olup gerçekte olmayan dere parçaları, en: { "dere adı": m } haritadaki derenin eni, yolSil: [[[x, z], [x, z]], …] yol sanılmış dere }
// Otomatik bina bulucu gri suyu sac dam sanıp derenin üstüne evler koymuştu: uyduda su görünen yerdeki binalar silinir.
// Tahmin: yatağın derinliği (toprak kıyıda ~1,5 m, duvarlı kıyıda ~2 m), duvarın taşı ve boyu, köprü korkulukları.
//   kasabaDereAc(adres, grupAdı) → { yer, veri(sehir), bos(x, z), kur(zemin, { mobil }) }   veri: ilçenin öbür yapılarından SONRA (yatak evlere ve yollara göre daralır)
import { AYAR } from './sahne.js';
import { kanalBul, oyukBirlestir, oyukKesit } from './kasaba-oyuk.js';
import { dereKur } from './kasaba-dere.js';

const kutuYakin = (p, B, pay) => { for (let i = 0; i < p.length; i += 2) if (p[i] > B[0] - pay && p[i] < B[2] + pay && p[i + 1] > B[1] - pay && p[i + 1] < B[3] + pay) return true; return false; };
const icMi = (p, x, z) => { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) ic = !ic; return ic; };
const gez = (p, adim, f, kapali = false) => { const n = p.length; for (let i = kapali ? 0 : 2; i < n; i += 2) { const a = p[(i + n - 2) % n], b = p[(i + n - 1) % n], L = Math.hypot(p[i] - a, p[i + 1] - b), m = Math.max(1, Math.ceil(L / adim)); for (let k = 0; k < m; k++) f(a + ((p[i] - a) * k) / m, b + ((p[i + 1] - b) * k) / m, (p[i] - a) / (L || 1), (p[i + 1] - b) / (L || 1)); } };
const yakinNokta = (p, x, z) => { let e = 1e9, r = null; for (let i = 2; i < p.length; i += 2) { const a = p[i - 2], b = p[i - 1], dx = p[i] - a, dz = p[i + 1] - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), u = Math.hypot(x - a - dx * t, z - b - dz * t); if (u < e) { e = u; r = [a + dx * t, b + dz * t]; } } return { e, r }; };

export async function kasabaDereAc(adres, grup) { return kasabaDere(await (await fetch(adres)).json(), grup); }
export function kasabaDere(V, grup) {
  const DL = V.dereler, duzler = DL.map((d) => d.hat.flatMap((h) => [h[0], h[1]])); let bul = null, KOPRU = [];
  // dereyi örten daireler (yakınlaşınca kurulur): 1 km'de bir
  const yer = DL.flatMap((d) => { const Y = []; let b = 0; for (let i = 1; i <= d.hat.length; i++) if (i === d.hat.length || Math.hypot(d.hat[i][0] - d.hat[b][0], d.hat[i][1] - d.hat[b][1]) > 1000) { const P = d.hat.slice(b, i), xs = P.map((h) => h[0]), zs = P.map((h) => h[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2; Y.push({ ad: d.ad ?? undefined, x, z, r: Math.max(...P.map((h) => Math.hypot(h[0] - x, h[1] - z))) + 40 }); b = i - 1; if (i === d.hat.length) break; } return Y; });

  function veri(sehir) {
    const say = { bina: [], agac: 0, duvar: 0, yol: 0 }; if (!Array.isArray(sehir?.dereler) || sehir.oyuk) return say;
    const xs = DL.flatMap((d) => d.hat.map((h) => h[0])), zs = DL.flatMap((d) => d.hat.map((h) => h[1])), B = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], MENFEZ = DL.map(() => []), kur1 = (mobil, ek = {}) => oyukBirlestir(DL.map((d, no) => { const o = oyukKesit(d.hat, { kapali: [...(d.kapali ?? []), ...MENFEZ[no]], mobil, ...ek }); for (const k of o.K) { if (d.derin) k.derin = d.derin; if (d.kuru) k.kuru = true; } return o; }));
    // uydudaki yerine alınan köprüler: iki ucu tutan yolun ara noktaları değişir
    const duzelen = []; for (const { p } of V.yol ?? []) { const y = sehir.yollar.find((q) => q.k && Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 1 && Math.hypot(q.p.at(-2) - p.at(-2), q.p.at(-1) - p.at(-1)) < 1); if (y) { y.p = [...p]; duzelen.push(y); } } say.yol = duzelen.length;
    const yolda = (x, z) => duzelen.some((y) => yakinNokta(y.p, x, z).e < y.g / 2 + 0.5);
    // uyduda yol değil dere olan çizgiler (iki noktasının arası kalkar)
    if (V.yolSil) sehir.yollar = sehir.yollar.flatMap((y) => { if (!y.p) return [y]; for (const [a, c] of V.yolSil) { if (yakinNokta(y.p, ...a).e > 1.5 || yakinNokta(y.p, ...c).e > 1.5) continue; const N = []; gez(y.p, 1, (x, z) => N.push([x, z])); N.push([y.p.at(-2), y.p.at(-1)]); const no = (q) => N.reduce((e, n, k) => (Math.hypot(n[0] - q[0], n[1] - q[1]) < Math.hypot(N[e][0] - q[0], N[e][1] - q[1]) ? k : e), 0), [s, t] = [no(a), no(c)].sort((k, l) => k - l); return [N.slice(0, s + 1), N.slice(t)].filter((P) => P.length > 4).map((P) => ({ ...y, p: P.flat() })); } return [y]; });
    // su: yalnız en ve yer; kenar payı aşağıda evlerle birlikte bulunur
    const su = kanalBul(kur1(false)), suda = (x, z) => { const q = su(x, z); return !!q && q.o < q.k.yan[q.e].w; };
    const yakinBina = sehir.binalar.filter((b) => b.p?.length >= 6 && kutuYakin(b.p, B, 40) && (() => { let v = false; gez(b.p, 2, (x, z) => { if (!v && su(x, z)) v = true; }, true); return v; })()), sil = new Set();
    for (const b of yakinBina) { // tabanının üçte birinden çoğu uyduda su: orada bina yok
      if (b.ozel) continue; const p = b.p; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
      let n = 0, s = 0; for (let x = x0 + 0.4; x < x1; x += 0.8) for (let z = z0 + 0.4; z < z1; z += 0.8) if (icMi(p, x, z)) { n++; if (suda(x, z)) s++; } if (s > n * 0.33) { sil.add(b); say.bina.push(b.id); }
    }
    // köprünün ucu suda kalıyorsa (haritada kısa çizilmiş) bitiştiği yol boyunca karşı kıyıya dek uzar; o düğümdeki öbür yollar da yeni uca bağlanır
    for (const y of sehir.yollar.filter((q) => q.k && kutuYakin(q.p, B, 60))) for (const son of [false, true]) { const uc = () => (son ? [y.p.at(-2), y.p.at(-1)] : [y.p[0], y.p[1]]), [ex, ez] = uc(); if ((su(ex, ez)?.d ?? 9) >= 1.5) continue;
      const bas = (q) => Math.hypot(q.p[0] - ex, q.p[1] - ez) < 0.8, sn = (q) => Math.hypot(q.p.at(-2) - ex, q.p.at(-1) - ez) < 0.8, komsu = sehir.yollar.filter((q) => q !== y && !q.k && (bas(q) || sn(q))), ana = komsu[0]; if (!ana) continue;
      const ters = !bas(ana), P = []; for (let k = 0; k < ana.p.length; k += 2) P.push([ana.p[k], ana.p[k + 1]]); if (ters) P.reverse(); let g = 0, k = 1, n = P[0]; const ek = [];
      while (g < 25 && k < P.length && (su(...n)?.d ?? 9) < 1.5) { const L = Math.hypot(P[k][0] - n[0], P[k][1] - n[1]); if (L <= 1) { n = P[k++]; ek.push(n); } else n = [n[0] + (P[k][0] - n[0]) / L, n[1] + (P[k][1] - n[1]) / L]; g++; }
      if (k >= P.length || (su(...n)?.d ?? 9) < 1.5) continue; ek.push(n); const kal = [n, ...P.slice(k)]; if (kal.length < 2) continue; ana.p = (ters ? kal.reverse() : kal).flat();
      for (const q of komsu.slice(1)) { if (bas(q)) q.p = [...n, ...q.p.slice(2)]; else q.p = [...q.p.slice(0, -2), ...n]; } y.p = son ? [...y.p, ...ek.flat()] : [...ek.reverse().flat(), ...y.p]; say.kopru = (say.kopru ?? 0) + 1; }
    const kopru = sehir.yollar.filter((y) => { if (!y.k || !kutuYakin(y.p, B, 60)) return false; let v = false; gez(y.p, 2, (x, z) => { if (!v && (su(x, z, true)?.o ?? 9) < 3) v = true; }); return v; });
    for (const b of yakinBina) if (!sil.has(b) && !b.ozel) for (const y of kopru) { let v = false; gez(y.p, 0.5, (x, z, tx, tz) => { if (!v && (su(x, z)?.d ?? 9) < 4) for (const m of [-1, 0, 1]) if (icMi(b.p, x - (tz * m * y.g) / 2, z + (tx * m * y.g) / 2)) v = true; }); if (v) { sil.add(b); say.bina.push(b.id); break; } } // suyun üstündeki köprüye taşan taban da yanlış okunmuş
    if (sil.size) sehir.binalar = sehir.binalar.filter((b) => !sil.has(b));
    // ev cephesine 0,7 m, yolun kenarına 0,9 m'den çok yaklaşılmaz
    const engeller = []; for (const b of yakinBina) if (!sil.has(b)) gez(b.p, 1, (x, z) => engeller.push([x, z, 0.7]), true);
    KOPRU = kopru; for (const y of [...sehir.yollar, ...(sehir.yolDolgu ?? [])]) {
      if (!y.p || y.k || y.s === 'yaya' || !kutuYakin(y.p, B, 60)) continue;
      gez(y.p, 1, (x, z, tx, tz) => { for (const m of [1, -1]) engeller.push([x - tz * m * y.g / 2, z + tx * m * y.g / 2, 0.9]); });
      for (const [a, c] of [[0, 2], [y.p.length - 2, y.p.length - 4]]) { const dx = y.p[c] - y.p[a], dz = y.p[c + 1] - y.p[a + 1], L = Math.hypot(dx, dz) || 1; for (const m of [-0.4, -0.2, 0, 0.2, 0.4]) engeller.push([y.p[a] - (dz / L) * m * y.g, y.p[a + 1] + (dx / L) * m * y.g, 0.9]); } // yolun başı (köprüye bitişen uç)
    }
    sehir.oyuk = kur1(AYAR.mobil, { engeller, kopruler: KOPRU }); bul = kanalBul(sehir.oyuk);
    // köprüsü olmayan yol ya da ev yatağa değiyorsa dere orada altından geçer (menfez); iki menfezin arasında 10 m'den kısa açık yer kalmaz
    for (let tur = 0; tur < 3; tur++) { const { K, D, kol } = sehir.oyuk, deg = new Set();
      for (const y of sehir.yollar) if (y.p && !y.k && y.s !== 'yaya' && kutuYakin(y.p, B, 60)) gez(y.p, 1, (x, z, tx, tz) => { for (const m of [-0.5, 0, 0.5]) { const q = bul(x - tz * m * y.g, z + tx * m * y.g); if (q && q.d < 0.05) deg.add(q.i); } });
      for (const e of yakinBina) if (!sil.has(e)) gez(e.p, 0.5, (x, z) => { const q = bul(x, z); if (q && q.d < 0.05) deg.add(q.i); }, true); // en dar yatağa da sığmayan ev
      if (!deg.size) break; const pay = Math.ceil(1.4 / D);
      kol.forEach(([a, c], no) => { const L = []; for (let i = a; i <= c; i++) if (deg.has(i)) { const s = L.at(-1), i0 = Math.max(a, i - pay), i1 = Math.min(c, i + pay); if (s && (i0 - s[1]) * D < 10) s[1] = i1; else L.push([i0, i1]); }
        for (const [i, j] of L) { MENFEZ[no].push([[K[i].x, K[i].z], [K[j].x, K[j].z]]); say.menfez = (say.menfez ?? 0) + 1; say.menfezBoy = (say.menfezBoy ?? 0) + (j - i) * D; } });
      sehir.oyuk = kur1(AYAR.mobil, { engeller, kopruler: KOPRU }); bul = kanalBul(sehir.oyuk); }
    // haritadaki dereler: okunan yatağın yanından gideni ve sil dairelerindeki kalkar; kalan kol yatağa bağlanır
    const eski = sehir.dereler, yeni = [], yan = (x, z) => { let e = 1e9, r = null; for (const p of duzler) { const q = yakinNokta(p, x, z); if (q.e < e) { e = q.e; r = q.r; } } return { e, r }; };
    for (const d of eski) {
      if (!kutuYakin(d.p, B, 60)) { let v = false; gez(d.p, 40, (x, z) => { if (x > B[0] - 60 && x < B[2] + 60 && z > B[1] - 60 && z < B[3] + 60) v = true; }); if (!v) { yeni.push(d); continue; } }
      const N = []; gez(d.p, 4, (x, z) => N.push([x, z])); N.push([d.p.at(-2), d.p.at(-1)]); const yok = N.map(([x, z]) => (V.sil ?? []).some(([a, b, r]) => Math.hypot(a - x, b - z) < r) || yan(x, z).e < 16); if (!yok.includes(true)) { yeni.push(d); continue; }
      let b = -1; for (let i = 0; i <= N.length; i++) { if (i < N.length && !yok[i]) { if (b < 0) b = i; continue; } if (b < 0) continue; const P = N.slice(b, i); if ((P.length - 1) * 4 > 14) { const bas = b ? yan(...P[0]) : null, son = i < N.length ? yan(...P.at(-1)) : null; if (bas && bas.e < 24) P.unshift(bas.r); if (son && son.e < 24) P.push(son.r); yeni.push({ ...d, g: V.en?.[d.ad] ?? d.g, p: P.flat().map((v) => Math.round(v * 10) / 10) }); } b = -1; }
    }
    sehir.oyuk.kol.forEach(([a, b], i) => yeni.push({ ad: DL[i].ad ?? '', tur: 'stream', ...(eski.find((q) => q.ad && q.ad === DL[i].ad) ?? {}), g: 7, oyuk: true, p: sehir.oyuk.K.slice(a, b + 1).flatMap((k) => [Math.round(k.x * 10) / 10, Math.round(k.z * 10) / 10]) })); sehir.dereler = yeni;
    // yataktaki ağaçlar gider, bahçe duvarları kıyıda kesilir
    const icte = (x, z, pay) => { const q = bul(x, z); return (!!q && q.d < pay) || yolda(x, z); };
    if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !icte(a[0], a[1], 0.9) || (say.agac++, false));
    if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.flatMap((w) => {
      const q = w.p ?? w; let v = false; if (!kutuYakin(q, B, 30)) return [w]; gez(q, 0.5, (x, z) => { if (icte(x, z, 0.8)) v = true; }); if (icte(q.at(-2), q.at(-1), 0.8)) v = true; if (!v) return [w]; say.duvar++;
      const R = []; let r = []; const kapat = () => { if (r.length >= 4 && Math.hypot(r.at(-2) - r[0], r.at(-1) - r[1]) > 1.5) R.push(w.p ? { ...w, p: r } : r); r = []; };
      for (let i = 0; i < q.length; i += 2) { if (i) { const a = q[i - 2], b = q[i - 1], L = Math.hypot(q[i] - a, q[i + 1] - b), m = Math.ceil(L / 0.5); for (let k = 1; k < m; k++) { const x = a + ((q[i] - a) * k) / m, z = b + ((q[i + 1] - b) * k) / m, ic = icte(x, z, 0.8), once = icte(a + ((q[i] - a) * (k - 1)) / m, b + ((q[i + 1] - b) * (k - 1)) / m, 0.8); if (ic !== once) { r.push(x, z); if (ic) kapat(); } } } if (!icte(q[i], q[i + 1], 0.8)) r.push(q[i], q[i + 1]); else kapat(); }
      kapat(); return R;
    });
    return say;
  }
  return { yer, once: true, veri, bos: (x, z) => { const q = bul?.(x, z); return !!q && q.d < 1.3; }, kur: (zemin, { mobil = false } = {}) => dereKur(zemin, { mobil, ad: grup, kopruler: KOPRU }) }; // bos: ot, kaya, ağaç, bostan konmaz
}
