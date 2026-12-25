// Av sahası toprak ve stabilize yolları: köy yolunun (koyler.js) üstüne fotoğraf dokulu şerit (CC0 toprak_yol, ambientCG
// Ground081). Yollar sahanın içinde 12 m'lik ızgarayla yolBul'dan toplanır (asfalt hariç); çizgi 2 m'de yeniden örneklenir.
// Şerit kaplama + banket genişliğinde, kenarda ve saha sınırında saydamlaşır; köy yolu kaplamasının 8 cm üstünde.
// Doku yol boyunca akar (u: enine, v: boyuna). Malzeme sahanın zinciriyle (hava: ıslaklık, kar; gök ışığı) av-saha.js'te.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';

// tabanY: arazinin görünen yüksekliği; köy yolu kaplaması bunun PAY kadar üstünde, bankette araziye iner (koyler.js ile aynı)
const PAY = { stabilize: 0.22, toprak: 0.14 };
export async function yolDokula(sahne, { mobil = false, yolBul, tabanY, sinir, kenarUzak, malzemeYap }) {
  const [renk, normal] = await Promise.all([doku('toprak_yol_renk'), mobil ? Promise.resolve(null) : doku('toprak_yol_normal', { renk: false })]);
  if (!renk) return null;
  const yollar = new Set();
  for (let x = sinir.x0; x <= sinir.x1; x += 12) for (let z = sinir.z0; z <= sinir.z1; z += 12) {
    const r = yolBul(x, z, 6); if (r && r.yol.yuzey !== 'asfalt') yollar.add(r.yol);
  }
  const P = [], U = [], C = [], I = [];
  const SUT = [-1, -0.62, 0, 0.62, 1]; // enine sütunlar (kenar → orta → kenar)
  for (const y of yollar) {
    // yeniden örnekle (2 m)
    const nk = [];
    for (let i = 1; i < y.n.length; i++) {
      const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.ceil(L / 2));
      for (let j = i === 1 ? 0 : 1; j <= k; j++) nk.push([ax + (bx - ax) * (j / k), az + (bz - az) * (j / k)]);
    }
    if (nk.length < 2) continue;
    const yarim = y.gen / 2 + 1.1, kapW = y.gen / 2, pay = PAY[y.yuzey] ?? 0.14; // banketin çoğu dahil; kaplama dışı saydamlaşır
    let s = 0, onceki = null;
    for (let i = 0; i < nk.length; i++) {
      const [x, z] = nk[i], a = nk[Math.max(0, i - 1)], b = nk[Math.min(nk.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      if (i) s += Math.hypot(x - nk[i - 1][0], z - nk[i - 1][1]);
      const ic = kenarUzak(x, z), satir = P.length / 3, ici = ic > -5;
      for (const f of SUT) {
        const o = f * yarim, px = x - tz * o, pz = z + tx * o, ban = Math.max(0, Math.min(1, (Math.abs(o) - kapW) / 1.3));
        P.push(px, tabanY(px, pz) + pay * (1 - ban) + 0.08 - ban * 0.02, pz); // kaplamanın (pürüz dahil) hemen üstü
        U.push((o / 4) + 0.5, s / 4);
        const kenar = Math.abs(o) <= kapW ? 1 : Math.max(0, 1 - (Math.abs(o) - kapW) / (yarim - kapW));
        C.push(1, 1, 1, kenar * Math.max(0, Math.min(1, (ic + 5) / 30)));
      }
      if (onceki !== null && ici) for (let c = 0; c < SUT.length - 1; c++) { const a0 = onceki + c, b0 = satir + c; I.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); } // yüzler yukarı
      onceki = satir;
    }
  }
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = malzemeYap(renk, normal);
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 0; mesh.name = 'av_yol_dokusu';
  sahne.add(mesh);
  return { mesh, yolSayisi: yollar.size };
}

// Her yerde: kameranın çevresindeki (R m) köy toprak/stabilize yolları; kamera 120 m kayınca yeniden kurulur (kendi
// onBeforeRender'ı; kipten bağımsız). Pencere kenarında saydamlaşır. Malzeme: fotoğraf doku + hava (ıslaklık, kar).
import { dokuEkle, HAVA_U } from './stiller/ortak.js';
import { toprakYolu } from './toprak-yol.js'; // toprak yolda kabartılı kesit, teker izi, serpilmiş taş ve ot
import { kisYolBagla, karSetiKur } from './kis-zemin.js'; // kışın: karda çamurlu teker izleri, yol kenarında kar yığınları
export async function yolOrtuKur(sahne, zemin, { mobil = false, yolBul, R = mobil ? 240 : 360 } = {}) {
  const [renk, normal] = await Promise.all([doku('toprak_yol_renk'), mobil ? Promise.resolve(null) : doku('toprak_yol_normal', { renk: false })]);
  if (!renk || !yolBul) return null;
  const m = kisYolBagla(dokuEkle(new THREE.MeshStandardMaterial({ map: renk, normalMap: normal, color: new THREE.Color(0.86, 0.82, 0.74), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, roughness: 0.95, metalness: 0 }), [[3, 0.04]], { havaTur: 'genel', karFoto: true }));
  const bos = new THREE.BufferGeometry(); bos.setAttribute('position', new THREE.Float32BufferAttribute([0, -1e4, 0, 1, -1e4, 0, 0, -1e4, 1], 3)); bos.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0], 4)); bos.setAttribute('aKis', new THREE.Float32BufferAttribute([0, 9, 0, 0, 9, 0, 0, 9, 0], 3));
  const mesh = new THREE.Mesh(bos, m); mesh.name = 'yol_dokusu'; mesh.frustumCulled = false; mesh.renderOrder = 0; mesh.receiveShadow = true;
  sahne.add(mesh);
  const ornek = toprakYolu(mesh, mobil, HAVA_U.kar);
  bos.setAttribute('aToprakYol', new THREE.Float32BufferAttribute([0,0,0],1));
  const seti = karSetiKur(sahne, { mobil }); // kar yığınları (yalnız karda görünür)
  // görünen yüzey: köyde gorunurY yol kesitini (pay, banket inişi) zaten içerir; yoksa arazi + pay
  // gorunurY tekerin bastığı yerdir ve bu örtünün kalınlığını da sayar: örtü kurulurken ortusuz ile alttaki kaplama sorulur (yoksa örtü kendi üstüne binerdi)
  const ustY = (x, z, pay, ban) => { if (!zemin.gorunurY) return zemin.y(x, z) + pay * (1 - ban); zemin.ortusuz = true; const v = Math.max(zemin.gorunurY(x, z), zemin.y(x, z)); zemin.ortusuz = false; return v; };
  let mx = 1e9, mz = 1e9, kuruluyor = false;
  // Kurulum karelere bölünür: tek seferde yapılınca (yol tarama + doku ağı + kar yığınları) telefonda 150–250 ms'lik takılma
  // oluyordu. Her birkaç ms'de bir araya girilir (çizim devam eder); ağ en sonda bir kerede değişir.
  const DILIM = mobil ? 5 : 8, ara = () => new Promise((c) => setTimeout(c, 0));
  async function kur(cx, cz) {
    mx = cx; mz = cz;
    const yollar = new Set(); let asfaltVar = false;
    let t0 = performance.now();
    for (let x = cx - R; x <= cx + R; x += 12) {
      for (let z = cz - R; z <= cz + R; z += 12) { const r = yolBul(x, z, 6); if (!r) continue; if (r.yol.yuzey === 'asfalt') asfaltVar = true; else yollar.add(r.yol); }
      if (performance.now() - t0 > DILIM) { await ara(); t0 = performance.now(); }
    }
    const P = [], U = [], C = [], K = [], I = [], SUT = [-1, -0.62, 0, 0.62, 1];
    seti.bas();
    // Toprak yolun ucu asfalt yolun ortasına dek sürer: dokulu şerit asfaltın üstünde keskin kesiliyordu. Asfaltın kenarından 0,8 m içeride söner
    const asfaltta = (x, z) => { const q = asfaltVar ? yolBul(x, z, 0) : null; return q?.yol.yuzey === 'asfalt' ? Math.max(0, 1 + q.d / 0.8) : 1; };
    const paylar = [];
    ornek.bas();
    for (const y of yollar) {
      if (performance.now() - t0 > DILIM) { await ara(); t0 = performance.now(); }
      const dene = y.yuzey === 'toprak'; // stabilize yol eski düz kesitte kalır
      const nk = [];
      for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.ceil(L / 2)); for (let j = i === 1 ? 0 : 1; j <= k; j++) nk.push([ax + (bx - ax) * (j / k), az + (bz - az) * (j / k)]); }
      if (nk.length < 2) continue;
      const yarim = y.gen / 2 + 1.1, kapW = y.gen / 2, pay = PAY[y.yuzey] ?? 0.14;
      const sutun = dene ? ornek.kesit(kapW, yarim) : SUT;
      // kar yığınları: kaplamanın iki yanında; başka bir yolun girdiği yerde ve engelde kesilir
      seti.yol(nk, kapW, (x, z) => ustY(x, z, 0, 1), (x, z) => { const q = yolBul(x, z, 0.4); return (q && q.yol !== y) || !!zemin.engelMi?.(x, z); },
        (i) => Math.hypot(nk[i][0] - cx, nk[i][1] - cz) < R, (nk[0][0] * 0.013 + nk[0][1] * 0.007) % 97,
        (i) => Math.hypot(nk[i][0] - cx, nk[i][1] - cz) < 170); // yakında ince ayrıntı (1 m satır, kar topakları)
      let s = 0, onceki = null, oncekiAlfa = 0;
      for (let i = 0; i < nk.length; i++) {
        const [x, z] = nk[i], a = nk[Math.max(0, i - 1)], b = nk[Math.min(nk.length - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        if (i) s += Math.hypot(x - nk[i - 1][0], z - nk[i - 1][1]);
        const dm = Math.hypot(x - cx, z - cz), ici = dm < R + 40, sonum = Math.max(0, Math.min(1, (R + 20 - dm) / 60));
        // Pencerenin dışındaki satır hiç yazılmaz: uzun bir yolun kilometrelerce süren kalanı köşe üretmesin.
        if (!ici) { onceki = null; continue; }
        if ((i & 15) === 15 && performance.now() - t0 > DILIM) { await ara(); t0 = performance.now(); } // uzun yolda da araya gir
        const satir = P.length / 3; let alfa = 0;
        const oran = dene && ici ? 1 : 0;
        for (const f of sutun) {
          paylar.push(dene ? oran : 2); // 2: stabilize (toprak-yol.js: sıkışmış çakıl rengi, kesit düz)
          const o = f * yarim, px = x - tz * o, pz = z + tx * o, ban = Math.max(0, Math.min(1, (Math.abs(o) - kapW) / 1.3));
          const dy = oran ? oran * ornek.kabarti(px,pz,o) : 0;
          P.push(px, ici ? ustY(px, pz, pay, ban) + 0.08 - ban * 0.02 + dy : -1e4, pz);
          U.push(o / 4 + 0.5, s / 4); K.push(o, kapW, s);
          const al = (Math.abs(o) <= kapW ? 1 : Math.max(0, 1 - (Math.abs(o) - kapW) / (yarim - kapW))) * sonum; C.push(1, 1, 1, al && al * asfaltta(px, pz)); alfa = Math.max(alfa, C.at(-1));
        }
        if (onceki !== null && ici && (alfa || oncekiAlfa)) { // bütünü asfaltın üstünde (saydam) kalan parça çizilmez
          for (let c = 0; c < sutun.length - 1; c++) { const a0 = onceki + c, b0 = satir + c; I.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
          if (oran && dm < ornek.menzil + 132) ornek.serp(P,onceki,satir,oran,yolBul);
        }
        onceki = satir; oncekiAlfa = alfa;
      }
    }
    // Üç ağ ayrı karelerde değişir (kar yığını, taş ve ot, yol): hepsi aynı karede ekran kartına yüklenince takılıyordu.
    seti.bitir();
    await ara();
    ornek.bitir();
    await ara();
    if (!I.length) { if (mesh.geometry !== bos) { mesh.geometry.dispose(); mesh.geometry = bos; } return; } // yol yok: görünmez üçgen (çizim kancası çalışmaya devam etsin)
    const g = new THREE.BufferGeometry();
    g.setAttribute('aToprakYol', new THREE.Float32BufferAttribute(paylar,1));
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aKis', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
    if (mesh.geometry !== bos) mesh.geometry.dispose(); mesh.geometry = g;
  }
  // kamera 120 m kayınca bir sonraki boş anda yeniden kur (çizim sırasında takılma olmasın)
  let sonDeneme = 0; // yol bulunamadıysa (köy verisi daha yüklenmemiş olabilir) 3 sn'de bir yeniden dene
  mesh.onBeforeRender = (r, s, kamera) => {
    seti.guncelle();
    if (kuruluyor) return;
    const simdi = performance.now(), uzak = Math.hypot(kamera.position.x - mx, kamera.position.z - mz) >= 120;
    if (!uzak && !(mesh.geometry === bos && simdi - sonDeneme > 3000)) return;
    sonDeneme = simdi; kuruluyor = true; const x = kamera.position.x, z = kamera.position.z;
    setTimeout(() => { kur(x, z).catch((h) => console.warn('yol dokusu kurulamadı', h)).finally(() => { kuruluyor = false; }); }, 0);
  };
  return { mesh, kur, seti };
}
