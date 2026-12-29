// Telefon sürüş ekranındaki direksiyon ve pedal resimleri: oyundaki 3B direksiyon ağlarını saydam zeminli resme çevirir.
//   node araclar/direksiyon-resim.mjs                 bütün araçlar + pedallar → ornek/varlik/direksiyon/<tür>.webp, fren.webp, gaz.webp
//   node araclar/direksiyon-resim.mjs ova bozkir      yalnız bu araçlar (aracın direksiyonu değişince)
//   node araclar/direksiyon-resim.mjs --tabaka x.png  hepsini tek resimde yan yana gösterir (bakmak için)
// Resmin ortası simidin dönme eksenidir (altı düz simitte de): ekranda döndürülünce yalpalamaz. Dışarıdan kaynak yok, oyunun kendi çizimi.
// Kendi sunucusunu ve tarayıcısını açar, bitince kapatır (~20 sn). Resmi olmayan araçta oyun sedan.webp kullanır (dokunmatik.js).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('..', import.meta.url)), CIK = path.join(KOK, 'ornek/varlik/direksiyon'), PORT = 8317, BOY = 640;
const HEPSI = ['sedan', 'hatchback', 'kamyonet', 'minibus', 'panelvan', 'taksi', 'bicerdover', 'otobus', 'spor', 'luks', 'buyuksuv', 'sportif', 'suv', 'ova', 'bozkir', 'makam', 'pikap', 'station', 'kamyon', 'kesif'];
const ARG = process.argv.slice(2), tb = ARG.indexOf('--tabaka'), TABAKA = tb >= 0 ? ARG[tb + 1] : null, SEC = ARG.filter((a, i) => !a.startsWith('--') && (tb < 0 || i !== tb + 1));
const ARAC = SEC.length ? SEC : HEPSI, PEDAL = !SEC.length;
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });

const SAYFA = `<!doctype html><meta charset="utf-8"><script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script><script type="module">
import * as T from 'three';
import { aracModeliOlustur } from '/araclar-modeller.js';
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setClearColor(0, 0); r.toneMapping = T.NeutralToneMapping;
// stüdyo ortamı: üstte geniş yumuşak kutu, yanlarda ince şeritler
const os = new T.Scene(); os.background = new T.Color('#23262b');
const kutu = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); os.add(m); };
kutu(8, 4, 0, 6, 3, 7); kutu(1.2, 6, -6, 1, 2, 5); kutu(1.2, 6, 6, 1, 2, 4); kutu(6, 1, 0, -5, 4, 1.6); kutu(7, 3.2, 0, 2.6, 8, 3.4); kutu(9, 5, 0, -1.5, 9, 0.9);
const env = new T.PMREMGenerator(r).fromScene(os, 0.02).texture;
const isik = (s) => { const d = new T.DirectionalLight('#fff6ea', 2.4); d.position.set(-1.2, 3, 2.6); s.add(d, d.target, new T.HemisphereLight('#dfe8f2', '#4a4642', 1.7)); s.environment = env; s.environmentIntensity = 1.25; };
// iki kat büyük çizilip küçültülür: kenarlar yumuşak
const resim = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, w, h); return c.toDataURL('image/webp', 0.88); };
const kasa = new Map();
// simidin arkasındaki vites kulakçıkları (parlak alüminyum) küçük resimde beyaz lekeye dönüyordu: yalnız resimde koyu metal
const kulakKoyult = (e) => { const p = e.geometry?.attributes.position, k = e.geometry?.attributes.color; if (!p || !k) return; const g = (e.geometry = e.geometry.clone()), c = g.attributes.color; for (let i = 0; i < p.count; i++) if (p.getZ(i) < -0.021 && Math.abs(p.getX(i)) > 0.09 && p.getY(i) > -0.04 && p.getY(i) < 0.066) c.setXYZ(i, c.getX(i) * 0.12, c.getY(i) * 0.12, c.getZ(i) * 0.12); };
window.__kur = (tur) => { const m = aracModeliOlustur(tur, { mobil: false }); m.icGorunum?.(true); const d = m.direksiyon; if (!d) return 'yok'; const g = d.clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); g.traverse(kulakKoyult); kasa.set(tur, g); return 'var'; }; // ağ ya da grup (traktör)
window.__dir = (tur, N) => {
  const d = kasa.get(tur), s = new T.Scene(); isik(s); r.toneMappingExposure = 1.35; s.add(d);
  const v = new T.Vector3(); let R = 0; d.traverse((e) => { const p = e.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(e.matrixWorld); R = Math.max(R, Math.hypot(v.x, v.y)); } });
  const D = (R * 1.015) / Math.tan((8 * Math.PI) / 180), kam = new T.PerspectiveCamera(16, 1, 0.05, 20); kam.position.set(0, 0, D); kam.lookAt(0, 0, 0); // eksen (0, 0)
  r.setPixelRatio(1); r.setSize(N * 2, N * 2); r.render(s, kam); r.render(s, kam); return { u: resim(N, N), R, ucgen: r.info.render.triangles };
};
const yuvarlak = (w, h, q) => { const p = new T.Shape(), x = -w / 2, y = -h / 2; p.moveTo(x + q, y); p.lineTo(x + w - q, y); p.quadraticCurveTo(x + w, y, x + w, y + q); p.lineTo(x + w, y + h - q); p.quadraticCurveTo(x + w, y + h, x + w - q, y + h); p.lineTo(x + q, y + h); p.quadraticCurveTo(x, y + h, x, y + h - q); p.lineTo(x, y + q); p.quadraticCurveTo(x, y, x + q, y); return p; };
// fırçalı alüminyum plaka, üstünde kabarık kauçuk çubuklar
window.__pedal = (w, h, cizgi, N) => { r.toneMappingExposure = 0.62;
  const s = new T.Scene(); isik(s); const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 256, 256);
  let t = 7; const rr = () => (t = (t * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(' + (rr() < 0.5 ? '0,0,0' : '255,255,255') + ',' + rr() * 0.10 + ')'; x.fillRect(0, rr() * 256, 256, 0.6 + rr()); }
  const pu = new T.CanvasTexture(c); pu.wrapS = pu.wrapT = T.RepeatWrapping; pu.repeat.set(1, 1.5);
  s.add(new T.Mesh(new T.ExtrudeGeometry(yuvarlak(w, h, 0.09), { depth: 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 5, curveSegments: 16 }), new T.MeshStandardMaterial({ color: '#8b8f95', metalness: 0.9, roughness: 0.38, roughnessMap: pu, bumpMap: pu, bumpScale: 0.25 })));
  const kau = new T.MeshStandardMaterial({ color: '#101113', roughness: 0.78, metalness: 0 });
  for (const [cx, cy, cw, ch] of cizgi) { const g = new T.Mesh(new T.ExtrudeGeometry(yuvarlak(cw, ch, Math.min(cw, ch) / 2 - 0.001), { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.016, bevelSegments: 5, curveSegments: 14 }), kau); g.position.set(cx, cy, 0.07); s.add(g); }
  const kam = new T.PerspectiveCamera(14, w / h, 0.05, 30), D = (h / 2 + 0.05) / Math.tan((7 * Math.PI) / 180); kam.position.set(0, D * 0.16, D); kam.lookAt(0, 0, 0.04);
  const W = Math.round((N * w) / h); r.setPixelRatio(1); r.setSize(W * 2, N * 2); r.render(s, kam); r.render(s, kam); return resim(W, N);
};
window.__hazir = true;
</script>`;

const yaz = (ad, u) => { const b = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(CIK, ad), b); return (b.length / 1024).toFixed(0) + ' KB'; };
let t, kotu = 0;
try {
  fs.mkdirSync(CIK, { recursive: true });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await new Promise((c) => setTimeout(c, 120)); }
  t = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await t.newPage(); s.on('pageerror', (e) => console.log('sayfa hatası', e.message));
  await s.route('**/__d.html', (q) => q.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: SAYFA }));
  await s.goto(`http://localhost:${PORT}/__d.html`); await s.waitForFunction(() => window.__hazir, null, { timeout: 30000 });
  const var_ = [];
  for (const a of ARAC) { const d = await s.evaluate((q) => { try { return window.__kur(q); } catch (h) { return 'HATA ' + h.message; } }, a); if (d === 'var') var_.push(a); else { kotu++; console.log(a.padEnd(11), d); } }
  await s.waitForTimeout(3000); // dokular insin
  for (const a of var_) { const o = await s.evaluate(([q, N]) => window.__dir(q, N), [a, BOY]); console.log(a.padEnd(11), yaz(`${a}.webp`, o.u), `yarıçap ${o.R.toFixed(3)} m · ${o.ucgen} üçgen`); }
  if (PEDAL) {
    const yatay = []; for (let i = 0; i < 5; i++) yatay.push([0, -0.28 + i * 0.14, 0.62, 0.062]);
    const gaz = []; for (let i = 0; i < 8; i++) gaz.push([0, -0.56 + i * 0.16, 0.36, 0.062]);
    console.log('fren', yaz('fren.webp', await s.evaluate((c) => window.__pedal(0.9, 0.86, c, 280), yatay)), '· gaz', yaz('gaz.webp', await s.evaluate((c) => window.__pedal(0.6, 1.4, c, 460), gaz)));
  }
  if (TABAKA) { // bakmak için tek resim
    const L = fs.readdirSync(CIK).filter((d) => d.endsWith('.webp')).map((d) => [d.replace('.webp', ''), 'data:image/webp;base64,' + fs.readFileSync(path.join(CIK, d)).toString('base64')]);
    await s.setViewportSize({ width: 1260, height: Math.ceil(L.length / 7) * 200 });
    await s.setContent('<body style="margin:0;background:#77808a;display:grid;grid-template-columns:repeat(7,180px);font:600 13px sans-serif">' + L.map(([a, u]) => `<div style="height:200px;text-align:center"><img src="${u}" style="height:170px"><br>${a}</div>`).join('') + '</body>');
    await s.waitForTimeout(400); await s.screenshot({ path: TABAKA });
  }
} catch (e) { console.log('HATA', e.message); kotu++; } finally { await t?.close(); sunucu.kill(); }
process.exitCode = kotu ? 1 : 0;
