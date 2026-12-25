// Çalışan yayalar: dükkân önünü süpüren (kışın kar küreyen), koli taşıyan, tezgâh düzelten, askılı tepsiyle çay götüren.
// Yer elle yazılmaz: her ilçenin dükkân kapıları (is.js dukkanlar) ile önlerindeki kaldırım (yaya-npc.js hatları) ölçülür; bir dükkânın işi hep aynıdır.
// Dükkân işi azsa (küçük ilçe, mahalle) evinin önünü süpüren, karda küreyen de olur: yolun kenarındaki cephe ya da bahçe duvarının önü.
// İşçi yaya-npc.js'in yayasıdır (dogur / al / birak). Yolda durmaz, yola inmez; gece ve sağanakta iş yoktur, başlamış olan toparlanır.
// İşçi, tezgâh ve koli oyuncunun gözü önünde belirmez: ya uzakta, duvar arkasında başlar ya da oradan geçen biri işe koyulur.
// Eşyaların hepsi tek çizim (BatchedMesh). Eldeki eşya iki elin o anki yerinden bulunur; hareketler modeller/yaya/yaya-ek-is (araclar/yaya-is-uret.mjs).
//   yayaIsKur(N, { dukkanlar, zemin, dizin, mobil, hava: () => ctx.hava.durum(), geceAl: () => 0..1 }) → { mod, ag, isler, yerler }
// Deneme (tarayıcısız): node araclar/yaya-is-dene.mjs [ilçe ...]
import * as THREE from './lib/three.module.js';
import { canliKaynagiEkle } from './canli-engel.js'; // yaya oyuncu tezgâhın ve koli yığınının içinden geçmesin

const SOL = 9, SAG = 17, SOL_K = 8, SAG_K = 16, KEM = 22; // el ve önkol kemikleri (yaya-uret.mjs KEMIK)
const ERKEK = [0, 1, 2, 3, 4, 5], KOLI = 5, KOLI_YER = [[-0.42, 0], [0, 0], [0.42, 0], [-0.21, 1], [0.21, 1]]; // yığın: altta üç, üstte iki [yana m, kat]

// ---------------- eşya geometrileri: köşe renkli, dizinsiz ----------------
export function esyaGeolari(mobil = false) {
  const yig = () => { const P = [], N = [], C = [], c = new THREE.Color(); return {
    ekle(g, renk) { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal; c.set(renk); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); } return this; },
    bitir() { const g = new THREE.BufferGeometry(); for (const [k, d] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); return g; } }; };
  const kutu = (a, b, c, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(a, b, c).translate(x, y, z), boru = (r1, r2, h, n, y, acik = true) => new THREE.CylinderGeometry(r1, r2, h, n, 1, acik).translate(0, y, 0), n = mobil ? 5 : 7;
  // süpürge ve kürek: başlangıç üst elin avucu, sap −y yönünde; +z yukarı bakan yüz
  const supurge = yig().ekle(boru(0.0125, 0.0125, 1.13, 5, -0.435), '#b08a55').ekle(boru(0.026, 0.045, 0.1, n, -1.02), '#a8322a').ekle(boru(0.045, 0.15, 0.3, n, -1.2, false).scale(1, 1, 0.42), '#c9a24e').bitir();
  let kurek = yig().ekle(boru(0.014, 0.014, 1.02, 5, -0.5), '#a97f4c').ekle(kutu(0.13, 0.028, 0.03, 0, 0.02), '#22262b'); for (const [en, kal, renk, x, z] of [[0.46, 0.012, '#c2352b', 0, 0], [0.014, 0.05, '#a32a22', 0.225, 0.02], [0.014, 0.05, '#a32a22', -0.225, 0.02]]) kurek.ekle(kutu(en, 0.17, kal, x, -0.085, z).rotateX(-0.12).translate(0, -0.96, -0.02), renk).ekle(kutu(en, 0.16, kal, x, -0.08, z).rotateX(0.12).translate(0, -1.128, 0), renk); // ağız iki parça, hafif çukur
  kurek = kurek.bitir();
  // koli: başlangıç ortası; bant ve etiket
  const koli = yig().ekle(kutu(0.39, 0.29, 0.3), '#a9815a').ekle(kutu(0.392, 0.292, 0.05), '#cdb48c').ekle(kutu(0.12, 0.08, 0.302, 0.09, 0.03), '#e9e5da').bitir();
  // askılı çay tepsisi: başlangıç avucun içindeki halka, tepsi aşağıda asılı
  const T = yig(), k = mobil ? 4 : 6; T.ekle(boru(0.17, 0.155, 0.022, mobil ? 8 : 12, -0.3, false), '#c78650');
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; T.ekle(new THREE.CylinderGeometry(0.004, 0.004, 0.33, 3, 1, true).rotateZ(Math.atan2(0.165, 0.285)).translate(0.082, -0.146, 0).rotateY(a), '#9a6a44'); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6, x = Math.cos(a) * 0.09, z = Math.sin(a) * 0.09; T.ekle(boru(0.042, 0.03, 0.008, k, -0.283, false).translate(x, 0, z), '#f0ede6').ekle(boru(0.024, 0.018, 0.062, k, -0.248, false).translate(x, 0, z), '#8a2410'); }
  // tezgâh: önü +z'de (müşteri yanı); üç sandık meyve sebze
  const M = yig().ekle(kutu(1.34, 0.04, 0.52, 0, 0.72), '#8b6b47').ekle(kutu(1.3, 0.09, 0.02, 0, 0.66, 0.24), '#76593a'); for (const x of [-0.61, 0.61]) for (const z of [-0.21, 0.21]) M.ekle(kutu(0.05, 0.7, 0.05, x, 0.35, z), '#6d5236');
  [['#c43a22', '#d2492c'], ['#d98a1f', '#e39a2e'], ['#5c7f34', '#6d9340']].forEach(([a, b], i) => { const x = (i - 1) * 0.44; M.ekle(kutu(0.4, 0.13, 0.44, x, 0.805), '#b58f5e');
    for (let s = 0; s < (mobil ? 4 : 9); s++) { const w = mobil ? 2 : 3, t = 0.4 / w; M.ekle(new THREE.OctahedronGeometry(t * 0.46, 0).scale(1, 0.75, 1).rotateY(s).translate(x - 0.2 + t * ((s % w) + 0.5), 0.878, -0.2 + t * (Math.floor(s / w) + 0.5)), s % 2 ? a : b); } });
  return { supurge, kurek, koli, tepsi: T.bitir(), tezgah: M.bitir() };
}

// ---------------- eldeki eşyanın yeri (yayanın kendi uzayında; +z önü, +x solu) ----------------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), UST = new THREE.Vector3(0, 1, 0);
// kemiğin o karedeki yeri: kemik dokusunun iki satırı arasında w.ka kadar
function kemikYeri(V, w, b, o) {
  const D = V.kemik.image.data, p = V.kisi[w.kisi].p, x = p[b * 3], y = p[b * 3 + 1], z = p[b * 3 + 2], i = (w.k0 * KEM + b) * 12, j = (w.k1 * KEM + b) * 12, t = w.ka, s = (r) => (D[i + r] * x + D[i + r + 1] * y + D[i + r + 2] * z + D[i + r + 3]) * (1 - t) + (D[j + r] * x + D[j + r + 1] * y + D[j + r + 2] * z + D[j + r + 3]) * t;
  return o.set(s(0), s(4), s(8));
}
const avuc = (V, w, el, kol, o) => { kemikYeri(V, w, el, o); kemikYeri(V, w, kol, _d); return o.addScaledVector(_d.subVectors(o, _d).normalize(), 0.075); };
const sapli = (o, ust, yon) => { _d.copy(yon).negate(); _x.crossVectors(_d, UST).normalize(); _z.crossVectors(_x, _d); return o.makeBasis(_x, _d, _z).setPosition(ust); };
export function esyaYeri(V, w, tur, o = new THREE.Matrix4()) {
  const sag = avuc(V, w, SAG, SAG_K, _a);
  if (tur === 'tepsi') return o.makeRotationY(0.4).setPosition(sag.x, sag.y + 0.01, sag.z);
  const sol = avuc(V, w, SOL, SOL_K, _b);
  if (tur === 'koli') return o.makeRotationX(0.04).setPosition((sag.x + sol.x) / 2, (sag.y + sol.y) / 2 - 0.01, (sag.z + sol.z) / 2 + 0.05);
  const iki = w.klip === 'supur' || w.klip === 'kure', boy = tur === 'kurek' ? 1.27 : 1.35;
  if (!iki) { _c.set(0.06, -1, 0.1).normalize(); sapli(o, _d.copy(sag).addScaledVector(_c, tur === 'kurek' ? -0.55 : -0.58).clone(), _c); if (tur === 'kurek') { o.multiply(_m.makeRotationY(1.04)); o.elements[12] -= 0.05; } return o; } // yürürken sağ elde dik
  const [u, s] = tur === 'kurek' ? [sag, sol] : [sol, sag]; _c.subVectors(s, u).normalize(); const en = (0.015 - u.y) / boy; if (_c.y < en) { const yat = Math.hypot(_c.x, _c.z) || 1, y = Math.max(-0.98, en), k = Math.sqrt(1 - y * y) / yat; _c.set(_c.x * k, y, _c.z * k); } // ucu yere girmez
  return sapli(o, u.clone(), _c);
}

const rast = (a, b, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const aciFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function yayaIsKur(N, { dukkanlar = [], zemin, dizin = null, mobil = false, hava = () => null, geceAl = () => 0, derle = null, rasgele = Math.random } = {}) {
  const EN = mobil ? 3 : 7, EV_EN = mobil ? 1 : 2, R = mobil ? 46 : 80, GOZ = mobil ? 34 : 50, ARA = mobil ? 16 : 13, r = rasgele, isler = [], yerler = dukkanlar.map((d) => ({ x: d.x, z: d.z, plan: null, bekle: 0 }));
  const ag = (() => { // en çok örnek: işçi başına bir el eşyası + yerde kalanlar
    const G = esyaGeolari(mobil); let kose = 0; for (const t in G) kose += G[t].attributes.position.count; const mal = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mal.userData.outlineParameters = { visible: false };
    const m = new THREE.BatchedMesh(EN * 8, kose, 0, mal); m.name = 'yaya_is_esya'; m.frustumCulled = false; m.perObjectFrustumCulled = false; m.sortObjects = false; m.castShadow = !mobil; m.receiveShadow = true; m.visible = false; const no = {}, ucgen = {}; for (const t in G) { no[t] = m.addGeometry(G[t]); ucgen[t] = G[t].attributes.position.count / 3; G[t].dispose(); }
    const ornek = Array.from({ length: EN * 8 }, () => { const id = m.addInstance(no.koli); m.setVisibleAt(id, false); return { id, tur: 'koli', gor: false }; }); return { m, no, ucgen, ornek, say: 0 }; })();
  const ekle = () => { if (!ag.m.parent) N.grup?.add(ag.m); }; if (derle) { derle(ag.m).then(ekle, ekle); setTimeout(ekle, 4000); } else ekle(); // önce derlenir: ilk işçi görününce takılma olmasın

  // ---- yer ölçümü ----
  const tam = (x, z) => !!dizin?.icinde?.(x, z) || !!zemin.engelMi?.(x, z) || !!zemin.yayaYok?.(x, z), yolda = (x, z) => !!zemin.yolUstunde?.(x, z) && !zemin.yayaMi?.(x, z);
  const bos = (x, z, pay = 0.26) => { for (const [a, b] of [[0, 0], [pay, 0], [-pay, 0], [0, pay], [0, -pay]]) if (tam(x + a, z + b)) return false; return !yolda(x, z) && !yolda(x + pay * 0.7, z) && !yolda(x - pay * 0.7, z) && !yolda(x, z + pay * 0.7) && !yolda(x, z - pay * 0.7); };
  const hatBos = (a, b, pay) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.35); for (let i = 0; i <= n; i++) if (!bos(a[0] + ((b[0] - a[0]) * i) / (n || 1), a[1] + ((b[1] - a[1]) * i) / (n || 1), pay)) return false; return true; };
  // dükkânın önündeki kaldırım: durak (h, i), cephe yönü (n), kaldırım boyu (t) ve cepheye uzaklık (f)
  function onYer(d) {
    let en = 10, H = d.h ?? null, I = d.i ?? 0; if (!H) N.cevre(d.x, d.z, 10, (h, i, u) => { if (u < en && (h.kaldirim[i] || h.yaya) && N.gecerli(h, i)) { en = u; H = h; I = i; } }); if (!H) return null;
    const x = H.x[I], z = H.z[I]; let nx = H.nx[I], nz = H.nz[I]; const olc = (a, b, u = 0) => { const X = x + b * u, Z = z - a * u; for (let t = 0.3; t < 5; t += 0.1) if (N.dolu(X + a * t, Z + b * t)) return t - 0.05; return 9; }; let f = olc(nx, nz);
    if (H.yaya) { const g = olc(-nx, -nz); if (g < f) { f = g; nx = -nx; nz = -nz; } } return f < 0.9 || f > 4.6 ? null : { h: H, i: I, x, z, nx, nz, tx: nz, tz: -nx, f, kapi: (d.x - x) * nz - (d.z - z) * nx, cephe: (u) => olc(nx, nz, u) };
  }
  // işin yeri: uygun değilse null. d(u, a): kaldırım boyunca u, oradaki cepheden a metre · k(u, b): yürünen çizgiden b metre içeride · duvar(u): orada cephe var. Eşya kapının (Y.kapi) önüne konmaz
  const PLAN = {
    supur(Y, d, k, duvar) { const a = Math.min(0.78, Y.f - 0.25), L = [], U = []; for (const u of [-3.2, -2.1, -1, 0.1, 1.2, 2.3, 3.4]) { const p = duvar(u) ? d(u, a) : k(u, Y.f - a), on = bos(p[0], p[1], 0.24); if (on && (!L.length || hatBos(L.at(-1), p, 0.2))) { L.push(p); U.push(u); } else if (L.length >= 3) break; else L.length = U.length = 0; } if (L.length < 3) return null;
      const u = U.find((q) => duvar(q) && Math.abs(q - Y.kapi) > 0.8 && !tam(...d(q, 0.14))); return { L, dayali: u === undefined ? null : d(u, 0.14) }; },
    koli(Y, d, k, duvar) { if (Y.f < 1.5) return null; for (const s of rast(Y.x, Y.z, 5) < 0.5 ? [1, -1] : [-1, 1]) for (const u of [2.6, 1.9, 3.3]) { if (!duvar(u * s) || Math.abs(u * s - Y.kapi) < 1.2) continue; const A = k(-u * s, -0.42), B = d(u * s, 0.3), a = k(-u * s, 0.2), b = d(u * s, 0.94); if ([-0.6, 0, 0.6].every((q) => { const e = k(-u * s + q, -0.42), g = d(u * s + q, 0.3); return duvar(u * s + q) && bos(e[0], e[1], 0.2) && !tam(g[0], g[1]); }) && bos(a[0], a[1]) && bos(b[0], b[1], 0.24) && hatBos(a, b, 0.24)) return { A, B, a, b }; } return null; },
    tezgah(Y, d, k, duvar) { if (Y.f < 1.5) return null; for (const q0 of [1.7, -1.7, 2.6, -2.6, 3.4, -3.4]) { const u = Y.kapi + q0, m = d(u, 0.36), p = d(u, 1.04); if (Math.abs(u) < 5 && [-0.62, 0, 0.62].every((q) => { const e = d(u, 0.57), g = d(u, 0.16), t = [Y.tx * q, Y.tz * q]; return duvar(u + q) && bos(e[0] + t[0], e[1] + t[1], 0.1) && !tam(g[0] + t[0], g[1] + t[1]); }) && bos(p[0], p[1])) return { m, p }; } return null; },
    cay(Y) { for (const s of rast(Y.x, Y.z, 6) < 0.5 ? [1, -1] : [-1, 1]) { const L = [[Y.x, Y.z]]; let uz = 0; for (let j = Y.i + s, e = L[0]; j >= 0 && j < Y.h.x.length && uz < 30; j += s) { const p = [Y.h.x[j], Y.h.z[j]]; if (!N.gecerli(Y.h, j) || !hatBos(e, p, 0.2)) break; uz += Math.hypot(p[0] - e[0], p[1] - e[1]); L.push(p); e = p; } if (uz > 11) return { L }; } return null; },
  };
  // ev: kapısı bilinmez (Y.kapi 9), süpürge cephenin boş bir yerine dayanır
  const evVar = (Y) => { for (let t = 0.2; t < 9; t += 0.7) if (dizin?.icinde?.(Y.x + Y.nx * (Y.f + t), Y.z + Y.nz * (Y.f + t))) return true; return false; }; // duvarın ardında ev
  function planla(y) {
    const Y = onYer(y); if (!Y || (y.ev && !evVar(Y))) return { yok: true }; if (y.ev) Y.kapi = 9; const F = new Map(), cephe = (u) => { let f = F.get(u); if (f === undefined) F.set(u, (f = Y.cephe(u))); return f; }, k = (u, b) => [Y.x + Y.tx * u + Y.nx * b, Y.z + Y.tz * u + Y.nz * b], d = (u, a) => k(u, cephe(u) - a), duvar = (u) => Math.abs(cephe(u) - Y.f) < 0.7, q = rast(y.x, y.z, 1), sira = y.ev ? ['supur'] : q < 0.34 ? ['supur', 'koli', 'tezgah', 'cay'] : q < 0.58 ? ['koli', 'cay', 'supur', 'tezgah'] : q < 0.8 ? ['tezgah', 'supur', 'cay', 'koli'] : ['cay', 'tezgah', 'supur', 'koli'];
    for (const tur of sira) { const p = PLAN[tur](Y, d, k, duvar); if (p) return { tur, ...p, nx: Y.nx, nz: Y.nz, tx: Y.tx, tz: Y.tz, x: Y.x, z: Y.z }; } return { yok: true };
  }

  // ---- işçi hareketleri ----
  let oy = { x: 1e9, z: 1e9 };
  const don = (w, yon, dt) => { const f = aciFark(yon, w.yon); w.yon += Math.max(-3.6 * dt, Math.min(3.6 * dt, f)); return Math.abs(f); };
  const klip = (w, ad, yedek = 'bekle') => N.klip(w, N.klipVar(ad) ? ad : yedek);
  // önü kapalıysa yanından dolaşır; iki yan da doluysa bekler. Yola inmez
  function dolas(is, w, sx, sz, dt, ad) {
    for (const s of [is.yan ?? 1, -(is.yan ?? 1)]) { const dx = sx * 0.3 + sz * s * 0.95, dz = sz * 0.3 - sx * s * 0.95; if (!bos(w.x + dx * 0.35, w.z + dz * 0.35, 0.2)) continue; is.yan = s; don(w, Math.atan2(dx, dz), dt); klip(w, ad); const v = (N.veri().yer[w.kisi][w.klip].hiz || 0.9) * 0.8, m = v * dt; w.x += dx * m; w.z += dz * m; return v; } return 0;
  }
  // (x, z) noktasına yürü; döner: hız, varınca -1, uzun süre varamayınca -2. Önünde oyuncu ya da başka yaya varsa yanından dolaşır
  function git(is, w, x, z, dt, ad, durus) {
    const dx = x - w.x, dz = z - w.z, u = Math.hypot(dx, dz); if (u < 0.1) return -1; const f = don(w, Math.atan2(dx, dz), dt), sx = dx / u, sz = dz / u; let kapali = false;
    const bak = (px, pz, m) => { const a = px - w.x, b = pz - w.z, on = a * sx + b * sz; return on > 0.05 && on < m && Math.abs(a * sz - b * sx) < 0.42; }; if (bak(oy.x, oy.z, 1)) kapali = true; else if (is.sabir < 2.5) for (const q of N.yayalar) if (q !== w && !q.gizli && Math.abs(q.x - w.x) < 1.2 && Math.abs(q.z - w.z) < 1.2 && bak(q.x + q.kx, q.z + q.kz, 0.95)) { kapali = true; break; }
    if (kapali) { is.sabir += dt; if (is.sabir > 5) return -2; if (is.sabir > 0.5) { const v = dolas(is, w, sx, sz, dt, ad); if (v) return v; } } if (kapali || f > 1.2) { klip(w, durus); return 0; } is.sabir = Math.max(0, is.sabir - dt * 0.4);
    klip(w, ad); const v = (N.veri().yer[w.kisi][w.klip].hiz || 0.9) * w.tempo, m = Math.min(u, v * dt * Math.max(0.2, Math.cos(f))); w.x += sx * m; w.z += sz * m; return v;
  }
  const bekle = (is, ad, sn, yedek) => { is.ad = ad; is.sure = sn; is.yedek = yedek; };
  const geriDon = (is, L) => { is.yon *= -1; if (L[is.k + is.yon] !== undefined) is.k += is.yon; }; // önü açılmadı: öbür yana
  // oradan geçen biri işe koyulur: duvarın dibine gider, eğilip eşyasını alır
  function esyaAl(is, w, dt) {
    const p = is.p, [x, z] = p.al, yon = Math.atan2(p.nx, p.nz); if (is.sure > 0) { if (don(w, yon, dt) > 0.3 && w.klip !== 'egil') { klip(w, 'bekle'); return 0; } klip(w, 'egil'); is.sure -= dt; if (is.sure < 0.85 && !is.esya) { is.esya = is.alinan; is.yerde.length = 0; } if (is.sure <= 0) { is.asama = is.tur === 'cay' ? 'dur' : 'git'; is.sure = is.tur === 'cay' ? 0.5 : 0; } return 0; }
    const v = git(is, w, x, z, dt, 'yuru', 'bekle'); if (v === -2) { is.bitti = true; return 0; } if (v >= 0) return v; is.sure = 1.7; return 0;
  }
  const DAVRAN = {
    supur(is, w, dt) { // noktadan noktaya: durur, süpürür (kışın kürer), ilerler
      const p = is.p, L = p.L; if (is.asama === 'esyaal') return esyaAl(is, w, dt);
      if (is.asama === 'git') { const [x, z] = L[is.k], v = git(is, w, x, z, dt, 'gez', 'bekle'); if (v === -2) { is.sabir = 1; if (is.omur < 0) { is.asama = 'son'; is.sure = 0.8; } else geriDon(is, L); return 0; } if (v >= 0) return v; is.asama = 'yap'; is.sure = 5 + r() * 5; }
      const s = Math.hypot(L[is.k][0] - w.x, L[is.k][1] - w.z); if (s > 0.5) { is.asama = 'git'; return 0; } // araba ya da oyuncu itti: yerine döner
      if (is.asama === 'son') { if (don(w, Math.atan2(p.nx, p.nz), dt) < 0.2 && (is.sure -= dt) < 0) { if (p.dayali) is.yerde.push({ tur: is.esya, x: p.dayali[0], z: p.dayali[1], yon: Math.atan2(p.nx, p.nz), dayali: true }); is.esya = null; is.bitti = true; } klip(w, 'bekle'); return 0; }
      const f = don(w, Math.atan2(p.tx * is.yon, p.tz * is.yon), dt); klip(w, f < 0.5 ? is.kis ? 'kure' : 'supur' : 'bekle'); if ((is.sure -= dt) > 0) return 0;
      if (is.omur < 0) { is.asama = 'son'; is.sure = 0.8; return 0; } if (L[is.k + is.yon] === undefined) is.yon *= -1; is.k += is.yon; is.asama = 'git'; return 0;
    },
    koli(is, w, dt) { // kaldırım kenarındaki kolileri dükkânın kapısına taşır
      if (is.kes && !is.esya && is.asama !== 'koy') { is.bitti = true; return 0; } const p = is.p, dolu = is.asama === 'gotur' || is.asama === 'koy', [x, z] = dolu ? p.b : p.a, bak = dolu ? Math.atan2(p.nx, p.nz) : Math.atan2(-p.nx, -p.nz);
      if (is.asama === 'al' || is.asama === 'koy') { if (w.klip !== 'egil') { if (don(w, bak, dt) < 0.12) { klip(w, 'egil'); is.sure = 1.7; is.degdi = false; } else klip(w, dolu ? 'tasi' : 'bekle'); return 0; }
        is.sure -= dt; if (!is.degdi && is.sure < 0.85) { is.degdi = true; if (dolu) { is.esya = null; is.konan++; } else { is.esya = 'koli'; is.kalan--; } } if (is.sure > 0) return 0;
        if (dolu && !is.kalan) { is.bitti = true; return 0; } is.asama = dolu ? 'don' : 'gotur'; return 0; }
      const v = git(is, w, x, z, dt, dolu ? 'tasi' : 'yuru', dolu ? 'tasi' : 'bekle'); if (v === -2) { is.sabir = 1; return 0; } if (v >= 0) return v; is.asama = dolu ? 'koy' : 'al'; return 0;
    },
    tezgah(is, w, dt) { const p = is.p, [x, z] = p.p; if (is.asama === 'git' || Math.hypot(x - w.x, z - w.z) > 0.5) { is.asama = 'git'; const v = git(is, w, x, z, dt, 'gez', 'bekle'); if (v === -2) { is.sabir = 1; if (is.omur < 0) is.bitti = true; return 0; } if (v >= 0) return v; is.asama = 'yap'; is.sure = 8; is.dur = false; }
      don(w, Math.atan2(p.nx, p.nz) + (is.dur ? 2.6 * is.yon : 0), dt); klip(w, is.dur ? 'bekle' : 'tezgah'); if ((is.sure -= dt) < 0) { is.dur = !is.dur; is.sure = is.dur ? 3 + r() * 4 : 9 + r() * 10; if (is.dur && is.omur < 0) is.bitti = true; } return 0; },
    cay(is, w, dt) { const L = is.p.L; if (is.asama === 'esyaal') return esyaAl(is, w, dt); if (is.asama === 'dur') { klip(w, 'tepsidur'); don(w, Math.atan2(is.p.nx, is.p.nz), dt); if ((is.sure -= dt) < 0) { is.yon *= -1; is.asama = 'git'; if (is.yon > 0 && is.omur < 0) { is.bitti = true; return 0; } } return 0; }
      if (is.kes && is.yon > 0) geriDon(is, L); // yağmur ya da gece: yarı yoldan kapıya döner
      const [x, z] = L[is.k], v = git(is, w, x, z, dt, 'tepsi', 'tepsidur'); if (v === -2) { is.sabir = 1; geriDon(is, L); return 0; } if (v >= 0) return v; if (L[is.k + is.yon] === undefined) { is.asama = 'dur'; is.sure = 3 + r() * 3; } else is.k += is.yon; return 0; },
  };
  const ELDE = { supur: 'supurge', koli: null, tezgah: null, cay: 'tepsi' }, KIM = { supur: undefined, koli: ERKEK, tezgah: undefined, cay: ERKEK };

  // ---- işi aç, kapat ----
  const kimOlur = (t, kis) => (t === 'supur' && kis ? ERKEK : KIM[t]);
  // gözün gördüğü yer mi: yakın ve arada bina yok
  const gorunur = (o, x, z) => { const u = Math.hypot(x - o.x, z - o.z); if (u > GOZ) return false; for (let t = 1.2; t < u - 1; t += 1.2) if (dizin?.icinde?.(o.x + ((x - o.x) * t) / u, o.z + ((z - o.z) * t) / u)) return false; return true; };
  // işin başına oradan geçen biri: yoksa yakındaki bir yürüyen o yana çağrılır, gelince koyulur
  let cagirT = 0;
  function gecen([x, z], kim) {
    const olur = (q) => !q.sahip && q.gor > 0.9 && !(q.kacT > 0) && (!kim || kim.includes(q.kisi)); let en = 9, s = null; for (const q of N.yayalar) if (!q.gizli && q.tur === 'yuru' && !q.es && olur(q)) { const X = q.x + q.kx, Z = q.z + q.kz, u = Math.hypot(X - x, Z - z); if (u < en && N.acik(X, Z, x, z) && (yolda(X, Z) || hatBos([X, Z], [x, z], 0.15))) { en = u; s = q; } }
    if (!s && vakit > cagirT) { cagirT = vakit + 9; N.davet?.(x, z, 60, olur); } return s;
  }
  // eşyanın alınacağı yer (süpürge duvara dayalı, tepsi kapıda): önünde durulur
  const alYeri = (p) => { if (p.al !== undefined) return p.al; const e = p.tur === 'supur' ? p.dayali && [p.dayali[0] - p.nx * 0.42, p.dayali[1] - p.nz * 0.42] : p.tur === 'cay' ? p.L[0] : null; return (p.al = e && bos(e[0], e[1], 0.2) ? e : null); };
  const basi = (p) => (p.tur === 'koli' ? p.a : p.tur === 'tezgah' ? p.p : p.L[0]);
  function koyul(is, w, kis) { // var olan ya da yeni işin başına geçen yaya
    if (!N.al(w, mod)) return false; const t = is.tur; Object.assign(is, { w, kis: t === 'supur' && kis, esya: null, alinan: t === 'supur' ? (kis ? 'kurek' : 'supurge') : t === 'cay' ? 'tepsi' : null, asama: t === 'supur' || t === 'cay' ? 'esyaal' : t === 'koli' ? 'al' : 'git', k: 0, yon: t === 'cay' ? -1 : 1, sure: 0, omur: 70 + r() * 90, sabir: 0, bitti: false, kes: false, dur: false }); if (t === 'koli') w.klip = w.klip === 'egil' ? null : w.klip; w._is = is; return true;
  }
  function ac(y, kis, gor = false) {
    const p = y.plan, t = p.tur, bas = basi(p); let w; if (gor) { if (t === 'koli' || t === 'tezgah' || !alYeri(p)) return false; w = gecen(p.al, kimOlur(t, kis)); if (!w) return false; const is = { y, p, tur: t, yerde: [], kalan: 0, konan: 0, gor: 0 }; if (!koyul(is, w, kis)) return false; isler.push(is); y.is = is; return true; }
    w = N.dogur(mod, bas[0], bas[1], Math.atan2(p.nx, p.nz), kimOlur(t, kis)); if (!w) return false;
    const is = { y, p, tur: t, w, kis: t === 'supur' && kis, esya: t === 'supur' && kis ? 'kurek' : ELDE[t], yerde: [], asama: t === 'koli' ? 'al' : t === 'cay' ? 'dur' : 'git', k: 0, yon: 1, sure: t === 'cay' ? 1.5 : 0, omur: 70 + r() * 90, kalan: KOLI, konan: 0, sabir: 0, bitti: false, gor: 0, dogdu: false };
    if (t === 'cay') is.yon = -1; w._is = is; isler.push(is); y.is = is; return true;
  }
  const birak = (is) => { const w = is.w; is.w = null; is.esya = null; if (w) w._is = null; }; // yerdeki eşya kalır, eldeki kaybolur
  const evler = new Map(); // hat → [durak]: { x, z, h, i, ev, plan, bekle }. Hangi evin önünde iş olacağı yerine bağlı, hep aynı
  function evAday(o, L, yeni) {
    N.cevre(o.x, o.z, R, (h, i, u) => { if (u > R || h.yaya || h.kaldirim[i] || (u < 9 && !yeni) || rast(h.x[i], h.z[i], 11) > 0.6) return; let l = evler.get(h); if (!l) evler.set(h, (l = [])); const y = (l[i] ??= { x: h.x[i], z: h.z[i], h, i, ev: true, plan: null, bekle: 0 }); if (!y.is && !y.plan?.yok && vakit >= y.bekle) L.push([u + 1000, y]); });
  }
  const kapat = (is) => { if (is.w) { const w = is.w; birak(is); N.birak(w); } is.y.is = null; isler.splice(isler.indexOf(is), 1); };
  let sayac = 9, vakit = 0, yeniT = 0, evT = 0, onceki = null; // yeniT: oyuncunun buraya geldiği (ışınlandığı) vakit
  const mod = N.ekle({
    ad: 'is',
    sur(w, dt) { const is = w._is; if (!is) { N.birak(w); return 0; } is.omur -= dt; const v = DAVRAN[is.tur](is, w, dt); if (is.bitti) { birak(is); is.y.bekle = vakit + 100 + r() * 120; N.birak(w); return 0; } return (is.v = v); },
    birak(w) { const is = w._is; if (is) { birak(is); is.y.bekle = vakit + 90; } }, // yumruk yedi ya da uzakta kaldı: iş yarım kalır, elindeki kaybolur
    engelVar: false, engel(w, cb) { for (const is of isler) { if (Math.abs(is.p.x - w.x) > 9 || Math.abs(is.p.z - w.z) > 9) continue; const p = is.p, E = (e) => { if (Math.abs(e[0] - w.x) < 2.6 && Math.abs(e[1] - w.z) < 2.6) for (const q of [-0.5, 0, 0.5]) cb(e[0] + p.tx * q, e[1] + p.tz * q); }; if (is.tur === 'tezgah') E(p.m); else if (is.tur === 'koli') { if (is.kalan) E(p.A); if (is.konan) E(p.B); } } },
    guncelle(dt, oyuncu) {
      oy = oyuncu; vakit += dt; if ((sayac += dt) > 0.5) { sayac = 0; zamanla(oyuncu); } ciz(dt);
    },
  });
  function zamanla(o) {
    if (!N.veri() || !N.klipVar('supur')) return; const h = hava() ?? {}, gece = geceAl() > 0.5, sag = h.tur === 'yagmur' && (h.yogunluk ?? 0) > 0.35, kis = (h.karKalinlik ?? 0) > 0.25;
    mod.engelVar = isler.some((is) => is.tur === 'tezgah' || is.tur === 'koli'); if (!onceki || Math.hypot(o.x - onceki[0], o.z - onceki[1]) > 60) yeniT = vakit; onceki = [o.x, o.z]; const yeni = vakit - yeniT < 3;
    for (const is of [...isler]) if (Math.hypot(is.p.x - o.x, is.p.z - o.z) > R + 22 || (!is.w && vakit > is.y.bekle && !gorunur(o, is.p.x, is.p.z))) kapat(is); // yerde kalan eşya oyuncu görmezken kalkar
    let say = 0, ev = 0; for (const is of isler) if (is.w) { say++; if (is.y.ev) ev++; if (gece || sag) { is.kes = true; if (is.omur > 5) is.omur = 5; } } if (gece || sag || say >= EN) return;
    for (const is of isler) if (!is.w && vakit > is.y.bekle && (is.tur !== 'koli' || is.kalan)) { const p = is.p; if ((is.tur === 'supur' || is.tur === 'cay') && !alYeri(p)) continue; const w = gecen(is.tur === 'supur' || is.tur === 'cay' ? p.al : basi(p), kimOlur(is.tur, kis)); if (w && koyul(is, w, kis)) return; } // gözün önünde yarım kalan işe yeni biri koyulur
    if (isler.length >= EN + 2) return;
    const L = []; for (const y of yerler) { const u = Math.hypot(y.x - o.x, y.z - o.z); if (u < R && !y.is && !y.plan?.yok && vakit >= y.bekle && (u > 9 || yeni)) L.push([u, y]); }
    // dükkân işi azsa evler de; sırada dükkânlar önce
    if (ev < EV_EN && say < EV_EN + 2 && (yeni || vakit > evT)) { evT = vakit + 2; evAday(o, L, yeni); } L.sort((a, b) => a[0] - b[0]);
    let olc = 0, bak = 0; const turSay = {}; for (const is of isler) if (is.w) turSay[is.tur] = (turSay[is.tur] ?? 0) + 1;
    for (const [, y] of L) { if (say >= EN || olc >= (mobil ? 1 : 3)) break; if (isler.some((is) => Math.hypot(is.y.x - y.x, is.y.z - y.z) < ARA)) continue; if (!y.plan) { y.plan = planla(y); olc++; if (y.plan.yok) continue; }
      if (y.ev ? ev >= EV_EN || say >= EV_EN + 2 : (turSay[y.plan.tur] ?? 0) >= (mobil ? 1 : 2)) continue; const gor = !yeni && gorunur(o, y.plan.x, y.plan.z); if (gor && ++bak > 4) break;
      if (ac(y, kis, gor)) { say++; if (y.ev) { ev++; continue; } turSay[y.plan.tur] = (turSay[y.plan.tur] ?? 0) + 1; } else y.bekle = vakit + (gor ? 1.5 : 4); }
  }

  // tezgâh ve yığın yaya oyuncuyu durdurur (yan yana üç daire); araba için engel değil (hafif)
  const engel = (p, [x, z], X, Z, R, cb) => { if (Math.abs(x - X) < R + 1 && Math.abs(z - Z) < R + 1) for (const q of [-0.44, 0, 0.44]) cb(x + p.tx * q, z + p.tz * q, 0.26, null, true); };
  canliKaynagiEkle((X, Z, R, cb) => { if (ag.m.visible) for (const is of isler) { if (is.tur === 'tezgah') engel(is.p, is.p.m, X, Z, R, cb); else if (is.tur === 'koli') { if (is.kalan) engel(is.p, is.p.A, X, Z, R, cb); if (is.konan) engel(is.p, is.p.B, X, Z, R, cb); } } });

  // ---- eşyaların çizimi ----
  const _w = new THREE.Matrix4(), _l = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p2 = new THREE.Vector3(), _q2 = new THREE.Quaternion();
  const koy = (tur, M) => { const e = ag.ornek[ag.say]; if (!e) return; ag.say++; if (e.tur !== tur) { e.tur = tur; ag.m.setGeometryIdAt(e.id, ag.no[tur]); } if (!e.gor) { e.gor = true; ag.m.setVisibleAt(e.id, true); } ag.m.setMatrixAt(e.id, M); };
  const yer = (x, z, yon, y = 0) => _w.makeRotationY(yon).setPosition(x, N.yuzey(x, z) + y, z);
  const yigin = (is, ad, [x, z], say) => { for (let i = 0; i < say; i++) { const [a, k] = KOLI_YER[i], e = (is[ad] ??= [])[i] ??= yer(x + is.p.tx * a, z + is.p.tz * a, Math.atan2(is.p.nx, is.p.nz) + (rast(x + i, z, 9) - 0.5) * 0.12, 0.146 + k * 0.292).clone(); koy('koli', e); } };
  function ciz(dt) {
    const V = N.veri(); ag.say = 0; if (V?.kemik) for (const is of isler) {
      const w = is.w, p = is.p; if (p.tur === 'koli') { yigin(is, 'mA', p.A, is.kalan); yigin(is, 'mB', p.B, is.konan); } if (p.tur === 'tezgah') koy('tezgah', (is.mT ??= yer(p.m[0], p.m[1], Math.atan2(-p.nx, -p.nz)).clone()));
      for (const e of is.yerde) koy(e.tur, (e.M ??= yer(e.x, e.z, e.yon).multiply(_l.makeRotationX(0.1).setPosition(0, e.tur === 'kurek' ? 1.27 : 1.35, 0)).clone())); // duvara dayalı
      if (!w || !is.esya || w.gizli || w.gor < 0.3) continue;
      // yaya bu karede bir adım daha atacak (on): eşya geride kalmaz. Elin yeri: tutuş değişirken (yürüme ↔ süpürme) yumuşak geçer; yayanın kendi uzayında olduğu için yürürken geri kalmaz
      esyaYeri(V, w, is.esya, _l).decompose(_p, _q, _s); if (is.eski !== is.esya) { is.eski = is.esya; (is.ep ??= new THREE.Vector3()).copy(_p); (is.eq ??= new THREE.Quaternion()).copy(_q); } else { const k = 1 - Math.exp(-dt * 14); is.ep.lerp(_p, k); is.eq.slerp(_q, k); }
      const on = (is.v ?? 0) * dt; koy(is.esya, _w.compose(_p2.set(w.x + w.kx + Math.sin(w.yon) * on, w.y, w.z + w.kz + Math.cos(w.yon) * on), _q2.setFromAxisAngle(UST, w.yon), _s.set(1, 1, 1)).multiply(_l.compose(is.ep, is.eq, _s)));
    }
    for (let i = ag.say; i < ag.ornek.length; i++) { const e = ag.ornek[i]; if (!e.gor) break; e.gor = false; ag.m.setVisibleAt(e.id, false); } ag.m.visible = ag.say > 0;
  }
  return { mod, ag: ag.m, isler, yerler, evler, planla, ucgen: () => { let t = 0; for (let i = 0; i < ag.say; i++) t += ag.ucgen[ag.ornek[i].tur]; return t; }, esyaSay: () => ag.say, bos, yolda, tam };
}
