// Kasaba araçlarının yol tutuşu: Surus sınıfına dokunmadan, seçili aracın sürüş nesnesine takılan dört ayrı yay.
// Her teker kendi altındaki görünen zemine basar; lastiğin yuvarlaklığı hesaba katılır (kaldırım kenarına gelince teker
// kenara dayanır, üstüne yuvarlanarak çıkar, inerken önce burun sonra kuyruk iner). Araç türüne göre yay sertliği, sönüm,
// viraj demiri ve ağırlık merkezi ayrıdır: minibüs yaylanır ve yatar, spor araba sert ve alçaktır.
// Karda ve çamurda: arkadan itişli araç gazda arkasını savurur, alçak araç derin karda daha çok zorlanır.
// Olaylar (ses ve sarsıntı için): 'cik' (kaldırıma çıkış), 'in' (iniş), 'vur' (yay sonuna dayanma); siddet 0..1.
import { AraziSurus } from './surus.js';

// f: gövde yaylanması (Hz), z: sönüm oranı, v: viraj demiri (yay sertliğine oran), h: ağırlık merkezi (m), it: itiş, kar: derin kar direnci, cm / cd: çamurda tutunma ve direnç
const TUR = {
  sedan:     { f: 1.50, z: 0.42, v: 0.38, h: 0.50, it: 'on', kar: 0.55, cm: 0.30, cd: 0.42 },
  taksi:     { f: 1.45, z: 0.40, v: 0.36, h: 0.50, it: 'on', kar: 0.55, cm: 0.30, cd: 0.42 },
  station:   { f: 1.36, z: 0.34, v: 0.28, h: 0.52, it: 'arka', kar: 0.52, cm: 0.29, cd: 0.42 },
  hatchback: { f: 1.62, z: 0.44, v: 0.42, h: 0.50, it: 'on', kar: 0.58, cm: 0.30, cd: 0.43 },
  sportif:   { f: 1.85, z: 0.50, v: 0.62, h: 0.47, it: 'on', kar: 0.70, cm: 0.27, cd: 0.50 },
  makam:     { f: 1.42, z: 0.46, v: 0.46, h: 0.50, it: 'on', kar: 0.60, cm: 0.29, cd: 0.44 },
  suv:       { f: 1.48, z: 0.43, v: 0.48, h: 0.60, it: 'dort', kar: 0.45, cm: 0.37, cd: 0.34 },
  luks:      { f: 1.90, z: 0.52, v: 0.70, h: 0.44, it: 'arka', kar: 0.75, cm: 0.24, cd: 0.56 },
  buyuksuv:  { f: 1.44, z: 0.50, v: 0.60, h: 0.66, it: 'dort', kar: 0.37, cm: 0.42, cd: 0.30 },
  spor:      { f: 2.05, z: 0.52, v: 0.75, h: 0.42, it: 'arka', kar: 0.85, cm: 0.22, cd: 0.62 },
  pikap:     { f: 1.62, z: 0.40, v: 0.36, h: 0.66, it: 'dort', kar: 0.36, cm: 0.44, cd: 0.28 },
  kamyonet:  { f: 1.78, z: 0.34, v: 0.30, h: 0.62, it: 'arka', kar: 0.48, cm: 0.33, cd: 0.38 },
  panelvan:  { f: 1.50, z: 0.38, v: 0.34, h: 0.90, it: 'on', kar: 0.55, cm: 0.28, cd: 0.44 },
  minibus:   { f: 1.38, z: 0.38, v: 0.34, h: 1.00, it: 'arka', kar: 0.50, cm: 0.30, cd: 0.40 },
  kamyon:    { f: 1.52, z: 0.36, v: 0.36, h: 0.95, it: 'arka', kar: 0.42, cm: 0.35, cd: 0.34, depo: 3 },   // depo: yakıt deposu, otomobilin kaç katı
  otobus:    { f: 1.12, z: 0.44, v: 0.46, h: 1.10, it: 'arka', kar: 0.52, cm: 0.27, cd: 0.46, depo: 5 },
};
export const yayliMi = (tur) => !!TUR[tur];

// Yaya araca nereden biner: uzun araçta (otobüs, kamyon) gövde ekseninin oyuncuya en yakın yeri, öbür araçlarda aracın ortası.
// Yoksa 13 metrelik otobüsün ön kapısında "Arabaya bin" yazısı çıkmıyor.
export function binisYeri(s, px, pz) {
  const k = (s.oz?.burun ?? 0) - 2.2; if (!(k > 0.8)) return s;
  const fx = Math.sin(s.yon), fz = Math.cos(s.yon), t = Math.min(k, Math.max(-k, (px - s.x) * fx + (pz - s.z) * fz));
  return { x: s.x + fx * t, z: s.z + fz * t };
}


// tekerlerin yeri [[x, z] ×4: sol ön, sağ ön, sol arka, sağ arka]; model vermiyorsa ön miller ve dingil aralığından
function noktalar(m) {
  if (m?.tekerNoktalari?.length === 4) return m.tekerNoktalari.map(([x, z]) => [x, z]);
  const o = (m?.onlar ?? []).map((k) => [k.position.x, k.position.z]).sort((a, b) => b[0] - a[0]), aks = m?.surusAyar?.aks ?? 2.6;
  return o.length === 2 ? [o[0], o[1], [o[0][0], o[0][1] - aks], [o[1][0], o[1][1] - aks]] : null;
}

// Uzun araç (kamyon, otobüs): gövdenin yanı ve kuyruğu bina köşesinin içinden geçmesin (Surus yalnız gidiş yönündeki üç noktaya bakar).
// once: bu kareden önceki yer. Önceki yer de doluysa (içeride doğduysa) karışmaz, araç kilitlenmez. Yalnız binaya bakılır; direk ve çit öndeki noktalara kalır.
function yanDolu(s, B, E, x, z, yon) { // 0: boş, 1: sol yan, -1: sağ yan, 2: ikisi
  const sn = Math.sin(yon), cs = Math.cos(yon), boy = B - 0.3, n = Math.ceil(2 * boy / 0.85); let sol = 0, sag = 0;
  for (let i = 0; i <= n; i++) {
    const u = -boy + (2 * boy * i) / n, ox = x + sn * u, oz = z + cs * u;
    if (!sol && s.dizin.icinde(ox + cs * E, oz - sn * E)) sol = 1;
    if (!sag && s.dizin.icinde(ox - cs * E, oz + sn * E)) sag = 1;
    if (sol && sag) return 2;
  }
  return sol - sag;
}
function yanDuvar(s, once, B, E) {
  const y = yanDolu(s, B, E, s.x, s.z, s.yon); if (!y || yanDolu(s, B, E, once.x, once.z, once.yon)) return false;
  if (y !== 2) { // köşeye sürtünerek kayar
    const cs = Math.cos(s.yon), sn = Math.sin(s.yon);
    for (let k = 0.04; k < 0.11; k += 0.06) { const x = s.x - cs * y * k, z = s.z + sn * y * k; if (!yanDolu(s, B, E, x, z, s.yon)) { s.x = x; s.z = z; s.hiz *= 0.96; return false; } }
  }
  const v = Math.abs(s.hiz); if (v > 3) s.sonDarbe = Math.max(s.sonDarbe, Math.min(1.5, v / 6)); // dayandı: önceki yerde durur
  s.x = once.x; s.z = once.z; s.yon = once.yon; s.hiz *= -0.12; s.yanalHiz = 0; s.yawHiz = 0; return true;
}
// Dar yerde iki yanından sıkışan araç kilitlenmesin: aynı yerde uzun süre dayanınca (geri viteste 1,2 sn, ileri 5 sn) koruma 2 sn bırakır
function yanKoru(s, k, dt, once, B, E) {
  if (k.serbest > 0) { k.serbest -= dt; return; }
  const geri = s.hiz < 0;
  if (yanDuvar(s, once, B, E)) { if (Math.hypot(s.x - k.x, s.z - k.z) > 0.7) { k.x = s.x; k.z = s.z; k.sure = 0; } k.son = 0.4; k.geri = geri; }
  if ((k.son -= dt) > 0) { k.sure += dt; if (k.sure > (k.geri ? 1.2 : 5)) { k.serbest = 2; k.sure = 0; } }
}

export function aracSurusKur() {
  let bag = null; // { s, model, T, oz, R }
  const olaylar = [];

  function coz() {
    if (!bag) return;
    Object.assign(bag.s.oz, bag.esas); delete bag.s._suspansiyon; bag.s.tk = null; bag = null;
  }

  function bagla(s, model, tur) {
    coz();
    const T = TUR[tur], N = T && noktalar(model); if (!N) return false;
    const w = 2 * Math.PI * T.f, yay = w * w / 4, sonum = 2 * T.z * w / 4, R = model.tekerYaricap ?? model.surusAyar?.tekerYaricap ?? 0.33;
    const zc = (N[0][1] + N[2][1]) / 2; // ağırlık merkezi: iki dingilin ortası
    const aks = Math.abs(N[0][1] - N[2][1]), iz = Math.abs(N[0][0]) + Math.abs(N[1][0]);
    const oz = {
      tekerler: N.map(([x, z]) => [x, z - zc]), R, yay, sonum, sonumSinir: 2.8, viraj: yay * T.v, sarkma: Math.min(0.13, 9.81 / (4 * yay) + 0.012), sikisma: 0.12, tampon: 230,
      lastikSure: 0.022, basEsik: 0.2, basCikis: 1.2, Ip: Math.max(1.2, aks * aks * 0.26), Ir: Math.max(0.34, iz * iz * 0.165), hAgirlik: T.h, batma: 0.34,
    };
    const esas = { cekis: s.oz.cekis, camurMu: s.oz.camurMu, camurDirenc: s.oz.camurDirenc, kazmaCeza: s.oz.kazmaCeza, karDirenc: s.oz.karDirenc, karKayip: s.oz.karKayip };
    bag = { s, model, T, oz, R, zc, esas, x: Infinity, z: Infinity, yon: 0, izler: N.map(() => ({ y: null, tirman: 0, in: 0, havada: false })), sonOlay: 0, once: { x: 0, z: 0, yon: 0 }, yan: { x: 1e9, z: 0, sure: 0, son: 0, serbest: 0, geri: false } };
    // karda: yol dışında derin karın direnci ve lastiğin tutunma kaybı (surus.js bu ayarları okur)
    s.oz.karDirenc = T.kar; s.oz.karKayip = T.it === 'dort' ? 0.37 : 0.45; s.oz.camurMu = T.cm; s.oz.camurDirenc = T.cd; s.oz.kazmaCeza = 0.28;
    // çekiş sınırı: motorun çekişi yalnız itilen tekerlerden geçer; kuru yolda yeter, karda ve çamurda patinaj başlar
    bag.cekis = Math.max(T.it === 'dort' ? 9 : 7.2, (s.oz.ilkIvme ?? 4.3) * (T.it === 'dort' ? 1.75 : T.it === 'arka' ? 1.22 : 1.34));
    s._suspansiyon = (dt, ivme, yanalIvme) => yayla(dt, ivme, yanalIvme);
    otur();
    return true;
  }

  const ham = (x, z) => { const Z = bag.s.zemin; return Z.gorunurY ? Z.gorunurY(x, z) : Z.yuzeyY ? Z.yuzeyY(x, z) : Z.yolY(x, z); };
  // lastiğin değdiği yükseklik: tekerin altındaki değil, yuvarlak lastiğe en önce dokunan nokta
  let _fx = 0, _fz = 1;
  function zarf(x, z) {
    const h0 = ham(x, z), R = bag.R, u9 = 0.9 * R; let en = h0;
    for (const y of [1, -1]) {
      const h = ham(x + _fx * u9 * y, z + _fz * u9 * y), d = h - h0;
      if (d < 0.03 || d > 0.30) continue; // düz, iniş ya da duvar gibi dik kenar (onu surus.js'teki basamak hesabı karşılar)
      for (let k = 0.75; k > 0.1; k -= 0.15) { const e = ham(x + _fx * k * R * y, z + _fz * k * R * y) + R * (Math.sqrt(1 - k * k) - 1); if (e > en) en = e; }
      const e = h + R * (Math.sqrt(0.19) - 1); if (e > en) en = e;
    }
    return en;
  }

  // araç bir yere konduğunda (garaj, ışınlanma) yaylar dengede başlar
  function otur() {
    const { s, oz, zc } = bag, sn = Math.sin(s.yon), cs = Math.cos(s.yon), X = s.x + sn * zc, Zm = s.z + cs * zc; _fx = sn; _fz = cs;
    s.vy = 0; s.egimHiz = 0; s.yatisHiz = 0; s.darbe = 0; s.havaSure = 0;
    s.tk = oz.tekerler.map(([wx, wz]) => ({ wx, wz, yt: oz.R, c: 0, zY: 0, zYOnce: null, zSuz: null, temas: true, bat: 0, camur: 0, tur: 'asfalt', px: null, pz: 0, yHam: 0, bas: 0 }));
    const y = s.tk.map((t) => zarf(X + sn * t.wz + cs * t.wx, Zm + cs * t.wz - sn * t.wx)), n = oz.tekerler;
    const aci = (d, l) => Math.asin(Math.max(-0.85, Math.min(0.85, d / l))); // yay hesabı teker yüksekliğini sin(açı) ile bulur
    s.egim = aci((y[0] + y[1] - y[2] - y[3]) / 2, n[0][1] - n[2][1]); s.yatis = aci((y[0] + y[2] - y[1] - y[3]) / 2, n[0][0] - n[1][0]);
    // engebede dört teker aynı düzlemde değildir: gövde, en çok sıkışan yay da payının içinde kalacak kadar yukarıdan başlar;
    // yayların ilk sıkışması da yazılır (0 sanılırsa ilk karede dev bir sönüm darbesi arabayı metrelerce fırlatıyordu, kanal #175)
    const orta = (y[0] + y[1] + y[2] + y[3]) / 4, bagY = (t) => orta + t.wz * Math.sin(s.egim) + t.wx * Math.sin(s.yatis);
    const kalk = Math.max(0, Math.max(...s.tk.map((t, i) => y[i] - bagY(t))) - 0.05);
    s.tk.forEach((t, i) => { t.c = Math.max(-oz.sarkma, y[i] - bagY(t) - kalk); });
    s.y = orta + kalk - zc * Math.sin(s.egim); bag.yerV = bag.tos = 0; bag.hiz = s.hiz;
    for (const i of bag.izler) { i.y = null; i.tirman = i.in = i.tirYol = i.inYol = 0; i.havada = false; }
    bag.x = s.x; bag.z = s.z; bag.yon = s.yon;
  }

  function yayla(dt, ivme, yanalIvme) {
    const { s, oz, zc } = bag, v = Math.hypot(s.hiz, s.yanalHiz);
    if (!s.tk || Math.hypot(s.x - bag.x, s.z - bag.z) > 3 + v * dt * 2) otur();
    // AraziSurus'un yay hesabı bu aracın ölçüleriyle ve ağırlık merkezinden çalışır; sürüş ayarları (güç, fren) yerinde kalır.
    // Kare uzunsa (düşük FPS) yol ikiye üçe bölünür: teker kaldırımı tek karede atlamış sayılmaz, gövde fırlamaz.
    const esas = s.oz, x = s.x, z = s.z, yon = s.yon, n = Math.min(3, Math.max(1, Math.round(dt * 55))); let dy = yon - bag.yon; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI;
    s.oz = oz; s.y += zc * Math.sin(s.egim);
    try {
      for (let i = 1; i <= n; i++) {
        const t = i / n; s.yon = yon - dy * (1 - t); _fx = Math.sin(s.yon); _fz = Math.cos(s.yon);
        s.x = bag.x + (x - bag.x) * t + _fx * zc; s.z = bag.z + (z - bag.z) * t + _fz * zc;
        AraziSurus.prototype._suspansiyon.call(s, dt / n, ivme, yanalIvme, zarf);
        // gövde, altındaki yokuşun kaldırdığından en çok bu kadar hızlı yükselir (dik şevde ve kaya engebede yay fırlatmasın)
        const k = s.tk, eg = (k[0].zY + k[1].zY - k[2].zY - k[3].zY) / 2 / (k[0].wz - k[2].wz), yv = s.temas ? Math.max(0, s.hiz * eg) : 0;
        bag.yerV += (yv - bag.yerV) * (yv > bag.yerV ? 1 : 1 - Math.exp(-dt / n / 0.12));
        s.vy = Math.min(s.vy, Math.min(bag.yerV, Math.abs(s.hiz) * 0.45) + 1.5); s.egimHiz = Math.max(-3, Math.min(3, s.egimHiz)); s.yatisHiz = Math.max(-3, Math.min(3, s.yatisHiz));
      }
    } finally { s.oz = esas; s.x = x; s.z = z; s.yon = yon; s.y -= zc * Math.sin(s.egim); }
    // duvara ya da şeve toslayıp bir karede durduysa (surus.js çarpma hesabı) gövde de durur: burnu kalkıp havalanmaz
    if (Math.abs(bag.hiz) - Math.abs(s.hiz) > 3.5) { s.vy = Math.min(s.vy, 0.3); s.egimHiz *= 0.25; s.yatisHiz *= 0.25; bag.yerV = 0; bag.tos = 0.35; }
    if (bag.tos > 0) { bag.tos -= dt; s.vy = Math.min(s.vy, 0.5); s.egimHiz = Math.max(-0.6, Math.min(0.6, s.egimHiz)); }
    bag.hiz = s.hiz;
    bag.x = x; bag.z = z; bag.yon = yon;
    s.zeminEgim = s.egim; s.zeminYatis = s.yatis; s.suspEgim = s.suspYatis = 0;
    // kaldırım, tümsek ve çukur kenarı: tekerin kısa yolda aldığı yükseklik
    bag.sonOlay = Math.max(0, bag.sonOlay - dt);
    const yol = Math.max(0.004, v * dt);
    for (let i = 0; i < 4; i++) {
      const t = s.tk[i], k = bag.izler[i], y = t.yHam, dy = k.y === null ? 0 : y - k.y, eg = dy / yol; k.y = y;
      // burnun önüne dik şev geldi (kaldırım değil, gövdenin eğiminden de çok daha dik): tampon toprağa dayanır, araba hız keser
      const dik = eg - Math.tan(s.egim) * Math.sign(s.hiz) - 0.4;
      if (dik > 0 && k.tirman > 0.2 && (i < 2) === (s.hiz > 0) && v > 3) { const q = Math.exp(-dt * 9 * Math.min(1.2, dik + 0.3)); s.hiz *= q; bag.yerV *= q; if (s.vy > 0) s.vy *= q; s.sonDarbe = Math.max(s.sonDarbe, Math.min(1, dik)); }
      if (eg > 0.22 && dy < 0.5) { k.tirman += dy; k.tirYol = (k.tirYol ?? 0) + yol; }
      else if (k.tirman > 0) {
        // kaldırım kenarı bir teker boyunda çıkılır ve yokuşun kendi payından yüksektir; daha uzunu yokuştur, şev değilse çarpma sayılmaz
        // (engebeli, dik toprak köy yolunda boş yolda sarsılıp yavaşlıyordu)
        const kenar = k.tirman - Math.max(0, Math.tan(s.egim) * Math.sign(s.hiz)) * k.tirYol;
        if (kenar > 0.05 && (k.tirYol < 0.9 || k.tirman > k.tirYol * 0.5)) {
          const g = Math.min(1, kenar / 0.15), sid = g * Math.min(1, 0.18 + v / 9);
          s.hiz -= Math.sign(s.hiz) * Math.min(Math.abs(s.hiz) * 0.05, 0.4) * g; // lastik kenara çarpar: küçük hız kaybı
          olaylar.push({ tur: 'cik', siddet: sid, teker: i }); if (sid > 0.5 && v > 5) s.sonDarbe = Math.max(s.sonDarbe, sid * 0.75);
        }
        k.tirman = k.tirYol = 0;
      }
      if (eg < -0.22 && dy > -0.6) { k.in -= dy; k.inYol = (k.inYol ?? 0) + yol; }
      else if (k.in > 0) { if (k.in - Math.max(0, -Math.tan(s.egim) * Math.sign(s.hiz)) * k.inYol > 0.05 && k.inYol < 0.9) olaylar.push({ tur: 'in', siddet: Math.min(1, k.in / 0.18) * Math.min(1, 0.2 + v / 10), teker: i }); k.in = k.inYol = 0; }
    }
    if (s.darbe > 0.05 && bag.sonOlay === 0) { olaylar.push({ tur: 'vur', siddet: s.darbe }); bag.sonOlay = 0.18; }
    s.darbe = 0;
  }

  return {
    get bagli() { return !!bag; }, get ayar() { return bag; },
    coz,
    // s: Surus, model: araç modeli. Sürüşü ilerletir; bu karedeki olayları döndürür (dizi bir sonraki çağrıda boşalır)
    guncelle(dt, s, model, tur, girdi) {
      olaylar.length = 0;
      if (!bag || bag.s !== s || bag.model !== model) { if (!yayliMi(tur) || !bagla(s, model, tur)) { coz(); s.guncelle(dt, girdi); return olaylar; } }
      s.oz.cekis = bag.cekis * (s.zeminTur === 'asfalt' ? 1 - 0.32 * (s.zemin.hava?.kar ?? 0) : 1); // karlı asfaltta kalkış ağırdır, teker boşa döner
      const once = bag.once, yakit0 = s.yakit; once.x = s.x; once.z = s.z; once.yon = s.yon;
      s.guncelle(dt, girdi);
      if (bag.T.depo) { // kamyon ve otobüs: büyük depo, uzun gövde
        if (s.yakit < yakit0) s.yakit = yakit0 - (yakit0 - s.yakit) / bag.T.depo;
        yanKoru(s, bag.yan, dt, once, s.oz.burun, s.oz.yariEn);
      }
      // kaygan zeminde itiş: arkadan itişte patinaj arkayı dışarı atar (gaz kesince toplar), dört çeker düzgün çeker
      const v = Math.abs(s.hiz), kaygan = Math.max(0, 0.86 - s.mu);
      if (bag.T.it === 'arka' && s.patinaj > 0.08 && v > 1.2 && kaygan > 0 && Math.abs(s.dir) > 0.03) {
        const k = Math.sign(s.dir) * s.patinaj * Math.min(1, kaygan * 2.2) * Math.min(1, Math.abs(s.dir) * 6) * Math.min(1, v / 4);
        s.yawHiz += k * 2.6 * dt; s.yanalHiz -= k * 5.5 * dt;
      }
      return olaylar;
    },
  };
}
