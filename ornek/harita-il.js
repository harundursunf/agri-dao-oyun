// Ağrı ili haritası ve ilçeler arası yolculuk. Çizim giris.js'teki şematik haritanın dilinde (sekiz ilçe merkezi gerçek enlem/boylamla), yollar
// ilce.js'teki kapılardan. Büyük haritadaki "Ağrı ili" anahtarı ilHaritasiKur'u açar (harita.js).
//   ilYolu(a, b)            → geçilecek ilçeler [a, …, b] ya da null (saf; araclar/harita-il-dene.mjs bütün çiftleri dener)
//   sonrakiKapi(hedef)      → bulunulan ilçedeki kapı durağı (ilce.js ILCE_KAPI_DURAK) ya da null
//   ilYolKm(yol, ilk?)      → yaklaşık yol (km) ya da null; ilk: bulunulan ilçede kapıya kalan gerçek yol
//   ilHaritasiKur(kap, { ctx, sec }) → { ciz(), kapat() }; sec(kapiDuragi): "Kapıyı göster" (ilçe haritasında o kapı seçilir)
//   ilYolculukBaslat(ctx, hedef) · ilYolculukSurdur(ctx, { bildir }) · ilYolculukBitir() · ilYolculukHedefi()
// Yolculuk: son hedef ilçe sessionStorage'da durur. Araba kapıyı geçince sayfa öbür ilçeyle yeniden açılır; ilYolculukSurdur yol tarifini sıradaki
// kapıya kurar, son ilçeye varınca siler. Menüden ilçe seçilirse yolculuk silinir; oyuncu yol tarifini ✕ ile bitirirse de silinir.
import { ILCE, ILCELER, ILCE_GECIS, ILCE_KAPI_DURAK, ilceAdi } from './ilce.js';
import { ILCELER as KONUM } from './giris.js';
import { ILCE_UCRET, ilceAcikMi } from './ilce-kilit.js'; // kilitli ilçe buradan da açılır; yolu kilitli ilçeden geçen yolculuk başlamaz

// Gerçek yol uzunluğu (km): ilçeye girilen yerden (varis) çıkılan kapıya, "carsi" ilçe merkezi. Oyunun kendi yol ağında ölçüldü:
// node araclar/harita-il-dene.mjs uzunluk <ilçe>. Yol verisi ya da kapı değişince yeniden ölçülür.
export const KM_TABLO = {
  eleskirt: { 'merkez-carsi': 21.1 },
  merkez: { 'hamur-eleskirt': 21.1, 'hamur-taslicay': 29.8, 'hamur-carsi': 7.5, 'eleskirt-taslicay': 35.5, 'eleskirt-carsi': 11.9, 'taslicay-carsi': 23.1 },
  hamur: { 'merkez-tutak': 13.1, 'merkez-carsi': 5.4, 'tutak-carsi': 7.2 },
  tutak: { 'hamur-patnos': 46.0, 'hamur-carsi': 20.2, 'patnos-carsi': 26.6 },
  patnos: { 'tutak-carsi': 11.8 },
  taslicay: { 'merkez-diyadin': 22.8, 'merkez-carsi': 9.0, 'diyadin-carsi': 13.8 },
  diyadin: { 'taslicay-dogubayazit': 20.7, 'taslicay-carsi': 14.3, 'dogubayazit-carsi': 15.5 },
  dogubayazit: { 'diyadin-carsi': 27.9 },
};

export function ilYolu(bas, son) {
  if (!Object.hasOwn(ILCELER, bas) || !Object.hasOwn(ILCELER, son)) return null;
  const once = new Map([[bas, null]]), sira = [bas];
  for (const a of sira) { if (a === son) break; for (const k of ILCELER[a].kapilar) if (Object.hasOwn(ILCELER, k.hedef) && !once.has(k.hedef)) { once.set(k.hedef, a); sira.push(k.hedef); } }
  if (!once.has(son)) return null;
  const yol = []; for (let v = son; v !== null; v = once.get(v)) yol.unshift(v);
  return yol;
}
export function sonrakiKapi(hedef) { const y = ilYolu(ILCE, hedef); return y?.length > 1 ? ILCE_KAPI_DURAK.find((d) => d.ilce === y[1]) ?? null : null; }
export function ilYolKm(yol, ilk = null) {
  if (!yol || yol.length < 2) return yol ? 0 : null;
  let t = 0;
  for (let i = 0; i < yol.length; i++) {
    const a = yol[i - 1] ?? 'carsi', b = yol[i + 1] ?? 'carsi', T = KM_TABLO[yol[i]], v = i === 0 && ilk !== null ? ilk : T?.[`${a}-${b}`] ?? T?.[`${b}-${a}`];
    if (!(v >= 0)) return null; t += v;
  }
  return t;
}

// ---- yolculuk ----
const DEPO = 'agrida_il_yolculuk_v1';
export function ilYolculukHedefi() { try { const h = sessionStorage.getItem(DEPO); return h && Object.hasOwn(ILCELER, h) ? h : null; } catch { return null; } }
export function ilYolculukBitir() { try { sessionStorage.removeItem(DEPO); } catch { /* depolama kapalı */ } }
if (ILCE_GECIS && ILCE_GECIS.tur !== 'yol') ilYolculukBitir(); // ilçe menüden (ya da "Ava çık" ile) seçildi: eski yolculuk sürmez
function tarifKur(ctx, hedef) {
  const d = sonrakiKapi(hedef); if (!d || !ctx.nav) return null;
  ctx.nav.hedefAyarla({ x: d.x, z: d.z, ad: d.ilce === hedef ? `${ilceAdi(hedef)} yolu` : `${ilceAdi(hedef)} · ${ilceAdi(d.ilce)} yolu`, varisYazi: `Yola devam et: sınırı geçince ${ilceAdi(d.ilce)}`, iptalde: ilYolculukBitir });
  return d;
}
export function ilYolculukBaslat(ctx, hedef) {
  if (hedef === ILCE || !sonrakiKapi(hedef) || !ilYolu(ILCE, hedef).every(ilceAcikMi)) return null;
  try { sessionStorage.setItem(DEPO, hedef); } catch { /* depolama kapalı: yalnız bu ilçede yol tarifi */ }
  return tarifKur(ctx, hedef);
}
export function ilYolculukSurdur(ctx, { bildir = () => {} } = {}) {
  const h = ilYolculukHedefi(); if (!h) return null;
  if (h === ILCE) { ilYolculukBitir(); bildir(`Yolculuk bitti: ${ilceAdi(h)}`); return { hedef: h, bitti: true }; }
  const d = tarifKur(ctx, h); if (!d) { ilYolculukBitir(); return null; }
  bildir(`Yolculuk sürüyor: ${ilYolu(ILCE, h).map(ilceAdi).join(' → ')}`); return { hedef: h, bitti: false, kapi: d };
}

// ---- harita ----
const W = 400, H = 226, B0 = 42.42, B1 = 44.5, E0 = 39.08, E1 = 39.98; // giris.js ile aynı çerçeve
const X = (b) => 18 + ((b - B0) / (B1 - B0)) * (W - 36), Y = (e) => H - 22 - ((e - E0) / (E1 - E0)) * (H - 44), F = (v) => v.toFixed(1);
const NOKTA = new Map(KONUM.map((q) => [q.id, { ...q, x: X(q.b), y: Y(q.e) }]));
// yazının yeri: [dx, dy, hiza] (birbirine yakın Merkez, Hamur ve Tutak'ta yana)
const YAZI = { hamur: [11, 5, 'start'], tutak: [-11, 4, 'end'], patnos: [0, 20, 'middle'], dogubayazit: [0, 21, 'middle'], merkez: [0, -13, 'middle'] }, YAZI_VAR = [0, -13, 'middle'];
const ANA = new Set(['eleskirt', 'merkez', 'taslicay', 'diyadin', 'dogubayazit']); // doğu-batı ana yolu
const KENAR = Object.keys(ILCELER).flatMap((a) => ILCELER[a].kapilar.filter((k) => a < k.hedef || !ILCELER[k.hedef]?.kapilar.some((q) => q.hedef === a)).map((k) => [a, k.hedef])).filter(([a, b]) => NOKTA.has(a) && NOKTA.has(b));
const km = (v) => (v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v));

function stil() {
  if (document.getElementById('ilHaritaStil')) return;
  const s = document.createElement('style'); s.id = 'ilHaritaStil';
  s.textContent = `
.ilH{box-sizing:border-box;width:100%;height:100%;min-height:0;display:flex;flex-direction:column;gap:8px;font:500 13px/1.35 var(--yazi);color:var(--fg)}
.ilH .ilUst{flex:none;display:flex;align-items:center;gap:10px;min-height:var(--dokun)}
.ilH .ilYazi{flex:1 1 auto;min-width:0} .ilH .ilYol{font:700 18px/1.2 var(--yaziDar);letter-spacing:.03em} .ilH .ilYol i{font-style:normal;color:var(--alt);margin:0 5px} .ilH .ilNot{color:var(--mut)}
.ilH button{flex:none;min-height:var(--dokun);padding:0 16px;border-radius:var(--kose);border:1px solid var(--cizgi);background:transparent;color:var(--fg);font:700 14px var(--yazi);letter-spacing:.04em;cursor:pointer;touch-action:manipulation}
.ilH button.ana{background:var(--alt);border-color:var(--alt);color:var(--altYazi)}
.ilH svg{flex:1 1 auto;min-height:0;width:100%;max-height:calc(100vh - 130px);cursor:pointer;touch-action:manipulation}
.ilH .kenar{fill:none;stroke:var(--mut);stroke-opacity:.55;stroke-width:1.6;stroke-linecap:round} .ilH .kenar.ana{stroke-width:2.8;stroke-opacity:.8}
.ilH .gecilen{fill:none;stroke-linecap:round;stroke-linejoin:round} .ilH .gecilen.alt{stroke:var(--rotaKenar);stroke-width:7} .ilH .gecilen.ust{stroke:var(--rota);stroke-width:4.2}
.ilH .dag{fill:var(--fg);fill-opacity:.14;stroke:var(--fg);stroke-opacity:.45;stroke-width:1;stroke-linejoin:round} .ilH .dagKar{fill:var(--fg);fill-opacity:.85}
.ilH text{font:600 9.5px var(--yazi);letter-spacing:.04em;fill:var(--fg);pointer-events:none} .ilH text.kucuk{font-size:7.5px;fill:var(--mut)}
.ilH .nokta{fill:var(--fg);stroke:var(--bg2);stroke-width:1.5} .ilH .halka{fill:none;stroke:none;stroke-width:1.8}
.ilH .burada .nokta{fill:var(--alt)} .ilH .burada text{fill:var(--alt)} .ilH .burada text:not(.kucuk){font-weight:700;font-size:11px}
.ilH .kilitli .nokta{fill:var(--bg2);stroke:var(--mut)} .ilH .kilitli text{fill:var(--mut)} .ilH .asma{fill:none;stroke:var(--mut);stroke-width:1.3} .ilH .asma rect{fill:var(--mut);stroke:none}
.ilH button:disabled{opacity:.5;cursor:default}
.ilH .ara .nokta{fill:var(--rota)} .ilH .secili .nokta{fill:var(--hedef)} .ilH .secili .halka{stroke:var(--hedef)} .ilH .secili text{font-weight:700;font-size:11px}
.ilH g.ilce:focus{outline:none} .ilH g.ilce:focus-visible .halka{stroke:var(--fg)}`;
  document.head.appendChild(s);
}
const DAG = (() => { const x = X(44.30), y = Y(39.70); return `<polygon class="dag" points="${F(x - 20)},${F(y + 12)} ${F(x - 3)},${F(y - 15)} ${F(x + 5)},${F(y - 4)} ${F(x + 11)},${F(y - 9)} ${F(x + 22)},${F(y + 12)}"/><polygon class="dagKar" points="${F(x - 8.5)},${F(y - 6)} ${F(x - 3)},${F(y - 15)} ${F(x + 1.5)},${F(y - 9)} ${F(x - 2)},${F(y - 6.5)} ${F(x - 5)},${F(y - 8)}"/><text class="kucuk" x="${F(x)}" y="${F(y - 20)}" text-anchor="middle">Ağrı Dağı</text>`; })();
export function ilHaritaSvg(secili = null) {
  const yol = secili && secili !== ILCE ? ilYolu(ILCE, secili) : null, nk = (id) => `${F(NOKTA.get(id).x)},${F(NOKTA.get(id).y)}`;
  const kenarlar = KENAR.map(([a, b]) => `<polyline class="kenar${ANA.has(a) && ANA.has(b) ? ' ana' : ''}" points="${nk(a)} ${nk(b)}"/>`).join('');
  const P = yol?.filter((i) => NOKTA.has(i)).map(nk).join(' '), gecilen = P ? `<polyline class="gecilen alt" points="${P}"/><polyline class="gecilen ust" points="${P}"/>` : '';
  const ilceler = [...NOKTA.values()].map((q) => {
    const [dx, dy, hiza] = YAZI[q.id] ?? YAZI_VAR, burada = q.id === ILCE, sec = q.id === secili && !burada, ara = !burada && !sec && yol?.includes(q.id), kilitli = !ilceAcikMi(q.id);
    return `<g class="ilce${burada ? ' burada' : ''}${sec ? ' secili' : ''}${kilitli ? ' kilitli' : ara ? ' ara' : ''}" data-ilce="${q.id}" tabindex="0" role="button" aria-label="${q.ad}${burada ? ', buradasın' : kilitli ? ', kilitli' : ''}"><circle class="halka" cx="${F(q.x)}" cy="${F(q.y)}" r="10"/><circle class="nokta" cx="${F(q.x)}" cy="${F(q.y)}" r="${kilitli ? 8 : burada || sec ? 6.5 : 5}"/>${kilitli ? `<g class="asma" transform="translate(${F(q.x - 3.5)} ${F(q.y - 4.6)}) scale(.7)"><path d="M2.2 5V3.6a2.8 2.8 0 0 1 5.6 0V5"/><rect x="0.6" y="4.8" width="8.8" height="6.4" rx="1.2"/></g>` : ''}`
      + `<text x="${F(q.x + dx)}" y="${F(q.y + dy)}" text-anchor="${hiza}">${q.ad}</text>${burada ? `<text class="kucuk" x="${F(q.x + (hiza === 'middle' ? 0 : dx))}" y="${F(q.y + (hiza !== 'middle' ? 15 : dy > 0 ? dy + 9 : 16))}" text-anchor="${hiza}">Buradasın</text>` : ''}</g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Ağrı ilçeleri">${kenarlar}${DAG}${gecilen}${ilceler}</svg>`;
}

export function ilHaritasiKur(kap, { ctx, sec = null } = {}) {
  stil();
  const kok = document.createElement('div'); kok.className = 'ilH'; kap.appendChild(kok);
  let secili = null, acik = false, ilkKm = null, ilkKapi = '';
  const yolculuk = () => ilYolculukHedefi();
  function kapiyaKm(d) { // bulunduğun yerden kapıya gerçek yol (köy yolları ağa girince)
    if (!d || !ctx?.yolAgi) return null;
    if (ilkKapi === d.id) return ilkKm;
    if (!ctx.yolAgi.ilceVar) { ctx.yolAgi.ilceYukle?.().then(() => { if (acik && ctx.yolAgi.ilceVar) ciz(); }); return null; }
    const k = ctx.kip.konum(), n = ctx.yolAgi.rota(k.x, k.z, d.x, d.z)?.noktalar; ilkKapi = d.id; ilkKm = null;
    if (n) { let t = 0; for (let i = 1; i < n.length; i++) t += Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); ilkKm = t / 1000; }
    return ilkKm;
  }
  function ciz() {
    if (!acik) { acik = true; ilkKapi = ''; secili = yolculuk() ?? secili; } // açılışta: süren yolculuk seçili gelir, kapıya kalan yol yeniden ölçülür
    const yol = secili && secili !== ILCE ? ilYolu(ILCE, secili) : null, d = yol ? sonrakiKapi(secili) : null, surer = !!yol && yolculuk() === secili && !!ctx?.nav?.aktif?.();
    const v = d ? kapiyaKm(d) : null, top = v !== null ? ilYolKm(yol, v) : null; // uzunluk yalnız ölçülebiliyorsa yazılır
    const baslik = yol ? yol.map(ilceAdi).join('<i>→</i>') : ilceAdi(ILCE), kilitli = yol?.find((i) => !ilceAcikMi(i)) ?? null; // yoldaki ilk kilitli ilçe
    const eksik = kilitli ? Math.max(0, ILCE_UCRET - (ctx?.ekonomi?.para() ?? 0)) : 0, TL = (n) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;
    const not = kilitli ? `${kilitli === secili ? 'Bu ilçe' : `Yol üstündeki ${ilceAdi(kilitli)}`} kilitli${eksik ? ` · ${TL(eksik)} daha biriktir` : ''}` : !secili ? 'Gitmek istediğin ilçeye dokun' : !yol ? (secili === ILCE ? 'Buradasın' : 'Bu ilçeye yol yok')
      : `${top !== null ? `Yaklaşık ${km(top)} km` : ''}${top !== null && yol.length > 2 ? ' · ' : ''}${yol.length > 2 ? `önce ${ilceAdi(d.ilce)}` : ''}`;
    kok.innerHTML = `<div class="ilUst"><div class="ilYazi"><div class="ilYol">${baslik}</div><div class="ilNot">${not}</div></div>`
      + (d && sec ? '<button type="button" data-il="kapi">Kapıyı göster</button>' : '') + (kilitli ? `<button type="button" class="ana" data-il="ac" data-ilce="${kilitli}"${eksik ? ' disabled' : ''}>${ilceAdi(kilitli)} · Aç · ${TL(ILCE_UCRET)}</button>` : d ? `<button type="button" class="ana" data-il="${surer ? 'bitir' : 'git'}">${surer ? 'Yolculuğu bitir' : 'Yola çık'}</button>` : '') + `</div>${ilHaritaSvg(secili)}`;
  }
  // dokunulan yere en yakın ilçe (Merkez ile Hamur yan yana: küçük daireye denk getirmek gerekmesin)
  function ilceBul(e) {
    const s = kok.querySelector('svg'), M = s?.getScreenCTM?.(); if (!M) return null;
    const x = (e.clientX - M.e) / M.a, y = (e.clientY - M.f) / M.d; let en = null, enD = 34;
    for (const q of NOKTA.values()) { const u = Math.hypot(q.x - x, q.y - y); if (u < enD) { enD = u; en = q.id; } }
    return en;
  }
  kok.addEventListener('click', (e) => {
    const dugme = e.target.closest('button'), b = dugme?.dataset.il;
    if (b === 'git') { if (ilYolculukBaslat(ctx, secili)) { if (ctx.harita?.kapat) ctx.harita.kapat(); else ciz(); } }
    else if (b === 'ac') { ctx.ekonomi?.ilceAl(dugme.dataset.ilce, ilceAdi(dugme.dataset.ilce)); ciz(); }
    else if (b === 'bitir') { ilYolculukBitir(); ctx.nav?.iptal(true); ciz(); }
    else if (b === 'kapi') sec(sonrakiKapi(secili));
    else if (e.target.closest('svg')) { const i = ilceBul(e); if (i) { secili = i; ciz(); } }
  });
  kok.addEventListener('keydown', (e) => { const g = e.target.closest?.('g.ilce'); if (g && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); secili = g.dataset.ilce; ciz(); } });
  return { ciz, kapat() { acik = false; kok.innerHTML = ''; } };
}
