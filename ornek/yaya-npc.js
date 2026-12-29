// Şehrin yayaları: oyuncunun çevresinde yaşayan kalabalık. Kaldırımda, yürüme çarşısında ve mahalle sokağının kenarında yürür,
// yol bitince yakındaki kaldırıma geçer, ikişer ikişer konuşur, bekler, telefonuna bakar; araba ve oyuncu yaklaşınca kenara çekilir.
// Uzakta kalan yaya oyuncunun çevresinde yeniden doğar: aynı kişi sayısı bütün mahallelere yeter. Çizim: yaya-kalabalik.js (3 çizim).
// Başka işler (yumruk, sohbet, iş) yayayı devralabilir: ekle(mod), al(w, mod, zorla), birak(w), dogur(mod, x, z, yon, kisi), klip(w, ad).
//   mod: { ad, guncelle(dt, oyuncu, araba, arabaEtkin), sur(w, dt) → yürüme hızı m/sn, birak(w, gizlendi), itildi(w) (araba değdi), engelVar + engel(w, cb) (yürüyenin yanından dolaşacağı eşya: cb(x, z)) }. Devralınan yayanın x, z, yon alanını mod yazar; y burada yüzeye oturur.
//   Tenha yerde toplam kişi artmaz, dağılım değişir: uzakta yürüyen birkaç kişi yolunu oyuncunun sokağına çevirir (yaklastir). davet(x, z, enCok, uygun, h, i): en yakındaki yürüyeni o noktaya (h, i verilirse o durağa) yollar.
// Deneme (tarayıcısız): node araclar/yaya-dene.mjs
import { DOGU } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { yayaKalabalikKur } from './yaya-kalabalik.js';
import { canliKaynagiEkle } from './canli-engel.js'; // araba ve oyuncu içlerinden geçmesin

const ADIM = 4, HUCRE = 32, SERITLER = [-2.3, 0, 2.3];
const YAKIN = 34, TENHA = 6, TENHA_KISI = 5; // m · bu yakınlıkta kendiliğinden beklenen kişi TENHA'dan azsa yer tenhadır, yürüyen TENHA_KISI kişiye tamamlanır
// metre başına kişi (yolun bir yanında): çarşı kalabalık, cadde orta, mahalle seyrek
const YOGUN = { yaya: 0.085, cadde: 0.055, merkez: 0.03, cevre: 0.014, mahalle: 0.006, toprak: 0.003 };
// giysi renkleri (sakin kumaş tonları); null: kendi rengi
const UST = [null, null, null, '#1b1d22', '#23293a', '#2c2f33', '#3b332c', '#4a4038', '#2b3329', '#3f4550', '#57524a', '#3a2426', '#6a6156', '#1f2d3d'];
const ALT = [null, null, '#16181c', '#1d2330', '#26282b', '#2f2a26', '#2b3442', '#3a3631'];
const MANTO = ['#17181c', '#1c2130', '#2b2623', '#33302e', '#2c2230', '#25302c', '#4a423a', '#16181c'], ORTU = [null, '#c9c0b1', '#8f8a84', '#6d4b50', '#2c3547', '#a89a86', '#3a3a40', '#7b6f78', '#d5d1ca'];
const KISI = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 6, 6, 7, 7]; // başörtülü kadın daha sık

export function yayaNpcKur(sahne, sehir, zemin, bolgeler, adet = 64, { mobil = false, dizin = null, geceAl = () => 0, araclar = () => [], derle = null, veri = null, rasgele = Math.random } = {}) {
  const grup = new THREE.Group(); grup.name = 'yaya_npcler'; sahne?.add(grup);
  const R = mobil ? 72 : 135, kk = bolgeler?.carsi?.kutu, r = rasgele, sec = (l) => l[Math.floor(r() * l.length)];
  const kutuda = (x, z, pay) => !!kk && x > kk[0] - pay && x < kk[2] + pay && z > kk[1] - pay && z < kk[3] + pay, yuzey = (x, z) => (zemin.ustYuzey ? zemin.ustYuzey(x, z) : zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const doluTam = (x, z) => !!dizin?.icinde?.(x, z) || !!zemin.engelMi?.(x, z) || !!zemin.yayaYok?.(x, z);
  const dolu = (x, z) => { zemin.inceAtla = true; const d = doluTam(x, z); zemin.inceAtla = false; return d; }; // ağaç, direk ve park etmiş araba hattı kesmez: yürürken yanından dolaşılır (ince-engel.js)

  // ---- yürünen hatlar: yolun iki yanında 4 m aralıklı duraklar ----
  const hatlar = [], izgara = new Map(), anah = (x, z) => Math.floor(x / HUCRE) * 65536 + Math.floor(z / HUCRE);
  for (const y of sehir.yollar ?? []) {
    if (!y.p || y.p.length < 4 || y.k || y.s === 'servis' || y.s === 'tas') continue;
    const Q = []; let kal = 0; for (let i = 2; i < y.p.length; i += 2) { const dx = y.p[i] - y.p[i - 2], dz = y.p[i + 1] - y.p[i - 1], L = Math.hypot(dx, dz); if (L < 0.05) continue; for (; kal < L; kal += ADIM) Q.push([y.p[i - 2] + (dx * kal) / L, y.p[i - 1] + (dz * kal) / L]); kal -= L; }
    if (Q.length < 4) continue; const n = Q.length, yaya = y.s === 'yaya', en = y.g || 6, kenar = en / 2 - 2.6;
    const seritler = yaya ? [...(kenar > 3 ? SERITLER : [0]), kenar + 1.6, -kenar - 1.6] : (DOGU ? y.ty : y.cadde) ? [1] : [1, -1];
    for (const s of seritler) {
      const h = { x: new Float32Array(n), z: new Float32Array(n), nx: new Float32Array(n), nz: new Float32Array(n), w: new Float32Array(n), ok: new Int8Array(n), kaldirim: new Uint8Array(n), yaya, yan: Math.sign(s) || 1, en };
      for (let i = 0; i < n; i++) {
        const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, x = Q[i][0], z = Q[i][1];
        const dar = y.kal?.some((k) => k.yan === h.yan && k.en > 1 && i * ADIM > k.s0 && i * ADIM < k.s1), kal = yaya || !!(DOGU ? y.ty : y.cadde) || !!dar || (y.s !== 'toprak' && !y.duz && kutuda(x, z, 300)), d = yaya ? s : s * (kal ? en / 2 + 0.95 : en / 2 - 0.45); h.kaldirim[i] = kal ? 1 : 0; h.nx[i] = nx * h.yan; h.nz[i] = nz * h.yan; h.x[i] = x + nx * d; h.z[i] = z + nz * d;
        h.w[i] = ADIM * (yaya ? YOGUN.yaya : (DOGU ? y.ty : y.cadde) ? YOGUN.cadde : kutuda(x, z, 0) && kal ? YOGUN.merkez : kal || (y.duz && kutuda(x, z, 300)) ? YOGUN.cevre : y.s === 'toprak' ? YOGUN.toprak : YOGUN.mahalle);
        const k = anah(h.x[i], h.z[i]); let l = izgara.get(k); if (!l) izgara.set(k, l = []); l.push(h, i);
      }
      hatlar.push(h);
    }
  }
  // durak kullanılır mı (bir kez bakılır): bina, duvar içinde değil; şehrin dışındaki boş yolda yaya yok (12 m yakında bina aranır)
  const ustte = (h, i) => { if (h.x[i] === undefined || !h.kaldirim[i]) return false; const t = zemin.yolUstunde?.(h.x[i], h.z[i]); return !!t && t !== 'servis'; }; // servis: otopark, tesis içi
  const gecerli = (h, i) => {
    if (h.ok[i]) return h.ok[i] === 1; const x = h.x[i], z = h.z[i], nx = h.nx[i], nz = h.nz[i]; let iyi = !dolu(x, z) && !dolu(x + nx * 0.4, z + nz * 0.4) && !dolu(x - nx * 0.4, z - nz * 0.4);
    if (iyi && !h.yaya && !h.kaldirim[i] && dizin) { iyi = false; for (const d of [3, 6, 9, 12, -9, -13, -17]) if (dizin.icinde(x + nx * d, z + nz * d)) { iyi = true; break; } if (!iyi) { h.ok[i] = 2; return false; } }
    if (iyi && h.kaldirim[i] && !h.yaya && ustte(h, i)) { let n = 1; for (const s of [-1, 1]) for (let j = i + s; n < 7 && ustte(h, j); j += s) n++; if (n > 6) iyi = false; } // çift yolda kaldırım hattı öbür yolun üstüne düşer; kısa olanı karşıya geçiştir
    h.ok[i] = iyi ? 1 : -1; return iyi;
  };
  const gecilir = (h, i) => gecerli(h, i) || h.ok[i] === 2; // evsiz yol: orada yaya doğmaz, gezinmez; bir yere çağrılan geçer
  const cevre = (x, z, m, is) => { const g = Math.ceil(m / HUCRE), a = Math.floor(x / HUCRE), b = Math.floor(z / HUCRE); for (let i = a - g; i <= a + g; i++) for (let j = b - g; j <= b + g; j++) { const l = izgara.get(i * 65536 + j); if (l) for (let k = 0; k < l.length; k += 2) is(l[k], l[k + 1], Math.hypot(l[k].x[l[k + 1]] - x, l[k].z[l[k + 1]] - z)); } };
  const acik = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 0.6); for (let i = 1; i < n; i++) if (dolu(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false; return true; };

  // ---- kişiler ----
  const renk = (l) => { const q = sec(l); return q && new THREE.Color(q); }, yayalar = [];
  for (let i = 0; i < adet; i++) { const kisi = i < 8 ? [0, 6, 3, 1, 7, 4, 6, 5][i] : KISI[Math.floor(r() * KISI.length)]; yayalar.push({ kisi, boya: kisi === 6 ? [renk(MANTO), null, renk(ORTU)] : [renk(UST), renk(ALT), null], tempo: 0.94 + r() * 0.24, gez: r() < 0.22, gizli: true, x: 0, y: 0, z: 0, yon: 0, k0: 0, k1: 0, ka: 0, gor: 0, f: r() * 40, kac: 0, kx: 0, kz: 0, klip: null }); if (kisi === 6) yayalar[i].boya[1] = yayalar[i].boya[0]; }
  const kalabalik = veri ? null : yayaKalabalikKur(yayalar, { mobil, derle }); let V = veri; if (kalabalik) { grup.add(kalabalik.grup); kalabalik.veri.then((v) => { V = v; }).catch((e) => console.warn('yayalar yüklenemedi', e)); }
  const klipGec = (w, ad) => { if (w.klip === ad) return; w.eski = w.klip ? w.k0 : -1; w.gecis = w.klip ? 0 : 1; w.klip = ad; w.bitti = false; const c = V.yer[w.kisi][ad]; w.f = c.tek ? 0 : r() * c.n; };

  const yerles = (w, h, i, tur) => { // tur: yuru | bekle | telefon | konus | dinle
    Object.assign(w, { h, i, tur, gizli: false, gor: 0, kac: 0, kx: 0, kz: 0, es: null, klip: null, sure: 0, dur: false, bek: 0, kacT: 0, sahip: null, yH: undefined, cag: null, gezgin: false }); w.x = h.x[i]; w.z = h.z[i]; w.y = yuzey(w.x, w.z); w.yonIs = r() < 0.5 ? -1 : 1; klipGec(w, tur === 'yuru' ? (w.gez ? 'gez' : 'yuru') : tur);
    if (tur === 'yuru') { const j = i + w.yonIs; if (h.x[j] === undefined) w.yonIs *= -1; const q = i + w.yonIs; w.yon = Math.atan2(h.x[q] - w.x, h.z[q] - w.z); }
  };
  const kenara = (h, i) => (h.yaya ? 0.6 : h.kaldirim[i] ? 0.42 : 1.1); // duran yaya cepheye yakın
  const dikil = (w, h, i, tur, es) => {
    const d = kenara(h, i), nx = h.nx[i], nz = h.nz[i], x = h.x[i] + nx * d, z = h.z[i] + nz * d; if (doluTam(x, z) || doluTam(x + nx * 0.25, z + nz * 0.25) || (h.kaldirim[i] && !h.yaya && zemin.yolUstunde?.(x, z))) return false; const tx = -nz * 0.46, tz = nx * 0.46;
    if (es) { const E = [x + tx, z + tz, x - tx, z - tz]; if (doluTam(E[0], E[1]) || doluTam(E[2], E[3])) return false; yerles(w, h, i, 'konus'); yerles(es, h, i, 'dinle'); w.x = E[0]; w.z = E[1]; es.x = E[2]; es.z = E[3]; w.yon = Math.atan2(es.x - w.x, es.z - w.z) + (r() - 0.5) * 0.3; es.yon = Math.atan2(w.x - es.x, w.z - es.z) + (r() - 0.5) * 0.3; w.es = es; es.es = w; w.sira = 5 + r() * 6; w.y = yuzey(w.x, w.z); es.y = yuzey(es.x, es.z); return true; }
    yerles(w, h, i, tur); w.x = x; w.z = z; w.y = yuzey(x, z); w.yon = Math.atan2(-nx, -nz) + (r() - 0.5) * 1.6; return true;
  };

  // ---- başka işlerin yayası: işteki hata oyunu durdurmaz, o iş kapanır, yayaları yürümeye döner ----
  const modlar = new Set();
  const cagir = (m, ad, ...k) => { try { return m[ad]?.(...k); } catch (h) { console.error(`yaya işi durdu: ${m.ad}`, h); modlar.delete(m); m.guncelle = m.sur = m.birak = null; for (const w of yayalar) if (w.sahip === m) birak(w); } };
  const esAyir = (w) => { const e = w.es; if (!e) return; w.es = e.es = null; e.tur = 'bekle'; klipGec(e, 'bekle'); };
  function al(w, mod, zorla = false) {
    if (!V || w.gizli) return false; if (w.sahip === mod) return true; if (w.sahip && !zorla) return false;
    const s = w.sahip; w.sahip = null; if (s) cagir(s, 'birak', w, false); esAyir(w); w.x += w.kx; w.z += w.kz; Object.assign(w, { kx: 0, kz: 0, kac: 0, kacH: 0, kacT: 0, dur: false, bek: 0, tur: 'ozel', sahip: mod, cag: null }); return true;
  }
  function birak(w) { // en yakın, önü açık kaldırıma döner; yoksa olduğu yerde bekler
    if (!w.sahip && w.tur !== 'ozel') return; w.sahip = null; w.bitti = false; if (w.gizli) return;
    const L = []; cevre(w.x, w.z, 34, (h, i, d) => { if (d < 34) L.push([d, h, i]); }); L.sort((a, b) => a[0] - b[0]);
    for (let t = 0, n = 0; t < L.length && n < 12; t++) { const [, h, i] = L[t]; if (!gecerli(h, i)) continue; n++; if (!acik(w.x, w.z, h.x[i], h.z[i])) continue; w.h = h; w.i = i; w.tur = 'yuru'; w.yonIs = h.x[i + 1] === undefined || (i > 0 && r() < 0.5) ? -1 : 1; klipGec(w, w.gez ? 'gez' : 'yuru'); return; }
    w.tur = 'bekle'; klipGec(w, 'bekle');
  }
  function dogur(mod, x, z, yon = 0, kisi) { // boştaki yaya; hepsi görünürse uzakta yürüyen biri
    if (!V || doluTam(x, z)) return null; let w = null, uz = R * 0.7; const uygun = (q) => kisi === undefined || q.kisi === kisi || (Array.isArray(kisi) && kisi.includes(q.kisi));
    for (const q of yayalar) { if (!q.gizli) { if (Math.hypot(q.x + q.kx - x, q.z + q.kz - z) < 0.6) return null; continue; } if (!w && uygun(q)) w = q; }
    if (!w) for (const q of yayalar) { const d = Math.hypot(q.x - ox, q.z - oz); if (!q.sahip && q.tur === 'yuru' && uygun(q) && d > uz) { uz = d; w = q; } } if (!w) return null;
    const L = [w.h ?? hatlar[0], w.i ?? 0]; if (!L[0]) return null; Object.assign(w, { h: L[0], i: L[1], tur: 'ozel', cag: null, gezgin: false, gizli: false, gor: 0, kac: 0, kacH: 0, kx: 0, kz: 0, es: null, klip: null, dur: false, bek: 0, kacT: 0, x, z, yon, y: yuzey(x, z), yH: undefined, sahip: mod }); klipGec(w, 'bekle'); return w;
  }

  let sinir = adet, sayac = 9, hedef = 0, ilk = true, ox = 1e9, oz = 1e9, aday = [], tenha = false, seyrek = 0, vakit = 0, sayT = 0;
  // ---- durak ağı: bir yayayı bir noktaya yollamak için. Bir durağın komşuları bir kez ölçülür (şehir değişmez), kareye yayılır ----
  const yolaIner = (h, i, g, k) => { // kaldırımdaki yaya araç yolunu geçmez; yalnız sokak ağzında, kenarından yürünen sokağa sapar (o ucun son 3 m'si)
    if (!zemin.yolUstunde || h.yaya || g.yaya || (!h.kaldirim[i] && !g.kaldirim[k])) return false; const x = h.x[i], z = h.z[i], dx = g.x[k] - x, dz = g.z[k] - z, L = Math.hypot(dx, dz), b = g.kaldirim[k] ? L : L - 3; for (let s = h.kaldirim[i] ? 0 : 3; s <= b; s += 0.8) if (zemin.yolUstunde(x + (dx * s) / L, z + (dz * s) / L)) return true; return false; };
  function komsuOlc(h, i) {
    const x = h.x[i], z = h.z[i], L = [], E = new Map(); for (const j of [i - 1, i + 1]) if (h.x[j] !== undefined && gecilir(h, j)) { const B = h.bag?.[j]; let v = false; if (B) { for (let q = 0; q < B.length; q += 3) if (B[q] === h && B[q + 1] === i) v = true; } else v = acik(x, z, h.x[j], h.z[j]); if (v) L.push(h, j, ADIM); } // komşusu ölçülmüşse aradaki yol bellidir
    cevre(x, z, 13, (g, k, d) => { if (g !== h && d > 0.5 && d < 13 && !(E.get(g)?.[1] <= d) && gecilir(g, k)) E.set(g, [k, d]); }); for (const [g, [k, d]] of E) if (acik(x, z, g.x[k], g.z[k]) && !yolaIner(h, i, g, k)) L.push(g, k, d); (h.bag ??= [])[i] = L;
  }
  const sirada = []; let damga = 0, bas = 0; // ölçülmeyi bekleyen duraklar (bag 0: sırada) · aramanın sıra numarası
  const siraya = (h, i) => { if (h.bag?.[i] !== undefined) return; (h.bag ??= [])[i] = 0; sirada.push(h, i); };
  function durakOlc() { // iki (telefonda üç) karede bir durak; ölçülen durağın komşuları da sıraya girer, yayaların olduğu halkanın ötesi düşer
    while (bas < sirada.length) { const h = sirada[bas++], i = sirada[bas++]; if (Math.hypot(h.x[i] - ox, h.z[i] - oz) > R + 25) { h.bag[i] = undefined; continue; } komsuOlc(h, i); const B = h.bag[i]; for (let q = 0; q < B.length; q += 3) siraya(B[q], B[q + 1]); return; } sirada.length = bas = 0;
  }
  // (x, z)'den duraklar boyunca yayılır; uygun(w) diyen yürüyen ya da tek başına bekleyen yayalar yol uzunluğuna göre: [[w, uzunluk], …]. Yolları izle(w) verir. H, I: verilirse yayılma o duraktan
  function ara(x, z, enCok, kac, uygun, H = null, I = 0) {
    const kim = new Map(), K = [], S = [], ek = (h, i, u, ust) => { if (u > enCok) return; h.dam ??= new Int32Array(h.x.length); h.ust ??= []; h.boy ??= new Float64Array(h.x.length); if (h.dam[i] === damga && h.boy[i] <= u) return; h.dam[i] = damga; h.boy[i] = u; h.ust[i] = ust; (K[Math.floor(u)] ??= []).push(h, i, u); }; damga++;
    for (const w of yayalar) if (!w.gizli && !w.sahip && !w.es && (w.tur === 'yuru' || w.tur === 'bekle' || w.tur === 'telefon') && uygun(w)) { const l = kim.get(w.h); if (l) l.push(w); else kim.set(w.h, [w]); } if (!kim.size) return S;
    const kok = []; if (H) ek(H, I, 0, null); else cevre(x, z, 10, (h, i, d) => { if (d < 10 && gecerli(h, i)) kok.push([d, h, i]); }); kok.sort((p, q) => p[0] - q[0]); for (let t = 0, n = 0; t < kok.length && n < 2; t++) if (acik(x, z, kok[t][1].x[kok[t][2]], kok[t][1].z[kok[t][2]])) { ek(kok[t][1], kok[t][2], kok[t][0], null); n++; }
    for (let u = 0, n = 0; u < K.length && n < 700; u++) for (let l = K[u], t = 0; l && t < l.length; t += 3) { const h = l[t], i = l[t + 1]; if (l[t + 2] > h.boy[i]) continue; n++; const e = kim.get(h); if (e) for (const w of e) if (w.i === i && !S.some((q) => q[0] === w)) { S.push([w, l[t + 2]]); if (S.length >= kac) return S; }
      const B = h.bag?.[i]; if (!B) { siraya(h, i); continue; } for (let q = 0; q < B.length; q += 3) ek(B[q], B[q + 1], l[t + 2] + B[q + 2], [h, i]); }
    return S;
  }
  const izle = (w) => { const Y = []; for (let n = w.h.ust[w.i]; n; n = n[0].ust[n[1]]) Y.push(n); return Y; };
  const yolla = (w, boy) => { if (w.tur !== 'yuru') { w.tur = 'yuru'; klipGec(w, 'yuru'); } w.cag = { yol: izle(w), k: 0, son: vakit + boy / 0.8 + 12 }; };
  function yonel(w) { // çağrılan yaya sıradaki durağa; yol bitince geldiği yönde yürümeyi sürdürür
    w.gezgin = true; const c = w.cag, n = vakit < c.son ? c.yol[c.k++] : null; if (!n) { w.cag = null; w.cagT = vakit + 40; return false; } const s = c.yol[c.k], [h, i] = n; w.yonIs = s && s[0] === h ? Math.sign(s[1] - i) || 1 : w.h === h ? Math.sign(i - w.i) || w.yonIs : h.x[i + 1] === undefined || !gecerli(h, i + 1) ? -1 : 1; w.h = h; w.i = i; return true;
  }
  function davet(x, z, enCok, uygun = () => true, H, I) { const L = ara(x, z, enCok, 1, (w) => !(w.cagT > vakit + 34) && uygun(w), H, I); if (!L.length) return null; yolla(...L[0]); return L[0]; } // en yakındaki yürüyen o noktaya gelir: [yaya, yol (m)] ya da null
  const uzakta = (w, x, z) => { const d = Math.hypot(w.x - x, w.z - z); return d >= YAKIN && (d > 60 || w.tur !== 'yuru' || (x - w.x) * Math.sin(w.yon) + (z - w.z) * Math.cos(w.yon) > 0); }; // yakında, sırtı dönük olan geri çevrilmez: görünür
  function yaklastir(x, z) { // tenha yer: yakında yürüyen az ise uzaktakilerden birkaçı yolunu bu yana çevirir
    let eksik = Math.round(TENHA_KISI * (1 - 0.6 * Math.min(1, geceAl()))); for (const w of yayalar) if (!w.gizli && (w.cag || (w.tur !== 'bekle' && w.tur !== 'telefon' && w.sahip?.ad !== 'is' && Math.hypot(w.x - x, w.z - z) < YAKIN))) eksik--;
    if (eksik > 0) for (const [w, u] of ara(x, z, 170, eksik, (w) => !w.cag && !(w.cagT > vakit) && uzakta(w, x, z))) yolla(w, u);
  }
  const sakla = (w) => { w.gizli = true; if (w.sahip) { const s = w.sahip; w.sahip = null; cagir(s, 'birak', w, true); } if (w.es) { w.es.es = null; w.es.gizli = true; w.es = null; } };
  // çevreyi tazele: uzaklaşanı kaldır, eksik kadarını halkada doğur (ilk girişte ve ışınlanınca her yerde)
  function tazele(x, z) {
    const atla = Math.hypot(x - ox, z - oz); if (atla > 60) ilk = true;
    if (atla > 8 || ilk) { ox = x; oz = z; aday = []; let T = 0, Y = 0; cevre(x, z, R, (h, i, d) => { if (d < R) { T += h.w[i]; if (d < YAKIN) Y += h.w[i]; aday.push(h, i, d); } }); hedef = T; seyrek = Y; tenha = Y < TENHA; }
    let say = 0; for (const w of yayalar) if (!w.gizli) { if (Math.hypot(w.x - x, w.z - z) > R + 14) sakla(w); else say++; }
    const istenen = Math.min(sinir, Math.round(hedef * (1 - 0.78 * Math.min(1, geceAl())))); let eksik = istenen - say; if (!ilk) eksik = Math.min(eksik, 6); const ic = ilk ? 7 : R * 0.7, gor = ilk ? 1 : 0; ilk = false;
    if (say > istenen + 2) for (const w of yayalar) { if (say <= istenen) break; if (!w.gizli && !w.sahip && Math.hypot(w.x - x, w.z - z) > R * 0.7) { sakla(w); say--; } }
    if (tenha && (sayT = (sayT + 1) % 4) === 0) yaklastir(x, z); if (eksik <= 0) return; let top = 0; const L = []; for (let k = 0; k < aday.length; k += 3) { const h = aday[k], i = aday[k + 1], d = Math.hypot(h.x[i] - x, h.z[i] - z); if (d < ic || d > R) continue; top += h.w[i] * (gor && tenha && d < 45 ? Math.min(4, Math.max(1, (1.5 * TENHA_KISI) / seyrek)) : 1); L.push(h, i, top); }
    const bul = () => { const q = r() * top; let a = 0, b = L.length / 3 - 1; while (a < b) { const m = (a + b) >> 1; if (L[m * 3 + 2] < q) a = m + 1; else b = m; } return a * 3; };
    const bos = yayalar.filter((w) => w.gizli), dogan = [...bos]; for (let t = 0; t < eksik * 5 && eksik > 0 && L.length && bos.length; t++) {
      const k = bul(), h = L[k], i = L[k + 1]; if (!gecerli(h, i) || yayalar.some((w) => !w.gizli && Math.hypot(w.x - h.x[i], w.z - h.z[i]) < 2.2)) continue; const w = bos[bos.length - 1], q = r(), duran = h.kaldirim[i] ? 0.34 : 0.22;
      if (q < duran * 0.55 && bos.length > 1) { if (dikil(w, h, i, 'konus', bos[bos.length - 2])) { bos.length -= 2; eksik -= 2; } } else if (q < duran) { if (dikil(w, h, i, r() < 0.5 ? 'telefon' : 'bekle')) { bos.pop(); eksik--; } } else { yerles(w, h, i, 'yuru'); bos.pop(); eksik--; }
    }
    if (gor) for (const w of dogan) w.gor = 1; // ilk girişte ve ışınlanınca beklemeden dolu
  }
  // sıradaki durak: aynı hat; bitince ya da kapanınca yakındaki başka hat; o da yoksa geri dön
  function ilerle(w) {
    if (w.cag && yonel(w)) return; const h = w.h, j = w.i + w.yonIs, yol = w.gezgin ? gecilir : gecerli; if (j >= 0 && j < h.x.length && yol(h, j) && acik(h.x[w.i], h.z[w.i], h.x[j], h.z[j])) { w.i = j; return; }
    const L = []; cevre(w.x, w.z, 13, (g, i, d) => { if (g !== h && d > 1.2 && d < 13 && gecerli(g, i)) L.push([g, i]); });
    for (let t = 0; t < 4 && L.length; t++) { const [g, i] = sec(L); if (!acik(w.x, w.z, g.x[i], g.z[i])) continue; w.h = g; w.i = i; const uz = (k) => (g.x[k] === undefined || !gecerli(g, k) ? -1 : Math.hypot(g.x[k] - w.x, g.z[k] - w.z)); w.yonIs = uz(i + 1) >= uz(i - 1) ? 1 : -1; return; }
    w.yonIs *= -1; const q = w.i + w.yonIs; if (h.x[q] !== undefined && yol(h, q)) w.i = q; else sakla(w);
  }

  // çarpışma: arabanın önünden yana kaçar (duran, konuşan da yürümeye başlar); duvara dayalıysa kaçamaz, araba durur
  const kaydir = (w) => (dx, dz) => {
    const nx = w.x + w.kx + dx, nz = w.z + w.kz + dz; if (dolu(nx, nz)) return false; if (w.sahip) { const s = w.sahip; if (s.itildi) cagir(s, 'itildi', w); if (w.sahip) { w.x += dx; w.z += dz; return true; } }
    if (w.tur !== 'yuru') { const e = w.es; if (e) { e.es = null; e.tur = 'bekle'; klipGec(e, 'bekle'); w.es = null; } w.tur = 'yuru'; }
    w.x += dx; w.z += dz; w.kacT = 0.45; w.kacYon = Math.atan2(dx, dz); return true;
  };
  canliKaynagiEkle((x, z, R, cb) => { if (V && grup.visible) for (const w of yayalar) if (!w.gizli && w.gor > 0.25 && Math.abs(w.x - x) < R && Math.abs(w.z - z) < R) cb(w.x + w.kx, w.z + w.kz, 0.28, (w._kaydir ??= kaydir(w))); });

  let kare = 0;
  function guncelle(dt, oyuncu, araba, arabaEtkin) {
    if (!V) return; dt = Math.min(dt, 0.1); kare++; vakit += dt; if (sirada.length && kare % (mobil ? 3 : 2) === 0) durakOlc(); const goz = kalabalik?.kamera() ?? oyuncu; if ((sayac += dt) > 0.25 || Math.hypot(goz.x - ox, goz.z - oz) > 60) { sayac = 0; tazele(goz.x, goz.z); } // merkez kamera: foto kipinde de çevre dolu
    for (const m of modlar) cagir(m, 'guncelle', dt, oyuncu, araba, arabaEtkin);
    const hizli = araba ? Math.abs(araba.hiz ?? 0) : 0, arac = kare % 6 === 0 ? araclar() : null;
    for (let n = 0; n < yayalar.length; n++) {
      const w = yayalar[n]; if (w.gizli) continue; w.gor = Math.min(1, w.gor + dt * 1.4); const T = V.yer[w.kisi]; let v = 0;
      if (w.sahip) { v = cagir(w.sahip, 'sur', w, dt) || 0; if (w.gizli) continue; }
      else if (w.kacT > 0) { // arabadan kaçıyor: yeri canli-engel.js kaydırır, burada yalnız döner ve hızlı adım atar
        w.kacT -= dt; const f = Math.atan2(Math.sin(w.kacYon - w.yon), Math.cos(w.kacYon - w.yon)); w.yon += Math.max(-9 * dt, Math.min(9 * dt, f)); klipGec(w, 'yuru'); v = T[w.klip].hiz * 1.9;
      } else if (w.tur === 'yuru') {
        const h = w.h; let dx = h.x[w.i] - w.x, dz = h.z[w.i] - w.z; if (dx * dx + dz * dz < 0.8) { ilerle(w); if (w.gizli) continue; dx = w.h.x[w.i] - w.x; dz = w.h.z[w.i] - w.z; }
        const fark = Math.atan2(Math.sin(Math.atan2(dx, dz) - w.yon), Math.cos(Math.atan2(dx, dz) - w.yon)); w.yon += Math.max(-3.4 * dt, Math.min(3.4 * dt, fark)); const sx = Math.sin(w.yon), cz = Math.cos(w.yon);
        // önündekine (yaya, oyuncu, araba) çarpmadan yana kay
        if ((kare + n) % 3 === 0) {
          let kac = 0, enY = 0; const bak = (x, z, yari, ileri, geri = 0.4) => { const ax = x - w.x - w.kx, az = z - w.z - w.kz, on = ax * sx + az * cz, yan = ax * cz - az * sx; if (on > -geri && on < ileri && Math.abs(yan) < yari) { const it = yan > 0.04 ? yan - yari : yan < -0.04 ? yan + yari : -yari; if (Math.abs(it) > Math.abs(kac)) { kac = it; enY = yari; } } return Math.hypot(ax, az); };
          for (const q of yayalar) if (q !== w && !q.gizli && Math.abs(q.x - w.x) < 2.4 && Math.abs(q.z - w.z) < 2.4) bak(q.x + q.kx, q.z + q.kz, 0.62, 1.9);
          for (const m of modlar) if (m.engelVar) m.engel(w, (x, z) => bak(x, z, 0.5, 1.7));
          zemin.inceYakin?.(w.x + w.kx, w.z + w.kz, 1.9, (e) => (e.boy ? bak(e.x, e.z, e.en + 0.3, e.boy + 1.3, e.boy + 0.3) : bak(e.x, e.z, 0.5, 1.7)));
          w.dur = false; if (arabaEtkin && araba) { const d = bak(araba.x, araba.z, 1.75, 5.5); if (d < 6 && hizli > 1.2) w.dur = true; } else if (bak(oyuncu.x, oyuncu.z, 0.8, 2.2) < 0.75 && (oyuncu.x - w.x - w.kx) * sx + (oyuncu.z - w.z - w.kz) * cz > 0.1) w.dur = true; // arkasından gelene durmaz
          const EN = enY > 1.5 ? 2.2 : 1.5; w.kacH = Math.max(-EN, Math.min(EN, w.kac + kac)) * (kac ? 1 : 0); // araba geniş: yanından daha açık geçer
          if (kac && dolu(w.x + cz * w.kacH, w.z - sx * w.kacH)) { const o = Math.max(-EN, Math.min(EN, w.kac + kac - Math.sign(kac) * 2 * enY)); if (!dolu(w.x + cz * o, w.z - sx * o)) w.kacH = o; } // o yan duvarsa öbür yandan
        }
        // kaldırımdan yola inmeden önce gelen araca bak
        if (arac && w.h.kaldirim[w.i] && !w.h.yaya) { w.bek = 0; if (zemin.yolUstunde?.(w.x + sx * 1.6, w.z + cz * 1.6) && !zemin.yolUstunde(w.x, w.z)) for (const a of arac) if (Math.abs(a.hiz ?? 0) > 1 && Math.hypot(a.x - w.x, a.z - w.z) < 13) { w.bek = 1; break; } }
        const g0 = w.kacH ?? 0; w.kac += (g0 - w.kac) * Math.min(1, dt * (g0 ? 4 : 1.2)); w.kx = cz * w.kac; w.kz = -sx * w.kac; if (dolu(w.x + w.kx, w.z + w.kz)) { w.kac *= 0.5; w.kx *= 0.5; w.kz *= 0.5; }
        const dur = w.dur || w.bek; klipGec(w, dur ? 'bekle' : w.gez ? 'gez' : 'yuru'); if (!dur) { v = T[w.klip].hiz * w.tempo; const ad = v * dt * Math.max(0.12, Math.cos(fark)); w.x += sx * ad; w.z += cz * ad; }
      } else if (w.tur === 'konus' && w.es && (w.sira -= dt) < 0) { const e = w.es; w.sira = 5 + r() * 7; if (w.klip === 'konus') { klipGec(w, 'dinle'); klipGec(e, 'konus'); } else { klipGec(w, 'konus'); klipGec(e, 'dinle'); } }
      const oynar = w.tur === 'yuru' || w.tur === 'ozel'; if (oynar && ((kare + n) % 3 === 0 || w.gor < 0.1)) w.yH = yuzey(w.x + w.kx, w.z + w.kz); if (w.yH !== undefined && oynar) w.y += (w.yH - w.y) * Math.min(1, dt * 9); else w.yH = undefined;
      // kare: hareket içinde iki komşu kare; hareket değişirken eskisinden yenisine 0,3 sn karışım
      const c = T[w.klip]; w.f += c.ks * dt * (c.hiz ? v / c.hiz : 1); if (c.tek) { if (w.f >= c.n - 1) { w.f = c.n - 1; w.bitti = true; } } else w.f %= c.n; const i = Math.floor(w.f), k0 = c.bas + i, k1 = c.bas + (c.tek ? Math.min(i + 1, c.n - 1) : (i + 1) % c.n); w.telefon = w.klip === 'telefon';
      if (w.gecis < 1) { w.gecis = Math.min(1, w.gecis + dt * 3.3); w.k0 = w.eski; w.k1 = k0; w.ka = w.gecis * w.gecis * (3 - 2 * w.gecis); if (w.gecis >= 1) { w.k0 = k0; w.k1 = k1; w.ka = w.f - i; } } else { w.k0 = k0; w.k1 = k1; w.ka = w.f - i; }
    }
    kalabalik?.guncelle(oyuncu.x, oyuncu.z);
  }
  return {
    ekle: (m) => { modlar.add(m); return m; }, cikar: (m) => { modlar.delete(m); for (const w of yayalar) if (w.sahip === m) birak(w); }, al, birak, dogur, klip: klipGec, klipVar: (ad) => !!V?.yer[0]?.[ad], veri: () => V, dolu, acik, yuzey, cevre, davet, get tenha() { return tenha; },
    grup, yayalar, hatlar, gecerli, guncelle, sinirla(oran) { sinir = Math.max(4, Math.min(adet, Math.round(adet * oran))); }, hazirla: () => false };
}
