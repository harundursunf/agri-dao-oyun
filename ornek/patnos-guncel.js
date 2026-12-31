// Patnos binalarının bugünkü hâli: kat, renk, dükkân, iş kolu; uyduda görülüp oyunda olmayan yapılar da burada eklenir.
//   Kaynak: çarşı caddesi ve büyük caminin doğusundaki parke sokak için araçtan çekilmiş sürüş videosu (26 Nisan 2025, uydu karesiyle aynı gün);
//   mahalleler için sokak kayıtları (ciktilar/ilce-sokak/Patnos; 2023 ve sonrası). Mahalle tablosu: patnos-guncel-mahalle.js
//   yapiGuncelle(sehir): dunyaKur'dan önce, patnos-dukkan.js patnosDukkanVeri'nin başında çağrılır; dükkânı burada yazan bina için hesap yapılmaz.
//   Adres satırında ?guncel=0: eski hâl (kıyas için).
// Yalnız genel iş kolu adı yazılır, işletme adı yazılmaz. Bina yeri ve tabanı uydudan. Seçilemeyen bina burada yoktur.
import { dukkanKenar } from './merkez-cephe.js';
import { MAHALLE, MAHALLE_EK } from './patnos-guncel-mahalle.js';
import { UYDU_EK, TABAN } from './patnos-guncel-ek.js';
import { sokakGuncelle } from './patnos-sokak.js';

export const ESKI = typeof location !== 'undefined' && new URLSearchParams(location.search).get('guncel') === '0';
const PVC = '#f3f1ec', DOVME = '#4a4c4f', CAMLI = { pEn: 2.5, pBoy: 1.75, pAralik: 3.1 }; // beyaz doğrama, demir korkuluk, üst katı boydan camlı
// bina (g- öneki atılmış) → bugünkü hâli. kat · cephe · zemin (dükkân katı) · cati, catiRenk · balkon, korkuluk · cikma · cerceve · yan: penceresiz yüz(ler), rengi sagirRenk
//   on: dükkânlı yüz(ler) (K, G, D, B; ikisi: 'KD') · is: o yüzdeki iş kolları, sokaktan bakana SOLDAN SAĞA; iki yüz varsa [[…], […]]
//   isBD: aynı şey ama batıdan doğuya (kuzeyden güneye) yazılı: video sırası · ? seçilmiyor (tahminle dolar), - kepenk kapalı ve levhasız, 0 camekân boş ve levhasız
//   dukkan: false: dükkân yok · sil: yapı artık yok · p: tabanı değişti (x, z) · bol: ön yüz boyunca [baş, son, {alanlar}] (0..1, batıdan doğuya): tek dam altındaki ayrı yapılar
const BINA = {
  // ===== çarşı caddesinin kuzeyi, batıdan doğuya =====
  'merkez-2-303': { kat: 6, cephe: '#6fa8cf', zemin: '#6795b4', cerceve: PVC },
  'merkez-2-305': { kat: 3, on: ['G'], isBD: ['LOKANTA', 'SEYAHAT'], cephe: '#e6d267', zemin: '#cfc08a', cerceve: PVC, yan: ['B'], sagirRenk: '#a5a19a' },
  'merkez-2-306': { kat: 3, on: ['G'], isBD: ['KIRTASİYE'], cephe: '#c8434c', zemin: '#b04a4e', cerceve: PVC },
  'merkez-2-307': { kat: 2, on: ['G'], isBD: ['FIRIN'], cephe: '#9b8b78', zemin: '#8f7d69', cerceve: '#2f4a66', ...CAMLI },
  'merkez-2-308': { kat: 4, on: ['G'], isBD: ['UCUZLUK', 'MARKET'], cephe: '#e9c75a', zemin: '#cfc7a8', balkon: true, korkuluk: DOVME, tente: true, tenteRenk: '#a8322e' },
  'merkez-2-309': { kat: 5, on: ['G'], isBD: ['KUAFÖR', 'BERBER', 'TELEFON', 'HALI · PERDE'], cephe: '#e3c3c8', zemin: '#c9b1b3', balkon: true, korkuluk: '#d9a3ad', cerceve: PVC },
  'merkez-2-310': { kat: 5, on: ['G'], isBD: ['TERZİ', 'LOKANTA'], cephe: '#e6dcc2', zemin: '#c9bfa6', cerceve: '#3f6f9e' },
  'merkez-2-311': { kat: 6, on: ['G'], isBD: ['CAFE'], cephe: '#cdbd97', zemin: '#4d4f52', cikma: true, balkon: true, korkuluk: '#cdbd97' },
  'merkez-2-314': { kat: 2, on: ['G'], isBD: ['TELEFON'], cephe: '#dcdad4', zemin: '#c5c2ba' },
  'merkez-2-316': { kat: 1, on: ['G'], isBD: ['TELEFON', 'BİLGİSAYAR'], cephe: '#a9a9a6', zemin: '#a9a9a6' },
  'merkez-2-317': { kat: 2, on: ['G'], isBD: ['NALBUR', 'LOKANTA'], tente: true, tenteRenk: '#a8322e' },
  'merkez-2-318': { kat: 2, on: ['G'], isBD: ['GİYİM', 'GİYİM', 'TUHAFİYE'], cephe: '#b9b4aa', zemin: '#a9a49a', ...CAMLI },
  'merkez-2-319': { kat: 2, on: ['G'], isBD: ['UCUZLUK'], cephe: '#a8524a', zemin: '#8f4a44' },
  'merkez-2-321': { kat: 2, on: ['G'], isBD: ['UCUZLUK', 'ZÜCCACİYE', 'KIRTASİYE'], cephe: '#dcdcd8', zemin: '#7f97b4', yan: ['B'], sagirRenk: '#a5a19a', ...CAMLI },
  'merkez-2-322': { kat: 2, on: ['G', 'B'], isBD: [['FIRIN', 'CAFE'], ['CAFE']], cephe: '#8a2f3c', zemin: '#7a2c37', tente: true, tenteRenk: '#a8322e' },
  'merkez-2-325': { kat: 4, on: ['G'], isBD: ['GİYİM'], cephe: '#8f8c88', zemin: '#dcdad6', yan: ['B'], sagirRenk: '#c2b69e' },
  'merkez-2-329': { kat: 4, on: ['G'], isBD: ['SİGORTA', 'GİYİM', 'GİYİM', 'AYAKKABI'], cephe: '#e6e4dc', zemin: '#c9c5ba', cerceve: '#d8b65a' },
  'merkez-2-330': { kat: 5, on: ['G'], isBD: ['EMLAK', 'BİLGİSAYAR'], cephe: '#b4636a', zemin: '#a0595f', balkon: true, korkuluk: '#c98288' },
  'merkez-2-331': { kat: 1, on: ['G'], isBD: ['HALI · PERDE', 'BİJUTERİ'], tente: true, tenteRenk: '#d9b13c' },
  'merkez-2-334': { kat: 2, on: ['G'], isBD: ['TELEFON', 'GİYİM'] },
  'merkez-2-335': { kat: 6, on: ['G'], isBD: ['BANKA'], cephe: '#c9c3b6', zemin: '#2f8fd0', yan: ['B'], sagirRenk: '#b0a797', ...CAMLI },
  'merkez-2-336': { kat: 6, on: ['G'], isBD: ['BEYAZ EŞYA'], cephe: '#dcdcd8', zemin: '#2b2d30' },
  'merkez-2-338': { kat: 5, on: ['G'], isBD: ['TUHAFİYE', 'GİYİM', 'SEYAHAT'], cephe: '#e4e4e1', zemin: '#c5c2ba', balkon: true, korkuluk: '#e4e4e1' },
  'merkez-2-339': { on: ['G'], bol: [[0, 0.5, { kat: 2, isBD: ['GİYİM'], cephe: '#8f9396', zemin: '#7c8083', ...CAMLI }], [0.5, 1, { kat: 2, isBD: ['LOKANTA'], cephe: '#2f7d4f', zemin: '#2a6e46' }]] },
  'merkez-2-342': { kat: 2, on: ['G'], isBD: ['CAFE'], cephe: '#4b4e52', zemin: '#3d4043', ...CAMLI },
  'merkez-2-344': { sil: true }, // uyduda yandaki apartmanın gölge dilimi
  'merkez-2-346': { kat: 4, p: [31.5, -92.2, 37.9, -92.6, 31.6, -79.3, 25, -76.8] }, // tabanı gölgeye göre çıkarılmıştı
  'merkez-2-347': { kat: 2, on: ['G', 'B'], isBD: [['KASAP'], ['?']], cephe: '#dedcd6', zemin: '#c5c2ba' },
  'merkez-2-353': { kat: 2, on: ['G'], isBD: ['GİYİM'] },
  'merkez-2-355': { kat: 5, on: ['G'], isBD: ['TELEFON', 'TELEFON', 'BİJUTERİ'], cephe: '#d9c65a', zemin: '#a9a07a', cerceve: '#33506f', balkon: true, korkuluk: '#d9c65a', yan: ['B'], sagirRenk: '#b3a98f' },
  // ===== çarşı caddesinin güneyi, batıdan doğuya =====
  'merkez-1-129': { kat: 2, on: ['K'], isBD: ['LASTİK'], cephe: '#a9a6a0', zemin: '#98958f', yan: ['B'], sagirRenk: '#9c5f4a' },
  'merkez-1-130': { kat: 1, on: ['K'], isBD: ['MANAV'], yan: ['B'], sagirRenk: '#b5ab99' },
  'merkez-1-131': { kat: 1, on: ['K'], isBD: ['KIRTASİYE'], cephe: '#2e2f31', zemin: '#2e2f31' },
  'merkez-1-132': { kat: 5, on: ['K'], isBD: ['GİYİM'], cephe: '#b98f95', zemin: '#a07d82', yan: ['B'], sagirRenk: '#b3aa9b' },
  'merkez-1-133': { kat: 3, on: ['K'], isBD: ['ZÜCCACİYE', 'ÇİĞ KÖFTE', 'BİJUTERİ'], cephe: '#c9c2ae', zemin: '#b3ac98', silme: true, silmeRenk: '#e2dccb' },
  'merkez-1-134': { kat: 6, on: ['K', 'B'], isBD: [['GİYİM', 'GİYİM'], ['GİYİM', 'GİYİM', '?']], cephe: '#8fa3b5', zemin: '#4d5257', balkon: true, korkuluk: '#a9b9c7', cikma: true },
  'merkez-1-135': { kat: 2, on: ['K'], isBD: ['SİGORTA', 'GİYİM', 'GİYİM'], ...CAMLI },
  'merkez-1-140': { on: ['K'], bol: [[0, 0.5, { kat: 3, isBD: ['BANKA'], cephe: '#d9d8d3', zemin: '#c4c6c8' }], [0.5, 1, { kat: 3, isBD: ['KARGO', 'EMLAK'], cephe: '#a5646a', zemin: '#8f585d' }]] },
  'merkez-1-142': { sil: true }, // bina değil, tenteli bekleme durağı
  'merkez-1-283': { kat: 3, cephe: '#d3c58f', zemin: '#c0b382', dukkan: false },
  'merkez-1-144': { kat: 5, on: ['K', 'B'], isBD: [['MARKET', 'OPTİK'], ['OTO KİRALAMA', '?', '?']], cephe: '#dfb878', zemin: '#5b8fc4', cikma: true, balkon: false, cerceve: PVC },
  'merkez-1-146': { kat: 1, on: ['K'], isBD: ['TELEFON', 'OPTİK'] },
  'merkez-1-147': { kat: 1, on: ['K'], isBD: ['LOKANTA'] },
  'merkez-1-150': { kat: 1, on: ['K'], isBD: ['KIRTASİYE', 'ÇİÇEKÇİ'] },
  'merkez-1-151': { kat: 1, on: ['K'], isBD: ['TAVUK DÖNER'] },
  'merkez-1-153': { on: ['K'], bol: [[0, 0.55, { kat: 6, isBD: ['BANKA'], cephe: '#e2e1dc', zemin: '#c9c6bf' }], [0.55, 1, { kat: 2, on: ['K', 'D'], isBD: [['GİYİM', 'ÇOCUK GİYİM'], ['GİYİM', 'GİYİM', '?']], cephe: '#7a4f86', zemin: '#6d4a78', cati: 'duz', ...CAMLI }]] },
  'merkez-1-287': { on: ['K'], bol: [[0, 0.72, { kat: 4, on: ['K', 'B'], isBD: [['CAFE', 'CAFE'], ['CAFE', '?', '?']], cephe: '#5a5f66', zemin: '#44484d', silme: true, silmeRenk: '#d9772b', ...CAMLI }], [0.72, 1, { kat: 3, isBD: ['TELEFON'], cephe: '#cdbf9f', zemin: '#b5a88b' }]] },
  'merkez-1-288': { kat: 2, on: ['K'], isBD: ['GİYİM', 'MARKET'] },
  'merkez-1-292': { kat: 1, on: ['K'], isBD: ['TAVUK DÖNER'], cati: 'duz' },
  'merkez-1-155': { kat: 1, on: ['K'], isBD: ['SEYAHAT'], cephe: '#e8e8e4', zemin: '#e8e8e4' },
  // ===== büyük caminin doğusundaki parke sokak, kuzeyden güneye =====
  'merkez-1-261': { kat: 7, on: ['B'], isBD: ['GİYİM', 'GİYİM', 'MARKET', 'TELEFON'], cephe: '#e4e1da', zemin: '#4a4d51', silme: true, silmeRenk: '#a5562e', balkon: false, cikma: true, cerceve: '#33383d', yan: ['K'], sagirRenk: '#e4e1da' }, // beyaz, kahverengi kuşaklı; kuzey yüzü sokağa kör duvar
  'merkez-1-262': { kat: 7, on: ['B'], isBD: ['GİYİM', 'CAFE'], cephe: '#d9cdb4', zemin: '#4b5a5b', balkon: true, korkuluk: '#a5562e', cikma: true },
  'merkez-1-263': { kat: 6, cephe: '#d3c4a6', zemin: '#b7a98d', silme: true, silmeRenk: '#8a5a44', cerceve: PVC, dukkan: false }, // otel tipi: taş görünümlü cephe
  'merkez-1-264': { kat: 5, on: ['B'], isBD: ['CAFE', 'KURUYEMİŞ'], cephe: '#cfcabd', zemin: '#a8a398', balkon: true, korkuluk: DOVME },
  'merkez-1-265': { kat: 5, on: ['B'], isBD: ['MOBİLYA', 'MOBİLYA', 'MOBİLYA'], cephe: '#e0d8d0', zemin: '#8f9291', cikma: true, balkon: true, korkuluk: '#9a4a52', silme: true, silmeRenk: '#9a4a52' },
  'merkez-1-274': { kat: 3, on: ['B'], isBD: ['TERZİ', 'HALI · PERDE'], cephe: '#dedad0', zemin: '#8d8f90', balkon: true, korkuluk: '#9a4a52' },
  'merkez-1-275': { kat: 5, on: ['B'], isBD: ['MARKET', '-'], cephe: '#b7afa2', zemin: '#a09889', yan: ['K'], sagirRenk: '#9d958a', cati: 'duz' },
  'merkez-1-277': { kat: 6, p: [-72.4, 56.4, -53.6, 56.6, -53.6, 74.6, -71, 73.9], on: ['D'], isBD: ['OTO PARÇA'], cephe: '#e2e2de', zemin: '#cfcfca', cerceve: '#2b2e31', balkon: false, dukkan: true },
  'merkez-1-279': { kat: 1, on: ['D'], isBD: ['0'], cephe: '#d9c9a0', zemin: '#c0774f' },
  'merkez-1-280': { kat: 3, on: ['D'], isBD: ['TEKSTİL', 'MOBİLYA', 'MOBİLYA'], cephe: '#c9b79c', zemin: '#b3a288', yan: ['K'], sagirRenk: '#bfae93', cati: 'kirma', catiRenk: '#5f4a42' },
  'merkez-1-36': { sil: true }, // uyduda park etmiş arabalar; taksi durağı kulübesi EK'te
};
// uyduda ve videoda görülüp mahalle verisinde olmayan yapılar. p: x, z
const EK = [
  { id: 'cami-yani-bati', p: [-92.7, 16.7, -71.3, 22.6, -73.4, 42.8, -95.9, 40.3], kat: 6, cephe: '#a9aaa8', zemin: '#9b9c9a', cati: 'besik', catiRenk: '#b4363b', cerceve: PVC, balkon: false }, // büyük caminin güneyindeki uzun gri apartman (iki blok)
  { id: 'cami-yani-dogu', p: [-71.3, 22.6, -43.4, 31, -46.3, 44.6, -73.4, 42.8], kat: 6, on: ['D'], isBD: ['ECZANE', '-'], cephe: '#a9aaa8', zemin: '#9b9c9a', cati: 'besik', catiRenk: '#b4363b', cerceve: PVC, balkon: false },
  { id: 'taksi-kulube', p: [-41.8, 27.8, -33.8, 29.9, -34.9, 33.7, -42.9, 31.6], kat: 1, cephe: '#e0b52e', zemin: '#e0b52e', cati: 'duz', catiRenk: '#b4463a' }, // cami duvarının bitiminde sarı kulübe
];
// Bu yolun ucu, uyduda büyük caminin güneyindeki apartmanın içinden geçiyordu: apartmanın batısındaki boşlukta biter
const YOL_KES = { a: [-51.1, 79], b: [-104.5, 36.9] };
// 14 Nisan Caddesi'nin çarşı girişi: yolun ortasındaki hayalet bina (merkez-2-408) silinince yol, uydudaki yerine (batıda 10 m'ye varan kayma) alınır: [x, z, yeni x]
const YOL_KAY = [[169.3, -221.8, 171.5], [169.3, -227.9, 173.4], [167.6, -240.5, 176], [167.6, -243.6, 177], [168.7, -249.5, 179], [170.6, -255.4, 180], [174.1, -262.4, 181], [177.7, -269.4, 182.5], [179.6, -276.8, 183.8], [181.4, -284.2, 185.5], [185.5, -291, 187.5], [189.5, -297.8, 189.5]];
// bahçe duvarının vur(D)(x, z) doğru dönen parçasını keser, kalan parçalar durur
function duvarKes(sehir, vur) {
  if (Array.isArray(sehir.mahalleDuvar)) sehir.mahalleDuvar = sehir.mahalleDuvar.flatMap((D) => {
    const v = Array.isArray(D) && vur(D); if (!v) return [D]; const P = []; let R = [], degdi = false;
    for (let i = 0; i < D.length; i += 2) {
      if (R.length) { const ax = D[i - 2], az = D[i - 1], bx = D[i], bz = D[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.7)); let k = 1; while (k < n && !v(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) k++;
        if (k < n) { degdi = true; R.push(ax + ((bx - ax) * (k - 1)) / n, az + ((bz - az) * (k - 1)) / n); P.push(R); R = []; let m = n - 1; while (m > k && !v(ax + ((bx - ax) * m) / n, az + ((bz - az) * m) / n)) m--; if (m < n - 1 && !v(bx, bz)) R.push(ax + ((bx - ax) * (m + 1)) / n, az + ((bz - az) * (m + 1)) / n); } }
      if (v(D[i], D[i + 1])) { degdi = true; P.push(R); R = []; } else R.push(D[i], D[i + 1]);
    }
    P.push(R); return degdi ? P.filter((q) => q.length >= 4 && Math.hypot(q[0] - q.at(-2), q[1] - q.at(-1)) > 8) : [D]; }); // 8 m'den kısa kalan parça ortada tek başına duruyordu
}
// kayıtta dükkânı olan yüzün önü açılır: yüz ile yol arasında (en çok 18 m; önünde yol yoksa 6 m) kalan bahçe duvarı kesilir, yolun karşısındakine dokunulmaz
function onAc(sehir) {
  const Y = [], A = []; for (const { p } of sehir.yollar ?? []) for (let i = 2; i < (p?.length ?? 0); i += 2) A.push([p[i - 2], p[i - 1], p[i], p[i + 1]]);
  for (const b of sehir.binalar) if (b.dukkan && b.ek?.kayit) for (const i of b.ek.onYuz ?? []) {
    const p = b.p, n = p.length / 2, j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az, l = Math.hypot(dx, dz), k = donus(p), nx = (dz * k) / l, nz = (-dx * k) / l; let der = 18, yolVar = false;
    const x0 = Math.min(ax, ax + dx) - 18, x1 = Math.max(ax, ax + dx) + 18, z0 = Math.min(az, az + dz) - 18, z1 = Math.max(az, az + dz) + 18, B = A.filter((q) => (q[0] > x0 || q[2] > x0) && (q[0] < x1 || q[2] < x1) && (q[1] > z0 || q[3] > z0) && (q[1] < z1 || q[3] < z1));
    for (const t of [0.2, 0.5, 0.8]) { const x = ax + dx * t, z = az + dz * t; for (const [px, pz, qx, qz] of B) { const ux = qx - px, uz = qz - pz, h = nx * uz - nz * ux; if (Math.abs(h) < 1e-6) continue; const d = ((px - x) * uz - (pz - z) * ux) / h, w = ((px - x) * nz - (pz - z) * nx) / h; if (d > 0 && d < der && w >= 0 && w <= 1) { der = d; yolVar = true; } } } if (!yolVar) der = 6;
    const X = [ax, ax + dx, ax + nx * der, ax + dx + nx * der], Z = [az, az + dz, az + nz * der, az + dz + nz * der]; Y.push({ x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), ic: (x, z) => { const u = ((x - ax) * dx + (z - az) * dz) / l, d = (x - ax) * nx + (z - az) * nz; return u > -0.4 && u < l + 0.4 && d > 0.05 && d < der; } });
  }
  duvarKes(sehir, (D) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < D.length; i += 2) { x0 = Math.min(x0, D[i]); x1 = Math.max(x1, D[i]); z0 = Math.min(z0, D[i + 1]); z1 = Math.max(z1, D[i + 1]); } const L = Y.filter((q) => q.x1 > x0 && q.x0 < x1 && q.z1 > z0 && q.z0 < z1); return L.length ? (x, z) => L.some((q) => q.ic(x, z)) : null; });
}
function yolDuzelt(sehir) {
  const Y = sehir.yollar ?? [], yakin = (p, i, [x, z]) => Math.hypot(p[i] - x, p[i + 1] - z) < 0.8;
  const n = Y.findIndex(({ p }) => { if (!p?.length || !yakin(p, 0, YOL_KES.a)) return false; for (let i = 2; i < p.length; i += 2) if (yakin(p, i, YOL_KES.b)) return true; return false; }); if (n < 0) return false;
  const y = Y[n]; let i = 2; while (!yakin(y.p, i, YOL_KES.b)) i += 2; sehir.yollar[n] = { ...y, p: y.p.slice(i) };
  for (const [x, z, X] of YOL_KAY) sehir.yollar.forEach((q, k) => { for (let j = 0; j < (q.p?.length ?? 0); j += 2) if (Math.hypot(q.p[j] - x, q.p[j + 1] - z) < 0.6) { q = sehir.yollar[k] = { ...q, p: q.p.slice() }; q.p[j] = X; } });
  const yolda = (x, z) => { for (let i = 1; i < YOL_KAY.length; i++) { const [, az, ax] = YOL_KAY[i - 1], [, bz, bx] = YOL_KAY[i], l = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); if (Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) < 4.6) return true; } return false; };
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((q) => !yolda(q[0], q[1]));
  duvarKes(sehir, () => yolda); return true;
}

const YON = { K: [0, -1], G: [0, 1], D: [1, 0], B: [-1, 0] };
// bina-cephe.js verisi gri olan evi rastgele soluk bir renge boyar (telefonda ve bilgisayarda başka çıkıyordu); kayıtta gri yazan bina gri kalsın diye rengi, o kuralın eşiğini geçecek kadar (doygunluk 0,19) ısıtılır. Beyazlara dokunulmaz
const griTut = (h) => { const d = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), e = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), k = [1, 3, 5].map((i) => d(parseInt(h.slice(i, i + 2), 16) / 255)), en = Math.max(...k), L = 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
  if (L < 0.12 || L > 0.5 || 1 - Math.min(...k) / en >= 0.17) return h; const i = k[2] >= k[0] + 0.004 ? 0 : 2; k[i] = en * 0.81; return '#' + k.map((v) => Math.round(e(v) * 255).toString(16).padStart(2, '0')).join(''); };
const donus = (p) => { let A = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return A > 0 ? 1 : -1; };
const icinde = (p, x, z) => { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) ic = !ic; return ic; };
function yuz(p, yon) { // istenen yana bakan yüzlerin en uzunu; yoksa -1
  const n = p.length / 2, k = donus(p), H = [...yon].reduce((a, q) => [a[0] + YON[q][0], a[1] + YON[q][1]], [0, 0]), h = Math.hypot(...H); let en = 0, r = -1;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dz), u = l && ((dz * H[0] - dx * H[1]) * k) / l / h; if (l > 2.4 && u > 0.7 && l * u > en) { en = l * u; r = i; } } return r;
}
// dört köşeli tabanı ön yüzü boyunca dilimler; a, b: 0..1, batıdan doğuya (D ve B yüzünde kuzeyden güneye)
function dilim(p, yon, a, b) {
  const i = yuz(p, yon); if (i < 0 || p.length !== 8) return null; const P = (k) => [p[(k % 4) * 2], p[(k % 4) * 2 + 1]], ara = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
  let [A, B, C, D] = [P(i), P(i + 1), P(i + 2), P(i + 3)]; const e = yon === 'K' || yon === 'G' ? 0 : 1; if (A[e] > B[e]) [A, B, C, D] = [B, A, D, C];
  return [...ara(A, B, a), ...ara(A, B, b), ...ara(D, C, b), ...ara(D, C, a)];
}
const ters = (p, i, yon) => { const k = dukkanKenar(p, i); return yon === 'K' || yon === 'G' ? k.ex < 0 : k.ez < 0; }; // batıdan doğuya yazılı liste bakana göre sağdan sola mı
function isle(b, { on, is, isBD, dukkan, p, bol, sil, yan, ...D }, S, ad) {
  const E = b.ek, once = b.kat; S.bina++; if (p) b.p = p;
  if (dukkan === false) { b.dukkan = E.dukkan = false; E.onYuz = []; E.dukkansiz = 1; }
  if (on) { const L = isBD ?? is, ic = Array.isArray(L?.[0]) ? L : [L], y = [], isler = {};
    on.forEach((q, n) => { const i = yuz(b.p, q); if (i < 0 || y.includes(i)) { S.yok.push(`${ad} ${q} yüzü`); return; } y.push(i); if (ic[n]) isler[i] = isBD && ters(b.p, i, q) ? [...ic[n]].reverse() : [...ic[n]]; });
    if (y.length) { b.dukkan = E.dukkan = true; E.onYuz = y; E.kayit = 1; E.isler = isler; S.dukkan++; } }
  Object.assign(E, D); if (D.cephe) { E.cephe = griTut(D.cephe); if (!D.zemin && !E.dukkan) E.zemin = E.cephe; } /* zemin katta eski rastgele renk kalmasın */ if (yan) { E.sagir = [...new Set(yan.map((q) => yuz(b.p, q)).filter((i) => i >= 0 && !E.onYuz?.includes(i)))]; }
  if (D.kat) { b.kat = D.kat; if (D.yarim == null) E.yarim = false; if (b.kat >= 3 && E.tur === 'mustakil') E.tur = 'apartman'; if (D.balkon == null && !D.cikma) E.balkon = b.kat >= 3 && (once < 3 || !!E.balkon); }
}
// eklenen yapının yerine düşen ağaç, park etmiş araba ve bahçe duvarı kalkar
function yerAc(sehir, L) {
  const KU = L.map(({ p }) => { const X = p.filter((_, i) => !(i % 2)), Z = p.filter((_, i) => i % 2); return [Math.min(...X) - 1, Math.min(...Z) - 1, Math.max(...X) + 1, Math.max(...Z) + 1, p]; }), ust = (x, z) => KU.some((k) => x > k[0] && x < k[2] && z > k[1] && z < k[3] && (icinde(k[4], x, z) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => icinde(k[4], x + a, z + c))));
  for (const ad of ['mahalleAgac', 'otoparkArac']) if (sehir[ad]) sehir[ad] = sehir[ad].filter((a) => !ust(a[0], a[1]));
  if (Array.isArray(sehir.mahalleDuvar)) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((D) => { if (!Array.isArray(D)) return true; for (let i = 0; i < D.length; i += 2) if (ust(D[i], D[i + 1])) return false; return true; });
}
export function yapiGuncelle(sehir) {
  if (ESKI || !Array.isArray(sehir?.binalar)) return null; if (sehir.patnosGuncel) return sehir.patnosGuncel;
  const S = (sehir.patnosGuncel = { bina: 0, dukkan: 0, ek: 0, silinen: 0, yok: [] }), T = { ...MAHALLE, ...BINA }; for (const ad in TABAN) T[ad] = { ...T[ad], p: TABAN[ad] };
  const kalan = new Set(Object.keys(T)), yeni = [], degisen = [];
  if (!yolDuzelt(sehir)) S.yok.push('yol ucu');
  for (const b of sehir.binalar) {
    const ad = String(b.id ?? '').replace(/^g-/, ''), D = kalan.has(ad) && b.ek && !b.ozel ? T[ad] : null; if (!D) { yeni.push(b); continue; } kalan.delete(ad);
    if (D.sil) { S.silinen++; continue; }
    const { bol, ...ortak } = D; if (!bol) { isle(b, D, S, ad); yeni.push(b); if (D.p) degisen.push(b); continue; }
    bol.forEach(([a, c, alan], i) => { const p = dilim(b.p, ortak.on[0], a, c); if (!p) { S.yok.push(ad + ' dilim'); if (!i) yeni.push(b); return; } const q = { ...b, id: b.id + (i ? 'bcdef'[i - 1] : ''), p, ek: { ...b.ek, sagir: undefined } }; isle(q, { ...ortak, ...alan }, S, ad); yeni.push(q); });
  }
  const EKLER = [...EK, ...MAHALLE_EK, ...UYDU_EK].map(({ id, p, tur, ...D }) => { const kat = D.kat ?? 1, b = { id: `g-ek-${id}`, p, kat, tarihi: 0, osm: 0, dukkan: false, mahalle: 'Patnos', ek: { kat, cati: 'duz', catiRenk: '#b9b4a9', cephe: '#cfc4ae', zemin: '#bab09c', parmaklik: false, tur: tur ?? (kat > 2 ? 'apartman' : 'mustakil'), yarim: false, filiz: false, balkon: false, silme: false, mahalle: 'Patnos' } }; isle(b, D, S, id); S.ek++; return b; });
  sehir.binalar = [...yeni, ...EKLER]; yerAc(sehir, [...EKLER, ...degisen]); onAc(sehir); S.sokak = sokakGuncelle(sehir); S.yok.push(...kalan, ...S.sokak.yok); return S;
}
export const BINA_TABLO = new Set([...Object.keys(MAHALLE), ...Object.keys(BINA), ...Object.keys(TABAN)]); // denetim için
