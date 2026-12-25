// Boks köşesinin kuralları (saf mantık: three.js ve sayfa yok, node'da denenir: araclar/agir-boks-dene.mjs).
//   VURUS      vuruşların süresi, menzili, gücü. Hareketi boks-hareket.js aynı tablodan çizer: görünen temas ile sayılan temas aynı an.
//   boksor()   bir boksörün durumu; motor (boks-hareket.js) ve kurallar aynı nesneyi okur.
//   antrenmanKur()  torbada 30 sn: vuruş sayısı, ritim, kombinasyon.
//   macKur()   rakiple 3 kısa raunt: selam → raunt → ara → … → karar. Üç kademe: Çırak, Kalfa, Usta.
// Koordinatlar salonun yerel düzleminde (x, z; metre). yon: 0 = +z'ye bakar. Kan, yaralanma, yere serilme yok: gücü biten diz
// çöker, hakem sayar; ikinci kez çökerse maç biter.

// t = 0: yumruğun yola çıktığı an. hz: öncesindeki hazırlık (oyuncu; rakipte okunabilsin diye uzar), v: temas, d: duraklamanın
// sonu, s: gard yerine dönüş. yak: temasın en iyi uzaklığı (kol tam uzanmış, eldiven yüzde), menzil: en uzağı (iki kök arası, m); vuran
// durma aralığından (ARA) oraya kısa adımla girer, vurunca geri çekilir. Ölçüsü: araclar/agir-boks-dene.mjs mesafe
export const VURUS = {
  ld: { ad: 'Sol direkt', el: 'l', hz: 0.05, v: 0.13, d: 0.185, s: 0.42, yak: 0.98, menzil: 1.08, guc: 4.2, nefes: 4.5, puan: 1, tur: 'direkt', it: 0.35 },
  rd: { ad: 'Sağ direkt', el: 'r', hz: 0.08, v: 0.17, d: 0.235, s: 0.52, yak: 0.98, menzil: 1.08, guc: 7, nefes: 7, puan: 1, tur: 'direkt', it: 0.6 },
  lk: { ad: 'Sol kroşe', el: 'l', hz: 0.1, v: 0.19, d: 0.25, s: 0.57, yak: 0.84, menzil: 0.97, guc: 9, nefes: 9, puan: 2, tur: 'krose', it: 0.55 },
  rk: { ad: 'Sağ kroşe', el: 'r', hz: 0.11, v: 0.2, d: 0.26, s: 0.61, yak: 0.84, menzil: 0.97, guc: 10, nefes: 10, puan: 2, tur: 'krose', it: 0.6 },
  la: { ad: 'Sol aparkat', el: 'l', hz: 0.11, v: 0.19, d: 0.245, s: 0.57, yak: 0.82, menzil: 0.95, guc: 9, nefes: 10, puan: 2, tur: 'aparkat', it: 0.4 },
  ra: { ad: 'Sağ aparkat', el: 'r', hz: 0.12, v: 0.2, d: 0.255, s: 0.61, yak: 0.82, menzil: 0.95, guc: 10.5, nefes: 11, puan: 2, tur: 'aparkat', it: 0.45 },
  tekme: { ad: 'Düz tekme', el: 't', hz: 0.08, v: 0.36, d: 0.45, s: 0.89, yak: 1.1, menzil: 1.25, guc: 8, nefes: 15, puan: 2, tur: 'tekme', it: 1.3 },
  yantekme: { ad: 'Alçak yan tekme', el: 't', hz: 0.08, v: 0.34, d: 0.42, s: 0.87, yak: 1.06, menzil: 1.2, guc: 8, nefes: 14, puan: 2, tur: 'tekme', it: 0.7 },
};
const HALKA = 0.62; // bu süre içinde gelen vuruş aynı zincirin devamıdır (sn)

export function boksor(x = 0, z = 0, yon = 0) {
  return {
    x, z, yon, vx: 0, vz: 0,
    guc: 100, nefes: 100, puan: 0, isabet: 0, dususler: 0,
    eylem: { l: null, r: null, t: null },       // süren vuruşlar { ad, t, hz, vurdu }
    gard: 0,                                    // 0: rahat gard, 1: kapalı gard (I)
    kac: 0, kacT: 0,                            // yana kaçma: +1 sol, -1 sağ; kacT: kalan süre
    sars: 0, sarsKor: 0, ustuste: 0, ustT: 0,   // sarsıntı: bu süre vuramaz (peş peşe kilitlenmez: sarsKor); ustuste: arka arkaya yediği vuruş
    darbeler: [],                               // motorun okuyup sildiği darbeler { yon, guc, tur, blok }
    poz: null,                                  // 'selam' | 'zafer' | 'pes' | 'dinlen'
    yorgun: 0,
    nisan: { x: 0, y: 1.58, z: 1, r: 0.12, var: false }, // eldivenin değeceği yer (dünya; kose doldurur)
    zincir: 0, zincirT: 0, tekmeNo: 0,
    giris: 0, girisT: 0,                        // vururken içeri attığı adım (m): vuruştan sonra bu kadar geri çekilir
  };
}

// Tuştan vuruş türü: ilk ikisi direkt, üçüncü kroşe, dördüncü aparkat, sonra başa
export function siradaki(b, el) {
  if (el === 't') return b.tekmeNo++ % 2 ? 'yantekme' : 'tekme';
  const n = b.zincirT > 0 ? b.zincir % 4 : 0;
  return el + (n < 2 ? 'd' : n === 2 ? 'k' : 'a');
}

// Vuruşa izin var mı: aynı el işini bitirmiş, öbür el temas edip dönmeye başlamış olmalı
export function vurabilir(b, el) {
  const e = b.eylem;
  if (b.sars > 0 || b.poz || e[el]) return false;
  for (const k of ['l', 'r', 't']) { const a = e[k]; if (a && (a.t < VURUS[a.ad].d + 0.05 || k === 't' || el === 't')) return false; }
  return true;
}
export function vur(b, ad, hazirlik = VURUS[ad].hz) {
  const V = VURUS[ad];
  if (!vurabilir(b, V.el)) return false;
  b.eylem[V.el] = { ad, t: -hazirlik, hz: hazirlik, vurdu: false, taze: true, guc: 0.28 + 0.72 * Math.min(1, b.nefes / 45) };
  b.nefes = Math.max(0, b.nefes - V.nefes);
  b.zincir = b.zincirT > 0 ? b.zincir + 1 : 1; b.zincirT = HALKA + hazirlik + V.v;
  return true;
}

// Süreler ilerler. temas(b, eylem, V): vuruş temas anına gelince bir kez çağrılır
export function boksorIlerle(b, dt, temas) {
  for (const k of ['l', 'r', 't']) {
    const a = b.eylem[k]; if (!a) continue;
    const V = VURUS[a.ad]; a.taze = false; a.t += dt;
    if (!a.vurdu && a.t >= V.v) { a.vurdu = true; temas?.(b, a, V); }
    if (a.t >= V.s) b.eylem[k] = null;
  }
  b.zincirT = Math.max(0, b.zincirT - dt); if (!b.zincirT) b.zincir = 0;
  b.sars = Math.max(0, b.sars - dt); b.sarsKor = Math.max(0, b.sarsKor - dt); b.ustT = Math.max(0, b.ustT - dt); if (!b.ustT) b.ustuste = 0;
  if (b.kacT > 0) { b.kacT -= dt; if (b.kacT <= 0) { b.kacT = 0; b.kac = 0; } }
  const bosta = !b.eylem.l && !b.eylem.r && !b.eylem.t;
  b.nefes = Math.min(100, b.nefes + dt * (bosta ? (b.gard > 0.5 ? 6 : 15) : 2));
  const y = Math.max(0, 1 - b.nefes / 55) * 0.7 + Math.max(0, 1 - b.guc / 45) * 0.6;
  b.yorgun += (Math.min(1, y) - b.yorgun) * (1 - Math.exp(-1.6 * dt));
}

// ---------------------------------------------------------------- Torba antrenmanı
export const KOMBOLAR = [
  { ad: 'Sol, sağ', dizi: ['l', 'r'] },
  { ad: 'Çift sol, sağ', dizi: ['l', 'l', 'r'] },
  { ad: 'Sol, sağ, sol kroşe', dizi: ['l', 'r', 'l'] },
  { ad: 'Dörtlü', dizi: ['l', 'r', 'l', 'r'] },
  { ad: 'Sol, sağ, tekme', dizi: ['l', 'r', 't'] },
];
export function antrenmanKur({ sure = 30, rekor = 0, rastgele = Math.random } = {}) {
  const a = { sure, kalan: sure, geri: 3, durum: 'hazir', vurus: 0, kombo: 0, komboPuan: 0, ritim: 0, puan: 0, rekor, yeniRekor: false, istek: KOMBOLAR[0], adim: 0, olay: null, kalanSn: 3 };
  let sonT = null, gecen = 0; const aralar = [];
  const ritimHesap = () => {
    if (aralar.length < 4) return 0;
    const o = aralar.reduce((t, x) => t + x, 0) / aralar.length, s = Math.sqrt(aralar.reduce((t, x) => t + (x - o) ** 2, 0) / aralar.length);
    return Math.max(0, Math.min(1, 1.15 - (s / o) * 1.25));
  };
  a.guncelle = (dt) => {
    a.olay = null;
    if (a.durum === 'hazir') { a.geri -= dt; a.kalanSn = Math.max(0, Math.ceil(a.geri)); if (a.geri <= 0) { a.durum = 'suruyor'; a.olay = 'basla'; } return; }
    if (a.durum !== 'suruyor') return;
    gecen += dt; a.kalan = Math.max(0, a.sure - gecen); a.kalanSn = Math.ceil(a.kalan);
    if (sonT !== null && gecen - sonT > 1.4) a.adim = 0; // ara verilince kombinasyon baştan
    if (a.kalan <= 0) { a.durum = 'bitti'; a.olay = 'bitti'; a.yeniRekor = a.puan > a.rekor; if (a.yeniRekor) a.rekor = a.puan; }
  };
  a.isabet = (ad, guc = 1) => { // torbaya değen vuruş; kombinasyon tamamlandıysa adını döndürür
    if (a.durum !== 'suruyor') return null;
    a.vurus++;
    if (sonT !== null) { const d = gecen - sonT; if (d < 1.4) { aralar.push(d); if (aralar.length > 24) aralar.shift(); } }
    sonT = gecen;
    const el = VURUS[ad].el, D = a.istek.dizi; let biten = null;
    if (el === D[a.adim]) a.adim++; else a.adim = el === D[0] ? 1 : 0;
    if (a.adim >= D.length) { biten = a.istek.ad; a.kombo++; a.komboPuan += D.length * 3; a.adim = 0; let y; do y = KOMBOLAR[Math.floor(rastgele() * KOMBOLAR.length)]; while (y === a.istek); a.istek = y; }
    a.ritim = ritimHesap();
    a.puan = Math.round(a.vurus * 1.5 + a.komboPuan + a.ritim * 30);
    return biten;
  };
  a.birak = () => { a.durum = 'birakildi'; };
  return a;
}

// ---------------------------------------------------------------- Rakipler ve maç
// hazirlik: vuruştan önceki okunur hazırlık (sn), ara: iki atak arası, gard: gelen vuruşu bloklama olasılığı, kacis: yana kaçma olasılığı,
// tepki: gardı kaldırma gecikmesi, toparla: üst üste yiyince kapanma olasılığı, sert: vuruşlarının gücü, dayanik: aldığı darbenin çarpanı
export const RAKIPLER = [
  { ad: 'Çırak', karakter: 'makehuman', eldiven: '#2f6fb4', odul: 100, hiz: 0.75, hazirlik: 0.55, ara: [1.3, 2.3], gard: 0.22, kacis: 0, tepki: 0.16, toparla: 0.45, sert: 0.75, dayanik: 1.25, diziler: [['ld'], ['rd'], ['ld', 'rd']] },
  { ad: 'Kalfa', karakter: 'rocketbox2', eldiven: '#2f8f57', odul: 200, hiz: 0.9, hazirlik: 0.42, ara: [0.8, 1.5], gard: 0.45, kacis: 0.08, tepki: 0.12, toparla: 0.65, sert: 1.09, dayanik: 0.85, diziler: [['ld'], ['ld', 'rd'], ['ld', 'ld', 'rd'], ['ld', 'lk'], ['rk']] },
  { ad: 'Usta', karakter: 'dorukyaz', eldiven: '#c9992e', odul: 350, hiz: 1.05, hazirlik: 0.33, ara: [0.75, 1.4], gard: 0.56, kacis: 0.16, tepki: 0.09, toparla: 0.8, sert: 1.05, dayanik: 0.85, diziler: [['ld', 'rd'], ['ld', 'rd', 'lk'], ['ld', 'ra'], ['ld', 'ld', 'rd'], ['lk', 'rd'], ['tekme'], ['ld', 'rd', 'la', 'rd']] },
];
export const RAUNT = { sayi: 3, sure: 40, ara: 7, selam: 3.2 };
export const RING = 1.45, KOSE = 2.4; // boksörün merkezi halattan gövde payı kadar (0,49 m) içeride kalır: ringin ortasından ±; köşelerde |x| + |z| ≤ KOSE
export const ARA = 1.08;   // durma aralığı (iki kök arası): kol uzanınca eldiven yüze yetişir, bedenler ayrı durur. Yürüyerek bundan yakına girilmez
const HASAR = 0.62, TEMIZ = 0.55; // TEMIZ: bundan güçsüz (nefessiz) vuruş sayı getirmez
const YAKIN = 0.78;      // vuruşa girerken bile bundan yakın olunmaz
// Vuruşla gelen adım: temas anına dek ideal uzaklığa kapanır (hız sınırlı; çok uzaktan vurulursa boşa gider). d: hedefe uzaklık → bu karede ilerleme (m)
export function hamleAdimi(b, d, dt, hizK = 1) {
  const a = b.eylem.l ?? b.eylem.r ?? b.eylem.t; if (!a || a.vurdu) return 0;
  const V = VURUS[a.ad], ac = d - V.yak, kalan = Math.max(dt, V.v - a.t);
  if (a.t < -0.13) return 0; // uzun hazırlık yerinde yapılır, adım vuruşla birlikte gelir
  if (ac < -0.02 && V.tur === 'tekme') return Math.max(ac, -0.9 * dt); // tekme için bacağa yer açar
  return ac <= 0.01 ? 0 : Math.min(ac, Math.min(1.9 * hizK, ac / kalan) * dt);
}
// Vuruştan sonra: içeri attığı adımı geri alır (m, bu karede). d: hedefe uzaklık. Yeni vuruş başladıysa bekler
export function geriAdim(b, d, dt) {
  const e = b.eylem, a = e.l ?? e.r ?? e.t;
  if ((e.l && !e.l.vurdu) || (e.r && !e.r.vurdu) || (e.t && !e.t.vurdu)) { b.girisT = 0.05; return 0; }
  if (b.giris <= 0 || d >= ARA) { b.giris = 0; return 0; }
  if (a && a.t < VURUS[a.ad].d) return 0; b.girisT -= dt; if (b.girisT > 0) return 0;
  const g = Math.min(b.giris, ARA - d, 1.35 * dt); b.giris -= g; return g;
}
export const ringde = (x, z, pay = 0) => Math.abs(x) <= RING - pay && Math.abs(z) <= RING - pay && Math.abs(x) + Math.abs(z) <= KOSE - pay * 1.4; // ringin ortasına göre

const kis = (x, a, b) => Math.max(a, Math.min(b, x));
const fark = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// oyuncu, rakip: boksor(). olay(ad, veri): 'yazi' | 'zil' | 'temas' | 'say' | 'bitti'
export function macKur({ kademe = 0, merkez = { x: 0, z: 0 }, olay = () => {}, rastgele = Math.random } = {}) {
  const R = RAKIPLER[kademe], C = merkez, u = 0.87;
  const o = boksor(C.x, C.z + u, Math.PI), r = boksor(C.x, C.z - u, 0);
  const m = { kademe, R, oyuncu: o, rakip: r, durum: 'selam', t: 0, raunt: 1, kalan: RAUNT.sure, sonuc: null, sebep: '', sayi: 0, raporlar: [], olcu: { blok: 0, iska: 0 } };
  const ai = { bekle: 1.2, dizi: null, no: 0, gardT: 0, tepki: -1, tepkiTur: null, yon: 1, yonT: 0, uzak: 1.25 };
  let cokmus = null; // sayılan boksör
  const say = (ad, veri) => olay(ad, veri);
  const yazi = (s, sure = 1.6) => say('yazi', { yazi: s, sure });

  // ---- temas ----
  function temas(A, a, V) {
    const D = A === o ? r : o, dx = D.x - A.x, dz = D.z - A.z, d = Math.hypot(dx, dz) || 1e-6;
    const bakis = Math.abs(fark(Math.atan2(dx, dz) - A.yon)), sonuc = { kim: A === o ? 'oyuncu' : 'rakip', ad: a.ad, tur: V.tur, guc: a.guc, blok: false, iska: false };
    if (m.durum !== 'raunt' || d > V.menzil + 0.03 || bakis > 0.7) { sonuc.iska = true; m.olcu.iska++; say('temas', sonuc); return; }
    if (D.kac && V.tur !== 'tekme') { sonuc.iska = true; sonuc.kacti = true; m.olcu.iska++; A.nefes = Math.max(0, A.nefes - 3); say('temas', sonuc); return; }
    const blok = D.gard > 0.55 && !D.eylem.l && !D.eylem.r, tekme = V.tur === 'tekme';
    let g = V.guc * a.guc ** 1.7 * HASAR * (A === r ? R.sert : 1) * (D === r ? R.dayanik : 1);
    const it = V.it * a.guc * (blok ? 0.5 : 1);
    D.vx += (dx / d) * it; D.vz += (dz / d) * it;
    if (blok) {
      g *= tekme ? 0.35 : 0.14; D.nefes = Math.max(0, D.nefes - V.nefes * 0.45); m.olcu.blok++;
    } else {
      sonuc.temiz = a.guc >= TEMIZ; if (sonuc.temiz) A.puan += V.puan; A.isabet++; D.nefes = Math.max(0, D.nefes - 2); D.ustuste++; D.ustT = 0.9;
      const sars = D.sarsKor > 0 ? 0 : (V.guc > 6 ? 0.26 : 0.14) * a.guc; if (sars) { D.sars = Math.max(D.sars, sars); D.sarsKor = 0.75; }
      if (sars > 0.17) for (const k of ['l', 'r', 't']) if (D.eylem[k]?.t < 0) D.eylem[k] = null; // hazırlığı bozulur
    }
    // darbenin yönü (vurulana göre): sol el yumruğu karşısındakinin başını onun soluna iter
    D.darbeler.push({ yon: V.el === 'l' ? 1 : -1, guc: Math.min(1, (V.guc / 9) * a.guc) * (blok ? 0.35 : 1), tur: V.tur, blok });
    D.guc = Math.max(0, D.guc - g);
    Object.assign(sonuc, { blok, hasar: g }); say('temas', sonuc);
    if (D.guc <= 0) cok(D);
  }

  function cok(D) { // gücü bitti: diz çöker, hakem sayar
    if (m.durum !== 'raunt') return;
    D.dususler++; D.poz = 'pes'; D.eylem.l = D.eylem.r = D.eylem.t = null; D.gard = 0;
    m.durum = 'say'; m.t = 0; m.sayi = 0; cokmus = D; ai.dizi = null;
    const A = D === o ? r : o; A.puan += 3; A.gard = 0;
    yazi(D === o ? 'Diz çöktün · nefes al' : `${R.ad} diz çöktü`, 1.6);
  }

  // ---- iki boksörün yeri ----
  function yerlestir(b, dt) {
    const s = Math.exp(-7 * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= s; b.vz *= s;
    let x = kis(b.x - C.x, -RING, RING), z = kis(b.z - C.z, -RING, RING); const t = Math.abs(x) + Math.abs(z) - KOSE; if (t > 0) { x -= Math.sign(x) * t / 2; z -= Math.sign(z) * t / 2; } // köşe pahlı: köşe minderine girilmez
    b.x = C.x + x; b.z = C.z + z;
  }
  function ayir(dt) {
    let dx = r.x - o.x, dz = r.z - o.z, d = Math.hypot(dx, dz);
    if (d < 1e-4) { dx = 0; dz = -1; d = 1; }
    // vuruş yokken durma aralığına açılırlar; hiçbir zaman YAKIN'dan yakın olmazlar. Halata dayanan gidemezse kalanını öbürü alır
    const vuran = (b) => [b.eylem.l, b.eylem.r, b.eylem.t].some((a) => a && a.t < VURUS[a.ad].d + 0.05);
    let ac = Math.max(YAKIN - d, m.durum === 'raunt' && !vuran(o) && !vuran(r) ? Math.min(ARA - d, 0.8 * dt) : 0);
    for (let i = 0; i < 2 && ac > 1e-5; i++) { const k = ac / d, p = i ? 1 : 0.5, d0 = d; for (const [b, s] of [[o, -1], [r, 1]]) { b.x += dx * k * p * s; b.z += dz * k * p * s; yerlestir(b, 0); } dx = r.x - o.x; dz = r.z - o.z; d = Math.hypot(dx, dz) || 1e-4; ac -= d - d0; }
    if (m.durum !== 'bitti') { const a = Math.atan2(r.x - o.x, r.z - o.z); m.aci = a; }
  }
  const don = (b, hedef, dt, w = 9) => { b.yon += fark(hedef - b.yon) * (1 - Math.exp(-w * dt)); };

  // ---- rakibin aklı ----
  function rakipGuncelle(dt) {
    const d = Math.hypot(o.x - r.x, o.z - r.z), fx = Math.sin(r.yon), fz = Math.cos(r.yon);
    const vuruyor = r.eylem.l || r.eylem.r || r.eylem.t;
    // gelen vuruş: gecikmeyle gard kaldırır ya da yana kaçar
    const g = o.eylem.l ?? o.eylem.r ?? o.eylem.t;
    if (g && !g.goruldu) {
      g.goruldu = true; const z = rastgele(), menzilde = d < 1.35;
      if (menzilde && !vuruyor && r.sars <= 0) { if (z < R.kacis) { ai.tepki = R.tepki * 0.6; ai.tepkiTur = 'kac'; } else if (z < R.kacis + R.gard) { ai.tepki = R.tepki; ai.tepkiTur = 'gard'; } }
    }
    if (ai.tepki >= 0) { ai.tepki -= dt; if (ai.tepki < 0 && !vuruyor) { if (ai.tepkiTur === 'kac') { r.kac = rastgele() < 0.5 ? 1 : -1; r.kacT = 0.42; } else ai.gardT = 0.55 + rastgele() * 0.4; } }
    if (r.ustuste >= 2 && r.ustuste !== ai.gorulen) { if (ai.gardT <= 0 && rastgele() < R.toparla) { ai.gardT = 0.6 + rastgele() * 0.45; ai.dizi = null; ai.bekle = Math.min(ai.bekle, 0.15 + rastgele() * 0.3); ai.kapandi = true; } } ai.gorulen = r.ustuste;
    ai.gardT -= dt;
    r.gard += ((ai.gardT > 0 && !vuruyor ? 1 : 0) - r.gard) * (1 - Math.exp(-16 * dt));
    // mesafe: uzaktayken yaklaşır, atak yoksa hafifçe çevrelenir
    ai.yonT -= dt; if (ai.yonT <= 0) { ai.yonT = 1.4 + rastgele() * 2; ai.yon = rastgele() < 0.5 ? -1 : 1; ai.uzak = 1.2 + rastgele() * 0.33 + r.yorgun * 0.25; }
    const gx = r.x - C.x, gz = r.z - C.z, sikisik = !ringde(gx - fx * 0.22, gz - fz * 0.22); // arkası halat: yana kayıp çıkar
    if (sikisik) { const yon = fx * gz - fz * gx; if (Math.abs(yon) > 0.2) ai.yon = Math.sign(yon); ai.yonT = Math.max(ai.yonT, 0.7); ai.cikis = 1.3; } ai.cikis = (ai.cikis ?? 0) - dt; const cikar = ai.cikis > 0;
    const hedefUzak = ai.dizi || cikar ? ARA + 0.02 : ai.uzak, hata = d - hedefUzak;
    let v = kis(hata * 2.6, -1, 1) * R.hiz * (1 - 0.4 * r.yorgun), y = vuruyor ? 0 : cikar ? ai.yon * 0.9 * R.hiz : ai.dizi ? 0 : ai.yon * 0.32 * R.hiz;
    if (r.sars > 0 || r.gard > 0.6) { v *= 0.35; y *= cikar ? 0.75 : 0.4; }
    if (vuruyor && hata < 0) v = 0;
    const ham = hamleAdimi(r, d, dt, 0.75 * R.hiz), iv = ham ? ham : v * dt - geriAdim(r, d, dt); if (ham > 0) r.giris += ham;
    r.x += fx * iv + fz * y * dt; r.z += fz * iv - fx * y * dt;
    // atak: aralarda dizi seçer; ilk vuruşun hazırlığı uzundur (okunsun), sonrakiler kısa
    if (!ai.dizi) {
      if (!vuruyor && ai.gardT <= 0) ai.bekle -= dt;
      if (ai.bekle <= 0 && r.nefes > 22) { ai.dizi = R.diziler[Math.floor(rastgele() * R.diziler.length)]; ai.no = 0; ai.sabir = 1.6; }
    } else {
      ai.sabir -= dt;
      const ad = ai.dizi[ai.no], hz = ai.no === 0 ? R.hazirlik : Math.max(0.09, R.hazirlik * 0.3);
      if (ai.no > 0 || d < ARA + 0.12) { if (r.gard < 0.4 && vur(r, ad, hz)) { ai.no++; ai.sabir = 1.2; } }
      if (ai.no >= ai.dizi.length || ai.sabir <= 0) { ai.dizi = null; ai.bekle = R.ara[0] + rastgele() * (R.ara[1] - R.ara[0]) + r.yorgun * 0.5; ai.gardT = 0; }
    }
  }

  function rauntBasla() {
    m.durum = 'raunt'; m.t = 0; m.kalan = RAUNT.sure; o.poz = r.poz = null; ai.bekle = 0.9; ai.dizi = null; ai.gardT = 0;
    say('zil', { adet: 1 }); yazi(m.raunt === RAUNT.sayi ? 'Son raunt · Boks!' : `${m.raunt}. raunt · Boks!`, 1.3);
  }
  function bitir(sonuc, sebep) {
    m.durum = 'bitti'; m.t = 0; m.sonuc = sonuc; m.sebep = sebep;
    for (const b of [o, r]) { b.eylem.l = b.eylem.r = b.eylem.t = null; b.gard = 0; b.kac = 0; }
    if (sonuc !== 'birakti') { const K = sonuc === 'kazandi' ? o : sonuc === 'kaybetti' ? r : null; if (K) K.poz = 'zafer'; const L = K === o ? r : K === r ? o : null; if (L && L.poz !== 'pes') L.poz = 'selam'; if (!K) o.poz = r.poz = 'selam'; }
    say('zil', { adet: 3 });
    say('bitti', { sonuc, sebep, oyuncu: o.puan, rakip: r.puan, kademe });
  }
  const karar = () => (o.puan > r.puan ? bitir('kazandi', 'sayıyla') : o.puan < r.puan ? bitir('kaybetti', 'sayıyla') : bitir('berabere', 'sayılar eşit'));

  // g: { v: yaklaş (+) / uzaklaş (−), y: sola (+) / sağa (−) çevrelen, gard, vurus: 'l'|'r'|'t'|null, kac: -1|0|1 }
  m.guncelle = (dt, g = {}) => {
    m.t += dt;
    const raunt = m.durum === 'raunt';
    if (raunt) {
      const vuruyor = o.eylem.l || o.eylem.r || o.eylem.t;
      o.gard += ((g.gard && !vuruyor ? 1 : 0) - o.gard) * (1 - Math.exp(-20 * dt));
      if (g.kac && !o.kacT && !vuruyor && o.nefes > 6) { o.kac = g.kac; o.kacT = 0.42; o.nefes -= 5; }
      if (g.vurus && !o.kacT) { const el = g.vurus; if (vurabilir(o, el)) vur(o, siradaki(o, el)); else m.sira = { el, t: 0.22 }; } // erken basış kısa süre bekler
      if (m.sira) { m.sira.t -= dt; if (vurabilir(o, m.sira.el)) { vur(o, siradaki(o, m.sira.el)); m.sira = null; } else if (m.sira.t <= 0) m.sira = null; }
      const fx = Math.sin(o.yon), fz = Math.cos(o.yon), d = Math.hypot(o.x - r.x, o.z - r.z);
      const k = (o.sars > 0 ? 0.3 : g.gard ? 0.6 : 1) * (vuruyor ? 0.55 : 1) * (1 - 0.35 * o.yorgun);
      let v = kis(g.v ?? 0, -1, 1) * (g.v > 0 ? 1.25 : 1.0) * k; const y = kis(g.y ?? 0, -1, 1) * 0.95 * k;
      if (v > 0) v = Math.min(v, Math.max(0, (d - ARA) / dt)); // durma aralığından yakına yürünmez
      const ham = hamleAdimi(o, d, dt), iv = ham ? ham : v * dt - geriAdim(o, d, dt); if (ham > 0) o.giris += ham;
      o.x += fx * iv + fz * y * dt; o.z += fz * iv - fx * y * dt;
      rakipGuncelle(dt);
      m.kalan = Math.max(0, m.kalan - dt);
    } else {
      o.gard += -o.gard * (1 - Math.exp(-12 * dt)); r.gard += -r.gard * (1 - Math.exp(-12 * dt));
    }
    boksorIlerle(o, dt, temas); boksorIlerle(r, dt, temas);
    yerlestir(o, dt); yerlestir(r, dt); ayir(dt);
    if (m.durum !== 'ara') { don(o, m.aci, dt); don(r, m.aci + Math.PI, dt); }

    if (m.durum === 'selam') {
      if (m.t > 0.35 && m.t < 2.1) o.poz = r.poz = 'selam'; else o.poz = r.poz = null;
      if (m.t >= RAUNT.selam) rauntBasla();
    } else if (m.durum === 'raunt') {
      if (m.kalan <= 0) {
        m.raporlar.push([o.puan, r.puan]); say('zil', { adet: 2 });
        o.eylem.t = r.eylem.t = o.eylem.l = o.eylem.r = r.eylem.l = r.eylem.r = null;
        if (m.raunt >= RAUNT.sayi) karar(); else { m.durum = 'ara'; m.t = 0; yazi(`${m.raunt}. raunt bitti · ${o.puan} – ${r.puan}`, 2.4); }
      }
    } else if (m.durum === 'ara') { // köşelere çekilir, soluklanırlar
      for (const [b, s] of [[o, 1], [r, -1]]) {
        const hx = C.x + s * 1.19 - b.x, hz = C.z + s * 1.19 - b.z, L = Math.hypot(hx, hz), geri = m.t < RAUNT.ara - 1.6;
        if (geri && L > 0.03) { const v = Math.min(1.05 * dt, L); b.x += (hx / L) * v; b.z += (hz / L) * v; }
        don(b, Math.atan2(C.x - b.x, C.z - b.z), dt, 5);
        b.poz = geri && L < 0.25 ? 'dinlen' : null; b.guc = Math.min(100, b.guc + 1.6 * dt); b.nefes = Math.min(100, b.nefes + 9 * dt);
      }
      if (m.t >= RAUNT.ara) { m.raunt++; rauntBasla(); }
    } else if (m.durum === 'say') {
      const n = Math.floor(m.t / 0.75);
      if (n > m.sayi) { m.sayi = n; say('say', { sayi: n }); }
      const son = cokmus.dususler >= 2;
      if (!son && m.sayi >= 6) { cokmus.poz = null; if (m.sayi >= 7) { cokmus.guc = 38; cokmus.nefes = Math.max(cokmus.nefes, 60); m.durum = 'raunt'; m.t = 0; ai.bekle = 1.1; yazi('Devam · Boks!', 1.1); } }
      else if (son && m.sayi >= 5) bitir(cokmus === o ? 'kaybetti' : 'kazandi', 'pes');
    }
    return m;
  };
  m.birak = () => { if (m.durum !== 'bitti') bitir('birakti', 'bırakıldı'); };
  return m;
}

// Ödül: kademeyi ilk kez geçince tamamı, sonraki galibiyetlerde yarısı (5 ₺'ye yuvarlı)
export const odul = (kademe, once) => Math.round((RAKIPLER[kademe].odul * (once ? 0.5 : 1)) / 5) * 5;
