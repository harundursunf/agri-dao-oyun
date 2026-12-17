// Çarşı ve kaldırım yayaları (kodla): 48 farklı tohumlu karakter (karakter.js),
// yaya caddesinde ve kaldırımlar boyunca yürür, köşede döner, oyuncu arabası yaklaşınca kenara çekilir,
// uzaktayken gizlenir (performans).
import * as THREE from './lib/three.module.js';
import { karakterOlustur } from './karakter.js';

function yolParcalariTopla(sehir, bolgeler) {
  const k = bolgeler?.carsi?.kutu;
  const x0 = k ? k[0] - 180 : -4400, z0 = k ? k[1] - 180 : -3300;
  const x1 = k ? k[2] + 180 : -3600, z1 = k ? k[3] + 180 : -2500;
  const hatlar = [];
  for (const y of sehir.yollar ?? []) {
    if (!y.p || y.p.length < 4) continue;
    if (y.s !== 'yaya' && y.s !== 'sokak' && y.s !== 'ara') continue;
    let ic = false;
    for (let i = 0; i < y.p.length; i += 2) {
      if (y.p[i] >= x0 && y.p[i] <= x1 && y.p[i + 1] >= z0 && y.p[i + 1] <= z1) { ic = true; break; }
    }
    if (!ic) continue;
    const pts = [];
    for (let i = 0; i < y.p.length; i += 2) pts.push([y.p[i], y.p[i + 1]]);
    let boy = 0;
    for (let i = 1; i < pts.length; i++) boy += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (boy < 22) continue;
    hatlar.push({ pts, boy, yaya: y.s === 'yaya', g: y.g || 6 });
  }
  return hatlar;
}

// kademeli (telefon, ornek.js): ilk 4 karakter hemen, kalanlar hazirla() ile ikişer (16 karakter tek seferde iPhone'da ~0,1 sn).
// Hazır olmayan yaya boş bir grup tutar (görünmez) ve güncellemede atlanır.
// derle (isteğe bağlı): (nesne) → söz; kademeli kurulan karakter derlenince yerine konur
export function yayaNpcKur(sahne, sehir, zemin, bolgeler, adet = 48, { kademeli = false, derle = null } = {}) {
  const grup = new THREE.Group();
  grup.name = 'yaya_npcler';
  sahne.add(grup);

  const hatlar = yolParcalariTopla(sehir, bolgeler);
  if (!hatlar.length) return { grup, guncelle() {}, hazirla: () => false };

  const yayaHatlar = hatlar.filter((h) => h.yaya);
  const yayalar = [];

  for (let i = 0; i < adet; i++) {
    // Yarısı yaya çarşısında yoğunlaşsın, diğer yarısı çevre kaldırımlarda yürüsün
    const havuz = i < Math.floor(adet * 0.45) && yayaHatlar.length ? yayaHatlar : hatlar;
    const hat = havuz[i % havuz.length];
    const hazir = !kademeli || i < 4;
    const kar = hazir ? karakterOlustur(1001 + i * 37) : { grup: new THREE.Group(), animasyon() {} };
    if (!hazir) kar.grup.visible = false;
    grup.add(kar.grup);

    const yan = i % 2 === 0 ? 1 : -1;
    const kenarPay = hat.yaya ? (1.2 + (i % 4) * 0.55) * yan : (hat.g / 2 + 1.15) * yan;
    const parca = Math.floor(((i * 7) % 100) / 100 * (hat.pts.length - 1));
    yayalar.push({
      kar,
      hazir,
      tohum: 1001 + i * 37,
      hat,
      parca: Math.min(hat.pts.length - 2, parca),
      t: ((i * 19) % 100) / 100,
      yonIs: i % 3 === 0 ? -1 : 1,
      hiz: 1.25 + (i % 5) * 0.14,
      kenarPay,
      kacis: 0,
      x: hat.pts[0][0],
      z: hat.pts[0][1],
    });
  }

  // sıradaki iki hazır olmayan yayanın karakterini kurar; daha kalan varsa true
  function hazirla() {
    for (let n = 0; n < 2; n++) {
      const w = yayalar.find((q) => !q.hazir && !q.kuruluyor);
      if (!w) return false;
      const kar = karakterOlustur(w.tohum);
      kar.grup.visible = false; // güncelleme konumlayıp gösterir (sınırlanmışsa gizli kalır)
      const yerlestir = () => { grup.remove(w.kar.grup); grup.add(kar.grup); w.kar = kar; w.hazir = true; w.kuruluyor = false; };
      if (derle) { w.kuruluyor = true; derle(kar.grup).then(yerlestir); } else yerlestir();
    }
    return yayalar.some((q) => !q.hazir && !q.kuruluyor);
  }

  let aktifAdet = yayalar.length;
  function sinirla(oran) {
    aktifAdet = Math.max(4, Math.min(yayalar.length, Math.round(yayalar.length * oran)));
    for (let i = aktifAdet; i < yayalar.length; i++) yayalar[i].kar.grup.visible = false;
  }

  function guncelle(dt, oyuncu, araba, arabaEtkin) {
    for (let idx = 0; idx < aktifAdet; idx++) {
      const w = yayalar[idx];
      if (!w.hazir) continue; // karakteri henüz kurulmadı (kademeli)
      const a = w.hat.pts[w.parca];
      const b = w.hat.pts[w.parca + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const L = Math.hypot(dx, dz) || 1;
      const nx = -dz / L, nz = dx / L;

      const temelX = a[0] + dx * w.t + nx * (w.kenarPay + w.kacis);
      const temelZ = a[1] + dz * w.t + nz * (w.kenarPay + w.kacis);
      w.x = temelX;
      w.z = temelZ;

      const mes = Math.hypot(temelX - oyuncu.x, temelZ - oyuncu.z);
      if (mes > 165) {
        w.kar.grup.visible = false;
        continue;
      }
      w.kar.grup.visible = true;

      // Oyuncu arabası yaklaşınca kenara çekilip beklesin
      let dur = false;
      if (arabaEtkin && araba) {
        const adx = temelX - araba.x, adz = temelZ - araba.z;
        const aMes = Math.hypot(adx, adz);
        if (aMes < 8.5) {
          const kacYon = Math.sign(w.kenarPay) || 1;
          w.kacis += (kacYon * 1.65 - w.kacis) * Math.min(1, dt * 5);
          if (aMes < 5.5) dur = true;
        } else {
          w.kacis *= Math.exp(-2.5 * dt);
        }
      } else {
        w.kacis *= Math.exp(-2.5 * dt);
      }

      if (!dur) {
        w.t += ((w.hiz * dt) / L) * w.yonIs;
        if (w.t >= 1) {
          if (w.parca < w.hat.pts.length - 2) { w.parca++; w.t -= 1; }
          else { w.t = 1; w.yonIs = -1; }
        } else if (w.t <= 0) {
          if (w.parca > 0) { w.parca--; w.t += 1; }
          else { w.t = 0; w.yonIs = 1; }
        }
      }

      const y = zemin.yuzeyY ? zemin.yuzeyY(temelX, temelZ) : zemin.y(temelX, temelZ);
      const yon = Math.atan2(dx * w.yonIs, dz * w.yonIs);
      w.kar.grup.position.set(temelX, y, temelZ);
      w.kar.grup.rotation.y = yon;
      w.kar.animasyon(dt, { hiz: dur ? 0 : w.hiz, kosuyor: false });
    }
  }

  return { grup, yayalar, guncelle, sinirla, hazirla };
}
