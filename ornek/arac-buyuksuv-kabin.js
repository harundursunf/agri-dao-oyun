// Büyük lüks arazi aracının kabini: abanoz torpido, koyu bordo delikli deri koltuklar, koyu dişbudak süs, yüzer iki ekran, iki bölmeli
// cam tavan.
// Ön taraf arac-kokpit.js, arka sıra ve kapılar arac-ic-kur.js ile kurulur; tavan ve direk kaplaması gövdenin kendi sacından türer
// (arac-buyuksuv.js, sera): camların kenarı içeriden de dışarıdan da aynı çizgidedir.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı.
import { MALZ } from './arac-ic.js';
import { M, K, Yigin, egri, yumusak } from './arac-ortak.js';
import { icMekanKur, icYiginHazirla, arkaBolumKur } from './arac-ic-kur.js';
import { yaz } from './arac-yuzey.js';
import { kabukX, kabukZ, ustY } from './arac-buyuksuv-yuzey.js';
import { orgu } from './arac-buyuksuv-parca.js';

export const GOZ = [0.39, 1.415, -0.12];
export const KAPLAMA = 0.022; // tavan ve direk kaplamasının sactan içeri payı

const TABAN = 0.46, Z_ON_KAPI = -0.250, Z_SIRT = -1.350, Z_ARKA = -2.36, BAGAJ = 0.74;
// Yan camların alt kenarı: kapı döşemesi buraya kadar çıkar
const BEL = egri([[-2.40, 1.262], [-1.84, 1.2565], [-1.35, 1.2490], [-0.76, 1.2390], [-0.293, 1.2325], [-0.166, 1.2270], [0.28, 1.2090], [0.744, 1.1985], [1.05, 1.190]]);
// Kapı ve yan duvarın iç yüzü: camın dibinden aşağı neredeyse dik iner (kapı 10-13 cm kalın)
const duvarX = (z, y) => { const zz = Math.max(Z_ARKA, z), b = BEL(zz); return y >= b ? kabukX(zz, Math.min(y, 1.66)) - KAPLAMA : Math.min(kabukX(zz, b) - KAPLAMA + 0.010 * Math.min(1, (b - y) / 0.2), kabukX(zz, Math.max(0.30, y)) - 0.045); };

const BORDO = '#360f13', BORDO_ORTA = '#2b0c10', ABANOZ = '#1d1e21', TAVAN = '#232427', HALI = '#141517', DIKIS = '#6e5552';
const SUS = ['#4b4540', [0.42, 0], MALZ.AHSAP], DELIKLI = [M.DERI, MALZ.DELIKLI_DERI];

// ayar: { sec, mobil, az, grup, ayr, ayrM, lamba, uSabit, yanAynalar }; ev: { sera, cerceve: [Sac], duvar: [üçgenler] }
export function buyuksuvKabin(ayar, ev) {
  const { az } = ayar, ic = icYiginHazirla(new Yigin());
  // ---- tavan, direkler, cam kenarları ----
  ic.ayar(TAVAN, M.KUMAS); yaz(ic, ev.sera, { ters: true, ofset: -KAPLAMA });
  ic.ayar('#17181a', M.KUMAS); for (const d of ev.duvar) yaz(ic, d);
  ic.ayar('#08090a', M.DOKULU); for (const c of ev.cerceve) yaz(ic, c, { ters: true });
  // ---- bagajın yanları, bagaj kapağının içi ----
  const n = az ? 3 : 10, m = az ? 3 : 7;
  ic.ayar('#1a1b1d', M.DOKULU);
  yaz(ic, orgu(n + 1, m, (i, j) => { const z = Z_SIRT + (Z_ARKA - Z_SIRT) * i / n, y = BAGAJ - 0.02 + (BEL(z) + 0.012 - BAGAJ) * j / (m - 1); return [Math.min(kabukX(z, y) - 0.05, duvarX(z, BEL(z)) + 0.002), y, z]; }, { bak: [-1, 0, 0] }));
  yaz(ic, orgu(n + 1, m, (i, j) => { const x = 0.80 * i / n, y = BAGAJ - 0.02 + (1.285 - BAGAJ) * j / (m - 1); return [x, y, kabukZ(false, x, y) + 0.040]; }, { bak: [0, 0, 1] }));

  return icMekanKur({
    ...ayar, ic, ad: 'buyuksuv',
    cfg: {
      goz: GOZ, yTaban: TABAN, zCamAlt: 0.960, camTabanY: (x) => ustY(Math.abs(x), 0.972) - 0.030 * yumusak(0.20, 0.55, Math.abs(x)),
      duvarX, yBel: (z) => BEL(z) + 0.002, zKapiArka: Z_ON_KAPI, zZeminArka: Z_SIRT + 0.02,
      yTavan: 1.682, zOnCamUst: 0.250, onCamY: (z) => ustY(0, z) - 0.020,
      direksiyonR: 0.188, direksiyonIleri: 0.60, direksiyonAsagi: 0.375, kolonEgim: 0.38, maxKmh: 300, maxRpm: 7000,
      torpidoAsagi: 0.205, torpidoDerin: 0.222, koltukYuksek: 0.06, sirtBoy: 0.63, konsolYuk: 0.34, kolcakYuk: 0.44, surucuAlcalt: 0.05,
      ekran: { siperlikYok: true, gW: 0.318, gH: 0.318 * 0.375, oW: 0.300, oH: 0.300 * 0.5625, oX: 0.004, oY: -0.024, oZ: -0.060, oDon: 0.22 },
      tema: {
        vurgu: '#9aa0a6', ortam: '#e9f1ff', dikis: DIKIS, koltukYan: BORDO, koltukOrta: BORDO_ORTA, koltukOrtaMalz: DELIKLI, tavan: TAVAN, tavanAlt: '#3a3b3e',
        torpido: ABANOZ, torpidoOrta: '#2c0d11', torpidoAlt: '#1a1b1d', torpidoDeri: true, kumas: BORDO, kapiPanelMalz: M.DERI, kolcak: BORDO, sus: SUS, konsolUst: SUS,
        duzTaban: false, surusKipi: 'KONFOR', ekranVurgu: '#c9d6e6', hali: HALI, paspas: '#0f1011',
      },
    },
    arka: () => arkaBolumKur(ic, {
      kesit: (z) => ({ xb: duvarX(z, BEL(z)), yb: BEL(z) }), zB: Z_ON_KAPI, z1: Z_SIRT, yT: TABAN,
      hv: { on: -0.905, arka: -1.97, y: 0.885, x: 0.585 }, camArka: -2.28, zSira: -0.900, oturak: 0.095, hw: 0.575, hwSirt: 0.600, sirtBoy: 0.60, bagajY: BAGAJ,
    }, { ana: ABANOZ, panel: BORDO, panelMalz: [M.DERI], sus: SUS, ortam: '#e9f1ff', alt: '#1a1b1d', kolcak: BORDO, deri: true, koltuk: BORDO, orta: BORDO_ORTA, ortaMalz: DELIKLI, dikis: DIKIS, hali: HALI }, az),
  });
}
