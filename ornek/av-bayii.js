// Av Bayii: kasabada avcı dükkânı. Torbadaki avı (av-torba.js) burada satarsın: her avın vuruş raporu (siluet, isabet
// noktaları), et kalitesi ve fiyatı; "Hepsini sat" → ekonomi.kazan. Dış görünüş kodla: yeşil tabela (boynuz simgesi),
// aydınlık vitrin (raflar, fişek kutuları, duvarda boynuz), kaldırımda "AV ETİ ALINIR" panosu. 600 m dışında gizli.
// Oyun açıldıktan birkaç saniye sonra yüklenir (açılışa yük yok). F etkileşimi yaya kipinde, dükkânın önünde.
import * as THREE from './lib/three.module.js';
import { AV_BAYI, torbaOku, torbaYaz, torbaSayim, avAdi, kgYazi, bolgeYazi, tl, raporCiz, FIYAT_YAZI, FISEK, fisekOku, fisekYaz } from './av-torba.js';

function tuval(w, h, ciz) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; ciz(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function boynuz(g, cx, cy, s, renk) { // geyik boynuzu simgesi (iki dal, çatallı)
  g.strokeStyle = renk; g.lineWidth = s * 0.07; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const k of [-1, 1]) {
    g.beginPath(); g.moveTo(cx + k * s * 0.08, cy + s * 0.35); g.quadraticCurveTo(cx + k * s * 0.42, cy + s * 0.1, cx + k * s * 0.36, cy - s * 0.42); g.stroke();
    for (const [t0, dx, dy] of [[0.25, 0.2, -0.02], [0.5, 0.18, -0.12], [0.75, 0.1, -0.16]]) {
      const bx = cx + k * s * (0.08 + 0.3 * t0), by = cy + s * (0.35 - 0.7 * t0);
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - k * s * dx * 0.2 + k * s * 0.02, by + s * dy - s * 0.12); g.stroke();
    }
  }
  g.fillStyle = renk; g.beginPath(); g.ellipse(cx, cy + s * 0.42, s * 0.1, s * 0.13, 0, 0, Math.PI * 2); g.fill();
}
const tabelaDokusu = () => tuval(768, 160, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f4a2c'); gr.addColorStop(1, '#22361f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d9b562'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  boynuz(g, 92, 74, 110, '#e9d9a8');
  g.fillStyle = '#f3e6c4'; g.font = '800 74px Barlow, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('AV BAYİİ', 176, 66);
  g.fillStyle = '#d9b562'; g.font = '600 27px Barlow, system-ui, sans-serif'; g.fillText('FİŞEK · AV MALZEMESİ · AV ETİ ALINIR', 178, 124);
});
const vitrinDokusu = () => tuval(512, 360, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5b4530'); gr.addColorStop(1, '#2a2018'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const isik = g.createRadialGradient(w * 0.5, h * 0.15, 10, w * 0.5, h * 0.3, w * 0.7); isik.addColorStop(0, 'rgba(255,214,150,0.55)'); isik.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = isik; g.fillRect(0, 0, w, h);
  boynuz(g, w * 0.5, 70, 90, '#e6d2a4'); g.fillStyle = '#6b4a2c'; g.fillRect(w * 0.5 - 26, 92, 52, 30); // duvarda boynuz (kalkanlı)
  for (const [y, sol] of [[175, true], [245, false], [315, true]]) { // raflar: fişek kutuları (kırmızı, yeşil, sarı), sandık
    g.fillStyle = '#3b2b1d'; g.fillRect(24, y, w - 48, 8);
    let x = 34;
    while (x < w - 70) { const k = Math.random(), bw = 26 + Math.random() * 22, bh = 26 + Math.random() * 24; g.fillStyle = k < 0.35 ? '#a3281e' : k < 0.6 ? '#2f6a3a' : k < 0.8 ? '#c9a23c' : '#6d6253'; g.fillRect(x, y - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 3, y - bh + 5, bw - 6, 4); x += bw + 4 + Math.random() * 8; }
    if (sol) { g.strokeStyle = '#1b130c'; g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(w - 60 + i * 14, y - 70); g.lineTo(w - 54 + i * 14, y - 4); g.stroke(); } }
  }
  g.fillStyle = 'rgba(200,225,235,0.08)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.1, h); g.lineTo(0, h); g.fill(); // cam yansıması
});
const panoDokusu = () => tuval(256, 384, (g, w, h) => {
  g.fillStyle = '#1d211c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a3c'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  g.fillStyle = '#f1ead8'; g.textAlign = 'center'; g.font = '800 40px Barlow, system-ui, sans-serif'; g.fillText('AV ETİ', w / 2, 70); g.fillText('ALINIR', w / 2, 114);
  g.font = '600 26px Barlow, system-ui, sans-serif'; g.fillStyle = '#e2c27a';
  ['Keklik', 'Tavşan', 'Geyik'].forEach((s, i) => g.fillText(s, w / 2, 178 + i * 40));
  g.fillStyle = '#c9d3c4'; g.font = '500 20px Barlow, system-ui, sans-serif'; g.fillText('temiz vuruş', w / 2, 320); g.fillText('iyi fiyat', w / 2, 346);
});

function stilEkle() {
  if (document.getElementById('avBayiStil')) return;
  const s = document.createElement('style'); s.id = 'avBayiStil';
  s.textContent = `
  #avBayi{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;width:min(560px,92vw);max-height:88vh;overflow:auto;background:rgba(14,16,20,.95);color:#fff;border-left:3px solid var(--alt,#e2b74a);border-radius:4px;padding:14px 16px;display:none;font:600 13px/1.45 var(--yazi,Barlow,system-ui)}
  #avBayi h3{margin:0;font:800 17px var(--yazi,system-ui);letter-spacing:.16em;text-transform:uppercase;color:var(--alt,#e2b74a)}
  #avBayi .alt{opacity:.7;font-size:12px;margin:2px 0 8px}
  #avBayi .icerik{display:flex;gap:12px;align-items:flex-start}
  #avBayi canvas{width:200px;height:auto;flex:none;background:rgba(255,255,255,.04);border-radius:3px}
  #avBayi .liste{flex:1;min-width:0}
  #avBayi .sat{display:flex;justify-content:space-between;gap:8px;padding:4px 6px;border-top:1px solid rgba(255,255,255,.08);cursor:pointer;border-radius:2px}
  #avBayi .sat.sec{background:rgba(226,183,74,.16)} #avBayi .sat small{display:block;opacity:.65;font-size:11px;font-weight:600}
  #avBayi .sat b{white-space:nowrap}
  #avBayi .toplam{display:flex;justify-content:space-between;margin-top:6px;padding-top:6px;border-top:2px solid rgba(226,183,74,.5);font:800 16px var(--yazi,system-ui)}
  #avBayi .fiyat{margin-top:8px;font-size:11.5px;opacity:.7}
  #avBayi .fisek{margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12)}
  #avBayi .fisek h5{margin:0 0 4px;font:800 12px var(--yazi,system-ui);letter-spacing:.14em;text-transform:uppercase;color:var(--alt,#e2b74a)}
  #avBayi .fisek .s{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:3px 0}
  #avBayi .fisek .s button{padding:5px 10px;font-size:12px}
  #avBayi .fisek small{opacity:.65}
  #avBayi .dug{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
  #avBayi button{font:800 13px var(--yazi,system-ui);letter-spacing:.06em;padding:8px 14px;border-radius:3px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.06);color:#fff;cursor:pointer}
  #avBayi button.ana{background:var(--alt,#e2b74a);color:#17130c;border-color:transparent}
  #avBayi button:disabled{opacity:.4;cursor:default}
  @media (max-height:480px){#avBayi{padding:8px 12px;font-size:11.5px;width:min(620px,80vw);max-height:94vh}#avBayi h3{font-size:14px}#avBayi .alt{margin:0 0 4px}#avBayi canvas{width:170px}#avBayi .sat{padding:2px 6px}#avBayi .fiyat{margin-top:4px;font-size:10.5px}#avBayi .dug{margin-top:6px}#avBayi button{padding:6px 12px}}
  @media (max-width:560px){#avBayi .icerik{flex-direction:column}#avBayi canvas{width:100%;max-width:240px;align-self:center}}`;
  document.head.appendChild(s);
}

let _ac = null;
function kasaSesi() { // yazar kasa: iki zil notası ve çekmece tıkırtısı
  try {
    _ac ??= new (window.AudioContext || window.webkitAudioContext)(); const c = _ac, t = c.currentTime + 0.02;
    for (const [d, f] of [[0, 1568], [0.11, 2093]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.09, t + d + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5); o.connect(g); g.connect(c.destination); o.start(t + d); o.stop(t + d + 0.55); }
    const n = c.createBuffer(1, c.sampleRate * 0.08, c.sampleRate), a = n.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3);
    const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; bp.type = 'bandpass'; bp.frequency.value = 2400; g.gain.value = 0.25; s.connect(bp); bp.connect(g); g.connect(c.destination); s.start(t + 0.3);
  } catch {}
}

export function avBayiKur(ctx, { sahne, zemin, mobil = false, bildir = () => {} } = {}) {
  stilEkle();
  const B = AV_BAYI;
  // dışa bakan yön: cephe doğrultusuna dik; 3 m dışarısı bina içindeyse öbür yan, bina bilgisi yoksa yola doğru
  let nx = B.ez, nz = -B.ex;
  const binaMi = (x, z) => !!ctx.d?.dizin?.icinde?.(x, z);
  if (ctx.d?.dizin?.icinde) { if (binaMi(B.x + nx * 3, B.z + nz * 3) && !binaMi(B.x - nx * 3, B.z - nz * 3)) { nx = -nx; nz = -nz; } }
  else { const yol = ctx.yolAgi?.enYakinYol?.(B.x, B.z, 60); if (yol && (yol.x - B.x) * nx + (yol.z - B.z) * nz < 0) { nx = -nx; nz = -nz; } }
  const yon = Math.atan2(nx, nz), y0 = zemin.y(B.x, B.z);
  const grup = new THREE.Group(); grup.name = 'av_bayii';
  const duz = (w, h, map, x, y, z, ry, isik = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), isik ? new THREE.MeshBasicMaterial({ map, toneMapped: true }) : new THREE.MeshStandardMaterial({ map, roughness: 0.7 }));
    m.position.set(x, y, z); m.rotation.y = ry; m.userData.outlineParameters = { visible: false }; grup.add(m); return m;
  };
  const ON = 0.34, cx = B.x + nx * ON, cz = B.z + nz * ON; // dükkân önü cepheden öne çıkık (pencere denizlikleri arkada kalsın)
  // tabela (zemin kat üstünde) ve vitrin (iç ışık: gece de görünür)
  // binanın kendi dükkân bandı (bina.js: kot + dükkân yüksekliği − 0,72 … − 0,12; cepheden 16 cm) Av Bayii levhasıyla örtülür
  let kot = y0, dYuk = 3.8;
  for (const c of sahne.children) {
    if (!c.tanimlar) continue;
    for (const T of c.tanimlar instanceof Map ? c.tanimlar.values() : c.tanimlar) {
      if (T?.id !== B.bina || !T.taban) continue;
      kot = -Infinity; for (let i = 0; i < T.taban.length; i += 2) kot = Math.max(kot, zemin.y(T.taban[i], T.taban[i + 1]));
      dYuk = T.dYuk ?? 3.8;
    }
  }
  const bantY = kot + dYuk - 0.5;
  duz(4.4, 0.92, tabelaDokusu(), cx + nx * 0.08, bantY, cz + nz * 0.08, yon, true);
  duz(3.4, 2.2, vitrinDokusu(), cx - B.ex * 1.0, y0 + 1.3, cz - B.ez * 1.0, yon, true);
  // vitrin çerçevesi ve kapı (koyu ahşap)
  const ahsap = new THREE.MeshStandardMaterial({ color: '#3a2a1c', roughness: 0.8 });
  const kutu = (w, h, d, x, y, z, m = ahsap) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.rotation.y = yon; grup.add(k); };
  const yan = (u) => [cx - B.ex * u, cz - B.ez * u], geri = (x, z, d) => [x - nx * d, z - nz * d];
  // çerçeveler cepheye kadar derin (ON + 2 cm): öne çıkık ahşap dükkân önü
  const D = ON + 0.04, dk = (u, w, h, y) => { const [x, z] = geri(...yan(u), D / 2 - 0.02); kutu(w, h, D, x, y0 + y, z); };
  dk(-0.7, 0.12, 2.5, 1.25); dk(2.7, 0.12, 2.5, 1.25); dk(1.0, 3.52, 0.14, 2.44); dk(1.0, 3.52, 0.22, 0.11);
  dk(-1.6, 1.36, 0.14, 2.27); dk(-0.98, 0.1, 2.3, 1.15); dk(-2.22, 0.1, 2.3, 1.15); dk(-0.84, 0.18, 2.5, 1.25);
  { // vitrin üstü alınlık: vitrinle levha arası (binanın boyalı vitrini görünmesin)
    const a0 = y0 + 2.34, a1 = bantY - 0.48, [x, z] = geri(...yan(0.55), D / 2 - 0.02);
    if (a1 - a0 > 0.04) kutu(4.6, a1 - a0, D, x, (a0 + a1) / 2, z, new THREE.MeshStandardMaterial({ color: '#2b3d27', roughness: 0.75 }));
  }
  { const [x, z] = geri(cx + nx * 0.06, cz + nz * 0.06, (ON + 0.06) / 2); kutu(Math.max(4.6, B.en - 0.5), 1.0, ON + 0.06, x, bantY, z, new THREE.MeshStandardMaterial({ color: '#1c2c1a', roughness: 0.6 })); } // levha kutusu (cephe boyunca)
  { const [x, z] = yan(-1.6); duz(1.1, 2.2, tuval(64, 128, (g, w, h) => { g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,214,150,0.55)'; g.fillRect(8, 8, w - 16, h * 0.55); g.fillStyle = '#c9a23c'; g.fillRect(w - 14, h * 0.55, 5, 10); }), x + nx * 0.02, y0 + 1.1, z + nz * 0.02, yon, true); }
  // kaldırımda A panosu: kaldırım boyunca bakar (iki yüzü de yazılı), üstte birleşen iki levha
  {
    const [x, z] = yan(3.6), px = x + nx * 1.9, pz = z + nz * 1.9, py = zemin.yuzeyY?.(px, pz) ?? zemin.y(px, pz);
    const ag = new THREE.Group(); ag.position.set(px, py, pz); ag.rotation.y = yon + Math.PI / 2;
    const pm = new THREE.MeshStandardMaterial({ map: panoDokusu(), roughness: 0.75 });
    for (const s of [0, Math.PI]) { const g2 = new THREE.Group(); g2.rotation.y = s; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), pm); m.position.set(0, 0.43, 0.155); m.rotation.x = -0.35; g2.add(m); ag.add(g2); }
    grup.add(ag);
  }
  sahne.add(grup);
  const [kx, kz] = yan(0.2), kapi = { x: kx + nx * 1.8, z: kz + nz * 1.8 };

  // ---- satış paneli ----
  const p = document.createElement('div'); p.id = 'avBayi'; document.body.appendChild(p);
  let secili = 0;
  const kapat = () => { p.style.display = 'none'; };
  function ciz() {
    const l = torbaOku(), s = torbaSayim(l);
    if (secili >= l.length) secili = 0;
    const satirlar = l.map((k, i) => `<div class="sat${i === secili ? ' sec' : ''}" data-i="${i}"><span>${avAdi(k)} <small>${kgYazi(k.kg)} · ${bolgeYazi(k)} · ${k.mesafe} m · et %${Math.round(k.kalite * 100)}</small></span><b>${tl(k.fiyat)}</b></div>`).join('');
    p.innerHTML = `<h3>Av Bayii</h3><div class="alt">${l.length ? 'Torbadaki avlar · birine dokun: vuruş raporu' : 'Torban boş · Yiğityatağı dağında avlan, getir sat'}</div>` +
      (l.length ? `<div class="icerik"><canvas width="400" height="260"></canvas><div class="liste">${satirlar}<div class="toplam"><span>Toplam</span><b>${tl(s.deger)}</b></div></div></div>` : '') +
      `<div class="fiyat">Alış fiyatları: ${FIYAT_YAZI}. Temiz vuruş tam fiyat; karından ya da çok yakından saçmayla vurulan av ucuza gider. Ayı, kurt ve dağ keçisi alınmaz (korunan tür).</div>` +
      (ctx.ekonomi && !ctx.ekonomi.sahipMi('tufek') ? `<div class="fisek"><h5>Silah</h5><div class="s"><span>${ctx.ekonomi.ad('tufek')} <small>(avlanmak için gerekli · ${tl(ctx.ekonomi.fiyat('tufek'))})</small></span><button type="button" data-e="tufek">Al · ${tl(ctx.ekonomi.fiyat('tufek'))}</button></div></div>` : '') +
      `<div class="fisek"><h5>Fişek</h5>${Object.entries(FISEK).map(([k, F]) => `<div class="s"><span>${F.ad} · ${F.kutu}'li kutu <small>(${tl(F.fiyat)})</small></span><button type="button" data-e="fisek" data-t="${k}">Al · ${tl(F.fiyat)}</button></div>`).join('')}<small>Arabanda: ${fisekOku().stok.tufek} tüfek, ${fisekOku().stok.cifte} saçma fişeği · avda arabanın arkasından fişekliğine al</small></div>` +
      `<div class="dug"><button type="button" data-e="kapat">Kapat</button><button type="button" class="ana" data-e="sat"${l.length ? '' : ' disabled'}>Hepsini sat · ${tl(s.deger)}</button></div>`;
    if (l.length) raporCiz(p.querySelector('canvas'), l[secili]);
  }
  p.addEventListener('click', (e) => {
    const sat = e.target.closest('.sat'); if (sat) { secili = +sat.dataset.i; ciz(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.e === 'kapat') kapat();
    else if (b.dataset.e === 'tufek') { // av tüfeği: satın alınmadan "Ava çık" açılmaz (ekonomi.js, iş: av)
      if (ctx.ekonomi?.satinAl('tufek')) { kasaSesi(); ciz(); }
    }
    else if (b.dataset.e === 'fisek') { // kutu fişek: arabadaki stoka girer
      const F = FISEK[b.dataset.t]; if (!F) return;
      if (ctx.ekonomi?.harca && !ctx.ekonomi.harca(F.fiyat)) { bildir('Paran yetmiyor'); return; }
      const f = fisekOku(); f.stok[b.dataset.t] = Math.min(500, (f.stok[b.dataset.t] ?? 0) + F.kutu); fisekYaz(f);
      kasaSesi(); bildir(`${F.ad} · ${F.kutu} adet arabaya kondu · −${tl(F.fiyat)}`); ciz();
    }
    else if (b.dataset.e === 'sat') {
      const l = torbaOku(), s = torbaSayim(l); if (!l.length) return;
      torbaYaz([]); ctx.ekonomi?.kazan?.(s.deger, 'av');
      kasaSesi(); kapat();
      const p2 = []; for (const [k, ad] of [['geyik', 'geyik'], ['domuz', 'yaban domuzu'], ['tilki', 'tilki'], ['tavsan', 'tavşan'], ['keklik', 'keklik']]) if (s[k]) p2.push(`${s[k]} ${ad}`);
      bildir(`Av Bayii: ${p2.join(', ')} satıldı · +${tl(s.deger)}`);
    }
  });
  addEventListener('keydown', (e) => { if (p.style.display === 'block' && e.code === 'Escape') kapat(); });
  function ac() { secili = 0; ciz(); p.style.display = 'block'; if (document.pointerLockElement) document.exitPointerLock?.(); }

  let torbaVar = torbaOku().length > 0;
  addEventListener('av-torba', () => { torbaVar = torbaOku().length > 0; if (p.style.display === 'block') ciz(); });
  addEventListener('storage', (e) => { if (e.key?.startsWith('agrida_av_torba')) torbaVar = torbaOku().length > 0; });
  const E = ctx.etkilesim;
  const yayada = (c) => c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'av';
  E?.ekle({ id: 'av-bayi-sat', x: kapi.x, z: kapi.z, r: 4.2, yazi: 'F · Av Bayii · avını sat', kosul: (c) => yayada(c) && torbaVar, eylem: ac });
  E?.ekle({ id: 'av-bayi', x: kapi.x, z: kapi.z, r: 4.2, yazi: 'F · Av Bayii · tüfek, fişek', kosul: (c) => yayada(c) && !torbaVar, eylem: ac });

  window.__avBayiTest = { kapi, yon }; // deneme (araclar/av-keklik-dene.mjs)
  return {
    grup, kapi, yon, ac, kapat,
    guncelle(dt, kamera) { const q = kamera?.position; if (q) grup.visible = Math.hypot(q.x - B.x, q.z - B.z) < 600; if (p.style.display === 'block' && Math.hypot(ctx.kip.konum().x - kapi.x, ctx.kip.konum().z - kapi.z) > 9) kapat(); },
  };
}
