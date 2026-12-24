// İlçeler arası yol ve yol tarifi denemesi. Tarayıcısız, saniyeler sürer, dosya değiştirmez.
//   node araclar/harita-il-dene.mjs                 ilçe yolları: 56 çiftin hepsi bulunuyor mu, kapılar karşılıklı mı, yolculuk kaydı doğru sürüyor mu
//   node araclar/harita-il-dene.mjs uzunluk <ilçe>  o ilçede kapıdan kapıya ve kapıdan çarşıya gerçek yol uzunluğu (harita-il.js KM tablosu bununla denetlenir)
//   node araclar/harita-il-dene.mjs nav <ilçe>      yol tarifi: eski ve yeni dönüş uyarısı sayısı, rota ve dönüş hesabının süresi, rotadan çıkma ve yeniden hesap
import fs from 'node:fs';
const [is = 'il', ilce = 'dogubayazit'] = process.argv.slice(2), KOK = new URL('../ornek/', import.meta.url), oku = (f) => JSON.parse(fs.readFileSync(new URL(f, KOK)));
globalThis.location = new URL(`http://x/?ilce=${ilce}`);
globalThis.fetch = async (u) => { const f = String(u).startsWith('file:') ? new URL(String(u)) : new URL(String(u), KOK); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };
const depo = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
globalThis.sessionStorage = depo(); globalThis.localStorage = depo();
const gecisVar = is === 'adim' ? JSON.parse(process.argv[4]).gecis : null; if (gecisVar) sessionStorage.setItem('agrida_gecis_v1', JSON.stringify(gecisVar));
const { ILCE, ILCELER, VERI, DOGU } = await import('../ornek/ilce.js'); if (ILCE !== ilce) throw new Error('bilinmeyen ilçe: ' + ilce);
const hata = [], bak = (kosul, yazi) => { if (!kosul) hata.push(yazi); };
const agKur = async () => { // oyundaki yol ağı: şehir + mahalle çizimi + ilçe yolları
  const { yolAgiKur } = await import('../ornek/yol-agi.js'), { mahalleVeriHazirla, MAHALLELER } = await import('../ornek/mahalle.js'), sehir = oku(VERI + 'sehir.json');
  const liste = [...(DOGU ? MAHALLELER : oku(VERI + 'mahalle/liste.json')), 'sinirlar'].filter((a) => fs.existsSync(new URL(`${VERI}mahalle/${a}.json`, KOK)));
  mahalleVeriHazirla(sehir, {}, liste.map((a) => oku(`${VERI}mahalle/${a}.json`)));
  const A = yolAgiKur({}, { sehir }); await A.ilceYukle(); return { A, sehir };
};
function sahteSayfa() { // navigasyon.js'in dokunduğu kadar DOM
  const el = () => { const S = new Set(), e = { style: {}, dataset: {}, _q: {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {}, remove() {}, classList: { add: (a) => S.add(a), remove: (a) => S.delete(a), contains: (a) => S.has(a), toggle: (a, v = !S.has(a)) => (v ? S.add(a) : S.delete(a), v) }, querySelector: (q) => (e._q[q] ??= el()), querySelectorAll: () => [], getContext: () => new Proxy({}, { get: (h, a) => h[a] ?? (() => ({ data: [] })), set: (h, a, v) => ((h[a] = v), true) }) }; return e; };
  globalThis.document = { createElement: el, body: el(), head: el(), documentElement: el() }; globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
}
const boy = (n) => { let t = 0; for (let i = 1; i < n.length; i++) t += Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); return t; };

if (is === 'il') {
  const { ilYolu, ilYolKm } = await import('../ornek/harita-il.js'), K = Object.keys(ILCELER), ad = (k) => ILCELER[k].ad;
  for (const a of K) for (const q of ILCELER[a].kapilar) bak(ILCELER[q.hedef]?.kapilar.some((g) => g.hedef === a), `tek yönlü kapı: ${ad(a)} → ${q.hedef}`);
  let n = 0, enUzun = [];
  for (const a of K) for (const b of K) {
    const y = ilYolu(a, b); if (a === b) { bak(y?.length === 1, `${a} → kendisi`); continue; }
    n++; if (!y) { hata.push(`yol yok: ${ad(a)} → ${ad(b)}`); continue; }
    bak(y[0] === a && y.at(-1) === b, `uçlar yanlış: ${a} → ${b}`); for (let i = 1; i < y.length; i++) bak(ILCELER[y[i - 1]].kapilar.some((q) => q.hedef === y[i]), `kapısız geçiş: ${y[i - 1]} → ${y[i]}`);
    if (y.length > enUzun.length) enUzun = y;
  }
  console.log(`ilçe çifti ${n}, en uzun yol: ${enUzun.map(ad).join(' → ')}`);
  console.log('ilçe'.padEnd(13) + K.map((k) => ad(k).slice(0, 8).padStart(9)).join('')); // sayı: geçilen kapı / yaklaşık km
  for (const a of K) console.log(ad(a).padEnd(13) + K.map((b) => (a === b ? '·' : `${ilYolu(a, b).length - 1}/${Math.round(ilYolKm(ilYolu(a, b)))}`).padStart(9)).join(''));
  bak(ilYolu('dogubayazit', 'yok') === null, 'bilinmeyen ilçe null dönmeli');
  // yolculuk: Doğubayazıt → Patnos, her ilçe ayrı süreçte (oyunda sayfa yeniden açılır); kayıt süreçten sürece taşınır
  const { spawnSync } = await import('node:child_process'), adim = (i, kayit) => JSON.parse(spawnSync(process.execPath, [new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), 'adim', i, JSON.stringify(kayit)], { encoding: 'utf8' }).stdout || '{}');
  let a = adim('dogubayazit', { basla: 'patnos' }), iz = ['dogubayazit'];
  for (let i = 0; i < 9 && a.kapi; i++) { const once = iz.at(-1), g = a.kapi; iz.push(g); a = adim(g, { hedef: a.kayit, gecis: { tur: 'yol', kapi: once, ilce: g } }); }
  console.log('yolculuk: ' + iz.map(ad).join(' → ') + ` · sonda: ${a.soz}`); bak(iz.join() === ilYolu('dogubayazit', 'patnos').join() && a.bitti && !a.kayit, 'yolculuk son ilçede bitmedi: ' + JSON.stringify(a));
  const menu = adim('tutak', { hedef: 'patnos', gecis: { tur: 'menu', ilce: 'tutak' } }); bak(!menu.kayit && !menu.kapi, 'menüden ilçe seçilince yolculuk silinmeli');
  const yenile = adim('tutak', { hedef: 'patnos' }); bak(yenile.kapi === 'patnos', 'sayfa yenilenince yolculuk sürmeli');
  const carpi = adim('tutak', { hedef: 'patnos', iptal: true }); bak(!carpi.kayit, 'oyuncu ✕ ile bitirince yolculuk silinmeli');
} else if (is === 'adim') { // iç kullanım: bir ilçede sayfa açılışı
  const v = JSON.parse(process.argv[4]); if (v.hedef) sessionStorage.setItem('agrida_il_yolculuk_v1', v.hedef);
  const M = await import('../ornek/harita-il.js'), soz = []; let h = null; if (gecisVar && gecisVar.tur !== 'yol') bak(!M.ilYolculukHedefi(), 'menü');
  const ctx = { nav: { hedefAyarla: (q) => { h = q; } } }, r = v.basla ? { kapi: M.ilYolculukBaslat(ctx, v.basla) } : M.ilYolculukSurdur(ctx, { bildir: (y) => soz.push(y) }); if (v.iptal) h?.iptalde?.();
  console.log(JSON.stringify({ kapi: r?.kapi?.ilce ?? null, bitti: !!r?.bitti, kayit: M.ilYolculukHedefi(), soz: soz.join(' | '), nav: h?.ad })); process.exit(0);
} else if (is === 'uzunluk') {
  const { A } = await agKur(), I = ILCELER[ILCE], uc = [...I.kapilar.map((k) => ({ ad: k.hedef, kapi: k, ic: k.varis })), { ad: 'carsi', kapi: { x: I.merkez[0], z: I.merkez[1] }, ic: { x: I.merkez[0], z: I.merkez[1] } }], { KM_TABLO } = await import('../ornek/harita-il.js');
  for (let i = 0; i < uc.length; i++) for (let j = i + 1; j < uc.length; j++) {
    const r = A.rota(uc[i].ic.x, uc[i].ic.z, uc[j].kapi.x, uc[j].kapi.z), km = r ? boy(r.noktalar) / 1000 : NaN, kus = Math.hypot(uc[i].ic.x - uc[j].kapi.x, uc[i].ic.z - uc[j].kapi.z) / 1000, t = KM_TABLO[ILCE]?.[`${uc[i].ad}-${uc[j].ad}`] ?? KM_TABLO[ILCE]?.[`${uc[j].ad}-${uc[i].ad}`];
    console.log(`${ILCE} ${uc[i].ad}-${uc[j].ad}: ${km.toFixed(1)} km (kuş uçuşu ${kus.toFixed(1)}) · tabloda ${t}`); bak(Math.abs(t - km) < 0.6, `${ILCE} ${uc[i].ad}-${uc[j].ad} tabloda ${t}, ölçülen ${km.toFixed(1)}`);
  }
  for (const k of I.kapilar) { const y = A.enYakinYol(k.x - k.yon * 40, k.z, 400); console.log(`  ${k.hedef} kapısının durağı yola ${y ? y.d.toFixed(0) + ' m' : 'uzak'}`); bak(y && y.d < 120, `${ILCE} → ${k.hedef} kapısının yakınında yol yok`); }
} else if (is === 'nav') {
  const { A } = await agKur(), N = await import('../ornek/navigasyon.js'), koy = oku(VERI + 'koyler.json').koyler.filter((k) => Number.isFinite(k.x ?? k.durak?.x)), I = ILCELER[ILCE];
  const nok = (n, kum, s) => { let i = 0; s = Math.max(0, Math.min(kum.at(-1), s)); while (i < n.length - 2 && kum[i + 1] < s) i++; const L = kum[i + 1] - kum[i] || 1, t = (s - kum[i]) / L; return [n[i][0] + (n[i + 1][0] - n[i][0]) * t, n[i][1] + (n[i + 1][1] - n[i][1]) * t]; };
  const aciS = (n, kum, s, d) => { const a = nok(n, kum, s - d), b = nok(n, kum, s), c = nok(n, kum, s + d), ax = b[0] - a[0], az = b[1] - a[1], bx = c[0] - b[0], bz = c[1] - b[1]; return Math.atan2(ax * bz - az * bx, ax * bx + az * bz); };
  const eski = (n, kum) => { const L = []; for (let s = 8; s < kum.at(-1) - 6; s += 6) if (Math.abs(aciS(n, kum, s, 12)) > 0.55) { L.push(s); s += 20; } return L; }; // 2026-12-25'e kadarki kural: 24 m içinde 0,55 rad
  let km = 0, eT = 0, eKav = 0, yT = 0, yKav = 0, yVir = 0, rota = 0; const tR = [], tD = [], ornek = [], kopuk = new Set();
  const yer = [[I.merkez[0], I.merkez[1]], ...I.kapilar.map((k) => [k.x, k.z]), ...koy.map((k) => [k.x ?? k.durak.x, k.z ?? k.durak.z])];
  for (let i = 0; i < 80; i++) {
    const a = i < 40 ? yer[0] : yer[(i * 37) % yer.length], b = yer[1 + ((i * 53) % (yer.length - 1))]; if (a === b) continue;
    let t = performance.now(); const r = A.rota(...a, ...b); tR.push([performance.now() - t, r ? boy(r.noktalar) / 1000 : 0]); if (!r) { kopuk.add(b.map(Math.round).join()); continue; }
    rota++; const n = N.ucDuzelt(r.noktalar), kum = N.kumHesapla(n); t = performance.now(); const kol = N.kollariBul(A.yollar, n), D = N.donusleriBul(n, kum, kol); tD.push(performance.now() - t);
    const kavsak = (s, r2 = 20) => n.some((_, j) => kol[j]?.length > 2 && Math.abs(kum[j] - s) < r2), E = eski(n, kum);
    km += kum.at(-1) / 1000; eT += E.length; eKav += E.filter((s) => kavsak(s)).length; yT += D.length; yKav += D.filter((d) => d.tip === 'kavsak').length; yVir += D.filter((d) => d.tip === 'viraj').length;
    for (let j = 1; j < D.length; j++) bak(D[j].s > D[j - 1].s, 'dönüş sırası bozuk');
    if (i < 2) ornek.push(`${(kum.at(-1) / 1000).toFixed(1)} km: ` + D.slice(0, 12).map((d) => `${(d.s / 1000).toFixed(2)}${d.tip === 'viraj' ? 'v' : ''}${d.aci > 0 ? '→' : '←'}${Math.round(Math.abs(d.aci) * 57.3)}°`).join(' '));
    // hiç uyarısız geçilen gerçek dönüş kalmasın: kavşakta 1,3 rad'dan keskin her yön değişimi listede olmalı
    for (let j = 2; j < n.length - 2; j++) if (kol[j]?.length > 2 && kum[j] > 30 && kum[j] < kum.at(-1) - 30 && Math.abs(aciS(n, kum, kum[j], 12)) > 1.35 && Math.abs(aciS(n, kum, kum[j], 35)) > 0.9 && !D.some((d) => Math.abs(d.s - kum[j]) < 45)) hata.push(`söylenmeyen dönüş ${n[j].map(Math.round)} (${Math.round(aciS(n, kum, kum[j], 12) * 57)}°)`);
  }
  tR.sort((a, b) => a[0] - b[0]); tD.sort((a, b) => a - b);
  console.log(`${ILCE}: ${rota} rota, ${km.toFixed(0)} km · uyarı eski ${eT} (kavşakta ${eKav}, kıvrımda ${eT - eKav}) → yeni ${yT} (kavşak ${yKav}, keskin viraj ${yVir}) · 10 km'de ${(eT / km * 10).toFixed(1)} → ${(yT / km * 10).toFixed(1)}`);
  console.log(`rota hesabı: ortanca ${tR[tR.length >> 1][0].toFixed(1)} ms, en uzun ${tR.at(-1)[0].toFixed(1)} ms (${tR.at(-1)[1].toFixed(0)} km) · dönüş listesi: ortanca ${tD[tD.length >> 1].toFixed(1)} ms, en uzun ${tD.at(-1).toFixed(1)} ms`);
  for (const o of ornek) console.log('  ' + o);
  if (kopuk.size) console.log(`  rota bulunamayan ${kopuk.size} hedef (köyün yolu ağdan kopuk; veri işi, kuş uçuşu çizilir): ${[...kopuk].join(' · ')}`);
  // ---- sürüş benzetimi: gerçek navigasyonKur, sahte sayfa. Araba rotayı izler, sapar, tarlada döner, durur ----
  const T = await import('../ornek/lib/three.module.js'); sahteSayfa(); let k = { x: 0, z: 0, yon: 0, hiz: 14 }, hesap = 0, soz = [];
  const ctx = { sahne: new T.Scene(), zemin: { y: () => 0 }, kip: { konum: () => k }, yolAgi: { ...A, yollar: A.yollar, ilceVar: true, rota: (...a) => { hesap++; return A.rota(...a); } } }, nav = N.navigasyonKur(ctx, { bildir: (y) => soz.push(y) });
  const uzak = koy.map((q) => ({ x: q.x, z: q.z, ad: q.ad })).filter((q) => { const r = A.rota(I.merkez[0], I.merkez[1], q.x, q.z); return r && r.uzunluk > 6000; }).slice(0, 12); let izSapma = 0, gec = [], tarla = 0, tarlaSn = 0, dur = 0, varis = 0;
  for (const h of uzak) {
    const basla = A.enYakinYol(I.merkez[0], I.merkez[1], 300); k = { x: basla.x, z: basla.z, yon: 0, hiz: 14 }; nav.hedefAyarla(h); const n = nav.rotaNoktalari().map((q) => [...q]), kum = N.kumHesapla(n), dt = 1 / 30, git = (s, yan) => { const a = nok(n, kum, s), b = nok(n, kum, s + 3), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; k = { x: a[0] - uz * yan, z: a[1] + ux * yan, yon: Math.atan2(ux, uz), hiz: 14 }; };
    // a) rotayı 2,5 m sağdan, hafif yalpalayarak izle: hiç yeniden hesap olmamalı
    hesap = 0; let s = 0; for (; s < 4000; s += 14 * dt) { git(s, 2.5 + Math.sin(s / 9)); nav.guncelle(dt); if (nav.durum()?.sapti) hata.push('rotadayken saptı dedi: ' + h.ad); } izSapma += hesap;
    // b) rotadan dik çık: ne kadar sonra yeni rota geliyor
    hesap = 0; const y0 = k.yon + Math.PI / 2, x0 = k.x, z0 = k.z; let t = 0, yol = 0, say = 0; const uzakta = (q) => { let en = Infinity; for (let i = 1; i < n.length; i++) { const ex = n[i][0] - n[i - 1][0], ez = n[i][1] - n[i - 1][1], u = Math.max(0, Math.min(1, ((q.x - n[i - 1][0]) * ex + (q.z - n[i - 1][1]) * ez) / (ex * ex + ez * ez || 1))); en = Math.min(en, Math.hypot(n[i - 1][0] + ex * u - q.x, n[i - 1][1] + ez * u - q.z)); } return en > 24; }; for (; t < 20 && !hesap; t += uzakta(k) ? dt : 0) { if (++say > 9000) break; k = { x: x0 + Math.sin(y0) * (yol += 14 * dt), z: z0 + Math.cos(y0) * yol, yon: y0, hiz: 14 }; nav.guncelle(dt); } gec.push(t);
    // c) 60 sn tarlada daire çiz (r = 60 m): hesap sayısı; d) 30 sn dur: hiç hesap yok
    hesap = 0; const cx = k.x, cz = k.z; for (let q = 0; q < 60; q += dt) { const a = (q * 12) / 60; k = { x: cx + 60 - 60 * Math.cos(a), z: cz + 60 * Math.sin(a), yon: a, hiz: 12 }; nav.guncelle(dt); } tarla = Math.max(tarla, hesap); tarlaSn += hesap;
    hesap = 0; for (let q = 0; q < 30; q += dt) { k.hiz = 0; nav.guncelle(dt); } dur = Math.max(dur, hesap);
    // e) hedefe var: biter ve bir kez söylenir
    soz = []; k = { x: h.x + 5, z: h.z, yon: 0, hiz: 3 }; for (let q = 0; q < 1; q += dt) nav.guncelle(dt); if (!nav.aktif() && soz.length === 1) varis++; else hata.push('varış bir kez söylenmedi: ' + h.ad + ' ' + soz.length);
  }
  bak(izSapma === 0, `rotayı izlerken ${izSapma} yeniden hesap`); bak(Math.max(...gec) < 1.6, `sapınca yeni rota ${Math.max(...gec).toFixed(1)} sn`); bak(tarla <= 12, `tarlada dakikada ${tarla} hesap`); bak(dur <= 1, `dururken ${dur} hesap`);
  console.log(`benzetim ${uzak.length} yolculuk: rotayı izlerken yeniden hesap ${izSapma} · dik çıkıp 24 m uzaklaşınca yeni rota ${Math.min(...gec).toFixed(1)}–${Math.max(...gec).toFixed(1)} sn · tarlada dönerken dakikada en çok ${tarla}, ortalama ${(tarlaSn / uzak.length).toFixed(1)} · dururken ${dur} · varış ${varis}/${uzak.length}`);
  // f) yoldan içerideki hedef: 25–58 m içerideyse yolun kenarında "vardın", 80–170 m içerideyse "en yakın yol burası" ve tarif sürer; yaya hep hedefe kadar gider
  const icerde = (en, cok) => { const L = []; for (const h of uzak) { const n = A.rota(I.merkez[0], I.merkez[1], h.x, h.z).noktalar; for (let i = 20; i < n.length - 20 && L.length < 60; i += 37) for (const m of [en + 6, (en + cok) / 2, -en - 6]) { const l = Math.hypot(n[i + 1][0] - n[i][0], n[i + 1][1] - n[i][1]) || 1, q = { x: n[i][0] - (n[i + 1][1] - n[i][1]) / l * m, z: n[i][1] + (n[i + 1][0] - n[i][0]) / l * m, ad: 'içeride' }, y = A.enYakinYol(q.x, q.z, 300); if (y && y.d > en && y.d < cok) { L.push({ ...q, d: y.d }); break; } } } return L.slice(0, 40); };
  const yanas = (h, kipAdi) => { ctx.kip.aktifAd = kipAdi; soz = []; const b = A.enYakinYol(I.merkez[0], I.merkez[1], 300); k = { x: b.x, z: b.z, yon: 0, hiz: 14 }; nav.hedefAyarla(h); if (nav.durum().yolYok) return null; const n = nav.rotaNoktalari().map((q) => [...q]), kum = N.kumHesapla(n), yolBoyu = kum.at(-2); // son parça yoldan hedefe
    for (let s = Math.max(0, yolBoyu - 150); s <= yolBoyu && nav.aktif(); s += 2.8) { const a = nok(n, kum, s), c = nok(n, kum, s + 2); k = { x: a[0], z: a[1], yon: Math.atan2(c[0] - a[0], c[1] - a[1]), hiz: 14 }; if (s < yolBoyu - 145) { nav.hedefAyarla(h); } nav.guncelle(0.2); }
    return { bitti: !nav.aktif(), soz: [...soz], d: Math.hypot(h.x - k.x, h.z - k.z), yon: nav.durum()?.donus.yazi, varis: nav.sonVaris() }; };
  let y1 = 0, y2 = 0, y3 = 0; const L1 = icerde(25, 58), L2 = icerde(80, 170);
  for (const h of L1) { const r = yanas(h, 'arac'); if (r?.bitti && r.soz.length === 1 && r.varis?.x === h.x && r.d < 75) y1++; else hata.push(`içeride ${h.d.toFixed(0)} m: varış yok ${JSON.stringify(r)}`); const q = yanas(h, 'yaya'); if (q && !q.bitti) y3++; else hata.push(`yaya ${h.d.toFixed(0)} m uzakta vardı sayıldı`); }
  for (const h of L2) { const r = yanas(h, 'arac'); if (r && !r.bitti && r.soz.length === 1 && /En yakın yol/.test(r.soz[0]) && /Yol bitti/.test(r.yon)) y2++; else hata.push(`içeride ${h.d.toFixed(0)} m: ${JSON.stringify(r)}`); }
  console.log(`yoldan içerideki hedef: 25–58 m ${y1}/${L1.length} vardı (yayan ${y3}/${L1.length} sürüyor) · 80–170 m ${y2}/${L2.length} "en yakın yol burası"`); ctx.kip.aktifAd = 'arac';
  nav.hedefAyarla(uzak[0]); k = { x: uzak[0].x, z: uzak[0].z, yon: 0, hiz: 0 }; nav.guncelle(0.3); bak(nav.sonVaris()?.ad === uzak[0].ad, 'son varış yok'); for (let i = 0; i < 160; i++) nav.guncelle(0.2); bak(nav.sonVaris() === null, 'son varış 30 sn sonra silinmeli');
  const kopukYer = [...kopuk].map((q) => q.split(',').map(Number)).find(([x, z]) => !A.rota(I.merkez[0], I.merkez[1], x, z)); if (kopukYer) { const [x, z] = kopukYer; k = { x: I.merkez[0], z: I.merkez[1], yon: 0, hiz: 0 }; nav.hedefAyarla({ x, z, ad: 'kopuk' }); nav.guncelle(0.3); bak(nav.durum()?.yolYok === true && /Yol yok/.test(nav.durum().donus.yazi) && !nav.durum().sapti, 'yolYok bildirilmedi: ' + JSON.stringify(nav.durum())); nav.iptal(); console.log('kopuk hedefte yolYok denendi'); }
  // yön işareti: hedef sağdaysa +
  k = { x: I.merkez[0], z: I.merkez[1], yon: Math.PI, hiz: 0 }; nav.hedefAyarla({ x: k.x + 900, z: k.z, ad: 'doğu' }); bak(Math.abs(nav.durum().hedefYon - Math.PI / 2) < 0.02, 'kuzeye bakarken doğu sağda olmalı: ' + nav.durum().hedefYon); nav.kartGizle(true); nav.iptal();
  { let c = 0; const t0 = performance.now(); nav.hedefAyarla(uzak[0]); for (let i = 0; i < 3000; i++) { nav.guncelle(0.2); c += nav.durum() ? 1 : 0; } console.log(`guncelle (5 Hz adımı, şerit dahil) ${((performance.now() - t0) / 3000).toFixed(3)} ms`); }
}
for (const h of [...new Set(hata)].slice(0, 20)) console.log('HATA', h);
console.log(hata.length ? `${hata.length} hata` : 'tamam'); process.exit(hata.length ? 1 : 0);
