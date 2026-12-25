// 6. Reels sahneleri, 4. ajan: Hamur (kümbet, kanyon), Tutak (Murat köprüsü, viyadük), Patnos (büyük cami ve meydan, saat kulesi).
// r07h, r07t, r07p videoda peş peşe kesilir; kameralar bilerek ayrı akar: Hamur döner, Tutak arabayla gider, Patnos yukarıdan iner.
// Yerler oyun verisinden: hamur-kumbet.js (KUMBET_OLCU.D), hamur-kanyon-veri.js (CAY), tutak-kopru.js (P, KULE_Z), tutak-viyaduk.js (YOL), patnos-cami-veri.js (BUYUK, KAPI), patnos-park.js (K1).
// Açılar GitHub'da oyunun içinde görüldü: ciktilar/ilce-oyun/<ilçe>/r6-4*-*.jpg
import { GUMUS, K, hava, poz, git, kamera, onSur, hizVer, zemin, van } from './reels6-ortak.mjs';

const DER = Math.PI / 180, yum = (u) => u * u * (3 - 2 * u), ara = (p, q, u) => p + (q - p) * u;
// dünya kamerası; bütün yükseklikler tek yerin (yer: [x, z]) zemininden: bakılan nokta köprü ya da dam üstüne düşünce kuK yanılıyor
const yerden = async (c, yer, k) => { const y0 = await zemin(c, ...yer), y = (p) => p && [p[0], y0 + p[1], p[2]]; return K(c, { ...k, dunya: true, bas: y(k.bas), son: y(k.son), bak: y(k.bak), bakSon: y(k.bakSon) }); };
// o: [x, z] çevresinde dönen kamera. a: pusula açısı (0 kuzey, 90 doğu), r: uzaklık, y: yükseklik, fov: [baş, son]; bak: [x, yükseklik, z]. Sonuç: u → kamerayı kurar
const yay = async (c, { o, a, r, y, bak, bakSon = bak, fov, yumusak = 0.4 }) => {
  const yer = (u) => { const t = ara(...a, u) * DER, R = ara(...r, u); return [o[0] + Math.sin(t) * R, o[1] - Math.cos(t) * R]; }, y0 = await zemin(c, ...yer(0.5));
  return (u0) => { const u = ara(u0, yum(u0), yumusak), [x, z] = yer(u); return K(c, { dunya: true, dogrusal: true, bas: [x, y0 + ara(...y, u), z], bak: [ara(bak[0], bakSon[0], u), y0 + ara(bak[1], bakSon[1], u), ara(bak[2], bakSon[2], u)], fov: ara(...fov, u) }); };
};
// (x, z) çevresindeki r metrede kasaba trafiği kalmaz (etkin olmayan aracı oyun kendisi 180 m öteye koyar). hava() sonrasında çağrılır; yolBitti bırakır
const yolAc = (c, x, z, r) => c.s.evaluate(([x, z, r]) => { window.__yolAcik = r; window.__once.push(() => { if (window.__yolAcik) for (const a of window.__ctx?.trafik?.araclar ?? []) if (Math.hypot(a.x - x, a.z - z) < window.__yolAcik) a.aktif = false; }); }, [x, z, r]);
const yolBitti = (c) => c.s.evaluate(() => { window.__yolAcik = 0; });
// arabayı kadrajın dışına, konunun yakınına koyar (gölge ve yakın çevre oyuncuya göre kurulur); yapı dokuları için bir kez daha bekler
const yanaCek = async (c, P) => { await git(c, P, 'luks', GUMUS); await kamera(c, 'Yakın'); await c.bekle(2000); await c.kare(16); await c.bekle(400); await c.kare(6); };

// Hamur: kümbetin yerel ekseni (X batı yüzü boyunca kuzeye, Y yüzden batıya); hamur-kumbet.js'teki D
const SN = Math.sin(22 * DER), CS = Math.cos(22 * DER), kumbet = (X, h, Y) => [433.1 + X * SN - Y * CS, h, -172.1 - X * CS - Y * SN];
// Tutak: köprünün sağ şeridi, kuzeyden (çarşı) güneye. Beyaz kapı-kule köprü başından 45,6 m; çekim 38. metrede başlar
const KOPRU = { x: 26.46, z: 132.02, yon: 0.2498 };
const KULE = [-65.9, 522.9]; // Patnos 1. saat kulesi

export const SAHNELER = {
  hamur: {
    // kümbet: batı yüzü akşam güneşinde; kamera kuzeybatıdan güneybatıya döner, kapıya yaklaşır
    r07h: async (c) => {
      await hava(c, 'acik', 'yaz', 18.1); await poz(c, 1.08); await yanaCek(c, { x: 407, z: -179, yon: 0.4 });
      const Y = await yay(c, { o: [435.7, -175.9], a: [304, 258], r: [20.5, 12], y: [3, 1.7], bak: kumbet(5.2, 3.4, -1), bakSon: kumbet(1.7, 3.6, -1), fov: [67, 60] });
      await Y(0); await c.kare(6); return c.kayit('r07h', 2, (f, u) => Y(u));
    },
    // Mandalık Çayı kanyonu: çayın üstünde ileri süzülür, solda sütunlu bazalt yar
    'r10-hamur': async (c) => {
      await hava(c, 'acik', 'yaz', 18.2); await poz(c, 1.1); await yanaCek(c, { x: 8, z: -556, yon: 1.6 });
      await yerden(c, [36, -566], { dogrusal: true, bas: [26, 6.4, -564], son: [38, 5, -566.5], bak: [134, 13.6, -585], bakSon: [134, 13, -583], fov: 66, fovSon: 63 }); await c.kare(6); return c.kayit('r10-hamur', 0.6);
    },
  },
  tutak: {
    // Murat köprüsü: araba beyaz kapı-kulenin içinden gelir; kamera önünde geri gider ve arabaya sokulur, arkada nehir ve kasaba
    r07t: async (c) => {
      await hava(c, 'acik', 'yaz', 8.5); await yolAc(c, 42, 182, 130); await yanaCek(c, KOPRU); await van(c); await hizVer(c, 14.5); await onSur(c, KOPRU, 15, 73);
      await K(c, { bas: [6.2, 6.6, 27.5], son: [3.4, 3.2, 12], bak: [1.6, 3.2, 4], bakSon: [0.9, 2.6, -4], fov: 60, fovSon: 63, yay: 5 }); await onSur(c, KOPRU, 15, 3); await yolBitti(c); return c.kayit('r07t', 2, () => c.sur({ ...KOPRU, hiz: 15 }));
    },
    // çevre yolunun viyadüğü: ayakların dibinden, ayak sırası boyunca
    'r10-tutak': async (c) => {
      await hava(c, 'acik', 'yaz', 17); await yanaCek(c, { x: -962, z: -934, yon: 2 });
      await yerden(c, [-940, -945], { dogrusal: true, bas: [-945, 4, -942.5], son: [-936, 5, -947.5], bak: [-876, 8, -1009], bakSon: [-874, 10, -1009], fov: 62 }); await c.kare(6); return c.kayit('r10-tutak', 0.6);
    },
  },
  patnos: {
    // büyük cami: arkada karlı dağla kasabanın üstünden, caddeye ve avlu kapısının önüne iner; iki minare kadrajda yükselir.
    // İniş hattı 5 katlı komşu yapının 4 m açığından geçer (x, z değiştirme). Kadraj güneye bakar
    r07p: async (c) => {
      await hava(c, 'acik', 'yaz', 6.7); await poz(c, 1.1); await yanaCek(c, { x: -57.3, z: -90.3, yon: -2.045 });
      await yerden(c, [-50, -86], { bas: [-49.5, 57, -97], son: [-50, 9, -85], bak: [-57, 25, -38], bakSon: [-57.8, 21.5, -26], fov: 66, fovSon: 64 }); await c.kare(8); return c.kayit('r07p', 2.1);
    },
    // saat kulesi ve mavi havuz: caddeden, kulenin çevresinde döner
    'r10-patnos': async (c) => {
      await hava(c, 'acik', 'yaz', 17.6); await yolAc(c, -78, 505, 45); await yanaCek(c, { x: -52, z: 479.5, yon: 2.16 });
      const Y = await yay(c, { o: KULE, a: [312, 342], r: [22.5, 20.5], y: [3.4, 5.2], bak: [KULE[0], 8.8, KULE[1]], fov: [57, 55], yumusak: 0 });
      await Y(0); await c.kare(6); return c.kayit('r10-patnos', 0.6, (f, u) => Y(u));
    },
  },
};
