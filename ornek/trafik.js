// Şehir içi trafik (kodla): oyuncunun 600 m çevresinde 24 araç (arabaOlustur sade + renk),
// YolAgi üzerinde sağ şeritte 30–40 km/sa gider, kavşakta rastgele döner, önde araç/oyuncu varsa durur.
// Çarpışmada oyuncu aracı sekmez, durur.
import * as THREE from './lib/three.module.js';
import { arabaOlustur } from './araba.js';

const RENKLER = [
  '#f0eee8', '#e5e2da', '#c6c9ce', '#6c737d', '#3e444d',
  '#b5382a', '#26496e', '#2f5e48', '#d4b87c', '#7a4d35',
];

export function trafikKur(sahne, yolAgi, zemin, { adet = 24, darbeCb = null, geceAl = null } = {}) {
  const grup = new THREE.Group();
  grup.name = 'trafik_araclari';
  sahne.add(grup);

  if (!yolAgi?.dugum?.length) return { grup, araclar: [], guncelle() {} };

  const araclar = [];
  // gece lambaları: ön farlar (sıcak beyaz) ve arka stoplar (kırmızı; frende parlak); ışıksız, parlayan camlar (2 çizim)
  const lambaG = new THREE.BoxGeometry(0.36, 0.14, 0.03);
  const onLamba = new THREE.InstancedMesh(lambaG, new THREE.MeshBasicMaterial({ color: '#fff3d2' }), adet * 2);
  const arkaLamba = new THREE.InstancedMesh(lambaG, new THREE.MeshBasicMaterial({ color: '#ffffff' }), adet * 2);
  for (const m of [onLamba, arkaLamba]) { m.count = 0; m.frustumCulled = false; m.visible = false; grup.add(m); }
  const LAMBA_ON = [[0.56, 0.68, 2.13], [-0.56, 0.68, 2.13]], LAMBA_ARKA = [[0.55, 0.72, -2.13], [-0.55, 0.72, -2.13]];
  const _m = new THREE.Matrix4(), _o = new THREE.Matrix4(), _r = new THREE.Color(), STOP = new THREE.Color('#ff2a14'), ARKA = new THREE.Color('#8a120a');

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
    const u = aday[Math.floor(Math.random() * aday.length)];
    const kom = yolAgi.komsu[u];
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

  for (let i = 0; i < adet; i++) {
    const { grup: arabaGrup } = arabaOlustur({ sade: true, renk: RENKLER[i % RENKLER.length] });
    arabaGrup.visible = false;
    grup.add(arabaGrup);
    araclar.push({
      grup: arabaGrup,
      u: 0, v: 0, t: 0,
      x: 0, y: 0, z: 0, yon: 0,
      hiz: 0,
      hedefHiz: 8.4 + (i % 6) * 0.5, // ~30–40 km/sa
      aktif: false,
      darbeBekle: 0,
    });
  }

  let ilkYerlesim = false;
  let aktifAdet = araclar.length;
  function sinirla(oran) {
    aktifAdet = Math.max(4, Math.min(araclar.length, Math.round(araclar.length * oran)));
    for (let i = aktifAdet; i < araclar.length; i++) araclar[i].grup.visible = false;
  }

  function guncelle(dt, oyuncu, surus, arabaEtkin) {
    // Oyuncu kasaba dışında (dağda vb.) ise trafiği gizle
    const kasabada = zemin.yakin.icinde(oyuncu.x, oyuncu.z, 100);
    grup.visible = kasabada;
    if (!kasabada) return;

    if (!ilkYerlesim) {
      for (const a of araclar) yerlestir(a, oyuncu.x, oyuncu.z, 65, 520);
      ilkYerlesim = true;
    }

    for (let i = 0; i < aktifAdet; i++) {
      const a = araclar[i];
      if (a.darbeBekle > 0) a.darbeBekle -= dt;
      if (!a.aktif || Math.hypot(a.x - oyuncu.x, a.z - oyuncu.z) > 640) {
        if (!yerlestir(a, oyuncu.x, oyuncu.z, 180, 560)) {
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
      const bak = (bx, bz) => {
        const ex = bx - a.x, ez = bz - a.z;
        const mes = Math.hypot(ex, ez);
        if (mes > 13 || mes < 0.1) return false;
        const ileri = ex * fx + ez * fz;
        const yan = Math.abs(ex * (-fz) + ez * fx);
        return ileri > 0.5 && ileri < 12.0 && yan < 2.6;
      };
      if (bak(oyuncu.x, oyuncu.z)) onEngel = true;
      if (!onEngel && arabaEtkin && surus && bak(surus.x, surus.z)) onEngel = true;
      if (!onEngel) {
        for (let j = 0; j < aktifAdet; j++) {
          if (i === j || !araclar[j].aktif) continue;
          if (bak(araclar[j].x, araclar[j].z)) { onEngel = true; break; }
        }
      }

      const hedef = onEngel ? 0 : a.hedefHiz;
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
            a.v = secenek[Math.floor(Math.random() * secenek.length)][0];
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
      a.x = nuX + ndx * a.t - nfz * 1.5;
      a.z = nuZ + ndz * a.t + nfx * 1.5;
      a.y = zemin.yuzeyY ? zemin.yuzeyY(a.x, a.z) : zemin.yolY(a.x, a.z);

      const hedefYon = Math.atan2(nfx, nfz);
      let fark = hedefYon - a.yon;
      fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      a.yon += fark * Math.min(1, dt * 7);

      const yOn = zemin.yuzeyY ? zemin.yuzeyY(a.x + nfx * 1.4, a.z + nfz * 1.4) : zemin.yolY(a.x + nfx * 1.4, a.z + nfz * 1.4);
      const yAr = zemin.yuzeyY ? zemin.yuzeyY(a.x - nfx * 1.4, a.z - nfz * 1.4) : zemin.yolY(a.x - nfx * 1.4, a.z - nfz * 1.4);
      const egim = Math.atan2(yOn - yAr, 2.8);

      a.grup.position.set(a.x, a.y, a.z);
      a.grup.rotation.set(-egim, a.yon, 0);

      // Oyuncu aracıyla çarpışma: sekmez, durur (hızlıysa kurye darbe bildirir)
      if (arabaEtkin && surus) {
        const cx = surus.x - a.x, cz = surus.z - a.z;
        const cMes = Math.hypot(cx, cz);
        if (cMes < 3.55 && cMes > 0.01) {
          const it = (3.55 - cMes) * 0.55;
          surus.x += (cx / cMes) * it;
          surus.z += (cz / cMes) * it;
          if (Math.abs(surus.hiz) > 4.5 && a.darbeBekle <= 0) {
            darbeCb?.(Math.min(3, Math.abs(surus.hiz) / 5));
            a.darbeBekle = 1.2;
          }
          surus.hiz = 0;
          surus.yanalHiz = 0;
          a.hiz = 0;
        }
      }
      a.fren = onEngel && a.hiz > 0.3;
    }
    // gece: etkin araçların far ve stop camları
    const gece = geceAl?.() ?? 0, acik = gece > 0.2;
    onLamba.visible = arkaLamba.visible = acik;
    if (acik) {
      let n = 0;
      for (let i = 0; i < aktifAdet; i++) {
        const a = araclar[i]; if (!a.grup.visible) continue;
        a.grup.updateMatrix();
        for (let k = 0; k < 2; k++) {
          onLamba.setMatrixAt(n + k, _m.multiplyMatrices(a.grup.matrix, _o.makeTranslation(...LAMBA_ON[k])));
          arkaLamba.setMatrixAt(n + k, _m.multiplyMatrices(a.grup.matrix, _o.makeTranslation(...LAMBA_ARKA[k])));
          arkaLamba.setColorAt(n + k, a.fren ? STOP : ARKA);
        }
        n += 2;
      }
      onLamba.count = arkaLamba.count = n;
      onLamba.instanceMatrix.needsUpdate = arkaLamba.instanceMatrix.needsUpdate = true;
      if (arkaLamba.instanceColor) arkaLamba.instanceColor.needsUpdate = true;
    }
  }

  return { grup, araclar, guncelle, sinirla };
}
