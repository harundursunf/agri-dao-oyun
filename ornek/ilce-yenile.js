// Videolara ve uydu ölçümlerine göre yenilenen ilçelerin (Eleşkirt, Tutak, Patnos) yol, sokak, çatı ve ağaç verisi.
//   yeniOnce(sehir, VERI): mahalle verisinden hemen sonra, elle çizilen yapılardan önce:
//     - yolun uydudan ölçülmüş rengi (yol-ton.json) ve bölünmüş ana yolların tek yön / şerit çizgisi düzeni
//     - uydudan ağaç sanılmış gölge ve otların ayıklanması (agac-ele.bin)
//     - uydudan soluk okunmuş eğik sac çatıların canlı bordo/kırmızı tonlarına çekilmesi (bazitCatiVeri)
//   yeniSonra(sehir, kutu): yapılar yolları yerine oturttuktan sonra:
//     - kaldırımsız ara sokakların kırık asfalt ve çakıllı-tozlu etek (y.duz, y.etek, YOL_TUR.tozlu) olarak işaretlenmesi
import { YOL_TUR } from './yol-malzeme.js';
import { yolAnahtar, kollariBul, bazitCatiVeri } from './bazit-yol.js';
import { agacEle } from './bazit-agac.js';
import { golgeAc, tonAc, tonOrt } from './sokak-veri.js';

const KATLI = 3, R = 130, YOGUN = 0.17; // çok katlı merkez çekirdeği: R metre çevrede ≥3 katlı binaların taban oranı

export async function yeniOnce(sehir, VERI) {
  const al = async (ad, tur) => { try { const r = await fetch(VERI + ad); return r.ok ? await r[tur]() : null; } catch { return null; } };
  const [ton, agac] = await Promise.all([al('yol-ton.json', 'json'), al('agac-ele.bin', 'arrayBuffer')]);
  let nTon = 0, nTek = 0;
  for (const y of sehir.yollar ?? []) {
    const t = y.p?.length >= 4 && !y.k ? ton?.yollar?.[yolAnahtar(y.p)] : null;
    if (!t || !/[a-z]/.test(t)) continue;
    let son = /[a-z]/.exec(t)[0], s = '';
    for (const c of t) { if (c !== '.') son = c; s += son; }
    y.ton = s; nTon++;
  }
  const { kol, gobek } = kollariBul(sehir.yollar ?? []), sehirler = /Yolu$|yolu$/;
  for (const y of sehir.yollar ?? []) {
    if (!y.p) continue;
    if (gobek.has(y)) { Object.assign(y, { tek: 1, yt: YOL_TUR.cadde }); nTek++; }
    else if (kol.has(y) || (y.ty && y.s === 'ana' && !y.cadde && !y.dolgu && y.g >= 7)) {
      y.tek = 1; y.yt ??= sehirler.test(y.ad ?? '') ? YOL_TUR.bolunmus : YOL_TUR.cevre; nTek++;
    }
  }
  return {
    ton: nTon,
    tek: nTek,
    cati: bazitCatiVeri(sehir),
    agac: agac ? agacEle(sehir, new Uint8Array(agac)) : 0,
  };
}

function yogunlukKur(binalar) {
  const K = new Map(), H = R;
  for (const b of binalar ?? []) {
    const p = b.p; if (!(p?.length >= 6) || (b.ek?.kat ?? b.kat ?? 0) < KATLI) continue;
    let x = 0, z = 0, a = 0; const n = p.length;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) { x += p[i]; z += p[i + 1]; a += p[j] * p[i + 1] - p[i] * p[j + 1]; }
    x /= n / 2; z /= n / 2;
    const k = Math.floor(x / H) + ',' + Math.floor(z / H), l = K.get(k);
    if (l) l.push(x, z, Math.abs(a / 2)); else K.set(k, [x, z, Math.abs(a / 2)]);
  }
  return (x, z) => {
    let t = 0; const u = Math.floor(x / H), v = Math.floor(z / H);
    for (let a = u - 1; a <= u + 1; a++) for (let b = v - 1; b <= v + 1; b++) {
      const l = K.get(a + ',' + b);
      if (l) for (let i = 0; i < l.length; i += 3) if ((l[i] - x) ** 2 + (l[i + 1] - z) ** 2 < R * R) t += l[i + 2];
    }
    return t / (Math.PI * R * R);
  };
}

export function yeniSonra(sehir, kutu) {
  if (!Array.isArray(sehir?.yollar) || sehir.sokakVeri) return sehir?.sokakVeri ?? null;
  const S = { duz: 0, etek: 0, kutu: 0, merkez: 0 }, yogun = yogunlukKur(sehir.binalar);
  const [x0, z0, x1, z1] = kutu ? [kutu[0] - 300, kutu[1] - 300, kutu[2] + 300, kutu[3] + 300] : [0, 0, 0, 0];
  for (const y of sehir.yollar) {
    const p = y.p, ham = y.ton; if (ham && !y.k) y.ton = golgeAc(ham);
    if (!p || p.length < 4 || y.k || y.cadde || y.ortaRefuj || y.kampus || y.beyaz || y.dolgu || y.s === 'yaya' || y.s === 'tas' || ((y.ty || y.tek) && y.s === 'ana')) continue;
    if (y.yt >= YOL_TUR.parke) { y.etek = 1; S.etek++; continue; } // zemini kayıttan bilinen sokak (tutak-sokak.js): kırık asfalta çevrilmez
    let L = 0, cek = 0, ku = 0;
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 20)); L += l;
      for (let k = 0; k < n; k++) {
        const x = p[i - 2] + (dx * (k + 0.5)) / n, z = p[i - 1] + (dz * (k + 0.5)) / n;
        if (x > x0 && x < x1 && z > z0 && z < z1) { ku += l / n; if (yogun(x, z) >= YOGUN) cek += l / n; }
      }
    }
    if (y.s === 'toprak') { y.etek = 1; S.etek++; continue; }
    if (y.s === 'ana') { if (ku < L * 0.98) { y.etek = 1; S.etek++; } continue; }
    const t = ham ? tonOrt(ham) : 16, pay = L ? cek / L : 0;
    if (y.s === 'ara' && t >= 16.5) y.yt = YOL_TUR.cadde;
    if (ku && !(y.s === 'ara' ? t >= 18.5 && pay < 0.1 : t >= 13.5 && (pay < 0.5 || y.s === 'servis' || y.g < 4))) {
      S.merkez += ku; if (ku < L * 0.98) { y.etek = 1; S.etek++; }
      if (y.ton) y.ton = tonAc(y.ton, 9, 0.35);
      continue;
    }
    if (!ku && y.s === 'ara' && t < 16.5) { y.etek = 1; S.etek++; continue; }
    if (y.ton) y.ton = tonAc(y.ton, Math.max(12, Math.min(17, Math.round(t) - 2)), 0.1);
    y.duz = y.etek = 1; y.yt = YOL_TUR.tozlu; S.duz++; S.etek++; S.kutu += ku;
  }
  S.kutu = Math.round(S.kutu); S.merkez = Math.round(S.merkez);
  return (sehir.sokakVeri = S);
}
