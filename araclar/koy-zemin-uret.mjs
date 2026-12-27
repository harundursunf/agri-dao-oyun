// Bütün köylerin dere yatakları: evlere yakın dereler köy zeminine oyulacak çizgiye çevrilir (ornek/koy-ince-zemin.js bunları okur).
//   A: haritadaki (OSM) derenin köyden geçen parçası. B: haritada olmayan ama yükselti verisinde suyu ≥1,5 km²'den toplayan VE gerçekten bir vadinin
//   dibinde duran çizgi (24 köyün uydu karesinde bakıldı: vadideki çizgiler yatağa 10–20 m içinde oturuyor, düz ovadakiler tutmuyor; onlar alınmaz).
// Çizgi, çevresindeki en alçak yere ve evlerden uzağa çekilir (en kısa yol araması). Kot: arazi − derinlik, akış yönünde hep alçalır.
// DERİNLİK TAHMİNDİR: su toplayan alanla büyür (1–2,8 m); ölçülmüş veri yok. Elle okunan köyler (koy-zemin-yaz.mjs: Esnemez) burada atlanır.
// Kullanım: node araclar/koy-zemin-uret.mjs <ilçe> …   → ornek/veri/<ilçe>/koy/dere.json (elle değiştirilmez)
import fs from 'node:fs';
import path from 'node:path';
import { ilceAl, akisAl } from './koy-dere-akis.mjs';

const EV_SINIR = 5, EV_R = 185, KASABA_PAY = 260, ADIM = 6, YAN = 9, YANN = 3, sik = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { const t = sik((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// kendi modülü araziyi düzenleyen ya da çizen yerler (ornek/*.js içindeki *_YER) ve koyler.js OZEL
const DISARI = { diyadin: [[-10060, 6070, 620], [-11008, 7838, 260], [-12015, 2647, 230], [-1890, 5190, 700], [-1610, 5780, 600]], hamur: [[16460, 8690, 360]], dogubayazit: [[-18169, 17301, 400], [23473, 11066, 300], [9057, 8858, 400]] };
const ELLE = { dogubayazit: ['k2292610116'] };

export async function uret(ad) {
  const I = await ilceAl(ad), a = await akisAl(I), { V, bin, meta } = I, K = V.karo, H16 = new Uint16Array(bin.buffer, bin.byteOffset, bin.length / 2), NN = K.n * K.n;
  const sira = new Map(K.liste.map(([p, q], i) => [p + ',' + q, i])), karoVar = (x, z) => sira.has(Math.floor((x - K.x0) / K.boy) + ',' + Math.floor((z - K.z0) / K.boy));
  const yer = (x, z) => { const p = Math.floor((x - K.x0) / K.boy), q = Math.floor((z - K.z0) / K.boy), i = sira.get(p + ',' + q); if (i === undefined) return NaN;
    const fx = (x - K.x0 - p * K.boy) / K.adim, fz = (z - K.z0 - q * K.boy) / K.adim, c = Math.min(K.n - 2, Math.floor(fx)), r = Math.min(K.n - 2, Math.floor(fz)), s = fx - c, t = fz - r, h = (m, n) => 1000 + H16[i * NN + n * K.n + m] / 10;
    return s + t <= 1 ? h(c, r) + (h(c + 1, r) - h(c, r)) * s + (h(c, r + 1) - h(c, r)) * t : h(c + 1, r + 1) + (h(c, r + 1) - h(c + 1, r + 1)) * (1 - s) + (h(c + 1, r) - h(c + 1, r + 1)) * (1 - t); };
  // oyulabilir mi: karosu var, karo bölgesinin kenarı (200 m'si kaba araziye karışır) ve kasaba kutusu değil, özel yer değil
  const Y = meta.yakin, EK = Object.values(meta.ekler ?? {}), kutuda = (b, x, z, p) => x > b.x0 - p && x < b.x0 + (b.nx - 1) * b.dx + p && z > b.z0 - p && z < b.z0 + (b.nz - 1) * b.dz + p, dis = [...(DISARI[ad] ?? [])];
  for (const id of ELLE[ad] ?? []) { const k = V.koyler.find((q) => q.id === id); dis.push([k.x, k.z, 900]); }
  const acik = (x, z) => karoVar(x, z) && ![[215, 0], [-215, 0], [0, 215], [0, -215], [150, 150], [-150, 150], [150, -150], [-150, -150]].some(([p, q]) => !karoVar(x + p, z + q)) && !kutuda(Y, x, z, KASABA_PAY) && !EK.some((e) => kutuda(e, x, z, 60)) && !dis.some(([p, q, r]) => Math.hypot(x - p, z - q) < r);
  // evler: 50 m'lik kovada kenarlar
  const EH = 50, evKova = new Map(), no = (p, q) => (p + 4096) * 8192 + q + 4096; let evN = 0;
  for (const k of V.koyler) for (const b of k.binalar) { let x = 0, z = 0; for (const q of b.p) { x += q[0] / b.p.length; z += q[1] / b.p.length; } let r = 0; for (const q of b.p) r = Math.max(r, Math.hypot(q[0] - x, q[1] - z)); const e = { x, z, r, p: b.p, koy: k.binalar.length >= 4 }, c = no(Math.floor(x / EH), Math.floor(z / EH)); if (!evKova.has(c)) evKova.set(c, []); evKova.get(c).push(e); evN++; }
  const evYakin = (x, z, R) => { const L = [], n = Math.ceil((R + 25) / EH), i = Math.floor(x / EH), j = Math.floor(z / EH); for (let p = -n; p <= n; p++) for (let q = -n; q <= n; q++) for (const e of evKova.get(no(i + p, j + q)) ?? []) if (Math.hypot(e.x - x, e.z - z) - e.r < R) L.push(e); return L; };
  const kenarUz = (x, z, p) => { let e = 1e9, ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, t = sik(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); e = Math.min(e, Math.hypot(x - ax - dx * t, z - az - dz * t)); if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) ic = !ic; } return ic ? -e : e; };
  const evUzak = (x, z, R) => { let e = R; for (const q of evYakin(x, z, R)) e = Math.min(e, kenarUz(x, z, q.p)); return e; };
  const evVar = (x, z, R) => evYakin(x, z, R).some((e) => e.koy); // yatak yalnız dört evden büyük yerleşimin yanında aranır, ama her evden kaçar
  const havza = (x, z) => { const i = Math.floor((x - a.x0) / a.D), j = Math.floor((z - a.z0) / a.D); let e = 0; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) e = Math.max(e, a.A[(j + q) * a.W + i + p] ?? 0); return e; };

  const boyu = (n) => { let s = 0; for (let i = 1; i < n.length; i++) s += Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); return s; };
  const ornekle = (n, adim) => { const T = boyu(n), m = Math.max(2, Math.round(T / adim)), r = []; let i = 1, s = 0; for (let k = 0; k <= m; k++) { const h = (T * k) / m; for (;;) { const L = Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); if (s + L >= h - 1e-9 || i === n.length - 1) { const t = L ? sik((h - s) / L, 0, 1) : 0; r.push([n[i - 1][0] + (n[i][0] - n[i - 1][0]) * t, n[i - 1][1] + (n[i][1] - n[i - 1][1]) * t, h]); break; } s += L; i++; } } return r; };
  const yumusat = (n, kez) => { let P = n.map((q) => [q[0], q[1]]); for (let k = 0; k < kez; k++) P = P.map((q, i) => (i && i < P.length - 1 ? [(P[i - 1][0] + 2 * q[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * q[1] + P[i + 1][1]) / 4] : q)); return P; };

  // çizgiyi yanlara kaydırarak en alçak ve evden uzak yeri bulur (dinamik programlama); uçlar yerinde kalır. yan: en çok kayma (YAN·YANN m)
  const yerlestir = (n, { yanN, agirY, agirS }) => {
    const P = ornekle(n, ADIM), M = P.length, S = 2 * yanN + 1, mal = [], ad_ = [], nor = P.map((_, i) => { const p = P[Math.max(0, i - 2)], q = P[Math.min(M - 1, i + 2)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; });
    let onc = null; const iz = [];
    for (let i = 0; i < M; i++) {
      const uc = Math.min(i, M - 1 - i), y0 = yer(P[i][0], P[i][1]), sat = new Float64Array(S), geri = new Int8Array(S);
      for (let s = 0; s < S; s++) { const o = (s - yanN) * YANN, x = P[i][0] + nor[i][0] * o, z = P[i][1] + nor[i][1] * o; if (Math.abs(s - yanN) > uc * 1.5) { sat[s] = 1e9; continue; }
        const e = evUzak(x, z, 10), y = yer(x, z); let c = agirS * (o / 10) ** 2 + agirY * (Number.isNaN(y) ? 50 : y - y0); if (e < 8) c += 2.5 * (8 - e) + (e < 6 ? 12 : 0) + (e < 3 ? 40 : 0);
        if (onc) { let en = Infinity; for (let d = -1; d <= 1; d++) { const t = s + d; if (t < 0 || t >= S) continue; const v = onc[t] + (d ? 0.35 : 0); if (v < en) { en = v; geri[s] = d; } } c += en; }
        sat[s] = c; }
      iz.push(geri); onc = sat; mal.push(sat); }
    let s = yanN; const kay = new Array(M); for (let i = M - 1; i >= 0; i--) { kay[i] = (s - yanN) * YANN; s += iz[i][s]; }
    return yumusat(P.map((q, i) => [q[0] + nor[i][0] * kay[i], q[1] + nor[i][1] * kay[i]]), 3);
  };

  const sonuc = [], osmKes = [], RED = { ev: 0, kot: 0, kisa: 0, duz: 0 };
  // çizgi → oyulacak dere. Uçlarda derinlik söner; yatak evin 2 m yakınından geçiyorsa ya da kotu 4,5 m'den derine düşüyorsa o yerde kesilir
  const YH = 40, yatakKova = new Map(), yatakEkle = (r) => r.n.forEach(([x, z], i) => { const c = no(Math.floor(x / YH), Math.floor(z / YH)); if (!yatakKova.has(c)) yatakKova.set(c, []); yatakKova.get(c).push([x, z, r.kot[i]]); });
  const yatakAl = (x, z, R) => { let e = R, y = null; const i = Math.floor(x / YH), j = Math.floor(z / YH); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const w of yatakKova.get(no(i + p, j + q)) ?? []) { const u = Math.hypot(w[0] - x, w[1] - z); if (u < e) { e = u; y = w; } } return y; };
  const dereYap = (n, { tur, osm, s0, s1, acikBas, acikSon }) => {
    const N = ornekle(n, ADIM), T = N.at(-1)[2], ham = N.map(([x, z]) => { let t = 0; for (const [p, q] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) t += yer(x + p, z + q) / 5; return t; }); if (ham.some(Number.isNaN)) return 'kot';
    const duz = ham.map((_, i) => { let t = 0, w = 0; for (let j = -4; j <= 4; j++) if (ham[i + j] !== undefined) { const u = 5 - Math.abs(j); t += ham[i + j] * u; w += u; } return t / w; });
    const m = N.length, bas = duz.slice(0, Math.min(8, m >> 1)), sn = duz.slice(-Math.min(8, m >> 1)), ort = (L) => L.reduce((p, q) => p + q, 0) / L.length; if (ort(bas) < ort(sn) - 0.3) return 'ters';
    const nehir = tur === 'river', kk = tur === 'ditch' || tur === 'drain' || tur === 'canal', tohum = Math.sin(N[0][0] * 0.37 + N[0][1] * 0.71) * 100;
    let AH = 0; for (let i = 0; i < m; i += 4) AH = Math.max(AH, havza(N[i][0], N[i][1])); if (osm !== undefined) AH = Math.max(AH, 0.8);
    const D0 = nehir ? 1.7 : kk ? 0.9 : sik(1.25 + 0.75 * Math.log10(Math.max(AH, 0.3) / 0.8), 1.15, 2.6), tb = nehir ? 4.6 : kk ? 1.6 : sik(1.6 + 0.45 * Math.log10(Math.max(AH, 0.3) / 0.8), 1.6, 2.4);
    const kot = N.map(([, , h], i) => { const uc = (acikBas ? 1 : yum(0, 34, h)) * (acikSon ? 1 : yum(0, 34, T - h)), d = D0 * (1 + 0.16 * Math.sin(h / 23 + tohum) + 0.1 * Math.sin(h / 57 + tohum * 2)); return duz[i] - (0.12 + (d - 0.12) * uc); });
    const ana = acikSon && yatakAl(N[m - 1][0], N[m - 1][1], 7); if (ana && ana[2] < kot[m - 1]) for (let i = 0; i < m; i++) kot[i] += (ana[2] + 0.02 - kot[i]) * yum(36, 0, T - N[i][2]); // yalnız aşağı: ana yatak yamaçta kalmışsa kol yukarı çekilmez
    for (let i = 1; i < m; i++) kot[i] = Math.min(kot[i], kot[i - 1] - 0.012);
    const der = N.map((_, i) => ham[i] - kot[i]), enD = Math.max(...der); if (enD > D0 + 2.2 && enD > 4.2) return { red: 'kot', yer: N[der.indexOf(enD)][2] / T };
    let enE = EV_SINIR, enI = -1; for (let i = 0; i < m; i++) { const e = evUzak(N[i][0], N[i][1], EV_SINIR); if (e < enE) { enE = e; enI = i; } } if (enI >= 0) return { red: 'ev', yer: N[enI][2] / T }; // ev yatağın dibinde: orada zemin oyulmaz, su tümseğe çıkardı
    const kuru = osm === undefined && AH < 6; // haritada yok ve havzası küçük: yazın susuz
    return { tur, osm, s0, s1, AH, gen: nehir ? 7 : kk ? 0.8 : +sik(0.9 + 0.35 * Math.log10(Math.max(AH, 0.3) / 0.8), 0.8, 1.7).toFixed(1), kuru: kuru ? 1 : 0, tb: +tb.toFixed(1), n: N, kot, D0, enD, ort: ort(der) };
  };
  const parcala = (n, kabul) => { // kabul(x, z) olan aralıklar; 90 m'den kısa boşluklar birleşir (boşluk açık yerdeyse), iki uca 45 m eklenir
    const P = ornekle(n, ADIM), T = P.at(-1)[2], ok = P.map(([x, z]) => kabul(x, z)), serb = P.map(([x, z]) => acik(x, z)), L = []; let b = -1;
    for (let i = 0; i <= P.length; i++) { if (ok[i] && b < 0) b = i; if (!ok[i] && b >= 0) { L.push([b, i - 1]); b = -1; } }
    const G = Math.round(55 / ADIM), B = []; for (const [p, q] of L) { let c = p, d = q; for (let k = 0; k < G && c > 0 && serb[c - 1]; k++) c--; for (let k = 0; k < G && d < P.length - 1 && serb[d + 1]; k++) d++; const s = B.at(-1); if (s && c <= s[1] + 1) s[1] = d; else B.push([c, d]); }
    return B.filter(([p, q]) => (q - p) * ADIM >= 70).map(([p, q]) => ({ n: P.slice(p, q + 1).map((r) => [r[0], r[1]]), s0: p ? P[p][2] : 0, s1: q === P.length - 1 ? T : P[q][2], bas: !p, son: q === P.length - 1 }));
  };
  const dene = (P0, o, ayar, derin = 0) => { // yerleştir; bir yerde olmuyorsa yalnız orası (±14 m) çıkarılır, iki yanı ayrı ayrı denenir
    const T = boyu(P0); if (T < 70) { RED.kisa++; return; }
    let Q = yerlestir(P0, ayar), oo = o, ters = false, r = dereYap(Q, oo); if (r === 'ters') { ters = true; Q = [...Q].reverse(); oo = { ...o, acikBas: o.acikSon, acikSon: o.acikBas }; r = dereYap(Q, oo); }
    if (typeof r === 'object' && !r.red) { sonuc.push(r); yatakEkle(r); return; } if (typeof r !== 'object' || derin > 7) { RED[r.red ?? 'kot']++; return; }
    const u = ters ? 1 - r.yer : r.yer, P = ornekle(P0, ADIM), c = u * T, sol = P.filter((q) => q[2] <= c - 14), sag = P.filter((q) => q[2] >= c + 14), L = o.s1 - o.s0, kes = (q) => q.map((w) => [w[0], w[1]]);
    if (sol.length > 3) dene(kes(sol), { ...o, s1: o.s0 + (L * sol.at(-1)[2]) / T, acikSon: false }, ayar, derin + 1); else RED.kisa++;
    if (sag.length > 3) dene(kes(sag), { ...o, s0: o.s0 + (L * sag[0][2]) / T, acikBas: false }, ayar, derin + 1); else RED.kisa++;
  };

  // A: haritadaki dereler
  const osmKova = new Map(), OH = 60;
  const dugum = new Map(), dNo = (q) => Math.round(q[0]) + ',' + Math.round(q[1]); for (const r of V.dereler ?? []) for (const k of new Set(r.n.map(dNo))) dugum.set(k, (dugum.get(k) ?? 0) + 1); // iki dere parçasının ortak düğümü
  (V.dereler ?? []).forEach((r, i) => { if (r.n.length < 2) return; for (const [x, z] of ornekle(r.n, 20)) { const c = no(Math.floor(x / OH), Math.floor(z / OH)); if (!osmKova.has(c)) osmKova.set(c, []); osmKova.get(c).push([x, z]); }
    if (!r.n.some(([x, z]) => evVar(x, z, 700))) return;
    for (const p of parcala(r.n, (x, z) => evVar(x, z, EV_R) && acik(x, z))) dene(p.n, { tur: r.tur, osm: i, s0: p.s0, s1: p.s1, acikBas: p.bas && dugum.get(dNo(r.n[0])) > 1, acikSon: p.son && dugum.get(dNo(r.n.at(-1))) > 1 }, { yanN: r.tur === 'river' ? 3 : 4, agirY: 0.5, agirS: 1.1 }); });
  const osmYakin = (x, z, R) => { const n = Math.ceil(R / OH), i = Math.floor(x / OH), j = Math.floor(z / OH); for (let p = -n; p <= n; p++) for (let q = -n; q <= n; q++) for (const [u, v] of osmKova.get(no(i + p, j + q)) ?? []) if (Math.hypot(u - x, v - z) < R) return true; return false; };
  const osmSay = sonuc.length;

  // B: hesaplanan çizgiler. Uç göz: havzası eşiği yeni aşan göz; akış aşağı izlenir, başka çizgiye değince biter
  const ESIK = 1.5, gelen = new Uint8Array(a.A.length), dizi = new Int32Array(a.A.length); for (let k = 0; k < a.A.length; k++) if (a.A[k] >= ESIK && a.yon[k] >= 0) gelen[a.yon[k]]++;
  const X = (k) => a.x0 + ((k % a.W) + 0.5) * a.D, Z = (k) => a.z0 + (Math.floor(k / a.W) + 0.5) * a.D;
  const uclar = []; for (let k = 0; k < a.A.length; k++) if (a.A[k] >= ESIK && !gelen[k]) uclar.push(k); uclar.sort((p, q) => a.A[q] - a.A[p]);
  const vadi = (n, i) => { const [x, z] = n[i], p = n[Math.max(0, i - 4)], q = n[Math.min(n.length - 1, i + 4)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l; let y0 = Infinity, sol = -Infinity, sag = -Infinity; for (let o = -20; o <= 20; o += 10) y0 = Math.min(y0, yer(x + nx * o, z + nz * o)); for (const o of [45, 60, 75]) { sol = Math.max(sol, yer(x - nx * o, z - nz * o)); sag = Math.max(sag, yer(x + nx * o, z + nz * o)); } return Math.min(sol, sag) - y0; };
  let bN = 0;
  for (const u of uclar) { let k = u; const P = []; for (; k >= 0 && !dizi[k]; k = a.yon[k]) { dizi[k] = 1; P.push([X(k), Z(k)]); } if (k >= 0) P.push([X(k), Z(k)]); if (P.length < 4 || !P.some(([x, z]) => evVar(x, z, 400))) continue;
    const n = yumusat(ornekle(yumusat(P, 2), 12), 4).map((q) => [q[0], q[1]]);
    const U = ornekle(n, ADIM), parca = []; let cur = []; for (let i = 0; i < U.length; i++) { const [x, z] = U[i]; if (!osmYakin(x, z, 75)) { cur.push([x, z]); continue; } if (cur.length < 6) { cur = []; continue; }
      let j = i; while (j < U.length && U[j][2] - U[i][2] < 130 && !osmYakin(U[j][0], U[j][1], 22)) j++; if (j < U.length && U[j][2] - U[i][2] < 130) for (let q = i; q <= j; q++) cur.push([U[q][0], U[q][1]]); parca.push(cur); cur = []; while (i + 1 < U.length && osmYakin(U[i + 1][0], U[i + 1][1], 75)) i++; }
    if (cur.length >= 6) parca.push(cur); for (const n of parca) isle(n); }
  function isle(n) { const S = ornekle(n, ADIM), v = S.map((_, i) => (evVar(S[i][0], S[i][1], EV_R + 60) ? vadi(S, i) : NaN)), vo = v.map((_, i) => { let t = 0, w = 0; for (let j = -8; j <= 8; j++) if (v[i + j] === v[i + j] && v[i + j] !== undefined) { t += v[i + j]; w++; } return w ? t / w : -1; }), VAR = new Map(S.map((q, i) => [Math.round(q[0] * 4) + ',' + Math.round(q[1] * 4), vo[i]]));
    const kabul = (x, z) => evVar(x, z, EV_R) && acik(x, z) && (VAR.get(Math.round(x * 4) + ',' + Math.round(z * 4)) ?? -1) >= 1.6;
    if (v.some((q) => q === q) && !S.some(([x, z]) => kabul(x, z))) RED.duz++;
    for (const p of parcala(n, kabul)) { bN++; let q = p.n, bag = false; if (p.son) { const c = q.findIndex(([x, z]) => yatakAl(x, z, 12)); if (c > 8) q = q.slice(0, c); else if (c >= 0) continue; const y = yatakAl(...q.at(-1), 39); if (y) { q = [...q, [y[0], y[1]]]; bag = true; } }
      dene(q, { tur: 'stream', s0: 0, s1: 0, acikSon: bag }, { yanN: YAN - 2, agirY: 1.4, agirS: 0.25 }); } }
  return { ad, I, a, sonuc, osmSay, RED, bN, evN, evVar, yer, boyu };
}
// sıkı yazım: p = [x, z, kot, …] desimetre, ilk nokta tam, sonrası fark. Düz giden ara noktalar atılır (0,35 m)
export function sikistir(d) {
  const T = [0]; let b = 0; const son = d.n.length - 1; while (b < son) { let e = Math.min(son, b + 3); for (; e > b + 1; e--) { const [ax, az] = d.n[b], [bx, bz] = d.n[e], L = Math.hypot(bx - ax, bz - az) || 1; let ok = true; for (let i = b + 1; i < e; i++) { const t = (i - b) / (e - b), u = Math.abs((bx - ax) * (d.n[i][1] - az) - (bz - az) * (d.n[i][0] - ax)) / L; if (u > 0.35 || Math.abs(d.kot[b] + (d.kot[e] - d.kot[b]) * t - d.kot[i]) > 0.12) { ok = false; break; } } if (ok) break; } T.push(e); b = e; }
  const p = []; let o = [0, 0, 0]; for (const i of T) { const q = [Math.round(d.n[i][0] * 10), Math.round(d.n[i][1] * 10), Math.round(d.kot[i] * 10)]; p.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]); o = q; }
  const y = { t: d.tur === 'stream' ? undefined : d.tur, g: d.gen, b: d.tb, y: +(d.D0 * 2.1).toFixed(1), p }; if (d.kuru) y.k = 1; if (d.osm !== undefined) y.o = [d.osm, Math.round(d.s0), Math.round(d.s1)]; return y;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) for (const ad of process.argv.slice(2)) {
  const t0 = performance.now(), S = await uret(ad), { I, sonuc } = S, yol = path.join(I.veri, 'koy/dere.json'), km = (L) => (L.reduce((s, d) => s + S.boyu(d.n), 0) / 1000).toFixed(1);
  const koyler = new Set(); for (const k of I.V.koyler) if (k.binalar.length >= 4) { if (sonuc.some((d) => d.n.some(([x, z]) => Math.abs(x - k.x) < 900 && Math.abs(z - k.z) < 900 && k.binalar.some((b) => Math.hypot(b.p[0][0] - x, b.p[0][1] - z) < 170)))) koyler.add(k.id); }
  fs.mkdirSync(path.dirname(yol), { recursive: true }); fs.writeFileSync(yol, JSON.stringify({ kaynak: 'Dere çizgileri © OpenStreetMap katkıda bulunanları (ODbL) ve Copernicus GLO-30 yükseltisinden; derinlik tahmin. Üreten: araclar/koy-zemin-uret.mjs', dereler: sonuc.map(sikistir) }));
  const A = sonuc.filter((d) => d.osm !== undefined), B = sonuc.filter((d) => d.osm === undefined), q = (L, o) => { const s = [...L].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) * o)].toFixed(1) : '-'; };
  console.log(`${ad}: köy ${koyler.size}/${I.V.koyler.filter((k) => k.binalar.length >= 4).length} · haritadan ${A.length} parça ${km(A)} km · hesaptan ${B.length} parça ${km(B)} km (kuru ${B.filter((d) => d.kuru).length}) · derinlik ortanca ${q(sonuc.map((d) => d.ort), 0.5)}, en derin ortanca ${q(sonuc.map((d) => d.enD), 0.5)} en çok ${q(sonuc.map((d) => d.enD), 1)} · atılan ${JSON.stringify(S.RED)} · ${(fs.statSync(yol).size / 1024).toFixed(0)} KB · ${Math.round(performance.now() - t0)} ms`);
}
