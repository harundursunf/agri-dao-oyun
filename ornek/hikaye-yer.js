// Hikâye yerleri: kişinin ve oyuncunun duracağı boş yer. Saf hesap (DOM ve three yok): oyunda hikaye.js, denetimde araclar/hikaye-denetle.mjs kullanır.
//   D: { yolda(x, z): araba yolunun üstünde mi, dolu(x, z): bina, duvar, su, eşya var mı, yuk(x, z): yerin yüksekliği (isteğe bağlı), ince(x, z, r, cb): çevredeki direk, gövde, park etmiş araç (ince-engel.js kaydı; yoksa bakılmaz) }
const bosMu = (D, x, z, pay = 0.55) => ![[0, 0], [pay, 0], [-pay, 0], [0, pay], [0, -pay]].some(([a, b]) => D.dolu(x + a, z + b));

// yolun (p) kenarında, yol dışında, dolu olmayan en yakın nokta; yüzü yola dönük. yakin: tercih edilen taraf (kişinin asıl yeri)
export function kenarBul(D, p, { yakin = null, enAz = 2, enCok = 13 } = {}) {
  for (let r = enAz; r <= enCok; r += 0.5) {
    let en = null, enP = 1e9;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (D.yolda(x, z) || !bosMu(D, x, z)) continue;
      const puan = yakin ? Math.hypot(x - yakin.x, z - yakin.z) : i * 0.001; if (puan < enP) { enP = puan; en = { x, z, yon: Math.atan2(p.x - x, p.z - z) }; }
    }
    if (en) return en;
  }
  return null;
}
// Yaya kamerası oyuncunun 4,6 m arkasındadır (kipler/yaya.js): kameradan kişiye bakışın önüne direk, ağaç gövdesi, tabela ya da araç düşüyor mu? 0: temiz, 1: tam önünde
const KAMERA_GERI = 4.6;
export function bakisKapali(D, p, hedef) {
  const L = Math.hypot(hedef.x - p.x, hedef.z - p.z) || 1, ux = (hedef.x - p.x) / L, uz = (hedef.z - p.z) / L, cx = p.x - ux * KAMERA_GERI, cz = p.z - uz * KAMERA_GERI, boy = L + KAMERA_GERI; let en = 0;
  D.ince?.(cx + (ux * boy) / 2, cz + (uz * boy) / 2, boy / 2 + 3, (e) => { const ex = e.x - cx, ez = e.z - cz, s = ex * ux + ez * uz, yari = e.boy ? e.R * 0.7 : 0.15; if (s < -yari || s > boy + 0.5) return; const gerek = Math.min(1.7, 0.75 + Math.max(0, s) * 0.22) + yari, q = Math.abs(ex * uz - ez * ux); if (q < gerek) en = Math.max(en, 1 - q / gerek); });
  for (const g of [1, 0.6, 0.3]) if (D.dolu(p.x - ux * KAMERA_GERI * g, p.z - uz * KAMERA_GERI * g)) { en = Math.max(en, 0.5); break; } // kamera duvara dayanıp öne kayar
  return en;
}
// oyuncunun yaya başladığı yer: kişiye (hedef) 6–8,5 m, arabanın dışında, arada duvar yok, kameranın önü açık, yüzü kişiye dönük. araba: { x, z, yon }
export function yayaBasla(D, hedef, araba) { return basAra(D, hedef, araba) ?? (D.yuk ? basAra({ ...D, yuk: null }, hedef, araba) : null); }
// a'dan b'ye düz yürünür mü: 20 cm'de bir, oyuncunun iki omzuyla bakılır (bahçe duvarı 20 cm kalınlıktadır); D.yuk verilirse 30 cm'den yüksek basamak (istinat duvarı, kaldırım seti) da engeldir
export function yuruAcik(D, a, b, dolu2 = null) {
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; let y0 = D.yuk?.(a.x, a.z);
  for (let s = 0; s <= L; s += 0.2) {
    const x = a.x + ux * s, z = a.z + uz * s; if (dolu2?.(x, z)) return false;
    for (const e of [0, 0.3, -0.3]) if (D.dolu(x - uz * e, z + ux * e)) return false;
    if (D.yuk) { const y = D.yuk(x, z); if (Math.abs(y - y0) > 0.3) return false; y0 = y; }
  }
  return true;
}
function basAra(D, hedef, araba) {
  const fx = Math.sin(araba.yon), fz = Math.cos(araba.yon);
  const arabada = (x, z) => { const dx = x - araba.x, dz = z - araba.z; return Math.abs(dx * fx + dz * fz) < 2.9 && Math.abs(dx * fz - dz * fx) < 1.6; };
  let en = null, enP = 1e9;
  for (const r of [7, 6.5, 7.5, 6, 8.2, 5.5]) for (let i = 0; i < 36; i++) {
    const a = araba.yon + Math.PI + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 18, x = hedef.x + Math.sin(a) * r, z = hedef.z + Math.cos(a) * r;
    if (arabada(x, z) || !bosMu(D, x, z, 0.7)) continue;
    if (!yuruAcik(D, { x, z }, hedef, arabada)) continue; const bakis = Math.atan2(hedef.x - x, hedef.z - z), kx = x - Math.sin(bakis) * KAMERA_GERI, kz = z - Math.cos(bakis) * KAMERA_GERI, yan = Math.abs(Math.atan2(Math.sin(Math.atan2(araba.x - kx, araba.z - kz) - bakis), Math.cos(Math.atan2(araba.x - kx, araba.z - kz) - bakis)));
    const puan = (D.yolda(x, z) ? 5 : 0) + (yan > 0.6 ? 2 : 0) + i * 0.07 + Math.abs(Math.hypot(x - araba.x, z - araba.z) - 7) * 0.4 + bakisKapali(D, { x, z }, hedef) * 14; if (puan < enP) { enP = puan; en = { x, z, yon: Math.atan2(hedef.x - x, hedef.z - z) }; }
  }
  return en;
}
