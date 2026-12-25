// Otobüs seferi (ornek/otobus-sefer.js) tarayıcısız denemesi: node araclar/agir-sefer-dene.mjs [hepsi | hesap | olc]
//   hesap: yalnız saf hesap (plan, kapılar, ücret, memnuniyet, kayıt); saniye sürer.
//   hepsi: + her ilçenin gerçek yol ağıyla peron yeri ve yol uzunluğu tablosu, + ağda sürülen iki sefer (Ağrı → Hamur → Tutak firma otobüsüyle ve yolun
//          kalanı geçilerek; Doğubayazıt → Diyadin → Taşlıçay kendi otobüsüyle baştan sona), ilçe geçişi gerçek ilceKapisi ve sessionStorage ile. ~1 dakika, sırayla 8 alt işlem.
//   olc: dosyaya yazılacak YOL_M tablosunu basar (kapı ya da peron yeri değişince).
import './ilce-uc.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const BU = fileURLToPath(import.meta.url), ORNEK = path.join(path.dirname(BU), '../ornek/'), kip = process.argv[2] ?? 'hepsi';
let kotu = 0; const ol = (ad, ok, ek = '') => { if (!ok) kotu++; if (!ok || ek !== '') console.log(ok ? 'TAMAM' : 'HATA ', ad, ek); };

// ---- sahte tarayıcı ----
const bos = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : bos()), set: () => true, apply: () => bos() });
const dinleyen = {}, ogeler = [];
const oge = () => { const e = { width: 1, height: 1, style: {}, innerHTML: '', getContext: () => bos(), appendChild() {}, addEventListener(t, f) { (e['on_' + t] ??= []).push(f); } }; ogeler.push(e); return e; };
const depoYap = (ilk = {}) => { const m = new Map(Object.entries(ilk)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), hepsi: () => Object.fromEntries(m) }; };
globalThis.document = { createElement: oge, body: oge() };
const kur = (ilce, oturum = {}, yerel = {}) => {
  globalThis.sessionStorage = depoYap(oturum); globalThis.localStorage = depoYap(yerel); let gidilen = null;
  globalThis.location = { search: '?ilce=' + ilce, href: 'http://localhost/?ilce=' + ilce, replace: (u) => { for (const f of dinleyen.pagehide ?? []) f(); gidilen = String(u); }, reload() {}, gidilen: () => gidilen };
  globalThis.addEventListener = (t, f) => (dinleyen[t] ??= []).push(f); globalThis.window = globalThis;
};

// ================= alt işlem: bir ilçe =================
if (kip === '--ilce') {
  const [, , , ilce, girdiHam] = process.argv, girdi = JSON.parse(girdiHam ?? '{}'); kur(ilce, girdi.oturum, girdi.yerel);
  const oku = (f) => fs.readFileSync(String(f).startsWith('file:') ? new URL(f) : path.join(ORNEK, String(f)));
  globalThis.fetch = async (f) => { let b; try { b = oku(f); } catch { return { ok: false, json: async () => { throw new Error('yok ' + f); }, arrayBuffer: async () => null }; } return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
  const al = (f) => import(pathToFileURL(path.join(ORNEK, f))), I = await al('ilce.js'), M = await al('mahalle.js'), Y = await al('yol-agi.js'), O = await al('otobus-sefer.js'), THREE = await al('lib/three.module.js');
  const sehir = JSON.parse(oku(I.VERI + 'sehir.json')), meta = JSON.parse(oku(I.VERI + 'meta.json')), kayit = [];
  M.mahalleVeriHazirla(sehir, {}, await M.mahalleleriYukle(async (y) => { try { return JSON.parse(oku(y)); } catch { return null; } })); await I.ilceYapiVeri(sehir, meta.yakin, null);
  const H = 40, kova = new Map(); for (const b of sehir.binalar) { if (!(b.p?.length >= 6) || b.kaldir) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]); } for (let a = Math.floor(x0 / H); a <= Math.floor(x1 / H); a++) for (let c = Math.floor(z0 / H); c <= Math.floor(z1 / H); c++) { const k = a + ',' + c; kova.has(k) ? kova.get(k).push(b.p) : kova.set(k, [b.p]); } }
  const ic = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const dizin = { icinde: (x, z) => !!kova.get(Math.floor(x / H) + ',' + Math.floor(z / H))?.some((p) => ic(x, z, p)) };
  (await al('sahne.js')).AYAR.mobil = !!girdi.mobil;
  const s = { x: 0, z: 0, y: 0, yon: 0, hiz: 0, yanalHiz: 0, yawHiz: 0, sonDarbe: 0, yakit: girdi.oturum && !girdi.birak ? 100 : 37 }, araba = { tur: girdi.tur ?? 'sedan', model: { ad: 'ilk' }, grup: new THREE.Group() }, tuslar = new Set(), bildirim = []; let odenen = 0;
  const aracUygula = (tur, renk, plaka) => { araba.tur = tur; araba.model = { ad: tur, renk, plaka, kapi: { x: -1.63, z: 5.67 }, kapiAc(t) { this.kt = t; }, bagajAc(t) { this.bt = t; }, yolcuAyarla(n) { this.n = n; }, hatAyarla(h) { this.hat = h; }, seferAyarla(b) { (globalThis.__kart ??= []).push(b && { ...b }); } }; return true; };
  if (araba.tur === 'otobus') aracUygula('otobus', '#123456', '04 OZ 001');
  const ctx = { sahne: new THREE.Scene(), kamera: { position: new THREE.Vector3() }, zemin: { y: () => 0, yuzeyY: () => 0.4, yayaMi: () => false }, d: { surus: s, araba, dizin }, ses: { kapiSesi() {} }, girdi: { tusuAldi: (k) => tuslar.has(k) }, etk: [], etkilesim: { ekle: (e) => ctx.etk.push(e) },
    kip: { aktifAd: 'arac', gec(a) { this.aktifAd = a; }, konum: () => ctx.yaya ?? s }, ekonomi: { sahipMi: (t) => t === girdi.tur }, nav: { hedefAyarla(h) { ctx.navH = h; } } };
  ctx.yolAgi = Y.yolAgiKur(ctx, { sehir }); await ctx.yolAgi.ilceYukle(); const ag = ctx.yolAgi;
  const uz = (a, b) => { const r = ag.bul(a.x, a.z, b.x, b.z); if (!r) return null; let t = 0; for (let i = 1; i < r.nokta.length; i++) t += Math.hypot(r.nokta[i][0] - r.nokta[i - 1][0], r.nokta[i][1] - r.nokta[i - 1][1]); return t; };

  const { otobusSeferKur } = O, kurSefer = () => otobusSeferKur(ctx, { sehir, bildir: (y) => bildirim.push(y), paraEkle: (t) => { odenen += t; }, aracUygula, seciliArac: () => ({ tur: ctx.secili ?? girdi.tur ?? 'sedan', renk: '#123456', plaka: '04 OZ 001' }) });
  const q0 = kurSefer(); ctx.q = q0; const varis = I.ilceVaris(); if (varis) Object.assign(s, { x: varis.x, z: varis.z, yon: varis.yon });
  let enKare = 0; const kare = (dt = 0.05) => { ctx.kamera.position.set(ctx.yaya?.x ?? s.x, 3, ctx.yaya?.z ?? s.z); const t0 = performance.now(); q0.guncelle(dt); enKare = Math.max(enKare, performance.now() - t0); }; for (let i = 0; i < 4; i++) kare();
  // peron: yaklaşınca kesinleşir
  const Yr = O.peronYeri(ilce); if (!girdi.oturum) Object.assign(s, { x: Yr.x + 60, z: Yr.z }); const eskiX = [s.x, s.z];
  if (!q0.durum()) { kare(); kare(); }
  const p = q0.peron(), sonuc = { ilce, peron: p, yer: Yr, bacak: {}, olcum: {}, kayit, bellek: Math.round(process.memoryUsage().rss / 1e6) };
  const yaz = (ad, ok, ek = '') => kayit.push([ad, !!ok, String(ek)]);
  yaz('peron bulundu', p, p ? `${p.ad} (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) yön ${p.yon.toFixed(2)}, aranan yere ${Math.hypot(p.x - Yr.x, p.z - Yr.z).toFixed(0)} m` : '');
  const yakinYol = sehir.yollar.map((y) => { let e = 1e9; for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], ex = y.p[i] - ax, ez = y.p[i + 1] - az, l = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((p.x - ax) * ex + (p.z - az) * ez) / l)); e = Math.min(e, Math.hypot(ax + ex * t - p.x, az + ez * t - p.z)); } return [e, y]; }).sort((a, b) => a[0] - b[0])[0];
  yaz('peron yolun üstünde', yakinYol[0] <= (yakinYol[1].g ?? 6) / 2, `${yakinYol[1].s} g${yakinYol[1].g} ${yakinYol[1].ad ?? ''} ortasından ${yakinYol[0].toFixed(1)} m`);
  const K = I.ILCELER[ilce].kapilar, yuv = (v) => Math.round(v / 10) * 10;
  for (const a of K) { const g = uz(p, a), v = uz(a.varis, p); sonuc.olcum[a.hedef] = yuv((g + v) / 2); yaz(`${a.hedef} kapısına yol`, g && v, `gidiş ${(g / 1000).toFixed(1)}, dönüş ${(v / 1000).toFixed(1)} km`); for (const b of K) if (a.hedef < b.hedef) sonuc.olcum[[a.hedef, b.hedef].sort().join('>')] = yuv((uz(a.varis, b) + uz(b.varis, a)) / 2); }

  // ---- ağda sür: rota() çizgisini izleyen sürücü ----
  const surTo = (hiz, enCokSn, dur) => { // dur(): bitti mi
    const dt = 0.1; let t = 0; for (; t < enCokSn && !dur(); t += dt) {
      const r = q0.rota(); if (r?.length > 1) { let k = 1; while (k < r.length - 1 && Math.hypot(r[k][0] - s.x, r[k][1] - s.z) < 3) k++; const dx = r[k][0] - s.x, dz = r[k][1] - s.z, L = Math.hypot(dx, dz) || 1, a = Math.min(L, hiz * dt); s.x += (dx / L) * a; s.z += (dz / L) * a; s.yon = Math.atan2(dx, dz); s.hiz = L > 1 ? hiz : 0; if (r.length === 2 && L < 2) s.hiz = 0; }
      kare(dt); I.ilceKapisi(s, ctx.kip.aktifAd, { bildir: (y) => bildirim.push(y), isVar: () => false }); if (surTo.cikti ||= s.gecti) break;
      const kp = q0.durum()?.sonraki ?? ''; if (/sınırı/.test(kp) && r?.length === 2 && Math.hypot(r[1][0] - s.x, r[1][1] - s.z) < 2.5) { const g = I.ILCELER[ilce].kapilar.find((k) => Math.hypot(k.x - r[1][0], k.z - r[1][1]) < 3); if (g) { s.x = g.x + g.yon * 3; kare(dt); I.ilceKapisi(s, 'arac', { bildir: (y) => bildirim.push(y) }); return t; } }
    } return t; };
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), don = (n, dt = 0.05) => { for (let i = 0; i < n; i++) kare(dt); };
  const oyna = girdi.oyna; let hata = null;
  try {
    if (oyna === 'basla') {
      Object.assign(s, { x: p.x + 400, z: p.z }); don(30); // uzaktayken firma otobüsü kurulur
      if (girdi.tur !== 'otobus') { ctx.kip.aktifAd = 'yaya'; ctx.yaya = { x: p.x - 120, z: p.z }; don(20); const e = ctx.etk.find((q) => q.id === 'otobus-firma'); yaz('firma otobüsü görünüyor, F açık', e.kosul(ctx), e.yazi); yaz('F noktası perona yakın', Math.hypot(e.x() - p.x, e.z() - p.z) < 8); yaz('araba firma otobüsünün içinden geçmez', ctx.zemin.engelMi(p.x, p.z) && !ctx.zemin.engelMi(p.x + 20, p.z)); ctx.yaya = { x: e.x(), z: e.z() }; e.eylem(); ctx.yaya = null; yaz('firma otobüsüne bindi', araba.tur === 'otobus' && ctx.kip.aktifAd === 'arac' && Math.hypot(s.x - p.x, s.z - p.z) < 0.1); }
      else { Object.assign(s, { x: p.x, z: p.z, yon: p.yon, hiz: 0 }); }
      don(8); const T = q0._dene.teklif(); yaz('sefer listesi', T?.length >= 2, T?.map((t) => `${t.hedef} ${(t.mesafe / 1000).toFixed(0)} km ${t.yolcu} yolcu`).join(' · ')); const i = T.findIndex((t) => t.hedef === girdi.hedef);
      yaz('kart rakamlı düğmelerle', new RegExp(`data-is="teklif${i}"`).test(ogeler.find((e) => e.id === 'otobusKart')?.innerHTML ?? '')); tuslar.add('Digit' + (i + 1)); kare(); tuslar.clear(); yaz('rakamla sefer başladı', q0.durum()?.asama === 'binis' && q0.durum().hedefIlce === girdi.hedef, JSON.stringify(q0.durum())); const N = q0._dene.sefer().yolcu;
      let t = 0; while (q0.durum()?.asama === 'binis' && t < 120) { kare(0.05); t += 0.05; } yaz('yolcular bindi', q0.durum()?.asama === 'yolda' && q0.durum().yolcu === N && araba.model.n === N, `${N} yolcu, ${t.toFixed(0)} sn, hat "${araba.model.hat}", karakter ${q0._dene.sayi().havuz}`);
      don(40); yaz('kapı ve bagaj kapandı', araba.model.kt === 0 && araba.model.bt === 0); yaz('dolu depoyla kalktı', s.yakit === 100); if (girdi.mobil) yaz('telefonda en çok 6 karakter', q0._dene.sayi().havuz <= 6, q0._dene.sayi().havuz);
    }
    if (oyna) {
      const once = q0.durum(); if (oyna === 'surdur') yaz('sefer öbür ilçede sürüyor', once?.asama === 'yolda' && araba.tur === 'otobus' && araba.model.n === once.yolcu, JSON.stringify({ ...once, hat: araba.model.hat, plaka: araba.model.plaka }));
      if (oyna === 'surdur') yaz('yakıt geri yüklendi', Math.abs(s.yakit - girdi.yakit) < 0.06, s.yakit); s.yakit -= 7.3; sonuc.yakit = s.yakit; let atlandi = 0; const sn = surTo(22, 4000, () => { if (girdi.atla && q0.durum()?.atlanabilir) { atlandi++; const k0 = q0.durum().kalan; q0.atla(); kare(); sonuc.atlama = [k0, q0.durum().kalan]; } return location.gidilen() || q0.durum()?.asama !== 'yolda'; });
      await bekle(120); if (girdi.atla) yaz('yolun kalanı geçildi', atlandi === 1, sonuc.atlama?.map((v) => (v / 1000).toFixed(1) + ' km').join(' → '));
      if (q0.durum()?.asama === 'inis') {
        const N = q0.durum().yolcu; let t = 0; while (q0.durum() && t < 90) { kare(0.05); t += 0.05; } yaz('yolcular indi, ücret ödendi', !q0.durum() && odenen > 0 && q0.tamamlanan === (girdi.tamam ?? 0) + 1, `${N} yolcu ${t.toFixed(0)} sn, ${odenen} ₺, sürüş ${(sn / 60).toFixed(0)} dk · ${bildirim.at(-1)}`);
        yaz('kayıt silindi', !sessionStorage.getItem('agrida_otobus_sefer_v1')); let k = 0; while (!q0._dene.teklif() && k++ < 900) kare(0.05); yaz('dönüş seferi ilk sırada', q0._dene.teklif()?.[0]?.hedef === girdi.donus, q0._dene.teklif()?.map((q) => q.hedef).join(', '));
        if (girdi.tur !== 'otobus') { tuslar.add('KeyX'); kare(); tuslar.clear(); yaz('X: kendi aracı eski yakıtıyla geri geldi', araba.tur === 'sedan' && araba.model.plaka === '04 OZ 001' && s.yakit === 37, bildirim.at(-1)); }
      } else yaz('ilçe kapısından geçildi', !!location.gidilen(), `${location.gidilen()} · ${(sn / 60).toFixed(1)} dk · ${sessionStorage.getItem('agrida_otobus_sefer_v1')}`);
    }
    if (girdi.birak) { // yanaş, başla, bırak; sonra uzakta seferBasla: yol tarifi
      Object.assign(s, { x: p.x, z: p.z, hiz: 0 }); aracUygula('otobus'); let isVar = true; ctx.taksi = { durum: () => ({ sefer: isVar ? {} : null }) }; don(12); yaz('başka iş sürerken sefer açılmaz', !q0._dene.teklif() && q0.seferBasla() === false && !q0.durum(), bildirim.at(-1)); isVar = false; don(12); yaz('iş bitince liste açılır', q0._dene.teklif()?.length > 0); yaz('seferBasla() peronda başlatır', q0.seferBasla() && q0.durum()?.asama === 'binis', q0.durum()?.hedefAd); don(200); tuslar.add('KeyX'); kare(); tuslar.clear(); yaz('kalkmadan bırakınca depo dolu kalmaz', s.yakit === 37); yaz('X: sefer bırakıldı', !q0.durum() && q0._dene.sayi().yuruyen === 0 && odenen === 0, bildirim.at(-1));
      Object.assign(s, { x: p.x + 900, z: p.z }); don(3); yaz('uzakta seferBasla(): yol tarifi', q0.seferBasla() === false && ctx.navH?.ad === p.ad, bildirim.at(-1)); Object.assign(s, { x: p.x, z: p.z }); don(4); yaz('perona varınca kendiliğinden başlar', q0.durum()?.asama === 'binis'); aracUygula('sedan'); don(2); yaz('araç değişince sefer biter', !q0.durum(), bildirim.at(-1));
      s.yakit = 37; ctx.secili = 'sedan'; ctx.ekonomi.sahipMi = () => false; ctx.kip.aktifAd = 'yaya'; ctx.yaya = { x: p.x + 8, z: p.z }; don(3); yaz('seferBasla() peronda yayayken firma otobüsüyle', q0.seferBasla() && araba.tur === 'otobus' && q0._dene.firma() && s.yakit === 100, q0.durum()?.hedefAd); ctx.yaya = null; ctx.kip.aktifAd = 'arac'; const son = araba.model; q0.birak(); don(2); yaz('birak(): kayıtlı araç ve yakıtı geri gelir', !q0.durum() && !q0._dene.firma() && araba.model !== son && s.yakit === 37, bildirim.at(-1));
      // yolda X iki basışta bırakır; inişte X ücreti öder; inişte araç değişince de ücret ödenir
      ctx.ekonomi.sahipMi = () => true; const xBas = () => { tuslar.add('KeyX'); kare(); tuslar.clear(); }, basla = (asama) => { Object.assign(s, { x: p.x, z: p.z, hiz: 0 }); aracUygula('otobus'); don(4); q0.seferBasla(); const q = q0._dene.sefer(); if (q) Object.assign(q, { asama, binen: q.yolcu }); return !!q; };
      const o0 = odenen; let v = basla('yolda'); xBas(); const bir = q0.durum()?.asama; xBas(); yaz('yolda X: ilk basışta sefer durur, ikincide bırakılır', v && bir === 'yolda' && !q0.durum() && odenen === o0, bildirim.slice(-2).join(' | '));
      v = basla('inis'); xBas(); const o1 = odenen; yaz('inişte X: ücret ödenir', v && !q0.durum() && o1 > o0, bildirim.at(-1));
      v = basla('inis'); aracUygula('sedan'); don(2); yaz('inişte araç değişince ücret ödenir', v && !q0.durum() && odenen > o1, bildirim.at(-1));
      // yolcular inerken sayfa kapanırsa (sekme, ilçe değişimi) ücret kaybolmaz ve iki kez ödenmez
      v = basla('inis'); const o2 = odenen, t2 = q0.tamamlanan, kapan = () => { for (const f of dinleyen.pagehide ?? []) f(); }; kapan(); const o3 = odenen; kapan(); don(60); yaz('inerken sayfa kapanınca ücret bir kez ödenir', v && o3 > o2 && odenen === o3 && q0.tamamlanan === t2 + 1 && !sessionStorage.getItem('agrida_otobus_sefer_v1'), `${o3 - o2} ₺, sayaç +${q0.tamamlanan - t2}`);
      v = basla('yolda'); const o4 = odenen; kapan(); yaz('yolda sayfa kapanınca ücret ödenmez, kayıt kalır', v && odenen === o4 && q0.durum()?.asama === 'yolda' && !!sessionStorage.getItem('agrida_otobus_sefer_v1'));
      { const oku2 = () => O.kayitCoz(sessionStorage.getItem('agrida_otobus_sefer_v1')), g = K[0], a = oku2()?.kapida; Object.assign(s, { x: g.x + g.yon * 3, z: g.z }); kapan(); yaz('kayıt hangi kapıdan geçildiğini bilir', a === null && oku2()?.kapida === g.hedef, `peronda ${a}, kapıda ${oku2()?.kapida}`); } q0.birak();
      // kapı açıkken hareket: otobüs yürüyünce kapı ve bagaj kapanır, durunca açılır
      Object.assign(s, { x: p.x, z: p.z, hiz: 0 }); don(30); v = q0.seferBasla(); don(40); const k1 = [araba.model.kt, araba.model.bt]; s.hiz = 4; don(40); const k2 = [araba.model.kt, araba.model.bt], a2 = q0.durum()?.asama; s.hiz = 0; don(40); const k3 = [araba.model.kt, araba.model.bt]; let kt = 0; while (q0.durum()?.asama === 'binis' && kt++ < 2400) kare(0.05);
      yaz('binişte otobüs yürürse kapı kapanır, durunca açılır', v && a2 === 'binis' && k1.join() === '1,1' && k2.join() === '0,0' && k3.join() === '1,1' && q0.durum()?.asama === 'yolda', `kapı,bagaj: ${k1} → ${k2} → ${k3}`); q0.birak(); don(60);
      // sefer başka bir salondayken (sahne gizliyken) biterse yerdeki hedef işareti geri gelmez
      v = basla('yolda'); don(3); const isr = ctx.sahne.getObjectByName('otobus_hedef'), g1 = isr.visible; isr.visible = false; q0.birak(); isr.visible = true; don(2); yaz('sefer bitince hedef işareti kalmaz', v && g1 && !isr.visible);
      // firma otobüsündeyken garajdan kendi otobüsü alınır: firma sayılmaz, uzaklaşınca elinden alınmaz
      ctx.secili = 'sedan'; aracUygula('sedan'); don(3); ctx.ekonomi.sahipMi = () => false; ctx.kip.aktifAd = 'yaya'; ctx.yaya = { x: p.x + 8, z: p.z }; don(20); v = q0.seferBasla(); ctx.yaya = null; ctx.kip.aktifAd = 'arac'; don(3); const f1 = q0.durum()?.firma;
      ctx.ekonomi.sahipMi = () => true; ctx.secili = 'otobus'; aracUygula('otobus', '#123456', '04 OZ 001'); don(3); const f2 = q0.durum()?.firma, benim = araba.model; q0.birak(null); Object.assign(s, { x: p.x + 90, z: p.z }); don(6); yaz('kendi otobüsünü alınca firma payı kalkar', v && f1 === true && f2 === false && araba.model === benim && !q0._dene.firma(), `firma ${f1} → ${f2}, otobüs ${araba.model === benim ? 'duruyor' : 'değişti'}`);
    }
  } catch (h) { hata = h.stack; }
  { const L = globalThis.__kart; if (L) { const d = L.filter(Boolean); yaz("orta ekran sefer kartı", d.length > 0 && d.every((b) => b.durak && b.kapasite === 45 && b.not && (b.kalan === null || Number.isFinite(b.kalan))), `${L.length} yazım, ör. ${JSON.stringify(d.find((b) => b.kalan) ?? d[0])}`); } }
  sonuc.enKare = Math.round(enKare); sonuc.hata = hata; sonuc.oturum = sessionStorage.hepsi(); sonuc.yerel = localStorage.hepsi(); sonuc.gidilen = location.gidilen(); sonuc.bildirim = bildirim;
  fs.writeSync(1, 'SONUC ' + JSON.stringify(sonuc) + '\n'); process.exit(0);
}

// ================= ana işlem =================
kur('merkez'); const O = await import('../ornek/otobus-sefer.js'), { ILCELER } = await import('../ornek/ilce.js'), H = Object.keys(ILCELER);
if (kip !== 'olc') {
  // plan: her çift, kapılar karşılıklı
  for (const a of H) { ol(`${a} peron yeri`, O.peronYeri(a)?.ad); for (const k of ILCELER[a].kapilar) ol(`${a} → ${k.hedef} kapısı karşılıklı`, O.kapiBul(k.hedef, a) && Number.isFinite(k.varis.x)); }
  let cift = 0; for (const a of H) for (const b of H) { if (a === b) continue; const p = O.seferPlani(a, b), q = O.seferPlani(b, a); cift++; ol(`${a} → ${b} planı`, p && p.yol[0] === a && p.yol.at(-1) === b && p.mesafe > 5000 && Math.abs(p.mesafe - q.mesafe) < 5, p ? '' : 'yok'); }
  console.log('plan:', cift, 'çift'); for (const a of H) console.log('  ', a.padEnd(12), O.seferListesi(a).map((p) => `${p.yol.slice(1).join('>')} ${(p.mesafe / 1000).toFixed(0)} km`).join(' · '));
  ol('dönüş ilçesi başa alınır', O.seferListesi('merkez', 'diyadin')[0].hedef === 'diyadin'); ol('olmayan ilçe', O.seferPlani('merkez', 'yok') === null && O.peronYeri('yok') === null && O.ilceYolu('yok', 'merkez') === null);
  // ücret
  const u = (o) => O.ucretHesap({ mesafe: 30000, yolcu: 16, ...o }).toplam; let en = 1e9, ec = 0; for (const a of H) for (const p of O.seferListesi(a)) for (const n of [8, 24]) { const t = O.ucretHesap({ ...p, yolcu: n, m: 100 }).toplam; en = Math.min(en, t); ec = Math.max(ec, t); }
  ol('ücret aralığı', en >= 500 && ec <= 8000, `${en}–${ec} ₺ · 30 km 16 yolcu ${u({ m: 100 })} ₺, memnuniyet %40 ${u({ m: 40 })}, yol geçilince ${u({ m: 100, atlanan: 25000 })}, firma ${u({ m: 100, firma: true })}`);
  ol('kötü sürüş ve atlama düşürür, firma yarısı', u({ m: 40 }) < u({ m: 60 }) && u({ m: 60 }) < u({ m: 95 }) && u({ m: 100, atlanan: 25000 }) < u({ m: 100 }) && Math.abs(u({ m: 100, firma: true }) * 2 - u({ m: 100 })) <= 10 && u({ m: 100, atlanan: 9e9 }) > 0);
  // memnuniyet
  const mem = (g, sn) => { const o = { m: 100 }; let n = null; for (let i = 0; i < sn * 60; i++) { O.memnuniyetAdim(o, { v: 20, yanal: 0, fren: 0, darbe: 0, kasabada: false, bekliyor: 0, sakin: 0, ...g }, 1 / 60); n ??= o.neden; } return [Math.round(o.m), n]; };
  const mm = { duz: mem({}, 600), viraj: mem({ yanal: 6 }, 3), fren: mem({ fren: 7.7 }, 3), hiz: mem({ kasabada: true, v: 25 }, 20), bekle: mem({ bekliyor: 30 }, 60) }; ol('memnuniyet', mm.duz[0] === 100 && mm.viraj[1] === 'viraj' && mm.fren[1] === 'fren' && mm.hiz[1] === 'hiz' && [mm.viraj, mm.fren, mm.hiz, mm.bekle].every((q) => q[0] < 99 && q[0] > 50), JSON.stringify(mm));
  // kayıt
  const S = { bas: 'merkez', yol: ['merkez', 'hamur', 'tutak'], i: 0, yolcu: 17, m: 88.4, mesafe: 44000, atlanan: 0, kalanBacak: 12, sure: 400, firma: true, yakit: 63.21, eskiYakit: 20, renk: '#fff1dc', plaka: '04 RA 013' }, t = Date.now(), ham = O.kayitYaz(S, 'merkez', t), k = O.kayitCoz(ham, t + 5000), g = (kapi, ek = {}) => ({ tur: 'yol', kapi, kip: 'arac', ...ek });
  ol('kayıt gidip geliyor', k && k.yolcu === 17 && k.m === 88.4 && k.firma && k.yol.length === 3 && k.plaka === '04 RA 013' && k.yakit === 63.2 && k.eskiYakit === 20); const d1 = O.kayitDevam(k, 'hamur', g('merkez')); ol('öbür ilçede sürer', d1?.i === 1 && d1.atlanan === 0 && d1.kalanBacak > 5000); const d2 = O.kayitDevam({ ...k, kalanBacak: 9000 }, 'hamur', g('merkez')); ol('haritadan geçen yol atlanmış sayılır', d2.atlanan === 9000);
  const y = O.kayitDevam(k, 'taslicay', g('merkez')); ol('yanlış kapı: yol yeniden kurulur', y?.yanlis && y.yol.join() === 'taslicay,merkez,hamur,tutak' && y.bas === 'merkez'); { const w = { ...S, kalanBacak: 30000 }, c = (ek, i) => O.kayitDevam(O.kayitCoz(O.kayitYaz({ ...w, ...ek }, 'merkez', t), t), i, g('merkez')), a = c({ kapida: 'taslicay' }, 'taslicay'), b = c({}, 'taslicay'), h = c({ kapida: 'taslicay' }, 'hamur'); ol('yanlış kapıdan sürerek geçmek ücreti düşürmez, haritadan geçmek düşürür', a?.atlanan === 0 && b?.atlanan === 30000 && h?.atlanan === 30000, `atlanan: sürerek ${a?.atlanan}, haritadan ${b?.atlanan}`); ol('bozuk kapı adı kaydı düşürmez', O.kayitCoz(O.kayitYaz({ ...S, kapida: '__proto__' }, 'merkez', t), t)?.kapida === null); } ol('uzak ilçeye haritadan', O.kayitDevam(k, 'tutak', g('merkez'))?.i === 2);
  const bg = (kip) => ({ tur: 'yol', baglam: 1, kip, x: 1, z: 2 }), b1 = O.kayitDevam({ ...k, kalanBacak: 9000 }, 'merkez', bg('arac')); ol('çizim bağlamı gidince olduğu yerden sürer', b1?.i === 0 && b1.atlanan === 0 && b1.kalanBacak === 9000 && O.kayitDevam(k, 'merkez', bg('yaya')) && !O.kayitDevam(k, 'hamur', bg('arac')) && !O.kayitDevam(k, 'merkez', bg('arazi')));
  ol('menüden, 4x4 ile ya da sayfa yenilenince sürmez', !O.kayitDevam(k, 'hamur', null) && !O.kayitDevam(k, 'hamur', { tur: 'menu' }) && !O.kayitDevam(k, 'hamur', g('merkez', { kip: 'arazi' })) && !O.kayitDevam(k, 'hamur', g('tutak')) && !O.kayitDevam(null, 'hamur', g('merkez')));
  const boz = (f) => { const q = JSON.parse(ham); f(q); return O.kayitCoz(JSON.stringify(q), t); }; const kotuKayit = [null, undefined, '', '{', '[]', '7', 'null', '"x"', ham.slice(0, 60)].map((h) => O.kayitCoz(h, t)); ol('bozuk kayıt atılır', kotuKayit.every((q) => q === null));
  ol('hileli ya da eski kayıt atılır', [(q) => (q.surum = 0), (q) => (q.t -= 16 * 60e3), (q) => (q.t += 1e7), (q) => (q.yol = ['merkez', 'patnos']), (q) => (q.yol = ['merkez', '__proto__']), (q) => (q.i = 5), (q) => (q.i = 1), (q) => (q.yolcu = 1e9), (q) => (q.yolcu = 2.5), (q) => (q.m = 'x'), (q) => (q.mesafe = null), (q) => delete q.atlanan].every((f) => boz(f) === null)); ol('fazla alan ve bozuk yakıt kaydı düşürmez', boz((q) => (q.ek = { a: 1 })) && boz((q) => (q.yakit = 999))?.yakit === null && boz((q) => delete q.yakit)?.yakit === null);
  // rota çizgisi
  const P = [[0, 0], [100, 0], [100, 100], [100, 1000]], SS = O.kalanlar(P), a1 = O.sondanGeri(P, SS, 450), a2 = O.sondanGeri(P, SS, 1050), a3 = O.sondanGeri(P, SS, 9999); ol('rotada geri sayma', SS[0] === 1100 && a1.z === 550 && a1.x === 100 && a1.yon === 0 && a2.x === 50 && Math.abs(a2.yon - Math.PI / 2) < 1e-9 && a3.x === 0);
  const o = O.rotadaIlerle(P, 101, 300, { j: 1, sapma: 0 }), o2 = O.rotadaIlerle(P, 400, 300, { j: 3, sapma: 0 }); ol('rotada ilerleme ve sapma', o.j === 3 && Math.abs(o.sapma - 1) < 1e-9 && o2.sapma === 300 && o2.j === 3);
  console.log(kotu ? `hesap: ${kotu} HATA` : 'hesap: hepsi tamam');
}
if (kip !== 'hesap') {
  const kos = (ilce, girdi = {}) => { const r = spawnSync(process.execPath, [BU, '--ilce', ilce, JSON.stringify(girdi)], { encoding: 'utf8', maxBuffer: 1 << 26 }), h = r.stdout?.match(/^SONUC (.*)$/m); if (!h) { ol(`${ilce} alt işlemi`, false, (r.stderr || r.stdout || String(r.error)).slice(-900)); return null; } const s = JSON.parse(h[1]); if (s.hata) ol(`${ilce}: işlev hatası`, false, s.hata); if (kip !== 'olc') { console.log('==', ilce, s.bellek + ' MB, en uzun kare ' + s.enKare + ' ms'); for (const [ad, iyi, ek] of s.kayit) ol('  ' + ad, iyi, ek || ' '); if (r.stderr?.trim()) console.log('   uyarı:', r.stderr.trim().split('\n').slice(0, 4).join(' | ').slice(0, 400)); } T[ilce] = s.olcum; return s; };
  const T = {}, zincir = (yol, ek) => { let s = null; for (const [i, ilce] of yol.entries()) { s = kos(ilce, i ? { ...ek, oyna: 'surdur', yakit: s?.yakit, oturum: s?.oturum ?? {}, yerel: s?.yerel ?? {}, donus: yol[0] } : { ...ek, oyna: 'basla', hedef: yol.at(-1) }); if (!s) return; if (kip !== 'olc' && i === yol.length - 1) console.log('   sözler:', s.bildirim.slice(0, 6).join(' | ')); } };
  if (kip === 'olc') for (const h of H) kos(h); else { zincir(['merkez', 'hamur', 'tutak'], { atla: true, mobil: true }); zincir(['dogubayazit', 'diyadin', 'taslicay'], { tur: 'otobus' }); kos('patnos', { birak: true, tur: 'otobus', oturum: { agrida_otobus_sefer_v1: '{bozuk' } }); kos('eleskirt'); }
  if (kip === 'olc') console.log('const YOL_M = {\n' + H.map((h) => `  ${h}: { ${Object.entries(T[h] ?? {}).map(([a, b]) => `${/>/.test(a) ? `'${a}'` : a}: ${b}`).join(', ')} },`).join('\n') + '\n};');
  else for (const h of H) for (const [a, m] of Object.entries(T[h] ?? {})) { const [x, y] = a.split('>'), b = y ? O.bacak([x, h, y], 1) : O.bacak([h, x], 0); ol(`tablo ${h} ${a}`, Math.abs(b - m) < 0.05 * m + 60, Math.abs(b - m) > 30 ? `tabloda ${Math.round(b)}, ağda ${m}` : ''); }
}
console.log(kotu ? `${kotu} HATA` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
