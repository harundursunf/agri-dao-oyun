// İş ve görev geçişleri: tarayıcısız, ~15 sn. Oyunun kendi modülleri (taksi.js, gorevler.js, meslek-ortak.js rotaTakipKur) ilçenin gerçek yol ağında yürütülür.
//   node araclar/is-gecis-dene.mjs [ilçe=diyadin]     hata varsa çıkış kodu 1
// Bakılanlar: iş tahtası (is-noktasi.js) çay servisinde eldeki işi sormadan silmesin · bırakılan yolcunun geometrisi ve iskeleti geri verilsin · yolsuz yerde trafik boşuna aranmasın · kapanan vardiyada ya da araçtan inince yolcu binmesin, iki yolcu birden binmesin · koşulu tutmayan görev eldekini bozmasın · yanlış yola girince rota yenilensin
const { dunyaKurNode } = await import('./diyadin-dunya.mjs');
const ilce = process.argv[2] ?? 'diyadin', D = await dunyaKurNode({ ilce, koyler: false, yapilar: ilce === 'diyadin' }), { V, d, ctx, yolAgi } = D;
const { taksiKur } = await import('../ornek/taksi.js'), { gorevYoneticisiKur, GOREV_HEPSI: GOREV_LISTE } = await import('../ornek/gorevler.js'), { rotaTakipKur } = await import('../ornek/meslek-ortak.js'), { IsYoneticisi } = await import('../ornek/is.js');
let hata = 0; const bak = (ad, ok, ek = '') => { if (!ok) hata++; console.log(`${ok ? '  tamam' : '✗ HATA '} ${ad}${ek ? ` · ${ek}` : ''}`); };
const ac = (p) => { const L = []; for (let i = 0; i < p.length; i += 2) L.push([p[i], p[i + 1]]); return L; };
// başlangıç: kasabanın ortasına en yakın uzun sokak; araba şeridin üstünde, yola paralel
const M = [V.sehir.binalar.reduce((a, b) => a + b.p[0], 0) / V.sehir.binalar.length, V.sehir.binalar.reduce((a, b) => a + b.p[1], 0) / V.sehir.binalar.length];
const yol = V.sehir.yollar.filter((y) => ['ana', 'ara', 'sokak'].includes(y.s) && !y.k && y.p.length >= 4 && Math.hypot(y.p[2] - y.p[0], y.p[3] - y.p[1]) > 30).sort((a, b) => Math.hypot(a.p[0] - M[0], a.p[1] - M[1]) - Math.hypot(b.p[0] - M[0], b.p[1] - M[1]))[0], [A, B] = ac(yol.p);
const s = { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, yon: Math.atan2(B[0] - A[0], B[1] - A[1]), hiz: 0, yawHiz: 0, sonDarbe: 0, oz: { guc: 60, ilkIvme: 4 } }, bas = [s.x, s.z];
Object.assign(ctx.d, { surus: s, araba: { tur: 'taksi', model: {}, grup: new D.THREE.Group() } }); ctx.kip = { aktifAd: 'arac', konum: () => ({ x: s.x, y: 0, z: s.z, hiz: s.hiz }), gec: (ad) => { ctx.kip.aktifAd = ad; } };
let kazanc = 0; ctx.ekonomi = { kazan: (n) => { kazanc += n; }, kilitBildir: () => true }; const soz = [], bildir = (y) => soz.push(y);

console.log(`${ilce} · taksi (${s.x.toFixed(0)}, ${s.z.toFixed(0)})`);
{ const T = taksiKur(ctx, { sehir: V.sehir, yerler: V.yerler, bildir }), kos = (sn) => { for (let i = 0; i < sn * 30; i++) T.guncelle(1 / 30); }, D_ = () => T.durum(), say = (a) => D_().musteri.filter((m) => m.durum === a).length;
  const yeni = () => { T.birak(); ctx.kip.aktifAd = 'arac'; s.hiz = 0; T.vardiyaAc(); T.guncelle(1 / 30); };
  yeni(); T.musteriYanina(); kos(0.3); bak('yolcu kapıya yürüyor', say('biniyor') === 1); T.birak(); T.vardiyaKapat(); kos(10); bak('kapanan vardiyada sefer başlamıyor', !D_().sefer && !say('arabada'), D_().sefer ? `sefer: ${D_().sefer.hedef.ad}` : '');
  yeni(); kos(0.3); ctx.kip.aktifAd = 'yaya'; kos(10); bak('taksiden inince yolcu binmiyor', !D_().sefer); ctx.kip.aktifAd = 'arac'; kos(10); bak('taksiye dönünce yolcu biniyor', !!D_().sefer && say('arabada') === 1);
  yeni(); T.musteriYanina(); s.x += 0.6; T.musteriYanina(); s.x -= 0.6; kos(12); bak('iki yolcu yan yana: biri biniyor, öbürü bekliyor', !!D_().sefer && say('arabada') === 1, `arabada ${say('arabada')}, bekleyen ${say('bekliyor')}`);
  const h = D_().sefer?.hedef; if (h) { kazanc = 0; [s.x, s.z] = [h.x, h.z]; kos(0.2); bak('hedefte sefer bitiyor, para geliyor', !D_().sefer && kazanc > 0, `${kazanc} ₺`); } [s.x, s.z] = bas; T.birak(); T.vardiyaKapat();
}
console.log('görevler');
{ const isler = new IsYoneticisi(d, { yollar: [...V.sehir.yollar, ...(V.sehir.altYollar ?? [])], tohum: 7 }), zaman = { saat: 10 }, G = gorevYoneticisiKur(ctx, { isler, zaman, bildir }), kok = ctx.sahne.getObjectByName('gorev_nesneleri'); ctx.gorevler = G; isler.tarif = yolAgi;
  bak('taksi görevi başlıyor', G.baslat('taksi') && G.aktif?.id === 'taksi' && kok.children.length === 1); const yolcu = G.aktif.yolcu.grup, eski = G.aktif;
  bak('saati geçmiş ekmek görevi başlamıyor', G.baslat('ekmek') === false); bak('… eldeki görev ve yolcusu duruyor', G.aktif === eski && yolcu.parent === kok);
  G.iptal(); bak('iptal edilen görevin yolcusu kalkıyor', !G.aktif && !kok.children.length);
  const kurye = { asama: 'teslim' }; isler.etkin = kurye; G.baslat('ekmek'); bak('başlamayan görev kurye işini silmiyor', isler.etkin === kurye); G.baslat('yok-boyle'); bak('bilinmeyen görev kurye işini silmiyor', isler.etkin === kurye);
  if (GOREV_LISTE.some((g) => g.id === 'balonTur')) { ctx.ekonomi.kilitBildir = () => false; G.baslat('balonTur'); bak('kilitli görev kurye işini silmiyor', isler.etkin === kurye); ctx.ekonomi.kilitBildir = () => true; }
  zaman.saat = 7; bak('sabah ekmek görevi başlıyor, kurye kapanıyor', G.baslat('ekmek') && G.aktif.id === 'ekmek' && !isler.etkin);
  G.baslat('taksi'); bak('görevden göreve geçiş: tek görev, tek yolcu', G.aktif.id === 'taksi' && kok.children.length === 1); G.baslat('cay'); bak('taksiden çaya geçiş: yolcu kalmıyor', G.aktif.id === 'cay' && !kok.children.length); G.iptal();
  // görev yolcusu: iptalde ve görev değişince geometri ile iskelet bir kez bırakılır
  { let kur = 0, birak = 0; const izle = () => kok.traverse((o) => { if (o.isSkinnedMesh && !o.__izle) { o.__izle = 1; kur++; o.geometry.addEventListener('dispose', () => birak++); } }); for (let i = 0; i < 4; i++) { G.baslat('taksi'); izle(); if (i % 2) G.iptal(); } G.iptal(); bak('bırakılan yolcunun geometrisi geri veriliyor', kur === 4 && birak === 4, `${kur} kuruldu, ${birak} bırakıldı`); }
  // iş tahtası: gerçek tıklama yolu (sahte belge); ilk basış sorar, eldeki iş durur; ikincisi başlatır
  { const { isNoktalariKur } = await import('../ornek/is-noktasi.js'), eskiKur = document.createElement; let tikla = null; document.createElement = (...a) => { const e = eskiKur(...a); e.addEventListener = (t, f) => { if (t === 'click') tikla = f; }; return e; };
    ctx.etkilesim ??= { ekle: () => 1, sil() {} }; const eko = ctx.ekonomi; ctx.ekonomi = { ...eko, isAcikMi: () => true, para: () => 0, fiyat: () => 0, ad: () => '', isMesaji: () => null }; ctx.kip.aktifAd = 'yaya';
    const T = isNoktalariKur(ctx, { sahne: ctx.sahne, zemin: ctx.zemin, bildir }); T.ekle({ id: 'dene', tur: 'kasaba', ad: 'Çay ocağı', x: s.x, z: s.z, isler: ['cay'] }); T.ac('dene'); document.createElement = eskiKur;
    const dugme = () => ({ dataset: { bas: 'cay' }, textContent: 'Başla' }), bas_ = (b) => tikla({ target: { closest: (q) => (q === '[data-bas]' ? b : null) } });
    G.baslat('taksi'); const once = G.aktif; let b = dugme(); bas_(b); bak('tahta: taksi görevi varken ilk basış soruyor, görev duruyor', G.aktif === once && /bırakılır/.test(b.textContent), b.textContent); T.kapat(); bak('tahta: onay vermeden kapatınca görev duruyor', G.aktif === once); T.ac('dene'); b = dugme(); bas_(b); bak('tahta: yeniden açılınca yine soruyor', G.aktif === once); bas_(b); bak('tahta: ikinci basış çayı başlatıyor', G.aktif?.id === 'cay'); G.iptal();
    const k2 = { asama: 'teslim' }; isler.etkin = k2; T.ac('dene'); b = dugme(); bas_(b); bak('tahta: kurye işi varken ilk basış soruyor', isler.etkin === k2 && !G.aktif, b.textContent); bas_(b); bak('tahta: onaydan sonra kurye kapanıyor, çay başlıyor', !isler.etkin && G.aktif?.id === 'cay'); G.iptal(); T.ac('dene'); b = dugme(); bas_(b); bak('tahta: elde iş yokken tek basış yeter', G.aktif?.id === 'cay'); G.iptal(); T.kapat(); ctx.ekonomi = eko; ctx.kip.aktifAd = 'arac'; }
  // baştan sona: hedeften hedefe giderek her görev bitiyor mu
  for (const id of ['taksi', 'cay', 'ekmek']) { ctx.kip.aktifAd = 'arac'; if (!G.baslat(id)) { bak(`${id} bitiyor`, false, 'başlamadı'); continue; } if (id !== 'cay') ctx.kip.aktifAd = 'arac'; let n = 0; const yer = []; while (G.aktif && n++ < 12) { const q = G.hedef(); yer.push(q.ad); for (let i = 0; i < 5 && G.aktif; i++) G.guncelle(0.1, { x: q.x, z: q.z, y: 0, hiz: 0 }); } bak(`${id} baştan sona bitiyor`, !G.aktif && G.tamamlandiMi(id), yer.join(' → ')); if (G.aktif) G.iptal(); }
}
console.log('trafik');
{ const { trafikKur } = await import('../ornek/trafik.js'), { YolAgi } = await import('../ornek/yolbul.js'), ag = new YolAgi(V.sehir.yollar.filter((y) => !y.kaldir)), T = trafikKur(ctx.sahne, ag, ctx.zemin, { adet: 8, mobil: true }), kova = ag.kova, al = kova.get; let say = 0; kova.get = function (k) { say++; return al.call(this, k); };
  const gor = () => T.araclar.filter((a) => a.grup.visible).length, kos = (n, x, z) => { say = 0; for (let i = 0; i < n; i++) T.guncelle(1 / 30, { x, y: 0, z }, null, false); return say; };
  let bosYer = null; const { x0, z0, x1, z1 } = ctx.zemin.yakin; for (let x = x0 + 700; x < x1 - 700 && !bosYer; x += 200) for (let z = z0 + 700; z < z1 - 700; z += 200) if (ag.dugum.every((q) => Math.hypot(q[0] - x, q[1] - z) > 700)) { bosYer = [x, z]; break; }
  kos(60, ...bas); bak('kasabada trafik var', gor() > 0, `${gor()} araç`);
  if (bosYer) { const n = kos(30, ...bosYer); bak('yolsuz yerde bir saniyede en çok bir iki arama', n <= 800 && !gor(), `${n} göz (${bosYer.map(Math.round)}), ${gor()} araç`); kos(10, ...bas); bak('yola dönünce trafik hemen geliyor', gor() > 0, `${gor()} araç`); } else console.log('  (yolsuz yer bulunamadı)');
  kova.get = al; }
console.log('iş rotası');
{ let hesap = 0; const say = { yolAgi: { get surum() { return yolAgi.surum; }, rota: (...a) => { hesap++; return yolAgi.rota(...a); } } }, dugum = ac(V.sehir.yollar.flatMap((y) => (y.s === 'yaya' ? [] : y.p.slice(0, 2)))).sort((a, b) => Math.hypot(b[0] - bas[0], b[1] - bas[1]) - Math.hypot(a[0] - bas[0], a[1] - bas[1]));
  const H = dugum.find((q) => (yolAgi.rota(...bas, ...q)?.noktalar.length ?? 0) > 12); const R = yolAgi.rota(...bas, ...H).noktalar, L = R.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - R[i][0], q[1] - R[i][1]), 0);
  for (const mobil of [false, true]) { const ad = mobil ? 'telefon' : 'masaüstü';
    { hesap = 0; const r = rotaTakipKur(say, { mobil }); let artan = 0, git = 0, ucak = 0; r.guncelle(1 / 30, ...bas, ...H); const ilk = r.kalan(); // rota boyunca 14 m/sn
      for (let i = 1; i < R.length; i++) { const u = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]), n = Math.max(1, Math.ceil(u / 0.5)); for (let k = 1; k <= n; k++) { const x = R[i - 1][0] + ((R[i][0] - R[i - 1][0]) * k) / n, z = R[i - 1][1] + ((R[i][1] - R[i - 1][1]) * k) / n; r.guncelle(1 / 28, x, z, ...H); git += u / n; if (r.kalan() > L - git + 12) artan++; const P = r.noktalar; if (P[0][0] !== x || P[P.length - 1][0] !== H[0]) ucak++; } }
      bak(`${ad}: rotada giderken yeniden hesap yok, kalan yol azalıyor`, hesap === 1 && artan < 5 && !ucak && ilk < L + 2 && ilk > L * 0.8 && r.kalan() < 2, `${(L / 1000).toFixed(1)} km, hesap ${hesap}, fazla gösterilen ${artan}, ilk ${ilk.toFixed(0)} m, son ${r.kalan().toFixed(0)} m`); }
    { hesap = 0; const r = rotaTakipKur(say, { mobil }), i0 = 5, a = R[i0], b = R[i0 + 1], g = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / g, nz = (b[0] - a[0]) / g; r.guncelle(1 / 30, ...bas, ...H); let enCok = 0; // yola dik uzaklaş: 14 m/sn, 25 sn
      for (let k = 0; k <= 25 * 30; k++) { const m = (k / 30) * 14; r.guncelle(1 / 30, a[0] + nx * m, a[1] + nz * m, ...H); } bak(`${ad}: rotadan sapınca yenileniyor`, hesap >= 2 && hesap <= 9, `25 sn'de ${hesap} hesap`); const once = hesap; for (let k = 0; k < 60 * 30; k++) r.guncelle(1 / 30, a[0] + nx * 351, a[1] + nz * 351, ...H); bak(`${ad}: sapıp durunca yinelenmiyor`, hesap - once <= 1, `60 sn'de ${hesap - once} hesap`); }
  }
  { let surum = 1, var_ = false; const r = rotaTakipKur({ yolAgi: { get surum() { return surum; }, rota: (...a) => (var_ ? yolAgi.rota(...a) : null) } }); r.guncelle(0.1, ...bas, ...H); const duz = r.noktalar.length; var_ = true; surum = 2; for (let i = 0; i < 40; i++) r.guncelle(0.1, ...bas, ...H); bak('yol ağı sonradan gelince düz çizgi rotaya dönüyor', duz === 2 && r.noktalar.length > 5); }
}
console.log(hata ? `TOPLAM ${hata} HATA` : 'TOPLAM: sorun yok'); process.exit(hata ? 1 : 0);
