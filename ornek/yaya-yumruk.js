// Sokakta yumruk (kullanıcının isteği, 2026-12-25): oyuncu yürürken Q ile (telefonda "Vur" düğmesi) yumruk atar. Değen yaya savrulup düşer,
// biraz yerde kalır, kalkar, koşarak kaçar, 25-40 m sonra kaldırımda yürümeye döner. Yakındakiler irkilir, bir kısmı o da kaçar. Kan, yaralanma, ölüm yok.
//   yayaYumrukKur(N, ctx) → { yayaKare(dt, durum) (kipler/yaya.js her karede sorar), vur(x, z, yon), hedef(x, z, yon), yetisir(yaya, x, z) (koşup vurabilir mi; düğme buna bakar), mod }   N: yayaNpcKur()
// Yayanın hareketleri modeller/yaya/yaya-ek-yumruk (araclar/yaya-yumruk-klip.mjs üretir). Oyuncunun vuruşu boks salonundakiyle aynı (boks-hareket.js), eldivensiz.
// Vuruş yokken yayaKare null döner: yürüme hiç değişmez. Vurulmaz: arabada, hikâye konuşmasında, çarşı içinde, zindanda, boks salonunda, çay servisinde.
// Deneme (tarayıcısız): node araclar/yaya-yumruk-dene.mjs
import { VURUS, boksor, boksorIlerle, siradaki, vurabilir, vur as vurusBasla } from './boks-mac.js';
import { boksSesKur } from './boks-ses.js';
import { aracEngelCoz } from './arac-engel.js';
import { canliIt } from './canli-engel.js';

// Kalçanın öne (+) geriye (-) yolu, kare kare (bacak boyuyla çarpılır); klipte kalça hep kökün üstündedir. araclar/yaya-yumruk-klip.mjs yazdırır
export const YOL = {
  dus: [0, -0.039, -0.1345, -0.2603, -0.3835, -0.5135, -0.6546, -0.7996, -0.9081, -0.9761, -1.0196, -1.0467, -1.0643, -1.0673, -1.0673, -1.0673],
  kalk: [0, 0.007, 0.0228, 0.0462, 0.0858, 0.1562, 0.2761, 0.3884, 0.4931, 0.5518, 0.5911, 0.6181, 0.6406, 0.6508],
  duson: [0, 0.0574, 0.1626, 0.3029, 0.4298, 0.5489, 0.6549, 0.7446, 0.8424, 0.9689, 1.044, 1.0695, 1.0869, 1.0933],
  kalkon: [0, -0.0133, -0.0447, -0.1218, -0.2245, -0.2163, -0.1552, -0.1017, -0.0508, -0.0151, 0.0132, 0.026],
};
const KALKIS = { dus: 'kalk', duson: 'kalkon' }, YERDE = new Set(['dus', 'yat', 'kalk']);
const TUS = 'KeyQ', UZAK = 1.3, ACI = 0.7, YAKIN = 2, EN_COK = 7; // menzil (m), yarım açı (rad), düğmenin göründüğü uzaklık, aynı anda en çok işteki yaya
// yetişme: uzaktaki (ya da uzaklaşan) yayaya önce birkaç adım koşar, dibine gelince durup vurur. Boks duruşunda kök en çok PAY kadar ilerler: ayaklar
// yerde kaldığı için fazlasında bacaklar açılıp kalça yere iniyor (ölçüm: 0,2 m'de 0,8 m, 0,5 m'de 0,2 m). KOS, GIRIS: koşu ve duruşa giriş hızı (m/sn); HAZIR: duruşun kurulması, PES: koşunun en uzunu (sn)
const KOS = 3, GIRIS = 2.2, PAY = 0.2, HAZIR = 0.2, PES = 1.6, TUT = 2.25, KACAN = 1.9; // TUT: basınca hedefin arandığı uzaklık (düğme 0,15 sn'de bir bakar, yaya o arada uzaklaşır); KACAN: bundan hızlı uzaklaşan kovalanmaz
const kis = (x, a, b) => Math.max(a, Math.min(b, x)), fark = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function yayaYumrukKur(N, ctx, { rasgele = Math.random, ses = boksSesKur(ctx) } = {}) {
  const zemin = ctx.zemin ?? {}, D = new Map(), r = rasgele, O = { x: 0, z: 0 }; // D: yaya → { hal, … }
  const yolda = (x, z) => !!zemin.yolUstunde?.(x, z), kare = (w) => N.veri?.()?.yer?.[w.kisi]?.[w.klip], kisi = (w) => N.veri?.()?.kisi?.[w.kisi], bacak = (w) => kisi(w)?.bacak ?? 0.77;
  const dondur = (w, h, k, dt) => { w.yon += fark(h - w.yon) * (1 - Math.exp(-k * dt)); };

  // ---------------------------------------------------------------- düşme
  // Nereye: vuruşun yönü; duvar, direk, yol ya da kaldırım kenarı varsa yana saparak yatacak düz ve boş yer arar
  function yerSec(w, yon) {
    const y0 = N.yuzey(w.x, w.z), yol0 = yolda(w.x, w.z); let en = yon, enP = 1e9;
    for (const s of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57, -1.57]) {
      const a = yon + s, sx = Math.sin(a), cz = Math.cos(a); let p = Math.abs(s) * 0.8;
      for (const m of [0.35, 0.7, 1.05, 1.4, 1.75]) { const x = w.x + sx * m, z = w.z + cz * m; if (N.dolu(x, z) || N.dolu(x + cz * 0.25, z - sx * 0.25) || N.dolu(x - cz * 0.25, z + sx * 0.25)) p += 10; p += Math.min(1, Math.abs(N.yuzey(x, z) - y0)) * 9; if (!yol0 && yolda(x, z)) p += 0.8; }
      zemin.inceYakin?.(w.x + sx * 0.9, w.z + cz * 0.9, 1.2, (e) => { const dx = e.x - w.x, dz = e.z - w.z, on = dx * sx + dz * cz; if (on > 0 && on < 2 && Math.abs(dx * cz - dz * sx) < 0.35 + (e.en ?? 0.15)) p += 6; });
      if (p < enP) { enP = p; en = a; }
    }
    return en;
  }
  function dusur(w, yon) { // yon: vuruşun gittiği yön
    if (!N.al(w, mod, true)) return false; const git = yerSec(w, yon), arkadan = Math.cos(fark(w.yon - yon)) > 0.35, klip = arkadan ? 'duson' : 'dus';
    if (!N.klipVar(klip)) { kacir(w, 30); return true; }
    D.set(w, { hal: 'dus', klip, yon: arkadan ? git : git + Math.PI, x: w.x, z: w.z, sx: w.x, sz: w.z, t: 0, yere: false }); N.klip(w, klip); return true;
  }
  // kök, klibin kare numarasına göre ilerler (ayak kaymasın). Araba itmişse başlangıç da kayar
  function yurutYol(w, S, dt) {
    S.x += w.x - S.sx; S.z += w.z - S.sz; const c = kare(w), l = YOL[w.klip]; if (!c || !l) return; const f = kis(w.f + (c.ks ?? 12) * dt, 0, l.length - 1), i = Math.min(l.length - 2, Math.floor(f)), m = (l[i] + (l[i + 1] - l[i]) * (f - i)) * bacak(w);
    const x = S.x + Math.sin(S.yon) * m, z = S.z + Math.cos(S.yon) * m; if (N.dolu(x, z)) { S.x = w.x - Math.sin(S.yon) * m; S.z = w.z - Math.cos(S.yon) * m; } else { w.x = x; w.z = z; } S.sx = w.x; S.sz = w.z; // duvara dayandı: olduğu yerde düşer
  }

  // ---------------------------------------------------------------- kaçma: kaldırım hatlarından, oyuncudan uzağa; yola inmez
  function kacir(w, yol) { D.set(w, { hal: 'kac', kalan: yol, kosulan: 0, v: 1.7, hiz: 3.2 + r() * 0.7, h: null, i: 0, y: 1, t: 0, sap: 0, tik: Math.floor(r() * 3) }); if (N.klipVar('kos')) N.klip(w, 'kos'); else N.klip(w, 'yuru'); }
  const uz = (x, z) => Math.hypot(x - O.x, z - O.z), ANA = new Set(['ana', 'ara']), ana = (x, z) => ANA.has(zemin.yolUstunde?.(x, z)), orta = (x, z) => ana(x, z) && ana(x + 1.6, z) && ana(x - 1.6, z) && ana(x, z + 1.6) && ana(x, z - 1.6); // araç caddesinin ortası (dar mahalle sokağı geçilir)
  const gecilir = (h, i) => N.gecerli(h, i) && (h.yaya || !orta(h.x[i], h.z[i])); // caddeyi geçmez, köşeden döner
  function hatBul(w, S) { // yakındaki en iyi durak: önü açık, oyuncudan uzağa, yolu geçmeden
    const L = [], ax = w.x - O.x, az = w.z - O.z, al = Math.hypot(ax, az) || 1, ortada = orta(w.x, w.z);
    N.cevre(w.x, w.z, 14, (h, i, d) => { if (d > 14 || d < 0.6 || h === S.eski) return; const dx = (h.x[i] - w.x) / d, dz = (h.z[i] - w.z) / d; L.push([d * 0.35 - ((dx * ax + dz * az) / al) * 4 + (!ortada && !h.yaya && [0.25, 0.5, 0.75].some((k) => orta(w.x + (h.x[i] - w.x) * k, w.z + (h.z[i] - w.z) * k)) ? 20 : 0), h, i]); }); L.sort((a, b) => a[0] - b[0]);
    for (let t = 0, n = 0; t < L.length && n < 10; t++) { const [p, h, i] = L[t]; if (p > 8) break; if (!gecilir(h, i)) continue; n++; if (!N.acik(w.x, w.z, h.x[i], h.z[i])) continue; const ol = (y) => { let k = 0, j = i; while (k < 4 && h.x[j + y] !== undefined && gecilir(h, j + y)) { j += y; k++; } return k ? uz(h.x[j], h.z[j]) + k : -1; }; S.h = h; S.i = i; S.y = ol(1) >= ol(-1) ? 1 : -1; return true; }
    return false;
  }
  function ilerle(w, S) { const h = S.h, j = S.i + S.y; if (h && h.x[j] !== undefined && gecilir(h, j) && (h.yaya || !orta((h.x[S.i] + h.x[j]) / 2, (h.z[S.i] + h.z[j]) / 2)) && N.acik(h.x[S.i], h.z[S.i], h.x[j], h.z[j]) && !(uz(h.x[j], h.z[j]) < 5 && uz(w.x, w.z) < 9 && uz(h.x[j], h.z[j]) < uz(w.x, w.z))) { S.i = j; return true; } S.eski = h; return hatBul(w, S); }
  function kos(w, S, dt) {
    S.t += dt; if (S.kalan <= 0 || S.t > 16) { bitir(w); return 0; }
    if (!S.h && !hatBul(w, S)) { dursun(w, S); return 0; } let dx = S.h.x[S.i] - w.x, dz = S.h.z[S.i] - w.z; if (dx * dx + dz * dz < 1.1) { if (!ilerle(w, S)) { dursun(w, S); return 0; } dx = S.h.x[S.i] - w.x; dz = S.h.z[S.i] - w.z; }
    S.v += kis(S.hiz - S.v, -4 * dt, 3.2 * dt); if (S.kalan < 4) S.v = Math.max(1.8, S.v - 4 * dt); const sx = Math.sin(w.yon), cz = Math.cos(w.yon);
    if (++S.tik % 3 === 0) { // önündekinin yanından geçer: yaya, oyuncu, ağaç, direk
      let sap = 0; const bak = (x, z, yari) => { const ax = x - w.x, az = z - w.z, on = ax * sx + az * cz, yan = ax * cz - az * sx; if (on > -0.1 && on < 2.8 && Math.abs(yan) < yari) { const g = (yan > 0 ? -1 : 1) * (yari - Math.abs(yan)) * (1.5 - on * 0.35); if (Math.abs(g) > Math.abs(sap)) sap = g; } };
      for (const q of N.yayalar) if (q !== w && !q.gizli && Math.abs(q.x - w.x) < 3 && Math.abs(q.z - w.z) < 3) bak(q.x + q.kx, q.z + q.kz, 0.75); bak(O.x, O.z, 0.9); zemin.inceYakin?.(w.x, w.z, 3, (e) => bak(e.x, e.z, 0.6 + (e.en ?? 0))); S.sap = kis(sap * 1.6, -1, 1);
    }
    const h = Math.atan2(dx, dz) + S.sap; w.yon += kis(fark(h - w.yon), -7 * dt, 7 * dt); const m = S.v * dt * Math.max(0.25, Math.cos(fark(h - w.yon)));
    let oldu = false; for (const a of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const x = w.x + Math.sin(w.yon + a) * m, z = w.z + Math.cos(w.yon + a) * m; if (N.dolu(x, z) || N.dolu(x + Math.sin(w.yon + a) * 0.25, z + Math.cos(w.yon + a) * 0.25)) continue; w.x = x; w.z = z; oldu = true; break; }
    if (!oldu && !hatBul(w, S)) { dursun(w, S); return 0; } const e = aracEngelCoz(w.x, w.y, w.z, 0.32, ctx.d?.araba?.grup ?? null); if (e?.carpti && !N.dolu(e.x, e.z)) { w.x = e.x; w.z = e.z; } S.kalan -= m; S.kosulan += m; return S.v;
  }
  const dursun = (w, S) => (S.kosulan > 12 ? bitir(w) : korkup(w));
  const korkup = (w) => { D.set(w, { hal: 'irkil', t: 0, kacar: false, x: O.x, z: O.z }); N.klip(w, N.klipVar('irkil') ? 'irkil' : 'bekle'); }; // kaçacak yeri yok: olduğu yerde elini kaldırır
  const bitir = (w) => { D.delete(w); N.birak(w); };

  // ---------------------------------------------------------------- görenler
  function gorenler(w) {
    let n = 0; const L = N.yayalar.filter((q) => q !== w && !q.gizli && q.gor > 0.5 && !D.has(q)).map((q) => [Math.hypot(q.x - w.x, q.z - w.z), q]).filter((q) => q[0] < 7).sort((a, b) => a[0] - b[0]);
    for (const [d, q] of L) { if (n >= 4 || D.size >= EN_COK) break; if (!N.acik(q.x, q.z, w.x, w.z) || !N.al(q, mod)) continue; n++; D.set(q, { hal: 'irkil', t: -0.08 - d * 0.03 - r() * 0.12, kacar: r() < 0.45, x: w.x, z: w.z }); }
  }

  // ---------------------------------------------------------------- altyapının çağırdığı mod
  let dugT = 0, dugme = null, dugAcik = false, dugSon = 9; // dugSon: hedef gideli geçen süre; düğme basılırken kaybolmasın diye yarım saniye daha durur
  const mod = N.ekle({
    ad: 'yumruk',
    guncelle(dt, oyuncu) { O.x = oyuncu.x; O.z = oyuncu.z; hizOlc(dt); if ((dugT -= dt) < 0) { dugT = 0.15; dugmeBak(); } },
    sur(w, dt) {
      const S = D.get(w); if (!S) { N.birak(w); return 0; }
      if (S.hal === 'kac') return kos(w, S, dt);
      if (S.hal === 'dus') { S.t += dt; dondur(w, S.yon, 13, dt); yurutYol(w, S, dt); if (!S.yere && S.t > (S.klip === 'dus' ? 0.68 : 0.62)) { S.yere = true; ses?.torba?.(0.3); } if (w.bitti) { S.hal = 'yat'; S.t = 0.9 + r() * 1.1; } return 0; }
      if (S.hal === 'yat') { S.t -= dt; if (S.t < 0) { S.hal = 'kalk'; S.x = S.sx = w.x; S.z = S.sz = w.z; S.yon = w.yon; N.klip(w, KALKIS[S.klip]); } return 0; }
      if (S.hal === 'kalk') { yurutYol(w, S, dt); if (w.bitti) kacir(w, 25 + r() * 15); return 0; }
      // irkil: döner bakar, ellerini kaldırır; sonra kaçar ya da biraz bakıp işine döner
      S.t += dt; if (S.t < 0) return 0; dondur(w, Math.atan2(S.x - w.x, S.z - w.z), 9, dt); if (!S.basladi) { S.basladi = true; if (N.klipVar('irkil')) N.klip(w, 'irkil'); else N.klip(w, 'bekle'); }
      if (S.t > 0.8 && S.kacar) kacir(w, 12 + r() * 10); else if (S.t > 0.95 && !S.bakti) { S.bakti = true; N.klip(w, 'bekle'); } else if (S.t > 2.4) bitir(w); return 0;
    },
    birak(w) { D.delete(w); },
  });

  // ---------------------------------------------------------------- vuruş kime değer
  function hedef(x, z, yon, menzil = UZAK, aci = ACI) {
    let en = null, enP = 1e9; for (const w of N.yayalar) { if (w.gizli || w.gor < 0.5 || YERDE.has(D.get(w)?.hal)) continue; const dx = w.x + w.kx - x, dz = w.z + w.kz - z, d = Math.hypot(dx, dz); if (d > menzil || d < 0.05) continue; const a = Math.abs(fark(Math.atan2(dx, dz) - yon)); if (a > aci) continue; const p = d + a * 0.8; if (p < enP) { enP = p; en = w; } }
    return en && N.acik(x, z, en.x + en.kx, en.z + en.kz) ? en : null; // arada duvar yok
  }
  function vur(x, z, yon) { const w = hedef(x, z, yon); if (!w) return null; const a = Math.atan2(w.x + w.kx - x, w.z + w.kz - z); O.x = x; O.z = z; if (!dusur(w, a)) return null; gorenler(w); return w; }

  // ---------------------------------------------------------------- yakındaki yayaların hızı (vuruş buna göre yetişir)
  const H = new Map(); // yaya → { x, z, vx, vz, n }
  function hizOlc(dt) {
    if (dt > 0) for (const w of N.yayalar) {
      const x = w.x + w.kx, z = w.z + w.kz; if (w.gizli || Math.abs(x - O.x) > 5 || Math.abs(z - O.z) > 5) { if (H.size) H.delete(w); continue; }
      const h = H.get(w); if (!h || Math.hypot(x - h.x, z - h.z) > 0.6) { H.set(w, { x, z, vx: 0, vz: 0, n: 0 }); continue; } const k = h.n++ ? 1 - Math.exp(-12 * dt) : 1; h.vx += ((x - h.x) / dt - h.vx) * k; h.vz += ((z - h.z) / dt - h.vz) * k; h.x = x; h.z = z;
    }
  }
  const uzaklasma = (w, x, z) => { const h = H.get(w); if (!h) return 0; const dx = w.x + w.kx - x, dz = w.z + w.kz - z, d = Math.hypot(dx, dz) || 1; return kis((dx * h.vx + dz * h.vz) / d, -2, 6); }; // + uzaklaşıyor (m/sn)
  // koşup yetişilir mi: kaçan kovalanmaz; arada duvar, direk ya da (kaldırımdaysa) araç caddesi olmamalı
  function yetisir(w, x, z) {
    const dx = w.x + w.kx - x, dz = w.z + w.kz - z, d = Math.hypot(dx, dz), u = uzaklasma(w, x, z); if (d + Math.max(0, u) * 0.37 < 1.26) return true; if (u > KACAN) return false;
    const ux = dx / d, uz = dz / d, yol = ana(x, z); for (let m = 0.35; m < d - 0.6; m += 0.3) if (engelde(x + ux * m, z + uz * m, uz * 0.2, -ux * 0.2) || (!yol && ana(x + ux * m, z + uz * m))) return false; return true;
  }

  // ---------------------------------------------------------------- oyuncu: salondaki duruş ve vuruş, sokakta
  const izin = () => { const c = ctx, k = typeof document === 'undefined' ? null : document.documentElement.classList; return (!c.kip || c.kip.aktifAd === 'yaya') && !c.boks?.icerde && !c.pasaj?.icerde && !c.zindan?.icerde && !c.yaya?.tepsiAcik && !k?.contains('konusma-acik') && !k?.contains('menu-acik'); };
  const zeminY = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y?.(x, z) ?? 0), kapali = (x, z) => !!ctx.d?.dizin?.icinde?.(x, z) || !!zemin.engelMi?.(x, z) || !!ctx.santiye?.yayaEngelMi?.(x, z, 0.3);
  const engelde = (x, z, ox, oz) => kapali(x, z) || kapali(x + ox, z + oz) || kapali(x - ox, z - oz); // gövdenin ortası ve iki omzu
  let P = null; const cikti = { x: 0, y: 0, z: 0, yon: 0, opts: { hiz: 0, boks: null, yumruk: false, zeminY, kosuyor: false, girdi: undefined, hedef: 0, fark: 0, adimCb: (k) => ctx.ses?.adimSesi?.(k) } };
  // baktığı yönde m kadar gider; duvara, direğe, (kaldırımdaysa) caddeye girmez, koşarken önüne çıkanın yanından geçer. Gidemediyse false
  function yuru(b, m, dolan, dt) {
    if (Math.abs(m) < 1e-5) return true; const L = Math.abs(m), ic = kapali(b.x, b.z), yol = ana(b.x, b.z); let oldu = false;
    for (const a of dolan ? [0, 0.5, -0.5, 1, -1] : [0]) { const ux = Math.sin(b.yon + a) * Math.sign(m), uz = Math.cos(b.yon + a) * Math.sign(m), x = b.x + ux * L, z = b.z + uz * L; if ((!ic && (kapali(x + ux * 0.3, z + uz * 0.3) || engelde(x, z, uz * 0.2, -ux * 0.2) || (a && kapali(x + Math.sin(b.yon) * 0.25, z + Math.cos(b.yon) * 0.25)))) || (!yol && ana(x + ux * 0.2, z + uz * 0.2))) continue; b.x = x; b.z = z; oldu = true; break; }
    const e = aracEngelCoz(b.x, P.y, b.z, 0.32, ctx.d?.araba?.grup ?? null); if (e?.carpti && !kapali(e.x, e.z)) { b.x = e.x; b.z = e.z; } const c = canliIt(b.x, b.z, 0.26); if (c) { const dx = c[0] - b.x, dz = c[1] - b.z, g = Math.min(1, (2 * dt) / (Math.hypot(dx, dz) || 1)), x = b.x + dx * g, z = b.z + dz * g; if (!kapali(x, z)) { b.x = x; b.z = z; } } return oldu; // insana girdiyse yumuşakça ayrılır
  }
  function yayaKare(dt, k) { // null: yürüme kendi işini yapar
    if (P && Math.hypot(k.x - P.b.x, k.z - P.b.z) > 0.3) P = null; // bu arada ışınlandı, arabaya bindi, konuştu: eski duruş sürmez
    const bas = !!ctx.girdi?.tusuAldi?.(TUS); if (!P && !(bas && !k.havada && izin())) return null; if (dt <= 0) return P ? cikti : null; dt = Math.min(dt, 0.05);
    if (!P) { P = { b: boksor(k.x, k.z, k.yon), y: k.y, v: Math.min(3.4, k.hiz ?? 0), t: 0, dur: 0, yol: 0, bos: 0, el: 'l', sira: 0, kos: -1, takil: 0, bosa: false }; } // dur, yol: duruşta geçen süre ve alınan yol; kos: koşunun süresi (-1: koşmuyor); bosa: hedefsiz vuruş
    const b = P.b; P.t += dt; if (!izin()) { P = null; return null; } if (bas && P.kos < 0) P.sira = 0.3;
    // hedef: önündeki yaya; koşarken ve vururken aynı yayada kalır
    const E = b.eylem, suren = () => E.l ?? E.r; if (P.bosa && !suren()) P.bosa = false; let w = P.bosa ? null : (P.kos >= 0 || suren()) && P.w && !P.w.gizli ? P.w : (P.w = hedef(b.x, b.z, P.t < 0.05 ? k.yon : b.yon, TUT, 1.35)); if (w && YERDE.has(D.get(w)?.hal)) w = P.w = null;
    const tx = w ? w.x + w.kx : 0, tz = w ? w.z + w.kz : 0; let d = w ? Math.hypot(tx - b.x, tz - b.z) : 0; const u = w ? uzaklasma(w, b.x, b.z) : 0, el = P.el === 'l' ? 'r' : 'l', yakla = (V) => V.yak + 0.02;
    const basla = () => { const ad = siradaki(b, el); P.el = el; P.sira = 0; P.bos = 0; P.kos = -1; vurusBasla(b, ad, Math.max(VURUS[ad].hz, HAZIR - P.dur)); ses?.savur?.(0.6); };
    const uzak = () => { const V = VURUS[siradaki(b, el)], T = Math.max(V.hz, HAZIR - P.dur) + V.v, h = H.get(w); return Math.hypot(tx + (h?.vx ?? 0) * T - b.x, tz + (h?.vz ?? 0) * T - b.z) - Math.max(PAY, (P.v * P.v) / 24) - yakla(V) - 0.08; }; // şimdi vurursa temas anında menzilden ne kadar uzakta kalır (≤ 0: değer)
    if (P.kos >= 0) { P.kos += dt; if (!w || d > 2.9 || P.kos > PES || P.takil > 0.15 || u > KACAN + 0.6) { P.bosa = true; w = P.w = null; d = 0; basla(); } else if (uzak() <= 0 && P.v < GIRIS + 0.15) basla(); } // yetişemedi: boşa vurur
    else if (P.sira > 0) { if (!vurabilir(b, el)) P.sira -= dt; else if (w && uzak() > 0 && yetisir(w, b.x, b.z)) { if (!suren()) { P.kos = P.takil = P.sira = P.bos = 0; } } else basla(); }
    const kosu = P.kos >= 0, yeni = E.l && !E.l.vurdu ? E.l : E.r && !E.r.vurdu ? E.r : null; if (kosu) P.dur = P.yol = 0; else P.dur += dt;
    let sap = 0; if (w && d > 0.05) { sap = fark(Math.atan2(tx - b.x, tz - b.z) - b.yon); const a = kis(sap * (1 - Math.exp(-14 * dt)), -10 * dt, 10 * dt); b.yon += a; sap -= a; }
    // hız: koşarken yetişir, dibinde yavaşlar; vururken temas anında kol boyunda kalacak kadar oynar; sonra durur. İç içe girmez
    let hv = 0, iv = 12; if (kosu) { hv = (uzak() < 0.2 ? GIRIS : KOS) * Math.max(0, Math.cos(sap)); iv = 9; } else if (w && yeni) { const V = VURUS[yeni.ad]; hv = u + (d - yakla(V)) / Math.max(0.06, V.v - yeni.t); hv = hv > 0 ? (P.yol < PAY - P.v * P.v / 24 && P.dur < 0.25 ? Math.min(hv, 1.4) : 0) : P.yol > -PAY ? Math.max(hv, -1.2) : 0; }
    P.v += kis(hv - P.v, -iv * dt, iv * dt); let m = P.v * dt; if (w && !kosu && !yeni && d < 0.95) m = Math.min(m, 0); if (w && d < 0.7) m = Math.min(m, -Math.min(0.7 - d, 0.6 * dt)); if (!kosu) P.yol += m;
    if (yuru(b, m, kosu, dt)) P.takil = 0; else { P.takil += dt; P.v *= 0.5; }
    if (w) { const n = b.nisan; n.var = true; n.x = tx; n.z = tz; n.y = w.y + (kisi(w)?.boy ?? 1.72) - 0.13; n.r = 0.1; } else b.nisan.var = false;
    boksorIlerle(b, dt, (q, a) => { const v = vur(q.x, q.z, q.yon); if (v) { ses?.eldiven?.(kis(a.guc, 0.4, 1), false); if (dugme) try { navigator.vibrate?.(25); } catch { /* titreşim yok */ } } });
    const mesgul = kosu || !!suren(); P.bos = mesgul ? 0 : P.bos + dt; if (!mesgul && P.sira <= 0 && (P.bos > 1.0 || (P.bos > 0.04 && (k.ileri || k.yan)))) { P = null; return null; } // yürümeye basınca hemen bırakır
    P.y += (zeminY(b.x, b.z) - P.y) * Math.min(1, dt * 18); cikti.x = b.x; cikti.z = b.z; cikti.y = P.y; cikti.yon = b.yon; const o = cikti.opts; o.boks = kosu ? null : b; o.hiz = Math.max(0, P.v); o.kosuyor = kosu && P.v > 2.2; o.girdi = kosu ? true : undefined; o.hedef = kosu ? KOS : 0; o.fark = kosu ? sap : 0; return cikti;
  }

  // ---------------------------------------------------------------- telefonda "Vur": yalnız önünde 2 m içinde yaya varken; eylem düğmesinin üstünde
  function dugmeBak() {
    if (typeof document === 'undefined') return; if (!dugme) { if (!document.documentElement.classList.contains('dok-acik')) return; const kutu = document.getElementById('dokSag'); if (!kutu) return; dugme = document.createElement('button'); dugme.type = 'button'; dugme.id = 'dokVur'; dugme.setAttribute('aria-label', 'Yumruk at');
      dugme.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V7.4a1.6 1.6 0 0 1 3.2 0V6.2a1.6 1.6 0 0 1 3.2 0v.8a1.6 1.6 0 0 1 3.2 0v1.2a1.5 1.5 0 0 1 3 0v5.2a6 6 0 0 1-6 6h-1.8a6 6 0 0 1-5.4-3.4L4.6 12.4a1.5 1.5 0 0 1 2.4-1.8z M10.2 7.4v3.2 M13.4 7v3.6 M16.6 8.2v2.6"/></svg><span>Vur</span>';
      dugme.style.cssText = 'grid-area:auto;position:absolute;right:0;bottom:100%;margin-bottom:10px;display:none'; dugme.addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.girdi?.basildi?.add(TUS); dugme.classList.add('etkin'); setTimeout(() => dugme.classList.remove('etkin'), 140); }); kutu.appendChild(dugme); }
    const k = ctx.kip?.konum?.(), w = k && izin() ? hedef(k.x, k.z, k.yon, YAKIN, 1.2) : null, var_ = !!w && yetisir(w, k.x, k.z); dugSon = var_ ? 0 : dugSon + 0.15; const ac = !!k && izin() && dugSon < 0.5; if (ac !== dugAcik) { dugAcik = ac; dugme.style.display = ac ? 'flex' : 'none'; }
  }

  return { mod, vur, hedef, yetisir, yayaKare, halleri: D, get vuruyor() { return !!P; } };
}
