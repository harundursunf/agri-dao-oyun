// Hikâye kişilerinin gövdesi ve yolda kalan araba.
// Kişi: şehir yayalarının modelleri (yaya-kalabalik.js, Rocketbox, MIT). karakter.js'teki kodla çizilen gövdeyle kıyaslandı: bunlar gerçek insan taraması,
// yakında 1.900, uzakta 430 üçgen; altı kişi birden 2–3 çizim; ağları ve resmi zaten şehir için yüklü. Oyuncu gövdesi (glb-karakter.js) ağır olurdu.
// El sallama hareketi pakette yok: bekleme duruşunun sağ kolu burada hesapla kaldırılıp sallanır (sallaKur). Beklenen kişi oyuncu 25 m'ye girince ara ara el sallar, konuşma başlayınca bırakır.
//   kisilerKur(ctx, { mobil }) → { ayarla(liste, oyuncu), guncelle(dt, oyuncu), konus(id, seviye), yer(id), bozukAraba(y), gorunen() }
//   liste: motorun sahnesindeki kisiler ({ id, ad, govde, boya, x, z, yon, hedefte })
import * as THREE from './lib/three.module.js';
import { canliKaynagiEkle } from './canli-engel.js';

const YUVA = 6, GORUS = 130, DONUS = 14, TASI_UZAK = 55, SALLA_UZAK = 25; // DONUS: bu kadar yakındaki oyuncuya döner · TASI_UZAK: yeri değişen kişi oyuncunun gözü önünde sıçramaz
const aciFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// el sallama: yayaların ortak kemik dokusunun (yaya-kalabalik.js) sonuna satır eklenir; var olan satırlar değişmez. Satır: 22 kemik × 3 nokta (3×4 matris, model uzayı, yüz +z, sağ kol −x)
const KOL = [15, 16, 17], SALLA = { n: 28, ks: 10 }; // sağ üst kol, ön kol, el · 2,8 sn: yarım saniyede kalkar, üç kez sallanır, iner
export function sallaKur(V) {
  const im = V.kemik.image, W = im.width * 4, say = V.kisi.length, veri = new Float32Array(W * (im.height + say * SALLA.n)), yer = []; veri.set(im.data);
  const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), BIR = q(), m3 = new THREE.Matrix4(), m4 = new THREE.Matrix4(), yum = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const oku = (s, b) => { const d = s * W + b * 12; return m4.set(veri[d], veri[d + 1], veri[d + 2], veri[d + 3], veri[d + 4], veri[d + 5], veri[d + 6], veri[d + 7], veri[d + 8], veri[d + 9], veri[d + 10], veri[d + 11], 0, 0, 0, 1); };
  const cevir = (s, b, don, eski, yeni) => { oku(s, b).premultiply(m3.makeTranslation(-eski.x, -eski.y, -eski.z)).premultiply(m3.makeRotationFromQuaternion(don)).premultiply(m3.makeTranslation(yeni.x, yeni.y, yeni.z)); const e = m4.elements; veri.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], s * W + b * 12); };
  V.kisi.forEach((k, i) => {
    const B = V.yer[i].bekle, bas = im.height + i * SALLA.n; yer.push({ bas, n: SALLA.n, ks: SALLA.ks });
    for (let f = 0; f < SALLA.n; f++) {
      const s = bas + f, kaynak = B.bas + Math.min(B.n - 1, Math.round((f * B.ks) / SALLA.ks)); veri.copyWithin(s * W, kaynak * W, (kaynak + 1) * W);
      const [omuz, dirsek, bilek] = KOL.map((b) => v().fromArray(k.p, b * 3).applyMatrix4(oku(s, b))), a = yum(f / 5) * yum((SALLA.n - 1 - f) / 5), sal = Math.sin(((f - 5) / 17) * Math.PI * 6);
      const ust = v().set(-0.74, -0.24, 0.5).normalize(), on = v().set(-0.1 + 0.4 * sal, 0.95, 0.2).normalize(), r1 = q().setFromUnitVectors(v().subVectors(dirsek, omuz).normalize(), ust), r2 = q().setFromUnitVectors(v().subVectors(bilek, dirsek).normalize().applyQuaternion(r1), on); // önce bütün kol yana, sonra ön kol yukarı: iki dönüş de dik açıyı geçmez, kol burulmaz
      const R1 = q().slerpQuaternions(BIR, r1, a), R2 = q().slerpQuaternions(BIR, r2, a).multiply(R1); // bu iki dönüşle avuç kendiliğinden karşıya bakar
      const dirsek2 = v().subVectors(dirsek, omuz).applyQuaternion(R1).add(omuz), bilek2 = v().subVectors(bilek, dirsek).applyQuaternion(R2).add(dirsek2); cevir(s, 15, R1, omuz, omuz); cevir(s, 16, R2, dirsek, dirsek2); cevir(s, 17, R2, bilek, bilek2);
    }
  });
  V.kemik.dispose(); V.kemik.image = { data: veri, width: im.width, height: im.height + say * SALLA.n }; V.kemik.needsUpdate = true; return yer;
}

export function kisilerKur(ctx, { mobil = false } = {}) {
  const { zemin, sahne, renderer, kamera } = ctx, kayit = Array.from({ length: YUVA }, () => ({ kisi: 0, x: 0, y: 0, z: 0, yon: 0, k0: 0, k1: 0, ka: 0, boya: [null, null, null], telefon: false, gizli: true, gor: 0, kx: 0, kz: 0 }));
  const yuzey = (x, z) => (zemin.ustYuzey ? zemin.ustYuzey(x, z) : zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const derle = (o) => (renderer.compileAsync ? renderer.compileAsync(o, kamera, sahne).catch(() => {}) : Promise.resolve());
  let K = null, V = null, salla = null, kuruluyor = false, konusan = null, zaman = 0;
  const kur = () => { // ilk kişi 300 m'ye girince yüklenir (açılışı uzatmaz)
    if (kuruluyor) return; kuruluyor = true;
    import('./yaya-kalabalik.js').then((m) => { K = m.yayaKalabalikKur(kayit, { mobil, derle }); K.grup.name = 'hikaye_kisileri'; K.grup.visible = false; sahne.add(K.grup); return K.veri; }).then((v) => { try { salla = sallaKur(v); } catch (h) { console.warn('hikâye kişisi el sallayamıyor', h); } V = v; }).catch((h) => console.warn('hikâye kişileri kurulamadı', h));
  };

  function ayarla(liste, oyuncu) {
    const kalan = new Map(liste.filter((q) => q.govde !== null).map((q) => [q.id, q])); // govde null: kişi oyunda zaten var (Apo)
    for (const w of kayit) { // olanı koru, gideni kaldır
      if (!w.id) continue; const q = kalan.get(w.id); if (!q) { w.id = null; w.gizli = true; continue; } kalan.delete(w.id); w.hedefte = q.hedefte; w.ad = q.ad;
      if (Math.hypot(q.x - w.ex, q.z - w.ez) < 0.3) { w.eyon = q.yon; w.yeni = null; continue; }
      const goruyor = oyuncu && Math.hypot(w.ex - oyuncu.x, w.ez - oyuncu.z) < TASI_UZAK; if (goruyor && !q.hedefte) w.yeni = q; else yerles(w, q);
    }
    for (const q of kalan.values()) { const w = kayit.find((k) => !k.id); if (!w) break; w.id = q.id; w.kisi = Math.max(0, Math.min(7, q.govde | 0)); w.boya = [0, 1, 2].map((i) => (q.boya?.[i] ? new THREE.Color(q.boya[i]) : null)); w.hedefte = q.hedefte; w.ad = q.ad; w.klip = null; yerles(w, q); }
  }
  function yerles(w, q) { Object.assign(w, { ex: q.x, ez: q.z, eyon: q.yon ?? 0, x: q.x, z: q.z, yon: q.yon ?? 0, kx: 0, kz: 0, gor: 0, yeni: null, gizli: false, yT: 0, f: Math.random() * 30, gecis: 1 }); w.y = yuzey(q.x, q.z); }
  const klipBul = (w) => (w.klip === 'salla' ? salla[w.kisi] : V.yer[w.kisi][w.klip]);
  function klipGec(w, ad) { if (w.klip === ad || !V) return; w.eski = w.klip ? w.k0 : -1; w.gecis = w.klip ? 0 : 1; w.klip = ad; w.f = ad === 'salla' ? 0 : Math.random() * klipBul(w).n; }

  // arabanın önündeki kişi yana çekilir, araba gidince yerine döner (kimsenin üstünden geçilmez)
  const kaydir = (w) => (dx, dz) => { const x = w.x + w.kx + dx, z = w.z + w.kz + dz; if (Math.hypot(w.kx + dx, w.kz + dz) > 2.6 || ctx.d.dizin.icinde(x, z) || zemin.engelMi?.(x, z)) return false; w.kx += dx; w.kz += dz; w.itT = zaman; return true; };
  canliKaynagiEkle((x, z, R, cb) => { for (const w of kayit) if (!w.gizli && w.gor > 0.3 && Math.abs(w.x - x) < R && Math.abs(w.z - z) < R) cb(w.x + w.kx, w.z + w.kz, 0.28, (w._kaydir ??= kaydir(w))); if (bozuk && Math.abs(bozuk.x - x) < R && Math.abs(bozuk.z - z) < R) for (const u of [-1.5, 0, 1.5]) cb(bozuk.x + Math.sin(bozuk.yon) * u, bozuk.z + Math.cos(bozuk.yon) * u, 0.85, null); });

  function guncelle(dt, oyuncu) {
    zaman += dt; let yakin = false;
    for (const w of kayit) if (w.id && !w.gizli) { const d = Math.hypot(w.x - oyuncu.x, w.z - oyuncu.z); w.uz = d; if (d < 300) kur(); if (d < GORUS) yakin = true; if (w.yeni && d > TASI_UZAK) yerles(w, w.yeni); }
    if (K) K.grup.visible = yakin;
    if (V && yakin) {
      for (const w of kayit) {
        if (!w.id || w.gizli || w.uz > GORUS) continue;
        w.gor = Math.min(1, w.gor + dt * 1.8); if ((w.yT -= dt) < 0) { w.yT = 0.4; w.yH = yuzey(w.x + w.kx, w.z + w.kz); } w.y += (w.yH - w.y) * Math.min(1, dt * 9);
        if ((w.kx || w.kz) && zaman - (w.itT ?? 0) > 1.6) { const g = Math.exp(-1.6 * dt); w.kx *= g; w.kz *= g; if (Math.hypot(w.kx, w.kz) < 0.03) w.kx = w.kz = 0; }
        const bak = w.uz < DONUS ? Math.atan2(oyuncu.x - w.x - w.kx, oyuncu.z - w.z - w.kz) : w.eyon, f = aciFark(bak, w.yon); if (Math.abs(f) > 0.06) w.yon += Math.max(-2.6 * dt, Math.min(2.6 * dt, f));
        if (!salla || !w.hedefte || konusan || w.uz > SALLA_UZAK || w.uz < 2.4) w.sal = 0.7; else if ((w.sal -= dt) < 0.3 - SALLA.n / SALLA.ks) w.sal = 4.5; // salladıktan sonra 4,5 sn bekler
        klipGec(w, konusan === w.id ? 'konus' : konusan && w.uz < 6 ? 'dinle' : w.sal < 0 ? 'salla' : 'bekle');
        const c = klipBul(w), tek = w.klip === 'salla'; w.f = tek ? Math.min(c.n - 1.001, w.f + c.ks * dt) : (w.f + c.ks * dt) % c.n; const i = Math.floor(w.f), k0 = c.bas + i, k1 = c.bas + ((i + 1) % c.n);
        if (w.gecis < 1) { w.gecis = Math.min(1, w.gecis + dt * 3.3); w.k0 = w.eski; w.k1 = k0; w.ka = w.gecis * w.gecis * (3 - 2 * w.gecis); if (w.gecis >= 1) { w.k0 = k0; w.k1 = k1; w.ka = w.f - i; } } else { w.k0 = k0; w.k1 = k1; w.ka = w.f - i; }
      }
      K.guncelle(kamera.position.x, kamera.position.z);
    }
    if (bozuk?.kalabalik) { const d = Math.hypot(bozuk.x - oyuncu.x, bozuk.z - oyuncu.z); bozuk.kalabalik.grup.visible = d < 400; }
  }

  // ---- yolda kalan araba (arac-kalabalik.js: 2–3 çizim) ----
  let bozuk = null, bozukSira = 0;
  function bozukAraba(y) {
    if (y && bozuk && Math.hypot(y.x - bozuk.x, y.z - bozuk.z) < 0.5) return; const no = ++bozukSira;
    if (bozuk) { if (bozuk.kalabalik) { sahne.remove(bozuk.kalabalik.grup); bozuk.kalabalik.grup.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); } bozuk = null; }
    if (!y) return; bozuk = { x: y.x, z: y.z, yon: y.yon ?? 0, kalabalik: null };
    import('./arac-kalabalik.js').then((m) => {
      if (no !== bozukSira) return; const tur = m.kalabalikTuru(y.arac) ? y.arac : 'sedan', fx = Math.sin(y.yon ?? 0), fz = Math.cos(y.yon ?? 0), on = new THREE.Vector3(fx, Math.max(-0.35, Math.min(0.35, (yuzey(y.x + fx * 1.3, y.z + fz * 1.3) - yuzey(y.x - fx * 1.3, y.z - fz * 1.3)) / 2.6)), fz).normalize(), ust = new THREE.Vector3().crossVectors(on, new THREE.Vector3(fz, 0, -fx)).normalize(); if (ust.y < 0) ust.negate();
      const mt = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(ust, on), ust, on).setPosition(y.x, yuzey(y.x, y.z), y.z), k = m.aracKalabalikKur([{ tur, renk: new THREE.Color(y.renk ?? '#aeb3b8'), m: mt, durum: [0.4, 0.25, 0, 0.6] }], { mobil, ad: 'hikaye' });
      if (k) { bozuk.kalabalik = k; sahne.add(k.grup); }
    }).catch((h) => console.warn('yolda kalan araba kurulamadı', h));
  }

  return {
    ayarla, guncelle, bozukAraba,
    konus(id) { konusan = id; },
    yer(id) { const w = kayit.find((k) => k.id === id && !k.gizli); return w ? { x: w.x + w.kx, y: w.y, z: w.z + w.kz, yon: w.yon } : null; },
    gorunen: () => kayit.filter((w) => w.id && !w.gizli).map((w) => ({ id: w.id, x: w.x, y: w.y, z: w.z, uz: w.uz, gor: w.gor, klip: w.klip })),
  };
}
