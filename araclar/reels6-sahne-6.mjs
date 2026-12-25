// 6. Reels'in yeni açılışı (2026-12-25): "Ağrı'da oyun yaptık!" İshak Paşa Sarayı havadan. Üç ayrı açı çekilir, videoya biri girer.
//   node araclar/reels6-cek.mjs dogubayazit r00a,r00b,r00c --video
// r00a: doğudan, gün doğarken; saray ortada, arkasında ova ve kasaba. r00b: güneybatıdan uzun odak, saraydan başlar, açılınca Ağrı Dağı görünür.
// r00c: kubbenin çevresinde döner. Kamera noktaları [sn, x, KOT üstü y, z, bakılan x, y, z, görüş°]; ara değerler reels6-sahne-1.mjs'teki yolla.
import { hava, cevre, kamera, poz, gizle } from './reels6-ortak.mjs';
import { kamHesap } from './reels6-sahne-1.mjs';

const KOT = 1935.4, SN = 2.6;
const DOGU = [[0, 268, 112, 104, -4, 40, 0, 50], [1.3, 226, 92, 88, -5, 35, 0, 49], [2.6, 188, 74, 72, -6, 30, 0, 48]];
const DAG = [[0, -652, 108, 752, -14, 50, -14, 17], [0.9, -622, 111, 773, -13, 72, -14, 20.5], [2.6, -566, 119, 812, -8, 145, -18, 27]];
// 2. deneme: r00d doğudan daha yakın (kaya kadrajdan çıkar), r00e dağlı açının yakını (saray 1,6 kat büyük; ilk karede saray, sonra Ağrı Dağı)
const DOGU2 = [[0, 236, 92, 80, -14, 26, -2, 47], [1.2, 194, 75, 61, -15, 23, -3, 46.5], [2.6, 160, 62, 47, -16, 20, -4, 46]];
const DAG2 = [[0, -372, 72.6, 498, -2.3, 33.6, 0.3, 19.0], [0.7, -356.5, 78.5, 510.6, 4.4, 60.0, 6.4, 22.15], [1.5, -341.7, 84.1, 522.6, 10.7, 85.1, 12.5, 25.15], [2.6, -335.0, 86.6, 528.0, 13.5, 96.3, 15.2, 26.5]];
const der = Math.PI / 180, don = (t, a, r, y, by, fov) => [t, 8 + Math.sin(a * der) * r, y, 2 - Math.cos(a * der) * r, 2, by, 0, fov];
const KUBBE = [don(0, 138, 150, 66, 22, 54), don(1.3, 122, 132, 56, 21, 54), don(2.6, 104, 116, 47, 20, 54)];

const temizle = (c) => c.s.evaluate(() => { for (const T of [window.__ctx?.trafik, window.__kirTrafik]) if (T) { T.guncelle = () => {}; T.grup.visible = false; } });
const yol = (c, an) => c.s.evaluate(`(() => { const hesap = ${kamHesap}, an = ${JSON.stringify(an)}; window.__ht = 0; window.__hu = 0;
  window.__once.push((t) => { const v = hesap(an, t), y = Math.max(${KOT} + v[1], window.__yy(v[0], v[2]) + 6); window.__K = { dunya: true, dogrusal: true, bas: [v[0], y, v[2]], bak: [v[3], ${KOT} + v[4], v[5]], fov: v[6] }; }); })()`);
// Ağrı Dağı'nın uzak hâli ve mevsim karı çekimden önce yerleşsin
const dagBekle = async (c) => { for (let i = 0; i < 60; i++) { await c.kare(4); if (await c.s.evaluate(() => !!window.__agridagiUzak)) break; await c.bekle(250); } await c.kare(68); await c.bekle(400); await c.kare(4); };
const cek = async (c, ad, an, saat, mevsim, p, yok = []) => {
  await hava(c, 'acik', mevsim, saat); await poz(c, p); await cevre(c, 330, 330); await kamera(c, 'Yakın'); await temizle(c); for (const a of yok) await gizle(c, a); await dagBekle(c); await yol(c, an); // araba kadrajın dışında kalır
  await c.kare(8); await c.bekle(1200); await c.kare(10); return c.kayit(ad, SN);
};
export const SAHNELER = { dogubayazit: {
  r00a: (c) => cek(c, 'r00a', DOGU, 6.7, 'yaz', 1.08),
  r00b: (c) => cek(c, 'r00b', DAG, 18.2, 'ilkbahar', 1.05),
  r00d: (c) => cek(c, 'r00d', DOGU2, 6.1, 'yaz', 1.12),
  r00e: (c) => cek(c, 'r00e', DAG2, 18.4, 'ilkbahar', 1.06, ['yerler_yapilar', 'kayalik']), // yarısı toprağa gömülü kalıntı duvarları ve serpme kayalar önde kötü duruyor
  r00c: (c) => cek(c, 'r00c', KUBBE, 6.8, 'yaz', 1.08),
} };
