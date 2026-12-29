// Sürüş ekranı: tek hedef kartı (sol üst), üst ortadaki sıra (iş kartları, şantiye göstergesi, yakıt önerisi, bildirim).
//   surusEkranKur(ctx, { isler, gorevler: () => …, oyunUi, sehirHedef, akaryakit }) → { guncelle(dt, k), hedefBilgi() }
//   Kartın kaynağı, sırayla: hikâye görevi (ctx.hikaye.durum()) → etkin iş / meslek → oyuncunun yol tarifi (ctx.nav) → boş (yalnız saat).
//   Hikâye hedefi varsa yol çizgisini ctx.nav ile bu dosya kurar; oyuncunun kendi seçtiği hedefi ezmez, o bitince görevinkini geri kurar.
//   Hedef başka ilçedeyse kart o ilçenin yoluna götürür (harita-il.js sonrakiKapi; yoksa yalnız komşu ilçe kapısı).
// Eski #navKart, #rotaBilgi ve #ust'taki sabit hedef adı bu kartla kalktı. #ust kutusu duruyor (menü, fotoğraf ve konuşma gizleme kuralları
// ona bağlı; saat onun içinde), kart onun içine girer. Görünüş: ekran-surus.css. Deneme: node araclar/ekran-hedef-dene.mjs
// Telefonda "Büyük direksiyon" ekranında (html[data-ekran="buyuk"]) aynı bilgi üst ortadaki yol şeridine de yazılır (#seSerit, ekran-telefon.css).
// Hız: kaynaklar saniyede 4 kez okunur, ok saniyede 15 kez döner; DOM'a yalnız değişen değer yazılır.
import { ILCE, ILCELER, ILCE_KAPI_DURAK, ilceAdi, ilceYer } from './ilce.js';
import { ILCE_UCRET, ilceAcikMi } from './ilce-kilit.js';
import * as NAV from './navigasyon.js'; // kumHesapla, kollariBul, donusleriBul: iş rotasında da yalnız gerçek kavşak söylensin

const OKU_SN = 0.25, OK_SN = 1 / 15, YAKIN_M = 100, VARIS_M = 12, YENI_SN = 7;
const YAKIT_AZ = 15, YAKIT_TAMAM = 20, ONERI_SN = 14, DAG_Y = 2200; // yakıt: % · DAG_Y: bunun üstünde rakım araçta da görünür (m)

// ---- yazı biçimleri ----
const sayiMi = (v) => typeof v === 'number' && Number.isFinite(v);
export const uzakYazi = (m) => (m >= 9950 ? `${Math.round(m / 1000)} km` : m >= 995 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(10, Math.round(m / 10) * 10)} m`);
const donusUzak = (m) => (m >= 300 && m < 975 ? `${Math.round(m / 50) * 50} m` : uzakYazi(m));
export const sureYazi = (sn) => { const s = Math.max(0, Math.ceil(sn)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const tl = (v) => `${Math.round(v).toLocaleString('tr-TR')} ₺`;
const buyuk = (s) => s.slice(0, 1).toLocaleUpperCase('tr') + s.slice(1); // ilk harf

// ---- simgeler (48×48; çizgi ya da dolgu, renk currentColor). Sola dönüşler sağın aynadaki hâli ----
const OK = {
  yon: { d: 'M24 5 39 41 24 33 9 41Z', dolgu: true }, // pusula iğnesi: hedefe doğru döner
  duz: { d: 'M24 42V9M12 21 24 9l12 12' },
  sag: { d: 'M14 42V25a7 7 0 0 1 7-7h18M30 8l10 10-10 10' },
  hafif: { d: 'M16 42V30L34 12M20 11h15v15' },
  geri: { d: 'M34 42V20a10 10 0 0 0-20 0v15M5 26l9 10 9-10' },
  varis: { d: 'M24 44S38 30 38 19a14 14 0 0 0-28 0c0 11 14 25 14 25ZM24 24a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z' },
};
const X_SIMGE = 'M12 12l24 24M36 12 12 36', POMPA = 'M10 42V11a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v31M6 42h28M15 16h10M30 22h4a4 4 0 0 1 4 4v8a3 3 0 0 0 6 0V17l-7-7';

// Dönüş bilgisini (navigasyon.js donus: { aci, tip, ne, mesafe }) simgeye ve kısa yazıya çevirir; eşikler ve sözler orayla aynı.
// yolAd: dönülen yolun adı; ek almasın diye iki nokta ile sona gelir ("300 m sonra sağa: Ağrı Cd."). uzak, soz: aynı yazının iki parçası (yol şeridi)
export function donusCoz(d, yolAd = '') {
  const ne = typeof d?.ne === 'string' ? d.ne : ''; let a = d?.aci;
  if (d?.tip === 'geri') return { tur: 'geri', ayna: false, yazi: 'Geri dön' };
  if (!sayiMi(a)) a = !ne ? 0 : /geri/.test(ne) ? 3 : (/hafif/.test(ne) ? 0.7 : 1.5) * (/^(hafif |keskin )?sol/.test(ne) ? -1 : 1);
  const b = Math.abs(a);
  if (d?.tip === 'duz' || b < 0.3 || !sayiMi(d?.mesafe)) return { tur: 'duz', ayna: false, yazi: 'Yolu izle' };
  const yan = a > 0 ? 'sağa' : 'sola', viraj = d.tip === 'viraj', sonra = sayiMi(d.sonra) ? (d.sonra > 0 ? ', hemen sağa' : ', hemen sola') : ne.match(/, hemen s[ao][ğl]a/)?.[0] ?? '';
  const soz = (viraj ? `keskin ${a > 0 ? 'sağ' : 'sol'} viraj` : b > 2.4 ? 'geri dön' : b > 0.8 ? yan : `hafif ${yan}`) + (sonra || (yolAd && !viraj && b <= 2.4 ? `: ${yolAd}` : ''));
  return { tur: !viraj && b > 2.4 ? 'geri' : b > 0.8 ? 'sag' : 'hafif', ayna: a < 0, yazi: d.mesafe >= 30 ? `${donusUzak(d.mesafe)} sonra ${soz}` : viraj ? buyuk(soz) : `Şimdi ${soz}`, uzak: d.mesafe >= 30 ? donusUzak(d.mesafe) : 'Şimdi', soz: buyuk(soz) };
}

// ---- iş rotası (noktalar: [[x, z], …]): kalan yol, rotadan uzaklık ve sıradaki dönüş (1 km içinde) ----
// yollar verilirse dönüşler navigasyon.js'in kavşak kuralıyla bulunur (kıvrılan köy yolunda susar) ve rotanın SONUNA uzaklığıyla saklanır: iş
// rotası ilerledikçe baştan kısalır, 2 saniyede bir yeniden kurulur; yol aynıysa liste yeniden hesaplanmaz. yollar yoksa yalnız kıvrıma bakılır.
const AYNI_N = 0.6, kavsakVar = () => !!(NAV.kumHesapla && NAV.kollariBul && NAV.donusleriBul);
let onb = null; // { dizi, iz (rotanın kopyası), kum, yolSay, L: [{ s, u (sona uzaklık), aci, tip, sonra, ad }] }
const sonuMu = (y, e) => { let i = y.length - 1, j = e.length - 1; for (; i > 1 && j >= 0; i--, j--) if (Math.abs(y[i][0] - e[j][0]) > AYNI_N || Math.abs(y[i][1] - e[j][1]) > AYNI_N) return false; return i <= 1; }; // y, e'nin sonu mu (ilk nokta araba)
function isDonusleri(n, yollar) {
  if (onb && onb.yolSay === yollar.length && (onb.dizi === n ? Math.abs(onb.iz.at(-1)[0] - n.at(-1)[0]) < AYNI_N : sonuMu(n, onb.iz))) { onb.dizi = n; return onb.L; }
  const kum = NAV.kumHesapla(n), T = kum[kum.length - 1];
  onb = { dizi: n, iz: n.slice(), kum, yolSay: yollar.length, L: NAV.donusleriBul(n, kum, NAV.kollariBul(yollar, n)).map((d) => ({ s: d.s, u: T - d.s, aci: d.aci, tip: d.tip, sonra: d.sonra })) };
  return onb.L;
}
// Dönülen yolun adı: dönüşten 25 m sonraki noktanın üstünde durduğu, aynı yöne giden adlı yol; yoksa boş (yolların çoğunun adı veride yok)
let adli = [], adliY = null, adliSay = -1;
export function yolAdi(n, kum, s, yollar) {
  if (adliY !== yollar || adliSay !== yollar.length) { adliY = yollar; adli = yollar.filter((y) => y.ad && y.n?.length > 1); adliSay = yollar.length; }
  let i = 1; while (i < n.length - 1 && kum[i] < s + 25) i++;
  const [ax, az] = n[i - 1], L = kum[i] - kum[i - 1] || 1, ux = (n[i][0] - ax) / L, uz = (n[i][1] - az) / L, t = Math.min(L, Math.max(0, s + 25 - kum[i - 1])), x = ax + ux * t, z = az + uz * t;
  let ad = '', en = 8;
  for (const y of adli) for (let j = 1; j < y.n.length; j++) {
    const [px, pz] = y.n[j - 1], ex = y.n[j][0] - px, ez = y.n[j][1] - pz, l = Math.hypot(ex, ez); if (!l || Math.abs(ex * ux + ez * uz) < 0.8 * l) continue;
    const q = Math.min(l, Math.max(0, ((x - px) * ex + (z - pz) * ez) / l)) / l, d = Math.hypot(px + ex * q - x, pz + ez * q - z); if (d < en) { en = d; ad = y.ad; }
  }
  return ad;
}
// rotada (px,pz)'den m metre ilerisi: n[i] oradan sonraki ilk düğüm
function ilerisi(n, i, px, pz, m) {
  for (; i < n.length; i++) { const dx = n[i][0] - px, dz = n[i][1] - pz, L = Math.hypot(dx, dz); if (L >= m) return { x: px + (dx * m) / L, z: pz + (dz * m) / L }; m -= L; px = n[i][0]; pz = n[i][1]; }
  return { x: px, z: pz };
}
const ADIM = 6, ORN_N = 170, ORN = new Float64Array(ORN_N * 2);
export function rotaOlc(n, x, z, yollar = null) {
  if (!Array.isArray(n) || n.length < 3) return null; // iki nokta: kuş uçuşu çizgi, dönüş yok
  let enD = Infinity, enI = 0, px = x, pz = z;
  for (let i = 0, son = Math.min(n.length - 1, 60); i < son; i++) {
    const ax = n[i][0], az = n[i][1], ex = n[i + 1][0] - ax, ez = n[i + 1][1] - az, L2 = ex * ex + ez * ez || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2)), qx = ax + ex * t, qz = az + ez * t, u = Math.hypot(qx - x, qz - z);
    if (u < enD) { enD = u; enI = i; px = qx; pz = qz; }
  }
  let kalan = 0, m = 0, t = 0, ax = px, az = pz; const on = ilerisi(n, enI + 1, px, pz, 35);
  if (yollar?.length && kavsakVar()) {
    for (let i = enI + 1; i < n.length; i++) { kalan += Math.hypot(n[i][0] - ax, n[i][1] - az); ax = n[i][0]; az = n[i][1]; }
    for (const d of isDonusleri(n, yollar)) if (d.u < kalan + 8) return { kalan, sapma: enD, on, donus: kalan - d.u < 1000 ? { aci: d.aci, tip: d.tip, sonra: d.sonra, mesafe: Math.max(0, kalan - d.u), ad: (d.ad ??= yolAdi(onb.iz, onb.kum, d.s, yollar)) } : null };
    return { kalan, sapma: enD, on, donus: null };
  }
  for (let i = enI + 1; i < n.length; i++) {
    const bx = n[i][0], bz = n[i][1], L = Math.hypot(bx - ax, bz - az);
    if (L > 0) for (; t <= L && m < ORN_N; t += ADIM, m++) { ORN[m * 2] = ax + ((bx - ax) * t) / L; ORN[m * 2 + 1] = az + ((bz - az) * t) / L; }
    t -= L; kalan += L; ax = bx; az = bz;
  }
  const aciAt = (j) => {
    const a = (j - 2) * 2, b = j * 2, c = (j + 2) * 2, ux = ORN[b] - ORN[a], uz = ORN[b + 1] - ORN[a + 1], vx = ORN[c] - ORN[b], vz = ORN[c + 1] - ORN[b + 1];
    return Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz); // + : sağa (x doğu, z güney)
  };
  let donus = null;
  for (let j = 2; j < m - 2; j++) {
    let a = aciAt(j); if (Math.abs(a) <= 0.55) continue;
    for (let q = j + 1; q < Math.min(m - 2, j + 4); q++) { const v = aciAt(q); if (Math.abs(v) > Math.abs(a)) a = v; } // dönüşün en keskin yeri
    donus = { aci: a, mesafe: j * ADIM }; break;
  }
  return { kalan, sapma: enD, on, donus };
}

export function surusEkranKur(ctx, { isler = null, gorevler = () => null, oyunUi = null, akaryakit = null } = {}) { // sehirHedef da verilebilir: iş yokken artık gösterilmediği için kullanılmıyor
  const $ = (id) => document.getElementById(id);
  const bos = { guncelle() {}, hedefBilgi: () => null };
  const ust = $('ust'); if (!ust) return bos;
  const kok = document.documentElement;

  // ---- DOM: yazmalar tek yerden, yalnız değişince ----
  const sonDeger = new WeakMap(); // öğe → { alan: son yazılan }
  const son = (el) => { let o = sonDeger.get(el); if (!o) sonDeger.set(el, (o = Object.create(null))); return o; };
  const metin = (el, s) => { const o = son(el); if (o.metin !== s) { o.metin = s; el.textContent = s; } };
  const goster = (el, v) => { const o = son(el); if (o.goster !== v) { o.goster = v; el.style.display = v ? '' : 'none'; } };
  const sinif = (el, ad, v) => { const o = son(el), a = 's:' + ad; if (o[a] !== v) { o[a] = v; el.classList.toggle(ad, v); } };
  const oznitelik = (el, ad, v) => { const o = son(el), a = 'o:' + ad; if (o[a] !== v) { o[a] = v; el.setAttribute(ad, v); } };
  const donme = (el, s) => { const o = son(el); if (o.donme !== s) { o.donme = s; el.style.transform = s; } };
  const kur = (tur, cls, ust2, id = '') => { const e = document.createElement(tur); if (cls) e.className = cls; if (id) e.id = id; ust2?.appendChild(e); return e; };
  const SVG = 'http://www.w3.org/2000/svg';
  const simge = (cls, d, ust2) => { const s = document.createElementNS(SVG, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(SVG, 'path'); if (d) p.setAttribute('d', d); s.appendChild(p); ust2.appendChild(s); return { svg: s, yol: p }; };

  const kart = document.createElement('div'); kart.id = 'seKart';
  const bas = kur('div', 'seBas', kart), adEl = kur('b', 'seAd', bas), siraEl = kur('i', 'seSira', bas), sureEl = kur('em', 'seSure', bas);
  const yol = kur('div', 'seYol', kart), ok = simge('seOk', '', yol), say = kur('div', 'seSay', yol), uzakEl = kur('b', 'seUzak', say), donusEl = kur('span', 'seDonus', say);
  const bitir = kur('button', 'seBitir', kart); bitir.type = 'button'; bitir.setAttribute('aria-label', 'Bitir'); simge('', X_SIMGE, bitir);
  const yaziEl = kur('div', 'seYazi', kart), detayEl = kur('div', 'seDetay', kart), oranEl = kur('div', 'seOran', kart), oranIc = kur('i', '', oranEl), ikiEl = kur('div', 'seIki', kart);
  const yakitBtn = document.createElement('button'); yakitBtn.type = 'button'; yakitBtn.id = 'seYakit';
  simge('', POMPA, yakitBtn); const yakitYazi = kur('span', '', yakitBtn), yakitTus = kur('kbd', '', yakitBtn); yakitTus.textContent = 'Y';
  ust.insertBefore(kart, ust.firstChild);
  goster(kart, false); goster(yakitBtn, false); oznitelik(kart, 'data-ipucu-engel', ''); // ipucu.js bu parçaların üstüne kutu koymaz
  kok.classList.add('se-var'); // ekran-surus.css: eski sabit hedef, #rotaBilgi ve #navKart gizlenir

  // ---- üst orta: iş kartları, şantiye göstergesi, yakıt önerisi ve bildirim alt alta tek sırada (üst üste binmez) ----
  const orta = document.createElement('div'); orta.id = 'ustOrta'; orta.appendChild(yakitBtn); document.body.appendChild(orta);
  const ORTA = ['taksiKart', 'tasimaKart', 'erzakKart', 'kurtarmaKart', 'soforKart', 'otobusKart', 'santiyeHud', 'seYakit', 'bildirim']; // ekrandaki sıra
  const yerlesen = new Set(['seYakit']); let binekVar = false, tarlaVar = false;
  function yerlestir() { // sonradan kurulanlar (at göstergesi) gelince yerine alınır
    for (let i = 0; i < ORTA.length; i++) {
      if (yerlesen.has(ORTA[i])) continue;
      const e = $(ORTA[i]); if (!e) continue;
      let once = null; for (let j = i + 1; j < ORTA.length && !once; j++) if (yerlesen.has(ORTA[j])) once = $(ORTA[j]);
      orta.insertBefore(e, once); yerlesen.add(ORTA[i]);
    }
    if (!binekVar) { const b = $('binekHud'); if (b) { ust.appendChild(b); binekVar = true; } } // at: kartın altında
    if (!tarlaVar) { const t = $('tarlaHud'); if (t) { oznitelik(t, 'data-ipucu-engel', ''); if (kok.classList.contains('dok-acik')) orta.insertBefore(t, yakitBtn); tarlaVar = true; } } // telefonda alt ortada yer yok
  }
  yerlestir();
  ctx.nav?.kartGizle?.(true);

  // ---- telefon, "Büyük direksiyon": üst ortada yol şeridi. #ust'un içinde durur: menüde, haritada, konuşmada onunla birlikte gizlenir ----
  let serit = null; const seritVar = () => kok.dataset.ekran === 'buyuk';
  function seritKur() { // yalnız bu ekran seçilince kurulur; dokununca büyük harita açılır
    const e = kur('button', '', ust, 'seSerit'); e.type = 'button'; e.setAttribute('aria-label', 'Haritayı aç'); oznitelik(e, 'data-ipucu-engel', '');
    serit = { ok: simge('ssOk', '', e), uzak: kur('b', 'ssUzak', e), toplam: kur('b', 'ssToplam', e), yazi: kur('span', 'ssYazi', e), saat: kur('span', 'ssSaat', e) };
    e.addEventListener('click', () => $('haritaBtn')?.click());
  }
  // s: kartın kaynağı (yoksa bulunulan yer yazar) · d: sıradaki dönüş · uzak: hedefe kalan yol (m) · vardi
  function seritYaz(s, d, uzak, vardi) {
    if (!serit) seritKur();
    const y = ctx.yerAdi, yer = y?.cadde?.() || y?.ad?.() || ILCELER[ILCE]?.ad || '', km = uzak === null || uzak === undefined ? '' : uzakYazi(uzak);
    const L = !km ? [s ? s.ad : yer, s ? s.yazi : yer === y?.ad?.() ? '' : y?.ad?.() ?? '', ''] : vardi ? ['Burada', s.yazi, ''] : d?.uzak ? [d.uzak, d.soz, km] : d && d.tur !== 'yon' ? [d.yazi, s.yazi, km] : [km, d?.yazi ?? s.yazi, ''];
    metin(serit.uzak, L[0]); metin(serit.yazi, L[1]); metin(serit.toplam, L[2]); metin(serit.saat, $('saatGosterge')?.textContent ?? '');
    if (!km) okTuru('varis'); // hedef yok: yer imi
  }

  // ---- kaynaklar: her biri null ya da { kaynak, ad, sira, yazi, hedef, rota, sure, detay, birak, kart } ----
  const uyarilan = new Set();
  const dene = (ad, f) => { try { return f() ?? null; } catch (h) { if (!uyarilan.has(ad)) { uyarilan.add(ad); console.warn(`sürüş ekranı: ${ad} okunamadı`, h); } return null; } };
  const nokta = (h) => (h && sayiMi(h.x) && sayiMi(h.z) ? { x: h.x, z: h.z, ad: typeof h.ad === 'string' ? h.ad : '' } : null);
  const yaziMi = (s) => (typeof s === 'string' ? s.trim() : '');
  const kartBirak = (id) => () => $(id)?.querySelector('[data-is="birak"],[data-sofor="birak"]')?.click(); // işin kendi kartındaki "Bırak" (gizliyken de çalışır)

  // başka ilçe: sıradaki kapı (harita-il.js yalnız gerekince yüklenir)
  let kapiIstek = false, sonrakiKapi = null; const kapilar = new Map(); // ilçe → kapı durağı
  const ilceKod = (v) => { const s = yaziMi(v); if (!s) return ILCE; if (Object.hasOwn(ILCELER, s)) return s; return Object.keys(ILCELER).find((i) => ILCELER[i].ad === s) ?? ILCE; };
  function kapiBul(ilce) {
    if (kapilar.has(ilce)) return kapilar.get(ilce);
    if (!kapiIstek) { kapiIstek = true; import('./harita-il.js').then((m) => { sonrakiKapi = m.sonrakiKapi; kapilar.clear(); }, () => {}); }
    let q = sonrakiKapi ? dene('kapı', () => sonrakiKapi(ilce)) : null;
    q = nokta(q) ? q : ILCE_KAPI_DURAK.find((d) => d.ilce === ilce) ?? null;
    kapilar.set(ilce, q); return q;
  }
  function hikayeOku() {
    const d = dene('hikâye görevi', () => ctx.hikaye?.durum?.()); if (!d || typeof d !== 'object') return null;
    const ilce = ilceKod(d.ilce); let hedef = nokta(d.hedef), yazi = yaziMi(d.yazi) || hedef?.ad || '', detay = '';
    const ad = yaziMi(d.ad); if (!ad && !yazi && !hedef) return null;
    if (ilce !== ILCE) { const q = kapiBul(ilce); hedef = nokta(q); yazi = q ? `${ilceAdi(q.ilce ?? ilce)} yoluna git` : `${ilceAdi(ilce)} ilçesine git`; if (q?.ilce && q.ilce !== ilce) detay = `Görev yeri: ${ilceAdi(ilce)}`; if (!ilceAcikMi(q?.ilce ?? ilce)) detay = `${ilceAdi(q?.ilce ?? ilce)} kilitli · sınırda ${ILCE_UCRET.toLocaleString('tr-TR')} ₺`; }
    const sira = sayiMi(d.adimSayisi) && d.adimSayisi > 1 && sayiMi(d.adim) ? `${Math.min(d.adimSayisi, Math.max(1, d.adim))}/${d.adimSayisi}` : '';
    return { kaynak: 'hikaye', ad: ad || 'Görev', sira, yazi, hedef, rota: null, sure: sayiMi(d.kalanSure) ? d.kalanSure : null, detay, birak: d.oneri ? null : () => ctx.hikaye?.bitir?.(), kart: null, oran: sayiMi(d.oran) ? Math.min(1, Math.max(0, d.oran)) : null, oneri: !!d.oneri };
  }
  const is = (kart2, ad, yazi, hedef, rota, ek) => ({ kaynak: 'is', ad, sira: '', yazi, hedef: nokta(hedef), rota: rota ?? null, sure: null, detay: '', birak: null, kart: kart2, ...ek });
  // iş yerinin kendi kartı ayrıntıyı (yükleniyor, vinç, dur) yalnız hedefe yaklaşınca gösterir; uzaktayken bu kart yeter
  const MESLEK = {
    taksi(t) {
      const d = t.durum(), h = d.sefer?.hedef; if (!h) return null;
      return is('taksiKart', 'Taksi', `Yolcu → ${h.ad}`, h, t.rota?.(), { detay: `Taksimetre ${tl(d.sefer.taksimetre)} · memnuniyet %${d.sefer.memnuniyet}`, birak: kartBirak('taksiKart') });
    },
    tasima(t) {
      const i = t.durum().is; if (!i) return null;
      const al = i.asama === 'alis';
      return is('tasimaKart', al ? 'Taşıma · alış' : 'Taşıma · teslim', al ? `${i.koy}, ev ${i.ev?.no ?? ''}` : `${i.teslim?.ad ?? ''}`, al ? i.ev?.dur : i.teslim, t.rota?.(), { detay: `Yük ${i.kalan ?? i.say}/${i.say} · ~${tl(i.ucret)}`, birak: kartBirak('tasimaKart') });
    },
    erzak(t) {
      const i = t.durum().is; if (!i) return null;
      const yuk = i.asama === 'yukleme';
      return is('erzakKart', 'Kış erzağı', yuk ? 'Kış deposunda yükle' : `Teslim et: ${i.koy}`, ctx.isNoktalari?.bul?.(yuk ? 'kasaba:kis' : i.id), t.rota?.(), { sure: sayiMi(i.limit) ? i.limit - (i.gecen ?? 0) : null, detay: `Yük ${i.kalan}/${i.say} · ~${tl(i.ucret)}`, birak: kartBirak('erzakKart') });
    },
    kurtarma(t) {
      const i = t.durum().is; if (!i || i.asama === 'gidiyor') return null;
      const cek = i.asama === 'cekme';
      return is('kurtarmaKart', 'Oto kurtarma', cek ? 'Arabayı sanayiye çek' : 'Yolda kalan arabaya git', cek ? ctx.isNoktalari?.bul?.('kasaba:kurtarma') : i.araba, t.rota?.(), { kartKal: i.asama !== 'git', detay: `~${tl(i.ucret)}`, birak: kartBirak('kurtarmaKart') }); // vinç ve halat adımlarının tarifi kendi kartında
    },
    sofor(t) {
      const d = t.durum(); if (!d.hedefYer || d.asama === 'binis') return null;
      return is('soforKart', 'Köy seferi', d.hedef ?? '', d.hedefYer, t.rota?.(), { detay: `${d.aracta} yolcu · memnuniyet %${Math.round(d.memnuniyet ?? 100)} · ${tl(d.kazanc ?? 0)}`, birak: kartBirak('soforKart') });
    },
    otobus(t) {
      const d = t.durum(); if (d?.asama !== 'yolda' || !d.hedefYer) return null;
      return is('otobusKart', 'Otobüs seferi', d.sonraki || d.hedefAd, d.hedefYer, t.rota?.(), { kartKal: !!d.atlanabilir, detay: `${d.yolcu} yolcu · memnuniyet %${d.memnuniyet} · ~${tl(d.ucret ?? 0)}`, birak: kartBirak('otobusKart') }); // "yolun kalanını geç" düğmesi kendi kartında: o çıkınca kart da görünür
    },
  };
  let kuryeIs = null, kuryeSn = 0; // teslim süresi: işin kendi saati (oyun-ui.js etkinBilgi; duraklatınca ve haritada durur). Yoksa burada sayılır
  const kuryeKalan = (e) => { const b = oyunUi?.etkinBilgi?.(); return b?.tur === 'kurye' && sayiMi(b.sure) ? b.sure : e.sure - kuryeSn; };
  function isOku(k) {
    for (const ad in MESLEK) { const t = ctx[ad]; if (!t?.durum) continue; const s = dene(ad, () => MESLEK[ad](t)); if (s) return s; }
    const e = isler?.etkin;
    if (e) return dene('kurye', () => {
      const al = e.asama === 'alis', h = isler.hedef();
      return is(null, al ? 'Kurye · alış' : 'Kurye · teslim', al ? `${e.alis.ad} (${e.yuk.ad})` : `${e.yuk.ad} → ${h?.ad || 'müşterinin adresi'}`, h, rotaUygun(oyunUi?.etkinRota?.(), h), { sure: al || !sayiMi(e.sure) ? null : kuryeKalan(e), birak: () => oyunUi?.isIptal?.() });
    });
    const g = gorevler?.();
    if (g?.aktif) { const s = dene('meslek görevi', () => { const h = g.hedef(); return is(null, g.aktif.ad, g.bilgi(), h, g.rotaYol?.() ? rotaUygun(oyunUi?.etkinRota?.(), h) : null, { birak: () => oyunUi?.isIptal?.() }); }); if (s) return s; }
    // vardiya açık, sefer yok: en yakın müşteri ya da minibüs durağı
    const kip = ctx.kip?.aktifAd;
    if (kip === 'arac' && ctx.taksi?.durum) { const s = dene('taksi', () => {
      const d = ctx.taksi.durum(); if (!d.aktif || d.ozet) return null;
      let en = null, u = Infinity; for (const m of d.musteri ?? []) { if (m.durum !== 'bekliyor') continue; const q = Math.hypot(m.x - k.x, m.z - k.z); if (q < u) { u = q; en = m; } }
      return en ? is('taksiKart', 'Taksi · serbest', 'El kaldıran müşterinin yanında dur', en.dur ?? en, ctx.taksi.rota?.()) : null;
    }); if (s) return s; }
    if (kip === 'minibus' && ctx.sofor?.durak) return dene('sofor', () => { const d = ctx.sofor.durum(), q = ctx.sofor.durak(); return !d.asama && !d.teklifler && q && Math.hypot(q.x - k.x, q.z - k.z) > 30 ? is('soforKart', 'Köy minibüsü', 'Sefer için durağa dön', q, null) : null; });
    return null;
  }
  const rotaUygun = (n, h) => { const s = n?.[n.length - 1]; return s && h && Math.hypot(s[0] - h.x, s[1] - h.z) < 80 ? n : null; }; // etkinRota başka bir işinki olabilir
  function navOku(nd) {
    const h = nokta(nd?.hedef); if (!h) return null;
    return { kaynak: 'nav', ad: 'Yol tarifi', sira: '', yazi: h.ad || 'İşaretli yer', hedef: h, rota: null, sure: null, detay: '', birak: () => ctx.nav.iptal(true), kart: null };
  }

  // ---- hikâye hedefinin yol çizgisi (ctx.nav). Oyuncunun ya da başka işin kurduğu tarife dokunulmaz ----
  const ayni = (a, b, r = 8) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r;
  let benim = null, biten = null, kapatti = null, sonKurma = -1e9, navDegisti = false; // benim: kurduğum hedef · biten: yolu biten hedef ve biterkenki uzaklık (u) · kapatti: oyuncunun yolunu kapattığı hedef
  function navKur(nd, h, k, adimDegisti) {
    navDegisti = false; const nav = ctx.nav; if (!nav?.hedefAyarla) return false; // döner: çizili yol bu hedefe mi
    const navH = nd?.hedef ?? null; if (!benim && navH?.gorevYolu) { benim = { x: navH.x, z: navH.z }; biten = null; } // haritada seçim denenirken bırakılan görev yolu geri geldi: yine benim
    const benimMi = !!benim && ayni(navH, benim, 1);
    if (!h) { if (benimMi) { nav.iptal?.(); navDegisti = true; } benim = null; return false; }
    if (navH && !benimMi) { if (ayni(navH, h)) return true; benim = null; return false; }
    const u = Math.hypot(h.x - k.x, h.z - k.z), an = zaman - sonKurma;
    if (benimMi && ayni(benim, h, adimDegisti ? 8 : Math.max(8, u * 0.1))) return true; // gezen hedef: uzaktayken küçük kayma için yol yeniden aranmaz
    if (!navH && ayni(benim, h)) { biten = { x: h.x, z: h.z, u }; benim = null; } // vardı ya da hedefin yolu burada bitti
    if (ayni(kapatti, h) || (ayni(biten, h) && u < biten.u + 150)) return false; // iyice uzaklaşınca yeniden kurulur
    if (u < 30 || (!adimDegisti && an < (benimMi ? 4 : 2))) return !!benimMi;
    const q = { x: h.x, z: h.z }; benim = q; biten = kapatti = null; sonKurma = zaman; navDegisti = true;
    nav.hedefAyarla({ ...q, ad: h.ad || 'Görev', gorevYolu: true, varisYazi: '', iptalde: () => { kapatti = q; if (benim === q) benim = null; } }); // varınca sözü görev söyler
    return true;
  }

  // ---- varış: oyuncunun yol tarifi bir iş tahtasının yanında bitince kart boşalmaz, sıradaki işi söyler (30 sn; arabadan inince baştan) ----
  const TASIT = new Set(['arac', 'arazi', 'minibus']), VARIS_SN = 30;
  let navOnce = null, varis = null; // navOnce: bir önceki okumada çizili hedef · varis: { n: iş noktası, t: biteceği an, indi }
  function varisOku(nd, k) {
    const h = nd?.hedef ?? null, tasitta = TASIT.has(ctx.kip.aktifAd);
    if (h) { navOnce = ayni(h, benim, 1) ? null : { x: h.x, z: h.z }; varis = null; return null; }
    if (navOnce) { // tarif bu arada bitti: vardı mı, oyuncu mu kapattı
      const e = navOnce, v = ctx.nav?.sonVaris ? ctx.nav.sonVaris() : Math.hypot(e.x - k.x, e.z - k.z) < 45 ? e : null; navOnce = null;
      if (ayni(v, e, 30)) {
        let en = null, u = 60; for (const n of ctx.isNoktalari?.noktalar?.() ?? []) { const q = Math.hypot(n.x - e.x, n.z - e.z); if (q < u && ctx.isNoktalari.acikMi?.(n) !== false) { u = q; en = n; } }
        if (en) varis = { n: en, t: zaman + VARIS_SN, indi: !tasitta };
      }
    }
    if (!varis) return null;
    const n = varis.n; if (!tasitta && !varis.indi) { varis.indi = true; varis.t = zaman + VARIS_SN; }
    if (zaman > varis.t || ctx.isNoktalari?.panoAcikMi?.() || Math.hypot(n.x - k.x, n.z - k.z) > 120) { varis = null; return null; }
    return { kaynak: 'nav', ad: n.ad, sira: '', yazi: tasitta ? 'Arabadan in, tahtaya yürü' : 'İş tahtasına yürü, işini seç', hedef: { x: n.x, z: n.z, ad: n.ad }, rota: null, sure: null, detay: '', birak: () => { varis = null; }, kart: null };
  }
  // yol tarifindeki sıradaki dönüş; dönülen yolun adı dönüş değişince bir kez aranır
  let navAdAn = '', navAd = '';
  function navDonus(nd) {
    const q = nd.donus; if (typeof q?.yazi === 'string' && q.yazi.startsWith('Yol bitti')) return { tur: 'yon', ayna: false, yazi: 'Yol bitti' }; // hedef arazide: ok artık hedefin kendisini gösterir
    if (q?.tip !== 'kavsak' || !sayiMi(q.mesafe)) return donusCoz(q);
    const s = (nd.ilerS ?? 0) + q.mesafe, an = `${Math.round(s)}|${nd.nokta}|${nd.hedef.x}`;
    if (an !== navAdAn) { navAdAn = an; navAd = ''; const n = ctx.nav.rotaNoktalari?.(), y = ctx.yolAgi?.yollar; if (n?.length > 2 && y?.length && NAV.kumHesapla) navAd = yolAdi(n, NAV.kumHesapla(n), s, y); }
    return donusCoz(q, navAd);
  }

  // ---- yön: araçta aracın burnuna, yürürken ve hayvan üstünde kameranın baktığı yere göre ----
  const KAMERA_YON = new Set(['yaya', 'binek', 'kayak', 'balon', 'av']);
  function aciHesap(k, h) {
    let fx, fz; const e = KAMERA_YON.has(ctx.kip?.aktifAd) ? ctx.kamera?.matrixWorld?.elements : null;
    if (e && e[8] * e[8] + e[10] * e[10] > 1e-4) { fx = -e[8]; fz = -e[10]; } else { const y = k.yon ?? 0; fx = Math.sin(y); fz = Math.cos(y); }
    const dx = h.x - k.x, dz = h.z - k.z;
    return Math.atan2(dz * fx - dx * fz, dx * fx + dz * fz); // + : sağda
  }

  // ---- kartı yaz ----
  const bilgi = { kaynak: 'bos', ad: '', sira: '', yazi: '', hedef: null, uzaklik: null, donus: null, yon: null, kalanSure: null, rotada: false }; // hedefBilgi(): hep aynı nesne
  let zaman = 0, okuT = 0, okT = 0, yerT = 0, yeniT = 0, ortulu = false, simdiki = null, okDoner = false, okAci = 0, sonAnahtar = '', sonAdim = '', gecis = false, gizliKart = null, sonKip = '', dagda = false;
  const okTuru = (tur, ayna) => { okDoner = tur === 'yon'; for (const o of serit ? [ok, serit.ok] : [ok]) { oznitelik(o.yol, 'd', OK[tur].d); sinif(o.svg, 'dolgu', !!OK[tur].dolgu); if (!okDoner) donme(o.svg, ayna ? 'scaleX(-1)' : 'none'); } };
  function okDondur(k) {
    const h = simdiki?.hedef; if (!h) return;
    const a = aciHesap(k, h); bilgi.yon = a;
    let f = (a - okAci) % (2 * Math.PI); if (f > Math.PI) f -= 2 * Math.PI; else if (f < -Math.PI) f += 2 * Math.PI;
    okAci += f; const y = `rotate(${Math.round((okAci * 180) / Math.PI / 2) * 2}deg)`; donme(ok.svg, y); if (serit) donme(serit.ok.svg, y); // 2° adım: titreme DOM'a yazılmaz; açı birikir, 359°'den 0°'ye ters dönmez
  }
  // iş rotası aracın arkasına gidiyorsa 1 sn sonra "Geri dön" (oyuncunun kendi yol tarifinde bunu navigasyon.js söyler)
  let tersBas = null;
  function tersMi(r, k) {
    if (!r?.on || !TASIT.has(ctx.kip?.aktifAd) || r.kalan < 60 || Math.abs(aciHesap(k, r.on)) < 2.3) { tersBas = null; return false; }
    tersBas ??= zaman; return zaman - tersBas > 1;
  }
  const satir2 = (s, k, nd) => { // ikinci satır: öndeki görevken süren iş ya da oyuncunun kendi yol tarifi
    if (!s?.hedef) return s ? `${s.ad} · ${s.yazi}` : '';
    const r = s.kaynak === 'nav' ? null : rotaOlc(s.rota, k.x, k.z, ctx.yolAgi?.yollar), u = (s.kaynak === 'nav' && sayiMi(nd?.kalan) ? nd.kalan : r?.kalan) ?? Math.hypot(s.hedef.x - k.x, s.hedef.z - k.z);
    return `${s.kaynak === 'nav' ? s.yazi : s.ad} · ${uzakYazi(u)}${s.kaynak === 'nav' && nd?.yolYok ? ' · yol yok' : s.kaynak === 'nav' && nd?.donus && !nd.sapti && donusCoz(nd.donus).tur !== 'duz' ? ` · ${donusCoz(nd.donus).yazi}` : ''}`;
  };
  function yaz(k) {
    const nd = dene('yol tarifi', () => ctx.nav?.durum?.()), isK = isOku(k), varisK = dene('varış', () => varisOku(nd, k)); let hik = hikayeOku();
    if (isK) varis = null;
    if (hik?.oneri && (isK || varisK || (nd?.hedef && !ayni(nd.hedef, benim, 1)))) hik = null; // "… seni bekliyor" önerisi süren işin ve oyuncunun hedefinin önüne geçmez
    if (hik?.oneri && benim) hik.birak = () => ctx.nav.iptal(true); // önerinin yolunu istemeyen kapatır
    const adimAn = hik ? `${hik.ad}|${hik.sira}` : '', adimDegisti = adimAn !== sonAdim; sonAdim = adimAn;
    let navde = dene('yol çizgisi', () => navKur(nd, hik?.hedef ?? null, k, adimDegisti)) ?? false;
    const nd2 = navDegisti ? dene('yol tarifi', () => ctx.nav.durum()) : nd, navK = navde ? null : navOku(nd2);
    const s = hik ?? isK ?? navK ?? varisK, iki = s === hik && hik ? (isK && !isK.kart ? isK : navK) : s === isK && isK ? navK : null;
    simdiki = s; goster(kart, !!s); sinif(kok, 'se-dolu', !!s);
    // işin kendi kartı: bu kart onu anlatırken ve hedef uzaktayken gizli
    let gizle = null; const seritte = seritVar(); if (seritte && !serit) seritKur();
    if (!s) {
      if (seritte) seritYaz(null);
      Object.assign(bilgi, { kaynak: 'bos', ad: '', sira: '', yazi: '', hedef: null, uzaklik: null, donus: null, yon: null, kalanSure: null, rotada: false });
      sonAnahtar = ''; okDoner = false;
    } else {
      if (s.kaynak === 'nav') navde = s !== varisK; else if (s.kaynak !== 'hikaye') navde = false;
      const h = s.hedef, kus = h ? Math.hypot(h.x - k.x, h.z - k.z) : null;
      const r = !h || navde ? null : rotaOlc(s.rota, k.x, k.z, ctx.yolAgi?.yollar), rotada = navde ? sayiMi(nd2?.kalan) && !nd2.sapti && (nd2.nokta ?? 3) > 2 : !!r && r.sapma < 45;
      const uzak = !h ? null : Math.max(kus, navde && sayiMi(nd2?.kalan) ? nd2.kalan : r?.kalan ?? 0), // yol kuş uçuşundan kısa olamaz
        yolYok = navde ? !!nd2?.yolYok : s.rota?.length === 2 && kus > 250, // yol ağından kopuk hedef: çizgi kuş uçuşu
        donus = yolYok ? { tur: 'yon', ayna: false, yazi: 'Yol yok, oku izle' } : !rotada ? null : navde ? navDonus(nd2) : donusCoz(tersMi(r, k) ? { tip: 'geri' } : r.donus, r.donus?.ad);
      Object.assign(bilgi, { kaynak: s.kaynak, ad: s.ad, sira: s.sira, yazi: s.yazi, hedef: h, uzaklik: uzak, donus: donus?.yazi ?? null, kalanSure: s.sure, rotada, yon: h ? aciHesap(k, h) : null });
      oznitelik(kart, 'data-kaynak', s.kaynak);
      metin(adEl, s.ad); metin(siraEl, s.sira); goster(siraEl, !!s.sira);
      metin(yaziEl, s.yazi); goster(yaziEl, !!s.yazi);
      metin(detayEl, s.detay); goster(detayEl, !!s.detay);
      const oranVar = sayiMi(s.oran); goster(oranEl, oranVar); if (oranVar) donme(oranIc, `scaleX(${Math.round(s.oran * 20) / 20})`); // yükleme, bekleme, toplama
      goster(sureEl, s.sure !== null); if (s.sure !== null) { metin(sureEl, sureYazi(s.sure)); sinif(sureEl, 'az', s.sure <= 15); }
      goster(yol, !!h);
      if (!h && seritte) seritYaz(s);
      if (h) {
        const vardi = kus < VARIS_M, d = kus > 60 ? donus : null; // son 60 m'de dönüş yerine ok hedefin kendisini gösterir
        if (seritte) seritYaz(s, d, uzak, vardi);
        metin(uzakEl, vardi ? 'Burada' : uzakYazi(uzak)); metin(donusEl, d ? d.yazi : ''); goster(donusEl, !!d);
        if (vardi) okTuru('varis'); else if (d) okTuru(d.tur, d.ayna); else okTuru('yon');
        sinif(kart, 'yakin', uzak < YAKIN_M);
        if (okDoner) okDondur(k);
        if (s.kart && !s.kartKal) gizle = kus > (gizliKart === s.kart ? 45 : 60) ? s.kart : null;
      } else { okDoner = false; sinif(kart, 'yakin', false); }
      bitirIs = s.birak; goster(bitir, !!s.birak);
      const an = `${s.kaynak}|${s.ad}|${s.sira}|${h && s.kaynak !== 'hikaye' ? Math.round(h.x / 40) + ',' + Math.round(h.z / 40) : ''}|${s.kaynak === 'hikaye' ? s.yazi : ''}`;
      if (an !== sonAnahtar) { sonAnahtar = an; yeniT = zaman + YENI_SN; gecis = !gecis; sinif(kart, 'gecA', gecis); sinif(kart, 'gecB', !gecis); } // iki eş canlandırma sırayla: yeniden başlatmak için yerleşim hesabı gerekmez
      sinif(kart, 'yeni', zaman < yeniT); // telefonda "Boş ekran": ne yapılacağı yalnız bu sırada yazar (ekran-telefon.css)
    }
    const y2 = satir2(iki, k, nd2); metin(ikiEl, y2); goster(ikiEl, !!y2);
    if (gizle !== gizliKart) { if (gizliKart) $(gizliKart)?.classList.remove('seGizli'); if (gizle) $(gizle)?.classList.add('seGizli'); gizliKart = gizle; }
  }
  let bitirIs = null;
  bitir.addEventListener('click', () => { const f = bitirIs; if (f) dene('bitir', () => { f(); }); okuT = 0; });

  // ---- yakıt: azalınca renk (ekran-surus.css .yakitAz) ve bir kez "en yakın akaryakıt" önerisi (dokun ya da Y) ----
  const gosterge = $('gosterge'); let onerildi = false, oneriT = 0;
  const istasyon = () => { // yakıt yalnız ilçenin istasyonunda doldurulur (hayat.js AKARYAKIT_YER): haritadaki öbür benzinlikler önerilmez
    const l = (Array.isArray(akaryakit) ? akaryakit : [akaryakit ?? ilceYer('akaryakit')]).filter((p) => nokta(p) && Math.abs(p.x) < 5e5), k = ctx.kip.konum(); let en = null, u = Infinity;
    for (const p of l) { const q = Math.hypot(p.x - k.x, p.z - k.z); if (q < u) { u = q; en = p; } }
    return en ? { yer: en, u } : null;
  };
  const oneriKapat = () => { oneriT = 0; goster(yakitBtn, false); };
  function yakitaGit() { const q = oneriT > 0 && istasyon(); oneriKapat(); if (q) { ctx.nav?.hedefAyarla?.({ x: q.yer.x, z: q.yer.z, ad: 'Akaryakıt istasyonu' }); okuT = 0; } }
  yakitBtn.addEventListener('click', yakitaGit);
  function yakitBak(kip) {
    const y = ctx.d?.surus?.yakit, var2 = kip === 'arac' && sayiMi(y), az = var2 && y < YAKIT_AZ;
    if (gosterge) sinif(gosterge, 'yakitAz', az);
    if (sayiMi(y) && y >= YAKIT_TAMAM) onerildi = false;
    if (!az) { if (oneriT > 0) oneriKapat(); return; }
    if (!onerildi) { onerildi = true; const q = istasyon(); if (q && q.u > 60) { oneriT = ONERI_SN; metin(yakitYazi, `En yakın akaryakıt · ${uzakYazi(q.u)}`); goster(yakitBtn, true); } }
  }

  function kipYaz(kip, k) { // ekran-surus.css: gereksiz gösterge öğeleri kipe göre gizlenir
    if (kip !== sonKip) { sonKip = kip; kok.dataset.kip = kip ?? ''; }
    dagda = (k.y ?? 0) > DAG_Y - (dagda ? 60 : 0); if (gosterge) sinif(gosterge, 'dagda', dagda);
  }
  const ortuluMu = () => !!(ctx.harita?.acikMi?.() || ctx.garaj?.acikMi?.());
  const gizliMi = () => { const c = kok.classList; return c.contains('menu-acik') || c.contains('foto-mod') || c.contains('foto') || c.contains('konusma-acik'); };
  const yerK = { x: 0, y: 0, z: 0, yon: 0 };
  let durgun = true;

  const api = {
    // her karede, ctx.nav.guncelle'den sonra ve girdi.kareSonu'ndan önce
    guncelle(dt, k0) {
      okuT -= dt; okT -= dt; if (durgun) dt = 0; else zaman += dt; // ekran gizliyken (menü, harita…) süreli yazılar bekler
      const e = isler?.etkin; if (e?.asama === 'teslim') { if (kuryeIs !== e) { kuryeIs = e; kuryeSn = 0; } else kuryeSn += dt; } else kuryeIs = null;
      if (oneriT > 0) { oneriT -= dt; if (oneriT <= 0) oneriKapat(); else if (!durgun && ctx.girdi?.tusuAldi?.('KeyY')) yakitaGit(); }
      const oku = okuT <= 0; if (!oku && (durgun || !okDoner || okT > 0)) return;
      if (oku) {
        okuT = OKU_SN;
        const o = dene('örtü', ortuluMu) ?? false; if (o !== ortulu) { ortulu = o; sinif(kok, 'ekran-ortulu', o); }
        durgun = o || gizliMi(); if (durgun) return; // menü, harita, garaj, fotoğraf, konuşma: ekran gizli, iş yapılmaz
        if (zaman >= yerT) { yerT = zaman + 1; yerlestir(); }
      }
      const kc = k0 ?? ctx.kip.konum(), ic = ctx.pasaj?.icerde ? ctx.pasaj.giris : ctx.zindan?.icerde ? ctx.zindan.giris : null; // pasaj ve zindan dünyanın başka yerinde: uzaklık kapıdan
      yerK.x = ic?.x ?? kc.x; yerK.z = ic?.z ?? kc.z; yerK.y = kc.y ?? 0; yerK.yon = kc.yon ?? 0;
      if (oku) { const kip = ctx.kip.aktifAd; kipYaz(kip, yerK); yakitBak(kip); yaz(yerK); okT = OK_SN; }
      else { okT = OK_SN; okDondur(yerK); }
    },
    hedefBilgi: () => bilgi, // { kaynak: 'hikaye'|'is'|'nav'|'bos', ad, sira, yazi, hedef, uzaklik, donus, yon, kalanSure, rotada }
    yakitaGit, // deneme
  };
  ctx.ekranHikaye = true; ctx.surusEkran = api; // hikâye kendi yedek kartını ve yol çizgisini yalnız bunlar yokken kurar
  return api;
}
