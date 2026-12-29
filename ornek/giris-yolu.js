// Kasaba girişi (batı): çevre yolunun batı ucundaki refüje yeşil tel çit, girişteki iki mavi levha. Refüjlerin kendisi, direkleri ve ağaçları cevre-yolu.js'te.
// Kaynak: kullanıcının 2026-12-22 videosu (ciktilar/merkez/gercek/video3, ilk yarı):
//   - Ağrı yönünden gelen bölünmüş yolda, sağda iki ayaklı "DOĞUBAYAZIT" levhası. Videodaki yer haritanın dışında kalıyor olabilir;
//     oyunda Ağrı Cd.'nin haritadaki batı ucuna konur.
//   - Çevre Yolu'nda, refüjde "Hız Sınırı Bölgesi 50" levhası, yanında yeşil tel çit ve direkler. Yer: Ağrı Dağı yolun tam ucunda görünüyor
//     (zirve 51–52°, videoda ~1° sağda); bu açı yalnız Çevre Yolu'nun batı ucunda var (53,4°).
// Levha ve çit tek ağ, tek çizim. Yollar sehir.json'da iki ayrı tek yön.
import * as THREE from './lib/three.module.js';

const CIT_BOY = 1.35, CIT_PANEL = 2.5, CIT = [-7290, -6500]; // çit yalnız bu x aralığında (doğu ucu tahmin)
const BATI = -5380; // bölünmüş kesimin doğu sınırı (x)

// doğuya giden kol: sağdan akış, refüj solda. Gidiş yönünde noktalar { x, z, tx, tz, g }, adım metrede bir
function kollar(sehir, ad) {
  const out = [];
  for (const y of sehir?.yollar ?? []) {
    if (y.ad !== ad || !(y.p?.length >= 4)) continue;
    const n = y.p.length, dogu = y.p[n - 2] > y.p[0];
    if (Math.min(y.p[0], y.p[n - 2]) > BATI || Math.abs(y.p[n - 2] - y.p[0]) < 60) continue;
    out.push({ p: y.p, g: y.g, dogu });
  }
  return out;
}
function* gez(kol, adim, bas = adim / 2) {
  let kalan = bas;
  for (let i = 2; i < kol.p.length; i += 2) {
    const ax = kol.p[i - 2], az = kol.p[i - 1], dx = kol.p[i] - ax, dz = kol.p[i + 1] - az, L = Math.hypot(dx, dz);
    if (L < 0.01) continue;
    for (; kalan <= L; kalan += adim) yield { x: ax + (dx * kalan) / L, z: az + (dz * kalan) / L, tx: dx / L, tz: dz / L, g: kol.g };
    kalan -= L;
  }
}
// gidiş yönünün solunda, yol kenarından d metre içeride
const solda = (P, d) => [P.x + P.tz * (P.g / 2 + d), P.z - P.tx * (P.g / 2 + d)];
// sokak.js direk ağına eklenecek örnekler: artık yok (eski iki sıra tek kollu direğin yerine refüjün ortasında çift kollular var: cevre-yolu.js)
export const girisDirekleri = () => [];

// ---- levha ve çit: 1024 × 512 atlas; tel çit saydam pikselli ----
function atlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d'), MAVI = '#1450a8', R = {};
  const levha = (ad, x, y, w, h) => { // mavi zemin, beyaz iç çerçeve
    R[ad] = [x / 1024, 1 - (y + h) / 512, (x + w) / 1024, 1 - y / 512];
    g.fillStyle = MAVI; g.fillRect(x, y, w, h); g.strokeStyle = '#f4f6f8'; g.lineWidth = 6; g.strokeRect(x + 9, y + 9, w - 18, h - 18);
  };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const yaz = (s, x, y, en, px, renk = '#f7f8fa') => { g.font = `bold ${px}px Arial, Helvetica, sans-serif`; const o = g.measureText(s).width; if (o > en) g.font = `bold ${(px * en) / o}px Arial, Helvetica, sans-serif`; g.fillStyle = renk; g.fillText(s, x, y); };
  levha('ad', 0, 0, 640, 190); yaz('DOĞUBAYAZIT', 320, 99, 570, 104);
  levha('hiz', 650, 0, 340, 330); yaz('Hız Sınırı', 820, 58, 290, 58); yaz('Bölgesi', 820, 122, 290, 58);
  g.beginPath(); g.arc(820, 232, 72, 0, 7); g.fillStyle = '#d3202a'; g.fill(); g.beginPath(); g.arc(820, 232, 56, 0, 7); g.fillStyle = '#f7f8fa'; g.fill(); yaz('50', 820, 237, 90, 78, '#17191c');
  R.direk = [0.004, 1 - 230 / 512, 0.02, 1 - 210 / 512]; g.fillStyle = '#9aa0a4'; g.fillRect(0, 200, 40, 40);
  // tel çit paneli: 512 × 270 (2,5 × 1,35 m); direk, üst ve alt boru, göz göz tel
  const cx = 60, cy = 236, cw = 512, ch = 270; g.strokeStyle = '#2f6b4a'; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i <= 20; i++) { const x = cx + (i * cw) / 20; g.moveTo(x, cy + 6); g.lineTo(x, cy + ch); }
  for (let j = 0; j <= 7; j++) { const y = cy + 8 + (j * (ch - 14)) / 7; g.moveTo(cx, y); g.lineTo(cx + cw, y); }
  g.stroke(); g.fillStyle = '#25583c'; g.fillRect(cx, cy, 14, ch); g.fillRect(cx, cy + 4, cw, 8);
  R.cit = [cx / 1024, 1 - (cy + ch) / 512, (cx + cw) / 1024, 1 - cy / 512];
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { t, R };
}

// malzemeYap(map): üslubun malzemesi (alphaTest'li, iki yüzlü). Refüj yoksa (sehir.darRefujBos) yalnız "DOĞUBAYAZIT" levhası kurulur
export function girisYoluAgi(sehir, zemin, bos, direkler, malzemeYap) {
  if (typeof document === 'undefined') return null;
  const P = [], N = [], U = [], I = [], { t, R } = atlas();
  const yuz = (a, b, y0a, y1a, y0b, y1b, [u0, v0, u1, v1], n) => { // a → b dışarıdan bakana soldan sağa
    const k = P.length / 3; P.push(a[0], y0a, a[1], b[0], y0b, b[1], b[0], y1b, b[1], a[0], y1a, a[1]);
    for (let i = 0; i < 4; i++) N.push(n[0], n[1] ?? 0, n[2]); U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  // iki ayaklı levha: ortası (x, z), gelen sürücüye (−t) bakar
  const levha = (x, z, tx, tz, en, boy, alt, uv, y = zemin.y(x, z)) => {
    const n = [-tx, 0, -tz], s = [-tz, tx], q = (a, d) => [x + s[0] * a - tx * d, z + s[1] * a - tz * d]; // a: sürücünün sağına
    yuz(q(-en / 2, 0.06), q(en / 2, 0.06), y + alt, y + alt + boy, y + alt, y + alt + boy, uv, n);
    yuz(q(en / 2, 0.03), q(-en / 2, 0.03), y + alt, y + alt + boy, y + alt, y + alt + boy, R.direk, [tx, 0, tz]);
    for (const a of [-en * 0.32, en * 0.32]) for (const [k0, k1, m] of [[[-0.05, 0.02], [0.05, 0.02], n], [[0.05, 0.02], [0.05, -0.08], [s[0], 0, s[1]]], [[0.05, -0.08], [-0.05, -0.08], [tx, 0, tz]], [[-0.05, -0.08], [-0.05, 0.02], [-s[0], 0, -s[1]]]])
      yuz(q(a + k0[0], k0[1]), q(a + k1[0], k1[1]), y - 0.5, y + alt + boy - 0.05, y - 0.5, y + alt + boy - 0.05, R.direk, m);
  };
  const yerler = {};
  { // "DOĞUBAYAZIT": Ağrı Cd.'nin haritadaki batı ucundan 90 m sonra, sağda
    const kol = kollar(sehir, 'Ağrı Cd.').filter((k) => k.dogu).sort((a, b) => a.p[0] - b.p[0])[0];
    if (kol) for (const p of gez(kol, 4, 90)) { const [x, z] = solda({ ...p, g: -p.g }, -3.8); if (!bos(x, z, 1)) continue; yerler.ad = [x, z]; levha(x, z, p.tx, p.tz, 3.2, 0.95, 2, R.ad); break; }
  }
  const bosMu = sehir.darRefujBos, kot = (x, z) => sehir.refujKot?.(x, z, zemin) ?? zemin.y(x, z);
  if (bosMu) for (const k of kollar(sehir, 'Doğubayazıt Çevre Yolu').filter((q) => q.dogu)) {
    // "Hız Sınırı Bölgesi": Çevre Yolu'nun Ağrı Dağı'na bakan batı kesiminde, refüjün ortasında, bir direğin hemen önünde (direk yazıyı kapatmaz)
    if (!yerler.hiz && k.p[0] < -7000) for (const p of gez(k, 0.5, 120)) {
      const d = (sehir.refujDirek ?? []).find(([x, z]) => Math.abs((x - p.x) * p.tx + (z - p.z) * p.tz) < 0.3 && Math.hypot(x - p.x, z - p.z) < 14); if (!d) continue;
      const x = d[0] - p.tx * 1.1, z = d[1] - p.tz * 1.1; if (!bosMu(x, z)) continue; yerler.hiz = [x, z]; levha(x, z, p.tx, p.tz, 2, 1.94, 2.1, R.hiz, kot(x, z)); break;
    }
    // çit: refüjün üstünde, bordürden 1,1 m içeride (direkler ve fidanlar ortada)
    for (const p of gez(k, CIT_PANEL)) {
      if (p.x < CIT[0] || p.x > CIT[1]) continue; let d = 0; while (d < 6 && !bosMu(...solda(p, d))) d += 0.1; if (d >= 6 || !bosMu(...solda(p, d + 2.6))) continue;
      const uc = (y) => solda({ ...p, x: p.x + (p.tx * CIT_PANEL * y) / 2, z: p.z + (p.tz * CIT_PANEL * y) / 2 }, d + 1.1), a = uc(-1), b = uc(1); if (!bosMu(...a) || !bosMu(...b)) continue;
      const ya = kot(...a), yb = kot(...b); yuz(a, b, ya - 0.03, ya + CIT_BOY, yb - 0.03, yb + CIT_BOY, R.cit, [-p.tz, 0, p.tx]);
    }
  }
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, malzemeYap(t)); m.name = 'giris_yolu'; m.receiveShadow = true; m.userData.yerler = yerler;
  return m;
}
