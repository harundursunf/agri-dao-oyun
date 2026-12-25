// Harita yazılarının yerleşimi (saf: tarayıcı, tuval ve three.js istemez; araclar/harita-yazi-dene.mjs node'da dener).
//   simgeYerlestir(simgeler, engeller, W, H)            → her simgeye son boyu: tam, küçük nokta ya da gizli (0). Önemli olan yerini korur;
//                                                          haritaya yaklaşınca aralar açılır, gizlenen kendiliğinden ortaya çıkar.
//   yaziYerlestir(adaylar, engeller, W, H, secenek)     → yazılabilenler. Önem sırasıyla; her yazı sağ, sol, alt, üst ve çaprazları dener,
//                                                          hiçbirine sığmayan yazılmaz. İki yazı asla üst üste binmez.
// Kutular [x0, y0, x1, y1] (ekran pikseli). Engelin beşinci öğesi doğruysa "yumuşak"tır (simge): zorunlu yazı en son çare onun üstüne yazılabilir;
// yazı kutuları ve düğmeler serttir. Küçük onem = daha önemli.

const HUCRE = 56;
// kutuların ızgarası: çakışma denetimi bütün listeyi gezmesin
export class YaziAlani {
  constructor(W, H) { this.W = W; this.H = H; this.nx = Math.max(1, Math.ceil(W / HUCRE)); this.nz = Math.max(1, Math.ceil(H / HUCRE)); this.goz = new Array(this.nx * this.nz); }
  _gez(k, pay, f) {
    const a0 = Math.max(0, Math.floor((k[0] - pay) / HUCRE)), a1 = Math.min(this.nx - 1, Math.floor((k[2] + pay) / HUCRE)), b0 = Math.max(0, Math.floor((k[1] - pay) / HUCRE)), b1 = Math.min(this.nz - 1, Math.floor((k[3] + pay) / HUCRE));
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) if (f(b * this.nx + a)) return true;
    return false;
  }
  ekle(k, yumusak = false) { if (k[2] < 0 || k[3] < 0 || k[0] > this.W || k[1] > this.H) return; const e = [k[0], k[1], k[2], k[3], yumusak || !!k[4], k]; this._gez(e, 0, (i) => { (this.goz[i] ??= []).push(e); return false; }); }
  // pay: yazı ve düğmelerle aradaki en az boşluk (simgeyle en çok yakin); sertMi: yalnız sert engellere bak; haric: yazının kendi simgesi (dizinin kendisi)
  bos(k, pay = 0, sertMi = false, haric = null, yakin = 1) {
    return !this._gez(k, Math.max(pay, yakin), (i) => { const L = this.goz[i]; if (L) for (let q = 0; q < L.length; q++) { const e = L[q]; if ((sertMi && e[4]) || (haric && e[5] === haric)) continue; const b = e[4] ? yakin : pay; if (k[2] + b > e[0] && k[0] - b < e[2] && k[3] + b > e[1] && k[1] - b < e[3]) return true; } return false; });
  }
}

// simge: { x, y, boy, kucuk (sığmayınca nokta boyu; 0: gizle), onem, kutu?: (boy) => [x0, y0, x1, y1] }  → s.son (0: gizli) ve s.yer (kutusu) yazılır
export function simgeYerlestir(simgeler, engeller = [], W = 1e4, H = 1e4) {
  const PAY = 60, alan = new YaziAlani(W + PAY * 2, H + PAY * 2), kay = (k) => [k[0] + PAY, k[1] + PAY, k[2] + PAY, k[3] + PAY];
  for (const e of engeller) alan.ekle(kay(e));
  const L = simgeler.map((s, i) => [s, i]).sort((a, b) => a[0].onem - b[0].onem || a[1] - b[1]);
  for (const [s] of L) {
    s.son = 0; s.yer = null;
    for (const boy of [s.boy, s.kucuk, s.nokta].filter((b, i, L) => b && (!i || b < L[0]))) { // sığmazsa küçük, o da sığmazsa yalnız renkli nokta
      const r = boy / 2 + 1, k = s.kutu ? s.kutu(boy) : [s.x - r, s.y - r, s.x + r, s.y + r];
      if (!s.zorunlu && !alan.bos(kay(k), boy < 12 ? 0 : 1)) continue;
      s.son = boy; s.yer = k; alan.ekle(kay(k)); break;
    }
  }
  return simgeler;
}

const YONLER = ['sag', 'sol', 'alt', 'ust', 'sagalt', 'solalt', 'sagust', 'solust'];
function yerKutusu(yon, g, w, h, a) { // g: yazının ait olduğu simgenin kutusu, a: aradaki boşluk
  const ox = (g[0] + g[2]) / 2, oy = (g[1] + g[3]) / 2, c = a * 0.35;
  switch (yon) {
    case 'sag': return [g[2] + a, oy - h / 2, g[2] + a + w, oy + h / 2];
    case 'sol': return [g[0] - a - w, oy - h / 2, g[0] - a, oy + h / 2];
    case 'alt': return [ox - w / 2, g[3] + c, ox + w / 2, g[3] + c + h];
    case 'ust': return [ox - w / 2, g[1] - c - h, ox + w / 2, g[1] - c];
    case 'sagalt': return [g[2] + c, g[3] - h * 0.3, g[2] + c + w, g[3] + h * 0.7];
    case 'solalt': return [g[0] - c - w, g[3] - h * 0.3, g[0] - c, g[3] + h * 0.7];
    case 'sagust': return [g[2] + c, g[1] - h * 0.7, g[2] + c + w, g[1] + h * 0.3];
    case 'solust': return [g[0] - c - w, g[1] - h * 0.7, g[0] - c, g[1] + h * 0.3];
    default: return [ox - w / 2, oy - h / 2, ox + w / 2, oy + h / 2]; // 'orta': bölge adı (simgesi yok)
  }
}
// aday: { x, y, w, h, onem, kutu? (simgesinin kutusu; engellerde de varsa aynı dizi olmalı), yonler?, zorunlu?, sinif? } ya da yol boyunca yazı: { parcalar: [kutu, …], grup, ara, x, y }
// secenek: { pay: yazılar arası en az boşluk, bosluk: simge–yazı arası, uzakDur: başka simgeye bu kadar yaklaşmayan yön önce denenir (yazı komşunun adı sanılmasın), enCok: zorunlu olmayan en çok yazı, sinir: { sınıf: en çok } }
export function yaziYerlestir(adaylar, engeller = [], W, H, { pay = 3, bosluk = 4, uzakDur = 9, enCok = Infinity, sinir = null } = {}) {
  const alan = new YaziAlani(W, H), cikan = [], gruplar = new Map(), sayac = {};
  for (const e of engeller) alan.ekle(e);
  const icinde = (k) => k[0] >= 2 && k[1] >= 2 && k[2] <= W - 2 && k[3] <= H - 2;
  const L = adaylar.map((a, i) => [a, i]).sort((p, q) => (q[0].zorunlu ? 1 : 0) - (p[0].zorunlu ? 1 : 0) || p[0].onem - q[0].onem || p[1] - q[1]);
  let sayi = 0;
  for (const [a] of L) {
    if (!a.zorunlu) { if (sayi >= enCok) break; if (sinir && a.sinif && (sayac[a.sinif] ?? 0) >= (sinir[a.sinif] ?? Infinity)) continue; }
    if (a.parcalar) { // eğik yazı: küçük kutular dizisi
      const G = a.grup != null ? gruplar.get(a.grup) : null; if (G?.some(([x, y]) => Math.hypot(x - a.x, y - a.y) < (a.ara ?? 200))) continue;
      if (!a.parcalar.every((k) => icinde(k) && alan.bos(k, 1))) continue;
      for (const k of a.parcalar) alan.ekle(k);
      if (a.grup != null) { if (G) G.push([a.x, a.y]); else gruplar.set(a.grup, [[a.x, a.y]]); }
      cikan.push({ aday: a, yon: 'yol', kutu: null }); sayi++; if (a.sinif) sayac[a.sinif] = (sayac[a.sinif] ?? 0) + 1; continue;
    }
    const g = a.kutu ?? [a.x, a.y, a.x, a.y], yonler = a.yonler ?? YONLER;
    let bulunan = null;
    // zorunlu (görev, hedef, seçilen): önce herkes gibi, sonra biraz uzağa, en son simgelerin üstüne; başka yazının ve düğmenin üstüne asla
    ara: for (const [uzak, sert, p, yakin] of a.zorunlu ? [[1, false, pay, uzakDur], [1, false, pay, 1], [3.5, false, pay, 1], [1, true, 1, 1], [3.5, true, 1, 1], [8, true, 1, 1]] : [[1, false, pay, uzakDur], [1, false, pay, 1]]) for (const yon of yonler) {
      const k = yerKutusu(yon, g, a.w, a.h, bosluk * uzak); if (!icinde(k) || !alan.bos(k, p, sert, a.kutu, yakin)) continue;
      bulunan = { aday: a, yon, kutu: k }; break ara;
    }
    if (!bulunan) continue;
    alan.ekle(bulunan.kutu); cikan.push(bulunan);
    if (!a.zorunlu) { sayi++; if (a.sinif) sayac[a.sinif] = (sayac[a.sinif] ?? 0) + 1; }
  }
  return cikan;
}
// yol boyunca (eğik) yazının kutuları: ortası (x, y), açısı aci, eni w, boyu h
export function egikParcalar(x, y, aci, w, h) {
  const n = Math.max(1, Math.ceil(w / h)), c = Math.cos(aci), s = Math.sin(aci), d = w / n, yx = (Math.abs(c) * d + Math.abs(s) * h) / 2, yy = (Math.abs(s) * d + Math.abs(c) * h) / 2, L = [];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) * d - w / 2, px = x + c * t, py = y + s * t; L.push([px - yx, py - yy, px + yx, py + yy]); }
  return L;
}
