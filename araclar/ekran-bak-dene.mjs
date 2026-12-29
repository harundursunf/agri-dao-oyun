// Telefon sürüş ekranının gerçek dokunuşlarla denemesi (ekran-bak.mjs'in sayfasında, oyun açılmadan; ekran başına ~4 sn). Parmaklar tarayıcının kendi
// dokunma olaylarıdır (CDP): çok parmak, kayma ve "ikinci parmak click üretmez" kuralı telefondaki gibidir. Koşmak için: node araclar/ekran-bak.mjs dene
export async function dene({ ac }) {
  let iyi = 0, kotu = 0;
  await Promise.all([['araba', '740x360'], ['sade', '740x360'], ['buyuk', '740x360'], ['araba', '667x331']].map(async ([ekran, olcu]) => { // dört sayfa aynı anda: ~12 sn
    const satir = [], bak = (ad, ok, ek = '') => { ok ? iyi++ : kotu++; satir.push(`${ok ? 'tamam ' : 'KUSUR '} ${ad}${ek !== '' ? `  (${ek})` : ''}`); };
    const p = await ac(ekran, olcu, { hiz: 0 }), cdp = await p.context().newCDPSession(p), on = `${ekran} ${olcu}:`;
    const parmak = new Map(); // basılı parmaklar: basarken ve oynatırken hepsi verilir, kaldırırken yalnız kalkan
    const yolla = (tur, l = [...parmak]) => cdp.send('Input.dispatchTouchEvent', { type: tur, touchPoints: l.map(([id, [x, y]]) => ({ id, x, y })) });
    const bas = async (id, x, y) => { parmak.set(id, [x, y]); await yolla('touchStart'); }, git = async (id, x, y) => { parmak.set(id, [x, y]); await yolla('touchMove'); };
    const kalk = async (id) => { const y = parmak.get(id); parmak.delete(id); await yolla('touchEnd', parmak.size ? [[id, y]] : []); }, bekle = (ms) => p.waitForTimeout(ms);
    const orta = (sec) => p.evaluate((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, u = document.elementFromPoint(x, y); return { x, y, w: r.width, gorunur: r.width > 1, ustte: !!u && (e === u || e.contains(u)) }; }, sec);
    const hal = () => p.evaluate(() => { const b = window.__girdi.basili, m = document.querySelector('#dokDireksiyon .simit').style.transform.match(/-?[\d.]+/); return { dir: b.direksiyon ?? 0, gaz: !!b.gaz, fren: !!b.fren, korna: !!b.KeyB, elF: !!b.elFreni, aci: m ? +m[0] : 0, menu: document.getElementById('sagAyar').classList.contains('acik'), log: window.__log.splice(0), harita: window.__harita ?? 0, tel: window.__tel ?? 0, ekran: document.documentElement.dataset.ekran, buyut: window.visualViewport?.scale ?? 1 }; });
    await p.evaluate(() => { const b = window.__girdi.basildi, a = b.add.bind(b); window.__log = []; b.add = (k) => { window.__log.push(k); return a(k); }; document.getElementById('telBtn').addEventListener('click', () => { window.__tel = (window.__tel ?? 0) + 1; }); });
    const D = await orta('#dokDireksiyon'), R = D.w * 0.42; let a0 = -90;
    const yer = () => [D.x + R * Math.cos(a0 * Math.PI / 180), D.y + R * Math.sin(a0 * Math.PI / 180)];
    const cevir = async (id, d) => { for (let k = Math.abs(d); k > 0; k -= 24) { a0 += Math.sign(d) * Math.min(24, k); await git(id, ...yer()); } };
    // 1) tam tur ve bırakınca toplanma (dururken)
    await bas(1, ...yer()); await cevir(1, 540); await bekle(40); let h = await hal(); bak(`${on} parmakla bir buçuk tur sağa`, Math.abs(h.aci - 540) < 3 && h.dir <= -0.99, `${h.aci}°, teker ${h.dir.toFixed(2)}`);
    await cevir(1, -180); await bekle(40); h = await hal(); bak(`${on} geri çevirince teker hemen toplanır`, Math.abs(h.aci - 360) < 4 && h.dir > -0.75, `${h.aci}°, teker ${h.dir.toFixed(2)}`);
    await kalk(1); const t0 = Date.now(); let ms = 0; do { await bekle(30); h = await hal(); ms = Date.now() - t0; } while (h.aci && ms < 2000); bak(`${on} parmak kalkınca simit ortaya döner`, !h.aci && !h.dir && ms < 900, `${ms} ms`);
    // 2) direksiyon, gaz ve üçüncü parmakla menü
    a0 = -90; const G = await orta('#dokGaz'), M = await orta('#ayarBtn'); await bas(1, ...yer()); await cevir(1, 96); await bas(2, G.x, G.y); await bas(3, M.x, M.y); await bekle(30); await kalk(3); await bekle(60); h = await hal();
    bak(`${on} direksiyon ve gaz basılıyken öbür parmak menüyü açar`, h.gaz && h.dir < -0.1 && h.menu, `gaz ${h.gaz}, teker ${h.dir.toFixed(2)}, menü ${h.menu}`);
    await kalk(1); await bekle(60); h = await hal(); await bekle(400); h = await hal(); bak(`${on} direksiyon bırakılınca ortalanır, gaz sürer`, h.gaz && !h.aci); await kalk(2); await bekle(400); h = await hal(); bak(`${on} hepsi kalkınca hiçbir şey basılı kalmaz`, !h.gaz && !h.dir && !h.aci);
    // 3) menü tek parmakla kapanır; telefon düğmesi (sade'de menünün içinde)
    if (h.menu && ekran !== 'sade') { await p.touchscreen.tap(M.x, M.y); await bekle(60); h = await hal(); bak(`${on} menü düğmesine tek dokunuş menüyü kapatır`, !h.menu); }
    const T = await orta('#telBtn'); await p.touchscreen.tap(T.x, T.y); await bekle(60); h = await hal(); bak(`${on} telefon düğmesi bir kez çalışır`, T.ustte && h.tel === 1, `${h.tel}`);
    // 4) korna
    const K = ekran === 'sade' ? await orta('#dokSurus .korna') : D; await bas(1, K.x, K.y); await bekle(30); h = await hal(); const k1 = h.korna && !h.dir; await kalk(1); await bekle(30); h = await hal(); bak(`${on} korna ${ekran === 'sade' ? 'düğmesi' : 'simidin göbeği'}`, k1 && !h.korna);
    // 5) sinyal: dokunuş ve (sade) kayan parmak
    const S = await orta('#dokSurus .sinyal'); await hal(); await bas(1, S.x, S.y); await bekle(20); await kalk(1); await bekle(30); h = await hal(); bak(`${on} sinyal`, h.log.includes('KeyQ') && !h.aci, h.log.join(','));
    if (ekran === 'sade') { await bas(1, S.x, S.y); for (let i = 1; i <= 8; i++) await git(1, S.x + i * 5, S.y - i * 4); await bekle(30); h = await hal(); const d = h.dir; await kalk(1); await bekle(300); h = await hal(); bak(`${on} sinyalin üstünden kayan parmak direksiyonu çevirir, sinyal vermez`, d < 0 && !h.log.includes('KeyQ'), `teker ${d.toFixed(2)}`); }
    // 6) harita: küçük harita ya da üstteki şerit
    const H = await orta(ekran === 'buyuk' ? '#seSerit' : '#harita'); await p.touchscreen.tap(H.x, H.y); await bekle(350); h = await hal(); bak(`${on} ${ekran === 'buyuk' ? 'yol şeridine' : 'küçük haritaya'} dokununca harita açılır`, h.harita >= 1, `${h.harita}`);
    if (ekran === 'buyuk') { const B = await orta('#haritaBtn'); await p.touchscreen.tap(B.x, B.y); await bekle(60); const h2 = await hal(); bak(`${on} sütundaki harita düğmesi`, B.ustte && h2.harita === h.harita + 1); }
    // 7) araç durunca kapı; el freni
    const E = await orta('#dokElFreni'); await bas(1, E.x, E.y); await bekle(30); h = await hal(); const e1 = h.elF; await kalk(1); await bekle(300); const C = await orta('#dokEylem'); await hal(); await p.touchscreen.tap(C.x, C.y); await bekle(60); h = await hal(); bak(`${on} el freni ve inme kapısı`, e1 && C.gorunur && C.ustte && h.log.includes('KeyF'), h.log.join(','));
    // 8) ekran sürerken değişir
    const obur = ekran === 'sade' ? 'araba' : 'sade'; await p.evaluate((e) => window.__ekranlar.ekranSec(e), obur); await bekle(300); h = await hal(); const D2 = await orta('#dokDireksiyon'); a0 = -90; await bas(1, D2.x, D2.y - D2.w * 0.42); await git(1, D2.x + D2.w * 0.3, D2.y - D2.w * 0.3); await git(1, D2.x + D2.w * 0.42, D2.y); await bekle(40); const h3 = await hal(); await kalk(1); bak(`${on} "${obur}" seçilince sayfa yenilenmeden geçer, direksiyon çalışır`, h.ekran === obur && Math.abs(h3.aci - 90) < 3 && h3.buyut === 1, `${h.ekran}, ${h3.aci}°`);
    await p.context().close(); console.log(satir.join('\n'));
  }));
  console.log(`gerçek dokunuş: ${iyi} tamam, ${kotu} kusur`); if (kotu) process.exitCode = 1;
}
