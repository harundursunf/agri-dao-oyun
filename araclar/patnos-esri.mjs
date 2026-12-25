// Patnos'ın ikinci uydu kaynağı (Esri World Imagery): videolarda olup Bing'de olmayan yapıların yerini ölçmek için.
//   node araclar/patnos-esri.mjs tarih x,z …                      görüntünün çekim tarihi
//   node araclar/patnos-esri.mjs kare x0 z0 x1 z1 [Z] çıktı.jpg   kareyi çiz (100 m ızgara)
// Karolar ciktilar/mahalle/karo/esri/ altında; git'e girmez, oyuna konmaz. Sunucu reddederse durur.
import fs from 'node:fs';
import path from 'node:path';
import { sharp, KOK } from './uydu-ortak.mjs';
const LAT0 = 39.234, LON0 = 42.861, MLAT = 111020, MLON = 86340;
const latlon = (x, z) => [LAT0 - z / MLAT, LON0 + x / MLON];
const S = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer';
const al = async (u) => { const r = await fetch(u, { headers: { 'user-agent': 'osm-extract/1.0' }, signal: AbortSignal.timeout(30000) }); if (!r.ok) { console.error('SUNUCU', r.status, u.slice(0, 120)); process.exit(1); } return r; };
const [kom, ...a] = process.argv.slice(2);
if (kom === 'tarih') {
  for (const p of a) {
    const [x, z] = p.split(',').map(Number), [la, lo] = latlon(x, z), e = 0.002;
    const j = await (await al(`${S}/identify?f=json&geometry=${lo},${la}&geometryType=esriGeometryPoint&sr=4326&layers=all&tolerance=1&mapExtent=${lo - e},${la - e},${lo + e},${la + e}&imageDisplay=800,800,96&returnGeometry=false`)).json();
    for (const r of (j.results ?? []).filter((r) => r.layerName === "World Imagery")) console.log(p, r.layerName, JSON.stringify(r.attributes).slice(0, 420));
    if (!j.results?.length) console.log(p, 'bilgi yok', JSON.stringify(j).slice(0, 200));
  }
} else if (kom === 'kare') {
  const [x0, z0, x1, z1] = a.slice(0, 4).map(Number), Z = a.length > 5 ? +a[4] : 18, cik = a.at(-1), n = 256 * 2 ** Z;
  const m = (x, z) => { const [la, lo] = latlon(x, z), s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
  const [ax, ay] = m(x0, z0), [bx, by] = m(x1, z1), X0 = Math.floor(ax), Y0 = Math.floor(ay), W = Math.ceil(bx) - X0, H = Math.ceil(by) - Y0;
  const kl = path.join(KOK, 'ciktilar/mahalle/karo/esri'); fs.mkdirSync(kl, { recursive: true });
  const P = []; let yeni = 0;
  for (let ty = Math.floor(Y0 / 256); ty <= Math.floor((Y0 + H) / 256); ty++) for (let tx = Math.floor(X0 / 256); tx <= Math.floor((X0 + W) / 256); tx++) {
    const f = path.join(kl, `${Z}-${tx}-${ty}.jpg`);
    if (!fs.existsSync(f)) { fs.writeFileSync(f, Buffer.from(await (await al(`${S}/tile/${Z}/${ty}/${tx}`)).arrayBuffer())); yeni++; await new Promise((c) => setTimeout(c, 60)); }
    P.push({ input: await sharp(f).png().toBuffer(), left: tx * 256 - X0 + 512, top: ty * 256 - Y0 + 512 });
  }
  const cz = [];
  for (let x = Math.ceil(x0 / 100) * 100; x < x1; x += 100) { const u = m(x, z0)[0] - X0; cz.push(`<path d="M${u} 0V${H}"/><text x="${u + 2}" y="11">${x}</text>`); }
  for (let z = Math.ceil(z0 / 100) * 100; z < z1; z += 100) { const v = m(x0, z)[1] - Y0; cz.push(`<path d="M0 ${v}H${W}"/><text x="2" y="${v - 2}">${z}</text>`); }
  const svg = Buffer.from(`<svg width="${W}" height="${H}"><g stroke="#fff" stroke-opacity=".35" fill="#ff0" font-size="11" font-family="Arial">${cz.join('')}</g></svg>`);
  const t = await sharp({ create: { width: W + 1024, height: H + 1024, channels: 3, background: '#202020' } }).composite(P).png().toBuffer();
  await sharp(await sharp(t).extract({ left: 512, top: 512, width: W, height: H }).png().toBuffer()).composite([{ input: svg }]).jpeg({ quality: 90 }).toFile(cik);
  console.log(cik, W, H, 'karo', P.length, 'yeni', yeni);
}
