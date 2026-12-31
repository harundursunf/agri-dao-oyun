// Gece ışık havuzları: sokak lambalarının altında yere düşen yumuşak, sıcak aydınlık lekesi (sahte ışık; gerçek ışık eklemez,
// gölgelendiriciler değişmez) ve lamba başlarında hale. Kaynaklar: kasabadaki sokak lambaları (sokak.js 'lamba_basi' örnekleri)
// ve köy direklerindeki lambalar (koyler.js: 'koy_elektrik' ağının userData.lambalar). Tek çizim havuzlar + tek çizim haleler;
// kameraya en yakın N tanesi (telefonda 60, bilgisayarda 260), saniyede iki kez seçilir. Gündüz görünmez.
import * as THREE from './lib/three.module.js';
import { DOGU } from './ilce.js';

function dairesel(ic, dis) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 63);
  gr.addColorStop(0, ic); gr.addColorStop(0.45, dis); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function isikHavuzuKur(sahne, zemin, { mobil = false } = {}) {
  const ENCOK = mobil ? 60 : 260, MENZIL = mobil ? 380 : 750;
  const sabit = []; // [x, y (lamba başı), z, yerY]
  const dinamik = new Map(); // ağ uuid → kaynak listesi
  // kasaba sokak lambaları: lamba başının yerel konumu (0, 6.16, 1.24) → dünya
  // (yürüme çarşısının eğri direğinde baş daha yüksekte: carsi.js)
  for (const [ad, bas] of [['lamba_basi', [0, 6.16, 1.24]], ['lamba_basi_carsi', [0, 7.22, 2.2]], ['lamba_basi_refuj', [0, 9.27, 1.85]], ['lamba_basi_refuj', [0, 9.27, -1.85]]]) {
    const lb = sahne.getObjectByName(ad);
    if (!lb?.isInstancedMesh) continue;
    const m = new THREE.Matrix4(), v = new THREE.Vector3();
    for (let i = 0; i < lb.count; i++) {
      lb.getMatrixAt(i, m); v.set(...bas).applyMatrix4(m).applyMatrix4(lb.matrixWorld);
      sabit.push([v.x, v.y, v.z, (zemin.yuzeyY ? zemin.yuzeyY(v.x, v.z) : zemin.y(v.x, v.z))]);
    }
  }
  const grup = new THREE.Group(); grup.name = 'isik_havuzlari';
  const havuzM = new THREE.MeshBasicMaterial({ map: dairesel('rgba(255,214,150,0.55)', 'rgba(255,190,110,0.22)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10, fog: true });
  const havuz = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), havuzM, ENCOK);
  havuz.frustumCulled = false; havuz.count = 0; havuz.renderOrder = 2; havuz.name = 'isik_havuzu';
  const haleM = new THREE.PointsMaterial({ map: dairesel('rgba(255,236,200,1)', 'rgba(255,200,130,0.35)'), size: 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const haleP = new Float32Array(ENCOK * 3), haleG = new THREE.BufferGeometry();
  haleG.setAttribute('position', new THREE.BufferAttribute(haleP, 3)); haleG.setDrawRange(0, 0);
  const hale = new THREE.Points(haleG, haleM); hale.frustumCulled = false; hale.name = 'lamba_hale';
  grup.add(havuz, hale); grup.visible = false;
  sahne.add(grup);
  const o = new THREE.Object3D(), adaylar = [];
  let zaman = 0, taraZaman = 0;

  function koyleriTara() { // köy direklerindeki lambalar (yüklenen köylerin ağları)
    const koy = sahne.getObjectByName('koyler'), ilceY = (DOGU ? [] : ['bulvar', 'merkez_eskivan', 'merkez_havayol', 'millet_bahcesi', 'havalimani', 'merkez_stadyum', 'merkez_giris', 'merkez_carsi', 'merkez_carsiagzi', 'kamu_adalet', 'kamu_egitim', 'kamu_belediye', 'merkez_bati', 'merkez_unikapi', 'merkez_rektorluk', 'merkez_unikongre', 'merkez_uniislami', 'merkez_uniegitim', 'taslicay_kiyi', 'taslicay_stat', 'taslicay_hastane', 'taslicay_karsi', 'taslicay_carsi', 'taslicay_dogu', 'taslicay_istasyon', 'diyadin_carsi', 'diyadin_kamu', 'diyadin_stat', 'diyadin_giris', 'diyadin_kanyon', 'diyadin_kaplica', 'eleskirt_giris', 'eleskirt_kanal', 'eleskirt_cami', 'eleskirt_stat', 'eleskirt_kamu', 'eleskirt_carsi', 'hamur_giris', 'hamur_kanyon', 'hamur_kumbet', 'hamur_cami', 'hamur_kamu', 'hamur_sosik', 'tutak_giris', 'tutak_kopru', 'tutak_karsi', 'tutak_mezarlik', 'tutak_cami', 'tutak_meydan', 'tutak_carsi', 'tutak_kamu', 'tutak_park', 'tutak_viyaduk', 'patnos_giris', 'patnos_cami', 'patnos_park', 'patnos_kamu', 'patnos_stat', 'patnos_otogar', 'patnos_yerleske', 'patnos_dukkan']).map((ad) => sahne.getObjectByName(ad)), gorulen = new Set();
    for (const blv of ilceY) if (blv?.userData.lambalar) { gorulen.add(blv.uuid); if (!dinamik.has(blv.uuid)) dinamik.set(blv.uuid, blv.userData.lambalar.map(([x, y, z]) => [x, y, z, (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z))])); } // ilçe yapılarının direkleri: grubun userData.lambalar listesi
    koy?.traverse((n) => {
      if (n.name !== 'koy_elektrik' || !n.userData.lambalar) return;
      gorulen.add(n.uuid);
      if (!dinamik.has(n.uuid)) dinamik.set(n.uuid, n.userData.lambalar.map(([x, y, z]) => [x, y, z, (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z))]));
    });
    for (const k of [...dinamik.keys()]) if (!gorulen.has(k)) dinamik.delete(k);
  }
  return {
    grup,
    guncelle(dt, kamera, gece) {
      const acik = gece > 0.15;
      grup.visible = acik;
      if (!acik) return;
      havuzM.opacity = haleM.opacity = Math.min(1, (gece - 0.15) / 0.35);
      zaman -= dt; taraZaman -= dt;
      if (taraZaman <= 0) { taraZaman = 1; koyleriTara(); }
      if (zaman > 0) return;
      zaman = 0.5;
      const kx = kamera.position.x, kz = kamera.position.z;
      adaylar.length = 0;
      const ekle = (L) => { for (const q of L) { const d = Math.abs(q[0] - kx) + Math.abs(q[2] - kz); if (d < MENZIL) adaylar.push([d, q]); } };
      ekle(sabit); for (const L of dinamik.values()) ekle(L);
      adaylar.sort((a, b) => a[0] - b[0]);
      const n = Math.min(ENCOK, adaylar.length);
      for (let i = 0; i < n; i++) {
        const [x, y, z, yer] = adaylar[i][1], boy = Math.max(4, Math.min(9, (y - yer) * 1.25));
        o.position.set(x, yer + 0.06, z); o.scale.set(boy * 2, 1, boy * 2); o.updateMatrix(); havuz.setMatrixAt(i, o.matrix);
        haleP[i * 3] = x; haleP[i * 3 + 1] = y - 0.12; haleP[i * 3 + 2] = z;
      }
      havuz.count = n; havuz.instanceMatrix.needsUpdate = true;
      haleG.setDrawRange(0, n); haleG.attributes.position.needsUpdate = true;
    },
    kaynaklar: () => [sabit, ...dinamik.values()], // [x, y (lamba başı), z, yerin y'si]
    sayi: () => ({ sabit: sabit.length, koy: [...dinamik.values()].reduce((s, L) => s + L.length, 0) }),
  };
}
