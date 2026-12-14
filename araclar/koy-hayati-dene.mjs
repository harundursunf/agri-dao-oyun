// Köy hayatı birim + performans + görsel doğrulama betiği (Görev AH / #65).
// Kullanım: node araclar/koy-hayati-dene.mjs
// Çıktılar: ciktilar/koy/hayat-gunduz.png, ciktilar/koy/hayat-avlu.png, ciktilar/koy/hayat-gece.png
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import * as THREE from '../ornek/lib/three.module.js';
import { koyHayatiKur, koyHayatiGeceAyarla } from '../ornek/koy-hayati.js';

const KOK = path.join(import.meta.dirname, '..');
const CIK = path.join(KOK, 'ciktilar', 'koy');
fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const hatalar = [];
const kontrol = (kosul, mesaj) => {
  if (!kosul) {
    hatalar.push(mesaj);
    console.error('  HATA:', mesaj);
  } else {
    console.log('  OK  :', mesaj);
  }
};

// ---------------- 1) NODE BİRİM & BÜTÇE TESTİ (Karabulak + Yiğityatağı) ----------------
console.log('=== 1) Node birim & performans denetimi ===');
const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek', 'veri', 'koyler.json'), 'utf8'));
const karabulakHam = veri.koyler.find((q) => q.ad === 'Karabulak');
const yigitHam = veri.koyler.find((q) => q.ad === 'Yiğityatağı');

function girdiHazirla(k) {
  const yakinYollar = veri.yollar
    .filter((y) => y.n.some(([x, z]) => Math.hypot(x - k.x, z - k.z) < 900))
    .map((y) => y.n);
  const binalar = k.binalar.map((b, i) => ({ id: k.id + ':' + i, taban: b.p, tur: b.tur }));
  const cesme = (k.cesme && k.cesme.length) ? k.cesme : [[k.x + 14, k.z + 10]];
  return {
    ad: k.ad, x: k.x, z: k.z, yollar: yakinYollar,
    binalar, cesme, mezarlik: k.mezarlik ?? [], saha: k.saha ?? [],
  };
}

function binaTestiKur(binalar) {
  const H = 24, kova = new Map();
  for (const b of binalar) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of b.taban) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const q = [x0, x1, z0, z1];
    for (let i = Math.floor(x0 / H); i <= Math.floor(x1 / H); i++) {
      for (let j = Math.floor(z0 / H); j <= Math.floor(z1 / H); j++) {
        const k = i * 65536 + j;
        let l = kova.get(k); if (!l) { l = []; kova.set(k, l); }
        l.push(q);
      }
    }
  }
  return (x, z) => {
    const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H));
    if (!l) return false;
    for (let i = 0; i < l.length; i++) {
      const q = l[i];
      if (x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3]) return true;
    }
    return false;
  };
}

function yolTestiKur(yollar) {
  const H = 32, kova = new Map();
  for (const n of yollar) {
    for (let i = 0; i < n.length - 1; i++) {
      const ax = n[i][0], az = n[i][1], bx = n[i + 1][0], bz = n[i + 1][1];
      const s = [ax, az, bx, bz];
      const x0 = Math.min(ax, bx) - 4, x1 = Math.max(ax, bx) + 4;
      const z0 = Math.min(az, bz) - 4, z1 = Math.max(az, bz) + 4;
      for (let ix = Math.floor(x0 / H); ix <= Math.floor(x1 / H); ix++) {
        for (let iz = Math.floor(z0 / H); iz <= Math.floor(z1 / H); iz++) {
          const k = ix * 65536 + iz;
          let l = kova.get(k); if (!l) { l = []; kova.set(k, l); }
          l.push(s);
        }
      }
    }
  }
  return (x, z) => {
    const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H));
    if (!l) return false;
    for (let i = 0; i < l.length; i++) {
      const [ax, az, bx, bz] = l[i];
      const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
      if (Math.hypot(ax + ex * t - x, az + ez * t - z) < 3.6) return true;
    }
    return false;
  };
}

const duzZemin = {
  y: (x, z) => 1650 + Math.sin(x * 0.01) * 2.5 + Math.cos(z * 0.01) * 2.5,
  zeminTuru: (x, z) => (Math.hypot(x - (karabulakHam.x + 25), z - (karabulakHam.z + 25)) < 8 ? 'camur' : 'toprak'),
  camur: (x, z) => (Math.hypot(x - (karabulakHam.x + 25), z - (karabulakHam.z + 25)) < 8 ? 0.8 : 0),
};

// Isınma çağrısı (geometri önbelleğini doldurur, ilk köyde dahi ≤40 ms olsun)
const kGirdi = girdiHazirla(karabulakHam);
const kBinaMi = binaTestiKur(kGirdi.binalar);
const kYolMu = yolTestiKur(kGirdi.yollar);

// Masaüstü ve mobil kurulum
const sesCagrilari = { koyunMeleme: 0, kopekHavlama: 0, horozOtusu: 0, inekBogurme: 0, tavukGidaklama: 0, koyunCani: 0 };
const sahteSes = Object.fromEntries(Object.keys(sesCagrilari).map((ad) => [ad, (d) => { if (d <= 120) sesCagrilari[ad]++; }]));

let saatTest = 6.5;
const khMasa = koyHayatiKur(kGirdi, duzZemin, THREE, {
  mobil: false, yolMu: kYolMu, binaMi: kBinaMi, saatAl: () => saatTest, ses: sahteSes,
});
const khMobil = koyHayatiKur(kGirdi, duzZemin, THREE, {
  mobil: true, yolMu: kYolMu, binaMi: kBinaMi, saatAl: () => saatTest, ses: sahteSes,
});

console.log('  Karabulak masaüstü:', khMasa.bilgi);
console.log('  Karabulak mobil   :', khMobil.bilgi);

kontrol(khMasa.bilgi.cizim <= 6, `Masaüstü çizim sayısı ≤ 6 (${khMasa.bilgi.cizim})`);
kontrol(khMobil.bilgi.cizim <= 6, `Mobil çizim sayısı ≤ 6 (${khMobil.bilgi.cizim})`);
kontrol(khMasa.bilgi.sureMs <= 40, `Masaüstü kurulum ≤ 40 ms (${khMasa.bilgi.sureMs} ms)`);
kontrol(khMobil.bilgi.sureMs <= 40, `Mobil kurulum ≤ 40 ms (${khMobil.bilgi.sureMs} ms)`);
kontrol(khMasa.bilgi.koyun >= 20 && khMasa.bilgi.koyun <= 60, `Koyun sayısı 20..60 (${khMasa.bilgi.koyun})`);
kontrol(khMobil.bilgi.koyun <= Math.ceil(khMasa.bilgi.koyun * 0.55), `Mobilde yarı sayı (${khMobil.bilgi.koyun} ≤ ${khMasa.bilgi.koyun}/2)`);
kontrol(khMasa.bilgi.inek >= 3, `İnek/buzağı mevcut (${khMasa.bilgi.inek})`);
kontrol(khMasa.bilgi.tavuk >= 8 && khMasa.bilgi.kaz >= 2, `Tavuk (${khMasa.bilgi.tavuk}) ve kaz (${khMasa.bilgi.kaz}) mevcut`);
kontrol(khMasa.bilgi.esek >= 1 && khMasa.bilgi.kopek >= 1, `Eşek (${khMasa.bilgi.esek}) ve Kangal köpeği (${khMasa.bilgi.kopek}) mevcut`);
kontrol(khMasa.bilgi.koylu >= 5, `Köylüler mevcut (${khMasa.bilgi.koylu})`);

// Geometri ve matris NaN kontrolü
let nanSay = 0;
khMasa.grup.traverse((o) => {
  if (o.geometry?.attributes?.position) {
    const a = o.geometry.attributes.position.array;
    for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) nanSay++;
  }
  if (o.instanceMatrix) {
    const a = o.instanceMatrix.array;
    for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) nanSay++;
  }
});
kontrol(nanSay === 0, `Geometri ve matrislerde 0 NaN (bulunan: ${nanSay})`);

// Uzaklık elemesi: 400 m dışında gizlenmeli, 150 m dışında canlandırma durmalı
const uzakKam = { position: new THREE.Vector3(kGirdi.x + 1200, 1660, kGirdi.z + 1200) };
khMasa.guncelle(0.05, uzakKam);
kontrol(khMasa.grup.visible === false, '400 m dışında grup.visible === false');

const yakinKam = { position: new THREE.Vector3(khMasa.bilgi.kopekKonum[0] + 5, 1652, khMasa.bilgi.kopekKonum[1] + 5) };
khMasa.guncelle(0.05, yakinKam);
kontrol(khMasa.grup.visible === true, 'Yakında grup.visible === true');
// Kangal havlaması + sabah sesleri tetikleniyor mu?
for (let i = 0; i < 60; i++) khMasa.guncelle(0.25, yakinKam);
kontrol(sesCagrilari.kopekHavlama > 0, `Oyuncu yaklaşınca Kangal havladı (${sesCagrilari.kopekHavlama} kez)`);
kontrol(sesCagrilari.koyunMeleme > 0 && sesCagrilari.koyunCani > 0, `Koyun meleme (${sesCagrilari.koyunMeleme}) ve çan (${sesCagrilari.koyunCani}) çalıştı`);

// Gece: köylülerin çoğu içeride (koyluBM.getVisibleAt)
saatTest = 22.0;
khMasa.guncelle(0.6, yakinKam, 1.0);
const koyluBM = khMasa.grup.getObjectByName('kh_koylu');
let geceGorunen = 0;
if (koyluBM) {
  for (let i = 0; i < koyluBM.instanceCount; i++) if (koyluBM.getVisibleAt(i)) geceGorunen++;
}
kontrol(geceGorunen <= 1 && geceGorunen < khMasa.bilgi.koylu, `Gece köylülerin çoğu içeride (görünen ${geceGorunen}/${khMasa.bilgi.koylu})`);

// Yiğityatağı (sahalı köy) kontrolü
if (yigitHam) {
  const yGirdi = girdiHazirla(yigitHam);
  const khYigit = koyHayatiKur(yGirdi, duzZemin, THREE, {
    mobil: false, yolMu: yolTestiKur(yGirdi.yollar), binaMi: binaTestiKur(yGirdi.binalar),
  });
  kontrol(khYigit.bilgi.cizim <= 6 && khYigit.bilgi.sureMs <= 40, `Yiğityatağı (sahalı): ${khYigit.bilgi.cizim} çizim, ${khYigit.bilgi.sureMs} ms`);
  khYigit.dispose();
}

khMasa.dispose();
khMobil.dispose();
koyHayatiGeceAyarla(null);

// ---------------- 2) EDGE + PLAYWRIGHT GÖRSEL DOĞRULAMA (KARABULAK GÜNDÜZ & GECE) ----------------
console.log('\n=== 2) Edge + Playwright Karabulak gündüz & gece görüntüleri ===');
const PORT = 8098;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici;

try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(150);
  }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });

  async function cekimYap(etiket, sorgu, cekimler) {
    const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    const sayfaHatalari = [];
    sayfa.on('pageerror', (e) => sayfaHatalari.push(e.message));
    await sayfa.goto(`http://localhost:${PORT}/${sorgu}`);
    await sayfa.waitForSelector('#menuBasla', { timeout: 90000 });
    await sayfa.click('#menuBasla');
    await bekle(700);
    await sayfa.evaluate(() => window.__oyun.koyYukle());
    await sayfa.evaluate(() => window.__oyun.koyGit('Karabulak', 'yaya'));
    await bekle(1500);

    // koyler.js henüz bağlamadıysa test sahnesine koyHayatiKur'u canlı ekle (bağlıysa mevcut olanı kullan)
    const bilgi = await sayfa.evaluate(async (geceMi) => {
      let varMi = null;
      window.__sahne.traverse((o) => { if (o.name === 'koy_hayati_Karabulak') varMi = o; });
      if (varMi?.userData?.bilgi) return { bagli: true, ...varMi.userData.bilgi };

      const THREE = await import('./lib/three.module.js');
      const { koyHayatiKur, koyHayatiGeceAyarla } = await import('./koy-hayati.js');
      const veri = await fetch('./veri/koyler.json').then((r) => r.json());
      const k = veri.koyler.find((q) => q.ad === 'Karabulak');
      const yakinYollar = veri.yollar
        .filter((y) => y.n.some(([x, z]) => Math.hypot(x - k.x, z - k.z) < 900))
        .map((y) => y.n);
      // Önce köy merkezine yaklaş ki Karabulak'ın ince 20 m karoları tam yüklensin
      window.__oyun.testGit(k.x, k.z, 'yaya');
      const HB = 24, bKova = new Map();
      for (const b of k.binalar) {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        const q = [x0, x1, z0, z1];
        for (let i = Math.floor(x0 / HB); i <= Math.floor(x1 / HB); i++) for (let j = Math.floor(z0 / HB); j <= Math.floor(z1 / HB); j++) {
          const an = i * 65536 + j; let l = bKova.get(an); if (!l) { l = []; bKova.set(an, l); } l.push(q);
        }
      }
      const binaMi = (x, z) => {
        const l = bKova.get(Math.floor(x / HB) * 65536 + Math.floor(z / HB));
        if (!l) return false;
        for (let i = 0; i < l.length; i++) { const q = l[i]; if (x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3]) return true; }
        return false;
      };
      const HY = 32, yKova = new Map();
      for (const n of yakinYollar) for (let i = 0; i < n.length - 1; i++) {
        const ax = n[i][0], az = n[i][1], bx = n[i + 1][0], bz = n[i + 1][1], s = [ax, az, bx, bz];
        for (let ix = Math.floor((Math.min(ax, bx) - 4) / HY); ix <= Math.floor((Math.max(ax, bx) + 4) / HY); ix++)
          for (let iz = Math.floor((Math.min(az, bz) - 4) / HY); iz <= Math.floor((Math.max(az, bz) + 4) / HY); iz++) {
            const an = ix * 65536 + iz; let l = yKova.get(an); if (!l) { l = []; yKova.set(an, l); } l.push(s);
          }
      }
      const yolMu = (x, z) => {
        const l = yKova.get(Math.floor(x / HY) * 65536 + Math.floor(z / HY));
        if (!l) return false;
        for (let i = 0; i < l.length; i++) {
          const [ax, az, bx, bz] = l[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
          const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
          if (Math.hypot(ax + ex * t - x, az + ez * t - z) < 3.6) return true;
        }
        return false;
      };
      const girdi = {
        ad: k.ad, x: k.x, z: k.z, yollar: yakinYollar,
        binalar: k.binalar.map((b, i) => ({ id: k.id + ':' + i, taban: b.p, tur: b.tur })),
        cesme: k.cesme?.length ? k.cesme : [[k.x + 12, k.z + 8]],
        mezarlik: k.mezarlik ?? [], saha: k.saha ?? [],
      };
      // Kamera yakınındaki köy karolarını yüklemek için testGit ile sürü merkezine yaklaşacağız
      const kh = koyHayatiKur(girdi, window.__zemin, THREE, { mobil: false, yolMu, binaMi });
      if (geceMi) koyHayatiGeceAyarla(1.0);
      else koyHayatiGeceAyarla(0.0);
      window.__sahne.add(kh.grup);
      window.__khTest = kh;
      // Canlı canlandırma döngüsü
      let son = performance.now();
      const dongu = (simdi) => {
        const dt = Math.min(0.05, (simdi - son) / 1000);
        son = simdi;
        const kPos = window.__khKam ?? { position: { x: k.x, z: k.z } };
        kh.guncelle(dt, kPos, geceMi ? 1.0 : 0.0);
        if (window.__khTest === kh) requestAnimationFrame(dongu);
      };
      requestAnimationFrame(dongu);
      return { bagli: false, ...kh.bilgi };
    }, etiket === 'gece');

    console.log(`  [${etiket}] bilgi:`, { bagli: bilgi.bagli, cizim: bilgi.cizim, sureMs: bilgi.sureMs, koyun: bilgi.koyun, inek: bilgi.inek, tavuk: bilgi.tavuk, kaz: bilgi.kaz, esek: bilgi.esek, kopek: bilgi.kopek, koylu: bilgi.koylu });

    for (const c of cekimler) {
      const hedef = c.hedefAl(bilgi);
      if (!hedef) continue;
      const [hx, hz] = hedef;
      // Önce o bölgeye yaklaş ki köy yapıları ve karoları tam yüklensin
      await sayfa.evaluate(({ hx, hz, dx, dz, dy, egim }) => {
        window.__oyun.testGit(hx + dx, hz + dz, 'yaya');
        const cx = hx + dx, cz = hz + dz;
        const cy = window.__zemin.y(cx, cz) + dy;
        const hy = window.__zemin.y(hx, hz) + 0.9;
        // ornek.js: fotoKamera fx = sin(yon)*cos(egim), fy = sin(egim), fz = cos(yon)*cos(egim)
        const vx = hx - cx, vz = hz - cz, d = Math.hypot(vx, vz) || 1;
        const yon = Math.atan2(vx, vz);
        const eg = egim ?? Math.atan2(hy - cy, d);
        window.__khKam = { position: { x: cx, y: cy, z: cz } };
        window.__oyun.fotoKamera(cx, cy, cz, yon, eg);
      }, { hx, hz, dx: c.dx, dz: c.dz, dy: c.dy, egim: c.egim });
      await bekle(1200);
      const dosya = path.join(CIK, c.dosya);
      await sayfa.screenshot({ path: dosya });
      console.log(`  [${etiket}] çekildi → ${path.relative(KOK, dosya)}`);
    }

    kontrol(sayfaHatalari.length === 0, `[${etiket}] sayfa hatası yok (${sayfaHatalari.join('; ') || '0'})`);
    await sayfa.close();
  }

  await cekimYap('gunduz', '?saat=15', [
    { dosya: 'hayat-gunduz.png', hedefAl: (b) => b.suruMerkez, dx: 11, dz: 12, dy: 3.6 },
    { dosya: 'hayat-avlu.png', hedefAl: (b) => b.sahaMerkez ?? b.avluKonum, dx: 7.5, dz: 8.5, dy: 4.2 },
    { dosya: 'hayat-inek.png', hedefAl: (b) => b.inekKonum, dx: 7.0, dz: 7.0, dy: 2.5 },
    { dosya: 'hayat-esek.png', hedefAl: (b) => b.esekKonum ?? b.yasliKonum, dx: 5.5, dz: 5.5, dy: 2.2 },
  ]);
  await cekimYap('gece', '?saat=22', [
    { dosya: 'hayat-gece.png', hedefAl: (b) => b.suruMerkez, dx: 11, dz: 12, dy: 3.6 },
  ]);
} finally {
  await tarayici?.close().catch(() => {});
  sunucu.kill();
}

console.log('\n' + (hatalar.length ? `TOPLAM: ${hatalar.length} HATA` : 'TOPLAM: hata yok'));
process.exit(hatalar.length ? 1 : 0);
