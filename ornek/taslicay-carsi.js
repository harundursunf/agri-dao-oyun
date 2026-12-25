// Taşlıçay çarşısının büyük binaları: Mareşal Fevzi Çakmak Caddesi'nin iki yanı ve refüjlü yolun başı. Kodla çizim, grup adı 'taslicay_carsi'.
//   CARSI_YER; carsiVeri(sehir): binaları yeriyle bulur (numarayla değil), mahalle kutusunu alçaltır; tabanı, çarpışması, dükkânı ve kat bilgisi durur.
//   carsiVeri ilce-cadde.js'ten SONRA çağrılmalı (kaldırım köşeleri itiyor). carsiBos(x, z): ot, kaya, ağaç konmaz. carsiKur(zemin, { mobil }) → { grup, geceAyarla, sayi }.
// Dükkânlı binada zemin kat (vitrin, kepenk, tabela) oyunun kendi çizimidir; bu dosya 1. kattan yukarısını çizer. carsiVeri çağrılmadıysa (studyo) zemin katı
// da sade biçimde kendisi çizer. Pencereler bina-cephe.js'in gölgelendiricisinde boyanır (üçgensiz, gece ışıklı).
// Kaynak: taban uydudan (mahalle verisi), cephe kullanıcının havadan çekilmiş iki videosundan (yalnız bakıldı). Yazı ve işletme adı yok.
// Tahmin olanlar (videoda görünmüyor): caddenin güneybatı yanındaki binaların CADDEYE bakan yüzü (kule, ikiUc, ikiRenk, bej, pembe), her binanın arka yüzleri, kapı
//   yerleri, kat yüksekliği (3–3,3 m), okulun ve kamu yapısının doğu ve kuzey yüzleri, beyaz düz damlının kuzey ve doğu yüzü. Tahmin yüzler tabloda `T` ile işaretli.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Toplayici, alan, halkaKay, tabanOlcu } from './bina.js';
import { TIP, kodUV, cepheKayit, cepheMalzemesi, cepheDerinlik } from './bina-cephe.js';
import { cizilendeYuru, katiEkle } from './taslicay-yuru.js';
import { kaldirimRampa } from './taslicay-rampa.js';

export const CARSI_YER = [{ ad: 'Çarşı', x: -190, z: -330, r: 700 }, { ad: 'Çarşı', x: 60, z: -40, r: 700 }];
const PAY = 0.05; // duvarlar tabandan bu kadar dışarıda: alttaki alçak kutu görünmesin
const BEYAZ = '#f1efe9', KAHVE = '#5a3f30', BETON = '#b7b2a7', KOYU = '#2c2f33', KIRMIZI = '#9b2430';
const T = 1; // tahmin işareti: `T` yazan bölüm videoda görünmüyor (çizimi değiştirmez)

const RENK = new Map(), rk = (h) => { let c = RENK.get(h); if (!c) RENK.set(h, (c = new THREE.Color(h))); return c; };
const ONY = 1, UST = 2, ALT = 4, SOL = 8, SAG = 16, ARKA = 32, KAPAK = ONY | UST | SOL | SAG, HEPSI = KAPAK | ALT;

// ---------- çizici ----------
// Kenar k: tabanın k → k+1 kenarı (veri sırası); s dışarıdan bakana göre soldan sağa, o dışarı doğru artar.
class Ev {
  constructor(t, zemin, B, taban, mobil, studyo) {
    const p = halkaKay(taban, -PAY), n = p.length / 2, ters = alan(taban) > 0; let yMin = Infinity, yMax = -Infinity;
    for (let i = 0; i < taban.length; i += 2) { const y = zemin.y(taban[i], taban[i + 1]); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
    Object.assign(this, { t, zemin, B, p, mobil, studyo, yMin, yMax, kati: [], yuru: [] }); // kati: içinden geçilmeyen parçalar, yuru: üstünde yürünen kutular
    this.taban = yMin - 0.6;
    this.E = Array.from({ length: n }, (_, i) => { const j = (i + 1) % n, [a, b] = ters ? [j, i] : [i, j], ax = p[a * 2], az = p[a * 2 + 1], bx = p[b * 2], bz = p[b * 2 + 1], L = Math.hypot(bx - ax, bz - az) || 1, ex = (bx - ax) / L, ez = (bz - az) / L; return { ax, az, L, ex, ez, nx: -ez, nz: ex }; });
    this.kot = yMax; // bina.js ile aynı kural
    if (B.onKot) { const e = this.E[B.on]; this.kot = (zemin.y(e.ax, e.az) + zemin.y(e.ax + e.ex * e.L, e.az + e.ez * e.L)) / 2; }
    this.H = B.H ?? 3; this.n = B.n; this.y0 = this.kot + (B.y0 ?? 3.8); this.yE = this.y0 + this.n * this.H + (B.sacak ?? 0.25);
  }
  engel(E, s0, o0, s1, o1, r = 0.1) { this.kati.push([...this.yer(E, s0, o0), ...this.yer(E, s1, o1), r]); }
  yer(E, s, o) { return [E.ax + E.ex * s + E.nx * o, E.az + E.ez * s + E.nz * o]; }
  nokta(E, s, o, y, c, tip) { const k = kodUV(0, s, tip, 0, 5); return this.t.nokta(E.ax + E.ex * s + E.nx * o, y, E.az + E.ez * s + E.nz * o, c, k[0], k[1]); }
  // düşey duvar; pen: { c, W, H, alt, katY, kot, cer, stil }: tek pencere sütunu, gölgelendiricide boyanır. y1 dizi ise [sol, sağ] (eğik üst)
  duvar(E, s0, s1, y0, y1, renk, pen = null, o = 0) {
    const [ya, yb] = Array.isArray(y1) ? y1 : [y1, y1]; if (s1 - s0 < 0.02 || Math.max(ya, yb) - y0 < 0.02) return;
    const { t } = this, c = rk(renk); let K = 0, s_ = 0, ky = 0, nB = 0;
    if (pen) { const P = pen.W + 0.5; K = cepheKayit({ P, W: pen.W, H: pen.H, alt: pen.alt, katY: pen.katY, zY: 0.5, bAr: 1, cerceve: pen.cer ?? BEYAZ, stil: pen.stil ?? 0 }); s_ = pen.c - P / 2; ky = pen.kot; nB = 1; }
    const p = (s, y) => { const k = kodUV(K, s - s_, TIP.SIVA, nB, pen ? Math.max(0.46, y - ky + 0.5) : 5), [x, z] = this.yer(E, s, o); return t.nokta(x, y, z, c, k[0], k[1]); };
    const a = p(s0, y0), b = p(s1, y0), d = p(s1, yb), e = p(s0, ya); t.ucgen(a, b, d); t.ucgen(a, d, e);
  }
  // kenara hizalı kutu; yuzler: çizilecek yüzler
  kutu(E, s0, s1, o0, o1, y0, y1, renk, yuzler = KAPAK, tip = TIP.SIVA) {
    const { t } = this, c = rk(renk), q = (v, dx, dy, dz) => { const i = v.map(([s, o, y]) => this.nokta(E, s, o, y, c, tip)); t.yonlu(i[0], i[1], i[2], dx, dy, dz); t.yonlu(i[0], i[2], i[3], dx, dy, dz); };
    if (yuzler & ONY) q([[s0, o1, y0], [s1, o1, y0], [s1, o1, y1], [s0, o1, y1]], E.nx, 0, E.nz);
    if (yuzler & ARKA) q([[s0, o0, y0], [s1, o0, y0], [s1, o0, y1], [s0, o0, y1]], -E.nx, 0, -E.nz);
    if (yuzler & UST) q([[s0, o0, y1], [s1, o0, y1], [s1, o1, y1], [s0, o1, y1]], 0, 1, 0);
    if (yuzler & ALT) q([[s0, o0, y0], [s1, o0, y0], [s1, o1, y0], [s0, o1, y0]], 0, -1, 0);
    if (yuzler & SOL) q([[s0, o0, y0], [s0, o1, y0], [s0, o1, y1], [s0, o0, y1]], -E.ex, 0, -E.ez);
    if (yuzler & SAG) q([[s1, o0, y0], [s1, o1, y0], [s1, o1, y1], [s1, o0, y1]], E.ex, 0, E.ez);
  }
  // ---- cephe bölümleri: [en, tür, seçenek]; enler kenar boyuna oranlanır ----
  // tür: d düz · p pencere sütunu (n: sütun sayısı) · l girintili balkon · b çıkma balkon
  // seçenek: r renk, kr kat kat renk, bas/son kat aralığı (dışı `dis` türüyle), o dışarı taşma (alt: taştığı ilk kat), W H alt pencere, cer çerçeve, stil, kork korkuluk rengi, der derinlik, kay kat kayması (m), sove beyaz çerçeve
  yuz(k, bol, ek = {}) {
    const E = this.E[k], { B, n, H, y0, yE } = this, top = bol.reduce((a, b) => a + b[0], 0), f = E.L / top; let s = 0;
    for (const [en, tur = 'd', x = {}] of bol) {
      const s0 = s, s1 = Math.min(E.L, s + en * f); s = s1; const X = { ...B.pen, ...ek, ...x }, o = X.o ?? 0, b0 = X.bas ?? 0, b1 = X.son ?? n, R = (i) => X.kr?.[Math.min(i, X.kr.length - 1)] ?? (i >= b0 && i < b1 ? X.r : ek.r) ?? B.renk;
      let i = 0; while (i < n) { // aynı renk ve türde ardışık katlar tek parça
        const ic = i >= b0 && i < b1; let j = i + 1; while (j < n && R(j) === R(i) && (j >= b0 && j < b1) === ic) j++;
        this.bolum(E, s0, s1, ic ? tur : X.dis ?? 'd', i, j, R(i), X, ic ? o : 0); i = j;
      }
      if (yE > y0 + n * H) this.duvar(E, s0, s1, y0 + n * H, yE, X.rUst ?? R(n - 1), null, b1 === n ? o : 0);
      if (o) { const a = y0 + b0 * H, b = b1 === n ? yE : y0 + b1 * H; this.kutu(E, s0, s1, 0, o, a, b, X.yan ?? R(b1 - 1), SOL | SAG | ALT | (b1 === n ? 0 : UST)); }
    }
    if (B.y0 != null) this.duvar(E, 0, E.L, this.taban, y0, ek.altR ?? B.altR ?? B.renk); else if (this.studyo) this.zeminKat(E, k);
  }
  bolum(E, s0, s1, tur, i, j, renk, X, o) {
    const { H, mobil } = this, ya = this.y0 + i * H, yb = this.y0 + j * H, W = Math.min(X.W ?? 1.3, s1 - s0 - 0.15), pen = { W, H: X.PH ?? 1.4, alt: X.alt ?? 0.9, katY: X.katY ?? H, kot: ya + (X.kay ?? 0), cer: X.cer, stil: X.stil };
    if (tur === 'p') { const n = X.n ?? 1, en = (s1 - s0) / n; for (let q = 0; q < n; q++) { const c = X.yer ? s0 + X.yer[q] * (s1 - s0) : s0 + (q + 0.5) * en, a = X.yer ? (q ? (X.yer[q - 1] + X.yer[q]) / 2 * (s1 - s0) + s0 : s0) : s0 + q * en, b = X.yer ? (q < n - 1 ? (X.yer[q] + X.yer[q + 1]) / 2 * (s1 - s0) + s0 : s1) : a + en;
      if (pen.kot > ya + 0.01) this.duvar(E, a, b, ya, pen.kot, renk, null, o); this.duvar(E, a, b, pen.kot, yb, renk, { ...pen, W: Math.min(W, b - a - 0.1), c }, o);
      if (!mobil && !X.sade) for (let y = pen.kot; y < yb - 1; y += pen.katY) this.cerceve(E, c, W, y + pen.alt, Math.min(pen.H, pen.katY - 0.2 - pen.alt), o, X.sove);
    } }
    else if (tur === 'l') this.loca(E, s0, s1, i, j, renk, X, o);
    else if (tur === 'b') { const c = (s0 + s1) / 2; this.duvar(E, s0, s1, ya, yb, renk, { ...pen, W: Math.min(2.2, s1 - s0 - 0.7), H: 2.1, alt: 0.12, c }, o); for (let q = i; q < j; q++) this.balkon(E, s0 + 0.1, s1 - 0.1, this.y0 + q * H, X.der ?? 1.1, X.kork ?? renk, o); }
    else this.duvar(E, s0, s1, ya, yb, renk, null, o);
  }
  // denizlik ve (sove rengi verilirse) kabarık çerçeve; yalnız bilgisayarda
  cerceve(E, c, W, y, h, o, sove) {
    this.kutu(E, c - W / 2 - 0.1, c + W / 2 + 0.1, o, o + 0.09, y - 0.06, y, '#d9d5cb', KAPAK, TIP.MERMER); if (!sove) return;
    for (const s of [c - W / 2 - 0.16, c + W / 2 + 0.02]) this.kutu(E, s, s + 0.14, o, o + 0.07, y, y + h, sove, ONY | SOL | SAG); this.kutu(E, c - W / 2 - 0.16, c + W / 2 + 0.16, o, o + 0.07, y + h, y + h + 0.18, sove, HEPSI);
  }
  loca(E, s0, s1, i, j, renk, X, o) {
    const { H } = this, der = X.der ?? 1.2, dol = X.dol ?? 1, ya = this.y0 + i * H, yb = this.y0 + j * H, c = (s0 + s1) / 2, kor = X.kork ?? renk, golge = '#' + rk(renk).clone().multiplyScalar(0.7).getHexString();
    this.duvar(E, s0, s1, ya, yb, golge, { W: Math.min(2.2, s1 - s0 - 0.6), H: 2.1, alt: 0.12, katY: H, kot: ya, cer: X.cer, stil: X.stil, c }, o - der);
    const ic = (s, d) => { const v = [[s, o - der, ya], [s, o, ya], [s, o, yb], [s, o - der, yb]].map(([a, b, y]) => this.nokta(E, a, b, y, rk(golge), TIP.SIVA)); this.t.yonlu(v[0], v[1], v[2], E.ex * d, 0, E.ez * d); this.t.yonlu(v[0], v[2], v[3], E.ex * d, 0, E.ez * d); }; ic(s0, 1); ic(s1, -1);
    for (let q = i; q < j; q++) { const y = this.y0 + q * H; this.kutu(E, s0, s1, o - der, o - 0.1, y - 0.14, y + 0.02, BETON, UST | (q > i ? ALT : 0), TIP.BETON); this.kutu(E, s0, s1, o - 0.12, o, y - 0.14, y + dol, kor, ONY | UST | ARKA | ALT); }
    this.kutu(E, s0, s1, o - der, o, yb - 0.24, yb, renk, ONY | ALT);
  }
  balkon(E, s0, s1, y, der, renk, o = 0) {
    const d = o + der; this.kutu(E, s0, s1, o, d, y - 0.15, y + 0.02, BETON, ALT | UST | SOL | SAG, TIP.BETON); this.kutu(E, s0, s1, d - 0.1, d, y - 0.15, y + 0.98, renk, ONY | UST | ARKA);
    for (const s of [s0, s1 - 0.1]) this.kutu(E, s, s + 0.1, o, d - 0.1, y + 0.02, y + 0.98, renk, SOL | SAG | UST);
    if (y - this.zemin.y(...this.yer(E, (s0 + s1) / 2, d)) < 1.9) { this.engel(E, s0, d - 0.05, s1, d - 0.05); for (const s of [s0 + 0.05, s1 - 0.05]) this.engel(E, s, o, s, d - 0.05); } // zemin kat balkonunun içinden geçilmez
  }
  // stüdyo: oyunun zemin katı yokken dükkân bandı (gölgelendiricide boyalı)
  zeminKat(E, k) {
    const { t, kot, y0, B } = this, on = k === B.on, sagir = B.sagir?.includes(k), K = cepheKayit({ P: 3, W: 1.3, H: 1.4, alt: 0.9, katY: 3, zY: 3.8, dukkan: on, bAr: 1, cerceve: BEYAZ, stil: 0 }), n = sagir ? 0 : Math.max(0, Math.floor(E.L / 3)), pay = (E.L - n * 3) / 2, c = rk(sagir ? B.sagirR ?? B.renk : B.zemin ?? B.renk);
    const p = (s, y) => { const u = kodUV(K, s - pay, TIP.SIVA, n, Math.max(-9, y - kot)), [x, z] = this.yer(E, s, 0); return t.nokta(x, y, z, c, u[0], u[1]); }, a = p(0, this.taban), b = p(E.L, this.taban), d = p(E.L, y0), e = p(0, y0); t.ucgen(a, b, d); t.ucgen(a, d, e);
  }
  // ---- çatılar ----
  // sac yüz: [[x, z, y], …] dışbükey
  sac(q, renk, dy = 1, tip = TIP.SAC, dx = 0, dz = 0) { const k = kodUV(0, 40, tip, 0, 5), u = k[0], v = k[1], c = rk(renk), i = q.map(([x, z, y]) => this.t.nokta(x, y, z, c, u, v)); for (let a = 2; a < i.length; a++) this.t.yonlu(i[0], i[a - 1], i[a], dx, dy, dz); }
  uc4(k) { const u = (E, s) => this.yer(E, s, 0), a = this.E[k], b = this.E[(k + 2) % 4]; return [u(a, 0), u(a, a.L), u(b, 0), u(b, b.L)]; } // dört köşeli tabanda beşik için: alınlıklar k ve k + 2 kenarında
  dik(k, a0, a1, b0, b1) { const E = this.E[k]; return [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => this.yer(E, a, -b)); } // kenar k çerçevesinde dikdörtgen: a kenar boyu, b içeri
  fasya(D, y, renk) { // saçak altı ve alın
    const v = D.map((q) => new THREE.Vector2(q[0], q[1])), al = '#' + rk(renk).clone().multiplyScalar(0.55).getHexString(); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v, [])) this.sac([D[a], D[b], D[c]].map((q) => [...q, y - 0.16]), al, -1, TIP.BETON);
    const m = D.reduce((a, q) => [a[0] + q[0] / D.length, a[1] + q[1] / D.length], [0, 0]); D.forEach((a, i) => { const b = D[(i + 1) % D.length]; let nx = b[1] - a[1], nz = a[0] - b[0]; if (nx * ((a[0] + b[0]) / 2 - m[0]) + nz * ((a[1] + b[1]) / 2 - m[1]) < 0) { nx = -nx; nz = -nz; } this.sac([[...a, y - 0.16], [...b, y - 0.16], [...b, y + 0.02], [...a, y + 0.02]], al, 0, TIP.METAL, nx, nz); });
  }
  // kırma çatı: q köşe listesi ya da düz dizi; e: eğim (yükseklik/yatay). Mahya en uzun eksende
  kirma(q, y, e, renk, tas = 0.55) {
    const p = Array.isArray(q[0]) ? q.flat() : q, O = tabanOlcu(p), D0 = halkaKay(p, -tas), D = []; for (let i = 0; i < D0.length; i += 2) D.push([D0[i], D0[i + 1]]);
    const r = (O.aci * Math.PI) / 180, ux = Math.cos(r), uz = Math.sin(r), m = Math.max(0.01, (O.boy - O.en) / 2), h = y + (O.en / 2 + tas) * e, R = [-1, 1].map((s) => [O.cx + ux * m * s, O.cz + uz * m * s, h]);
    const uc = D.map((d) => R[(d[0] - O.cx) * ux + (d[1] - O.cz) * uz > 0 ? 1 : 0]); D.forEach((a, i) => { const j = (i + 1) % D.length, b = D[j]; this.sac(uc[i] === uc[j] ? [[...a, y], [...b, y], uc[i]] : [[...a, y], [...b, y], uc[j], uc[i]], renk); }); this.fasya(D, y, renk); return h;
  }
  // beşik çatı: q0→q1 ve q2→q3 alınlık kenarı; mk mahyanın yeri (0…1), h mahyanın saçaktan yüksekliği
  besik(q, y, h, renk, { alin = BEYAZ, tas = 0.5, uc = 0.3, mk = 0.5, alin2 = alin } = {}) {
    const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], M0 = L(q[0], q[1], mk), M1 = L(q[3], q[2], mk), l = Math.hypot(M1[0] - M0[0], M1[1] - M0[1]) || 1, r = [((M1[0] - M0[0]) / l) * uc, ((M1[1] - M0[1]) / l) * uc], ek = (a, s) => [a[0] + r[0] * s, a[1] + r[1] * s];
    const dis = (a, M) => { const w = Math.hypot(a[0] - M[0], a[1] - M[1]) || 1; return [a[0] + ((a[0] - M[0]) / w) * tas, a[1] + ((a[1] - M[1]) / w) * tas, y - (tas * h) / w]; }, X = [dis(q[0], M0), dis(q[1], M0), dis(q[2], M1), dis(q[3], M1)].map((a, i) => [...ek(a, i < 2 ? -1 : 1), a[2]]), A = [...ek(M0, -1), y + h], B = [...ek(M1, 1), y + h];
    this.sac([X[1], X[2], B, A], renk); this.sac([X[3], X[0], A, B], renk); const al = '#' + rk(renk).clone().multiplyScalar(0.55).getHexString(), in_ = (a) => [a[0], a[1], a[2] - 0.05]; this.sac([X[1], X[2], B, A].map(in_), al, -1, TIP.BETON); this.sac([X[3], X[0], A, B].map(in_), al, -1, TIP.BETON);
    if (alin) this.sac([[...q[0], y], [...q[1], y], [...M0, y + h]], alin, 0, TIP.SIVA, -r[0], -r[1]); if (alin2) this.sac([[...q[2], y], [...q[3], y], [...M1, y + h]], alin2, 0, TIP.SIVA, r[0], r[1]); return y + h;
  }
  // köşeli tabanda beşik: mahya k kenarına koşut, bm içeride; yan duvarlar (kalkan listesi) çatıya kadar yükselir
  ikiEgim(k, bm, e, renk, kalkan, { tas = 0.35, duvarR = this.B.renk } = {}) {
    const E = this.E[k], der = (x, z) => -((x - E.ax) * E.nx + (z - E.az) * E.nz), y = (b) => this.yE + bm * e - Math.abs(b - bm) * e, h = halkaKay(this.p, -tas), D = []; for (let i = 0; i < h.length; i += 2) D.push([h[i], h[i + 1]]);
    for (const yan of [-1, 1]) { const q = []; D.forEach((a, i) => { const c = D[(i + 1) % D.length], ba = der(...a), bc = der(...c); if ((ba - bm) * yan >= 0) q.push([...a, y(ba)]); if ((ba - bm) * (bc - bm) < 0) { const t = (bm - ba) / (bc - ba); q.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, y(bm)]); } }); this.sac(q, renk); this.sac(q.map((v) => [v[0], v[1], v[2] - 0.06]), '#5a2028', -1, TIP.BETON); }
    for (const i of kalkan) { const W = this.E[i], b0 = der(...this.yer(W, 0, 0)), b1 = der(...this.yer(W, W.L, 0)), t = (bm - b0) / (b1 - b0), S = t > 0.01 && t < 0.99 ? [0, t * W.L, W.L] : [0, W.L]; for (let j = 1; j < S.length; j++) { const g = (s) => y(b0 + (b1 - b0) * (s / W.L)); this.duvar(W, S[j - 1], S[j], this.yE - 0.02, [g(S[j - 1]), g(S[j])], Array.isArray(duvarR) ? duvarR[i] : duvarR); } }
    return y(bm);
  }
  // iki renkli kırma: k kenarı boyunca am'de renk değişir
  kirma2(k, a0, am, a1, b0, b1, y, e, r0, r1, tas = 0.55) {
    const A0 = a0 - tas, A1 = a1 + tas, B0 = b0 - tas, B1 = b1 + tas, m = (B0 + B1) / 2, w = (B1 - B0) / 2, h = y + w * e, P = (a, b, yy) => [...this.yer(this.E[k], a, -b), yy];
    this.sac([P(A0, B0, y), P(am, B0, y), P(am, m, h), P(A0 + w, m, h)], r0); this.sac([P(am, B0, y), P(A1, B0, y), P(A1 - w, m, h), P(am, m, h)], r1); this.sac([P(am, B1, y), P(A0, B1, y), P(A0 + w, m, h), P(am, m, h)], r0); this.sac([P(A1, B1, y), P(am, B1, y), P(am, m, h), P(A1 - w, m, h)], r1); this.sac([P(A0, B1, y), P(A0, B0, y), P(A0 + w, m, h)], r0); this.sac([P(A1, B0, y), P(A1, B1, y), P(A1 - w, m, h)], r1);
    this.fasya([P(A0, B0), P(A1, B0), P(A1, B1), P(A0, B1)].map((q) => q.slice(0, 2)), y, r0); return h;
  }
  // ---- ayrıntılar (k kenarının çerçevesinde a, b) ----
  blok(k, a0, a1, b0, b1, y0, y1, renk, tip = TIP.SIVA) { this.kutu(this.E[k], a0, a1, -b1, -b0, y0, y1, renk, KAPAK | ARKA, tip); }
  baca(k, a, b, y0, y1, g = 0.7, renk = '#e6e2da') { this.blok(k, a - g / 2, a + g / 2, b - g / 2, b + g / 2, y0, y1, renk); if (!this.mobil) this.blok(k, a - g / 2 - 0.08, a + g / 2 + 0.08, b - g / 2 - 0.08, b + g / 2 + 0.08, y1, y1 + 0.1, '#8f8b84', TIP.BETON); }
  panel(k, a, b, y) { const P = (da, db, dy) => [...this.yer(this.E[k], a + da, -(b + db)), y + dy]; this.sac([P(-1, -0.5, 0.2), P(1, -0.5, 0.2), P(1, 0.5, 1), P(-1, 0.5, 1)], '#26384a', 1, TIP.METAL); this.sac([P(-1, -0.5, 0.15), P(1, -0.5, 0.15), P(1, 0.5, 0.95), P(-1, 0.5, 0.95)], '#8b8f92', -1, TIP.METAL); this.blok(k, a - 1, a + 1, b + 0.5, b + 1, y + 0.75, y + 1.25, '#eceae4', TIP.METAL); }
  // camlı kapı; sacak: rengi, sutun: iki direk. Kapı eşiği y; önü alçaksa basamak iner
  kapi(k, s, y, { W = 1.6, H = 2.2, renk = '#6b4634', sacak = BETON, der = 1.2, sutun = false, en = W + 1 } = {}) {
    const E = this.E[k]; this.kutu(E, s - W / 2 - 0.1, s + W / 2 + 0.1, 0, 0.07, y, y + H + 0.1, renk, KAPAK, TIP.METAL); for (const [a, b] of [[s - W / 2 + 0.06, s - 0.04], [s + 0.04, s + W / 2 - 0.06]]) this.kutu(E, a, b, 0.07, 0.09, y + 0.75, y + H - 0.1, '#27343f', ONY, TIP.METAL);
    const ys = y + H + 0.35, yer = (o) => this.zemin.y(...this.yer(E, s, o)); this.kutu(E, s - en / 2, s + en / 2, 0, der, ys, ys + 0.18, sacak, HEPSI, TIP.METAL); if (sutun) for (const a of [s - en / 2 + 0.15, s + en / 2 - 0.15]) this.kutu(E, a - 0.1, a + 0.1, der - 0.3, der - 0.1, yer(der) - 0.3, ys, BEYAZ, KAPAK | ARKA), this.engel(E, a, der - 0.2, a, der - 0.2, 0.18);
    for (let i = 0; i < 9; i++) { const o = 1 + i * 0.32, yy = y - 0.01 - i * 0.17, z = yer(o); this.kutu(E, s - W / 2 - 0.4, s + W / 2 + 0.4, i ? o - 0.32 : 0, o, Math.min(z, yy) - 0.3, yy, BETON, KAPAK, TIP.BETON); if (yy - z > 0.45) for (const a of [s - W / 2 - 0.4, s + W / 2 + 0.4]) this.engel(E, a, i ? o - 0.32 : 0, a, o); /* yüksek sahanlığa yandan çıkılmaz */ if (z >= yy - 0.17) break; }
    { const u = [-1, 1].flatMap((a) => [0, 4].map((o) => this.yer(E, s + a * (W / 2 + 0.4), o))), X = u.map((v) => v[0]), Z = u.map((v) => v[1]); this.yuru.push([Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]); }
  }
  // zemin katta açık otopark ya da garaj ağzı: koyu dikdörtgen
  agiz(k, s0, s1, y0, y1, renk = KOYU, o = 0.03) { this.kutu(this.E[k], s0, s1, 0, o, y0, y1, renk, KAPAK, TIP.METAL); }
}

// ---------- binalar ----------
// par: çizim parçası, p: yedek taban ve binayı bulma yeri (uydu + bulvar kaydırması, 23 Aralık 2026), on: dükkân cephesinin kenarı, n: çizilen konut katı, y0: ilk çizilen katın kottan yüksekliği (yoksa dükkân katı 3,8 m)
const p = (n, x = {}) => ['p', { n, ...x }];
const YAPI = [
  // ===== caddenin güneybatı yanı =====
  { ad: 'kamu', par: 0, p: [-260.3, -298.6, -270.5, -289.6, -239.1, -254.3, -232.8, -259.9, -236.6, -264.2, -227.3, -272.4, -252.4, -300.7, -257.9, -295.9],
    n: 4, H: 3.2, y0: 0.2, sacak: 0.4, renk: '#efe9dc', altR: '#a98680', pen: { kr: ['#b5928b', '#b5928b', '#efe9dc'], W: 1.1, PH: 1.35, stil: 1 },
    ciz(C) {
      const G = 1; C.yuz(1, [[5, ...p(2, { o: 0.7 })], [35.5, ...p(12)], [6.7]]); C.yuz(2, [[8.4, ...p(2)]]); C.yuz(4, [[12.4, ...p(3)]]); C.yuz(0, [[13.6, ...p(4, { T })]]); C.yuz(5, [[37.8, ...p(11, { T })]]); C.yuz(6, [[7.3, ...p(2, { T })]]); C.yuz(3, [[5.7, ...p(1, { T })]]); C.yuz(7, [[3.6]]);
      const E = C.E[1]; for (let i = 0; i < 12; i++) { const s = 5 + 35.5 * (i + 0.5) / 12; if (i !== 3) C.agiz(1, s - 0.55, s + 0.55, C.kot - 0.95, C.kot - 0.4); } // bodrum pencereleri
      C.kapi(1, 5 + 35.5 * 3.5 / 12, C.zemin.y(...C.yer(E, 15.3, 0.3)) + 0.05, { W: 1.1, H: 2, sacak: KIRMIZI, der: 0.9 }); C.kapi(4, 6.2, C.kot + 0.15, { W: 2.2, sacak: KIRMIZI, der: 2.2, sutun: true, en: 5 });
      const R = '#8a2433', y = C.yE; C.kirma(C.dik(G, 0, 41.5, 0, 13.6), y, 0.4, R); C.kirma(C.dik(G, 3.6, 41.5, 0, 20.9), y, 0.4, R); C.kirma(C.dik(G, 34, 47.2, 0, 8.4), y, 0.4, R); C.blok(G, 36.5, 41, 8.5, 13, y, y + 5.4, BEYAZ); C.kirma(C.dik(G, 36.5, 41, 8.5, 13), y + 5.4, 0.45, R, 0.4); C.blok(G, 20, 22, 9.5, 11.5, y + 3, y + 5.2, BEYAZ); C.baca(G, 11, 8, y + 2.5, y + 5); C.baca(G, 29, 13, y + 2.5, y + 5);
      if (!C.mobil) for (let s = 0.5; s < 47; s += 0.9) C.kutu(E, s, s + 0.4, 0, 0.18, y - 0.42, y - 0.16, BEYAZ, HEPSI); // saçak altı dişleri
    } },
  { ad: 'bej', par: 0, p: [-223.6, -309.7, -206.1, -327.2, -181.2, -299.8, -196.6, -286.4],
    n: 4, H: 3.2, y0: 0.2, sacak: 0.35, renk: '#dcc79f', altR: '#cdb68b', pen: { W: 1.1, PH: 1.25, cer: KAHVE, stil: 1 },
    ciz(C) {
      const yer = [1.5, 4.6, 7.4, 11.3, 14.8, 18.2, 20.5, 23.8, 27.8, 31.2].map((v) => v / 35.7); C.yuz(3, [[35.7, 'p', { n: 10, yer }]]); C.yuz(2, [[15, ...p(5)], [5.4, ...p(1, { bas: 1 })]]); C.yuz(0, [[24.7, ...p(6, { T })]]); C.yuz(1, [[37, ...p(10, { T })]]);
      for (const s of [15.9, 18.4]) C.agiz(2, s - 1.05, s + 1.05, C.kot - 0.1, C.kot + 2.4, '#3a3532'); // garaj kapıları
      C.kapi(3, 10, C.kot + 0.15, { W: 1.3, renk: KAHVE, sacak: '#cdb68b', der: 1.3 }); C.kapi(1, 18.5, C.kot + 0.15, { W: 1.8, renk: KAHVE, sacak: '#3b2a2a', der: 1.5 });
      const y = C.yE; C.kirma(C.p, y, 0.36, '#46302f'); C.baca(3, 10, 8, y + 2, y + 4.6, 0.9, BEYAZ); C.baca(3, 25, 9, y + 2, y + 4.6, 0.9, BEYAZ); C.baca(3, 18, 5, y + 1.5, y + 2.6, 0.5, BEYAZ);
    } },
  { ad: 'kule', par: 0, p: [-179.1, -276.6, -171.5, -268.3, -158.2, -280.6, -165.1, -289.2], on: 2,
    sagir: [1, 3], n: 5, sacak: 0, renk: '#f3f2ee', zemin: '#e4e2dc',
    ciz(C) {
      C.yuz(0, [[1.9], [3.2, 'p', { W: 2.6, PH: 4.2, alt: 0.4, katY: 5, stil: 1, cer: '#c9ced2' }], [1.5], [4, 'p', { W: 2.1, PH: 1.6, bas: 1 }], [0.7]]); C.yuz(1, [[18.1]]); C.yuz(3, [[18.8]]); C.yuz(2, [[3.6, 'b', { T, der: 1 }], [3.7, ...p(1, { T, W: 1.8 })], [3.7, ...p(1, { T, W: 1.8 })]]);
      const y = C.yE, [A, B, D, F] = [C.E[0], C.E[1], C.E[2], C.E[3]]; C.duvar(A, 0, A.L, y, y + 2.6, C.B.renk); C.duvar(B, 0, B.L, y, [y + 2.6, y + 0.5], C.B.renk); C.duvar(F, 0, F.L, y, [y + 0.5, y + 2.6], C.B.renk); C.duvar(D, 0, D.L, y, y + 0.5, C.B.renk); // penceresiz üst bant, caddeye doğru alçalır
      const q = (E, s, o, yy) => [...C.yer(E, s, o), yy]; C.sac([q(A, 0, -0.2, y + 2.2), q(A, A.L, -0.2, y + 2.2), q(D, 0, 0.4, y + 0.4), q(D, D.L, 0.4, y + 0.4)], '#7d2430'); // tek eğimli koyu kırmızı çatı
      for (const [E, a, b] of [[A, 2.6, 2.6], [B, 2.6, 0.5], [F, 0.5, 2.6]]) { const v = [[0, 0, a], [E.L, 0, b], [E.L, -0.2, b], [0, -0.2, a]].map(([s, o, h]) => q(E, s, o, y + h)); C.sac(v, BETON, 1, TIP.BETON); const w = [[0, -0.2, 0], [E.L, -0.2, 0], [E.L, -0.2, b], [0, -0.2, a]].map(([s, o, h]) => q(E, s, o, y + h)); C.sac(w, '#d9d7d0', 0, TIP.SIVA, -E.nx, -E.nz); }
    } },
  { ad: 'ikiUc', par: 0, p: [-164.1, -260.4, -152.9, -270.8, -141, -259.6, -152.1, -251.4], on: 1,
    sagir: [2], sagirR: '#dfe6ea', n: 5, renk: '#f1f0ec', zemin: '#d9d8d3',
    ciz(C) {
      const L = { der: 1.3, kork: '#ffffff' }; C.yuz(3, [[3.5, 'l', L], [8, ...p(2, { W: 1.6 })], [3.5, 'l', L]]); C.yuz(2, [[13.8]], { r: '#dfe6ea' }); C.yuz(0, [[15.3, ...p(3, { T })]]); C.yuz(1, [[3.6, 'l', { ...L, T }], [9.1, ...p(2, { T, W: 1.6 })], [3.6, 'l', { ...L, T }]]);
      C.agiz(3, 0.8, 14, C.kot + 0.2, C.kot + 2.9); const y = C.yE; C.kirma(C.p, y, 0.42, '#ad2f3a'); C.blok(3, 6, 9, 6, 8.5, y + 1.8, y + 4.4, BEYAZ); C.baca(3, 11, 9, y + 1.6, y + 4);
    } },
  { ad: 'ikiRenk', par: 2, p: [-79.1, -159.7, -60, -174.5, -47.4, -162.6, -60.3, -152.6, -56.4, -146.4, -67.2, -140.6], on: 1,
    n: 5, renk: '#e0e2e3', zemin: '#d5d7d8',
    ciz(C) {
      const L = { der: 1.3, kork: '#f0f0ee' }; C.yuz(5, [[2.6, ...p(1)], [2.6, ...p(1)], [4.3, 'l', L], [3.3, 'l', { ...L, bas: 2, dis: 'p' }], [0.7], [3, ...p(1)], [3, ...p(1)], [0.4]]);
      C.yuz(0, [[4, ...p(1)], [3.8, 'l', L], [8.4, ...p(2)], [3.8, 'l', L], [4, ...p(1)]]); C.yuz(1, [[3.7, 'l', { ...L, T }], [9.9, ...p(3, { T })], [3.7, 'l', { ...L, T }]]); C.yuz(2, [[16.3, ...p(3, { T })]]); C.yuz(3, [[7.3, ...p(1, { T })]]); C.yuz(4, [[12.3, ...p(2, { T })]]);
      for (const s of [11.2, 14.4, 17.6, 20.6]) C.agiz(5, s - 1.35, s + 1.35, C.kot - 0.3, C.kot + 2.7); if (!C.mobil) C.kutu(C.E[5], 14.85, 14.97, 0, 0.12, C.kot, C.yE, '#77797a', ONY | SOL | SAG, TIP.METAL); // sütunlu garaj, iniş borusu
      const y = C.yE; C.kirma(C.dik(5, 0, 16.6, 6, 24.4), y, 0.3, '#6e4543'); C.kirma2(5, 0, 11.6, C.E[5].L, 0, 12.3, y, 0.42, '#6e4543', '#7d2f38'); C.blok(5, 7.4, 11.9, 4.2, 6.2, y + 1.6, y + 4, '#d9584f'); C.baca(5, 6, 15, y + 1.6, y + 3.8);
    } },
  { ad: 'okul', par: 3, p: [-77.9, -12.6, -69.3, 9.5, -55.6, 4.3, -57.3, -0.1, -34.2, -9, -41.9, -29, -47.6, -26.8, -46.7, -24.6],
    n: 4, H: 3.2, y0: -0.4, sacak: 0.4, renk: '#f0ddd6', altR: '#a8959b', pen: { kr: ['#b9a6ac', '#b9a6ac', '#f0ddd6'], W: 1.3, PH: 1.6, stil: 1 },
    ciz(C) {
      C.yuz(0, [[6.6], [2.4, ...p(1)], [4.4, ...p(2, { W: 0.9, PH: 1.2, alt: 0.7, kay: 1.2 })], [6.6, ...p(3, { W: 1.1 })], [3.7]]); C.yuz(1, [[14.7, ...p(4, { T })]]); C.yuz(2, [[4.7, ...p(1, { T })]]); C.yuz(3, [[24.8, ...p(9)]]); C.yuz(4, [[21.4, ...p(7, { T })]]); C.yuz(5, [[6.1, ...p(2, { T })]]); C.yuz(6, [[2.4]]); C.yuz(7, [[33.4, ...p(12, { T })]]);
      const E = C.E[3]; for (let i = 0; i < 9; i++) if (i !== 4) { const s = 24.8 * (i + 0.5) / 9; C.agiz(3, s - 0.55, s + 0.55, C.kot - 1.05, C.kot - 0.55); }
      C.kapi(3, 12.4, C.zemin.y(...C.yer(E, 12.4, 0.5)) + 0.1, { W: 2, sacak: '#b3303a', der: 2, sutun: true, en: 4.4 }); C.kapi(0, 3, C.zemin.y(...C.yer(C.E[0], 3, 0.5)) + 0.1, { W: 1.5, sacak: '#b3303a', der: 1.7, sutun: true, en: 3.6 });
      const R = '#a92f38', y = C.yE; C.kirma(C.dik(0, 0, 19, 0, 39.5), y, 0.36, R); C.kirma(C.dik(0, 0, 23.7, 0, 14.7), y, 0.36, R); C.kirma(C.dik(0, -2.4, 8, 33.4, 39.5), y, 0.36, R);
      C.blok(0, 8.6, 13.8, -0.02, 5, y, y + 2.5, BEYAZ); for (const s of [10.1, 12.3]) C.agiz(0, s - 0.45, s + 0.45, y + 0.7, y + 1.9, '#33404a', 0.06); C.kirma(C.dik(0, 8.6, 13.8, -0.02, 5), y + 2.5, 0.4, R, 0.35); // çatıyı kesen merdiven kulesi
    } },
  // ===== turuncu uzun bina ve sarı üçlü =====
  { ad: 'turuncu', par: 2, p: [-11.2, -152.7, -32.8, -178.9, -26.2, -185.2, -3.9, -159.4], on: 0,
    sagir: [1, 3], sagirR: '#dc9a49', n: 3, H: 3.2, sacak: 0.5, renk: '#e0a84e', zemin: '#d0705a', pen: { W: 1.1, PH: 1.25 },
    ciz(C) {
      const S = '#d0705a', b = (n) => ['p', { n, rUst: S }]; C.yuz(0, [[0.7, 'd', { r: S }], [13.2, ...b(5)], [0.7, 'd', { r: S }], [5.2, 'p', { n: 4, W: 1.15, PH: 1.28, alt: 0.12, katY: 1.6, sade: 1, r: '#dfe2e4', cer: '#e6e8e9', stil: 1, o: 0.12 }], [1.1, 'd', { r: '#b07f3c' }], [0.6, 'd', { r: S }], [11.8, ...b(5)], [0.7, 'd', { r: S }]]);
      C.yuz(1, [[9.1]]); C.yuz(3, [[9.9]], { r: '#d98a45' }); C.yuz(2, [[34.1, ...p(9, { T })]], { r: '#e6d5b4' });
      const E = C.E[0], k = E.L / 34, y = C.y0; for (const [a, c, r] of [[1.5, 8.5, '#d9532c'], [21.8, 27, '#3f8a4e'], [27.6, 32.4, '#b3261e']]) C.kutu(E, a * k, c * k, 0, 0.14, y + 0.03, y + 0.75, r, HEPSI, TIP.METAL); // yazısız levhalar
      if (!C.mobil) for (const [a, w] of [[0.7, 13.2], [21.5, 11.8]]) for (let i = 0; i < 5; i++) { const s = (a + w * (i + 0.5) / 5) * k; C.kutu(E, s - 0.75, s + 0.75, 0, 0.1, y + 2 * 3.2 + 2.45, y + 2 * 3.2 + 2.7, '#a83232', HEPSI); }
      C.besik(C.uc4(1), C.yE, 2.7, '#5d7384', { alin: C.B.renk, alin2: '#d98a45' }); for (const s of [5, 13, 22, 30]) C.baca(0, s, 5.6, C.yE + 1.8, C.yE + 3.6, 0.6);
    } },
  { ad: 'sari1', par: 2, p: [-2, -142.9, -8.2, -150.2, 3.6, -160.8, 9, -153.4], on: 0,
    sagir: [3], n: 3, renk: '#f0e6cf', zemin: '#d9c9a5',
    ciz(C) {
      C.yuz(0, [[0.35], [4.7, 'l', { der: 1.2, kork: '#d9a03a' }], [0.4], [3.8, ...p(2, { r: '#e2ac3c', W: 1.1 })], [0.35]]); C.yuz(3, [[15.2]]); C.yuz(1, [[15.9, ...p(4, { T })]]); C.yuz(2, [[9.2]]);
      C.besik(C.uc4(3), C.yE, 3.9, '#9b1f38', { alin: C.B.renk, mk: 0.6 });
    } },
  { ad: 'sari2', par: 2, p: [12.6, -148.5, 8.8, -153.5, 4.2, -161.1, 11.2, -166.6, 21.7, -154.2],
    n: 4, H: 3.1, y0: 0.2, sacak: 0.9, renk: '#e0a03c', pen: { W: 1.2 },
    ciz(C) { C.yuz(0, [[6.3, ...p(1)]]); C.yuz(1, [[8.9, ...p(2)]]); C.yuz(2, [[8.9, ...p(2, { T })]]); C.yuz(3, [[16.2, ...p(4, { T })]]); C.yuz(4, [[7], [3.7, ...p(1)]]); C.kapi(3, 8, C.kot + 0.1, { W: 1.4 }); C.kirma(C.p, C.yE, 0.42, '#9b1f38'); C.baca(3, 6, 5, C.yE + 1, C.yE + 3.4); } },
  { ad: 'sari3', par: 2, p: [13.6, -167.4, 18.9, -172, 28.8, -158.2, 21.6, -154.3],
    n: 4, y0: 0.2, renk: '#f0e6cf', pen: { W: 1.2 },
    ciz(C) { C.yuz(0, [[7, ...p(2, { T })]]); C.yuz(1, [[17, ...p(5, { T })]]); C.yuz(2, [[8.2, ...p(2)]], { r: '#e2ac3c' }); C.yuz(3, [[15.3]]); C.kapi(2, 4.1, C.kot + 0.1, { W: 1.4, der: 0.9 }); C.kirma(C.p, C.yE, 0.42, '#9b1f38', 0.35); } },
  // ===== caddenin kuzeydoğu yanı =====
  { ad: 'kuzey1', par: 1, p: [-252.9, -439.1, -264.4, -451.3, -274.5, -441.8, -263.4, -429.3], on: 2,
    sagir: [3], sagirR: '#a9a8a2', n: 4, renk: '#d8cfb4', zemin: '#c2b99e',
    ciz(C) {
      C.yuz(2, [[4.6, 'l', { der: 1.3, kork: '#e6dfc8' }], [11, ...p(2, { W: 2 })], [0.6]]); C.yuz(3, [[14.4]], { r: '#a9a8a2' }); C.yuz(1, [[13.9, ...p(3, { T })]]); C.yuz(0, [[16.8, ...p(4, { T })]]);
      C.kutu(C.E[2], 0.6, 16, 0, 0.7, C.y0 + 0.02, C.y0 + 0.14, '#f2f1ec', HEPSI, TIP.METAL); const y = C.yE, L = C.E[2].L; C.blok(2, 0.2, L - 0.2, 9.5, 13.6, y, y + 1.6, '#a9a8a2'); C.kirma(C.p, y, 0.16, '#5d6b7c'); C.kirma(C.dik(2, 0.2, L - 0.2, 9.5, 13.6), y + 1.6, 0.18, '#5d6b7c', 0.35);
    } },
  { ad: 'kuzey2', par: 1, p: [-229, -410.5, -232, -414.6, -228.2, -417.6, -237.3, -429, -250.3, -418.7, -237.5, -402.7], on: 4,
    n: 4, renk: '#e4ecee', zemin: '#cfd8db',
    ciz(C) {
      const M = '#8aa5bb', y = C.yE, L = C.E[4].L; C.yuz(4, [[20.5, ...p(6, { W: 0.9, PH: 1.2 })]]); C.yuz(5, [[0.7], [10.1, ...p(3, { W: 1.4, sove: '#e8edf0' })], [0.7]], { r: M }); C.yuz(0, [[5.1, ...p(1, { T })]]); C.yuz(1, [[4.8, ...p(1, { T })]], { r: M }); C.yuz(2, [[14.6, ...p(4, { T })]]); C.yuz(3, [[16.6, ...p(3, { T })]]);
      const R = '#a8283a', b = (a0, a1, b0, b1, x) => { const q = C.dik(4, a0, a1, b0, b1); C.besik([q[0], q[3], q[2], q[1]], y, 2.7, R, x); }; b(0, L, 0, 11.5, { alin: C.B.renk, alin2: M }); b(0, L - 5.1, 5, 16.4, { alin: C.B.renk, alin2: M });
      C.agiz(5, 5.1, 6.4, y + 0.7, y + 1.7, '#33404a'); C.panel(4, 7, 5, y + 2.4); C.blok(4, 9.5, 11.5, 5, 6.2, y + 2.4, y + 3.6, KOYU, TIP.METAL);
    } },
  { ad: 'kuzey3', par: 1, p: [-228.6, -391.4, -218.6, -381.2, -204.2, -396.6, -214.7, -406.4], on: 0,
    sagir: [1], sagirR: '#8e3c36', n: 4, renk: '#f3e9e0', zemin: '#dccfc4',
    ciz(C) {
      const TU = '#8e3c36', y = C.yE; C.yuz(0, [[2.6, 'l', { der: 1.1, kork: '#f7f0ea' }], [11.2, ...p(3, { W: 2, PH: 1.6, cer: KAHVE })], [0.5]]); C.yuz(1, [[21.1]], { r: TU }); C.yuz(3, [[20.5, ...p(3, { T, cer: KAHVE })]]); C.yuz(2, [[14.4, ...p(4, { T, cer: KAHVE })]]);
      C.besik(C.uc4(1), y, 2.8, '#6a4c43', { alin: TU, alin2: C.B.renk, mk: 0.42 }); C.baca(0, 10, 8, y + 2, y + 3.8, 0.8); C.baca(0, 4, 9, y + 2, y + 3.8, 0.7);
    } },
  { ad: 'ikizBati', par: 1, p: [-76.4, -263, -67.4, -251.9, -66.1, -243.8, -74.2, -238.3, -87.2, -252.8],
    n: 4, y0: 0.2, sacak: 0.35, renk: '#eef0ef', altR: '#d8dad8',
    ciz(C) {
      const L = { der: 1.2, kork: '#ffffff' }; C.yuz(3, [[16.2, ...p(5)], [0.55, 'd', { r: '#b3303a' }], [2.75, ...p(1)]]); C.yuz(2, [[1.4], [3.4, 'l', L], [0.8], [3.4, 'l', L], [0.8]]); C.yuz(1, [[8.2, ...p(2)]]); C.yuz(0, [[14.3, ...p(4, { T })]]); C.yuz(4, [[14.9, ...p(4, { T })]]);
      C.kapi(1, 4.1, C.kot + 0.1); C.kirma(C.p, C.yE, 0.36, '#5a6b78'); C.baca(3, 7, 7, C.yE + 1.6, C.yE + 4); C.baca(3, 13, 8, C.yE + 1.6, C.yE + 4);
    } },
  { ad: 'ikizDogu', par: 1, p: [-57.2, -261, -48.6, -250.6, -63, -240.9, -66.4, -246.2, -67.6, -253.1],
    n: 4, y0: 0.2, sacak: 0.35, renk: '#eef0ef', altR: '#d8dad8',
    ciz(C) {
      const L = { der: 1.2, kork: '#ffffff' }, E = C.E[1], y = C.yE; C.yuz(1, [[3, ...p(1)], [3.4, 'l', L], [4.6, ...p(2)], [3.4, 'l', L], [3, ...p(1)]]); C.yuz(2, [[6.3, ...p(2)]]); C.yuz(3, [[7, ...p(2)]]); C.yuz(0, [[13.5, ...p(4, { T })]]); C.yuz(4, [[13.1, ...p(3, { T })]]);
      C.kapi(3, 3.5, C.kot + 0.1); C.kirma(C.p, y, 0.36, '#5a6b78'); const q = C.dik(1, E.L / 2 - 3.6, E.L / 2 + 3.6, 0, 6.5); C.besik(q, y, 2, '#5a6b78', { alin: C.B.renk, alin2: null, tas: 0.4, uc: 0.55 }); C.agiz(1, E.L / 2 - 0.6, E.L / 2 + 0.6, y + 0.4, y + 1.3, '#33404a'); C.baca(1, 13, 7, y + 1.6, y + 4);
    } },
  { ad: 'yamac', par: 2, p: [-8.2, -275.7, 10.2, -284.5, 1, -303.6, -17.4, -294.8],
    n: 6, y0: 0.2, sacak: 0.35, renk: '#eef2f4', altR: '#cfd6da',
    ciz(C) {
      const L = { der: 1.3, kork: '#ffffff' }, M = '#8fb2d6'; C.yuz(3, [[3.5, 'l', L], [4.4, ...p(1, { W: 1.7 })], [5, ...p(2, { W: 0.6, PH: 0.7, alt: 1.5 })], [4.4, ...p(1, { W: 1.7 })], [3.5, 'l', L]]); C.yuz(0, [[3.6, 'l', { der: 1.3, kork: '#a9c5e2' }], [13.2, ...p(3, { W: 1.6 })], [3.6, 'l', { der: 1.3, kork: '#a9c5e2' }]], { r: M }); C.yuz(1, [[21.2, ...p(5, { T })]]); C.yuz(2, [[20.4, ...p(5, { T })]]);
      C.kapi(0, 10.2, C.zemin.y(...C.yer(C.E[0], 10.2, 0.5)) + 0.1, { W: 1.5, der: 1.4 }); const y = C.yE; C.kirma(C.p, y, 0.36, '#8a2433'); C.blok(3, 8, 13.4, 8, 12.4, y + 2.4, y + 4, BEYAZ); C.kirma(C.dik(3, 8, 13.4, 8, 12.4), y + 4, 0.4, '#8a2433', 0.4);
    } },
  { ad: 'seftali', par: 2, p: [-22.7, -210.2, -39.1, -227.7, -53.3, -214.4, -36.9, -197],
    n: 6, y0: 0.2, sacak: 0.35, renk: '#e8c9b8', altR: '#d2b2a1',
    ciz(C) {
      const K = { der: 1.2, kork: '#dcdcd8' }; C.yuz(2, [[2.2, ...p(1, { W: 0.7 })], [3.6, ...p(1)], [4.4, 'b', K], [2.2, 'd', { r: '#b9b8b4' }], [4.4, 'b', K], [3.8, ...p(1)], [3.3, ...p(1)]]); C.yuz(3, [[3.6, ...p(1)], [4.2, 'b', K], [3.8, ...p(1)], [4.2, 'b', K], [3.6, ...p(1)]]); C.yuz(0, [[24, ...p(6, { T })]]); C.yuz(1, [[19.5, ...p(5, { T })]]);
      C.kapi(2, 11.3, C.zemin.y(...C.yer(C.E[2], 11.3, 0.5)) + 0.1, { W: 1.5, der: 1.4 }); const y = C.yE; C.kirma(C.p, y, 0.4, '#8a2433'); for (const [a, b] of [[7, 8], [12, 9.5], [17, 8]]) C.baca(2, a, b, y + 2, y + 5, 0.8, BEYAZ);
    } },
  // ===== çarşının doğusu =====
  { ad: 'kanatMavi', par: 4, p: [151.8, 26.5, 145.5, 21.1, 152.2, 12.3, 159.7, 16.3], on: 0, onKot: true, tenteUst: 2.8, // tentesini kendi çizer; üst noktası tabelanın alt kenarının altında
    sagir: [1, 3], sagirR: '#b0d3da', n: 2, sacak: 1.5, renk: '#b9dce2', zemin: '#8db9c4',
    ciz(C) {
      const G = '#a5cbd3'; C.yuz(0, [[0.3], [3.75, ...p(1, { kr: ['#cfe6ea', '#b9dce2'], W: 3, PH: 1.5, alt: 0.95 })], [0.2], [3.75, 'l', { der: 1, son: 1, dis: 'p', W: 3, PH: 1.5, alt: 0.95 }], [0.3]]); C.yuz(1, [[11.1]]); C.yuz(3, [[12.9]], { r: G }); C.yuz(2, [[8.5]]); this.saft(C);
      for (const s of [2.1, 6.1]) this.tente(C, s * C.E[0].L / 8.3, 3.5, '#2b6fd0'); C.besik(C.uc4(3), C.yE, 3, '#8f2335', { alin: G, alin2: '#b9dce2', mk: 0.68, uc: 0.05 });
    },
    // çatı arası: beyaz dikmeler arasında koyu açıklık
    saft(C) { const E = C.E[0], y = C.yE; C.agiz(0, 0.25, E.L - 0.25, y - 1.15, y - 0.25, '#3a3d42', 0.02); for (let s = 0.25; s < E.L - 0.2; s += C.mobil ? 1.2 : 0.6) C.kutu(E, s, s + 0.2, 0.02, 0.09, y - 1.15, y - 0.25, '#f4f3ef', ONY | SOL | SAG); },
    tente(C, s, en, renk) { const E = C.E[0], y = C.kot + this.tenteUst, q = (a, o, yy) => [...C.yer(E, a, o), yy], v = [q(s - en / 2, 0.05, y), q(s + en / 2, 0.05, y), q(s + en / 2, 0.85, y - 0.4), q(s - en / 2, 0.85, y - 0.4)]; C.sac(v, renk, 1, TIP.SIVA); C.sac(v.map((a) => [a[0], a[1], a[2] - 0.02]), renk, -1, TIP.SIVA); } },
  { ad: 'kanatAra', par: 4, p: [153.2, 8.7, 159.5, 2.9, 175.3, 16.5, 171.2, 22.6],
    n: 3, y0: -0.8, sacak: 0.3, renk: '#c3d8e0', altR: '#a9bfc8',
    ciz(C) { C.yuz(3, [[22.7, ...p(6)]]); C.yuz(1, [[20.8, ...p(5, { T })]]); C.yuz(0, [[8.6]]); C.yuz(2, [[7.3]]); C.kapi(1, 10.4, C.zemin.y(...C.yer(C.E[1], 10.4, 0.5)) + 0.1, { W: 1.5 }); C.besik(C.uc4(2), C.yE, 1.9, '#8f2335', { alin: C.B.renk }); C.panel(3, 9, 2.2, C.yE + 1); } },
  { ad: 'kanatKizil', par: 4, p: [176.8, 41.9, 166.4, 34.8, 178, 16.1, 190.1, 24.4], on: 0, onKot: true,
    sagir: [1, 3], sagirR: '#ec8264', n: 2, sacak: 1.5, renk: '#d06455', zemin: '#b9503f', pen: { W: 1.4 },
    ciz(C) {
      const S = '#e6aa38', Y = '#ec8264', L = { der: 1.2, kork: S, r: S }; C.yuz(0, [[0.25, 'd', { r: BEYAZ }], [2.9, 'l', L], [2.5, ...p(1, { sove: BEYAZ })], [1, 'd', { r: S, o: 0.1 }], [2.5, ...p(1, { sove: BEYAZ })], [2.9, 'l', L], [0.25, 'd', { r: BEYAZ }]], { rUst: '#d06455' }); C.yuz(1, [[22]], { r: Y }); C.yuz(3, [[22]], { r: Y }); C.yuz(2, [[14.7, ...p(4, { T })]], { r: Y });
      YAPI.find((b) => b.ad === 'kanatMavi').saft(C); C.besik(C.uc4(3), C.yE, 3.6, '#8a2233', { alin: Y, uc: 0.15 });
    } },
  { ad: 'pembe', par: 3, p: [76.7, 7.6, 81.7, 1.7, 88.8, -5.6, 101.1, 4.9, 84.8, 23.2, 75.7, 16.5], on: 2,
    sagir: [3], sagirR: '#dfe0e0', n: 5, renk: '#f0ebe2', zemin: '#e6e0d5',
    ciz(C) {
      const P = '#ea8f88', GR = '#8797ad', KB = { W: 2.9, PH: 1.75, alt: 0.8 }; // KB: kış bahçesi (camlı balkon)
      C.yuz(5, [[0.6], [3.4, ...p(2, { W: 0.9, PH: 1.2 })], [5]]); C.yuz(4, [[4.4, ...p(2, { bas: 1, o: 0.8, W: 1.1, r: P, yan: GR })], [1.9, ...p(1, { bas: 1, W: 0.8, r: GR })], [5, ...p(1, { bas: 2, son: 4, o: 0.25, ...KB })]]);
      const E = C.E[4], f = E.L / 11.3, c = 8.8 * f, y = C.y0; for (const i of [2, 3]) C.kutu(E, 6.5 * f, 11.1 * f, 0.25, 0.3, y + i * 3 + 0.05, y + i * 3 + 0.7, P, KAPAK); for (const i of [1, 4]) C.duvar(E, c - 0.9, c + 0.9, y + i * 3 + 0.05, y + i * 3 + 2.95, C.B.renk, { c, W: 1.2, H: 1.2, alt: 1, katY: 3, kot: y + i * 3 }, 0.03);
      C.yuz(3, [[24.5]], { r: '#dfe0e0' }); C.yuz(0, [[7.7]]); C.yuz(1, [[4, ...p(1, { W: 0.9 })], [6.2]]); C.yuz(2, [[3.6, 'l', { T, der: 1.2, kork: P }], [9, ...p(2, { T, W: 1.6 })], [3.6, 'l', { T, der: 1.2, kork: P }]]);
      const h = C.ikiEgim(4, 12.7, 0.34, '#8a2038', [0, 1, 3, 5], { duvarR: ['#f0ebe2', '#f0ebe2', 0, '#dfe0e0', 0, '#f0ebe2'] }); for (const a of [-1, 1.4, 6]) C.panel(4, a, 12.4, h - 0.5);
    } },
  { ad: 'duzDam', par: 4, p: [219.7, 84.7, 235.5, 89, 230.3, 107.1, 213, 102.2], on: 0,
    sagir: [3], n: 5, sacak: 0.9, renk: '#f4f4f1', zemin: '#dcdcd8',
    ciz(C) {
      const A = '#d9dadb', S = { sove: '#ffffff' }, W = 1.3; C.yuz(2, [[3.4, ...p(1, { W, ...S })], [0.9, 'd', { r: '#ffffff', o: 0.25 }], [13.7, ...p(4, { W, ...S })]], { r: A }); C.yuz(3, [[18.7]]); C.yuz(1, [[18.8, ...p(5, { T, W, ...S })]], { r: A }); C.yuz(0, [[3.6, 'l', { T, der: 1.2, kork: '#ffffff' }], [9.2, ...p(3, { T })], [3.6, 'l', { T, der: 1.2, kork: '#ffffff' }]]);
      const y = C.yE, yd = y - 0.8, D = []; for (let i = 0; i < C.p.length; i += 2) D.push([C.p[i], C.p[i + 1], yd]); C.sac(D, '#c4c1b8', 1, TIP.DAM); for (const s of [2.2, 14.5]) C.agiz(3, s - 1.1, s + 1.1, y - 1.9, y - 1.05, '#33363a'); C.agiz(2, 0.4, C.E[2].L - 0.4, y - 0.95, y - 0.35, '#474b50');
      C.E.forEach((E, k) => { C.kutu(E, 0, E.L, -0.2, 0, yd, y + 0.06, k ? '#e9e8e3' : '#e8c22a', UST | ARKA); if (!k) C.kutu(E, 0, E.L, 0, 0.12, y - 0.5, y + 0.06, '#e8c22a', HEPSI, TIP.METAL); }); // yola bakan yüzde sarı alın
      C.blok(3, 7, 11, 6, 10, yd, yd + 2.7, BEYAZ); C.blok(3, 13, 14.4, 9, 10.4, yd, yd + 2, BEYAZ); C.panel(3, 4.4, 5, yd); C.panel(3, 4.4, 8.4, yd);
    } },
  { ad: 'pembeSerit', par: 4, p: [161.1, -60.4, 151.8, -78.4, 134.6, -69.4, 143.3, -51.3],
    n: 6, y0: -2.6, sacak: 0.4, renk: '#f4efec', altR: '#dcd6d2',
    ciz(C) {
      const P = '#e98f86'; C.yuz(2, [[3.2, ...p(1)], [1.1, 'd', { r: P }], [4.6, ...p(2, { W: 1.1 })], [1.3, 'd', { r: P }], [4.6, ...p(2, { W: 1.1 })], [1.6], [3.5, 'l', { der: 1.2, kork: P }], [0.2]]); C.yuz(3, [[20]], { r: '#e6e6e6' }); C.yuz(0, [[20.3, ...p(5, { T })]]); C.yuz(1, [[19.4, ...p(5, { T })]]);
      const E = C.E[2]; C.kapi(2, 14.4 * E.L / 20.1, C.zemin.y(...C.yer(E, 14.4, 0.4)) + 0.1, { W: 1.2, der: 0.8 }); const y = C.yE; C.besik(C.uc4(3), y, 4, '#b0203c', { alin: '#7d2430', alin2: C.B.renk }); for (const s of [7.5, 10, 12.5]) C.agiz(3, s - 0.5, s + 0.5, y + 0.6, y + 1.7, '#33363a'); C.baca(2, 9, 8, y + 2.6, y + 5);
    } },
];
// Yalnız renk ve çatı düzeltilen iki bina (kutu mahallenin): iki katlı uzun yapı, kırmızı çatılı somon apartman
const BOYA = [
  { m: [-120, -312.3], ek: { cephe: '#ece3de', cati: 'kirma', catiRenk: '#4a3936', silme: false } },
  { m: [17.3, -9.1], ek: { cephe: '#e9e7e2', cati: 'besik', catiRenk: '#b0303a', silme: true, silmeRenk: '#ec9476', sagirRenk: '#ec9476' } },
];

// ---------- veri ----------
const orta = (q) => { let x = 0, z = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; z += q[i + 1]; } return [(2 * x) / q.length, (2 * z) / q.length]; };
const bul = (L, m, A) => { let en = null, d = 7; for (const b of L) { if (b.ozel || !b.p || Math.abs(b.p[0] - m[0]) > 60) continue; const [x, z] = orta(b.p), q = Math.hypot(x - m[0], z - m[1]); if (q < d && (!A || Math.abs(Math.abs(alan(b.p)) / A - 1) < 0.35)) { d = q; en = b; } } return en; };
// Gerçek tabanı yedek tabanın köşe sırasına çevirir (veri yeniden üretilince sıra ya da yön değişebilir); biçim tutmazsa null
function hizala(q, yedek) {
  const n = yedek.length / 2; if (q.length !== yedek.length) return null; let en = null, enD = 3; // kenar(i): yedek sırasındaki kenarın gerçek numarası
  for (const yon of [1, -1]) for (let k = 0; k < n; k++) { let d = 0; const r = []; for (let i = 0; i < n; i++) { const j = (((k + yon * i) % n) + n) % n; r.push(q[j * 2], q[j * 2 + 1]); d = Math.max(d, Math.hypot(q[j * 2] - yedek[i * 2], q[j * 2 + 1] - yedek[i * 2 + 1])); } if (d < enD) { enD = d; en = { p: r, kenar: (i) => (((yon > 0 ? k + i : k - i - 1) % n) + n) % n }; } }
  return en;
}
let veriVar = false, sehirV = null;
export function carsiVeri(sehir) {
  veriVar = true; sehirV = sehir; let bulunan = 0; const eksik = [];
  for (const B of YAPI) {
    const b = bul(sehir.binalar, orta(B.p), Math.abs(alan(B.p))), q = b && hizala(b.p, B.p); B.taban = q?.p ?? null; if (!q) { eksik.push(B.ad); continue; } bulunan++;
    // oyunun zemin katı durur (vitrin, kepenk, tabela, iş kaydı); üstünü bu dosya çizer. Dükkânsızın kutusu gövdenin içinde kalır
    b.ek = { ...b.ek, cati: 'duz', silme: false, filiz: false, yarim: false, sove: null, kat: 1, cephe: B.renk, zemin: B.zemin ?? B.renk, sagir: (B.sagir ?? []).map(q.kenar), sagirRenk: B.sagirR ?? B.renk, ...(B.on != null ? { balkon: true, giris: true, onKot: !!B.onKot, ustYapi: 1, ...(B.tenteUst ? { tenteKendi: B.tenteUst } : {}) } : { katYuk: 2, pencere: false, balkon: false, onYuz: [] }) };
  }
  for (const B of BOYA) { const b = bul(sehir.binalar, B.m); if (b) b.ek = { ...b.ek, ...B.ek }; }
  if (eksik.length) console.warn('taşlıçay çarşı: yerinde bulunamadı, mahalle kutusu kalıyor', eksik.join(', ')); return { bulunan, eksik };
}
const icinde = (x, z, q) => { let c = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > z) !== (q[j + 1] > z) && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) c = !c; return c; };
let halkalar = null; export const carsiBos = (x, z) => { if (x < -290 || x > 250 || z < -465 || z > 125) return false; halkalar ??= YAPI.map((B) => halkaKay(B.taban ?? B.p, -2.2)); return halkalar.some((q) => icinde(x, z, q)); };

// ---------- kurulum ----------
export function carsiKur(zemin, { mobil = false, dizin = null } = {}) {
  const grup = new THREE.Group(); grup.name = 'taslicay_carsi'; const uGece = { value: 0 }, bos = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); bos.needsUpdate = true; bos.colorSpace = THREE.SRGBColorSpace;
  const oz = { vertexColors: true, map: bos, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 }, m = cepheMalzemesi(AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshStandardMaterial({ ...oz, roughness: 0.88 }), { mobil });
  const once = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (sh, r) => { once.call(m, sh, r); sh.uniforms.uGece = uGece; }; m.customProgramCacheKey = () => anahtar() + '|carsi'; // cepheMalzemesi geceyi uGece'den okur
  const kati = [], yuru = [], top = new Map(), sayi = { cizim: 0, ucgen: 0, bina: 0, yapi: {} };
  for (const B of YAPI) {
    const taban = B.taban ?? (veriVar ? null : B.p); if (!taban) continue; if (!top.has(B.par)) top.set(B.par, new Toplayici()); const t = top.get(B.par), i0 = t.ni, ev = new Ev(t, zemin, B, taban, mobil, !veriVar); B.ciz(ev); kati.push(...ev.kati); yuru.push(...ev.yuru); sayi.yapi[B.ad] = (t.ni - i0) / 3; sayi.bina++;
  }
  for (const [k, t] of top) { // konum parçanın ortasına göre: uzak koordinatta köşe titremesin
    if (!t.ni) continue; const P = t.p; let x = 0, y = 0, z = 0; for (let i = 0; i < t.n; i++) { x += P[i * 3] / t.n; y += P[i * 3 + 1] / t.n; z += P[i * 3 + 2] / t.n; } x = Math.round(x); y = Math.round(y); z = Math.round(z);
    const g = t.geometri([-x, -y, -z]), o = new THREE.Mesh(g, m); o.name = 'carsi_' + k; o.position.set(x, y, z); o.castShadow = !mobil; o.receiveShadow = true; o.customDepthMaterial = cepheDerinlik(); o.matrixAutoUpdate = false; o.updateMatrix(); grup.add(o); sayi.cizim++; sayi.ucgen += g.index.count / 3;
  }
  if (sehirV && dizin) { const c = rk('#aaa498'), r = kaldirimRampa(zemin, sehirV, dizin, m, (t, x, y, z) => { const k = kodUV(0, (x + z) * 0.7, TIP.SIVA, 0, 5); return t.nokta(x, y, z, c, k[0], k[1]); }, mobil); sehirV = null; if (r.ag) { grup.add(r.ag); yuru.push(...r.kutular); sayi.cizim++; sayi.ucgen += r.sayi.ucgen; sayi.rampa = r.sayi; } }
  katiEkle(zemin, kati); cizilendeYuru(zemin, grup, yuru); // kapı basamağı, saçak direği, zemin kat balkonu
  let son = -1; const geceAyarla = (g = 0) => { const v = Math.round(g * 50) / 50; if (v !== son) { son = v; uGece.value = v; } }; geceAyarla(0);
  return { grup, geceAyarla, sayi };
}
