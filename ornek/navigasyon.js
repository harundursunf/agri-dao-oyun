// Yol tarifi (navigasyon): hedefe ortak yol ağıyla (ctx.yolAgi) rota; ekranın üstünde yön kartı ("Karabulak · 12,4 km · ↱ 300 m sonra
// sağa"), mini haritada ve büyük haritada parlak rota çizgisi, 3B dünyada yolun üstünde kayan ok şeridi (tek çizim). Rotadan 30 m'den
// fazla sapınca yeniden hesaplanır; hedefe varınca biter. Arayüz: ctx.nav = { hedefAyarla({x,z,ad}), iptal(), guncelle(dt), aktif(),
// durum(), miniCiz(m, Y, S, zoom), haritaCiz(g, cevir, metrePx) }.
import * as THREE from './lib/three.module.js';

const KM = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`);
const RENK = '#32c5ff';

function okDokusu() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(50,197,255,0.30)'; g.fillRect(6, 0, 52, 64); // şerit zemini
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(14, 44); g.lineTo(32, 24); g.lineTo(50, 44); g.stroke(); // ileri ok (v yönünde)
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function navigasyonKur(ctx, { bildir = () => {} } = {}) {
  const { sahne, zemin } = ctx;
  let hedef = null, rota = null, kum = null, ilerS = 0, ilerI = 0, sapmaSure = 0, sonHesap = -1e9, zaman = 0, adimSure = 0, varisMesaj = false;
  // --- yön kartı ---
  const kart = document.createElement('div');
  kart.id = 'navKart';
  Object.assign(kart.style, { position: 'fixed', left: '50%', top: '58px', transform: 'translateX(-50%)', display: 'none', zIndex: 8, background: 'rgba(18,32,44,0.9)', color: '#eaf8ff', border: '1px solid rgba(50,197,255,0.65)', borderRadius: '8px', padding: '6px 10px 6px 12px', font: '600 13px var(--yazi)', alignItems: 'center', gap: '10px', boxShadow: '0 4px 16px rgba(0,0,0,0.35)', pointerEvents: 'auto', maxWidth: 'calc(100vw - 24px)' });
  kart.innerHTML = '<span id="navOk" style="font-size:26px;line-height:1;min-width:26px;text-align:center">↑</span><span style="display:flex;flex-direction:column"><b id="navAd" style="color:#9fe3ff"></b><span id="navYon"></span></span><button id="navIptal" type="button" title="Yol tarifini bitir" style="margin-left:6px;background:transparent;color:#9fe3ff;border:1px solid rgba(159,227,255,0.5);border-radius:5px;padding:2px 8px;font:600 13px var(--yazi);cursor:pointer">✕</button>';
  document.body.appendChild(kart);
  const stil = document.createElement('style');
  stil.textContent = 'html.foto-mod #navKart{display:none!important} html.dok-acik #navKart{top:calc(52px + env(safe-area-inset-top,0px));font-size:12px}';
  document.head.appendChild(stil);
  const $ = (id) => kart.querySelector('#' + id);
  $('navIptal').addEventListener('click', () => iptal(true));

  // --- 3B ok şeridi: önümüzdeki ~260 m, yolun üstünde, kayan oklar (tek çizim) ---
  const N = 90, ADIM = 3, YARI = 1.15;
  const P = new Float32Array(N * 2 * 3), U = new Float32Array(N * 2 * 2), I = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; I.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(U, 2).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(I); geo.setDrawRange(0, 0);
  const doku = okDokusu();
  const serit = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: doku, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10 }));
  Object.assign(serit, { name: 'nav_serit', frustumCulled: false, renderOrder: 5, visible: false });
  sahne.add(serit);

  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const konum = () => ctx.kip.konum();

  function rotaKur(r) {
    rota = r; ilerS = 0; ilerI = 0; sapmaSure = 0;
    const n = r.noktalar; kum = new Float64Array(n.length);
    for (let i = 1; i < n.length; i++) kum[i] = kum[i - 1] + Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]);
  }
  function hesapla() {
    if (!hedef) return false;
    const k = konum(); sonHesap = zaman;
    const r = hedef.rota?.(k.x, k.z) ?? ctx.yolAgi?.rota(k.x, k.z, hedef.x, hedef.z);
    if (r) { rotaKur(r); return true; }
    rotaKur({ noktalar: [[k.x, k.z], [hedef.x, hedef.z]], uzunluk: Math.hypot(hedef.x - k.x, hedef.z - k.z) }); // yol yoksa kuş uçuşu
    return false;
  }
  // rota üstünde s uzaklığındaki nokta ve o noktadaki yön
  function noktaS(s) {
    const n = rota.noktalar; s = Math.max(0, Math.min(kum[kum.length - 1], s));
    let i = Math.max(0, Math.min(n.length - 2, ilerI));
    while (i < n.length - 2 && kum[i + 1] < s) i++;
    while (i > 0 && kum[i] > s) i--;
    const L = kum[i + 1] - kum[i] || 1, t = (s - kum[i]) / L;
    return [n[i][0] + (n[i + 1][0] - n[i][0]) * t, n[i][1] + (n[i + 1][1] - n[i][1]) * t, (n[i + 1][0] - n[i][0]) / L, (n[i + 1][1] - n[i][1]) / L];
  }
  // oyuncunun rota üstündeki yeri (son bilinen yerin çevresinde arar)
  function ilerlemeBul(x, z) {
    const n = rota.noktalar;
    let enD = Infinity, enS = ilerS, enI = ilerI;
    const i0 = Math.max(0, ilerI - 3), i1 = Math.min(n.length - 2, ilerI + 60);
    for (let i = i0; i <= i1; i++) {
      const ax = n[i][0], az = n[i][1], ex = n[i + 1][0] - ax, ez = n[i + 1][1] - az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2));
      const d = Math.hypot(ax + ex * t - x, az + ez * t - z);
      if (d < enD) { enD = d; enI = i; enS = kum[i] + Math.sqrt(L2) * t; }
    }
    ilerI = enI; ilerS = Math.max(ilerS - 5, enS);
    return enD;
  }
  // sıradaki dönüş: 12 m öncesi ile 12 m sonrası arasındaki yön farkı 0,55 rad'ı geçen ilk yer (1,6 km içinde)
  function siradakiDonus() {
    const son = kum[kum.length - 1];
    for (let s = ilerS + 8; s < Math.min(son - 6, ilerS + 1600); s += 6) {
      const a = noktaS(s - 12), b = noktaS(s), c = noktaS(s + 12);
      const d1x = b[0] - a[0], d1z = b[1] - a[1], d2x = c[0] - b[0], d2z = c[1] - b[1];
      const aci = Math.atan2(d1x * d2z - d1z * d2x, d1x * d2x + d1z * d2z); // + : sağa (x doğu, z güney; yukarıdan bakış)
      if (Math.abs(aci) > 0.55) {
        let en = aci; // dönüşün en keskin yeri (20 m içinde)
        for (let q = s + 3; q < s + 20; q += 3) { const a2 = noktaS(q - 12), b2 = noktaS(q), c2 = noktaS(q + 12); const e1x = b2[0] - a2[0], e1z = b2[1] - a2[1], e2x = c2[0] - b2[0], e2z = c2[1] - b2[1]; const v = Math.atan2(e1x * e2z - e1z * e2x, e1x * e2x + e1z * e2z); if (Math.abs(v) > Math.abs(en)) en = v; }
        return { mesafe: s - ilerS, aci: en };
      }
    }
    return null;
  }
  const yonYazi = (d) => {
    if (!d) return { ok: '↑', yazi: 'Düz devam' };
    const a = Math.abs(d.aci), sag = d.aci > 0;
    const ok = a > 2.3 ? '↶' : a > 1.05 ? (sag ? '↱' : '↰') : (sag ? '↗' : '↖');
    const ne = a > 2.3 ? 'geri dön' : a > 1.05 ? (sag ? 'sağa dön' : 'sola dön') : (sag ? 'hafif sağa' : 'hafif sola');
    return { ok, ne, mesafe: d.mesafe, yazi: d.mesafe < 30 ? `Şimdi ${ne}` : `${KM(d.mesafe)} sonra ${ne}` };
  };

  function seritKur() {
    const son = kum[kum.length - 1];
    let m = 0;
    for (let i = 0; i < N; i++) {
      const s = ilerS + 4 + i * ADIM; if (s > son) break;
      const [x, z, tx, tz] = noktaS(s), nx = -tz, nz = tx;
      const xl = x + nx * YARI, zl = z + nz * YARI, xr = x - nx * YARI, zr = z - nz * YARI;
      P.set([xl, yuzey(xl, zl) + 0.14, zl, xr, yuzey(xr, zr) + 0.14, zr], i * 6);
      U.set([0, s / 4, 1, s / 4], i * 4);
      m = i + 1;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
    geo.setDrawRange(0, Math.max(0, (m - 1) * 6));
    serit.visible = m > 1;
  }

  function hedefAyarla(h) {
    hedef = { x: h.x, z: h.z, ad: h.ad ?? 'İşaretli yer', rota: h.rota ?? null }; varisMesaj = false; // rota: hedefin kendi güzergâhı (Tendürek patikaları)
    const k = konum();
    if (ctx.yolAgi && !ctx.yolAgi.ilceVar && Math.hypot(h.x - k.x, h.z - k.z) > 500) ctx.yolAgi.ilceYukle().then(() => { if (hedef) hesapla(); });
    hesapla();
    kart.style.display = 'flex'; adimSure = 0;
    return rota;
  }
  function iptal(kullanici = false) {
    hedef = null; rota = null; kum = null; kart.style.display = 'none'; serit.visible = false;
    if (kullanici) bildir('Yol tarifi bitti');
  }
  return {
    hedefAyarla, iptal,
    aktif: () => !!hedef,
    durum: () => (hedef ? { hedef: { ...hedef }, kalan: rota ? Math.max(0, kum[kum.length - 1] - ilerS) : null, nokta: rota?.noktalar.length ?? 0, ilerS, donus: rota ? yonYazi(siradakiDonus()) : null } : null), // donus: araç içi ekran (arac-ekran.js)
    rotaNoktalari: () => (rota ? rota.noktalar : null),
    guncelle(dt) {
      zaman += dt;
      if (!hedef || !rota) return;
      doku.offset.y -= dt * 1.2; // oklar ileri kayar
      adimSure -= dt; if (adimSure > 0) return;
      adimSure = 0.2;
      const k = konum();
      const sapma = ilerlemeBul(k.x, k.z);
      // varış
      if (Math.hypot(hedef.x - k.x, hedef.z - k.z) < 22 || kum[kum.length - 1] - ilerS < 12) {
        if (!varisMesaj) { bildir(`${hedef.ad}: vardın`); varisMesaj = true; }
        iptal(); return;
      }
      // rotadan sapma: 30 m'den uzak 1 sn kalırsa yeniden hesapla (en çok 2 sn'de bir)
      sapmaSure = sapma > 30 ? sapmaSure + 0.2 : 0;
      if (sapmaSure > 1 && zaman - sonHesap > 2) { hesapla(); sapmaSure = 0; }
      const kalan = Math.max(0, kum[kum.length - 1] - ilerS), y = yonYazi(siradakiDonus());
      $('navAd').textContent = `${hedef.ad} · ${KM(kalan)}`;
      $('navYon').textContent = y.yazi; $('navOk').textContent = y.ok;
      seritKur();
    },
    // mini harita (çağıran dönüşümü kurmuştur: dünya → (v - Y.x0) * S)
    miniCiz(m, Y, S, zoom) {
      if (!rota) return;
      const n = rota.noktalar, i0 = Math.max(0, ilerI);
      m.lineCap = 'round'; m.lineJoin = 'round';
      for (const [w, c] of [[6.5, 'rgba(8,30,44,0.85)'], [3.6, RENK]]) {
        m.strokeStyle = c; m.lineWidth = w / zoom; m.beginPath();
        const [px, pz] = noktaS(ilerS); m.moveTo((px - Y.x0) * S, (pz - Y.z0) * S);
        for (let i = i0 + 1; i < n.length; i++) m.lineTo((n[i][0] - Y.x0) * S, (n[i][1] - Y.z0) * S);
        m.stroke();
      }
      m.fillStyle = '#ff5a3c'; m.strokeStyle = '#fff'; m.lineWidth = 2 / zoom;
      m.beginPath(); m.arc((hedef.x - Y.x0) * S, (hedef.z - Y.z0) * S, 5 / zoom, 0, Math.PI * 2); m.fill(); m.stroke();
    },
    // büyük harita: cevir(x, z) → [px, py]
    haritaCiz(g, cevir) {
      if (!rota) return;
      const n = rota.noktalar;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [w, c] of [[7, 'rgba(8,30,44,0.8)'], [4, RENK]]) {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath();
        for (let i = Math.max(0, ilerI); i < n.length; i++) { const [px, py] = cevir(n[i][0], n[i][1]); if (i === Math.max(0, ilerI)) g.moveTo(px, py); else g.lineTo(px, py); }
        g.stroke();
      }
      const [hx, hy] = cevir(hedef.x, hedef.z);
      g.fillStyle = '#ff5a3c'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, hy, 7, 0, Math.PI * 2); g.fill(); g.stroke();
    },
  };
}
