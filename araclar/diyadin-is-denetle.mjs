// İş, görev ve durak yerleri ulaşılabilir mi: tarayıcısız, ~20 sn. Oyunun dünyası (bina, duvar, çit, direk, ilçe yapıları, araca kapalı çarşı) kurulur; yoldan hedefe yarım metrelik ızgarada yürünür.
//   node araclar/diyadin-is-denetle.mjs [ilçe=diyadin]     N=8 satır sayısı · HEPSI=1 sorunsuzları da yaz
//   Bakılan: hedef binanın ya da duvarın içinde mi · araba varış ölçüsüne kadar yaklaşabiliyor mu · arabadan inip yürünerek varılıyor mu · eşya yolun üstünde mi · dolmuş hattı kapalı yere giriyor mu
const { dunyaKurNode } = await import('./diyadin-dunya.mjs');
const ilce = process.argv[2] ?? 'diyadin', N = +(process.env.N ?? 8), D = await dunyaKurNode({ ilce, koyler: ilce === 'diyadin', yapilar: true }), { V, d, zemin, dizin, ctx, yolAgi } = D, { ilceYer, ilceListe } = V.I;
yolAgi.rota(0, 0, 100, 100); await new Promise((r) => setTimeout(r, 400)); // ağ, araca kapalı çarşıyı öğrensin
const { bosNokta } = await import('../ornek/is-noktasi.js'), { IsYoneticisi } = await import('../ornek/is.js');
const f = (v) => v.toFixed(1), dolu = (x, z) => dizin.icinde(x, z) || !!V.koyD?.icinde(x, z) || !!zemin.engelMi?.(x, z), CEV = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]];
const acik = (x, z, r) => !dolu(x, z) && CEV.every(([a, b]) => !dolu(x + a * r, z + b * r));
// hedefin çevresindeki kutuda: yollardan başlayıp arabanın (yarım en 0,95 m) ve sonra yayanın (0,3 m) varabildiği en yakın nokta
function ulas(x, z, olA = null, olY = null) { // ölçüye varınca durur
  const R = 50, a = 0.5, n = (2 * R) / a + 1, X = (i) => x - R + i * a, Z = (j) => z - R + j * a, durum = new Uint8Array(n * n), dk = new Int8Array(n * n), kk = new Int8Array(n * n), sira = []; let ar = Infinity, ya = Infinity;
  const D_ = (i, j) => { if (i < 0 || j < 0 || i >= n || j >= n) return true; const k = j * n + i; return (dk[k] ||= dolu(X(i), Z(j)) ? 1 : -1) > 0; }, kapali = (i, j) => { const k = j * n + i; return (kk[k] ||= zemin.yayaMi?.(X(i), Z(j)) ? 1 : -1) > 0; };
  const uygun = (kip, i, j) => !D_(i, j) && (kip === 1 ? !kapali(i, j) && CEV.every(([b, c]) => !D_(i + Math.round(b * 2), j + Math.round(c * 2))) : !D_(i + 1, j) && !D_(i - 1, j) && !D_(i, j + 1) && !D_(i, j - 1)); // araba yarım en ~1 m, yaya 0,5 m
  for (const [ax, az, bx, bz] of KOLLAR) { if (Math.min(ax, bx) > x + R || Math.max(ax, bx) < x - R || Math.min(az, bz) > z + R || Math.max(az, bz) < z - R) continue; const L = Math.hypot(bx - ax, bz - az) || 1;
    for (let q = 0; q <= L; q += 2) { const u = Math.round((ax + ((bx - ax) * q) / L - x + R) / a), v = Math.round((az + ((bz - az) * q) / L - z + R) / a); if (u < 0 || v < 0 || u >= n || v >= n) continue; const k = v * n + u; if (!durum[k] && uygun(1, u, v)) { durum[k] = 1; sira.push(k); } } }
  const yolVar = sira.length > 0; sira.sort((p, q) => { const m = (k) => Math.hypot(X(k % n) - x, Z(Math.floor(k / n)) - z); return m(p) - m(q); });
  for (const kip of [1, 2]) { const S = kip === 1 ? sira : (() => { const L = []; for (let k = 0; k < durum.length; k++) if (durum[k] === 1) L.push(k); return L; })();
    for (let q = 0; q < S.length; q++) { const k = S[q], u = k % n, v = (k - u) / n, m = Math.hypot(X(u) - x, Z(v) - z); if (kip === 1) ar = Math.min(ar, m); ya = Math.min(ya, m); if (kip === 1 ? ar <= (olA ?? 6) : ya <= (olY ?? 0)) break;
      for (const [b, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = u + b, j = v + c; if (i < 0 || j < 0 || i >= n || j >= n) continue; const w = j * n + i; if (!durum[w] && uygun(kip, i, j)) { durum[w] = kip; S.push(w); } } }
    if (olY === null || ya <= olY) break; }
  return { ar, ya, yolVar };
}
const koyYolda = (x, z) => yolAgi.yollar.some((q) => { if (q.kasaba) return false; const n = q.n; for (let i = 1; i < n.length; i++) { const [ax, az] = n[i - 1], ex = n[i][0] - ax, ez = n[i][1] - az; if (Math.abs(ax - x) > 300 + Math.abs(ex)) continue; const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < (q.g ?? 4) / 2 - 0.3) return true; } return false; });
const KOLLAR = []; for (const p of [...V.sehir.yollar.filter((y) => y.s !== 'yaya').map((y) => y.p), ...(V.sehir.altYollar ?? []).filter((y) => y.s !== 'yaya').map((y) => y.p), ...yolAgi.yollar.filter((q) => !q.kasaba).map((q) => q.n.flat())]) for (let i = 2; i < p.length; i += 2) KOLLAR.push([p[i - 2], p[i - 1], p[i], p[i + 1]]);
const kotu = new Map(), say = new Map();
function bak(grup, ad, x, z, { araba = null, yaya = null, yolda = false } = {}) { // araba, yaya: varış ölçüsü (m)
  say.set(grup, (say.get(grup) ?? 0) + 1); const L = [], u = ulas(x, z, araba, yaya);
  if (dizin.icinde(x, z) || V.koyD?.icinde(x, z)) L.push('binanın içinde'); else if (dolu(x, z)) L.push('duvarın ya da eşyanın içinde');
  if (yolda && (zemin.yolUstunde?.(x, z) || koyYolda(x, z))) L.push('yolun üstünde'); if (!u.yolVar) L.push('50 m içinde yol yok');
  if (araba !== null && u.ar > araba) L.push(`araba en çok ${f(u.ar)} m yaklaşıyor (ölçü ${araba})`); if (yaya !== null && u.ya > yaya) L.push(`yürüyerek en çok ${f(u.ya)} m (ölçü ${yaya})`);
  if (L.length || process.env.HEPSI) (kotu.get(grup) ?? kotu.set(grup, []).get(grup)).push(`${ad} (${f(x)}, ${f(z)}): ${L.join(' · ') || `tamam, araba ${f(u.ar)}, yaya ${f(u.ya)}`}`);
}
const Y = (a) => ilceYer(a), L_ = (a) => ilceListe(a) ?? [];
// görevler.js: taksi (alış 9,5 · bırakış 10,5 m), çay (yaya 6,5), sabah ekmeği (araba ya da yaya 11)
for (const q of L_('taksiHedef')) { bak('görev: taksi hedefi', q.ad, q.x, q.z, { araba: 9, yaya: 9 }); bak('görev: taksi yolcusu', q.ad, q.x + 2.2, q.z + 1.5, { yaya: 1 }); }
if (Y('cay')) bak('görev: çay ocağı', 'çay ocağı', Y('cay').x + 1.8, Y('cay').z + 1.4, { yaya: 1 }); if (Y('simit')) bak('görev: fırın', 'simit tezgâhı', Y('simit').x, Y('simit').z, { yaya: 9 }); for (const q of L_('dukkanlar')) bak('görev: yedek dükkân', q.ad, q.x, q.z, { yaya: 5 });
// kurye (is.js): kapıya 6 m
{ const isler = new IsYoneticisi(d, { yollar: [...V.sehir.yollar, ...(V.sehir.altYollar ?? [])], tohum: 7 }); isler.tarif = yolAgi; const du = isler.dukkanlar.filter((q) => isler.arabaVarir(q)), ko = isler.konutlar.filter((q) => isler.arabaVarir(q)); console.log(`kurye: ${du.length}/${isler.dukkanlar.length} dükkân, ${ko.length}/${isler.konutlar.length} konut arabayla varılır`);
  const adim = Math.max(1, Math.floor(ko.length / 150)); for (let i = 0; i < du.length; i += Math.max(1, Math.floor(du.length / 80))) bak('kurye: dükkân', `${du[i].id} ${du[i].ad}`, du[i].x, du[i].z, { yaya: 5.5 }); for (let i = 0; i < ko.length; i += adim) bak('kurye: konut', ko[i].id, ko[i].x, ko[i].z, { yaya: 5.5 }); }
// taksi.js ve tasima.js: haritadaki yerin en yakın yolu (araba 14 ve 13 m)
for (const y of V.yerler.filter((q) => /^(hizmet:(place_of_worship|pharmacy|bus_station|fuel|restaurant|cafe|school|post_office|townhall|courthouse|university)|turizm:(hotel|attraction)|dukkan:(supermarket|convenience|department_store))$/.test(q.tur) && Number.isFinite(q.x))) { const p = yolAgi.enYakinYol(y.x, y.z, 150, true); if (!p) { (kotu.get('taksi: yolcu hedefi') ?? kotu.set('taksi: yolcu hedefi', []).get('taksi: yolcu hedefi')).push(`${y.ad} (${f(y.x)}, ${f(y.z)}): 150 m içinde yol yok, hedef yerin kendisi`); continue; } bak('taksi: yolcu hedefi', `${y.ad} [${y.tur.split(':')[1]}, yola ${f(p.d)} m]`, p.x, p.z, { araba: 5 }); }
if (Y('carsi')) { const p = yolAgi.enYakinYol(Y('carsi').x, Y('carsi').z, 150, true); bak('taşıma: teslim', 'çarşı', p?.x ?? Y('carsi').x, p?.z ?? Y('carsi').z, { araba: 5 }); }
// iş tahtaları (ornek.js kas): aynı boş yer araması; tahtanın önüne yürünür
{ const kas = (ad, q, o) => { if (!q) return; const p = bosNokta(q.x, q.z, { dizin, zemin, uzak: 5, enCok: 40, ...o }); bak('iş tahtası', ad, p.x, p.z, { yaya: 2.5, yolda: true, araba: 30 }); }; kas('taksi durağı', Y('taksiDuragi')); kas('çay ocağı', Y('cay'), { uzak: 8 }); kas('hal', Y('hal'), { uzak: 12 }); kas('kış deposu', Y('hal'), { uzak: 24, enCok: 90, yolaYakin: 7 }); kas('oto kurtarma', Y('kurtarma'), { uzak: 14, enCok: 90, yolaYakin: 7 }); for (const q of L_('minibus')) kas('minibüs garajı', q, { uzak: 11 }); }
for (const a of ['galeri', 'taksiDuragi', 'akaryakit', 'bakkal', 'hal', 'kurtarma']) if (Y(a)) bak('tesis', a, Y(a).x, Y(a).z, { araba: 14, yaya: 6, yolda: true });
for (const q of L_('minibus')) { const p = yolAgi.enYakinYol(q.x, q.z, 60, true); bak('köy minibüsü', q.id, p?.x ?? q.x, p?.z ?? q.z, { araba: 4 }); }
for (const q of L_('duraklar')) bak('dolmuş durağı', q.ad, q.x, q.z, { araba: 8, yaya: 2, yolda: true });
for (const q of L_('cepler')) bak('park cebi', q.ad, q.x, q.z, { araba: 4 });
for (const q of L_('hizliDuraklar')) { bak('hızlı durak', q.ad, q.x, q.z, { araba: q.arac ? 1 : null, yaya: 1 }); const fx = Math.sin(q.yon), fz = Math.cos(q.yon); if (q.arac) for (const [i, s] of [[2.2, 0.9], [2.2, -0.9], [-2.2, 0.9], [-2.2, -0.9], [6, 0]]) if (dolu(q.x + fx * i + fz * s, q.z + fz * i - fx * s) || zemin.yayaMi?.(q.x + fx * i + fz * s, q.z + fz * i - fx * s)) { (kotu.get('hızlı durak') ?? kotu.set('hızlı durak', []).get('hızlı durak')).push(`${q.ad}: arabanın ${i === 6 ? '6 m önü' : 'köşesi'} dolu`); break; } }
// hikâye: yerler, inişler ve kişiler (yayan 2 m)
{ const H = (await import(`../ornek/hikaye-${ilce}.js`).catch(() => ({}))).HIKAYE; for (const B of [H, H?.onsoz]) { for (const [ad, q] of Object.entries(B?.yerler ?? {})) if (Number.isFinite(q?.x)) bak('hikâye yeri', ad, q.x, q.z, { yaya: 2, yolda: Number.isFinite(q.yon) }); for (const [ad, k] of Object.entries(B?.kisiler ?? {})) if (Number.isFinite(k?.yer?.x)) bak('hikâye kişisi', ad, k.yer.x, k.yer.z, { yaya: 2, yolda: true }); } }
{ const h = L_('hat'), K = []; for (let i = 2; i < h.length; i += 2) { const dx = h[i] - h[i - 2], dz = h[i + 1] - h[i - 1], L = Math.hypot(dx, dz) || 1; for (const yan of [-1.6, 1.6]) for (let q = 0; q < L; q += 1) { const x = h[i - 2] + (dx * q) / L - (dz / L) * yan, z = h[i - 1] + (dz * q) / L + (dx / L) * yan; if (dolu(x, z) || zemin.yayaMi?.(x, z)) K.push([x, z]); } } say.set('dolmuş hattı', h.length / 2); if (K.length) kotu.set('dolmuş hattı', K.filter((q, i) => !i || Math.hypot(q[0] - K[i - 1][0], q[1] - K[i - 1][1]) > 5).map((q) => `(${f(q[0])}, ${f(q[1])}) şeridi dolu ya da kapalı`)); }
let top = 0; for (const [g, n] of say) { const L = kotu.get(g) ?? []; top += process.env.HEPSI ? 0 : L.length; console.log(`${L.length && !process.env.HEPSI ? '✗' : ' '} ${g}: ${n} yer, sorunlu ${process.env.HEPSI ? '-' : L.length}`); for (const q of L.slice(0, N)) console.log(`     ${q}`); if (L.length > N) console.log(`     … ${L.length - N} yer daha`); }
console.log(`${ilce}: ${top} sorun`); process.exit(0);
