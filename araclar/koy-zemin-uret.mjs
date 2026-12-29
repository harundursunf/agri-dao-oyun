// Bütün köylerin dere yatakları: evlere yakın dereler köy zeminine oyulacak çizgiye çevrilir (ornek/koy-ince-zemin.js bunları okur).
//   A: haritadaki (OSM) derenin köyden geçen parçası. B: haritada olmayan ama yükselti verisinde suyu ≥1,5 km²'den toplayan VE gerçekten bir vadinin
//   dibinde duran çizgi (24 köyün uydu karesinde bakıldı: vadideki çizgiler yatağa 10–20 m içinde oturuyor, düz ovadakiler tutmuyor; onlar alınmaz).
// Çizgi, çevresindeki en alçak yere ve evlerden uzağa çekilir (en kısa yol araması). Kot: arazi − derinlik, akış yönünde hep alçalır.
// DERİNLİK TAHMİNDİR: su toplayan alanla büyür (1–2,8 m); ölçülmüş veri yok. Elle okunan köyler (koy-zemin-yaz.mjs: Esnemez) burada atlanır.
//   C: uydudan elle okunan yataklar (küçük dereler, kuru yarıklar: haritada yok, havzası eşiğin altında). Köy başına bir dosya: araclar/koy-dere-el/<ilçe>/<köy kimliği>.json
//      { "ad", "durum": "tamam", "not", "dereler": [{ "not", "kuru": 1, "derin": 1.6, "en": 1.8 (tabanın yarı eni), "yamac": 3.4 (yatay), "su": 1 (yarı en), "bas": 1, "son": 1 (1: uç başka yatağa/yarığa açılır, sönmez), "n": [[x, z], [x, z, derinlik?], …] }], "sil": [[x, z, r, "neden"], …] }
//      n akış yönünde. Elle okunanın 24 m yakınında ve sil dairesinde A ile B çalışmaz, haritadaki düz dere de çizilmez.
// Kullanım: node araclar/koy-zemin-uret.mjs <ilçe> … [--rapor [köy kimliği]]   → ornek/veri/<ilçe>/koy/dere.json (elle değiştirilmez); rapor: elle okunan çizgilerin boyu, derinliği, kesildiği yerler
import fs from 'node:fs';
import path from 'node:path';
import { ilceAl, akisAl } from './koy-dere-akis.mjs';

const EV_SINIR = 5, EV_R = 185, KASABA_PAY = 260, ADIM = 6, YAN = 9, YANN = 3, sik = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { const t = sik((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// kendi modülü araziyi düzenleyen ya da çizen yerler (ornek/*.js içindeki *_YER) ve koyler.js OZEL
const DISARI = { diyadin: [[-10060, 6070, 620], [-11008, 7838, 260], [-12015, 2647, 230], [-1890, 5190, 700], [-1610, 5780, 600]], hamur: [[16460, 8690, 360]], dogubayazit: [[-18169, 17301, 400], [23473, 11066, 300], [9057, 8858, 400]] };
const ELLE = { dogubayazit: ['k2292610116'] };

const ornekle0 = (n, adim) => { const r = []; let s = 0; for (let i = 1; i < n.length; i++) { const L = Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]), m = Math.max(1, Math.ceil(L / adim)); for (let k = 0; k < m; k++) r.push([n[i - 1][0] + ((n[i][0] - n[i - 1][0]) * k) / m, n[i - 1][1] + ((n[i][1] - n[i - 1][1]) * k) / m, s + (L * k) / m]); s += L; } r.push([n.at(-1)[0], n.at(-1)[1], s]); return r; };
// A ile B'nin elle okuma olmadan verdiği yataklar (önbellekte): elle okunan kolun ucu bunlardan birine değiyorsa ona bağlanır
async function tabanAl(ad, I) { const f = path.join(KOK_, 'ciktilar/onbellek/koy-dere', ad + '-taban.json'), im = [import.meta.filename, path.join(I.veri, 'koyler.json'), path.join(I.veri, 'koyler.bin')].map((q) => fs.statSync(q).mtimeMs).join(); if (fs.existsSync(f)) try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.im === im) return j.L; } catch {} const L = (await uret(ad, false)).sonuc.map((r) => r.n.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10])); fs.writeFileSync(f + '.' + process.pid, JSON.stringify({ im, L })); fs.renameSync(f + '.' + process.pid, f); return L; }
const KOK_ = path.join(import.meta.dirname, '..');
export async function uret(ad, elle = true) {
  const I = await ilceAl(ad), a = await akisAl(I), { V, bin, meta } = I, K = V.karo, H16 = new Uint16Array(bin.buffer, bin.byteOffset, bin.length / 2), NN = K.n * K.n;
  const sira = new Map(K.liste.map(([p, q], i) => [p + ',' + q, i])), karoVar = (x, z) => sira.has(Math.floor((x - K.x0) / K.boy) + ',' + Math.floor((z - K.z0) / K.boy));
  const yer = (x, z) => { const p = Math.floor((x - K.x0) / K.boy), q = Math.floor((z - K.z0) / K.boy), i = sira.get(p + ',' + q); if (i === undefined) return NaN;
    const fx = (x - K.x0 - p * K.boy) / K.adim, fz = (z - K.z0 - q * K.boy) / K.adim, c = Math.min(K.n - 2, Math.floor(fx)), r = Math.min(K.n - 2, Math.floor(fz)), s = fx - c, t = fz - r, h = (m, n) => 1000 + H16[i * NN + n * K.n + m] / 10;
    return s + t <= 1 ? h(c, r) + (h(c + 1, r) - h(c, r)) * s + (h(c, r + 1) - h(c, r)) * t : h(c + 1, r + 1) + (h(c, r + 1) - h(c + 1, r + 1)) * (1 - s) + (h(c + 1, r) - h(c + 1, r + 1)) * (1 - t); };
  // oyulabilir mi: karosu var, karo bölgesinin kenarı (200 m'si kaba araziye karışır) ve kasaba kutusu değil, özel yer değil
  const Y = meta.yakin, EK = Object.values(meta.ekler ?? {}), kutuda = (b, x, z, p) => x > b.x0 - p && x < b.x0 + (b.nx - 1) * b.dx + p && z > b.z0 - p && z < b.z0 + (b.nz - 1) * b.dz + p, dis = [...(DISARI[ad] ?? [])];
  for (const id of ELLE[ad] ?? []) { const k = V.koyler.find((q) => q.id === id); dis.push([k.x, k.z, 900]); }
  const kazilir = (x, z) => karoVar(x, z) && ![[215, 0], [-215, 0], [0, 215], [0, -215], [150, 150], [-150, 150], [150, -150], [-150, -150]].some(([p, q]) => !karoVar(x + p, z + q)) && !kutuda(Y, x, z, KASABA_PAY) && !EK.some((e) => kutuda(e, x, z, 60)), acik = (x, z) => kazilir(x, z) && !elDis(x, z) && !dis.some(([p, q, r]) => Math.hypot(x - p, z - q) < r);
  // evler: 50 m'lik kovada kenarlar
  const EH = 50, evKova = new Map(), no = (p, q) => (p + 4096) * 8192 + q + 4096; let evN = 0;
  for (const k of V.koyler) for (const b of k.binalar) { let x = 0, z = 0; for (const q of b.p) { x += q[0] / b.p.length; z += q[1] / b.p.length; } let r = 0; for (const q of b.p) r = Math.max(r, Math.hypot(q[0] - x, q[1] - z)); const e = { x, z, r, p: b.p, koy: k.binalar.length >= 4 }, c = no(Math.floor(x / EH), Math.floor(z / EH)); if (!evKova.has(c)) evKova.set(c, []); evKova.get(c).push(e); evN++; }
  const evYakin = (x, z, R) => { const L = [], n = Math.ceil((R + 25) / EH), i = Math.floor(x / EH), j = Math.floor(z / EH); for (let p = -n; p <= n; p++) for (let q = -n; q <= n; q++) for (const e of evKova.get(no(i + p, j + q)) ?? []) if (Math.hypot(e.x - x, e.z - z) - e.r < R) L.push(e); return L; };
  const kenarUz = (x, z, p) => { let e = 1e9, ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, t = sik(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); e = Math.min(e, Math.hypot(x - ax - dx * t, z - az - dz * t)); if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) ic = !ic; } return ic ? -e : e; };
  const evUzak = (x, z, R) => { let e = R; for (const q of evYakin(x, z, R)) e = Math.min(e, kenarUz(x, z, q.p)); return e; };
  const evVar = (x, z, R) => evYakin(x, z, R).some((e) => e.koy); // yatak yalnız dört evden büyük yerleşimin yanında aranır, ama her evden kaçar
  // C: elle okunanlar
  const elK = path.join(import.meta.dirname, 'koy-dere-el', ad), EL = [], SIL = [], uyari = []; for (const f of elle && fs.existsSync(elK) ? fs.readdirSync(elK).filter((q) => q.endsWith('.json')).sort() : []) { let j; try { j = JSON.parse(fs.readFileSync(path.join(elK, f), 'utf8')); } catch (e) { uyari.push([f, 'JSON bozuk: ' + e.message]); continue; } const kim = f.replace('.json', ''); (j.dereler ?? []).forEach((d, i) => { if (d.n?.length > 1) EL.push({ ...d, kim, koyAd: j.ad, i }); }); for (const q of j.sil ?? []) SIL.push(q); }
  // aynı yatak iki komşu köyün dosyasında da varsa (9 m'den yakın, 40 m'den uzun) uzun çizgide kalır; ötekinin yalnız fazlası alınır, ucu buna bağlanır
  { const UH = 12, K = new Map(), an = (x, z) => Math.floor(x / UH) + ',' + Math.floor(z / UH), uzun = (d) => d.n.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - d.n[i - 1][0], q[1] - d.n[i - 1][1]) : 0), 0), sirali = EL.map((d) => [d, uzun(d)]).sort((p, q) => q[1] - p[1]).map((q) => q[0]), yeni = new Map();
    const dolu = (d, x, z) => { const i = Math.floor(x / UH), j = Math.floor(z / UH); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const w of K.get(i + p + ',' + (j + q)) ?? []) if (w[2] !== d.kim && Math.hypot(w[0] - x, w[1] - z) < 9) return true; return false; };
    for (const d of sirali) { const P = []; d.n.forEach((q, i) => { if (i) { const o = d.n[i - 1], L = Math.hypot(q[0] - o[0], q[1] - o[1]), m = Math.max(1, Math.round(L / 4)); for (let k = 1; k < m; k++) P.push([o[0] + ((q[0] - o[0]) * k) / m, o[1] + ((q[1] - o[1]) * k) / m]); } P.push([...q, 'k']); });
      const D = P.map((q) => dolu(d, q[0], q[1])); let kesik = false; for (let i = 0; i < D.length; ) { let j = i; while (j < D.length && D[j] === D[i]) j++; if (D[i] && (j - i) * 4 < 40) D.fill(false, i, j); else if (D[i]) kesik = true; i = j; }
      const parca = []; if (!kesik) parca.push(d); else { for (let i = 0; i < D.length; ) { let j = i; while (j < D.length && D[j] === D[i]) j++; if (!D[i] && (j - i) * 4 >= 24) { const n = P.slice(Math.max(0, i - 1), Math.min(P.length, j + 1)).filter((q, k, A) => !k || k === A.length - 1 || q.at(-1) === 'k').map((q) => q.filter((v) => v !== 'k')); parca.push({ ...d, n, ...(i ? { bas: 1 } : {}), ...(j < D.length ? { son: 1 } : {}) }); } i = j; } }
      yeni.set(d, parca); for (const q of parca) for (let i = 1; i < q.n.length; i++) { const [ax, az] = q.n[i - 1], [bx, bz] = q.n[i], m = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 4)); for (let k = 0; k <= m; k++) { const x = ax + ((bx - ax) * k) / m, z = az + ((bz - az) * k) / m, c = an(x, z); (K.get(c) ?? K.set(c, []).get(c)).push([x, z, d.kim]); } } }
    const L = EL.flatMap((d) => yeni.get(d)); EL.cift = EL.filter((d) => yeni.get(d)[0] !== d).length; EL.splice(0, EL.length, ...L); }
  if (EL.length) { const T = await tabanAl(ad, I); for (const d of EL) { const q = d.n.at(-1); let e = 16, y = null; for (const n of T) for (let i = 1; i < n.length; i++) { const [ax, az] = n[i - 1], [bx, bz] = n[i], dx = bx - ax, dz = bz - az, t = sik(((q[0] - ax) * dx + (q[1] - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = Math.hypot(q[0] - ax - dx * t, q[1] - az - dz * t); if (u < e) { e = u; y = { q: [ax + dx * t, az + dz * t], n }; } }
    // çizginin son 60 m'sinin dörtte üçü o yatağın üstündeyse kol değil, yatağın kendisi yeniden okunmuş: eskisi kalkar
    if (y) { const S = ornekle0(d.n, 6).reverse(), uz = (p) => { let e = 1e9; for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], dx = bx - ax, dz = bz - az, t = sik(((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); e = Math.min(e, Math.hypot(p[0] - ax - dx * t, p[1] - az - dz * t)); } return e; }, son = S.filter((p) => p[2] >= S[0][2] - 60); if (son.filter((p) => uz(p) < 14).length < son.length * 0.75) { d.oto = y.q; for (const p of S) { if (uz(p) > 40 || p[2] < S[0][2] - 110) break; d.kes = p[2]; } } } } }
  const elKova = new Map(), ELH = 30; for (const d of EL) { const P = ornekle0(d.n, 5); for (const [x, z, h] of P) { if (d.kes !== undefined && h >= d.kes) continue; const c = no(Math.floor(x / ELH), Math.floor(z / ELH)); if (!elKova.has(c)) elKova.set(c, []); elKova.get(c).push([x, z]); } }
  const elDis = (x, z, R = 24) => { if (SIL.some(([p, q, r]) => Math.hypot(x - p, z - q) < r)) return true; const i = Math.floor(x / ELH), j = Math.floor(z / ELH); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const w of elKova.get(no(i + p, j + q)) ?? []) if (Math.hypot(w[0] - x, w[1] - z) < R) return true; return false; };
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
  const dereYap = (n, { tur, osm, s0, s1, acikBas, acikSon, el = null }) => {
    const N = ornekle(n, ADIM), T = N.at(-1)[2], ham = N.map(([x, z]) => { let t = 0; for (const [p, q] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) t += yer(x + p, z + q) / 5; return t; }); if (ham.some(Number.isNaN)) return 'kot';
    const duz = ham.map((_, i) => { let t = 0, w = 0; for (let j = -4; j <= 4; j++) if (ham[i + j] !== undefined) { const u = 5 - Math.abs(j); t += ham[i + j] * u; w += u; } return t / w; });
    const m = N.length, bas = duz.slice(0, Math.min(8, m >> 1)), sn = duz.slice(-Math.min(8, m >> 1)), ort = (L) => L.reduce((p, q) => p + q, 0) / L.length; if (ort(bas) < ort(sn) - 0.3) return 'ters';
    const nehir = tur === 'river', kk = tur === 'ditch' || tur === 'drain' || tur === 'canal', tohum = Math.sin(N[0][0] * 0.37 + N[0][1] * 0.71) * 100;
    let AH = 0; for (let i = 0; i < m; i += 4) AH = Math.max(AH, havza(N[i][0], N[i][1])); if (osm !== undefined) AH = Math.max(AH, 0.8);
    const D0 = el?.derin ?? (nehir ? 1.7 : kk ? 0.9 : sik(1.25 + 0.75 * Math.log10(Math.max(AH, 0.3) / 0.8), 1.15, 2.6)), tb = el?.en ?? (nehir ? 4.6 : kk ? 1.6 : sik(1.6 + 0.45 * Math.log10(Math.max(AH, 0.3) / 0.8), 1.6, 2.4)), EVS = el ? 4 : EV_SINIR;
    const kot = N.map(([, , h], i) => { const uc = (acikBas ? 1 : yum(0, 34, h)) * (acikSon ? 1 : yum(0, 34, T - h)), d = (el ? el.dN(h / T) : D0) * (1 + (el ? 0.4 : 1) * (0.16 * Math.sin(h / 23 + tohum) + 0.1 * Math.sin(h / 57 + tohum * 2))); return duz[i] - (0.12 + (d - 0.12) * uc); });
    const ana = acikSon && yatakAl(N[m - 1][0], N[m - 1][1], 7); if (ana && ana[2] < kot[m - 1]) for (let i = 0; i < m; i++) kot[i] += (ana[2] + 0.02 - kot[i]) * yum(36, 0, T - N[i][2]); // yalnız aşağı: ana yatak yamaçta kalmışsa kol yukarı çekilmez
    for (let i = 1; i < m; i++) kot[i] = Math.min(kot[i], kot[i - 1] - 0.012);
    // haritadan ya da elle okunan yatakta tümsek (30 m'lik veri ağaçları da sayar) tabanı çok derine düşürecekse, tümseğin gerisindeki taban en az 0,8 m derin kalacak kadar yükseltilir: dere orada kopmaz, çukur da derinleşmez
    if (el || osm !== undefined) { const EN = Math.max(D0 + 2.2, 4.2) - 0.05, Y = new Array(m); let R = -Infinity; for (let i = m - 1; i >= 0; i--) { R = Math.max(R, ham[i] - EN); Y[i] = Math.max(kot[i], R); } if (Y.every((y, i) => y === kot[i] || ham[i] - y >= 0.8)) for (let i = 0; i < m; i++) kot[i] = Y[i]; }
    const der = N.map((_, i) => ham[i] - kot[i]), enD = Math.max(...der); if (enD > D0 + 2.2 && enD > 4.2) return { red: 'kot', enD, yer: N[der.indexOf(enD)][2] / T };
    let enE = EVS, enI = -1; for (let i = 0; i < m; i++) { const e = evUzak(N[i][0], N[i][1], EVS); if (e < enE) { enE = e; enI = i; } } if (enI >= 0) return { red: 'ev', yer: N[enI][2] / T }; // ev yatağın dibinde: orada zemin oyulmaz, su tümseğe çıkardı
    const kuru = el ? !!(el.kuru ?? 1) : osm === undefined && AH < 6; // haritada yok ve havzası küçük: yazın susuz
    return { tur, osm, s0, s1, AH, gen: el?.su ? el.su : nehir ? 7 : kk ? 0.8 : +sik(0.9 + 0.35 * Math.log10(Math.max(AH, 0.3) / 0.8), 0.8, 1.7).toFixed(1), kuru: kuru ? 1 : 0, tb: +tb.toFixed(1), n: N, kot, D0, yam: el?.yamac, enD, ort: ort(der) };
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
    if (typeof r === 'object' && !r.red) { r.yap = [Q, oo]; sonuc.push(r); yatakEkle(r); return; } if (typeof r !== 'object' || derin > 7) { RED[r.red ?? 'kot']++; return; }
    const u = ters ? 1 - r.yer : r.yer, P = ornekle(P0, ADIM), c = u * T, sol = P.filter((q) => q[2] <= c - 14), sag = P.filter((q) => q[2] >= c + 14), L = o.s1 - o.s0, kes = (q) => q.map((w) => [w[0], w[1]]);
    if (sol.length > 3) dene(kes(sol), { ...o, s1: o.s0 + (L * sol.at(-1)[2]) / T, acikSon: false }, ayar, derin + 1); else RED.kisa++;
    if (sag.length > 3) dene(kes(sag), { ...o, s0: o.s0 + (L * sag[0][2]) / T, acikBas: false }, ayar, derin + 1); else RED.kisa++;
  };

  // C: elle okunanlar önce (A ile B onların yanında durur). Başka çizginin ucuna 12 m'den yakın biten kol ona bağlanır; ana yatak koldan önce işlenir
  const elYakinN = (d, q) => { let e = 12, y = null; for (const o of EL) if (o !== d) for (let i = 1; i < o.n.length; i++) { const [ax, az] = o.n[i - 1], [bx, bz] = o.n[i], dx = bx - ax, dz = bz - az, t = sik(((q[0] - ax) * dx + (q[1] - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = Math.hypot(q[0] - ax - dx * t, q[1] - az - dz * t); if (u < e) { e = u; y = [ax + dx * t, az + dz * t, o]; } } return y; };
  for (const d of EL) { d.bagli = elYakinN(d, d.n.at(-1)); if (d.bagli) d.oto = null; d.sira = 0; } for (let t = 0; t < 6; t++) for (const d of EL) if (d.bagli) d.sira = Math.min(9, Math.max(d.sira, d.bagli[2].bagli?.[2] === d ? 0 : d.bagli[2].sira + 1)); const elRapor = []; for (let t = 0; t < 6; t++) for (const d of EL) if (d.oto || d.bagli?.[2].sonra) d.sonra = true; // haritadan/hesaptan gelen yatağa bağlanan kol (ve onun kolları) o yatak kurulduktan sonra
  const elIsle = (sonra) => { for (const d of [...EL].filter((q) => !!q.sonra === sonra).sort((p, q) => p.sira - q.sira)) {
    const H = d.n.map((q) => [q[0], q[1], q[2] ?? d.derin ?? 1.5]); if (d.bagli) H.push([d.bagli[0], d.bagli[1], H.at(-1)[2]]); else if (d.oto) H.push([...d.oto, H.at(-1)[2]]); const S = [0]; for (let i = 1; i < H.length; i++) S.push(S[i - 1] + Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1])); const T = S.at(-1), dN = (t) => { const h = t * T; let i = 1; while (i < S.length - 1 && S[i] < h) i++; const u = sik((h - S[i - 1]) / (S[i] - S[i - 1] || 1), 0, 1); return H[i - 1][2] + (H[i][2] - H[i - 1][2]) * u; };
    const satir = { kim: d.kim, ad: d.koyAd, i: d.i, boy: Math.round(T), oyulan: 0, enDerin: 0, sorun: [] }; elRapor.push(satir);
    const cm = []; { const P = H; for (let i = 0; i < P.length - 1; i++) { const p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], m = Math.max(1, Math.round((S[i + 1] - S[i]) / 4)); for (let k = 0; k < m; k++) { const t = k / m; cm.push([0, 1].map((q) => 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * t + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * t * t + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * t ** 3))); } } cm.push([P.at(-1)[0], P.at(-1)[1]]); }
    const isleEl = (n, t0, t1, bas, son, k) => { const L = boyu(n); if (L < 24) return; const yer_ = (t) => { const q = ornekle(n, 2), w = q[Math.round(t * (q.length - 1))]; return `(${Math.round(w[0])}, ${Math.round(w[1])})`; }, dis_ = ornekle(n, ADIM).filter((q) => !kazilir(q[0], q[1])); if (dis_.length) { satir.sorun.push(`köy zemininin dışında ya da kasaba kutusunda: ${dis_.length * ADIM} m, (${Math.round(dis_[0][0])}, ${Math.round(dis_[0][1])}) çevresi`); const U = ornekle(n, ADIM); let b = -1; for (let i = 0; i <= U.length; i++) { const v = i < U.length && kazilir(U[i][0], U[i][1]); if (v && b < 0) b = i; if (!v && b >= 0) { if (i - b > 4) isleEl(U.slice(b, i).map((q) => [q[0], q[1]]), t0 + ((t1 - t0) * U[b][2]) / L, t0 + ((t1 - t0) * U[i - 1][2]) / L, bas && !b, son && i === U.length, k + 1); b = -1; } } return; }
      const yapO = { tur: d.tur ?? 'stream', acikBas: bas, acikSon: son, el: { ...d, derin: d.derin ?? Math.max(...H.map((q) => q[2])), dN: (t) => dN(t0 + (t1 - t0) * t) } }, r = dereYap(n, yapO);
      if (r === 'ters') { satir.sorun.push(`TERS: çizgi yokuş yukarı gidiyor ${yer_(0)} → ${yer_(1)}; noktaları tersine çevir`); return; } if (typeof r === 'string') { satir.sorun.push('kot okunamadı'); return; }
      if (!r.red) { r.elle = 1; r.yap = [n, yapO]; sonuc.push(r); yatakEkle(r); satir.oyulan += Math.round(L); satir.enDerin = Math.max(satir.enDerin, +r.enD.toFixed(1)); return; }
      satir.sorun.push(r.red === 'ev' ? `eve 4 m'den yakın ${yer_(r.yer)}: orada kesildi` : `arazi orada yükseliyor ${yer_(r.yer)}, ${r.enD.toFixed(1)} m oyulması gerekirdi: kesildi (çizgi yatağın dışında olabilir)`); if (k > 9) return; const U = ornekle(n, 2), c = r.yer * L, sol = U.filter((q) => q[2] <= c - 8), sag = U.filter((q) => q[2] >= c + 8), tt = (h) => t0 + ((t1 - t0) * h) / L;
      if (sol.length > 3) isleEl(sol.map((q) => [q[0], q[1]]), t0, tt(sol.at(-1)[2]), bas, false, k + 1); if (sag.length > 3) isleEl(sag.map((q) => [q[0], q[1]]), tt(sag[0][2]), t1, false, son, k + 1); };
    isleEl(cm, 0, 1, !!d.bas, !!d.son || !!d.bagli || !!d.oto, 0); } }; elIsle(false);
  const elSay0 = sonuc.length;

  // A: haritadaki dereler
  const osmKova = new Map(), OH = 60;
  const dugum = new Map(), dNo = (q) => Math.round(q[0]) + ',' + Math.round(q[1]); for (const r of V.dereler ?? []) for (const k of new Set(r.n.map(dNo))) dugum.set(k, (dugum.get(k) ?? 0) + 1); // iki dere parçasının ortak düğümü
  (V.dereler ?? []).forEach((r, i) => { if (r.n.length < 2) return; for (const [x, z] of ornekle(r.n, 20)) { const c = no(Math.floor(x / OH), Math.floor(z / OH)); if (!osmKova.has(c)) osmKova.set(c, []); osmKova.get(c).push([x, z]); }
    if (!r.n.some(([x, z]) => evVar(x, z, 700))) return;
    for (const p of parcala(r.n, (x, z) => evVar(x, z, EV_R) && acik(x, z))) dene(p.n, { tur: r.tur, osm: i, s0: p.s0, s1: p.s1, acikBas: p.bas && dugum.get(dNo(r.n[0])) > 1, acikSon: p.son && dugum.get(dNo(r.n.at(-1))) > 1 }, { yanN: r.tur === 'river' ? 3 : 4, agirY: 0.5, agirS: 1.1 }); });
  const osmYakin = (x, z, R) => { const n = Math.ceil(R / OH), i = Math.floor(x / OH), j = Math.floor(z / OH); for (let p = -n; p <= n; p++) for (let q = -n; q <= n; q++) for (const [u, v] of osmKova.get(no(i + p, j + q)) ?? []) if (Math.hypot(u - x, v - z) < R) return true; return false; };
  const osmSay = sonuc.length - elSay0, kes = []; if (EL.length || SIL.length) (V.dereler ?? []).forEach((r, i) => { if (r.n.length < 2) return; const U = ornekle(r.n, 5); let b = -1; for (let k = 0; k <= U.length; k++) { const v = k < U.length && elDis(U[k][0], U[k][1], 20); if (v && b < 0) b = k; if (!v && b >= 0) { if (k - b > 1) kes.push([i, Math.round(U[b][2]), Math.round(U[k - 1][2])]); b = -1; } } });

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
  elIsle(true);
  // elle okunan ile kendiliğinden gelen yatağın arasında kalan boşluk (A ile B elle okunana 24 m kala durur): yukarıdakinin sonu ötekine dek uzar, sönen uçlar açılır
  let bagSay = 0; const bagYok = []; { const guncelle = (r, y) => { for (const [x, z] of r.n) { const c = no(Math.floor(x / YH), Math.floor(z / YH)), L = yatakKova.get(c); if (L) for (let i = L.length - 1; i >= 0; i--) if (L[i][0] === x && L[i][1] === z) L.splice(i, 1); } const e = r.elle, i = sonuc.indexOf(r); if (e) y.elle = 1; sonuc[i] = y; yatakEkle(y); return y; };
    for (let no_ = 0; no_ < sonuc.length; no_++) { let A = sonuc[no_]; if (A.yap[1].acikSon) continue; const [x, z] = A.n.at(-1), o = A.n[Math.max(0, A.n.length - 5)], l = Math.hypot(x - o[0], z - o[1]) || 1; let e = 36, F = null, fi = 0; const kardes = (f) => A.osm !== undefined && f.osm === A.osm; const el = A.yap[1].el, kol = (f) => A.elle && f.elle && f.yap[1].el.n !== el.n && Math.hypot(el.n.at(-1)[0] - x, el.n.at(-1)[1] - z) < 10; // kol: iki elle okunan çizgi, kolun kendi ucu (evde ya da tümsekte kesilen parça değil); // aynı ırmağın, araya giren kol yüzünden kopan iki parçası
      for (const f of sonuc) { if (f === A || (!!f.elle === !!A.elle && !kardes(f) && !kol(f)) || Math.abs(f.n[0][0] - x) > 6000 || Math.abs(f.n[0][1] - z) > 6000) continue; f.n.forEach((q, i) => { if (kardes(f) && i > 6) return; const u = Math.hypot(q[0] - x, q[1] - z) * (kardes(f) ? 0.6 : 1); if (u < e && (u < 3 || ((q[0] - x) * (x - o[0]) + (q[1] - z) * (z - o[1])) / (Math.hypot(q[0] - x, q[1] - z) * l) > (kol(f) ? 0.5 : 0.15))) { e = u; F = f; fi = i; } }); }
      if (!F) continue; const uca = fi > F.n.length - 4; if (uca) fi = F.n.length - 1; /* uca: aynı dere, iki parçanın akışı birbirine bakıyor (veri birini ters saymış): dipler ortada aynı kotta buluşur */ const h = F.n[fi], uz = Math.max(1, Math.ceil(Math.hypot(h[0] - x, h[1] - z) / 4)), uzak = Array.from({ length: uz }, (_, i) => { const t = (i + 1) / uz; return [x + (h[0] - x) * t, z + (h[1] - z) * t]; }); if (uzak.some((q) => !kazilir(q[0], q[1]) || evUzak(q[0], q[1], 5) < 5)) { bagYok.push(['ev ya da zemin dışı', x, z]); continue; }
      let G = F; if (uca ? !F.yap[1].acikSon : fi * ADIM < 34 && !F.yap[1].acikBas) { const oF = { ...F.yap[1], [uca ? 'acikSon' : 'acikBas']: true }, g = dereYap(F.yap[0], oF); if (typeof g !== 'object' || g.red) { bagYok.push(['baş ' + (g.red ?? g), x, z]); continue; } g.yap = [F.yap[0], oF]; G = guncelle(F, g); }
      const nA = [...A.yap[0].map((q) => [q[0], q[1]]), ...uzak], oA = { ...A.yap[1], acikSon: true }, y = dereYap(nA, oA); let olur = typeof y === 'object' && !y.red; if (olur && uca && G.kot.at(-1) - y.kot.at(-1) > 0.05) { const f = G.kot.at(-1) - y.kot.at(-1), TT = G.n.at(-1)[2]; olur = f < 2.5; if (olur) { const kk = G.kot.map((v, i) => v - f * yum(60, 0, TT - G.n[i][2])); for (let i = 1; i < kk.length; i++) kk[i] = Math.min(kk[i], kk[i - 1]); G = guncelle(G, { ...G, kot: kk }); } else bagYok.push(['uca kot farkı ' + f.toFixed(1), x, z]); }
      else if (olur && G.kot[fi] - y.kot.at(-1) > 0.05) { // ilerideki taban yüksekte kalmış: ırmağın devamıysa o alçalır, kolsa ucu yükselir
        const fark = G.kot[fi] - y.kot.at(-1); if (fi * ADIM < 34) { olur = G.enD + fark < 4.8; if (olur) { const k0 = y.kot.at(-1), yeniKot = G.kot.map((v, i) => (i < fi ? v : Math.min(v, k0 - 0.012 * (i - fi + 1)))); G = guncelle(G, { ...G, kot: yeniKot }); } }
        else { const K = y.kot.map((v, i) => Math.max(v, G.kot[fi] + 0.012 * (y.kot.length - 1 - i))); olur = K.every((v, i) => v === y.kot[i] || yer(y.n[i][0], y.n[i][1]) - v > 0.6); if (olur) y.kot = K; } if (!olur) bagYok.push(['kot farkı ' + fark.toFixed(1), x, z]); }
      else if (!olur) bagYok.push([typeof y !== 'object' ? y : y.red, x, z]);
      if (!olur) { if (G !== F) guncelle(G, F); continue; }
      y.yap = [nA, oA]; guncelle(A, y); bagSay++; } }
  return { ad, I, a, sonuc, osmSay, elRapor, uyari, kes, RED, bN, bagSay, bagYok, cift: EL.cift ?? 0, evN, evVar, yer, boyu };
}
// sıkı yazım: p = [x, z, kot, …] desimetre, ilk nokta tam, sonrası fark. Düz giden ara noktalar atılır (0,35 m)
export function sikistir(d) {
  const T = [0]; let b = 0; const son = d.n.length - 1; while (b < son) { let e = Math.min(son, b + 3); for (; e > b + 1; e--) { const [ax, az] = d.n[b], [bx, bz] = d.n[e], L = Math.hypot(bx - ax, bz - az) || 1; let ok = true; for (let i = b + 1; i < e; i++) { const t = (i - b) / (e - b), u = Math.abs((bx - ax) * (d.n[i][1] - az) - (bz - az) * (d.n[i][0] - ax)) / L; if (u > 0.35 || Math.abs(d.kot[b] + (d.kot[e] - d.kot[b]) * t - d.kot[i]) > 0.12) { ok = false; break; } } if (ok) break; } T.push(e); b = e; }
  const p = []; let o = [0, 0, 0]; for (const i of T) { const q = [Math.round(d.n[i][0] * 10), Math.round(d.n[i][1] * 10), Math.round(d.kot[i] * 10)]; p.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]); o = q; }
  const y = { t: d.tur === 'stream' ? undefined : d.tur, g: d.gen, b: d.tb, y: +(d.yam ?? d.D0 * 2.1).toFixed(1), p }; if (d.kuru) y.k = 1; if (d.osm !== undefined) y.o = [d.osm, Math.round(d.s0), Math.round(d.s1)]; return y;
}
export async function calistir(argv) { const cikti = [], yaz = (...a) => cikti.push(a.join(' '));
{ const RAP = argv.indexOf('--rapor'), KIM = RAP > 0 ? argv[RAP + 1] : null; for (const ad of argv.slice(0, RAP > 0 ? RAP : undefined)) {
  const t0 = performance.now(), S = await uret(ad), { I, sonuc } = S, yol = path.join(I.veri, 'koy/dere.json'), km = (L) => (L.reduce((s, d) => s + S.boyu(d.n), 0) / 1000).toFixed(1);
  const koyler = new Set(); for (const k of I.V.koyler) if (k.binalar.length >= 4) { if (sonuc.some((d) => d.n.some(([x, z]) => Math.abs(x - k.x) < 900 && Math.abs(z - k.z) < 900 && k.binalar.some((b) => Math.hypot(b.p[0][0] - x, b.p[0][1] - z) < 170)))) koyler.add(k.id); }
  fs.mkdirSync(path.dirname(yol), { recursive: true }); fs.writeFileSync(yol + '.' + process.pid, JSON.stringify({ kaynak: 'Dere çizgileri © OpenStreetMap katkıda bulunanları (ODbL), Copernicus GLO-30 yükseltisi ve uydu görüntüsünden gözle okuma; derinlik tahmin. Üreten: araclar/koy-zemin-uret.mjs', ...(S.kes.length ? { kes: S.kes } : {}), dereler: sonuc.map(sikistir) })); fs.renameSync(yol + '.' + process.pid, yol);
  const C = sonuc.filter((d) => d.elle), A = sonuc.filter((d) => !d.elle && d.osm !== undefined), B = sonuc.filter((d) => !d.elle && d.osm === undefined), q = (L, o) => { const s = [...L].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) * o)].toFixed(1) : '-'; };
  yaz(`${ad}: köy ${koyler.size}/${I.V.koyler.filter((k) => k.binalar.length >= 4).length} · elle ${C.length} parça ${km(C)} km · haritadan ${A.length} parça ${km(A)} km · hesaptan ${B.length} parça ${km(B)} km (kuru ${B.filter((d) => d.kuru).length}) · derinlik ortanca ${q(sonuc.map((d) => d.ort), 0.5)}, en derin ortanca ${q(sonuc.map((d) => d.enD), 0.5)} en çok ${q(sonuc.map((d) => d.enD), 1)} · atılan ${JSON.stringify(S.RED)} · bağlanan uç ${S.bagSay}, komşu köyde de çizilmiş ${S.cift} · ${(fs.statSync(yol).size / 1024).toFixed(0)} KB · ${Math.round(performance.now() - t0)} ms`);
  for (const [f, m] of S.uyari) yaz('UYARI', f, m); if (RAP > 0) for (const r of S.elRapor) if (!KIM || r.kim === KIM) yaz(`  ${r.ad || r.kim} dere ${r.i}: ${r.boy} m, oyulan ${r.oyulan} m, en derin ${r.enDerin} m${r.sorun.length ? '\n     ! ' + r.sorun.join('\n     ! ') : ''}`);
} }
  return cikti.join('\n');
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) { const arg = process.argv.slice(2); let r = await (await import('./koy-dere-istemci.mjs')).sunucudan('uret', arg); if (!r) { await (await import('./koy-dere-sira.mjs')).yerAl(3); r = { m: await calistir(arg) }; } if (r.hata) { console.error(r.hata); process.exitCode = 1; } else console.log(r.m); }
