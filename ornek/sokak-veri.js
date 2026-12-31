// Doğubayazıt'ın ara sokakları: hangisinin kaldırımı yok, kenarı nasıl bitiyor (yalnız veri; Node denemelerinde de çalışır). sokak-kenar.js ilçe
// yapılarının veri adımında çağırır: o sırada yolların rengi (bazit-yol.js) işlenmiş, çevre yolu ve göbekler yerleşmiştir.
//   y.duz : kaldırımı yok → sokak.js çizmez, sahne.js yuzeyKur basamağını saymaz, yaya-npc.js yolun kenarından yürür
//   y.etek: iki yanı çakıl etekle toprağa iner (sokak-etek.js)
//   y.yt  : YOL_TUR.tozlu, kenarı kırık ve tozlu ara sokak asfaltı
//   y.kal : kaldırımsız yolda verilen aralıkta kaldırım [{ yan, en, en2, s0, s1, pembe }] (yan 1: yolun yönüne göre (−tz, tx) yanı; s: yol boyu metre; en2: aralığın sonundaki en)
// Ölçü: uydudan okunan yol rengi (y.ton). Videolarda (v07, v13) ağarmış, tozlu sokakların hiçbirinde kaldırım yok; çok katlı merkezin sokaklarında var.
import { YOL_TUR } from './yol-malzeme.js';
import { icindeMi } from './mahalle.js';
import { agriDoguVeri, uydurmaAyikla } from './agri-dogu.js';

// çok katlı, dükkânlı merkez: burada kaldırım kalır (uydudan elle çevrildi)
const CEKIRDEK = [-4725, -3365, -4468, -3365, -4440, -3225, -4310, -3225, -4310, -3392, -3985, -3392, -3890, -3372, -3760, -3300, -3625, -3180, -3640, -2650, -3780, -2478, -3905, -2462, -4025, -2440, -4130, -2425, -4210, -2470, -4290, -2590, -4470, -2560, -4515, -2360, -4540, -2380, -4530, -2590, -4490, -2690, -4560, -2990, -4725, -2990];
const KUTU = [-4750, -3600, -3200, -2150]; // sokak.js kaldırımı yalnız bunun içinde çizer (çarşı kutusu + 300 m)
const kutuda = (x, z) => x > KUTU[0] && x < KUTU[2] && z > KUTU[1] && z < KUTU[3];
// Bina gölgesi uydudaki ölçüyü karartmış: ağarmış sokakta en koyu yer o sokağın ortalamasından en çok üç basamak koyu (v07: sokak boyunca ton az değişir), merkezde yeni asfalt kadar
export const tonAc = (t, alt, k) => t.replace(/[a-z]/g, (c) => { const v = c.charCodeAt(0) - 97; return v >= alt ? c : String.fromCharCode(97 + Math.round(alt - (alt - v) * k)); });
// Kaldırımlı sokakta ve caddede de koyu yer çoğunlukla bina gölgesi (Ağrı Cd.'nin güney kolu ölçümde kapkara, kuzey kolu açık): yolun aydınlık yerinden en çok dört basamak koyu kalır. Baştan sona koyu olan (yeni asfalt) değişmez
export const golgeAc = (t, M = 4) => { const s = [...t].map((c) => c.charCodeAt(0) - 97), en = [...s].sort((a, b) => a - b)[Math.floor(s.length * 0.75)] - M; return s.map((v) => String.fromCharCode(97 + Math.max(v, en))).join(''); };
export const tonOrt = (t) => { if (!t) return -1; let a = 0; for (let i = 0; i < t.length; i++) a += t.charCodeAt(i) - 97; return a / t.length; }; // 0 kara asfalt … 25 toprak

// İshakpaşa yolu (v05): çizgisiz, açık renk. Kaldırımın aralığı ve eni uydudan yol boyunca okundu (±0,5 m); 556–1352 arası kuzeydoğuda duvar var (sokak-ishakpasa.js),
// 551–966 arası güneybatıda kaldırım yok, yalnız bordür taşı (en 0,2)
export const ISHAKPASA = { ad: 'İshak Paşa Sarayı yolu', bas: [-2591, -1754], son: [-3820, -2751], kal: [
  { yan: 1, en: 3, s0: 16, s1: 556 }, { yan: 1, en: 3.9, s0: 556, s1: 738 }, { yan: 1, en: 3.4, s0: 738, s1: 928 }, { yan: 1, en: 2.4, s0: 928, s1: 1098 }, { yan: 1, en: 1.5, s0: 1098, s1: 1352 }, { yan: 1, en: 2.1, s0: 1352, s1: 1e6 },
  { yan: -1, en: 1.6, s0: 18, s1: 551 }, { yan: -1, en: 0.2, s0: 551, s1: 966 }, { yan: -1, en: 1.8, s0: 984, s1: 1e6 }] };
export const ishakpasaYolu = (yollar) => yollar.find((y) => y.s === 'ana' && y.ad === ISHAKPASA.ad && y.p?.length >= 4 && Math.hypot(y.p[0] - ISHAKPASA.bas[0], y.p[1] - ISHAKPASA.bas[1]) < 6 && Math.hypot(y.p.at(-2) - ISHAKPASA.son[0], y.p.at(-1) - ISHAKPASA.son[1]) < 6);

// Uydudan okunan bahçe duvarı birkaç yerde yolun üstüne düşüyor (0,4–1,8 m; araclar/mahalle-yol-acik.mjs bulur): o parça kaplamanın kenarına çekilir. Değer: duvarın yola girdiği yer
const DUVAR_CEK = [[-4684.7, -4664.3], [-4701.2, -4654.5], [-2964.2, -4799.3], [-2667.8, -5110.3], [-5018.7, -4002.3], [-3985, -1894]];
const enYakin = (x, z, a, b, c, d) => { const ex = c - a, ez = d - b, t = Math.max(0, Math.min(1, ((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez || 1))); return [a + ex * t, b + ez * t]; };
function duvarCek(sehir) {
  const L = sehir.mahalleDuvar; let n = 0; if (L) for (const [X, Z] of DUVAR_CEK) {
    const no = L.findIndex((w) => { const p = w.p ?? w; for (let i = 2; i < p.length; i += 2) { const q = enYakin(X, Z, p[i - 2], p[i - 1], p[i], p[i + 1]); if (Math.hypot(q[0] - X, q[1] - Z) < 0.6) return true; } return false; }); if (no < 0) continue;
    const w = L[no], p = w.p ?? w, S = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    for (const y of sehir.yollar) if (y.p && !y.k) for (let i = 2, q = y.p; i < q.length; i += 2) if (Math.max(q[i - 2], q[i]) > x0 - 15 && Math.min(q[i - 2], q[i]) < x1 + 15 && Math.max(q[i - 1], q[i + 1]) > z0 - 15 && Math.min(q[i - 1], q[i + 1]) < z1 + 15) S.push([q[i - 2], q[i - 1], q[i], q[i + 1], y.g / 2]);
    const pay = (x, z) => { let en = null; for (const s of S) { const q = enYakin(x, z, ...s), d = Math.hypot(q[0] - x, q[1] - z); if (!en || s[4] - d > en[0]) en = [s[4] - d, ...q, d, s[4]]; } return en; }, Y = [];
    for (let i = 0; i < p.length; i += 2) { const son = i + 2 >= p.length, dx = son ? 0 : p[i + 2] - p[i], dz = son ? 0 : p[i + 3] - p[i + 1], m = son ? 1 : Math.max(1, Math.ceil(Math.hypot(dx, dz)));
      for (let k = 0; k < m; k++) { const x = p[i] + (dx * k) / m, z = p[i + 1] + (dz * k) / m, e = pay(x, z); if (!e || e[0] < -0.25) { if (!k) Y.push([x, z]); continue; } if (e[3] < 0.3) continue; const r = (e[4] + 0.3) / e[3], a = e[1] + (x - e[1]) * r, b = e[2] + (z - e[2]) * r; if (pay(a, b)[0] < -0.2) Y.push([a, b]); } }
    for (let i = Y.length - 2; i > 0; i--) { const q = enYakin(...Y[i], ...Y[i - 1], ...Y[i + 1]); if (Math.hypot(q[0] - Y[i][0], q[1] - Y[i][1]) < 0.04) Y.splice(i, 1); } // düz giden yerin ara noktaları
    if (Y.length > 1) { const d = Y.flat().map((v) => Math.round(v * 100) / 100); L[no] = w.p ? { ...w, p: d } : d; n++; }
  }
  return n;
}

// Refüjlü caddenin iki ucu: kollar birleşirken refüjün burnuyla ortak uç arasında üçgen bir çukur kalıyordu, altlarına asfalt serilir.
// Rengi uydudan ölçülmemiş dolgular (refüjün kesildiği yer, kavşak ağzı) yanlarındaki yolun tonunu alır: caddenin ortasında lacivert yama kalmaz
function dolguDuzelt(sehir) {
  const D = (sehir.yolDolgu ??= []), r2 = (v) => Math.round(v * 100) / 100, uclar = (y) => [[y.p[0], y.p[1]], [y.p.at(-2), y.p.at(-1)]]; let n = 0;
  for (const c of sehir.caddeler ?? []) {
    const kol = sehir.yollar.filter((y) => y.ty && y.cadde === c.ad), E = c.eksen; if (kol.length !== 2) continue;
    for (const [x, z, X, Z] of [[E[0], E[1], E[2], E[3]], [E.at(-2), E.at(-1), E.at(-4), E.at(-3)]]) { // burun ve refüjün içindeki komşusu
      const uc = uclar(kol[0]).find((u) => Math.hypot(u[0] - x, u[1] - z) < 40 && uclar(kol[1]).some((v) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 1)); if (!uc) continue;
      const l = Math.hypot(X - x, Z - z) || 1; D.push({ s: kol[0].s, g: r2(c.refuj + 0.8), p: [x + ((X - x) / l) * 0.6, z + ((Z - z) / l) * 0.6, ...uc].map(r2), ty: 1, dolgu: 1, yt: kol[0].yt ?? YOL_TUR.asfalt, kay: [1.6, 1.6] }); n++;
    }
  }
  const Y = sehir.yollar.filter((y) => y.ton && y.s !== 'toprak' && y.p?.length >= 4);
  for (const d of D) { if (d.ton || !d.p?.length) continue; const X = (d.p[0] + d.p.at(-2)) / 2, Z = (d.p[1] + d.p.at(-1)) / 2; let en = 15, t = null;
    for (const y of Y) { let s = 0; for (let i = 2, p = y.p; i < p.length; i += 2) { const L = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (Math.abs(p[i] - X) < L + 15 && Math.abs(p[i + 1] - Z) < L + 15) { const q = enYakin(X, Z, p[i - 2], p[i - 1], p[i], p[i + 1]), u = Math.hypot(q[0] - X, q[1] - Z) - y.g / 2; if (u < en) { en = u; t = y.ton[Math.min(y.ton.length - 1, Math.floor((s + Math.hypot(q[0] - p[i - 2], q[1] - p[i - 1])) / 25))]; } } s += L; } }
    if (t) d.ton = t; }
  return n;
}

export function sokakVeri(sehir) {
  if (!Array.isArray(sehir?.yollar) || sehir.sokakVeri) return sehir?.sokakVeri ?? null;
  const cadde = agriDoguVeri(sehir), R = { duz: 0, etek: 0, kutu: 0, uydurma: (cadde?.silinen ?? 0) + (cadde ? uydurmaAyikla(sehir).silinen : 0) }; // bayraklar yeni yol parçalarına da işlensin
   // adlar ve gerçek zemin (sokak kayıtları)
  for (const y of sehir.yollar) {
    const p = y.p, ham = y.ton; if (ham && !y.k) y.ton = golgeAc(ham); if (!p || p.length < 4 || y.k || y.ty || y.tek || y.kampus || y.beyaz || y.s === 'yaya' || y.s === 'tas') continue;
    let L = 0, cek = 0, ku = 0, saray = false;
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 6)); L += l;
      for (let k = 0; k < n; k++) { const x = p[i - 2] + (dx * (k + 0.5)) / n, z = p[i - 1] + (dz * (k + 0.5)) / n; if (kutuda(x, z)) { ku += l / n; if (icindeMi(x, z, CEKIRDEK)) cek += l / n; } else if (x * x + z * z < 640000) saray = true; }
    }
    if (saray) continue; // sarayın ince arazisindeki yollar kendi modülünün
    if (y.s === 'toprak') { y.etek = 1; R.etek++; if (y.arac) { y.duz = 1; R.duz++; if (y.ton) y.ton = tonAc(y.ton, Math.max(15, Math.min(18, Math.round(tonOrt(ham)) - 1)), 0.1); } continue; } // toprak asfalt kadar koyu olamaz: bina gölgesi açılır
    if (y.zem) { y.etek = 1; R.etek++; if (y.zem !== 'parke') { y.duz = 1; R.duz++; } continue; } // kilit parke ya da çakıl: yüzeyi bazit-sokak.js'te belli oldu, kırık asfalta çevrilmez
    if (y.s === 'ana') { if (ku < L * 0.98) { y.etek = 1; R.etek++; } continue; } // kasabanın dışında kaldırımsız giden cadde
    const t = ham ? tonOrt(ham) : 16, pay = L ? cek / L : 0;
    if (ku && !(y.s === 'ara' ? t >= 18.5 && pay < 0.1 : t >= 13.5 && (pay < 0.5 || y.s === 'servis' || y.g < 4))) { if (ku < L * 0.98) { y.etek = 1; R.etek++; } if (y.ton) y.ton = tonAc(y.ton, 9, 0.35); continue; }
    if (y.ton) y.ton = tonAc(y.ton, Math.max(12, Math.min(17, Math.round(t) - 2)), 0.1); y.duz = y.etek = 1; y.yt = YOL_TUR.tozlu; R.duz++; R.etek++; R.kutu += ku;
  }
  const i = ishakpasaYolu(sehir.yollar); if (i) Object.assign(i, { duz: 1, etek: 1, yt: YOL_TUR.cadde, kal: ISHAKPASA.kal.map((k) => ({ ...k })) }); cadde?.bayrak();
  R.kutu = Math.round(R.kutu); R.duvar = duvarCek(sehir); R.refujUcu = dolguDuzelt(sehir); return (sehir.sokakVeri = R);
}
