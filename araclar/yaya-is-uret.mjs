// Çalışan yayaların hareketleri (ornek/yaya-is.js): yaya.json'daki Rocketbox duruşlarının (MIT) üstüne kodla üretilir. İndirme yok, bir saniye sürer.
//   node araclar/yaya-is-uret.mjs   → ornek/modeller/yaya/yaya-ek-is.json + .bin (kişi başına 70 kare)
// Yöntem: gövde ve bacaklar bekleme ya da yürüyüş karesinden; kollar (gerekirse bacaklar) hedefe iki kemikli ters kinematikle götürülür.
// Eşyanın yeri burada yazılmaz: oyunda iki elin o anki yerinden bulunur (yaya-is.js esyaYeri).
import fs from 'node:fs';
import * as THREE from '../ornek/lib/three.module.js';
const KLASOR = new URL('../ornek/modeller/yaya/', import.meta.url), J = JSON.parse(fs.readFileSync(new URL('yaya.json', KLASOR))), ham = fs.readFileSync(new URL('yaya.bin', KLASOR)), B = ham.buffer.slice(ham.byteOffset, ham.byteOffset + ham.byteLength);
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, v = (x, y, z) => new V3(x, y, z), KEM = 22, X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1);
const [GOVDE, BEL, , GOGUS, BOYUN, BAS] = [0, 1, 2, 3, 4, 5], SOL = { kol: 7, dirsek: 8, el: 9, but: 10, diz: 11, ayak: 12, y: 1 }, SAG = { kol: 15, dirsek: 16, el: 17, but: 18, diz: 19, ayak: 20, y: -1 }; // solu +x, yüzü +z
const alt = Array.from({ length: KEM }, (_, b) => Array.from({ length: KEM }, (_, d) => d).filter((d) => { for (let k = d; k >= 0; k = J.ust[k]) if (k === b) return true; return false; }));
const yumusak = (a) => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };

class Durus { // K: ölçüsü alınan kişi · W: kemiklerin dünya dönüşü · p: leğenin yeri (m)
  constructor(K) { this.K = K; this.dq = [...Array(KEM).keys()].map((b) => new Q4().fromArray(K.q, b * 4).invert()); this.kay = J.ust.map((u, b) => (u < 0 ? null : v(K.p[b * 3] - K.p[u * 3], K.p[b * 3 + 1] - K.p[u * 3 + 1], K.p[b * 3 + 2] - K.p[u * 3 + 2]).applyQuaternion(this.dq[u]))); }
  al(klip, kare) { const c = J.klip[this.K.c][klip], Q = new Int16Array(B, c.q, c.n * KEM * 4), P = new Float32Array(B, c.p, c.n * 3), f = ((kare % c.n) + c.n) % c.n, a = Math.floor(f), b = (a + 1) % c.n, t = f - a, q = (k, s) => new Q4(Q[(k * KEM + s) * 4], Q[(k * KEM + s) * 4 + 1], Q[(k * KEM + s) * 4 + 2], Q[(k * KEM + s) * 4 + 3]).normalize();
    this.W = [...Array(KEM).keys()].map((s) => q(a, s).slerp(q(b, s), t)); this.p = v(...P.slice(a * 3, a * 3 + 3)).lerp(v(...P.slice(b * 3, b * 3 + 3)), t).multiplyScalar(this.K.bacak); return this.coz(); }
  coz() { const S = (this.S = []); for (let b = 0; b < KEM; b++) { const u = J.ust[b]; S[b] = u < 0 ? this.p.clone() : this.kay[b].clone().applyQuaternion(this.W[u]).add(S[u]); } return this; }
  don(b, eksen, aci) { return this.cevir(b, new Q4().setFromAxisAngle(eksen, aci)); }
  cevir(b, R) { for (const d of alt[b]) this.W[d].premultiply(R); return this.coz(); }
  uzan(ust, orta, uc, hedef, yon) { // iki kemik: uc hedefe, orta eklem yon tarafına bükülür
    const S = this.S, a = S[ust].clone(), l1 = S[orta].distanceTo(a), l2 = S[uc].distanceTo(S[orta]), d0 = hedef.clone().sub(a), d = Math.min(l1 + l2 - 0.006, Math.max(Math.abs(l1 - l2) + 0.02, d0.length())), D = d0.normalize(), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), yn = yon.clone().addScaledVector(D, -yon.dot(D)).normalize();
    const E = a.clone().addScaledVector(D, k).addScaledVector(yn, h), H = a.clone().addScaledVector(D, d); this.cevir(ust, new Q4().setFromUnitVectors(S[orta].clone().sub(a).normalize(), E.clone().sub(a).normalize()));
    return this.cevir(orta, new Q4().setFromUnitVectors(this.S[uc].clone().sub(this.S[orta]).normalize(), H.sub(this.S[orta]).normalize())); }
  kol(T, hedef, yon = v(T.y * 0.75, -0.6, -0.35)) { return this.uzan(T.kol, T.dirsek, T.el, hedef, yon); }
  bas(fn) { // gövde değişirken ayaklar yerinde: fn öncesi ayak yerleri ve dönüşleri korunur
    const A = [SOL, SAG].map((T) => [T, this.S[T.ayak].clone(), [T.ayak, T.ayak + 1].map((b) => this.W[b].clone())]); fn(); this.coz(); for (const [T, yer, d] of A) { this.uzan(T.but, T.diz, T.ayak, yer, v(T.y * 0.12, 0, 1)); d.forEach((q, i) => this.W[T.ayak + i].copy(q)); this.coz(); } return this; }
}

// ---- hareketler: her biri (durus, i, n) → kare ----
const AYAK = (D, ac) => { D.uzan(SOL.but, SOL.diz, SOL.ayak, D.S[SOL.ayak].clone().add(v(ac * 0.6, 0, -0.06)), Z); D.uzan(SAG.but, SAG.diz, SAG.ayak, D.S[SAG.ayak].clone().add(v(-ac * 0.6, 0, 0.12)), Z); };
const YUK = (D) => { const g = D.S[GOGUS]; return [v(0.175, g.y - 0.24, g.z + 0.34), v(-0.175, g.y - 0.24, g.z + 0.34)]; }; // koli kucakta: iki el yanlarında
const HAREKET = {
  supur: { n: 12, sn: 1.9, kare(D, i, n) { // sol el üstte, sağ el altta; uç yerde sağdan sola süpürür, dönüşte biraz kalkar
    const f = (i / n) * Math.PI * 2, s = Math.sin(f), kalk = Math.max(0, -Math.cos(f)); D.al('bekle', 0); AYAK(D, 0.08);
    D.bas(() => { D.p.y -= 0.035; D.p.x += s * 0.02; D.don(BEL, X, 0.2).don(BEL, Y, s * 0.2).don(BOYUN, X, 0.16).don(BAS, X, 0.14).don(BAS, Y, -s * 0.08); });
    const U = v(0.09 + s * 0.05, 1.13, 0.27), uc = v(-0.03 + s * 0.42, 0.03 + kalk * 0.07, 0.92 - s * s * 0.08), yon = uc.clone().sub(U).normalize(); D.kol(SOL, U.clone().addScaledVector(yon, -0.05), v(0.8, -0.35, -0.3)); D.kol(SAG, U.clone().addScaledVector(yon, 0.25)); } },
  kure: { n: 12, sn: 2.7, kare(D, i, n) { // sağ el sapın ucunda, sol el ortasında: it, kaldır, sola savur, dön
    const t = i / n, K = [[0, 0, 0.03, 0], [0.36, 0, 0.02, 0.16], [0.54, 0.12, 0.42, 0.05], [0.68, 0.62, 0.56, 0], [0.82, 0.36, 0.3, 0], [1, 0, 0.03, 0]]; let k = 0; while (t > K[k + 1][0]) k++;
    const a = yumusak((t - K[k][0]) / (K[k + 1][0] - K[k][0])), [sav, yuk, it] = [1, 2, 3].map((q) => K[k][q] + (K[k + 1][q] - K[k][q]) * a); D.al('bekle', 0); AYAK(D, 0.14);
    D.bas(() => { D.p.y -= 0.1 + it * 0.2 - yuk * 0.08; D.p.z += it * 0.7 - 0.07; D.don(BEL, X, 0.86 + it * 0.4 - yuk * 0.7).don(BEL, Y, sav * 0.65).don(BOYUN, X, -0.08).don(BAS, X, -0.06); });
    const g = D.S[GOGUS], U = v(-0.17 + sav * 0.25, g.y - 0.2 - yuk * 0.1, g.z - 0.06 + yuk * 0.12), dx = sav - U.x, dy = yuk - U.y, yon = v(dx, dy, Math.sqrt(Math.max(0.04, 1.27 ** 2 - dy * dy - dx * dx))).normalize(); // ucun yüksekliği (yuk) belli, uzağı sapın boyundan
    D.kol(SAG, U, v(-0.6, 0.1, -0.8)); D.kol(SOL, U.clone().addScaledVector(yon, 0.31)); } },
  tasi: { n: 12, yol: 'yuru', kare(D, i, n) { D.al('yuru', (i / n) * J.klip[D.K.c].yuru.n); D.don(BEL, X, -0.07); const [a, b] = YUK(D); D.kol(SOL, a); D.kol(SAG, b); } },
  tepsi: { n: 12, yol: 'yuru', kare(D, i, n) { D.al('yuru', (i / n) * J.klip[D.K.c].yuru.n); const g = D.S[GOGUS]; D.kol(SAG, v(g.x - 0.27, g.y - 0.3, g.z + 0.25), v(-0.45, -0.8, -0.4)); } },
  tepsidur: { n: 4, sn: 7, kare(D, i, n) { D.al('bekle', (i / n) * 56); const g = D.S[GOGUS]; D.kol(SAG, v(g.x - 0.27, g.y - 0.3, g.z + 0.25), v(-0.45, -0.8, -0.4)); } },
  egil: { n: 8, sn: 1.6, tek: true, kare(D, i, n) { // çömelip yerden alır ya da yere koyar: ortadaki kare en alçak
    const e = yumusak(Math.sin((i / (n - 1)) * Math.PI) * 1.04); D.al('bekle', 0); AYAK(D, 0.1); const [a, b] = YUK(D); D.bas(() => { D.p.y -= e * 0.36; D.p.z -= e * 0.17; D.don(BEL, X, e * 0.72).don(BOYUN, X, e * 0.1); });
    D.kol(SOL, a.lerp(v(0.18, 0.31, 0.46), e)); D.kol(SAG, b.lerp(v(-0.18, 0.31, 0.46), e)); } },
  tezgah: { n: 10, sn: 3.4, kare(D, i, n) { // tezgâhtaki sandığı düzeltir: eller sırayla uzanır
    const f = (i / n) * Math.PI * 2, s = Math.sin(f), c = Math.cos(f); D.al('bekle', 0); D.don(BEL, X, 0.24 + 0.05 * c).don(BEL, Y, s * 0.12).don(BOYUN, X, 0.18).don(BAS, X, 0.16).don(BAS, Y, s * 0.12);
    D.kol(SOL, v(0.17 + 0.09 * s, 0.97 + 0.06 * Math.max(0, s), 0.42 + 0.06 * c)); D.kol(SAG, v(-0.18 + 0.1 * s, 0.97 + 0.07 * Math.max(0, -s), 0.42 - 0.07 * c)); } },
};

const cikti = { klip: { e: {}, k: {} } }, parca = []; let bayt = 0; const yaz = (d) => { const b = Buffer.from(d.buffer, d.byteOffset, d.byteLength), y = bayt; parca.push(b); bayt += b.length; const e = (4 - bayt % 4) % 4; if (e) { parca.push(Buffer.alloc(e)); bayt += e; } return y; };
for (const c of ['e', 'k']) { const K = J.kisi.find((k) => k.c === c); let top = 0;
  for (const [ad, h] of Object.entries(HAREKET)) {
    const Q = new Int16Array(h.n * KEM * 4), P = new Float32Array(h.n * 3), once = [], olc = K.boy / 1.76, D = new Durus(K), kol = D.kol; if (!h.yol) D.kol = function (T, p, y) { return kol.call(this, T, p.clone().multiplyScalar(olc), y); }; // sayılar 1,76 m'lik kişiye göre
    for (let i = 0; i < h.n; i++) { h.kare(D, i, h.n); P.set(D.p.clone().divideScalar(K.bacak).toArray(), i * 3); D.W.forEach((q, b) => { q.normalize(); if (once[b] && once[b].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); once[b] = q.clone(); Q.set(q.toArray().map((a) => Math.round(a * 32767)), (i * KEM + b) * 4); }); }
    const y = h.yol && J.klip[c][h.yol], sn = y ? y.n / y.ks : h.sn; cikti.klip[c][ad] = { n: h.n, ks: +((h.tek ? h.n - 1 : h.n) / sn).toFixed(3), hiz: y ? y.hiz : 0, ...(h.tek ? { tek: true } : {}), q: yaz(Q), p: yaz(P) }; top += h.n;
  }
  console.log(c, K.ad, 'kare', top);
}
fs.writeFileSync(new URL('yaya-ek-is.bin', KLASOR), Buffer.concat(parca)); fs.writeFileSync(new URL('yaya-ek-is.json', KLASOR), JSON.stringify(cikti)); console.log('yaya-ek-is.bin', Math.round(bayt / 1024), 'KB');
