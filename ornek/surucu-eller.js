// Sürücünün el planı: direksiyon açısına göre hangi el ne yapıyor (saf hesap, sahne yok; duruşu glb-surucu.js kurar).
//   elPlaniKur() → { guncelle(dt, f) → { sol: El, sag: El }, sifirla() }      f: direksiyon açısı (rad, + sola)
//   El: { aci: simit üzerindeki yeri, kendi yanına göre (rad, + sola; 0: sol el saat 9'da, sağ el 3'te),
//         avuc: 0 kavramış … 1 parmaklar açık, avuç içi simide yaslı,  birak: 0 simitte … 1 el dizde }
// Küçük dönüşte iki el kavramış döner. KAVRA açısı geçilince dönüşün tersindeki el açılır, avucunu simide yaslayıp yukarı iter ve
// simitle birlikte tur atar (sola dönerken sağ el); öbür el simidi bırakıp dize iner. Toplarken simit avucun altından kayar:
// el yerine simitten yavaş döner, öbür el gelip yeniden kavrar.
const IKI_PI = Math.PI * 2;
export const KAVRA = 1.2, YAKALA = 0.4, GERI_GEL = 2.4; // rad: avuca geçiş (~70°), yeniden kavrama, toplarken öbür elin simide dönüşü
const yum = (t) => t * t * (3 - 2 * t), sin = (a, v, b) => Math.min(b, Math.max(a, v));

export function elPlaniKur() {
  const el = () => ({ aci: 0, kay: 0, wA: 0, wB: 0, avuc: 0, birak: 0 });
  const sol = el(), sag = el();
  let P = null, s = 0, on = 0, ilk = true, iceri = false; // P: avucuyla çeviren el; s: onun dönüş yönü (+1 sola)
  const git = (v, h, adim) => (v < h ? Math.min(h, v + adim) : Math.max(h, v - adim));
  return {
    get ceviren() { return P === sol ? 'sol' : P === sag ? 'sag' : null; },
    sifirla() { P = null; ilk = true; for (const e of [sol, sag]) { e.aci = on; e.kay = e.wA = e.wB = 0; } },
    guncelle(dt, f) {
      if (ilk) { on = f; ilk = false; }
      const df = f - on, eski = on; on = f;
      if (P && f * s < YAKALA) P = null;
      if (!P && Math.abs(f) > KAVRA) { s = Math.sign(f); P = s > 0 ? sag : sol; iceri = false; }
      if (P) {
        if (df * s > 1e-6) { P.aci += df; iceri = false; } // çevirirken avuç simide yapışık
        else if (df * s < -1e-6) {
          if (!iceri) { iceri = true; while (P.aci * s > 1.3 * Math.PI) P.aci -= s * IKI_PI; } // toplarken kısa yoldan yerine
          P.aci *= sin(0, f / eski, 1);
        }
        P.kay = P.aci - f;
      }
      const O = P === sol ? sag : P === sag ? sol : null;
      const birakHedef = O && !(iceri && f * s < GERI_GEL) ? 1 : 0;
      for (const e of [sol, sag]) {
        e.wA = git(e.wA, e === P ? 1 : 0, dt / 0.17);
        e.wB = git(e.wB, e === O ? birakHedef : 0, dt / (e === O && birakHedef ? 0.30 : 0.24));
        if (e !== P) {
          if (O) { const h = sin(-0.8, f, 0.8); e.aci += (h - e.aci) * (1 - Math.exp(-10 * dt)); e.kay = e.aci - f; } // simit gevşek elin içinden kayar
          else { e.kay = sin(-Math.PI, e.kay, Math.PI) * Math.exp(-11 * dt); e.aci = f + e.kay; }
        }
        e.avuc = yum(e.wA); e.birak = yum(e.wB);
      }
      return { sol, sag };
    },
  };
}
