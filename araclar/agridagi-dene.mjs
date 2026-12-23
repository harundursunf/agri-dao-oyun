// Ağrı Dağı oyunun içinde: bölge doğru yerde kurulur, kamplarda, zirvede, uçurumda, Küçük Ağrı'da gezilir; at, katır, kayak, slalom, balon, zirve görevi, şantiye eskisi gibi çalışır, uzaklaşınca bölge silinir.
// Süre değil KARE sayar (bir adım = 0,05 sn oyun zamanı = yavaş sunucuda bir kare). Ölçülen karelerde sahne gizlenir (çizim beklenmez), resimde açılır.
//   node araclar/agridagi-dene.mjs <etiket> <bölüm>[,bölüm] [--mobil]   bölümler: sehir eli kamp zirve kayak ucurum kucuk santiye cikis kis bahar hava carpmaat carpmatas carpmakayak   (her biri ayrı koşuda, aynı anda çalışabilir)
//   Çıktı: ciktilar/agridagi/oyun-<etiket>-<bölüm>-<ad>[-mobil].jpg · çıkış kodu: hata varsa 1, oyunda bağ yoksa 3
// Bilgisayarı yormadan: node araclar/uzak.mjs "npm i --no-save playwright-core >/dev/null && PLAYWRIGHT=playwright-core TARAYICI=chrome node araclar/agridagi-dene.mjs t1 zirve" --dal <dal> --bekle-dk 14
// Ortam: PLAYWRIGHT, TARAYICI (msedge | chrome | chromium), PORT, SINIR_DK (bölüm başına, 28), SUNUCUSUZ (sahte tarayıcıyla sınarken)
// Parçaların tarayıcısız sayı denetimi: araclar/agridagi-olc.mjs · oyunu açmadan görüntüsü: araclar/agridagi-studyo.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { AGRIDAGI, AGRIDAGI_KUTU, KAZI, KORU, KUCUK, izgaraOku } from '../ornek/agridagi-yer.js';

const KOK = path.join(import.meta.dirname, '..'), CIK = path.join(KOK, 'ciktilar', 'agridagi'); fs.mkdirSync(CIK, { recursive: true });
const BOLUMLER = ['sehir', 'eli', 'kamp', 'zirve', 'kayak', 'ucurum', 'kucuk', 'santiye', 'cikis', 'kis', 'bahar', 'hava', 'carpmaat', 'carpmatas', 'carpmakayak'], PARCA = ['arazi', 'buzul', 'ucurum', 'kaya', 'kamp', 'yol', 'hava', 'gorev'];
const mobil = process.argv.includes('--mobil'), [ET, bolumler] = process.argv.slice(2).filter((a) => !a.startsWith('--')), LISTE = (bolumler ?? '').split(',').filter(Boolean);
if (!ET || !LISTE.length || LISTE.some((q) => !BOLUMLER.includes(q))) { console.log(`Kullanım: node araclar/agridagi-dene.mjs <etiket> <bölüm>[,bölüm] [--mobil]\nBölümler: ${BOLUMLER.join(' ')}`); process.exit(2); }
const oku = (f) => { try { return fs.readFileSync(path.join(KOK, 'ornek', f), 'utf8'); } catch { return ''; } };
const eksik = [!/import\(\s*['"]\.\/agridagi\.js/.test(oku('ornek.js')) && 'ornek.js agridagi.js\'i içe aktarmıyor', !/__agridagi\b/.test(oku('ornek.js')) && 'ornek.js window.__agridagi\'yı vermiyor'].filter(Boolean);
if (eksik.length) { console.log('BAĞ YOK: Ağrı Dağı bölgesi oyuna bağlanmamış, bu deneme koşulamaz (parçaların hatası değil).\n  ' + eksik.join('\n  ')); process.exit(3); }
const yokParca = PARCA.filter((p) => !fs.existsSync(path.join(KOK, 'ornek', `agridagi-${p}.js`))); if (yokParca.length) console.log('henüz olmayan parçalar: ' + yokParca.join(', '));

// ---------- yerler (dag.js, binek.js, agridagi-gorev.js ile aynı) ve yükseltiden hesap ----------
const N = Object.fromEntries(KORU.map((k) => [k.ad, k])), YOL = JSON.parse(oku('veri/agridagi-yol.json') || 'null'), DURAK = YOL?.duraklar ?? {}, BALON = { x: -2400, z: -2200 }, SEHIR = { x: -3950, z: -2880 };
const DORU = { x: N.eli.x + 6.2, z: N.eli.z + 6.5 }, KATIR = { x: N.eli.x + 8.6, z: N.eli.z + 3.4 }, SEYIS = { x: 11185.5, z: -11807.8 }, YEMLIK = { x: 11195.2, z: -11808.8 }, SULUK = { x: 11197.5, z: -11803.5 };
const KENAR = { x: 14800, z: -21720, yon: 1.83 }, SEYIR = DURAK.ucurumSeyir ?? { x: 17420, z: -23188, yon: -1.056 };
const _q = fs.readFileSync(path.join(KOK, 'ornek/veri/dag.bin')), H = new Float32Array(_q.buffer.slice(_q.byteOffset, _q.byteOffset + _q.length)), yer = (x, z) => izgaraOku(H, x, z, AGRIDAGI_KUTU);
const yonu = (a, c) => Math.atan2(c.x - a.x, c.z - a.z);
const diklik = (x, z, a, m) => { let s = 0; for (let t = 1.5; t <= m; t += 1.5) s = Math.max(s, Math.abs(yer(x + Math.sin(a) * t, z + Math.cos(a) * t) - yer(x + Math.sin(a) * (t - 1.5), z + Math.cos(a) * (t - 1.5))) / 1.5); return s; };
const duzYon = (x, z, m = 12) => { let en = 1e9, yon = 0; for (let a = 0; a < 6.28; a += 0.1) { const s = diklik(x, z, a, m); if (s < en) { en = s; yon = a; } } return yon; }; // yürünecek en düz yön

const bekle = (ms) => new Promise((c) => setTimeout(c, ms)), T0 = Date.now(), sn = () => ((Date.now() - T0) / 1000).toFixed(0);
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
let hata = 0, tarayici, sunucu, PORT = 0, BOLUM = '', ADIM = 'başlangıç';
const kontrol = (k, m) => { if (!k) hata++; console.log(k ? '  tamam' : '  HATA ', m); return !!k; }, bilgi = (m) => console.log('  ' + m), adim = (a) => { ADIM = a; };
const kapat = async () => { await tarayici?.close().catch(() => {}); sunucu?.kill(); }, SINIR_DK = +(process.env.SINIR_DK ?? 28) * LISTE.length; // takılırsa nerede kaldığını yazıp biter
const nobet = setTimeout(async () => { console.log(`HATA süre doldu (${SINIR_DK} dk): bölüm ${BOLUM}, adım "${ADIM}"`); await Promise.race([kapat(), bekle(5000)]); process.exit(1); }, SINIR_DK * 60000); nobet.unref();

const gorulen = new Map(), tekrar = (m) => { const n = (gorulen.get(m) ?? 0) + 1; gorulen.set(m, n); if (n === 1) { hata++; console.log(m); } }; // her karede yinelenen hata bir kez yazılır, sayısı bölüm sonunda

async function ac(bolum, { saat = 11, hava = '&hava=acik&mevsim=yaz' } = {}) {
  const baglam = await tarayici.newContext({ viewport: mobil ? { width: 844, height: 390 } : { width: 960, height: 540 } }), s = await baglam.newPage(); s.setDefaultTimeout(600000); s.istek = new Set(); s.kurSure = null;
  s.on('pageerror', (e) => tekrar(`  sayfa hatası ${e.message.slice(0, 400)} ${(e.stack ?? '').split('\n')[1] ?? ''}`));
  s.on('console', (m) => { const t = m.text(); if (/ağrı dağı kuruldu/.test(t)) s.kurSure = t; if ((m.type() === 'error' && !/favicon|404/.test(t)) || (m.type() === 'warning' && /shader|program|ağrı dağı|agridagi/i.test(t) && !/KHR_parallel/.test(t))) tekrar(`  konsol ${m.type()} ${t.slice(0, 700)}`); });
  s.on('request', (q) => { const u = new URL(q.url()).pathname; if (/agridagi/.test(u)) s.istek.add(u.split('/').pop()); }); s.on('response', (q) => { if (q.status() >= 400 && /agridagi/.test(q.url())) { hata++; console.log('  HATA  bulunamadı:', q.url()); } });
  // bütün işlerin ehliyeti ve aracı açık: kilitliyse F yalnız fiyat söyler
  await s.addInitScript(() => { try { if (!localStorage.getItem('agrida_araclar_v1')) localStorage.setItem('agrida_araclar_v1', JSON.stringify({ sahip: ['sedan', 'kesif', 'at', 'esek', 'kayak', 'balon', 'santiye'], kazanc: {}, surum: 2 })); } catch {} });
  adim('açılış'); const t0 = Date.now(); await s.goto(`http://localhost:${PORT}/?saat=${saat}&ao=0&hayatsiz&fps=0${hava}${mobil ? '&mobil' : ''}`, { timeout: 300000 });
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '')); await s.evaluate(() => document.getElementById('menuBasla')?.click()); await bekle(1500);
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true, timeout: 20000 }).catch(() => {}); await s.waitForFunction(() => window.__oyun && window.__sahne && window.__arazi);
  const O = { s, kapat: () => baglam.close().catch(() => {}),
    // n adım: her biri 0,05 sn oyun zamanı (yavaşta bir kare). izle: sayfada her karede çalışan işlev metni (d: birikim nesnesi, O: __oyun); false dönerse biter
    kare: (n, izle = null, gorunur = false) => s.evaluate(([n, izle, gorunur]) => new Promise((c, r) => { const d = { kare: 0 }, f = izle ? new Function('d', 'O', izle) : null; let g = 0, son = performance.now(); window.__sahne.visible = gorunur;
      const k = () => { try { const t = performance.now(); g += Math.min((t - son) / 1000, 0.05); son = t; d.kare++; if (f?.(d, window.__oyun) === false || g >= n * 0.05 - 1e-6) { window.__sahne.visible = true; d.sure = g; c(d); } else requestAnimationFrame(k); } catch (e) { window.__sahne.visible = true; r(e); } }; requestAnimationFrame(k); }), [n, izle, gorunur]),
    durum: () => s.evaluate(() => { const o = window.__oyun, y = document.getElementById('olcum')?.textContent ?? '', b = document.getElementById('bildirim'); return { x: o.x, y: o.y, z: o.z, zeminY: o.zeminY, kip: o.kip, etkilesim: o.etkilesim, para: o.para, gorev: o.gorev ? { id: o.gorev.id, idx: o.gorev.idx } : null, bildirim: b && b.style.display !== 'none' ? b.textContent : '', olcum: y, cizim: +(y.match(/(\d+) çizim/)?.[1] ?? NaN), ucgen: +(y.match(/([\d.]+) M/)?.[1] ?? NaN) }; }),
    git: (x, z, kip = 'yaya', yon = 0) => s.evaluate(([x, z, kip, yon]) => window.__oyun.testGit(x, z, kip, yon), [x, z, kip, yon]),
    // ölçüm yazısı 0,5 saniyede bir ve gösterilen kareden yazılır: sahne açıkken birkaç kare bekle
    olc: async () => { await O.kare(4, null, true); await bekle(600); await O.kare(3, null, true); return O.durum(); },
    cek: async (ad, kac = 4) => { adim('resim ' + ad); await O.kare(kac, null, true); const f = `oyun-${ET}-${bolum}-${ad}${mobil ? '-mobil' : ''}.jpg`; fs.writeFileSync(path.join(CIK, f), await s.screenshot({ type: 'jpeg', quality: 88 })); const d = await O.durum(); bilgi(`resim ciktilar/agridagi/${f} · ${d.olcum}`); return d; },
    // serbest kamera (fotoğraf modu): (x, z)'de yerden yuk metre yukarıdan hedefe bakar
    foto: async (ad, x, z, yuk, hedef, kac = 4) => { await s.evaluate(([x, z, yuk, h]) => { const y = window.__zemin.y(x, z) + yuk; window.__oyun.fotoKamera(x, y, z, Math.atan2(h.x - x, h.z - z), Math.atan2(h.y - y, Math.hypot(h.x - x, h.z - z))); }, [x, z, yuk, hedef]); await O.kare(20); const d = await O.cek(ad, kac); await s.keyboard.press('Escape'); await O.kare(3); return d; },
    sade: (acik = true) => s.evaluate((a) => { let e = document.getElementById('__sade'); if (!e) { e = document.createElement('style'); e.id = '__sade'; document.head.append(e); } e.textContent = a ? '.panel, #harita, #sagDugmeler, #telefon, #dokunmatik, #olcum, #fotoBar, #binekHud { visibility: hidden !important; }' : ''; }, acik),
    aglar: () => s.evaluate((L) => { const r = {}; for (const ad of L) { let v = null; window.__sahne.traverse((o) => { if (o.name !== ad) return; let g = true; for (let p = o; p && p !== window.__sahne; p = p.parent) g &&= p.visible; v = v || g; }); r[ad] = v; } return r; }, ['arazi_dag', 'arazi_dag_uzak', 'agridagi', 'dag_kaya', 'dag_volkanik_kayalar', 'dag_buzul_yarik']), // null: sahnede yok, true: çizilir
    // bölge kurulana dek bekle; bağ çalışmıyorsa anlaşılır söyle
    bolge: async () => {
      adim('bölgenin kurulması'); const t = Date.now(); await O.kare(20);
      for (let i = 0; i < 400; i++) {
        const d = await s.evaluate(() => { const t = window.__agridagi; return { hazir: !!t?.hazir && !t.silindi, parca: Object.keys(t?.T?.parca ?? {}) }; });
        if (d.hazir) {
          kontrol(true, `bölge kuruldu: ${((Date.now() - t) / 1000).toFixed(0)} sn, parçalar ${d.parca.join(', ')}${s.kurSure ? ' · ' + s.kurSure.replace(/^.*?\(ms\)\s*/, 'ms ') : ''}`); const yok = PARCA.filter((p) => !d.parca.includes(p)); kontrol(!yok.length, `sekiz parça da kurulu${yok.length ? ' (eksik: ' + yok.join(', ') + ')' : ''}`);
          await O.kare(16); const a = await O.aglar(), acik = Object.keys(a).filter((q) => q !== 'agridagi' && a[q]); kontrol(a.agridagi && !acik.length, acik.length ? `yenisi kurulu ama eskisi de çiziliyor: ${acik.join(', ')}` : 'bölge sahnede, eski dağ ağları, kayaları ve yarıkları gizli'); return true;
        }
        if (i > 12 && !s.istek.has('agridagi-arazi.js')) { kontrol(false, 'BAĞ ÇALIŞMIYOR: oyuncu bölgede ama agridagi-arazi.js istenmedi (ornek.js bolgeHazirla bağına bak)'); return false; }
        await O.kare(4); await bekle(150);
      }
      kontrol(false, 'bölge kurulmadı (window.__agridagi.hazir gelmedi)'); return false; },
    // parça başına görünür çizim ve üçgen (bakış açısından bağımsız; bütçe denetimi agridagi-olc.mjs'te)
    parcaRapor: () => s.evaluate(() => Object.entries(window.__agridagi?.T?.parca ?? {}).filter(([, p]) => p.grup).map(([a, p]) => { let c = 0, u = 0; p.grup.traverseVisible((o) => { if (!(o.isMesh || o.isPoints) || o.count === 0) return; const g = o.geometry; c++; u += (g.index?.count ?? g.attributes.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry && Number.isFinite(g.instanceCount) ? g.instanceCount : 1); }); return `${a} ${c} çizim ${Math.round(u / 1000)} bin üçgen`; }).join(' · ')),
    // etkileşim yazısı desene uyana dek bekle, F'ye bas; kip verildiyse o kipe geçti mi
    f: async (ad, desen, kip = null) => {
      adim(ad); let d = await O.durum(); for (let i = 0; i < 15 && !desen.test(d.etkilesim); i++) { await O.kare(4); d = await O.durum(); }
      const ok = desen.test(d.etkilesim); if (!kontrol(ok, `${ad}: ${ok ? 'seçiliyor' : 'SEÇİLEMİYOR, ekranda'} ("${d.etkilesim}")`)) return null;
      await s.keyboard.press('KeyF'); await O.kare(6); d = await O.durum(); if (kip && !kontrol(d.kip === kip, `${ad}: F işledi, kip ${d.kip}${d.bildirim ? ` · "${d.bildirim.slice(0, 90)}"` : ''}`)) return null; return d; },
    // telefondaki (T) görev sekmesinden görev başlat
    gorevBaslat: async (id) => { adim('görev ' + id); await s.keyboard.press('KeyT'); await O.kare(4); const v = await s.evaluate((id) => { document.querySelector('#telSekmeler button[data-sekme="gorev"]')?.click(); const b = document.querySelector(`[data-gor="${id}"]`); b?.click(); return !!b; }, id); await O.kare(6); const d = await O.durum(); return kontrol(v && d.gorev?.id === id, `telefondan "${id}" başladı${v ? '' : ' (düğmesi yok)'}`) ? d : null; },
    // sürüş: izle metni window.__tus(tuş, basılı) ile kare kare tuş basar; sonunda hepsi bırakılır
    sur: async (n, izle) => { await s.evaluate(() => { const bas = {}; window.__tus = (k, a) => { if (!!bas[k] === a) return; bas[k] = a; dispatchEvent(new KeyboardEvent(a ? 'keydown' : 'keyup', { code: k, bubbles: true })); }; }); try { return await O.kare(n, izle); } finally { await s.evaluate(() => { for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) window.__tus(k, false); }); } },
    // 4x4'ü (x, z)'ye koy, yanına in, F ile bin
    arazi: async (x, z, yon) => { await s.evaluate(([x, z, yon]) => { window.__arazi.konumla(x, z, yon); const a = window.__arazi.surus; window.__oyun.testGit(a.x + Math.cos(yon) * 2.6, a.z - Math.sin(yon) * 2.6, 'yaya', yon); }, [x, z, yon]); await O.kare(8); for (let i = 0; i < 5; i++) { if ((await O.durum()).kip === 'arazi') return true; await s.keyboard.press('KeyF'); await O.kare(6); } return (await O.durum()).kip === 'arazi'; },
  };
  const k0 = Date.now(), k = await O.kare(6, null, true); console.log(`  açıldı ${((k0 - t0) / 1000).toFixed(0)} sn, kare başına ${((Date.now() - k0) / k.kare / 1000).toFixed(2)} sn`); return O;
}
// şehirden dağ görünüşü (agridagi-uzak.js, agridagi-hava.js) açılışta yüklenir; ayrıntı parçaları yalnız dağa yaklaşınca
const bolgeUzak = async (O) => { const fazla = [...O.s.istek].filter((f) => PARCA.some((p) => p !== 'hava' && p !== 'gorev' /* 10 KB; harita.js durak adlarını ondan alır */ && f === `agridagi-${p}.js`)); return kontrol(!fazla.length, fazla.length ? `bölge uzaktayken yüklenen dosya: ${fazla.join(', ')}` : 'bölge uzaktayken ayrıntı parçaları yüklenmedi'); };
const uzakBekle = async (O) => { adim('uzak görünüş'); for (let i = 0; i < 200; i++) { const n = await O.s.evaluate(() => window.__agridagiUzak?.parca?.length ?? -1); if (n >= 0) return kontrol(n === 2, `şehirden görünen dağ kuruldu: ${n} parça (renk ve bulut)`); await O.kare(4); await bekle(200); } return kontrol(false, 'window.__agridagiUzak gelmedi'); };

// her karede: ayak ile zemin arasındaki fark, yol, bir karedeki en büyük yükseklik sıçraması
const IZLE = 'const f = Math.abs(O.y - O.zeminY); d.fark = Math.max(d.fark ?? 0, f); if (d.x !== undefined) d.yol = (d.yol ?? 0) + Math.hypot(O.x - d.x, O.z - d.z); if (d.y !== undefined) d.sicra = Math.max(d.sicra ?? 0, Math.abs(O.y - d.y)); d.x = O.x; d.y = O.y; d.z = O.z; d.y0 ??= O.y; d.x0 ??= O.x; d.z0 ??= O.z; d.uzak = Math.hypot(O.x - d.x0, O.z - d.z0); if (!Number.isFinite(O.x + O.y + O.z)) { d.nan = true; return false; }';
const bas = async (O, tuslar, n, izle) => { for (const t of tuslar) await O.s.keyboard.down(t); try { return await O.kare(n, izle); } finally { for (const t of tuslar) await O.s.keyboard.up(t); } };
const yuru = async (O, n, ad) => { adim('yürüyüş: ' + ad); const d = await bas(O, ['KeyW'], n, IZLE); kontrol(!d.nan && d.fark < 0.35 && (d.uzak ?? 0) > n * 0.02, `${ad}: ${(d.uzak ?? 0).toFixed(1)} m yürüdü (${d.kare} kare), ayak-zemin farkı en çok ${d.fark?.toFixed(2)} m, bir karede en çok ${d.sicra?.toFixed(2)} m yükseklik`); return d; };
const yuruDuz = async (O, x, z, n, ad) => { await O.git(x, z, 'yaya', duzYon(x, z)); await O.kare(6); return yuru(O, n, ad); };
const dagda = (O, x, z, yon, bekleme = 6) => O.git(x, z, 'yaya', yon).then(() => O.kare(bekleme)); // bölge kurulduktan sonra bir kez daha konur: yüklenirken geçen kareler oyuncuyu kaydırmış olabilir
const mevsimKari = async (O, bek) => { const v = await O.s.evaluate(async () => (await import(new URL('agridagi-yer.js', location.href).href)).MEVSIM_KAR?.value ?? null); return kontrol(v === bek, `mevsim karının alt sınırı ${v} m (beklenen ${bek})`); }; // agridagi-yer.js MEVSIM_KAR
const temiz = async (O, d, ad) => kontrol(Math.abs(d.y - d.zeminY) < 0.4, `${ad}: yükseklik ${d.y} m, zemin ${d.zeminY}`);

const B = {
  // şehirden dağ (gündüz, gün doğumu) ve balon: kalkış alanından dağa bakılır
  async sehir() {
    const Z = { x: AGRIDAGI.x, z: AGRIDAGI.z, y: 4300 }, B0 = { x: BALON.x - 2.4, z: BALON.z + 2 }; let O = await ac('sehir'); await O.kare(40); await bolgeUzak(O); await uzakBekle(O);
    const u = await O.s.evaluate(([x, z]) => ({ bag: !!window.__agridagi, y: window.__zemin.y(x, z) }), [AGRIDAGI.x, AGRIDAGI.z]), a = await O.aglar(); kontrol(!u.bag && !a.agridagi, 'window.__agridagi şehirdeyken boş'); kontrol(Math.abs(u.y - 5114) < 12, `zemin.y zirvede ${u.y.toFixed(1)} m`); kontrol(a.arazi_dag_uzak && !a.arazi_dag, 'şehirden yarım çözünürlüklü dağ çiziliyor, tam ağ gizli');
    await O.sade(); await O.foto('gunduz', SEHIR.x, SEHIR.z, 38, Z); await O.git(B0.x, B0.z, 'yaya', yonu(B0, AGRIDAGI)); await O.kare(10);
    for (let i = 0; i < 160 && !/balon/i.test((await O.durum()).etkilesim); i++) { await O.kare(4); await bekle(250); } // balon kipi açılıştan sonra sırayla kurulur
    if (await O.f('balona bin', /balon/i, 'balon')) {
      adim('balon uçuşu'); let d = await bas(O, ['Space'], 160, `${IZLE} return O.y - O.zeminY < 32;`); kontrol(d.y - d.y0 > 12, `balon yükseldi: ${(d.y - d.y0).toFixed(0)} m (${d.sure.toFixed(0)} sn)`); await O.cek('balondan');
      d = await bas(O, ['KeyS'], 1200, `${IZLE} return O.y - O.zeminY > 0.35;`); d = await O.kare(60, 'return !/in$/.test(O.etkilesim);'); await O.f('balondan in', /Balondan in/, 'yaya');
    }
    await O.kapat(); console.log('  -- gün doğumu (?saat=6)'); O = await ac('sehir', { saat: 6 }); await O.kare(20); await uzakBekle(O); const g = await O.s.evaluate(() => window.__oyun.zaman?.saat ?? null); kontrol(g !== null && Math.abs(g - 6) < 0.5, `oyunda saat ${g?.toFixed?.(2)}`); await O.sade(); await O.foto('gundogumu', SEHIR.x, SEHIR.z, 38, Z); await O.foto('gundogumu-alan', B0.x, B0.z, 2.2, Z);
  },
  // çiftlik (eli): at, at yarışı, katır ikmali, yemlik
  async eli() {
    const O = await ac('eli'); await bolgeUzak(O); await dagda(O, N.eli.x + 4, N.eli.z + 10, 2.75); if (!(await O.bolge())) return; await dagda(O, N.eli.x + 4, N.eli.z + 10, 2.75, 10); await temiz(O, await O.durum(), 'çiftlik'); await O.sade(); await O.cek('ciftlik'); bilgi(await O.parcaRapor());
    await dagda(O, DORU.x - 0.8, DORU.z + 1.2, 2.4); if (await O.f('ata bin', /^F · Ata bin/, 'binek')) {
      adim('at sürüşü'); const d = await bas(O, ['KeyW'], 360, `${IZLE} return d.uzak < 45;`); kontrol(!d.nan && d.uzak >= 30 && d.fark < 0.7, `atla ${d.uzak?.toFixed(0)} m gitti (${d.sure.toFixed(0)} sn), zeminden en çok ${d.fark?.toFixed(2)} m, bir karede en çok ${d.sicra?.toFixed(2)} m`); await O.cek('at'); await O.kare(20); await O.f('attan in', /İn$/, 'yaya');
    }
    // bakım ve işler: sonuç kayıttan (hayvanların sevgisi), binek panelinin iş satırından, paradan ve iletiden okunur. Aynı yerde ikinci F işi iptal eder, yazısı da "iptal et" olmalı
    const hud = () => O.s.evaluate(() => { const y = (id) => document.getElementById(id), g = y('bhGorev'); let t = 0; try { for (const b of Object.values(JSON.parse(localStorage.getItem('agrida_binek_v1') ?? '{}'))) t += b.sevgi - 45; } catch {} return { sevgi: t, is: g && g.style.display !== 'none' ? g.textContent : '' }; });
    for (const [ad, q, desen] of [['yemlik', { x: YEMLIK.x + 0.4, z: YEMLIK.z - 1 }, /besle/i], ['suluk', { x: SULUK.x + 1, z: SULUK.z - 0.6 }, /su ver/i]]) { await dagda(O, q.x, q.z, 0); const once = await hud(); if (await O.f(ad, desen)) { const h = await hud(); kontrol(h.sevgi > once.sevgi, `${ad} işledi: hayvanların sevgisi ${h.sevgi - once.sevgi} arttı`); } }
    const YARIS = { x: SEYIS.x - 0.6, z: SEYIS.z + 0.4 }, basla = async (ad, q, desen, is, ileti) => { await dagda(O, q.x, q.z, 0.4); const d = await O.f(ad, desen, 'binek'); if (!d) return false; const h = await hud(); return kontrol(is.test(h.is) && ileti.test(d.bildirim), `${ad} başladı: panel "${h.is}", ileti "${d.bildirim}"`); };
    let kq = { x: KATIR.x - 1.8, z: KATIR.z - 2 }; const ikmal = (ad) => basla(ad, kq, /yük bağla/i, /İkmal/, /katıra bağlandı/i), yaris = (ad) => basla(ad, YARIS, /At yarışı \/ tur/, /Yarışı/, /yarışı başladı/i);
    for (const [ad, basIs, iptalYazi] of [['katır ikmali', ikmal, /İkmal görevini iptal et/], ['at yarışı', yaris, /At yarışını iptal et/]]) { // başla, biraz git, in, "iptal et" yazısıyla iptal et
      if (!(await basIs(ad))) continue; const d = await bas(O, ['KeyW'], 40, IZLE); kontrol(d.uzak > 1, `${ad}: ${d.uzak?.toFixed(1)} m gitti`); await O.f(`${ad}: in`, /İn$/, 'yaya'); if (ad === 'katır ikmali') { const e = await O.durum(); kq = { x: e.x - 1.2 - 1.8, z: e.z - 0.8 - 2.2 }; } // katır binicinin 1,45 m solunda durur, yük yeri onun 2 m gerisinde
      const q = ad === 'at yarışı' ? YARIS : kq; await dagda(O, q.x, q.z, 0); const e = await O.f(`${ad}: iş sürerken iptal yazısı`, iptalYazi); if (e) { const h = await hud(); kontrol(!h.is && /iptal edildi/.test(e.bildirim), `${ad} iptal oldu: ileti "${e.bildirim}"${h.is ? `, panelde hâlâ "${h.is}"` : ''}`); }
    }
    // işi sonuna kadar götür. Yarış: 8 kapı (binek.js parkurNoktalari), tırısla; 70 sn altı +100 ₺
    if (await yaris('at yarışı (baştan sona)')) {
      adim('yarış parkuru'); const KAPI = [[24, 16], [54, 12], [76, -18], [58, -56], [18, -72], [-22, -52], [-30, -12], [8, 18]].map(([x, z]) => [N.eli.x + x, N.eli.z + z]), once = (await O.durum()).para;
      const SUR = `${IZLE} const t = document.getElementById('bhGorev'), i = t && t.style.display !== 'none' ? +(t.textContent.match(/Kapı (\\d+)/)?.[1] ?? 0) - 1 : -1; if (i < 0) return false; d.kapi = i + 1; const h = ${JSON.stringify(KAPI)}[i]; d.px ??= O.x; d.pz ??= O.z; const mx = O.x - d.px, mz = O.z - d.pz; if (Math.hypot(mx, mz) > 0.8) { d.yon = Math.atan2(mx, mz); d.px = O.x; d.pz = O.z; }
        if (d.yon !== undefined) { let a = Math.atan2(h[0] - O.x, h[1] - O.z) - d.yon; a = Math.atan2(Math.sin(a), Math.cos(a)); window.__tus('KeyA', a > 0.08); window.__tus('KeyD', a < -0.08); } window.__tus('KeyW', true);`;
      const d = await O.sur(2400, SUR), e = await O.durum(), sure = +(e.bildirim.match(/([\d.]+) sn/)?.[1] ?? NaN), odul = e.para - once; kontrol(odul === (sure < 70 ? 450 : 350) && !d.nan && d.fark < 0.7, `yarış bitti: ${d.kapi}/8 kapı, ${d.yol?.toFixed(0)} m, ${sure} sn, ödül ${odul} ₺, zeminden en çok ${d.fark?.toFixed(2)} m`); kontrol(/tamamlandı|Parkur bitti/.test(e.bildirim), `ödül iletisi: "${e.bildirim}"`); await O.kare(10); await O.f('yarıştan sonra attan in', /İn$/, 'yaya');
    }
    // ikmal: çiftlikten 2. kampa 7,5 km; katır (binicisiyle) kampın 45 m yakınına taşınır, son bölüm sürülür
    if (await ikmal('katır ikmali (teslim)')) {
      adim('ikmal teslimi'); const m = N.kamp2; let en = 9, p = null; for (let a = 0; a < 6.28; a += 0.2) { const q = { x: m.x + Math.sin(a) * 45, z: m.z + Math.cos(a) * 45 }, t = diklik(q.x, q.z, yonu(q, m), 30); if (t < en) { en = t; p = q; } }
      const once = (await O.durum()).para, v = await O.s.evaluate(([x, z, yon]) => { const k = window.__agridagi.T.ctx.kip.aktif, b = k?.binekler?.find((q) => q.id === 'eli-katir'); if (!b) return false; Object.assign(b, { x, z, yon, y: window.__zemin.y(x, z) }); return true; }, [p.x, p.z, yonu(p, m)]); await O.kare(8);
      if (kontrol(v, 'katır 2. kampın 45 m yakınına taşındı')) { const h = await hud(), d = await bas(O, ['KeyW'], 400, `${IZLE} return document.getElementById('bhGorev')?.style.display !== 'none';`), e = await O.durum(); kontrol(/İkmal/.test(h.is) && e.para - once === 500 && d.fark < 0.7, `2. kampta teslim edildi: ${d.uzak?.toFixed(0)} m sürüldü, ödül ${e.para - once} ₺ (önce panel "${h.is}")`); kontrol(/teslim edildi|ulaştırıldı/.test(e.bildirim), `ödül iletisi: "${e.bildirim}"`); await O.kare(10); await O.f('teslimden sonra in', /İn$/, 'yaya'); }
    }
  },
  // 1. ve 2. kamp, aradaki patika
  async kamp() {
    const O = await ac('kamp'), k = N.kamp1, m = N.kamp2; await dagda(O, k.x - 4, k.z + 12, yonu(k, m)); if (!(await O.bolge())) return; await dagda(O, k.x - 4, k.z + 12, yonu({ x: k.x - 4, z: k.z + 12 }, k), 10); await temiz(O, await O.durum(), '1. kamp'); await O.sade(); await O.cek('kamp1'); await yuruDuz(O, k.x, k.z, 60, '1. kampta');
    const p = YOL?.patikalar?.[0]?.n ?? [], i = p.findIndex(([x, z], j) => j > 2 && j < p.length - 8 && Math.hypot(x - k.x, z - k.z) < 260 && Math.hypot(x - k.x, z - k.z) > 90 && z < k.z);
    if (kontrol(i > 0, 'veri/agridagi-yol.json: 1. kampın üstünde patika var')) { const a = { x: p[i][0], z: p[i][1] }, c = { x: p[i + 3][0], z: p[i + 3][1] }; await dagda(O, a.x, a.z, yonu(a, c)); await yuru(O, 60, 'patikada (yokuş yukarı)'); await O.cek('patika'); }
    await dagda(O, m.x - 3, m.z + 11, yonu({ x: m.x - 3, z: m.z + 11 }, m), 10); await temiz(O, await O.durum(), '2. kamp'); await O.cek('kamp2'); bilgi(await O.parcaRapor()); await yuruDuz(O, m.x, m.z, 60, '2. kampta');
  },
  // zirve defteri, zirvede kayak takma, zirve görevi (telefondan), havadan görünüş
  async zirve() {
    const O = await ac('zirve'), S = O.s, n = { x: 14601.4, z: -20133.2 }, kayit = () => S.evaluate(() => { try { return JSON.parse(localStorage.getItem('agrida_agridagi_v1') ?? 'null')?.defter ?? null; } catch { return 'bozuk'; } }); await dagda(O, n.x, n.z, 1.03); if (!(await O.bolge())) return; await dagda(O, n.x, n.z, 1.03, 10);
    let d = await O.durum(); kontrol(Math.abs(d.y - 5114) < 8, `zirve yüksekliği ${d.y} m (veri 5.114)`); await temiz(O, d, 'zirve'); await O.cek('etkilesim'); const once = await kayit(); d = await O.f('zirve defteri', /defter/i); // 'kayak-tak' da seçilebilir: defter öne geçmeli
    if (d) { const s = await kayit(); kontrol(!once && /^\d{4}-\d\d-\d\d$/.test(s ?? ''), `defter imzalandı ve kaydedildi: ${s} · "${d.bildirim}"`); d = await O.f('defterden sonra kayak tak', /Kayak tak/, 'kayak'); if (d) await O.f('zirvede kayağı çıkar', /Kayağı çıkar/, 'yaya'); }
    await dagda(O, n.x, n.z, 1.03, 8); await O.sade(); await O.cek('manzara'); bilgi(await O.parcaRapor()); await yuruDuz(O, n.x, n.z, 30, 'zirvede');
    d = await O.gorevBaslat('zirveGorev'); if (d) { const para = d.para; kontrol(Math.hypot(d.x - N.eli.x, d.z - N.eli.z) < 8, `görev çiftlikten başladı: ${d.x}, ${d.z}`);
      for (const [i, q] of [N.kamp1, N.kamp2, N.zirve].entries()) { await dagda(O, q.x + 6, q.z + 6, 2.7, 8); d = await O.durum(); kontrol(i < 2 ? d.gorev?.idx === i + 1 : !d.gorev, `${q.ad} görevde sayıldı (${i + 1}/3)`); } kontrol(d.para >= para + 650, `görev ödülü: ${para} → ${d.para} ₺`); }
    await O.foto('havadan', 12300, -17300, 900, { x: AGRIDAGI.x, z: AGRIDAGI.z, y: 4500 });
  },
  // kayak: takılır, en az 40 m kayar, takılmaz, döner, durur; telefondan slalom
  async kayak() {
    const O = await ac('kayak'), k = N.kayak; await dagda(O, k.x, k.z, 0); if (!(await O.bolge())) return; await dagda(O, k.x, k.z, yonu(k, N.kamp2), 10); await temiz(O, await O.durum(), 'kayak yeri'); await O.sade(); await O.cek('yamac');
    const KAY = `${IZLE} d.hiz = Math.max(d.hiz ?? 0, O.hiz); if (O.kip !== 'kayak') { d.cikti = 1; return false; } if (d.kare > 60 && O.hiz < 1.5) d.takildi = (d.takildi ?? 0) + 1;`;
    if (await O.f('kayak tak', /Kayak tak/, 'kayak')) {
      adim('kayış'); let d = await bas(O, ['KeyW'], 260, `${KAY} return d.uzak < 120;`); kontrol(!d.nan && !d.cikti && d.uzak >= 40, `${d.uzak?.toFixed(0)} m kaydı (${d.sure.toFixed(1)} sn), en çok ${d.hiz?.toFixed(0)} km/sa, ${(d.y0 - d.y).toFixed(0)} m indi`); kontrol(!d.takildi && d.fark < 0.35 && d.sicra < 3, `düşme ve takılma yok: duran kare ${d.takildi ?? 0}, zeminden en çok ${d.fark?.toFixed(2)} m, bir karede en çok ${d.sicra?.toFixed(2)} m`);
      await O.cek('kayis'); d = await bas(O, ['KeyA', 'KeyW'], 24, KAY); const e = await bas(O, ['KeyD', 'KeyW'], 40, KAY); kontrol(!d.nan && !e.nan && !d.takildi && !e.takildi && e.fark < 0.35, `sola ve sağa döndü, ${(d.yol + e.yol).toFixed(0)} m daha`); d = await bas(O, ['KeyS'], 240, `${KAY} return O.hiz > 3;`); kontrol(d.sure < 11.5, `kar sapanıyla durdu (${d.sure.toFixed(1)} sn)`); await O.f('kayağı çıkar', /Kayağı çıkar/, 'yaya');
    }
    const d = await O.gorevBaslat('slalom'); if (d) { kontrol(d.kip === 'kayak' && Math.hypot(d.x - k.x, d.z - k.z) < 30, `slalom kayakla başladı: ${d.x}, ${d.z}`); await O.cek('slalom');
      const SLA = `${KAY} const h = O.gorev?.hedef; if (!h) return false; d.kapi = O.gorev.idx; d.px ??= O.x; d.pz ??= O.z; const mx = O.x - d.px, mz = O.z - d.pz; if (Math.hypot(mx, mz) > 0.8) { d.yon = Math.atan2(mx, mz); d.px = O.x; d.pz = O.z; }
        if (d.yon !== undefined) { let a = Math.atan2(h.x - O.x, h.z - O.z) - d.yon; a = Math.atan2(Math.sin(a), Math.cos(a)); window.__tus('KeyA', a > 0.08); window.__tus('KeyD', a < -0.08); } window.__tus('KeyW', O.hiz < 25); window.__tus('KeyS', O.hiz > 38);`;
      const para = d.para, e = await O.sur(1400, SLA), q = await O.durum(); kontrol(!q.gorev && q.para >= para + 380 && !e.takildi, `slalom bitti: 10 kapı, ${e.yol?.toFixed(0)} m, ${e.sure.toFixed(0)} sn, ödül ${q.para - para} ₺${q.gorev ? ` (kapı ${e.kapi}'de kaldı)` : ''}`); }
  },
  // kuzeydoğu uçurumunun kenarı, Ahura seyir yeri
  async ucurum() {
    const O = await ac('ucurum'), k = KENAR, c = SEYIR; await dagda(O, k.x, k.z, k.yon); if (!(await O.bolge())) return; await dagda(O, k.x, k.z, k.yon, 10); await temiz(O, await O.durum(), 'uçurum kenarı'); await O.sade(); await O.cek('kenar'); bilgi(await O.parcaRapor()); await yuruDuz(O, k.x, k.z, 60, 'uçurum kenarında');
    await dagda(O, c.x, c.z, c.yon ?? -1.056, 10); await temiz(O, await O.durum(), 'seyir yeri'); await O.cek('seyir'); const d = await O.f('Ahura Vadisi', /Ahura/); if (d) { const y = await O.s.evaluate(() => ({ kart: document.getElementById('bilgiBaslik')?.textContent ?? '', kayit: localStorage.getItem('agrida_agridagi_v1') })); kontrol(/"seyir":"\d{4}/.test(y.kayit ?? ''), `seyir kaydedildi · kart "${y.kart}"`); await O.s.keyboard.press('Escape'); await O.kare(4); }
    await yuruDuz(O, c.x, c.z, 40, 'seyir yerinde'); await O.foto('vadiden', 18300, -24500, 260, { x: 15200, z: -21300, y: 4100 });
  },
  // kayaya çarpma: at (kamp üstünde), yaya ve at (uçurumun taşı), kayakçı (karlı yamacın kayası). İçine girmez, sonra yanından dolanıp gider. Yüzlerce kayayla tarayıcısız deneme: agridagi-carpma-dene.mjs
  carpmaat: () => B.carpma('at'), carpmatas: () => B.carpma('tas'), carpmakayak: () => B.carpma('kayak'),
  async carpma(parca) {
    const O = await ac('carpma' + parca), S = O.s, k0 = { x: 13700, z: -17900 }; await dagda(O, k0.x, k0.z, 0); if (!(await O.bolge())) return; await O.sade();
    // (x, z) çevresinde önü açık bir kaya ve ona bakan başlangıç yeri. uc: uçurum taşı · inis: başlangıç kayanın yokuş yukarısında ve karda
    const bul = (x, z, R, { uc = false, inis = false, uzak = 9 } = {}) => S.evaluate(([x, z, R, uc, inis, uzak]) => {
      const T = window.__agridagi.T, it = T.ctx.engelIt, y = window.__zemin.y.bind(window.__zemin), L = []; if (uc) for (let i = -R; i <= R; i += 2.5) for (let j = -R; j <= R; j += 2.5) { const c = T.parca.ucurum.carp(x + i, z + j, 0); if (c && c[0] > 0.8) L.push({ x: x + i, z: z + j, r: c[0] + 0.5 }); }
      if (!uc) { for (let i = -R; i <= R; i += 14) for (let j = -R; j <= R; j += 14) it(x + i, z + j, 0.4); for (const ad of ['dev', 'iri']) for (const H of T.parca.kaya.kur.H[ad].m.values()) for (const e of H) if (e.tur === 'blok' && e.r > 1.15 && Math.abs(e.x - x) < R && Math.abs(e.z - z) < R) L.push({ x: e.x, z: e.z, r: e.r }); }
      L.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); for (const k of L) { const gx = y(k.x + 6, k.z) - y(k.x - 6, k.z), gz = y(k.x, k.z + 6) - y(k.x, k.z - 6), A = inis ? [Math.atan2(-gx, -gz)] : Array.from({ length: 12 }, (_, i) => i * 0.524); if (inis && (y(k.x, k.z) < 3930 || Math.hypot(gx, gz) / 12 < 0.2)) continue;
        for (const a of A) { const m = k.r + uzak, X = k.x - Math.sin(a) * m, Z = k.z - Math.cos(a) * m; if (!inis && Math.abs(y(k.x, k.z) - y(X, Z)) / m > 0.32) continue; let bos = true; for (let s = 0; s < uzak - 1.2 && bos; s += 0.6) bos = !it(X + Math.sin(a) * s, Z + Math.cos(a) * s, 0.8); if (bos) return { x: X, z: Z, yon: a, kx: k.x, kz: k.z, r: k.r, sayi: L.length }; } } return { yok: true, sayi: L.length }; }, [x, z, R, uc, inis, uzak]);
    // d.en: gövdenin (burun, orta, kuyruk) kayaya en çok girişi; d.degme: ilk değen kareden beri geçen kare
    const CARP = (boy, dur) => `${IZLE} const K = window.__agridagi.T.ctx, q = K.kip.konum(), yn = [Math.sin(q.yon ?? 0), Math.cos(q.yon ?? 0)], ic = (x, z, r) => { const e = K.engelIt(x, z, r); return e ? Math.hypot(e[0] - x, e[1] - z) : 0; }; for (const s of ${JSON.stringify(boy)}) d.en = Math.max(d.en ?? 0, ic(q.x + yn[0] * s, q.z + yn[1] * s, 0.05)); d.hiz = Math.max(d.hiz ?? 0, q.hiz ?? 0); if (d.degme || ic(q.x + yn[0] * 1.1, q.z + yn[1] * 1.1, 0.5)) d.degme = (d.degme ?? 0) + 1; return !(d.degme >= ${dur});`;
    const kos = async (ad, q, tus, boy, sonra) => { adim('çarpma: ' + ad); const d = await bas(O, tus, 260, CARP(boy, mobil ? 6 : 3)); kontrol(d.degme && !d.nan && d.en < 0.12, `${ad}: ${d.degme ? 'kayaya değdi' : 'KAYAYA VARMADI'}, en çok ${((d.hiz ?? 0) * 3.6).toFixed(0)} km/sa, içeri giriş ${d.en?.toFixed(2)} m (kaya yarıçapı ${q.r.toFixed(1)} m)`); await O.cek(ad.replace(/[^a-z0-9]+/gi, '').toLowerCase()); if (!sonra) return; const e = await bas(O, tus, sonra, CARP(boy, 1e9)), g = Math.hypot(e.x - q.x, e.z - q.z); kontrol(!e.nan && e.en < 0.12 && e.yol > 3, `${ad}: dolanıp gitti, ${e.yol?.toFixed(0)} m daha (başlangıçtan ${g.toFixed(0)} m), içeri giriş ${e.en?.toFixed(2)} m`); };
    const binek = (q, id) => S.evaluate(([x, z, yon, id]) => { const K = window.__agridagi.T.ctx; K.kip.gec('yaya', { x, z, yon }); K.kip.gec('binek', {}); const b = K.kip.aktif?.binekler?.find((b) => b.id === id); if (!b) return false; K.kip.gec('yaya', { x, z, yon }); Object.assign(b, { x, z, yon, y: window.__zemin.y(x, z) }); K.kip.gec('binek', { binek: b }); return K.kip.aktifAd === 'binek'; }, [q.x, q.z, q.yon, id]);
    const BOY = [0.9, 0, -0.7]; let q = null;
    if (parca === 'at' && kontrol(!(q = await bul(k0.x, k0.z, 90)).yok && !q.yok, `taşlıkta önü açık kaya bulundu (${q.sayi} iri kaya)`)) { await dagda(O, q.x, q.z, q.yon, 8); if (kontrol(await binek(q, 'eli-doru'), 'ata binildi')) { await O.kare(12); await kos('at dörtnala', q, ['ShiftLeft', 'KeyW'], BOY, 100); } if (kontrol(await binek(q, 'eli-katir'), 'katıra binildi')) { await O.kare(12); await kos('katır', q, ['KeyW'], BOY, 100); } await S.evaluate(([x, z]) => window.__agridagi.T.ctx.kip.gec('yaya', { x, z, yon: 0 }), [q.x, q.z]); }
    const u = SEYIR; if (parca === 'tas') await dagda(O, u.x, u.z, 0, 10); if (parca === 'tas' && kontrol(!(q = await bul(u.x, u.z, 120, { uc: true, uzak: 6 })).yok && !q.yok, `seyir yerinin çevresinde uçurum taşı bulundu (${q.sayi} nokta)`)) { await dagda(O, q.x, q.z, q.yon, 8); await kos('yaya uçurum taşı', q, ['KeyW'], [0], 0); if (kontrol(await binek(q, 'eli-doru'), 'uçurumda ata binildi')) { await O.kare(12); await kos('at uçurum taşı', q, ['KeyW'], BOY, 0); } await S.evaluate(([x, z]) => window.__agridagi.T.ctx.kip.gec('yaya', { x, z, yon: 0 }), [q.x, q.z]); }
    const s0 = { x: 13200, z: -19400 }; if (parca === 'kayak') await dagda(O, s0.x, s0.z, 0, 12); if (parca === 'kayak' && kontrol(!(q = await bul(s0.x, s0.z, 140, { inis: true, uzak: 22 })).yok && !q.yok, `karlı yamaçta önü açık kaya bulundu (${q.sayi} iri kaya)`)) { await dagda(O, q.x, q.z, q.yon, 8); await S.evaluate(([x, z, yon]) => window.__agridagi.T.ctx.kip.gec('kayak', { x, z, yon }), [q.x, q.z, q.yon]); await kos('kayakçı', q, ['KeyW'], [0.7, 0, -0.5], 140); }
  },
  // Küçük Ağrı: 4x4 ile eteğe varış, tırmanış görevi, zirve
  async kucuk() {
    const O = await ac('kucuk'), e = N.kucukAgriEtek, z = { x: KUCUK.x + 0.8, z: KUCUK.z + 1.4 }; let en = 9, b = null; for (let a = 0; a < 6.28; a += 0.1) { const p = { x: e.x + Math.sin(a) * 75, z: e.z + Math.cos(a) * 75 }, s = diklik(p.x, p.z, yonu(p, e), 72); if (s < en) { en = s; b = p; } }
    await dagda(O, b.x, b.z, yonu(b, e)); if (!(await O.bolge())) return; kontrol(await O.arazi(b.x, b.z, yonu(b, e)), '4x4\'e binildi'); await O.kare(20); await O.sade();
    // direksiyon: eteğe doğru bakar; tuşları sayfada, kare kare basar (KeyA sola = yon artar)
    adim('eteğe sürüş');
    const SUR = `const u = window.__arazi.surus, h = { x: ${e.x}, z: ${e.z} }, m = Math.hypot(h.x - u.x, h.z - u.z); d.ilk ??= m; d.son = m; let a = Math.atan2(h.x - u.x, h.z - u.z) - u.yon; a = Math.atan2(Math.sin(a), Math.cos(a)); window.__tus('KeyA', a > 0.05); window.__tus('KeyD', a < -0.05); window.__tus('KeyW', u.hiz < 7); d.hiz = Math.max(d.hiz ?? 0, u.hiz * 3.6); d.yatis = Math.max(d.yatis ?? 0, Math.abs(u.yatis ?? 0)); d.hava = Math.max(d.hava ?? 0, u.havaSure ?? 0); d.fark = Math.max(d.fark ?? 0, Math.abs(O.y - O.zeminY)); return m > 14;`;
    let d = await O.sur(500, SUR); kontrol(d.son < 15, `eteğe varıldı: ${d.ilk.toFixed(0)} m'den ${d.son.toFixed(0)} m'ye (${d.sure.toFixed(0)} sn, en çok ${d.hiz.toFixed(0)} km/sa)`); kontrol(d.yatis < 0.5 && d.fark < 1.2 && d.hava < 0.6, `devrilmedi, zıplamadı: yatış ${(d.yatis * 57.3).toFixed(0)}°, zeminden ${d.fark.toFixed(2)} m, havada ${d.hava.toFixed(2)} sn`);
    const f = await bas(O, ['Space'], 160, 'return Math.abs(window.__arazi.surus.hiz) >= 0.4;'); kontrol(f.sure < 7.9, `durdu (${f.sure.toFixed(1)} sn)`); await O.cek('varis');
    const t = { x: e.x + 1, z: e.z - 12 }; await dagda(O, t.x, t.z, yonu(t, KUCUK), 8); await temiz(O, await O.durum(), 'etek'); d = await O.f('tırmanış görevi', /tırman/i); if (d) kontrol(/başladı/.test(d.bildirim), `görev: "${d.bildirim}"`); const para = d?.para ?? 0; await O.cek('etek');
    // görev çeyrek saniyede 200 m'den uzağa gidişi ışınlanma sayıp bırakır: 170 m'lik adımlarla gidilir
    const adimla = async (a, c) => { adim('görev yolu'); const m = Math.ceil(Math.hypot(c.x - a.x, c.z - a.z) / 170); for (let i = 1; i <= m; i++) { await O.git(a.x + (c.x - a.x) * i / m, a.z + (c.z - a.z) * i / m, 'yaya', yonu(a, c)); await O.kare(7); } };
    await adimla(t, z); await O.git(z.x, z.z, 'yaya', yonu(z, AGRIDAGI)); await O.kare(8); d = await O.durum(); kontrol(Math.abs(d.y - 3886) < 8, `Küçük Ağrı zirvesi ${d.y} m (veri 3.886)`); await temiz(O, d, 'Küçük Ağrı zirvesi'); kontrol(/zirvesindesin/.test(d.bildirim), `zirve sayıldı: "${d.bildirim}"`); await O.cek('zirve'); bilgi(await O.parcaRapor()); await yuruDuz(O, z.x, z.z, 40, 'Küçük Ağrı zirvesinde');
    await adimla(z, t); await O.kare(8); d = await O.durum(); kontrol(/tamamlandı/.test(d.bildirim) && d.para > para, `dönüşte görev bitti: ${para} → ${d.para} ₺ · "${d.bildirim}"`); await O.foto('havadan', 21600, -10700, 700, { x: KUCUK.x, z: KUCUK.z, y: 3300 });
  },
  // şantiye kutusu: dağ ağındaki delik, dikiş, makineler
  async santiye() {
    const O = await ac('santiye'), S = O.s, c = { x: (KAZI.x0 + KAZI.x1) / 2, z: (KAZI.z0 + KAZI.z1) / 2 }, k = { x: KAZI.x1 + 14, z: c.z }; await dagda(O, k.x, k.z, yonu(k, c)); if (!(await O.bolge())) return; await dagda(O, k.x, k.z, yonu(k, c), 10);
    adim('şantiyenin görünmesi'); let g = false; for (let i = 0; i < 200 && !g; i++) { g = await S.evaluate(() => !!window.__sahne.getObjectByName('santiye_tumu')?.visible); if (!g) { await O.kare(4); await bekle(250); } } kontrol(g, 'şantiye çiziliyor'); await temiz(O, await O.durum(), 'şantiyenin doğusu');
    // kazı ağının kenar köşeleri dağ ızgarasının yüksekliğinde olmalı: yeni arazi ağı da orada biter, fark yarık ya da basamak demektir
    const dikis = await S.evaluate((K) => { const m = window.__sahne.getObjectByName('kazi_alani'), h = window.__agridagi.T.h, kt = K.kutu; if (!m) return null; const p = m.geometry.attributes.position, L = { say: 0, en: 0, yer: null, disari: 0 }; const oku = (x, z) => { const u = Math.min(kt.nx - 1.001, Math.max(0, (x - kt.x0) / kt.dx)), v = Math.min(kt.nz - 1.001, Math.max(0, (z - kt.z0) / kt.dz)), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, a = j * kt.nx + i; return (h[a] * (1 - s) + h[a + 1] * s) * (1 - t) + (h[a + kt.nx] * (1 - s) + h[a + kt.nx + 1] * s) * t; };
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + m.position.x, z = p.getZ(i) + m.position.z, kx = Math.min(Math.abs(x - K.x0), Math.abs(x - K.x1)), kz = Math.min(Math.abs(z - K.z0), Math.abs(z - K.z1)); if (x < K.x0 - 0.3 || x > K.x1 + 0.3 || z < K.z0 - 0.3 || z > K.z1 + 0.3) L.disari++; if (Math.min(kx, kz) > 0.05) continue; L.say++; const f = Math.abs(p.getY(i) + m.position.y - oku(x, z)); if (f > L.en) { L.en = f; L.yer = [Math.round(x), Math.round(z)]; } } return L; }, { ...KAZI, kutu: AGRIDAGI_KUTU });
    kontrol(dikis && dikis.say > 100 && dikis.en < 0.25 && !dikis.disari, dikis ? `şantiye ile dağ arasında dikiş yok: ${dikis.say} kenar köşesi, en çok ${dikis.en.toFixed(2)} m${dikis.yer ? ` (${dikis.yer})` : ''}, kutu dışında ${dikis.disari} köşe` : 'kazi_alani ağı sahnede yok');
    const M = await S.evaluate(() => Object.entries(window.__oyun.santiye?.makineler ?? {}).map(([id, m]) => ({ id, x: m.x, z: m.z, y: window.__zemin.y(m.x, m.z) }))); kontrol(M.length === 5 && M.every((m) => m.x > KAZI.x0 && m.x < KAZI.x1 && m.z > KAZI.z0 && m.z < KAZI.z1 && Math.abs(m.y - yer(m.x, m.z)) < 8), `beş makine kutunun içinde: ${M.map((m) => `${m.id} ${m.x.toFixed(0)},${m.z.toFixed(0)}`).join(' · ')}`);
    await O.sade(); await O.cek('dogu'); bilgi(await O.parcaRapor()); await O.foto('ustten', KAZI.x1 + 90, KAZI.z1 + 90, 95, { x: c.x, z: c.z, y: yer(c.x, c.z) }); const kp = M.find((m) => m.id === 'kepce');
    if (kp) { await dagda(O, kp.x - 3.2, kp.z - 1.6, 1); if (await O.f('kepçeye bin', /Kepçe/, 'santiye')) { const d = await bas(O, ['KeyS'], 80, IZLE); /* önünde kamyon durur: geri */ kontrol(!d.nan && d.uzak > 0.8, `kepçe geri ${d.uzak?.toFixed(1)} m yürüdü`); await O.cek('kepce'); await O.f('makineden in', /Makineden in/, 'yaya'); } }
    const b0 = { x: KAZI.x0 - 6, z: c.z }; await dagda(O, b0.x, b0.z, yonu(b0, c), 8); await yuru(O, 160, 'dikişin üstünden şantiyeye giriş');
  },
  // uzaklaşınca silinme, eski dağın geri gelmesi, ikinci kez kurulma
  async cikis() {
    const O = await ac('cikis'), S = O.s; await O.kare(30); await uzakBekle(O); const b0 = await S.evaluate(() => ({ x: window.__oyun.x, z: window.__oyun.z, yon: window.__surus.yon }));
    const NOK = [[AGRIDAGI.x, AGRIDAGI.z], [N.kamp1.x + 31, N.kamp1.z - 47], [KENAR.x + 90, KENAR.z - 30], [KUCUK.x + 13, KUCUK.z - 29], [KAZI.x0 - 20, KAZI.z0 - 20], [N.eli.x + 5, N.eli.z + 5]], hal = () => S.evaluate((L) => ({ y: L.map(([x, z]) => window.__zemin.y(x, z)), cocuk: window.__sahne.children.length }), NOK);
    await O.git(b0.x, b0.z, 'arac', b0.yon); await O.kare(20); const c0 = await O.olc(), o0 = await hal(), a0 = await O.aglar(); bilgi(`şehirde önce: ${c0.olcum}`); await dagda(O, N.eli.x + 4, N.eli.z + 10, 2.75); if (!(await O.bolge())) return; const c1 = await O.olc(), o1 = await hal(); bilgi(`bölgede: ${c1.olcum}`);
    // dağ ile şehir arasındaki şerit: ornek.js sade dağı kapatır (x < 3500, z > -6000) ama bölge hâlâ kurulu; eski iki ağ da çizilmemeli
    adim('ara şerit'); await O.git(3200, -5600, 'yaya', 2); await O.kare(20); const ar = await O.aglar(), du = await S.evaluate(() => !!window.__agridagi?.hazir && !window.__agridagi.silindi); kontrol(du && ar.agridagi && !ar.arazi_dag && !ar.arazi_dag_uzak, `ara şeritte (3200, -5600) dağ bir kez çiziliyor: bölge ${du ? 'kurulu' : 'SİLİNMİŞ'}, sade ağ ${ar.arazi_dag}, uzak ağ ${ar.arazi_dag_uzak}`);
    const donus = async () => { adim('şehre dönüş'); await O.git(b0.x, b0.z, 'arac', b0.yon); await O.kare(20); const t = await S.evaluate(() => (window.__agridagi ? window.__agridagi.silindi === true : true)); kontrol(t, 'uzaklaşınca bölge silindi'); const a = await O.aglar(); kontrol(a.agridagi === null, 'sahnede agridagi grubu kalmadı'); kontrol(a.arazi_dag_uzak === a0.arazi_dag_uzak && a.arazi_dag === a0.arazi_dag && a.arazi_dag_uzak, 'şehirden görünen eski dağ geri geldi'); };
    await donus(); const o2 = await hal(), fark = Math.max(...o2.y.map((y, i) => Math.abs(y - o0.y[i]))); kontrol(fark < 1e-6 && Math.max(...o1.y.map((y, i) => Math.abs(y - o0.y[i]))) < 1e-6, `zemin.y hiç değişmedi (önce, bölgede, sonra; en çok ${fark.toFixed(4)} m)`); const c2 = await O.cek('sehir'); kontrol(c2.cizim <= c0.cizim * 1.15 + 12, `çizim eski düzeyinde: önce ${c0.cizim}, bölgede ${c1.cizim}, sonra ${c2.cizim}`); bilgi(`sahne çocuğu: ${o0.cocuk} → ${o1.cocuk} → ${o2.cocuk}`);
    const gizli = await S.evaluate(() => { const L = []; window.__sahne.traverse((o) => { if (o.userData?.agridagiGizli) L.push(o.name || o.type); }); return L; }); kontrol(!gizli.length, gizli.length ? `gizli kalan eski ağ: ${gizli.join(', ')}` : 'gizlenen eski ağların işareti kalktı');
    adim('ikinci gidiş'); S.kurSure = null; await dagda(O, N.kamp1.x, N.kamp1.z + 8, 2.7); if (!(await O.bolge())) return; await yuruDuz(O, N.kamp1.x, N.kamp1.z, 40, 'ikinci kuruluşta 1. kampta'); await donus();
  },
  // karda zirve ve 1. kamp
  async kis() {
    const O = await ac('kis', { hava: '&hava=kar&mevsim=kis' }), k = N.kamp1, z = { x: 14598, z: -20131 }; await dagda(O, z.x, z.z, yonu(z, AGRIDAGI)); if (!(await O.bolge())) return; await dagda(O, z.x, z.z, yonu(z, AGRIDAGI), 16); const kar = await O.s.evaluate(() => globalThis.__agridaHavaU?.kar?.value ?? null); kontrol(kar > 0.5, `kar örtüsü ${kar?.toFixed?.(2)}`); await mevsimKari(O, 2300);
    await temiz(O, await O.durum(), 'karda zirve'); await O.sade(); await O.cek('zirve'); bilgi(await O.parcaRapor()); await yuruDuz(O, z.x, z.z, 30, 'karda zirvede'); await dagda(O, k.x - 4, k.z + 12, yonu({ x: k.x - 4, z: k.z + 12 }, k), 16); await temiz(O, await O.durum(), 'karda 1. kamp'); await O.cek('kamp1'); await yuruDuz(O, k.x, k.z, 40, 'karda 1. kampta'); await O.foto('havadan', 12300, -17300, 900, { x: AGRIDAGI.x, z: AGRIDAGI.z, y: 4500 });
  },
  // ilkbahar: kar yağmazken 3.000 m'nin üstü karlı (MEVSIM_KAR); iki dağ birlikte, kar sınırı düz çizgi olmamalı
  async bahar() {
    const O = await ac('bahar', { hava: '&hava=acik&mevsim=ilkbahar' }), k = N.kamp1; await dagda(O, k.x - 4, k.z + 12, 2.7); if (!(await O.bolge())) return; await dagda(O, k.x - 4, k.z + 12, yonu({ x: k.x - 4, z: k.z + 12 }, k), 16); await mevsimKari(O, 3000); await O.sade(); await O.cek('kamp1'); bilgi(await O.parcaRapor());
    await O.foto('havadan', 12300, -17300, 900, { x: AGRIDAGI.x, z: AGRIDAGI.z, y: 4500 }); await dagda(O, 18500, -10500, 3.1, 10); await O.foto('iki-dag', 17500, -9300, 700, { x: 19300, z: -17400, y: 3300 });
  },
  // bulutlu, sis, kar: şehirden, 2. kamptan, zirveden birer kare. Hava oyundaki düğmenin çağrısıyla değişir (tek açılış)
  async hava() {
    const O = await ac('hava', { hava: '&hava=bulutlu&mevsim=yaz' }), m = { x: N.kamp2.x - 3, z: N.kamp2.z + 11 }, n = { x: 14601.4, z: -20133.2 }; await O.kare(20); await uzakBekle(O); await O.sade();
    const uc = async (yer, cekim) => { for (const tur of ['bulutlu', 'sis', 'kar']) { adim(`${yer} ${tur}`); const d = await O.s.evaluate((t) => { window.__hava.ayarla(t, { otomatik: false, aninda: true }); return window.__hava.durum().tur; }, tur); await O.kare(20); const kar = await O.s.evaluate(() => globalThis.__agridaHavaU?.kar?.value ?? null); kontrol(d === tur && (tur === 'kar') === (kar > 0.5), `${yer}: hava ${d}, yerde kar ${kar?.toFixed?.(2)}`); await cekim(`${yer}-${tur}`); } };
    await uc('sehir', (ad) => O.foto(ad, SEHIR.x, SEHIR.z, 38, { x: AGRIDAGI.x, z: AGRIDAGI.z, y: 4300 }, 2)); await dagda(O, m.x, m.z, yonu(m, N.kamp2)); if (!(await O.bolge())) return;
    await dagda(O, m.x, m.z, yonu(m, N.kamp2), 10); await uc('kamp2', (ad) => O.cek(ad, 2)); await dagda(O, n.x, n.z, 1.03, 10); await uc('zirve', (ad) => O.cek(ad, 2)); bilgi(await O.parcaRapor());
  },
};

try {
  PORT = +(process.env.PORT ?? 8320 + BOLUMLER.indexOf(LISTE[0]) + (mobil ? 20 : 0)); if (!process.env.SUNUCUSUZ) sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  for (let i = 0; i < 60 && sunucu; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ ...(process.env.TARAYICI === 'chromium' ? {} : { channel: process.env.TARAYICI ?? 'msedge' }), args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'] });
  for (const b of LISTE) { BOLUM = b; console.log(`== ${b}${mobil ? ' (telefon)' : ''}`); const h0 = hata; try { await B[b](); } catch (e) { hata++; console.log(`  HATA  ${b} yarıda kaldı ("${ADIM}"):`, e.message.split('\n')[0].slice(0, 400)); } for (const [m, n] of gorulen) if (n > 1) console.log(`  ${n} kez: ${m.trim().slice(0, 140)}`); gorulen.clear(); console.log(`== ${b}: ${hata === h0 ? 'hata yok' : hata - h0 + ' hata'}, ${sn()} sn`); for (const c of tarayici.contexts()) await c.close().catch(() => {}); }
} catch (e) { hata++; console.log('HATA', e.message.split('\n')[0]); } finally { clearTimeout(nobet); await kapat(); }
console.log(hata ? `bitti, ${hata} HATA` : 'bitti, hata yok'); process.exit(hata ? 1 : 0);
