// Gerçekçi karakter birim + bütçe + görsel doğrulama betiği (Görev AI / #67).
// Kullanım: node araclar/karakter-dene.mjs
// Çıktılar: ciktilar/karakter/{12-durma,12-yurume,12-kosma,yuzler-yakin,mobil-12}.png
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { karakterOlustur } from '../ornek/karakter.js';

const KOK = path.join(import.meta.dirname, '..');
const CIK = path.join(KOK, 'ciktilar', 'karakter');
fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const hatalar = [];
const kontrol = (kosul, mesaj) => {
  if (!kosul) { hatalar.push(mesaj); console.error('  HATA:', mesaj); }
  else console.log('  OK  :', mesaj);
};

// 12 özgün Doğubayazıt karakter profili
const ONIKI = [
  { ad: 'Köylü yaşlı (kasket/şalvar)', tohum: 101, cinsiyet: 'erkek', yas: 'yasli', giyim: 'koylu' },
  { ad: 'Köylü kadın (yazma/şalvar)', tohum: 204, cinsiyet: 'kadin', yas: 'genc', giyim: 'koylu', yazma: true },
  { ad: 'Kasaba erkek (ceket)', tohum: 309, cinsiyet: 'erkek', yas: 'genc', giyim: 'kasaba' },
  { ad: 'Kasaba kadın (yazma/etek)', tohum: 412, cinsiyet: 'kadin', yas: 'yasli', giyim: 'kasaba', yazma: true },
  { ad: 'Şantiye işçisi (baret/yelek)', tohum: 515, cinsiyet: 'erkek', yas: 'genc', giyim: 'isci' },
  { ad: 'Dağcı kadın (mont/bere/çanta)', tohum: 618, cinsiyet: 'kadin', yas: 'genc', giyim: 'dagci' },
  { ad: 'Dağcı erkek (bere/çanta)', tohum: 721, cinsiyet: 'erkek', yas: 'genc', giyim: 'dagci' },
  { ad: 'Turist erkek (şapka/kamera)', tohum: 824, cinsiyet: 'erkek', yas: 'genc', giyim: 'turist' },
  { ad: 'Turist kadın (saç/çanta/kamera)', tohum: 927, cinsiyet: 'kadin', yas: 'genc', giyim: 'turist', yazma: false },
  { ad: 'Köylü erkek (kasket/yelek)', tohum: 1030, cinsiyet: 'erkek', yas: 'genc', giyim: 'koylu' },
  { ad: 'Kız çocuk (kazak)', tohum: 1133, cinsiyet: 'kadin', yas: 'cocuk', giyim: 'kasaba' },
  { ad: 'Erkek çocuk (eşofman)', tohum: 1236, cinsiyet: 'erkek', yas: 'cocuk', giyim: 'koylu' },
];

console.log('=== 1) Node birim, bütçe ve canlandırma testleri ===');
const malzemeler = new Set();
let maxMasaUcgen = 0, maxMobilUcgen = 0, maxCizim = 0, nanSay = 0;

for (const p of ONIKI) {
  const kM = karakterOlustur(p.tohum, { cinsiyet: p.cinsiyet, yas: p.yas, giyim: p.giyim, mobil: false });
  const kT = karakterOlustur(p.tohum, { cinsiyet: p.cinsiyet, yas: p.yas, giyim: p.giyim, mobil: true });
  let dc = 0;
  kM.grup.traverse((o) => {
    if (o.isMesh) {
      dc++;
      malzemeler.add(o.material);
      const pos = o.geometry?.attributes?.position?.array;
      if (pos) for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i])) nanSay++;
    }
  });
  kT.grup.traverse((o) => { if (o.isMesh) malzemeler.add(o.material); });
  maxCizim = Math.max(maxCizim, dc);
  maxMasaUcgen = Math.max(maxMasaUcgen, kM.ozellikler.ucgen);
  maxMobilUcgen = Math.max(maxMobilUcgen, kT.ozellikler.ucgen);
}

kontrol(maxCizim <= 2, `Karakter başına çizim ≤ 2 (ölçülen: ${maxCizim})`);
kontrol(malzemeler.size === 1, `Bütün karakterler tek ortak malzeme paylaşıyor (${malzemeler.size})`);
kontrol(maxMasaUcgen <= 4000, `Masaüstü üçgen ≤ 4.000 (en yüksek: ${maxMasaUcgen})`);
kontrol(maxMobilUcgen <= 1800, `Mobil üçgen ≤ 1.800 (en yüksek: ${maxMobilUcgen})`);
kontrol(nanSay === 0, `Geometride 0 NaN (bulunan: ${nanSay})`);

// Rastgele 30 tohumda dengeli erkek/kadın ve yaş dağılımı + boy aralığı
let erkekSay = 0, kadinSay = 0, yetiskinDisi = 0;
for (let i = 0; i < 30; i++) {
  const k = karakterOlustur(5000 + i * 73);
  if (k.ozellikler.cinsiyet === 'erkek') erkekSay++; else kadinSay++;
  if (k.ozellikler.yas !== 'cocuk' && (k.ozellikler.boy < 1.55 || k.ozellikler.boy > 1.90)) yetiskinDisi++;
}
kontrol(erkekSay >= 8 && kadinSay >= 8, `Dengeli cinsiyet dağılımı (${erkekSay} erkek, ${kadinSay} kadın)`);
kontrol(yetiskinDisi === 0, `Yetişkin boyu 1,55–1,90 m aralığında (dışında: ${yetiskinDisi})`);

// Tüm canlandırma kipleri + adım çağrısı testi
const testK = karakterOlustur(99);
let adimSay = 0;
for (let i = 0; i < 30; i++) testK.animasyon(0.05, { hiz: 2.1, adimCb: () => adimSay++ });
testK.animasyon(0.05, { hiz: 5.0, kosuyor: true });
testK.animasyon(0.05, { hiz: 0 });
testK.animasyon(0.05, { elSalla: true });
testK.animasyon(0.05, { binici: true, kosuyor: true });
testK.animasyon(0.05, { oturuyor: true });
testK.animasyon(0.05, { havada: true });
kontrol(adimSay >= 2, `Yürüyüş adım geri çağrısı çalıştı (${adimSay} adım)`);

// ---------------- 2) EDGE + PLAYWRIGHT STÜDYO ÇEKİMLERİ ----------------
console.log('\n=== 2) Edge + Playwright 12 karakter durma/yürüme/koşma, yakın yüzler ve mobil ===');
const PORT = 8099;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici;

try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(150);
  }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });

  async function studiyoCek(viewport, mobilMi, cekimler) {
    const sayfa = await tarayici.newPage({ viewport });
    const sayfaHatalari = [];
    sayfa.on('pageerror', (e) => sayfaHatalari.push(e.message));
    // Sunucu kökeninde hafif bir boş belge açıp doğrudan ornek/karakter.js ve Three.js yükle
    await sayfa.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
    await sayfa.setContent(`<!doctype html><html><body style="margin:0;overflow:hidden;background:#c8d8e6"><canvas id="c" style="display:block;width:100vw;height:100vh"></canvas></body></html>`);

    const rapor = await sayfa.evaluate(async ({ profiller, mobilMi }) => {
      const THREE = await import('./lib/three.module.js');
      const { karakterOlustur } = await import('./karakter.js');
      const canvas = document.getElementById('c');
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;

      const sahne = new THREE.Scene();
      sahne.background = new THREE.Color('#c7d8e8');
      const kam = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);

      // Doğal gün ışığı (güneş + gök/yer yarı küre + yumuşak dolgu)
      const hemi = new THREE.HemisphereLight('#dfeeff', '#9c8c72', 1.15);
      sahne.add(hemi);
      const gunes = new THREE.DirectionalLight('#fff4df', 2.0);
      gunes.position.set(6, 11, 8);
      gunes.castShadow = true;
      gunes.shadow.mapSize.set(2048, 2048);
      gunes.shadow.camera.left = -9; gunes.shadow.camera.right = 9;
      gunes.shadow.camera.top = 5; gunes.shadow.camera.bottom = -5;
      sahne.add(gunes);
      const dolgu = new THREE.DirectionalLight('#bdd6f0', 0.45);
      dolgu.position.set(-7, 4, -5);
      sahne.add(dolgu);

      // Toprak/taş stüdyo zemini
      const zeminM = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 20).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#c4b89f', roughness: 0.95 })
      );
      zeminM.receiveShadow = true;
      sahne.add(zeminM);

      const karlar = [];
      for (let i = 0; i < profiller.length; i++) {
        const p = profiller[i];
        const k = karakterOlustur(p.tohum, { cinsiyet: p.cinsiyet, yas: p.yas, giyim: p.giyim, ...(p.yazma !== undefined ? { yazma: p.yazma } : {}), mobil: mobilMi });
        const x = (i - (profiller.length - 1) / 2) * 1.05;
        k.grup.position.set(x, 0, 0);
        sahne.add(k.grup);
        karlar.push({ k, p, x });
      }

      window.__studiyo = {
        poz(kip, kamPos, bakPos, aciY = 0) {
          karlar.forEach(({ k }, i) => {
            k.grup.rotation.y = aciY;
            if (kip === 'durma') {
              k.animasyon(0.3, { hiz: 0 });
            } else if (kip === 'yurume') {
              for (let s = 0; s < 7 + (i % 5); s++) k.animasyon(0.08, { hiz: 2.2, kosuyor: false });
            } else if (kip === 'kosma') {
              if (i === 10) k.animasyon(0.1, { oturuyor: true });
              else if (i === 11) k.animasyon(0.1, { elSalla: true });
              else for (let s = 0; s < 4 + (i % 3); s++) k.animasyon(0.06, { hiz: 4.8, kosuyor: true });
            } else if (kip === 'yuz') {
              k.grup.rotation.y = (i % 2 === 0 ? 0.16 : -0.16);
              k.animasyon(0.1, { hiz: 0 });
            }
          });
          kam.position.set(...kamPos);
          kam.lookAt(...bakPos);
          renderer.render(sahne, kam);
          return {
            cizim: renderer.info.render.calls,
            ucgen: renderer.info.render.triangles,
            program: renderer.info.programs?.length ?? 0,
          };
        },
      };
      return { adet: karlar.length };
    }, { profiller: ONIKI, mobilMi });

    for (const c of cekimler) {
      const info = await sayfa.evaluate(({ kip, kamPos, bakPos, aciY }) => window.__studiyo.poz(kip, kamPos, bakPos, aciY), c);
      await bekle(120);
      const dosya = path.join(CIK, c.dosya);
      await sayfa.screenshot({ path: dosya });
      console.log(`  çekildi → ${path.relative(KOK, dosya)} · ${info.cizim} çizim · ${info.ucgen} üçgen`);
      if (c.kontrolCizim) {
        // 12 karakter + 1 zemin = 13 çizim!
        kontrol(info.cizim <= 26, `${c.dosya}: 12 karakter toplam çizim ≤ 26 (gerçek: ${info.cizim})`);
      }
    }
    kontrol(sayfaHatalari.length === 0, `[${mobilMi ? 'mobil' : 'masaüstü'}] sayfa hatası yok (${sayfaHatalari.join('; ') || '0'})`);
    await sayfa.close();
  }

  await studiyoCek({ width: 1440, height: 720 }, false, [
    { dosya: '12-durma.png', kip: 'durma', kamPos: [0, 1.35, 11.2], bakPos: [0, 0.92, 0], aciY: 0.12, kontrolCizim: true },
    { dosya: '12-yurume.png', kip: 'yurume', kamPos: [4.2, 1.45, 10.6], bakPos: [0, 0.90, 0], aciY: 0.52 },
    { dosya: '12-kosma.png', kip: 'kosma', kamPos: [-4.0, 1.45, 10.8], bakPos: [0, 0.90, 0], aciY: -0.48 },
    { dosya: 'yuzler-yakin.png', kip: 'yuz', kamPos: [-3.2, 1.56, 3.6], bakPos: [-3.2, 1.48, 0], aciY: 0.0 },
    { dosya: 'yuzler-yakin-2.png', kip: 'yuz', kamPos: [2.2, 1.54, 3.8], bakPos: [2.2, 1.46, 0], aciY: 0.0 },
  ]);

  await studiyoCek({ width: 844, height: 390 }, true, [
    { dosya: 'mobil-12.png', kip: 'durma', kamPos: [0, 1.35, 10.8], bakPos: [0, 0.92, 0], aciY: 0.14, kontrolCizim: true },
  ]);
} finally {
  await tarayici?.close().catch(() => {});
  sunucu.kill();
}

console.log('\n' + (hatalar.length ? `TOPLAM: ${hatalar.length} HATA` : 'TOPLAM: hata yok'));
process.exit(hatalar.length ? 1 : 0);
