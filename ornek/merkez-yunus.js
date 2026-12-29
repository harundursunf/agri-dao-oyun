// Yunus Emre İlkokulu (Ağrı Merkez, Fatih Mahallesi): T planlı, üç katlı ve yüksek bodrumlu yapı; krem-pembe üst katlar, gül-kahve zemin kat, beyaz silmeler, mavi alınlıklı yüksek giriş (kodla çizim).
//   YUNUS_YER | yunusVeri(sehir): dunyaKur'dan önce | yunusBos(x, z) | yunusKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: güney cephe okulun sitesindeki fotoğraftan (2018-01, iletisim/kurumlar/foto-merkez/okul2/yunus-emre-ilk-1.jpg; agriyunusemreilkokulu.meb.k12.tr). Yer, taban, çatı, avlu, ağaç sırası ve kapı uydudan (Bing 19 ve yapraksız mevsimde Esri 18, ±1 m).
//   Yön: fotoğraftaki yüz güneş alıyor, girişin sundurması uyduda güney yüzün ortasında; sundurmanın solundaki ağaç da yerinde. Ölçüler kat aralığı 3,3 m sayılarak fotoğraftan: saçak altı 12,75 m, uydudaki yatıklıkla tutuyor.
// TAHMİN: güney yüzün sundurmanın sağında kalan bölümü (solun aynası; uydudaki taban bakışımlı), doğu, batı ve kuzey yüzler, avlu duvarlarının biçimi, bahçe kapısının kanatları. Alınlıktaki amblem çizilmedi, yeri boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, izgara, parca, pano, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla, cift } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, disliKose, tel, kanat, rampa, merkezMi, yuvarla, duvarKes } from './okul-ortak.js';

const O = [-145.6, -1248], ACI = -10.6, W = cerceve(O, ACI), G = cerceve([-139.3, -1220], -19.4), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğuya, v güneye (giriş avlusuna), başlangıç güney yüzün ortası; G: güneydeki araba kapısı, +v dışarıya
const KREM = '#e4cbb0', GUL = '#be9581', BEYAZ = '#f1efe6', TAS = '#85775f', DAM = '#7d4440', SACAK = '#8a4038', TAVAN = '#b7a08c', DIREK = '#84493a', MAVI = '#2f7cb0', KOYU = '#2c2b2d';
// yükseklikler avludan: F0 zemin katın döşemesi (yüksek bodrum), KH kat, BANT gül-kahve ile kremin arasındaki beyaz silme, KIR zemin kat girintilerinin üstü, SA saçak altı, DS kalın saçak alnı
const F0 = 3.02, KH = 3.3, SUB = 1.5, KIR = 5.72, BANT = 6.79, SA = 12.75, DS = 0.4, DY = 2.9, PALT = 0.92, PW = 1.32, PH = 1.62;
const EN = 23.5, R1 = 18.1, R0 = 15.85, NIS = 0.4, RD = 0.85, ARKA = -13.2, KOL = 5.7, KOLV = -29.6, CE = 2.7, CEV = -17, GE = -0.15; // R0–R1: merdiven penceresi girintisi, KOL: kuzeye uzanan kolun yarı eni, CE–CEV: kolun doğu köşesindeki çentik, GE: girişin ekseni
const PL = [[-EN, 0, 'on'], [-R1, 0], [-R1, -RD, 'gir'], [-R0, -RD], [-R0, -NIS, 'nis'], [R0, -NIS], [R0, -RD, 'gir'], [R1, -RD], [R1, 0, 'on'], [EN, 0, 'uc'], [EN, ARKA, 'kd'], [CE, ARKA, 'centik'], [CE, CEV, 'centik'], [KOL, CEV, 'kold'], [KOL, KOLV, 'kuzey'], [-KOL, KOLV, 'kolb'], [-KOL, ARKA, 'kb'], [-EN, ARKA, 'uc']];
const LAND = 3.4, SON = 8.6; // giriş sahanlığının ve merdivenin avluya uzandığı yer
const TABAN = { ana: PL.filter(([, , t]) => t !== 'nis').map(([u, v]) => W(u, v)), teras: dunya(W, [GE - 2.2, 0, GE + 2.2, SON]) };
// 100.Yıl Ortaokulu ile ortak kuzey duvarı (batıdan doğuya); öbür dosya çizmez
export const YUNUS_KUZEY = [[-185.5, -1284.2], [-173.5, -1285.4], [-143.5, -1292.5], [-118.4, -1298.3]];
const DOGU = [[-116.2, -1292.6], [-112.4, -1283.5], [-109, -1274], [-105, -1262], [-102, -1250], [-100.5, -1243.5], [-104.5, -1238.5], [-118, -1230]], BATI = [[-158.5, -1210.5], [-165, -1222], [-174.5, -1238.5], [-180.5, -1251], [-184.5, -1267]];
const KAMPUS = [...YUNUS_KUZEY, ...DOGU, G(4.4, 0), G(-4.4, 0), ...BATI];
const AVLU = [[-176, -1277.5], [-162, -1280.5], [-140, -1286], [-121, -1288.5], [-116.5, -1277], [-112, -1262], [-109.5, -1249], [-113.5, -1242.5], [-126, -1232], G(4, -1.2), G(-4, -1.2), [-155, -1219.5], [-164, -1231], [-171.5, -1244], [-176, -1258]];
const SERIT = [W(-EN, 0), W(-2.9, 0), W(-2.9, 2.5), W(-EN, 2.5)], SERIT2 = [W(2.6, 0), W(EN, 0), W(EN, 2.5), W(2.6, 2.5)]; // cephenin dibindeki parmaklıklı bahçe
const AGAC = [ // kuzeydeki sıra iki okulun ortak ağaç sırası
  [-181, -1282.4, 2, 8.6], [-174.6, -1283.6, 2, 9.4], [-167.6, -1284.8, 2, 8.8], [-160.8, -1286.5, 2, 9.6], [-153.8, -1288.1, 2, 9], [-146.6, -1289.8, 2, 9.8], [-139.8, -1291.4, 2, 8.8], [-128.6, -1294, 2, 9.4], [-122.2, -1294.4, 2, 9],
  [-181.6, -1274, 2, 8.2], [-180.4, -1265.6, 2, 8.8], [-178, -1257, 2, 8], [-173.4, -1240, 2, 5.4], [-167.8, -1230.6, 2, 6.2], [-162.2, -1220.6, 2, 7.2], [-156.6, -1214.4, 2, 7.8], [-149.8, -1216, 2, 7.4],
  [-115, -1285.4, 2, 8.6], [-112.2, -1277.4, 2, 8.8], [-109.6, -1269.4, 2, 8.4], [-107.2, -1261, 2, 8.6], [-105, -1252.4, 2, 8.2], [-104.4, -1244.6, 2, 7.8], [-110.6, -1236.8, 2, 7.6], [-118.4, -1232.2, 2, 7.8], [-126, -1228, 2, 7], [-164.6, -1236.2, 2, 5.2]];
export const YUNUS_YER = [{ x: -143, z: -1254, r: 58 }];
export const yunusBos = (x, z) => x > -187 && x < -99 && z > -1300 && z < -1209 && icinde(x, z, KAMPUS);
export function yunusVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezYunus) return 0; const n = yerAc(sehir, 'yunus', TABAN); duvarAyikla(sehir, yunusBos); duvarKes(sehir, yunusBos);
  // avluya giren servis yolu zaten var: kapıdan 4 m içeride biter (araba avluda dönebilsin), kampüs yolu sayılır (kaldırımsız)
  for (const y of sehir.yollar) { const P = cift(y.p), s = P.at(-1); if (Math.hypot(s[0] + 142.7, s[1] + 1229.7) < 1.5) { P.pop(); while (P.length > 2 && icinde(...P.at(-1), KAMPUS)) P.pop(); y.p = yuvarla([...P, G(0, 0.6), G(0, -4)]); y.kampus = 1; } }
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(SERIT), t: 'bahce' }, { p: yuvarla(SERIT2), t: 'bahce' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  sehir.merkezYunus = true; return n;
}

// yüzden o kadar öne çıkan parça: önü, iki yanı, üstü ve altı. dip: başladığı derinlik
export function cikinti(B, F, a, b, y0, y1, renk, o, { tip = TIP.SIVA, ust = null, alt = null, yan = true, dip = 0 } = {}) {
  parca(B, F, a, b, y0, y1, renk, o, tip); if (yan) for (const [s, t] of [[a, -1], [b, 1]]) parca(B, t < 0 ? yuz(yatay(F, s, dip), yatay(F, s, o)) : yuz(yatay(F, s, o), yatay(F, s, dip)), 0, o - dip, y0, y1, renk, 0, tip);
  if (ust) cokgen(B, [F.P(a, y1, dip), F.P(b, y1, dip), F.P(b, y1, o), F.P(a, y1, o)], ust, UST); if (alt) cokgen(B, [F.P(a, y0, dip), F.P(b, y0, dip), F.P(b, y0, o), F.P(a, y0, o)], alt, ALT);
}
const yatay = (F, s, o) => { const p = F.P(s, 0, o); return [p[0], p[2]]; };
// beşik dam: mahya u boyunca. arka, on: −v ve +v yanındaki eğimin u aralığı (farklı olabilir), y saçağın üst kotu; kalkan: [[u, yön, yan (1 ön, −1 arka, 0 ikisi), renk]] uçlardaki üçgen duvar
export function besikDam(B, W, { on, arka = on, v: [v0, v1], y, yuk, sa = 0.5, uc = 0.4, renk, alin, tavan, kalkan = [], kal = 0.25 }) {
  const vm = (v0 + v1) / 2, q = (u, v, h) => { const w = W(u, v); return [w[0], y + h, w[1]]; }, yar = (v1 - v0) / 2 + sa, eg = yuk / yar;
  for (const [t, [a, b]] of [[1, on], [-1, arka]]) { const e = vm + t * yar, a0 = a - uc, b0 = b + uc; cokgen(B, [q(a0, e, 0), q(b0, e, 0), q(b0, vm, yuk), q(a0, vm, yuk)], renk, UST, TIP.SAC);
    const F = t > 0 ? yuz(W(a0, e), W(b0, e)) : yuz(W(b0, e), W(a0, e)); parca(B, F, 0, F.L, y - kal, y + 0.02, alin, 0.01, TIP.PVC); cokgen(B, [q(a0, e, -kal), q(b0, e, -kal), q(b0, e - t * (sa + 0.05), -kal), q(a0, e - t * (sa + 0.05), -kal)], tavan, ALT, TIP.PVC);
    for (const [u, s, d] of [[a0, -1, uc], [b0, 1, uc]]) { cokgen(B, [q(u, e, -kal), q(u, e, 0.02), q(u, vm, yuk + 0.02), q(u, vm, yuk - kal)], alin, [W.U[0] * s, 0, W.U[1] * s], TIP.PVC); cokgen(B, [q(u, e, -0.12), q(u, vm, yuk - 0.12), q(u - s * d, vm, yuk - 0.12), q(u - s * d, e, -0.12)], alin, ALT, TIP.PVC); } }
  for (const [u, s, t, r] of kalkan) { const N = [q(u, t < 0 ? vm : v1, -kal - 0.02), q(u, t > 0 ? vm : v0, -kal - 0.02), ...(t > 0 ? [] : [q(u, v0, sa * eg)]), q(u, vm, yuk - 0.02), ...(t < 0 ? [] : [q(u, v1, sa * eg)])]; cokgen(B, N, r, [W.U[0] * s, 0, W.U[1] * s]); }
}

const YUZ = {}; // levhaların yeri: çizimden sonra levhaKur okur
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
function yapi(B) {
  const yer = B.Y(...W(0, 4)), y = (h) => yer + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil, L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(F0), SA - F0, KREM, { borusuz: true }), tur = (t) => L.filter((_, i) => PL[i][2] === t);
  const pen = { stil: 1, sove: BEYAZ }, kayit = (F, s, h, w, o = 0.062) => { if (ince) parca(B, F, s - w / 2 + 0.04, s + w / 2 - 0.04, h, h + 0.055, '#e9e7e0', o); }, bodrum = (F, s, w = 1.4, o = 0.06) => tekPencere(B, F, s, y(1.6), w, 0.55, { ...pen, o }), buyuk = (F, s, k, o = 0.045) => { const h = y(F0 + k * KH + PALT); tekPencere(B, F, s, h, PW, PH, { ...pen, o }); kayit(F, s, h + PH * 0.35, PW, o + 0.017); };
  // yüzün ortak giyimi: taş subasman, gül-kahve zemin kat, beyaz silme, saçak altında açık renk kuşak
  const giyim = (F, a = 0, b = F.L, o = 0.012) => { parca(B, F, a, b, y(-1), y(SUB), TAS, o + 0.03, TIP.TAS); parca(B, F, a, b, y(SUB - 0.02), y(F0 + 0.55), GUL, o); pano(B, F, a, b, y(F0 + 0.52), y(BANT), GUL, o); parca(B, F, a, b, y(BANT), y(BANT + 0.25), BEYAZ, o + 0.045); if (ince) parca(B, F, a, b, y(SA - 0.27), y(SA), BEYAZ, o + 0.03); };
  const kose = (F, s, yon, a = SUB, b = SA - 0.27, o = 0.05) => disliKose(B, F, s, yon, y(a), y(b), BEYAZ, { en: 0.22, dis: 0.12, adim: 0.62, o });
  // öbür yüzler (TAHMİN): aynı pencere, 4,1 m aralıkla; altta bodrum pencereleri
  const sirali = (F, n, pay, bos = () => false) => { izgara(B, F, { ...pen, kat: 3, kh: KH, n, P: 4.1, pay, w: PW, h: PH, alt: PALT }); giyim(F); for (let i = 0; i < n; i++) { const s = pay + 4.1 * (i + 0.5); if (!bos(i) && ince) bodrum(F, s); for (let k = 0; k < 3; k++) kayit(F, s, y(F0 + k * KH + PALT + PH * 0.35), PW, 0.045); } kose(F, 0, 1); kose(F, F.L, -1); };
  for (const F of tur('uc')) sirali(F, 3, 0.45); sirali(tur('kd')[0], 4, 0.6); sirali(tur('kb')[0], 4, 0.7); sirali(tur('kold')[0], 3, 0.15); sirali(tur('kolb')[0], 4, 0); sirali(tur('kuzey')[0], 2, 1.6);
  { const [b, c] = tur('centik'); for (const F of [b, c]) giyim(F); for (let k = 0; k < 3; k++) buyuk(b, b.L / 2, k); const h = (u) => y(SA + DS + DY * (1 - u / (KOL + 0.6)) - 0.05); parca(B, b, 0, b.L, y(SA - 0.02), h(CE), KREM, 0); cokgen(B, [c.P(0, y(SA - 0.02)), c.P(c.L, y(SA - 0.02)), c.P(c.L, h(KOL)), c.P(0, h(CE))], KREM, c.n); } // kolun doğusundaki çentik

  // güney yüz: iki uçta sağır bölüm, yanında merdiven pencereli girinti
  for (const F of tur('on')) { giyim(F); kose(F, 0, 1); kose(F, F.L, -1); bodrum(F, F.L / 2); }
  tur('gir').forEach((F, i) => { giyim(F); for (const s of [0.45, 1.5]) { const c = i ? F.L - s : s; for (let k = 0; k < 3; k++) { const h = y([4.45, 7.72, 10.95][k]); tekPencere(B, F, c, h, 0.6, 1.1, pen); } } bodrum(F, F.L / 2, 0.95); });
  for (const i of [1, 3, 5, 7]) { const F = L[i]; giyim(F); }
  for (const t of [-1, 1]) { const [a, b] = t < 0 ? [-R1, -R0] : [R0, R1]; cokgen(B, [q(a, 0.02, SA), q(b, 0.02, SA), q(b, -RD, SA), q(a, -RD, SA)], TAVAN, ALT); } // girintilerin tavanı
  // orta bölüm: üst katlar ve kiriş önde, zemin kat geniş ayakların arasında girintili
  { const N = tur('nis')[0], F = yuz(W(-R0, 0), W(R0, 0)), s = (u) => u + R0, AYAK = [[-R0, -14.7], [-11.25, -10.57], [-6.82, -6.19], [-2.4, -2.1]];
    parca(B, N, 0, N.L, y(SUB - 0.1), y(KIR + 0.1), GUL, 0.012); parca(B, F, 0, F.L, y(BANT), y(SA), KREM, 0); parca(B, F, 0, F.L, y(KIR), y(BANT + 0.02), GUL, 0); parca(B, F, 0, F.L, y(BANT), y(BANT + 0.25), BEYAZ, 0.05); parca(B, F, 0, F.L, y(SA - 0.27), y(SA), BEYAZ, 0.04); cokgen(B, [q(-R0, 0, KIR), q(R0, 0, KIR), q(R0, -NIS, KIR), q(-R0, -NIS, KIR)], GUL, ALT);
    for (const t of [-1, 1]) { const Y = t < 0 ? yuz(W(-R0, -NIS), W(-R0, 0)) : yuz(W(R0, 0), W(R0, -NIS)); parca(B, Y, 0, NIS, y(SUB), y(BANT), GUL, 0); parca(B, Y, 0, NIS, y(BANT), y(SA), KREM, 0);
      cikinti(B, N, s(t < 0 ? -R0 : GE + 2.1), s(t < 0 ? GE - 2.1 : R0), y(-1), y(SUB), TAS, NIS + 0.03, { tip: TIP.TAS, ust: '#a79a84' }); B.engel.push([...W(t * R0, -0.12), ...W(t * 2.3 + GE, -0.12), 0.14]);
      for (const [a, b] of AYAK) { const [c, d] = t < 0 ? [a, b] : [-b, -a]; cikinti(B, N, s(c), s(d), y(SUB), y(KIR), GUL, NIS); if (c !== -R0 || ince) for (const [e, yon] of [[c, 1], [d, -1]]) if (Math.abs(e) < R0 - 0.01 && Math.abs(e) > 2.2) disliKose(B, N, s(e), yon, y(SUB), y(KIR), BEYAZ, { en: 0.11, dis: 0.06, adim: 0.42, o: NIS + 0.02 }); }
      for (const u of [-11.92, -9.62, -7.32, -5.42, -3.05]) buyuk(N, s(t * u), 0); for (const u of [-12.7, -8.46, -4.2]) bodrum(N, s(t * u), 1.4, 0.05);
      kose(F, t < 0 ? 0 : F.L, -t, SUB, SA - 0.27); kose(F, s(t * 14.95), t < 0 ? 1 : -1, KIR, SA - 0.27); parca(B, F, s(t * 2.04) - 0.18, s(t * 2.04) + 0.18, y(BANT + 0.25), y(SA), BEYAZ, 0.06); }
    for (const u of [-11.72, -7.36, -3.07, 0, 3.07, 7.36, 11.72]) for (let k = 1; k < 3; k++) buyuk(F, s(u), k); if (ince) { const p = F.P(s(0.15), 0, 0.12); B.kutu(p[0], p[2], 0.17, 0.12, y(9.42), y(9.64), '#4a4742', { U: F.d }); } // giriş lambası
    YUZ.kapi = { N, s, y }; }

  // çatı: iki beşik dam, mahyaları aynı kotta; kuzey kolun doğu eğimi çentikte kesilir
  const dam = { y: y(SA + DS), kal: DS, yuk: DY, sa: 0.6, uc: 0.45, renk: DAM, alin: SACAK, tavan: TAVAN }, K = cerceve(O, ACI - 90); // K: u kuzeye, v doğuya
  besikDam(B, W, { ...dam, on: [-EN, EN], v: [ARKA, 0], kalkan: [[-EN, -1, 0, KREM], [EN, 1, 0, KREM]] }); besikDam(B, K, { ...dam, on: [-CEV, -KOLV], arka: [-ARKA / 2, -KOLV], v: [-KOL, KOL], kalkan: [[-KOLV, 1, 0, KREM]] });
  { const h = (u) => SA + DS + DY * (1 - Math.abs(u) / (KOL + 0.6)), u1 = CE + 0.35, a = CEV + 0.5, b = ARKA / 2; cokgen(B, [q(0, b, h(0)), q(0, a, h(0)), q(u1, a, h(u1)), q(u1, b, h(u1))], DAM, UST, TIP.SAC); const F = yuz(W(u1, ARKA), W(u1, CEV)); parca(B, F, -0.4, F.L, y(h(u1) - 0.24), y(h(u1) + 0.02), SACAK, 0, TIP.PVC); }
  B.kutu(...W(-16.5, -9.6), 0.42, 0.42, y(SA + 1.2), y(SA + 3.7), '#8d7d73', { U: W.U, ustRenk: '#4f4a47' }); // baca (yeri uydudaki gölgesinden)
  if (ince) { const a = -3, b = 2.5, v = 0.35, t = (u0, h0, u1, h1) => B.boru(q(u0, v, SA + h0), q(u1, v, SA + h1), 0.022, '#4b4446', { m: 4 }); for (const h of [0.45, 0.8]) t(a, h, b, h); for (const u of [a, -0.2, b]) t(u, 0.3, u, 0.85); } // saçağın üstündeki boş tabela çatkısı

  giris(B, { y, q, ince });
  // cephenin dibindeki alçak demir parmaklık
  for (const [a, b] of [[-EN, GE - 2.7], [GE + 2.7, EN]]) { const n = B.mobil ? 1 : 4, P = Array.from({ length: n + 1 }, (_, i) => W(a + ((b - a) * i) / n, 2.5)); korkuluk(B, P.map(([x, z]) => [x, B.Y(x, z), z]), { h: 1.15, renk: '#3d4742', adim: ince ? 0.55 : 2, bar: [0.12, 1] }); }
  bayrak(B, W(-4.7, 7.2), 9.4, 1.05, 0.9); nokta(B, W(-4.7, 7.2), 0.72);
}

// giriş: 3 m yukarıdaki kapıya çıkan geniş merdiven, kızıl çift direkli, mavi alınlıklı sundurma
function giris(B, { y, q, ince }) {
  const a = GE - 2.1, b = GE + 2.1, zf = y(F0), dip = B.Y(...W(GE, SON)), v0 = -NIS + 0.01;
  for (const t of [-1, 1]) { const u = t < 0 ? a : b, F = t < 0 ? yuz(W(u, v0), W(u, LAND)) : yuz(W(u, LAND), W(u, v0)); parca(B, F, 0, F.L, y(-1), zf, GUL, 0.12); } cokgen(B, [q(a - 0.12, v0, F0), q(b + 0.12, v0, F0), q(b + 0.12, LAND, F0), q(a - 0.12, LAND, F0)], '#ada392', UST, TIP.MERMER); yuruAlan(B, W, [a, v0 - 0.02, b, LAND + 0.01], zf);
  const m = merdiven(B, W, { u0: a, u1: b, v0: LAND, ust: zf, alt: dip, bas: 0.285, h: 0.168, renk: ['#c4b79d', '#b9ac93'], alin: '#978a76' }), son = m.uc + 0.285;
  for (const t of [-1, 1]) { const u = t < 0 ? a : b; prizma(B, W, [[LAND - 0.01, dip - 0.6], [son, dip - 0.6], [son, dip + 0.12], [LAND - 0.01, zf + 0.04]], Math.min(u, u + t * 0.12), Math.max(u, u + t * 0.12), GUL, { ust: '#a69a88' }); const r = u + t * 0.05, P = [[r, 0.05, zf], [r, LAND, zf], [r, son - 0.1, dip + 0.16]].map(([U, V, h]) => { const w = W(U, V); return [w[0], h, w[1]]; }); korkuluk(B, P, { h: 1, renk: KOYU, adim: ince ? 0.24 : 1.7, bar: [0.08, 1] }); }
  // sundurma
  const V = 3.95, h0 = 5.96, E = 2.4, T = 7.32, F = yuz(W(GE - E, V), W(GE + E, V)), s = (u) => u + E, D = (N, renk, o, tip) => cokgen(B, N.map(([u, h]) => F.P(s(u), y(h), o)), renk, F.n, tip), CAT = '#4e2c28';
  D([[-2.15, h0], [2.15, h0], [2.15, h0 + 0.12], [0, 7.06], [-2.15, h0 + 0.12]], MAVI, 0, TIP.PVC); { const n = ince ? 20 : 10; cokgen(B, Array.from({ length: n }, (_, i) => F.P(s(0.02 + 0.17 * Math.cos((i / n) * 6.2832)), y(6.68 + 0.17 * Math.sin((i / n) * 6.2832)), 0.015)), '#e6e5dc', F.n, TIP.PVC); } // amblemin yeri
  for (const t of [-1, 1]) { D([[t * E, 6.02], [0, 7.05], [0, T], [t * E, 6.29]], CAT, 0.05); const u = GE + t * E; cokgen(B, [q(u, 0, 6.29), q(u, V + 0.05, 6.29), q(GE, V + 0.05, T), q(GE, 0, T)], CAT, UST, TIP.SAC); parca(B, t < 0 ? yuz(W(u, 0), W(u, V + 0.05)) : yuz(W(u, V + 0.05), W(u, 0)), 0, V + 0.05, y(h0), y(6.31), CAT, 0);
    for (const [v, L] of [[3.42, [1.92, 1.66]], [0.12, [1.92]]]) for (const d of L) { B.kutu(...W(GE + t * d, v), 0.055, 0.055, zf, y(h0), DIREK, { U: W.U, ust: false }); if (d > 1.8) nokta(B, W(GE + t * d, v), 0.06); } const c = GE + t * 1.92; B.kutu(...W(c, 1.75), 0.04, 1.65, y(h0 - 0.62), y(h0), DIREK, { U: W.U, ust: false, alt: true }); }
  B.kutu(...W(GE, 3.42), 1.92, 0.05, y(h0 - 0.14), y(h0), DIREK, { U: W.U, ust: false, alt: true }); cokgen(B, [q(GE - E, 0, h0), q(GE + E, 0, h0), q(GE + E, V, h0), q(GE - E, V, h0)], '#5d3d35', ALT); B.lamba.push(q(GE, 2, h0 - 0.2)); YUZ.alin = { F, s, y };
}

function avlu(B) {
  const T = { duvar: '#a99d88', ust: '#bcb2a0', dh: 0.7, h: 1.7, demir: '#4a544f', adim: 3, ince: false };
  tel(B, YUNUS_KUZEY, { ...T, dh: 1.25, h: 1.25 }); tel(B, [YUNUS_KUZEY.at(-1), ...DOGU, G(4.4, 0)], T); tel(B, [G(-4.4, 0), ...BATI, YUNUS_KUZEY[0]], T);
  for (const s of [-4.1, 4.1]) { const p = G(s, 0), y = B.Y(...p); B.kutu(...p, 0.27, 0.27, y - 0.5, y + 2.1, '#a99d88', { U: G.U }); B.kutu(...p, 0.35, 0.35, y + 2.1, y + 2.22, '#cfc6b5', { U: G.U, alt: true }); nokta(B, p, 0.3); }
  kanat(B, G(-3.85, -0.3), G(-4.05, -3.8), { h: 1.75, demir: '#3c4a44' }); kanat(B, G(3.85, -0.3), G(4.05, -3.8), { h: 1.75, demir: '#3c4a44' }); rampa(B, G, [-3.4, 3.4, -3.8, -7.5, -11.4]);
  const ya = (P, r, e = 0.03) => B.yama(P, e, r, { adim: B.mobil ? 10 : 6 }); ya([W(-2.6, 8.4), W(2.3, 8.4), W(4.4, 15.6), W(-4.7, 15.6)], '#b7ab9a'); ya([[-121.6, -1257.4], [-115.2, -1258.4], [-114.4, -1252.2], [-120.8, -1251.2]], '#cfc9b8', 0.05); ya([[-138, -1279], [-120.4, -1282], [-114.8, -1262], [-120.6, -1261]], '#b8a397'); ya([W(8, 2.7), W(27, 2.7), W(31, 12), W(8, 16)], '#b8a397');
}
// kapı: üst camı koyu, beyaz kafes süslü üç kanat, ortada açık kanat
function kapiCiz(g, w, h) {
  dolgu(g, '#efece4', 0, 0, w, h); dolgu(g, '#1f2225', 14, 14, w - 28, h - 14); g.strokeStyle = '#3a3d40'; g.lineWidth = 5; g.strokeRect(20, 60, w - 40, h - 60); g.beginPath(); for (const x of [0.36, 0.53, 0.72]) { g.moveTo(w * x, 60); g.lineTo(w * x, h); } g.stroke();
  const kafes = (x, y, a, b) => { dolgu(g, '#4a5153', x, y, a, b); g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.strokeStyle = '#d6d6ce'; g.lineWidth = 3; const n = 24; for (let i = -b; i < a + b; i += n) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + b, y + b); g.moveTo(x + i + b, y); g.lineTo(x + i, y + b); g.stroke(); } for (let i = n / 2; i < a; i += n) for (let j = n / 2; j < b; j += n) { g.beginPath(); g.arc(x + i, y + j, 5, 0, 7); g.stroke(); } g.restore(); g.strokeStyle = '#d6d6ce'; g.strokeRect(x, y, a, b); };
  kafes(w * 0.12, 82, w * 0.21, 150); kafes(w * 0.385, 82, w * 0.12, 150); kafes(w * 0.745, 82, w * 0.21, 150); dolgu(g, '#0d0f11', w * 0.54, 66, w * 0.17, h - 66); dolgu(g, '#2d3134', w * 0.12, 250, w * 0.21, h - 268); dolgu(g, '#2d3134', w * 0.745, 250, w * 0.21, h - 268);
}
const levhalar = () => { const { kapi: K, alin: A } = YUZ; return [
  { F: A.F, s: [A.s(-1.5), A.s(1.5)], y: [A.y(6.02), A.y(6.36)], o: 0.012, px: [720, 82], isiksiz: true, ciz: (g, w, h) => { dolgu(g, MAVI, 0, 0, w, h); yazi(g, 'MERKEZ YUNUS EMRE İLKOKULU', w / 2, h / 2 + 4, 58, '#1b2f45', { en: w - 14 }); } },
  { F: K.N, s: [K.s(-1.93 + GE + 0.15), K.s(1.64 + GE + 0.15)], y: [K.y(F0), K.y(KIR - 0.02)], o: 0.03, px: [512, 388], isiksiz: true, ciz: kapiCiz },
]; };
export const yunusKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_yunus', [['okul', W(0, -8), (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_yunus', W(0, -8), zemin, levhalar(), { mobil, boy: 512 }); };
export const YUNUS_OLCU = { TABAN, YURU: [[G(0, -8), G(0, -12), W(GE, 12), W(GE, 6), W(GE, 0.4)], [G(0, -12), W(12, 14), W(27, 6), W(28, -16), W(14, -24)], [W(GE, 12), W(-14, 13), W(-26.5, 4), W(-26, -20)]] };
