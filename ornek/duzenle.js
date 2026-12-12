// Bina Düzenleyici: Doğubayazıt mahallelerini canlı 3B düzenleme arayüzü.
// Sözleşme: ornek/bina.js (SEMA, tabanOlcu, tabanAyarla, binaGeometrisi, varsayilanTanim),
//           ornek/sahne.js (dunyaKur { duzen, ayri }), ornek/tabela.js (tabelaGrupKur, tabelaGrupSil).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { dunyaKur, gokOlustur, binalarOlustur, PALET } from './sahne.js';
import { tabelaGrupKur, tabelaGrupSil } from './tabela.js';

const P = new URLSearchParams(location.search);
const BOLGE_HAM = P.get('bolge') ?? 'carsi';
const BOLGE = /^[a-z0-9-]+$/.test(BOLGE_HAM) ? BOLGE_HAM : 'carsi';

const $ = (id) => document.getElementById(id);
const durum = $('durum');
const bildirimEl = $('bildirim');
const secimKutuEl = $('secimKutu');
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

// ---------- bina.js bulunamazsa yerleşik yedekler ----------
const YEDEK_SEMA = [
  { grup: 'Genel', alan: 'kat', ad: 'Kat sayısı', tip: 'sayi', min: 1, max: 12, adim: 1 },
  { grup: 'Genel', alan: 'katYuk', ad: 'Kat yüksekliği (m)', tip: 'sayi', min: 2.5, max: 5, adim: 0.1 },
  { grup: 'Ölçü', alan: 'boy', ad: 'Boy (m)', tip: 'olcu', min: 2, max: 150, adim: 0.1 },
  { grup: 'Ölçü', alan: 'en', ad: 'En (m)', tip: 'olcu', min: 2, max: 150, adim: 0.1 },
  { grup: 'Ölçü', alan: 'aci', ad: 'Açı (°)', tip: 'olcu', min: -180, max: 180, adim: 0.5 },
  { grup: 'Cephe', alan: 'cephe', ad: 'Cephe rengi', tip: 'renk' },
  { grup: 'Çatı', alan: 'catiRenk', ad: 'Çatı rengi', tip: 'renk' },
  { grup: 'Dükkân', alan: 'dukkan', ad: 'Zemin dükkân', tip: 'evet' },
  { grup: 'Dükkân', alan: 'tabela', ad: 'Tabela yazısı', tip: 'yazi', kosul: (t) => !!t.dukkan },
  { grup: 'Dükkân', alan: 'tabelaRenk', ad: 'Tabela rengi', tip: 'renk', kosul: (t) => !!t.dukkan },
  { grup: 'Dükkân', alan: 'yaziRenk', ad: 'Yazı rengi', tip: 'renk', kosul: (t) => !!t.dukkan },
];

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
  return { boy: Math.max(1, u1 - u0), en: Math.max(1, v1 - v0), aci: (aciRad * 180) / Math.PI, cx, cz };
}

function yedekTabanAyarla(taban, hedef) {
  const o = yedekTabanOlcu(taban);
  const y = { ...o, ...hedef };
  const r0 = (o.aci * Math.PI) / 180, ux = Math.cos(r0), uz = Math.sin(r0), vx = -uz, vz = ux;
  const r1 = (y.aci * Math.PI) / 180, Ux = Math.cos(r1), Uz = Math.sin(r1), Vx = -Uz, Vz = Ux;
  const sa = o.boy > 1e-5 ? y.boy / o.boy : 1, sb = o.en > 1e-5 ? y.en / o.en : 1;
  const q = [];
  for (let i = 0; i < taban.length; i += 2) {
    const dx = taban[i] - o.cx, dz = taban[i + 1] - o.cz;
    const a = (dx * ux + dz * uz) * sa, b = (dx * vx + dz * vz) * sb;
    q.push(yuvarla(y.cx + a * Ux + b * Vx, 2), yuvarla(y.cz + a * Uz + b * Vz, 2));
  }
  return q;
}

function yedekBinaGeometrisi(tanim, zemin) {
  let p = tabanAl(tanim);
  if (!p || p.length < 6) p = [-4, -4, 4, -4, 4, 4, -4, 4];
  const ters = alanHesapla(p) > 0, nK = p.length / 2;
  const cevir = (k) => (ters ? (nK - 2 - k + nK) % nK : k);
  if (ters) p = tersCevir(p);
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < p.length; i += 2) { const y = zemin.y(p[i], p[i + 1]); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
  const kat = Math.max(1, Number(tanim.kat ?? 2)), kh = Math.max(2.2, Number(tanim.katYuk ?? 3));
  const taban = yMin - 0.6, ust = yMax + kat * kh;
  const duvarC = new THREE.Color(hexRenk(tanim.cephe, '#e4d8c0')), catiC = new THREE.Color(hexRenk(tanim.catiRenk, '#8c867e'));
  const P = [], C = [], U = [], I = [];
  let k = 0;
  const nokta = (x, y, z, col) => { P.push(x, y, z); C.push(col.r, col.g, col.b); U.push(0.04, 0.5); return k++; };
  let enUzun = 0, enUzunL = -1;
  for (let i = 0; i < nK; i++) {
    const j = (i + 1) % nK, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.15) continue;
    if (L > enUzunL) { enUzunL = L; enUzun = cevir(i); }
    const v0 = nokta(ax, taban, az, duvarC), v1 = nokta(bx, taban, bz, duvarC), v2 = nokta(bx, ust, bz, duvarC), v3 = nokta(ax, ust, az, duvarC);
    I.push(v0, v1, v2, v0, v2, v3);
  }
  const v2 = []; for (let i = 0; i < p.length; i += 2) v2.push(new THREE.Vector2(p[i], p[i + 1]));
  const yuzler = THREE.ShapeUtils.triangulateShape(v2, []), bas = k;
  for (let i = 0; i < p.length; i += 2) nokta(p[i], ust, p[i + 1], catiC);
  for (const [a, b, c] of yuzler) {
    const ux = P[(bas + b) * 3] - P[(bas + a) * 3], uz = P[(bas + b) * 3 + 2] - P[(bas + a) * 3 + 2];
    const vx = P[(bas + c) * 3] - P[(bas + a) * 3], vz = P[(bas + c) * 3 + 2] - P[(bas + a) * 3 + 2];
    if (uz * vx - ux * vz > 0) I.push(bas + a, bas + b, bas + c); else I.push(bas + a, bas + c, bas + b);
  }
  const geometri = new THREE.BufferGeometry();
  geometri.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geometri.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geometri.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geometri.setIndex(k > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  geometri.computeVertexNormals();
  geometri.computeBoundingSphere();
  const onYuz = Array.isArray(tanim.onYuz) ? tanim.onYuz : [enUzun];
  return { geometri, tabelalar: [], onYuz };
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
    liste.carsi = { ad: 'Ana çarşı', kutu: [-4450, -3300, -3500, -2450] };
  }
  return liste;
}

function semaVarsayilan(sema, mevcut = {}) {
  const t = { ...mevcut };
  for (const s of sema) {
    if (s.tip === 'olcu' || t[s.alan] !== undefined) continue;
    if (s.varsayilan !== undefined) t[s.alan] = s.varsayilan;
    else if (s.tip === 'sayi') t[s.alan] = s.min ?? 1;
    else if (s.tip === 'renk') t[s.alan] = s.alan.includes('cati') ? '#8f8a84' : s.alan.includes('yazi') ? '#ffffff' : s.alan.includes('tabela') ? '#9b2d20' : '#ddd2bd';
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

  const bolgeSec = $('bolgeSec');
  for (const [kod, b] of Object.entries(bolgeler)) {
    const opt = document.createElement('option');
    opt.value = kod;
    opt.textContent = b.ad ?? kod;
    if (kod === bolgeKod) opt.selected = true;
    bolgeSec.appendChild(opt);
  }
  document.title = `Bina Düzenleyici · ${bolge.ad ?? bolgeKod}`;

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

  const ortu = yakinOrtu || uzakOrtu ? { yakin: yakinOrtu, uzak: uzakOrtu } : null;
  const ayri = (tanim) => {
    const id = tanim?.id;
    if (id && duzen.binalar[id]) return true;
    const p = tabanAl(tanim);
    if (!p?.length) return false;
    const [cx, cz] = merkezBul(p);
    return bolgede(cx, cz);
  };

  const d = dunyaKur(meta, new Float32Array(yakinB), new Float32Array(uzakB), sehir, { ortu, duzen, ayri, bolgeler });
  for (const n of d.nesneler) sahne.add(n);
  if (d.araba?.grup) d.araba.grup.visible = false;
  if (d.gruplar?.isik) d.gruplar.isik.visible = false;

  const { zemin } = d;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  let binaTek = d.binaTek;
  let binaTanim = d.binaTanim;
  let binaMalzeme = d.bina?.malzeme ?? new THREE.MeshLambertMaterial({ vertexColors: true });
  let binaGeometriFn = d.bina?.geometri ?? (
    binaMod?.binaGeometrisi
      ? (tanim) => binaMod.binaGeometrisi(tanim, zemin, { PALET })
      : (tanim) => yedekBinaGeometrisi(tanim, zemin)
  );

  const sehirKimlik = new Set();
  if (!(binaTek instanceof Map) || !(binaTanim instanceof Map)) {
    for (const m of d.gruplar.bina ?? []) { sahne.remove(m); m.geometry?.dispose(); }
    const disBinalar = [], icBinalar = [];
    sehir.binalar.forEach((b, idx) => {
      const id = b.id ?? `i${idx}`;
      const [cx, cz] = merkezBul(b.p);
      if (bolgede(cx, cz) || duzen.binalar[id]) {
        sehirKimlik.add(id);
        if (!silinenSet.has(id)) icBinalar.push({ ...b, id });
      } else disBinalar.push(b);
    });
    const disM = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const m of binalarOlustur(disBinalar, zemin, disM)) sahne.add(m);
    binaTek = new Map(); binaTanim = new Map();
    for (const b of icBinalar) {
      const tanim = duzen.binalar[b.id] ? klon(duzen.binalar[b.id]) : semaVarsayilan(SEMA, { id: b.id, taban: [...b.p], kat: b.kat || 2 });
      binaTanim.set(b.id, tanim);
      const { geometri } = binaGeometriFn(tanim);
      const mesh = new THREE.Mesh(geometri, binaMalzeme);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.binaId = b.id;
      sahne.add(mesh); binaTek.set(b.id, mesh);
    }
  } else {
    sehir.binalar.forEach((b, i) => sehirKimlik.add(b.id ?? 'i' + i));
    for (const [id, mesh] of binaTek.entries()) {
      mesh.userData.binaId = id;
      if (!mesh.parent) sahne.add(mesh);
    }
  }

  // Tabelalar: ortak tabela.js üzerinden bina kimliğine göre yönetilir
  const tabelaGruplari = new Map();
  function tabelalariGuncelle(id, tabelalar) {
    const eski = tabelaGruplari.get(id);
    if (eski) { sahne.remove(eski); tabelaGrupSil(eski); tabelaGruplari.delete(id); }
    if (!Array.isArray(tabelalar) || !tabelalar.length) return;
    const g = tabelaGrupKur(tabelalar, maxAniso);
    if (g.children.length) { sahne.add(g); tabelaGruplari.set(id, g); }
  }

  // Başlangıçta d.tabelalar'ı (sahne.js'ten gelenleri) sahneye ekle
  if (Array.isArray(d.tabelalar) && d.tabelalar.length) {
    const gruplu = new Map();
    const disTabelalar = [];
    for (const tab of d.tabelalar) {
      if (tab.id && binaTek.has(tab.id)) {
        if (!gruplu.has(tab.id)) gruplu.set(tab.id, []);
        gruplu.get(tab.id).push(tab);
      } else {
        disTabelalar.push(tab);
      }
    }
    for (const [id, liste] of gruplu.entries()) tabelalariGuncelle(id, liste);
    if (disTabelalar.length) sahne.add(tabelaGrupKur(disTabelalar, maxAniso));
  }

  // Bölge sınır çizgisi
  // ---- Sokak / yol adı düzenleme (veri/duzen/yollar.json) ----
  const yolAnahtar = (r) => r.id ?? `${Math.round(r.p[0])}_${Math.round(r.p[1])}_${Math.round(r.p[r.p.length - 2])}_${Math.round(r.p[r.p.length - 1])}`;
  const yolAdlari = (await getirIstegeBagli('veri/duzen/yollar.json', true))?.adlar ?? {};
  for (const r of sehir.yollar ?? []) {
    const k = yolAnahtar(r);
    if (yolAdlari[k]) r.ad = yolAdlari[k];
  }
  let yolAdModu = false, seciliYol = null, yolVurgu = null;
  function yolVurguTemizle() {
    if (yolVurgu) { sahne.remove(yolVurgu); yolVurgu.geometry.dispose(); yolVurgu.material.dispose(); yolVurgu = null; }
  }
  function yolSecVeGoster(r) {
    seciliYol = r;
    yolVurguTemizle();
    if (!r) return;
    const pts = [];
    for (let i = 0; i < r.p.length; i += 2) pts.push(new THREE.Vector3(r.p[i], zemin.yolY(r.p[i], r.p[i + 1]) + 0.7, r.p[i + 1]));
    yolVurgu = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#f5c542' }));
    sahne.add(yolVurgu);
    const k = yolAnahtar(r);
    $('secimBaslik').textContent = 'Sokak / Cadde Adı';
    $('secimAlt').textContent = r.s ?? 'yol';
    $('panelIcerik').innerHTML =
      `<div class="grup"><div class="grupBaslik">Yol bilgisi</div>` +
      `<div class="alan"><label>Yol türü</label><span style="color:var(--muted)">${r.s ?? 'sokak'} · en ${r.g ?? 6} m</span></div>` +
      `<div class="alan"><label>Yol adı</label><div class="alanGirdi"><input id="yolAdGirdi" type="text" value="${(r.ad ?? '').replace(/"/g, '&quot;')}" placeholder="Örn: Ağrı Caddesi"></div></div>` +
      `<button id="yolAdKaydet" type="button" class="kaydet" style="width:100%;margin-top:6px">Yol adını kaydet (yollar.json)</button></div>`;
    $('yolAdKaydet')?.addEventListener('click', async () => {
      const yeniAd = ($('yolAdGirdi')?.value ?? '').trim();
      if (yeniAd) { yolAdlari[k] = yeniAd; r.ad = yeniAd; }
      else { delete yolAdlari[k]; r.ad = ''; }
      try {
        const res = await fetch('/api/duzen/yollar', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ adlar: yolAdlari }),
        });
        if (!res.ok) throw new Error(res.status);
        bildirim(`Yol adı kaydedildi: ${yeniAd || '(silindi)'}`, 'ok');
      } catch (err) {
        bildirim(`Yol adı kayıt hatası: ${err.message}`, 'hata');
      }
    });
  }
  function enYakinYol(x, z) {
    let en = null, enD = 16;
    for (const r of sehir.yollar ?? []) {
      const p = r.p;
      if (!p || p.length < 4) continue;
      for (let i = 0; i < p.length - 2; i += 2) {
        const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3];
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const dist = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
        if (dist < enD) { enD = dist; en = r; }
      }
    }
    return en;
  }
  function yolAdModuAyarla(acik) {
    yolAdModu = acik;
    $('btnYolAd')?.classList.toggle('etkin', acik);
    if (!acik) { seciliYol = null; yolVurguTemizle(); panelKur(); }
    else bildirim('Ad vermek istediğin yola tıkla (Esc ile çık)');
  }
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
    sahne.add(new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color: '#e5b344', transparent: true, opacity: 0.65 })));
  }

  // OrbitControls
  const rcx = (bx0 + bx1) / 2, rcz = (bz0 + bz1) / 2, rcy = zemin.y(rcx, rcz);
  const bolgeCap = Math.max(80, Math.hypot(bx1 - bx0, bz1 - bz0) * 0.45);
  kamera.position.set(rcx, rcy + bolgeCap * 0.68, rcz + bolgeCap * 0.72);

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
  const sonOnYuz = new Map(); // id -> number[] (en son üretilen ön yüz indeksleri)
  const vurguMat = new THREE.LineBasicMaterial({ color: '#ffbe3b' });
  let panoAyar = null;
  const MAX_GERI = 50;
  const geriYigin = [];
  let kirli = false;

  // ---------- Ön yüz kenar çizgileri (seçili binanın çevresinde tıklanabilir zemin şeritleri) ----------
  const kenarGrup = new THREE.Group();
  sahne.add(kenarGrup);
  let kenarTikHedefler = [];
  let ustundekiKenar = null;

  function aktifOnYuzAl(id) {
    const tanim = binaTanim.get(id);
    if (!tanim) return [];
    if (Array.isArray(tanim.onYuz)) return tanim.onYuz;
    if (!sonOnYuz.has(id)) {
      const sonuc = binaGeometriFn(tanim);
      sonuc?.geometri?.dispose();
      sonOnYuz.set(id, Array.isArray(sonuc?.onYuz) ? sonuc.onYuz : []);
    }
    return sonOnYuz.get(id) ?? [];
  }

  function kenarCizgileriniTemizle() {
    while (kenarGrup.children.length) {
      const ch = kenarGrup.children.pop();
      ch.geometry?.dispose();
      ch.material?.dispose();
    }
    kenarTikHedefler = [];
    ustundekiKenar = null;
    document.body.classList.remove('kenar-ustu');
  }

  function kenarCizgileriniYenile() {
    kenarCizgileriniTemizle();
    if (secili.size !== 1 || cizimModu || alanSecModu) return;
    const id = [...secili][0];
    const tanim = binaTanim.get(id);
    const taban = tabanAl(tanim);
    if (!taban || taban.length < 6) return;

    const onSet = new Set(aktifOnYuzAl(id));
    const n = taban.length / 2;
    const sgn = alanHesapla(taban) > 0 ? -1 : 1; // taban saat tersiyse dış normali çevir

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ax = taban[i * 2], az = taban[i * 2 + 1], bx = taban[j * 2], bz = taban[j * 2 + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.25) continue;
      const ex = (bx - ax) / L, ez = (bz - az) / L;
      const nx = -ez * sgn, nz = ex * sgn;
      const onMu = onSet.has(i);

      // Zemin yüksekliğini takip eden ince renkli şerit (hem belirgin hem kolay tıklanır)
      const icPay = 0.22, disPay = 0.88;
      const yA = zemin.y(ax + nx * 0.5, az + nz * 0.5) + 0.32;
      const yB = zemin.y(bx + nx * 0.5, bz + nz * 0.5) + 0.32;
      const pos = new Float32Array([
        ax + nx * icPay, yA, az + nz * icPay,
        bx + nx * icPay, yB, bz + nz * icPay,
        bx + nx * disPay, yB, bz + nz * disPay,
        ax + nx * disPay, yA, az + nz * disPay,
      ]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      geo.computeBoundingSphere();

      const temelRenk = onMu ? '#2ee68a' : '#aeb8c6';
      const temelOp = onMu ? 0.86 : 0.42;
      const mat = new THREE.MeshBasicMaterial({
        color: temelRenk, transparent: true, opacity: temelOp, side: THREE.DoubleSide,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      });
      const serit = new THREE.Mesh(geo, mat);
      serit.renderOrder = 4;
      serit.userData.kenar = { binaId: id, kenarNo: i, onMu, temelRenk, temelOp };
      kenarGrup.add(serit);
      kenarTikHedefler.push(serit);

      // Kenarın üstünde ince parlak çizgi
      const lGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(ax + nx * 0.55, yA + 0.06, az + nz * 0.55),
        new THREE.Vector3(bx + nx * 0.55, yB + 0.06, bz + nz * 0.55),
      ]);
      const cizgi = new THREE.Line(lGeo, new THREE.LineBasicMaterial({ color: onMu ? '#86ffbe' : '#eef2f7' }));
      cizgi.renderOrder = 5;
      kenarGrup.add(cizgi);
    }
  }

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
    const hat = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 22), vurguMat);
    hat.position.copy(mesh.position);
    hat.rotation.copy(mesh.rotation);
    hat.scale.copy(mesh.scale);
    hat.renderOrder = 3;
    sahne.add(hat);
    vurgular.set(id, hat);
  }

  function tumVurgulariYenile() {
    for (const id of [...vurgular.keys()]) if (!secili.has(id)) vurguGuncelle(id);
    for (const id of secili) vurguGuncelle(id);
    kenarCizgileriniYenile();
  }

  function binaMeshYenile(id) {
    const tanim = binaTanim.get(id);
    if (!tanim) return;
    const { geometri, tabelalar, onYuz } = binaGeometriFn(tanim);
    if (Array.isArray(onYuz)) sonOnYuz.set(id, onYuz);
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
    tabelalariGuncelle(id, tabelalar);
    if (secili.has(id)) {
      vurguGuncelle(id);
      if (secili.size === 1) kenarCizgileriniYenile();
    }
  }

  function binaSahnedenKaldir(id) {
    const mesh = binaTek.get(id);
    if (mesh) { sahne.remove(mesh); mesh.geometry?.dispose(); binaTek.delete(id); }
    tabelalariGuncelle(id, null);
    sonOnYuz.delete(id);
    secili.delete(id);
    vurguGuncelle(id);
  }

  // ---------- Geri al (50 adım) ----------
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

  // ---------- Sağ özellik paneli (SEMA'dan otomatik + Ölçü/Konum/Ön yüz) ----------
  let bekleyenGeri = null;
  function geriHazirla(ad) { if (!bekleyenGeri && secili.size) bekleyenGeri = anlikGeriKaydi([...secili], ad); }
  function geriOnayla() { if (bekleyenGeri) { geriEkle(bekleyenGeri); bekleyenGeri = null; } }
  function geriVazgec() { bekleyenGeri = null; }

  const alanSatirlari = [];
  let onYuzDurumEl = null, onYuzOtoBtn = null;

  function onYuzPanelGuncelle() {
    if (!onYuzDurumEl || !onYuzOtoBtn) return;
    const tanimlar = [...secili].map((id) => binaTanim.get(id)).filter(Boolean);
    const elleSay = tanimlar.filter((t) => Array.isArray(t.onYuz)).length;
    if (elleSay === 0) {
      onYuzDurumEl.textContent = 'otomatik';
      onYuzDurumEl.className = 'onYuzDurum';
    } else if (elleSay === tanimlar.length) {
      const kSay = tanimlar.length === 1 ? ` (${tanimlar[0].onYuz.length} kenar)` : '';
      onYuzDurumEl.textContent = `elle${kSay}`;
      onYuzDurumEl.className = 'onYuzDurum elle';
    } else {
      onYuzDurumEl.textContent = 'karışık';
      onYuzDurumEl.className = 'onYuzDurum elle';
    }
    onYuzOtoBtn.disabled = elleSay === 0;
  }

  function kosullariGuncelle() {
    const tanimlar = [...secili].map((id) => binaTanim.get(id)).filter(Boolean);
    for (const item of alanSatirlari) {
      if (!item.s.kosul) continue;
      const gorunur = tanimlar.some((t) => { try { return !!item.s.kosul(t); } catch { return true; } });
      item.satir.classList.toggle('gizli', !gorunur);
    }
    onYuzPanelGuncelle();
  }

  function ortakDeger(tanimlar, alici) {
    if (!tanimlar.length) return { deger: undefined, karma: false };
    const ilk = alici(tanimlar[0]);
    for (let i = 1; i < tanimlar.length; i++) {
      if (alici(tanimlar[i]) !== ilk) return { deger: undefined, karma: true };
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
    onYuzDurumEl = null; onYuzOtoBtn = null;
    geriVazgec();

    const idler = [...secili];
    if (!idler.length) {
      $('secimBaslik').textContent = 'Seçim yok';
      $('secimAlt').textContent = '';
      icerik.innerHTML = '<div class="bos">Bir binaya tıkla; özelliklerini canlı düzenle.<br><br><kbd>Shift</kbd>+tık çoklu seçim · <kbd>Alt</kbd>+sürükle alan seç · <kbd>Del</kbd> sil · <kbd>Ctrl+Z</kbd> geri al · <kbd>Ctrl+S</kbd> kaydet · <kbd>Esc</kbd> bırak.</div>';
      return;
    }

    const tanimlar = idler.map((id) => binaTanim.get(id)).filter(Boolean);
    const olculer = tanimlar.map((t) => tabanOlcu(tabanAl(t)));
    $('secimBaslik').textContent = idler.length === 1 ? 'Seçili bina' : `${idler.length} bina seçili`;
    $('secimAlt').textContent = idler.length === 1 ? idler[0] : 'yalnız ortak değerler dolu';

    // SEMA alanlarını gruplara ayır (Ölçü grubu yoksa ekle)
    const gruplar = new Map();
    for (const s of SEMA) {
      const ad = s.grup || 'Özellikler';
      if (!gruplar.has(ad)) gruplar.set(ad, []);
      gruplar.get(ad).push(s);
    }
    if (!gruplar.has('Ölçü')) {
      gruplar.set('Ölçü', [
        { grup: 'Ölçü', alan: 'boy', ad: 'Boy (m)', tip: 'olcu', min: 2, max: 150, adim: 0.1 },
        { grup: 'Ölçü', alan: 'en', ad: 'En (m)', tip: 'olcu', min: 2, max: 150, adim: 0.1 },
        { grup: 'Ölçü', alan: 'aci', ad: 'Açı (°)', tip: 'olcu', min: -180, max: 180, adim: 0.5 },
      ]);
    }

    for (const [grupAd, alanlar] of gruplar.entries()) {
      const gDiv = document.createElement('div');
      gDiv.className = 'grup';
      const bas = document.createElement('div');
      bas.className = 'grupBaslik';
      bas.textContent = grupAd;
      gDiv.appendChild(bas);

      for (const s of alanlar) {
        const olcuMu = s.tip === 'olcu';
        const { deger, karma } = olcuMu
          ? ortakDeger(olculer, (o) => yuvarla(o[s.alan], 1))
          : ortakDeger(tanimlar, (t) => t[s.alan]);

        const satir = document.createElement('div');
        satir.className = 'alan' + (karma ? ' karma' : '');
        const lbl = document.createElement('label');
        lbl.textContent = s.ad ?? s.alan;
        lbl.title = s.ad ?? s.alan;
        const g = document.createElement('div');
        g.className = 'alanGirdi';

        if (s.tip === 'sayi' || olcuMu) {
          const min = s.min ?? 0, max = s.max ?? 100, adim = s.adim ?? 1;
          const gecerli = !karma && Number.isFinite(Number(deger));
          const rng = document.createElement('input');
          rng.type = 'range'; rng.min = min; rng.max = max; rng.step = adim;
          rng.value = gecerli ? Number(deger) : (min + max) / 2;
          const num = document.createElement('input');
          num.type = 'number'; num.min = min; num.max = max; num.step = adim;
          num.value = gecerli ? Number(deger) : '';
          if (karma) num.placeholder = '—';

          const uygula = (yeni) => {
            if (yeni === '') return;
            const sayi = Number(yeni);
            if (!Number.isFinite(sayi)) return;
            rng.value = sayi; num.value = sayi;
            satir.classList.remove('karma');
            if (olcuMu) {
              degisiklikUygula(`Ölçü (${s.ad ?? s.alan})`, (tanim) => {
                const p = tabanAl(tanim);
                const eski = tabanOlcu(p);
                const yeniTaban = tabanAyarla(p, { ...eski, [s.alan]: sayi });
                tanim.taban = yeniTaban;
                if (tanim.p) tanim.p = yeniTaban;
              }, false);
            } else {
              degisiklikUygula(s.ad ?? s.alan, (t) => { t[s.alan] = sayi; }, false);
            }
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
          const hex = !karma && deger ? hexRenk(deger, '#d8ccb8') : '#888888';
          const inp = document.createElement('input');
          inp.type = 'color'; inp.value = hex;
          const kod = document.createElement('input');
          kod.type = 'text'; kod.className = 'renkKod';
          kod.value = karma ? '' : (deger ? hex : '');
          if (karma) kod.placeholder = '—';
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
          if (karma) {
            const bosOpt = document.createElement('option');
            bosOpt.value = ''; bosOpt.textContent = '— (karışık)'; bosOpt.selected = true; bosOpt.disabled = true;
            sel.appendChild(bosOpt);
          }
          for (const sec of s.secenek ?? []) {
            const [val, ad] = Array.isArray(sec) ? sec : [sec, sec];
            const opt = document.createElement('option');
            opt.value = String(val); opt.textContent = ad;
            if (!karma && String(deger) === String(val)) opt.selected = true;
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
          chk.checked = !karma && !!deger;
          chk.indeterminate = karma;
          chk.addEventListener('change', () => {
            chk.indeterminate = false;
            satir.classList.remove('karma');
            degisiklikUygula(s.ad ?? s.alan, (t) => { t[s.alan] = chk.checked; }, true);
          });
          g.appendChild(chk);
        } else {
          const txt = document.createElement('input');
          txt.type = 'text';
          txt.value = karma ? '' : (deger ?? '');
          if (karma) txt.placeholder = '— (karışık)';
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

      // Ölçü grubuna Konum (X/Z) ve Ön yüz satırlarını ekle
      if (grupAd === 'Ölçü') {
        const tekli = olculer.length === 1;
        let sonX = tekli ? yuvarla(olculer[0].cx, 1) : 0;
        let sonZ = tekli ? yuvarla(olculer[0].cz, 1) : 0;
        const kSatir = document.createElement('div');
        kSatir.className = 'alan' + (tekli ? '' : ' karma');
        const kLbl = document.createElement('label');
        kLbl.textContent = tekli ? 'Konum (m)' : 'Kaydır (m)';
        const kg = document.createElement('div'); kg.className = 'alanGirdi ikili';
        const lx = document.createElement('label'); lx.textContent = tekli ? 'X' : 'ΔX';
        const ix = document.createElement('input'); ix.type = 'number'; ix.step = '0.5';
        ix.value = tekli ? sonX : ''; if (!tekli) ix.placeholder = '0';
        lx.appendChild(ix);
        const lz = document.createElement('label'); lz.textContent = tekli ? 'Z' : 'ΔZ';
        const iz = document.createElement('input'); iz.type = 'number'; iz.step = '0.5';
        iz.value = tekli ? sonZ : ''; if (!tekli) iz.placeholder = '0';
        lz.appendChild(iz);

        const tasi = () => {
          const nx = ix.value === '' ? sonX : Number(ix.value);
          const nz = iz.value === '' ? sonZ : Number(iz.value);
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
        kg.append(lx, lz);
        kSatir.append(kLbl, kg);
        gDiv.appendChild(kSatir);

        // Ön yüz satırı: "Ön yüz: otomatik / elle" + "Otomatiğe dön" düğmesi
        const oSatir = document.createElement('div');
        oSatir.className = 'alan';
        const oLbl = document.createElement('label'); oLbl.textContent = 'Ön yüz';
        const og = document.createElement('div'); og.className = 'alanGirdi onYuzKutu';
        onYuzDurumEl = document.createElement('span'); onYuzDurumEl.className = 'onYuzDurum';
        onYuzOtoBtn = document.createElement('button');
        onYuzOtoBtn.type = 'button'; onYuzOtoBtn.className = 'kucukBtn'; onYuzOtoBtn.textContent = 'Otomatiğe dön';
        onYuzOtoBtn.addEventListener('click', () => {
          degisiklikUygula('Ön yüz otomatik', (tanim) => { delete tanim.onYuz; }, true);
          bildirim('Ön yüz otomatiğe döndü');
        });
        og.append(onYuzDurumEl, onYuzOtoBtn);
        oSatir.append(oLbl, og);
        gDiv.appendChild(oSatir);

        if (tekli) {
          const not = document.createElement('div');
          not.className = 'alanNot';
          not.textContent = 'Zemindeki kenar çizgisine tıklayarak ön yüz aç/kapa (yeşil = ön yüz).';
          gDiv.appendChild(not);
        }
      }

      icerik.appendChild(gDiv);
    }

    kosullariGuncelle();
  }

  // ---------- Yeni bina çizimi ----------
  let cizimModu = false;
  let alanSecModu = false;
  const cizimNoktalar = [];
  const cizimGrup = new THREE.Group();
  sahne.add(cizimGrup);

  function cizimOnizlemeYenile(farePt = null) {
    while (cizimGrup.children.length) {
      const ch = cizimGrup.children.pop();
      ch.geometry?.dispose(); ch.material?.dispose();
    }
    const pts = cizimNoktalar.map(([x, z]) => new THREE.Vector3(x, zemin.y(x, z) + 0.55, z));
    if (farePt) pts.push(new THREE.Vector3(farePt.x, farePt.y + 0.55, farePt.z));
    if (pts.length >= 2) {
      const kapali = pts.length >= 3 ? [...pts, pts[0]] : pts;
      cizimGrup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(kapali), new THREE.LineBasicMaterial({ color: '#ffbe3b' })));
    }
    const kGeo = new THREE.SphereGeometry(0.45, 10, 8);
    const kMat = new THREE.MeshBasicMaterial({ color: '#ffbe3b' });
    for (const [x, z] of cizimNoktalar) {
      const m = new THREE.Mesh(kGeo, kMat);
      m.position.set(x, zemin.y(x, z) + 0.6, z);
      cizimGrup.add(m);
    }
  }

  function cizimModuAyarla(acik) {
    if (acik && alanSecModu) alanSecModuAyarla(false);
    cizimModu = acik;
    document.body.classList.toggle('cizim', acik);
    $('btnYeni').classList.toggle('etkin', acik);
    if (!acik) { cizimNoktalar.length = 0; cizimOnizlemeYenile(null); }
    else bildirim('Zemine tıklayarak köşe koy (en az 3)');
    kenarCizgileriniYenile();
  }

  function alanSecModuAyarla(acik) {
    if (acik && cizimModu) cizimModuAyarla(false);
    alanSecModu = acik;
    document.body.classList.toggle('alansec', acik);
    $('btnAlanSec').classList.toggle('etkin', acik);
    if (acik) bildirim('Dikdörtgen sürükleyerek binaları seç');
    kenarCizgileriniYenile();
  }

  function cizimiBitir() {
    if (!cizimModu) return;
    if (cizimNoktalar.length < 3) { bildirim('En az 3 köşe gerekli', 'hata'); return; }
    const taban = cizimNoktalar.flatMap(([x, z]) => [yuvarla(x, 1), yuvarla(z, 1)]);
    if (Math.abs(alanHesapla(taban)) < 4) { bildirim('Bina alanı çok küçük (< 4 m²)', 'hata'); cizimModuAyarla(false); return; }
    let id = 'y' + Date.now();
    while (binaTek.has(id) || duzen.binalar[id]) id += '1';
    const tanim = binaMod?.varsayilanTanim
      ? binaMod.varsayilanTanim({ id, p: taban, kat: 2 }, d.bina?.baglam ?? { PALET })
      : semaVarsayilan(SEMA, { id, taban });
    geriEkle(anlikGeriKaydi([id], 'Yeni bina'));
    binaTanim.set(id, tanim);
    duzen.binalar[id] = klon(tanim);
    binaMeshYenile(id);
    secili.clear();
    secili.add(id);
    cizimModuAyarla(false);
    tumVurgulariYenile();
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
    kenarCizgileriniYenile();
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
    delete k.id; delete k.taban; delete k.p; delete k.onYuz;
    panoAyar = k;
    sayacGuncelle();
    bildirim('Ayarlar kopyalandı', 'ok');
  }

  function ayarlariYapistir() {
    if (!panoAyar || !secili.size) return;
    degisiklikUygula('Ayar yapıştır', (tanim) => {
      const koru = { id: tanim.id, taban: tanim.taban, p: tanim.p, onYuz: tanim.onYuz };
      Object.assign(tanim, klon(panoAyar));
      tanim.id = koru.id;
      if (koru.taban) tanim.taban = koru.taban;
      if (koru.p) tanim.p = koru.p;
      if (koru.onYuz !== undefined) tanim.onYuz = koru.onYuz;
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

  // ---------- Fare, raycast, kenar seçimi ve dikdörtgen toplu seçim ----------
  const raycaster = new THREE.Raycaster();
  const fare = new THREE.Vector2();
  const projV = new THREE.Vector3();
  const zeminHedefleri = d.gruplar.arazi ?? [];
  let baslangicXY = null;
  let kutuSurukle = null; // { x0, y0, shift }

  function fareAyarla(e) {
    const r = renderer.domElement.getBoundingClientRect();
    fare.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    fare.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(fare, kamera);
  }

  function kutuSecimiBitir(x0, y0, x1, y1, ekle) {
    const sol = Math.min(x0, x1), sag = Math.max(x0, x1);
    const ust = Math.min(y0, y1), alt = Math.max(y0, y1);
    const r = renderer.domElement.getBoundingClientRect();
    if (!ekle) secili.clear();
    let bulunan = 0;
    for (const [id, mesh] of binaTek.entries()) {
      const tanim = binaTanim.get(id);
      const p = tabanAl(tanim);
      let cx, cy, cz;
      if (mesh.geometry?.boundingSphere) {
        const c = mesh.geometry.boundingSphere.center;
        cx = c.x; cy = c.y; cz = c.z;
      } else if (p.length >= 2) {
        [cx, cz] = merkezBul(p);
        cy = zemin.y(cx, cz) + 3;
      } else continue;
      projV.set(cx, cy, cz).project(kamera);
      if (projV.z < -1 || projV.z > 1) continue;
      const sx = r.left + ((projV.x + 1) / 2) * r.width;
      const sy = r.top + ((1 - projV.y) / 2) * r.height;
      if (sx >= sol && sx <= sag && sy >= ust && sy <= alt) {
        secili.add(id);
        bulunan++;
      }
    }
    if (alanSecModu) alanSecModuAyarla(false);
    tumVurgulariYenile();
    panelKur();
    sayacGuncelle();
    bildirim(bulunan ? `${secili.size} bina seçildi` : 'Alanda bina bulunamadı');
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!cizimModu && (alanSecModu || e.altKey)) {
      kutuSurukle = { x0: e.clientX, y0: e.clientY, shift: e.shiftKey };
      controls.enabled = false;
      secimKutuEl.style.left = `${e.clientX}px`;
      secimKutuEl.style.top = `${e.clientY}px`;
      secimKutuEl.style.width = '0px';
      secimKutuEl.style.height = '0px';
      secimKutuEl.style.display = 'block';
      e.preventDefault();
      return;
    }
    baslangicXY = [e.clientX, e.clientY];
  });

  addEventListener('pointermove', (e) => {
    if (kutuSurukle) {
      const sol = Math.min(kutuSurukle.x0, e.clientX), ust = Math.min(kutuSurukle.y0, e.clientY);
      secimKutuEl.style.left = `${sol}px`;
      secimKutuEl.style.top = `${ust}px`;
      secimKutuEl.style.width = `${Math.abs(e.clientX - kutuSurukle.x0)}px`;
      secimKutuEl.style.height = `${Math.abs(e.clientY - kutuSurukle.y0)}px`;
      return;
    }
    if (e.target !== renderer.domElement) return;
    if (cizimModu) {
      fareAyarla(e);
      const v = raycaster.intersectObjects(zeminHedefleri, false)[0];
      if (v) cizimOnizlemeYenile(v.point);
      return;
    }
    if (kenarTikHedefler.length) {
      fareAyarla(e);
      const v = raycaster.intersectObjects(kenarTikHedefler, false)[0]?.object ?? null;
      if (v !== ustundekiKenar) {
        if (ustundekiKenar) {
          const d0 = ustundekiKenar.userData.kenar;
          ustundekiKenar.material.color.set(d0.temelRenk);
          ustundekiKenar.material.opacity = d0.temelOp;
        }
        ustundekiKenar = v;
        if (ustundekiKenar) {
          ustundekiKenar.material.color.set('#ffe066');
          ustundekiKenar.material.opacity = 0.95;
        }
        document.body.classList.toggle('kenar-ustu', !!ustundekiKenar);
      }
    }
  });

  addEventListener('pointerup', (e) => {
    if (kutuSurukle) {
      const k = kutuSurukle;
      kutuSurukle = null;
      secimKutuEl.style.display = 'none';
      controls.enabled = true;
      if (Math.hypot(e.clientX - k.x0, e.clientY - k.y0) >= 6) {
        kutuSecimiBitir(k.x0, k.y0, e.clientX, e.clientY, k.shift || e.shiftKey);
      }
      return;
    }
    if (e.button !== 0 || !baslangicXY || e.target !== renderer.domElement) { baslangicXY = null; return; }
    const mesafe = Math.hypot(e.clientX - baslangicXY[0], e.clientY - baslangicXY[1]);
    baslangicXY = null;
    if (mesafe > 5) return;

    fareAyarla(e);
    if (cizimModu) {
      const v = raycaster.intersectObjects(zeminHedefleri, false)[0];
      if (!v) return;
      const x = v.point.x, z = v.point.z;
      const son = cizimNoktalar[cizimNoktalar.length - 1];
      if (son && Math.hypot(x - son[0], z - son[1]) < 0.6) return;
      if (cizimNoktalar.length >= 3 && Math.hypot(x - cizimNoktalar[0][0], z - cizimNoktalar[0][1]) < 2.0) {
        cizimiBitir(); return;
      }
      cizimNoktalar.push([x, z]);
      cizimOnizlemeYenile(v.point);
      bildirim(`${cizimNoktalar.length} köşe · çift tık / Enter bitir`);
      return;
    }

    if (yolAdModu) {
      const v = raycaster.intersectObjects(zeminHedefleri, false)[0];
      if (!v) return;
      const r = enYakinYol(v.point.x, v.point.z);
      if (r) yolSecVeGoster(r);
      else bildirim('Bu noktada yol bulunamadı (16 m içinde)');
      return;
    }

    // 1) Seçili binanın ön yüz kenarına tıklandıysa aç/kapa
    if (kenarTikHedefler.length) {
      const kv = raycaster.intersectObjects(kenarTikHedefler, false)[0];
      if (kv?.object?.userData?.kenar) {
        const { binaId, kenarNo } = kv.object.userData.kenar;
        const tanim = binaTanim.get(binaId);
        if (tanim) {
          const baslangic = Array.isArray(tanim.onYuz) ? tanim.onYuz : aktifOnYuzAl(binaId);
          const kume = new Set(baslangic);
          const acildi = !kume.has(kenarNo);
          if (acildi) kume.add(kenarNo); else kume.delete(kenarNo);
          geriEkle(anlikGeriKaydi([binaId], 'Ön yüz'));
          tanim.onYuz = [...kume].sort((a, b) => a - b);
          duzen.binalar[binaId] = klon(tanim);
          silinenSet.delete(binaId);
          duzen.silinen = [...silinenSet];
          binaMeshYenile(binaId);
          onYuzPanelGuncelle();
          sayacGuncelle();
          bildirim(`Kenar #${kenarNo + 1} ön yüz ${acildi ? 'açıldı' : 'kapatıldı'}`);
        }
        return;
      }
    }

    // 2) Bina seçimi (raycast binaTek)
    const vuruslar = raycaster.intersectObjects([...binaTek.values()], false);
    if (vuruslar.length) {
      const id = vuruslar[0].object.userData.binaId;
      if (id) {
        if (e.shiftKey) {
          if (secili.has(id)) secili.delete(id); else secili.add(id);
        } else {
          secili.clear(); secili.add(id);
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
  $('btnAlanSec').addEventListener('click', () => alanSecModuAyarla(!alanSecModu));
  $('btnYolAd')?.addEventListener('click', () => yolAdModuAyarla(!yolAdModu));
  $('btnSil').addEventListener('click', secilileriSil);
  $('btnKopyala').addEventListener('click', ayarlariKopyala);
  $('btnYapistir').addEventListener('click', ayarlariYapistir);
  $('btnGeri').addEventListener('click', geriAl);
  $('btnKaydet').addEventListener('click', kaydet);
  bolgeSec.addEventListener('change', () => {
    if (kirli && !confirm('Kaydedilmemiş değişiklikler var. Yine de bölge değiştirilsin mi?')) {
      bolgeSec.value = bolgeKod; return;
    }
    location.search = '?bolge=' + encodeURIComponent(bolgeSec.value);
  });

  addEventListener('keydown', (e) => {
    const girisIcinde = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); kaydet(); return; }
    if (e.code === 'Escape') {
      if (girisIcinde) document.activeElement.blur();
      if (cizimModu) { cizimModuAyarla(false); bildirim('Çizim iptal edildi'); return; }
      if (alanSecModu) { alanSecModuAyarla(false); bildirim('Alan seçimi iptal edildi'); return; }
      if (yolAdModu) { yolAdModuAyarla(false); bildirim('Yol adı modu kapatıldı'); return; }
      if (secili.size) { secili.clear(); tumVurgulariYenile(); panelKur(); sayacGuncelle(); }
      return;
    }
    if (girisIcinde) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); geriAl(); }
    else if (e.code === 'Delete') { e.preventDefault(); secilileriSil(); }
    else if (e.code === 'Enter' && cizimModu) { e.preventDefault(); cizimiBitir(); }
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
