// Çarşı ve 300 m çevresi sokak donatısı (v2, kodla):
//   - Kaldırım + bordür ve yaya çarşısı döşeme deseni (iki ayrı ağ)
//   - Aydınlatma direkleri; yürüme çarşısının direği, babası, askısı ve tabelası carsi.js'ten (InstancedMesh)
//   - Park etmiş araçlar (arac-kalabalik.js; kavşak/bina korumalı)
//   - Çöp konteynerleri (tekerlekli, kapaklı, ~60 m arayla)
//   - Bahçe duvarı (0,6 m) + demir parmaklık (1,0 m, dikey çubuklar InstancedMesh)
//   - Kaldırım ve saksı ağaçları ortak mevsimlik kavak ve söğüt dokusunda
import { DOGU, YENI } from './ilce.js';
import { AVM } from './avm.js';
import * as THREE from './lib/three.module.js';
import { koyAgacKur } from './koy-agac.js';
import { aracKalabalikKur, parkAraci } from './arac-kalabalik.js';
import { inceEngelEkle, parkKutulari } from './ince-engel.js'; // ağaç, direk, konteyner ve park etmiş arabanın içinden geçilmez
import { refujParcalari, refujYakin, refujKur, refujDirekParcalari, refujLambaParcalari, refujLaleParcalari } from './refuj.js';
import { caddeTabelalari } from './cadde-tabela.js';
import { icindeMi } from './mahalle.js';
import { bahceDuvarKur } from './bahce-duvar.js';
import { sokakYasamKur } from './sokak-yasam.js';
import { binaKapilari } from './bina.js';
import { agParcala } from './ag-parcala.js';
import { NEFES, sonunaDek } from './uretec.js';
import { kureHesap, normalHesap } from './hizli-geo.js';
import { mezarlikKur } from './mezarlik.js';
import { girisDirekleri, girisYoluAgi } from './giris-yolu.js';
import { CADDE, carsiBabaParcalari, carsiDirekParcalari, carsiDosemeDokusu, carsiDosemeSer, carsiEsyaParcalari, carsiKatilar, carsiLambaBasi, carsiTabelaAgi, carsiYerlesim } from './carsi.js';
import { tasDosemeDokusu } from './tas-doseme.js';
import { askiCiz, askiSadeCiz, direkCiz, direkSadeCiz, dukkanOnuKur, esyaGeo, konteynerCiz, konteynerSadeCiz, mankenCiz, mankenSadeCiz, yakinGiydir } from './sokak-esya.js';

const YOL_PAY = { ana: 0.5, ara: 0.46, sokak: 0.42, servis: 0.4, toprak: 0.36, tas: 0.44, yaya: 0.48 };
function karistir(x, z, tohum = 0) {
  let h = Math.imul((Math.floor(x * 7.31) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 3.17) | 0) + tohum * 1013, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function alan(p) {
  let a = 0;
  for (let i = 0, n = p.length / 2; i < n; i++) {
    const j = (i + 1) % n;
    a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1];
  }
  return a / 2;
}

function yenidenOrnekle(p, adim) {
  const r = [[p[0], p[1], 0]];
  let s = 0;
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], L = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(L / adim));
    for (let k = 1; k <= n; k++) r.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, s + (L * k) / n]);
    s += L;
  }
  return r;
}

class Ag {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; this.n = 0; }
  nokta(x, y, z, c, u = 0, v = 0) { this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.u.push(u, v); return this.n++; }
  dortgen(a, b, c, d, col) {
    const i0 = this.nokta(a[0], a[1], a[2], col, a[3], a[4]); // [x, y, z, u, v]: uv verilmezse 0
    const i1 = this.nokta(b[0], b[1], b[2], col, b[3], b[4]);
    const i2 = this.nokta(c[0], c[1], c[2], col, c[3], c[4]);
    const i3 = this.nokta(d[0], d[1], d[2], col, d[3], d[4]);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
  yonluDortgen(a, b, c, d, dx, dy, dz, col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * dx + ny * dy + nz * dz >= 0) this.dortgen(a, b, c, d, col);
    else this.dortgen(a, d, c, b, col);
  }
  // Eksenli kutu (bahçe duvarı ve yatay parmaklık çubukları için)
  duvarKutu(ax, az, bx, bz, nx, nz, kalin, y0, y1, col, ustCol = col) {
    const h = kalin / 2;
    const a1 = [ax + nx * h, y0, az + nz * h], a2 = [ax - nx * h, y0, az - nz * h];
    const b1 = [bx + nx * h, y0, bz + nz * h], b2 = [bx - nx * h, y0, bz - nz * h];
    const a1u = [a1[0], y1, a1[2]], a2u = [a2[0], y1, a2[2]], b1u = [b1[0], y1, b1[2]], b2u = [b2[0], y1, b2[2]];
    const ex = bx - ax, ez = bz - az;
    this.yonluDortgen(a1, b1, b1u, a1u, nx, 0, nz, col);
    this.yonluDortgen(b2, a2, a2u, b2u, -nx, 0, -nz, col);
    this.yonluDortgen(a1u, b1u, b2u, a2u, 0, 1, 0, ustCol);
    this.yonluDortgen(a2, a1, a1u, a2u, -ex, 0, -ez, col);
    this.yonluDortgen(b1, b2, b2u, b1u, ex, 0, ez, col);
  }
  geometri() {
    if (!this.n) return null;
    const g = new THREE.BufferGeometry(), P = new Float32Array(this.p), I = this.n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), k = kureHesap(P);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.setAttribute('normal', new THREE.BufferAttribute(normalHesap(P, I, I.length), 3)); // hizli-geo.js: three'nin hesabıyla bit bit aynı
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(k[0], k[1], k[2]), k[3]);
    this.p = this.c = this.u = this.i = []; // ham listeler bırakılır (sokakta onlarca MB; kapanışlar Ag'ı bellekte tutuyor)
    return g;
  }
}

// renk null: geometri kendi köşe rengi ve normaliyle gelir (sokak-esya.js). Silindir, boru, küre hazır yumuşak normalini korur.
function parcalariBirlestir(parcalar) {
  const P = [], N = [], C = [], U = [];
  for (const [ham, renkHex] of parcalar) {
    const g = ham.index ? ham.toNonIndexed() : ham, kr = renkHex === null ? g.attributes.color : null;
    if (!kr && !/Cylinder|Tube|Sphere|Torus|Lathe|Capsule/.test(ham.type)) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const col = renkHex instanceof THREE.Color ? renkHex : new THREE.Color(renkHex ?? '#ffffff');
    for (let i = 0; i < pos.count; i++) {
      P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      if (kr) C.push(kr.getX(i), kr.getY(i), kr.getZ(i)); else C.push(col.r, col.g, col.b);
      U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    if (g !== ham) g.dispose();
    ham.dispose();
  }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  b.computeBoundingSphere();
  return b;
}

// ---------- Donatı geometrileri ----------
// Lamba başı ayrı InstancedMesh ("lamba_basi"): zaman.js gece yalnız bunu yakar
function lambaBasiGeometrisi() {
  return new THREE.BoxGeometry(0.24, 0.06, 0.46).translate(0, 6.16, 1.24);
}

function instancedKur(geometri, malzeme, konumlar, ad, renkler = null) {
  if (!konumlar.length) { geometri.dispose(); return null; }
  const m = new THREE.InstancedMesh(geometri, malzeme, konumlar.length);
  m.name = ad;
  const o = new THREE.Object3D();
  konumlar.forEach(([x, y, z, rotY, sx = 1, sy = sx, sz = sx], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, rotY, 0);
    o.scale.set(sx, sy, sz);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (renkler) m.setColorAt(i, renkler[i]);
  });
  m.castShadow = true;
  m.receiveShadow = true;
  m.computeBoundingSphere();
  return m;
}

// Mekânsal yakınlık kovası (direk, konteyner, park aracı ve kavşak denetimi için)
// kova anahtarı sayı, noktalar düz dizide (eskiden her sorguda "a,c" yazısı ve [x, z] dizileri: açılışta binlerce sorgu)
function noktaKova(hucre = 16) {
  const m = new Map(), anah = (a, c) => (a + 32768) * 65536 + (c + 32768);
  return {
    ekle(x, z) {
      const k = anah(Math.floor(x / hucre), Math.floor(z / hucre));
      let l = m.get(k);
      if (!l) m.set(k, (l = []));
      l.push(x, z);
    },
    yakinMi(x, z, r) {
      const gx = Math.floor(x / hucre), gz = Math.floor(z / hucre), s = Math.ceil(r / hucre);
      for (let dx = -s; dx <= s; dx++) for (let dz = -s; dz <= s; dz++) {
        const l = m.get(anah(gx + dx, gz + dz));
        if (!l) continue;
        for (let q = 0; q < l.length; q += 2) if (Math.hypot(l[q] - x, l[q + 1] - z) < r) return true;
      }
      return false;
    },
  };
}

// Kavşak düğümlerini bul: 2+ yolun paylaştığı köşeler
function kavsaklariBul(yollar, icinde) {
  const say = new Map();
  for (const y of yollar) {
    if (!y.p || y.p.length < 4) continue;
    const gorulen = new Set();
    for (let i = 0; i < y.p.length; i += 2) {
      const x = y.p[i], z = y.p[i + 1];
      if (!icinde(x, z)) continue;
      const k = `${Math.round(x * 0.5)},${Math.round(z * 0.5)}`;
      if (gorulen.has(k)) continue;
      gorulen.add(k);
      const e = say.get(k);
      if (e) e.n++;
      else say.set(k, { x, z, n: 1 });
    }
  }
  const kova = noktaKova(16);
  for (const e of say.values()) if (e.n >= 2) kova.ekle(e.x, e.z);
  return kova;
}

export const sokakKur = (...a) => sonunaDek(sokakUret(...a));
export function* sokakUret(sehir, zemin, bolgeler, malzeme, PALET, dizin = null, binaTanim = null, yolDiziniObj = null, mobil = false) {
  const grup = new THREE.Group();
  grup.name = 'sokak';
  const kutu = bolgeler?.carsi?.kutu;
  if (!Array.isArray(kutu) || kutu.length !== 4 || !sehir?.yollar?.length) return grup;

  // Çarşı kutusu + 300 m çevresi
  const CEVRE = 300;
  const bx0 = kutu[0] - CEVRE, bz0 = kutu[1] - CEVRE, bx1 = kutu[2] + CEVRE, bz1 = kutu[3] + CEVRE;
  const icindeKutu = (x, z) => x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1;
  const binaIcinde = (x, z) => !!dizin?.icinde?.(x, z);
  // bir yolun kaplamasına pay metreden yakın mı (kavşakta kaldırım, direk, ağaç, konteyner karşı yola taşmasın). Kendi yolundan
  // uzaklıklar: kaldırım iç örneği 0,2 · direk 0,52 · konteyner 1,05 · ağaç 1,35 m; paylar bunların altında
  const kaplamada = (x, z) => (YENI && yolDiziniObj?.seritte ? yolDiziniObj.seritte(x, z, 0.02) || !!sehir.darRefujBos?.(x, z) : yolUstu(x, z)); // kaldırım parçası başka yolun kaplamasına mı geliyor
  const yolUstu = (x, z, pay = 0.1) => (yolDiziniObj ? yolDiziniObj.mesafe(x, z) < pay : false) || !!sehir.darRefujBos?.(x, z); // dar refüj (dar-refuj.js) de dolu yer

  const kaldirimUst = new THREE.Color('#c6c0b4');
  const bordurRenk = new THREE.Color('#dedad0');
  const disKenarRenk = new THREE.Color('#9f998e');
  const beyaz = new THREE.Color(0xffffff), yayaAg = new Ag();
  const tasit = q => q.sinif !== 'yaya';
  const uygun = (x, z) => !yolDiziniObj || yolDiziniObj.mesafe(x, z, tasit) > 1.15;
  const duvarRenk = new THREE.Color('#bbb4a7');
  const duvarUst = new THREE.Color('#d1cabe');
  const demirRenk = new THREE.Color('#2c3035');

  const yolAg = new Ag();
  const bahceAg = new Ag();   // 0,6 m alçak duvar + yatay parmaklık çubukları (1 çizim çağrısı)

  const direkYer = [];
  const carsi = { direk: [], bas: [], baba: [], aski: [], manken: [], agac: [], esya: [], tabela: [] }; // yürüme çarşısı donatısı (carsi.js)
  let carsiEn = 13.6;
  const parkArac = []; // park etmiş araçlar (arac-kalabalik.js)
  const konteynerYer = [];
  const parmaklikYer = [];
  const agacYer = [];

  // refüjlü cadde (Ağrı Cd.; refuj.js): kolları ((DOGU ? y.ty : y.cadde)) çarşı kutusunun dışında da donatılır; kaldırım yalnız dış yanda, direk ve ağaç refüjde
  const refujler = refujParcalari(sehir), refujDirekYer = [], refujLaleYer = [], her = () => true;
  const caddeKose = new Set(sehir.yollar.filter((y) => (DOGU ? y.ty : y.cadde)).flatMap((y) => y.p.map((v, i) => (i % 2 ? null : v + ',' + y.p[i + 1]))));
  const kavsakKova = kavsaklariBul(sehir.yollar, (x, z) => icindeKutu(x, z) || caddeKose.has(x + ',' + z));
  const direkKova = noktaKova(16);
  const parkKova = noktaKova(10);
  const konteynerKova = noktaKova(24);
  const agacKova = noktaKova(14);
  const MAX_PARK = (YENI ? (mobil ? 420 : 640) : 285) + (refujler.length && !mobil ? 110 : 0); // tüm sokaklara eşit yayılan bütçe sınırı (önce tüm adaylar toplanır)
  const parkAday = [];
  const baslamaYeri = (x, z) => DOGU && Math.hypot(x - AVM.baslangic.x, z - AVM.baslangic.z) < 6; // oyunun başladığı arabanın dibine park edilmez (açılışta Şerif Usta orada bekler)
  const etek = zemin.etek ?? null; etek?.bagla(dizin); // kaldırımsız sokağın çakıl eteği (sokak-etek.js; yalnız Doğubayazıt)

  yield NEFES;
  const yolDonat = (y) => {
    if (!y.p || y.p.length < 4 || (y.s === 'toprak' && !y.arac) || y.k || y.kampus) return; // kampus: okul kapısından avluya giren yol, kaldırımı ve direği yok
    let bolgeYolu = !!y.kal;
    for (let i = 0; i < y.p.length; i += 2) {
      if (icindeKutu(y.p[i], y.p[i + 1])) { bolgeYolu = true; break; }
    }
    if (!bolgeYolu && !(DOGU ? y.ty : y.cadde)) return;
    const icinde = (DOGU ? y.ty || y.kal : y.cadde || y.kal) ? her : icindeKutu, cadde = (DOGU ? y.ty : y.cadde) ? sehir.caddeler.find((c) => c.ad === y.cadde) : null;

    const pay = YOL_PAY[y.s] ?? 0.42;

    // ---- Yaya çarşısı (s === 'yaya') ----
    if (y.s === 'yaya') {
      if (y.kendi) return; // döşemesini kendi modülü çizer (merkez-eskivan.js)
      const pts = yenidenOrnekle(y.p, 3); // alttaki yol şeridiyle (sahne.js) aynı duraklar ve aynı köşegen: şerit döşemenin üstüne çıkmaz
      const n = pts.length;
      const K = pts.map(([x, z, s], k) => {
        const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1];
        const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        return { x, z, s, tx, tz, nx: -tz, nz: tx };
      });

      const yari = y.g / 2;
      const kot = (x, z) => Math.max(zemin.y(x, z) + pay, zemin.yolYuzey?.y(x, z) ?? -Infinity) + 0.04;
      const kenar = (P, yan) => {
        const x = P.x + P.nx * yari * yan, z = P.z + P.nz * yari * yan;
        return yayaAg.nokta(x, kot(x, z), z, beyaz, (1 - yan) / 2, P.s / CADDE.desen);
      };
      if (DOGU) carsiDosemeSer(yayaAg, K, { kot, uygun, ic: icindeKutu, zemin }); // Doğubayazıt'ın döşemesi carsi-doseme.js'te
      else for (let k = 0; k < n - 1; k++) {
        const A = K[k], B = K[k + 1];
        if (!icindeKutu((A.x + B.x) / 2, (A.z + B.z) / 2)) continue;
        const a = kenar(A, 1), b = kenar(B, 1), c = kenar(B, -1), d = kenar(A, -1);
        yayaAg.i.push(a, b, d, d, b, c);
        // caddenin kenarıyla cephe arasında kalan şerit de döşeli (genişliği binaya göre değişir; fazlası binanın içinde kalır)
        for (const yan of [1, -1]) {
          const EK = 2.4, dis = (P) => [P.x + P.nx * (yari + EK) * yan, P.z + P.nz * (yari + EK) * yan];
          const pa = dis(A), pb = dis(B);
          if (!uygun(...pa) || !uygun(...pb)) continue;
          const u = yan > 0 ? EK / y.g : 1 - EK / y.g; // desen kaldırımın aynası
          const e = yayaAg.nokta(pa[0], kot(...pa), pa[1], beyaz, u, A.s / CADDE.desen), f = yayaAg.nokta(pb[0], kot(...pb), pb[1], beyaz, u, B.s / CADDE.desen);
          if (yan > 0) yayaAg.i.push(e, f, b, e, b, a); else yayaAg.i.push(d, c, f, d, f, e);
        }
      }

      // direk, baba, askı, tabela: videodaki yerleriyle carsi.js'te; bank ve saksı gerçekte yok
      carsiEn = y.g;
      const binaKot = (x, z) => {
        for (const T of binaTanim?.values() ?? []) {
          const p = T.taban;
          if (!p || Math.abs(p[0] - x) > 60 || Math.abs(p[1] - z) > 60 || !icindeMi(x, z, p)) continue;
          let m = -Infinity; for (let i = 0; i < p.length; i += 2) m = Math.max(m, zemin.y(p[i], p[i + 1]));
          return m; // bina.js'teki kot: tabanın en yüksek köşesi
        }
        return null;
      };
      const Y = carsiYerlesim(K, { genislik: y.g, kot, binaIcinde, uygun, binaKot });
      if (DOGU) for (const ad in carsi) carsi[ad].push(...Y[ad]); // Merkez'in çarşı donatısı merkez-carsi.js'te
      return;
    }

    // ---- Araç yolları: kaldırım + bordür, direk, park araçları, konteyner, yuvarlak taçlı ağaç ----
    const pts = yenidenOrnekle(y.p, 4);
    const n = pts.length;
    const K = pts.map(([x, z, s], k) => {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      return { x, z, s, tx, tz, nx: -tz, nz: tx };
    });

    const dIc = y.g / 2, yuk = 0.15; let dDis = dIc + (cadde?.kaldirim ?? 1.8), kalA = null; const disi = (P) => (kalA?.en2 === undefined ? dDis : dIc + kalA.en + (kalA.en2 - kalA.en) * Math.max(0, Math.min(1, (P.s - kalA.s0) / (kalA.s1 - kalA.s0)))); // en2: kaldırımın eni aralık boyunca değişir (agri-dogu.js)
    // kaldırımsız sokak (y.duz, sokak-veri.js): yanında evin, duvarın dibine kadar kaç metre boş; eşya oraya sığarsa konur, eteğin üstünde durur
    const bosluk = (P, w) => (y.duz && etek ? etek.acik(P.x + P.nx * dIc * w, P.z + P.nz * dIc * w, P.nx * w, P.nz * w) : 9), kenarY = (x, z) => (y.duz && etek ? etek.tabanY(x, z) : zemin.y(x, z) + pay + yuk);
    // yapı kaldırımın dış kenarına 1,6 m'den yakınsa kaldırım duvara kadar döşenir: arada yarım metrelik çukur kalmasın (sahne.js kaldirimda aynı kuralla basar)
    const duvara = (P, yan) => {
      const dDis = disi(P), ic = (o) => binaIcinde(P.x + P.nx * (dDis + o) * yan, P.z + P.nz * (dDis + o) * yan); let a = 0, b = [0.5, 1, 1.6].find(ic); if (!b || ic(0)) return dDis;
      for (let t = 0; t < 3; t++) { const o = (a + b) / 2; if (ic(o)) b = o; else a = o; } return dDis + b; // duvarın en çok 0,2 m içi: dükkânın camından içeride kaldırım görünmesin
    };

    // Yalnız kavşakta kesilen parçayı böl. Direk ve park noktaları aynı kalsın.
    for (const yan of cadde ? [1] : [1, -1]) for (const kal of y.duz ? (y.kal ?? []).filter((k) => k.yan === yan) : [null]) { // kaldırımsız yolda yalnız verilen aralıklar (sokak-veri.js)
      const uclar = new Map(), tz = kal ? (kal.tur ?? (kal.pembe ? 40 : 20)) : 0; if (kal) dDis = dIc + kal.en; kalA = kal; // tz: tozlu ya da pembe taşlı kaldırım (foto-zemin.js)
      const parca = (A, B, derinlik) => {
        if (!icinde((A.x + B.x) / 2, (A.z + B.z) / 2) || (kal && ((A.s + B.s) / 2 < kal.s0 || (A.s + B.s) / 2 >= kal.s1))) return; // komşu aralıkların arasında boşluk kalmaz
        const aIx = A.x + A.nx * dIc * yan, aIz = A.z + A.nz * dIc * yan;
        const dA = duvara(A, yan), dB = duvara(B, yan), aDx = A.x + A.nx * dA * yan, aDz = A.z + A.nz * dA * yan;
        const bIx = B.x + B.nx * dIc * yan, bIz = B.z + B.nz * dIc * yan;
        const bDx = B.x + B.nx * dB * yan, bDz = B.z + B.nz * dB * yan;

        const ortX = (aIx + aDx + bIx + bDx) / 4, ortZ = (aIz + aDz + bIz + bDz) / 4;
        // Duvar dış kenara değince kaldırımın açıkta kalan kısmını koru.
        if (binaIcinde(ortX, ortZ) && binaIcinde(aIx, aIz) && binaIcinde(bIx, bIz)) return;
        // parçanın köşeleri ve ortası başka yolun üstündeyse çizilmez (iç kenar kendi yolunun kenarında: biraz dışarıdan bakılır)
        const ic = (P, d) => [P.x + P.nx * d * yan, P.z + P.nz * d * yan];
        const kontroller = [ic(A, dIc + 0.2), ic(B, dIc + 0.2), ic(A, disi(A) - 0.05), ic(B, disi(B) - 0.05), [ortX, ortZ]];
        let kapali = 0;
        for (const [x, z] of kontroller) if (kaplamada(x, z)) kapali++;
        if (kapali) {
          if (kapali < kontroller.length && derinlik < (YENI ? 5 : 3) && Math.hypot(A.x - B.x, A.z - B.z) > (YENI ? 0.12 : 0.5)) { // yenilenen ilçede kaldırım yolun ağzına 12 cm kala biter, arada çukur kalmaz
            const M = { x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, nx: (A.nx + B.nx) / 2, nz: (A.nz + B.nz) / 2, s: (A.s + B.s) / 2 };
            parca(A, M, derinlik + 1); parca(M, B, derinlik + 1);
          }
          return;
        }

        const yAI = zemin.y(aIx, aIz) + pay, yAD = zemin.y(aDx, aDz) + pay;
        const yBI = zemin.y(bIx, bIz) + pay, yBD = zemin.y(bDx, bDz) + pay;
        const pAIu = [aIx, yAI + yuk, aIz], pADu = [aDx, yAD + yuk, aDz];
        const pBIu = [bIx, yBI + yuk, bIz], pBDu = [bDx, yBD + yuk, bDz];
        const pAIa = [aIx, yAI - 0.05, aIz], pBIa = [bIx, yBI - 0.05, bIz];
        const pADa = [aDx, yAD - pay - 0.04, aDz], pBDa = [bDx, yBD - pay - 0.04, bDz];
        if (YENI) { // uv: bordürden uzaklık + 1 ve yol boyu (foto-zemin.js bordür taşını, kırığı, tozu buna göre çizer); bordürün önü 0,5
          pAIu.push(tz + 1, A.s); pBIu.push(tz + 1, B.s); pADu.push(tz + 1 + dA - dIc, A.s); pBDu.push(tz + 1 + dB - dIc, B.s); pAIa.push(tz + 0.5, A.s); pBIa.push(tz + 0.5, B.s);
          for (const [o, u] of [[1, [pAIu, pADu, aIx, aIz, aDx, aDz, A]], [-1, [pBIu, pBDu, bIx, bIz, bDx, bDz, B]]]) { const k = u[2].toFixed(2) + ',' + u[3].toFixed(2); if (uclar.has(k)) uclar.delete(k); else uclar.set(k, [o, ...u]); }
          if (etek && (dA === disi(A) || dB === disi(B))) etek.disKenar(aDx, aDz, A.nx * yan, A.nz * yan, yAD + yuk, bDx, bDz, B.nx * yan, B.nz * yan, yBD + yuk); // arkası da eteğe oturur
        }

        yolAg.yonluDortgen(pAIu, pBIu, pBDu, pADu, 0, 1, 0, kaldirimUst);
        yolAg.yonluDortgen(pAIa, pBIa, YENI ? [bIx, yBI + yuk, bIz, tz + 0.5, B.s] : pBIu, YENI ? [aIx, yAI + yuk, aIz, tz + 0.5, A.s] : pAIu, -A.nx * yan, 0, -A.nz * yan, bordurRenk);
        yolAg.yonluDortgen(pADu, pBDu, pBDa, pADa, A.nx * yan, 0, A.nz * yan, disKenarRenk);
      };
      for (let k = 0; k < n - 1; k++) parca(K[k], K[k + 1], 0);
      for (const [o, ic, dis, ix, iz, dx, dz, P] of uclar.values()) { // açıkta kalan uç (sokak ağzı, kaldırımın bittiği yer) kapanır: içi boş görünmesin
        const L = Math.hypot(dx - ix, dz - iz) || 1, w = yan * o; yolAg.yonluDortgen([ix, zemin.y(ix, iz) - 0.04, iz, tz + 0.5, 0], [dx, zemin.y(dx, dz) - 0.04, dz, tz + 0.5, L], [dx, dis[1], dz, tz + 0.5, L], [ix, ic[1], iz, tz + 0.5, 0], (-(dz - iz) / L) * w, 0, ((dx - ix) / L) * w, bordurRenk); }
    }

    const toplamL = K[n - 1].s;

    // 2) Aydınlatma direkleri (~25 m, iki yanda şaşırtmalı)
    const dDirek = dIc + 0.52;
    let dSira = 0;
    if (!y.kal) for (let mes = 12; mes < toplamL - 6; mes += 26, dSira++) {
      const P = K.find((q) => q.s >= mes);
      if (!P || !icinde(P.x, P.z)) continue;
      if (cadde && (!DOGU || refujYakin(refujler, P.x, P.z, 24))) continue; // refüjün direkleri yeter; öbür ilçede direkleri ilce-cadde.js diker
      const yer = (w) => { const b = bosluk(P, w), d = y.duz ? dIc + Math.min(0.62, b - 0.16) : dDirek; return [P.x + P.nx * d * w, P.z + P.nz * d * w, w, b]; }, arada = ([x, z, w, b]) => b < 0.42 || [0, -3, 3].every((k) => [0.9, 1.9].some((e) => yolDiziniObj?.mesafe(x + P.nx * e * w + P.nz * k, z + P.nz * e * w - P.nx * k, tasit) < 0)); // iki yolun arasındaki dar aralığa direk dikilmez: öbür yana geçer
      let D = yer(cadde || dSira % 2 === 0 ? 1 : -1); if (!cadde && arada(D)) { D = yer(-D[2]); if (arada(D)) continue; }
      const [px, pz, yan] = D;
      if (binaIcinde(px, pz) || yolUstu(px, pz, 0.35) || direkKova.yakinMi(px, pz, 24)) continue;
      direkKova.ekle(px, pz);
      direkYer.push([px, kenarY(px, pz) - (y.duz ? 0.04 : 0), pz, Math.atan2(-P.nx * yan, -P.nz * yan)]);
    }

    // 3) Çöp konteyneri (~60 m'de bir kaldırım kenarında)
    const dKont = dIc + (y.duz ? 0.72 : 1.05);
    let kSira = 0;
    if (!y.kal) for (let mes = 22; mes < toplamL - 12; mes += 60, kSira++) {
      const P = K.find((q) => q.s >= mes);
      if (!P || !icinde(P.x, P.z)) continue;
      const yan = !cadde && kSira % 2 === 0 ? -1 : 1;
      const px = P.x + P.nx * dKont * yan, pz = P.z + P.nz * dKont * yan;
      if (binaIcinde(px, pz) || yolUstu(px, pz, 0.75) || kavsakKova.yakinMi(px, pz, 12) || konteynerKova.yakinMi(px, pz, 52) || direkKova.yakinMi(px, pz, 2.5) || bosluk(P, yan) < 1.35) continue;
      konteynerKova.ekle(px, pz);
      konteynerYer.push([px, kenarY(px, pz), pz, Math.atan2(P.tx, P.tz)]);
    }

    // 4) Yuvarlak taçlı kaldırım ağaçları (~22 m arayla sokak/ara/ana kaldırımında)
    if (!cadde && !y.duz && (y.s === 'sokak' || y.s === 'ara' || y.s === 'ana')) {
      const dAgac = dIc + 1.35;
      let aSira = 0;
      for (let mes = 9; mes < toplamL - 9; mes += 22, aSira++) {
        const P = K.find((q) => q.s >= mes);
        if (!P || !icinde(P.x, P.z) || sehir.agacOlculu?.some((q) => icindeMi(P.x, P.z, q))) continue;
        const yan = aSira % 2 === 0 ? 1 : -1;
        const px = P.x + P.nx * dAgac * yan, pz = P.z + P.nz * dAgac * yan;
        if (binaIcinde(px, pz) || yolUstu(px, pz, 0.95) || kavsakKova.yakinMi(px, pz, 9) || agacKova.yakinMi(px, pz, 16) || direkKova.yakinMi(px, pz, 3.2)) continue;
        const r = karistir(px, pz, 19);
        const s = 0.78 + r * 0.44;
        // Taç çapı ve cepheden çıkan tente veya balkon için açıklık bırak.
        if (dizin?.enYakinKenar?.(px, pz, 1.86 * s + 1.25)) continue;
        agacKova.ekle(px, pz);
        // Önceki taç genişliğinin dışına çıkma. Dar kavak ve yuvarlak taçlı sokak ağacı aynı noktaları kullanır.
        const tur = karistir(pz, px, 23) < 0.22 ? 0 : 2;
        agacYer.push({ x: px, y: zemin.y(px, pz) + pay + yuk + 0.04, z: pz, yon: r * 6.28,
          tur, boy: Math.max(5.1, (tur ? 5.25 : 6.0) * s), en: (tur ? 3.64 : 1.88) * s });
      }
    }

    // 5) Park etmiş araçlar: tüm sokak/ara yollarından adayları topla (sonra eşit dağıtım)
    if (((y.s === 'sokak' || y.s === 'ara' || y.arac) && y.g >= (y.duz ? 4.6 : 5.4)) || (YENI && cadde)) { // dar sokakta park eden araba yolu kapatır: yanında ~3,5 m geçit kalsın // caddede dış kenar boydan boya dolu (video: ~%65)
      const dPark = Math.max(0.8, dIc - (y.duz ? 0.72 : 0.92)); // kaldırımsız sokakta araba duvarın dibine yanaşır, dış tekeri çakıldadır
      const yanlar = y.g >= (y.duz ? 6.6 : 7.2) && !cadde ? [1, -1] : [y.duz && karistir(y.p[0], y.p[1], 43) < 0.5 ? -1 : 1], doluluk = cadde ? 0.68 : y.duz ? 0.3 : YENI ? 0.5 : 0.30; // caddede ~%65, merkezin sokaklarında yarısı (v03, v06), tozlu ara sokakta seyrek (v07)
      for (const yan of yanlar) {
        for (let mes = cadde ? 24 : 13; mes < toplamL - 13; mes += 6.5) { // caddenin başında şerit değiştiren trafiğe yer
          const P = K.find((q) => q.s >= mes);
          if (!P || !icinde(P.x, P.z) || (cadde && !DOGU && !icindeKutu(P.x, P.z))) continue; // Merkez bulvarında yalnız çarşı boyunca (video m05, m12)
          let px = P.x + P.nx * dPark * yan, pz = P.z + P.nz * dPark * yan;
          if (sehir.darRefujBos?.(P.x + P.nx * (dIc + 0.4) * yan, P.z + P.nz * (dIc + 0.4) * yan)) continue; // refüj yanına park edilmez
          if (karistir(px, pz, 41) > doluluk) continue;
          if (y.duz) { const acik = bosluk(P, yan) > 0.85; if (!acik && y.g < 5.4) continue; if (acik) { px += P.nx * 0.34 * yan; pz += P.nz * 0.34 * yan; } } // yanı açıksa biraz daha dışarı: dar sokakta 3,3 m geçit kalır
          if (kavsakKova.yakinMi(px, pz, cadde ? 10 : 12) || parkKova.yakinMi(px, pz, 5.8)) continue;
          if (baslamaYeri(px, pz)) continue;
          if (binaIcinde(px, pz) || binaIcinde(px + P.tx * 2.1, pz + P.tz * 2.1) || binaIcinde(px - P.tx * 2.1, pz - P.tz * 2.1)) continue;
          if (yolDiziniObj && (yolDiziniObj.mesafe(px, pz, tasit) < -1.3 || yolDiziniObj.mesafe(px, pz, (q) => tasit(q) && q.g < 4.4) < 0.9 || yolDiziniObj.mesafe(px, pz, (q) => tasit(q) && q.g < 5.4) < -0.4)) continue; // yandaki yolun ortasına ya da dar servis yoluna taşar
          parkKova.ekle(px, pz);
          const yonX = yan > 0 ? P.tx : -P.tx, yonZ = yan > 0 ? P.tz : -P.tz;
          const rot = Math.atan2(yonX, yonZ);
          parkAday.push({ yer: [px, zemin.y(px, pz), pz, rot], sira: karistir(px, pz, 53) - (cadde ? 1 : 0) });
        }
      }
    }
  }

  for (const y of sehir.yollar) { yolDonat(y); yield NEFES; }
  // Tüm sokaklardan toplanan adaylar bütçe sınırını aşarsa tüm alana eşit (rastgele-deterministik) seyrelt
  if (parkAday.length > MAX_PARK) parkAday.sort((a, b) => a.sira - b.sira);
  for (const { yer } of parkAday) { if (parkArac.length >= MAX_PARK) break; const a = parkAraci(yer, (t) => karistir(yer[0], yer[2], t), zemin); if (!a.egri) parkArac.push(a); } // dört tekeri bir düzleme oturmayan yere park edilmez

  // çizilmiş otoparklar (veri/mahalle/*.json "araclar"): uyduda araçların durduğu sıralar; telefonda yarısı
  (sehir.otoparkArac ?? []).forEach(([x, z, yon, tur], i) => { // tur: belli araç (duraktaki taksi), her zaman yerinde
    if ((mobil && i % 2 && !tur) || baslamaYeri(x, z) || binaIcinde(x, z) || (yolDiziniObj && (yolDiziniObj.mesafe(x, z, tasit) < -0.8 || yolDiziniObj.mesafe(x, z, (q) => tasit(q) && q.g < 5) < -0.2))) return; const r = karistir(x, z, 61); if (r < 0.12 && !tur) return; // boş yer; yolun ortasına düşen araç da konmaz
    const a = parkAraci([x, zemin.y(x, z), z, yon + (r - 0.5) * 0.08 + (!tur && karistir(z, x, 62) < 0.4 ? Math.PI : 0)], (t) => karistir(x, z, t), zemin, true, tur); if (!a.egri) parkArac.push(a);
  });

  // ---- 6) Bahçe duvarı (0,6 m) + demir parmaklık (1,0 m dikey çubuklar InstancedMesh) ----
  // Yola bakan ama yoldan > 3 m geride duran binaların önüne, bina ön yüzüne paralel
  const yolMes = yolDiziniObj?.mesafe;
  if (binaTanim && yolMes) {
    const MAX_CUBUK = 3200;
    for (const T of binaTanim.values()) {
      if (parmaklikYer.length >= MAX_CUBUK) break;
      if (T.dukkan || T.tur === 'cami' || T.tur === 'tarihi' || T.parmaklik === false) continue; // parmaklik: false → duvarı uydudan ölçülmüş mahalle
      const p = T.taban;
      if (!p || p.length < 6) continue;
      const nK = p.length / 2;
      let cx = 0, cz = 0;
      for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; }
      cx /= nK; cz /= nK;
      if (!icindeKutu(cx, cz)) continue;

      const sgn = alan(p) > 0 ? -1 : 1; // saat tersiyse dış normali çevir
      for (let i = 0; i < nK && parmaklikYer.length < MAX_CUBUK; i++) {
        const j = (i + 1) % nK;
        const ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
        const L = Math.hypot(bx - ax, bz - az);
        if (L < 4.0) continue;
        const ex = (bx - ax) / L, ez = (bz - az) / L;
        const nx = -ez * sgn, nz = ex * sgn;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;

        const mes = yolMes(mx, mz);
        if (!(mes > 3.0 && mes < 13.0)) continue;
        // Kenar gerçekten yola mı bakıyor?
        if (yolMes(mx + nx * 1.5, mz + nz * 1.5) > mes - 0.7) continue;

        const off = Math.min(mes - 2.2, Math.max(1.3, mes * 0.52));
        const wx0 = ax + nx * off, wz0 = az + nz * off;
        const wx1 = bx + nx * off, wz1 = bz + nz * off;
        const wmx = (wx0 + wx1) / 2, wmz = (wz0 + wz1) / 2;
        if (yolMes(wmx, wmz) < 2.0 || yolMes(wx0, wz0) < 1.9 || yolMes(wx1, wz1) < 1.9) continue;
        if (binaIcinde(wmx, wmz) || binaIcinde(wx0, wz0) || binaIcinde(wx1, wz1)) continue;

        // 6 m'den uzun duvarlarda ortada 1,4 m bahçe kapısı boşluğu bırak
        const parcalar = L > 6.5 ? [[0, L / 2 - 0.7], [L / 2 + 0.7, L]] : [[0, L]];
        const rotY = Math.atan2(ex, ez);
        for (const [s0, s1] of parcalar) {
          if (s1 - s0 < 1.2) continue;
          const xA = wx0 + ex * s0, zA = wz0 + ez * s0;
          const xB = wx0 + ex * s1, zB = wz0 + ez * s1;
          const yTaban = Math.min(zemin.y(xA, zA), zemin.y(xB, zB)) - 0.25;
          const yUst = Math.max(zemin.y(xA, zA), zemin.y(xB, zB)) + 0.60;
          // 0,6 m alçak duvar + harpuşta + 2 yatay demir lama
          bahceAg.duvarKutu(xA, zA, xB, zB, nx, nz, 0.24, yTaban, yUst, duvarRenk, duvarUst);
          bahceAg.duvarKutu(xA, zA, xB, zB, nx, nz, 0.045, yUst + 0.14, yUst + 0.19, demirRenk);
          bahceAg.duvarKutu(xA, zA, xB, zB, nx, nz, 0.045, yUst + 0.94, yUst + 0.99, demirRenk);
          // 1,0 m dikey demir parmaklık çubukları (InstancedMesh)
          const cAdet = Math.max(2, Math.floor((s1 - s0) / 0.55) + 1);
          for (let c = 0; c < cAdet && parmaklikYer.length < MAX_CUBUK; c++) {
            const s = s0 + ((s1 - s0) * c) / Math.max(1, cAdet - 1);
            const cxP = wx0 + ex * s, czP = wz0 + ez * s;
            parmaklikYer.push([cxP, yUst + 0.50, czP, rotY]);
          }
        }
      }
    }
  }

  yield NEFES;
  // ---------- Malzemeler (üslup kancasından; InstancedMesh konturu kapalı) ----------
  const yolM = malzeme('yol', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 }); // sabit kaydırma: teker altını örtmez
  const donatiM = malzeme('bina', { vertexColors: true });
  donatiM.userData.outlineParameters = { visible: false };
  // örnekli, düz ve toplu (BatchedMesh) ağ aynı malzemeyi paylaşınca three her karede programı yeniden denetler: her biçime kendi malzemesi (program ortak kalır)
  const donatiDuzM = malzeme('bina', { vertexColors: true }), donatiTopluM = malzeme('bina', { vertexColors: true }); for (const m of [donatiDuzM, donatiTopluM]) m.userData.outlineParameters = { visible: false };
  const lambaM = malzeme('bina', { color: YENI ? '#f4f2ea' : '#fff1c4' });
  lambaM.userData.outlineParameters = { visible: false };
  const duvarM = malzeme('bina', { vertexColors: true });
  const parmaklikM = malzeme('bina', { color: '#2a2e33' });
  parmaklikM.userData.outlineParameters = { visible: false };
  for (const [x, y, z, yon] of carsi.agac) agacYer.push({ x, y, z, yon, tur: 2, boy: 8.2, en: 5.8 });
  const korkAg = new Ag(); // Şehitlik Caddesi'nin boyalı korkuluğu (refuj-korkuluk.js)
  const refuj = refujKur(refujler, zemin, { ag: yolAg, renkAg: korkAg, agacYer, direkYer: refujDirekYer, laleYer: refujLaleYer, bordurRenk, mobil, malzemeYap: (map) => { const m = malzeme('bina', { map, alphaTest: 0.35, side: THREE.DoubleSide }); m.userData.outlineParameters = { visible: false }; return m; } });
  if (refuj) grup.add(refuj); if (korkAg.n) { const m = new THREE.Mesh(korkAg.geometri(), duvarM); m.name = 'refuj_korkuluk'; m.castShadow = !mobil; m.receiveShadow = true; grup.add(m); }
  const refujKot = (x, z) => sehir.refujKot?.(x, z, zemin) ?? zemin.y(x, z) + 0.6; // çevre yolunun refüjü (cevre-yolu.js): üstünün kotu
  for (const [x, z, rot] of sehir.refujDirek ?? []) refujDirekYer.push([x, refujKot(x, z) - 0.05, z, rot]); // çift kollu direkler
  for (const [x, z, t, boy, refujde, en] of sehir.mahalleAgac ?? []) { if (yolDiziniObj && yolDiziniObj.mesafe(x, z, tasit) < 0) continue; // bahçe ağaçları: yeri, boyu ve dar mı yayvan mı olduğu uydudan; yayvanların türü (meyve, sokak ağacı, söğüt) tahmin
    const r = karistir(z, x, 23), tur = !t ? 0 : t === 5 ? 2 : boy > 7 && r < 0.3 ? 1 : r < 0.66 ? 3 : 2; // t 5: sıra ağaç, hepsi aynı tür; refujde 2: kaldırımın üstünde
    agacYer.push({ x, y: refujde === 2 ? zemin.y(x, z) + 0.6 : refujde ? refujKot(x, z) - 0.03 : zemin.y(x, z) - 0.05, z, yon: karistir(x, z, 19) * 6.28, tur, boy, en: en ?? boy * [0.29, 1.05, 0.86, 1.08][tur] });
  }
  yield NEFES;
  const agaclar = koyAgacKur(agacYer, { mobil, zemin });
  if (agaclar) { agaclar.name = 'sehir_agac'; grup.add(agaclar); }

  // Yaya caddesinin yol boyunca ilerleyen ayrı taş dokusu var.
  yield NEFES;
  const doseme = yayaAg.geometri();
  if (doseme) {
    const mat = yolM.clone();
    if (typeof document !== 'undefined') mat.map = DOGU ? carsiDosemeDokusu(carsiEn, mobil) : tasDosemeDokusu(carsiEn, mobil);
    const m = new THREE.Mesh(doseme, mat);
    m.name = 'yaya_doseme'; m.receiveShadow = true;
    grup.add(m);
  }
  const tabela = carsiTabelaAgi(carsi.tabela, (map) => { const m = malzeme('bina', { vertexColors: true, map }); m.userData.outlineParameters = { visible: false }; return m; }, { mobil });
  if (tabela) grup.add(tabela);
  const caddeTabela = refujler.length && binaTanim ? caddeTabelalari(binaTanim.values(), zemin, (map) => { const m = malzeme('bina', { vertexColors: true, map }); m.userData.outlineParameters = { visible: false }; return m; }, { mobil, kapali: binaIcinde }) : null;
  if (caddeTabela) grup.add(caddeTabela.ag);
  yield NEFES;
  if (carsi.esya.length) { // çöp kutuları, masalar, taksi kulübesi: tek ağ
    const m = new THREE.Mesh(parcalariBirlestir(carsiEsyaParcalari(carsi.esya)), donatiDuzM);
    m.name = 'carsi_esya'; m.castShadow = true; m.receiveShadow = true; grup.add(m);
  }
  if (etek) grup.add(etek.ag(malzeme('yol', { vertexColors: true }), mobil));
  const yGeo = yolAg.geometri();
  if (yGeo) {
    const m = new THREE.Group(); m.name = 'kaldirim_yaya'; // karolar: 14 mahallenin kaldırımı tek ağken her karede hepsi çiziliyordu
    for (const g of agParcala(yGeo)) { const k = new THREE.Mesh(g, yolM); k.name = 'kaldirim_karo'; k.receiveShadow = true; m.add(k); }
    grup.add(m);
  }
  // 2) Bahçe duvarları (1 çizim çağrısı)
  const bGeo = bahceAg.geometri();
  if (bGeo) {
    const m = new THREE.Mesh(bGeo, duvarM);
    m.name = 'bahce_duvar'; m.castShadow = true; m.receiveShadow = true;
    grup.add(m);
  }

  yield NEFES;
  const mDuvar = bahceDuvarKur(sehir.mahalleDuvar, etek ? Object.assign(Object.create(zemin), { y: etek.duvarY }) : zemin, { // kaldırımsız sokakta duvar ve bahçe kapısı eteğin kotunda durur
    mobil, binaIcinde: dizin?.icinde ?? binaIcinde, kapilar: binaTanim && yolDiziniObj ? { tanimlar: binaTanim.values(), bul: (T) => binaKapilari(T, { yolMesafe: (x, z) => yolDiziniObj.mesafe(x, z) }) } : null, malzemeYap: (map) => malzeme('bina', { vertexColors: true, map }) }); // mahallelerin bahçe duvarları (uydudan)
  if (mDuvar) { grup.add(mDuvar.ag); const eskiE = zemin.engelMi; zemin.engelMi = (x, z) => mDuvar.engelMi(x, z) || (eskiE ? eskiE(x, z) : false); }

  yield NEFES;
  const mezarlik = mezarlikKur(sehir.mezarliklar, zemin, { mobil, malzeme, binaIcinde });
  if (mezarlik) { grup.add(mezarlik.grup); const eskiE = zemin.engelMi; zemin.engelMi = (x, z) => mezarlik.engelMi(x, z) || (eskiE ? eskiE(x, z) : false); }

  // Kasaba girişi (giris-yolu.js): bölünmüş yolların refüj direkleri direk ağına katılır; levha ve çit tek ağ
  const girisBos = (x, z, pay) => !binaIcinde(x, z) && !yolUstu(x, z, pay);
  const girisDirek = girisDirekleri(sehir, zemin, girisBos); direkYer.push(...girisDirek, ...(sehir.yolDirek ?? []).map(([x, z, rot, boy = 1.5]) => [x, (sehir.darRefujBos?.(x, z) ? refujKot(x, z) : zemin.y(x, z)) - 0.05, z, rot, 1, boy, 1.7])); // yolDirek: tek kollu yol direkleri (cevre-yolu.js, sokak-kenar.js)
  const giris = girisYoluAgi(sehir, zemin, girisBos, girisDirek, (map) => { const m = malzeme('bina', { map, alphaTest: 0.4, side: THREE.DoubleSide }); m.userData.outlineParameters = { visible: false }; return m; });
  if (giris) grup.add(giris);
  yield NEFES;

  if (caddeTabela) { // Ağrı Cd. dükkânlarının önündeki eşya: kaldırımda, yolun ve direklerin dışında
    const onu = dukkanOnuKur(caddeTabela.liste, zemin, donatiTopluM, { mobil, bos: (x, z, gecit) => !binaIcinde(x, z) && !yolUstu(x, z, gecit ? 0.05 : 0.6) && (gecit || (!direkKova.yakinMi(x, z, 0.7) && !agacKova.yakinMi(x, z, 1) && !konteynerKova.yakinMi(x, z, 1.4))) && !zemin.engelMi?.(x, z) });
    if (onu) { grup.add(onu.ag); grup.userData.dukkanOnu = onu; const eskiE = zemin.engelMi; zemin.engelMi = (x, z) => onu.engelMi(x, z) || (eskiE ? eskiE(x, z) : false); }
  }

  yield NEFES;
  inceEngelEkle(zemin, carsiKatilar(carsi)); // çarşının taksi kulübesi, babaları, askıları, mankenleri, masaları, çöp kutuları
  inceEngelEkle(zemin, { daire: [...agacYer.map((a) => [a.x, a.z]), ...[...direkYer, ...carsi.direk, ...refujDirekYer].map((q) => [q[0], q[2]])], kutu: [...konteynerYer.map(([x, , z, yon]) => [x, z, yon, 0.65, 0.47]), ...parkKutulari(parkArac)] });

  // tozlu ara sokağın kenarı: moloz, kum, odun … (sokak-yasam.js; yalnız Doğubayazıt)
  const yasam = etek ? sokakYasamKur(sehir, zemin, { yd: yolDiziniObj, dizin, duvar: mDuvar, malzeme: donatiTopluM, mobil, bos: etek.bos }) : null;
  if (yasam) { grup.add(yasam.ag); grup.userData.yasam = yasam; }

  // 3–11) InstancedMesh donatılar (toplam <= 11 çizim çağrısı); direk, konteyner, askı ve mankenin yakındakileri ayrıntılı (yakinGiydir)
  const park = aracKalabalikKur(parkArac, { mobil }); if (park) grup.add(park.grup);
  const parmaklikCubukGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.0, 3, 1, true);

  const YAKIN = { direkler: [YENI ? (o) => direkCiz(o, true) : direkCiz, 70, 40, 24, 8], konteynerler: [konteynerCiz, 60, 16, 24, 6], carsi_aski: [askiCiz, 55, 12, 18, 4], carsi_manken: [mankenCiz, 55, 14, 18, 5] }; // [çizim, masaüstü m ve adet, telefon m ve adet]
  for (const m of [
    instancedKur(esyaGeo(YENI ? (o) => direkSadeCiz(o, true) : direkSadeCiz), donatiM, direkYer, 'direkler'),
    instancedKur(lambaBasiGeometrisi(), lambaM, direkYer, 'lamba_basi'),
    instancedKur(parcalariBirlestir(carsiDirekParcalari()), donatiM, carsi.direk, 'carsi_direk'),
    instancedKur(carsiLambaBasi(), lambaM, carsi.bas, 'lamba_basi_carsi'),
    instancedKur(parcalariBirlestir(refujDirekParcalari()), donatiM, refujDirekYer, 'refuj_direk'),
    instancedKur(parcalariBirlestir(refujLambaParcalari()), lambaM, refujDirekYer, 'lamba_basi_refuj'),
    instancedKur(parcalariBirlestir(refujLaleParcalari()), lambaM, refujLaleYer, 'refuj_lale_lamba'),
    instancedKur(parcalariBirlestir(carsiBabaParcalari()), donatiM, carsi.baba, 'babalar'),
    instancedKur(esyaGeo(askiSadeCiz), donatiM, carsi.aski, 'carsi_aski'),
    instancedKur(esyaGeo(mankenSadeCiz), donatiM, carsi.manken, 'carsi_manken'),
    instancedKur(esyaGeo(konteynerSadeCiz), donatiM, konteynerYer, 'konteynerler'),
    instancedKur(parmaklikCubukGeo, parmaklikM, parmaklikYer, 'parmaklik_cubuk'),
  ]) {
    if (!m) continue;
    grup.add(m); const Y = YAKIN[m.name]; if (Y) grup.add(yakinGiydir(m, esyaGeo((o) => Y[0](o), mobil), mobil ? { R: Y[3], N: Y[4] } : { R: Y[1], N: Y[2] }));
  }

  return grup;
}
