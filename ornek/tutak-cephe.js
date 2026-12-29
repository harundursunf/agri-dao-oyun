// Tutak yapılarının cephesi: kasaba evlerinin malzemesi (bina-cephe.js) büyük yapılarda. Sıva, kir, taş subasman, doğramalı ve perdeli pencere, vitrin, kepenk, nervürlü sac.
//   Pencereler üçgen değil: duvarın köşelerine yazılan kodla gölgelendiricide çizilir; geometri olarak yalnız söve ve denizlik eklenir (telefonda onlar da yok).
//   B.C üçüncü örgüdür (B.A yapı, B.M metal: eleskirt-ortak.js); bölüm başına bir ağ. Duvarlar çizim bitince basılır (duvarBas), çünkü pencere düzeni sonradan bildirilir.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Orgu, bolumKur as hamKur } from './eleskirt-ortak.js';
import { TIP, kodUV, cepheKayit, cepheMalzemesi } from './bina-cephe.js';
export { TIP } from './bina-cephe.js';

const UST = [0, 1, 0];
export class Cephe extends Orgu {
  constructor() { super(); this.a = []; this.ozel = false; }
  // N: dışbükey çokgen; kod(i) → [K, s, tip, nB, h]; cep(i) → [u, v, en, boy] (vitrin, kepenk, tente)
  cok(N, renk, dis, { kod, cep, nk = null } = {}) {
    const k0 = this.p.length / 3; super.cok(N, renk, dis, { nk }); if (this.p.length / 3 === k0) return;
    N.forEach((_, i) => { const u = kodUV(...kod(i)), j = (k0 + i) * 2; this.u[j] = u[0]; this.u[j + 1] = u[1]; this.a.push(...(cep ? cep(i) : [0, 0, 0, 0])); }); if (cep) this.ozel = true;
  }
  geo(o) { const g = super.geo(o); if (this.ozel) g.setAttribute('aCep', new THREE.Float32BufferAttribute(this.a, 4)); return g; }
}

// yüz üstünde dikdörtgen; s, y düzleminde kod: K ön ayar, s0 ızgaranın başı, kot h = 0 olan yükseklik
const dortgen = (F, a, b, y0, y1, o) => [[a, y0], [b, y0], [b, y1], [a, y1]].map(([s, y]) => ({ s, y, p: F.P(s, y, o) }));
function bas(B, F, a, b, y0, y1, o, renk, { K = 0, s0 = 0, tip = TIP.SIVA, nB = 0, kot = y0, cep, us = (s) => s - s0, uy = (y) => y - kot } = {}) { if (b - a < 0.01 || y1 - y0 < 0.01) return; const Q = dortgen(F, a, b, y0, y1, o); B.C.cok(Q.map((q) => q.p), renk, F.n, { kod: (i) => [K, us(Q[i].s), tip, nB, uy(Q[i].y)], cep: cep && ((i) => cep(Q[i].s, Q[i].y)) }); }
// sıvalı ya da başka malzemeli düz parça (subasman taşı çıkmasın diye yükseklik 0,5'in altına inmez)
export const parca = (B, F, a, b, y0, y1, renk, o = 0.03, tip = TIP.SIVA) => bas(B, F, a, b, y0, y1, o, renk, { tip, kot: y0 - 0.5 });
export const cokgen = (B, N, renk, dis, tip = TIP.SIVA, ek = {}) => B.C.cok(N, renk, dis, { kod: () => [0, 40, tip, 0, 5], ...ek });
// eğik ya da yatay düzlemde yüzey: doku kaymasın diye s ve h dünya konumundan
export const duzlem = (B, N, renk, dis, tip = TIP.DAM) => B.C.cok(N, renk, dis, { kod: (i) => [0, (((N[i][0] % 300) + 300) % 300), tip, 0, ((((N[i][2] % 80) + 80) % 80) + 5)] });

// duvarı kaydeder; F.duvar.iz sonradan izgara() ile gelir
export function duvarKaydet(B, F, y0, ust, renk, { tip = TIP.SIVA } = {}) { let alt = y0; const n = Math.max(1, Math.ceil(F.L / 4)); for (let i = 0; i <= n; i++) { const w = F.P((F.L * i) / n, 0); alt = Math.min(alt, B.Y(w[0], w[2]) - 0.6); } F.duvar = { y0, ust, alt, renk, tip, iz: null, ek: [], kes: [] }; B.duvarL.push(F); }
const KAYIT = (iz) => cepheKayit({ P: iz.P, W: iz.w, H: iz.h, alt: iz.alt, katY: iz.kh, zY: iz.kh, bAr: 1, cerceve: iz.cerceve, stil: iz.stil });
export function duvarBas(B) {
  for (const F of B.duvarL) {
    const { y0, ust, alt, renk, tip, iz, ek, kes } = F.duvar, K = iz ? KAYIT(iz) : 0, o = { K, s0: iz?.pay ?? 0, tip, nB: iz?.n ?? 0, kot: y0 }, sade = { ...o, K: 0, nB: 0 };
    if (!iz) bas(B, F, 0, F.L, alt, ust, 0, renk, sade); else {
      const yokMu = (s, k) => { const y = y0 + k * iz.kh + iz.alt; return !!iz.atla?.(s, k) || kes.some(([a, b, c, e]) => s + iz.w / 2 + 0.12 > a && s - iz.w / 2 - 0.12 < b && y + iz.h > c && y < e); }; // kapı, dükkân, tabela gelen yerde pencere yok
      for (let k = 0; k < iz.kat; k++) for (let e = 0; e < iz.n; e++) { const s = iz.pay + (e + 0.5) * iz.P; if (!yokMu(s, k)) cevre(B, F, s, y0 + k * iz.kh + iz.alt, iz.w, iz.h, iz.sove); }
      const tepe = y0 + iz.kat * iz.kh, sinir = ust > tepe + iz.alt - 0.15 ? tepe : ust; let bek = alt;
      for (let k = 0; k < iz.kat; k++) { const yok = Array.from({ length: iz.n }, (_, e) => yokMu(iz.pay + (e + 0.5) * iz.P, k)); if (!yok.some(Boolean)) continue; const a0 = k ? y0 + k * iz.kh : alt, a1 = k === iz.kat - 1 ? sinir : y0 + (k + 1) * iz.kh;
        if (a0 > bek) bas(B, F, 0, F.L, bek, a0, 0, renk, o); for (let e = 0; e < iz.n; ) { let j = e; while (j < iz.n && yok[j] === yok[e]) j++; bas(B, F, e ? iz.pay + e * iz.P : 0, j === iz.n ? F.L : iz.pay + j * iz.P, a0, a1, 0, renk, yok[e] ? sade : o); e = j; } bek = a1; }
      if (sinir > bek) bas(B, F, 0, F.L, bek, sinir, 0, renk, o); if (ust > sinir) bas(B, F, 0, F.L, sinir, ust, 0, renk, sade);
    }
    for (const [a, b, c, d, r, oo] of ek) bas(B, F, a, b, c, d, oo, r, c < y0 + 0.4 ? { ...o, kot: Math.min(y0, c - 0.5) } : o);
  }
}
// pencerenin çevresi: iki yan ve üst söve, öne çıkan denizlik (yalnız bilgisayarda)
function cevre(B, F, s, y, w, h, sove, k = 0.1) {
  if (B.mobil) return; const a = s - w / 2, b = s + w / 2; parca(B, F, a - k, a, y, y + h + k, sove, 0.055); parca(B, F, b, b + k, y, y + h + k, sove, 0.055); parca(B, F, a, b, y + h, y + h + k, sove, 0.055);
  parca(B, F, a - k - 0.05, b + k + 0.05, y - 0.08, y, '#e4e0d6', 0.11, TIP.MERMER); cokgen(B, [F.P(a - k - 0.05, y, 0.11), F.P(b + k + 0.05, y, 0.11), F.P(b + k + 0.05, y, 0), F.P(a - k - 0.05, y, 0)], '#e4e0d6', UST, TIP.MERMER);
}
// duvarın bütün yüzüne pencere düzeni: n sütun (P aralık, pay baştaki boşluk), kat sıra; atla(s, kat): o pencere yok. Duvarda düzen varsa false
export function izgara(B, F, { kat, kh, n, P, pay, w, h, alt = 1.05, atla, stil = 0, cerceve = '#f1efe9', sove = '#f3f1ec' }) {
  const D = F.duvar; if (!D || D.iz || n < 1) return false; h = Math.min(h, kh - alt - 0.2); D.iz = { kat, kh, n, P, pay, w, h, alt, atla, stil, cerceve, sove }; return true;
}
// Pencere tablosu 650 satır (bina-cephe.js): benzer boylar ortak satıra yazılır, kod gerçek boya gerilir; geometri değişmez, yalnız doğrama kalınlığı en çok %10, doğrama rengi 8/255 oynar
const yakinBoy = (v) => { const a = v < 1 ? 0.1 : v < 2 ? 0.2 : 0.4; return Math.max(a, Math.round(v / a) * a); };
const yakinRenk = (r) => (/^#[0-9a-f]{6}$/i.test(r) ? '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(r.slice(i, i + 2), 16) / 16) * 16).toString(16).padStart(2, '0')).join('') : r);
// tek pencere: s orta, y alt kenar
export function tekPencere(B, F, s, y, w, h, { stil = 0, cerceve = '#f1efe9', sove = '#f3f1ec', o = 0.045, N, sadeCam = false } = {}) {
  const W = yakinBoy(w), H = yakinBoy(h), P = W + 0.5, K = cepheKayit({ P, W, H, alt: 1, katY: H + 1.6, zY: 0.5, bAr: 1, cerceve: yakinRenk(cerceve), stil }), us = (a) => P / 2 + (a - s) * W / w, uy = (b) => 1.5 + (b - y) * H / h;
  if (N) { const Q = N.map(([a, b]) => F.P(a, b, o)); B.C.cok(Q, sove, F.n, { kod: (i) => [K, us(N[i][0]), TIP.SIVA, 1, uy(N[i][1])] }); return; } // biçimli (kemer, daire): köşeler [s, y]
  bas(B, F, s - w / 2, s + w / 2, y, y + h, o, sove, { K, nB: 1, us, uy }); if (!sadeCam) cevre(B, F, s, y, w, h, sove);
}
// camlı kapı takımı: s0..s1 arası kanatlar
export function camKapi(B, F, s0, s1, y0, y1, { cerceve = '#e8eae9', kanat = 0.82, stil = 1, o = 0.06 } = {}) { const n = Math.max(1, Math.round((s1 - s0) / kanat)), p = (s1 - s0) / n, P = yakinBoy(p), H = yakinBoy(y1 - y0), K = cepheKayit({ P, W: P - 0.03, H: H - 0.05, alt: 0, katY: H + 1, zY: 0.5, bAr: 1, cerceve: yakinRenk(cerceve), stil }); F.duvar?.kes.push([s0, s1, y0, y1]); bas(B, F, s0, s1, y0, y1, o, cerceve, { K, nB: n, us: (a) => (a - s0) * P / p, uy: (b) => 0.5 + (b - y0) * H / (y1 - y0) }); }
// kapı önü: sahanlık (en yarı genişlik, derin) ve toprağa inen basamaklar; yaya üstünde yürür
export function basamak(B, F, s, en, derin, y0, renk = ['#c6c0b4', '#bdb7ab']) {
  const o = (v) => { const p = F.P(s, 0, v); return [p[0], p[2]]; }, uc = o(derin + 0.6), yer = Math.min(B.Y(...o(derin * 0.5)), B.Y(...uc)), g = Math.max(0.04, y0 - B.Y(...uc)), n = Math.min(9, Math.max(1, Math.ceil(g / 0.18))), D = 0.3;
  for (let i = 0; i < n; i++) { const d = derin + i * D; B.kutu(...o(d / 2), en + i * 0.02, d / 2, yer - 0.5, y0 - (g * i) / n - 0.015, renk[i % 2], { U: F.d }); }
  const f = (x, z) => { const dx = x - F.a[0], dz = z - F.a[1], a = dx * F.d[0] + dz * F.d[1], v = dx * F.n[0] + dz * F.n[2]; return Math.abs(a - s) < en && v > 0 && v < derin + (n - 1) * D ? y0 - (v <= derin ? 0 : (g * Math.ceil((v - derin) / D)) / n) : null; }; f.yer = [o(derin / 2)]; B.yuru.push(f);
}
// dükkân önü: vitrin ya da inik kepenk; üstünde tabela bandı (yazısız), isteğe bağlı tente
export function dukkan(B, F, s0, s1, y0, y1, { kapali = false, bant, tente, o = 0.05 } = {}) {
  const w = s1 - s0, h = y1 - y0; F.duvar?.kes.push([s0, s1, y0, y1 + (bant ? 0.65 : 0)]); bas(B, F, s0, s1, y0, y1, o, kapali ? '#8d9397' : '#39434a', { tip: kapali ? TIP.KEPENK : TIP.VITRIN, kot: y0 - 0.5, cep: (s, y) => [s - s0, y - y0, w, h] });
  if (bant) { parca(B, F, s0 - 0.15, s1 + 0.15, y1 + 0.08, y1 + 0.62, bant, 0.14, TIP.PVC); if (!B.mobil) for (const [y, d] of [[y1 + 0.62, 1], [y1 + 0.08, -1]]) cokgen(B, [F.P(s0 - 0.15, y, 0), F.P(s1 + 0.15, y, 0), F.P(s1 + 0.15, y, 0.14), F.P(s0 - 0.15, y, 0.14)], bant, [0, d, 0], TIP.PVC); }
  if (tente) { const N = [[s0, y1 + 0.05, 0.05], [s1, y1 + 0.05, 0.05], [s1, y1 - 0.42, 1.25], [s0, y1 - 0.42, 1.25]]; for (const d of [1, -1]) B.C.cok(N.map((q) => F.P(...q)), tente, [0, d, 0], { kod: () => [0, 40, TIP.TENTE, 0, 5], cep: (i) => [N[i][0] - s0, 0, w, 1] }); }
}

let ortak = null;
function malzeme(mobil) {
  if (ortak?.mobil === mobil) return ortak; const bos = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const oz = { vertexColors: true, map: bos }, uGece = { value: 0 }, m = cepheMalzemesi(AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshStandardMaterial({ ...oz, roughness: 0.88 }), { mobil }), once = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { once.call(m, sh, r); sh.uniforms.uGece = uGece; }; m.customProgramCacheKey = () => anahtar() + '|tutak'; return (ortak = { mobil, m, uGece }); // cephe gölgelendiricisi geceyi uGece'den okur
}
// eleskirt-ortak'taki bolumKur + bölüm başına cephe ağı
export function bolumKur(ad, BOLUM, zemin, mobil) {
  const L = [], R = hamKur(ad, BOLUM.map(([ek, o, ciz]) => [ek, o, (B) => { B.C = new Cephe(); B.duvarL = []; ciz(B); duvarBas(B); if (B.C.i.length) L.push([ek, o, B.C]); }]), zemin, mobil); if (!L.length) return R;
  const { m, uGece } = malzeme(mobil); for (const [ek, [x, z], C] of L) { const K = [x, zemin.y(x, z), z], o = new THREE.Mesh(C.geo(K), m); o.name = `${ad}_${ek}_cephe`; o.position.set(...K); o.castShadow = !mobil; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; R.grup.add(o); o.updateMatrixWorld(true); R.sayi.cizim++; R.sayi.ucgen += C.i.length / 3; }
  L.length = 0; const gece = R.geceAyarla; // örgü listeleri bırakılır (gece ayarı bu kapsamı canlı tutuyor)
  return { ...R, geceAyarla: (g = 0) => { gece(g); uGece.value = g; } };
}
