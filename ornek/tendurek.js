// Tendürek Dağı bölgesi (Ağrı–Van il sınırı): kurucu. Oyuncu TENDUREK.yukle metreden yakına gelince ornek.js bu dosyayı dinamik içe aktarır;
// parçalar kareler arasında sırayla kurulur (kare donmaz), oyuncu uzaklaşınca (TENDUREK.birak) hepsi silinir. Uzaktan görünen kaba dağ sahne.js'te.
// Parça sözleşmesi: export function kur(T) → { grup?, guncelle?(dt, D), birak?() }   (Promise de olabilir)
//   T: { ctx, sahne, zemin, mobil, maxAniso, h (Float32 306×306), lav(x, z) 0..1 lav payı, ortu(x, z) WorldCover sınıfı, egim(x, z) tan, yolUzak(x, z) m, yollar, patikalar, uzakAg, parca: { ad: parçanın kendisi } }
//   D: { kx, ky, kz kamera · px, pz, py oyuncu · kip · gece 0..1 · kar 0..1 · saat · t sn · uzak (oyuncunun zirveye uzaklığı, m) }
import * as THREE from './lib/three.module.js';
import { TENDUREK, TENDUREK_KUTU, izgaraOku, yolUzaklikKur } from './tendurek-yer.js';
import { HAVA_U } from './stiller/ortak.js';

export const PARCALAR = ['krater', 'arazi', 'kaya', 'gol', 'buhar', 'kamp', 'yol', 'gorev']; // kuruluş sırası: krater önce (zemin.y'yi inceltir, arazide delik ister)
const YUKLE = { krater: () => import('./tendurek-krater.js'), arazi: () => import('./tendurek-arazi.js'), kaya: () => import('./tendurek-kaya.js'), gol: () => import('./tendurek-gol.js'), buhar: () => import('./tendurek-buhar.js'), kamp: () => import('./tendurek-kamp.js'), yol: () => import('./tendurek-yol.js'), gorev: () => import('./tendurek-gorev.js') };
let _veri = null;
export const tendurekVeri = (url = (d) => 'veri/' + d) => (_veri ??= Promise.all([
  fetch(url('tendurek-lav.bin')).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null), fetch(url('tendurek-ortu.bin')).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null), fetch(url('tendurek-yol.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null)])
  .then(([l, o, y]) => ({ lav: l ? new Uint8Array(l) : null, ortu: o ? new Uint8Array(o) : null, yol: y ?? { yollar: [], patikalar: [] } })));

export function ortakKur(ek, V) { // T'nin ortak yanı (stüdyo da kullanır)
  const { zemin } = ek, b = TENDUREK_KUTU, ortu = (x, z) => { const o = V.ortu; return o ? o[Math.min(b.nz - 1, Math.max(0, Math.round((z - b.z0) / b.dz))) * b.nx + Math.min(b.nx - 1, Math.max(0, Math.round((x - b.x0) / b.dx)))] : 30; };
  const yolUzak = yolUzaklikKur([...V.yol.yollar, ...V.yol.patikalar]);
  return { ...ek, ortu, yolUzak, yollar: V.yol.yollar, patikalar: V.yol.patikalar, duraklar: V.yol.duraklar ?? null, parca: {},
    lav: (x, z) => (V.lav ? izgaraOku(V.lav, x, z) / 255 : ortu(x, z) === 60 ? 0.8 : 0),
    egim: (x, z, d = 6) => Math.hypot(zemin.y(x + d, z) - zemin.y(x - d, z), zemin.y(x, z + d) - zemin.y(x, z - d)) / (2 * d) };
}

export async function tendurekKur(ctx, { sahne, zemin, mobil = false, maxAniso = 4, uzakAg = null }) {
  const V = await tendurekVeri(), iz = zemin.ekler?.find((e) => e.ad === 'tendurek'), grup = new THREE.Group(); grup.name = 'tendurek'; sahne.add(grup);
  const T = ortakKur({ ctx, sahne, zemin, mobil, maxAniso, h: iz?.h ?? null, uzakAg }, V), nefes = () => new Promise((r) => setTimeout(r, 0)), D = { t: 0 }; let silindi = false, hazir = false;
  const sureler = {}, birak = () => { if (silindi) return; silindi = true; for (const p of Object.values(T.parca)) { try { p.birak?.(); } catch (h) { console.warn('tendürek bırakma', h); } p.grup?.removeFromParent(); } grup.removeFromParent(); };
  const kurulum = (async () => { for (const ad of PARCALAR) { await nefes(); if (silindi) return; try { const m = await YUKLE[ad](), t0 = performance.now(), p = await m.kur(T); sureler[ad] = Math.round(performance.now() - t0); if (silindi) { p?.birak?.(); return; } T.parca[ad] = p ?? {}; if (p?.grup) { p.grup.name ||= 'tendurek_' + ad; grup.add(p.grup); } } catch (h) { console.error(`tendürek ${ad} kurulamadı`, h); } } hazir = true; console.info('tendürek kuruldu (ms)', JSON.stringify(sureler)); })();
  return { grup, T, kurulum, birak, get hazir() { return hazir; }, get silindi() { return silindi; },
    guncelle(dt, k, kamera, gece = 0, saat = 12) {
      if (silindi) return; const uzak = Math.hypot(k.x - TENDUREK.x, k.z - TENDUREK.z); if (uzak > TENDUREK.birak) return birak();
      D.t += dt; Object.assign(D, { kx: kamera.position.x, ky: kamera.position.y, kz: kamera.position.z, px: k.x, pz: k.z, py: k.y ?? 0, kip: ctx.kip?.aktifAd ?? 'arac', gece, saat, uzak, kar: HAVA_U.kar?.value ?? 0 });
      for (const p of Object.values(T.parca)) p.guncelle?.(dt, D);
    } };
}
