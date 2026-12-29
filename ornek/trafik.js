// Şehir içi trafik (kodla): oyuncunun 600 m çevresinde araçlar (arac-kalabalik.js: hepsi örneklenmiş, tür başına en çok 1 çizim;
// yalnız traktör ayrı model),
// YolAgi üzerinde sağ şeritte 30–40 km/sa gider, kavşakta rastgele döner, önde araç/oyuncu varsa durur.
// Çarpışmada oyuncu aracı sekmez, durur.
import * as THREE from './lib/three.module.js';
import { aracModeliOlustur } from './araclar-modeller.js';
import { AYAR } from './sahne.js';
import { aracKaynagiEkle, aracKutusuOlc, kutuCakisma } from './arac-engel.js'; // yaya araçların içinden geçmesin; oyuncunun arabasıyla kutu kutuya çarpışma
import { kilitMi, uzaklasir } from './trafik-kilit.js';
import { aracKalabalikKur, kalabalikOlcu, kalabalikTuru } from './arac-kalabalik.js';
import { aracOturt, gorunenYuzey, yolaCek } from './teker-temas.js'; // dört tekerin altındaki görünen yüzeyden duruş

const RENKLER = ['#f2f1ed', '#8b9096', '#eceae4', '#17181a', '#a3271f', '#f4f4f2', '#1f3352', '#c3c7ca', '#474c52', '#b9a988'];
const TRAFIK_TURLER = [
  'sedan', 'hatchback', 'taksi', 'suv', 'kamyonet', 'panelvan', 'hatchback', 'sedan',
  'minibus', 'sportif', 'taksi', 'hatchback', 'panelvan', 'sedan', 'traktor',
  'suv', 'hatchback', 'kamyonet', 'panelvan', 'taksi', 'sedan', 'minibus',
];
const TRAFIK_RENK = {
  taksi: ['#f2be1a'],
  minibus: ['#f2f0e8', '#eceae0'],
  traktor: ['#b82924', '#1f5599'],
  kamyonet: ['#efede6', '#d8d2c2', '#4b664f', '#b6bcc4'],
  panelvan: ['#efede6', '#d9dce0', '#c6c9ce'],
};

// kademeli (telefon, ornek.js): ayrı modeli olan araç (traktör) hazirla() ile sonradan kurulur; hazır olana dek boş bir grup tutar
// (görünmez) ve güncellemede atlanır. Kalabalıkta çizilen türler baştan hazırdır (modelleri arac-kalabalik.js içinde sırayla kurulur).
// derle (isteğe bağlı): (nesne) → söz; kademeli kurulan model gölgelendiricileri derlenince yerine konur (ilk çizimde beklenmez)
// kalabalıkta çizilen aracın yer tutucusu: görünmez kutu (yaya çarpışması ve ıslak yol yansıması ölçüsünü bundan alır), far ve stop yerleri
function topluModel(tur) {
  const o = kalabalikOlcu(tur), grup = new THREE.Group(); grup.rotation.order = 'YXZ'; const kutu = new THREE.Mesh(new THREE.BoxGeometry(o.en * 2, o.boy, o.z1 - o.z0).translate(0, o.boy / 2, (o.z0 + o.z1) / 2)); kutu.visible = false; grup.add(kutu);
  return { grup, R: o.R, aks: o.aks, farNoktalari: o.far, stopNoktalari: o.stop, lambalar() {} };
}

export function trafikKur(sahne, yolAgi, zemin, { adet = 22, darbeCb = null, geceAl = null, mobil = null, kademeli = false, derle = null } = {}) {
  const grup = new THREE.Group();
  grup.name = 'trafik_araclari';
  sahne.add(grup);

  if (!yolAgi?.dugum?.length) return { grup, araclar: [], guncelle() {}, sinirla() {}, hazirla: () => false };

  const isMobil = mobil ?? (adet <= 8 || !!AYAR.mobil);
  const sinirAdet = Math.min(adet, isMobil ? 8 : 22);
  const araclar = [];

  // oyuncu bölünmüş yoldaysa (çevre yolu, Ağrı Cd.) doğan araçların çoğu da o yola konur: araç sayısı aynı, iki yönde akan trafik videolardaki gibi sık
  let anaDugum = null, anaSor = { x: 1e9, z: 1e9, var: false };
  function anaYolda(x, z) {
    if (!anaDugum) { anaDugum = new Uint8Array(yolAgi.dugum.length); for (const k of yolAgi.tek ?? []) if (!yolAgi.halka?.has(k)) anaDugum[parseInt(k, 10)] = 1; } // 'u>v': tek yönlü kenarın başı (dönel kavşak hariç)
    if (Math.hypot(x - anaSor.x, z - anaSor.z) > 30) { const u = yolAgi.enYakin(x, z); anaSor = { x, z, var: u >= 0 && anaDugum[u] === 1 && Math.hypot(yolAgi.dugum[u][0] - x, yolAgi.dugum[u][1] - z) < 60 }; }
    return anaSor.var;
  }

  function yerlestir(a, ox, oz, minR = 140, maxR = 540) {
    // Oyuncu çevresindeki kovalardan rastgele uygun bir yol kenarı seç
    const gx = Math.floor(ox / 64), gz = Math.floor(oz / 64);
    const aday = [];
    const rKova = Math.ceil(maxR / 64);
    for (let dx = -rKova; dx <= rKova; dx++) {
      for (let dz = -rKova; dz <= rKova; dz++) {
        const list = yolAgi.kova.get(`${gx + dx},${gz + dz}`);
        if (!list) continue;
        for (const u of list) {
          if (!yolAgi.komsu[u]?.length) continue;
          const [ux, uz] = yolAgi.dugum[u];
          const mes = Math.hypot(ux - ox, uz - oz);
          if (mes >= minR && mes <= maxR) aday.push(u);
        }
      }
    }
    if (!aday.length) return false;
    let u = aday[Math.floor(Math.random() * aday.length)], kom = yolAgi.komsu[u];
    if (anaYolda(ox, oz) && Math.random() < 0.75) {
      const ana = aday.filter((q) => anaDugum[q]);
      for (let k = 0; k < 8 && ana.length; k++) {
        const q = ana[Math.floor(Math.random() * ana.length)], [qx, qz] = yolAgi.dugum[q];
        if (araclar.some((b) => b !== a && b.aktif && Math.hypot(b.x - qx, b.z - qz) < 45)) continue; // başka aracın dibinde doğmasın
        u = q; kom = yolAgi.komsu[q].filter(([v]) => yolAgi.tek.has(q + '>' + v)); break;
      }
    }
    const [v] = kom[Math.floor(Math.random() * kom.length)];
    a.u = u;
    a.v = v;
    a.t = Math.random() * 0.6;
    a.hiz = a.hedefHiz * 0.6;
    const [ux, uz] = yolAgi.dugum[u], [vx, vz] = yolAgi.dugum[v];
    a.x = ux + (vx - ux) * a.t;
    a.z = uz + (vz - uz) * a.t;
    a.yon = Math.atan2(vx - ux, vz - uz);
    a.aktif = true;
    return true;
  }

  for (let i = 0; i < sinirAdet; i++) {
    const tur = TRAFIK_TURLER[i % TRAFIK_TURLER.length];
    const pal = TRAFIK_RENK[tur] ?? RENKLER;
    const renk = pal[i % pal.length];
    const toplu = kalabalikTuru(tur), hazir = toplu || !kademeli;
    const model = toplu ? topluModel(tur) : hazir ? aracModeliOlustur(tur, { mobil: isMobil, ic: false, renk }) : null;
    const arabaGrup = model ? model.grup : new THREE.Group();
    arabaGrup.visible = false;
    grup.add(arabaGrup);
    const bazHiz = tur === 'traktor' ? 5.2 : tur === 'minibus' ? 7.6 : 8.4 + (i % 6) * 0.5;
    araclar.push({
      grup: arabaGrup,
      model,
      tur,
      hazir,
      renk,
      u: 0, v: 0, t: 0,
      x: 0, y: 0, z: 0, yon: 0,
      hiz: 0,
      hedefHiz: bazHiz,
      aktif: false,
      darbeBekle: 0,
      _sonFar: null,
      _sonFren: null,
      // kalabalık çizimi: dünya matrisi, [teker açısı, ön teker dönüşü, lamba, tohum]
      kayit: toplu ? { tur, renk: new THREE.Color(renk), m: arabaGrup.matrix, durum: [0, 0, 0, 0.1 + 0.8 * ((i * 0.618) % 1)], gizli: true, R: model.R } : null,
    });
  }
  const kayitlar = araclar.filter((a) => a.kayit).map((a) => a.kayit), kalabalik = aracKalabalikKur(kayitlar, { mobil: isMobil, ad: 'trafik', hareketli: true });
  if (kalabalik) grup.add(kalabalik.grup);

  const TRAKTOR_AKS = [1.075, -1.075], _o = {}; let _a = null;
  const gorunen = gorunenYuzey(zemin), yuzeyAl = (x, z) => (zemin.yuzeyKat ? yolaCek(zemin, x, z, zemin.yuzeyKat(_a, x, z)) : gorunen(x, z)); // yuzeyKat: alt geçit ve viyadükte aracın kendi katı
  let ilkYerlesim = false;
  const bos = { x: 0, z: 0, sure: 0 }; // çevresinde yol bulunmayan son yer: oyuncu 40 m gidene ya da 1 sn geçene dek yeniden aranmaz (her araç her karede 361 göz arıyordu)
  let aktifAdet = araclar.length;
  aracKaynagiEkle((cb) => { for (let i = 0; i < aktifAdet; i++) if (araclar[i].grup.visible) cb(araclar[i].grup); });
  // sıradaki hazır olmayan aracın modelini kurar; daha kalan varsa true
  function hazirla() {
    const a = araclar.find((q) => !q.hazir && !q.kuruluyor);
    if (!a) return false;
    const model = aracModeliOlustur(a.tur, { mobil: isMobil, ic: false, renk: a.renk });
    model.grup.visible = false;
    const yerlestirModel = () => {
      grup.remove(a.grup);
      grup.add(model.grup);
      Object.assign(a, { grup: model.grup, model, hazir: true, kuruluyor: false, aktif: false, _sonFar: null, _sonFren: null });
    };
    if (derle) { a.kuruluyor = true; derle(model.grup).then(yerlestirModel); } else yerlestirModel();
    return araclar.some((q) => !q.hazir && !q.kuruluyor);
  }

  function sinirla(oran) {
    aktifAdet = Math.max(4, Math.min(araclar.length, Math.round(araclar.length * oran)));
    for (let i = aktifAdet; i < araclar.length; i++) araclar[i].grup.visible = false;
  }

  function guncelle(dt, oyuncu, surus, arabaEtkin) {
    // Oyuncu kasaba dışında (dağda vb.) ise trafiği gizle
    const kasabada = zemin.yakin.icinde(oyuncu.x, oyuncu.z, 100);
    grup.visible = kasabada;
    if (!kasabada) return;
    if (bos.sure > 0) bos.sure = Math.hypot(oyuncu.x - bos.x, oyuncu.z - bos.z) > 40 ? 0 : bos.sure - dt;

    if (!ilkYerlesim) {
      for (const a of araclar) if (a.hazir) yerlestir(a, oyuncu.x, oyuncu.z, 65, 520); // hazır olmayan aktif olmasın (başkasına engel sayılmasın)
      ilkYerlesim = true;
    }

    for (let i = 0; i < aktifAdet; i++) {
      const a = araclar[i];
      if (!a.hazir) continue; // modeli henüz kurulmadı (kademeli)
      if (a.darbeBekle > 0) a.darbeBekle -= dt;
      if (!a.aktif || Math.hypot(a.x - oyuncu.x, a.z - oyuncu.z) > 640) {
        if (bos.sure > 0 || !yerlestir(a, oyuncu.x, oyuncu.z, 180, 560)) {
          if (!(bos.sure > 0)) { bos.x = oyuncu.x; bos.z = oyuncu.z; bos.sure = 1; }
          a.grup.visible = false;
          continue;
        }
      }
      a.grup.visible = true;

      const [ux, uz] = yolAgi.dugum[a.u], [vx, vz] = yolAgi.dugum[a.v];
      const dx = vx - ux, dz = vz - uz;
      const L = Math.hypot(dx, dz) || 1;
      const fx = dx / L, fz = dz / L;
      // Sağ şerit kaydırması (gidiş yönüne göre sağa ~1,5 m)
      const sagX = -fz * 1.5, sagZ = fx * 1.5;

      // Önde başka trafik aracı ya da oyuncu varsa yavaşla / dur
      let onEngel = false;
      const bak = (bx, bz, by = a.y, en = 2.6) => { // en: yolun iki yanına bu kadar bakar
        if (Math.abs(by - a.y) > 3) return false; // alt geçidin öbür katı
        const ex = bx - a.x, ez = bz - a.z;
        const mes = Math.hypot(ex, ez);
        if (mes > 13 || mes < 0.1) return false;
        const ileri = ex * fx + ez * fz;
        const yan = Math.abs(ex * (-fz) + ez * fx);
        return ileri > 0.5 && ileri < 12.0 && yan < en;
      };
      if (bak(oyuncu.x, oyuncu.z, oyuncu.y, 1.9)) onEngel = true; // karşı şeritten geçen oyuncuya durmaz
      if (!onEngel && arabaEtkin && surus && bak(surus.x, surus.z, surus.y, 1.9)) onEngel = true;
      if (!onEngel) {
        for (let j = 0; j < aktifAdet; j++) {
          if (i === j || !araclar[j].aktif) continue;
          const b = araclar[j], dar = (a.enYan < 1.5 || b.enYan < 1.5) && a.yan > 0 && b.yan > 0 && Math.cos(a.yon - b.yon) < -0.5; // dar yolda karşıdan gelen: iki şerit birbirine yakın, durup kilitlenmezler
          if (bak(b.x, b.z, b.y, dar ? Math.max(1.2, Math.min(2.6, a.yan + b.yan - 0.15)) : 2.6)) { onEngel = true; break; }
        }
      }

      const kol = yolAgi.serit?.get(a.u + '>' + a.v), donemec = kol && (1 - a.t) * L < 34 && (yolAgi.komsu[a.v]?.length ?? 0) > 1; // bölünmüş yolda 55–65 km/sa; kol ayrılan yere yaklaşınca yavaşlar
      const hedef = onEngel ? 0 : a.hedefHiz * (kol && !donemec && a.tur !== 'traktor' && !yolAgi.halka?.has(a.u + '>' + a.v) ? 1.95 : 1); // dönel kavşakta hızlanmaz
      a.hiz += (hedef - a.hiz) * Math.min(1, dt * (onEngel ? 6.5 : 2.2));
      if (a.hiz < 0.05 && onEngel) a.hiz = 0;

      // Yol boyunca ilerle + kavşakta rastgele (geri dönmeyen) kol seç
      if (a.hiz > 0.02) {
        a.t += (a.hiz * dt) / L;
        if (a.t >= 1) {
          const onceki = a.u;
          a.u = a.v;
          const kom = yolAgi.komsu[a.u] ?? [];
          const ileriKol = kom.filter(([w]) => w !== onceki);
          const secenek = ileriKol.length ? ileriKol : kom;
          if (secenek.length) {
            const duz = kol && Math.random() < 0.75 ? secenek.filter(([w]) => yolAgi.serit.has(a.u + '>' + w)) : null, L2 = duz?.length ? duz : secenek; // bölünmüş yoldaki aracın çoğu yolda kalır
            a.v = L2[Math.floor(Math.random() * L2.length)][0];
            a.t = 0;
          } else {
            a.aktif = false;
            continue;
          }
        }
      }

      const [nuX, nuZ] = yolAgi.dugum[a.u], [nvX, nvZ] = yolAgi.dugum[a.v];
      const ndx = nvX - nuX, ndz = nvZ - nuZ, nL = Math.hypot(ndx, ndz) || 1;
      const nfx = ndx / nL, nfz = ndz / nL;
      // iki yönlü yolda sağ şerit; tek yönlü kolda refüj tarafı (sağda park eden araçlar var). Kola girip çıkarken yumuşak geçer
      const tekYon = yolAgi.tek?.has(a.u + '>' + a.v);
      if (!tekYon && zemin.engelMi && (a.parkBak = (a.parkBak ?? Math.random() * 0.3) - dt) <= 0) { // şeridinde park etmiş araba (ya da direk) varsa ortaya açılır, geçince döner
        a.parkBak = 0.3; const mx = nuX + ndx * a.t, mz = nuZ + ndz * a.t; a.acil = 0; // 2: park eden araba yolun ortasına dek geliyor (dar sokak), öbür yandan geçilir
        for (let s = -2; s <= 11 && a.acil < 2; s += 1.6) for (const q of [0.7, 1.5, 2.35]) if (zemin.engelMi(mx + nfx * s - nfz * q, mz + nfz * s + nfx * q)) { a.acil = Math.max(a.acil, q < 1 ? 2 : 1); break; }
      }
      if (!tekYon && (a.enBak = (a.enBak ?? 0) - dt) <= 0) { // dar yolda sağ teker asfaltın dışına (kaldırıma, toprağa) taşmasın: çizilen yola göre ortaya yaklaşır
        a.enBak = 0.25; const yol = zemin.yolYuzey, yolda = (q, s) => yol.y(nuX + ndx * a.t + nfx * s - nfz * q, nuZ + ndz * a.t + nfz * s + nfx * q) !== null; a.enYan = 1.5;
        if (yol && yolda(0, 0)) while (a.enYan > 0.65 && !(yolda(a.enYan + 0.85, 1) && yolda(a.enYan + 0.85, 5))) a.enYan -= 0.2;
      }
      const S = tekYon ? yolAgi.serit?.get(a.u + '>' + a.v) : null;
      const yanHedef = S ? S[a.tur === 'traktor' || a.tur === 'minibus' ? S.length - 1 : i % S.length] : tekYon ? -1 : a.acil ? (a.acil > 1 ? -0.7 : 0.1) : a.enYan ?? 1.5;
      const donuyor = Math.sin(a.yon) * nfx + Math.cos(a.yon) * nfz < 0.75; // köşeyi dönerken şeride hemen geçer (yoksa köşede park eden araca sürtüyor)
      a.yan = a.yan === undefined || donuyor ? yanHedef : a.yan + (yanHedef - a.yan) * Math.min(1, dt * 1.5);
      a.x = nuX + ndx * a.t - nfz * a.yan;
      a.z = nuZ + ndz * a.t + nfx * a.yan;

      const hedefYon = Math.atan2(nfx, nfz);
      let fark = hedefYon - a.yon;
      fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      a.yon += fark * Math.min(1, dt * 7);
      if (a.kayit) { // tekerler gidilen yol kadar döner, ön tekerler dönülen yöne kırılır
        const d = a.kayit.durum; d[0] = (d[0] + (a.hiz * dt) / a.kayit.R) % (Math.PI * 2); d[1] += (Math.max(-0.5, Math.min(0.5, fark * 1.6)) - d[1]) * Math.min(1, dt * 8);
      }

      _a = a; const [zOn, zArka] = a.model.aks ?? TRAKTOR_AKS; aracOturt(yuzeyAl, a.x, a.z, a.yon, zOn, zArka, 0.72, _o); a.y = _o.y;
      a.grup.position.set(a.x, a.y, a.z);
      a.grup.rotation.set(-_o.egim, a.yon, _o.yatis);

      // Oyuncu aracıyla çarpışma: sekmez; önden vurunca durur (hızlıysa kurye darbe bildirir), yandan değince sürtünüp geçer
      if (arabaEtkin && surus && Math.abs(surus.y - a.y) < 3 && Math.hypot(surus.x - a.x, surus.z - a.z) < 9) {
        const k = (a.grup.userData._yayaKutu ??= aracKutusuOlc(a.grup) ?? { cx: 0, cz: 0, hx: 0.85, hz: 2.1 }), sn = Math.sin(a.yon), cs = Math.cos(a.yon); // kutunun ortası aracın kendi ekseninde biraz önde ya da arkada olabilir
        const c = kutuCakisma(surus.x, surus.z, surus.yon, surus.oz?.yariEn ?? 0.8, surus.oz?.burun ?? 2.15, a.x + cs * k.cx + sn * k.cz, a.z - sn * k.cx + cs * k.cz, a.yon, k.hx, k.hz);
        if (kilitMi(a, c, surus.hiz, dt)) { a.aktif = false; a.grup.visible = false; continue; } // birbirini kilitlediler: bu araç başka yere gider
        if (c) {
          surus.x += c.nx * c.d; surus.z += c.nz * c.d;
          const onden = Math.sin(surus.yon) * c.nx + Math.cos(surus.yon) * c.nz, v = Math.abs(surus.hiz); // |onden| 1: burun ya da kuyruk, 0: yan
          if (v > 4.5 && a.darbeBekle <= 0 && (Math.abs(onden) > 0.4 || v > 9)) { darbeCb?.(Math.min(3, (v * Math.max(0.35, Math.abs(onden))) / 5)); a.darbeBekle = 1.2; }
          if (Math.abs(onden) > 0.4) { if (onden * surus.hiz < 0) { surus.hiz = 0; surus.yanalHiz = 0; } a.hiz = 0; } else { surus.hiz *= Math.exp(-1.5 * dt); surus.yanalHiz = 0; a.hiz *= Math.exp(-3 * dt); }
        }
      } else if (a.dayali) a.dayali = 0;
      a.fren = onEngel && a.hiz > 0.3;
    }
    // gece ve fren: her aracın kendi far ve stop lambaları (lambalar() ile)
    const gece = geceAl?.() ?? 0, acik = gece > 0.2;
    for (let i = 0; i < aktifAdet; i++) {
      const a = araclar[i];
      if (a.kayit) a.kayit.gizli = !a.grup.visible;
      if (!a.grup.visible) continue;
      const far = acik ? 1 : 0;
      const stop = !!a.fren;
      if (a._sonFar !== far || a._sonFren !== stop) {
        a._sonFar = far;
        a._sonFren = stop;
        a.model.lambalar({ far, stop, geri: false, sinyal: 0, sinyalYanik: false, ic: false });
        if (a.kayit) a.kayit.durum[2] = far + (stop ? 2 : 0);
      }
      if (a.kayit) a.grup.updateMatrix();
    }
    for (let i = aktifAdet; i < araclar.length; i++) if (araclar[i].kayit) araclar[i].kayit.gizli = true;
    kalabalik?.guncelle(oyuncu.x, oyuncu.z);
  }

  // R ile yola dönülen yerdeki araçlar başka yere gider (yola-don.js)
  function uzaklas(x, z) { for (const a of araclar) if (a.aktif && uzaklasir(a, x, z)) { a.aktif = false; a.grup.visible = false; } }

  return { grup, araclar, guncelle, sinirla, hazirla, uzaklas };
}
