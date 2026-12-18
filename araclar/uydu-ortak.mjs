// Uydu karoları (Bing aerial, z19 ≈ 0,23 m/piksel) ve oyun koordinatı dönüşümleri; mahalle araçlarının ortak parçası.
// Karolar ciktilar/mahalle/karo/<kaynak>/ altında saklanır (git'e girmez), bir kez indirilir.
import fs from 'node:fs';
import path from 'node:path';

export const KOK = path.join(import.meta.dirname, '..');
export const sharp = (await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/sharp/dist/index.cjs').href)).default;
const meta = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/meta.json'), 'utf8'));
export const latlon = (x, z) => [meta.lat0 - z / meta.mlat, meta.lon0 + x / meta.mlon];
export const xz = (lat, lon) => [(lon - meta.lon0) * meta.mlon, -(lat - meta.lat0) * meta.mlat];

const quadkey = (x, y, z) => { let q = ''; for (let i = z; i > 0; i--) { let d = 0; const m = 1 << (i - 1); if (x & m) d++; if (y & m) d += 2; q += d; } return q; };

// Oyun koordinatındaki kutunun (x0..x1, z0..z1) uydu mozaiği: { veri (RGB), W, H, px(x, z) → [sütun, satır] }
export async function mozaik(x0, z0, x1, z1, { kaynak = 'bing', Z = kaynak === 'esri' ? 18 : 19 } = {}) {
  const merc = (lat, lon) => { const n = 256 * 2 ** Z, s = Math.sin((lat * Math.PI) / 180); return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
  const [ax, ay] = merc(...latlon(x0, z0)), [bx, by] = merc(...latlon(x1, z1));
  const X0 = Math.floor(ax), Y0 = Math.floor(ay), W = Math.ceil(bx) - X0, H = Math.ceil(by) - Y0;
  const klasor = path.join(KOK, 'ciktilar/mahalle/karo', kaynak); fs.mkdirSync(klasor, { recursive: true });
  const url = (x, y) => kaynak === 'bing'
    ? `https://ecn.t${(x + y) % 4}.tiles.virtualearth.net/tiles/a${quadkey(x, y, Z)}.jpeg?g=14000`
    : `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${Z}/${y}/${x}`;
  async function karo(x, y) {
    const f = path.join(klasor, `${Z}-${x}-${y}.jpg`);
    if (fs.existsSync(f)) return fs.readFileSync(f);
    for (let d = 0; d < 4; d++) {
      try {
        const r = await fetch(url(x, y), { headers: { 'user-agent': 'Mozilla/5.0 (agridaoyun map compare)' }, signal: AbortSignal.timeout(30000) });
        if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(f, b); return b; }
      } catch {}
      await new Promise((c) => setTimeout(c, 1000 * (d + 1)));
    }
    return null;
  }
  const parcalar = [];
  for (let ty = Math.floor(Y0 / 256); ty <= Math.floor((Y0 + H) / 256); ty++)
    for (let tx = Math.floor(X0 / 256); tx <= Math.floor((X0 + W) / 256); tx++) {
      const b = await karo(tx, ty);
      if (b) parcalar.push({ input: await sharp(b).resize(256, 256).png().toBuffer(), left: tx * 256 - X0 + 512, top: ty * 256 - Y0 + 512 });
    }
  // sharp bir zincirde kırpmayı yerleştirmeden önce yapar: önce yerleştir, sonra ayrı adımda kırp
  const tuval = await sharp({ create: { width: W + 1024, height: H + 1024, channels: 3, background: '#202020' } }).composite(parcalar).png().toBuffer();
  const veri = await sharp(tuval).extract({ left: 512, top: 512, width: W, height: H }).removeAlpha().raw().toBuffer();
  const px = (x, z) => { const [u, v] = merc(...latlon(x, z)); return [u - X0, v - Y0]; };
  return { veri, W, H, px };
}

// Döndürülmüş görünüm: merkez (cx, cz), u ekseni açısı (derece, +x'ten +z'ye), yerel kutu [u0, v0, u1, v1] (m), ölçek s (piksel/m).
// Görüntüde sağ = +u, aşağı = +v. dunya(u, v) → [x, z]; yerel(x, z) → [u, v]; pik(u, v) → görüntü pikseli.
export function donuk(cx, cz, aci) {
  const a = (aci * Math.PI) / 180, U = [Math.cos(a), Math.sin(a)], V = [-Math.sin(a), Math.cos(a)];
  return {
    dunya: (u, v) => [cx + u * U[0] + v * V[0], cz + u * U[1] + v * V[1]],
    yerel: (x, z) => [(x - cx) * U[0] + (z - cz) * U[1], (x - cx) * V[0] + (z - cz) * V[1]],
  };
}
export async function donukGoruntu(cx, cz, aci, [u0, v0, u1, v1], s = 8, ayar = {}) {
  const D = donuk(cx, cz, aci), kose = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => D.dunya(u, v));
  const xs = kose.map((k) => k[0]), zs = kose.map((k) => k[1]);
  const M = await mozaik(Math.min(...xs) - 5, Math.min(...zs) - 5, Math.max(...xs) + 5, Math.max(...zs) + 5, ayar);
  const W = Math.round((u1 - u0) * s), H = Math.round((v1 - v0) * s), cikti = Buffer.alloc(W * H * 3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [x, z] = D.dunya(u0 + (i + 0.5) / s, v0 + (j + 0.5) / s), [fu, fv] = M.px(x, z);
    const a0 = Math.max(0, Math.min(M.W - 2, Math.floor(fu - 0.5))), b0 = Math.max(0, Math.min(M.H - 2, Math.floor(fv - 0.5)));
    const tu = Math.min(1, Math.max(0, fu - 0.5 - a0)), tv = Math.min(1, Math.max(0, fv - 0.5 - b0));
    for (let c = 0; c < 3; c++) {
      const p = (a, b) => M.veri[((b0 + b) * M.W + a0 + a) * 3 + c];
      cikti[(j * W + i) * 3 + c] = (p(0, 0) * (1 - tu) + p(1, 0) * tu) * (1 - tv) + (p(0, 1) * (1 - tu) + p(1, 1) * tu) * tv;
    }
  }
  const pik = (u, v) => [(u - u0) * s, (v - v0) * s];
  return { goruntu: await sharp(cikti, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), W, H, D, pik };
}
