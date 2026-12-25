// Tek evin çatısını uydudan okur (yöntem ve eşikler araclar/koy-cati.mjs ile aynı): renk = çatı içi piksellerin ortancası,
// biçim = yüzlerin parlaklık farkı (beşik / kırma / düz dam). catiOku(p, piksel(x,z) → [r,g,b] | null, piksel/m) → { cati, renk, malzeme }
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
function dikdortgen(p) {
  let en = null;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0); if (!en || A < en.A) en = { A, ux, uz, um: (u0 + u1) / 2, vm: (v0 + v1) / 2, a: (u1 - u0) / 2, b: (v1 - v0) / 2 };
  }
  if (!en) return null;
  if (en.b > en.a) { const { ux, uz } = en; Object.assign(en, { ux: -uz, uz: ux, um: en.vm, vm: -en.um, a: en.b, b: en.a }); }
  en.cx = en.um * en.ux - en.vm * en.uz; en.cz = en.um * en.uz + en.vm * en.ux; return en;
}
const ortanca = (L) => { const s = [...L].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }, renkOrta = (L) => [0, 1, 2].map((k) => ortanca(L.map((c) => c[k])));
const hsv = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d > 1e-6) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx]; };
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export default function catiOku(p, piksel, pm) {
  const rc = dikdortgen(p); if (!rc) return null; const adim = 1 / pm, hepsi = [], halka = [], bol = Array.from({ length: 6 }, () => [0, 0, 0]);
  for (let u = -rc.a + 0.5; u <= rc.a - 0.5; u += adim) for (let v = -rc.b + 0.5; v <= rc.b - 0.5; v += adim) {
    const x = rc.cx + rc.ux * u - rc.uz * v, z = rc.cz + rc.uz * u + rc.ux * v; if (!icinde(x, z, p)) continue; const c = piksel(x, z); if (!c) continue; hepsi.push(c); if (Math.abs(v) < 0.35) continue;
    const P = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2], uc = Math.abs(u) - Math.max(0, rc.a - rc.b) > Math.abs(v), k = uc ? 2 + (u > 0 ? 2 : 0) + (v < 0 ? 0 : 1) : v < 0 ? 0 : 1; bol[k][0]++; bol[k][1] += P; bol[k][2] += P * P;
  }
  if (hepsi.length < 12) return null;
  for (let u = -rc.a - 4; u <= rc.a + 4; u += adim * 2) for (let v = -rc.b - 4; v <= rc.b + 4; v += adim * 2) { if (Math.abs(u) < rc.a + 1.5 && Math.abs(v) < rc.b + 1.5) continue; const c = piksel(rc.cx + rc.ux * u - rc.uz * v, rc.cz + rc.uz * u + rc.ux * v); if (c) halka.push(c); }
  const renk = renkOrta(hepsi), zemin = halka.length ? renkOrta(halka) : renk, [h, s, v] = hsv(renk), zf = Math.hypot(renk[0] - zemin[0], renk[1] - zemin[1], renk[2] - zemin[2]);
  const malzeme = s > 0.32 && (h < 22 || h > 330) && v > 0.35 ? 'kirmizi' : s > 0.22 && h >= 185 && h <= 250 ? 'mavi' : s > 0.25 && h >= 75 && h <= 170 ? 'yesil' : v > 0.68 && s < 0.2 ? 'galvaniz' : s > 0.38 && h >= 15 && h < 40 && v < 0.7 ? 'pasli' : zf < 38 ? 'toprak' : 'gri';
  const sse = (G) => { let t = 0; for (const g of G) { let n = 0, a = 0, b = 0; for (const k of g) { n += bol[k][0]; a += bol[k][1]; b += bol[k][2]; } if (n) t += b - (a * a) / n; } return t; };
  const tek = sse([[0, 1, 2, 3, 4, 5]]) || 1, B = 1 - sse([[0, 2, 4], [1, 3, 5]]) / tek, K = 1 - sse([[0], [1], [2, 3], [4, 5]]) / tek, sac = !['toprak', 'gri'].includes(malzeme), en = Math.max(B, K);
  const cati = !sac && en < 0.55 ? 'flat' : sac && en < 0.2 ? 'gabled' : bol[2][0] + bol[3][0] > 15 && bol[4][0] + bol[5][0] > 15 && K > B + 0.06 ? 'hipped' : 'gabled';
  const ort = (renk[0] + renk[1] + renk[2]) / 3, dk = ['kirmizi', 'mavi', 'yesil', 'pasli'].includes(malzeme) ? 1.12 : 1; // uydu rengi oyunun paletinden ~0,72 kat açık
  return { malzeme, cati, renk: hex(renk.map((c) => (ort + (c - ort) * dk) * 0.72)) };
}
