// Bölünmüş yolun iki kolu haritada ayrı çizgi; bazı ilçe verisinde (Doğubayazıt) tek yön bilgisi (ty) yazılmamıştı: çizgiler, trafik ve yol tarifi iki yönlü sanıyordu.
// Karşı kolu solunda (6–40 m) giden ana yola "ty":1 yazar. Köşe sırası zaten gidiş yönü (ters giden varsa yazmaz, bildirir). Dosyanın biçimi değişmez.
//   node araclar/anayol-tekyon.mjs            yalnız sayar (bütün ilçeler)
//   node araclar/anayol-tekyon.mjs yaz        Doğubayazıt verisine yazar
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..', 'ornek/veri'), yaz = process.argv[2] === 'yaz', SH = 40;
const ilceler = ['', ...fs.readdirSync(KOK, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(KOK, d.name, 'koyler.json'))).map((d) => d.name)];
for (const il of ilceler) {
  const dosya = path.join(KOK, il, 'koyler.json'), ham = fs.readFileSync(dosya, 'utf8'), v = JSON.parse(ham), Y = v.yollar.filter((y) => y.tur === 'ana'), K = new Map();
  for (const y of Y) for (let i = 1; i < y.n.length; i++) {
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], s = { ax, az, bx, bz, y };
    for (let a = Math.floor(Math.min(ax, bx) / SH); a <= Math.floor(Math.max(ax, bx) / SH); a++) for (let c = Math.floor(Math.min(az, bz) / SH); c <= Math.floor(Math.max(az, bz) / SH); c++) { const k = a + ',' + c; (K.get(k) ?? K.set(k, []).get(k)).push(s); }
  }
  let ty = 0, eksik = 0, ters = 0, cift = 0, yeni = ham;
  for (const y of Y) {
    let n = 0, sol = 0, sag = 0, boy = 0;
    for (let i = 1; i < y.n.length; i++) {
      const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.1) continue; boy += L / 1000; const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let q = Math.min(10, L / 2); q < L; q += 20) {
        n++; const x = ax + tx * q, z = az + tz * q; let l = false, r = false;
        for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const s of K.get(Math.floor(x / SH) + a + ',' + (Math.floor(z / SH) + c)) ?? []) {
          if (s.y === y) continue; const ex = s.bx - s.ax, ez = s.bz - s.az, e2 = ex * ex + ez * ez || 1; if ((ex * tx + ez * tz) / Math.sqrt(e2) > -0.85) continue;
          const t = ((x - s.ax) * ex + (z - s.az) * ez) / e2; if (t < 0 || t > 1) continue; const o = -tz * (s.ax + ex * t - x) + tx * (s.az + ez * t - z); if (Math.abs(o) > 6 && Math.abs(o) < 40) o < 0 ? (l = true) : (r = true);
        }
        sol += l; sag += r;
      }
    }
    if (y.ty) ty += boy; else if (sol >= n * 0.7) { eksik += boy; if (yaz && !il) { const eski = JSON.stringify(y); if (yeni.split(eski).length !== 2) throw new Error('kayıt tek değil: ' + eski.slice(0, 80)); const { n: N, ...g } = y; yeni = yeni.replace(eski, () => JSON.stringify({ ...g, ty: 1, n: N })); } } else if (sag >= n * 0.7) ters += boy; else cift += boy;
  }
  console.log((il || 'dogubayazit').padEnd(12), `tek yön yazılı ${ty.toFixed(1)} km · yazılmamış ${eksik.toFixed(1)} km · ters ${ters.toFixed(1)} km · iki yönlü ${cift.toFixed(1)} km`);
  if (yeni !== ham) { fs.writeFileSync(dosya, yeni); const w = JSON.parse(yeni); if (w.yollar.length !== v.yollar.length || w.yollar.some((y, i) => JSON.stringify(y.n) !== JSON.stringify(v.yollar[i].n))) throw new Error('yazım bozuk'); console.log('  yazıldı:', path.relative(process.cwd(), dosya)); }
}
