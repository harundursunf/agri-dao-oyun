// Diyadin'in futbol sahası, kapalı spor salonu ve yanındaki küçük yapı (kodla çizim); yapı araçları ve malzeme ornek/diyadin-kamu.js ile ortak.
//   STAT_YER | statVeri(sehir): dunyaKur'dan önce, otomatik kutuları kaldırır | statBos(x, z) | statKur(zemin, { mobil }) → { grup, geceAyarla, sayi }
// Uydudan ölçülen: saha 91,3 × 58,4 m ve yönü, bütün çizgiler, yaylı iki uç (koyu yeşil), çevresindeki 4 m'lik turuncu şerit, kalelerin yeri, güneybatı kenarındaki
//   alçak beyaz beton sıralar, kuzeybatı duvarı, kırmızı damlı salon (39 × 58 m, gölgeden ~9 m) ve kırmızı damlı küçük yapı. Işık direği ve çatılı tribün görünmüyor: çizilmedi.
// TAHMİN: büyük kırmızı yapının spor salonu, küçüğün soyunma olduğu; bütün cepheler, pencere ve kapılar; beton sıraların kaç basamak olduğu (iki) ve boyu; duvarın boyu.
import { cerceve, dik, birlesim, icinde, orta, uz, ara, bir, sirala, cift, kutular, uzakta, bolumKur } from './diyadin-kamu.js';

const S = cerceve([-812, -1205.5], [60.5, 68.3]), YB = 45.65, YE = 29.2; // u: uzun eksen (güneydoğuya), v: güneybatıya
// turuncu şeridin iç ve dış kenarı: yanlarda düz, uçlarda basık yay (kose u, yan v, uc: yayın tepesi)
const IC = { k: 46.2, v: 30.3, uc: 52.6 }, DIS = { k: 47.4, v: 34.2, uc: 55.8 }, yayR = ({ k, v, uc }) => (v * v + (uc - k) ** 2) / (2 * (uc - k));
const yari = (K, v) => { const R = yayR(K); return Math.max(K.k, K.uc - R + Math.sqrt(Math.max(0, R * R - v * v))); }; // v'deki uç uzaklığı
const cevre = (K, n) => [1, -1].flatMap((s) => sirala(n + 1, (i) => { const v = s * K.v * (1 - (2 * i) / n) * -1; return [s * yari(K, v), v]; })); // yerel halka
const HALKA = cevre(DIS, 12).map((q) => S(...q)), SALON = cerceve([-881.4, -1141.2], [4.9, 57.7]), SALON_R = [-28.9, -19.4, 28.9, 19.4], SOY = cerceve([-843.3, -1178.6], [12.1, 13.2]), SOY_R = [-8.9, -3.9, 8.9, 3.9];
const TABAN = { spor: dik(SALON_R).map((q) => SALON(...q)), soyunma: dik(SOY_R).map((q) => SOY(...q)) };
const SIRA = [[-44.6, -23.2], [-21.8, -8.6], [12.2, 20.6], [22, 31.4]]; // beton sıraların u aralıkları (güneybatı kenarı)
const DUVAR = [[-911.4, -1197.6], [-840.4, -1258.4]], AVLU = [[-856, -1152], [-855, -1136], [-838, -1137.6], [-838, -1145], [-845.6, -1151], [-846.4, -1170.5], [-851.6, -1170.5], [-852, -1156]];
const buyut = (P, d) => { const o = orta(P); return P.map((q) => { const l = uz(o, q); return [q[0] + ((q[0] - o[0]) / l) * d, q[1] + ((q[1] - o[1]) / l) * d]; }); }, SINIR = [buyut(HALKA, 3.6), ...Object.values(TABAN).map((p) => buyut(p, 2.4)), AVLU], KUTU = SINIR.map((p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]);
export const STAT_YER = [{ x: -812, z: -1205, r: 65 }, { x: -881, z: -1141, r: 45 }];
export const statBos = (x, z) => KUTU.some((k, i) => x > k[0] && x < k[2] && z > k[1] && z < k[3] && icinde(x, z, SINIR[i]));

export function statVeri(sehir) { // başka ilçede, boş veride ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.binalar) || sehir.diyadinStat) return 0; const O = sehir.binalar.map((b) => (!b.ozel && b.p && cift(b.p).length > 2 ? orta(cift(b.p)) : null)), T = Object.values(TABAN), yakin = (t) => O.some((q) => q && uz(q, orta(t)) < 5); if (!T.every(yakin)) return 0;
  const once = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((_, i) => !O[i] || !(T.some((t) => icinde(...O[i], t)) || icinde(...O[i], HALKA)));
  for (const [k, p] of Object.entries(TABAN)) sehir.binalar.push({ id: 'ozel-diyadin-' + k, p: p.flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !SINIR.slice(0, 3).some((p) => icinde(x, z, p)) && !(x > DUVAR[0][0] && x < DUVAR[1][0] && Math.abs((x - DUVAR[0][0]) * 0.65 + (z - DUVAR[0][1]) * 0.76) < 0.9));
  const DK = kutular([HALKA, ...T], 0.1); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = cift(w.p ?? w); if (uzakta(p, DK)) return true; const n = p.flatMap((a, i) => (i ? sirala(5, (k) => ara(p[i - 1], a, k / 4)) : [])); return !n.some((q) => icinde(...q, HALKA) || T.some((t) => icinde(...q, t))); });
  (sehir.sehirZemin ??= []).push({ p: AVLU.flat().map(bir), t: 'otopark' }); (sehir.agacOlculu ??= []).push(HALKA.flat().map(bir), AVLU.flat().map(bir)); sehir.diyadinStat = true; return once + T.length - sehir.binalar.length;
}

function sahaCiz(B) {
  const { mobil, Y, A } = B, UST = [0, 1, 0], CIM = '#3a7040', UC = '#2f7158', TUR = '#b5673f', E = mobil ? 0.1 : 0.08, EC = E + 0.035, n = mobil ? 14 : 28, m = mobil ? 9 : 17, nk = (u, v, e) => { const q = S(u, v); return [q[0], Y(...q) + e, q[1]]; };
  const yama = (N, renk) => B.siva(N.map(([u, v]) => nk(u, v, E)), renk, UST), vs = sirala(m + 1, (j) => -IC.v + (2 * IC.v * j) / m), us = sirala(n + 1, (i) => -IC.k + (2 * IC.k * i) / n);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) yama([[us[i], vs[j]], [us[i + 1], vs[j]], [us[i + 1], vs[j + 1]], [us[i], vs[j + 1]]], CIM);
  for (const s of [-1, 1]) for (let j = 0; j < m; j++) for (let k = 0, h = mobil ? 2 : 3; k < h; k++) { const a = yari(IC, vs[j]) - IC.k, b = yari(IC, vs[j + 1]) - IC.k, u = (d, t) => s * (IC.k + (d * t) / h); yama([[u(a, k), vs[j]], [u(a, k + 1), vs[j]], [u(b, k + 1), vs[j + 1]], [u(b, k), vs[j + 1]]], UC); }
  // turuncu şerit: iç ve dış halka karşılıklı
  { const yan = mobil ? 8 : 20, uc = mobil ? 9 : 15, tam = (K) => { const u = cevre(K, uc), d = (a, b) => sirala(yan - 1, (i) => ara(a, b, (i + 1) / yan)); return [...u.slice(0, uc + 1), ...d(u[uc], u[uc + 1]), ...u.slice(uc + 1), ...d(u.at(-1), u[0])]; }, P = tam(IC), Q = tam(DIS), L = P.length; for (let i = 0; i < L; i++) { const j = (i + 1) % L; yama([P[i], P[j], Q[j], Q[i]], TUR); const [a, b] = [S(...Q[i]), S(...Q[j])], o = [(a[0] + b[0]) / 2 - S.O[0], 0, (a[1] + b[1]) / 2 - S.O[1]]; B.duz([nk(...Q[i], E), nk(...Q[j], E), nk(...Q[j], -0.4), nk(...Q[i], -0.4)], '#a59d8d', o); B.cizgi(S(...P[i]), S(...P[j]), 0.14, '#ded7c8', EC); } }
  // saha çizgileri
  const cz = (u0, v0, u1, v1) => B.cizgi(S(u0, v0), S(u1, v1), 0.13, '#eef0ea', EC), kut = (u0, u1, h) => { cz(u0, -h, u1, -h); cz(u1, -h, u1, h); cz(u1, h, u0, h); }, yay = (cu, r, t0, t1, k) => { for (let i = 0; i < k; i++) { const a = t0 + ((t1 - t0) * i) / k, b = t0 + ((t1 - t0) * (i + 1)) / k; cz(cu + r * Math.cos(a), r * Math.sin(a), cu + r * Math.cos(b), r * Math.sin(b)); } };
  for (const v of [-YE, YE]) cz(-YB, v, YB, v); for (const u of [-YB, 0, YB]) cz(u, -YE, u, YE); yay(0, 9.15, 0, 2 * Math.PI, mobil ? 16 : 32); const f = Math.acos(5.5 / 9.15);
  for (const s of [-1, 1]) { kut(s * YB, s * (YB - 16.5), 20.16); kut(s * YB, s * (YB - 5.5), 9.16); const o = s > 0 ? Math.PI : 0; yay(s * (YB - 11), 9.15, o - f, o + f, mobil ? 5 : 10); // kale: boru ve ağ
    const BYZ = '#f4f4f0', g = s * YB, r = s * (YB + 1.9), k = 3.66; for (const v of [-k, k]) { const p = S(g, v), y = Y(...p); B.boru([p[0], y - 0.2, p[1]], [p[0], y + 2.44, p[1]], 0.06, BYZ); B.engel.push([...p, p[0], p[1] + 0.01, 0.14]); if (!mobil) { B.boru(nk(g, v, 2.44), nk(s * (YB + 0.8), v, 2.4), 0.03, BYZ, 3); B.boru(nk(s * (YB + 0.8), v, 2.4), nk(r, v, 0.05), 0.03, BYZ, 3); } } if (!mobil) for (const [a, b] of [[S(g, -k), S(r, -k)], [S(g, k), S(r, k)], [S(r, -k), S(r, k)]]) B.engel.push([...a, ...b, 0.08]); /* ağın içinden geçilmez */ B.boru(nk(g, -k, 2.44), nk(g, k, 2.44), 0.06, BYZ);
    if (!mobil) { const ag = (N, w, h) => B.T.cok(N, '#f0f2f0', UST, [[0, 0], [w, 0], [w, h], [0, h]]); ag([nk(r, -k, 0.05), nk(r, k, 0.05), nk(s * (YB + 0.8), k, 2.4), nk(s * (YB + 0.8), -k, 2.4)], 30, 11); ag([nk(s * (YB + 0.8), -k, 2.4), nk(s * (YB + 0.8), k, 2.4), nk(g, k, 2.44), nk(g, -k, 2.44)], 30, 3.4); for (const v of [-k, k]) ag([nk(g, v, 0.05), nk(r, v, 0.05), nk(s * (YB + 0.8), v, 2.4), nk(g, v, 2.44)], 8, 10); } }
  // güneybatı kenarı: iki basamaklı alçak beton sıra
  for (const [a, b] of SIRA) { const k = Math.max(1, Math.round((b - a) / (mobil ? 12 : 5))); for (let i = 0; i < k; i++) { const p = a + ((b - a) * i) / k, q = a + ((b - a) * (i + 1)) / k, G = B.yuz(S(p, DIS.v + 0.5), S(q, DIS.v + 0.5), Math.max(Y(...S(p, DIS.v + 1.2)), Y(...S(q, DIS.v + 1.2)))); B.kutu(G, 0, G.L, -0.7, 0.42, 0, 0.75, '#e4e2da', { arka: true, uc: i === 0 || i === k - 1 }); B.kutu(G, 0, G.L, -0.7, 0.84, 0.75, 1.45, '#dad7ce', { arka: true, uc: i === 0 || i === k - 1 }); } B.engel.push([...S(a, DIS.v + 1.2), ...S(b, DIS.v + 1.2), 0.7]); }
  B.duvar(...DUVAR, 1.4, '#c9c0ae', '#b7ad9b');
}
function salonCiz(B) { // düz cepheli büyük salon: az eğimli kırmızı beşik dam, üstte pencere şeridi
  const { mobil } = B, H = 8.4, P = birlesim([SALON_R]).halka.map((q) => SALON(...q)), y = B.kot(P) + 0.3, KR = '#e9e3d5', AL = '#c9b48e';
  P.forEach((a, i) => { const F = B.yuz(a, P[(i + 1) % 4], y), uzun = F.L > 50, dogu = uzun && F.n[0] > 0; B.siva(B.dort(F, 0, F.L, 0, H), KR, F.n); B.dip(F, '#a39c8e', 0.5);
    const n = Math.round(F.L / 6.4), g = F.L / n; for (let k = 0; k < n; k++) { const m = (k + 0.5) * g; B.serit(F, m - g * 0.36, m + g * 0.36, H - 2.7, H - 1.1, 0.03, 'bant', 9.6); if (!mobil) B.kutu(F, m - g * 0.38, m + g * 0.38, H - 2.82, H - 2.7, 0, 0.14, '#d5cfc0', { alt: true }); } if (!mobil) for (let k = 0; k <= n; k++) B.kutu(F, Math.max(0, k * g - 0.25), Math.min(F.L, k * g + 0.25), 0.5, H, 0, 0.16, '#ddd5c4', { ust: false });
    if (dogu) { const p = F.xz(0), s = (-858 - p[0]) * F.d[0] + (-1146 - p[1]) * F.d[2]; B.giris(F, s, { en: 4.4, y: 3.3, der: 3.2, renk: '#d9cfba', sac: '#9c2f31' }); } });
  B.damlar(SALON, [SALON_R], y + H, 0.7, '#a93f3e', { egim: 0.1, besik: true, uc: KR, alin: AL, kal: 0.35 });
}
function soyunmaCiz(B) { const H = 3.3, P = birlesim([SOY_R]).halka.map((q) => SOY(...q)), y = B.kot(P) + 0.25; P.forEach((a, i) => { const F = B.yuz(a, P[(i + 1) % 4], y), bati = F.n[0] < -0.5 && F.L > 12; B.cephe(F, { kat: 1, kh: H, bant: 'konut', renk: '#e8dfcb', sagir: !bati && F.L > 12 }); B.dip(F); if (bati) for (const s of [F.L * 0.3, F.L * 0.7]) { B.kutu(F, s - 0.75, s + 0.75, 0, 2.5, 0, 0.12, '#d3c8b2'); B.resim(F, s - 0.55, s + 0.55, 0, 2.2, 0.14, 'kapiB'); B.basamak(F, s - 0.9, s + 0.9, 1.1, '#bdb8ac'); } }); B.damlar(SOY, [SOY_R], y + H, 0.45, '#a93f3e', { egim: 0.22, besik: true, uc: '#e8dfcb' }); }

export function statKur(zemin, { mobil = false } = {}) { return bolumKur('diyadin_stat', [['saha', [-812, -1205], sahaCiz], ['salon', [-870, -1150], (B) => { salonCiz(B); soyunmaCiz(B); }]], zemin, mobil); }
export const STAT_OLCU = { TABAN, HALKA, SINIR, S, YURU: [[[-812, -1205], [-835, -1180]], [[-846, -1146], [-860.5, -1146]]] }; // deneme betiği için
