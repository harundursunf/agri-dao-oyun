// tarayıcısız kabin boşluk denetimi: gözden altı yöne z-tamponu; dışarısı (boşluk, boyalı gövde, teker) görünen pikselleri sayar
//   node araclar/arac-bosluk.mjs <dosya,dosya | tur:ad> [mobil]      (dosya: ornek/ altındaki ad; saniyeler sürer; B=512 çözünürlük)
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : vekil(), apply: () => vekil(), set: () => true, construct: () => vekil() });
globalThis.document = { createElement: () => ({ style: {}, getContext: () => vekil(), addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) }; globalThis.requestAnimationFrame ??= () => 0; globalThis.Path2D ??= class {}; console.warn = () => {};
const T = await import(new URL('../ornek/lib/three.module.js', import.meta.url).href), B = +(process.env.B ?? 512), YON = { on: [0, 0, 1], arka: [0, 0, -1], sol: [1, 0, 0], sag: [-1, 0, 0], alt: [0, -1, 0], ust: [0, 1, 0] };
for (const d of process.argv[2].split(',')) {
  const mod = await import(new URL(`../ornek/${d.startsWith('tur:') ? 'araclar-modeller' : d}.js`, import.meta.url).href), sec = { mobil: process.argv[3] === 'mobil' }, m = d.startsWith('tur:') ? mod.aracModeliOlustur(d.slice(4), sec) : (mod[Object.keys(mod).find((k) => /Olustur$/.test(k))] ?? Object.values(mod).find((f) => typeof f === 'function'))(sec); m.icGorunum?.(true); m.grup.updateMatrixWorld(true);
  const uc = []; m.grup.traverse((o) => { let g = true; for (let p = o; p; p = p.parent) g = g && p.visible; if (!o.isMesh || !g || o.isSkinnedMesh || !o.geometry.attributes.position?.count) return; const a = o.geometry.attributes.position, ix = o.geometry.index?.array, n = ix ? ix.length : a.count, tur = /boya|plaka/.test(o.name) ? 2 : 1, iki = o.material.side === T.DoubleSide; if (/teker/.test(o.name)) return; const v = Array.from({ length: a.count }, (_, i) => new T.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); for (let i = 0; i < n; i += 3) uc.push([v[ix ? ix[i] : i], v[ix ? ix[i + 1] : i + 1], v[ix ? ix[i + 2] : i + 2], tur, iki]); });
  const son = [];
  for (const [kad, kay, ayna] of [['düz', [0, 0, 0], 1], ['alçak', [0, -0.07, 0.06], 1], ['yolcu', [0, -0.05, 0], -1]]) {
    const g = m.kabinGoz(new T.Vector3()); g.x *= ayna; g.x += kay[0]; g.y += kay[1]; g.z += kay[2];
    for (const [ad, y] of Object.entries(YON)) {
      const n = new T.Vector3(...y), u = Math.abs(n.y) > 0.5 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0).cross(n), v = n.clone().cross(u), Z = new Float32Array(B * B).fill(1e9), I = new Uint8Array(B * B);
      for (const [a, b, c, tur, iki] of uc) {
        let P = [a, b, c].map((p) => { const x = p.x - g.x, yy = p.y - g.y, z = p.z - g.z; return [x * u.x + yy * u.y + z * u.z, x * v.x + yy * v.y + z * v.z, x * n.x + yy * n.y + z * n.z]; });
        const e1 = b.clone().sub(a), nn = e1.cross(c.clone().sub(a)), arka = (g.x - a.x) * nn.x + (g.y - a.y) * nn.y + (g.z - a.z) * nn.z <= 0; if (arka && !iki) continue;
        const K = []; for (let i = 0; i < 3; i++) { const p = P[i], q = P[(i + 1) % 3]; if (p[2] >= 0.03) K.push(p); if ((p[2] >= 0.03) !== (q[2] >= 0.03)) { const t = (0.03 - p[2]) / (q[2] - p[2]); K.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0.03]); } }
        for (let k = 1; k + 1 < K.length; k++) { const q = [K[0], K[k], K[k + 1]], X = q.map((p) => (p[0] / p[2] * 0.5 + 0.5) * B), Y = q.map((p) => (p[1] / p[2] * 0.5 + 0.5) * B), al = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(al) < 1e-9) continue;
          const x0 = Math.max(0, Math.floor(Math.min(...X))), x1 = Math.min(B - 1, Math.ceil(Math.max(...X))), y0 = Math.max(0, Math.floor(Math.min(...Y))), y1 = Math.min(B - 1, Math.ceil(Math.max(...Y)));
          for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const s = ((X[1] - i - 0.5) * (Y[2] - j - 0.5) - (X[2] - i - 0.5) * (Y[1] - j - 0.5)) / al, t = ((X[2] - i - 0.5) * (Y[0] - j - 0.5) - (X[0] - i - 0.5) * (Y[2] - j - 0.5)) / al, r = 1 - s - t; if (s < 0 || t < 0 || r < 0) continue; const w = 1 / (s / q[0][2] + t / q[1][2] + r / q[2][2]), o = j * B + i; if (w < Z[o]) { Z[o] = w; I[o] = tur; } } }
      }
      const dis = (o) => I[o] !== 1; let say = 0, mx = 0, my = 0; for (let j = 1; j < B - 1; j++) for (let i = 1; i < B - 1; i++) { const o = j * B + i; if (dis(o) && dis(o - 1) && dis(o + 1) && dis(o - B) && dis(o + B)) { say++; mx += i; my += j; } }
      if (say > 3) { const a = (mx / say / B) * 2 - 1, b = (my / say / B) * 2 - 1, h = n.clone().addScaledVector(u, a).addScaledVector(v, b).normalize(); son.push(`${kad}/${ad}: ${say} px, yön ${h.toArray().map((q) => q.toFixed(2))}`); }
    }
  }
  console.log(d, process.argv[3] ?? '', uc.length, 'üçgen →', son.length ? 'BOŞLUK\n   ' + son.join('\n   ') : 'boşluk yok');
}
process.exit(0);
