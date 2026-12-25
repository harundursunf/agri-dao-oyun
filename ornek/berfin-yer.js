// "Berfin: B Yüzü" yol hikâyesinin yerleri ve yol ilerlemesi (saf veri + hesap; three ve DOM yok). Yalnız Doğubayazıt.
// yon: atan2(ileri x, ileri z). Denetim: node araclar/berfin-yer-dene.mjs (oyunun gerçek yolu, binası, ağacı ve yükseltisiyle)
// Bekleme: İshak Paşa Sarayı yolunun sağ kenarı, son dolmuş durağından (-2607, -1760) 310 m sonra; son evler geride, dere yatağı 18 m arkada.
// Yolun üstü yerden 0,45 m yüksek: Berfin arabaya binerken bir basamak çıkar (yer her zaman zemin.yuzeyY ile okunur).
export const BEKLEME = { x: -2360.5, z: -1580, yon: 3.05, dur: { x: -2359.2, z: -1583.9, yon: 0.98 } }; // yüzü yola ve gelen arabaya dönük
export const DURAK_ALANI = { x: -2361.3, z: -1578.9, yon: 2.55, en: 6, boy: 4 };                          // yon: yola bakan yüz; en: yol boyunca, boy: yoldan içeri
export const VARIS = { x: 39, z: 88.2, yon: 2.19, r: 14 };                                              // meydanın güney ucundaki boşluk; park etmiş arabaların ve oturma kasalarının dışında
// Seyir yeri: yolun batı kenarındaki düzlük. Berfin'in karşısı ova ve kasaba (yön -2.2), sağ yanı saray. Kamera sağ arkasında: Berfin sol üçte birde, ova ortada, saray sağda.
export const SEYIR = { berfin: { x: -1.5, z: 115, yon: -2.2 }, oyuncu: { x: -1.9, z: 116.1, yon: -2.2 }, kamera: { x: 3, z: 116.6, y: 1935.3, bak: { x: -7, y: 1934.4, z: 108.9 } } };
export const YOL_BOY = 3994;                                                                              // BEKLEME.dur → VARIS (m)

// Yolun neresindeyiz: güzergâh ilk soruda yolAgi.rota ile bir kez kurulur, sonra yalnız bulunulan yerin çevresine bakılır (her karede çağrılabilir).
//   oran(x, z)  0–1, geri gitmez      kalan(x, z)  şimdi kalan yol (m)      uzak(x, z)  güzergâha uzaklık (m)      hazir  güzergâh kuruldu mu
// Güzergâh daha kurulamıyorsa oran 0, kalan YOL_BOY, uzak 0 döner; hata vermez. Hikâye baştan başlarken yeniden ilerlemeKur çağrılır.
export function ilerlemeKur(yolAgi) {
  let P = null, S = null, L = 0, i = 0, en = 0, bekle = 0, sx = NaN, sz = NaN, son = { s: 0, d: 0 };
  const m = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function kur() {
    if (P) return true; if (bekle-- > 0) return false; bekle = 60; // olmadıysa altmış soruda bir yeniden
    let r = null; try { r = yolAgi?.rota?.(BEKLEME.dur.x, BEKLEME.dur.z, VARIS.x, VARIS.z); } catch { return false; }
    if (!(r?.noktalar?.length > 3) || r.uzunluk > YOL_BOY * 1.3) return false;
    const A = [BEKLEME.dur.x, BEKLEME.dur.z], B = [VARIS.x, VARIS.z], O = r.noktalar.slice(1, -1); // uçlarda en yakın düğüme gidip geri dönen parça atılır
    while (O.length > 1 && m(O[1], A) < m(O[1], O[0])) O.shift(); while (O.length > 1 && m(O[O.length - 2], B) < m(O[O.length - 2], O[O.length - 1])) O.pop();
    P = [A, ...O, B]; S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + m(P[k], P[k - 1])); L = S[S.length - 1]; return true;
  }
  function ara(x, z, a, b) { // a..b parçalarında en yakın yer
    let e = null; for (let k = Math.max(1, a); k <= Math.min(P.length - 1, b); k++) {
      const [ax, az] = P[k - 1], ex = P[k][0] - ax, ez = P[k][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(ax + ex * t - x, az + ez * t - z);
      if (!e || d < e.d) e = { d, k, s: S[k - 1] + (S[k] - S[k - 1]) * t };
    } return e;
  }
  function yer(x, z) {
    if (x === sx && z === sz) return son; sx = x; sz = z;
    let e = ara(x, z, i - 3, i + 5); if (!e || e.d > 12) { const h = ara(x, z, 1, P.length); if (!e || h.d < e.d - 3) e = h; } // yolun dışında ya da ışınlandı: bütün güzergâh (yakın firkete kolu yolda giderken karışmaz)
    i = e.k; if (Math.hypot(x - VARIS.x, z - VARIS.z) <= VARIS.r) e.s = L;
    if (e.d < 300) en = Math.max(en, e.s / L); return (son = e); // güzergâhtan çok uzaktayken ilerleme sayılmaz
  }
  return {
    oran(x, z) { if (!kur()) return 0; yer(x, z); return en; },
    kalan(x, z) { if (!kur()) return YOL_BOY; const e = yer(x, z); return L - e.s + (e.d > 12 ? e.d : 0); },
    uzak(x, z) { return kur() ? yer(x, z).d : 0; },
    get hazir() { return !!P; }, get boy() { return L || YOL_BOY; }, get noktalar() { return P; },
  };
}
