// Kasaba girişi (batı): bölünmüş yolların orta refüjüne aydınlatma direği ve tel çit, girişteki iki mavi levha.
// Kaynak: kullanıcının 2026-12-22 videosu (ciktilar/merkez/gercek/video3, ilk yarı):
//   - Ağrı yönünden gelen bölünmüş yolda, sağda iki ayaklı "DOĞUBAYAZIT" levhası. Videodaki yer haritanın dışında kalıyor olabilir;
//     oyunda Ağrı Cd.'nin haritadaki batı ucuna konur.
//   - Çevre Yolu'nda, refüjde "Hız Sınırı Bölgesi 50" levhası, yanında yeşil tel çit ve direkler. Yer: Ağrı Dağı yolun tam ucunda görünüyor
//     (zirve 51–52°, videoda ~1° sağda); bu açı yalnız Çevre Yolu'nun batı ucunda var (53,4°).
// Direkler sokak.js'in direk ağına katılır (yeni çizim yok); levha ve çit tek ağ, tek çizim. Yollar sehir.json'da iki ayrı tek yön.
import * as THREE from './lib/three.module.js';

const DIREK_ARA = 36, DIREK_BOY = 1.5, CIT_BOY = 1.35, CIT_PANEL = 2.5;
const BATI = -5380; // bölünmüş kesimin doğu sınırı (x)
const PAY = { direk: 0.9, cit: 1.5 }; // yol kenarından refüjün içine (m)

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
const YOLLAR = ['Ağrı Cd.', 'Doğubayazıt Çevre Yolu'];
// refüjün eni: solda karşı kolun kenarına kadar (m); 40 m içinde yoksa ya da 2 m'den darsa 0
function refujEni(P, karsi) {
  const yakin = karsi.dar(solda(P, 0.5), solda(P, 40)); // yalnız ışının geçebileceği parçalar (sonuç aynı)
  for (let d = 0.5; d <= 40; d += 0.25) { const [x, z] = solda(P, d); if (yakin(x, z)) return d >= 2 ? d : 0; }
  return 0;
}
const karsiKol = (liste, kol) => {
  const parca = [];
  for (const k of liste) if (k !== kol && k.dogu !== kol.dogu) for (let i = 2; i < k.p.length; i += 2) parca.push([k.p[i - 2], k.p[i - 1], k.p[i], k.p[i + 1], k.g / 2]);
  const icinde = (L) => (x, z) => L.some(([ax, az, bx, bz, r]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z) < r; });
  return { dar: ([px, pz], [qx, qz]) => { // p → q ışınının kutusuna r'den yakın olmayan parça elenir
    const x0 = Math.min(px, qx) - 0.01, x1 = Math.max(px, qx) + 0.01, z0 = Math.min(pz, qz) - 0.01, z1 = Math.max(pz, qz) + 0.01;
    return icinde(parca.filter(([ax, az, bx, bz, r]) => Math.min(ax, bx) - r <= x1 && Math.max(ax, bx) + r >= x0 && Math.min(az, bz) - r <= z1 && Math.max(az, bz) + r >= z0));
  } };
};

// sokak.js direk ağına eklenecek örnekler: [x, y, z, dönüş, ölçek x, y, z]; bos(x, z, pay): orada yol ya da bina yok mu
export function girisDirekleri(sehir, zemin, bos) {
  const out = [];
  for (const ad of YOLLAR) {
    const liste = kollar(sehir, ad);
    for (const kol of liste) {
      const karsi = karsiKol(liste, kol);
      for (const P of gez(kol, DIREK_ARA, kol.dogu ? 10 : 10 + DIREK_ARA / 2)) { // iki sıra şaşırtmalı
        const en = P.x > BATI ? 0 : refujEni(P, karsi); if (!en) continue;
        const [x, z] = solda(P, Math.min(PAY.direk, en / 2)); if (!bos(x, z, 0.4)) continue;
        out.push([x, zemin.y(x, z) - 0.05, z, Math.atan2(-P.tz, P.tx), 1, DIREK_BOY, 1.7]); // kol yola uzanır
      }
    }
  }
  return out;
}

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

// direkler: girisDirekleri'nin sonucu (levha bir direğin hemen önüne konur, direk yazıyı kapatmaz); malzemeYap(map): üslubun malzemesi (alphaTest'li, iki yüzlü)
export function girisYoluAgi(sehir, zemin, bos, direkler, malzemeYap) {
  if (typeof document === 'undefined') return null;
  const P = [], N = [], U = [], I = [], { t, R } = atlas();
  const yuz = (a, b, y0a, y1a, y0b, y1b, [u0, v0, u1, v1], n) => { // a → b dışarıdan bakana soldan sağa
    const k = P.length / 3; P.push(a[0], y0a, a[1], b[0], y0b, b[1], b[0], y1b, b[1], a[0], y1a, a[1]);
    for (let i = 0; i < 4; i++) N.push(n[0], n[1] ?? 0, n[2]); U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  // iki ayaklı levha: ortası (x, z), gelen sürücüye (−t) bakar
  const levha = (x, z, tx, tz, en, boy, alt, uv) => {
    const y = zemin.y(x, z), n = [-tx, 0, -tz], s = [-tz, tx], q = (a, d) => [x + s[0] * a - tx * d, z + s[1] * a - tz * d]; // a: sürücünün sağına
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
  { // "Hız Sınırı Bölgesi": Çevre Yolu'nun Ağrı Dağı'na bakan batı kesimi, refüjde (çitin arkasında)
    const liste = kollar(sehir, 'Doğubayazıt Çevre Yolu'), kol = liste.filter((k) => k.dogu).sort((a, b) => a.p[0] - b.p[0])[0];
    const karsi = kol && karsiKol(liste, kol);
    if (kol) for (const p of gez(kol, 0.5, 120)) { const en = refujEni(p, karsi), [x, z] = solda(p, en ? Math.min(PAY.cit + 1.5, en / 2 + 0.25) : 3); 
      const direkArkada = direkler.some(([dx, , dz]) => { const ileri = (dx - x) * p.tx + (dz - z) * p.tz; return ileri > 0.6 && ileri < 1.6 && Math.hypot(dx - x, dz - z) < 2.5; });
      if (!en || !direkArkada || !bos(x, z, 0.7)) continue; yerler.hiz = [x, z]; levha(x, z, p.tx, p.tz, 2, 1.94, 2.1, R.hiz); break; }
    for (const k of liste.filter((q) => q.dogu)) {
      const karsi = karsiKol(liste, k);
      for (const p of gez(k, CIT_PANEL)) {
        const en = p.x > BATI ? 0 : refujEni(p, karsi); if (!en) continue;
        const uc = (y) => solda({ ...p, x: p.x + (p.tx * CIT_PANEL * y) / 2, z: p.z + (p.tz * CIT_PANEL * y) / 2 }, Math.min(PAY.cit, en * 0.38)), a = uc(-1), b = uc(1);
        if (!bos(a[0], a[1], 0.5) || !bos(b[0], b[1], 0.5)) continue;
        const ya = zemin.y(a[0], a[1]), yb = zemin.y(b[0], b[1]); yuz(a, b, ya - 0.03, ya + CIT_BOY, yb - 0.03, yb + CIT_BOY, R.cit, [-p.tz, 0, p.tx]);
      }
    }
  }
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, malzemeYap(t)); m.name = 'giris_yolu'; m.receiveShadow = true; m.userData.yerler = yerler;
  return m;
}
