// node araclar/yaya-sohbet-dene.mjs — yayaların kendi aralarındaki sohbeti (ornek/yaya-sohbet.js, yaya-sozler.js). Tarayıcısız, yarım dakika.
// Sözler kurala uyuyor mu · sıra değişiyor, yazı konuşanın üstünde · karşılaşanlar durup konuşuyor, bitince yürüyor · yumrukla, arabayla, uzaklaşınca düzgün kapanıyor · gerçek çarşıda duvara girmiyor
import fs from 'node:fs';
import { yayaNpcKur } from '../ornek/yaya-npc.js';
import { balonlar, hitap, sozSecici, uygunMu, yayaSohbetKur } from '../ornek/yaya-sohbet.js';
import { SELAM, SOHBET, VEDA } from '../ornek/yaya-sozler.js';
let kotu = 0; const kontrol = (ad, iyi, ek = '') => { console.log(iyi ? 'TAMAM' : 'HATA ', ad, ek); if (!iyi) kotu++; };
let tohum = +(process.argv[2] ?? 5); const rasgele = () => { tohum = (tohum * 1664525 + 1013904223) >>> 0; return tohum / 4294967296; };
const ILCELER = ['dogubayazit', 'merkez', 'diyadin', 'taslicay', 'eleskirt', 'hamur', 'tutak', 'patnos'], MEVSIM = ['ilkbahar', 'yaz', 'sonbahar', 'kis'], HAVA = ['acik', 'bulutlu', 'yagmur', 'kar', 'sis'];

// ---- 1) sözler ----
{
  const hep = [...SELAM, ...VEDA, ...SOHBET], uzun = hep.flatMap((q) => q.t).filter((s) => s.length > 58), ayni = SOHBET.map((q) => q.t[0]).filter((s, i, L) => L.indexOf(s) !== i);
  kontrol('en az 40 sohbet', SOHBET.length >= 40, SOHBET.length); kontrol('satırlar kısa', !uzun.length, uzun.join(' | ')); kontrol('aynı sohbet iki kez yazılmamış', !ayni.length, ayni.join(' | '));
  const yanlis = hep.filter((q) => (q.i ?? []).some((i) => !ILCELER.includes(i)) || (q.m ?? 'kis').split(' ').some((m) => !MEVSIM.includes(m)) || (q.h ?? 'kar').split(' ').some((h) => !HAVA.includes(h)) || (q.s && !(q.s[0] < q.s[1])) || q.t.length < 2 || q.t.length > 4);
  kontrol('koşullar doğru yazılmış', !yanlis.length, yanlis.map((q) => q.t[0]).join(' | ')); let az = 99, azS = 99, azV = 99, uc = 99;
  for (const ilce of ILCELER) for (const mevsim of MEVSIM) for (const hava of HAVA) for (let saat = 0; saat < 24; saat++) { const o = { ilce, mevsim, hava, saat }, say = (L, n = 2) => L.filter((q) => uygunMu(q, o, n)).length; az = Math.min(az, say(SOHBET)); uc = Math.min(uc, say(SOHBET, 3)); azS = Math.min(azS, say(SELAM)); azV = Math.min(azV, say(VEDA)); }
  kontrol('her yerde ve saatte yeterli söz var', az >= 28 && uc >= 4 && azS >= 5 && azV >= 5, `ikili ${az} · üçlü ${uc} · selam ${azS} · veda ${azV}`);
  const sec = sozSecici(SOHBET, 26, rasgele), o = { ilce: 'patnos', mevsim: 'yaz', hava: 'acik', saat: 3 }, L = Array.from({ length: 300 }, () => sec(o, 2)); let yakin = 999; L.forEach((q, i) => { const j = L.indexOf(q, i + 1); if (j > 0) yakin = Math.min(yakin, j - i); }); kontrol('aynı sohbet art arda gelmiyor', yakin > 20, `en erken ${yakin} sohbet sonra`);
  kontrol('kışın yaz sözü yok', !SOHBET.some((q) => q.m === 'yaz' && uygunMu(q, { ilce: 'merkez', mevsim: 'kis', hava: 'kar', saat: 12 }))); kontrol('seslenme', hitap(0, 1) === 'dayı' && hitap(1, 0) === 'yeğenim' && hitap(3, 6) === 'abla' && hitap(0, 3) === 'abi' && hitap(0, 5) === 'komşu');
}

// ---- 2) düz cadde ----
const yollar = [{ p: [-200, 0, 200, 0], g: 8, s: 'ana', cadde: 1, ty: 1 }], zemin = { y: () => 5, engelMi: (x, z) => x > 20 && x < 24 && z > 10 && z < 30 };
const klip = (hiz = 0) => ({ n: 20, ks: 10, hiz }); let bas = 0; const kisi = () => { const y = { yuru: klip(1.3), gez: klip(0.9), bekle: klip(), konus: klip(), dinle: klip(), telefon: klip() }; for (const a in y) { y[a].bas = bas; bas += 20; } return y; }, veri = { yer: Array.from({ length: 8 }, kisi) };
const O = { x: 0, z: 0 }, ORTAM = () => ({ ilce: 'dogubayazit', mevsim: 'kis', hava: 'kar', saat: 14 }), kayitci = () => { const L = { son: [], enCok: 0, gorulen: new Set(), uzak: 0 }; return { L, ciz(q) { L.son = q; L.enCok = Math.max(L.enCok, q.length); for (const s of q) { L.gorulen.add(s.yazi); L.uzak = Math.max(L.uzak, s.d); } } }; };
const kur = (adet = 60) => { const N = yayaNpcKur(null, { yollar }, zemin, { carsi: { kutu: [-100, -100, 100, 100] } }, adet, { veri, rasgele }), E = kayitci(), M = yayaSohbetKur(N, { zemin, rasgele, ortam: ORTAM, ekran: E }); return { N, E, M }; }, kos = (N, sn, her, araba = null, surer = false) => { for (let t = 0; t < sn; t += 1 / 30) { N.guncelle(1 / 30, O, araba, surer); if (her?.(t) === false) return t; } return sn; };
const serbest = (w) => w.gizli || !w.sahip;
{ // duran çift: yazı hep konuşanın üstünde, sıra değişiyor
  let yanlis = 0, kare = 0, enCok = 0, cift = 0; const kim = new Map(), sozler = new Set();
  for (let d = 0; d < 40 && cift < 6; d++) { const { N, E, M } = kur(); kos(N, 0.5); const w = N.yayalar.find((q) => !q.gizli && q.tur === 'konus' && q.es); if (!w) continue; cift++; O.x = w.x; O.z = w.z + 4; kos(N, 60, () => { enCok = Math.max(enCok, E.L.son.length); for (const s of E.L.son) if (M._ic.ciftler.has(s.S.uye[0])) { kare++; if (s.w.klip !== 'konus') yanlis++; sozler.add(s.yazi); const k = kim.get(s.S) ?? kim.set(s.S, []).get(s.S); if (k.at(-1)?.[1] !== s.yazi) k.push([s.w, s.yazi]); } }); O.x = O.z = 0; }
  const L = [...kim.values()].filter((k) => k.length > 1); kontrol('duran çift konuşuyor', kare > 1500 && sozler.size > 20, `${sozler.size} ayrı söz, ${kare} kare`); kontrol('yazı konuşanın üstünde', yanlis === 0, `${yanlis} yanlış kare`); kontrol('sıra değişiyor', L.length > 3 && L.every((k) => new Set(k.map((q) => q[0])).size === 2), `${L.length} çift`); kontrol('en çok iki balon', enCok <= 2, enCok);
}
{ // karşılaşanlar
  let olan = 0, uclu = 0, biten = 0, sikisan = 0, ters = 0, donmeyen = 0, uzunS = 0; const sureler = [];
  for (let d = 0; d < 8; d++) { const { N, M } = kur(); O.x = 0; O.z = 3; const izle = new Map(); kos(N, 150, () => {
    for (const S of M._ic.kendi) { if (!izle.has(S)) { izle.set(S, { t: 0, uye: [...S.uye] }); olan++; if (S.uye.length === 3) uclu++; } const q = izle.get(S); q.t += 1 / 30; if (S.uye.length > q.uye.length) { q.uye = [...S.uye]; uclu++; } if (S.asama === 'konus' && !S.gelen && S.soz && S.kalan < 0.4) { for (const a of S.uye) for (const b of S.uye) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 0.55) sikisan++; const a = S.uye[S.soz.k]; for (const b of S.uye) if (b !== a && S.no > 0 && Math.cos(Math.atan2(a.x - b.x, a.z - b.z) - b.yon) < 0.6) ters++; } }
    for (const [S, q] of izle) if (!M._ic.kendi.has(S) && !q.bitti) { q.bitti = true; biten++; sureler.push(q.t); if (!q.uye.every(serbest)) sikisan += 100; q.yer = q.uye.map((w) => [w.x, w.z]); q.son = 0; } else if (q.bitti && q.son >= 0 && (q.son += 1 / 30) > 5) { q.son = -1; if (q.uye.some((w, i) => !w.gizli && w.tur !== 'yuru' && !w.sahip && !w.es) || q.uye.every((w, i) => !w.gizli && !w.sahip && Math.hypot(w.x - q.yer[i][0], w.z - q.yer[i][1]) < 1)) donmeyen++; }
    for (const w of N.yayalar) if (w.sahip && !M._ic.uyeler.has(w)) sikisan += 100; }); }
  uzunS = Math.max(...sureler); kontrol('karşılaşanlar durup konuşuyor', olan >= 8, `${olan} buluşma, ${uclu} üçlü`); kontrol('üçlü de oluyor', uclu > 0, uclu); kontrol('sohbet bitiyor, herkes serbest', biten >= olan - 12 && sikisan === 0, `${biten} biten · sorun ${sikisan} · en uzun ${uzunS.toFixed(0)} sn, ortalama ${(sureler.reduce((a, b) => a + b, 0) / sureler.length).toFixed(0)} sn`); kontrol('dinleyen konuşana dönük', ters === 0, ters); kontrol('sonra yürüyorlar', donmeyen === 0, donmeyen);
}
const bulustur = (n = 2) => { for (let d = 0; d < 40; d++) { const k = kur(); let S = null; O.x = 0; O.z = 3; kos(k.N, 90, () => { S = [...k.M._ic.kendi].find((q) => q.asama === 'konus' && q.no >= 1 && q.uye.length === n) ?? null; return !S; }); if (S) return { ...k, S }; } return null; };
for (const n of [2, 3]) { // yumruk: biri zorla devralınır
  const k = bulustur(n); if (!k) { kontrol(`${n} kişilik sohbet bulundu`, false); continue; } const { N, M, S, E } = k, [w, ...obur] = S.uye, Y = N.ekle({ ad: 'yumruk', sur: () => 0, birak() {} }); kontrol(`yumruk (${n} kişi): zorla alındı`, N.al(w, Y, true) && w.sahip === Y); kontrol('  sohbet kapandı, öbürleri serbest', !M._ic.kendi.has(S) && obur.every((q) => !q.sahip && q.tur === 'yuru') && !S.uye.some((q) => M._ic.uyeler.has(q)));
  kos(N, 3); kontrol('  yumruk yiyen yumrukta kalıyor, yazısı yok', w.sahip === Y && !E.L.son.some((q) => q.w === w)); N.birak(w); kos(N, 1); kontrol('  sonra o da yürüyor', w.gizli || w.tur === 'yuru');
}
{ const { N, S, M } = bulustur(), A = { x: S.M.x + 3, z: S.M.z, hiz: 8 }, uye = [...S.uye]; kos(N, 0.2, null, A, true); kontrol('araba gelince dağılıyorlar', !M._ic.kendi.has(S) && uye.every(serbest)); }
{ const { N, S, M, E } = bulustur(); O.x = 4000; kos(N, 1); kontrol('uzaklaşınca kalıntı yok', !M._ic.kendi.size && !M._ic.uyeler.size && !M._ic.ciftler.size && !N.yayalar.some((w) => w.sahip) && !E.L.son.length); O.x = 0; }
{ const { N, S, E } = bulustur(); O.x = S.M.x; O.z = S.M.z + 3; let yaya = 0, arabada = 0; kos(N, 4, () => { yaya += E.L.son.length; }); kos(N, 4, () => { arabada += E.L.son.length; }, { x: O.x, z: O.z + 20, hiz: 0 }, true); kontrol('yayayken yazı var, arabadayken yok', yaya > 0 && arabada === 0, `${yaya} / ${arabada}`); O.x = O.z = 0; }
{ const { N, S } = bulustur(); const w = S.uye[0]; w.x += 2; kos(N, 0.1); kontrol('itilince dağılıyorlar', S.uye.every(serbest)); }

// ---- balonların yeri: sahte sayfa (telefon boyu), gerçek kamera ----
{
  const THREE = await import('../ornek/lib/three.module.js'), kutu = { left: 380, right: 480, top: 120, bottom: 170, width: 100, height: 50 }, dugum = () => { const s = new Set(), e = { style: { setProperty() {} }, append() {}, setAttribute() {}, textContent: '', classList: { toggle: (c, g) => (g ? s.add(c) : s.delete(c)), contains: (c) => s.has(c) }, sinif: s, get offsetWidth() { return Math.min(230, 24 + e.textContent.length * 7); }, get offsetHeight() { return e.textContent.length > 29 ? 50 : 31; } }; return e; };
  const hep = []; let kapali = false; Object.assign(globalThis, { innerWidth: 860, innerHeight: 400, document: { createElement: () => { const e = dugum(); hep.push(e); return e; }, head: { append() {} }, body: { append() {} }, querySelector: () => (kapali ? {} : null), querySelectorAll: () => [{ getBoundingClientRect: () => kutu }], getElementById: () => null } });
  const kamera = new THREE.PerspectiveCamera(60, 860 / 400, 0.1, 500); kamera.position.set(0, 2, 6); kamera.lookAt(0, 1.6, 0); const B = balonlar({ kamera }), [b1, b2] = hep.slice(-2), S1 = {}, S2 = {}, yer = (e) => { const m = /translate3d\(([-\d.]+)px,([-\d.]+)px/.exec(e.style.transform); return { x0: +m[1], y0: +m[2], x1: +m[1] + e.offsetWidth, y1: +m[2] + e.offsetHeight }; }, ust = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0, K = { x0: 380, x1: 480, y0: 120, y1: 170 };
  B.ciz([{ S: S1, w: {}, d: 6, yazi: 'Çay içtin mi?', x: -2.5, y: 1.9, z: 0 }], 0.1); let q = yer(b1); kontrol('balon başın üstünde', b1.sinif.has('gor') && q.y1 < 200 && Math.abs((q.x0 + q.x1) / 2 - (430 - (2.5 / 6) * 346)) < 8, `${q.x0} ${q.y0}`);
  B.ciz([{ S: S1, w: {}, d: 6, yazi: 'Yolun ortasında durmayalım, gel.', x: 0, y: 1.9, z: 0 }, { S: S2, w: {}, d: 7, yazi: 'Pazardan. Bir şey almayacaktım.', x: 0.3, y: 1.9, z: -1 }], 0.1); for (let i = 0; i < 60; i++) B.ciz([{ S: S1, w: {}, d: 6, yazi: 'Yolun ortasında durmayalım, gel.', x: 0, y: 1.9, z: 0 }, { S: S2, w: {}, d: 7, yazi: 'Pazardan. Bir şey almayacaktım.', x: 0.3, y: 1.9, z: -1 }], 0.05);
  const G = [b1, b2].filter((e) => e.sinif.has('gor')).map(yer); kontrol('düğmenin ve birbirinin üstüne binmiyor', G.length > 0 && G.every((g) => !ust(g, K)) && !(G[1] && ust(G[0], G[1])), JSON.stringify(G)); kontrol('ekranın dışına taşmıyor', G.every((g) => g.x0 >= 0 && g.y0 >= 0 && g.x1 <= 860 && g.y1 <= 400));
  B.ciz([{ S: S1, w: {}, d: 6, yazi: 'Arkada', x: 0, y: 1.9, z: 12 }], 0.3); kontrol('kameranın arkasındaki çıkmıyor', !b1.sinif.has('gor') && !b2.sinif.has('gor')); kapali = true; B.ciz([{ S: S1, w: {}, d: 6, yazi: 'Defter açık', x: -2.5, y: 1.9, z: 0 }], 0.3); kontrol('defter ya da telefon açıkken gizli', !b1.sinif.has('gor') && !b2.sinif.has('gor')); delete globalThis.document;
}

// ---- 3) gerçek çarşı ve mahalle ----
{
  const THREE = await import('../ornek/lib/three.module.js'), { MAHALLELER, mahalleVeriHazirla } = await import('../ornek/mahalle.js'), { varsayilanTanim } = await import('../ornek/bina.js'), { binaDizini, yolDizini } = await import('../ornek/sahne.js'), { sokakKur } = await import('../ornek/sokak.js');
  const oku = (f) => JSON.parse(fs.readFileSync(new URL('../ornek/' + f, import.meta.url))), sehir = oku('veri/sehir.json'), bolgeler = oku('veri/bolgeler.json'), Zm = { y: () => 0 }; mahalleVeriHazirla(sehir, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`veri/mahalle/${a}.json`)));
  const dizin = binaDizini(sehir.binalar), yd = yolDizini(sehir.yollar), tanim = new Map(sehir.binalar.map((b) => [b.id, Object.assign(varsayilanTanim(b), b.ek)])); sokakKur(sehir, Zm, bolgeler, (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors }), {}, dizin, tanim, yd); Zm.yolUstunde = yd.uzerinde;
  for (const [ad, x, z, mobil] of [['çarşı', -3972, -2863, false], ['çarşı (telefon)', -3972, -2863, true], ['Ağrı Caddesi', -4709, -3032, false], ['merkez sokağı', -4100, -2900, false]]) {
    const N = yayaNpcKur(null, sehir, Zm, bolgeler, mobil ? 40 : 96, { mobil, dizin, veri, rasgele }), E = kayitci(), M = yayaSohbetKur(N, { zemin: Zm, dizin, mobil, rasgele, ortam: ORTAM, ekran: E }), P = { x, z }, g = new Set(); let icerde = 0, yolda = 0, t = 0, en = 0, kare = 0, iki = 0, ms = 0; const asil = M.guncelle; M.guncelle = (...a) => { const s = performance.now(); asil.apply(M, a); ms += performance.now() - s; };
    for (let k = 0; k < 120 * 30; k++) { const a = k / 30 * 0.12; P.x = x + Math.cos(a) * 9; P.z = z + Math.sin(a) * 9; const s = performance.now(); N.guncelle(1 / 30, P, null, false); const e = performance.now() - s; t += e; if (k > 60) en = Math.max(en, e); kare++; if (E.L.son.length) iki++; for (const S of M._ic.kendi) { g.add(S); for (const w of S.uye) { Zm.inceAtla = true; if (dizin.icinde(w.x, w.z) || Zm.engelMi?.(w.x, w.z)) icerde++; Zm.inceAtla = false; if (S.asama === 'konus' && w.h.kaldirim[w.i] && !w.h.yaya && yd.uzerinde(w.x, w.z)) yolda++; } } }
    kontrol(ad, !icerde && !yolda && E.L.enCok <= 2 && E.L.uzak < 10.6, `${g.size} buluşma (${[...g].filter((S) => S.uye.length === 3).length} üçlü) · ${E.L.gorulen.size} söz görüldü · zamanın %${(100 * iki / kare).toFixed(0)}'inde yazı var · duvarda ${icerde}, yolda ${yolda} · sohbetin payı ${(ms / kare).toFixed(3)} ms, bütün yayalar ${(t / kare).toFixed(3)} ms, en uzun ${en.toFixed(1)}`);
  }
}
console.log(kotu ? `${kotu} HATA` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
