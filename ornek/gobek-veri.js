// Ağrı Caddesi göbeği (Rıfkı Başkaya Caddesi'nin ağzı): yerleşim ve şehir verisi. Yapılar gobek-yapi.js, ada ve sokak donatısı gobek-ada.js, kurulum agri-gobek.js.
// Kaynak: kullanıcının videoları (v03 damdan, v12 ve 2022 sürüş videosu sokaktan) ve uydu (Bing; damlar yükseklik başına 0,27 m güneye kayık, tabanlar ona göre çekildi, ±1,5 m).
//   gobekVeri(sehir): dunyaKur'dan önce, ilceYapiVeri içinde. Haritadaki düz kavşak yerine tek yönlü halka, dört ağız, iki bölme adası; kayıp yapıların tabanı, park sıraları, ağaçlar.
//   gobekBos(x, z): ot, kaya, kendiliğinden ağaç konmaz.
// Koordinat: +x doğu, +z güney (m). Açı: 0 doğu, 90 güney; araçlar halkada azalan açıyla döner (batı → güney → doğu → kuzey).
import { cerceve, dunya, icinde, yerAc, uz, cift } from './tutak-ortak.js';
import { doguMi, yuvarla } from './okul-ortak.js';
import { YOL_TUR } from './yol-malzeme.js';

export const C = [-4120.5, -3112.5], R = { yatak: 5.35, ada: 6.5, hat: 10.8, en: 8.6 };
const DIS = R.hat + R.en / 2, r2 = (v) => Math.round(v * 100) / 100, q2 = ([x, z]) => [r2(x), r2(z)];
export const kutup = (aci, r = R.hat) => q2([C[0] + r * Math.cos((aci * Math.PI) / 180), C[1] + r * Math.sin((aci * Math.PI) / 180)]);
export const yayla = (a0, a1, r, n) => Array.from({ length: n + 1 }, (_, i) => kutup(a0 + ((a1 - a0) * i) / n, r));
export const ofset = (P, d) => P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = uz(a, b) || 1; return [q[0] - ((b[1] - a[1]) / l) * d, q[1] + ((b[0] - a[0]) / l) * d]; }); // + yolun sağı

// ================= yollar =================
export const AGIZ = { batiGir: 194.5, batiCik: 250, gdCik: 107, gdGir: 51, dogu: -37 };
const YB = [-4180, -3118.9], YG = [-4090.6, -3080.9]; // batıda ve güneydoğuda kolların ayrıldığı yer
const HALKA = [250, 236, 222, 208, 194.5, 180, 165, 150, 136, 121, 107, 93, 79, 65, 51, 36, 22, 8, -7, -22, -37, -51, -65, -80, -95, -110].map((a) => kutup(a));
export const KOL = {
  batiGir: [YB, [-4172, -3116.4], [-4162, -3115.5], [-4150, -3115.3], [-4138, -3115.2], kutup(AGIZ.batiGir)],
  batiCik: [kutup(AGIZ.batiCik), [-4130, -3123.1], [-4138, -3123.4], [-4150, -3123.3], [-4162, -3122.6], [-4172, -3121], YB],
  gdGir: [YG, [-4094.6, -3086.6], [-4100, -3091.6], [-4106.3, -3096.4], [-4110.6, -3100.2], kutup(AGIZ.gdGir)],
  gdCik: [kutup(AGIZ.gdCik), [-4117.6, -3097.6], [-4111.6, -3092.6], [-4104.4, -3087.7], [-4097.8, -3083.5], YG],
};
const DOGU = [kutup(AGIZ.dogu), [-4103.4, -3121], [-4088, -3122], [-4070, -3123.2]];
const GEN = 13; // Rıfkı Başkaya Cd.: iki yanı park, ortası üç sıra araç; ekseni haritadakinden 0,6 m'ye kadar kuzeydoğuda (uydudaki park sıralarından)
const RKOSE = [-4062.5, -3057.59], RBAS = [-4033.3, -3035.6]; // haritadaki köşe (turizm danışmanın sokağı da buraya bağlı) ve düzeltmenin başladığı nokta
export const RIFKI = [YG, [-4086.2, -3077.2], [-4080.8, -3072.9], [-4074.5, -3067.8], [-4068.3, -3062.9], [-4062.17, -3058.03], [-4056.12, -3053.41], [-4050.33, -3048.96], [-4044.6, -3044.58], [-4039, -3040.16], RBAS, [-4027.4, -3031.2], [-4021.5, -3026.7], [-4015.4, -3022.2], [-4009.3, -3017.6]]; // YG'den güneydoğuya
// bölme adaları: batıda dar uzun orta refüj, güneydoğuda sarı siyah boyalı bordürlü dar ada (uçları yuvarlak çizilir)
export const MEDYAN = { P: [[-4166, -3119.05], [-4139.5, -3119.25]], w0: 0.28, w1: 1.05 }, BOLME = { P: [[-4097.4, -3087.3], [-4110.4, -3096.9]], w0: 0.3, w1: 0.95 };
export const adaCokgen = ({ P: [a, b], w0, w1 }, pay = 0) => { const L = uz(a, b), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], o = []; // a ucu dar, b ucu yarım daire
  for (const [q, w, t0, k, s] of [[b, w1 + pay, -Math.PI / 2, 6, 1], [a, w0 + pay, Math.PI / 2, 4, 1]]) for (let i = 0; i <= k; i++) { const t = t0 + (Math.PI * i * s) / k; o.push([q[0] + w * (d[0] * Math.cos(t) + n[0] * Math.sin(t)), q[1] + w * (d[1] * Math.cos(t) + n[1] * Math.sin(t))]); } return o; };

// ================= çerçeve ve bordür hatları =================
export const RB = cerceve(YG, 40.2); // Rıfkı Başkaya Cd.: u güneydoğuya, +v güneybatı yanı, −v dükkânların yanı
// döşemeler: on = yol kenarındaki bordür, arka = yapı, çit ya da toprağa inen etek (ikisi de batıdan doğuya)
export const YAN = {
  guney: { on: [[-4200, -3110.85], [-4181, -3112.1], [-4172, -3113.4], [-4162, -3112.5], [-4150, -3112.3], [-4143, -3111.8], [-4139, -3110.7], ...yayla(170, 118, DIS + 2, 7), [-4120.3, -3094.7], [-4112.9, -3089.7], [-4106.6, -3084.6], ...ofset(RIFKI, GEN / 2).slice(0, 5)],
    arka: [[-4200, -3106.2], [-4181, -3106.6], [-4163, -3107], [-4147.5, -3106.8], [-4143.2, -3100.6], [-4137.6, -3095.6], [-4129.5, -3091.5], [-4121, -3086.2], RB(-16.5, 13.1), RB(-9.5, 12.9), ...[-1, 7, 14, 21, 27.7].map((u) => RB(u, 12.8))] },
  kuzey: { on: [[-4200, -3125.2], [-4192, -3126.05], [-4180, -3127.15], [-4170, -3127.6], [-4150, -3128.05], [-4130, -3128.2], [-4112, -3128.35], [-4100, -3128.45], [-4088, -3128.6], [-4070, -3129.7]], arka: [[-4200, -3131.2], [-4120, -3131.45], [-4070, -3131.6]] },
  dogu: { on: [RB(6.6, -6.75), ...ofset(RIFKI, -GEN / 2).slice(2, 9)], arka: [[-4079.4, -3083.7], [-4068.2, -3075.2], [-4067.3, -3074.4], [-4060, -3068.9], [-4052, -3062.9], [-4041.9, -3055.3], [-4038.6, -3052.8]] },
};
// istasyonun önü: halkanın, iki caddenin ve dar yapının arasındaki beton (köşeler dışarıdan)
export const SAHA = [...yayla(-12, 40, DIS, 5), ...ofset(KOL.gdGir.slice(1, 5), 2.7).reverse(), RB(6.6, -6.75), [-4079.42, -3083.72], [-4079.7, -3099.6], [-4080.6, -3115.9], [-4088, -3115.5], [-4103.4, -3114.5]];
export const ISTASYON = cerceve([-4089.2, -3099.8], (-0.25 * 180) / Math.PI); // hayat.js akaryakıt istasyonunun çerçevesi (rotation.y = 0,25)
export const ISTASYON_YUK = 0.33; // istasyon arazinin bu kadar üstüne kaldırılır (hayat.js): beton önü yolla ve kaldırımla aynı düzlükte, ortası çukur kalmaz

// ================= yapı tabanları (köşeler önden başlar, dışarıdan bakınca soldan sağa) =================
export const TABAN = {
  serit: [[-4079.5, -3083.4], [-4068.35, -3074.9], [-4068.35, -3099.6], [-4079.5, -3099.6]],
  sira: [[-4067.6, -3074.1], [-4041.9, -3054.8], [-4041.9, -3060.3], [-4044.7, -3060.3], [-4051.8, -3080.2], [-4067.6, -3079.9]],
  dukkan: [[-4118.6, -3132.2], [-4102.5, -3132.5], [-4102.8, -3147.4], [-4118.8, -3147]],
  yesil: [[-4099.3, -3131], [-4091.7, -3130.8], [-4091.7, -3146], [-4099.3, -3146]],
  cam: [[-4091.5, -3130.6], [-4087.3, -3130.4], [-4087.3, -3144], [-4091.5, -3144]],
  harabe: [[-4127, -3131.6], [-4121.5, -3131.6], [-4121.5, -3151], [-4127, -3151]],
  jetB: [[-4204.8, -3160.6], [-4150.5, -3161.2], [-4150.5, -3173.6], [-4205.3, -3171]],
  jetD: [[-4150.5, -3160.2], [-4124, -3160.8], [-4124.3, -3174.5], [-4150.5, -3173.6]],
  jetE: [[-4198, -3153.2], [-4124.2, -3153.8], [-4124, -3160.7], [-4198, -3160.4]],
};
export const TU = cerceve([-4064.2, -3032.3], -50.2), TUR = [-7, -3.85, 7, 3.85]; // turizm danışma: u kuzeydoğuya (cephede soldan sağa), v güneydoğuya
export const GUNEY = {
  modern: [[-4096.6, -3049.9], [-4132.6, -3077], [-4137.6, -3070.4], [-4133.6, -3067.3], [-4143.1, -3054.6], [-4111.2, -3030.6]],
  durak: [[-4137.1, -3095.9], [-4142.4, -3100], [-4147.4, -3093.3], [-4142, -3089.3]],
  turizm: dunya(TU, TUR), bufe: dunya(RB, [3.4, 13.3, 6.6, 15.7]),
};
export const BAHCE = [[-4063.2, -3045], [-4047.6, -3035.6], [-4057.4, -3022], [-4061, -3018.6], [-4074.2, -3029.8]]; // danışmanın duvarla çevrili bahçesi
const ARSA = [[-4207, -3112.6], [-4150, -3113], [-4150, -3094.5], [-4207, -3094.5]]; // çizilmiş dört blok gerçekte yok: boş arsa, minibüslerin bekleme yeri

// öbür yapıların görünüşü (v03, v12, 2022 sürüş videosu)
const EK = {
  'g-kuzey-bati-0': { kat: 5, cephe: '#c3ad85', zemin: '#8d7c63', sagir: [3], sagirRenk: '#cdb78f', dukkan: true, onYuz: [0], caddeTabela: 1, levha: -1, balkon: true, bAralik: 2, korkuluk: '#d9cdb4', silme: false, yarim: false, filiz: false, catiRenk: '#6d2a30' },
  'g-kuzey-bati-2': { kat: 6, katYuk: 3.05, cephe: '#a48a80', zemin: '#8a7168', cerceve: '#efece6', cati: 'kirma', catiRenk: '#5b2731', balkon: true, bAralik: 3, bDer: 1.2, korkuluk: '#b79c91', silme: true, silmeRenk: '#8f766d', yarim: false, filiz: false, dukkan: false, levha: -1 },
  'g-kuzey-bati-3': { kat: 6, katYuk: 3.05, cephe: '#a48a80', zemin: '#8a7168', cerceve: '#efece6', cati: 'kirma', catiRenk: '#5b2731', balkon: true, bAralik: 3, bDer: 1.2, korkuluk: '#b79c91', silme: true, silmeRenk: '#8f766d', yarim: false, filiz: false, dukkan: false, levha: -1 },
  'g-bati-1-3': { kat: 2, cephe: '#cfd0ce', zemin: '#c4c4c0', cerceve: '#55595d', sagir: [1], sagirRenk: '#d3d4d2', cati: 'kirma', catiRenk: '#6b3331', egim: 9, balkon: false, silme: false, yarim: false, filiz: false, pEn: 1.1, pBoy: 0.9, pAralik: 5.5, levha: -1, dukkan: false },
  // yürüme çarşısının batı yarısı (v02, v10): kuzey sıra (avm-adasi), güney sıra (carsi-guney)
  'g-avm-adasi-21': { kat: 4, cephe: '#24344f', zemin: '#1b2740', cerceve: '#111a2c', sagir: [1, 3], sagirRenk: '#b3bbc8', dukkan: true, balkon: false, silme: true, silmeRenk: '#1a2740', pEn: 1.9, pBoy: 1.7, pAralik: 2.3, yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8e2734', egim: 3 },
  'g-avm-adasi-20': { kat: 1, cephe: '#a9a69c', dukkan: true, balkon: false, yarim: false, filiz: false, cati: 'kirma', catiRenk: '#7d9fb2', egim: 6 },
  'g-avm-adasi-19': { kat: 2, cephe: '#b7a68c', zemin: '#8d8172', dukkan: true, balkon: false, yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8f5a45', egim: 12 },
  'g-avm-adasi-18': { kat: 7, cephe: '#a32a33', zemin: '#7e2028', cerceve: '#24282d', sagir: [1], sagirRenk: '#e4e6ea', dukkan: true, balkon: false, pEn: 2.1, pBoy: 1.8, pAralik: 2.6, yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8e2734', egim: 12 },
  'g-avm-adasi-17': { kat: 3, cephe: '#d9d5cb', zemin: '#b9b2a4', dukkan: true, balkon: true, bAralik: 3, korkuluk: '#b7bcc0', yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8e2734' },
  'g-avm-adasi-16': { kat: 2, cephe: '#e6e5e0', zemin: '#d8d2c4', cerceve: '#f4f4f1', dukkan: true, balkon: false, yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8c8f90', egim: 8 },
  'g-avm-adasi-15': { kat: 7, dYuk: 5.9, cephe: '#94483f', zemin: '#e6d6b4', cerceve: '#efe7d6', sagir: [1], sagirRenk: '#e0d3b8', dukkan: true, balkon: true, bAralik: 2, bDer: 1.1, korkuluk: '#a4564a', silme: true, silmeRenk: '#e9dfc9', yarim: false, filiz: false },
  'g-avm-adasi-14': { kat: 6, cephe: '#cf9c6c', zemin: '#b8a68a', cerceve: '#efe6d6', sagir: [1], sagirRenk: '#d8b98e', dukkan: true, balkon: true, bAralik: 2, korkuluk: '#a9584b', silme: true, silmeRenk: '#9c4d42', yarim: false, filiz: false },
  'g-avm-adasi-13': { kat: 7, cephe: '#bcd3e2', zemin: '#a9b4ba', cerceve: '#f3f5f6', sagir: [1], sagirRenk: '#c6dae6', dukkan: true, balkon: true, bAralik: 2, korkuluk: '#e6ecef', silme: false, yarim: false, filiz: false },
  'g-carsi-guney-21': { kat: 1, cephe: '#8e918f', zemin: '#7c7f7e', sagir: [1], sagirRenk: '#9a9c98', dukkan: true, balkon: false, yarim: false, filiz: false, cati: 'kirma', catiRenk: '#64473f', egim: 8 },
  'g-carsi-guney-20': { kat: 3, cephe: '#c6cbc6', zemin: '#a7aaa5', sagir: [1], sagirRenk: '#a3cfb8', dukkan: true, balkon: true, bAralik: 2, korkuluk: '#d9dedb', yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8e2734' },
  'g-carsi-guney-19': { kat: 3, cephe: '#b4b7b2', zemin: '#94968f', dukkan: true, balkon: true, bAralik: 2, korkuluk: '#9ea4a2', yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8e2734' },
  'g-carsi-guney-17': { kat: 7, cephe: '#c9bfae', zemin: '#a39a8b', cerceve: '#6f6a62', sagir: [1, 2, 3], sagirRenk: '#b4633f', dukkan: true, balkon: false, yarim: false, filiz: true, cati: 'duz', catiRenk: '#a9a59b' },
  'g-carsi-guney-16': { kat: 3, cephe: '#8fa0aa', zemin: '#76848c', dukkan: true, balkon: true, bAralik: 2, korkuluk: '#c9d2d6', yarim: false, filiz: false },
  'g-carsi-guney-12': { kat: 3, cephe: '#cfcabd', zemin: '#a8a49a', dukkan: true, yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8e2734' },
  'g-carsi-guney-8': { kat: 5, katYuk: 3.3, dYuk: 5, cephe: '#e6e8e6', zemin: '#2a3f4a', cerceve: '#22323c', dukkan: true, balkon: true, bAralik: 2, bDer: 1, korkuluk: '#eef0ee', silme: true, silmeRenk: '#21343f', pEn: 2.2, pBoy: 1.7, pAralik: 2.9, yarim: false, filiz: false, cati: 'duz', catiRenk: '#a8a69e' },
  'g-carsi-guney-0': { kat: 4, cephe: '#dcd6ca', zemin: '#b7a98f', dukkan: true, balkon: true, bAralik: 3, korkuluk: '#c7b79b', yarim: false, filiz: false, cati: 'kirma', catiRenk: '#8e2734' },
  'g-ahmedi-hani-431': { kat: 2, cephe: '#cfc3a4', tabelaRenk: '#1c1d1f', dYuk: 3.6 }, 'g-ahmedi-hani-432': { kat: 3, cephe: '#c9cfd0', korkuluk: '#8fb5c0' },
};

// ================= şehir verisi =================
const bolgede = (x, z) => x > -4206 && x < -4030 && z > -3178 && z < -3014;
export const HARITA_ALAN = [[-4206, -3178], [-4086, -3178], [-4086, -3131], [-4066, -3131], [-4066, -3101], [-4036, -3056], [-4030, -3036], [-4054, -3014], [-4076, -3014], [-4112, -3028], [-4150, -3060], [-4206, -3094]];
export const gobekBos = (x, z) => bolgede(x, z) && icinde(x, z, HARITA_ALAN);
const dosemede = Object.values(YAN).map(({ on, arka }) => [...on, ...[...arka].reverse()]);
const ADALAR = [adaCokgen(MEDYAN, 0.12), adaCokgen(BOLME, 0.12)];
let PARK = []; // Rıfkı Başkaya'nın dolu park sıraları: kendiliğinden park aranmasın diye bordürün hemen dışındaki ince şerit
const parkSerit = (x, z) => { for (let i = 1; i < PARK.length; i++) { const [a, b] = [PARK[i - 1], PARK[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = ((x - a[0]) * dx + (z - a[1]) * dz) / l; if (t < 0 || t > l) continue; const d = Math.abs((x - a[0]) * -dz + (z - a[1]) * dx) / l - GEN / 2; if (d > 0.3 && d < 0.48) return true; } return false; };
// kendi çizdiğimiz döşeme, ada ve istasyon önü: sokak.js oraya kaldırım, direk, konteyner koymaz
export const gobekDolu = (x, z) => { if (!bolgede(x, z)) return false; return Math.hypot(x - C[0], z - C[1]) < R.ada + 0.1 || ADALAR.some((P) => icinde(x, z, P)) || dosemede.some((P) => icinde(x, z, P)) || icinde(x, z, SAHA) || parkSerit(x, z); };
const yolBoyu = (P) => P.slice(1).reduce((t, q, i) => t + uz(P[i], q), 0);

export function gobekVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.gobek) return 0;
  const bas = (y, q) => y.p?.length > 8 && !y.ty && cift(y.p).findIndex((p) => uz(p, q) < 0.6), Y = sehir.yollar;
  const agri = Y.find((y) => y.ad === 'Ağrı Cd.' && bas(y, [-4070, -3123.2]) > 0), rif = Y.find((y) => y.ad === 'Rıfkı Başkaya Cd.' && bas(y, [-4062.5, -3057.59]) > 0);
  if (!agri || !rif) { console.warn('göbek: caddeler bulunamadı'); return 0; }
  const yol = (ad, g, P, ek = {}) => ({ s: 'ana', g, k: 0, ad, p: yuvarla(P), yt: YOL_TUR.cadde, ton: 'r'.repeat(Math.max(1, Math.ceil(yolBoyu(P) / 25))), ...ek });
  { // Ağrı Cd.: batı parçası, iki tek yönlü ağız, halka, doğu parçası; gerisi olduğu gibi
    const P = cift(agri.p), i = bas(agri, [-4070, -3123.2]), s = yolBoyu(P.slice(0, i + 1)); agri.p = P.slice(i).flat(); if (agri.ton) agri.ton = agri.ton.slice(Math.floor(s / 25)).replace(/[a-k]/g, 'p'); // koyu harfler damların gölgesinden okunmuş
    Y.push(yol('Ağrı Cd.', 11, [[-4289.3, -3115.2], [-4255, -3115.8], [-4225, -3116.3]], { ton: 'qp' + 'q' }), yol('Ağrı Cd.', 12.4, [[-4225, -3116.3], [-4212, -3116.9]]), yol('Ağrı Cd.', 13.5, [[-4212, -3116.9], [-4196, -3117.9], YB]), yol('Ağrı Cd.', 13, DOGU));
    const tek = { ty: 1 }; Y.push(yol('Ağrı Cd.', R.en, HALKA, tek), yol('Ağrı Cd.', 5.9, KOL.batiGir, tek), yol('Ağrı Cd.', 5.9, KOL.batiCik, tek), yol('Rıfkı Başkaya Cd.', 5.4, KOL.gdGir, tek), yol('Rıfkı Başkaya Cd.', 5.4, KOL.gdCik, tek));
  }
  { // Rıfkı Başkaya Cd.: göbeğe yakın parçasının ekseni; köşeye bağlı sokak da birlikte gider
    const P = [...cift(rif.p).slice(0, bas(rif, RBAS) + 1), ...RIFKI.slice(0, 10).reverse()], yeni = RIFKI[5]; rif.p = yuvarla(P); if (rif.ton) rif.ton = (rif.ton.slice(0, 15) + 'ttsss').slice(0, Math.ceil(yolBoyu(P) / 25));
    for (const y of Y) for (let i = 0; y.p && i < y.p.length; i += 2) if (Math.abs(y.p[i] - RKOSE[0]) < 0.3 && Math.abs(y.p[i + 1] - RKOSE[1]) < 0.3) [y.p[i], y.p[i + 1]] = yeni;
  }
  const D = (g, P) => (sehir.yolDolgu ??= []).push({ s: 'ana', g, p: yuvarla(P), ty: 1, dolgu: 1, yt: YOL_TUR.cadde, ton: 'r'.repeat(Math.max(1, Math.ceil(yolBoyu(P) / 25))) });
  D(5, [[-4196, -3122.9], [-4192, -3123.55], [-4180, -3124.65], [-4170, -3125.1], [-4150, -3125.55], [-4130, -3125.7], [-4112, -3125.85], [-4098, -3125.95], [-4087, -3126.1]]); // kuzey bordüründeki park şeridi
  D(3.4, yayla(188, 112, DIS + 0.3, 9)); // taksilerin beklediği cep
  D(3.2, [[-4097.4, -3087.3], [-4110, -3096.6], [-4114.6, -3100.3]]); D(3.2, [[-4170, -3119], [-4139.4, -3119.2], [-4131.5, -3118.8]]); // adaların altı ve halkaya bakan ucu
  D(3, [[-4187, -3113.2], [-4180.5, -3113.75], [-4171.5, -3114.95], [-4162, -3114.1]]); D(3.2, ofset([[-4130.6, -3098.4], ...YAN.guney.on.slice(14, 18)], -1.35)); D(3, [[-4094.6, -3088.2], [-4093.3, -3087.35], [-4082.1, -3080.9]]); D(2.6, [[-4147, -3113.3], [-4139.4, -3112.4], [-4136, -3110.1]]); // kolların ayrıldığı köşeler
  D(4.2, [[-4107.6, -3086.8], [-4102.6, -3083], RB(-3, 5.1), RB(4, 5.1)]); // güneybatı bordüründeki park şeridinin başı

  const silinen = yerAc(sehir, 'gobek', { ...TABAN, ...GUNEY }, { temiz: [ARSA] });
  for (const b of sehir.binalar) if (EK[b.id]) Object.assign((b.ek ??= {}), EK[b.id]);

  // park eden arabalar: caddenin iki yanı tampon tampona (v03), arsada ve kuzeydeki avluda minibüsler, turizm danışmanın iki yanı
  const A = (sehir.otoparkArac ??= []), rast = (i, t) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };
  const sira = (P, d, s0, s1, ara) => { let s = 0, n = 0, sonraki = s0; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = uz(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (; sonraki <= Math.min(s + l, s1); n++) { const q = sonraki - s; if (sonraki >= s) A.push([r2(a[0] + t[0] * q - t[1] * d), r2(a[1] + t[1] * q + t[0] * d), r2(Math.atan2(t[0], t[1]))]); sonraki += ara + rast(n, d) * 1.1; } s += l; } };
  // sokak.js yolun 0,8 m'den çok içine düşen aracı koymaz: sıralar yolun kenarından 0,77 m içeride. Göbeğe giren kolların iki yanı da dolu (v03)
  const RH = cift(rif.p).reverse(); sira(RH, -5.75, 11, 108, 5.3); sira(RH, 5.75, 8, 37, 5.3); sira(RH, 5.75, 49, 128, 5.4); PARK = RIFKI;
  sira([[-4065.8, -3050.6], [-4069.4, -3043.8], [-4073.8, -3037.6], [-4078.4, -3031.5], [-4083, -3025.5], [-4087.6, -3019.5]], 3.6, 3, 34, 5.6); // 259'un beyaz yapıya bakan yanı
  sira([[-4196, -3124.65], [-4192, -3125.3], [-4180, -3126.4], [-4166, -3126.95]], 0, 2, 26, 5.6); sira([[-4143, -3127.35], [-4112, -3127.6], [-4074, -3127.95]], 0, 0, 68, 5.7); sira([[-4212, -3110.95], [-4200, -3111.55], [-4184, -3112.65]], 0, 0, 27, 5.6);
  { const B = [[-4289.3, -3115.2], [-4255, -3115.8], [-4225, -3116.3]]; sira(B, 4.73, 16, 62, 5.5); sira(B, -4.73, 14, 62, 5.6); }
  for (const [x, z, yon] of [[-4186, -3101, 0.1], [-4182.6, -3101.3, 0.1], [-4179.2, -3101, 0.05], [-4172, -3100.4, 0], [-4168.4, -3100.7, 0.08], [-4164.8, -3100.2, 0], [-4190, -3089, 1.5], [-4181, -3088, 1.45], [-4172, -3088.4, 1.6], [-4160, -3091, 0.6], // arsa
    [-4152.4, -3146.5, 1.55], [-4152.8, -3143.2, 1.5], [-4152.4, -3139.8, 1.55], [-4138.4, -3150.2, 0.15], [-4134.8, -3150.4, 0.1], [-4131.2, -3150.2, 0.12], [-4139, -3136.4, 1.3], [-4132, -3136, 1.7], [-4160.5, -3147.8, 1.55], [-4160.2, -3144.4, 1.5], [-4160.6, -3141, 1.6], // kuzey avlu
    ...[0, 1, 2, 3, 4].map((i) => [-4040.6 - i * 1.6, -3026.6 + i * 1.92, 0.93]), ...[0, 1, 2, 3].map((i) => [-4034.6 - i * 1.62, -3020.4 + i * 1.94, 0.93])]) A.push([r2(x), r2(z), yon]); // danışmanın güneydoğusundaki otopark: yan yana
  const agac = (...L) => (sehir.mahalleAgac ??= []).push(...L), RBA = (u, v, t, boy) => [...q2(RB(u, v)), t, boy];
  agac([-4134.6, -3097, 0, 16.5], [-4157.4, -3104.9, 1, 7.6], [-4149.6, -3084, 1, 5.6], [-4152.6, -3098, 1, 4.6], [-4118.6, -3091.6, 1, 7.2], [-4113.4, -3084.6, 1, 6.4], [-4144.6, -3104.6, 1, 4.2]); // kavak, söğüt ve kaldırımdakiler
  agac([-4055.7, -3031.9, 1, 3.5], [-4059, -3027.3, 1, 3.3], [-4052.4, -3035.4, 1, 3.1], [-4062.6, -3024.6, 1, 2.9]); // danışmanın bahçesindeki yuvarlak ağaçlar
  for (const [u, b] of [[-5.5, 4.6], [1, 5.2], [7.2, 4.4], [19.4, 5.4], [25.2, 4.2]]) agac(RBA(u, 7.7, 2, b)); // güneybatı kaldırımının fidanları (bir çukuru boş)
  for (const [u, b] of [[11.5, 4.4], [18.2, 5], [25, 4.6], [31.6, 5.3], [38.4, 4.8], [45, 5.2]]) agac(RBA(u, -7.85 - (u > 30 ? (u - 30) * 0.05 : 0), 2, b)); // dükkânların önü
  (sehir.agacOlculu ??= []).push(yuvarla(HARITA_ALAN), yuvarla([[-4206, -3131], [-4066, -3131], [-4030, -3060], [-4028, -3022], [-4064, -3040], [-4100, -3074], [-4140, -3108], [-4206, -3106]]));
  (sehir.sehirZemin ??= []).push({ p: yuvarla([[-4206, -3107], [-4147, -3107], [-4138, -3094], [-4152, -3080], [-4166, -3070], [-4206, -3084]]), t: 'otopark' }, { p: yuvarla([[-4163, -3153], [-4127, -3153], [-4127, -3131], [-4163, -3131]]), t: 'otopark' }, { p: yuvarla([[-4137, -3095], [-4121, -3086], [-4096, -3066], [-4082, -3053], [-4096, -3050], [-4133, -3077], [-4146, -3090]]), t: 'otopark' },
    { p: yuvarla([[-4047.5, -3035.5], [-4029, -3021], [-4041, -3005], [-4060, -3019]]), t: 'otopark' }, { p: yuvarla(BAHCE), t: 'bahce' });
  // aydınlatma: tek kollu direkler [x, z, dönüş (kolun baktığı yön), boy]
  (sehir.yolDirek ??= []).push([-4186, -3127.4, 0, 1.45], [-4160, -3128.5, 0, 1.45], [-4132.5, -3128.9, 0, 1.45], [-4100.5, -3129.2, 0, 1.45], [-4172.5, -3112.2, Math.PI, 1.45], [-4146.6, -3110.8, Math.PI - 0.2, 1.45], [...q2(RB(-13, 9)), 2.54, 1.45], [...q2(RB(13.4, 7.9)), -0.6 + Math.PI, 1.45], [...q2(RB(28.4, -8)), -0.62, 1.45]);
  // adanın ortasındaki yapraklı çalılar: toprağın kotunda dururlar (refujKot)
  for (const [r, a, b] of [[0.75, 200, 1.75], [1.75, 25, 1.5], [1.8, 95, 1.65], [1.8, 165, 1.4], [1.85, 235, 1.55], [1.8, 305, 1.6], ...[10, 58, 104, 148, 196, 246, 290, 332].map((v, i) => [3.05 + (i % 3) * 0.1, v, [1.15, 1.3, 1.05, 1.25][i % 4]])]) agac([...kutup(a, r), 1, b, true]);
  const eskiKot = sehir.refujKot; sehir.refujKot = (x, z, zemin) => (Math.hypot(x - C[0], z - C[1]) < R.yatak ? zemin.y(...C) + 1.2 : eskiKot?.(x, z, zemin));
  const eski = sehir.darRefujBos; sehir.darRefujBos = (x, z) => gobekDolu(x, z) || !!eski?.(x, z);
  sehir.gobek = 1; return silinen;
}
