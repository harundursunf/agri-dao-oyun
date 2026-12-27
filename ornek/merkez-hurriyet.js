// Hürriyet İlkokulu (Ağrı Merkez, 1249 ve 1250. sokakların köşesi): iki ucu bordo, ortası açık pembe dört katlı yapı, önünde beş kolonlu kırmızı sac sundurma ve mavi tabela, iki salkım söğüt; batısında 1961'den kalma kiremit rengi tek katlı ek bina (kodla çizim).
//   HURRIYET_YER | hurriyetVeri(sehir): dunyaKur'dan önce | hurriyetBos(x, z) | hurriyetKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe, sundurma, ek binanın doğu yüzü ve sokak duvarı okulun sitesindeki iki 2026 fotoğrafından (iletisim/kurumlar/foto-merkez/okul2 hurriyet-ilk-1, hurriyet-ilk-2; agrihurriyetilkokulu.meb.k12.tr). Yer, çatılar, ek binanın biçimi, avlu ve ağaçlar uydudan (Bing 19 ve Esri 18, ±1 m).
//   Ölçüler iki fotoğrafın birlikte çözülmesinden (ortalama sapma 2 piksel): yapının boyu uydudan 25,2 m; ek binanın fotoğraftaki köşesi uydudaki yerine düşüyor.
// TAHMİN: ana yapının arka ve yan cepheleri, ek binanın doğu yüzü dışındaki pencereleri ve kapısı, sundurmanın basamakları, araba kapısının biçimi (yeri uyduda iki ağaç öbeğinin arasındaki açıklık), batı ve güney bahçe duvarı.
//   Doğu duvarı güneyde gerçekte 4-6 m daha doğuda: oyundaki 1250. sokak orada batıdan geçiyor, duvar yola girmesin diye çekildi. Cepheye asılı büyük bayrak 29 Ekim içindi, çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, izgara, camKapi, parca, cokgen, tekPencere, bayrak, basamak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [606.5, -829.9], ACI = 8.75, W = cerceve(O, ACI), OE = [605.4, -798.6], E = cerceve(OE, 16), G = cerceve([619.6, -788.9], -74.2), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: ana yapının güneybatı köşesi, u doğuya, v güneye (avluya); E: ek binanın güneydoğu köşesi; G: doğudaki araba kapısı, +v sokağa
const BORDO = '#905b5b', PEMBE = '#cfac9f', DAM = '#bb6f57', SACAK = '#4c3630', TRAV = '#b7a48b', SAC = '#a0484b', KOLON = '#b58270', HARDAL = '#b59f7c', TUGLA = '#8d6b5e', EKDAM = '#5c4a40', EKALIN = '#6e5051', DEMIR = '#26282b', KARA = '#46413c', TAS = '#8d9089';
// yükseklikler avlunun kotundan: HU saçağın altı, S pencerelerin altı, ZE giriş döşemesi
const L = 25.2, ARKA = -14, B1 = 8.03, B2 = 19.43, NIS = -0.4, HU = 12.5, S = [1.6, 4.72, 7.8, 10.72], PW = 1.38, PH = 0.96, ZE = 0.92, SU = 1.18;
const PL = [[0, 0], [B1, 0], [B1, NIS], [B2, NIS], [B2, 0], [L, 0], [L, ARKA], [0, ARKA]];
const EKP = [[-57.6, 0], [0.1, 0], [0.1, -11], [-6.7, -11], [-6.7, -28.4], [-18.65, -28.4], [-18.65, -16.5], [-46.05, -16.5], [-46.05, -31.5], [-55.1, -31.5], [-55.1, -5.7], [-57.6, -5.7]], EK2 = [-55.1, -37.9, -48.6, -31.6];
const SO = 1.5, SUN = [7.65, 19.5], KAPI = [15.32, 18.95]; // sundurmanın döşemesi: önü, iki ucu; kapı gözü
const TABAN = { ana: PL.map((q) => W(...q)), ek: EKP.map((q) => E(...q)), ek2: dunya(E, EK2), teras: dunya(W, [SUN[0], 0, SUN[1], 3.1]) };
// kampüsün sınırı: kuzey duvarı, doğu duvarı (kapının iki yanı), güney, batı
const KUZEY = [[637.05, -842.9], [632, -843.9], [622.7, -845.6], [613.6, -847.4], [604.9, -848.4], [595.9, -849.5], [582.7, -852.6], [573.4, -856.7], [564.6, -858.1], [560.6, -858]];
const DOGU_K = [G(3.1, 0), [622.25, -800.2], [624.25, -809.4], [628.5, -818.1], [632.15, -824.7], [634.35, -831.4], [636.1, -838.6], [637.05, -842.9]], DOGU_G = [G(-3.3, 0), [617.8, -782.8], [617.4, -778.8]], GUNEY = [[617.4, -778.8], [590, -779.4], [564, -781.8]], BATI = [[560.6, -858], [552.2, -835.5], [550.4, -822], [551.3, -820.4]], KOMSU_D = [[564, -781.8], [567, -790], [570.9, -805.6]];
const KAMPUS = [...KUZEY, ...BATI.slice(1, 3), [549.3, -814.6], [555.6, -812], [570.9, -807.6], [570.9, -805.6], [567, -790], ...GUNEY.slice().reverse(), [617.8, -782.8], ...DOGU_K.slice(0, -1)];
const AVLU = [E(-35.6, 0), E(0.1, 0), E(0.1, -11), E(-6.7, -11), E(-6.7, -28), W(0.4, 0), W(L, 0), W(26.5, 0.4), [631.2, -824], [627.6, -817.4], [623.6, -809.2], [621.6, -800.2], G(2.6, -0.4), G(-2.6, -0.4), [617, -784.8], [600, -787.4], [590, -783.8], [572, -786.6], [567.8, -790]];
const YOL = [[623.3, -787.85], G(0, 0), G(0, -3.25)];
const AGAC = [[613.7, -824.1, 1, 7.1], [618.5, -823.3, 1, 7.1], [634.7, -834.9, 1, 8.6], [635.5, -840.3, 1, 7.4], [629.6, -823, 1, 4.4], [626, -814.8, 1, 6.4], [623.2, -809.4, 1, 7.6], [621.4, -804.2, 1, 8], [620.3, -799, 1, 7.4], [619.3, -794.9, 1, 5.6], [568.6, -782.8, 1, 7.4], [575, -782.4, 1, 8], [581.5, -781.6, 1, 7.4], [588, -781, 1, 7], [605.1, -780.8, 1, 7.4], [611, -781.4, 1, 7.8], [615.6, -782.9, 1, 6.4], [575.1, -845.1, 1, 3.2]]; // [x, z, yayvan taç, boy]; ilk ikisi salkım söğüt (tür sokak.js'te konumdan seçilir: yeri değişirse söğüt kalmayabilir)
// oyunda okulla tek taban çizilmiş kırmızı çatılı komşu: kendi tabanıyla geri konur
const KOMSU = [538.4, -789.2, 548.3, -786.4, 547.3, -782.7, 552.4, -781.2, 553.7, -785.8, 560.7, -783.7, 565.1, -790.2, 569.4, -805.2, 555, -809.3, 555.4, -810.7, 549.4, -812.4, 545.3, -813.5];
export const HURRIYET_YER = [{ x: 598, z: -816, r: 54 }];
export const hurriyetBos = (x, z) => x > 549 && x < 638 && z > -859 && z < -778 && icinde(x, z, KAMPUS);
export function hurriyetVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezHurriyet) return 0; const eski = sehir.binalar.find((b) => b.id === 'g-hurriyet-336'), n = yerAc(sehir, 'hurriyet', TABAN); duvarAyikla(sehir, hurriyetBos); duvarKes(sehir, hurriyetBos);
  if (eski && !sehir.binalar.includes(eski)) sehir.binalar.push({ ...eski, p: KOMSU.slice(), kat: 2, ek: { ...eski.ek, kat: 2, cati: 'kirma', egim: 20, tasma: 0.5, catiRenk: '#a8393c', cephe: '#d6c493', dukkan: false } });
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 4.6, 'servis', { kose: 1.2 }); sehir.merkezHurriyet = true; return n;
}

let LEV = []; // tabelaların yeri: çizimden sonra levhaKur okur
const dip = (B, F, ust, renk, o, tip) => { const g = Math.min(...[0, 0.5, 1].map((s) => { const p = F.P(F.L * s, 0); return B.Y(p[0], p[2]); })); parca(B, F, 0, F.L, g - 0.8, ust, renk, o, tip); };
function yapi(B) {
  const zt = B.Y(...W(12, 3)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil;
  const D = duvarlar(B, PL.map((p) => W(...p)), y(0.35), HU - 0.35, PEMBE, { borusuz: true }); for (const i of [0, 4]) D[i].duvar.renk = BORDO;
  // pencere: üç kanatlı beyaz doğrama; üstünde duvar kalınlığının gölgesi, altında ince denizlik; giriş katında demir parmaklık
  const pen = (F, s, k) => { const h = S[k]; camKapi(B, F, s - PW / 2, s + PW / 2, y(h), y(h + PH), { cerceve: '#f1efe9', kanat: PW / 3, o: 0.03 }); if (!ince) return; const a = s - PW / 2, b = s + PW / 2; parca(B, F, a - 0.03, b + 0.03, y(h + PH), y(h + PH + 0.07), '#3d2d2c', 0.035); parca(B, F, a - 0.06, b + 0.06, y(h - 0.06), y(h), '#d3cdc4', 0.08); cokgen(B, [F.P(a - 0.06, y(h), 0.08), F.P(b + 0.06, y(h), 0.08), F.P(b + 0.06, y(h), 0), F.P(a - 0.06, y(h), 0)], '#d3cdc4', UST);
    if (!k) { for (let i = 0; i < 9; i++) parca(B, F, a + 0.04 + (i * (PW - 0.1)) / 8, a + 0.065 + (i * (PW - 0.1)) / 8, y(h - 0.02), y(h + PH), DEMIR, 0.11); for (const t of [0.02, 0.46, 0.9]) parca(B, F, a, b, y(h + t), y(h + t + 0.03), DEMIR, 0.115); } };
  for (let k = 0; k < 4; k++) { pen(D[0], 4.1, k); for (const u of [9.05, 11.55, 16.35, 18.3]) if (k || u < 12) pen(D[2], u - B1, k); pen(D[4], 21.07 - B2, k); }
  for (let k = 0; k < 4; k++) { for (let i = 0; i < 6; i++) pen(D[6], 2.6 + i * 4, k); pen(D[5], 7, k); pen(D[7], 7, k); } // TAHMİN: arka ve yan cepheler
  // traverten subasman: dikey derzli
  for (const i of [0, 4, 5, 6, 7]) { const F = D[i]; dip(B, F, y(SU), TRAV, 0.05); if (ince) { const n = Math.round(F.L / 0.62); for (let k = 1; k < n; k++) { const s = (F.L * k) / n; parca(B, F, s - 0.012, s + 0.012, y(0.02), y(SU - 0.02), '#97866f', 0.056); } cokgen(B, [F.P(0, y(SU), 0.05), F.P(F.L, y(SU), 0.05), F.P(F.L, y(SU), 0), F.P(0, y(SU), 0)], TRAV, UST); } }
  // beşik çatı: mahya doğu-batı, oluklu sac, dar koyu saçak
  { const sa = 0.45, uc = 0.35, yuk = 2.15, m = ARKA / 2, e = (yuk * sa) / -m, a = -uc, c = L + uc; for (const v of [ARKA - sa, sa]) { cokgen(B, [q(a, v, HU - e), q(c, v, HU - e), q(c, m, HU + yuk), q(a, m, HU + yuk)], DAM, UST, TIP.SAC); const i = v < m ? ARKA : NIS; cokgen(B, [q(a, v, HU - e - 0.05), q(c, v, HU - e - 0.05), q(c, i, HU - 0.03), q(a, i, HU - 0.03)], SACAK, ALT, TIP.PVC); parca(B, v < m ? yuz(W(c, v), W(a, v)) : yuz(W(a, v), W(c, v)), 0, c - a, y(HU - e - 0.11), y(HU - e + 0.03), SACAK, 0, TIP.METAL); }
    for (const [u, x, s] of [[0, a, -1], [L, c, 1]]) { const n = [W.U[0] * s, 0, W.U[1] * s]; cokgen(B, [q(u, ARKA, HU - 0.05), q(u, 0, HU - 0.05), q(u, m, HU + yuk - 0.05)], PEMBE, n); for (const v of [ARKA - sa, sa]) for (const N of [n, n.map((k) => -k)]) cokgen(B, [q(x, v, HU - e - 0.14), q(x, v, HU - e + 0.03), q(x, m, HU + yuk + 0.03), q(x, m, HU + yuk - 0.14)], SACAK, N, TIP.METAL); }
    if (ince) for (const v of [ARKA - sa, sa]) for (let i = 1; i < 25; i++) { const u = a + ((c - a) * i) / 25, r = v < m ? 1 : -1, t = Math.abs(m - v), w = (k, b) => q(u + k, v + r * b, HU - e + (b / t) * (yuk + e) + 0.035); cokgen(B, [w(-0.03, 0), w(0.03, 0), w(0.03, t), w(-0.03, t)], '#a35f49', UST, TIP.PVC); } } // sac levhaların ek yerleri

  // sundurma: beş kolon, kırmızı oluklu sac, yüksek döşeme; üç gözde demir korkuluk, doğudaki gözde merdiven ve kapı
  { const F = D[2], [a, b] = SUN, ze = y(ZE), yer = B.Y(...W(17, 3.2)), on = yuz(W(a, SO), W(b, SO)); parca(B, F, 0, KAPI[0] - B1, y(ZE), y(3.7), HARDAL, 0.012); parca(B, F, KAPI[0] - B1, F.L, y(ZE), y(3.7), '#8f7063', 0.012);
    cokgen(B, [q(a, NIS, ZE), q(b, NIS, ZE), q(b, SO, ZE), q(a, SO, ZE)], '#8e8981', UST, TIP.PVC); parca(B, on, 0, b - a, y(-0.7), ze, KARA, 0, TIP.PVC); parca(B, yuz(W(a, 0), W(a, SO)), 0, SO, y(-0.7), ze, KARA, 0, TIP.PVC); parca(B, yuz(W(b, SO), W(b, 0)), 0, SO, y(-0.7), ze, KARA, 0, TIP.PVC); yuruAlan(B, W, [a, NIS, b, SO + 0.02], ze);
    const KO = [[7.9, 0.25], [10.18, 0.18], [12.7, 0.2], [15.06, 0.2], [19.22, 0.28]]; for (const [u, k] of KO) { const w = W(u, SO + 0.02); B.kutu(...w, k, 0.23, y(-0.6), y(3.66), KOLON, { U: W.U }); B.engel.push([...W(u - k + 0.1, SO), ...W(u + k - 0.1, SO), 0.2]); }
    const kir = yuz(W(a, SO + 0.12), W(b, SO + 0.12)); parca(B, kir, 0, KAPI[0] - a, y(3.2), y(3.66), '#8f6a5c', 0); parca(B, kir, KAPI[0] - a, b - a, y(2.98), y(3.66), '#8f6a5c', 0); cokgen(B, [q(KAPI[0], SO - 0.2, 2.98), q(KAPI[1], SO - 0.2, 2.98), q(KAPI[1], SO + 0.12, 2.98), q(KAPI[0], SO + 0.12, 2.98)], '#7d5b4f', ALT);
    const c = a - 0.08, d = b + 0.1, V = 2.0, h0 = 3.62, h1 = 4.42, s = (h1 - h0) / V; for (const N of [[[c, 0, h1], [d, 0, h1], [d, V, h0], [c, V, h0]], [[B1, NIS, h1 - s * NIS], [B2, NIS, h1 - s * NIS], [B2, 0, h1], [B1, 0, h1]]]) { cokgen(B, N.map((p) => q(...p)), SAC, UST, TIP.SAC); cokgen(B, N.map(([u, v, h]) => q(u, v, h - 0.05)), '#4a3a36', ALT, TIP.PVC); }
    parca(B, yuz(W(c, V), W(d, V)), 0, d - c, y(h0 - 0.05), y(h0 + 0.02), '#6f2a32', 0, TIP.METAL); for (const [u, r] of [[a, -1], [b, 1]]) cokgen(B, [q(u, 0, 3.6), q(u, V - 0.2, 3.6), q(u, V - 0.2, h0 + 0.06), q(u, 0, h1 - 0.03)], KOLON, [W.U[0] * r, 0, W.U[1] * r]);
    if (ince) { const n = 19, w = (u, v, o) => q(u, v, h1 - s * v + o); for (let i = 1; i < n; i++) { const u = c + ((d - c) * i) / n; cokgen(B, [w(u - 0.02, 0.01, 0.03), w(u + 0.02, 0.01, 0.03), w(u + 0.02, V, 0.03), w(u - 0.02, V, 0.03)], '#883a3f', UST, TIP.PVC); } }
    // korkuluk: ince çubuklar, ortada kısa süs çubukları
    for (let i = 0; i < 3; i++) { const s0 = KO[i][0] + KO[i][1] - a, s1 = KO[i + 1][0] - KO[i + 1][1] - a; for (const t of [0.08, 0.76]) parca(B, on, s0, s1, ze + t, ze + t + 0.04, DEMIR, -0.03); if (ince) { const n = Math.round((s1 - s0) / 0.15); for (let k = 1; k < n; k++) { const x = s0 + ((s1 - s0) * k) / n; parca(B, on, x - 0.01, x + 0.01, ze + 0.1, ze + 0.78, DEMIR, -0.035); if (k % 3 === 1) parca(B, on, x - 0.05, x + 0.05, ze + 0.36, ze + 0.52, DEMIR, -0.034); } } } B.engel.push([...W(a, SO), ...W(KO[3][0], SO), 0.08]); for (const u of [a, b]) B.engel.push([...W(u, 0.1), ...W(u, SO), 0.08]);
    camKapi(B, F, KAPI[0] - B1, KAPI[1] - B1, ze, y(3.02), { cerceve: '#2c2e30', kanat: 0.9 }); if (ince) { for (const u of [16.2, 17.1, 18]) for (let k = 0; k < 4; k++) parca(B, F, u - B1 - 0.72 + k * 0.17, u - B1 - 0.7 + k * 0.17, ze + 1.62, y(2.98), '#3b3d40', 0.09); for (const h of [1.6, 1.98]) parca(B, F, KAPI[0] - B1, KAPI[1] - B1, ze + h, ze + h + 0.04, '#3b3d40', 0.09); parca(B, on, 11.4, 11.72, y(1.92), y(2.03), '#e4e0da', 0.27); }
    const m = merdiven(B, W, { u0: KAPI[0], u1: KAPI[1], v0: SO, ust: ze, alt: yer, bas: 0.3, renk: ['#98948c', '#8f8b83'], alin: '#716d67' }); for (const [u0, u1] of [[15.1, KAPI[0]], [KAPI[1], 19.17]]) { prizma(B, W, [[SO, yer - 0.6], [m.uc + 0.3, yer - 0.6], [m.uc + 0.3, yer + 0.12], [SO, ze + 0.02]], u0, u1, '#7f7a73', { ust: '#99948c' }); B.engel.push([...W((u0 + u1) / 2, SO), ...W((u0 + u1) / 2, m.uc + 0.28), 0.1]); }
    B.lamba.push(q(17.1, 0.6, 2.85)); LEV[0] = { F: yuz(W(KAPI[0] - 0.02, SO + 0.14), W(KAPI[1] + 0.05, SO + 0.14)), y0: y(3.05), y1: y(3.58) }; }
  // iki bayrak direği: ince, tabanları küçük
  const T = Object.create(B); T.kutu = () => {}; T.boru = (p, r, _, renk, o) => B.boru(p, r, 0.055, renk, { ...o, r2: 0.045 }); for (const [u, v, h, r] of [[20.4, 4.9, 5.4, 0.35], [22.3, 4.8, 5.6, 0.5]]) { const w = W(u, v), g = B.Y(...w); bayrak(T, w, h, 0.8, r); B.kutu(...w, 0.17, 0.17, g - 0.1, g + 0.05, '#dcdedd', { U: W.U }); B.kutu(...w, 0.075, 0.075, g + h - 0.02, g + h + 0.1, '#e3e5e6', { U: W.U }); B.engel.push([...w, w[0] + 0.01, w[1], 0.12]); }
  { const w = W(23, 1.05), g = B.Y(...w); B.kutu(...w, 0.55, 0.1, g - 0.2, g + 1.36, '#3a3f42', { U: W.U, ustRenk: '#8f9294' }); B.engel.push([...W(22.5, 1.05), ...W(23.5, 1.05), 0.14]); } // siyah mermer pano
}

// ek bina (1961): tek kat, kırma çatılı kollar
function ek(B) {
  const zt = B.Y(...E(0.5, -6)), y = (h) => zt + h, q = (u, v, h) => { const w = E(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil, HE = 4.5, YE = 0.82;
  const D = duvarlar(B, TABAN.ek, y(YE - 0.5), HE - YE + 0.5, TUGLA, { borusuz: true }), pen = { kat: 1, kh: 3.6, w: 1.6, h: 1.5, alt: 1.55, stil: 1, sove: '#8a6456' };
  D.forEach((F) => { dip(B, F, y(YE - 0.02), TAS, 0.05, TIP.TAS); if (ince) cokgen(B, [F.P(0, y(YE - 0.02), 0.05), F.P(F.L, y(YE - 0.02), 0.05), F.P(F.L, y(YE - 0.02), 0), F.P(0, y(YE - 0.02), 0)], '#a5a79f', UST); });
  for (const i of [0, 3, 5, 6, 7, 9]) { const F = D[i], n = Math.max(1, Math.floor((F.L - 1.4) / 3.2)); izgara(B, F, { ...pen, n, P: 3.2, pay: (F.L - n * 3.2) / 2 }); } // TAHMİN; fotoğrafta görünen doğu yüzü sağır
  { const F = D[0], s = 46.1, z = y(YE); camKapi(B, F, s - 0.8, s + 0.8, z, z + 2.35, { cerceve: DOGRAMA, kanat: 0.82 }); basamak(B, F, s, 1.5, 1.3, z, ['#a6a29a', '#9b978f']); } // TAHMİN: avluya açılan kapı
  // kırma çatı kolları: hepsi aynı eğimde, geniş saçaklı; e birbirinin üstüne gelen yüzleri ayırır
  const dam = ([a, b, c, d], e) => { const t = 0.65, x0 = a - t, z0 = b - t, x1 = c + t, z1 = d + t, uz = x1 - x0 > z1 - z0, g = Math.min(x1 - x0, z1 - z0) / 2, xo = (x0 + x1) / 2, zo = (z0 + z1) / 2, H = HE + e, h = H + g * 0.3, A = uz ? [x0 + g, zo, h] : [xo, z0 + g, h], C = uz ? [x1 - g, zo, h] : [xo, z1 - g, h], K = [[x0, z1, H], [x1, z1, H], [x1, z0, H], [x0, z0, H]], [k0, k1, k2, k3] = K;
    for (const N of uz ? [[k0, k1, C, A], [k1, k2, C], [k2, k3, A, C], [k3, k0, A]] : [[k0, k1, C], [k1, k2, A, C], [k2, k3, A], [k3, k0, C, A]]) cokgen(B, N.map((p) => q(...p)), EKDAM, UST, TIP.SAC);
    K.forEach((p, i) => { const r = K[(i + 1) % 4], F = yuz(E(p[0], p[1]), E(r[0], r[1])); parca(B, F, 0, F.L, y(H - 0.17), y(H - 0.02), EKALIN, 0, TIP.METAL); parca(B, F, 0, F.L, y(H - 0.03), y(H + 0.03), '#3a2826', 0.03, TIP.METAL); }); cokgen(B, K.map((p) => q(p[0], p[1], H - 0.17)), '#4d3032', ALT);
    if (ince) for (const [p, r] of [[k0, uz ? A : C], [k1, C], [k2, uz ? C : A], [k3, A], [A, C]]) B.boru(q(p[0], p[1], p[2] + 0.03), q(r[0], r[1], r[2] + 0.03), 0.07, '#50403a', { m: 4 }); }; // mahya sırtları
  dam([-57.6, -16.5, -6.7, 0], 0); dam([-18.65, -28.4, -6.7, 0], 0.012); dam([-18.65, -11, 0.1, 0], 0.024); dam([-55.1, -31.5, -46.05, 0], 0.036);
  { const F = D[1]; LEV[1] = { F, y0: y(3.36), y1: y(3.98) }; if (ince) for (const [s, h, a, b] of [[3.1, 1.02, 0.34, 0.2], [5.1, 1.3, 0.16, 0.34], [7.4, 0.9, 0.3, 0.12]]) parca(B, F, s - a, s + a, y(h), y(h + b), '#a19a90', 0.012); } // sıvası dökülmüş yerler
  { const R = dunya(E, EK2), K = duvarlar(B, R, zt + 0.1, 2.7, '#d8d2c6', { borusuz: true }), o = E((EK2[0] + EK2[2]) / 2, (EK2[1] + EK2[3]) / 2); B.kutu(...o, (EK2[2] - EK2[0]) / 2 + 0.2, (EK2[3] - EK2[1]) / 2 + 0.2, zt + 2.8, zt + 2.98, '#d5d2ca', { U: E.U, alt: true }); tekPencere(B, K[1], K[1].L / 2, zt + 1.2, 0.9, 0.9, { stil: 1 }); } // düz damlı küçük bölüm (uydudan)
}
const DOGRAMA = '#5a4636';

function avlu(B) {
  const ince = !B.mobil, bol = (P, m) => P.flatMap((a, i) => { const b = P[i + 1]; if (!b) return [a]; const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / m)); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  // sokak duvarı: beton gövde, beyazımsı başlık, kalın beton ayaklar arasında siyah parmaklık
  const T = { h: 1.95, dh: 1.05, kal: 0.32, duvar: '#8c857b', ust: '#c9c6be', demir: DEMIR, adim: 4.4, ayak: { yari: 0.24, h: 2.05, renk: '#a29b90' } }; for (const P of [DOGU_K, DOGU_G]) { const Q = bol(P, 4.4); tel(B, Q, T); if (!ince) continue; for (const p of Q) B.kutu(...p, 0.3, 0.3, B.Y(...p) + 2.04, B.Y(...p) + 2.15, '#b9b4aa', { U: G.U, alt: true });
    for (let i = 1; i < Q.length; i++) { const F = yuz(Q[i - 1], Q[i]), n = Math.round(F.L / 0.17); for (let k = 2; k < n - 1; k++) { const s = (F.L * k) / n, p = F.P(s, 0), g = B.Y(p[0], p[2]); for (const r of [-1, 1]) B.A.cok([F.P(s - 0.011, g + 1.06), F.P(s + 0.011, g + 1.06), F.P(s + 0.011, g + 1.93), F.P(s - 0.011, g + 1.93)], DEMIR, F.n.map((v) => v * r)); } } } // sık düşey çubuklar
  for (const P of [KUZEY, BATI]) for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], 1.7, 0.25, '#a19a8e', { ust: '#bdb8ae' }); for (const P of [GUNEY, KOMSU_D]) for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], 1.2, 0.22, '#a19a8e', { ust: '#bdb8ae' });
  // araba kapısı
  for (const s of [-3.3, 3.1]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.3, 0.3, g - 0.5, g + 2.3, '#a29b90', { U: G.U }); B.kutu(...p, 0.38, 0.38, g + 2.3, g + 2.42, '#b9b4aa', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.34]); } kanat(B, G(-2.95, -0.2), G(-3.05, -3), { h: 1.95, demir: DEMIR }); kanat(B, G(2.75, -0.2), G(2.9, -3), { h: 1.95, demir: DEMIR }); rampa(B, G, [-2.3, 2.3, -3.05, -5.55, -10.2]);
  // kilit taşlı avlu
  const TASR = '#a2988b', yama = (P, r = TASR) => B.yama(P, 0.03, r, { adim: ince ? 6 : 10 }); yama([W(0.4, 0.1), W(26, 0.1), [627.6, -815.8], [603.4, -815.6]]); yama([[603.4, -815.6], [608.7, -815.6], [608.6, -809.3], [602.2, -811.2]]); yama([[608.7, -815.6], [627.6, -815.8], [623.6, -808.2], [608.6, -809.3]]); yama([[608.6, -809.3], [623.6, -808.2], [618.7, -791.6], [605.6, -798.5]]); yama([E(-35.6, 0.1), [605.6, -798.5], [606, -787.4], [568.2, -789.6]]); yama([[605.6, -798.5], [618.7, -791.6], [617.4, -786], [606, -787.4]]);
}
const levhalar = ([A, C]) => [{ F: A.F, s: [0, A.F.L], y: [A.y0, A.y1], o: 0.03, px: [1024, 148], ciz: (g, w, h) => { dolgu(g, '#2d5f97', 0, 0, w, h); dolgu(g, '#9dc1d6', 7, 7, w - 14, h - 14); yazi(g, 'AĞRI MERKEZ', 120, 30, 26, '#20252b', { hiza: 'left' }); yazi(g, 'HÜRRİYET İLKOKULU', w / 2 + 30, 92, 92, '#1b1f24', { en: w - 170, ara: 3 }); } },
  { F: C.F, s: [1.1, 4.33], y: [C.y0, C.y1], o: 0.05, px: [1024, 196], ciz: (g, w, h) => { dolgu(g, '#27336b', 0, 0, w, h); dolgu(g, '#7ca3a2', 10, 10, w - 20, h - 20); yazi(g, 'HÜRRİYET İLKOKULU EK HİZMET BİNASI', w / 2, 92, 82, '#14181c', { en: w - 80 }); yazi(g, '1961', w - 52, 156, 40, '#14181c', { hiza: 'right' }); } }];
export const hurriyetKur = (zemin, { mobil = false } = {}) => { LEV = []; const R = bolumKur('merkez_hurriyet', [['yapi', O, (B) => { yapi(B); ek(B); }], ['avlu', [606, -806], avlu]], zemin, mobil); return levhaKur(R, 'merkez_hurriyet', O, zemin, levhalar(LEV), { mobil, boy: 512 }); };
export const HURRIYET_OLCU = { TABAN, YURU: [[G(0, -3.3), G(0, -12), [612, -806], W(17.1, 9), W(17.1, 3.6)], [[612, -806], [607, -792], E(-11.5, 5), E(-11.5, 3.4)]] };
