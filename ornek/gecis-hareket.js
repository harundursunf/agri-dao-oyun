// Kalkış, duruş ve dönüş (2026-12-22): glb-karakter.js'teki hareket motorunun geçiş katmanı.
// Kayıtlar Microsoft Rocketbox (MIT), hareket.json içindeki 'gecis' türü (araclar/hareket-donustur.mjs GECISLER).
// Karakteri yine oyun yürütür (kipler/yaya.js); kayıt oyunun hareketine göre oynar:
//   kalkış: alınan yol · duruş: durmaya kalan yol · dönüş: dönülecek açı. Kayıt bunlara yetişecek kadar hızlanır ya da ağırlaşır,
//   kalan küçük fark gövdenin kökten kaymasıyla (O) karşılanır; böylece basan ayak yerinde kalır.
// Bir kayıttan öbürüne geçerken ağırlık karıştırılmaz: yeni duruşa hemen geçilir, eski duruşla farkı (açı ve hızıyla) saklanıp
// söndürülür. Ayaklar bu yüzden iki kayıt arasında ezilmez.
import * as THREE from './lib/three.module.js';

const sinir = (x, a, b) => Math.max(a, Math.min(b, x));
const FARK_DON = 0.7;      // rad: istenen yön bundan uzaksa kalkış yerine dönüş kaydı
const FARK_DON_YURU = 1.9; // yürürken geri dönme
const KAYMA = [0.12, 0.35]; // m: gövde kökten ilkinden çok ayrılınca yumuşakça geri çekilir, ikincisini hiç geçmez
const SONME = { bacak: 13, govde: 9 }; // farkın sönme hızı (1/sn)

export function gecisKur({ klipler, adlar, kemik, olcek = 1 }) {
  const nB = adlar.length, kem = adlar.map((ad) => kemik[ad]);
  if (kem.some((b) => !b)) return null;
  const sira = Object.fromEntries(adlar.map((ad, i) => [ad, i]));
  const lam = adlar.map((ad) => (/^(pelvis|thigh|calf|foot|ball)/.test(ad) ? SONME.bacak : SONME.govde));
  const poz = () => ({ q: new Float32Array(nB * 4), p: new Float32Array(3) });

  function klipPoz(k, t, h) {
    const n = k.kare - 1, x = sinir(t / k.sure_s, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), u = x - i, d = k.don;
    for (let b = 0; b < nB; b++) {
      const a = (b * k.kare + i) * 4, o = b * 4; let top = 0;
      for (let c = 0; c < 4; c++) { const s = d[a + c] + (d[a + 4 + c] - d[a + c]) * u; h.q[o + c] = s; top += s * s; }
      top = 1 / Math.sqrt(top); for (let c = 0; c < 4; c++) h.q[o + c] *= top;
    }
    for (let c = 0; c < 3; c++) h.p[c] = k.konum[i * 3 + c] + (k.konum[i * 3 + 3 + c] - k.konum[i * 3 + c]) * u;
  }

  // --- duruş benzerliği: iki bileğin kalçaya göre yeri ve hızı ---
  const _q = new THREE.Quaternion(), _w = new THREE.Quaternion(), _v = new THREE.Vector3(), _p = new THREE.Vector3();
  const zincir = ['l', 'r'].map((y) => ['thigh', 'calf', 'foot'].map((a) => ({ i: sira[`${a}_${y}`] * 4, yer: kemik[`${a}_${y}`].position.clone().multiplyScalar(olcek) })));
  const pelI = sira.pelvis * 4;
  function ayakYeri(h, c, o = 0) {
    zincir.forEach((z, no) => {
      _p.set(0, 0, 0); _w.fromArray(h.q, pelI);
      for (const e of z) { _p.add(_v.copy(e.yer).applyQuaternion(_w)); _w.multiply(_q.fromArray(h.q, e.i)); }
      _p.toArray(c, o + no * 3);
    });
  }
  const gec = poz();
  const ozellik = (k, n, dongu) => { // n örnek: [yer 6, hız 6]
    const ham = new Float32Array(n * 6), oz = new Float32Array(n * 12), dt = k.sure_s / (dongu ? n : n - 1);
    for (let i = 0; i < n; i++) { klipPoz(k, i * dt, gec); ayakYeri(gec, ham, i * 6); }
    for (let i = 0; i < n; i++) {
      const a = dongu ? (i + n - 1) % n : Math.max(0, i - 1), b = dongu ? (i + 1) % n : Math.min(n - 1, i + 1), ara = (dongu ? 2 : b - a) * dt;
      for (let c = 0; c < 6; c++) { oz[i * 12 + c] = ham[i * 6 + c]; oz[i * 12 + 6 + c] = (ham[b * 6 + c] - ham[a * 6 + c]) / ara; }
    }
    return oz;
  };
  const simdi = new Float32Array(12), _a6 = new Float32Array(6), _b6 = new Float32Array(6);
  const benzemez = (oz, i) => { let t = 0; for (let c = 0; c < 6; c++) t += (oz[i * 12 + c] - simdi[c]) ** 2 + 0.01 * (oz[i * 12 + 6 + c] - simdi[6 + c]) ** 2; return t; };

  const FAZ_N = 40;
  const G_K = klipler.filter((k) => k.tur === 'gecis').map((k) => {
    const m = k.bacak * olcek, n = k.kare, kok = k.kok, son = (n - 1) * 3;
    return { ...k, m, ks: (n - 1) / k.sure_s, oz: ozellik(k, n, false), toplam: kok[son] * m, aci: Math.abs(kok[son + 2]), yon: Math.sign(kok[son + 2]) };
  });
  const L_K = klipler.filter((k) => k.tur === 'loko').map((k) => ({ v: k.hiz * olcek, sol: k.faz_kay, oz: ozellik(k, FAZ_N, true) }));
  if (!G_K.length) return null;
  const kokOku = (k, t, j) => { const n = k.kare - 1, x = sinir(t / k.sure_s, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)); return k.kok[i * 3 + j] + (k.kok[i * 3 + 3 + j] - k.kok[i * 3 + j]) * (x - i); };
  const kokHizi = (k, t, j) => (kokOku(k, t + 0.05, j) - kokOku(k, t - 0.05, j)) / (Math.min(k.sure_s, t + 0.05) - Math.max(0, t - 0.05));

  // --- durum ---
  let G = null, gecmis = 0, dt1 = 1 / 60;
  let c1 = poz(), c2 = poz();                       // son iki karede çizilen duruş
  const y0 = poz(), y1 = poz();                     // yeni kaynağın bu kareki ve bir önceki duruşu
  const xq = new Float32Array(nB * 3), vq = new Float32Array(nB * 3), xp = new Float32Array(3), vp = new Float32Array(3);
  let sT = 9, duvar = 0;
  const O = new THREE.Vector2(), Ov = new THREE.Vector2(); // gövdenin kökten kayması (dünya x, z) ve hızı
  const U = new THREE.Vector2();                    // kayda girerken gövdenin fazla hızı (sönerek biter)
  let basan = [false, false];                       // şu an yerde duran ayaklar

  // a · b⁻¹ dönüşünün dönme vektörü
  const _r = [0, 0, 0];
  function farkVek(A, B, o) {
    const ax = A[o], ay = A[o + 1], az = A[o + 2], aw = A[o + 3], bx = -B[o], by = -B[o + 1], bz = -B[o + 2], bw = B[o + 3];
    let x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, w = aw * bw - ax * bx - ay * by - az * bz;
    if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
    const s = Math.hypot(x, y, z), k = s < 1e-6 ? 2 : (2 * Math.atan2(s, w)) / s;
    _r[0] = x * k; _r[1] = y * k; _r[2] = z * k; return _r;
  }
  function sapmaKur(adim) { // çizilen son duruş − yeni kaynağın o andaki duruşu, hızlarıyla
    for (let b = 0; b < nB; b++) {
      const o = b * 4, u = b * 3;
      const x = farkVek(c1.q, y1.q, o); xq[u] = x[0]; xq[u + 1] = x[1]; xq[u + 2] = x[2];
      const e = farkVek(c1.q, c2.q, o); for (let c = 0; c < 3; c++) vq[u + c] = e[c] / dt1;
      const n = farkVek(y0.q, y1.q, o); for (let c = 0; c < 3; c++) vq[u + c] -= n[c] / adim;
      const h = Math.hypot(vq[u], vq[u + 1], vq[u + 2]); if (h > 6) for (let c = 0; c < 3; c++) vq[u + c] *= 6 / h;
    }
    for (let c = 0; c < 3; c++) { xp[c] = c1.p[c] - y1.p[c]; vp[c] = sinir((c1.p[c] - c2.p[c]) / dt1 - (y0.p[c] - y1.p[c]) / adim, -0.6, 0.6); }
    sT = 0;
  }

  const simdiAl = () => { ayakYeri(c1, _a6); ayakYeri(c2, _b6); for (let c = 0; c < 6; c++) { simdi[c] = _a6[c]; simdi[6 + c] = (_a6[c] - _b6[c]) / dt1; } };
  // en benzer kare: süz(k) olan kayıtlarda [a, b] sn arası; ek(k, t): ek maliyet. Yerdeki ayak kayıtta da yerde olsun
  function enBenzer(suz, a, b, ek) {
    simdiAl(); let en = null;
    for (const k of G_K) {
      if (!suz(k)) continue;
      for (let i = Math.round(a(k) * k.ks); i <= Math.round(b(k) * k.ks); i++) { const t = i / k.ks, m = benzemez(k.oz, i) + (ek ? ek(k, t) : 0) + (basan[0] && !k.yerde[i * 2] ? (k.cins === 'don' ? 0.1 : 0.03) : 0) + (basan[1] && !k.yerde[i * 2 + 1] ? (k.cins === 'don' ? 0.1 : 0.03) : 0); if (!en || m < en.m) en = { k, t, m }; }
    }
    return en;
  }
  function lokoFazi(v) {
    simdiAl();
    const l = L_K.reduce((a, b) => (Math.abs(b.v - v) < Math.abs(a.v - v) ? b : a));
    let en = 0, m = Infinity; for (let i = 0; i < FAZ_N; i++) { const x = benzemez(l.oz, i); if (x < m) { m = x; en = i; } }
    return (((en / FAZ_N - l.sol) % 1) + 1) % 1;
  }

  const kalanYol = (k, t) => k.toplam - kokOku(k, t, 0) * k.m;
  const basla = (d, en, ek = {}) => {
    const s = ek.s ?? 1, vi = kokHizi(en.k, en.t, 0) * en.k.m * s, vy = kokHizi(en.k, en.t, 1) * en.k.m, sn = Math.sin(d.yon), cs = Math.cos(d.yon);
    U.set(d.dx / d.adim + (G ? 0 : Ov.x) - (sn * vi + cs * vy), d.dz / d.adim + (G ? 0 : Ov.y) - (cs * vi - sn * vy)); if (U.length() > 2.5) U.setLength(2.5);
    G = { k: en.k, t: en.t, r: 1, s: 1, d: 0, dk: 0, ...ek }; return { tip: 'gecis' };
  };
  const kalkis = (d, duruyor) => basla(d, enBenzer((k) => k.cins === 'kalk' && k.kosu === d.hedef > 2.4, (k) => (k.kosu ? 0.1 : 0.15), (k) => (duruyor ? 0.2 : 0.6 * k.sure_s), (k, t) => 0.05 * (kokHizi(k, t, 0) * k.m - d.v) ** 2 + (duruyor ? Math.random() * 0.002 : 0)));
  const durus = (d) => {
    const kalan = d.kalan ?? (d.v * d.v) / 10;
    const en = enBenzer((k) => k.cins === 'dur' && k.kosu === d.v > 2.3, () => 0, (k) => k.sure_s - 0.35, (k, t) => 0.15 * (kalanYol(k, t) - kalan) ** 2);
    const ky = kalanYol(en.k, en.t);
    return basla(d, en, { s: ky > 0.08 ? sinir(kalan / ky, 0.65, 1.4) : 1 });
  };
  const donus = (d, duruyor) => {
    const a = Math.abs(d.fark), y = Math.sign(d.fark), hedef = G_K.filter((k) => k.cins === 'don' && k.yon === y).reduce((p, k) => (!p || Math.abs(k.aci - a) < Math.abs(p.aci - a) ? k : p), null);
    const en = enBenzer((k) => k === hedef, () => 0.06, (k) => (duruyor ? 0.1 : 0.4 * k.sure_s));
    return basla(d, en, { yon: y, sA: a / Math.max(0.2, hedef.aci - Math.abs(kokOku(hedef, en.t, 2))) });
  };
  const bitir = (tip, d) => { G = null; return tip === 'loko' ? { tip, f: lokoFazi(d.v) } : { tip }; };

  // d: { v, girdi, hedef (istenen hız), fark (dönülecek açı), kalan (durmaya kalan yol), havada, wLoko }
  function karar(d) {
    basan = d.basan ?? basan;
    if (gecmis < 2) return null;
    if (d.girdi === undefined || d.havada) return G ? bitir('karisim', d) : null;
    const uzak = Math.abs(d.fark ?? 0), duruyor = d.wLoko < 0.25 && d.v < 0.4;
    if (!G) {
      if (d.girdi && duruyor) return uzak > FARK_DON ? donus(d, true) : d.v > 0.03 ? kalkis(d, true) : null;
      if (d.girdi && uzak > FARK_DON_YURU && d.v < 0.6) return donus(d, false);
      if (!d.girdi && d.v > 0.45 && d.wLoko > 0.4) return durus(d);
      return null;
    }
    const { k } = G, bitti = G.t >= k.sure_s - 0.02;
    if (k.cins === 'dur') {
      if (d.girdi) return uzak > (d.v > 0.6 ? FARK_DON_YURU : FARK_DON) ? donus(d, d.v < 0.3) : d.v > 0.8 ? bitir('loko', d) : kalkis(d, d.v < 0.05);
      return bitti ? bitir('bekle', d) : null;
    }
    if (!d.girdi) return d.v > 0.12 ? durus(d) : bitir('bekle', d);
    if (k.cins === 'kalk') {
      duvar = d.v < 0.03 ? duvar + d.adim : 0;
      if (duvar > 0.25) { duvar = 0; return bitir('bekle', d); }
      if (uzak > FARK_DON_YURU) return donus(d, d.v < 0.3);
      return bitti ? bitir('loko', d) : null;
    }
    // dönüş: istenen yön değiştiyse yeniden seç; dönüş bitmek üzere ve yürümeye başlandıysa yürüyüşe geç
    const kalanAci = (k.aci - Math.abs(kokOku(k, G.t, 2))) * G.sA;
    if (uzak > 0.5 && (Math.sign(d.fark) !== G.yon || uzak > kalanAci + 0.9)) return donus(d, d.v < 0.3);
    if (uzak < 0.35 && kalanAci < 0.35 && d.v > 0.9) return bitir('loko', d);
    return bitti ? (d.v > 0.15 ? bitir('loko', d) : bitir('bekle', d)) : null;
  }

  // kaydı oyunun hareketine göre ilerletir; dx, dz: kökün bu karede dünyada aldığı yol, yon: kökün yönü, dYon: bu karede döndüğü açı
  function ilerlet(d) {
    const { k } = G, vk = kokHizi(k, G.t, 0) * k.m * G.s; let r;
    if (k.cins === 'don') {
      const kalanAci = (k.aci - Math.abs(kokOku(k, G.t, 2))) * G.sA, uzak = Math.abs(d.fark), wk = Math.abs(kokHizi(k, G.t, 2)) * G.sA;
      r = uzak < 0.12 && kalanAci < 0.2 ? sinir(d.v / Math.max(vk, 0.5), 0.9, 1.9) : sinir((Math.abs(d.dYon) / d.adim + 5 * (kalanAci - uzak)) / Math.max(wk, 0.8), 0.8, 2.4);
    } else {
      const hata = k.cins === 'kalk' ? G.d - G.dk : kalanYol(k, G.t) * G.s - (d.kalan ?? 0);
      r = sinir((d.v + 5 * hata) / Math.max(vk, 0.25), k.cins === 'dur' ? 1 : 0.9, k.kosu ? 2 : k.cins === 'dur' ? 1.6 : 2);
    }
    G.r += (r - G.r) * (1 - Math.exp(-15 * d.adim));
    const t = Math.min(k.sure_s, G.t + d.adim * G.r), di = (kokOku(k, t, 0) - kokOku(k, G.t, 0)) * k.m * G.s, dy = (kokOku(k, t, 1) - kokOku(k, G.t, 1)) * k.m;
    const s = Math.sin(d.yon), c = Math.cos(d.yon);
    const ox = O.x, oz = O.y; U.multiplyScalar(Math.exp(-10 * d.adim));
    O.x += s * di + c * dy - d.dx + U.x * d.adim; O.y += c * di - s * dy - d.dz + U.y * d.adim;
    const u = O.length(); if (u > KAYMA[0]) O.multiplyScalar(Math.min(KAYMA[1], u - (u - KAYMA[0]) * (1 - Math.exp(-5 * d.adim))) / u);
    Ov.set((O.x - ox) / d.adim, (O.y - oz) / d.adim); if (Ov.length() > 1.5) Ov.setLength(1.5);
    G.d += s * d.dx + c * d.dz; G.dk += di;
    const yer = Math.round(G.t * k.ks), yeni = Math.round(t * k.ks); G.bas = -1;
    for (let i = yer + 1; i <= yeni; i++) for (const a of [0, 1]) if (k.yerde[i * 2 + a] && !k.yerde[(i - 1) * 2 + a]) G.bas = a;
    G.t = t;
  }

  return {
    O,
    get aktif() { return !!G; },
    get durum() { return G ? { ad: G.k.ad, t: G.t, r: G.r, s: G.s } : null; },
    yerde: (no) => !!G && !!G.k.yerde[Math.round(G.t * G.k.ks) * 2 + no], // kayıtta bu ayak (0 sol, 1 sağ) basıyor mu
    get basti() { return !!G && G.bas >= 0; },
    karar, ilerlet, kem, y0, y1,
    sifirla() { G = null; gecmis = 0; sT = 9; O.set(0, 0); Ov.set(0, 0); },
    kayitPoz(h) { klipPoz(G.k, G.t, h); },
    kemikPoz(h) { for (let b = 0; b < nB; b++) kem[b].quaternion.toArray(h.q, b * 4); kem[sira.pelvis].position.toArray(h.p); },
    sapmaKur,
    // y0 + sönen fark → kemikler; çizilen duruş saklanır
    uygula(adim, v = 0) {
      const kay = c2; c2 = c1; c1 = kay; dt1 = adim; gecmis++;
      sT += adim;
      if (!G && v < 0.15) Ov.multiplyScalar(Math.exp(-12 * adim)); // dururken gövde olduğu yerde kalır (ayaklar yerde)
      else if (!G) { // yürürken yaylı söner: gövde bir anda öne atılmaz
        const w = 7, k = Math.exp(-w * adim), bx = Ov.x + w * O.x, bz = Ov.y + w * O.y;
        Ov.set((Ov.x - w * bx * adim) * k, (Ov.y - w * bz * adim) * k); O.set((O.x + bx * adim) * k, (O.y + bz * adim) * k);
      }
      const sonuk = sT > 1;
      for (let b = 0; b < nB; b++) {
        _q.fromArray(y0.q, b * 4);
        if (!sonuk) {
          const u = b * 3, L = lam[b], e = Math.exp(-L * sT);
          _v.set((xq[u] + (vq[u] + L * xq[u]) * sT) * e, (xq[u + 1] + (vq[u + 1] + L * xq[u + 1]) * sT) * e, (xq[u + 2] + (vq[u + 2] + L * xq[u + 2]) * sT) * e);
          const a = _v.length(); if (a > 1e-5) _q.premultiply(_w.setFromAxisAngle(_v.multiplyScalar(1 / a), a));
        }
        kem[b].quaternion.copy(_q); _q.toArray(c1.q, b * 4);
      }
      const e = sonuk ? 0 : Math.exp(-SONME.bacak * sT);
      for (let c = 0; c < 3; c++) c1.p[c] = y0.p[c] + (xp[c] + (vp[c] + SONME.bacak * xp[c]) * sT) * e;
      kem[sira.pelvis].position.fromArray(c1.p);
    },
  };
}
