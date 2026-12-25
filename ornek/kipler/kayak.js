// Kayak kipi: Ağrı Dağı'nda 3.900 m üstü karlı yamaçta "F · Kayak tak" ile başlar.
// Eğime göre yerçekimi + kenar tutunması + A/D dönüş + S kar sapanı freni + Space sıçrama +
// arkadan kar tozu parçacıkları (Points) + kayakçı duruşu. Kar dışına çıkınca durur.
import * as THREE from '../lib/three.module.js';
import { AYAR } from '../sahne.js';
import { KAR_SINIR_Y } from '../dag.js';
import { Parca } from '../gezi-parca.js';
import { kayakciKur } from '../gezi-surucu.js';
import { govdeIlerle, govdeDon, onden, dolanKur } from '../govde-engel.js'; // kayaların içinden geçmesin

const GOVDE = [0.75, 0.1, -0.55], GOVDE_R = 0.32, dolan = dolanKur(); // kayaya çarpan noktalar: kayak burnu, gövde, kayak kuyruğu (m) ve yarı en

const KAMERALAR = [
  { geri: 6.0, yuk: 2.5, bakYuk: 1.35 },
  { geri: 10.5, yuk: 4.2, bakYuk: 1.45 },
];

// Kayak takımı: beli ince, burnu kalkık kayaklar, bağlama, kayak botları ve batonlar. Kayak başına 1, baton başına 1 çizim (toplam 4).
//   batonlar elde tutulduğu yerden (tutamak) döner; yerini ve yönünü gezi-surucu.js'teki kayakçı duruşu verir
export function kayakTakimiOlustur() {
  const grup = new THREE.Group(); grup.name = 'kayak_takimi'; grup.rotation.order = 'YXZ';
  const M = AYAR.mobil ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.05 });
  const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ag = (P, ad) => { const g = P.geometri(); g.deleteAttribute('uv'); const m = new THREE.Mesh(g, M); m.name = ad; m.castShadow = true; return m; }, sg = AYAR.mobil ? 7 : 12;
  const kayaklar = [1, -1].map((s) => {
    const P = new Parca(), n = AYAR.mobil ? 14 : 26, KIRMIZI = '#c1261b', BEYAZ = '#f3f3f0', LACI = '#17294a';
    const kes = (t) => { const z = -0.8 + 1.8 * t, w = (0.037 + 0.017 * smo(0.35, 0.86, t) + 0.01 * smo(0.35, 0.0, t)) * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.max(0, (t - 0.9) / 0.1), 2))) * Math.sqrt(Math.max(0.3, 1 - Math.pow(Math.max(0, (0.04 - t) / 0.05), 2))), y = 0.14 * Math.pow(Math.max(0, (z - 0.72) / 0.28), 1.8) + 0.018 * Math.pow(Math.max(0, (-0.7 - z) / 0.1), 2), h = 0.011 + 0.013 * Math.sin(Math.PI * Math.min(1, t * 1.06)); return [z, w, y, h]; };
    const yuz = (f, renk, ters) => P.yuzey(n, 2, (i, j, u) => { const t = i / (n - 1), [z, w, y, h] = kes(t); return { p: f(z, w, y, h, u), c: renk(t) }; }, { ters }), ust = (t) => (t > 0.93 ? LACI : t > 0.8 ? KIRMIZI : t > 0.74 ? BEYAZ : t > 0.7 ? LACI : t > 0.3 ? KIRMIZI : t > 0.25 ? BEYAZ : LACI);
    yuz((z, w, y, h, u) => [(u * 2 - 1) * w, y + h, z], ust, true); yuz((z, w, y, h, u) => [(u * 2 - 1) * w, y, z], () => '#1a1c20', false); for (const k of [1, -1]) yuz((z, w, y, h, u) => [k * w, y + h * u, z], () => '#b9bfc6', k < 0);
    // bağlama ve bot
    P.kutu(0, 0.036, 0.0, 0.07, 0.022, 0.46, '#22252a', 7, { pah: 0.006 }); P.kutu(0, 0.066, 0.2, 0.074, 0.05, 0.085, '#c1261b', 7, { pah: 0.014 }); P.kutu(0, 0.075, -0.2, 0.068, 0.07, 0.1, '#23262b', 7, { pah: 0.014 }); P.kutu(0, 0.125, -0.235, 0.034, 0.028, 0.1, '#c1261b', 7, { rx: 0.35, pah: 0.008 });
    P.kutu(0, 0.058, 0.0, 0.074, 0.028, 0.33, '#17181b', 7, { pah: 0.008 }); P.yuzey(AYAR.mobil ? 6 : 10, sg + 1, (i, j, u, v) => { const a = -u * Math.PI * 2, z0 = 0.195 - 0.365 * v, w = 0.058 * Math.pow(Math.sin(Math.PI * (0.07 + 0.86 * v)), 0.35), h = 0.075 + 0.05 * smo(0.12, 0.62, v); return { p: [Math.cos(a) * w, 0.07 + h * 0.5 + Math.sin(a) * h * 0.62, z0], c: v < 0.16 ? '#23262b' : '#eceae4' }; }, { kapali: true });
    P.boru([[0, 0.12, -0.05], [0, 0.19, -0.022], [0, 0.28, 0.02], [0, 0.375, 0.066]], (t) => 0.075 + 0.011 * t, '#eceae4', { seg: sg, bas: [1, 1.16], ust: [0, 0, 1], renkF: (t) => (t > 0.9 ? '#23262b' : t > 0.3 ? '#eceae4' : '#c1261b') }); for (const [y, z] of [[0.24, 0.075], [0.31, 0.108], [0.145, 0.09], [0.13, 0.135]]) P.kutu(s * 0.052, y, z - 0.03, 0.03, 0.014, 0.07, '#9aa0a6', 7, { pah: 0.004, ry: s * 0.5 });
    const m = ag(P, 'kayak'); m.position.set(s * 0.135, 0, 0); grup.add(m); return m;
  });
  const bg = (() => { const P = new Parca(); P.boru([[0, 0.065, 0], [0, -0.075, 0]], (t) => 0.0165 + 0.004 * Math.sin(t * 9), '#1b1d21', { seg: sg }); P.kure(0, 0.07, 0, 0.021, '#c1261b', { seg: sg }); P.boru([[0, -0.075, 0], [0, -0.55, 0], [0, -1.08, 0]], (t) => 0.0092 - 0.003 * t, '#d9dde1', { seg: 7, renkF: (t) => (t < 0.3 ? '#c1261b' : '#d9dde1') }); P.boru([[0, -1.0, 0], [0, -1.012, 0]], 0.046, '#1b1d21', { seg: sg }); P.boru(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [0.012 + Math.cos(a) * 0.03, 0.02 + Math.sin(a) * 0.06, -0.03]; }), 0.005, '#1b1d21', { seg: 4 }); const g = P.geometri(); g.deleteAttribute('uv'); return g; })();
  const batonlar = [1, -1].map((s) => { const m = new THREE.Mesh(bg, M); m.name = 'baton'; m.castShadow = true; m.position.set(s * 0.37, 0.93, 0.36); m.rotation.x = 0.55; grup.add(m); return m; });
  return { grup, kayaklar, batonlar };
}

// Karda kalan kayak izi: iki ince oluk; halka tampon, tek çizim. Kenara basınca ve frende genişler.
export function kayakIziOlustur(adet = AYAR.mobil ? 220 : 520) {
  const P = new Float32Array(adet * 12), N = new Float32Array(adet * 12), C = new Float32Array(adet * 16), I = new Uint16Array(adet * 6); for (let i = 0; i < adet; i++) { I.set([0, 2, 1, 1, 2, 3].map((k) => i * 4 + k), i * 6); for (let k = 0; k < 4; k++) N[i * 12 + k * 3 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 })); m.name = 'kayak_izi'; m.frustumCulled = false; m.renderOrder = 2; m.receiveShadow = true;
  let bas = 0; const son = [null, null];
  return { mesh: m, kes() { son[0] = son[1] = null; }, sifirla() { P.fill(0); C.fill(0); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; son[0] = son[1] = null; },
    // i: kayak (0/1); (x, z): kayağın altı; (nx, nz): yana birim yön; en: iz eni (m); koyu: 0..1
    ekle(i, x, z, nx, nz, en, koyu, y) { const e = en / 2, a = [x - nx * e, 0, z - nz * e], b = [x + nx * e, 0, z + nz * e]; a[1] = y(a[0], a[2]) + 0.035; b[1] = y(b[0], b[2]) + 0.035; const o = son[i]; if (o && Math.hypot(x - o.x, z - o.z) < 0.55) return; if (o && Math.hypot(x - o.x, z - o.z) < 4) { const k = bas * 12, c = bas * 16; P.set([...o.a, ...o.b, ...a, ...b], k); for (let q = 0; q < 4; q++) C.set([0.66, 0.76, 0.89, q < 2 ? o.k : koyu], c + q * 4); bas = (bas + 1) % adet; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } son[i] = { x, z, a, b, k: koyu }; } };
}

// Arkadan savrulan kar tozu parçacıkları (Points, hafif sabit havuz; başlangıçta ön-ısınmalı → ilk kayakta 2 sn donma olmaz!)
export function karTozuOlustur(adet = 110) {
  const pos = new Float32Array(adet * 3);
  const vel = new Float32Array(adet * 3);
  const omur = new Float32Array(adet);
  for (let i = 0; i < adet; i++) pos[i * 3 + 1] = -9999;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  let tozTex = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 32;
    const cx = cv.getContext('2d');
    const gr = cx.createRadialGradient(16, 16, 2, 16, 16, 15);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.55, 'rgba(225,238,250,0.55)');
    gr.addColorStop(1, 'rgba(225,238,250,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
    tozTex = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.PointsMaterial({ color: '#e6f2fc', map: tozTex, size: 0.72, transparent: true, opacity: 0.82, depthWrite: false });
  const points = new THREE.Points(geo, m);
  points.frustumCulled = false;
  points.visible = true; // ilk compileAsync / sahne karesinde gölgelendirici önceden derlensin (noktalar -9999'da görünmez)
  let sira = 0;
  let aktifMi = false;

  return {
    points,
    sifirla() {
      omur.fill(0);
      for (let i = 0; i < adet; i++) pos[i * 3 + 1] = -9999;
      geo.attributes.position.needsUpdate = true;
      aktifMi = false;
    },
    yay(x, y, z, vx, vy, vz, say = 3) {
      aktifMi = true;
      for (let k = 0; k < say; k++) {
        const i = sira;
        sira = (sira + 1) % adet;
        pos[i * 3] = x + (Math.random() - 0.5) * 0.45;
        pos[i * 3 + 1] = y + 0.08 + Math.random() * 0.18;
        pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.45;
        vel[i * 3] = vx + (Math.random() - 0.5) * 2.2;
        vel[i * 3 + 1] = vy + 0.9 + Math.random() * 1.4;
        vel[i * 3 + 2] = vz + (Math.random() - 0.5) * 2.2;
        omur[i] = 0.45 + Math.random() * 0.45;
      }
    },
    guncelle(dt) {
      if (!aktifMi) return;
      let canli = 0;
      for (let i = 0; i < adet; i++) {
        if (omur[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
        omur[i] -= dt;
        vel[i * 3 + 1] -= 3.8 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        canli++;
      }
      geo.attributes.position.needsUpdate = true;
      if (canli === 0) aktifMi = false;
    },
  };
}

export function kayakKipiKur(ctx) {
  const { sahne, etkilesim } = ctx;
  const takim = kayakTakimiOlustur();
  takim.grup.visible = false;
  sahne.add(takim.grup);
  const kayakci = kayakciKur(takim), iz = kayakIziOlustur();
  sahne.add(iz.mesh);

  const toz = karTozuOlustur(140);
  sahne.add(toz.points);

  // 3.900 m üstü karlı yamaçta "F · Kayak tak"
  etkilesim.ekle({
    id: 'kayak-tak',
    x: (c) => c.kip.konum().x + 3.5, // yeri oyuncunun kendisi olursa yakındaki zirve defteri, kamp ateşi hiç seçilemez (agridagi)
    z: (c) => c.kip.konum().z,
    r: 10,
    yazi: (c) => (c.ekonomi && !c.ekonomi.isAcikMi('kayak') ? `F · Kayak takımı (${c.ekonomi.fiyat('kayak').toLocaleString('tr-TR')} ₺)` : 'F · Kayak tak'),
    kosul: (c) => c.kip.aktifAd === 'yaya' && c.kip.konum().y >= KAR_SINIR_Y && c.zemin.izgara(c.kip.konum().x, c.kip.konum().z).ad === 'dag',
    eylem: (c) => {
      if (c.ekonomi && !c.ekonomi.kilitBildir('kayak')) return; // kayak takımı satın alınmadan takılmaz
      const k = c.kip.konum();
      c.kip.gec('kayak', { x: k.x, z: k.z, yon: k.yon });
    },
  });

  // Kayak kipindeyken "F · Kayağı çıkar"
  etkilesim.ekle({
    id: 'kayak-cikar',
    x: (c) => c.kip.konum().x,
    z: (c) => c.kip.konum().z,
    r: 10,
    yazi: 'F · Kayağı çıkar',
    kosul: (c) => c.kip.aktifAd === 'kayak',
    eylem: (c) => c.kip.gec('yaya', { x, z, yon }),
  });

  let x = 0, y = 0, z = 0, yon = 0, vx = 0, vz = 0, vy = 0, havada = false, tirman = 0;
  let yatis = 0, kamYon = 0, kamEgim = 0.24, kameraKipi = 0, ilkKare = true, kamPos = null;
  const yuzey = (c, px, pz) => (c.zemin.yuzeyY ? c.zemin.yuzeyY(px, pz) : c.zemin.y(px, pz));

  return {
    ad: 'kayak',
    takim,
    toz,

    gir(c, veri) {
      x = veri?.x ?? 14223;
      z = veri?.z ?? -19210;
      y = yuzey(c, x, z);
      // Yokuş aşağı yönü bul (ilk hız başlangıcı doğal olsun)
      const gx = (c.zemin.y(x + 4, z) - c.zemin.y(x - 4, z)) / 8;
      const gz = (c.zemin.y(x, z + 4) - c.zemin.y(x, z - 4)) / 8;
      yon = Math.hypot(gx, gz) > 0.05 ? Math.atan2(-gx, -gz) : (veri?.yon ?? 0);
      vx = Math.sin(yon) * 1.8;
      vz = Math.cos(yon) * 1.8;
      vy = 0; havada = false; yatis = 0; tirman = 0;
      kamYon = yon; kamEgim = 0.24; ilkKare = true;
      takim.grup.visible = true;
      toz.sifirla(); iz.kes();

      const kar = c.yaya?.karakter;
      if (kar) kar.grup.visible = true;

      c.hud.ipucuAyarla(
        '<kbd>A</kbd><kbd>D</kbd> dönüş · <kbd>W</kbd> hızlan · <kbd>S</kbd> kar sapanı fren · <kbd>Boşluk</kbd> sıçra<br>' +
        '<kbd>Fare</kbd> kamera · <kbd>C</kbd> açı · <kbd>F</kbd> kayağı çıkar · <kbd>H</kbd> harita',
      );
    },

    cik(c) {
      takim.grup.visible = false; kayakci.gizle();
      toz.sifirla(); iz.kes();
      c.ses.kaymaGuncelle(0);
      const kar = c.yaya?.karakter;
      if (kar) { kar.grup.visible = false; kar.grup.rotation.set(0, yon, 0); }
    },

    guncelle(c, dt) {
      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      if (g.fare.surukle) {
        kamYon -= g.fare.dx * 0.006;
        kamEgim = Math.max(-0.15, Math.min(0.95, kamEgim + g.fare.dy * 0.005));
      }

      const don = (g.basili.sol ? 1 : 0) - (g.basili.sag ? 1 : 0);
      const fren = !!g.basili.fren; // S = kar sapanı freni
      const egil = !!g.basili.gaz;  // W = öne eğil / hızlan

      // Dönüş ve kayakçı yana yatışı
      const hiz = Math.hypot(vx, vz);
      const donHiz = 1.65 + Math.min(0.75, hiz * 0.035);
      yon = govdeDon(c.engelIt, x, z, yon, yon + don * donHiz * dt, GOVDE, GOVDE_R);
      yatis += (don * Math.min(0.38, 0.14 + hiz * 0.012) - yatis) * Math.min(1, dt * 8);

      // Kar sapanı açısı (S basılıyken kayak burunları içeri kapanır)
      const sapanAci = fren ? 0.26 : 0;
      for (const [i, s] of [[0, 1], [1, -1]]) takim.kayaklar[i].position.x += (s * (fren ? 0.27 : egil && hiz > 5 ? 0.115 : 0.135) - takim.kayaklar[i].position.x) * Math.min(1, dt * 7); // frende açık, çömelince bitişik
      takim.kayaklar[0].rotation.y += (-sapanAci - takim.kayaklar[0].rotation.y) * Math.min(1, dt * 10);
      takim.kayaklar[1].rotation.y += (sapanAci - takim.kayaklar[1].rotation.y) * Math.min(1, dt * 10);

      const fx = Math.sin(yon), fz = Math.cos(yon);
      const rx = fz, rz = -fx;

      // Arazi eğimi (kar üstünde yerçekimi yokuş aşağı iter)
      const gx = (c.zemin.y(x + 4, z) - c.zemin.y(x - 4, z)) / 8;
      const gz = (c.zemin.y(x, z + 4) - c.zemin.y(x, z - 4)) / 8;
      const karda = y >= KAR_SINIR_Y - 30;

      // Kayaya dayanıp durunca kenar basarak birkaç adım atar: W ileri (yokuş yukarı da), S geri; taşlık çukurda kapalı kalmaz
      tirman = Math.max(0, tirman - dt);
      const adimla = tirman > 0 && hiz < 2.2 && (egil || fren);
      if (karda) {
        // Yamaç yerçekimi ivmesi
        if (!adimla) {
          vx += -gx * 9.81 * 0.92 * dt;
          vz += -gz * 9.81 * 0.92 * dt;
        }
        // W ile baton itişi (düzlükte hareket edebilsin)
        if (egil && hiz < 14) {
          vx += fx * 3.6 * dt;
          vz += fz * 3.6 * dt;
        }
        // İleri ve yanal bileşen ayrımı (kayak kenarları yanal kaymayı sönümler → carving!)
        let vIleri = vx * fx + vz * fz;
        let vYanal = vx * rx + vz * rz;
        vYanal *= Math.exp(-(fren ? 6.5 : 4.2) * dt);

        // Sürtünme + hava direnci + kar sapanı freni
        const surt = (fren ? 7.8 : egil ? 0.32 : 0.55) + 0.0085 * vIleri * vIleri;
        vIleri = Math.sign(vIleri) * Math.max(0, Math.abs(vIleri) - surt * dt);
        vIleri = Math.min(28, Math.max(-2, vIleri));

        vx = fx * vIleri + rx * vYanal;
        vz = fz * vIleri + rz * vYanal;
        if (adimla && fren && !egil) { vx = -fx * 1.2; vz = -fz * 1.2; }
      } else {
        // Kar dışına çıkınca güçlü kaya sürtünmesiyle durur
        vx *= Math.exp(-8.5 * dt);
        vz *= Math.exp(-8.5 * dt);
        if (Math.hypot(vx, vz) < 0.15) { vx = 0; vz = 0; }
      }

      // Konum güncelleme
      const e = govdeIlerle(c.engelIt, x, z, vx * dt, vz * dt, fx, fz, GOVDE, GOVDE_R, (px, pz) => (c.zemin.icinde ? c.zemin.icinde(px, pz, 55) : c.zemin.yakin.icinde(px, pz, 55)));
      x = e.x; z = e.z;
      if (don) dolan.birak(); else dolan.gec(dt);
      if (e.sinir) { vx *= -0.2; vz *= -0.2; }
      else if (e.carpti) { // kaya: içeri giden hız geri teper, yana giden kalır. Tuşa basılmıyorsa kayak burnu kayanın yanına, yokuş aşağıya döner (kayada asılı kalmaz)
        const vn = vx * e.nx + vz * e.nz, d = onden(fx, fz, e.nx, e.nz);
        if (hiz < 1.5) tirman = 3;
        if (vn < 0) { vx -= vn * e.nx * 1.25; vz -= vn * e.nz * 1.25; }
        if (vn < -3) { vx *= 0.7; vz *= 0.7; if (karda) toz.yay(x - e.nx * 0.5, y + 0.2, z - e.nz * 0.5, e.nx * 2.5, 1.6, e.nz * 2.5, 16); }
        if (don === 0) {
          const eski = yon, yukari = fx * gx + fz * gz > 0, yan = yukari ? (fx * gz - fz * gx > 0 ? 1 : -1) : d > 0.05 ? dolan.sec(fx, fz, e.nx, e.nz) : 0;
          yon = govdeDon(c.engelIt, x, z, eski, eski + yan * (yukari ? 1 : Math.min(1, d * 2)) * 1.8 * dt, GOVDE, GOVDE_R);
          if (yan && yon === eski) dolan.ters();
        }
      }

      // Sıçrama + zemin teması
      const zeminY = yuzey(c, x, z);
      if (!havada && g.tusuAldi('Space')) { vy = 5.2; havada = true; }
      if (havada) {
        vy -= 14.5 * dt;
        y += vy * dt;
        if (y <= zeminY) { y = zeminY; vy = 0; havada = false; }
      } else {
        y = zeminY;
      }

      // Yamaç eğimine göre kayakların öne/arkaya açısı
      const ileriEgim = Math.atan2(c.zemin.y(x + fx * 1.2, z + fz * 1.2) - c.zemin.y(x - fx * 1.2, z - fz * 1.2), 2.4);

      const yanEgim = Math.atan2(yuzey(c, x + rx * 0.7, z + rz * 0.7) - yuzey(c, x - rx * 0.7, z - rz * 0.7), 1.4);
      takim.grup.position.set(x, y, z);
      takim.grup.rotation.set(-ileriEgim, yon, (havada ? 0 : yanEgim * 0.85) - yatis * 0.9);
      const glb = kayakci.poz(dt, { yatis, comel: egil, fren, havada, hiz: Math.hypot(vx, vz) });

      const kar = c.yaya?.karakter;
      if (kar) {
        kar.grup.position.set(x, y + 0.04, z);
        // Kayakçı öne eğilmiş, dönüşte yana yatmış duruş
        kar.grup.rotation.set(0.15 - ileriEgim * 0.5, yon, -yatis);
        kar.animasyon(dt, { hiz: 0, havada });
        kar.grup.visible = !glb;
      }

      // Kar tozu parçacıkları ve kar kayma sesi
      const guncelHiz = Math.hypot(vx, vz);
      if (karda && !havada && guncelHiz > 2.2) {
        const siddet = Math.min(1, (guncelHiz / 20) * (fren || Math.abs(don) > 0 ? 1.35 : 0.65));
        const adet = fren || Math.abs(don) > 0 ? 4 : 2;
        toz.yay(x - fx * 0.7, y, z - fz * 0.7, -vx * 0.25 + rx * don * 2.4, 0.8, -vz * 0.25 + rz * don * 2.4, adet);
        c.ses.kaymaGuncelle(siddet * 0.65);
      } else {
        c.ses.kaymaGuncelle(0);
      }
      toz.guncelle(dt);
      if (karda && !havada && guncelHiz > 0.4) { const sr = Math.abs(don) * 0.05 + (fren ? 0.16 : 0); for (const i of [0, 1]) { const k = takim.kayaklar[i].position.x; iz.ekle(i, x + rx * k - fx * 0.5, z + rz * k - fz * 0.5, rx, rz, 0.1 + sr, 0.5 + 0.25 * Math.abs(don), (a, b) => yuzey(c, a, b)); } } else iz.kes();

      if (!g.fare.surukle) {
        let fark = yon - kamYon;
        fark = Math.atan2(Math.sin(fark), Math.cos(fark));
        kamYon += fark * Math.min(1, dt * 4.5);
      }
    },

    kamera(c, dt) {
      const { THREE: T, kamera } = c;
      const K = KAMERALAR[kameraKipi];
      const hiz = Math.hypot(vx, vz);
      const hedefFov = 60 + Math.min(12, hiz * 0.45);
      if (Math.abs(kamera.fov - hedefFov) > 0.05) {
        kamera.fov += (hedefFov - kamera.fov) * Math.min(1, dt * 5);
        kamera.updateProjectionMatrix();
      }
      const yatay = Math.cos(kamEgim) * K.geri;
      const hx = x - Math.sin(kamYon) * yatay;
      const hz = z - Math.cos(kamYon) * yatay;
      let hy = y + K.bakYuk + Math.sin(kamEgim) * K.geri + (K.yuk - K.bakYuk) * 0.35;
      hy = Math.max(hy, yuzey(c, hx, hz) + 0.9);
      if (!kamPos) kamPos = new T.Vector3(hx, hy, hz);
      if (ilkKare) { kamPos.set(hx, hy, hz); ilkKare = false; }
      else kamPos.lerp(new T.Vector3(hx, hy, hz), 1 - Math.exp(-dt * 9));
      kamPos.y = Math.max(kamPos.y, yuzey(c, kamPos.x, kamPos.z) + 0.8);
      kamera.position.copy(kamPos);
      kamera.lookAt(x + Math.sin(yon) * 1.5, y + K.bakYuk, z + Math.cos(yon) * 1.5);
    },

    konum() {
      return { x, y, z, yon, hiz: Math.hypot(vx, vz), vites: 'Kayak', rpm: 0 };
    },
  };
}
