// Oyunu tuşlarla gerçekten oynayan deneme: arabayla ya da yürüyerek bir güzergâhı baştan sona gider, takıldığı ve çarptığı yerleri görüntüsüyle yazar.
//   node araclar/ilce-oyna.mjs <ilçe> <araba|yaya> <etiket> <güzergâh> [<güzergâh> …]
//   güzergâh: x,z~x,z~…  (durakların arası oyunun yol ağından bulunur); "d" ile başlayan durağa dümdüz gidilir: 0,0~d30,40; köy adı: koy:Aşağı_Dalören (boşluk yerine _)
//   node araclar/ilce-oyna.mjs <ilçe> olay <etiket> <olay> …   başa gelenler (her biri ayrı denenir, görüntüsü alınır):
//     etkilesim[:x,z,yarıçap]  çevredeki bütün "F" etkileşimlerine yürür, F'ye basar, içeri girdiyse gezer, geri çıkar     bin:x,z  arabadan in, yürü, yeniden bin
//     kaldirim:x,z[,adet]      yakın yollardan arabayla iki yana, kaldırımın ve boş arazinin üstüne çıkar                     duvar:x,z[,adet]  arabayla 40 km/sa binaya vurur, geri çıkar
//     insan:x,z  trafik:x,z    arabayla ve yürüyerek insana / giden arabaya çarpar: içinden geçiyor mu                       hayvan:x,z  köy ve sokak hayvanına aynı deneme
//     ulasim[:x,z,yarıçap]     her F noktasına sokaktan yürüyerek varılabiliyor mu (yalnız hesap, hızlı; kapalı kalanı yazar)
//   ISIN=0: görünen bir şeyin içinden geçme denetimini kapatır (açıkken adım başına ışın atılır)
//   Ortam: HIZ=45 (km/sa tavanı; yayada KOS=1 koşar), SERIT=1.4 (yol ortasından sağa kaç metre), GEZI=4 (güzergâh başına ara görüntü), SURE=18 (dakika, hepsi), SAAT, MEVSIM, EK=mobil
//   Çıktı: ciktilar/ilce-oyun/<ilçe>/<etiket>-hepsi.jpg (numaralı küçük görüntüler), <etiket>-<no>.jpg, <etiket>.json (bütün kusurlar)
// Sunucuda ekran kartı yok: çizim çağrıları görüntü alınan an dışında boşa çevrilir, böylece oyun gerçek hızına yakın akar.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { siraAl } from './ilce-sira.mjs';
const [ilce, kip, etiket, ...G] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8263), CIK = path.join(KOK, 'ciktilar/ilce-oyun', ilce ?? '');
if (!G.length || !/^(araba|yaya|olay)$/.test(kip)) { console.error('kullanım: node araclar/ilce-oyna.mjs <ilçe> <araba|yaya> <etiket> x,z~x,z …'); process.exit(1); }
const AYAR = { kip, hiz: +(process.env.HIZ ?? 45) / 3.6, kos: !!process.env.KOS, serit: +(process.env.SERIT ?? 1.4), gezi: +(process.env.GEZI ?? 4), sure: +(process.env.SURE ?? 18) * 60000, isin: process.env.ISIN !== '0' }, FOTO = +(process.env.FOTO ?? 32);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
await siraAl(2); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] });
const kusur = [], foto = [], ozet = []; let t, patladi = 0;

// Sayfada: tuşa basan oyuncu. Kusuru window.__kusurBildir ile haber verir, görüntü alınırken durur.
function oyuncu(A) {
  const tus = (k, ac) => window.dispatchEvent(new KeyboardEvent(ac ? 'keydown' : 'keyup', { code: k, bubbles: true })), basili = {}, bas = (k, a) => { if (!!basili[k] !== a) { basili[k] = a; tus(k, a); } }, birak = () => Object.keys(basili).forEach((k) => bas(k, false));
  const Z = () => window.__zemin, S = () => window.__surus, O = () => window.__oyun, fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), kare = () => new Promise((r) => requestAnimationFrame(r)), y = (x, z) => (Z().yuzeyY ?? Z().y)(x, z);
  const bina = (x, z) => !!S().dizin.icinde(x, z), engel = (x, z) => !!Z().engelMi?.(x, z);
  const engelAdi = (x, z) => { for (const [a, b] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) for (const e of Z().inceKova?.get(Math.floor((x + a) / 8) * 65536 + Math.floor((z + b) / 8)) ?? []) { const dx = x + a - e.x, dz = z + b - e.z; if (e.r2 !== undefined ? dx * dx + dz * dz < e.r2 : Math.abs(dx * e.c - dz * e.s) < e.en && Math.abs(dx * e.s + dz * e.c) < e.boy) return e.boy > 1 ? 'park eden araç' : e.boy ? 'konteyner' : 'ağaç ya da direk'; } return 'duvar ya da çit'; }; // ornek/ince-engel.js
  const ara = (P, adim) => { const C = [P[0]]; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / adim)); if (L < 0.05) continue; for (let k = 1; k <= n; k++) C.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]); } return C; };
  // görünen bir şeyin içinden geçti mi: önceki yerden şimdikine ışın (yalnız çevredeki, opak, durağan ağlar; zemin, ot, insan ve giden araç sayılmaz)
  const ATLA = /agac|kavak|cimen|^ot|_ot|cali|yaprak|bitki|cicek|toz|golge|yol|zemin|arazi|^dag|dag_|gok|bulut|huzme|isik|leke|iz_|kir_trafik|trafik|yaya|hayat|hayvan|surucu|kar_|yagmur|serit|su_|nehir|deniz|kivilcim|cizgi|nav_|isaret|hedef/i; let T3 = null, aday = [], adayX = 1e9, adayZ = 0, isinMs = 0, isinN = 0;
  const adi = (o) => { const L = []; for (let q = o; q && !q.isScene; q = q.parent) if (q.name) L.push(q.name); return L.slice(0, 3).reverse().join('/') || `adsız ağ (${o.geometry?.type}, ${Math.round((o.geometry?.index?.count ?? o.geometry?.attributes?.position?.count ?? 0) / 3)} üçgen${o.isInstancedMesh ? ', ' + o.count + ' örnek' : ''})`; };
  const adaylar = (x, z) => { adayX = x; adayZ = z; aday = []; const benim = new Set([window.__araba?.grup, window.__oyuncuKarakter?.grup]), V3 = new T3.Vector3(), K = new T3.Sphere(); const gez = (o) => { if (!o.visible || o.userData.agacKart || benim.has(o) || (o.name && ATLA.test(o.name))) return; if (o.isMesh && !o.isSkinnedMesh && o.geometry?.attributes?.position?.array && (!o.geometry.index || o.geometry.index.array)) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && !m.transparent && !(m.alphaTest > 0) && m.visible) { if (o.isInstancedMesh) { if (o.count) aday.push(o); } else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); K.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (Math.hypot(K.center.x - x, K.center.z - z) < K.radius + 45) aday.push(o); } } } for (const c of o.children) gez(c); }; gez(window.__sahne); };
  const icinden = async (x0, z0, x1, z1, H, yanlar) => { T3 ??= await import(new URL('./lib/three.module.js', location.href).href); const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.3 || L > 8) return null; if (Math.hypot(x1 - adayX, z1 - adayZ) > 30) adaylar(x1, z1); const t = performance.now(), dx = (x1 - x0) / L, dz = (z1 - z0) / L, R = new T3.Raycaster(); let bul = null;
    for (const yan of yanlar) { const ax = x0 - dz * yan, az = z0 + dx * yan, bx = x1 - dz * yan, bz = z1 + dx * yan, a = new T3.Vector3(ax, y(ax, az) + H, az), b = new T3.Vector3(bx, y(bx, bz) + H, bz), D = b.clone().sub(a), l = D.length(); R.set(a, D.normalize()); R.near = 0; R.far = l; const C = R.intersectObjects(aday, false).filter((c) => !c.face || Math.abs(c.face.normal.y) < 0.6 || c.object.isInstancedMesh); if (C.length) { bul = { ad: adi(C[0].object), x: +C[0].point.x.toFixed(1), z: +C[0].point.z.toFixed(1) }; break; } }
    isinMs += performance.now() - t; isinN++; return bul; };
  const adimla = async (sn, her) => { let t = 0, o = performance.now(); while (t < sn) { await kare(); const n = performance.now(); t += Math.min(0.05, (n - o) / 1000); o = n; if ((await her?.(t)) === false) break; } return t; }; // oyun süresiyle bekle
  const ctx = () => window.__ctx;
  window.__oyuncu = {
    A, adimla, icinden, engelAdi, tus, bas, birak, y, bina, engel, kare, fark,
    async yol(duraklar) { // duraklar: {x,z,duz} | {koy}
      const D = duraklar.map((d) => { if (!d.koy) return d; const k = window.__koyler.liste.find((q) => q.ad === d.koy); if (!k) throw new Error('köy yok: ' + d.koy); const p = k.durak(); return { x: p.x, z: p.z }; });
      let P = [[D[0].x, D[0].z]]; const sorun = [];
      for (let i = 1; i < D.length; i++) { const a = P[P.length - 1], b = D[i]; if (b.duz) { P.push([b.x, b.z]); continue; }
        const r = window.__yolAgi.rota(a[0], a[1], b.x, b.z); if (!r) { sorun.push(`yol bulunamadı: ${a.map(Math.round)} → ${Math.round(b.x)},${Math.round(b.z)}`); P.push([b.x, b.z]); continue; }
        const N = r.noktalar, kus = Math.hypot(b.x - a[0], b.z - a[1]); if (r.uzunluk > kus * 4 + 400) sorun.push(`yol çok dolanıyor: ${a.map(Math.round)} → ${Math.round(b.x)},${Math.round(b.z)} kuş uçuşu ${Math.round(kus)} m, yol ${Math.round(r.uzunluk)} m`);
        // uçlar yola izdüşürülür: ağdaki en yakın düğüme geri dönüp yeniden gelmesin (yolun üstündeki durak)
        const u = window.__yolAgi.enYakinYol(a[0], a[1], 60), s = window.__yolAgi.enYakinYol(b.x, b.z, 60); let M = N.slice(1, -1); if (i === 1 && u) P = [[u.x, u.z]];
        while (M.length > 1 && Math.hypot(M[1][0] - P[P.length - 1][0], M[1][1] - P[P.length - 1][1]) < Math.hypot(M[1][0] - M[0][0], M[1][1] - M[0][1])) M.shift();
        if (s) while (M.length > 1 && Math.hypot(M[M.length - 2][0] - s.x, M[M.length - 2][1] - s.z) < Math.hypot(M[M.length - 2][0] - M[M.length - 1][0], M[M.length - 2][1] - M[M.length - 1][1])) M.pop();
        P.push(...M); if (s) P.push([s.x, s.z]); if (!s || Math.hypot(s.x - b.x, s.z - b.z) > 60) sorun.push(`durak yoldan uzak: ${Math.round(b.x)},${Math.round(b.z)}`); }
      return { P: P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.3), sorun };
    },
    async git(P0, no) {
      const araba = A.kip === 'araba', H = ara(P0, 2); if (H.length < 3) return { yol: 0, not: 'güzergâh çok kısa' };
      if (araba && A.serit) { const Q = H.map((p) => p.slice()), K = [], K2 = [], N = []; for (let i = 0; i < H.length; i++) { const a = Q[Math.max(0, i - 2)], b = Q[Math.min(Q.length - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, bos = (o) => [-1.15, 0, 1.15].every((e) => !engel(Q[i][0] + nx * (o + e), Q[i][1] + nz * (o + e)) && !bina(Q[i][0] + nx * (o + e), Q[i][1] + nz * (o + e))),
          duz = (o) => [o - 1, o + 1].every((u) => { let h = y(Q[i][0], Q[i][1]); for (let t = 0.25; t <= Math.abs(u) + 0.01; t += 0.25) { const g = y(Q[i][0] + nx * t * Math.sign(u), Q[i][1] + nz * t * Math.sign(u)); if (Math.abs(g - h) > 0.07) return false; h = g; } return true; }), // teker kaldırıma ya da refüje çıkmasın: 3,5 m'lik sokakta orta
          SEC = [1.4, 1, 0.6, 0.2, 0, -0.2, -0.6, -1, -1.4].map((o) => (o * A.serit) / 1.4); K[i] = SEC.find((o) => bos(o) && duz(o)) ?? SEC.find(bos) ?? 0; N[i] = [nx, nz]; }
        for (let i = 0; i < H.length; i++) { let en = K[i]; for (let k = Math.max(0, i - 4); k <= Math.min(H.length - 1, i + 6); k++) if (Math.abs(K[k]) < Math.abs(en) || K[k] < en) en = K[k]; K2[i] = en; } // park eden arabaya gelmeden açılır
        for (let i = 0; i < H.length; i++) { let t = 0, n = 0; for (let k = Math.max(0, i - 2); k <= Math.min(H.length - 1, i + 2); k++) { t += K2[k]; n++; } H[i] = [Q[i][0] + N[i][0] * (t / n), Q[i][1] + N[i][1] * (t / n)]; } }
      // hız tavanı: virajda yanal ivme 3 m/sn², fren 3,2 m/sn²
      const V = H.map((_, i) => { const a = H[Math.max(0, i - 3)], b = H[i], c = H[Math.min(H.length - 1, i + 3)], w = Math.abs(fark(Math.atan2(c[0] - b[0], c[1] - b[1]), Math.atan2(b[0] - a[0], b[1] - a[1]))), R = w > 0.02 ? 6 / w : 1e9; return Math.max(2.6, Math.min(A.hiz, Math.sqrt(3 * R))); }); V[V.length - 1] = 1.5;
      for (let i = V.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 3.2 * 2));
      const yonu = (i) => { const a = H[Math.min(i, H.length - 2)], b = H[Math.min(i + 3, H.length - 1)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
      let i = 0, kam = 0, kx = 640; const tuval = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
      const koy = async (n) => { birak(); i = Math.min(n, H.length - 2); const yo = yonu(i); O().testGit(H[i][0], H[i][1], araba ? 'arac' : 'yaya', yo); if (araba) S().yakit = 100; kam = yo; for (let k = 0; k < 12; k++) await kare(); };
      const P = (typ, x, dx) => { const e = new PointerEvent(typ, { button: 0, pointerId: 77, pointerType: 'mouse', clientX: x, clientY: 300, bubbles: true }); (typ === 'pointerdown' ? tuval : window).dispatchEvent(e); };
      await koy(0); if (!araba) P('pointerdown', kx);
      const say = { darbe: 0, takilma: 0, sapma: 0, sicrama: 0, dik: 0, gomulu: 0 }, son = {}, gorulen = []; let sure = 0, onceki = performance.now(), durgun = 0, yol = 0, enHiz = 0, kareN = 0, px = H[0][0], pz = H[0][1], py = y(px, pz), sonDarbe = -9, ix = H[0][0], iz = H[0][1], geziI = 1, ileriI = 0, ileriT = 0, takilI = -99, peş = 0;
      const t0 = performance.now(), konum = () => (araba ? S() : { x: O().x, y: O().y, z: O().z });
      const bildir = async (tur, ek) => { birak(); const q = konum(), r = { tur, x: +q.x.toFixed(1), z: +q.z.toFixed(1), yon: +yonu(i).toFixed(2), no, m: i * 2, ...ek }; const yakin = gorulen.some((g) => g.tur === tur && Math.hypot(g.x - r.x, g.z - r.z) < 12); gorulen.push(r); await window.__kusurBildir({ ...r, yinele: yakin }); onceki = performance.now(); };
      while (i < H.length - 2) {
        await kare(); const simdi = performance.now(), dt = Math.min(0.05, (simdi - onceki) / 1000); onceki = simdi; sure += dt; kareN++;
        if (simdi - t0 > A.kalan) { birak(); return { bitmedi: true, say, gidilen: i * 2, toplam: H.length * 2 }; }
        if (araba && S().yakit < 20) S().yakit = 100; const q = konum(), hiz = araba ? Math.abs(S().hiz) : O().hiz / 3.6; enHiz = Math.max(enHiz, hiz);
        // güzergâhtaki yer: ileri doğru en yakın nokta
        let en = 1e9, bi = i; for (let k = i; k < Math.min(H.length, i + 14); k++) { const d = Math.hypot(H[k][0] - q.x, H[k][1] - q.z); if (d < en) { en = d; bi = k; } } i = bi;
        const bak = Math.min(H.length - 1, i + (araba ? Math.max(3, Math.round((hiz * 0.55 + 4) / 2)) : 2)), h = Math.atan2(H[bak][0] - q.x, H[bak][1] - q.z);
        if (araba) { const f = fark(h, S().yon), hedef = Math.abs(f) > 0.9 ? 2.6 : V[i]; bas('KeyA', f > 0.03); bas('KeyD', f < -0.03); bas('KeyW', S().hiz < hedef); bas('KeyS', S().hiz > hedef + 1.2); }
        else { const dx = fark(kam, h) / 0.006; if (Math.abs(dx) > 1) { P('pointermove', (kx += dx)); kam = h; } bas('KeyW', true); bas('ShiftLeft', A.kos); }
        // yükseklik: basamak ve zemine gömülme
        const yy = y(q.x, q.z), d = Math.hypot(q.x - px, q.z - pz); yol += d;
        if (d < 3 && Math.abs(yy - py) > 0.3 + d * 0.6) { say.sicrama++; await bildir('basamak', { fark: +(yy - py).toFixed(2) }); } else if (Math.abs(q.y - yy) > (araba ? 1.2 : 0.9) && sure > 2) { if (sure - (son.gom ?? -9) > 6) { son.gom = sure; say.gomulu++; await bildir(q.y < yy ? 'yerin altında' : 'havada', { fark: +(q.y - yy).toFixed(2) }); } }
        px = q.x; pz = q.z; py = yy;
        if (A.isin && Math.hypot(q.x - ix, q.z - iz) > (isinN > 20 && isinMs / isinN > 60 ? 4 : 1.6)) { const g = await icinden(ix, iz, q.x, q.z, araba ? 0.75 : 0.95, araba ? [-0.7, 0.7] : [0]); ix = q.x; iz = q.z; if (g) { say.icinden = (say.icinden ?? 0) + 1; await bildir('içinden geçti', { neye: `${g.ad} (${g.x},${g.z})` }); continue; } }
        // dik yol: önündeki 8 metre
        if (araba && i + 4 < H.length && kareN % 3 === 0) { const e = (y(...H[i + 4]) - y(...H[i])) / 8; if (Math.abs(e) > 0.2 && sure - (son.dik ?? -9) > 5) { son.dik = sure; say.dik++; await bildir('dik', { egim: Math.round(e * 100) }); } }
        // çarpma
        if (araba && S().sonDarbe > 0 && sure - sonDarbe > 1.2) { sonDarbe = sure; say.darbe++; await bildir('çarptı', { siddet: +S().sonDarbe.toFixed(1), neye: neye(q, S().yon) }); }
        // takılma: 1,5 m ilerlemeden 3,5 sn
        if (i > ileriI) { ileriI = i; ileriT = sure; } if (hiz > (araba ? 1.5 : 0.8)) durgun = 0; else durgun += dt;
        if (sure - ileriT > (araba ? 7 : 5) || durgun > 3.5) { say.takilma++; peş = i - takilI < 14 ? peş + 1 : 0; takilI = i; await bildir('takıldı', { neye: neye(q, yonu(i)) }); await koy(i + 7 + peş * 7); ix = H[i][0]; iz = H[i][1]; if (!araba) P('pointerdown', kx); ileriI = i; ileriT = sure; durgun = 0; const n = konum(); px = n.x; pz = n.z; py = y(px, pz); onceki = performance.now(); continue; }
        if (en > (araba ? 9 : 7)) { say.sapma++; await bildir('yoldan çıktı', { uzak: +en.toFixed(1) }); await koy(i + 3); ix = H[i][0]; iz = H[i][1]; ileriT = sure; const n = konum(); px = n.x; pz = n.z; py = y(px, pz); onceki = performance.now(); continue; }
        if (A.gezi && i >= (H.length * geziI) / (A.gezi + 1)) { geziI++; await window.__kusurBildir({ tur: 'gezi', x: +q.x.toFixed(1), z: +q.z.toFixed(1), no, m: i * 2 }); onceki = performance.now(); }
      }
      birak(); if (!araba) P('pointerup', kx);
      return { say, toplam: H.length * 2, gidilen: Math.round(yol), oyunSn: Math.round(sure), kareHizi: Math.round((kareN * 1000) / (performance.now() - t0)), isin: isinN ? Math.round(isinMs / isinN) : 0, enHiz: Math.round(enHiz * 3.6) };
      function neye(q, yo) { for (const r of araba ? [2.2, 2.8, 3.4] : [0.4, 0.8, 1.2]) for (const a of [0, 0.35, -0.35, 0.7, -0.7]) { const x = q.x + Math.sin(yo + a) * r, z = q.z + Math.cos(yo + a) * r; if (bina(x, z)) return `bina (${x.toFixed(1)},${z.toFixed(1)})`; if (engel(x, z)) return `${engelAdi(x, z)} (${x.toFixed(1)},${z.toFixed(1)})`; }
        const e = (y(q.x + Math.sin(yo) * 1.5, q.z + Math.cos(yo) * 1.5) - y(q.x, q.z)) / 1.5; if (Math.abs(e) > 0.35) return `dik zemin %${Math.round(e * 100)}`; let a = 1e9, b = -1e9; for (let k = 0; k < 12; k++) { const h = y(q.x + Math.sin(k * 0.524) * 1.7, q.z + Math.cos(k * 0.524) * 1.7); a = Math.min(a, h); b = Math.max(b, h); } return b - a > 0.1 ? `kaldırım kenarı (${(b - a).toFixed(2)} m)` : 'araç ya da görünmeyen'; }
    },
  };
}

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: [...(process.env.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist', '--mute-audio'] }); const mobil = /mobil/.test(process.env.EK ?? '');
  const s = await (await t.newContext({ viewport: mobil ? { width: 860, height: 400 } : { width: 1024, height: 576 } })).newPage(), gor = new Set(), yaz = (m) => { if (gor.has(m)) return; gor.add(m); patladi++; console.log(m); };
  s.on('pageerror', (e) => yaz('SAYFA HATASI ' + (e.stack ?? e.message).split('\n').slice(0, 4).join(' | ').slice(0, 420)));
  s.on('console', (m) => { const q = m.text(); if (m.type() === 'error' && !/favicon|404/.test(q)) yaz('KONSOL ' + q.slice(0, 300)); else if (/ilçe yapısı|zemin türü/.test(q)) yaz('YAPI ' + q.slice(0, 300)); });
  await s.addInitScript(() => { const P = WebGL2RenderingContext.prototype; for (const ad of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = P[ad]; P[ad] = function (...a) { if (!window.__cizme) return o.apply(this, a); }; } });
  await s.addInitScript(() => { const o = Map.prototype.set; window.__etk = {}; Map.prototype.set = function (k, v) { if (v && typeof v === 'object' && typeof v.eylem === 'function' && 'yazi' in v) { const q = v.kosul; v.kosul = (c) => { window.__ctx ??= c; return q ? q(c) : true; }; v.__kosul = q; window.__etk[k] = v; } return o.call(this, k, v); }; }); // etkileşim listesi ve oyunun ctx'i (oyuna dokunmadan)
  // binaların köşe dizileri ekran kartına gidince siliniyor (sahne.js, _bosalt); ışın denetimi okuyabilsin diye denemede silinmez
  await s.route('**/lib/three.core.js', async (r) => { const q = await r.fetch(), g = await q.text(), y = g.replaceAll('this.onUploadCallback = callback;', ''); if (y === g) yaz('three.core.js yaması tutmadı'); await r.fulfill({ status: 200, contentType: 'text/javascript', body: y }); });
  const cek = async (ad) => { await s.evaluate(async () => { window.__cizme = false; for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); }); await s.screenshot({ path: path.join(CIK, ad), type: 'jpeg', quality: 80, timeout: 180000 }); await s.evaluate(() => { window.__cizme = true; }); };
  await s.exposeFunction('__kusurBildir', async (k) => {
    if (k.tur !== 'gezi') { kusur.push(k); console.log(`KUSUR ${k.tur} · ${k.x},${k.z} · güzergâh ${k.no}, ${k.m}. metre${k.neye ? ' · ' + k.neye : ''}${k.fark !== undefined ? ' · fark ' + k.fark + ' m' : ''}${k.egim ? ' · eğim %' + k.egim : ''}${k.uzak ? ' · ' + k.uzak + ' m uzakta' : ''}${k.yinele ? ' · (yinelenen)' : ''}`); }
    if (k.yinele || foto.length >= FOTO) return; const ad = `${etiket}-${foto.length + 1}.jpg`; await cek(ad).then(() => foto.push({ ad, yazi: `${foto.length + 1} · ${k.not ?? k.tur} · ${k.x},${k.z}` }), (e) => console.log('görüntü alınamadı', e.message.slice(0, 120)));
  });
  const M = process.env.MEVSIM ?? 'yaz', b0 = Date.now();
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&saat=${process.env.SAAT ?? 11}&hava=${M === 'kis' ? 'kar' : 'acik'}&mevsim=${M}&${process.env.EK ?? ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || /Hata:/.test(document.body.innerText), null, { timeout: 600000 });
  if (await s.evaluate(() => /Hata:/.test(document.body.innerText))) throw new Error('oyun açılmadı: ' + (await s.evaluate(() => document.body.innerText.match(/Hata:.*/)?.[0])));
  await s.evaluate(() => { window.__cizme = true; });
  await s.waitForFunction(() => { const b = document.getElementById('menuBasla'); b?.click(); return b && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 120000, polling: 300 }).catch(() => yaz('menü kapanmadı'));
  console.log('açılış', ((Date.now() - b0) / 1000).toFixed(1), 'sn');
  await s.evaluate(async () => { await window.__oyun.koyYukle?.(); await window.__yolAgi.ilceYukle(); });
  await s.evaluate(oyuncu, AYAR); if (kip === 'olay') { const { olayci } = await import('./ilce-olay.mjs'); await s.evaluate(olayci); }
  const T0 = Date.now();
  for (const [n, g] of G.entries()) {
    const kalan = AYAR.sure - (Date.now() - T0); if (kalan < 20000) { ozet.push(`güzergâh ${n + 1}: süre doldu, başlanmadı`); continue; }
    try {
      if (kip === 'olay') { const [ad, ...ek] = g.split(':'), r = await s.evaluate(([ad, L, no, kalan]) => { window.__oyuncu.A.kalan = kalan; if (!window.__olay[ad]) throw new Error('bilinmeyen olay: ' + ad); return window.__olay[ad](L, no); }, [ad, ek.join(':').split(',').filter(Boolean).map(Number), n + 1, kalan]); for (const q of r) { ozet.push(`${g} · ${q}`); console.log(ozet.at(-1)); } continue; }
      const D = g.split('~').map((q) => { if (/^koy:/.test(q)) return { koy: q.slice(4).replaceAll('_', ' ') }; const duz = /^d/.test(q), [x, z] = q.replace(/^d/, '').split(',').map(Number); if (!Number.isFinite(x + z)) throw new Error('anlaşılmayan durak: ' + q); return { x, z, duz }; });
      const { P, sorun } = await s.evaluate((d) => window.__oyuncu.yol(d), D); for (const q of sorun) { kusur.push({ tur: 'yol ağı', no: n + 1, yazi: q }); console.log('KUSUR yol ağı ·', q); }
      const r = await s.evaluate(([P, n, kalan]) => { window.__oyuncu.A.kalan = kalan; return window.__oyuncu.git(P, n); }, [P, n + 1, kalan]);
      ozet.push(`güzergâh ${n + 1}: ${r.bitmedi ? 'SÜRE DOLDU' : 'bitti'} · ${r.gidilen}/${r.toplam} m · en hızlı ${r.enHiz ?? '-'} km/sa · ${r.kareHizi ?? '-'} kare/sn · ${JSON.stringify(r.say ?? r.not)}`); console.log(ozet.at(-1));
    } catch (e) { patladi++; ozet.push(`güzergâh ${n + 1}: HATA ${e.message.slice(0, 200)}`); console.log(ozet.at(-1)); }
  }
  if (foto.length) { const p = await t.newPage({ viewport: { width: 1640, height: 200 } }); await p.setContent(`<body style="margin:0;background:#111;color:#fff;font:15px sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${foto.map((f) => `<div><img style="width:100%;display:block" src="data:image/jpeg;base64,${fs.readFileSync(path.join(CIK, f.ad)).toString('base64')}">${f.yazi}</div>`).join('')}</body>`); await bekle(1500); await p.screenshot({ path: path.join(CIK, `${etiket}-hepsi.jpg`), type: 'jpeg', quality: 80, fullPage: true, timeout: 120000 }); }
} catch (e) { patladi++; console.log('HATA', e.message.slice(0, 400)); } finally { await t?.close().catch(() => {}); sunucu.kill(); }
fs.writeFileSync(path.join(CIK, `${etiket}.json`), JSON.stringify({ ilce, kip, G, ozet, kusur, foto }, null, 1));
console.log('— ÖZET —'); for (const o of ozet) console.log(o); console.log(`${kusur.length} kusur (${new Set(kusur.filter((k) => !k.yinele).map((k) => k.tur + Math.round((k.x ?? 0) / 12) + ',' + Math.round((k.z ?? 0) / 12))).size} ayrı yer), ${patladi} hata, ${foto.length} görüntü`); process.exit(patladi ? 1 : 0);
