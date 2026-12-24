// agir-boks-dene.mjs'in akış denemeleri: mac (raunt akışı), torba (sarkaç ve antrenman), kose (salon: giriş, torba, maç, çıkış).
import { T, V3, Mac, DT, tohumla, bak, siniflar, yer, ORNEK } from './agir-boks-dene.mjs';

// ---- maç: hayali oyuncular. bos: durur; ezber: hep vurur; usta: gelen vuruşu bloklar, boşlukta vurur
const OYUNCU = {
  bos: () => ({}),
  ezber: (m, h) => ({ v: 1, vurus: h.i % 14 === 0 ? (h.i % 28 ? 'l' : 'r') : null }),
  orta: (m, h) => OYUNCU.usta(m, h, 0.5), // vuruşların yarısını görür
  usta: (m, h, gorme = 0.95) => { const e = m.rakip.eylem, g = e.l ?? e.r ?? e.t, d = Math.hypot(m.oyuncu.x - m.rakip.x, m.oyuncu.z - m.rakip.z);
    if (g && g !== h.g) { h.g = g; h.gor = Math.random() < gorme; }
    if (g && !g.vurdu && g.t > -0.16 && h.gor) return { gard: true };
    return { v: d > 1.05 ? 1 : 0, vurus: h.i % 22 === 0 && d < 1.25 && m.oyuncu.nefes > 30 && !(g && !g.vurdu) ? (Math.random() < 0.5 ? 'l' : 'r') : null }; },
};
function macOyna(kademe, akil, { birak = 0, enCok = 260 } = {}) {
  const say = { zil: 0, yazi: [], temas: { oyuncu: 0, rakip: 0 }, iska: { oyuncu: 0, rakip: 0 }, blok: { oyuncu: 0, rakip: 0 }, say: 0, bitti: 0, uz: [] };
  const m = Mac.macKur({ kademe, merkez: { x: -2.2, z: -0.2 }, rastgele: Math.random, olay(ad, v) {
    if (ad === 'zil') say.zil++; else if (ad === 'yazi') say.yazi.push(v.yazi); else if (ad === 'say') say.say++; else if (ad === 'bitti') say.bitti++;
    else if (ad === 'temas') { say[v.iska ? 'iska' : v.blok ? 'blok' : 'temas'][v.kim]++; if (!v.iska) say.uz.push([v.ad, Math.hypot(m.oyuncu.x - m.rakip.x, m.oyuncu.z - m.rakip.z)]); } } });
  const h = { i: 0 }, durumlar = [m.durum]; let t = 0, disari = 0, ic = 9, nan = false;
  for (; m.durum !== 'bitti' && t < enCok; t += DT, h.i++) {
    if (birak && t > birak) { m.birak(); break; }
    m.guncelle(DT, OYUNCU[akil](m, h)); if (durumlar.at(-1) !== m.durum) durumlar.push(m.durum);
    for (const b of [m.oyuncu, m.rakip]) { disari = Math.max(disari, Math.abs(b.x + 2.2) - Mac.RING, Math.abs(b.z + 0.2) - Mac.RING); if (!Number.isFinite(b.x + b.z + b.yon + b.guc)) nan = true; }
    ic = Math.min(ic, Math.hypot(m.oyuncu.x - m.rakip.x, m.oyuncu.z - m.rakip.z));
  }
  return { m, t, say, durumlar, disari, ic, nan };
}
export async function mac() {
  tohumla(11);
  for (let k = 0; k < 3; k++) for (const akil of ['bos', 'ezber', 'orta', 'usta']) {
    const N = 60, S = { kazandi: 0, kaybetti: 0, berabere: 0, birakti: 0 }; let sure = 0, puan = [0, 0], vur = [0, 0], blok = [0, 0], iska = [0, 0], dis = 0, ic = 9, nan = false, takilan = 0; const uz = {};
    for (let i = 0; i < N; i++) { const r = macOyna(k, akil); S[r.m.sonuc]++; if (r.m.durum !== 'bitti') takilan++; sure += r.t / N; puan[0] += r.m.oyuncu.puan / N; puan[1] += r.m.rakip.puan / N; for (const [d, a] of [[vur, r.say.temas], [blok, r.say.blok], [iska, r.say.iska]]) { d[0] += a.oyuncu / N; d[1] += a.rakip / N; } dis = Math.max(dis, r.disari); ic = Math.min(ic, r.ic); nan ||= r.nan; for (const [a, d] of r.say.uz) (uz[a] ??= []).push(d); }
    console.log(`${Mac.RAKIPLER[k].ad} · ${akil.padEnd(5)} kazanma ${(S.kazandi / N * 100).toFixed(0)}% · kaybetme ${(S.kaybetti / N * 100).toFixed(0)}% · süre ${sure.toFixed(0)} sn · puan ${puan.map((x) => x.toFixed(0)).join('–')} · isabet ${vur.map((x) => x.toFixed(0)).join('–')} · blok ${blok.map((x) => x.toFixed(0)).join('–')} · ıska ${iska.map((x) => x.toFixed(0)).join('–')} · temas uzaklığı ${Object.entries(uz).map(([a, L]) => `${a} ${(L.reduce((t, x) => t + x, 0) / L.length).toFixed(2)}`).join(' ')}`);
    if (dis > 0.001 || ic < 0.55 || nan || takilan) bak(false, `ringden çıkma ${dis.toFixed(2)}, en yakın ${ic.toFixed(2)}, takılan ${takilan}`);
  }
  const b = macOyna(0, 'bos', { birak: 20 }); bak(b.m.sonuc === 'birakti' && b.say.bitti === 1, `bırakma: ${b.m.sonuc}`);
  const s = macOyna(1, 'usta'); console.log('akış:', s.durumlar.join(' → '), '|', s.say.yazi.join(' / '), '| zil', s.say.zil);
  bak(Mac.odul(0, false) === 100 && Mac.odul(0, true) === 50 && Mac.odul(2, true) === 175, `ödül ${[0, 1, 2].map((k) => Mac.odul(k, false) + '/' + Mac.odul(k, true)).join(' ')} ₺`);
}

// ---- torba: sarkaç kararlı mı, sönüyor mu, enerji üretiyor mu; dökülen ağların yüzleri dışa mı; antrenman puanı
export async function torba() {
  const S = await import(ORNEK + 'boks-salon.js'); tohumla(5);
  for (const [ad, dt] of [['60 kare', 1 / 60], ['30 kare', 1 / 30], ['20 kare', 1 / 20]]) {
    const F = S.torbaFizigi(); let en = 0, enY = 0, nan = false, artis = 0, t = 0, son = 0, vurus = 0;
    for (; t < 12; t += dt) { if (t - son > 0.23) { son = t; const V = Object.values(Mac.VURUS)[Math.floor(Math.random() * 8)], a = Math.random() * 0.8 - 0.4; F.vur(Math.sin(a), Math.cos(a), V.guc, 0.9 + Math.random() * 0.6, Math.random() * 0.2 - 0.1); vurus++; } const e0 = F.enerji(); F.adim(dt); if (F.enerji() > e0 * 1.02 + 1e-4) artis++; en = Math.max(en, Math.hypot(F.x, F.z)); enY = Math.max(enY, Math.hypot(F.yx, F.yz)); if (!Number.isFinite(F.x + F.z + F.yx + F.don)) nan = true; }
    const e1 = F.enerji(); let sakin = 0; for (; sakin < 40 && F.enerji() > 0.0006; sakin += dt) F.adim(dt);
    console.log(`torba ${ad}: ${vurus} vuruş · en çok ${en.toFixed(2)} m savrulma, ${(enY * 57.3).toFixed(0)}° yalpa · son enerji ${e1.toFixed(2)} · ${sakin.toFixed(1)} sn'de duruldu`); bak(!nan && en < 0.75 && artis === 0 && sakin < 30, `torba kararlı (${ad}, enerji artışı ${artis})`);
  }
  { const F = S.torbaFizigi(); F.vur(0, 1, 7, 1.44); let enZ = 0, tz = 0, gec = null, p = 0; for (let t = 0; t < 6; t += DT) { const z0 = F.z; F.adim(DT); if (F.z > enZ) { enZ = F.z; tz = t; } if (z0 > 0 && F.z <= 0 && gec === null) gec = t; p = t; } void p; console.log(`tek sağ direkt: ${(enZ * 100).toFixed(0)} cm geri, ${tz.toFixed(2)} sn'de; dönüş ${gec?.toFixed(2)} sn (yarım salınım)`); }
  // antrenman: düzenli kombinasyon yapan ve rastgele basan
  for (const ad of ['düzenli', 'rastgele']) { tohumla(9); const a = Mac.antrenmanKur({ rekor: 60 }); let t = 0, son = 0, olaylar = []; const EL = { l: 'ld', r: 'rd', t: 'tekme' }; for (; a.durum !== 'bitti' && t < 60; t += DT) { a.guncelle(DT); if (a.olay) olaylar.push(a.olay); if (a.durum === 'suruyor' && t - son > (ad === 'düzenli' ? 0.42 : 0.25 + Math.random() * 0.7)) { son = t; const e = ad === 'düzenli' ? a.istek.dizi[a.adim] : 'lrt'[Math.floor(Math.random() * 3)]; a.isabet(EL[e], 0.9); } }
    console.log(`antrenman (${ad}): ${t.toFixed(1)} sn · ${a.vurus} vuruş · ${a.kombo} kombinasyon · ritim ${(a.ritim * 100).toFixed(0)} · puan ${a.puan} · ${olaylar.join(',')}`); }
}

// ---- salon: yaya kipiyle birlikte kapıdan giriş, serbest yürüme, torba, antrenman, üç maç (kazanma, kaybetme, bırakma), çıkış
export async function kose() {
  const { girdi, ctx, sahne, surdur, bas, tut, birak, olcu } = await kur();
  const K = ctx.boks, d = K.deneme, P = () => ctx.kip.konum(), yerel = () => [P().x - d.OX, P().z - d.OZ];
  // 1) sokakta tuşlar hiçbir şey yapmaz
  bas('KeyU'); bas('KeyO'); bas('KeyY'); tut('KeyI'); let dokunan = 0; for (let i = 0; i < 60; i++) { surdur(1); if (ctx.yaya.karakter.boks?.aktif) dokunan++; } birak('KeyI'); bak(dokunan === 0 && !K.icerde, 'sokakta U, O, Y, I hiçbir şey yapmıyor');
  bak(!siniflar.has('boks-acik'), "dışarıda 'boks-acik' yok"); const dis = sahne.children.filter((c) => c.visible).length;
  const e0 = ctx.etkilesim.enYakin(ctx, P().x, P().z); bak(e0?.id === 'boks-gir', `kapının önünde: ${e0?.yazi}`);
  // 2) giriş
  const isikOnce = [ctx.o.gunes.intensity, ctx.o.hemi.intensity, sahne.environmentIntensity, sahne.fog.density, ctx.o.GUNES.toArray().join()].join('|'); bas('KeyF'); await olcu.bekle(500); surdur(30); await olcu.bekle(1200); surdur(30);
  bak(K.icerde && siniflar.has('boks-acik'), `içeride, 'boks-acik' var · yer ${yerel().map((v) => v.toFixed(2))}`); console.log('salon:', JSON.stringify(d.salon.say()), '· rakip', d.rakip.kar?.ozellikler?.glb, JSON.stringify({ u: d.rakip.kar?.ozellikler?.ucgen, c: d.rakip.kar?.ozellikler?.cizim }), '· eldiven üçgen', d.rakip.eld ? d.rakip.eld.geometry.index.count / 3 : '-', '· sahnede açık', sahne.children.filter((c) => c.visible).map((c) => c.name || c.type).join(', '));
  // 3) torbaya yürü
  const git = (hx, hz, sn = 8) => { for (let i = 0; i < sn * 60; i++) { const [x, z] = yerel(), dx = hx - x, dz = hz - z; if (Math.hypot(dx, dz) < 0.12) { olcu.yon(0, 0); surdur(20); return true; } olcu.yon(dx, dz); surdur(1); } olcu.yon(0, 0); return false; };
  bak(git(2.7, 0.2), `torbanın önüne yürüdü ${yerel().map((v) => v.toFixed(2))}`); let e = ctx.etkilesim.enYakin(ctx, P().x, P().z); console.log('etkileşim:', typeof e?.yazi === 'function' ? e.yazi(ctx) : e?.yazi);
  // 4) serbest vuruş
  const F = d.salon.torba.F, eld = [], izle = { giris: 9 }; olcu.kareSonu = () => { const b = d.durus?.b, a = b && (b.eylem.l ?? b.eylem.r); if (a && Math.abs(a.t - Mac.VURUS[a.ad].v) < DT * 0.6 && ctx.yaya.karakter.boks) { const s = Mac.VURUS[a.ad].el, k = olcu.kemik(), h = yer(k['hand_' + s]), y = yer(k['middle_01_' + s]).sub(h).normalize(); h.addScaledVector(y, 0.082 + 0.074); const q = d.salon.torba.eksen(h.y - d.OY, new V3()); eld.push([a.ad, Math.hypot(h.x - d.OX - q.x, h.z - d.OZ - q.z) - 0.18, F.x, F.z]); } };
  for (const t of ['KeyU', 'KeyO', 'KeyU', 'KeyO', 'KeyU', 'KeyY', 'KeyO', 'KeyU']) { bas(t); surdur(32); } surdur(60);
  console.log('eldiven ucu ile torba yüzü arası (cm, temas anı):', eld.map(([a, u]) => `${a} ${(u * 100).toFixed(1)}`).join(' · ')); bak(eld.length >= 6 && eld.every(([, u]) => u < 0.09 && u > -0.09), 'eldiven torbaya değiyor'); console.log(`torba savruldu: ${Math.hypot(F.x, F.z).toFixed(2)} m`);
  bak(!!d.durus, 'duruş sürüyor'); surdur(400); bak(!d.durus && !ctx.yaya.karakter.boks.aktif, 'bir süre vurmayınca duruş bırakıldı');
  // 5) antrenman
  git(2.75, -0.35); bas('KeyF'); surdur(1); bak(d.antrenman?.durum === 'hazir', 'antrenman başladı'); for (let i = 0; i < 34 * 60 && d.antrenman; i++) { if (i % 26 === 0 && d.antrenman.durum === 'suruyor') bas({ l: 'KeyU', r: 'KeyO', t: 'KeyY' }[d.antrenman.istek.dizi[d.antrenman.adim]]); surdur(1); } const kay = JSON.parse(localStorage.getItem('agrida_boks_v1') ?? '{}'); bak(!d.antrenman && kay.torbaRekor > 0, `antrenman bitti · rekor ${kay.torbaRekor}`); bas('KeyF'); surdur(2);
  // 6) maçlar
  const mac = async (nasil) => { git(0.75, 0.9); let q = ctx.etkilesim.enYakin(ctx, P().x, P().z); console.log('ring:', typeof q?.yazi === 'function' ? q.yazi(ctx) : q?.yazi); bas('KeyF'); surdur(1); await olcu.bekle(420); surdur(2); const m = d.mac; if (!m) { bak(false, 'maç başlamadı'); return null; } let i = 0, uz = [], kaymaz = 0, icIce = 9, eskiAyak = null, bas0 = null;
    olcu.kareSonu = () => { const kb = ctx.yaya.karakter.boks, rb = d.rakip.kar?.boks; if (!kb || !rb || m.durum === 'bitti') return; icIce = Math.min(icIce, kb.kafa.distanceTo(rb.kafa)); const a = m.oyuncu.eylem.l ?? m.oyuncu.eylem.r; if (a && a.t >= Mac.VURUS[a.ad].v && a.t < Mac.VURUS[a.ad].v + DT) { const s = Mac.VURUS[a.ad].el, k = olcu.kemik(), h = yer(k['hand_' + s]), y = yer(k['middle_01_' + s]).sub(h).normalize(); h.addScaledVector(y, 0.082); const D = Math.hypot(m.oyuncu.x - m.rakip.x, m.oyuncu.z - m.rakip.z); if (D <= Mac.VURUS[a.ad].menzil) uz.push(h.distanceTo(rb.kafa) - 0.074 - m.oyuncu.nisan.r); }
      const f = kb.bacaklar[0]; if (f.t === 0 && f.w > 0.999) { const u = yer(olcu.kemik().ball_l); if (eskiAyak) kaymaz = Math.max(kaymaz, Math.hypot(u.x - eskiAyak.x, u.z - eskiAyak.z) * 60); eskiAyak = u; } else eskiAyak = null; };
    void bas0; const t0 = performance.now(); for (; i < 200 * 60 && m.durum !== 'bitti'; i++) { const r = m.rakip.eylem, g = r.l ?? r.r ?? r.t, dd = Math.hypot(m.oyuncu.x - m.rakip.x, m.oyuncu.z - m.rakip.z); if (nasil === 'birak' && i === 600) { bas('KeyF'); surdur(1); bas('KeyF'); } if (nasil === 'kazan') { if (g && !g.vurdu && g.t > -0.16) tut('KeyI'); else { birak('KeyI'); if (i % 22 === 0 && dd < 1.25 && m.oyuncu.nefes > 28) bas(i % 44 ? 'KeyU' : 'KeyO'); } olcu.tus('gaz', dd > 1.05); } surdur(1); }
    olcu.tus('gaz', false); birak('KeyI'); const ms = (performance.now() - t0) / i; olcu.kareSonu = null; console.log(`maç (${nasil}): ${m.sonuc} · ${m.raunt}. raunt · ${m.oyuncu.puan}–${m.rakip.puan} · ${(i / 60).toFixed(0)} sn · kafalar arası en az ${icIce.toFixed(2)} m · eldiven yüzü ile hedef arası ${uz.length ? (uz.reduce((a, b) => a + b, 0) / uz.length * 100).toFixed(1) + ' cm (en çok ' + (Math.max(...uz) * 100).toFixed(1) + ')' : '-'} · ayak kayması ${kaymaz.toFixed(2)} m/s · kare ${ms.toFixed(2)} ms`);
    surdur(200); bas('KeyF'); surdur(1); await olcu.bekle(450); surdur(30); await olcu.bekle(900); surdur(10); return m; };
  const para0 = olcu.para; const m1 = await mac('birak'); bak(m1?.sonuc === 'birakti' && !d.mac, 'bırakma: ring dışına döndü'); const m2 = await mac('kaybet'); bak(m2?.sonuc === 'kaybetti' && olcu.para === para0, 'kaybetme: para yok, bir daha denenebilir'); const m3 = await mac('kazan'); bak(m3?.sonuc === 'kazandi' && olcu.para === para0 + 100 && K.durum().kademe === 1, `kazanma: +${olcu.para - para0} ₺, sıradaki kademe ${K.durum().kademe} (${d.rakip.kar?.ozellikler?.glb})`);
  // 7) çıkış
  bak(git(2.7, 3.5, 12), `kapıya yürüdü ${yerel().map((v) => v.toFixed(2))}`); bas('KeyF'); surdur(1); await olcu.bekle(420); surdur(5); await olcu.bekle(200);
  const isikSonra = [ctx.o.gunes.intensity, ctx.o.hemi.intensity, sahne.environmentIntensity, sahne.fog.density, ctx.o.GUNES.toArray().join()].join('|'); bak(!K.icerde && !siniflar.has('boks-acik') && Math.hypot(P().x - K.giris.x, P().z - K.giris.z) < 0.6, `sokağa çıktı · 'boks-acik' kalktı`); bak(isikOnce === isikSonra, 'ışık, sis ve ortam eski hâlinde'); bak(sahne.children.filter((c) => c.visible).length === dis, 'gizlenen dünya geri geldi');
  // 8) içerideyken başka iş oyuncuyu taşırsa
  bas('KeyF'); await olcu.bekle(420); surdur(5); ctx.kip.gec('arac'); surdur(3); bak(!K.icerde && !siniflar.has('boks-acik'), 'içerideyken araç kipine geçilince salon kapanıyor');
  ctx.kip.gec('yaya', { x: K.giris.x, z: K.giris.z, yon: 0 }); surdur(2); bas('KeyF'); surdur(1); await olcu.bekle(420); surdur(5); const ic = K.icerde; ctx.kip.gec('yaya', { x: 100, z: 200, yon: 0 }); surdur(3); bak(ic && !K.icerde && Math.abs(P().y - 1600) < 1 && Math.abs(P().x - 100) < 0.1, `içerideyken ışınlanınca doğru zeminde (${P().y.toFixed(0)} m)`);
}
async function kur() {
  const { yayaKipiKur } = await import(ORNEK + 'kipler/yaya.js'), { etkilesimSistemiKur, kipYoneticisiKur } = await import(ORNEK + 'kip.js'), { boksKoseKur, BOKS_KAPI } = await import(ORNEK + 'boks-kose.js');
  const sahne = new T.Scene(), kamera = new T.PerspectiveCamera(60, 1.7, 0.1, 5000), gunes = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#aaccff', '#554433', 0.2); sahne.add(gunes, hemi, kamera); sahne.fog = new T.FogExp2('#aabbcc', 0.0004); for (let i = 0; i < 5; i++) { const g = new T.Group(); g.name = 'dunya' + i; sahne.add(g); }
  const basili = {}, basildi = new Set(), fare = { dx: 0, dy: 0, surukle: false }, girdi = { basili, basildi, fare, tusuAldi: (k) => basildi.has(k), kareSonu: () => basildi.clear() }, zemin = { y: () => 1600, yuzeyY: () => 1600, engelMi: () => false, icinde: () => true };
  const ctx = { THREE: T, sahne, kamera, girdi, zemin, d: { surus: { x: BOKS_KAPI.x + 30, z: BOKS_KAPI.z, yon: 0, y: 1600, hiz: 0 }, dizin: { icinde: () => false } }, hud: { ipucuAyarla() {} }, ses: { adimSesi() {}, kapiSesi() {}, sessiz: true, baglam: null }, etkilesim: etkilesimSistemiKur(), renderer: { toneMappingExposure: 1.1 }, o: { gunes, hemi, GUNES: new T.Vector3(0.3, 0.8, 0.5) } };
  ctx.kip = kipYoneticisiKur(ctx); ctx.yaya = yayaKipiKur(ctx); ctx.kip.kaydet('yaya', ctx.yaya); ctx.kip.kaydet('arac', { gir() {}, cik() {}, guncelle() {} });
  const olcu = { para: 0, kareSonu: null, bekle: (ms) => new Promise((c) => setTimeout(c, ms)), tus: (k, v) => { basili[k] = v; }, kemik: () => { const m = ctx.yaya.karakter.model; if (olcu._m !== m) { olcu._m = m; olcu._k = {}; m.traverse((o) => { if (o.isBone) olcu._k[o.name] = o; }); } return olcu._k; },
    yon(dx, dz) { const L = Math.hypot(dx, dz); basili.joyAktif = L > 0; if (!L) { basili.joyX = basili.joyY = 0; return; } const a = Math.atan2(kamera.getWorldDirection(new V3()).x, kamera.getWorldDirection(new V3()).z); const fx = Math.sin(a), fz = Math.cos(a); basili.joyY = (dx * fx + dz * fz) / L * 0.6; basili.joyX = -(dx * fz - dz * fx) / L * 0.6; } };
  const boks = boksKoseKur(ctx, { bildir: (y) => console.log('  bildirim:', y), paraEkle: (tl) => { olcu.para += tl; } }); bak(ctx.boks === boks, 'ctx.boks kuruldu');
  await ctx.yaya.karakter.sec?.('ana'); await ctx.yaya.karakter.hazir; ctx.kip.gec('yaya', { x: BOKS_KAPI.x + BOKS_KAPI.nx * 1.6, z: BOKS_KAPI.z + BOKS_KAPI.nz * 1.6, yon: 0 });
  const surdur = (n) => { for (let i = 0; i < n; i++) { ctx.kip.guncelle(DT); boks.guncelle(DT); const k = ctx.kip.konum(); if (girdi.tusuAldi('KeyF') && ctx.kip.aktifAd === 'yaya') ctx.etkilesim.enYakin(ctx, k.x, k.z)?.eylem(ctx); sahne.updateMatrixWorld(true); olcu.kareSonu?.(); girdi.kareSonu(); } };
  return { ctx, sahne, girdi, olcu, surdur, bas: (k) => { basildi.add(k); }, tut: (k) => { basili[k] = true; }, birak: (k) => { basili[k] = false; } };
}

// ---- resim: salonun ve maçın işlemcide çizilmiş görünüşleri (dokular beyaz: yalnız köşe renkleri ve pişmiş ışık) → ciktilar/gece/boks-salon.png
export async function resim() {
  const { tuval, karakterCiz } = await import('./agir-boks-serit.mjs'), D0 = await import('./agir-boks-dene.mjs'), S = await import(ORNEK + 'boks-salon.js'), R = S.SALON.ring; tohumla(3);
  const salon = S.salonKur({ mobil: false }), cephe = S.cepheKur(); for (let i = 0; i < 40; i++) salon.kare(DT); salon.torba.vur(3.1, 1.44, -1.3, 0, -1, 7, 0); for (let i = 0; i < 24; i++) salon.kare(DT); salon.grup.updateMatrixWorld(true); cephe.grup.updateMatrixWorld(true);
  console.log('salon', JSON.stringify(salon.say()), '· kapı üçgen', cephe.grup.geometry.index.count / 3);
  // yüzlerin yönü ile köşe normali aynı mı (ters yüz görünmez)
  for (const [ad, g] of [['salon', salon.grup.children[0].geometry], ['kapı', cephe.grup.geometry], ['torba', salon.torba.govde.geometry], ['zincir', salon.torba.zincir.geometry]]) { const P = g.attributes.position, N = g.attributes.normal, I = g.index.array; let ters = 0; const a = new V3(), b = new V3(), c = new V3(), n = new V3(); for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); b.cross(c); if (b.length() < 1e-10) continue; n.fromBufferAttribute(N, I[i]); if (b.dot(n) < 0) ters++; } bak(ters === 0, `${ad}: ters yüz ${ters} / ${I.length / 3}`); }
  const KAR = await D0.karakterKur('ana'), RAK = await D0.karakterKur('makehuman'), eO = S.eldivenKur(KAR.kemik, '#b3241c'), eR = S.eldivenKur(RAK.kemik, '#2f6fb4');
  const m = Mac.macKur({ kademe: 0, merkez: { x: R.x, z: R.z }, rastgele: Math.random }), adim = (n, g) => { for (let i = 0; i < n; i++) { m.guncelle(DT, g(m)); for (const [k, b, h] of [[KAR, m.oyuncu, RAK], [RAK, m.rakip, KAR]]) { k.grup.position.set(b.x, R.y, b.z); k.grup.rotation.y = b.yon; k.grup.updateMatrixWorld(true); const f = h.boks.kafa; Object.assign(b.nisan, { x: f.x, y: f.y - 0.03, z: f.z, r: 0.108, var: true }); k.animasyon(DT, { hiz: 0, boks: b, yumruk: true, zeminY: () => R.y }); k.grup.updateMatrixWorld(true); } } };
  const W = 640, H = 360, t = tuval(W * 2, H * 3, [0.05, 0.04, 0.04]);
  const ag = (o, isikli) => { const g = o.geometry, P = g.attributes.position, C = g.attributes.color, I = g.index.array, v = Array.from({ length: P.count }, (_, i) => (o.isSkinnedMesh ? o.getVertexPosition(i, new V3()) : new V3().fromBufferAttribute(P, i)).applyMatrix4(o.matrixWorld)), c = Array.from({ length: P.count }, (_, i) => [C.getX(i), C.getY(i), C.getZ(i)].map((q) => Math.pow(q, 0.75))); for (let i = 0; i < I.length; i += 3) t.ucgen(v[I[i]], v[I[i + 1]], v[I[i + 2]], [c[I[i]], c[I[i + 1]], c[I[i + 2]]], { duz: !isikli }); };
  const ciz = (no, goz, bak2, fov, kisi = true) => { const k = new T.PerspectiveCamera(fov, W / H, 0.1, 60); k.position.set(...goz); k.lookAt(...bak2); t.kamera(k, [(no % 2) * W, Math.floor(no / 2) * H, W, H]); ag(salon.grup.children[0]); ag(salon.torba.govde, true); ag(salon.torba.zincir, true); if (kisi) for (const [q, e] of [[KAR, eO], [RAK, eR]]) { karakterCiz(t, q, { elCiz: false }); e.skeleton.update(); e.updateMatrixWorld(true); ag(e, true); } };
  adim(100, () => ({})); ciz(0, [5.4, 2.6, 4.0], [-1.2, 0.9, -1.2], 62);
  adim(110, () => ({})); let i = 0; adim(100, (q) => ({ v: 1 })); const kam = () => { const o = m.oyuncu, a = Math.atan2(m.rakip.x - o.x, m.rakip.z - o.z), fx = Math.sin(a), fz = Math.cos(a); return [[o.x - fx * 1.95 - fz * 1.85, R.y + 1.85, o.z - fz * 1.95 + fx * 1.85], [o.x + fx * 0.5, R.y + 1.2, o.z + fz * 0.5]]; };
  while (i++ < 300 && !(m.oyuncu.eylem.r?.t >= Mac.VURUS.rd.v)) adim(1, (q) => ({ v: 1, vurus: i === 2 ? 'l' : i === 20 ? 'r' : null })); { const [g, b] = kam(); ciz(1, g, b, 48); }
  { const o = m.oyuncu, r = m.rakip, mx = (o.x + r.x) / 2, mz = (o.z + r.z) / 2, a = Math.atan2(r.x - o.x, r.z - o.z); ciz(2, [mx + Math.cos(a) * 2.6, 1.75, mz - Math.sin(a) * 2.6], [mx, 1.35, mz], 45); }
  ciz(3, [2.7, 1.7, 2.6], [3.1, 1.2, -1.6], 60, false); ciz(4, [-0.2, 1.8, 3.6], [5.6, 1.1, -2.4], 62, false);
  { const k = new T.PerspectiveCamera(50, W / H, 0.1, 60); k.position.set(1.6, 1.7, 6.2); k.lookAt(0, 1.7, 0); t.kamera(k, [W, 2 * H, W, H]); ag(cephe.grup, true); }
  t.yaz(new URL('../ciktilar/gece/boks-salon.png', import.meta.url).pathname.slice(1));
}
