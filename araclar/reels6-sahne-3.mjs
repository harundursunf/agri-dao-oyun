// 6. Reels sahneleri, 3. ajan: Ağrı Merkez (r05a Murat Köprüsü, r05b dükkânlı cadde, r10-merkez saat kulesi) ve Eleşkirt (r06a, r06b Çatkösedağ yolunda karda 4x4, arkada Kösedağ sırtları; r10-eleskirt büyük cami).
// Yol çizgileri veriden: köprü, cadde ve kavşak veri/merkez'in oyunda düzeltilmiş hâlinden; Çatkösedağ yolu veri/eleskirt/koyler.json.
import { GUMUS, K, kuK, hava, git, cevre, kamera, onSur, hizVer, gizle, van } from './reels6-ortak.mjs';

// a → b yönünde giden düz yol; bas: a'dan kaç m sonra, serit: yol ortasından sağa kaç m
const yolda = (a, b, bas, serit) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / L, fz = (b[1] - a[1]) / L; return { x: a[0] + fx * bas - fz * serit, z: a[1] + fz * bas + fx * serit, yon: Math.atan2(fx, fz) }; };
// aracın o anki yerine göre dünya noktası [sol, zeminden yükseklik, ileri]: yere çakılı kamera için (kuK zemini ekler)
const N = (k, P, [sol, yuk, il]) => { const fx = Math.sin(P.yon), fz = Math.cos(P.yon); return [k.x + fz * sol + fx * il, yuk, k.z - fx * sol + fz * il]; };
// önümüzdeki şeridi açar: arabanın 12 m arkasından `on` m önüne kadarki trafik başka yere gider, karşı şerit akar; çekim başlayınca yalnız 12 m önü (uzaktaki araba göz önünde kaybolmaz)
const seritAc = (c, P, on, en = 2.4) => c.s.evaluate(([P, on, en]) => { const fx = Math.sin(P.yon), fz = Math.cos(P.yon); window.__hu = 0; window.__once.push(() => {
  const r = window.__oyun.kip === 'arazi' ? window.__arazi.surus : window.__surus, uc = window.__hu > 0 ? 12 : on;
  for (const a of window.__ctx?.trafik?.araclar ?? []) { if (!a.aktif) continue; const dx = a.x - r.x, dz = a.z - r.z, il = dx * fx + dz * fz; if (il > -12 && il < uc && Math.abs(dx * fz - dz * fx) < en) { a.aktif = false; a.grup.visible = false; } }
  if (!(window.__hu > 0)) for (let m = -8; m <= on; m += 7) window.__kirTrafik?.uzaklas?.(r.x + fx * m, r.z + fz * m); }); }, [P, on, en]);
// kaldırıma oyunun kendi yayalarından koyar, hemen yürümeye bırakır: yerler P çizgisine göre [sol, ileri]
const yayaKoy = (c, P, L) => c.s.evaluate(([P, L]) => { const Y = window.__yayalar, fx = Math.sin(P.yon), fz = Math.cos(P.yon); let n = 0; if (!Y?.dogur) return n;
  L.forEach(([sol, il], i) => { const w = Y.dogur({ ad: 'reels' }, P.x + fz * sol + fx * il, P.z - fx * sol + fz * il, P.yon + (i % 2 ? Math.PI : 0)); if (w) { Y.birak(w); n++; } }); return n; }, [P, L]);
// 4x4'ü P'ye koyar: önce yaya gidilir (bölge ve köy karosu yüklenir; şehir arabası ilçedeki başlangıçta kalır, kadraja girmez), sonra araca geçilir
const dortCeker = async (c, P) => { await c.birak(); await c.s.evaluate(async (P) => { await window.__oyun.koyYukle?.(); window.__oyun.testGit(P.x, P.z, 'yaya', P.yon); }, P); await c.kare(16); await c.bekle(2200);
  await c.s.evaluate((P) => { window.__arazi.konumla(P.x, P.z, P.yon); window.__ctx.kip.gec('arazi'); }, P); await c.kare(30); await c.bekle(1200); await c.kare(20); };

// ---- Merkez ----
const KOPRU = yolda([-120.2, 1511.8], [-100.6, 1372.4], 73, 1.9); // Murat Köprüsü'nün kuzeye giden kolu, sağ şerit; su z 1391–1418 arasında, çekim z ≈ 1423'te başlar (daha geride başlarsa kamera kıyıdaki ağaçlara girer)
const CADDE = yolda([69.1, -204.2], [77.3, -256.4], -6, 2.4); // Ağrı - Kağızman Yolu, çarşıdan kuzeye; iki yanda dükkânlı apartmanlar
const KAVSAK = yolda([-209, 79.4], [-228.5, 82.2], 2, 0); // Abide kavşağının kuzey yayı (batıya akar); saat kulesi (-214,5; 94,4)
// ---- Eleşkirt ----
const KOSE = [[-7727.7, -8407.6], [-7710.2, -8308.9]]; // Çatkösedağ köy yolunun 100 m dümdüz parçası, güneye; kuzeyinde Kösedağ sırtları, çevresinde yapı yok
const KA = yolda(...KOSE, 12, 0), KB = yolda(KOSE[1], KOSE[0], 6, -11); // ezilen kar kalıcı: KA yolda güneye, KB yolun 11 m batısında sürülmemiş karda kuzeye (dağa doğru)
const kivril = (t) => 0.8 * Math.sin((t * 2 * Math.PI) / 1.6); // 4x4 çizgide hafif sağa sola: teker yana kayınca daha çok kar savurur

export const SAHNELER = {
  merkez: {
    // araba köprüde; kamera korkuluğun üstünden suyun üstüne açılır ve yükselir, arkada Murat kıvrılır
    r05a: async (c) => { await hava(c, 'acik', 'yaz', 10); await git(c, KOPRU, 'luks', GUMUS); await van(c); await kamera(c, 'Yakın'); await seritAc(c, KOPRU, 60); await hizVer(c, 13); await onSur(c, KOPRU, 15, 32);
      await K(c, { bas: [-6, 2.9, 6], son: [-15.5, 7.2, 1], bak: [0, 0.7, 0.4], bakSon: [2.2, 1.1, 0.4], fov: 56, fovSon: 60, yay: 5 }); await onSur(c, KOPRU, 15, 2);
      return c.kayit('r05a', 1.9, () => c.sur({ ...KOPRU, hiz: 16 })); },
    // kamera arabanın arkasından alçalıp yaklaşır; kurguda ilk 0,70 sn görünür: ilk karede araba, dükkânlar ve kaldırımdakiler kadrajda, hareket sabit hızla başlar
    r05b: async (c) => { await hava(c, 'acik', 'yaz', 10); await git(c, CADDE, 'luks', GUMUS); await van(c); await kamera(c, 'Yakın'); await seritAc(c, CADDE, 38);
      console.log('r05b yaya:', await yayaKoy(c, CADDE, [[-3.5, 13], [-3.7, 18], [-3.4, 19.5], [-3.6, 26], [-3.5, 33], [-3.7, 41], [-3.5, 50], [8.4, 16], [8.3, 21], [8.6, 22.5], [8.4, 30], [8.3, 38], [8.5, 47], [8.4, 57]])); await c.kare(20); /* yayalar noktalı belirir, tamamlansın */ await hizVer(c, 11); await onSur(c, CADDE, 11, 12);
      await K(c, { dogrusal: true, bas: [0.9, 3.1, -9.2], son: [-1.3, 1.2, -4.9], bak: [0.2, 1.4, 6], bakSon: [0.4, 1.6, 10], fov: 60, yay: 5 }); await onSur(c, CADDE, 11, 2);
      return c.kayit('r05b', 1.8, () => c.sur({ ...CADDE, hiz: 12.5 })); },
    // tek konu saat kulesi, alttan; araba kulenin sağında görünür, kemerlerin arkasına girer (kurguda ilk ~0,3 sn)
    'r10-merkez': async (c) => { await hava(c, 'acik', 'yaz', 10); await git(c, KAVSAK, 'luks', GUMUS); await van(c); await kamera(c, 'Yakın'); await seritAc(c, KAVSAK, 25, 7); await hizVer(c, 12); await onSur(c, KAVSAK, 13, 3);
      await kuK(c, { dogrusal: true, bas: [-206.2, 0.9, 105], son: [-208, 1.3, 106.4], bak: [-213.2, 4.6, 93.4], bakSon: [-213.1, 5.2, 93.9], fov: 60 }); await onSur(c, KAVSAK, 13, 2);
      return c.kayit('r10-merkez', 0.6, () => c.sur({ ...KAVSAK, hiz: 13 })); },
  },
  eleskirt: {
    // kamera yere yakın, yavaşça geri çekilir; 4x4 dağın önünden üstümüze gelir (kurguda ilk 1,77 sn)
    r06a: async (c) => { await hava(c, 'acik', 'kis', 13.5); await gizle(c, 'dag_hatti_yol_kenari'); await dortCeker(c, KA); await seritAc(c, KA, 80, 4); const k = await onSur(c, KA, 14, 90);
      await kuK(c, { dogrusal: true, bas: N(k, KA, [-1.7, 0.95, 28]), son: N(k, KA, [-1.3, 1.15, 36]), bak: N(k, KA, [0, 1.3, 1]), bakSon: N(k, KA, [0, 1.3, 29]), fov: 40 }); await onSur(c, KA, 14, 2);
      return c.kayit('r06a', 2.4, () => c.sur({ ...KA, hiz: 14 })); },
    // kamera arka teker hizasında, sol yanda; 4x4 kıvrılarak kar savurur (kurguda ilk 0,87 sn: hız ve savrulma çekimden önce başlar)
    r06b: async (c) => { await hava(c, 'acik', 'kis', 13.5); await gizle(c, 'dag_hatti_yol_kenari'); await dortCeker(c, KB); await onSur(c, KB, 17, 60);
      for (let i = 0; i < 36; i++) { if (i === 33) await K(c, { dogrusal: true, bas: [3.1, 0.75, -4.7], son: [4.3, 1.6, -7.2], bak: [0, 0.9, 1.4], fov: 54, yay: 4 }); await c.sur({ ...KB, hiz: 17, yana: kivril((i - 36) / c.FPS) }); await c.kare(); }
      return c.kayit('r06b', 1.8, (f, u, t) => c.sur({ ...KB, hiz: 17, yana: kivril(t) })); },
    // tek konu büyük cami: karlı kubbe, iki minare, arkada kasaba ve dağ; güneş güneydoğudan iki yüzü birden aydınlatır. Araba kadrajın altında, sokakta kalır
    'r10-eleskirt': async (c) => { await hava(c, 'acik', 'kis', 10); await gizle(c, 'elektrik'); await c.birak(); await cevre(c, 28.7, 152.3); await kamera(c, 'Yakın');
      await kuK(c, { dogrusal: true, bas: [48, 27, 138], son: [43, 25.5, 133], bak: [-20, 8, 78], bakSon: [-20.5, 8.6, 78], fov: 60 }); await c.kare(6); return c.kayit('r10-eleskirt', 0.6); },
  },
};
