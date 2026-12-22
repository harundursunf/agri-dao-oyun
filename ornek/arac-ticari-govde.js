// Hafif ticari araçların (kamyonet, panelvan, köy minibüsü) ortak gövde kurucusu: markasız, özgün tasarım. Lüks GT / SUV yöntemi:
// kesitlerden pürüzsüz gövde (alt, omuz, kaput, dik yan duvarlı kabin, köşesi yuvarlak tavan), oyulmuş jant kemerleri, düz arka duvar
// (camlı ya da camsız), ışınla yüzeye oturan farlar, stoplar ve tamponlar; iç mekân arac-ic-kur.js + arac-kokpit.js, gerçek aynalar.
// Araç dosyası (arac-ticari.js, arac-koy-minibus.js) ölçüleri ve çizim işlevlerini verir:
//   ticariKur(o, sec, bilgi) → aracModeliOlustur arayüzü (araclar-modeller.js)
//   o: { ad, goz, yTaban, onAks, arkaAks, r, izOn, izArka, kemer [{ zw, r, xi }], burun { z, rc, m, ym }, arka { z, rc, ym, delik, icZ },
//        camOn, camUst, PR { z → değer eğrileri }, rt(z), tac, pencereUst, yanTur(z, s), isaret [z...], icSon (iç döşemenin bittiği z),
//        kapi { z0, z1, y0 } (sağda sürgülü kapı), jant, dis(g), icCfg(g), icArka(g, kok), ek(g) }
// Sürgülü kapı ayrı çizim değildir: köşeleri işaretlidir, gölgelendirici kaydırır.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı y = 0.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur, MALZ } from './arac-ic.js';
import { kuvvet, yumusak, bez, M, K, Yigin, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla, plakaYedekMalzeme, izgaraNormal, hucreYaz, yuzHaritasi } from './arac-ortak.js';
import { icMekanKur, icYiginHazirla, yanAynaKur, camDudagi } from './arac-ic-kur.js';
import { yuzeyOr } from './arac-kokpit.js';

// yüzü verilen yöne bakan dörtgen (sarım kendiliğinden)
export function dy(Y, a, b, c, d, n) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
  const k = (uy * vz - uz * vy + vy * wz - vz * wy) * n[0] + (uz * vx - ux * vz + vz * wx - vx * wz) * n[1] + (ux * vy - uy * vx + vx * wy - vy * wx) * n[2];
  if (k >= 0) Y.dortgen(a, b, c, d, n); else Y.dortgen(a, d, c, b, n);
}
// sürgülü kapının işaretli köşelerini kaydıran ek
function kapiEki(mat, uKapi) {
  const onceki = mat.onBeforeCompile, anahtar = mat.customProgramCacheKey?.() ?? '';
  mat.onBeforeCompile = (sh, r) => {
    onceki?.call(mat, sh, r); sh.uniforms.uKapi = uKapi;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sabit;\nuniform vec3 uKapi;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += sabit * uKapi;');
  };
  mat.customProgramCacheKey = () => anahtar + '|kapi1';
}

// ---------------------------------------------------------------------------------------------
// Tekerlek: çelik jant (delikli) ve yanaklı lastik; dis: arazi blokları. Merkez orijinde, eksen X, jant yüzü +X
// ---------------------------------------------------------------------------------------------
function tekerYigini(L, { R, en, RJ, delik = 10, bijon = 6, renk = '#a9adb2', dis = false, kapak = '#2a2c30' }) {
  const y = new Yigin(), seg = [10, 16, 40][L], W = en / 2;
  const torna = (prof, rk, m, sg = seg) => { y.ayar(rk, m); const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), sg); g.rotateZ(Math.PI / 2); y.geo(g); };
  const A = R - RJ, dr = dis ? 0.009 : 0;
  const lp = L === 2
    ? [[RJ + 0.003, -W * 0.90], [RJ + A * 0.12, -W * 0.98], [RJ + A * 0.45, -W * 1.04], [RJ + A * 0.78, -W * 0.99], [R - 0.014, -W * 0.90], [R - 0.003 - dr, -W * 0.78], [R - dr, -W * 0.42], [R - 0.009 - dr, -W * 0.40], [R - 0.009 - dr, -W * 0.33], [R - dr, -W * 0.31], [R - dr, W * 0.31], [R - 0.009 - dr, W * 0.33], [R - 0.009 - dr, W * 0.40], [R - dr, W * 0.42], [R - 0.003 - dr, W * 0.78], [R - 0.014, W * 0.90], [RJ + A * 0.78, W * 0.99], [RJ + A * 0.45, W * 1.04], [RJ + A * 0.12, W * 0.98], [RJ + 0.003, W * 0.90]]
    : [[RJ + 0.003, -W * 0.9], [RJ + A * 0.5, -W * 1.03], [R, -W * 0.7], [R, W * 0.7], [RJ + A * 0.5, W * 1.03], [RJ + 0.003, W * 0.9]];
  torna(lp.slice().reverse(), '#131416', M.LASTIK);
  if (L === 2) { // yanakta kabartma halkalar ve sırt blokları
    y.ayar('#1b1c1e', M.LASTIK); for (const [r, x] of [[RJ + A * 0.30, W * 1.018], [RJ + A * 0.62, W * 1.026]]) y.geo(new THREE.TorusGeometry(r, 0.0022, 5, 48).rotateY(Math.PI / 2).translate(x, 0, 0));
    const n = dis ? 26 : 44, bl = (x, w, h, d, a, eg) => y.geo(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(x, R - h / 2, 0)).multiply(new THREE.Matrix4().makeRotationY(eg)));
    y.ayar('#17181a', M.LASTIK);
    if (dis) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, p = 2 * Math.PI * R / n; for (const s of [1, -1]) { bl(s * W * 0.70, W * 0.42, 0.013, p * 0.62, a + (s > 0 ? 0 : Math.PI / n), s * 0.22); bl(s * W * 0.20, W * 0.34, 0.013, p * 0.66, a + (s > 0 ? Math.PI / n : 0), -s * 0.35); } }
    else { y.ayar('#0b0c0d', M.LASTIK); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; for (const s of [1, -1]) y.geo(new THREE.PlaneGeometry(W * 0.34, 0.0042).rotateX(-Math.PI / 2), new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(s * W * 0.60, R - 0.0012, 0)).multiply(new THREE.Matrix4().makeRotationY(s * 0.18))); } }
  }
  // jant: dudak, fıçı, çanak (deliklerden koyu iç görünür)
  torna([[RJ - 0.016, W * 0.70], [RJ - 0.010, W * 0.90], [RJ + 0.002, W * 0.94], [RJ + 0.007, W * 0.88], [RJ, W * 0.84]], renk, M.JANT);
  torna([[RJ - 0.012, -W * 0.92], [RJ - 0.012, W * 0.72]], '#191a1d', M.JANT_KOYU, [8, 12, 28][L]);
  y.ayar('#0d0e10', M.JANT_KOYU); y.geo(new THREE.CircleGeometry(RJ - 0.012, [8, 14, 32][L]).rotateY(Math.PI / 2).translate(-W * 0.10, 0, 0));
  const rd = RJ * 0.70, rg = RJ * 0.46, xD = W * 0.40, xG = W * 0.62; // delik halkası, göbek yarıçapı ve derinlikleri
  if (L === 2) {
    const zP = (r) => { const t = Math.min(1, Math.max(0, (r - rg) / (RJ - 0.014 - rg))); return r < rg ? xG : xG + (xD - xG) * Math.sin(t * Math.PI * 0.85) + (W * 0.70 - xD) * t * t * 0.9; };
    const cp = [[0.001, xG]]; for (let i = 0; i <= 14; i++) { const r = rg * 0.92 + (RJ - 0.012 - rg * 0.92) * i / 14; cp.push([r, zP(r)]); } torna(cp, renk, M.JANT, 48);
    for (let i = 0; i < delik; i++) { // havalandırma delikleri: yüzeyi izleyen koyu oval, aydınlık alt dudak
      const a = i / delik * Math.PI * 2, k = RJ * 0.088, nk = (f, o, d) => { const u = rd + Math.cos(f) * k * 0.95 * o, v = Math.sin(f) * k * 1.30 * o; return [zP(Math.hypot(u, v)) + d, Math.cos(a) * u - Math.sin(a) * v, Math.sin(a) * u + Math.cos(a) * v]; };
      y.ayar('#08090a', M.SIYAH); for (let q = 0; q < 18; q++) y.ucgen(nk(0, 0, 0.0009), nk(q / 18 * Math.PI * 2, 1, 0.0009), nk((q + 1) / 18 * Math.PI * 2, 1, 0.0009), [1, 0, 0]);
      y.ayar(renk, M.JANT); for (let q = 0; q < 18; q++) { const f = q / 18 * Math.PI * 2, g = (q + 1) / 18 * Math.PI * 2; dy(y, nk(f, 1, 0.0009), nk(g, 1, 0.0009), nk(g, 1.16, 0.0032), nk(f, 1.16, 0.0032), [0.8, -Math.cos(a + (f + g) / 2) * 0.6, -Math.sin(a + (f + g) / 2) * 0.6]); dy(y, nk(f, 1.16, 0.0032), nk(g, 1.16, 0.0032), nk(g, 1.30, 0.0002), nk(f, 1.30, 0.0002), [0.8, Math.cos(a + (f + g) / 2) * 0.6, Math.sin(a + (f + g) / 2) * 0.6]); }
    }
  } else torna([[0.001, xG], [rg, xG], [rd, xD], [RJ - 0.016, W * 0.68]], renk, M.JANT);
  y.ayar(kapak, M.JANT_KOYU); y.geo(new THREE.CylinderGeometry(rg * 0.50, rg * 0.56, 0.030, [8, 10, 24][L]).rotateZ(Math.PI / 2).translate(xG + 0.013, 0, 0));
  if (L === 2) {
    y.ayar('#8f949a', M.ALU); for (let i = 0; i < bijon; i++) { const a = (i + 0.5) / bijon * Math.PI * 2; y.geo(new THREE.CylinderGeometry(0.0095, 0.0105, 0.020, 6).rotateZ(Math.PI / 2).translate(xG + 0.008, Math.cos(a) * rg * 0.78, Math.sin(a) * rg * 0.78)); }
    y.ayar('#5c5f63', M.DISK); y.geo(new THREE.CylinderGeometry(RJ * 0.80, RJ * 0.80, 0.024, 32).rotateZ(Math.PI / 2).translate(-W * 0.02, 0, 0));
    y.ayar('#6e7176', M.ALU_MAT); y.kutu(xD - 0.004, xD + 0.004, RJ - 0.020, RJ - 0.012, 0.03, 0.075); // denge kurşunu
    y.ayar('#101113', M.PLASTIK); y.boru([xD + 0.01, RJ * 0.86, 0], [xD + 0.045, RJ * 0.80, 0], 0.004, 6);
  }
  return y;
}

// ---------------------------------------------------------------------------------------------
export function ticariKur(o, sec = {}, bilgi = null) {
  const mobil = !!sec.mobil, sade = sec.ic === false, L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2), az = L < 2;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#ebe7dc', plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 AGR 04';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;
  const grup = new THREE.Group(); grup.rotation.order = 'YXZ'; grup.name = o.ad;
  const lamba = lambaMalzemesiKur(), uSabit = { value: new THREE.Vector2(0.9, 1.0) }, uKapi = { value: new THREE.Vector3() }, kapi = sade ? null : o.kapi ?? null;
  const boyaM = sade && mobil ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0.04, roughness: 0.42 })
    : new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0.0, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.12 });
  boyaM.onBeforeCompile = yerYansimasi; boyaM.customProgramCacheKey = () => 'agrida-hatch-boya-v1';
  const ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  const camM = sade ? null : new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.02, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  if (camM) { camM.userData.outlineParameters = { visible: false }; camM.onBeforeCompile = yerYansimasi; camM.customProgramCacheKey = () => 'agrida-hatch-cam-v1'; }
  if (kapi) for (const m of [boyaM, ayrM, camM]) kapiEki(m, uKapi);

  const boya = new Yigin(), ayr = new Yigin(), ic = new Yigin(), cam = []; let camS = 0;
  ayr.ince = ic.ince = boya.ince = !az; if (!sade) icYiginHazirla(ic);
  boya.ayar('#ffffff', [0, 0]);
  const camEkle = (p, n, c) => cam.push({ p, n, c, s: camS });
  const kapida = (z, s) => !!kapi && s < 0 && z < kapi.z0 && z > kapi.z1;

  // ============================ kesitler ============================
  const PR = o.PR, { onAks: ON_AKS, arkaAks: ARKA_AKS, r: R, camOn: Z_ON, camUst: Z_UST } = o, ZB = o.burun, ZA = o.arka;
  const kesit = (z) => { const w = PR.w(z); return { z, w, yc: PR.yc(z), ybot: PR.ybot(z), xb: w - PR.ins(z), yb: PR.yb(z), al: PR.al(z), yt: PR.yt(z), nl: PR.nl?.(z) ?? 6, lu: PR.lu?.(z) ?? 0.06, yk: PR.yk?.(z) ?? 0.32 }; };
  const altN = (k, a) => { const th = (1 - a) * Math.PI * 0.5, p = 2 / k.nl; return [k.w * kuvvet(Math.sin(a * Math.PI * 0.5), p), k.yc - (k.yc - k.ybot) * kuvvet(Math.sin(th), p)]; };
  const yanN = (k, a) => { const h = k.yb - k.yc, sa = Math.sin(k.al), ca = Math.cos(k.al), l = Math.hypot(k.w - k.xb, h) * k.yk; return bez([k.w, k.yc], [k.w, k.yc + h * 0.45], [k.xb + sa * l, k.yb - ca * l], [k.xb, k.yb], a); };
  const ustN = (k, a) => { const sa = Math.sin(k.al), ca = Math.cos(k.al), l = k.xb * k.lu; return bez([k.xb, k.yb], [k.xb - sa * l, k.yb + ca * l], [k.xb * 0.52, k.yt], [0, k.yt], a); };
  // kabin kesiti: dik yan, yuvarlak köşe, hafif bombeli tavan; ön cam dibinde kaput eğrisine karışır. t: 0 bel → 0.5 köşe başı → 0.68 köşe sonu → 1 orta
  const kabinKes = (z) => {
    const k = kesit(z), ycl = PR.ycl(z), be = yumusak(Z_ON, Z_ON - 0.07, z), h = Math.max(0.001, ycl - k.yb), tac = Math.min(o.tac ?? 0.03, 0.35 * h), rt = Math.min(o.rt(z), 0.42 * h), tg = Math.tan(PR.ag(z));
    const y1 = ycl - tac - rt, x1 = k.xb - tg * (y1 - k.yb), xc = x1 - tg * rt, x2 = xc - rt;
    const f = (t) => {
      let p; if (t <= 0.5) { const q = t / 0.5; p = [k.xb + (x1 - k.xb) * q, k.yb + (y1 - k.yb) * q]; }
      else if (t <= 0.68) { const q = (t - 0.5) / 0.18, u = 1 - q; p = [u * u * x1 + 2 * u * q * xc + q * q * x2, u * u * y1 + 2 * u * q * (ycl - tac) + q * q * (ycl - tac)]; }
      else { const q = 1 - (t - 0.68) / 0.32; p = [x2 * q, ycl - tac * q * q]; }
      if (be >= 1) return p; const u = ustN(k, t); return [u[0] + (p[0] - u[0]) * be, u[1] + (p[1] - u[1]) * be];
    };
    return { k, f, y1, x1, x2, ycl };
  };
  const ikiye = (fn, hedef, artan, n = 24) => { let lo = 0, hi = 1; for (let q = 0; q < n; q++) { const m = (lo + hi) / 2; if (artan ? fn(m) < hedef : fn(m) > hedef) lo = m; else hi = m; } return (lo + hi) / 2; };
  const yanNokta = (z, y) => { const k = kesit(z), f = y <= k.yc ? (a) => altN(k, a) : (a) => yanN(k, a); return f(ikiye((a) => f(a)[1], y, true, 22))[0]; };
  const ustNokta = (z, x) => { const k = kesit(z); return ustN(k, ikiye((a) => ustN(k, a)[0], x, false, 22))[1]; };
  const camX = (z, y) => { const c = kabinKes(z); if (c.f(1)[1] <= y) return 0.3; return c.f(ikiye((t) => c.f(t)[1], y, true))[0]; };
  const kabukX = (z, y) => (y <= PR.yb(z) ? yanNokta(z, y) : camX(z, y)); // dış yüzeyin yarı genişliği

  // ============================ ortak z satırları ============================
  const zs = []; {
    const kat = [3.2, 2.2, 1][L], adim = (z) => { const e = Math.min(...o.kemer.map((k) => Math.abs(z - k.zw))); return (e < 0.50 ? 0.052 : z < Z_ON && z > Z_UST - 0.10 ? 0.036 : 0.10) * kat; };
    for (let z = ZB.z; z > ZA.z + 1e-6; z -= adim(z)) zs.push(z); zs.push(ZA.z);
    const isaret = [Z_ON, Z_UST, Z_UST + 0.012, Z_ON - 0.024, ...(o.isaret ?? [])]; for (const t of isaret) { let e = 0; for (let i = 1; i < zs.length; i++) if (Math.abs(zs[i] - t) < Math.abs(zs[e] - t)) e = i; if (e > 0 && e < zs.length - 1 && Math.abs(zs[e] - t) < 0.022 * kat && !isaret.includes(zs[e])) zs[e] = t; else if (!zs.includes(t)) zs.push(t); }
    if (L < 2) for (const km of o.kemer) { // seyrek ızgarada kemer yayı eşit açılarla bölünür (gövde yayın içine sarkmaz)
      for (let i = zs.length - 1; i >= 0; i--) if (Math.abs(zs[i] - km.zw) < km.r + 0.05 && !isaret.includes(zs[i])) zs.splice(i, 1);
      for (const a of L ? [0, 20, 39, 56, 70, 82] : [0, 28, 52, 74]) for (const t of a ? [1, -1] : [1]) { const z = km.zw + t * Math.sin(a * Math.PI / 180) * km.r; if (z < ZB.z - 0.01 && z > ZA.z + 0.01) zs.push(z); } zs.push(km.zw + km.r + 0.03, km.zw - km.r - 0.03);
    }
    zs.sort((a, b) => b - a);
  }
  const capO = [3, 5, 12][L], capA = [2, 3, 7][L];
  const satirlar = []; for (let i = 0; i < capO; i++) { const f = (1 - i / capO) * Math.PI / 2; satirlar.push({ kap: 'on', k: kuvvet(Math.cos(f), 2 / ZB.m), z: ZB.z + ZB.rc * kuvvet(Math.sin(f), 2 / ZB.m) }); }
  for (const z of zs) satirlar.push({ kap: null, k: 1, z });
  const arkaSatir = []; for (let i = 1; i <= capA; i++) { const f = i / capA * Math.PI / 2; arkaSatir.push({ kap: 'arka', k: 1 - ZA.rc * (1 - Math.cos(f)), z: ZA.z - ZA.rc * Math.sin(f) }); }
  satirlar.push(...arkaSatir);
  const Zduvar = ZA.z - ZA.rc; // düz arka duvar

  // ============================ 1) ALT GÖVDE ============================
  const Nt = [3, 4, 9][L], Ns = [3, 4, 8][L], Nl = [4, 6, 15][L], yari = Nt + Ns + Nl, sutun = 2 * yari + 1, satir = satirlar.length;
  const pos = new Float32Array(satir * sutun * 3), itildi = new Int8Array(satir * sutun), kOn = kesit(ZB.z), kAr = kesit(ZA.z);
  for (let i = 0; i < satir; i++) {
    const s = satirlar[i], k = s.kap === 'on' ? kOn : s.kap === 'arka' ? kAr : kesit(s.z), ym = s.kap === 'on' ? ZB.ym : ZA.ym;
    for (let j = 0; j < sutun; j++) {
      const sol = j <= yari, jj = sol ? j : sutun - 1 - j, p = jj <= Nt ? ustN(k, 1 - jj / Nt) : jj <= Nt + Ns ? yanN(k, 1 - (jj - Nt) / Ns) : altN(k, 1 - (jj - Nt - Ns) / Nl);
      let x = sol ? p[0] : -p[0], y = p[1], z = s.z;
      if (s.kap) { x *= s.k; y = ym + (y - ym) * s.k; }
      else if (jj > Nt && jj <= yari && (jj <= Nt + Ns || 1 - (jj - Nt - Ns) / Nl >= 0.17)) for (const km of o.kemer) {
        const dz = z - km.zw, dyy = y - R; if (dz * dz + dyy * dyy >= km.r * km.r) continue;
        if (dyy >= 0) { const l = Math.hypot(dz, dyy) || 1e-6; z = km.zw + dz / l * km.r; y = R + dyy / l * km.r; itildi[i * sutun + j] = 2; }
        else { const sg = dz >= 0 ? 1 : -1; z = km.zw + sg * Math.sqrt(km.r * km.r - dyy * dyy); itildi[i * sutun + j] = sg; }
      }
      pos.set([x, y, z], (i * sutun + j) * 3);
    }
  }
  if (ZB.egim) for (let q = 0; q < satir * sutun; q++) { // ön yüzün yatıklığı: üstü geriye, tampon altı içe
    const y = pos[q * 3 + 1], z = pos[q * 3 + 2], z0 = ZB.z - 0.18; if (z > z0) pos[q * 3 + 2] = z - yumusak(z0, ZB.z + ZB.rc, z) * (ZB.egim[0] * Math.max(0, y - ZB.egim[1]) + (ZB.egim[2] ?? 0.2) * Math.max(0, ZB.egim[3] - y));
  }
  const hucreler = [];
  for (let i = 0; i < satir - 1; i++) {
    const zm = (satirlar[i].z + satirlar[i + 1].z) / 2, kabinde = zm < Z_ON;
    for (let j = 0; j < sutun - 1; j++) {
      if (kabinde && (j < Nt || j >= sutun - 1 - Nt)) continue;
      const v = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1], f = v.map((q) => itildi[q]);
      if (f.includes(1) && f.includes(-1)) continue;
      if (L < 2 && f.some((q) => q !== 0)) { const my = v.reduce((t, q) => t + pos[q * 3 + 1], 0) / 4, mz = v.reduce((t, q) => t + pos[q * 3 + 2], 0) / 4; if (o.kemer.some((km) => Math.hypot(my - R, mz - km.zw) < km.r * 0.985)) continue; }
      if (f.every((q) => q !== 0)) { let e = 0; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) e = Math.max(e, Math.hypot(pos[v[a] * 3 + 1] - pos[v[b] * 3 + 1], pos[v[a] * 3 + 2] - pos[v[b] * 3 + 2])); if (e > 0.10 * (L === 2 ? 1 : 2.4)) continue; }
      hucreler.push([i, j]);
    }
  }
  let ters = false; { const n = izgaraNormal(pos, satir, sutun, hucreler, false), i = Math.floor(satir / 2); if (n[(i * sutun + Nt + Ns) * 3] < 0) ters = true; }
  const nor = izgaraNormal(pos, satir, sutun, hucreler, ters);
  for (let i = 0; i < satir; i++) { const a = i * sutun * 3, b = (i * sutun + sutun - 1) * 3, ny = (nor[a + 1] + nor[b + 1]) / 2, nz = (nor[a + 2] + nor[b + 2]) / 2, l = Math.hypot(ny, nz) || 1; nor[a] = nor[b] = 0; nor[a + 1] = nor[b + 1] = ny / l; nor[a + 2] = nor[b + 2] = nz / l; }
  for (let j = 0; j < sutun; j++) { nor.set([0, 0, 1], j * 3); nor.set([0, 0, -1], ((satir - 1) * sutun + j) * 3); }

  // ============================ 2) KABİN ============================
  const kz = [...zs.filter((z) => z <= Z_ON + 1e-6).map((z) => ({ z, k: 1 })), ...arkaSatir], Rk = kz.length, sOf = satir - Rk; // sOf: aynı z'nin alt gövdedeki satırı
  const BS = [[1, 2, 1, 2, 3], [1, 3, 1, 3, 5], [1, 8, 1, 5, 10]][L], yh = BS.reduce((a, b) => a + b, 0), ks = 2 * yh + 1, kp = new Float32Array(Rk * ks * 3), sinirlar = [];
  for (let i = 0; i < Rk; i++) {
    const { z, k: olc, kap } = kz[i], c = kabinKes(kap ? ZA.z : z), f = c.f, yb = c.k.yb, y1 = yb + 0.022, yW = Math.min(o.pencereUst, c.y1 - 0.02), tY = (y) => (f(1)[1] <= y ? 1 : ikiye((t) => f(t)[1], y, true));
    const t1 = tY(y1), t2 = tY(Math.max(yW, y1)), t2c = tY(Math.max(yW + 0.012, y1)), t3 = Math.max(t2c, ikiye((t) => f(t)[0], c.x2 - 0.016, false)), sn = [0, t1, t2, t2c, t3, 1], tl = [];
    sinirlar.push(sn); for (let b = 0; b < 5; b++) for (let q = 0; q < BS[b]; q++) tl.push(b === 4 && L === 2 && z > Z_UST - 1e-6 ? (q ? sn[4] + 0.010 + (1 - sn[4] - 0.010) * (q - 1) / (BS[4] - 1) : sn[4]) : sn[b] + (sn[b + 1] - sn[b]) * q / BS[b]); tl.push(1);
    for (let j = 0; j < ks; j++) { const sol = j <= yh, p = f(tl[sol ? j : ks - 1 - j]); let x = p[0], y = p[1]; if (kap) { x *= olc; y = ZA.ym + (y - ZA.ym) * olc; } kp.set([sol ? x : -x, y, z], (i * ks + j) * 3); }
  }
  const bantOf = (j) => { const jj = j < yh ? j : ks - 2 - j; let s = 0; for (let b = 0; b < 5; b++) { if (jj < s + BS[b]) return b; s += BS[b]; } return 4; };
  const kh = []; for (let i = 0; i < Rk - 1; i++) for (let j = 0; j < ks - 1; j++) kh.push([i, j]);
  let kters = false; { const n = izgaraNormal(kp, Rk, ks, kh, false); if (n[(Math.floor(Rk / 2) * ks + 3) * 3] < 0) kters = true; }
  const kn = izgaraNormal(kp, Rk, ks, kh, kters);
  for (let j = 0; j < ks; j++) kn.set([0, 0, -1], ((Rk - 1) * ks + j) * 3);
  for (let i = 0; i < Rk; i++) for (const [j, jA] of [[0, Nt], [ks - 1, sutun - 1 - Nt]]) { // belde iki yüzeyin normali ortak: iz kalmaz
    const a = (i * ks + j) * 3, b = ((i + sOf) * sutun + jA) * 3, n = [0, 1, 2].map((q) => kn[a + q] + nor[b + q]), l = Math.hypot(...n) || 1; for (let q = 0; q < 3; q++) kn[a + q] = nor[b + q] = n[q] / l;
  }

  // ---- hücreleri yaz; dış yüzeyi ışın ve yüz haritası için topla ----
  const tP = [], tN = [], topla = (P, N, sn, i, j, t) => { const v = [i * sn + j, i * sn + j + 1, (i + 1) * sn + j, (i + 1) * sn + j + 1]; for (const q of t ? [0, 3, 2, 0, 1, 3] : [0, 2, 3, 0, 3, 1]) { const a = v[q] * 3; tP.push(P[a], P[a + 1], P[a + 2]); tN.push(N[a], N[a + 1], N[a + 2]); } };
  const isaretle = (d, ...Y) => { for (const y of Y) y.s = d ? 1 : 0; camS = d ? 1 : 0; };
  let kapiY = 0;
  for (const [i, j] of hucreler) {
    const v = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1]; let ym = 0, zm = 0, ya = 9; for (const q of v) { ym += pos[q * 3 + 1] / 4; zm += pos[q * 3 + 2] / 4; ya = Math.min(ya, pos[q * 3 + 1]); }
    const s = pos[v[0] * 3] + pos[v[1] * 3] >= 0 ? 1 : -1, sat = satirlar[i], d = !sat.kap && kapida(zm, s) && ym > kapi.y0; if (d) kapiY = kapiY ? Math.min(kapiY, ya) : ya;
    const r = o.altTur?.(ym, zm, s, sat.kap) ?? (ym < PR.ybot(Math.max(ZA.z, Math.min(ZB.z, zm))) + 0.05 ? ['#111214', M.DOKULU] : null);
    isaretle(d, boya, ayr); if (r) { ayr.ayar(r[0], r[1]); hucreYaz(ayr, pos, nor, sutun, i, j, ters); } else hucreYaz(boya, pos, nor, sutun, i, j, ters);
    topla(pos, nor, sutun, i, j, ters);
  }
  isaretle(false, boya, ayr);
  const CAM = { cam_on: [0.06, 0.075, 0.085, 0.22], cam_yan: [0.045, 0.055, 0.06, 0.30], cam_koyu: [0.03, 0.035, 0.04, 0.46], frit: [0.012, 0.012, 0.014, 0.94] }, turH = [], TV = o.icRenk ?? {};
  const camHucre = (i, j, rgba) => {
    const v = [i * ks + j, i * ks + j + 1, (i + 1) * ks + j, (i + 1) * ks + j + 1], P = v.map((q) => [kp[q * 3], kp[q * 3 + 1], kp[q * 3 + 2]]), N = v.map((q) => [kn[q * 3], kn[q * 3 + 1], kn[q * 3 + 2]]), tri = kters ? [[0, 3, 2], [0, 1, 3]] : [[0, 2, 3], [0, 3, 1]];
    if (sade) { ayr.ayar(rgba[3] > 0.5 ? '#0c0f12' : '#1a232b', M.LENS); for (const t of tri) ayr.ucgen(P[t[0]], P[t[1]], P[t[2]], N[t[0]], N[t[1]], N[t[2]]); return; }
    for (const t of tri) for (const q of t) camEkle(P[q], N[q], rgba);
  };
  const ustIlk = BS[0] + BS[1] + BS[2] + BS[3];
  for (const [i, j] of kh) {
    const b = bantOf(j), zm = (kz[i].z + kz[i + 1].z) / 2, s = j < yh ? 1 : -1, A = sinirlar[i], B = sinirlar[i + 1]; if (A[b + 1] - A[b] < 1e-5 && B[b + 1] - B[b] < 1e-5) continue;
    const d = kapida(zm, s) && b <= 2, yt = kz[i + 1].kap ? 'boya' : o.yanTur(zm, s), jj = j < yh ? j : ks - 2 - j;
    let tur = 'boya'; if (b === 0) tur = yt === 'boya' ? 'boya' : 'bel'; else if (b === 1) tur = yt; else if (b === 2) tur = yt === 'boya' ? 'boya' : 'cerceve'; else if (b === 4 && zm > Z_UST) tur = 'cam_on';
    isaretle(d, boya, ayr, ic);
    if (tur === 'cam_on') camHucre(i, j, L === 2 && (jj === ustIlk || kz[i].z > Z_ON - 0.02 || kz[i + 1].z < Z_UST + 0.006) ? CAM.frit : CAM.cam_on);
    else if (tur === 'cam_yan' || tur === 'cam_koyu') camHucre(i, j, CAM[tur]);
    else if (tur === 'boya') hucreYaz(boya, kp, kn, ks, i, j, kters);
    else { ayr.ayar(tur === 'koyu' ? '#0b0c0e' : '#101113', tur === 'koyu' ? M.PARLAK_SIYAH : M.SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.001); }
    topla(kp, kn, ks, i, j, kters); turH[i * ks + j] = tur;
    if (!tur.startsWith('cam') && !sade && zm > (o.icSon ?? -9)) { if (b === 0) ic.ayar('#17181a', M.DOKULU); else ic.ayar(b === 4 ? TV.tavan ?? '#b9b6ae' : TV.direk ?? '#8d8c88', TV.malz ?? M.KUMAS); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.012, true); }
  }
  isaretle(false, boya, ayr, ic);
  if (!sade) {
    const kapH = (i, j) => kapida((kz[i].z + kz[Math.min(Rk - 1, i + 1)].z) / 2, j < yh ? 1 : -1), icH = (i) => kz[i].z > (o.icSon ?? -9) - 0.01, camH = (i, j) => !!turH[i * ks + j]?.startsWith('cam');
    camDudagi(ic, kp, kn, ks, Rk, (i, j) => camH(i, j) && !kapH(i, j), { belMi: (i, j) => icH(i + 1) && !kapH(i, j) });
    if (kapi) { ic.s = 1; camDudagi(ic, kp, kn, ks, Rk, (i, j) => camH(i, j) && kapH(i, j), { belMi: (i, j) => kapH(i, j) }); ic.s = 0; }
  }

  // ============================ 3) ARKA DUVAR ============================
  const duvarYol = []; { // son halkanın sol yarısı: [y, x], y artan
    for (let j = yari; j >= Nt; j--) { const q = ((satir - 1) * sutun + j) * 3; duvarYol.push([pos[q + 1], pos[q]]); }
    for (let j = 1; j <= yh; j++) { const q = ((Rk - 1) * ks + j) * 3; duvarYol.push([kp[q + 1], kp[q]]); }
    for (let q = 1; q < duvarYol.length; q++) duvarYol[q][0] = Math.max(duvarYol[q][0], duvarYol[q - 1][0] + 1e-5);
  }
  const duvarXs = (y) => { let q = 0; while (q < duvarYol.length - 2 && duvarYol[q + 1][0] < y) q++; const [a, b] = duvarYol[q], [c, d] = duvarYol[q + 1], t = Math.min(1, Math.max(0, (y - a) / (c - a))); return b + (d - b) * t; };
  const delikler = ZA.delik ?? [], duvarCiz = (z, n, yaz, ilk = 0) => {
    const Y = [...new Set([...duvarYol.map((q) => q[0]), ...delikler.flatMap((d) => [d.y0, d.y1]), ilk])].filter((y) => y >= ilk).sort((a, b) => a - b), X = [...new Set([-9, ...delikler.flatMap((d) => [d.x0, d.x1]), 0, 9])].sort((a, b) => a - b);
    for (let i = 0; i < Y.length - 1; i++) { if (Y[i + 1] - Y[i] < 2e-5) continue; const xa = duvarXs(Y[i]), xb = duvarXs(Y[i + 1]), k = (x, w) => Math.max(-w, Math.min(w, x)); for (let j = 0; j < X.length - 1; j++) { const a = k(X[j], xa), b = k(X[j + 1], xa), c = k(X[j + 1], xb), d = k(X[j], xb); if (b - a < 1e-5 && c - d < 1e-5) continue; const xm = (a + b + c + d) / 4, ym = (Y[i] + Y[i + 1]) / 2; yaz([a, Y[i], z], [b, Y[i], z], [c, Y[i + 1], z], [d, Y[i + 1], z], delikler.find((q) => xm > q.x0 && xm < q.x1 && ym > q.y0 && ym < q.y1)); } }
  };
  duvarCiz(Zduvar, -1, (a, b, c, d, delik) => {
    const n = [0, 0, -1]; if (delik) { if (sade) { ayr.ayar('#11161a', M.LENS); dy(ayr, a, b, c, d, n); } else for (const q of [a, c, b, a, d, c]) camEkle(q, n, CAM[delik.cam ?? 'cam_koyu']); return; }
    if (o.altTur?.((a[1] + c[1]) / 2, Zduvar, 1, 'arka')) { ayr.ayar('#111214', M.DOKULU); dy(ayr, a, b, c, d, n); } else dy(boya, a, b, c, d, n);
    for (const q of [a, c, b, a, d, c]) { tP.push(...q); tN.push(...n); }
  });
  for (const d of delikler) { // cam fitili: yuvarlak köşeli
    const yol = [], r = 0.05, n = az ? 2 : 6, kose = [[d.x1 - r, d.y1 - r, 0], [d.x0 + r, d.y1 - r, 1], [d.x0 + r, d.y0 + r, 2], [d.x1 - r, d.y0 + r, 3]]; for (const [cx, cy, q] of kose) for (let i = 0; i <= n; i++) { const f = (q + i / n) * Math.PI / 2; yol.push([cx + Math.cos(f) * r, cy + Math.sin(f) * r, Zduvar]); } yol.push(yol[0]);
    ayr.ayar('#0c0d0e', M.SIYAH); ayr.serit(yol, yol.map(() => [0, 0, -1]), 0.040, 0.0015, az ? 0 : 0.006);
  }
  const icDuvar = (z, renkFn, ilk) => { // kabinin arka iç yüzü (+Z'ye bakar) ve cam boşluklarının iç kenarı
    duvarCiz(z, 1, (a, b, c, d, delik) => { if (delik) return; const e = (p) => [Math.max(-duvarXs(p[1]) - 0.001, Math.min(duvarXs(p[1]) + 0.001, p[0])), p[1], z]; ic.ayar(...renkFn((a[1] + c[1]) / 2)); dy(ic, e(a), e(b), e(c), e(d), [0, 0, 1]); }, ilk);
    ic.ayar('#121314', M.KAUCUK ?? M.DOKULU, K.YOK, MALZ.DUZ);
    for (const d of delikler) for (const [a, b, n] of [[[d.x0, d.y0], [d.x1, d.y0], [0, 1, 0]], [[d.x0, d.y1], [d.x1, d.y1], [0, -1, 0]], [[d.x0, d.y0], [d.x0, d.y1], [1, 0, 0]], [[d.x1, d.y0], [d.x1, d.y1], [-1, 0, 0]]]) dy(ic, [...a, Zduvar], [...b, Zduvar], [...b, z + 0.004], [...a, z + 0.004], n);
  };

  // ============================ yüzey araçları ============================
  const sira3 = tP.length / 3, idx = Array.from({ length: sira3 }, (_, i) => i);
  const onYuz = yuzHaritasi(tP, tN, idx, true, ZB.z - 0.40, ZB.z), arkaYuz = yuzHaritasi(tP, tN, idx, false, Zduvar + 0.30, Zduvar);
  const isinKur = (filtre) => {
    const T = []; for (let t = 0; t < tP.length; t += 9) if (filtre(tP[t + 2], tP[t + 5], tP[t + 8])) T.push(t);
    return (oo, dr) => {
      let eT = Infinity, en = null;
      for (const t of T) {
        const ax = tP[t], ay = tP[t + 1], aZ = tP[t + 2], e1x = tP[t + 3] - ax, e1y = tP[t + 4] - ay, e1z = tP[t + 5] - aZ, e2x = tP[t + 6] - ax, e2y = tP[t + 7] - ay, e2z = tP[t + 8] - aZ;
        const px = dr[1] * e2z - dr[2] * e2y, py = dr[2] * e2x - dr[0] * e2z, pz = dr[0] * e2y - dr[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, sx = oo[0] - ax, sy = oo[1] - ay, sz = oo[2] - aZ, u = (sx * px + sy * py + sz * pz) * inv; if (u < -1e-6 || u > 1 + 1e-6) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dr[0] * qx + dr[1] * qy + dr[2] * qz) * inv; if (v < -1e-6 || u + v > 1 + 1e-6) continue;
        const w = (e2x * qx + e2y * qy + e2z * qz) * inv; if (w > 1e-5 && w < eT) { eT = w; en = [t, u, v]; }
      }
      if (!en) return null; const [t, u, v] = en, w0 = 1 - u - v, n = [0, 1, 2].map((k) => w0 * tN[t + k] + u * tN[t + 3 + k] + v * tN[t + 6 + k]), l = Math.hypot(...n) || 1;
      return { p: [oo[0] + dr[0] * eT, oo[1] + dr[1] * eT, oo[2] + dr[2] * eT], n: n.map((q) => q / l) };
    };
  };
  const onIsin = isinKur((a, b, c) => Math.max(a, b, c) > ZB.z - 0.75), arkaIsin = isinKur((a, b, c) => Math.min(a, b, c) < ZA.z + 0.75);
  // on: true ön yüz; merkez (cx, y, cz), φ = 0 dışa (ileri/geri), π/2 yana; s: +1 sol
  const nokta = (on, cx, cz, f, y, s, of = 0) => { const r = (on ? onIsin : arkaIsin)([s * cx, y, cz], [s * Math.sin(f), 0, (on ? 1 : -1) * Math.cos(f)]); return r && { p: r.p.map((q, k) => q + r.n[k] * of), n: r.n }; };
  const yama = (on, cx, cz, s, f0, f1, alt, ust, v0, v1, nu, nv, of, rk, m, kanal = K.YOK, camR = null) => {
    const P = []; for (let iv = 0; iv <= nv; iv++) { const sr = []; for (let iu = 0; iu <= nu; iu++) { const f = f0 + (f1 - f0) * iu / nu, v = v0 + (v1 - v0) * iv / nv; sr.push(nokta(on, cx, cz, f, alt(f) + (ust(f) - alt(f)) * v, s, of)); } P.push(sr); }
    if (!camR) ayr.ayar(rk, m, kanal); else if (sade) return;
    const yon = (a, b, c) => { const u = b.p.map((q, k) => q - a.p[k]), v = c.p.map((q, k) => q - a.p[k]); return (u[1] * v[2] - u[2] * v[1]) * a.n[0] + (u[2] * v[0] - u[0] * v[2]) * a.n[1] + (u[0] * v[1] - u[1] * v[0]) * a.n[2] > 0; };
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) { const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu]; if (!a || !b || !c || !d) continue; const q = yon(a, b, c) ? [a, b, c, a, c, d] : [a, c, b, a, d, c]; if (camR) { for (const k of q) camEkle(k.p, k.n, camR); continue; } ayr.ucgen(q[0].p, q[1].p, q[2].p, q[0].n, q[1].n, q[2].n); ayr.ucgen(q[3].p, q[4].p, q[5].p, q[3].n, q[4].n, q[5].n); }
  };
  const isinSerit = (Y, on, cx, cz, s, yol, gen, of, kal = 0) => { const P = [], N = []; for (const [f, y] of yol) { const r = nokta(on, cx, cz, f, y, s); if (r) { P.push(r.p); N.push(r.n); } } Y.serit(P, N, gen, az ? of + 0.011 : of, kal); };
  const yanYuzey = (z, y, s = 1) => { const e = 0.01, x0 = kabukX(z, y), t1 = [kabukX(z + e, y) - x0, 0, e], t2 = [kabukX(z, y + e) - x0, e, 0]; let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]]; if (n[0] < 0) n = n.map((q) => -q); const l = Math.hypot(...n); return { p: [s * x0, y, z], n: [s * n[0] / l, n[1] / l, n[2] / l] }; };
  const ustYuzey = (z, x) => { const e = 0.01, y0 = ustNokta(z, Math.abs(x)), n = [-(ustNokta(z, Math.abs(x) + e) - y0) / e * (Math.sign(x) || 1), 1, -(ustNokta(z + e, Math.abs(x)) - y0) / e], l = Math.hypot(...n); return { p: [x, y0, z], n: n.map((q) => q / l) }; };
  const yolYan = (Y, yol, gen, of, kal = 0, yanlar = [1, -1], sik = 1) => { for (const s of yanlar) { const P = [], N = []; for (let q = 0; q < yol.length - 1; q++) { const [za, ya] = yol[q], [zb, yb] = yol[q + 1], n = Math.max(1, Math.round(Math.hypot(zb - za, yb - ya) / 0.05 * [0.4, 0.6, 1][L] * sik)); for (let u = q ? 1 : 0; u <= n; u++) { const r = yanYuzey(za + (zb - za) * u / n, ya + (yb - ya) * u / n, s); P.push(r.p); N.push(r.n); } } Y.serit(P, N, gen, of, kal); } };
  const yuzIzgara = (Y, yuz, sinir, y0, y1, nu, nv, of) => { const P = []; for (let iv = 0; iv <= nv; iv++) { const y = y0 + (y1 - y0) * iv / nv, [a, b] = sinir(y), sr = []; for (let iu = 0; iu <= nu; iu++) { const r = yuz.nokta(a + (b - a) * iu / nu, y); sr.push({ p: r.p.map((q, k) => q + r.n[k] * of), n: r.n }); } P.push(sr); } const on = yuz === onYuz; for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) { const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu]; for (const [e, f, g] of on ? [[a, b, c], [a, c, d]] : [[a, c, b], [a, d, c]]) Y.ucgen(e.p, f.p, g.p, e.n, f.n, g.n); } };
  const yuzSerit = (Y, yuz, nok, gen, of, kal = 0) => { const P = [], N = []; for (const [x, y] of nok) { const r = yuz.nokta(x, y); P.push(r.p); N.push(r.n); } Y.serit(P, N, gen, az ? of + 0.011 : of, kal); };
  const hat = (x0, y0, x1, y1, n = [2, 5, 16][L]) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
  // Kuşak: gövdenin y0 yüksekliğindeki dış çizgisini izleyen kabartma (tampon, koruma); profil: [[y, dışa], ...]; kesik: [φ0, φ1] boşluk
  const kusak = (Y, on, { cz, F, y0, profil, n = [8, 16, 44][L], sol = 0.10 }) => {
    const H = []; for (let i = 0; i <= n; i++) { const f = -F + 2 * F * i / n, r = nokta(on, 0, cz, Math.abs(f), y0, f >= 0 ? 1 : -1); if (r) { const l = Math.hypot(r.n[0], r.n[2]) || 1; H.push({ p: r.p, nx: r.n[0] / l, nz: r.n[2] / l, u: Math.min(1, (F - Math.abs(f)) / sol) }); } }
    yuzeyOr(Y, profil.length, H.length, (r, i) => { const [y, d] = profil[r], h = H[i], k = 0.25 + 0.75 * Math.sqrt(h.u); return [h.p[0] + h.nx * d * k, y, h.p[2] + h.nz * d * k]; }, { bak: [0, y0, on ? 9 : -9] });
  };

  // jant kemeri astarı ve havuz duvarı
  for (const km of o.kemer) for (const s of [1, -1]) {
    const n = [8, 12, 26][L]; ayr.ayar('#0e0f10', M.DOKULU); let on = null;
    for (let i = 0; i <= n; i++) { const a = -1.40 + i / n * 2.80, ri = km.r - (az ? 0.020 : 0.004), z = km.zw + Math.sin(a) * ri, y = R + Math.cos(a) * ri, yb = PR.ybot(z), b = y < yb - 0.02 ? null : { z, y, x: Math.max(km.xi + 0.02, yanNokta(z, Math.max(y, yb + 0.005)) + 0.006), n: [0, -Math.cos(a), -Math.sin(a)] }; if (on && b) { dy(ayr, [s * km.xi, on.y, on.z], [s * on.x, on.y, on.z], [s * b.x, b.y, b.z], [s * km.xi, b.y, b.z], on.n); } if (b) { const O = [s * km.xi, 0.22, km.zw]; if (on) dy(ayr, O, [s * km.xi, on.y, on.z], [s * km.xi, b.y, b.z], O, [s, 0, 0]); } on = b; }
  }
  // sürgülü kapının kasası (boşluğun kenarı) ve kapı kalınlığı
  let kapiUst = 0;
  if (kapi) {
    const y1 = Math.min(o.pencereUst + 0.012, 9), q0 = kapiY + 0.001, yol = [[kapi.z0, q0], [kapi.z0, PR.yb(kapi.z0)], [kapi.z0, y1], [kapi.z1, y1], [kapi.z1, PR.yb(kapi.z1)], [kapi.z1, q0], [kapi.z0, q0]], nm = [[0, 0, -1], [0, 0, -1], [0, -1, 0], [0, 0, 1], [0, 0, 1], [0, 1, 0]]; kapiUst = y1;
    for (let q = 0; q < yol.length - 1; q++) { const [za, ya] = yol[q], [zb, yb] = yol[q + 1], A = -kabukX(za, ya), B = -kabukX(zb, yb), nn = nm[q], par = q === 2 || q === 5 ? 6 : 1, ust = q >= 1 && q <= 3, dk = ust ? 0.010 : 0.075, dg = ust ? 0.008 : 0.05; for (let u = 0; u < par; u++) { const l = (a, b, t) => a + (b - a) * t, t0 = u / par, t1 = (u + 1) / par, p = [l(A, B, t0), l(ya, yb, t0), l(za, zb, t0)], r = [l(A, B, t1), l(ya, yb, t1), l(za, zb, t1)]; ayr.ayar('#1a1b1e', M.KAUCUK ?? M.DOKULU); dy(ayr, p, r, [r[0] + dk, r[1], r[2]], [p[0] + dk, p[1], p[2]], nn); boya.s = 1; dy(boya, p, r, [r[0] + dg, r[1], r[2]], [p[0] + dg, p[1], p[2]], nn.map((e) => -e)); boya.s = 0; } }
  }
  // ön cam tabanı ızgarası, silecekler
  {
    const xi = PR.w(Z_ON) - PR.ins(Z_ON) - 0.10, n = [6, 10, 24][L], P = [], N = []; for (let q = 0; q <= n; q++) { const r = ustYuzey(Z_ON + 0.045, -xi + 2 * xi * q / n); P.push(r.p); N.push(r.n); }
    ayr.ayar('#0d0e10', M.DOKULU); ayr.serit(P, N, 0.095, 0.0025);
    if (L > 0) { const yCam = (z, x) => { const c = kabinKes(z); return c.f(ikiye((t) => c.f(t)[0], Math.abs(x), false))[1]; }; for (const [x0, x1] of o.silecek ?? [[0.60, 0.02], [-0.04, -0.62]]) { const a = ustYuzey(Z_ON + 0.03, x0), z1 = Z_ON - 0.045, b = [x1, yCam(z1, x1) + 0.012, z1 + 0.012], m = [(x0 + x1 * 1.2) / 2.2, yCam(z1, (x0 + x1 * 1.2) / 2.2) + 0.022, z1 + 0.018]; ayr.ayar('#131416', M.SIYAH); ayr.yKutu(x0, a.p[1] + 0.012, a.p[2] - 0.004, 0.030, 0.026, 0.034, 0.008, 1); ayr.boru([x0, a.p[1] + 0.022, a.p[2] - 0.010], m, 0.0065, 5, 0.0048); ayr.boru([x0 * 0.86 + x1 * 0.14, yCam(z1, x0 * 0.86 + x1 * 0.14) + 0.010, z1 + 0.012], b, 0.0055, 5); } }
  }

  // ============================ aracın kendi ayrıntıları ============================
  const yanAynalar = [], farNoktalari = [], stopNoktalari = [], plakaYerleri = [];
  const g = {
    L, az, sade, mobil, sec, boya, ayr, ic, camEkle, M, K, MALZ, dy, yuzeyOr, PR, o, kesit, kabinKes, yanNokta, ustNokta, camX, kabukX, nokta, yama, isinSerit, yanYuzey, ustYuzey, yolYan, onYuz, arkaYuz, yuzIzgara, yuzSerit, hat, kusak, icDuvar, duvarXs, duvarCiz, Zduvar, kapi, kapiY, kapiUst, uKapi,
    // ayak boşluğuna taşan jant havuzunun iç örtüsü: üst yay ve iç yan (tabana kadar), zA..zB arası
    havuz(km, { zA = -9, zB = 9, renk = '#1c1d1f', malz = M.HALI, yT = o.yTaban - 0.03, r = km.r + 0.018, x = km.xi - 0.016 } = {}) {
      const n = az ? 18 : 26; for (const s of [1, -1]) for (let q = 0; q < n; q++) {
        const f = (u) => { const a = -1.45 + 2.9 * u / n; return [km.zw + Math.sin(a) * r, R + Math.cos(a) * r, Math.cos(a), Math.sin(a)]; }; let [za, ya, ca, sa] = f(q), [zb, yb, cb, sb] = f(q + 1); if (zb < zA || za > zB || Math.max(ya, yb) < yT) continue; void sb; void cb;
        const dis = (z, y) => s * (kabukX(Math.max(ZA.z, z), Math.max(y, PR.ybot(z) + 0.02)) - (az ? -0.004 : 0.006)); ic.ayar(renk, malz); dy(ic, [s * x, ya, za], [dis(za, ya), ya, za], [dis(zb, yb), yb, zb], [s * x, yb, zb], [0, ca, sa]); dy(ic, [s * x, ya, za], [s * x, yb, zb], [s * x, yT, zb], [s * x, yT, za], [-s, 0, 0]);
      }
      if (zB < 9) for (const s of [1, -1]) { // ön perdenin havuz üstündeki parçası
        const zy = km.zw + Math.sqrt(Math.max(0, r * r - (yT + 0.028 - R) ** 2)); if (zy < Z_ON + 0.01) { ic.ayar(renk, malz); for (let q = 0; q < 3; q++) { const za = zy - 0.012 + (Z_ON + 0.024 - zy) * q / 3, zb = zy - 0.012 + (Z_ON + 0.024 - zy) * (q + 1) / 3, X = (z) => s * (yanNokta(z, Math.max(yT, PR.ybot(z) + 0.02)) - 0.006); dy(ic, [s * (x - 0.03), yT + 0.028, za], [X(za), yT + 0.028, za], [X(zb), yT + 0.028, zb], [s * (x - 0.03), yT + 0.028, zb], [0, 1, 0]); } } // yayın bittiği yerle ön perde arasında taban
        const z = Z_ON + 0.010, y0 = R + Math.sqrt(Math.max(0, r * r - (z - km.zw) ** 2)) - 0.03, X = (y) => s * (yanNokta(z, y) - 0.006), m = 5; ic.ayar(renk, malz); for (let q = 0; q < m; q++) { const a = y0 + (1.2 - y0) * q / m, b = y0 + (1.2 - y0) * (q + 1) / m; if (Math.min(b, PR.yb(z)) > a) dy(ic, [s * (x - 0.02), a, z], [X(a), a, z], [X(Math.min(b, PR.yb(z))), Math.min(b, PR.yb(z)), z], [s * (x - 0.02), Math.min(b, PR.yb(z)), z], [0, 0, -1]); }
        for (let q = 0; q < 4; q++) { // kapı döşemesiyle ön perde arasındaki yan
          const za = Z_ON - 0.17 + 0.182 * q / 4, zb = Z_ON - 0.17 + 0.182 * (q + 1) / 4, zm = (za + zb) / 2, y0a = R + Math.sqrt(Math.max(0, r * r - (zm - km.zw) ** 2)) - 0.05; for (let e = 0; e < 4; e++) { const a = y0a + (PR.yb(zm) - 0.012 - y0a) * e / 4, b = y0a + (PR.yb(zm) - 0.012 - y0a) * (e + 1) / 4, u = (zz, yy) => [s * (yanNokta(zz, yy) - 0.012), yy, zz]; if (b > a) dy(ic, u(za, a), u(zb, a), u(zb, b), u(za, b), [-s, 0, 0]); }
        }
      }
    },
    farNoktalari, stopNoktalari, plakaYerleri, grup, lamba, R, ON_AKS, ARKA_AKS, zs,
    duvarX: (z, y) => { const zz = Math.max(ZA.z + 0.02, Math.min(Z_ON - 0.01, z)), yb = PR.yb(zz); return y <= yb - 0.004 ? yanNokta(zz, Math.max(y, PR.ybot(zz) + 0.03)) - 0.04 : camX(zz, y) - 0.03; },
    // büyük dikey ticari ayna: iki kollu, siyah plastik
    ayna({ x, y, z, w = 0.165, h = 0.235, kok }) { for (const s of [1, -1]) { yanAynalar.push(yanAynaKur({ boya, ayr, s, c: [s * x, y, z], kok: [s * kok[0], kok[1], kok[2]], goz: o.goz, w, h, az, kabuk: ['#101113', M.PLASTIK], kose: 0.42, derin: 0.085, ayak: [0.085, 0.040], sinyal: false })); } },
    // far: köşeyi dönen cam; reflektör çanakları, gündüz ışığı, sinyal
    far({ x0, zYan, y0, y1, cx = 0.30, cz = ZB.z - 0.62, sinyal = 0.72, canak = [0.30, 0.62], rC = 0.052, eg = 0 }) {
      const w = PR.w(zYan), f0 = Math.atan((x0 - cx) / (onYuz.z(x0, (y0 + y1) / 2) - cz)), f1 = Math.atan((w - cx) / (zYan - cz)), F = (u) => f0 + (f1 - f0) * u, alt = (f) => y0 + eg * (f - f0), ust = (f) => y1 - 0.25 * eg * (f - f0), yv = (f, v) => alt(f) + (ust(f) - alt(f)) * v;
      for (const s of [1, -1]) {
        yama(true, cx, cz, s, f0, f1, alt, ust, 0, 1, [12, 12, 36][L], [3, 3, 8][L], az ? 0.018 : 0.0075, '#4c525a', M.REFLEKTOR);
        yama(true, cx, cz, s, F(sinyal), f1, alt, ust, 0, 1, [4, 4, 12][L], [3, 3, 6][L], az ? 0.023 : 0.0095, '#f28a1c', M.LENS, s > 0 ? K.SOL : K.SAG);
        let ilk = null;
        for (const u of canak) { const f = F(u), h = nokta(true, cx, cz, f, yv(f, 0.52), s); if (!h) continue; ilk ??= h; const mt = new THREE.Matrix4().compose(new THREE.Vector3(...h.p).addScaledVector(new THREE.Vector3(...h.n), az ? 0.027 : 0.0145), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...h.n)), new THREE.Vector3(1, 1, 1)); ayr.ayar('#f4f1e4', M.LENS, K.FAR); ayr.geo(new THREE.CircleGeometry(rC * 0.62, az ? 10 : 28), mt); if (L === 2) { ayr.ayar('#c4c9cf', M.REFLEKTOR); const b = new THREE.CylinderGeometry(rC, rC * 0.62, 0.012, 32, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.002); { const n = b.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i) * 0.5, -n.getY(i) * 0.5, 0.86); const t = b.index.array; for (let i = 0; i < t.length; i += 3) { const e = t[i]; t[i] = t[i + 1]; t[i + 1] = e; } } ayr.geo(b, mt); ayr.ayar('#e8ebef', M.KROM); ayr.geo(new THREE.TorusGeometry(rC, 0.0032, 6, 36).translate(0, 0, 0.006), mt); } }
        if (L > 0) { ayr.ayar('#f6f3ea', M.LED, K.GUNDUZ); isinSerit(ayr, true, cx, cz, s, hat(F(0.05), 0.09, F(sinyal - 0.04), 0.09).map(([f, v]) => [f, yv(f, v)]), 0.008, 0.0130, 0.001); }
        if (L === 2) { ayr.ayar('#0e0f11', M.PARLAK_SIYAH); const c = [...hat(f0, 0, f1, 0, 14), ...hat(f1, 0, f1, 1, 6), ...hat(f1, 1, f0, 1, 14), ...hat(f0, 1, f0, 0, 6)].map(([f, v]) => [f, yv(f, v)]); isinSerit(ayr, true, cx, cz, s, c, 0.012, 0.004, 0.0215); yama(true, cx, cz, s, f0, f1, alt, ust, 0, 1, 22, 5, 0.0250, null, null, K.YOK, [0.86, 0.9, 0.95, 0.12]); }
        if (ilk) farNoktalari.push({ x: ilk.p[0], y: ilk.p[1], z: ilk.p[2] + 0.02 });
      }
    },
    // dikey arka lamba kulesi: üstten alta stop, sinyal, geri vites, reflektör
    stop({ x0, zYan, y0, y1, cx = 0.45, cz = ZA.z + 0.55, bolum = [[0.44, 1, 'stop'], [0.22, 0.42, 'sinyal'], [0, 0.20, 'geri']] }) {
      const w = PR.w(zYan), f0 = Math.atan((x0 - cx) / (cz - Zduvar)), f1 = Math.atan((w - cx) / (cz - zYan)), alt = () => y0, ust = () => y1;
      for (const s of [1, -1]) {
        yama(false, cx, cz, s, f0, f1, alt, ust, 0, 1, [3, 5, 14][L], [2, 4, 12][L], 0.003, '#1a0608', M.PARLAK_SIYAH);
        for (const [v0, v1, t] of bolum) { const [rk, kn] = t === 'stop' ? ['#c50d12', K.STOP] : t === 'sinyal' ? ['#ef8a1a', s > 0 ? K.SOL : K.SAG] : ['#efeee8', K.GERI]; yama(false, cx, cz, s, f0 + 0.03, f1 - 0.03, alt, ust, v0 + 0.012, v1 - 0.004, [2, 4, 12][L], [1, 2, 5][L], 0.0052, rk, M.LENS, kn); if (L === 2) for (let q = 1; q < 6; q++) { ayr.ayar(t === 'stop' ? '#8d0a0e' : t === 'sinyal' ? '#b86512' : '#c4c4c0', M.LENS, kn); const v = v0 + (v1 - v0) * q / 6; isinSerit(ayr, false, cx, cz, s, hat(f0 + 0.05, 0, f1 - 0.05, 0, 8).map(([f]) => [f, y0 + (y1 - y0) * v]), 0.0035, 0.0062, 0.001); } }
        if (L === 2) yama(false, cx, cz, s, f0, f1, alt, ust, 0, 1, 12, 8, 0.013, null, null, K.YOK, [0.75, 0.68, 0.68, 0.13]);
        const h = nokta(false, cx, cz, (f0 + f1) / 2 - 0.08, y0 + (y1 - y0) * 0.72, s); stopNoktalari.push(h ? { x: h.p[0], y: h.p[1], z: h.p[2] - 0.02 } : { x: s * 0.82, y: y1, z: Zduvar - 0.02 });
      }
    },
    plaka(x, y, z, arka, yuva = true) { plakaYerleri.push({ x, y, z, arka }); const d = arka ? -1 : 1; if (yuva) { ayr.ayar('#0b0c0d', M.SIYAH); ayr.yKutu(x, y, z - d * 0.012, 0.535, 0.128, 0.022, 0.006, az ? 1 : 2); } if (arka) { ayr.ayar('#fff6e0', M.LED, K.PLAKA); ayr.kutu(x - 0.09, x + 0.09, y + 0.066, y + 0.072, z - 0.014, z + 0.004); } if (sade) { ayr.ayar('#eeece4', M.PLASTIK); ayr.kutu(x - 0.25, x + 0.25, y - 0.055, y + 0.055, Math.min(z, z + d * 0.004), Math.max(z, z + d * 0.004)); } },
    // kapı kolu: oyuk, çekme kolu, kilit
    kol(z, y, yanlar = [1, -1], boyali = false) { for (const s of yanlar) { ayr.ayar('#08090a', M.SIYAH); const A = [], N = []; for (let q = 0; q <= 5; q++) { const r = yanYuzey(z + 0.08 - 0.16 * q / 5, y, s); A.push(r.p); N.push(r.n); } ayr.serit(A, N, 0.048, 0.0014); const Y = boyali ? boya : ayr; if (!boyali) ayr.ayar('#1c1d20', M.PLASTIK); Y.serit(A.slice(0, 5).map((p, q) => [p[0], p[1] + 0.003, p[2] - 0.004 * q]), N.slice(0, 5), 0.026, 0.004, az ? 0 : 0.016); if (L === 2) { const r = yanYuzey(z - 0.105, y, s); ayr.ayar('#3a3c40', M.ALU_MAT); ayr.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.006, 16).rotateZ(Math.PI / 2).translate(r.p[0] + s * 0.003, r.p[1], r.p[2])); } } },
  };
  o.dis(g);

  // plakalar
  const plakaGeo = sade ? null : (() => { const P = [], N = [], U = []; for (const { x, y, z, arka } of plakaYerleri) { const e = arka ? -1 : 1, a = [x - e * 0.25, y - 0.055, z], b = [x + e * 0.25, y - 0.055, z], c = [x + e * 0.25, y + 0.055, z], d = [x - e * 0.25, y + 0.055, z]; P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) N.push(0, 0, e); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeBoundingSphere(); return q; })();

  // ============================ İÇ MEKÂN ============================
  const korunan = new Set();
  const icm = icMekanKur({
    sec, sade, mobil, az, grup, korunan, ic, ayr, ayrM, lamba, uSabit, ad: o.ad, tur: o.tur ?? o.ad, yanAynalar,
    cfg: {
      goz: o.goz, yTaban: o.yTaban, zCamAlt: Z_ON, camTabanY: (x) => { const zc = Z_ON + 0.012, k = kesit(zc); return ustNokta(zc, Math.min(Math.abs(x), k.xb - 0.004)); },
      duvarX: g.duvarX, yBel: (z) => PR.yb(Math.max(ZA.z, Math.min(Z_ON, z))), yTavan: PR.ycl(Z_UST - 0.16) - 0.035, zOnCamUst: Z_UST, onCamY: (z) => PR.ycl(Math.max(Z_UST, Math.min(Z_ON, z))) - 0.012, ...o.icCfg(g),
    },
    arka: (_, kok) => o.icArka(g, kok),
  });

  // ============================ TEKERLEKLER ============================
  const yerler = [[o.izOn, ON_AKS], [-o.izOn, ON_AKS], [o.izArka, ARKA_AKS], [-o.izArka, ARKA_AKS]], onlar = [], tekerler = [], ty = tekerYigini(L, { R, ...o.teker }); let tekerM = null, tekerOfsetAyarla;
  if (sade) yerler.forEach(([x, z], i) => { const m = new THREE.Matrix4().makeTranslation(x, R, z); if (i % 2) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); ayr.ekle(ty, m); });
  else {
    const uTek = { value: [1, -1, 1, -1].map((s) => new THREE.Vector4(0, 0, 1, s)) }; tekerM = tekerMalzemesi(uTek);
    const im = new THREE.InstancedMesh(ty.geometri({ sabit: true }), tekerM, 4), _m = new THREE.Matrix4(); im.name = o.ad + '_tekerler'; yerler.forEach(([x, z], i) => im.setMatrixAt(i, _m.makeTranslation(x, R, z)));
    im.computeBoundingBox(); im.computeBoundingSphere(); im.frustumCulled = false; im.castShadow = !mobil; im.receiveShadow = true; grup.add(im);
    const vG = new THREE.BufferGeometry(), vekil = () => { const m = new THREE.Mesh(vG, tekerM); m.visible = false; m.userData.yaricap = R; return m; }; // dönme vekilleri: oyun döngüsü döndürür
    for (const [x, z] of yerler.slice(0, 2)) { const mil = new THREE.Group(); mil.position.set(x, R, z); grup.add(mil); const v = vekil(); mil.add(v); onlar.push(mil); tekerler.push(v); }
    { const v = vekil(); v.position.set(0, R, ARKA_AKS); grup.add(v); tekerler.push(v); }
    im.onBeforeRender = () => { const u = uTek.value, [a, b] = onlar, [sa, sb, sr] = tekerler; u[0].x = a.rotation.y; u[0].y = sa.rotation.x; u[1].x = b.rotation.y; u[1].y = -sb.rotation.x; u[2].y = sr.rotation.x; u[3].y = -sr.rotation.x; };
    tekerOfsetAyarla = (d) => { yerler.forEach(([x, z], i) => im.setMatrixAt(i, _m.makeTranslation(x, R + (d[i] || 0), z))); im.instanceMatrix.needsUpdate = true; };
  }

  // ============================ ÇİZİMLER ============================
  const sbt = { sabit: !!kapi }, boyaMesh = new THREE.Mesh(boya.geometri(sbt), boyaM), ayrMesh = new THREE.Mesh(ayr.geometri(sbt), ayrM);
  boyaMesh.name = o.ad + '_boya'; ayrMesh.name = o.ad + '_ayrinti'; boyaMesh.castShadow = true; boyaMesh.receiveShadow = ayrMesh.receiveShadow = true; ayrMesh.castShadow = !mobil; grup.add(boyaMesh, ayrMesh);
  const icMesh = icm.bitir([boya.P, ayr.P]), ortamListe = [[boyaM, 1], [ayrM, 1]]; let plakaMesh = null;
  if (icMesh) { ortamListe.push([icm.malzeme, 1]); if (kapi) { icMesh.geometry.setAttribute('sabit', new THREE.Float32BufferAttribute(ic.S, 1)); kapiEki(icm.malzeme, uKapi); } }
  if (!sade) {
    const P = new Float32Array(cam.length * 3), N = new Float32Array(cam.length * 3), Cc = new Float32Array(cam.length * 4), S = new Float32Array(cam.length); cam.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); S[i] = v.s; });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('color', new THREE.BufferAttribute(Cc, 4)); if (kapi) q.setAttribute('sabit', new THREE.BufferAttribute(S, 1)); q.computeBoundingSphere();
    const camMesh = new THREE.Mesh(q, camM); camMesh.name = o.ad + '_cam'; camMesh.renderOrder = 2;
    plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi)); plakaMesh.name = o.ad + '_plaka'; grup.add(camMesh, plakaMesh); ortamListe.push([camM, 2.0], [tekerM, 1]);
  }
  ortamBagla(boyaMesh, ortamListe); lamba.guncelle({});
  return {
    grup, tekerler, onlar, tekerNoktalari: sade ? undefined : yerler, tekerYaricap: R, tekerOfsetAyarla, R,
    direksiyon: icm.direksiyon, ibreler: icm.ibreler, kabinGoz: icm.kabinGoz, icGorunum: icm.icGorunum, kollariGuncelle: icm.kollariGuncelle, aynalar: icm.aynalar, farNoktalari, stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? {}), tekerYaricap: R, aks: ON_AKS - ARKA_AKS },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) { if (plakaMesh) plakaMesh.material = plakaMalz(String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi); },
    lambalar(durum) { lamba.guncelle(durum); }, farlar(gece) { lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece }); },
    ...(o.ek?.(g) ?? {}),
  };
}
