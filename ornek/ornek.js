// Tarayıcı tarafı: çizici, kamera, klavye, gösterge ve mini harita. Dünyanın kendisi sahne.js'te.
import * as THREE from './lib/three.module.js';
import { dunyaKur, gokOlustur, yenidenOrnekle } from './sahne.js';
import { STILLER, TUM_STILLER } from './stiller/index.js';
import { tabelaGrupKur } from './tabela.js';

const P = new URLSearchParams(location.search);
const FOTO = P.has('foto'), GORUS = P.get('gorus') ?? 'yol';
const STIL = TUM_STILLER.find((x) => x.kod === P.get('stil')) ?? STILLER.find((x) => x.kod === 'canli') ?? STILLER[0]; // varsayılan: 7 · Canlı gerçekçi
if (FOTO) document.documentElement.classList.add('foto');

const $ = (id) => document.getElementById(id);
const durum = $('durum');
const hataGoster = (h) => { durum.style.display = 'grid'; durum.textContent = 'Hata: ' + (h?.message ?? h); console.error(h); };
addEventListener('error', (e) => hataGoster(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => hataGoster(e.reason));

const getir = async (yol, json) => {
  const r = await fetch(yol);
  if (!r.ok) throw new Error(`${yol} yüklenemedi (${r.status})`);
  return json ? r.json() : r.arrayBuffer();
};
const getirIstegeBagli = async (yol, json = false) => {
  try {
    const r = await fetch(yol);
    if (!r.ok) return null;
    return json ? r.json() : new Uint8Array(await r.arrayBuffer());
  } catch {
    return null;
  }
};

async function bolgeVeDuzenYukle() {
  const bolgeler = await getirIstegeBagli('veri/bolgeler.json', true);
  if (!bolgeler || typeof bolgeler !== 'object') return { bolgeler: null, duzen: null };
  const kodlar = Object.keys(bolgeler).filter((k) => /^[a-z0-9-]+$/.test(k));
  if (!kodlar.length) return { bolgeler, duzen: null };
  const dosyalar = await Promise.all(kodlar.map((k) => getirIstegeBagli(`veri/duzen/${k}.json`, true)));
  const binalar = {}, silinen = new Set();
  for (const d of dosyalar) {
    if (!d || typeof d !== 'object') continue;
    if (d.binalar && typeof d.binalar === 'object') Object.assign(binalar, d.binalar);
    if (Array.isArray(d.silinen)) for (const id of d.silinen) silinen.add(id);
  }
  const duzen = Object.keys(binalar).length || silinen.size ? { binalar, silinen: [...silinen] } : null;
  return { bolgeler, duzen };
}

function pencereDokusuYap(renderer) { // bir pencere aralığı × bir kat; beyaz yerler bina rengini alır
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#e2ddd3'; x.fillRect(0, 122, 128, 6);   // kat silmesi
  x.fillStyle = '#d4cec2'; x.fillRect(30, 96, 68, 7);    // denizlik
  x.fillStyle = '#34414b'; x.fillRect(36, 30, 56, 66);   // cam
  x.fillStyle = '#4d5f6c'; x.fillRect(36, 30, 56, 20);   // camın üstü
  x.fillStyle = '#efebe3'; x.fillRect(62, 30, 4, 66);    // orta kayıt
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

async function basla() {
  const stil = (await STIL.yukle()).default ?? {};
  $('stil').textContent = `${STILLER.indexOf(STIL) + 1}. ${STIL.ad}`;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  document.body.prepend(renderer.domElement);

  const sahne = new THREE.Scene();
  const UFUK = new THREE.Color('#e3dfd2');
  sahne.fog = new THREE.FogExp2(UFUK, 3.1e-5);
  const gok = gokOlustur(UFUK);
  sahne.add(gok);
  const kamera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1, 160000);

  const hemi = new THREE.HemisphereLight('#dce9f2', '#9a8564', 1.5);
  sahne.add(hemi);
  const gunes = new THREE.DirectionalLight('#fff1dc', 2.8);
  const GUNES = new THREE.Vector3(-0.45, 0.75, 0.5).normalize(); // ikindi güneşi, güneybatıdan
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  Object.assign(gunes.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 1, far: 1500 });
  gunes.shadow.camera.updateProjectionMatrix();
  gunes.shadow.bias = -0.0004;
  gunes.shadow.normalBias = 0.6;
  sahne.add(gunes, gunes.target);

  const [meta, yakinB, uzakB, sehir, yakinOrtu, uzakOrtu, { bolgeler, duzen }] = await Promise.all([
    getir('veri/meta.json', true), getir('veri/yakin.bin'), getir('veri/uzak.bin'), getir('veri/sehir.json', true),
    getirIstegeBagli('veri/yakin-ortu.bin'), getirIstegeBagli('veri/uzak-ortu.bin'), bolgeVeDuzenYukle(),
  ]);
  const ortu = yakinOrtu || uzakOrtu ? { yakin: yakinOrtu, uzak: uzakOrtu } : null;
  const d = dunyaKur(meta, new Float32Array(yakinB), new Float32Array(uzakB), sehir, { pencereDokusu: pencereDokusuYap(renderer), stil, ortu, duzen, bolgeler });
  for (const n of d.nesneler) sahne.add(n);
  if (d.tabelalar?.length) sahne.add(tabelaGrupKur(d.tabelalar, renderer.capabilities.getMaxAnisotropy()));
  const { surus, araba, zemin, hedef } = d;

  // üslubun ortamı: ışık, sis, gök, ton eşleme, son işlem (stiller/README.md)
  const o = { THREE, renderer, sahne, kamera, gunes, hemi, gok, GUNES, ufuk: UFUK, dunya: d, ciz: (s, k) => renderer.render(s, k) };
  await stil.ortam?.(o);

  // ---- görüntü kipi (?foto&gorus=saray|yol|sokak): arayüzsüz, sabit kamera ----
  if (FOTO) {
    if (d.gruplar.isik) d.gruplar.isik.visible = false; // hedef huzmesi görüntüde olmasın
    const fx = () => Math.sin(surus.yon), fz = () => Math.cos(surus.yon);
    let golgeMerkez = null;
    if (GORUS === 'carsi') { // yaya çarşısının içinden, göz hizasından biraz yukarıda, cadde boyunca
      araba.grup.visible = false;
      const r = sehir.yollar.find((y) => y.s === 'yaya');
      const n = r ? yenidenOrnekle(r.p, 3) : [[surus.x, surus.z, 0], [surus.x + 1, surus.z, 1]];
      const i = Math.floor(n.length * 0.2), a = n[i], b = n[Math.min(n.length - 1, i + 8)], y = zemin.y(a[0], a[1]);
      kamera.fov = 62;
      kamera.position.set(a[0], y + 2.4, a[1]);
      kamera.lookAt(b[0], zemin.y(b[0], b[1]) + 2.6, b[1]);
      golgeMerkez = new THREE.Vector3(b[0], y, b[1]);
    } else if (GORUS === 'saray') { // sarayın güneyinden kuzeye: önde saray, solda kasaba, sağda Ağrı Dağı
      araba.grup.visible = false;
      const cx = 40, cz = 230, sarayY = zemin.y(0, 0), y = Math.max(zemin.y(cx, cz) + 25, sarayY + 75);
      kamera.fov = 65;
      const b = THREE.MathUtils.degToRad(5), aP = Math.atan2(sarayY + 10 - y, Math.hypot(cx, cz)), aA = Math.atan2(5100 - y, 25000), e = (aP + aA) / 2;
      kamera.position.set(cx, y, cz);
      kamera.lookAt(cx + Math.sin(b) * Math.cos(e) * 1000, y + Math.sin(e) * 1000, cz - Math.cos(b) * Math.cos(e) * 1000);
    } else {
      if (GORUS === 'mahalle') { // çarşının kuzeyinde bir mahalle sokağı: park etmiş araçlar, parmaklıklar, ağaçlar
        let en = null;
        for (const r of sehir.yollar) if (r.s === 'sokak') {
          const n = yenidenOrnekle(r.p, 3);
          if (n.length < 30) continue;
          const m = n[Math.floor(n.length / 2)], d = Math.hypot(m[0] + 3900, m[1] + 3050);
          if (!en || d < en.d) en = { d, n };
        }
        if (en) { const { n } = en, i = Math.floor(n.length / 2) - 8; Object.assign(surus, { x: n[i][0], z: n[i][1], yon: Math.atan2(n[i + 2][0] - n[i][0], n[i + 2][1] - n[i][1]) }); }
      }
      if (GORUS === 'yol') { // saray yolunda, saraya ~550 m kala
        let en = null;
        for (const r of sehir.yollar) if (r.ad === 'İshak Paşa Sarayı yolu') {
          const n = yenidenOrnekle(r.p, 3);
          for (let i = 1; i < n.length - 1; i++) { const dd = Math.abs(Math.hypot(n[i][0] - hedef.x, n[i][1] - hedef.z) - 550); if (!en || dd < en.dd) en = { dd, n, i }; }
        }
        if (en) {
          const { n, i } = en, uz = (q) => Math.hypot(q[0] - hedef.x, q[1] - hedef.z), ileri = uz(n[i + 1]) < uz(n[i - 1]) ? n[i + 1] : n[i - 1];
          Object.assign(surus, { x: n[i][0], z: n[i][1], yon: Math.atan2(ileri[0] - n[i][0], ileri[1] - n[i][1]) });
        }
      }
      for (let i = 0; i < 120; i++) surus.guncelle(1 / 60, {});
      araba.grup.position.set(surus.x, surus.y, surus.z);
      araba.grup.rotation.set(-surus.egim, surus.yon, surus.yatis);
      kamera.fov = 55;
      if (GORUS === 'yol') { // araba önde, saray arkada
        const dx = surus.x - hedef.x, dz = surus.z - hedef.z, L = Math.hypot(dx, dz);
        kamera.position.set(surus.x + (dx / L) * 12, surus.y + 5, surus.z + (dz / L) * 12);
        kamera.lookAt(hedef.x, hedef.y + 5, hedef.z);
      } else if (GORUS === 'araba') { // arabaya yakından, arka çeyrekten
        const rx = -fz(), rz = fx();
        kamera.fov = 50;
        kamera.position.set(surus.x - fx() * 5.5 + rx * 3.2, surus.y + 1.9, surus.z - fz() * 5.5 + rz * 3.2);
        kamera.lookAt(surus.x + fx() * 0.5, surus.y + 0.7, surus.z + fz() * 0.5);
      } else {
        kamera.position.set(surus.x - fx() * 10, surus.y + 3.6, surus.z - fz() * 10);
        kamera.lookAt(surus.x + fx() * 6, surus.y + 1.3, surus.z + fz() * 6);
      }
    }
    kamera.updateProjectionMatrix();
    gok.position.copy(kamera.position);
    const t = golgeMerkez ?? (araba.grup.visible ? araba.grup.position : new THREE.Vector3(0, zemin.y(0, 0), 0));
    gunes.position.set(t.x + GUNES.x * 500, t.y + GUNES.y * 500, t.z + GUNES.z * 500);
    gunes.target.position.copy(t);
    durum.style.display = 'none';
    let kare = 0;
    renderer.setAnimationLoop(() => {
      o.ciz(sahne, kamera);
      if (++kare === 2) {
        const i = renderer.info.render;
        window.__bilgi = { stil: STIL.kod, gorus: GORUS, cizim: i.calls, ucgen: i.triangles };
        document.documentElement.dataset.hazir = '1';
        renderer.setAnimationLoop(null); // kare sabit kalsın; ekran görüntüsü yeni kare beklemesin
      }
    });
    return;
  }
  $('atif').textContent = meta.atif;

  // ---- klavye ----
  const tus = {};
  const ESLE = { KeyW: 'gaz', ArrowUp: 'gaz', KeyS: 'fren', ArrowDown: 'fren', KeyA: 'sol', ArrowLeft: 'sol', KeyD: 'sag', ArrowRight: 'sag', Space: 'elFreni' };
  const KAMERA = [[9.5, 3.4], [26, 11], [90, 70]];
  let kameraKipi = 0, varildi = false, baslangicZamani = performance.now();
  addEventListener('keydown', (e) => {
    if (ESLE[e.code]) { tus[ESLE[e.code]] = true; e.preventDefault(); }
    if (e.repeat) return;
    if (/^Digit[1-9]$/.test(e.code) && STILLER[+e.code.slice(5) - 1]) { location.search = '?stil=' + STILLER[+e.code.slice(5) - 1].kod; return; }
    if (e.code === 'KeyC') kameraKipi = (kameraKipi + 1) % KAMERA.length;
    if (e.code === 'KeyR') { surus.sifirla(); varildi = false; $('varis').style.display = 'none'; baslangicZamani = performance.now(); }
  });
  addEventListener('keyup', (e) => { if (ESLE[e.code]) tus[ESLE[e.code]] = false; });
  addEventListener('blur', () => { for (const k in tus) tus[k] = false; });
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    kamera.aspect = innerWidth / innerHeight;
    kamera.updateProjectionMatrix();
    o.boyut?.(innerWidth, innerHeight);
  });

  // ---- mini harita: bütün harita bir kez çizilir, her karede döndürülüp kırpılır ----
  const Y = meta.yakin, S = 0.3, ZOOM = 1.6;
  const hc = document.createElement('canvas');
  hc.width = Math.ceil((Y.nx - 1) * Y.dx * S); hc.height = Math.ceil((Y.nz - 1) * Y.dz * S);
  const h = hc.getContext('2d');
  const yolCiz = (p) => { h.beginPath(); h.moveTo((p[0] - Y.x0) * S, (p[1] - Y.z0) * S); for (let i = 2; i < p.length; i += 2) h.lineTo((p[i] - Y.x0) * S, (p[i + 1] - Y.z0) * S); };
  h.fillStyle = '#d3c6a3'; h.fillRect(0, 0, hc.width, hc.height);
  h.lineCap = h.lineJoin = 'round';
  h.strokeStyle = '#7fa3a8';
  for (const r of sehir.dereler) { h.lineWidth = Math.max(1, r.g * S * 1.5); yolCiz(r.p); h.stroke(); }
  h.fillStyle = '#b3a487';
  for (const b of sehir.binalar) { yolCiz(b.p); h.closePath(); h.fill(); }
  const SIRA = ['toprak', 'servis', 'sokak', 'tas', 'ara', 'ana'], YRENK = { ana: '#f4dc8e', ara: '#fbf7ee', sokak: '#fbf7ee', tas: '#efe4cf', servis: '#f3eee2', toprak: '#e6d7b8' };
  for (const s of SIRA) for (const r of sehir.yollar) if (r.s === s) { h.strokeStyle = YRENK[s]; h.lineWidth = Math.max(1.2, r.g * S * 1.7); yolCiz(r.p); h.stroke(); }
  if (sehir.saray) { h.fillStyle = '#9b2d20'; yolCiz(sehir.saray.dis[0]); h.closePath(); h.fill(); }

  const mc = $('harita'), m = mc.getContext('2d'), R = mc.width / 2;
  function haritaCiz() {
    m.save();
    m.clearRect(0, 0, mc.width, mc.height);
    m.beginPath(); m.arc(R, R, R, 0, Math.PI * 2); m.clip();
    m.fillStyle = '#d3c6a3'; m.fillRect(0, 0, mc.width, mc.height);
    m.translate(R, R); m.rotate(surus.yon - Math.PI); m.scale(ZOOM, ZOOM);
    m.translate(-(surus.x - Y.x0) * S, -(surus.z - Y.z0) * S);
    m.drawImage(hc, 0, 0);
    m.restore();
    const dx = hedef.x - surus.x, dz = hedef.z - surus.z, a = surus.yon - Math.PI;
    let rx = (dx * Math.cos(a) - dz * Math.sin(a)) * S * ZOOM, rz = (dx * Math.sin(a) + dz * Math.cos(a)) * S * ZOOM;
    const L = Math.hypot(rx, rz);
    if (L > R - 10) { rx *= (R - 10) / L; rz *= (R - 10) / L; }
    m.fillStyle = '#9b2d20'; m.beginPath(); m.arc(R + rx, R + rz, 6, 0, Math.PI * 2); m.fill();
    m.fillStyle = '#2b211a'; m.beginPath(); m.moveTo(R, R - 9); m.lineTo(R + 6, R + 7); m.lineTo(R, R + 3); m.lineTo(R - 6, R + 7); m.closePath(); m.fill();
  }

  // ---- döngü ----
  const saat = new THREE.Clock(), kamPos = new THREE.Vector3(), kamHedef = new THREE.Vector3(), v = new THREE.Vector3();
  let ilkKare = true, kareSay = 0, olcumZamani = 0, haritaZamani = 0;
  const etiket = $('etiket');
  durum.style.display = 'none';

  renderer.setAnimationLoop(() => {
    const dt = Math.min(saat.getDelta(), 0.05);
    surus.guncelle(dt, tus);

    araba.grup.position.set(surus.x, surus.y, surus.z);
    araba.grup.rotation.set(-surus.egim, surus.yon, surus.yatis);
    for (const t of araba.tekerler) t.rotation.x += (surus.hiz * dt) / 0.34;
    for (const o of araba.onlar) o.rotation.y = surus.dir;

    const fx = Math.sin(surus.yon), fz = Math.cos(surus.yon), [geri, yuk] = KAMERA[kameraKipi];
    kamHedef.set(surus.x - fx * geri, surus.y + yuk, surus.z - fz * geri);
    if (ilkKare) { kamPos.copy(kamHedef); ilkKare = false; } else kamPos.lerp(kamHedef, 1 - Math.exp(-dt * 4));
    kamPos.y = Math.max(kamPos.y, zemin.y(kamPos.x, kamPos.z) + 1.6);
    kamera.position.copy(kamPos);
    kamera.lookAt(surus.x + fx * 3, surus.y + 1.3, surus.z + fz * 3);
    gok.position.copy(kamPos);
    gunes.position.set(surus.x + GUNES.x * 500, surus.y + GUNES.y * 500, surus.z + GUNES.z * 500);
    gunes.target.position.set(surus.x, surus.y, surus.z);

    o.ciz(sahne, kamera);

    // gösterge
    const mesafe = Math.hypot(hedef.x - surus.x, hedef.z - surus.z), simdi = performance.now();
    v.set(hedef.x, hedef.y + 45, hedef.z).project(kamera);
    if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) {
      etiket.style.display = 'block';
      etiket.style.left = ((v.x + 1) / 2) * innerWidth + 'px';
      etiket.style.top = ((1 - v.y) / 2) * innerHeight + 'px';
    } else etiket.style.display = 'none';
    if (!varildi && mesafe < 35) {
      varildi = true;
      const sn = Math.round((simdi - baslangicZamani) / 1000);
      $('varis').innerHTML = `<b>İshak Paşa Sarayı'na ulaştın</b><br>${Math.floor(sn / 60)} dk ${sn % 60} sn · <kbd>R</kbd> baştan`;
      $('varis').style.display = 'block';
    }
    if (simdi - haritaZamani > 33) { haritaZamani = simdi; haritaCiz(); }
    kareSay++;
    if (simdi - olcumZamani > 500) {
      const i = renderer.info.render;
      $('hiz').textContent = Math.round(Math.abs(surus.hiz) * 3.6);
      $('rakim').textContent = Math.round(surus.y).toLocaleString('tr-TR');
      $('mesafe').textContent = mesafe > 1000 ? (mesafe / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(mesafe) + ' m';
      $('olcum').textContent = `${Math.round((kareSay * 1000) / (simdi - olcumZamani))} FPS · ${i.calls} çizim · ${(i.triangles / 1e6).toFixed(2)} M üçgen`;
      kareSay = 0; olcumZamani = simdi;
    } else if (kareSay % 6 === 0) $('hiz').textContent = Math.round(Math.abs(surus.hiz) * 3.6);
  });
}

basla().catch(hataGoster);
