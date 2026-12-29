// İlçe merkezinin uydudan okunan dereleri (iletisim/dere/<ilçe>-merkez.json, git dışı) → ornek/veri/<ilçe>/dere.json (oyunun okuduğu; ornek/kasaba-dere-veri.js).
//   node araclar/kasaba-dere-yaz.mjs <ilçe>     Elle düzeltme aşağıdaki EL'de: { al: kullanılacak dere sıraları, kes: { sıra: [baştan, sondan atılan metre] }, derin, sil, yol, en,
// eski: { sıra: metre | [metre, haritadaki adı, [x0, z0, x1, z1] yalnız bu kutuda] } haritadaki çizgi yeni okunandan 14 m'den çok, bu kadardan az uzaksa silinir (ikinci bir dere gibi durmasın),
// kuru: [uyduda su görünmeyen dereler: çakıllı boş yatak], duzelt: [[sıra, ilk nokta, son nokta, yerine geçen noktalar], …] }
// Kol, bağlandığı yatağın kıyısından önce biter (iki yatağın kesiti üst üste binmesin); bağlantı kapalı ağızdır.
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..');
const EL = {
  // kuzey hendeği: oyunda toprak yol sanılmış, uyduda kazılmış hendek. Doğudaki yarığın son 130 m'si patikayla karışıyor: çizilmedi
  diyadin: { kuru: [2, 3, 4, 5], kes: { 5: [0, 130] }, yolSil: [[[-262, -1281], [72, -1193]], [[72, -1193], [251, -1293]]] },
  taslicay: { duzelt: [[0, [93, 517], [20, 560], [[93, 512, 3, 0, 0], [80, 520, 3, 0, 0], [70, 526, 3, 0, 0], [59, 528.5, 2.6, 0, 0], [48, 534, 3, 0, 0], [36, 546, 3, 0, 0], [20, 560, 3, 0, 0]]]] }, // çarşı köprüsü: su uyduda oyundaki köprünün altından geçiyor
  eleskirt: { kuru: [1, 3, 4, 5, 6, 7], eski: { 2: 130 }, duzelt: [[0, [-418, -955], [-413, -945], [[-417.5, -958, 2, 0, 0], [-415, -951, 2.2, 0, 0], [-410, -946, 2, 0, 0]]], [2, [1673, 626], [1765, 632], [[1673, 626, 5, 0, 0], [1700, 617, 5, 0, 0], [1720, 615.5, 5, 0, 0], [1741, 620, 5, 0, 0], [1765, 632, 5, 0, 0]]]] }, // ana dere uyduda düzeltilmiş, haritadaki eski çizgi doğuda 87 m'ye dek güneyde kalıyor: o parça silinir
  merkez: { eski: { 0: [40, '', [-1700, 100, -1400, 420]] }, kes: { 2: [240, 0] } }, // Şeriyan: Hanibaba Bulvarı'nın güneyinde haritadaki çizgi 20-35 m kayık. Kuzeydeki derenin ilk 240 m'si oyunun ince zemininin dışında
  dogubayazit: { kuru: [1, 2, 3, 5], kes: { 4: [0, 10] } }, // ucu köprünün tam altına denk geliyordu
  tutak: { kuru: [1, 3, 5] },
  hamur: { al: [0, 2, 3, 4, 5] }, // 1: doğudan gelen kol yazılmadı (uyduda kopuk izler, su yok)
};
const yaz = (ad) => {
  const M = JSON.parse(fs.readFileSync(path.join(KOK, 'iletisim/dere', ad + '-merkez.json'), 'utf8')), el = EL[ad] ?? {}, al = el.al ?? M.dereler.map((_, i) => i);
  const uz = (H, x, z) => { let e = 1e9, w = 0; for (let i = 1; i < H.length; i++) { const [ax, az, aw] = H[i - 1], [bx, bz, bw] = H[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), u = Math.hypot(x - ax - dx * t, z - az - dz * t); if (u < e) { e = u; w = aw + (bw - aw) * t; } } return [e, w]; };
  const kirp = (H, m) => { H = [...H]; while (m > 0 && H.length > 2) { const [a, b] = H, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L <= m) { H.shift(); m -= L; continue; } const t = m / L; H[0] = a.map((v, i) => (i < 3 ? Math.round((v + (b[i] - v) * t) * 10) / 10 : v)); break; } return H; };
  const D = al.map((i) => { const d = M.dereler[i], [bas, son] = el.kes?.[i] ?? [0, 0]; let H = d.hat.map((h) => [...h]); for (const [s, a, b, y] of el.duzelt ?? []) if (s === i) { const bul = (q) => H.findIndex((h) => h[0] === q[0] && h[1] === q[1]); H.splice(bul(a), bul(b) - bul(a) + 1, ...y); } H = kirp(H, bas); H = kirp(H.reverse(), son).reverse(); return { d, H }; });
  D.forEach((o, no) => { D.forEach((p, k) => { if (k === no) return; for (const uc of [false, true]) { const Q = uc ? [...o.H].reverse() : o.H, [x, z] = Q[0], [e, w] = uz(p.H, x, z); if (e > 14 || (p.H.length < o.H.length ? false : false)) continue; // yalnız kolun kendisi kırpılır: ucu ötekinin ortasına değen
        const u1 = Math.hypot(p.H[0][0] - x, p.H[0][1] - z), u2 = Math.hypot(p.H.at(-1)[0] - x, p.H.at(-1)[1] - z); if (Math.min(u1, u2) < 3 && no < k) continue; let R = Q; for (let g = 0; g < 60 && uz(p.H, R[0][0], R[0][1])[0] < w + 7; g++) R = kirp(R, 1); o.H = uc ? R.reverse() : R; } }); });
  const son = { dereler: D.map(({ d, H }) => ({ ...(d.ad ? { ad: d.ad } : {}), hat: H, ...(d.kapali?.length ? { kapali: d.kapali.map((k) => [k[0].slice(0, 2), k[1].slice(0, 2)]) } : {}), ...(el.derin?.[M.dereler.indexOf(d)] ? { derin: el.derin[M.dereler.indexOf(d)] } : {}), ...(d.kuru || el.kuru?.includes(M.dereler.indexOf(d)) ? { kuru: 1 } : {}) })), ...(el.yol ? { yol: el.yol } : {}), ...(el.sil ? { sil: el.sil } : {}), ...(el.yolSil ? { yolSil: el.yolSil } : {}), ...(el.en ? { en: el.en } : {}) };
  if (el.eski) { // haritadaki kayık çizgi: 10 m'de bir daire
    const S = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri', ad === 'dogubayazit' ? '' : ad, 'sehir.json'), 'utf8')); son.sil = [...(son.sil ?? [])];
    for (const [i, v] of Object.entries(el.eski)) { const [m, ad2, kutu] = Array.isArray(v) ? v : [v, M.dereler[+i].ad ?? ''], H = D[al.indexOf(+i)].H; for (const { p, ad: a } of S.dereler) { if (ad2 ? !a || !ad2.includes(a) : a) continue; for (let k = 2; k < p.length; k += 2) { const L = Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]); for (let t = 0; t < L; t += 10) { const x = p[k - 2] + (p[k] - p[k - 2]) * t / L, z = p[k - 1] + (p[k + 1] - p[k - 1]) * t / L, e = uz(H, x, z)[0], u = Math.min(Math.hypot(x - H[0][0], z - H[0][1]), Math.hypot(x - H.at(-1)[0], z - H.at(-1)[1])); if (e > 14 && e < m && u > e + 1 && (!kutu || (x > kutu[0] && z > kutu[1] && x < kutu[2] && z < kutu[3]))) son.sil.push([Math.round(x), Math.round(z), 12]); } } } }
  }
  const y = path.join(KOK, 'ornek/veri', ad === 'dogubayazit' ? '' : ad, 'dere.json'); fs.writeFileSync(y, '{ "kaynak": "uydu görüntüsünden gözle okuma; derinlik ve duvar tahmin. Üreten: araclar/kasaba-dere-yaz.mjs", "dereler": [\n' + son.dereler.map((d) => '  ' + JSON.stringify(d)).join(',\n') + '\n]' + Object.entries(son).filter(([k]) => k !== 'dereler').map(([k, v]) => `, "${k}": ${JSON.stringify(v)}`).join('') + ' }\n');
  console.log(ad, son.dereler.map((d) => { let L = 0; for (let i = 1; i < d.hat.length; i++) L += Math.hypot(d.hat[i][0] - d.hat[i - 1][0], d.hat[i][1] - d.hat[i - 1][1]); return Math.round(L) + ' m'; }).join(', '), '→', path.relative(KOK, y));
};
for (const ad of process.argv.slice(2)) yaz(ad);
