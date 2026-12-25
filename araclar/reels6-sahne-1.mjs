// 6. Reels, 1. ajan: Doğubayazıt (r01a + r01b Ağrı Dağı, r02 İshak Paşa Sarayı, r10-dogubayazit). reels6-cek.mjs çalıştırır.
// Kamera burada reels6-ortak'taki K yerine kendi yolundan gider: anahtar kareler arasında hız da kesintisizdir, r01b r01a'nın bıraktığı
// yerden aynı hızla sürer. Hesap (kamHesap, kamYer) sayfaya metin olarak geçer; tarayıcısız önizleme de aynı ikisini kullanabilir.
import { GUMUS, hava, poz, git, cevre, kamera, onSur, hizVer, gizle } from './reels6-ortak.mjs';

// an: [[sn, değer, …], …] → t anındaki değerler (eşit aralıklı olmayan Catmull-Rom)
export function kamHesap(an, t) {
  const n = an.length, eg = (i, j) => { const p = an[Math.max(0, i - 1)], q = an[Math.min(n - 1, i + 1)]; return (q[j] - p[j]) / (q[0] - p[0]); };
  let i = 0; while (i < n - 2 && t > an[i + 1][0]) i++;
  const a = an[i], b = an[i + 1], L = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / L)), u2 = u * u, u3 = u2 * u;
  return a.map((v, j) => (j ? (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * L * eg(i, j) + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * L * eg(i + 1, j) : t)).slice(1);
}
// v → { bas, bak, fov }. H varsa (yol çizgisi, arabanın gidiş yönü) v: [sol, yukarı, ileri, sağa°, yukarı°, görüş°]: kamera arabanın önünden geriye
// bakar, açılar yol çizgisine göre (araba direksiyonda kıpırdasa da dağ kıpırdamaz); s: arabanın çizgideki yeri; yukarı: zeminden, kot verilirse kot'tan. H yoksa v: [x, y, z, bx, by, bz, görüş°], y'ler kot'a göre
export function kamYer(v, H, s, kot, yy) {
  if (!H) return { bas: [v[0], kot + v[1], v[2]], bak: [v[3], kot + v[4], v[5]], fov: v[6] };
  const f = [Math.sin(H.yon), Math.cos(H.yon)], x = H.x + f[0] * (s + v[2]) + f[1] * v[0], z = H.z + f[1] * (s + v[2]) - f[0] * v[0];
  let y = 0; for (const d of [-9, -4.5, 0, 4.5, 9]) y += yy(x + f[0] * d, z + f[1] * d) / 5; // zemin yumuşatılır: kamera tümsekte zıplamaz
  y = kot ? kot + v[1] : Math.max(y + v[1], yy(x, z) + 0.3); const a = H.yon + Math.PI - (v[3] * Math.PI) / 180, e = (v[4] * Math.PI) / 180;
  return { bas: [x, y, z], bak: [x + Math.sin(a) * Math.cos(e) * 50, y + Math.sin(e) * 50, z + Math.cos(a) * Math.cos(e) * 50], fov: v[5] };
}
// kamerayı yola bağlar; t0: yolun kaçıncı saniyesinden başlar
const yolKam = (c, an, { H = null, kot = 0, t0 = 0 } = {}) => c.s.evaluate(`(() => { const hesap = ${kamHesap}, yer = ${kamYer}, an = ${JSON.stringify(an)}, H = ${JSON.stringify(H)};
  window.__ht = 0; window.__hu = 0; window.__once.push((t) => { const S = window.__surus, s = H ? (S.x - H.x) * Math.sin(H.yon) + (S.z - H.z) * Math.cos(H.yon) : 0; window.__K = { dunya: true, dogrusal: true, ...yer(hesap(an, t + ${t0}), H, s, ${kot}, window.__yy) }; }); })()`);
// yoldaki öbür araçlar rastgele gelip arabanın önünü ya da kadrajı kapatmasın (yalnız bu oturumda; oyun dosyası değişmez)
const trafiksiz = (c) => c.s.evaluate(() => { for (const T of [window.__ctx?.trafik, window.__kirTrafik]) if (T) { T.guncelle = () => {}; T.grup.visible = false; for (const a of T.araclar) { a.aktif = false; a.grup.visible = false; } } });
// Ağrı Dağı'nın ayrıntılı hâli yaklaşınca arka planda kurulur ve mevsim karı 64 karede bir okunur: beklenmezse dağ çekimin ortasında değişir
const dagBekle = async (c, yakin) => { let hazir = false; for (let i = 0; i < 80 && !hazir; i++) { await c.kare(4); await c.bekle(250); hazir = await c.s.evaluate((y) => !!window.__agridagiUzak && (!y || !!window.__agridagi?.hazir), yakin); }
  if (!hazir) console.log('UYARI: Ağrı Dağı ayrıntısı kurulmadan çekiliyor, dağ çekimin ortasında değişebilir'); await c.kare(68); await c.bekle(400); await c.kare(4); };
const cizgi = (a, b, bas = 0, sag = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / L, fz = (b[1] - a[1]) / L; return { x: a[0] + fx * bas - fz * sag, z: a[1] + fz * bas + fx * sag, yon: Math.atan2(fx, fz) }; };
const ilerle = (P, m) => ({ ...P, x: P.x + Math.sin(P.yon) * m, z: P.z + Math.cos(P.yon) * m });

// Ağrı Dağı'nın eteğindeki toprak yol (veri/koyler.json 1113. yol, 432 m dümdüz): araba dağdan gelir, zirve (14603, -20135) kameranın 4,4° solunda, 16,6° yukarıda
export const DAG = cizgi([5992.4, -13249.1], [5635, -13007.3]);
const DAG_HIZ = 22, AKSAM = 18.3;
// r01a 0–2,4 sn, r01b 2,4–4,4 sn: tek kesintisiz hareket
export const YOL_DAG = [
  [0, 1.15, 0.5, 19, -3.8, 5.4, 32],
  [1.2, 0.8, 0.55, 12.6, -3.4, 5.0, 32],
  [2.4, 0.35, 0.95, 7.8, -2.9, 3.6, 34],
  [3.05, 0.2, 3.2, 13, -3.0, 1.8, 42],
  [3.7, 0.1, 8.2, 20, -3.4, -2.4, 50],
  [4.4, 0, 14.5, 28, -3.8, -5.5, 57],
];
// yola serpilmiş taşlar (toprak-yol.js, kok.w 0) yere yakın kamerada piramit gibi görünüyor: yalnız çekimde gizlenir, otlar (kok.w 1) kalır
const tassiz = async (c) => { const n = await c.s.evaluate(() => { let n = 0; window.__sahne.traverse((o) => { if (o.name !== 'toprak_yol_cakil_ot' || o.userData.tassiz) return; const m = o.material, f = m.onBeforeCompile, k = m.customProgramCacheKey, BOY = 'transformed = mix(kok.xyz, transformed, boy);';
  m.onBeforeCompile = (g, r) => { f(g, r); if (!g.vertexShader.includes(BOY)) throw new Error('taş gizlenemedi'); g.vertexShader = g.vertexShader.replace(BOY, 'transformed = mix(kok.xyz, transformed, boy * kok.w);'); }; m.customProgramCacheKey = () => k() + '|tassiz'; m.needsUpdate = true; o.userData.tassiz = true; n++; }); return n; }); await c.kare(4); console.log('taşsız yol:', n); };
const dagKur = async (c, s0, t0) => { // araba çekim başında çizginin s0. metresinde, tam hızda
  await hava(c, 'acik', 'ilkbahar', AKSAM); await gizle(c, 'dag_hatti_yol_kenari'); await git(c, ilerle(DAG, s0 - 29), 'luks', GUMUS); await kamera(c, 'Yakın'); await trafiksiz(c); await dagBekle(c, true); await tassiz(c);
  await hizVer(c, DAG_HIZ); await yolKam(c, YOL_DAG, { H: DAG, t0 }); await onSur(c, DAG, DAG_HIZ, 40);
};

// Saraydan inen yol (veri/sehir.json 315. yol, meydanın kuzeydoğu ucundan başlar, 60 m düz): sarayın iki yüzü de gün doğumunda güneş alır
export const SARAY = cizgi([133.1, 45.2], [190.4, 20], 0, 1.3), SARAY_KOT = 1935.4, SARAY_BAS = 8;
export const YOL_SARAY = [
  [0, -8.9, -1.1, 12.3, 40, 2.6, 39],
  [0.45, -8.75, -1.1, 12.1, 40, 2.4, 39],
  [1.2, -7.7, -1.3, 10.2, 38.5, 1.2, 40],
  [2.6, -7.5, -1.7, 10.6, 37, -0.4, 42],
];
// Güneybatıdan uzun odak: saray önde, arkasında Ağrı Dağı; kamera yana kayar, dağ sarayın arkasından geçer
export const YOL_UZAK = [
  [0, -621, 2046, 773, -12, 2052, -14, 21],
  [0.6, -573, 2054, 807, -6, 2054, -18, 21],
];

export const SAHNELER = {
  dogubayazit: {
    r01a: async (c) => { await dagKur(c, 70, 0); return c.kayit('r01a', 2.4, () => c.sur({ ...DAG, hiz: DAG_HIZ + 1 })); },
    r01b: async (c) => { await dagKur(c, 70 + 2.4 * DAG_HIZ, 2.4); return c.kayit('r01b', 2, () => c.sur({ ...DAG, hiz: DAG_HIZ + 1 })); },
    // araba taçkapının önünde durur, farlar kameraya döner ve kalkar; kamera geri çekilip yükselir
    r02: async (c) => { const P = ilerle(SARAY, SARAY_BAS); await hava(c, 'acik', 'yaz', 6.3); await git(c, P, 'luks', GUMUS); await kamera(c, 'Yakın'); await trafiksiz(c);
      await yolKam(c, YOL_SARAY, { H: SARAY, kot: SARAY_KOT }); await c.kare(6); await c.bekle(600); await c.kare(6);
      return c.kayit('r02', 2.6, (f, u, t) => c.sur({ ...SARAY, hiz: t < 0.2 ? 0 : 10 })); },
    'r10-dogubayazit': async (c) => { await hava(c, 'acik', 'ilkbahar', 18.3); await cevre(c, 52, 72); await kamera(c, 'Yakın'); await dagBekle(c, false); await yolKam(c, YOL_UZAK); await c.kare(8); await c.bekle(900); await c.kare(8); return c.kayit('r10-dogubayazit', 0.6); },
  },
};
