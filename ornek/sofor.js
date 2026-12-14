// Köy şoförlüğü: kasabadaki minibüs durağından (OSM'deki otobüs/minibüs durakları; adları yok) köylere yolcu taşıma.
// Durakta minibüse bin (F) → dur, sefer seç (1/2/3) → yolcular kapıya yürüyüp biner → köye sür (mini haritada yol, yerde
// parlayan halka) → evin önünde dur → yolcu iner, ücret + bahşiş (sarsıntısız ve dikkatli sürüşe göre) → dönüşte köyde el sallayan
// köylüleri al → durağa dön → sefer özeti. Hedef evler köy verisindeki gerçek bina tabanları (OSM / Microsoft); "ev 3" gibi adlanır.
// Minibüs kipi ('minibus'): Surus (ağır araç ayarı), minibus.js modeli, dört kamera (Yakın, Geniş, Yüksek, Kabin).
import * as THREE from './lib/three.module.js';
import { Surus } from './surus.js';
import { AYAR } from './sahne.js';
import { minibusOlustur } from './minibus.js';
import { aracModeliOlustur } from './araclar-modeller.js';
import { karakterOlustur } from './karakter.js';

const OZ = { max: 24, maxGeri: 6, torkTaban: 3.5, torkEk: 2.3, cekis: 8.8, fren: 12.5, camurMu: 0.2, camurDirenc: 1.0, kazmaCeza: 0.5, burun: 3.1, yariEn: 1.0, aks: 3.4, dikEsik: 0.5 };
const KAMERALAR = [
  { ad: 'Yakın', geri: 12, yuk: 4.6, bakIleri: 5, bakYuk: 2.2 },
  { ad: 'Geniş', geri: 20, yuk: 8, bakIleri: 7, bakYuk: 2.4 },
  { ad: 'Yüksek', geri: 48, yuk: 34, bakIleri: 8, bakYuk: 2.0 },
  { ad: 'Kabin', kabin: true },
];
const TL = (v) => `${Math.round(v).toLocaleString('tr-TR')} ₺`;
const KM = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`);

// ---------------- yol ağı (kasaba + ilçe yolları) ve A* ----------------
class YolAgi {
  constructor() { this.x = []; this.z = []; this.k = []; this.anah = new Map(); this.kova = new Map(); }
  dugum(x, z) {
    const a = Math.round(x * 2) + ',' + Math.round(z * 2);
    let i = this.anah.get(a);
    if (i === undefined) { i = this.x.push(x) - 1; this.z.push(z); this.k.push([]); this.anah.set(a, i); }
    return i;
  }
  kenar(a, b, carpan = 1) { if (a === b) return; const L = Math.hypot(this.x[b] - this.x[a], this.z[b] - this.z[a]) * carpan; this.k[a].push(b, L); this.k[b].push(a, L); }
  hat(noktalar, carpan) { let o = this.dugum(noktalar[0][0], noktalar[0][1]); for (let i = 1; i < noktalar.length; i++) { const s = this.dugum(noktalar[i][0], noktalar[i][1]); this.kenar(o, s, carpan); o = s; } }
  bitir() {
    const H = 60, K = (a, c) => a * 100003 + c;
    for (let i = 0; i < this.x.length; i++) { if (!this.k[i].length) continue; const a = K(Math.floor(this.x[i] / H), Math.floor(this.z[i] / H)); let L = this.kova.get(a); if (!L) this.kova.set(a, (L = [])); L.push(i); }
    this.H = H; this.K = K;
    // çıkmaz uçları (ilçe yolu kasaba sınırında kesik) 30 m içindeki başka bir düğüme bağla
    for (let i = 0; i < this.x.length; i++) {
      if (this.k[i].length !== 2) continue;
      const j = this.enYakin(this.x[i], this.z[i], 30, (q) => q !== i && q !== this.k[i][0]);
      if (j >= 0) this.kenar(i, j, 1.3);
    }
  }
  enYakin(x, z, sinir = 600, filtre = null) {
    let en = -1, d = sinir;
    const r = Math.ceil(sinir / this.H), a0 = Math.floor(x / this.H), c0 = Math.floor(z / this.H);
    for (let a = a0 - r; a <= a0 + r; a++) for (let c = c0 - r; c <= c0 + r; c++) for (const i of this.kova.get(this.K(a, c)) ?? []) {
      if (filtre && !filtre(i)) continue;
      const e = Math.hypot(this.x[i] - x, this.z[i] - z); if (e < d) { d = e; en = i; }
    }
    return en;
  }
  bul(ax, az, bx, bz) {
    const s = this.enYakin(ax, az), h = this.enYakin(bx, bz);
    if (s < 0 || h < 0) return null;
    const hx = this.x[h], hz = this.z[h], g = new Map([[s, 0]]), once = new Map(), yigin = [[Math.hypot(this.x[s] - hx, this.z[s] - hz), s]];
    const it = (e) => { yigin.push(e); let i = yigin.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (yigin[p][0] <= yigin[i][0]) break; [yigin[p], yigin[i]] = [yigin[i], yigin[p]]; i = p; } };
    const al = () => { const ust = yigin[0], son = yigin.pop(); if (yigin.length) { yigin[0] = son; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < yigin.length && yigin[l][0] < yigin[m][0]) m = l; if (r < yigin.length && yigin[r][0] < yigin[m][0]) m = r; if (m === i) break; [yigin[m], yigin[i]] = [yigin[i], yigin[m]]; i = m; } } return ust; };
    const kapali = new Set();
    while (yigin.length) {
      const [, u] = al();
      if (u === h) break;
      if (kapali.has(u)) continue; kapali.add(u);
      const K = this.k[u], gu = g.get(u);
      for (let q = 0; q < K.length; q += 2) {
        const v = K[q], yeni = gu + K[q + 1];
        if (yeni < (g.get(v) ?? Infinity)) { g.set(v, yeni); once.set(v, u); it([yeni + Math.hypot(this.x[v] - hx, this.z[v] - hz), v]); }
      }
    }
    if (!g.has(h)) return null;
    const nokta = []; for (let v = h; v !== undefined; v = once.get(v)) nokta.push([this.x[v], this.z[v]]);
    nokta.reverse(); nokta.push([bx, bz]); nokta.unshift([ax, az]);
    return { nokta, uzunluk: g.get(h) + Math.hypot(this.x[s] - ax, this.z[s] - az) + Math.hypot(hx - bx, hz - bz) };
  }
}

// ---------------- durak tabelası ----------------
function durakTabelasi() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#0d4fa0'; g.fillRect(0, 0, 128, 160); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, 118, 150);
  // minibüs simgesi
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(22, 34, 84, 46, 8); g.fill();
  g.fillStyle = '#0d4fa0'; for (let i = 0; i < 4; i++) g.fillRect(28 + i * 19, 40, 14, 16);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(40, 84, 8, 0, Math.PI * 2); g.arc(88, 84, 8, 0, Math.PI * 2); g.fill();
  g.font = '700 26px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('DURAK', 64, 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------- minibüs kipi ----------------
function minibusKipiKur(ctx, { bildir, park }) {
  const { sahne, zemin, d } = ctx, mobil = !!AYAR.mobil;
  const s = new Surus(zemin, d.dizin, park, OZ);
  // Gemini'nin köy minibüsü (araclar-modeller.js); kurulamazsa yedek sade minibüs (minibus.js). Arayüz aynı: kapi, kapiAc, yolcuAyarla, kabinGoz, R
  let model;
  try { model = aracModeliOlustur('minibus', { mobil }); if (!model?.kapi || !model.kapiAc || !model.yolcuAyarla || !model.kabinGoz) throw new Error('eksik arayüz'); }
  catch (h) { console.warn('Gemini minibüsü kurulamadı, sade minibüs', h); model = minibusOlustur({ mobil }); }
  sahne.add(model.grup);
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  let kameraKipi = 0, ilkKare = true, fareAci = 0, fareEgim = 0, fareBekleme = 0, simdiFov = 60, eskiNear = null, yatisEk = 0;
  const _k = new THREE.Vector3(), _v = new THREE.Vector3();
  function modelGuncelle(dt) {
    model.grup.position.set(s.x, s.y, s.z);
    yatisEk += ((s.yatis - s.zeminYatis) * 0.6 - yatisEk) * Math.min(1, dt * 6); // yüksek gövde virajda biraz daha yatar
    model.grup.rotation.set(-s.egim, s.yon, s.yatis + yatisEk);
    if (model.tekerGuncelle) model.tekerGuncelle((s.tekerHizi * dt) / (model.R ?? 0.36), s.dir);
    else { for (const t of model.tekerler) t.rotation.x += (s.tekerHizi * dt) / 0.36; for (const o of model.onlar) o.rotation.y = s.dir; }
    model.grup.updateMatrixWorld();
  }
  function konumla(x, z, yon = 0) { s.bas = { x, z, yon }; s.sifirla(); modelGuncelle(0); ilkKare = true; }
  konumla(park.x, park.z, park.yon);

  ctx.etkilesim.ekle({
    id: 'minibus-bin', x: () => s.x, z: () => s.z, r: 5.2, yazi: 'F · Minibüse bin',
    kosul: (c) => c.kip.aktifAd === 'yaya', eylem: (c) => { c.ses.kapiSesi(false); c.kip.gec('minibus'); },
  });
  ctx.etkilesim.ekle({
    id: 'minibus-in', x: () => s.x, z: () => s.z, r: 7, yazi: 'F · Minibüsten in',
    kosul: (c) => c.kip.aktifAd === 'minibus' && Math.abs(s.hiz) < 3,
    eylem: (c) => {
      s.hiz = 0; s.yanalHiz = 0; c.ses.kapiSesi(true);
      const fx = Math.sin(s.yon), fz = Math.cos(s.yon), lx = fz, lz = -fx;
      let px = s.x + lx * 1.9 + fx * 1.9, pz = s.z + lz * 1.9 + fz * 1.9;
      if (c.d.dizin.icinde(px, pz)) { px = s.x - lx * 2.0; pz = s.z - lz * 2.0; }
      c.kip.gec('yaya', { x: px, z: pz, yon: s.yon });
    },
  });

  return {
    ad: 'minibus', surus: s, model, konumla,
    gir(c, veri) {
      if (veri && Number.isFinite(veri.x)) konumla(veri.x, veri.z, veri.yon ?? 0);
      ilkKare = true; fareAci = 0; fareEgim = 0;
      c.hud.ipucuAyarla('<kbd>W</kbd><kbd>S</kbd> gaz/fren · <kbd>A</kbd><kbd>D</kbd> yön · <kbd>Boşluk</kbd> el freni · <kbd>C</kbd> kamera<br>' +
        'Durakta dur: <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> sefer seç · <kbd>X</kbd> seferi bırak · <kbd>F</kbd> in');
    },
    cik(c) {
      c.ses.motorGuncelle(850, 0, false); c.ses.kaymaGuncelle(0); model.icGorunum?.(false); c.kamera.up.set(0, 1, 0);
      if (eskiNear !== null) { c.kamera.near = eskiNear; c.kamera.updateProjectionMatrix(); eskiNear = null; }
    },
    guncelle(c, dt) {
      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      s.guncelle(dt, g.basili);
      modelGuncelle(dt);
      model.farlar?.((c.o?.zaman?.gece ?? 0) > 0.2);
      c.ses.motorGuncelle(s.rpm * 0.72, s.gazOrani, true);
      c.ses.kaymaGuncelle(s.kayma);
    },
    kamera(c, dt) {
      const { kamera, girdi } = c, K = KAMERALAR[kameraKipi];
      if (girdi.fare.surukle) { fareAci -= girdi.fare.dx * 0.006; fareEgim = Math.max(-0.3, Math.min(0.65, fareEgim + girdi.fare.dy * 0.0045 * (K.kabin ? -1 : 1))); fareBekleme = 1.4; }
      else if (fareBekleme > 0) fareBekleme = Math.max(0, fareBekleme - dt);
      else { const k = Math.abs(s.hiz) > 1.5 ? 3.5 : 1.4; fareAci *= Math.exp(-k * dt); fareEgim *= Math.exp(-k * dt); }
      const hizOran = Math.min(1, Math.abs(s.hiz) / 24), hedefFov = K.kabin ? 72 : 60 + 10 * hizOran;
      simdiFov += (hedefFov - simdiFov) * Math.min(1, dt * 5);
      if (Math.abs(kamera.fov - simdiFov) > 0.02) { kamera.fov = simdiFov; kamera.updateProjectionMatrix(); }
      model.icGorunum?.(!!K.kabin);
      if (K.kabin) {
        if (eskiNear === null) { eskiNear = kamera.near; kamera.near = 0.12; kamera.updateProjectionMatrix(); }
        model.kabinGoz(_k); kamera.position.copy(_k);
        const yon = s.yon + fareAci; kamera.up.set(0, 1, 0).applyQuaternion(model.grup.quaternion); kamera.lookAt(_k.x + Math.sin(yon) * 10, _k.y - 1.0 + fareEgim * 6 + Math.sin(s.egim) * 10, _k.z + Math.cos(yon) * 10); // gövdeyle birlikte yatar
        ilkKare = true; return;
      }
      if (eskiNear !== null) { kamera.near = eskiNear; kamera.updateProjectionMatrix(); eskiNear = null; }
      kamera.up.set(0, 1, 0);
      const yon = s.yon + fareAci, fx = Math.sin(yon), fz = Math.cos(yon), geri = K.geri * (1 + hizOran * 0.08), yuk = K.yuk + fareEgim * geri * 0.65;
      let hx = s.x - fx * geri, hz = s.z - fz * geri, hy = s.y + yuk;
      if (kameraKipi < 2) {
        const tKes = d.dizin.kesisim?.(s.x, s.z, hx, hz);
        if (tKes !== null && tKes !== undefined) { const o = Math.max(0.3, tKes * 0.86); hx = s.x + (hx - s.x) * o; hz = s.z + (hz - s.z) * o; hy = s.y + Math.max(2.6, yuk * (0.65 + 0.35 * o)); }
      }
      hy = Math.max(hy, yuzey(hx, hz) + 1.6);
      if (ilkKare) { _k.set(hx, hy, hz); ilkKare = false; } else _k.lerp(_v.set(hx, hy, hz), 1 - Math.exp(-dt * (girdi.fare.surukle ? 14 : 5.6)));
      _k.y = Math.max(_k.y, yuzey(_k.x, _k.z) + 1.5);
      const ax = Math.sin(s.yon), az = Math.cos(s.yon), vb = s.dir * Math.min(1, Math.abs(s.hiz) / 10) * 3.0;
      kamera.position.copy(_k); kamera.lookAt(s.x + ax * K.bakIleri + az * vb, s.y + K.bakYuk, s.z + az * K.bakIleri - ax * vb);
    },
    konum() { return { x: s.x, y: s.y, z: s.z, yon: s.yon, hiz: Math.abs(s.hiz), vites: s.vites, rpm: s.rpm }; },
  };
}

// ---------------- köy şoförlüğü ----------------
export function soforKur(ctx, { sehir, yerler = [], bildir = () => {}, paraEkle = () => {} } = {}) {
  const { sahne, zemin, d } = ctx, mobil = !!AYAR.mobil;
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));

  // --- duraklar: OSM otobüs/minibüs durakları; minibüs en yakın kasaba yolunun sağ kenarına park eder ---
  const kasabaYollari = (sehir?.yollar ?? []).filter((y) => y.s !== 'yaya' && y.p?.length >= 4);
  function yolaOtur(x, z) {
    let en = null;
    for (const y of kasabaYollari) for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
      const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2)), px = ax + ex * t, pz = az + ez * t, dd = Math.hypot(px - x, pz - z);
      if (!en || dd < en.d) { const L = Math.sqrt(L2); en = { d: dd, px, pz, tx: ex / L, tz: ez / L, g: y.g || 6 }; }
    }
    return en;
  }
  const bos = (x, z, yon) => { const fx = Math.sin(yon), fz = Math.cos(yon); for (const [u, w] of [[3.2, 1.1], [3.2, -1.1], [-3.2, 1.1], [-3.2, -1.1], [0, 1.2], [0, -1.2]]) { const px = x + fx * u + fz * w, pz = z + fz * u - fx * w; if (d.dizin.icinde(px, pz) || zemin.yayaMi?.(px, pz)) return false; } return true; };
  const duraklar = [];
  for (const y of yerler.filter((q) => q.tur === 'hizmet:bus_station')) {
    const r = yolaOtur(y.x, y.z); if (!r || r.d > 60) continue;
    const yon = Math.atan2(r.tx, r.tz), sagX = -r.tz, sagZ = r.tx, ofs = Math.max(0, r.g / 2 - 1.3);
    let park = null;
    for (const kay of [0, 8, -8, 16, -16, 24, -24]) { const x = r.px + sagX * ofs + r.tx * kay, z = r.pz + sagZ * ofs + r.tz * kay; if (bos(x, z, yon)) { park = { x, z, yon }; break; } }
    if (!park) continue;
    const bek = { x: park.x + sagX * (r.g / 2 - ofs + 2.4), z: park.z + sagZ * (r.g / 2 - ofs + 2.4) }; // kaldırım: bekleyen yolcular ve tabela
    duraklar.push({ id: y.id, ad: 'Köy minibüs durağı', x: y.x, z: y.z, park, bek, tx: r.tx, tz: r.tz });
  }
  if (!duraklar.length) { console.warn('şoförlük: durak bulunamadı'); return null; }
  const bas = d.surus.bas;
  duraklar.sort((a, b) => Math.hypot(a.park.x - bas.x, a.park.z - bas.z) - Math.hypot(b.park.x - bas.x, b.park.z - bas.z));
  const anaDurak = duraklar[0];

  // tabelalar: direk + mavi "DURAK" levhası (her durakta)
  const durakGrup = new THREE.Group(); durakGrup.name = 'sofor_duraklar';
  { const tex = durakTabelasi(), lM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), dM = new THREE.MeshStandardMaterial({ color: '#9aa0a4', roughness: 0.5, metalness: 0.4 });
    for (const dk of duraklar) {
      const x = dk.bek.x + dk.tx * 3, z = dk.bek.z + dk.tz * 3, y = zemin.y(x, z), g = new THREE.Group();
      const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 6), dM); direk.position.y = 1.45;
      const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78), lM); lv.position.set(0, 2.45, 0.06);
      const ark = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.8, 0.04), dM); ark.position.set(0, 2.45, 0.02);
      g.add(direk, lv, ark); g.position.set(x, y, z); g.rotation.y = Math.atan2(-dk.tx, -dk.tz); // levha gelen araçlara bakar
      durakGrup.add(g);
    }
    sahne.add(durakGrup); }

  // --- minibüs kipi ---
  const kip = minibusKipiKur(ctx, { bildir, park: anaDurak.park });
  ctx.kip.kaydet('minibus', kip);
  const s = kip.surus, model = kip.model;

  // --- yol ağı: ilk seferde kurulur (ilçe yolları koyler.json'dan; tarayıcı önbelleğinde) ---
  let ag = null, agYukleniyor = null;
  const agKur = () => (agYukleniyor ??= fetch(new URL('./veri/koyler.json', import.meta.url)).then((r) => r.json()).then((j) => {
    const a = new YolAgi();
    for (const y of kasabaYollari) { const n = []; for (let i = 0; i < y.p.length; i += 2) n.push([y.p[i], y.p[i + 1]]); a.hat(n, y.s === 'ana' ? 0.9 : y.s === 'toprak' ? 1.25 : 1); }
    for (const y of j.yollar ?? []) if (y.n?.length > 1) a.hat(y.n, y.yuzey === 'asfalt' ? (y.tur === 'ana' ? 0.85 : 1) : y.yuzey === 'stabilize' ? 1.1 : 1.3);
    a.bitir(); ag = a; return a;
  }).catch((h) => { console.warn('şoförlük: yol ağı kurulamadı', h); agYukleniyor = null; return null; }));

  // --- yolcular (karakterler): az sayıda, yalnız yakında çizilir ---
  const yolcuGrup = new THREE.Group(); yolcuGrup.name = 'sofor_yolcular'; sahne.add(yolcuGrup);
  const havuz = [], HAVUZ = mobil ? 5 : 8;
  const karAl = (tohum) => {
    let k = havuz.find((q) => !q.kullanimda);
    if (!k) { if (havuz.length >= HAVUZ) return null; k = { kar: karakterOlustur(7001 + havuz.length * 131 + (tohum % 50)), kullanimda: false }; k.kar.grup.visible = false; yolcuGrup.add(k.kar.grup); havuz.push(k); }
    k.kullanimda = true; k.kar.grup.visible = true; return k;
  };
  const karBirak = (k) => { if (!k) return; k.kullanimda = false; k.kar.grup.visible = false; };
  const yuruyenler = []; // { k, x, z, hx, hz, hiz, bitti(), el }
  function yuru(k, x, z, hx, hz, bitti, hiz = 1.35, kapiya = false) { k.kar.grup.position.set(x, zemin.y(x, z), z); yuruyenler.push({ k, x, z, hx, hz, hiz, bitti, kapiya }); }
  function yuruyenGuncelle(dt) {
    const kp = yuruyenler.some((w) => w.kapiya) ? kapiDunya() : null, kipirdiyor = Math.abs(s.hiz) > 0.6;
    for (let i = yuruyenler.length - 1; i >= 0; i--) {
      const w = yuruyenler[i];
      if (w.kapiya) { w.hx = kp.x; w.hz = kp.z; }
      const dx = w.hx - w.x, dz = w.hz - w.z, L = Math.hypot(dx, dz);
      if (L < 0.35 && !(w.kapiya && kipirdiyor)) { yuruyenler.splice(i, 1); w.bitti?.(w); continue; }
      const adim = w.kapiya && kipirdiyor ? 0 : Math.min(L, w.hiz * dt);
      w.x += (dx / L) * adim; w.z += (dz / L) * adim;
      w.k.kar.grup.position.set(w.x, zemin.y(w.x, w.z), w.z); w.k.kar.grup.rotation.y = Math.atan2(dx, dz);
      w.k.kar.animasyon(dt, { hiz: adim > 0 ? w.hiz : 0 });
    }
  }

  // --- hedef işareti: yerde parlayan halka + ince ışık sütunu ---
  const isaret = new THREE.Group(); isaret.name = 'sofor_isaret';
  { const hM = new THREE.MeshBasicMaterial({ color: '#f2c14e', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide });
    const halka = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.9, 40).rotateX(-Math.PI / 2), hM);
    const sM = new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
    const sutun = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 40, 12, 1, true).translate(0, 20, 0), sM);
    isaret.add(halka, sutun); isaret.visible = false; isaret.userData = { halka, sutun }; sahne.add(isaret); }

  // --- arayüz kartı (üst orta) ---
  const kart = document.createElement('div');
  kart.id = 'soforKart';
  Object.assign(kart.style, { position: 'fixed', top: 'calc(10px + env(safe-area-inset-top, 0px))', left: '50%', transform: 'translateX(-50%)', zIndex: 6, display: 'none', minWidth: '220px', maxWidth: 'min(460px, 52vw)', background: 'rgba(24, 20, 16, 0.86)', border: '1px solid rgba(226, 183, 74, 0.55)', borderRadius: '6px', padding: '7px 10px', color: '#f3ead8', font: '600 12.5px system-ui, sans-serif', lineHeight: '1.35', pointerEvents: 'auto', textAlign: 'left' });
  document.body.appendChild(kart);
  let kartHtml = '';
  const kartYaz = (html) => { if (html === kartHtml) return; kartHtml = html; kart.innerHTML = html; kart.style.display = html ? 'block' : 'none'; };
  kart.addEventListener('click', (e) => { const b = e.target.closest('[data-sofor]'); if (!b) return; const a = b.dataset.sofor; if (a === 'birak') birak(); else if (a.startsWith('teklif')) teklifKabul(+a.slice(6)); });

  // --- ev ve hedef seçimi ---
  const koyHam = (id) => ctx.koyler?.koyler.find((q) => q.id === id);
  function evNoktasi(b) { // evin yola en yakın kenarı (kapı) ve o yolun üstündeki duruş noktası
    const p = b.p; let cx = 0, cz = 0; for (const q of p) { cx += q[0]; cz += q[1]; } cx /= p.length; cz /= p.length;
    let en = null;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], mx = (ax + bx) / 2, mz = (az + bz) / 2;
      let dx = mx - cx, dz = mz - cz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const kx = mx + dx * 1.2, kz = mz + dz * 1.2, q = ctx.koyler.yolBul(kx, kz, 22);
      if (q && (!en || q.d < en.q.d)) en = { kx, kz, q };
    }
    if (!en) return null;
    const sg = en.q.s, ex = sg.bx - sg.ax, ez = sg.bz - sg.az;
    return { kapi: { x: en.kx, z: en.kz }, dur: { x: sg.ax + ex * en.q.t, z: sg.az + ez * en.q.t }, uz: en.q.d };
  }
  function evlerSec(koyId, adet, haric = new Set()) {
    const k = koyHam(koyId); if (!k) return [];
    const aday = k.binalar.map((b, i) => ({ b, i })).filter(({ b, i }) => b.tur === 'ev' && !haric.has(koyId + ':' + i) && b.p.length >= 3);
    for (let i = aday.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [aday[i], aday[j]] = [aday[j], aday[i]]; }
    const sonuc = [];
    for (const { b, i } of aday) {
      if (sonuc.length >= adet) break;
      const e = evNoktasi(b); if (!e) continue;
      if (sonuc.some((q) => Math.hypot(q.dur.x - e.dur.x, q.dur.z - e.dur.z) < 30)) continue; // duraklar birbirinden ayrı
      sonuc.push({ ...e, no: i + 1, anah: koyId + ':' + i });
    }
    return sonuc;
  }
  const ucretHesap = (m) => Math.round((30 + 9 * (m / 1000)) / 5) * 5; // yolcu başına: taban + km

  // --- teklifler ---
  let teklifler = null, teklifDurak = null;
  async function teklifUret(dk) {
    const a = await agKur(); const K = ctx.koyler; if (!a || !K) return null;
    const aday = K.liste.filter((k) => k.bina >= 15).map((k) => ({ k, d: Math.hypot(k.x - dk.park.x, k.z - dk.park.z) })).filter((q) => q.d > 2500 && q.d < 24000).sort((p, q) => p.d - q.d);
    if (!aday.length) return null;
    const sec = (lo, hi) => aday[Math.min(aday.length - 1, Math.floor((lo + Math.random() * (hi - lo)) * aday.length))].k;
    const plan = [[sec(0, 0.3), 3 + Math.floor(Math.random() * 2), false], [sec(0.15, 0.6), 4 + Math.floor(Math.random() * 2), true], [sec(0.5, 1), 5 + Math.floor(Math.random() * 3), false]];
    const sonuc = [];
    for (const [k1, adet, ikili] of plan) {
      const koyler = [k1];
      if (ikili) { const k2 = K.liste.filter((k) => k !== k1 && k.bina >= 15 && Math.hypot(k.x - k1.x, k.z - k1.z) < 4500).sort((p, q) => Math.hypot(p.x - k1.x, p.z - k1.z) - Math.hypot(q.x - k1.x, q.z - k1.z))[0]; if (k2) koyler.push(k2); }
      const yolcular = []; const haric = new Set();
      koyler.forEach((k, ki) => { const n = koyler.length > 1 ? (ki === 0 ? Math.ceil(adet / 2) : Math.floor(adet / 2)) : adet; for (const e of evlerSec(k.id, n, haric)) { haric.add(e.anah); yolcular.push({ koy: k, ev: e }); } });
      if (!yolcular.length) continue;
      const r = a.bul(dk.park.x, dk.park.z, yolcular[0].ev.dur.x, yolcular[0].ev.dur.z); if (!r) continue;
      for (const y of yolcular) { y.mesafe = r.uzunluk + Math.hypot(y.ev.dur.x - yolcular[0].ev.dur.x, y.ev.dur.z - yolcular[0].ev.dur.z) * 1.2; y.ucret = ucretHesap(y.mesafe); }
      sonuc.push({ koyler, yolcular, mesafe: r.uzunluk, toplam: yolcular.reduce((t, y) => t + y.ucret, 0) });
    }
    return sonuc.length ? sonuc : null;
  }

  // durakta süs olarak bekleyen üç kişi (sefer kabul edilince ilk binenler bunlar olur)
  const bekleyenSus = (mobil ? [0, 1] : [0, 1, 2]).map((i) => ({ id: 200 + i, x: anaDurak.bek.x + anaDurak.tx * (i * 1.6 - 1.6) + (i === 1 ? 0.3 : 0), z: anaDurak.bek.z + anaDurak.tz * (i * 1.6 - 1.6), yon: Math.atan2(anaDurak.park.x - anaDurak.bek.x, anaDurak.park.z - anaDurak.bek.z), k: null }));

  // --- sefer ---
  let sefer = null, ozet = null, ozetSure = 0, rota = null, rotaHedef = null, rotaZaman = 0, durBekle = 0, uyariBekle = 0, sonYon = 0, sonHiz = 0, kapiT = 0, kapiHedef = 0;
  const durumBilgi = () => sefer;
  function teklifKabul(i) {
    const t = teklifler?.[i]; if (!t || sefer) return;
    const dk = teklifDurak;
    sefer = {
      durak: dk, koyler: t.koyler, asama: 'binis', baslangic: performance.now(), memnuniyet: 100, kazanc: 0, tasinan: 0,
      yolcular: t.yolcular.map((y, n) => ({ ...y, id: n, durum: 'bekliyor', k: null })), donus: [], hedefler: [],
    };
    // sıra: köy köy, köyün içinde bir önceki duraktan en yakın ev
    let px = dk.park.x, pz = dk.park.z;
    for (const k of t.koyler) {
      const kalan = sefer.yolcular.filter((y) => y.koy === k);
      while (kalan.length) { kalan.sort((p, q) => Math.hypot(p.ev.dur.x - px, p.ev.dur.z - pz) - Math.hypot(q.ev.dur.x - px, q.ev.dur.z - pz)); const y = kalan.shift(); sefer.hedefler.push({ tur: 'indir', yolcu: y, yer: y.ev.dur, ad: `${k.ad}, ev ${y.ev.no}` }); px = y.ev.dur.x; pz = y.ev.dur.z; }
    }
    if (dk === anaDurak) bekleyenSus.forEach((b, j) => { const y = sefer.yolcular[j]; if (!y || !b.k) return; y.k = b.k; y.basX = b.x; y.basZ = b.z; b.k = null; });
    teklifler = null; kapiHedef = 1; ctx.ses.kapiSesi(false);
    bildir(`Sefer: ${t.koyler.map((k) => k.ad).join(' + ')} · ${t.yolcular.length} yolcu biniyor`);
  }
  function birak() {
    if (!sefer) return;
    for (const y of [...sefer.yolcular, ...sefer.donus]) { karBirak(y.k); y.k = null; }
    yuruyenler.length = 0; model.yolcuAyarla(0); kapiHedef = 0;
    bildir(`Sefer bırakıldı · kazanılan ${TL(sefer.kazanc)}`);
    sefer = null; rota = null; isaret.visible = false;
  }
  const aracta = () => sefer ? sefer.yolcular.filter((y) => y.durum === 'binmis').length + sefer.donus.filter((y) => y.durum === 'binmis').length : 0;
  const kapiDunya = () => { model.grup.updateMatrixWorld(); return new THREE.Vector3(model.kapi.x, 0, model.kapi.z).applyMatrix4(model.grup.matrixWorld); };

  // bin: bekleyen yolcuları sırayla kapıya yürüt (karakter havuzu yetmezse sıradaki biri öncekinin yerini alır)
  function binisGuncelle(liste, beklemeYeri) {
    const kp = kapiDunya();
    for (const y of liste) {
      if (y.durum !== 'bekliyor') continue;
      if (yuruyenler.length >= (mobil ? 3 : 5)) break;
      const k = y.k ?? karAl(y.id * 17 + 3); if (!k) break; y.k = k;
      const bx = y.basX ?? beklemeYeri.x + (Math.random() - 0.5) * 3, bz = y.basZ ?? beklemeYeri.z + (Math.random() - 0.5) * 3;
      y.durum = 'yuruyor';
      yuru(k, bx, bz, kp.x, kp.z, () => { karBirak(y.k); y.k = null; y.durum = 'binmis'; model.yolcuAyarla(aracta()); }, 1.35, true);
    }
  }
  function indir(y, odemeli = true) {
    y.durum = 'iniyor';
    const kp = kapiDunya(), k = karAl(y.id * 29 + 11);
    model.yolcuAyarla(aracta());
    if (odemeli) ode(y);
    if (!k) { y.durum = 'indi'; return; }
    y.k = k;
    const hx = y.ev?.kapi.x ?? kp.x + 4, hz = y.ev?.kapi.z ?? kp.z + 4;
    yuru(k, kp.x, kp.z, hx, hz, () => { karBirak(y.k); y.k = null; y.durum = 'indi'; });
  }
  function ode(y) {
    const m = sefer.memnuniyet, carpan = m < 50 ? 0.5 + m / 100 : 1, bahsis = m > 75 ? Math.round((y.ucret * 0.2 * (m - 75)) / 25 / 5) * 5 : 0;
    const tutar = Math.round(y.ucret * carpan) + bahsis;
    sefer.kazanc += tutar; sefer.tasinan++; paraEkle(tutar);
    bildir(`Yolcu indi · +${TL(tutar)}${bahsis ? ` (bahşiş ${TL(bahsis)})` : ''}${carpan < 1 ? ' · kötü yolculuktan kesinti' : ''}`);
  }
  // dönüş: son köyde el sallayan 1-3 köylü (yola yakın evlerin önünde)
  function donusHazirla() {
    const sonKoy = sefer.koyler[sefer.koyler.length - 1], haric = new Set(sefer.yolcular.map((y) => y.ev.anah));
    const n = 1 + Math.floor(Math.random() * 3), evler = evlerSec(sonKoy.id, n, haric);
    for (const [i, e] of evler.entries()) {
      const y = { id: 100 + i, koy: sonKoy, ev: e, durum: 'el', k: null, donusYolcu: true, mesafe: 0, ucret: 0 };
      y.bekX = e.dur.x + (e.kapi.x - e.dur.x) * 0.45; y.bekZ = e.dur.z + (e.kapi.z - e.dur.z) * 0.45;
      sefer.donus.push(y);
      sefer.hedefler.push({ tur: 'al', yolcu: y, yer: e.dur, ad: `${sonKoy.ad}, el sallayan yolcu` });
    }
    sefer.hedefler.push({ tur: 'durak', yer: sefer.durak.park, ad: 'Köy minibüs durağı (kasaba)' });
  }

  function seferBitir() {
    const dk = Math.round((performance.now() - sefer.baslangic) / 60000);
    ozet = { kazanc: sefer.kazanc, yolcu: sefer.tasinan, dk, mem: Math.round(sefer.memnuniyet), koy: sefer.koyler.map((k) => k.ad).join(' + ') };
    ozetSure = 12; kapiHedef = 0;
    bildir(`Sefer tamam · ${ozet.yolcu} yolcu · ${TL(ozet.kazanc)}`);
    sefer = null; rota = null; isaret.visible = false; model.yolcuAyarla(0);
  }

  function rotaGuncelle(dt, hedef) {
    if (!ag || !hedef) { rota = null; return; }
    rotaZaman -= dt;
    const degisti = rotaHedef !== hedef;
    let sapma = 0;
    if (rota && !degisti) { // rotadan uzaklık (ilk 40 nokta)
      sapma = Infinity; const N = Math.min(rota.nokta.length, 40);
      for (let i = 0; i < N; i++) sapma = Math.min(sapma, Math.hypot(rota.nokta[i][0] - s.x, rota.nokta[i][1] - s.z));
      // geçilen noktaları at
      while (rota.nokta.length > 2 && Math.hypot(rota.nokta[1][0] - s.x, rota.nokta[1][1] - s.z) < 25) rota.nokta.shift();
      rota.nokta[0] = [s.x, s.z];
    }
    if (degisti || (sapma > 45 && rotaZaman <= 0)) {
      rota = ag.bul(s.x, s.z, hedef.yer.x, hedef.yer.z) ?? { nokta: [[s.x, s.z], [hedef.yer.x, hedef.yer.z]], uzunluk: Math.hypot(hedef.yer.x - s.x, hedef.yer.z - s.z) };
      rotaHedef = hedef; rotaZaman = mobil ? 6 : 2.5;
    }
  }
  const kalanMesafe = () => { if (!rota) return 0; let L = 0; for (let i = 1; i < rota.nokta.length; i++) L += Math.hypot(rota.nokta[i][0] - rota.nokta[i - 1][0], rota.nokta[i][1] - rota.nokta[i - 1][1]); return L; };

  // her kare (kip yöneticisinden sonra)
  let isaretT = 0, teklifIstek = false;
  function guncelle(dt) {
    const aktif = ctx.kip.aktifAd === 'minibus', v = Math.abs(s.hiz), kx = ctx.kamera.position.x, kz = ctx.kamera.position.z;
    // kapı
    kapiT += Math.sign(kapiHedef - kapiT) * Math.min(Math.abs(kapiHedef - kapiT), dt * 1.6); model.kapiAc(kapiT);
    // yürüyenler (araç hareket ederken binenler bekler)
    yuruyenGuncelle(dt);
    for (const h of havuz) if (h.kullanimda) h.kar.grup.visible = Math.hypot(h.kar.grup.position.x - kx, h.kar.grup.position.z - kz) < 160;
    if (ozetSure > 0) ozetSure -= dt;

    // durakta bekleyen yolcular (sefer yokken, yakındaysan): 3 kişi süs olarak
    const durakta = duraklar.find((dk) => Math.hypot(dk.park.x - s.x, dk.park.z - s.z) < 30);
    if (!ag && !agYukleniyor && ctx.koyler && (aktif || Math.hypot(anaDurak.park.x - kx, anaDurak.park.z - kz) < 300)) agKur();
    if (!sefer) {
      for (const y of bekleyenSus) if (!y.k) { const dk = anaDurak; if (Math.hypot(dk.bek.x - kx, dk.bek.z - kz) < 140) { y.k = karAl(y.id * 7 + 1); if (y.k) { y.k.kar.grup.position.set(y.x, zemin.y(y.x, y.z), y.z); y.k.kar.grup.rotation.y = y.yon; } } }
      for (const y of bekleyenSus) if (y.k) { if (Math.hypot(y.x - kx, y.z - kz) > 180) { karBirak(y.k); y.k = null; } else y.k.kar.animasyon(dt, { hiz: 0 }); }
    }

    // teklif: minibüsteyken durakta durunca
    if (aktif && !sefer && durakta && v < 0.4) {
      if (!teklifler && !teklifIstek) {
        if (!ctx.koyler) kartYaz('<b style="color:#ffe7a8">Köy minibüs durağı</b><br><small>Köy verileri yükleniyor…</small>');
        else { teklifIstek = true; kartYaz('<b style="color:#ffe7a8">Köy minibüs durağı</b><br><small>Seferler hazırlanıyor…</small>'); teklifUret(durakta).then((t) => { teklifIstek = false; teklifler = t; teklifDurak = durakta; }); }
      }
      if (teklifler) {
        const g = ctx.girdi; for (let i = 0; i < 3; i++) if (g.tusuAldi('Digit' + (i + 1)) || g.tusuAldi('Numpad' + (i + 1))) teklifKabul(i);
      }
      if (teklifler && !sefer) kartYaz('<b style="color:#ffe7a8">Köy minibüs durağı · sefer seç</b>' + teklifler.map((t, i) =>
        `<button type="button" data-sofor="teklif${i}" style="display:block;width:100%;margin-top:5px;text-align:left;background:rgba(255,255,255,0.07);border:1px solid rgba(226,183,74,0.45);color:#f3ead8;border-radius:4px;padding:5px 7px;font:inherit;cursor:pointer">` +
        `<b>${i + 1}) ${t.koyler.map((k) => k.ad).join(' + ')}</b> · ${t.yolcular.length} yolcu<br><small style="color:#c9bfa9">${KM(t.mesafe)} · yaklaşık ${TL(t.toplam)}</small></button>`).join(''));
    } else if (!sefer) {
      if (teklifler && !(aktif && durakta)) teklifler = null;
      if (ozetSure > 0 && ozet) kartYaz(`<b style="color:#ffe7a8">Sefer tamam · ${ozet.koy}</b><br>${ozet.yolcu} yolcu · ${TL(ozet.kazanc)} · ${ozet.dk} dk · memnuniyet %${ozet.mem}`);
      else if (aktif && !durakta) { const dd = Math.hypot(anaDurak.park.x - s.x, anaDurak.park.z - s.z); kartYaz(dd > 30 ? `<b style="color:#ffe7a8">Köy minibüsü</b> · sefer için kasabadaki durağa dön (${KM(dd)})` : ''); }
      else kartYaz('');
    }
    if (!sefer) { isaret.visible = false; return; }

    // --- seferde ---
    if (ctx.girdi.tusuAldi('KeyX') && aktif) { birak(); return; }
    // memnuniyet: sarsıntı/darbe, sert viraj ve fren, köy içinde hız
    if (aktif && aracta() > 0) {
      const yawH = dt > 0 ? Math.atan2(Math.sin(s.yon - sonYon), Math.cos(s.yon - sonYon)) / dt : 0, yanal = Math.abs(s.hiz * yawH), boyuna = dt > 0 ? (s.hiz - sonHiz) / dt : 0;
      let ceza = 0;
      if (yanal > 4.2) ceza += (yanal - 4.2) * 6 * dt;
      if (boyuna < -7) ceza += 5 * dt;
      if (s.sonDarbe > 0) ceza += 6 * s.sonDarbe;
      if (s.patinaj > 0.5) ceza += 1.5 * dt;
      const koydeHizli = v > 13.9 && sefer.koyler.some((k) => Math.hypot(k.x - s.x, k.z - s.z) < 450);
      if (koydeHizli) ceza += 4 * dt;
      if (ceza > 0) { sefer.memnuniyet = Math.max(0, sefer.memnuniyet - ceza); uyariBekle -= dt; if (uyariBekle <= 0 && (s.sonDarbe > 0.6 || yanal > 6.5 || koydeHizli)) { bildir(koydeHizli ? 'Yolcular: "Köyde yavaş git!"' : 'Yolcular sarsıldı'); uyariBekle = 6; } }
    }
    sonYon = s.yon; sonHiz = s.hiz;

    const hedef = sefer.hedefler[0];
    if (sefer.asama === 'binis') {
      kartYaz(`<b style="color:#ffe7a8">Yolcular biniyor</b> · ${aracta()}/${sefer.yolcular.length}<br><small>Kapı açık, bekle</small>`);
      if (v < 0.6) binisGuncelle(sefer.yolcular, sefer.durak.bek);
      if (sefer.yolcular.every((y) => y.durum === 'binmis')) { sefer.asama = 'yolda'; kapiHedef = 0; ctx.ses.kapiSesi(true); bildir(`Hareket! İlk durak: ${hedef?.ad ?? ''}`); }
      isaret.visible = false; rota = null; return;
    }
    // el sallayanlar: yaklaşınca görünür ve el sallar
    for (const y of sefer.donus) {
      if (y.durum !== 'el') continue;
      const yakin = Math.hypot(y.bekX - kx, y.bekZ - kz) < 160;
      if (yakin && !y.k) { y.k = karAl(y.id * 13 + 5); if (y.k) { y.k.kar.grup.position.set(y.bekX, zemin.y(y.bekX, y.bekZ), y.bekZ); y.k.kar.grup.rotation.y = Math.atan2(s.x - y.bekX, s.z - y.bekZ); } }
      else if (!yakin && y.k) { karBirak(y.k); y.k = null; }
      if (y.k) { y.k.kar.grup.rotation.y = Math.atan2(s.x - y.bekX, s.z - y.bekZ); y.k.kar.animasyon(dt, { hiz: 0, elSalla: true }); }
    }
    if (!hedef) { seferBitir(); return; }
    rotaGuncelle(dt, hedef);
    // işaret
    isaretT += dt; isaret.visible = true; isaret.position.set(hedef.yer.x, yuzey(hedef.yer.x, hedef.yer.z) + 0.12, hedef.yer.z);
    const pul = 1 + Math.sin(isaretT * 3) * 0.06; isaret.userData.halka.scale.set(pul, 1, pul);
    // varış: 12 m içinde ve yavaş
    const uz = Math.hypot(hedef.yer.x - s.x, hedef.yer.z - s.z), duruyor = aktif && v < 0.85;
    if (uz < 12 && duruyor) durBekle += dt; else durBekle = 0;
    const bekliyorBinen = sefer.donus.some((y) => y.durum === 'yuruyor') || sefer.yolcular.some((y) => y.durum === 'yuruyor');
    if (durBekle > 0.6 && !bekliyorBinen) {
      durBekle = 0;
      if (hedef.tur === 'indir') {
        kapiHedef = 1; ctx.ses.kapiSesi(false);
        // aynı yerde inecek komşular da insin (hedefi 18 m içinde olan binmiş yolcular)
        const inecek = sefer.hedefler.filter((h) => h.tur === 'indir' && h.yolcu.durum === 'binmis' && Math.hypot(h.yer.x - s.x, h.yer.z - s.z) < 18);
        for (const h of inecek) indir(h.yolcu);
        sefer.hedefler = sefer.hedefler.filter((h) => !inecek.includes(h));
        setTimeout(() => { kapiHedef = 0; }, 2200);
        if (!sefer.hedefler.some((h) => h.tur === 'indir') && !sefer.hedefler.some((h) => h.tur !== 'indir')) donusHazirla();
      } else if (hedef.tur === 'al') {
        const y = hedef.yolcu; kapiHedef = 1; ctx.ses.kapiSesi(false);
        if (y.k) { y.durum = 'bekliyor'; y.basX = y.k.kar.grup.position.x; y.basZ = y.k.kar.grup.position.z; }
        else { y.durum = 'bekliyor'; y.basX = y.bekX; y.basZ = y.bekZ; }
        const k = y.k; y.k = null; karBirak(k);
        binisGuncelle([y], { x: y.bekX, z: y.bekZ });
        // binince ücret durağa varınca alınır (yolcu başına: köy → kasaba mesafesi)
        y.ucret = ucretHesap(Math.hypot(sefer.durak.park.x - y.bekX, sefer.durak.park.z - y.bekZ) * 1.3);
        sefer.hedefler.shift();
        setTimeout(() => { if (sefer && !sefer.donus.some((q) => q.durum === 'yuruyor')) kapiHedef = 0; }, 3500);
        bildir('Köylü bindi · kasabaya götür');
      } else if (hedef.tur === 'durak') {
        kapiHedef = 1; ctx.ses.kapiSesi(false);
        for (const y of sefer.donus) if (y.durum === 'binmis') { y.ev = null; indir(y); }
        sefer.hedefler.shift();
        setTimeout(() => { if (!sefer) kapiHedef = 0; }, 2500);
      }
    }
    // kart
    const sonraki = sefer.hedefler[0];
    if (sonraki) {
      const mesafe = rota ? kalanMesafe() : uz;
      kartYaz(`<b style="color:#ffe7a8">Köy seferi</b> · ${aracta()} yolcu · memnuniyet %${Math.round(sefer.memnuniyet)} · ${TL(sefer.kazanc)}<br>` +
        `Sıradaki: <b>${sonraki.ad}</b> · ${KM(mesafe)}` + (uz < 25 ? ' · <span style="color:#9fe39a">dur, kapıyı aç</span>' : '') +
        `<button type="button" data-sofor="birak" style="float:right;margin-left:8px;background:none;border:1px solid rgba(255,255,255,0.25);color:#c9bfa9;border-radius:3px;font:11px system-ui;cursor:pointer;padding:1px 5px">Bırak (X)</button>`);
    }
  }
  // deneme kancaları
  const api = {
    kip, duraklar, anaDurak,
    _yolcular: () => havuz.map((h) => ({ k: h.kullanimda, v: h.kar.grup.visible, p: h.kar.grup.position.toArray().map(Math.round) })),
    guncelle,
    rota: () => (sefer && rota ? rota.nokta : null),
    durum: () => ({ asama: sefer?.asama ?? null, aracta: aracta(), yuruyen: yuruyenler.length, yolcu: sefer?.yolcular.length ?? 0, hedef: sefer?.hedefler[0]?.ad ?? null, hedefYer: sefer?.hedefler[0]?.yer ?? null, kalan: sefer?.hedefler.length ?? 0, kazanc: sefer?.kazanc ?? 0, memnuniyet: sefer?.memnuniyet ?? null, teklifler: teklifler?.map((t) => ({ koy: t.koyler.map((k) => k.ad), yolcu: t.yolcular.length, mesafe: Math.round(t.mesafe), toplam: t.toplam })) ?? null, ozet }),
    minibuseBin() { kip.konumla(anaDurak.park.x, anaDurak.park.z, anaDurak.park.yon); ctx.kip.gec('minibus'); },
    durak: () => ({ x: anaDurak.park.x, z: anaDurak.park.z, yon: anaDurak.park.yon }), // haritada 'Köy minibüs durağı'
    teklifSec: (i) => teklifKabul(i),
    binisAtla() { if (!sefer || sefer.asama !== 'binis') return; for (const y of sefer.yolcular) { karBirak(y.k); y.k = null; y.durum = 'binmis'; } yuruyenler.length = 0; model.yolcuAyarla(aracta()); },
    hedefeIsinla() { // minibüsü sıradaki hedefin 6 m gerisine (yol yönünde) koy
      const h = sefer?.hedefler[0]; if (!h) return false;
      ctx.koyler?.hazirla(h.yer.x, h.yer.z);
      const q = ctx.koyler?.yolBul(h.yer.x, h.yer.z, 3), yon = q ? Math.atan2(q.s.bx - q.s.ax, q.s.bz - q.s.az) : 0;
      kip.konumla(h.yer.x - Math.sin(yon) * 6, h.yer.z - Math.cos(yon) * 6, yon); ctx.kip.gec('minibus'); return true;
    },
  };
  return api;
}
