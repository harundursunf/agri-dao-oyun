// Fatımatü Zehra Kız Anadolu İmam Hatip Lisesi (Doğubayazıt, Ahmedihani Mah.): kuzey-güney uzanan, uç uca iki dört katlı blok (kuzeydeki batıya çıkık); açık gri kaplama, beyaz saçak, iki küçük kırmızı çatılı giriş (kodla çizim).
//   FATIMATU_YER | fatimatuVeri(sehir): dunyaKur'dan önce | fatimatuBos(x, z) | fatimatuKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: batı avlusundan çekilmiş fotoğraf (iletisim/kurumlar/foto-dogubayazit/fatimatu.jpg). Yer ve taban uydudan (Bing, Esri, ±1,5 m) ve oyundaki bina tabanından.
// TAHMİN: doğu (arka), kuzey ve güney yüzler (ön cephenin pencere düzeni), kat boyu 3,3 m, çatının biçimi, sundurma ve merdiven ölçüleri, oturma setinin ve potanın yeri, çevre duvarı ile araba kapısı.
//   Tabeladaki yazı fotoğrafta okunmuyor: Bakanlıktaki ad. Fotoğraftaki park etmiş araba çizilmedi.
import { bolumKur, cerceve, dunya, yuz, yuzler, kirma, camKapi, parca, cokgen, izgara, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { duvarKaydet } from './tutak-cephe.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-4329.3, -3842], W = cerceve(O, 95), G = cerceve([-4364, -3869], 90), UST = [0, 1, 0]; // W: ön (batı) yüz, u güneye, v batıya (avluya); G: araba kapısı, +v sokağa
const GRI = '#c4bfb5', ARKAGRI = '#bbb6ac', SACAK = '#e4e3de', ETEK = '#8f7d6c', KIRMIZI = '#9c4a3f', ALIN = '#6e3a34', DAM = '#98958f', CERCEVE = '#e8eae9', TAS = '#a19c95';
const SUB = 0.5, KH = 3.3, H = SUB + 4 * KH + 0.5;
// taban (u, v) ve bir sonraki köşeye kadar olan yüzün türü
const PL = [[-23.2, 3.2, 'on'], [0, 3.2, 'yan'], [0, 0, 'on'], [27.7, 0, 'uc'], [27.7, -16, 'arka'], [0, -16, 'kisa'], [0, -15, 'arka'], [-23.2, -15, 'uc']];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), terasSet: [[-4361, -3854], [-4347, -3854], [-4347, -3845], [-4361, -3845]] };
const YOL = [[-4402, -3872], [-4380, -3870.5], [-4357, -3869]];
export const FATIMATU_YER = [{ x: -4322, z: -3840, r: 32 }, { x: -4351, z: -3858, r: 20 }];
export const fatimatuBos = (x, z) => (x > -4364 && x < -4311 && z > -3876 && z < -3808) || (x > -4380 && x <= -4364 && z > -3874 && z < -3865);
export function fatimatuVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguFatimatu) return 0; const n = yerAc(sehir, 'fatimatu', TABAN); duvarAyikla(sehir, fatimatuBos); duvarKes(sehir, fatimatuBos, 0.8);
  const Z = (t, ...P) => ({ p: yuvarla(P), t });
  (sehir.sehirZemin ??= []).push(Z('bahce', [-4368, -3877], [-4310, -3877], [-4310, -3806], [-4368, -3806]),
    Z('otopark', [-4364, -3874], [-4336, -3874], [-4331, -3865], [-4329, -3842], [-4332, -3813], [-4364, -3813]));
  sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter(([x, z]) => !(x > -4383 && x < -4350 && z > -3875 && z < -3863));
  // avlunun batı ve güney kenarındaki ağaçlar (fotoğrafın ön planı)
  sehir.mahalleAgac.push([-4362.5, -3857, 1, 5.5], [-4361, -3826, 2, 6], [-4362, -3815, 1, 6], [-4350, -3809.5, 1, 5]);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 3 }); sehir.doguFatimatu = true; return n;
}

let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);

function yapi(B) {
  const zt = B.Y(...W(2, 7)), y = (h) => zt + h, ince = !B.mobil, Y = yuzler(TABAN.ana);
  const q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, kutu = (u0, v0, u1, v1, h0, h1, renk, ek = {}) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(h0), y(h1), renk, { U: W.U, ...ek });
  Y.forEach((F, i) => {
    const t = PL[i][2], renk = t === 'on' ? GRI : t === 'yan' ? '#ccc7bd' : ARKAGRI;
    B.engel.push([...F.a, ...F.b, 0.15]);
    duvarKaydet(B, F, y(SUB), y(H), renk);
    if (t !== 'yan' && t !== 'kisa') { const n = Math.floor(F.L / 2.5); izgara(B, F, { kat: 4, kh: KH, n, P: 2.5, pay: (F.L - n * 2.5) / 2, w: 1.3, h: 1.6, alt: 1, stil: 1, cerceve: CERCEVE, sove: CERCEVE, atla: (s, k) => k === 0 && t === 'on' && ((i === 0 && (s === 3 || s === 4)) || (i === 2 && s === 1)) }); }
    parca(B, F, -0.04, F.L + 0.04, y(-0.9), y(SUB), ETEK, 0.045);
    parca(B, F, 0, F.L, y(SUB), y(SUB + 0.6), ETEK, 0.02);
    // kat derzleri ve beyaz saçak altı bandı
    if (ince) for (let k = 1; k < 4; k++) parca(B, F, 0, F.L, y(SUB + k * KH), y(SUB + k * KH + 0.06), '#aeada9', 0.015);
    parca(B, F, -0.1, F.L + 0.1, y(H - 0.45), y(H), SACAK, 0.09);
  });
  kirma(B, W, [-23.2, -15, 0, 3.2], y(H), 0.55, 1.1, DAM, SACAK, SACAK);
  kirma(B, W, [0, -16, 27.7, 0], y(H - 0.02), 0.55, 1.1, DAM, SACAK, SACAK);
  // kuzey bloğun güney ucundaki yüksek parça (merdiven kovası)
  kutu(-5, -4, -0.05, 3.15, H, H + 1.5, '#ccc7bd'); kutu(-5.2, -4.2, 0.15, 3.35, H + 1.5, H + 1.75, SACAK, { alt: true });

  // iki giriş: sahanlık, basamak, direkler, kırmızı sundurma, camlı kapı
  for (const [fi, u, en, d, yuk] of [[0, -12.2, 5, 2.4, 0.9], [2, 3.8, 3.6, 1.9, 1.1]]) {
    const F = Y[fi], [bu, bv] = PL[fi], s = u - bu, v = bv;
    camKapi(B, F, s - 1.1, s + 1.1, y(SUB), y(SUB + 2.45), { cerceve: '#6b4a40', kanat: 1.05, o: 0.06 });
    cokgen(B, [q(u - en / 2, v, SUB), q(u + en / 2, v, SUB), q(u + en / 2, v + d, SUB), q(u - en / 2, v + d, SUB)], TAS, UST, TIP.PVC); yuruAlan(B, W, [u - en / 2, v - 0.02, u + en / 2, v + d + 0.02], y(SUB));
    merdiven(B, W, { u0: u - en / 2, u1: u + en / 2, v0: v + d, ust: y(SUB), alt: B.Y(...W(u, v + d + 0.8)) + 0.03, renk: ['#a19c95', '#98938c'], alin: '#6f6a64' });
    for (const s2 of [-1, 1]) { const uk = u + s2 * (en / 2 - 0.1); kutu(uk - 0.07, v + d - 0.2, uk + 0.07, v + d - 0.06, -0.3, 3, '#7a4a3e', { ust: false }); nokta(B, W(uk, v + d - 0.13), 0.1);
      // yan korkuluk
      kutu(uk - 0.03, v + 0.1, uk + 0.03, v + d - 0.2, SUB + 0.9, SUB + 0.98, '#8a4a36'); if (ince) for (let a = 0.2; a < d - 0.25; a += 0.3) kutu(uk - 0.02, v + a, uk + 0.02, v + a + 0.04, SUB, SUB + 0.9, '#8a4a36', { ust: false }); B.engel.push([...W(uk, v + 0.1), ...W(uk, v + d - 0.2), 0.06]); }
    kirma(B, W, [u - en / 2, v, u + en / 2, v + d], y(3), 0.3, yuk, KIRMIZI, ALIN, '#d8d2c8');
    if (!fi) { kutu(u - 2.1, v + d + 0.28, u + 2.1, v + d + 0.38, 3.0, 3.95, '#e0b830', { alt: true }); LEV = { F: yuz(W(u - 2.05, v + d + 0.39), W(u + 2.05, v + d + 0.39)), s: [0, 4.1], y: [y(3.04), y(3.91)] }; }
    B.lamba.push(q(u, v + 1, 2.85));
  }
  // girişin güneyindeki üç beyaz taş ayak
  for (const u of [-6.8, -5.6, -4.4]) { kutu(u - 0.17, 7.6, u + 0.17, 7.94, -0.3, 1.5, '#d5d3cd'); kutu(u - 0.22, 7.55, u + 0.22, 7.99, 1.5, 1.6, '#bdbab3', { alt: true }); nokta(B, W(u, 7.77), 0.22); }
}

function avlu(B) {
  const ince = !B.mobil;
  // beton oturma seti ve banklar (fotoğrafın sol ön yanı)
  const [a, b, c, d] = TABAN.terasSet, zs = Math.max(B.Y(...a), B.Y(...b), B.Y(...c), B.Y(...d)) + 0.36, s = (x, z, h = zs) => [x, h, z];
  cokgen(B, [a, b, c, d].map(([x, z]) => s(x, z)), '#8d8981', UST, TIP.PVC);
  [a, b, c, d].forEach((p, i, L) => { const r = L[(i + 1) % 4], n = [r[1] - p[1], 0, p[0] - r[0]], l = Math.hypot(n[0], n[2]); B.A.cok([[p[0], B.Y(...p) - 0.1, p[1]], [r[0], B.Y(...r) - 0.1, r[1]], s(...r), s(...p)], '#98948b', [n[0] / l, 0, n[2] / l]); });
  const WS = cerceve([-4361, -3854], 0); yuruAlan(B, WS, [0, 0, 14, 9], zs);
  for (const [x, z] of [[-4357, -3852], [-4352.5, -3852], [-4349, -3849], [-4356, -3847], [-4351, -3846.6]]) {
    B.kutu(x, z, 0.95, 0.24, zs + 0.4, zs + 0.47, '#9a6a44', { U: [1, 0], alt: true }); B.kutu(x, z - 0.27, 0.95, 0.04, zs + 0.55, zs + 0.85, '#9a6a44', { U: [1, 0], alt: true });
    for (const dx of [-0.8, 0.8]) B.kutu(x + dx, z, 0.05, 0.26, zs, zs + 0.4, '#3c3f42', { U: [1, 0], ust: false });
    B.engel.push([x - 0.9, z, x + 0.9, z, 0.3]);
  }
  // basketbol potası direği
  const p = W(1, 13), g = B.Y(...p); B.boru([p[0], g - 0.3, p[1]], [p[0], g + 3.4, p[1]], 0.09, '#b0643c', { m: 6, uc: true }); B.kutu(...W(1, 12.6), 0.75, 0.04, g + 2.9, g + 3.8, '#d9d6cf', { U: W.U, alt: true }); nokta(B, p, 0.14);
  // çevre duvarı ve açık araba kapısı
  const T = { duvar: '#bdb6a8', ust: '#cfc9bc', dh: 0.6, h: 1.6, demir: '#a5603a', adim: ince ? 3.2 : 6, ince: false };
  tel(B, [G(-3.6, 0), [-4364, -3877], [-4310, -3877], [-4310, -3806], [-4368, -3806], [-4368, -3855], G(3.6, 0)], T);
  for (const e of [-3.6, 3.6]) { const k = G(e, 0), h = B.Y(...k), t = Math.sign(e); B.kutu(...k, 0.25, 0.25, h - 0.5, h + 2.1, '#a8a195', { U: G.U }); B.kutu(...k, 0.32, 0.32, h + 2.1, h + 2.22, '#cfc9bc', { U: G.U, alt: true }); nokta(B, k, 0.28); kanat(B, G(e + t * 0.2, -0.45), G(e + t * 2.6, -0.8), { h: 1.6, demir: '#3d4346' }); }
  rampa(B, G, [-2.5, 2.5, -6.8, -9.5, -14]);
}

const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.02, px: [900, 192], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#e0b830', 0, 0, w, h);
  yazi(g, 'FATIMATÜ ZEHRA KIZ ANADOLU', w / 2, 60, 62, '#2c2a24', { en: w - 50 }); yazi(g, 'İMAM HATİP LİSESİ', w / 2, 137, 66, '#2c2a24', { en: w - 50 }); } }];
export const fatimatuKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_fatimatu', [['okul', O, yapi], ['avlu', [-4350, -3850], avlu]], zemin, mobil); return levhaKur(R, 'dogu_fatimatu', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const FATIMATU_OLCU = { TABAN, YURU: [
  [[-4398, -3872], [-4366, -3869], [-4350, -3866], W(-12.2, 14), W(-12.2, 7), W(-12.2, 4)],
  [W(-12.2, 9), W(3.8, 9), W(3.8, 0.8)],
] };
