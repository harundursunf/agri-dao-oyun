// Tuval (canvas) çizimleri için tema renkleri: index.html'deki CSS değişkenlerini okur. Renk koda yazılmaz; tema değişince
// temaRenkSifirla() çağrılır, sonraki okuma yeni değeri alır. Node'da (deneme betikleri) yedek değer döner.
const kasa = new Map();
let stil = null;
export function temaRenk(ad, yedek = '#fff') { // ad: '--rota' gibi
  let v = kasa.get(ad); if (v !== undefined) return v;
  if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return yedek;
  stil ??= getComputedStyle(document.documentElement);
  v = stil.getPropertyValue(ad).trim() || yedek; kasa.set(ad, v); return v;
}
export const temaYazi = (boy, agirlik = 600, dar = false) => `${agirlik} ${boy}px ${temaRenk(dar ? '--yaziDar' : '--yazi', 'sans-serif').replace(/var\([^)]*\)/g, 'sans-serif')}`;
export function temaRenkSifirla() { kasa.clear(); stil = null; }
