// 6. Reels, 2. ajan: Diyadin (r03 Murat Kanyonu, r10 Meya Şelalesi) ve Taşlıçay (r04, r10 Balık Gölü'nün batı kıyısı). reels6-cek.mjs çalıştırır.
// Yol çizgileri veriden: kanyon dibi kasabanın birleşmiş yollarından (mahalle.js), göl kıyısı veri/taslicay/koyler.json'dan.
import { GUMUS, K, hava, git, cevre, kamera, onSur, hizVer, gizle, parkSabit, parkBirak } from './reels6-ortak.mjs';

// a → b yönünde giden düz yol parçası; bas: a'dan kaç m sonra, serit: yol ortasından sağa kaç m
const yolda = (a, b, bas, serit) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / L, fz = (b[1] - a[1]) / L; return { x: a[0] + fx * bas - fz * serit, z: a[1] + fz * bas + fx * serit, yon: Math.atan2(fx, fz) }; };
const KANYON = yolda([-527, 128], [-465, 157.4], 0, 1.8); // güneydoğuya 68 m düz asfalt; yar solda, ~10 m ötede
const GOL = yolda([14211.8, -13356.6], [14312.9, -13576], 95, 1.5); // kuzeye 240 m dümdüz toprak yol; su sağda, 12–16 m
const DUDAK = [-11010.9, 7844.2], ONU = [0.68, -0.74], selale = (m, y) => [DUDAK[0] + ONU[0] * m, y, DUDAK[1] + ONU[1] * m]; // suyun döküldüğü yer (diyadin-meya.js); su 2093,6, dudak 2098,6 m
// hareketin çoğu başta (sesle kesilen kısımda), sonu yavaşlar: her karede kameranın payını (__hu) yeniden yazar. K'de dogrusal: true ister
const once = (c, sn, us) => (t) => c.s.evaluate((u) => { window.__hu = u; }, 1 - (1 - Math.min(1, t / sn)) ** us);

export const SAHNELER = {
  diyadin: {
    // kamera yarın üstünden (yoldan 55 m yukarı) dalar, 1,6 sn'de dipteki yolda giden arabanın arkasına iner
    r03: async (c) => {
      await hava(c, 'acik', 'yaz', 17.5); for (const ad of ['elektrik', 'trafik_araclari']) await gizle(c, ad); // teller dalışın yolunda
      await git(c, KANYON, 'luks', GUMUS); await kamera(c, 'Yakın'); await parkSabit(c, -485, 157); // yolun sağında park etmiş arabalar
      await hizVer(c, 15); await onSur(c, KANYON, 15, 8);
      await K(c, { dogrusal: true, bas: [-6, 55, -75], son: [0.9, 2.1, -7.6], bak: [0, 0, 45], bakSon: [0, 1.2, 14], fov: 58, fovSon: 62, yay: 5 }); await onSur(c, KANYON, 15, 1);
      const pay = once(c, 2.4, 2.6), y = await c.kayit('r03', 2.4, async (f, u, t) => { await pay(t); await c.sur({ ...KANYON, hiz: 16 }); }); return [y, await parkBirak(c)];
    },
    // Meya Şelalesi: kamera gölcüğün üstünden suya yaklaşır; araba 40 m geride, kadraj dışında
    'r10-diyadin': async (c) => {
      await hava(c, 'acik', 'yaz', 7.5); for (let i = 0; i < 2; i++) await cevre(c, -10962, 7812); // ikinci çağrı: yapı ilkinde kurulmadıysa
      await K(c, { dunya: true, dogrusal: true, bas: selale(17, 2095.5), son: selale(12.5, 2095.1), bak: selale(0, 2096.3), bakSon: selale(0, 2096.1), fov: 50 }); await c.kare(6); await c.bekle(500); await c.kare(4);
      return c.kayit('r10-diyadin', 0.6);
    },
  },
  taslicay: {
    // arabanın yanından, alçaktan başlar; yükseldikçe göl açılır. Güneş gölün üstünde alçak, bakış ona doğru
    r04: async (c) => {
      await hava(c, 'acik', 'yaz', 6); await gizle(c, 'kir_trafik');
      await git(c, GOL, 'luks', GUMUS); await kamera(c, 'Yakın'); await hizVer(c, 14); await onSur(c, GOL, 14, 14);
      await K(c, { dogrusal: true, bas: [7.5, 3.2, -8], son: [11, 14, -15], bak: [-8, 0.6, 8], bakSon: [-12, 1.5, 11], fov: 55, yay: 5 }); await onSur(c, GOL, 14, 1);
      const pay = once(c, 3.3, 1.8); return c.kayit('r04', 3.3, async (f, u, t) => { await pay(t); await c.sur({ ...GOL, hiz: 14.5 }); });
    },
    // kıyının üstünden yol boyunca bakış: solda araba, sağda göl
    'r10-taslicay': async (c) => {
      await hava(c, 'acik', 'yaz', 9.5); await gizle(c, 'kir_trafik');
      await git(c, GOL, 'luks', GUMUS); await kamera(c, 'Yakın'); await hizVer(c, 14); await onSur(c, GOL, 14, 14);
      await K(c, { dogrusal: true, bas: [-6, 17, -27], son: [-5, 13, -20], bak: [-4, 0, 10], bakSon: [-3.5, 0, 10], fov: 55, yay: 5 }); await onSur(c, GOL, 14, 1);
      return c.kayit('r10-taslicay', 0.6, () => c.sur({ ...GOL, hiz: 14.5 }));
    },
  },
};
