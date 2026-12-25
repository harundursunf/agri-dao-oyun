// Teker teması (yay altı kütle): gövde gazda, frende ve virajda yaylanıp eğilirken her teker kendi altındaki zemine
// oturur. Teker yay boşluğu içinde gövdeye göre yukarı (sıkışma) ya da aşağı (sarkma) iner. Sıkışma sınırı aşılırsa
// gövde kaldırılır (tampon lastiği), böylece teker asfalta, toprağa, kaldırıma hiç gömülmez; sarkma sınırı aşılırsa
// teker havada kalır (tümsek üstü, kaldırım kenarı).
//
// Modelden okunan düzen (araclar-modeller.js sözleşmesi):
//  - onlar: ön direksiyon milleri (Group, y = teker yarıçapı) → mil.position.y oynar
//  - tekerler içinde mile bağlı olmayan ağ: arka aks (iki teker tek ağ) → position.y ortalama, rotation.z sol/sağ farkı
//    (sert aks gibi; dönme rotation.x olduğu için sıra 'ZYX': önce kendi ekseninde döner, sonra aks eğilir)
//  - model.tekerNoktalari [[x, z] ×4: sol ön, sağ ön, sol arka, sağ arka] + model.tekerOfsetAyarla(dy[4]) varsa onlar
//    kullanılır (lüks GT: tekerler tek InstancedMesh)
//  - dört teker tek ağsa (sade trafik sürümü) ya da düzen çıkarılamazsa hiçbir şey yapmaz
import * as THREE from './lib/three.module.js';
import { camurDerinlik } from './surus.js';

const _M = new THREE.Matrix4(), _v = new THREE.Vector3();

// ağın en alt noktaları (sol: x > 0, sağ: x < 0), ağın kendi koordinatında
function altNoktalar(mesh) {
  const pos = mesh.geometry?.attributes?.position;
  if (!pos || pos.count < 8) return null;
  const sol = { y: Infinity, x: 0, z: 0 }, sag = { y: Infinity, x: 0, z: 0 };
  let zMin = Infinity, zMax = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (z < zMin) zMin = z; if (z > zMax) zMax = z;
    const k = x > 0 ? sol : sag;
    if (y < k.y) { k.y = y; k.x = x; k.z = z; }
  }
  return { sol, sag, zBoy: zMax - zMin };
}

export function tekerTemasKur(model, { sikisma = null, sarkma = 0.12 } = {}) {
  const grup = model.grup;
  const temaslar = []; // { x, y, z } grup yerelinde, durgun konumda teker altı
  const parcalar = []; // { tur: 'mil' | 'aks' | 'ozel', nesne, tabanY, idx: [...], iz }
  let R = 0.34;

  if (model.tekerNoktalari && model.tekerOfsetAyarla) {
    R = model.tekerYaricap ?? model.surusAyar?.tekerYaricap ?? R;
    for (const [x, z] of model.tekerNoktalari) temaslar.push({ x, y: 0, z });
    parcalar.push({ tur: 'ozel', idx: [0, 1, 2, 3] });
  } else {
    const milSet = new Set(model.onlar ?? []);
    for (const mil of model.onlar ?? []) {
      if (mil.parent !== grup) continue;
      const t = (model.tekerler ?? []).find((m) => m.parent === mil);
      const r = t?.userData?.yaricap ?? mil.position.y;
      R = r;
      parcalar.push({ tur: 'mil', nesne: mil, tabanY: mil.position.y, idx: [temaslar.length] });
      temaslar.push({ x: mil.position.x, y: mil.position.y - r, z: mil.position.z });
    }
    for (const t of model.tekerler ?? []) {
      if (milSet.has(t.parent) || t.parent !== grup || !t.isMesh) continue;
      const a = altNoktalar(t);
      if (!a || a.sol.y === Infinity || a.sag.y === Infinity) continue;
      const r = t.userData?.yaricap ?? t.position.y;
      if (a.zBoy > r * 3.2) continue; // önü ve arkası tek ağda (sade sürüm): aks değil
      t.rotation.order = 'ZYX';
      const i0 = temaslar.length;
      for (const k of [a.sol, a.sag]) temaslar.push({ x: t.position.x + k.x, y: t.position.y + k.y, z: t.position.z + k.z });
      parcalar.push({ tur: 'aks', nesne: t, tabanY: t.position.y, idx: [i0, i0 + 1], iz: Math.max(0.3, (a.sol.x - a.sag.x) / 2) });
    }
  }
  const gecerli = temaslar.length >= 3;
  const EN = 0.07; // lastik yarı eninden biraz az (m)
  const SIK = sikisma ?? Math.min(0.11, Math.max(0.06, R * 0.3));
  const dy = new Float32Array(temaslar.length), dyOzel = [0, 0, 0, 0];

  // kok: konumu ve dönüşü bu karede yazılmış en üst grup (araba.grup ya da model.grup); s: sürüş (y'si tamponla kalkar)
  function guncelle(kok, yuzey, s = null) {
    if (!gecerli) return 0;
    grup.updateWorldMatrix(true, false);
    const e = grup.matrixWorld.elements, uy = Math.max(0.5, e[5]); // gövdenin yukarı ekseninin dünya y bileşeni
    let fazla = 0;
    for (let i = 0; i < temaslar.length; i++) {
      const t = temaslar[i];
      _v.set(t.x, t.y, t.z).applyMatrix4(grup.matrixWorld);
      dy[i] = (Math.max(yuzey(_v.x + e[0] * EN, _v.z + e[2] * EN), yuzey(_v.x - e[0] * EN, _v.z - e[2] * EN)) - _v.y) / uy; // lastiğin iki kenarı: yarısı bordüre binen teker bordürün içine girmez
      if (dy[i] - SIK > fazla) fazla = dy[i] - SIK;
    }
    // tampon: teker yay sonuna dayandıysa gövde kalkar (teker zemine gömülmez)
    if (fazla > 0.002) {
      const k = fazla * uy;
      kok.position.y += k;
      if (s) s.y += k;
      for (let i = 0; i < dy.length; i++) dy[i] -= fazla;
    }
    for (let i = 0; i < dy.length; i++) dy[i] = Math.max(-sarkma, Math.min(SIK, dy[i]));
    for (const p of parcalar) {
      if (p.tur === 'mil') p.nesne.position.y = p.tabanY + dy[p.idx[0]];
      else if (p.tur === 'aks') {
        const a = dy[p.idx[0]], b = dy[p.idx[1]];
        p.nesne.position.y = p.tabanY + (a + b) / 2;
        p.nesne.rotation.z = Math.asin(Math.max(-0.5, Math.min(0.5, (a - b) / (2 * p.iz))));
      } else {
        for (let i = 0; i < 4; i++) dyOzel[i] = dy[i] ?? 0;
        model.tekerOfsetAyarla(dyOzel);
      }
    }
    if (fazla > 0.002) kok.updateMatrixWorld();
    return fazla;
  }

  function sifirla() {
    for (const p of parcalar) {
      if (p.tur === 'mil') p.nesne.position.y = p.tabanY;
      else if (p.tur === 'aks') { p.nesne.position.y = p.tabanY; p.nesne.rotation.z = 0; }
      else model.tekerOfsetAyarla([0, 0, 0, 0]);
    }
  }

  return { guncelle, sifirla, gecerli, temasSayisi: temaslar.length, noktalar: temaslar };
}

// İlçe yapılarının çoğu (otopark, meydan, köprü) köylerden sonra kurulur ve yalnız zemin.yuzeyY'yi sarar: gorunurY döşemeyi görmüyor, araba 5-130 cm gömülüyordu.
// koyler.js gorunurY'yi bununla sarar. Sık sorulduğu için önce 16 m'lik karede döşeme var mı bakılır; yeni yapı sarınca karelere yeniden bakılır
export function dosemeliGorunur(z, gorunur) {
  const koy = z.yuzeyY, H = 16, kova = new Map(); let sar = koy, say = 0;
  const varMi = (x, w) => {
    if (z.yuzeyY !== sar || kova.size > 4000) { sar = z.yuzeyY; kova.clear(); }
    const i = Math.floor(x / H), j = Math.floor(w / H), k = i * 65536 + j, v = kova.get(k); if (v !== undefined && (v > 0 ? v : -v) > ++say) return v > 0;
    let d = false; for (let a = 0; a <= H && !d; a += 4) for (let b = 0; b <= H && !d; b += 4) d = Math.abs(z.yuzeyY(i * H + a, j * H + b) - koy(i * H + a, j * H + b)) > 0.004;
    const son = say + 2e5 + (k & 1023) * 100; kova.set(k, d ? son : -son); return d; // arada bir yeniden bakılır: döşemesini sonradan büyüten yapı olabilir
  };
  return (x, w) => { if (z.yuzeyY !== koy && varMi(x, w)) { const u = z.yuzeyY(x, w); if (Math.abs(u - koy(x, w)) > 0.004) return u; } return gorunur(x, w); };
}

// ---- duran araç ve trafik: gövde, dört tekerin altındaki GÖRÜNEN yüzeyden oturur (ölçü: araclar/arac-oturus-dene.mjs) ----
// çukur düz leke olarak çizilir (yolayrinti.js), derinliği yalnız sarsıntı içindir: teker çizilen yolun altına inmez
export const yolaCek = (z, x, w, y) => { const t = z.yolYuzey ? z.yolYuzey.y(x, w) : null; return t !== null && t !== undefined && y < t && t - y < 0.2 ? t : y; };
export const gorunenYuzey = (z) => (z._gorunenFn ??= (x, w) => yolaCek(z, x, w, z.gorunurY ? z.gorunurY(x, w) : z.yuzeyY ? z.yuzeyY(x, w) : z.y(x, w))); // köyler sonradan yüklenir: çağrıda bakılır
// zOn, zArka: dingillerin yeri, iz: teker yarı açıklığı. Dönüş sırası YXZ: rotation.set(-egim, yon, yatis). Yüzey burulmuşsa (dört teker bir düzlemde
// değilse) gövde kalkar, teker en çok 1,5 cm gömülür; burulma: düzlemden sapma (m), büyükse orası park yeri değildir
// orta: uzun araçta (tır, römork) aradaki dingilin yeri; tepede ve çukurda fark uçlarla paylaşılır
export function aracOturt(yuzey, x, z, yon, zOn, zArka, iz, o = {}, orta = null) {
  const c = Math.cos(yon), s = Math.sin(yon), L = zOn - zArka;
  let a = yuzey(x + iz * c + zOn * s, z - iz * s + zOn * c), b = yuzey(x - iz * c + zOn * s, z + iz * s + zOn * c), d = yuzey(x + iz * c + zArka * s, z - iz * s + zArka * c), e = yuzey(x - iz * c + zArka * s, z + iz * s + zArka * c);
  const w = (a - b - d + e) / 4; // burulma; büyükse (yol kenarı, kaldırımın ucu) araç üç tekerine oturur, en alçaktaki teker boşta kalır
  if (w > 0.06) { if (b < d) b = a + e - d; else d = a + e - b; } else if (w < -0.06) { if (a < e) a = b + d - e; else e = b + d - a; }
  const on = (a + b) / 2, arka = (d + e) / 2;
  o.egim = Math.asin(Math.max(-0.6, Math.min(0.6, (on - arka) / L)));
  o.yatis = Math.asin(Math.max(-0.5, Math.min(0.5, (a + d - b - e) / (4 * iz * Math.cos(o.egim)))));
  o.burulma = Math.abs(w);
  o.y = (arka * zOn - on * zArka) / L + (o.burulma > 0.06 ? 0 : Math.max(0, o.burulma - 0.015));
  if (orta !== null) { const f = (yuzey(x + iz * c + orta * s, z - iz * s + orta * c) + yuzey(x - iz * c + orta * s, z + iz * s + orta * c)) / 2 - o.y - orta * Math.sin(o.egim); if (Math.abs(f) > 0.02) o.y += f / 2; }
  return o;
}
// 4x4 (AraziSurus): fizik zemin.yuzeyY'yi ve pürüzü görür; köyde çizilen karo ve yol kesiti ondan santimlerce ayrılır. Çizilen teker görünen yüzeye değer (çamurda
// batması, basamağa tırmanışı, havadaki sarkması fizikteki gibi). ytler doldurulur; yay sonu aşılırsa gövdenin kalkacağı pay döner (m)
export function araziTekerleri(s, R, yuzey, ytler) {
  const se = Math.sin(s.egim), ce = Math.cos(s.egim), sr = Math.sin(s.yatis), cr = Math.cos(s.yatis), gx = Math.sin(s.yon), gz = Math.cos(s.yon), { sikisma, sarkma } = s.oz; let fazla = 0;
  for (let i = 0; i < 4; i++) {
    const t = s.tk[i], u = t.wx * cr, w = t.wz * ce, yer = yuzey(s.x + gx * w + gz * u, s.z + gz * w - gx * u) + camurDerinlik(t.camur) - t.bat - t.bas, yt = R + (yer - s.y - t.wz * se - t.wx * sr * ce) / (cr * ce);
    ytler[i] = Math.max(R - sarkma, t.temas ? yt : Math.max(t.yt, yt)); fazla = Math.max(fazla, ytler[i] - R - sikisma);
  }
  fazla = Math.min(0.2, fazla); if (fazla > 0) for (let i = 0; i < 4; i++) ytler[i] = Math.max(R - sarkma, Math.min(R + sikisma, ytler[i] - fazla));
  return fazla * cr * ce;
}
// oyuncunun bıraktığı araba (arabadan inince, haritadan gidince, av sahasında): konumu değişince ve 1,5 sn'de bir (karo ve yapılar sonradan yüklenir) oturur
export function duranArabaKur(araba, surus, zemin) {
  const o = {}; let x = NaN, z = 0, yon = 0, model = null, bekle = 0;
  return (dt) => {
    bekle -= dt; if (surus.x === x && surus.z === z && surus.yon === yon && araba.model === model && bekle > 0) return;
    ({ x, z, yon } = surus); model = araba.model; bekle = 1.5; const Y = gorunenYuzey(zemin), t = model ? (model._temas ??= tekerTemasKur(model)) : null, n = t?.gecerli ? t.noktalar : null, aks = model?.surusAyar?.aks ?? 2.6;
    const zOn = n ? Math.max(...n.map((q) => q.z)) : aks / 2, zArka = n ? Math.min(...n.map((q) => q.z)) : -aks / 2; aracOturt(Y, x, z, yon, zOn, zArka, n ? Math.max(...n.map((q) => q.x)) : 0.5, o);
    araba.grup.position.set(x, o.y, z); araba.grup.rotation.set(-o.egim, yon, o.yatis); if (n) t.guncelle(araba.grup, Y);
  };
}
