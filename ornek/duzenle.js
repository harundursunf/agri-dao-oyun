// Bina Düzenleyici: Doğubayazıt mahallelerini canlı 3B düzenleme arayüzü.
// Sözleşme: ornek/bina.js (SEMA, tabanOlcu, tabanAyarla, binaGeometrisi) ve sahne.js (dunyaKur { duzen, ayri }).
// bina.js veya sahne.js güncellemesi henüz yoksa yerleşik yedek kutu üreticisiyle sorunsuz çalışır.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { dunyaKur, gokOlustur, binalarOlustur, PALET } from './sahne.js';

const P = new URLSearchParams(location.search);
const BOLGE_HAM = P.get('bolge') ?? 'carsi';
const BOLGE = /^[a-z0-9-]+$/.test(BOLGE_HAM) ? BOLGE_HAM : 'carsi';

const $ = (id) => document.getElementById(id);
const durum = $('durum');
const bildirimEl = $('bildirim');
const hataGoster = (h) => {
  durum.style.display = 'grid';
  durum.textContent = 'Hata: ' + (h?.message ?? h);
  console.error(h);
};
addEventListener('error', (e) => hataGoster(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => hataGoster(e.reason));

const klon = (v) => structuredClone(v);
const yuvarla = (v, bas = 2) => { const f = 10 ** bas; return Math.round(v * f) / f; };
const tabanAl = (tanim) => tanim?.taban ?? tanim?.p ?? [];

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

function bildirim(metin, tur = '') {
  bildirimEl.textContent = metin;
  bildirimEl.className = tur;
}

function hexRenk(deger, yedek = '#d8ccb8') {
  try {
    if (typeof deger === 'string' && /^#[0-9a-f]{6}$/i.test(deger)) return deger.toLowerCase();
    return '#' + new THREE.Color(deger ?? yedek).getHexString();
  } catch {
    return yedek;
  }
}

function pencereDokusuYap(renderer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#e2ddd3'; x.fillRect(0, 122, 128, 6);
  x.fillStyle = '#d4cec2'; x.fillRect(30, 96, 68, 7);
  x.fillStyle = '#34414b'; x.fillRect(36, 30, 56, 66);
  x.fillStyle = '#4d5f6c'; x.fillRect(36, 30, 56, 20);
  x.fillStyle = '#efebe3'; x.fillRect(62, 30, 4, 66);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

// ---------- bina.js gelene kadar yerleşik yedekler ----------
const YEDEK_SEMA = [
  { alan: 'kat', ad: 'Kat sayısı', grup: 'Yapı', tip: 'sayi', min: 1, max: 12, adim: 1 },
  { alan: 'katYuksekligi', ad: 'Kat yüksekliği', grup: 'Yapı', tip: 'sayi', min: 2.5, max: 4.5, adim: 0.1 },
  { alan: 'cepheRengi', ad: 'Cephe rengi', grup: 'Görünüm', tip: 'renk' },
  { alan: 'catiRengi', ad: 'Çatı rengi', grup: 'Görünüm', tip: 'renk' },
  { alan: 'catiTipi', ad: 'Çatı tipi', grup: 'Görünüm', tip: 'secim', secenek: [['duz', 'Düz'], ['parapet', 'Parapetli'], ['egimli', 'Eğimli']] },
  { alan: 'dukkan', ad: 'Zemin dükkân', grup: 'Dükkân', tip: 'evet' },
  { alan: 'tabelaYazi', ad: 'Tabela yazısı', grup: 'Dükkân', tip: 'yazi', kosul: (t) => !!t.dukkan },
  { alan: 'tabelaRenk', ad: 'Tabela rengi', grup: 'Dükkân', tip: 'renk', kosul: (t) => !!t.dukkan },
  { alan: 'tabelaYaziRenk', ad: 'Yazı rengi', grup: 'Dükkân', tip: 'renk', kosul: (t) => !!t.dukkan },
];

function alanHesapla(p) {
  let a = 0;
  for (let i = 0, n = p.length / 2; i < n; i++) {
    const j = (i + 1) % n;
    a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1];
  }
  return a / 2;
}
function tersCevir(p) {
  const r = [];
  for (let i = p.length / 2 - 1; i >= 0; i--) r.push(p[i * 2], p[i * 2 + 1]);
  return r;
}
function merkezBul(p) {
  const n = p.length / 2;
  if (!n) return [0, 0];
  let cx = 0, cz = 0;
  for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; }
  return [cx / n, cz / n];
}

function yedekTabanOlcu(taban) {
  if (!taban || taban.length < 6) return { en: 10, boy: 10, aci: 0, cx: 0, cz: 0 };
  const [cx, cz] = merkezBul(taban);
  let enUzun = -1, aciRad = 0;
  for (let i = 0, n = taban.length / 2; i < n; i++) {
    const j = (i + 1) % n;
    const dx = taban[j * 2] - taban[i * 2], dz = taban[j * 2 + 1] - taban[i * 2 + 1];
    const L = Math.hypot(dx, dz);
    if (L > enUzun) { enUzun = L; aciRad = Math.atan2(dz, dx); }
  }
  const ca = Math.cos(aciRad), sa = Math.sin(aciRad);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < taban.length; i += 2) {
    const rx = taban[i] - cx, rz = taban[i + 1] - cz;
    const u = rx * ca + rz * sa, v = -rx * sa + rz * ca;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u);
    v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  let aci = (aciRad * 180) / Math.PI;
  if (aci > 180) aci -= 360;
  if (aci <= -180) aci += 360;
  return { en: Math.max(1, yuvarla(u1 - u0, 1)), boy: Math.max(1, yuvarla(v1 - v0, 1)), aci: Math.round(aci), cx: yuvarla(cx, 1), cz: yuvarla(cz, 1) };
}

function yedekTabanAyarla(taban, hedef) {
  const eski = yedekTabanOlcu(taban);
  const en = Math.max(1, Number(hedef.en ?? eski.en));
  const boy = Math.max(1, Number(hedef.boy ?? eski.boy));
  const aci = Number(hedef.aci ?? eski.aci);
  const cx = Number(hedef.cx ?? eski.cx);
  const cz = Number(hedef.cz ?? eski.cz);
  if (!taban || taban.length < 6) {
    const a = (aci * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), hw = en / 2, hb = boy / 2;
    return [[-hw, -hb], [hw, -hb], [hw, hb], [-hw, hb]].flatMap(([u, v]) => [yuvarla(cx + u * ca - v * sa, 2), yuvarla(cz + u * sa + v * ca, 2)]);
  }
  const a0 = (eski.aci * Math.PI) / 180, c0 = Math.cos(a0), s0 = Math.sin(a0);
  const a1 = (aci * Math.PI) / 180, c1 = Math.cos(a1), s1 = Math.sin(a1);
  const sx = en / Math.max(0.5, eski.en), sz = boy / Math.max(0.5, eski.boy);
  const yeni = [];
  for (let i = 0; i < taban.length; i += 2) {
    const rx = taban[i] - eski.cx, rz = taban[i + 1] - eski.cz;
    const u = (rx * c0 + rz * s0) * sx;
    const v = (-rx * s0 + rz * c0) * sz;
    yeni.push(yuvarla(cx + u * c1 - v * s1, 2), yuvarla(cz + u * s1 + v * c1, 2));
  }
  return yeni;
}

function yedekBinaGeometrisi(tanim, zemin) {
  let p = tabanAl(tanim);
  if (!p || p.length < 6) p = [-4, -4, 4, -4, 4, 4, -4, 4];
  if (alanHesapla(p) > 0) p = tersCevir(p);
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const y = zemin.y(p[i], p[i + 1]);
    yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
  }
  const kat = Math.max(1, Number(tanim.kat ?? 2));
  const kh = Math.max(2.2, Number(tanim.katYuksekligi ?? 3.0));
  const taban = yMin - 0.6, ust = yMax + kat * kh;
  const duvarC = new THREE.Color(hexRenk(tanim.cepheRengi, '#e4d8c0'));
  const catiC = new THREE.Color(hexRenk(tanim.catiRengi, '#8c867e'));

  const P = [], C = [], U = [], I = [];
  let k = 0;
  const nokta = (x, y, z, col, u = 0.04, v = 0.5) => { P.push(x, y, z); C.push(col.r, col.g, col.b); U.push(u, v); return k++; };

  let enUzunKenar = null;
  const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.15) continue;
    const v0 = nokta(ax, taban, az, duvarC), v1 = nokta(bx, taban, bz, duvarC);
    const v2 = nokta(bx, ust, bz, duvarC), v3 = nokta(ax, ust, az, duvarC);
    I.push(v0, v1, v2, v0, v2, v3);
    if (!enUzunKenar || L > enUzunKenar.L) {
      // Dışa bakan normal: (ax,az) -> (bx,bz) saat yönünde olduğundan dış normal (-(bz-az), bx-ax)
      enUzunKenar = { ax, az, bx, bz, L, nx: -(bz - az) / L, nz: (bx - ax) / L };
    }
  }
  const v2 = [];
  for (let i = 0; i < p.length; i += 2) v2.push(new THREE.Vector2(p[i], p[i + 1]));
  const yuzler = THREE.ShapeUtils.triangulateShape(v2, []);
  const bas = k;
  for (let i = 0; i < p.length; i += 2) nokta(p[i], ust, p[i + 1], catiC);
  for (const [a, b, c] of yuzler) {
    const ux = P[(bas + b) * 3] - P[(bas + a) * 3], uz = P[(bas + b) * 3 + 2] - P[(bas + a) * 3 + 2];
    const vx = P[(bas + c) * 3] - P[(bas + a) * 3], vz = P[(bas + c) * 3 + 2] - P[(bas + a) * 3 + 2];
    if (uz * vx - ux * vz > 0) I.push(bas + a, bas + b, bas + c);
    else I.push(bas + a, bas + c, bas + b);
  }
  const geometri = new THREE.BufferGeometry();
  geometri.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geometri.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geometri.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geometri.setIndex(k > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  geometri.computeVertexNormals();
  geometri.computeBoundingSphere();

  const tabelalar = [];
  if (tanim.dukkan && enUzunKenar) {
    const e = enUzunKenar;
    tabelalar.push({
      x: (e.ax + e.bx) / 2,
      y: yMax + Math.min(3.2, kh * 0.92),
      z: (e.az + e.bz) / 2,
      nx: e.nx,
      nz: e.nz,
      en: Math.max(2, Math.min(e.L * 0.78, 9)),
      boy: 0.9,
      yazi: tanim.tabelaYazi ?? '',
      renk: hexRenk(tanim.tabelaRenk, '#1f3a52'),
      yaziRenk: hexRenk(tanim.tabelaYaziRenk, '#ffffff'),
    });
  }
  return { geometri, tabelalar };
}

// ---------- Tabela (CanvasTexture) ----------
function tabelaDokuYap(tab, maxAniso) {
  const enM = Math.max(0.4, Number(tab.en) || 2), boyM = Math.max(0.25, Number(tab.boy) || 0.8);
  const w = Math.min(1024, Math.max(128, Math.round(enM * 96)));
  const h = Math.min(512, Math.max(64, Math.round(boyM * 96)));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = hexRenk(tab.renk, '#1f3a52');
  x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(255,255,255,0.22)';
  x.lineWidth = Math.max(2, Math.round(h * 0.04));
  x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, w - x.lineWidth, h - x.lineWidth);
  const yazi = String(tab.yazi ?? '').trim();
  if (yazi) {
    let punto = Math.round(h * 0.56);
    x.font = `700 ${punto}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    const gen = x.measureText(yazi).width;
    if (gen > w * 0.88) {
      punto = Math.max(14, Math.floor(punto * ((w * 0.88) / gen)));
      x.font = `700 ${punto}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    }
    x.fillStyle = hexRenk(tab.yaziRenk, '#ffffff');
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(yazi, w / 2, h / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function tabelaGrupTemizle(grup) {
  if (!grup) return;
  grup.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry?.dispose();
    o.material?.map?.dispose();
    o.material?.dispose();
  });
}

function bolgeListesiCoz(veri) {
  const ham = veri?.bolgeler ?? veri ?? {};
  const liste = {};
  for (const [kod, v] of Object.entries(ham)) {
    if (!/^[a-z0-9-]+$/.test(kod)) continue;
    if (Array.isArray(v) && v.length === 4) liste[kod] = { ad: kod, kutu: v };
    else if (v && Array.isArray(v.kutu) && v.kutu.length === 4) liste[kod] = { ad: v.ad ?? kod, kutu: v.kutu };
  }
  if (!Object.keys(liste).length) {
    // bolgeler.json henüz yoksa Doğubayazıt ana çarşı varsayılan kutusu
    liste.carsi = { ad: 'Ana Çarşı', kutu: [-4400, -3200, -3700, -2600] };
  }
  return liste;
}

function semaVarsayilan(sema, mevcut = {}) {
  const t = { ...mevcut };
  for (const s of sema) {
    if (t[s.alan] !== undefined) continue;
    if (s.varsayilan !== undefined) t[s.alan] = s.varsayilan;
    else if (s.tip === 'sayi') t[s.alan] = s.min ?? 1;
    else if (s.tip === 'renk') t[s.alan] = s.alan.includes('cati') ? '#8c867e' : s.alan.includes('Yazi') ? '#ffffff' : s.alan.includes('tabela') ? '#1f3a52' : '#e4d8c0';
    else if (s.tip === 'secim') t[s.alan] = Array.isArray(s.secenek?.[0]) ? s.secenek[0][0] : (s.secenek?.[0] ?? '');
    else if (s.tip === 'evet') t[s.alan] = false;
    else if (s.tip === 'yazi') t[s.alan] = '';
  }
  return t;
}

// ---------- ana uygulama ----------
async function basla() {
  let binaMod = null;
  try { binaMod = await import('./bina.js'); } catch {}

  const SEMA = binaMod?.SEMA ?? YEDEK_SEMA;
  const tabanOlcu = binaMod?.tabanOlcu ?? yedekTabanOlcu;
  const tabanAyarla = binaMod?.tabanAyarla ?? yedekTabanAyarla;

  const [meta, yakinB, uzakB, sehir, yakinOrtu, uzakOrtu, bolgelerHam, kayitliDuzen] = await Promise.all([
    getir('veri/meta.json', true),
    getir('veri/yakin.bin'),
    getir('veri/uzak.bin'),
    getir('veri/sehir.json', true),
    getirIstegeBagli('veri/yakin-ortu.bin'),
    getirIstegeBagli('veri/uzak-ortu.bin'),
    getirIstegeBagli('veri/bolgeler.json', true),
    getirIstegeBagli(`veri/duzen/${BOLGE}.json`, true),
  ]);

  const bolgeler = bolgeListesiCoz(bolgelerHam);
  const bolgeKod = bolgeler[BOLGE] ? BOLGE : Object.keys(bolgeler)[0];
  const bolge = bolgeler[bolgeKod];
  const [bx0, bz0, bx1, bz1] = bolge.kutu;
  const bolgede = (x, z) => x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1;

  // Bölge seçiciyi doldur
  const bolgeSec = $('bolgeSec');
  for (const [kod, b] of Object.entries(bolgeler)) {
    const opt = document.createElement('option');
    opt.value = kod;
    opt.textContent = b.ad ?? kod;
    if (kod === bolgeKod) opt.selected = true;
    bolgeSec.appendChild(opt);
  }
  document.title = `Bina Düzenleyici · ${bolge.ad ?? bolgeKod}`;

  // Kayıtlı düzenleme durumu
  const duzen = {
    surum: 1,
    bolge: bolgeKod,
    binalar: klon(kayitliDuzen?.binalar ?? {}),
    silinen: Array.isArray(kayitliDuzen?.silinen) ? [...new Set(kayitliDuzen.silinen)] : [],
  };
  const silinenSet = new Set(duzen.silinen);

  // Sahne, çizici, ışık ve kamera
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  document.body.prepend(renderer.domElement);

  const sahne = new THREE.Scene();
  const UFUK = new THREE.Color('#e3dfd2');
  sahne.fog = new THREE.FogExp2(UFUK, 2.4e-5);
  const gok = gokOlustur(UFUK);
  sahne.add(gok);

  const kamera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 1, 160000);
  const hemi = new THREE.HemisphereLight('#dce9f2', '#9a8564', 1.55);
  sahne.add(hemi);
  const gunes = new THREE.DirectionalLight('#fff1dc', 2.6);
  const GUNES = new THREE.Vector3(-0.45, 0.78, 0.45).normalize();
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  Object.assign(gunes.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 1, far: 1600 });
  gunes.shadow.camera.updateProjectionMatrix();
  gunes.shadow.bias = -0.0004;
  gunes.shadow.normalBias = 0.6;
  sahne.add(gunes, gunes.target);

  // Dünya kurulumu: araba gizli, bölgedeki binalar ayrı mesh (ayri kancası)
  const ortu = yakinOrtu || uzakOrtu ? { yakin: yakinOrtu, uzak: uzakOrtu } : null;
  const pencereDokusu = pencereDokusuYap(renderer);
  const ayri = (tanim) => {
    const id = tanim?.id;
    if (id && duzen.binalar[id]) return true;
    const p = tabanAl(tanim);
    if (!p?.length) return false;
    const [cx, cz] = merkezBul(p);
    return bolgede(cx, cz);
  };

  const d = dunyaKur(meta, new Float32Array(yakinB), new Float32Array(uzakB), sehir, {
    pencereDokusu, ortu, duzen, ayri,
  });
  for (const n of d.nesneler) sahne.add(n);
  if (d.araba?.grup) d.araba.grup.visible = false;
  if (d.gruplar?.isik) d.gruplar.isik.visible = false;

  const { zemin } = d;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // sahne.js yeni sözleşmeyi henüz desteklemiyorsa yerel yedek ayrı bina haritası kur
  let binaTek = d.binaTek;
  let binaTanim = d.binaTanim;
  let binaMalzeme = d.bina?.malzeme ?? new THREE.MeshLambertMaterial({ vertexColors: true });
  let binaGeometriFn = d.bina?.geometri ?? (
    binaMod?.binaGeometrisi
      ? (tanim) => binaMod.binaGeometrisi(tanim, zemin, { PALET, pencereDokusu })
      : (tanim) => yedekBinaGeometrisi(tanim, zemin)
  );

  // Orijinal sehir.json'daki bina kimliklerini takip et (silinen dizisi için)
  const sehirKimlik = new Set();

  if (!(binaTek instanceof Map) || !(binaTanim instanceof Map)) {
    // Yedek yol: eski sahne.js — bölge dışı binaları birleşik, bölge içi binaları tekil kur
    for (const m of d.gruplar.bina ?? []) { sahne.remove(m); m.geometry?.dispose(); }
    const disBinalar = [];
    const icBinalar = [];
    sehir.binalar.forEach((b, idx) => {
      const id = b.id ?? `b${idx}`;
      const [cx, cz] = merkezBul(b.p);
      if (bolgede(cx, cz) || duzen.binalar[id]) {
        sehirKimlik.add(id);
        if (!silinenSet.has(id)) icBinalar.push({ ...b, id });
      } else {
        disBinalar.push(b);
      }
    });
    const disM = new THREE.MeshLambertMaterial({ vertexColors: true, map: pencereDokusu });
    for (const m of binalarOlustur(disBinalar, zemin, disM)) sahne.add(m);

    binaTek = new Map();
    binaTanim = new Map();
    for (const b of icBinalar) {
      const kayit = duzen.binalar[b.id];
      const tanim = kayit
        ? klon(kayit)
        : semaVarsayilan(SEMA, { id: b.id, taban: [...b.p], kat: b.kat || 2 });
      binaTanim.set(b.id, tanim);
      const { geometri, tabelalar } = binaGeometriFn(tanim);
      const mesh = new THREE.Mesh(geometri, binaMalzeme);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData.binaId = b.id;
      mesh.userData.tabelalar = tabelalar;
      sahne.add(mesh);
      binaTek.set(b.id, mesh);
    }
    // Yeni çizilip kaydedilmiş binalar (sehir.json'da olmayanlar)
    for (const [id, kayit] of Object.entries(duzen.binalar)) {
      if (binaTek.has(id) || silinenSet.has(id)) continue;
      const tanim = klon(kayit);
      tanim.id = id;
      binaTanim.set(id, tanim);
      const { geometri, tabelalar } = binaGeometriFn(tanim);
      const mesh = new THREE.Mesh(geometri, binaMalzeme);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData.binaId = id;
      mesh.userData.tabelalar = tabelalar;
      sahne.add(mesh);
      binaTek.set(id, mesh);
    }
  } else {
    // Yerel sahne.js sözleşmesi aktif: her mesh'e binaId işaretle ve sahneye ekli olduğundan emin ol
    for (const b of sehir.binalar) if (b.id) sehirKimlik.add(b.id);
    for (const [id, mesh] of binaTek.entries()) {
      mesh.userData.binaId = id;
      if (!mesh.parent) sahne.add(mesh);
    }
  }

  // Tabelalar haritası: her binanın tabela düzlemleri ayrı Group'ta (raycast'i kirletmez)
  const tabelaGruplari = new Map();
  function tabelalariGuncelle(id, tabelalar) {
    const eski = tabelaGruplari.get(id);
    if (eski) { sahne.remove(eski); tabelaGrupTemizle(eski); tabelaGruplari.delete(id); }
    if (!Array.isArray(tabelalar) || !tabelalar.length) return;
    const g = new THREE.Group();
    for (const tab of tabelalar) {
      const en = Number(tab.en), boy = Number(tab.boy);
      if (!(en > 0 && boy > 0)) continue;
      const L = Math.hypot(tab.nx ?? 0, tab.nz ?? 1) || 1;
      const nx = (tab.nx ?? 0) / L, nz = (tab.nz ?? 1) / L;
      const tex = tabelaDokuYap(tab, maxAniso);
      const mat = new THREE.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), mat);
      m.position.set(tab.x + nx * 0.04, tab.y, tab.z + nz * 0.04);
      m.rotation.y = Math.atan2(nx, nz);
      g.add(m);
    }
    if (g.children.length) {
      sahne.add(g);
      tabelaGruplari.set(id, g);
    }
  }

  // Açılışta mevcut tabelaları kur (kayıtlı veya başlangıç binaları)
  for (const [id, mesh] of binaTek.entries()) {
    if (Array.isArray(mesh.userData?.tabelalar)) {
      tabelalariGuncelle(id, mesh.userData.tabelalar);
    } else if (duzen.binalar[id] && binaTanim.has(id)) {
      const sonuc = binaGeometriFn(binaTanim.get(id));
      if (sonuc?.tabelalar?.length) tabelalariGuncelle(id, sonuc.tabelalar);
      sonuc?.geometri?.dispose();
    }
  }

  // Bölge sınır çizgisi (zemini takip eden ince sarı çerçeve)
  {
    const noktalar = [];
    const kenar = (ax, az, bx, bz, adim = 20) => {
      for (let i = 0; i < adim; i++) {
        const t = i / adim, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        noktalar.push(new THREE.Vector3(x, zemin.y(x, z) + 0.8, z));
      }
    };
    kenar(bx0, bz0, bx1, bz0); kenar(bx1, bz0, bx1, bz1); kenar(bx1, bz1, bx0, bz1); kenar(bx0, bz1, bx0, bz0);
    const g = new THREE.BufferGeometry().setFromPoints(noktalar);
    const cizgi = new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color: '#e5b344', transparent: true, opacity: 0.65 }));
    sahne.add(cizgi);
  }

  // OrbitControls: bölge merkezine odaklı
  const rcx = (bx0 + bx1) / 2, rcz = (bz0 + bz1) / 2;
  const rcy = zemin.y(rcx, rcz);
  const bolgeCap = Math.max(80, Math.hypot(bx1 - bx0, bz1 - bz0) * 0.45);
  kamera.position.set(rcx, rcy + bolgeCap * 0.72, rcz + bolgeCap * 0.78);

  const controls = new OrbitControls(kamera, renderer.domElement);
  controls.target.set(rcx, rcy, rcz);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 8;
  controls.maxDistance = 3000;
  controls.screenSpacePanning = false;
  controls.update();

  // ---------- Düzenleyici durumu ----------
  const secili = new Set();
  const vurgular = new Map(); // id -> LineSegments
  const vurguMat = new THREE.LineBasicMaterial({ color: '#ffbe3b' });
  let panoAyar = null; // Kopyala/Yapıştır
  const MAX_GERI = 50;
  const geriYigin = [];
  let kirli = false;

  function kirliYap(v) {
    kirli = v;
    $('btnKaydet').classList.toggle('kirli', kirli);
    $('btnKaydet').textContent = kirli ? 'Kaydet *' : 'Kaydet';
  }

  function sayacGuncelle() {
    const duzSay = Object.keys(duzen.binalar).length;
    const silSay = duzen.silinen.length;
    $('sayac').textContent = `${binaTek.size} bina · ${secili.size} seçili · ${duzSay} düzenlendi${silSay ? `, ${silSay} silindi` : ''}`;
    $('btnSil').disabled = secili.size === 0;
    $('btnKopyala').disabled = secili.size === 0;
    $('btnYapistir').disabled = secili.size === 0 || !panoAyar;
    $('btnGeri').disabled = geriYigin.length === 0;
  }

  function vurguGuncelle(id) {
    const eski = vurgular.get(id);
    if (eski) { sahne.remove(eski); eski.geometry?.dispose(); vurgular.delete(id); }
    if (!secili.has(id)) return;
    const mesh = binaTek.get(id);
    if (!mesh) return;
    const eGeo = new THREE.EdgesGeometry(mesh.geometry, 22);
    const hat = new THREE.LineSegments(eGeo, vurguMat);
    hat.position.copy(mesh.position);
    hat.rotation.copy(mesh.rotation);
    hat.scale.copy(mesh.scale);
    hat.renderOrder = 3;
    sahne.add(hat);
    vurgular.set(id, hat);
  }

  function tumVurgulariYenile() {
    for (const id of [...vurgular.keys()]) {
      if (!secili.has(id)) vurguGuncelle(id);
    }
    for (const id of secili) vurguGuncelle(id);
  }

  function binaMeshYenile(id) {
    const tanim = binaTanim.get(id);
    if (!tanim) return;
    const { geometri, tabelalar } = binaGeometriFn(tanim);
    let mesh = binaTek.get(id);
    if (mesh) {
      mesh.geometry?.dispose();
      mesh.geometry = geometri;
    } else {
      mesh = new THREE.Mesh(geometri, binaMalzeme);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData.binaId = id;
      sahne.add(mesh);
      binaTek.set(id, mesh);
    }
    mesh.userData.tabelalar = tabelalar;
    tabelalariGuncelle(id, tabelalar);
    if (secili.has(id)) vurguGuncelle(id);
  }

  function binaSahnedenKaldir(id) {
    const mesh = binaTek.get(id);
    if (mesh) {
      sahne.remove(mesh);
      mesh.geometry?.dispose();
      binaTek.delete(id);
    }
    tabelalariGuncelle(id, null);
    secili.delete(id);
    vurguGuncelle(id);
  }

  // ---------- Geri al (en az 20, burada 50 adım) ----------
  function anlikGeriKaydi(idler, ad = '') {
    return {
      ad,
      secili: [...secili],
      kayitlar: idler.map((id) => ({
        id,
        tanim: binaTanim.has(id) ? klon(binaTanim.get(id)) : null,
        duzenBina: duzen.binalar[id] ? klon(duzen.binalar[id]) : null,
        silinmis: silinenSet.has(id),
      })),
    };
  }

  function geriEkle(kayit) {
    geriYigin.push(kayit);
    if (geriYigin.length > MAX_GERI) geriYigin.shift();
    kirliYap(true);
    sayacGuncelle();
  }

  function geriAl() {
    const islem = geriYigin.pop();
    if (!islem) return;
    for (const k of islem.kayitlar) {
      if (k.duzenBina) duzen.binalar[k.id] = klon(k.duzenBina);
      else delete duzen.binalar[k.id];

      if (k.silinmis) silinenSet.add(k.id);
      else silinenSet.delete(k.id);

      if (k.tanim) {
        binaTanim.set(k.id, klon(k.tanim));
        binaMeshYenile(k.id);
      } else {
        binaTanim.delete(k.id);
        binaSahnedenKaldir(k.id);
      }
    }
    duzen.silinen = [...silinenSet];
    secili.clear();
    for (const id of islem.secili) if (binaTek.has(id)) secili.add(id);
    tumVurgulariYenile();
    panelKur();
    kirliYap(true);
    sayacGuncelle();
    bildirim(islem.ad ? `Geri alındı: ${islem.ad}` : 'Geri alındı');
  }

  // ---------- Sağ özellik paneli (Ölçü + SEMA'dan otomatik) ----------
  let bekleyenGeri = null;
  function geriHazirla(ad) {
    if (!bekleyenGeri && secili.size) bekleyenGeri = anlikGeriKaydi([...secili], ad);
  }
  function geriOnayla() {
    if (bekleyenGeri) { geriEkle(bekleyenGeri); bekleyenGeri = null; }
  }
  function geriVazgec() { bekleyenGeri = null; }

  const alanSatirlari = []; // { s, satir, guncelle }

  function kosullariGuncelle() {
    const tanimlar = [...secili].map((id) => binaTanim.get(id)).filter(Boolean);
    for (const item of alanSatirlari) {
      if (!item.s.kosul) continue;
      const gorunur = tanimlar.some((t) => {
        try { return !!item.s.kosul(t); } catch { return true; }
      });
      item.satir.classList.toggle('gizli', !gorunur);
    }
  }

  function ortakDeger(tanimlar, alici) {
    if (!tanimlar.length) return { deger: undefined, karma: false };
    const ilk = alici(tanimlar[0]);
    for (let i = 1; i < tanimlar.length; i++) {
      if (alici(tanimlar[i]) !== ilk) return { deger: ilk, karma: true };
    }
    return { deger: ilk, karma: false };
  }

  function degisiklikUygula(ad, isleyici, anlikGeri = true) {
    const idler = [...secili];
    if (!idler.length) return;
    if (anlikGeri) geriEkle(anlikGeriKaydi(idler, ad));
    else geriOnayla();
    for (const id of idler) {
      const tanim = binaTanim.get(id);
      if (!tanim) continue;
      isleyici(tanim, id);
      duzen.binalar[id] = klon(tanim);
      silinenSet.delete(id);
      binaMeshYenile(id);
    }
    duzen.silinen = [...silinenSet];
    kirliYap(true);
    sayacGuncelle();
    kosullariGuncelle();
  }

  function panelKur() {
    const icerik = $('panelIcerik');
    icerik.innerHTML = '';
    alanSatirlari.length = 0;
    geriVazgec();

    const idler = [...secili];
    if (!idler.length) {
      $('secimBaslik').textContent = 'Seçim yok';
      $('secimAlt').textContent = '';
      icerik.innerHTML = '<div class="bos">Bir binaya tıkla; özelliklerini canlı düzenle.<br><br><kbd>Shift</kbd>+tık çoklu seçim · <kbd>Del</kbd> sil · <kbd>Ctrl+Z</kbd> geri al · <kbd>Ctrl+S</kbd> kaydet · <kbd>Esc</kbd> seçimi bırak.</div>';
      return;
    }

    const tanimlar = idler.map((id) => binaTanim.get(id)).filter(Boolean);
    $('secimBaslik').textContent = idler.length === 1 ? 'Seçili bina' : `${idler.length} bina seçili`;
    $('secimAlt').textContent = idler.length === 1 ? idler[0] : 'toplu düzenleme';

    // 1) Ölçü grubu (tabanOlcu / tabanAyarla)
    const olculer = tanimlar.map((t) => tabanOlcu(tabanAl(t)));
    const olcuGrup = document.createElement('div');
    olcuGrup.className = 'grup';
    olcuGrup.innerHTML = '<div class="grupBaslik">Ölçü</div>';

    const olcuSatir = (etiket, anahtar, min, max, adim) => {
      const { deger, karma } = ortakDeger(olculer, (o) => yuvarla(o[anahtar], 1));
      const satir = document.createElement('div');
      satir.className = 'alan' + (karma ? ' karma' : '');
      const lbl = document.createElement('label'); lbl.textContent = etiket;
      const g = document.createElement('div'); g.className = 'alanGirdi';
      const rng = document.createElement('input');
      rng.type = 'range'; rng.min = min; rng.max = max; rng.step = adim; rng.value = deger ?? min;
      const num = document.createElement('input');
      num.type = 'number'; num.min = min; num.max = max; num.step = adim; num.value = deger ?? min;

      const uygula = (v) => {
        const sayi = Number(v);
        if (!Number.isFinite(sayi)) return;
        rng.value = sayi; num.value = sayi;
        satir.classList.remove('karma');
        degisiklikUygula(`Ölçü (${etiket})`, (tanim) => {
          const p = tabanAl(tanim);
          const eski = tabanOlcu(p);
          const yeniTaban = tabanAyarla(p, { ...eski, [anahtar]: sayi });
          tanim.taban = yeniTaban;
          if (tanim.p) tanim.p = yeniTaban;
        }, false);
      };
      for (const el of [rng, num]) {
        el.addEventListener('pointerdown', () => geriHazirla(`Ölçü (${etiket})`));
        el.addEventListener('focus', () => geriHazirla(`Ölçü (${etiket})`));
        el.addEventListener('change', () => geriVazgec());
        el.addEventListener('blur', () => geriVazgec());
      }
      rng.addEventListener('input', () => uygula(rng.value));
      num.addEventListener('input', () => uygula(num.value));
      g.append(rng, num);
      satir.append(lbl, g);
      olcuGrup.appendChild(satir);
    };

    olcuSatir('En (m)', 'en', 2, 120, 0.5);
    olcuSatir('Boy (m)', 'boy', 2, 120, 0.5);
    olcuSatir('Açı (°)', 'aci', -180, 180, 1);

    // Konum X / Z (tekli seçimde mutlak, çokluda merkez ortalamasından kaydırma)
    {
      const ortX = yuvarla(olculer.reduce((a, o) => a + o.cx, 0) / olculer.length, 1);
      const ortZ = yuvarla(olculer.reduce((a, o) => a + o.cz, 0) / olculer.length, 1);
      let sonX = ortX, sonZ = ortZ;
      const satir = document.createElement('div');
      satir.className = 'alan';
      const lbl = document.createElement('label'); lbl.textContent = 'Konum (m)';
      const g = document.createElement('div'); g.className = 'alanGirdi ikili';
      const lx = document.createElement('label'); lx.textContent = 'X';
      const ix = document.createElement('input'); ix.type = 'number'; ix.step = '0.5'; ix.value = ortX;
      lx.appendChild(ix);
      const lz = document.createElement('label'); lz.textContent = 'Z';
      const iz = document.createElement('input'); iz.type = 'number'; iz.step = '0.5'; iz.value = ortZ;
      lz.appendChild(iz);

      const tasi = () => {
        const nx = Number(ix.value), nz = Number(iz.value);
        if (!Number.isFinite(nx) || !Number.isFinite(nz)) return;
        const dx = nx - sonX, dz = nz - sonZ;
        if (Math.abs(dx) < 1e-6 && Math.abs(dz) < 1e-6) return;
        sonX = nx; sonZ = nz;
        degisiklikUygula('Konum', (tanim) => {
          const p = tabanAl(tanim);
          const eski = tabanOlcu(p);
          const yeniTaban = tabanAyarla(p, { ...eski, cx: yuvarla(eski.cx + dx, 2), cz: yuvarla(eski.cz + dz, 2) });
          tanim.taban = yeniTaban;
          if (tanim.p) tanim.p = yeniTaban;
        }, false);
      };
      for (const el of [ix, iz]) {
        el.addEventListener('pointerdown', () => geriHazirla('Konum'));
        el.addEventListener('focus', () => geriHazirla('Konum'));
        el.addEventListener('change', () => geriVazgec());
        el.addEventListener('blur', () => geriVazgec());
        el.addEventListener('input', tasi);
      }
      g.append(lx, lz);
      satir.append(lbl, g);
      olcuGrup.appendChild(satir);
    }
    icerik.appendChild(olcuGrup);

    // 2) SEMA grupları (tamamen otomatik)
    const gruplar = new Map();
    for (const s of SEMA) {
      const ad = s.grup || 'Özellikler';
      if (!gruplar.has(ad)) gruplar.set(ad, []);
      gruplar.get(ad).push(s);
    }

    for (const [grupAd, alanlar] of gruplar.entries()) {
      const gDiv = document.createElement('div');
      gDiv.className = 'grup';
      const bas = document.createElement('div');
      bas.className = 'grupBaslik';
      bas.textContent = grupAd;
      gDiv.appendChild(bas);

      for (const s of alanlar) {
        const { deger, karma } = ortakDeger(tanimlar, (t) => t[s.alan]);
        const satir = document.createElement('div');
        satir.className = 'alan' + (karma ? ' karma' : '');
        const lbl = document.createElement('label');
        lbl.textContent = s.ad ?? s.alan;
        lbl.title = s.ad ?? s.alan;
        const g = document.createElement('div');
        g.className = 'alanGirdi';

        if (s.tip === 'sayi') {
          const min = s.min ?? 0, max = s.max ?? 100, adim = s.adim ?? 1;
          const v = Number.isFinite(Number(deger)) ? Number(deger) : min;
          const rng = document.createElement('input');
          rng.type = 'range'; rng.min = min; rng.max = max; rng.step = adim; rng.value = v;
          const num = document.createElement('input');
          num.type = 'number'; num.min = min; num.max = max; num.step = adim; num.value = v;
          const uygula = (yeni) => {
            const sayi = Number(yeni);
            if (!Number.isFinite(sayi)) return;
            rng.value = sayi; num.value = sayi;
            satir.classList.remove('karma');
            degisiklikUygula(s.ad ?? s.alan, (t) => { t[s.alan] = sayi; }, false);
          };
          for (const el of [rng, num]) {
            el.addEventListener('pointerdown', () => geriHazirla(s.ad ?? s.alan));
            el.addEventListener('focus', () => geriHazirla(s.ad ?? s.alan));
            el.addEventListener('change', () => geriVazgec());
            el.addEventListener('blur', () => geriVazgec());
          }
          rng.addEventListener('input', () => uygula(rng.value));
          num.addEventListener('input', () => uygula(num.value));
          g.append(rng, num);
        } else if (s.tip === 'renk') {
          const hex = hexRenk(deger, '#d8ccb8');
          const inp = document.createElement('input');
          inp.type = 'color'; inp.value = hex;
          const kod = document.createElement('input');
          kod.type = 'text'; kod.className = 'renkKod'; kod.value = hex;
          const uygula = (yeni) => {
            const h = hexRenk(yeni, hex);
            inp.value = h; kod.value = h;
            satir.classList.remove('karma');
            degisiklikUygula(s.ad ?? s.alan, (t) => { t[s.alan] = h; }, false);
          };
          inp.addEventListener('pointerdown', () => geriHazirla(s.ad ?? s.alan));
          inp.addEventListener('focus', () => geriHazirla(s.ad ?? s.alan));
          inp.addEventListener('change', () => geriVazgec());
          inp.addEventListener('input', () => uygula(inp.value));
          kod.addEventListener('focus', () => geriHazirla(s.ad ?? s.alan));
          kod.addEventListener('change', () => {
            if (/^#[0-9a-f]{6}$/i.test(kod.value.trim())) uygula(kod.value.trim());
            geriVazgec();
          });
          g.append(inp, kod);
        } else if (s.tip === 'secim') {
          const sel = document.createElement('select');
          for (const sec of s.secenek ?? []) {
            const [val, ad] = Array.isArray(sec) ? sec : [sec, sec];
            const opt = document.createElement('option');
            opt.value = String(val);
            opt.textContent = ad;
            if (String(deger) === String(val)) opt.selected = true;
            sel.appendChild(opt);
          }
          sel.addEventListener('change', () => {
            const eslesen = (s.secenek ?? []).find((x) => String(Array.isArray(x) ? x[0] : x) === sel.value);
            const ham = Array.isArray(eslesen) ? eslesen[0] : sel.value;
            satir.classList.remove('karma');
            degisiklikUygula(s.ad ?? s.alan, (t) => { t[s.alan] = ham; }, true);
          });
          g.appendChild(sel);
        } else if (s.tip === 'evet') {
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = !!deger;
          chk.indeterminate = karma;
          chk.addEventListener('change', () => {
            chk.indeterminate = false;
            satir.classList.remove('karma');
            degisiklikUygula(s.ad ?? s.alan, (t) => { t[s.alan] = chk.checked; }, true);
          });
          g.appendChild(chk);
        } else {
          // yazi
          const txt = document.createElement('input');
          txt.type = 'text';
          txt.value = karma ? '' : (deger ?? '');
          if (karma) txt.placeholder = '(farklı değerler)';
          txt.addEventListener('focus', () => geriHazirla(s.ad ?? s.alan));
          txt.addEventListener('blur', () => geriVazgec());
          txt.addEventListener('input', () => {
            satir.classList.remove('karma');
            degisiklikUygula(s.ad ?? s.alan, (t) => { t[s.alan] = txt.value; }, false);
          });
          g.appendChild(txt);
        }

        satir.append(lbl, g);
        gDiv.appendChild(satir);
        alanSatirlari.push({ s, satir });
      }
      icerik.appendChild(gDiv);
    }

    kosullariGuncelle();
  }

  // ---------- Yeni bina çizimi (zemine köşe koy, çift tık bitir) ----------
  let cizimModu = false;
  const cizimNoktalar = []; // [[x, z], ...]
  let cizimOnizleme = null;
  const cizimGrup = new THREE.Group();
  sahne.add(cizimGrup);

  function cizimOnizlemeYenile(farePt = null) {
    while (cizimGrup.children.length) {
      const ch = cizimGrup.children.pop();
      ch.geometry?.dispose();
      ch.material?.dispose();
    }
    const pts = cizimNoktalar.map(([x, z]) => new THREE.Vector3(x, zemin.y(x, z) + 0.55, z));
    if (farePt) pts.push(new THREE.Vector3(farePt.x, farePt.y + 0.55, farePt.z));
    if (pts.length >= 2) {
      const kapali = pts.length >= 3 ? [...pts, pts[0]] : pts;
      const lGeo = new THREE.BufferGeometry().setFromPoints(kapali);
      cizimGrup.add(new THREE.Line(lGeo, new THREE.LineBasicMaterial({ color: '#ffbe3b' })));
    }
    const kGeo = new THREE.SphereGeometry(0.45, 10, 8);
    const kMat = new THREE.MeshBasicMaterial({ color: '#ffbe3b' });
    for (const [x, z] of cizimNoktalar) {
      const m = new THREE.Mesh(kGeo, kMat);
      m.position.set(x, zemin.y(x, z) + 0.6, z);
      cizimGrup.add(m);
    }
    cizimOnizleme = farePt;
  }

  function cizimModuAyarla(acik) {
    cizimModu = acik;
    document.body.classList.toggle('cizim', acik);
    $('btnYeni').classList.toggle('etkin', acik);
    if (!acik) {
      cizimNoktalar.length = 0;
      cizimOnizlemeYenile(null);
    } else {
      bildirim('Zemine tıklayarak köşe koy (en az 3)');
    }
  }

  function cizimiBitir() {
    if (!cizimModu) return;
    if (cizimNoktalar.length < 3) {
      bildirim('En az 3 köşe gerekli', 'hata');
      return;
    }
    const taban = cizimNoktalar.flatMap(([x, z]) => [yuvarla(x, 1), yuvarla(z, 1)]);
    if (Math.abs(alanHesapla(taban)) < 4) {
      bildirim('Bina alanı çok küçük (< 4 m²)', 'hata');
      cizimModuAyarla(false);
      return;
    }
    let id = 'y' + Date.now();
    while (binaTek.has(id) || duzen.binalar[id]) id += '1';
    const tanim = semaVarsayilan(SEMA, { id, taban });
    geriEkle(anlikGeriKaydi([id], 'Yeni bina'));
    binaTanim.set(id, tanim);
    duzen.binalar[id] = klon(tanim);
    binaMeshYenile(id);
    secili.clear();
    secili.add(id);
    tumVurgulariYenile();
    cizimModuAyarla(false);
    panelKur();
    sayacGuncelle();
    bildirim(`Yeni bina eklendi (${id})`, 'ok');
  }

  // ---------- Sil / Kopyala / Yapıştır / Kaydet ----------
  function secilileriSil() {
    if (!secili.size) return;
    const idler = [...secili];
    geriEkle(anlikGeriKaydi(idler, idler.length === 1 ? 'Silme' : `${idler.length} bina silme`));
    for (const id of idler) {
      binaTanim.delete(id);
      delete duzen.binalar[id];
      if (sehirKimlik.has(id) || !id.startsWith('y')) silinenSet.add(id);
      binaSahnedenKaldir(id);
    }
    duzen.silinen = [...silinenSet];
    panelKur();
    sayacGuncelle();
    bildirim(`${idler.length} bina silindi`);
  }

  function ayarlariKopyala() {
    const ilkId = [...secili][0];
    if (!ilkId) return;
    const t = binaTanim.get(ilkId);
    if (!t) return;
    const k = klon(t);
    delete k.id; delete k.taban; delete k.p;
    panoAyar = k;
    sayacGuncelle();
    bildirim('Ayarlar kopyalandı', 'ok');
  }

  function ayarlariYapistir() {
    if (!panoAyar || !secili.size) return;
    degisiklikUygula('Ayar yapıştır', (tanim) => {
      const koru = { id: tanim.id, taban: tanim.taban, p: tanim.p };
      Object.assign(tanim, klon(panoAyar));
      tanim.id = koru.id;
      if (koru.taban) tanim.taban = koru.taban;
      if (koru.p) tanim.p = koru.p;
    }, true);
    panelKur();
    bildirim(`${secili.size} binaya yapıştırıldı`, 'ok');
  }

  async function kaydet() {
    const btn = $('btnKaydet');
    btn.disabled = true;
    bildirim('Kaydediliyor…');
    try {
      const yuk = { surum: 1, bolge: bolgeKod, binalar: duzen.binalar, silinen: duzen.silinen };
      const r = await fetch(`/api/duzen/${bolgeKod}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(yuk),
      });
      const yanit = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(yanit.hata ?? `HTTP ${r.status}`);
      kirliYap(false);
      bildirim(`Kaydedildi (${yanit.dosya ?? bolgeKod})`, 'ok');
    } catch (h) {
      bildirim(`Kayıt hatası: ${h?.message ?? h}`, 'hata');
    } finally {
      btn.disabled = false;
    }
  }

  // ---------- Fare ve raycast ----------
  const raycaster = new THREE.Raycaster();
  const fare = new THREE.Vector2();
  const zeminHedefleri = d.gruplar.arazi ?? [];
  let baslangicXY = null;

  function fareAyarla(e) {
    const r = renderer.domElement.getBoundingClientRect();
    fare.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    fare.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(fare, kamera);
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (e.button === 0) baslangicXY = [e.clientX, e.clientY];
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!cizimModu) return;
    fareAyarla(e);
    const v = raycaster.intersectObjects(zeminHedefleri, false)[0];
    if (v) cizimOnizlemeYenile(v.point);
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (e.button !== 0 || !baslangicXY) return;
    const mesafe = Math.hypot(e.clientX - baslangicXY[0], e.clientY - baslangicXY[1]);
    baslangicXY = null;
    if (mesafe > 5) return; // kamera sürüklemesi

    fareAyarla(e);
    if (cizimModu) {
      const v = raycaster.intersectObjects(zeminHedefleri, false)[0];
      if (!v) return;
      const x = v.point.x, z = v.point.z;
      const son = cizimNoktalar[cizimNoktalar.length - 1];
      if (son && Math.hypot(x - son[0], z - son[1]) < 0.6) return; // çift tık tekrarını önle
      if (cizimNoktalar.length >= 3 && Math.hypot(x - cizimNoktalar[0][0], z - cizimNoktalar[0][1]) < 2.0) {
        cizimiBitir();
        return;
      }
      cizimNoktalar.push([x, z]);
      cizimOnizlemeYenile(v.point);
      bildirim(`${cizimNoktalar.length} köşe · çift tık / Enter bitir`);
      return;
    }

    const vuruslar = raycaster.intersectObjects([...binaTek.values()], false);
    if (vuruslar.length) {
      const id = vuruslar[0].object.userData.binaId;
      if (id) {
        if (e.shiftKey) {
          if (secili.has(id)) secili.delete(id);
          else secili.add(id);
        } else {
          secili.clear();
          secili.add(id);
        }
        tumVurgulariYenile();
        panelKur();
        sayacGuncelle();
        return;
      }
    }
    if (!e.shiftKey && secili.size) {
      secili.clear();
      tumVurgulariYenile();
      panelKur();
      sayacGuncelle();
    }
  });

  renderer.domElement.addEventListener('dblclick', (e) => {
    if (!cizimModu) return;
    e.preventDefault();
    cizimiBitir();
  });

  // ---------- Araç çubuğu & klavye ----------
  $('btnYeni').addEventListener('click', () => cizimModuAyarla(!cizimModu));
  $('btnSil').addEventListener('click', secilileriSil);
  $('btnKopyala').addEventListener('click', ayarlariKopyala);
  $('btnYapistir').addEventListener('click', ayarlariYapistir);
  $('btnGeri').addEventListener('click', geriAl);
  $('btnKaydet').addEventListener('click', kaydet);
  bolgeSec.addEventListener('change', () => {
    if (kirli && !confirm('Kaydedilmemiş değişiklikler var. Yine de bölge değiştirilsin mi?')) {
      bolgeSec.value = bolgeKod;
      return;
    }
    location.search = '?bolge=' + encodeURIComponent(bolgeSec.value);
  });

  addEventListener('keydown', (e) => {
    const girisIcinde = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
      e.preventDefault();
      kaydet();
      return;
    }
    if (e.code === 'Escape') {
      if (girisIcinde) document.activeElement.blur();
      if (cizimModu) { cizimModuAyarla(false); bildirim('Çizim iptal edildi'); return; }
      if (secili.size) { secili.clear(); tumVurgulariYenile(); panelKur(); sayacGuncelle(); }
      return;
    }
    if (girisIcinde) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
      e.preventDefault();
      geriAl();
    } else if (e.code === 'Delete') {
      e.preventDefault();
      secilileriSil();
    } else if (e.code === 'Enter' && cizimModu) {
      e.preventDefault();
      cizimiBitir();
    }
  });

  addEventListener('beforeunload', (e) => {
    if (!kirli) return;
    e.preventDefault();
    e.returnValue = '';
  });

  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    kamera.aspect = innerWidth / innerHeight;
    kamera.updateProjectionMatrix();
  });

  // ---------- Başlangıç ve döngü ----------
  sayacGuncelle();
  panelKur();
  bildirim(binaMod ? 'Hazır (bina.js etkin)' : 'Hazır (yedek kutu modu)');
  durum.style.display = 'none';

  renderer.setAnimationLoop(() => {
    controls.update();
    const t = controls.target;
    gok.position.copy(kamera.position);
    gunes.position.set(t.x + GUNES.x * 500, t.y + GUNES.y * 500, t.z + GUNES.z * 500);
    gunes.target.position.copy(t);
    renderer.render(sahne, kamera);
  });
}

basla().catch(hataGoster);
