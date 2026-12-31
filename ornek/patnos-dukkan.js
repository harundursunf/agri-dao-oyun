// Patnos çarşısının dükkân cepheleri: tabela kuşağı, inik kepenk, tente, yandan çıkan levha, kaldırıma konan mal ve küçük pazar yeri.
// Vitrini, kepengi, tenteyi, alnı ve klimayı merkez-cephe.js'in ortak dükkân düzeni çizer (aynı bölme: E.bolme); buradaki çizimleri yalnız o düzen yokken kullanılır.
// Hangi binanın dükkân olduğu elle listelenmez: mahalle verisindeki tabanların caddeye ya da çarşı sokağına bakan yüzünden HESAPLANIR (parçalar yeniden
// kurulunca da çalışır). Vitrini ve yarı inik kepengi ortak bina üreticisi çizer (bina.js, ek.dukkan + ek.onYuz); buradaki parçalar onun önüne oturur.
// Yazılar genel iş kolu adıdır, gerçek işletme adı değildir; iş kolu patnos-guncel.js tablosundan (2025 videosu, sokak kayıtları), orada olmayan binanınki TAHMİN. Görünüş: 2025 sürüş videosu ve drone videosu.
//   patnosDukkanVeri(sehir): dunyaKur'dan önce, mahalle ve cadde verisi işlendikten sonra → dükkân olan bina sayısı
//   patnosDukkanKur(zemin, { mobil }) → { grup, geceAyarla, engelMi, liste, sayi } ya da null
import * as THREE from './lib/three.module.js';
import { AYAR, binaDizini } from './sahne.js';
import { levhaCiz } from './levha-cizim.js';
import { dukkanOnuKur, IS_ONU } from './sokak-esya.js';
import { kapiOnunde, malYan, KANCA } from './merkez-cephe.js';
import { yapiGuncelle } from './patnos-guncel.js';

// Koordinatlar ham Esri 2025 karesinden (patnos-bak.py, KAY 0: oyunun kasabadaki çerçevesi).
export const PATNOS_DUKKAN_YER = {
  kutu: [-558, -377, 332, 563], // x0, z0, x1, z1
  cadde: [-484, -301, -430, -275, -363, -241, -300, -212, -207, -163, -127, -121, 20, -47, 79, -20, 129, 4, 193, 26], // çarşı caddesi, batıdan doğuya
  inen: [200, 15, 198, 27, 192, 66, 178, 103, 158, 142, 142, 167, 98, 246, 72, 291, 32, 349, 10, 386, -42, 474, -82, 530], // kavşaktan güneybatıya, saat kulesine inen yol
  uzak: 125, // bu iki caddeye bundan yakın sokaklar da çarşıdır (m)
  pazar: { x: 15.5, z: -44, ex: 0.94, ez: 0.342, bas: 3, bit: 19, v: [21, 27.5] }, // çarşı içindeki küçük açık pazar (drone videosu): cadde ekseni boyunca bas…bit, eksenden v metre güneyde iki sıra
};

// [yazı, zemin, yazı rengi, alt satır, biçim]
const IS = [
  ['MARKET', '#1f7a3f', '#ffffff', 'GIDA · İÇECEK · TEMİZLİK', 'isikli'], ['FIRIN', '#8a4a22', '#ffe9c4', 'EKMEK · PİDE', 'ahsap'], ['ECZANE', '#f4f5f2', '#c4202a', '', 'isikli'], ['BERBER', '#20242b', '#d8dde2', '', 'harf'],
  ['LOKANTA', '#1b1a19', '#e7bd55', 'ÇORBA · KEBAP · PİDE', 'harf'], ['TELEFON', '#1d56a8', '#ffffff', 'AKSESUAR · TAMİR', 'isikli'], ['GİYİM', '#18191c', '#f1efe9', 'BAY · BAYAN', 'harf'], ['ALTIN', '#1a1a1c', '#dcb24a', 'KUYUMCU', 'harf'],
  ['KIRTASİYE', '#c22a7a', '#ffffff', 'FOTOKOPİ · KİTAP', 'serit'], ['ÇOCUK GİYİM', '#f6d7de', '#7d2f63', '', 'isikli'], ['AYAKKABI', '#efece4', '#8c2323', 'ÇANTA', 'isikli'], ['TUHAFİYE', '#f3d21c', '#1c1c1e', 'İPLİK · DÜĞME', 'isikli'],
  ['BEYAZ EŞYA', '#c4242b', '#ffffff', '', 'isikli'], ['MOBİLYA', '#e9e6de', '#2c2c2e', 'YATAK · KOLTUK', 'isikli'], ['TAVUK DÖNER', '#e2a017', '#7a1410', '', 'isikli'], ['ÇAY EVİ', '#56371f', '#f2dfb6', '', 'ahsap'],
  ['PASTANE', '#d3571f', '#fff6e6', 'TATLI · PASTA', 'isikli'], ['KASAP', '#a51f26', '#ffffff', 'ET · SUCUK', 'serit'], ['MANAV', '#3c8a34', '#ffffff', '', 'isikli'], ['NALBUR', '#f08a1c', '#1c1c1e', 'HIRDAVAT · BOYA', 'serit'],
  ['HALI · PERDE', '#7b1e2f', '#f3e3c2', '', 'harf'], ['ZÜCCACİYE', '#f1f0ec', '#1e6f63', 'ÇEYİZ · MUTFAK', 'isikli'], ['EMLAK', '#f3c51d', '#1c1c1e', 'ARSA · KONUT', 'isikli'], ['KUAFÖR', '#6a2c66', '#ffffff', '', 'harf'],
  ['OPTİK', '#0f6f86', '#ffffff', 'GÖZLÜK', 'isikli'], ['ELEKTRİK', '#1a3f77', '#ffd634', 'TESİSAT · AYDINLATMA', 'serit'], ['KURUYEMİŞ', '#6b3f1d', '#f8d98a', '', 'ahsap'], ['OTO KİRALAMA', '#e9edf0', '#b3261e', '', 'isikli'],
  ['TEKSTİL', '#ded8ca', '#352f6b', 'KUMAŞ', 'isikli'], ['TERZİ', '#cfc7b6', '#3a3230', '', 'teneke'], ['TOPTAN GIDA', '#f2f1ec', '#1d6b35', '', 'serit'], ['ÇİĞ KÖFTE', '#b3261e', '#ffe14a', '', 'isikli'],
  ['OTO PARÇA', '#26282c', '#ff8b2b', '', 'serit'], ['LASTİK', '#dfe4e7', '#1d3f66', 'BALANS · ROT', 'isikli'], ['BİLGİSAYAR', '#173a5e', '#8fd0f2', '', 'isikli'], ['SİGORTA', '#e8eef4', '#1f4f94', '', 'isikli'],
  ['YEM · TOHUM', '#dfe6c8', '#3d5c1f', 'TARIM', 'serit'], ['SOBA · BORU', '#4a4d50', '#f1efe9', '', 'teneke'], ['KAHVALTI SALONU', '#24513a', '#f4ecd4', '', 'ahsap'], ['BİJUTERİ', '#f2dce6', '#8d2f63', 'HEDİYELİK', 'isikli'],
  // kepenk ve tenteyi ortak düzen çizerken (KANCA) dokuda boşalan yere: yalnız kayıttan gelir, tahminle dağıtılmaz
  ['CAFE', '#26282b', '#e7d9b8', 'KAHVE · TATLI', 'harf'], ['SEYAHAT', '#1f4f94', '#ffffff', 'OTOBÜS BİLETİ', 'isikli'], ['UCUZLUK', '#c4242b', '#ffe14a', 'HER ŞEY BURADA', 'isikli'], ['BANKA', '#2f8fd0', '#ffffff', '', 'isikli'], ['KARGO', '#e9edf0', '#1f4f94', '', 'isikli'], ['ÇİÇEKÇİ', '#2f6b45', '#f4ecd4', '', 'harf'],
];
const TEMEL = 40; // tahminle dağıtılan iş kolları; dokudaki 10 satır × 4
const IS_NO = Object.fromEntries(IS.map(([ad], i) => [ad, i]));
const IC = { SEYAHAT: 'EMLAK', BANKA: 'SİGORTA', KARGO: 'SİGORTA', UCUZLUK: 'ZÜCCACİYE', 'BİJUTERİ': 'ZÜCCACİYE', 'LASTİK': 'OTO PARÇA', 'YEM · TOHUM': 'TOPTAN GIDA', 'SOBA · BORU': 'NALBUR', 'OTO KİRALAMA': 'EMLAK', 'ÇİĞ KÖFTE': 'TAVUK DÖNER' }; // camın arkasında resmi olmayan iş kolu → ona benzeyen (vitrin-tur.js)
const YAN_SOKAK = new Set(['OTO PARÇA', 'LASTİK', 'NALBUR', 'YEM · TOHUM', 'SOBA · BORU', 'TERZİ', 'TOPTAN GIDA', 'ELEKTRİK', 'MOBİLYA', 'ÇAY EVİ']); // caddede seyrek, sokakta sık
const YAN_LEVHA = [['E', '#ffffff', '#d01f2a'], ['BERBER', '#20242b', '#ffffff'], ['LOKANTA', '#a51f26', '#ffffff'], ['TELEFON', '#1d56a8', '#ffffff'], ['ALTIN', '#1a1a1c', '#dcb24a'], ['DÖNER', '#e2a017', '#7a1410'], ['ÇAY', '#56371f', '#f2dfb6'], ['EMLAK', '#f3c51d', '#1c1c1e']];
const YAN_AD = { ECZANE: 0, BERBER: 1, LOKANTA: 2, TELEFON: 3, ALTIN: 4, 'TAVUK DÖNER': 5, 'ÇAY EVİ': 6, EMLAK: 7 };
const MAL = { MANAV: 'kasa', MARKET: 'kasa', 'TOPTAN GIDA': 'cuval', KURUYEMİŞ: 'cuval', 'YEM · TOHUM': 'cuval', AYAKKABI: 'raf', 'ZÜCCACİYE': 'raf', TUHAFİYE: 'raf', 'BİJUTERİ': 'raf', NALBUR: 'raf', 'GİYİM': 'aski', 'ÇOCUK GİYİM': 'aski', TEKSTİL: 'aski', FIRIN: 'dolap', KASAP: 'dolap', LOKANTA: 'pano', PASTANE: 'pano', 'TAVUK DÖNER': 'pano', 'ÇİĞ KÖFTE': 'pano' };

const rast = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const duzMu = (b) => Array.isArray(b.p) && typeof b.p[0] === 'number' && b.p.length >= 6;
const orta = (p) => { let x = 0, z = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { x += p[i * 2] / n; z += p[i * 2 + 1] / n; } return [x, z]; };
const alan2 = (p) => { let a = 0; for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a; };
const parcaya = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ex = ax + dx * t, ez = az + dz * t; return [Math.hypot(ex - x, ez - z), ex, ez]; };
const hatta = (x, z, p) => { let en = Infinity; for (let i = 2; i < p.length; i += 2) en = Math.min(en, parcaya(x, z, p[i - 2], p[i - 1], p[i], p[i + 1])[0]); return en; };
// tabanın i. kenarı, dışarıdan bakana soldan sağa (bina.js'deki sırayla aynı: n = (−ez, ex))
function kenar(p, i, A = alan2(p)) {
  const j = (i + 1) % (p.length / 2); let ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1]; if (A > 0) [ax, az, bx, bz] = [bx, bz, ax, az];
  const L = Math.hypot(bx - ax, bz - az) || 1e-6, ex = (bx - ax) / L, ez = (bz - az) / L; return { i, ax, az, bx, bz, L, ex, ez, nx: -ez, nz: ex };
}
function yolDizini(yollar, K) { // 24 m'lik kovalarda yol parçaları
  const H = 24, kova = new Map();
  yollar.forEach((y) => { if (!y.p || !(y.g > 2)) return; for (let i = 2; i < y.p.length; i += 2) { const q = [y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1], y.g / 2]; if (Math.max(q[0], q[2]) < K[0] - 40 || Math.min(q[0], q[2]) > K[2] + 40 || Math.max(q[1], q[3]) < K[1] - 40 || Math.min(q[1], q[3]) > K[3] + 40) continue;
    for (let a = Math.floor((Math.min(q[0], q[2]) - 16) / H); a <= Math.floor((Math.max(q[0], q[2]) + 16) / H); a++) for (let c = Math.floor((Math.min(q[1], q[3]) - 16) / H); c <= Math.floor((Math.max(q[1], q[3]) + 16) / H); c++) { const k = a * 65536 + c; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(q); } } });
  return (x, z) => kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? [];
}

let SEHIR = null;
export function patnosDukkanVeri(sehir) {
  SEHIR = sehir; const Y = PATNOS_DUKKAN_YER, K = Y.kutu, adaylar = []; if (!sehir?.binalar?.length || !sehir.yollar?.length) return 0;
  yapiGuncelle(sehir); // bugünkü kat, renk, dükkân (patnos-guncel.js)
  const cevre = sehir.binalar.filter((b) => duzMu(b) && b.p[0] > K[0] - 60 && b.p[0] < K[2] + 60 && b.p[1] > K[1] - 60 && b.p[1] < K[3] + 60); if (!cevre.length) return 0;
  for (const b of sehir.binalar) if (b.ek?.kayit && !cevre.includes(b)) cevre.push(b); // çarşı kutusunun dışındaki mahalle dükkânları
  const evler = binaDizini(cevre), yakinYol = yolDizini(sehir.yollar, K); let n = 0;
  for (const b of cevre) {
    const [x, z] = orta(b.p), E0 = b.ek ?? {}, tur = E0.tur, A = alan2(b.p); if (E0.kayit) { adaylar.push([b, E0.onYuz, Math.min(hatta(x, z, Y.cadde), hatta(x, z, Y.inen)) < 40, E0.kat ?? b.kat ?? 1]); continue; } if (E0.dukkansiz) continue; if (x < K[0] || x > K[2] || z < K[1] || z > K[3] || b.tarihi || b.ozel || b.kalip || E0.kalip || E0.ozel || ['cami', 'resmi', 'tarihi', 'okul'].includes(tur)) continue;
    if (Math.abs(A) / 2 < 12 || Math.abs(A) / 2 > 1500) continue; const cd = hatta(x, z, Y.cadde), in_ = hatta(x, z, Y.inen), uz = Math.min(cd, in_); if (uz > Y.uzak) continue;
    const L = [];
    for (let i = 0; i < b.p.length / 2; i++) {
      const e = kenar(b.p, i, A); if (e.L < 3) continue; const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2; let en = null;
      for (const [ax, az, bx, bz, g] of yakinYol(mx, mz)) { const [d, ex, ez] = parcaya(mx, mz, ax, az, bx, bz), l = Math.hypot(bx - ax, bz - az) || 1, bos = d - g; if (bos > 9 || bos < -5 || d < 0.3 || Math.abs((e.ex * (bx - ax) + e.ez * (bz - az)) / l) < 0.75 || ((ex - mx) * e.nx + (ez - mz) * e.nz) / d < 0.55) continue; if (!en || bos < en.bos) en = { bos, ex, ez }; }
      if (!en) continue; let onu = true; for (let t = 0.6; t < Math.max(1.5, en.bos) && onu; t += 0.7) if (evler.icinde(mx + e.nx * t, mz + e.nz * t)) onu = false; if (!onu) continue; // önünde başka bina var
      L.push({ i, L: e.L, bos: en.bos, ana: Math.min(hatta(en.ex, en.ez, Y.cadde), hatta(en.ex, en.ez, Y.inen)) < 13 });
    }
    if (!L.length) continue; L.sort((a, c) => c.ana - a.ana || a.bos - c.bos || c.L - a.L); const ilk = L[0], r = rast(x, z), kat = E0.kat ?? b.kat ?? 1;
    if (!ilk.ana && r > (uz < 55 ? 0.8 : 0.55) - (kat > 4 ? 0.2 : 0)) continue; // sokakta evler de var
    const on = [ilk.i], iki = L.find((q) => q.i !== ilk.i && q.L >= 4 && q.bos < 6 && Math.abs(q.i - ilk.i) !== b.p.length / 4); if (iki && rast(z, x) < 0.7) on.push(iki.i); // köşe dükkânı iki yola da bakar
    adaylar.push([b, on, ilk.ana, kat]);
  }
  for (const [b, on, ana, kat] of adaylar) {
    b.dukkan = true; const E = (b.ek ??= {}), L0 = kenar(b.p, on[0]).L;
    Object.assign(E, { dukkan: true, onYuz: on, onKot: true, dYuk: kat > 1 ? 3.7 : 3.4, levha: -1, tabela: '', tente: E.kayit ? !!E.tente : false, caddeTabela: 0, parmaklik: false, malBaska: 1, tabelaRenk: '#3a3b3d', giris: kat > 2 && on.length === 1 && L0 >= 9 && !(L0 - 3 < (E.isler?.[on[0]]?.length ?? 0) * 3) ? 0 : false, patnosDukkan: ana ? 1 : 2 });
    if (E.tur === 'depo') E.tur = 'mustakil'; n++;
  }
  bolmeKur(adaylar.map((q) => q[0]), (x, z) => !!evler.icinde(x, z)); return n;
}
function isSec(r2, r3, E, onceki) { // tahminle iş kolu: komşusuyla aynı olmaz
  let k = Math.floor(r2 * TEMEL); for (let a = 0; a < 6 && (onceki.includes(k) || (E.patnosDukkan === 1 && YAN_SOKAK.has(IS[k][0]) && r3 > 0.25)); a++) k = (k + 7) % TEMEL; onceki.shift(); onceki.push(k); return k;
}
// kayıttaki yüz: sokaktan bakana soldan sağa verilen iş kolları eni paylaşır. ? tahminle dolar, - kepenk kapalı ve levhasız, 0 camekân boş ve levhasız
function kayitli(S, e, L, E, onceki) {
  const gir = E.giris === 0 && e.L >= 9 ? 2.4 : 0, sigan = Math.max(1, Math.floor((e.L - 0.6 - gir) / 2.4)), AD = L.slice(0, sigan), pay = AD.map((_, i) => 0.88 + 0.24 * rast(e.ax + i * 3.1, e.az)), top = pay.reduce((a, b) => a + b, 0); let s = 0.3 + gir;
  AD.forEach((ad, i) => { const en = ((e.L - 0.6 - gir) * pay[i]) / top, om = s + en / 2, ox = e.ax + e.ex * om + e.nx * 0.8, oz = e.az + e.ez * om + e.nz * 0.8, r2 = rast(oz, ox), r3 = rast(ox * 1.3, oz * 0.7), r4 = rast(oz * 1.9, ox * 0.4), bos = ad === '-' || ad === '0';
    const k = bos ? IS_NO['SİGORTA'] : IS_NO[ad] ?? (ad === '?' ? isSec(r2, r3, E, onceki) : (YOK.add(ad), isSec(r2, r3, E, onceki))); S.push({ s, en, k, ad: IC[IS[k][0]] ?? IS[k][0], kapali: ad === '-', bos, r2, r3, r4 }); s += en; });
}
export const YOK = new Set(); // tabloda yazılıp levhası olmayan iş kolu adları (denetim için)
// Cephelerin dükkânlara bölünmesi ve iş kolları → E.bolme: { kenar: [{ s, en, i (bölme sırası), k (iş kolu), ad, kapali, r2, r3, r4 }] }. Bölmeler bina.js ile aynı:
// (L − 0,6) / 4 vitrin; apartman girişi varsa soldan 2,4 m. İş kolu komşusuyla aynı olmaz, caddede sokak işi seyrektir.
function bolmeKur(L, evde) {
  const onceki = [-1, -1, -1];
  for (const b of L) { const E = b.ek, A = alan2(b.p), B = {};
    for (const n of E.onYuz) { const e = kenar(b.p, n, A), S = (B[n] = []), verilen = E.isler?.[n]; if (verilen?.length) { kayitli(S, e, verilen, E, onceki); continue; }
      const kac = Math.max(1, Math.round((e.L - 0.6) / 4)), gir = E.giris === 0 && e.L >= 9 ? 2.4 : 0, w = (e.L - 0.6 - gir) / kac;
      for (let i = 0; i < kac;) {
        const r = rast(e.ax + i * 3.1, e.az), kacB = i + 1 < kac && (w < 3.2 || r < 0.42) ? 2 : 1, s0 = 0.3 + gir + i * w, en = kacB * w; i += kacB; const om = s0 + en / 2, ox = e.ax + e.ex * om + e.nx * 0.8, oz = e.az + e.ez * om + e.nz * 0.8; if (evde(ox, oz)) continue;
        const r2 = rast(oz, ox), r3 = rast(ox * 1.3, oz * 0.7), r4 = rast(oz * 1.9, ox * 0.4); let k = isSec(r2, r3, E, onceki);
        S.push({ s: s0, en, k, ad: IC[IS[k][0]] ?? IS[k][0], kapali: r3 < 0.13, r2, r3, r4 });
      } }
    E.bolme = B; }
}

// ---- tek doku: üstte 40 tabela (4 × 10), altta levha, meyve, kepenk, raf, tente ----
const B16 = 1 / 16, HUCRE = { yan: (k) => [k, 10, 1, 1], meyve: (k) => [8 + k * 2, 10, 2, 1], kepenk: [0, 11, 4, 2], raf: [4, 11, 4, 2], aski: [8, 11, 4, 2], dolap: [12, 11, 2, 2], cuval: [14, 11, 2, 1], kasa: [14, 12, 2, 1], tente: (k) => [k * 4, 13, 4, 1], pano: [0, 14, 2, 2], branda: (k) => [2 + k * 2, 14, 2, 2], renk: (k) => [12 + (k % 8) / 4, 14 + Math.floor(k / 8) * 0.4, 0.25, 0.4], beyaz: [14, 14, 2, 2] };
const uvAl = ([a, c, w, h], k = 0.03) => [(a + k) * B16, 1 - (c + h - k) * B16, (a + w - k) * B16, 1 - (c + k) * B16];
// ilk 40 levha üstteki on satırda; sonrakiler KANCA varken kullanılmayan tente (satır 13) ve kepenk (satır 11, 12) gözlerinde
const levhaYer = (i) => (i < TEMEL ? [i % 4, Math.floor(i / 4)] : i < TEMEL + 4 ? [i - TEMEL, 13] : [0, 11 + i - TEMEL - 4]);
const tabelaUV = (i) => { const [sut, sat] = levhaYer(i), x = sut / 4, y = sat * B16; return [x + 0.001, 1 - y - B16 + 0.0006, x + 0.249, 1 - y - 0.0006]; };
function atlas(mobil) {
  const W = mobil ? 1024 : 2048, B = W / 16, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, W);
  IS.slice(0, TEMEL).forEach(([yazi, zemin, renk, alt, bicim], i) => levhaCiz(g, (i % 4) * W / 4, Math.floor(i / 4) * B, W / 4, B, { yazi, alt, zemin, renk, bicim, tohum: i + 5 }));
  IS.slice(0, TEMEL).forEach(([, zemin], k) => { const [a, d, w, h] = HUCRE.renk(k); g.fillStyle = zemin; g.fillRect(a * B, d * B, w * B, h * B); }); // tabelanın yazısız kısmı: düz panel
  const alanda = ([a, d, w, h], ciz) => { g.save(); g.beginPath(); g.rect(a * B, d * B, w * B, h * B); g.clip(); g.translate(a * B, d * B); ciz(w * B, h * B); g.restore(); }; let t = 1; const r = () => rast(t++, 3.7), sec = (L) => L[Math.floor(r() * L.length)];
  YAN_LEVHA.forEach(([yazi, zemin, renk], k) => alanda(HUCRE.yan(k), (w, h) => { g.fillStyle = zemin; g.fillRect(0, 0, w, h); g.strokeStyle = renk; g.lineWidth = w * 0.05; g.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9); g.fillStyle = renk; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${yazi.length === 1 ? h * 0.8 : h * 0.4}px "Arial Narrow", Arial, sans-serif`; g.fillText(yazi, w / 2, h * 0.53, w * 0.8); }));
  [['#e58a1f', '#f0a03a', '#d97613'], ['#b8262b', '#c93a34', '#d9b84a'], ['#4f8a35', '#6aa345', '#3c6f2c'], ['#cf3a28', '#e04b33', '#b82e22']].forEach((R, k) => alanda(HUCRE.meyve(k), (w, h) => { g.fillStyle = '#2c2118'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, m = h * (0.09 + r() * 0.04); g.fillStyle = sec(R); g.beginPath(); g.arc(x, y, m, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(x - m * 0.3, y - m * 0.35, m * 0.3, 0, 7); g.fill(); } g.strokeStyle = '#8a6a42'; g.lineWidth = h * 0.09; g.strokeRect(0, 0, w / 2, h); g.strokeRect(w / 2, 0, w / 2, h); }));
  alanda(HUCRE.kepenk, (w, h) => { const n = 26; for (let i = 0; i < n; i++) { const G = g.createLinearGradient(0, (i * h) / n, 0, ((i + 1) * h) / n); G.addColorStop(0, '#d9dcdd'); G.addColorStop(0.7, '#b6babc'); G.addColorStop(0.9, '#6f7375'); G.addColorStop(1, '#8d9193'); g.fillStyle = G; g.fillRect(0, (i * h) / n, w, h / n + 1); } g.fillStyle = 'rgba(90,70,50,.12)'; for (let i = 0; i < 14; i++) g.fillRect(r() * w, h * (0.4 + r() * 0.4), w * 0.01, h); g.fillStyle = '#5b5f61'; g.fillRect(w * 0.44, h * 0.93, w * 0.12, h * 0.03); });
  alanda(HUCRE.raf, (w, h) => { g.fillStyle = '#5d564c'; g.fillRect(0, 0, w, h); for (let s = 0; s < 4; s++) { const y = ((s + 1) * h) / 4; for (let i = 0; i < 13; i++) { const x = (i + 0.15) * (w / 13), bw = (w / 13) * (0.55 + r() * 0.35), bh = (h / 4) * (0.35 + r() * 0.4); g.fillStyle = sec(['#b3261e', '#e7e2d6', '#2f5f8f', '#d9a21b', '#26282c', '#7d8b96', '#3f8a4e', '#8a5a32', '#c96f9a']); g.fillRect(x, y - bh - h * 0.02, bw, bh); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y - bh - h * 0.02, bw, bh * 0.2); } g.fillStyle = '#c9c4b8'; g.fillRect(0, y - h * 0.02, w, h * 0.02); } });
  alanda(HUCRE.aski, (w, h) => { g.fillStyle = '#3a3733'; g.fillRect(0, 0, w, h); for (let i = 0; i < 17; i++) { const x = i * (w / 17), en = (w / 17) * 1.15, boy = h * (0.62 + r() * 0.3); g.fillStyle = sec(['#1d1e22', '#e9e6df', '#8d2f35', '#3c4a63', '#a9a194', '#27382f', '#c9a24a', '#6d3f63', '#2f5f8f']); g.fillRect(x, h * 0.09, en, boy); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + en * 0.8, h * 0.09, en * 0.2, boy); } g.fillStyle = '#c9ccce'; g.fillRect(0, h * 0.05, w, h * 0.03); });
  alanda(HUCRE.dolap, (w, h) => { g.fillStyle = '#e6e7e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2f38'; g.fillRect(w * 0.08, h * 0.16, w * 0.84, h * 0.72); for (let s = 0; s < 4; s++) for (let i = 0; i < 7; i++) { g.fillStyle = sec(['#c4382a', '#d98a24', '#3d8d4a', '#e4e2da', '#c9b23a', '#bd7a30']); g.fillRect(w * (0.12 + i * 0.112), h * (0.2 + s * 0.17), w * 0.075, h * 0.12); } });
  alanda(HUCRE.cuval, (w, h) => { ['#d8c08a', '#a8743c', '#e4dcc4'].forEach((k, i) => { g.fillStyle = '#c9bd9f'; g.fillRect((i * w) / 3, 0, w / 3, h); g.fillStyle = k; g.beginPath(); g.ellipse(((i + 0.5) * w) / 3, h / 2, w * 0.13, h * 0.4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(60,40,20,.35)'; for (let q = 0; q < 60; q++) { const a = r() * 6.28, d = Math.sqrt(r()); g.fillRect(((i + 0.5) * w) / 3 + Math.cos(a) * d * w * 0.12, h / 2 + Math.sin(a) * d * h * 0.37, 2, 2); } }); });
  alanda(HUCRE.kasa, (w, h) => { g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, w, h); for (let s = 0; s < 3; s++) { g.fillStyle = ['#a67c4a', '#b58a55', '#9c7140'][s]; g.fillRect(0, h * (0.03 + s * 0.33), w, h * 0.25); } g.fillStyle = '#8a6236'; for (const x of [0, 0.31, 0.64, 0.95]) g.fillRect(w * x, 0, w * 0.05, h); });
  [['#b3261e', '#efe9dc'], ['#2f6f9f', '#efe9dc'], ['#3f8a4e', '#efe9dc'], ['#d9a21b', '#7a3a1c']].forEach((R, k) => alanda(HUCRE.tente(k), (w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = R[i % 2]; g.fillRect((i * w) / 16, 0, w / 16 + 1, h); } const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, 'rgba(0,0,0,.18)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, w, h); }));
  if (KANCA) IS.slice(TEMEL).forEach(([yazi, zemin, renk, alt, bicim], j) => { const [sut, sat] = levhaYer(TEMEL + j); levhaCiz(g, sut * W / 4, sat * B, W / 4, B, { yazi, alt, zemin, renk, bicim, tohum: j + 45 }); });
  alanda(HUCRE.pano, (w, h) => { g.fillStyle = '#6d4424'; g.fillRect(0, 0, w, h); g.fillStyle = '#23302a'; g.fillRect(w * 0.07, h * 0.06, w * 0.86, h * 0.88); g.fillStyle = '#f0ead8'; g.textAlign = 'center'; g.font = `700 ${h * 0.14}px Arial`; g.fillText('GÜNÜN', w / 2, h * 0.22); g.fillText('MENÜSÜ', w / 2, h * 0.37); g.fillStyle = 'rgba(240,234,216,.6)'; for (let i = 0; i < 5; i++) g.fillRect(w * 0.2, h * (0.47 + i * 0.085), w * (0.35 + r() * 0.25), h * 0.025); });
  ['#a83a30', '#31608f', '#5c7a4a', '#c9b27a', '#8c8f90'].forEach((k, i) => alanda(HUCRE.branda(i), (w, h) => { g.fillStyle = k; g.fillRect(0, 0, w, h); for (let q = 0; q < 26; q++) { g.fillStyle = q % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.09)'; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * 0.05, 0); g.lineTo(x + w * (r() * 0.3 - 0.1), h); g.fill(); } }));
  const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = mobil ? 2 : 8; return d;
}

function toplayici() { // konum, yön, renk, doku: tek ağ
  const P = [], N = [], C = [], U = [], I = [];
  const dort = (a, b, c, d, [u0, v0, u1, v1], r = 1) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1, k = P.length / 3, R = typeof r === 'number' ? [r, r, r] : r; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { N.push(nx / l, ny / l, nz / l); C.push(...R); } U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const bitir = () => { if (!I.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g; };
  return { dort, bitir };
}
const renkle = (h, k) => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; }, BEYAZ = uvAl(HUCRE.beyaz, 0.3);

export function patnosDukkanKur(zemin, { mobil = false } = {}) {
  if (!SEHIR?.binalar) return null; const Y = PATNOS_DUKKAN_YER, K = Y.kutu, cevre = SEHIR.binalar.filter((b) => duzMu(b) && (b.ek?.kayit || (b.p[0] > K[0] - 80 && b.p[0] < K[2] + 80 && b.p[1] > K[1] - 80 && b.p[1] < K[3] + 80))), L = cevre.filter((b) => b.ek?.patnosDukkan && b.ek.dukkan && Array.isArray(b.ek.onYuz)); if (!L.length) return null;
  const evler = binaDizini(cevre), evde = (x, z) => !!evler.icinde(x, z), yakinYol = yolDizini(SEHIR.yollar ?? [], K), yolda = (x, z, pay) => yakinYol(x, z).some(([ax, az, bx, bz, g]) => parcaya(x, z, ax, az, bx, bz)[0] < g + pay), su = (SEHIR.dereler ?? []).map((d) => [d.p ?? [], (d.g ?? 6) / 2 + 1]), suda = (x, z) => su.some(([p, g]) => hatta(x, z, p) < g);
  const T = toplayici(), M = toplayici(), liste = [], ince = [], engeller = [], lambalar = [], say = { bina: L.length, tabela: 0, kepenk: 0, tente: 0, yanLevha: 0, mal: 0, tezgah: 0 };
  const bos = (x, z, gecit) => !evde(x, z) && !kapiOnunde(x, z) && !yolda(x, z, gecit ? 0.4 : 0.5) && !zemin.engelMi?.(x, z);
  for (const b of L) {
    const p = b.p, E = b.ek, A = alan2(p), kat = E.kat ?? b.kat ?? 1, zY = E.dYuk ?? 3.7, H = E.onYuz.map((i) => kenar(p, i, A)), kot = E.onKot ? H.reduce((t, e) => t + zemin.y(e.ax, e.az) + zemin.y(e.bx, e.bz), 0) / (2 * H.length) : Math.max(...Array.from({ length: p.length / 2 }, (_, i) => zemin.y(p[i * 2], p[i * 2 + 1])));
    for (const e of H) {
      const q = (s, y, o) => [e.ax + e.ex * s + e.nx * o, kot + y, e.az + e.ez * s + e.nz * o];
      for (const D of E.bolme?.[e.i] ?? []) {
        const { k, r2, r3, r4 } = D, s0 = D.s + 0.04, s1 = D.s + D.en - 0.04, om = (s0 + s1) / 2, en = s1 - s0, [ox, , oz] = q(om, 0, 0.8);
        const [ad, zemRenk] = IS[k], tekDuz = kat === 1 && E.cati === 'duz', y0 = zY - (tekDuz ? 0.86 : 0.98), boy = E.balkon && kat > 2 ? 0.78 : tekDuz ? 1.05 + r4 * 0.25 : 0.86 + r4 * 0.1, y1 = y0 + boy, o = 0.2 + r4 * 0.08, uv = tabelaUV(k), yari = en < boy * 6.2 ? en / 2 : boy * 2.4, kn = k < TEMEL ? uvAl(HUCRE.renk(k), 0.06) : [uv[0] + 0.006, uv[1] + 0.02, uv[0] + 0.012, uv[1] + 0.04], yan = renkle(zemRenk, 0.6);
        if (!D.bos) { T.dort(q(om - yari, y0, o), q(om + yari, y0, o), q(om + yari, y1, o), q(om - yari, y1, o), uv); if (en / 2 > yari + 0.02) { T.dort(q(s0, y0, o), q(om - yari, y0, o), q(om - yari, y1, o), q(s0, y1, o), kn); T.dort(q(om + yari, y0, o), q(s1, y0, o), q(s1, y1, o), q(om + yari, y1, o), kn); }
        M.dort(q(s0, y0, 0), q(s1, y0, 0), q(s1, y0, o), q(s0, y0, o), BEYAZ, yan); if (!mobil) M.dort(q(s0, y1, o), q(s1, y1, o), q(s1, y1, 0), q(s0, y1, 0), BEYAZ, yan); if (!mobil || E.patnosDukkan === 1) { M.dort(q(s0, y0, 0), q(s0, y0, o), q(s0, y1, o), q(s0, y1, 0), BEYAZ, yan); M.dort(q(s1, y0, o), q(s1, y0, 0), q(s1, y1, 0), q(s1, y1, o), BEYAZ, yan); } say.tabela++; } // telefonda sokak tabelasının yanı ve üstü çizilmez
        const [mx, , mz] = q(om, 0, 0), kapali = D.kapali; liste.push({ x: mx, z: mz, nx: e.nx, nz: e.nz, en, ad: D.bos ? '' : ad, ana: E.patnosDukkan === 1, kapali });
        if (kapali && KANCA) { say.kepenk++; continue; }
        if (kapali) { M.dort(q(s0 + 0.06, 0.02, 0.12), q(s1 - 0.06, 0.02, 0.12), q(s1 - 0.06, y0, 0.12), q(s0 + 0.06, y0, 0.12), uvAl(HUCRE.kepenk), [[0.62, 0.65, 0.68], [0.8, 0.8, 0.8], [0.42, 0.5, 0.6], [0.55, 0.47, 0.4]][Math.floor(r4 * 4)]); say.kepenk++; continue; }
        const genis = [0.2, 0.5, 0.8].every((t) => { const [x, , z] = q(s0 + en * t, 0, 1.45); return !evde(x, z) && !yolda(x, z, 0.25); });
        if (!KANCA && r4 > 0.74 && genis) { // çizgili tente
          const c = uvAl(HUCRE.tente(Math.floor(r2 * 97) % 4), 0.02), a0 = s0 + 0.05, a1 = s1 - 0.05, yT = y0 - 0.02, yU = yT - 0.38, d = 1.25, tk = Math.min(1, en / 5), cc = [c[0], c[1], c[0] + (c[2] - c[0]) * tk, c[3]];
          M.dort(q(a0, yU, d), q(a1, yU, d), q(a1, yT, 0.1), q(a0, yT, 0.1), cc); M.dort(q(a0, yU - 0.2, d), q(a1, yU - 0.2, d), q(a1, yU, d), q(a0, yU, d), cc, 0.92); say.tente++;
        }
        if (kat > 1 && !E.balkon && YAN_AD[ad] !== undefined && r2 * 7 % 1 < 0.6) { // yandan çıkan ışıklı levha
          const c = uvAl(HUCRE.yan(YAN_AD[ad]), 0.02), s = s1 - 0.25, a = y1 + 0.12, u = a + 0.78; T.dort(q(s, a, 0.95), q(s, a, 0.17), q(s, u, 0.17), q(s, u, 0.95), c); T.dort(q(s + 0.14, a, 0.17), q(s + 0.14, a, 0.95), q(s + 0.14, u, 0.95), q(s + 0.14, u, 0.17), c);
          M.dort(q(s, a, 0.95), q(s, u, 0.95), q(s + 0.14, u, 0.95), q(s + 0.14, a, 0.95), BEYAZ, 0.5); M.dort(q(s, a, 0.1), q(s, a, 0.95), q(s + 0.14, a, 0.95), q(s + 0.14, a, 0.1), BEYAZ, 0.35); say.yanLevha++;
        }
        if (E.patnosDukkan === 1 && r2 < 0.12 && lambalar.length < 40) lambalar.push([ox, kot + y0 - 0.1, oz]);
      }
    }
  }
  // ---- kaldırımdaki mal ----
  const kutuKoy = (X, u0, u1, d0, d1, y0, y1, on, ust, r = 1, yan = on) => { M.dort(X(u0, y0, d1), X(u1, y0, d1), X(u1, y1, d1), X(u0, y1, d1), on, r); M.dort(X(u0, y1, d1), X(u1, y1, d1), X(u1, y1, d0), X(u0, y1, d0), ust, r); M.dort(X(u0, y0, d0), X(u0, y0, d1), X(u0, y1, d1), X(u0, y1, d0), yan, r); M.dort(X(u1, y0, d1), X(u1, y0, d0), X(u1, y1, d0), X(u1, y1, d1), yan, r); };
  const KASA = uvAl(HUCRE.kasa), CUV = (i) => { const [a, c, d, e] = uvAl(HUCRE.cuval, 0.02), n = (d - a) / 3; return [a + n * i, c, a + n * (i + 1), e]; }, CIZ = {
    kasa: { en: 1.7, der: 0.95, ciz(X, r) { for (let s = 0; s < 2; s++) for (let i = 0; i < 2; i++) { const m = uvAl(HUCRE.meyve((i + s * 2 + Math.floor(r * 4)) % 4), 0.02), h = 0.42 + (1 - s) * 0.32; kutuKoy(X, i * 0.86, i * 0.86 + 0.82, s * 0.48, s * 0.48 + 0.46, 0, h, KASA, m); } } },
    cuval: { en: 1.55, der: 0.5, ciz(X, r) { for (let i = 0; i < 3; i++) kutuKoy(X, i * 0.53, i * 0.53 + 0.47, 0, 0.46, 0, 0.5 + ((i * 7) % 3) * 0.06, BEYAZ, CUV((i + Math.floor(r * 3)) % 3), [0.5, 0.38, 0.22]); } },
    raf: { en: 1.5, der: 0.4, ciz(X) { kutuKoy(X, 0, 1.5, 0, 0.38, 0, 1.45, uvAl(HUCRE.raf), BEYAZ, 0.95, [BEYAZ[0], BEYAZ[1], BEYAZ[2], BEYAZ[3]]); } },
    aski: { en: 1.6, der: 0.5, ciz(X) { kutuKoy(X, 0, 1.6, 0.05, 0.45, 0.25, 1.55, uvAl(HUCRE.aski), BEYAZ, 0.95, uvAl([8, 11, 1, 2])); } },
    dolap: { en: 0.75, der: 0.65, ciz(X) { kutuKoy(X, 0, 0.75, 0, 0.62, 0, 1.85, uvAl(HUCRE.dolap), BEYAZ, 0.95, BEYAZ); } },
    pano: { en: 0.7, der: 0.6, ciz(X) { const c = uvAl(HUCRE.pano); M.dort(X(0, 0, 0.55), X(0.65, 0, 0.55), X(0.65, 0.95, 0.32), X(0, 0.95, 0.32), c); M.dort(X(0.65, 0, 0.05), X(0, 0, 0.05), X(0, 0.95, 0.28), X(0.65, 0.95, 0.28), c); } },
  };
  for (const q of liste) {
    if (q.kapali) continue; const r = rast(q.x * 0.7, q.z), ayrintili = !mobil && IS_ONU[q.ad] && !['MANAV', 'MARKET', 'TOPTAN GIDA'].includes(q.ad), tur = MAL[q.ad]; if (ayrintili) { ince.push(q); continue; } if (!tur || r > (q.ana ? 0.85 : 0.6)) continue;
    const { en, der, ciz } = CIZ[tur]; if (q.en < en + 1.1) continue; const sx = q.nz, sz = -q.nx, bas = (KANCA ? malYan(q.x, q.z) < 0 : r < 0.42) ? -q.en / 2 + 0.2 : q.en / 2 - en - 0.2, N2 = (u, d) => [q.x + sx * (bas + u) + q.nx * (0.3 + d), q.z + sz * (bas + u) + q.nz * (0.3 + d)];
    if (![0, en / 2, en].every((u) => bos(...N2(u, 0.15)) && bos(...N2(u, der)) && bos(...N2(u, der + 0.85), 1))) continue; // önünden bir kişi geçer
    const y = Math.max(...[[0, 0], [en, 0], [0, der], [en, der]].map(([u, d]) => { const [x, z] = N2(u, d); return zemin.yuzeyY?.(x, z) ?? zemin.y(x, z); })), X = (u, h, d) => { const [x, z] = N2(u, d); return [x, y + h, z]; }; ciz(X, r); say.mal++; const [cx, cz] = N2(en / 2, der / 2); engeller.push([cx, cz, sx, sz, en / 2, der / 2]);
  }
  { // küçük açık pazar: tahta tezgâh, üstünde kasalar, branda
    const Z = Y.pazar, nx = -Z.ez, nz = Z.ex; Z.v.forEach((v, sira) => { for (let s = Z.bas; s + 2.4 <= Z.bit; s += 3.6) {
      const N2 = (u, d) => [Z.x + Z.ex * (s + u) + nx * (v + d), Z.z + Z.ez * (s + u) + nz * (v + d)]; if (![[0, 0], [2.4, 0], [0, 1.6], [2.4, 1.6], [1.2, 0.8]].every(([u, d]) => { const [x, z] = N2(u, d); return !evde(x, z) && !yolda(x, z, 0.8) && !suda(x, z) && !zemin.engelMi?.(x, z); })) continue;
      const y = Math.max(...[[0, 0], [2.4, 0], [0, 1.6], [2.4, 1.6]].map(([u, d]) => zemin.y(...N2(u, d)))), X = (u, h, d) => { const [x, z] = N2(u, d); return [x, y + h, z]; }, k = Math.floor(rast(s, v) * 5), c = uvAl(HUCRE.branda(k)); // tezgâh
      for (let i = 0; i < 3; i++) kutuKoy(X, i * 0.8, i * 0.8 + 0.78, 0.35, 1.25, -0.3, 0.78, KASA, uvAl(HUCRE.meyve((i + k + sira) % 4), 0.02)); for (const [u, d, h] of [[0, 0.1, 2.35], [2.35, 0.1, 2.35], [0, 1.5, 2.05], [2.35, 1.5, 2.05]]) kutuKoy(X, u, u + 0.05, d, d + 0.05, -0.3, h, BEYAZ, BEYAZ, 0.35);
      M.dort(X(-0.2, 2.05, 1.75), X(2.6, 2.05, 1.75), X(2.6, 2.36, 0), X(-0.2, 2.36, 0), c); M.dort(X(-0.2, 1.85, 1.76), X(2.6, 1.85, 1.76), X(2.6, 2.05, 1.75), X(-0.2, 2.05, 1.75), c, 0.9); say.tezgah++; const [cx, cz] = N2(1.2, 0.8); engeller.push([cx, cz, Z.ex, Z.ez, 1.2, 0.5]);
    } });
  }
  const doku = typeof document === 'undefined' ? null : atlas(mobil), tm = new THREE.MeshStandardMaterial({ map: doku, vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: doku }), mm = new THREE.MeshStandardMaterial({ map: doku, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), grup = new THREE.Group(); grup.name = 'patnos_dukkan'; let ucgen = 0;
  for (const [t, m, ad] of [[T, tm, 'patnos_tabela'], [M, mm, 'patnos_dukkan_esya']]) { const g = t.bitir(); if (!g) continue; m.userData.outlineParameters = { visible: false }; const a = new THREE.Mesh(g, m); a.name = ad; a.receiveShadow = true; a.castShadow = !mobil && t === M; grup.add(a); ucgen += g.index.count / 3; }
  const onu = ince.length ? dukkanOnuKur(ince, zemin, AYAR.malzeme?.('bina', { vertexColors: true }, THREE) ?? new THREE.MeshStandardMaterial({ vertexColors: true }), { mobil, bos }) : null; if (onu) { onu.ag.name = 'patnos_dukkan_onu'; onu.ag.material.userData.outlineParameters = { visible: false }; grup.add(onu.ag); say.mal += onu.yer.length; }
  const H = 8, kova = new Map(); for (const q of engeller) { const R = Math.hypot(q[4], q[5]); for (let a = Math.floor((q[0] - R) / H); a <= Math.floor((q[0] + R) / H); a++) for (let c = Math.floor((q[1] - R) / H); c <= Math.floor((q[1] + R) / H); c++) { const k = a * 65536 + c; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(q); } }
  const engelMi = (x, z) => !!onu?.engelMi(x, z) || (kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []).some(([cx, cz, sx, sz, a, b]) => { const dx = x - cx, dz = z - cz; return Math.abs(dx * sx + dz * sz) < a && Math.abs(dx * sz - dz * sx) < b; }), eski = zemin.engelMi?.bind(zemin); zemin.engelMi = (x, z) => engelMi(x, z) || !!eski?.(x, z);
  grup.userData.lambalar = lambalar; grup.updateMatrixWorld(true);
  return { grup, liste, engelMi, geceAyarla: (g = 0) => { tm.emissiveIntensity = g * 0.35; }, sayi: { cizim: grup.children.length, ucgen, ...say } };
}
