// Apo (çay ocağında oturan amca, ornek/oturan-oyuncu.js) stüdyo denemesi: oyunun tamamı açılmaz, saniyeler sürer.
// yuz: ağız kapalı/açık yakın çekim · sayi: her kaydın denetimi (el–gövde batması, sıçrama, sırt–arkalık), gerçek sesle ağız açıklığı
// serit: hareketlerin görüntüsü. Üçü ayrı PORT ile aynı anda koşabilir.
// Kullanım: node araclar/apo-dene.mjs [yuz|sayi|serit|hepsi] [etiket] [mobil]   → ciktilar/konusma/apo-<etiket>-*.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8261), KIP = process.argv[2] ?? 'hepsi', ETIKET = process.argv[3] ?? 'ilk', MOBIL = process.argv[4] === 'mobil';
const CIK = path.join(KOK, 'ciktilar', 'konusma'); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0; const sorun = (m) => { hata++; console.log('SORUN', m); };
const SAYFA = `<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/lib/three.module.js","three/addons/":"/lib/jsm/"}}</script><canvas id="c"></canvas><script type="module">
import * as THREE from 'three';
import { oturanOyuncuKur } from '/oturan-oyuncu.js';
const W = 1500, H = 1000, r = new THREE.WebGLRenderer({ antialias: true, canvas: document.getElementById('c') });
r.setSize(W, H); r.setScissorTest(true); r.toneMapping = THREE.NeutralToneMapping;
const sahne = new THREE.Scene(); sahne.background = new THREE.Color('#d9e2e8');
sahne.add(new THREE.HemisphereLight('#ffffff', '#9a8a7a', 1.6)); const g = new THREE.DirectionalLight('#fff2df', 2.6); g.position.set(1.5, 3, 3); sahne.add(g);
const tahta = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.42), new THREE.MeshStandardMaterial({ color: '#7a5a3c' })); tahta.position.y = 0.435; sahne.add(tahta);
const o = oturanOyuncuKur({ oturakUst: 0.45, oturakEn: 0.42, mobil: ${MOBIL}, karakter: 'apo', cizimYok: true, canli: true });
sahne.add(o.grup); if (!(await o.hazirla())) throw new Error('apo yüklenmedi'); o.goster(true);
const kam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
window.__o = o; window.__T = THREE; window.__sahne = sahne;
window.__kemik = {}; o.grup.traverse((b) => { if (b.isBone) window.__kemik[b.name] = b; });
for (let i = 0; i < 100 && !o.canli; i++) await new Promise((c) => setTimeout(c, 50));
if (!o.canli) throw new Error('canlı hareketler yüklenmedi');
window.__ciz = (poz, bak, fov, [x, y, w, h]) => { kam.fov = fov; kam.aspect = w / h; kam.position.set(...poz); kam.lookAt(...bak); kam.updateProjectionMatrix(); r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.render(sahne, kam); };
window.MOBIL = ${MOBIL}; window.__hazir = true;
</script>`;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* bekle */ } await new Promise((c) => setTimeout(c, 100)); }
  const t = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await t.newPage({ viewport: { width: 1500, height: 1000 } });
  s.on('pageerror', (e) => sorun(e.message)); s.on('console', (m) => { if (/error|warning/.test(m.type()) && !/favicon|404/.test(m.text())) sorun(m.text().slice(0, 300)); });
  await s.route('**/__apo.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: SAYFA }));
  await s.goto(`http://localhost:${PORT}/__apo.html`); await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
  if (KIP === 'yuz' || KIP === 'hepsi') {
    await s.evaluate(() => {
      const o = window.__o, b = o.basKonum(); o.guncelle(0.016, new window.__T.Vector3(b.x, b.y, 5), 0);
      const y = b.y, z = b.z;
      const c = window.__kemik.cene, q = c?.quaternion.clone(), X = new window.__T.Vector3(1, 0, 0), ac = (d) => c?.quaternion.copy(q).multiply(new window.__T.Quaternion().setFromAxisAngle(X, d * Math.PI / 180));
      [0, 3, 7].forEach((d, i) => { ac(d); const A = [-0.006, y - 0.075, z + 0.1]; window.__ciz([A[0], A[1] + 0.02, z + 1.1], A, 7, [i * 500, 500, 500, 500]); window.__ciz([0.6, A[1] - 0.04, z + 0.8], A, 7, [i * 500, 0, 500, 500]); });
      ac(0);
    });
    await s.screenshot({ path: path.join(CIK, `apo-${ETIKET}-yuz.png`) });
  }
  if (KIP === 'sayi' || KIP === 'hepsi') {
    // 1. sayılar: her kayıt baştan sona; eller gövdeye, bacağa, yüze giriyor mu (el köşesinin en yakın gövde köşesine göre derinliği), kare arası sıçrama
    const r = await s.evaluate(() => {
      const T = window.__T, o = window.__o, V = () => new T.Vector3(), bak = V().copy(o.basKonum()).add(new T.Vector3(0, 0, 5)), DT = 1 / 30;
      const deri = []; o.grup.traverse((m) => { if (m.isSkinnedMesh && m.name !== 'agiz') deri.push(m); });
      const grup = (ad) => (/^(hand|thumb|index|middle|ring|pinky)_/.test(ad) ? 'el' : /^(lowerarm|upperarm|clavicle)_/.test(ad) ? 'kol' : 'govde');
      const el = [[], []], govde = [], sirt = []; // sırt: arkalığın ön yüzü z = −0,182 (cay-ocagi.js SANDALYE)
      for (const m of deri) {
        const g = m.geometry.attributes, n = g.position.count;
        for (let i = 0; i < n; i++) {
          let en = 0, b = 0; for (let k = 0; k < 4; k++) { const w = g.skinWeight.getComponent(i, k); if (w > en) { en = w; b = g.skinIndex.getComponent(i, k); } }
          const ad = m.skeleton.bones[b].name, t = grup(ad);
          if (t === 'el') el[/_l$/.test(ad) ? 0 : 1].push([m, i]); else if (t === 'govde') { govde.push([m, i, ad]); if (/^(spine|pelvis)/.test(ad)) sirt.push([m, i]); }
        }
      }
      const p = V();
      const konumla = ([m, i]) => { p.fromBufferAttribute(m.geometry.attributes.position, i); m.applyBoneTransform(i, p).applyMatrix4(m.matrixWorld); return p; };
      // gövde (kollar hariç) üçgenlerine göre sarım sayısı > 0,5 ise nokta içeride; derinlik: en yakın gövde köşesine uzaklık
      const noktalar = el.map((l) => l.filter((_, i) => i % Math.ceil(l.length / 24) === 0)), sira = new Map(govde.map(([m, i], k) => [`${deri.indexOf(m)}_${i}`, k])), UC = [];
      deri.forEach((m, d) => { const x = m.geometry.index; for (let i = 0; i < x.count; i += 3) { const u = [0, 1, 2].map((k) => sira.get(`${d}_${x.getX(i + k)}`)); if (u.every((k) => k !== undefined)) UC.push(...u); } });
      const G = new Float32Array(govde.length * 3);
      const derinlik = () => {
        govde.forEach((v, k) => { konumla(v); G[k * 3] = p.x; G[k * 3 + 1] = p.y; G[k * 3 + 2] = p.z; });
        let en = 0, nere = '';
        for (const y of [0, 1]) for (const v of noktalar[y]) {
          konumla(v); const { x, y: Y, z } = p; let w = 0;
          let d2 = 9, k = 0; for (let i = 0; i < govde.length; i++) { const d = (G[i * 3] - x) ** 2 + (G[i * 3 + 1] - Y) ** 2 + (G[i * 3 + 2] - z) ** 2; if (d < d2) { d2 = d; k = i; } }
          if (d2 > 0.0225 || Math.sqrt(d2) <= Math.max(en, 0.01)) continue; // 15 cm uzakta ya da bulunan en büyükten sığ: pahalı hesaba gerek yok
          for (let i = 0; i < UC.length; i += 3) {
            const a = UC[i] * 3, b = UC[i + 1] * 3, c = UC[i + 2] * 3;
            const ax = G[a] - x, ay = G[a + 1] - Y, az = G[a + 2] - z, bx = G[b] - x, by = G[b + 1] - Y, bz = G[b + 2] - z, cx = G[c] - x, cy = G[c + 1] - Y, cz = G[c + 2] - z;
            const A = Math.sqrt(ax * ax + ay * ay + az * az), B = Math.sqrt(bx * bx + by * by + bz * bz), C = Math.sqrt(cx * cx + cy * cy + cz * cz);
            w += Math.atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), A * B * C + (ax * bx + ay * by + az * bz) * C + (bx * cx + by * cy + bz * cz) * A + (cx * ax + cy * ay + cz * az) * B);
          }
          if (w / (2 * Math.PI) < 0.5) continue;
          if (Math.sqrt(d2) > en) { en = Math.sqrt(d2); nere = `${y ? 'sağ' : 'sol'} el–${govde[k][2]}`; }
        }
        return [en, nere];
      };
      const ELLER = ['hand_l', 'hand_r', 'head'].map((a) => window.__kemik[a]);
      const sirtZ = () => { let z = 9; for (const v of sirt) z = Math.min(z, konumla(v).z); return z; };
      const cikti = [];
      const adim = (d) => { o.guncelle(DT, bak, 0, d); o.grup.updateMatrixWorld(true); };
      adim(null); const [t0] = derinlik(); cikti.push(['temel (ilk kare)', 0, t0 * 100, derinlik()[1], 0, sirtZ()]);
      for (const ad of o.canli.klipler) {
        o.canli.oyna(ad, 0.5); let en = 0, nere = '', an = 0, hiz = 0, t = 0, sz = 9; const once = ELLER.map((b) => b.getWorldPosition(V())), v = V();
        const D = /^konus/.test(ad) ? { konusuyor: true, sohbet: true } : null;
        for (let i = 0; i < 600; i++) {
          adim(D); t += DT; if (o.canli.durum.klip !== ad) break;
          ELLER.forEach((b, k) => { b.getWorldPosition(v); hiz = Math.max(hiz, v.distanceTo(once[k]) / DT); once[k].copy(v); });
          if (i % (/^bekle/.test(ad) ? 60 : 12) === 0) { const [d, w] = derinlik(); sz = Math.min(sz, sirtZ()); if (d > en) { en = d; nere = w; an = t; } }
          if (/^bekle/.test(ad) && t > 19.8) break;
        }
        cikti.push([ad, t, en * 100, `${nere} @${an.toFixed(1)}`, hiz, sz]);
      }
      return cikti;
    });
    for (const [ad, t, d, nere, hiz, sz] of r) { console.log(`${ad.padEnd(18)} ${t.toFixed(1).padStart(5)} sn · en çok batma ${d.toFixed(1)} cm ${nere} · en hızlı el/baş ${hiz.toFixed(1)} m/s · sırt z ${sz.toFixed(3)}`); if (sz < -0.182) sorun(`${ad}: sırt arkalığa giriyor (${sz.toFixed(3)})`); if (hiz > 6) sorun(`${ad}: sıçrama (${hiz.toFixed(1)} m/s)`); }
    const yuk = await s.evaluate(async () => {
      const o = window.__o, bak = o.basKonum().clone().add(new window.__T.Vector3(0, 0, 5)); o.canli.oyna('konus_r2_3'); let t = performance.now(); for (let i = 0; i < 3000; i++) o.guncelle(1 / 400, bak, 0.5, { konusuyor: true, sohbet: true }); const kare = (performance.now() - t) / 3000;
      const { oturanOyuncuKur } = await import('/oturan-oyuncu.js'); const kur = async (canli) => { const x = oturanOyuncuKur({ oturakUst: 0.45, oturakEn: 0.42, mobil: MOBIL, karakter: 'apo', cizimYok: true, canli }); const t0 = performance.now(); await x.hazirla(); for (let i = 0; i < 200 && canli && !x.canli; i++) await null; return performance.now() - t0; };
      const y = [], e = []; for (let i = 0; i < 4; i++) { e.push(await kur(false)); y.push(await kur(true)); } return { kare, eski: Math.min(...e), yeni: Math.min(...y) };
    }).catch((e) => { sorun(e.message); return null; });
    if (yuk) console.log(`yük: kare başına ${yuk.kare.toFixed(3)} ms · bir kerelik kurulum ${yuk.eski.toFixed(0)} → ${yuk.yeni.toFixed(0)} ms`);
    // 2. gerçek sesle ağız: Apo'nun cümlelerinin şiddeti (oyundaki ölçüyle) ve çenenin açıklığı
    const ses = await s.evaluate(async () => {
      const o = window.__o, bak = o.basKonum().clone().add(new window.__T.Vector3(0, 0, 5)), ac = new OfflineAudioContext(1, 48000, 48000), out = [];
      for (const id of ['a0', 'a1', 'a5', 'a12', 'a20']) {
        const b = await ac.decodeAudioData(await (await fetch(`/ses/konusma/cay-ocagi/${id}.mp3`)).arrayBuffer()), x = b.getChannelData(0), S = b.sampleRate; let sid = 0; const A = [], L = [];
        for (let t = 0; t < b.duration; t += 1 / 60) { let k = 0; const i0 = Math.floor(t * S); for (let i = 0; i < 512; i++) k += (x[i0 + i] ?? 0) ** 2; sid += (Math.min(1, Math.sqrt(k / 512) * 5) - sid) * Math.min(1, 18 / 60); o.guncelle(1 / 60, bak, sid, { konusuyor: true, sohbet: true, kalan: b.duration - t }); L.push(sid); A.push(o.canli.durum.agiz); }
        const y = [...A].sort((p, q) => p - q), z = (k) => y[Math.floor(y.length * k)]; let ac_ = 0; for (let i = 1; i < A.length; i++) if (A[i - 1] < 0.3 && A[i] >= 0.3) ac_++;
        out.push(`${id} ${b.duration.toFixed(1)} sn · şiddet ort ${(L.reduce((p, q) => p + q) / L.length).toFixed(2)} · ağız açıklığı %10 ${z(0.1).toFixed(2)} orta ${z(0.5).toFixed(2)} %90 ${z(0.9).toFixed(2)} · saniyede ${(ac_ / b.duration).toFixed(1)} açılış`);
      }
      return out;
    });
    console.log(ses.join('\n'));
  }
  if (KIP === 'serit' || KIP === 'hepsi') {
    const serit = async (ad, satirlar, kam = [[1.1, 1.15, 2.7], [0.02, 0.72, 0.12], 27]) => {
      await s.evaluate(([satirlar, kam]) => {
        const T = window.__T, o = window.__o, b0 = o.basKonum().clone(), bak = b0.clone().add(new T.Vector3(1.2, 0, 5)), W = 1500 / 6, H = 1000 / satirlar.length;
        satirlar.forEach(([klip, anlar], y) => {
          o.canli.oyna(klip, 0.01); let t = 0;
          anlar.forEach((a, x) => { for (; t < a; t += 1 / 30) o.guncelle(1 / 30, bak, 0.35 + 0.35 * Math.sin(t * 17), { konusuyor: /^konus/.test(klip), sohbet: /^konus|^dinle/.test(klip) }); window.__ciz(...kam, [x * W, 1000 - (y + 1) * H, W, H]); });
        });
      }, [satirlar, kam]);
      await s.screenshot({ path: path.join(CIK, `apo-${ETIKET}-${ad}.png`) });
    };
    await serit('konus', [['konus_n1_2', [0.3, 0.9, 1.4, 1.9, 2.5, 3.2]], ['konus_r1_5', [0.4, 1.0, 1.7, 2.4, 3.2, 4.2]], ['konus_r2_3', [1, 2.5, 4, 5.5, 7, 8.4]], ['konus_n2_4', [0.4, 1.2, 2, 2.8, 3.6, 4.4]]]);
    await serit('bos', [['yuz', [0.6, 1.5, 2.6, 4, 5.5, 7]], ['dusun', [1, 2, 4, 8, 13, 15.8]], ['toz', [1, 2.5, 3.5, 4.5, 5.5, 7]], ['bakin', [1, 2.5, 3.5, 4.5, 6, 7.5]]]);
    await serit('yakin', [['yuz', [0.5, 1.5, 3, 4.5, 5.4, 5.8]], ['dusun', [2, 3, 5, 9, 13, 14]], ['konus_r1_5', [0.4, 0.8, 1.2, 1.7, 2.1, 2.6]]], [[0.7, 1.15, 1.8], [0, 1.0, 0.15], 20]);
  }
  await t.close();
} catch (e) { sorun(e.stack ?? e); } finally { sunucu.kill(); }
console.log(hata ? `TOPLAM ${hata} sorun` : 'TOPLAM: sorun yok');
process.exit(hata ? 1 : 0);
