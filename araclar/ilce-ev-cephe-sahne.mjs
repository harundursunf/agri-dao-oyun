// ilce-ev-cephe.mjs goruntu betiğinin sahneleri. Her sahne: { yuzey: [...], kam: { p, hedef, fov } }. Evlerin tohumu dünya konumundan gelir (YER=x,z ile değişir).
const [X, Z] = (process.env.YER ?? '100,170').split(',').map(Number);
const RENK = ['#e8dfc8', '#d9b48a', '#cfd8c4', '#e0c7a0', '#d8d4cc', '#c9a98f', '#b9cad6', '#e6d9b0', '#d9a89a', '#dcdcd4'];
const CATI = ['#9b2f22', '#a8adac', '#8a2a20', '#b0b4b2', '#6d2a22', '#9b2f22', '#a8adac', '#7a3a2c', '#9b2f22', '#b0b4b2'];
// bir ev: ön yüz (+z'ye bakar), iki yan yüz (sağır ya da küçük pencereli), beşik çatının ön eğimi
function ev(M, a, x, z, i, { en = 12, boy = 9, kat = 1 + (i % 3 ? 1 : 0), briket = false, dukkan = false } = {}) {
  const renk = briket ? '#8d8a82' : RENK[i % RENK.length], tip = briket ? M.TIP.BRIKET : M.TIP.SIVA, H = kat * 2.9 + 0.4, e = 20 * Math.PI / 180, L = [];
  const yan = { P: 3, W: 1, H: 1.1, alt: 1.1, katY: 2.9, zY: 3, kapi: false };
  L.push(a.duvar(M, { o: [x, 0, z], yon: 0, L: en, kat, renk, tip, on: { dukkan, balkon: i % 4 === 1 && kat > 1 } }));
  L.push(a.duvar(M, { o: [x + en, 0, z], yon: Math.PI / 2, L: boy, kat, renk, tip, on: yan }));
  L.push({ ...a.duvar(M, { o: [x, 0, z - boy], yon: -Math.PI / 2, L: boy, kat, renk, tip }), uv: (s, h) => M.kodUV(0, s, tip, Math.max(1, Math.floor(boy / 3.2)), h - 0.3).map(Math.fround) });
  const cb = boy / 2 / Math.cos(e), c = a.hex(CATI[i % CATI.length]);
  L.push({ o: [x - 0.4, H, z + 0.4], u: [1, 0, 0], v: [0, Math.sin(e), -Math.cos(e)], L: en + 0.8, H: cb, renk: c, uv: (s, h) => M.kodUV(0, s, M.TIP.SAC, process.env.EGIM ? Math.round(cb * 5) : 0, process.env.EGIM ? h : 0).map(Math.fround) });
  return L;
}
const sira = (M, a, n, ek = {}) => { const L = [zemin(M, a)]; for (let i = 0; i < n; i++) L.push(...ev(M, a, X + i * 17, Z - (i % 3), i + (ek.kay ?? 0), { ...ek, briket: ek.briket ?? i % 9 === 7 })); return L; };
const zemin = (M, a) => ({ o: [X - 200, 0, Z + 60], u: [1, 0, 0], v: [0, 0, -1], L: 500, H: 400, renk: a.hex('#8a7d68'), uv: () => [0, 0] });
// dükkân vitrinleri: tip 0–5 yan yana, alt sırada kapı sağda; en sağdaki eski (türü bilinmeyen) vitrin
const vitrin = (M, x, y, z, tip, r, W = 4, Hv = 2.8) => ({ o: [x, y, z], u: [1, 0, 0], v: [0, 1, 0], L: W, H: Hv, renk: tip < 0 ? [0.1, 0.1, 0.1] : [r, tip / 8, 0.37 + tip * 0.09], uv: (s, h) => M.kodUV(0, s, M.TIP.VITRIN, 0, h).map(Math.fround), cep: (s, h) => [s, h, W, Hv] });
// tek ev, evin ortası YER2 noktasında: tohumu belli bir binayı yakından görmek için
const tek = (M, a, ek = {}) => { const [x, z] = (process.env.YER2 ?? '106,165').split(',').map(Number); return { x, z, Y: [{ ...zemin(M, a), o: [x - 200, 0, z + 60] }, ...ev(M, a, x - 6, z + 5, +(process.env.NO ?? 1), ek)] }; };
export default {
  tek: (M, a) => { const { x, z, Y } = tek(M, a); return { yuzey: Y, kam: { p: [x + 13, 1.8, z + 16], hedef: [x + 1.5, 2.6, z + 3], fov: 56 } }; },
  dibi: (M, a) => { const { x, z, Y } = tek(M, a); return { yuzey: Y, kam: { p: [x + 3.4, 1.65, z + 8], hedef: [x + 1.2, 1.5, z + 5], fov: 66 } }; },
  vitrin: (M, a) => ({ yuzey: [zemin(M, a), ...[0, 1, 2, 3, 4, 5, -1].flatMap((t, i) => [vitrin(M, X + i * 4.4, 3.4, Z, t, 1), vitrin(M, X + i * 4.4, 0.2, Z, t, 2)])], kam: { p: [X + 15.2, 2.6, Z + 13], hedef: [X + 15.2, 3.1, Z], fov: 50 } }),
  sokak: (M, a) => ({ yuzey: sira(M, a, 10), kam: { p: [X + 40, 3, Z + 26], hedef: [X + 58, 3.2, Z], fov: 62 } }),
  sokak2: (M, a) => ({ yuzey: sira(M, a, 10, { kay: 4 }), kam: { p: [X + 130, 3, Z + 26], hedef: [X + 112, 3.2, Z], fov: 62 } }),
  yakin: (M, a) => ({ yuzey: sira(M, a, 10), kam: { p: [X + 24, 1.7, Z + 9], hedef: [X + 32, 2.4, Z], fov: 60 } }),
  yan: (M, a) => ({ yuzey: sira(M, a, 10), kam: { p: [X + 49, 1.8, Z + 6], hedef: [X + 44, 2.6, Z - 5], fov: 64 } }),
  cati: (M, a) => ({ yuzey: sira(M, a, 10), kam: { p: [X + 34, 11, Z + 18], hedef: [X + 44, 5, Z - 2], fov: 60 } }),
  catiuzak: (M, a) => ({ yuzey: sira(M, a, 10), kam: { p: [X + 60, 22, Z + 90], hedef: [X + 80, 5, Z], fov: 50 } }),
};
