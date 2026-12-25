// 6. Reels sahnelerinin ortak yardımcıları (reels6-sahne-*.mjs kullanır). c: reels6-cek.mjs'in verdiği bağlam.
export const GUMUS = '#8b929c'; // tanıtım arabası: her sahnede aynı gümüş Lüks GT ('luks')
export const ileri = (P, m) => ({ ...P, x: P.x + Math.sin(P.yon) * m, z: P.z + Math.cos(P.yon) * m });
export const yonu = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]); // [x, z] → [x, z] yönü
// kamera: { bas, son, bak, bakSon, fov, fovSon, yay, sabit, dunya, dogrusal }; noktalar araca göre [sol, yukarı, ileri] m.
// sabit: çekim başındaki araç yerine çakılı; dunya: noktalar [x, y, z] dünya koordinatı (y deniz düzeyinden, __yy(x, z) zemini verir)
export const K = (c, k) => c.s.evaluate((k) => { window.__K = k; window.__hu = 0; }, k);
export const zemin = (c, x, z) => c.s.evaluate(([x, z]) => window.__yy(x, z), [x, z]);
// dünya kamerası, yükseklikler zeminden: her nokta [x, zemindenYükseklik, z]
export const kuK = async (c, k) => { const y = async (p) => p && [p[0], (await zemin(c, p[0], p[2])) + p[1], p[2]]; return K(c, { ...k, dunya: true, bas: await y(k.bas), son: await y(k.son), bak: await y(k.bak), bakSon: await y(k.bakSon) }); };
export const hava = (c, tur, mevsim, saat) => c.s.evaluate(([t, m, h]) => { window.__temiz(); window.__hava.ayarla(t, { aninda: true, ...(m ? { mevsim: m } : {}) }); window.__saat(h); }, [tur, mevsim, saat]);
export const poz = (c, k) => c.s.evaluate((k) => { window.__poz = k; }, k); // pozlama çarpanı
// aracı (tur, renk) P'ye koyar, çevre yüklensin diye bekler. 4x4 için arazi()
export const git = async (c, P, tur, renk) => { await c.birak(); await c.s.evaluate(([P, tur, renk]) => { if (tur) window.__garaj.aracUygula(tur, renk); window.__oyun.testGit(P.x, P.z, 'arac', P.yon); }, [P, tur, renk]); await c.kare(16); await c.bekle(1200); await c.kare(16); await c.bekle(500); await c.kare(6); };
// araçsız manzara: çevreyi (x, z) için yükler, sonra oyuncuyu ve arabayı kadrajın dışında bırakmak çağırana kalır
export const cevre = async (c, x, z) => { await c.s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'arac', 0), [x, z]); await c.kare(16); await c.bekle(1800); await c.kare(20); await c.bekle(500); await c.kare(6); };
export const kamera = async (c, ad) => { for (let i = 0; i < 9; i++) { if (await c.s.evaluate(() => window.__kameraAd()) === ad) return; await c.s.keyboard.press('KeyC'); await c.kare(4); } throw new Error('kamera bulunamadı: ' + ad); }; // 'Yakın' | 'Kabin' …
export const onSur = async (c, P, hiz, n) => { let k; for (let i = 0; i < n; i++) { k = await c.sur({ ...P, hiz }); await c.kare(); } return k; }; // çekimden önce hızlan
export const hizVer = (c, v) => c.s.evaluate((v) => { window.__surus.hiz = v; }, v);
export const gizle = (c, ad) => c.s.evaluate((ad) => { window.__once.push(() => { const g = window.__sahne.getObjectByName(ad); if (g) g.visible = false; }); }, ad); // ör. 'dag_hatti_yol_kenari' (yakından simsiyah çalı)
// güneş gölgesi: oyunun ayarı (2048, normalBias 0.6, bias -0.0004 × 1500 m) gölgeyi 60'ar cm kaydırır, arabanın altı boş kalır ve araba havada görünür.
// Çekimde harita incedir (280 m / 8192 = 3,4 cm), kayma 5 cm'ye iner. Yalnız ayar değişir: ışık eklenmez, oyun dosyası aynı kalır
export const golge = (c, boy = 8192, normal = 0.05, sapma = -0.00003) => c.s.evaluate(([boy, normal, sapma]) => {
  let g; window.__sahne.traverse((o) => { if (o.isDirectionalLight && o.castShadow) g ??= o; }); if (!g) throw new Error('gölge veren güneş bulunamadı');
  const G = g.shadow; if (G.mapSize.x !== boy) { G.mapSize.set(boy, boy); G.map?.depthTexture?.dispose(); G.map?.dispose(); G.map = null; } G.normalBias = normal; G.bias = sapma;
  return `gölge ${boy}, normal ${normal}, sapma ${sapma}, yarı en ${G.camera.right} m, kart sınırı ${window.__ctx.renderer.capabilities.maxTextureSize}`;
}, [boy, normal, sapma]);
// beyaz aile vanı (ornek/arac-ailevan.js; garajda henüz yok, yalnız dış gövde: camları koyu, yakın çekime girmez). git(c, P, 'luks', …) ardından çağrılır:
// Lüks GT'nin görünüşü yerine geçer, sürüş aynı kalır; sonraki git() eski düzene döner. Plaka malzemesi eski arabadan alınır
export const VAN_BEYAZ = '#d3d6d8'; // daha açığı güneşte düz beyaza yanıyor
export const van = async (c, renk = VAN_BEYAZ) => { const y = await c.s.evaluate(async (renk) => {
  const { ailevanOlustur } = await import('/arac-ailevan.js'), A = window.__araba, eski = A.model; eski.plakaAyarla('04 AV 014');
  const pm = eski.grup.getObjectByName('luks_plaka')?.material, m = ailevanOlustur({ dis: true, renk, ...(pm ? { plakaMalzemesi: () => pm } : {}) });
  A.grup.remove(eski.grup); A.grup.add(m.grup); A.tekerler.splice(0, A.tekerler.length, ...m.tekerler); A.onlar.splice(0, A.onlar.length, ...m.onlar);
  A.tekerYaricap = m.tekerYaricap; A.renkAyarla = m.renkAyarla.bind(m); A.plakaAyarla = m.plakaAyarla.bind(m); A.model = m; window.__ctx.isiklar?.aracDegisti(); return `van takıldı, plaka ${pm ? 'var' : 'YOK'}`;
}, renk); await c.kare(8); await c.bekle(400); await c.kare(4); console.log(y); };
// park etmiş arabalar (ornek/arac-kalabalik.js) kamera ilerledikçe tek kare yok oluyordu: araç listesi yenilenince konumlar bir sonraki karenin başında karta gider,
// kaç araç çizileceği ise saydam gölge lekesi çizilirken, yani arabalardan SONRA değişir. Burada sayı kare çizilmeden önce uygulanır (oyun dosyası aynı).
export const parkDuzelt = (c) => c.s.evaluate(() => {
  const S = window.__sahne, L = new Map(), once = S.onBeforeRender, yer = (x, z) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1] } }); let n = 0; window.__parkAtlama = 0; window.__parkSabit = null;
  const topla = (g) => g.yakin.reduce((t, a) => t + a.count, 0), tara = () => S.traverse((o) => {
    if (!o.isInstancedMesh || !/_govde$/.test(o.name) || L.has(o)) return; const ad = o.name.slice(0, -6), K = o.parent?.children ?? [], uzak = K.find((q) => q.name === ad + '_kabuk'); if (!uzak) return;
    const g = { ad, leke: o, uzak, yakin: K.filter((q) => q.name.startsWith(ad + '_yakin_')), giden: /^(trafik|dolmus)/.test(ad), asil: o.onBeforeRender, son: null, uR: null, nUzak: 0 }, uz = uzak.onBeforeRender; L.set(o, g);
    o.onBeforeRender = (r, s, kam, geo, mal, gr) => { if (mal?.isMeshNormalMaterial) return g.asil.call(o, r, s, kam, geo, mal, gr); const P = !g.giden && window.__parkSabit, e = kam.matrixWorld.elements; g.son = P ? [P.x, P.z] : [e[12], e[14]];
      const once2 = topla(g); g.asil.call(o, r, s, yer(...g.son), geo, mal, gr); if (topla(g) !== once2) window.__parkAtlama++; };
    uzak.onBeforeRender = (...a) => { uz.apply(uzak, a); if (window.__parkSabit && !g.giden && g.sabit && !a[4]?.isMeshNormalMaterial) uzak.count = g.nUzak; };
  });
  S.onBeforeRender = function (r, s, kam, hedef) { once.call(this, r, s, kam, hedef); if (n++ % 30 === 0) tara();
    for (const g of L.values()) { if (!g.son || g.giden) continue; for (let i = 0; i < 2; i++) g.asil.call(g.leke, r, s, yer(...g.son), g.leke.geometry, g.leke.material); // bekleyen sayılar; aynı yer verildiği için liste yeniden kurulmaz (kurulursa ikinci çağrı onu da uygular)
      // __parkSabit {x, z}: liste bu noktaya göre bir kez kurulur; çevresindeki arabalar hep ayrıntılı, uzaktakiler hep kabuk çizilir: çekimde biçim değişmez
      const mal = [...g.yakin.slice(0, 1), g.uzak].map((q) => r.properties.get(q.material).uniforms); g.sabit = !!window.__parkSabit && mal.every((q) => q?.uAkR);
      if (g.sabit) { g.uR ??= mal[1].uAkR; mal[0].uAkR = { value: 1e5 }; mal[1].uAkR = { value: -1e5 }; const y = topla(g); g.uzak.onBeforeShadow(); g.nUzak = Math.max(0, g.uzak.count - y); g.nYakin = y; }
      else if (g.uR && !window.__parkSabit) { for (const q of mal) if (q?.uAkR) q.uAkR = g.uR; g.uR = null; } } };
  window.__parkBilgi = () => `park: ${[...L.values()].filter((g) => !g.giden).map((g) => `${g.ad} ${g.sabit ? `sabit, yakın ${g.nYakin} uzak ${g.nUzak}` : 'serbest'}`).join(', ') || 'yok'}; tek kare atlama ${window.__parkAtlama}`;
});
export const parkSabit = async (c, x, z) => { await c.s.evaluate(([x, z]) => { window.__parkSabit = { x, z }; }, [x, z]); for (let i = 0; i < 6; i++) { await c.kare(4); await c.bekle(200); } await c.s.evaluate(() => { window.__parkAtlama = 0; }); };
export const parkBirak = async (c) => { const y = await c.s.evaluate(() => { const y = window.__parkBilgi(); window.__parkSabit = null; return y; }); await c.kare(2); return y; };
