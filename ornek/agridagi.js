// Ağrı Dağı bölgesi (Büyük Ağrı, Küçük Ağrı, kuzeydeki uçurum): kurucu. Oyuncu kutuya AGRIDAGI.yukle metreden yakına gelince ornek.js bu dosyayla ayrıntıyı kurar;
// parçalar kareler arasında sırayla kurulur (kare donmaz), oyuncu uzaklaşınca (AGRIDAGI.birak) hepsi silinir ve eski sade dağ (sahne.js arazi_dag) geri gelir.
// Şehirden görünen uzak dağ ayrı: agridagiUzakKur (açılıştan sonra bir kez; agridagi-uzak.js renkleri, agridagi-hava.js uzak bulutu).
// Parça sözleşmesi: export function kur(T) → { grup?, guncelle?(dt, D), birak?() }   (Promise de olabilir)
//   T: { ctx, sahne, zemin, mobil, maxAniso, h (Float32 498×371, veri/dag.bin), renk(x, z) → [r, g, b] 0..1 sRGB (uydudaki gerçek yüzey rengi) ya da null, buz(x, z) 0..1 (yazın kalan kar ve buzul), ortu(x, z) WorldCover sınıfı,
//        egim(x, z) tan, yolUzak(x, z) m, yollar, patikalar, duraklar, V (ham veri: renkResim ImageBitmap | null), uzakAg (arazi_dag ağı), kabaGizle(evet): eski sade dağı gizler/açar, parca: { ad: parçanın kendisi } }
//   D: { kx, ky, kz kamera · px, pz, py oyuncu · kip · gece 0..1 · kar 0..1 · saat · t sn · uzak (oyuncunun zirveye uzaklığı, m) }
import * as THREE from './lib/three.module.js';
import { AGRIDAGI, AGRIDAGI_KUTU, izgaraOku, kutuUzak, yolUzaklikKur, mevsimKari } from './agridagi-yer.js';
import { HAVA_U } from './stiller/ortak.js';

export const PARCALAR = ['arazi', 'buzul', 'ucurum', 'kaya', 'kamp', 'yol', 'hava', 'gorev'];
const YUKLE = { arazi: () => import('./agridagi-arazi.js'), buzul: () => import('./agridagi-buzul.js'), ucurum: () => import('./agridagi-ucurum.js'), kaya: () => import('./agridagi-kaya.js'), kamp: () => import('./agridagi-kamp.js'), yol: () => import('./agridagi-yol.js'), hava: () => import('./agridagi-hava.js'), gorev: () => import('./agridagi-gorev.js') };
let _veri = null;
const ikili = (u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => (b ? new Uint8Array(b) : null)).catch(() => null);
// renk resmi (agridagi-renk.jpg): ilk satır kutunun kuzey kenarı (z0), ilk sütun batı kenarı (x0); kutuyu bütünüyle kaplar
const resimOku = async (u) => { try { const r = await fetch(u); if (!r.ok) return null; const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return { resim: b, w: b.width, h: b.height, p: g.getImageData(0, 0, b.width, b.height).data }; } catch { return null; } };
export const agridagiVeri = (url = (d) => 'veri/' + d) => (_veri ??= Promise.all([resimOku(url('agridagi-renk.jpg')), ikili(url('agridagi-buz.bin')), ikili(url('agridagi-ortu.bin')), fetch(url('agridagi-yol.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null)])
  .then(([renk, buz, ortu, yol]) => ({ renk, buz, ortu, yol: yol ?? { yollar: [], patikalar: [] } })));

export function ortakKur(ek, V) { // T'nin ortak yanı (stüdyo da kullanır)
  const { zemin, uzakAg } = ek, b = AGRIDAGI_KUTU, R = V.renk, gen = b.x1 - b.x0, boy = b.z1 - b.z0;
  const ortu = (x, z) => { const o = V.ortu; return o ? o[Math.min(b.nz - 1, Math.max(0, Math.round((z - b.z0) / b.dz))) * b.nx + Math.min(b.nx - 1, Math.max(0, Math.round((x - b.x0) / b.dx)))] : 30; };
  const renk = (x, z) => { if (!R) return null; const u = Math.min(R.w - 1.001, Math.max(0, ((x - b.x0) / gen) * R.w - 0.5)), v = Math.min(R.h - 1.001, Math.max(0, ((z - b.z0) / boy) * R.h - 0.5)), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, k = (j * R.w + i) * 4, a = R.w * 4, P = R.p; return [0, 1, 2].map((e) => ((P[k + e] * (1 - s) + P[k + 4 + e] * s) * (1 - t) + (P[k + a + e] * (1 - s) + P[k + a + 4 + e] * s) * t) / 255); };
  const yolUzak = yolUzaklikKur([...V.yol.yollar, ...V.yol.patikalar]);
  return { ...ek, V, ortu, renk, yolUzak, yollar: V.yol.yollar, patikalar: V.yol.patikalar, duraklar: V.yol.duraklar ?? null, parca: {},
    buz: (x, z) => (V.buz ? izgaraOku(V.buz, x, z, b) / 255 : Math.min(1, Math.max(0, (zemin.y(x, z) - 4100) / 500))),
    kabaGizle: (evet) => { if (uzakAg) uzakAg.userData.yakinVar = !!evet; },
    egim: (x, z, d = 6) => Math.hypot(zemin.y(x + d, z) - zemin.y(x - d, z), zemin.y(x, z + d) - zemin.y(x, z - d)) / (2 * d) };
}

export async function agridagiKur(ctx, { sahne, zemin, mobil = false, maxAniso = 4, uzakAg = null }) {
  const V = await agridagiVeri(), iz = zemin.ekler?.find((e) => e.ad === 'dag'), grup = new THREE.Group(); grup.name = 'agridagi'; sahne.add(grup);
  const T = ortakKur({ ctx, sahne, zemin, mobil, maxAniso, h: iz?.h ?? null, uzakAg }, V), nefes = () => new Promise((r) => setTimeout(r, 0)), D = { t: 0 }; let silindi = false, hazir = false;
  const sureler = {}, birak = () => { if (silindi) return; silindi = true; for (const p of Object.values(T.parca)) { try { p.birak?.(); } catch (h) { console.warn('ağrı dağı bırakma', h); } p.grup?.removeFromParent(); } T.kabaGizle(false); grup.removeFromParent(); };
  const kurulum = (async () => { for (const ad of PARCALAR) { await nefes(); if (silindi) return; try { const m = await YUKLE[ad](), t0 = performance.now(), p = await m.kur(T); sureler[ad] = Math.round(performance.now() - t0); if (silindi) { p?.birak?.(); return; } T.parca[ad] = p ?? {}; if (p?.grup) { p.grup.name ||= 'agridagi_' + ad; grup.add(p.grup); } } catch (h) { console.error(`ağrı dağı ${ad} kurulamadı`, h); } } hazir = true; console.info('ağrı dağı kuruldu (ms)', JSON.stringify(sureler)); })();
  return { grup, T, kurulum, birak, get hazir() { return hazir; }, get silindi() { return silindi; },
    guncelle(dt, k, kamera, gece = 0, saat = 12) {
      if (silindi) return; if (kutuUzak(k.x, k.z) > AGRIDAGI.birak) return birak();
      D.t += dt; Object.assign(D, { kx: kamera.position.x, ky: kamera.position.y, kz: kamera.position.z, px: k.x, pz: k.z, py: k.y ?? 0, kip: ctx.kip?.aktifAd ?? 'arac', gece, saat, uzak: Math.hypot(k.x - AGRIDAGI.x, k.z - AGRIDAGI.z), kar: HAVA_U.kar?.value ?? 0 });
      for (const p of Object.values(T.parca)) p.guncelle?.(dt, D);
    } };
}

// Şehirden görünen dağ: ek = { sahne, zemin, mobil, ctx, araziDag, dagUzak (yarım çözünürlüklü ağ) } → { guncelle(dt, kamera, gece, saat) }
export async function agridagiUzakKur(ek) {
  const V = await agridagiVeri(), P = []; for (const f of [() => import('./agridagi-uzak.js'), () => import('./agridagi-hava.js')]) { try { const p = await (await f()).uzakKur?.({ ...ek, V }); if (p) P.push(p); } catch (h) { console.warn('ağrı dağı uzak görünüşü', h); } }
  mevsimKari(ek.ctx); let n = 0; // mevsimlik kar sınırı saniyede bir okunur (yakın yüzey de aynı değeri kullanır)
  return { parca: P, guncelle(dt, kamera, gece, saat) { if ((++n & 63) === 0) mevsimKari(ek.ctx); for (const p of P) p.guncelle?.(dt, kamera, gece, saat); } };
}
