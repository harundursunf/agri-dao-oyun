// Ağrı'nın sekiz ilçesi ve şematik rota haritası (ilçe merkezleri gerçek enlem/boylamla, aralarında ana yollar, Ağrı Dağı; sınır çizilmez).
// giris.js (ilçe değiştirme) ve bas-soru.js ("Oyun nereden başlasın?") çizer. ilce.js'i İÇE AKTARMAZ: ilce.js açık ilçeyi yüklenirken bir kez
// okur, soru ondan önce gelir.
import { ilceAcikMi } from './ilce-kilit.js';

// e, b: enlem, boylam · not: yalnız emin olunan bir özellik · koy: köy sayısı (veri/<ilçe>/koyler.json; araclar/ilce-kilit-dene.mjs karşılaştırır)
export const ILCELER = [
  { id: 'eleskirt', ad: 'Eleşkirt', e: 39.80, b: 42.67, not: 'İlin batı kapısı', koy: 57 },
  { id: 'merkez', ad: 'Ağrı Merkez', e: 39.72, b: 43.05, not: 'İl merkezi · Murat Nehri', koy: 106 },
  { id: 'hamur', ad: 'Hamur', e: 39.61, b: 42.99, not: 'Merkezin güneyinde, yol üstünde', koy: 46 },
  { id: 'tutak', ad: 'Tutak', e: 39.54, b: 42.78, not: 'Murat Nehri kıyısı', koy: 80 },
  { id: 'patnos', ad: 'Patnos', e: 39.23, b: 42.87, not: 'Süphan Dağı\'nın eteği', koy: 92 },
  { id: 'taslicay', ad: 'Taşlıçay', e: 39.63, b: 43.38, not: 'Balık Gölü · Murat Nehri', koy: 37 },
  { id: 'diyadin', ad: 'Diyadin', e: 39.54, b: 43.67, not: 'Kaplıcalar · Murat Kanyonu · Meya Mağaraları', koy: 62 },
  { id: 'dogubayazit', ad: 'Doğubayazıt', e: 39.55, b: 44.08, not: 'İshak Paşa Sarayı · Ağrı Dağı', koy: 84 },
];
export const ilceBul = (id) => ILCELER.find((q) => q.id === id);
export const tl = (n) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;

const YOLLAR = [ // şematik ana yollar (ilçe merkezlerini bağlar)
  { ana: true, n: ['eleskirt', 'merkez', 'taslicay', 'diyadin', 'dogubayazit', [39.40, 44.39]] }, // doğu-batı ana yol, sınır kapısına
  { n: ['merkez', 'hamur', 'tutak', 'patnos'] },
];
const AGRI_DAGI = { e: 39.70, b: 44.30 };
const W = 400, H = 226, B0 = 42.42, B1 = 44.5, E0 = 39.08, E1 = 39.98;
const X = (b) => 18 + ((b - B0) / (B1 - B0)) * (W - 36), Y = (e) => H - 22 - ((e - E0) / (E1 - E0)) * (H - 44);

// Asma kilit simgesi: düğmede ve kartta (24'lük kutu)
export const KILIT_SIMGE = '<svg class="kilitSimge" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4.5" y="10" width="15" height="11" rx="2.2" fill="currentColor"/></svg>';

// secili: vurgulanan ilçe ya da null. Kilitli ilçe soluk, noktası yerine asma kilit; hepsi: soru ekranı (her ilçe seçilebilir, kilit çizilmez)
export function haritaSvg(secili, { hepsi = false } = {}) {
  const nokta = (n) => (typeof n === 'string' ? [X(ilceBul(n).b), Y(ilceBul(n).e)] : [X(n[1]), Y(n[0])]);
  const yollar = YOLLAR.map((y) => `<polyline class="yol${y.ana ? ' ana' : ''}" points="${y.n.map((n) => nokta(n).map((v) => v.toFixed(1)).join(',')).join(' ')}"/>`).join('');
  const dx = X(AGRI_DAGI.b), dy = Y(AGRI_DAGI.e);
  const dag = `<polygon class="dag" points="${dx - 20},${dy + 12} ${dx - 3},${dy - 15} ${dx + 5},${dy - 4} ${dx + 11},${dy - 9} ${dx + 22},${dy + 12}"/>`
    + `<polygon class="dagKar" points="${dx - 8.5},${dy - 6} ${dx - 3},${dy - 15} ${dx + 1.5},${dy - 9} ${dx - 2},${dy - 6.5} ${dx - 5},${dy - 8}"/>`
    + `<text class="kucuk" x="${dx}" y="${dy - 20}" text-anchor="middle">Ağrı Dağı · 5.137 m</text>`; // yazı dağın üstünde (altı ilçe adına çarpıyordu)
  const ilceler = ILCELER.map((q) => {
    const x = X(q.b), y = Y(q.e), ustte = q.id === 'hamur' || q.id === 'tutak' ? false : q.e > 39.5, dagda = q.id === 'dogubayazit', acik = hepsi || ilceAcikMi(q.id); // dagda: adı sola yaslanır, dağ simgesine çarpmasın
    return `<g class="ilce${acik ? ' acik' : ' kilitli'}${q.id === secili ? ' secili' : ''}" data-ilce="${q.id}">`
      + `<circle class="dokun" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17"/><circle class="halka" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/>`
      + (acik ? `<circle class="nokta" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5"/>`
        : `<g class="asma" transform="translate(${(x - 5).toFixed(1)} ${(y - 6).toFixed(1)})"><path d="M2.2 5V3.6a2.8 2.8 0 0 1 5.6 0V5"/><rect x="0.6" y="4.8" width="8.8" height="6.4" rx="1.2"/></g>`)
      + `<text x="${(x + (dagda ? 13 : 0)).toFixed(1)}" y="${(y + (ustte ? -11 : 18)).toFixed(1)}" text-anchor="${dagda ? 'end' : 'middle'}">${q.ad}</text></g>`;
  }).join('');
  const sx = X(44.39), sy = Y(39.40);
  return `<svg id="ilceHarita" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ağrı ilçeleri">${yollar}${dag}`
    + `<text class="kucuk" x="${(sx - 4).toFixed(1)}" y="${(sy + 12).toFixed(1)}" text-anchor="end">Sınır kapısı</text>${ilceler}</svg>`;
}

// Haritada dokunulan yere en yakın ilçe: merkezler sık, parmak tam denk gelmez. Uzağa dokunulduysa null
export function enYakinIlce(svg, e) {
  const m = svg.getScreenCTM?.(); if (!m || !e.clientX) return e.target.closest?.('.ilce')?.dataset.ilce ?? null;
  const x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d;
  let en = null, enD = 42;
  for (const q of ILCELER) { const d = Math.hypot(X(q.b) - x, Y(q.e) - y); if (d < enD) { enD = d; en = q.id; } }
  return en;
}
