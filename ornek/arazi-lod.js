// Telefonda arazi ayrıntı kademeleri (LOD). Kasaba arazisi (16 m, ~424 bin üçgen) ve kaba arazi (200 m, ~268 bin üçgen) tek parça
// olarak her karede tamamı çiziliyordu. Burada ağ karelere bölünür; her kare kameraya uzaklığına göre 1, 2, 4 ya da 8 hücrede bir
// köşeyle (seyreltilmiş) çizilir. Seyreltmenin yüksekliği değiştirdiği en büyük miktar (m) önceden ölçülür; o kademe ancak bu fark
// ekranda ~1 pikselden küçük kalacak kadar uzaktaysa seçilir (hata ≤ mesafe × oran). Kameranın 300 m yakını hep tam ayrıntılıdır
// (araç ve yaya, fizik ızgarasıyla aynı üçgenlerin üstünde durur). Karelerin dış kenarları her kademede tam ayrıntılı kalır
// (kenara değen iri hücreler kenar köşelerine yelpaze gibi bağlanır), bu yüzden komşu kareler farklı kademede olsa da arada yarık
// açılmaz. Köşe verisi değişmez, paylaşılır: yalnız çizim dizini (index) yeniden yazılır ve tek çizim çağrısı kalır. Kamera 30 m
// yer değiştirdiğinde kademeler yeniden seçilir; değişen olursa dizin baştan yazılıp ekran kartına yalnız kullanılan kısmı gönderilir.
// Köşe yükseklikleri sonradan değişirse (koyler.js kaba araziyi köy karolarının altında alçaltır) hata ölçüsü ve normaller yenilenir.

export function araziLodKur(mesh, { nx, nz, kare = 64, adimlar = [1, 2, 4, 8], yakin = 300, oran = 0.0016, etek = false, adimM = 30 } = {}) {
  const g = mesh?.geometry, idx = g?.index;
  if (!idx || !(idx.array instanceof Uint32Array)) return null;
  const ANA = (nx - 1) * (nz - 1) * 6;
  if (idx.count < ANA) return null; // delikli ağ (dağ, meteor) desteklenmez
  const delik = mesh.userData.delik ?? null; // kasaba-oyuk.js: göz başına 1, dere yatağının deldiği göz (yerine ayrı ağ oturur); tam ayrıntıda atlanır, iri kademede üstü kapanır
  const A = idx.array, P = g.attributes.position.array;
  const duvarI = idx.count > ANA ? A.slice(ANA, idx.count) : null; // dış kenar eteği (araziOlustur duvar): hep çizilir

  const kord = (c0, w, s) => { const r = []; for (let c = c0; c < c0 + w; c += s) r.push(c); r.push(c0 + w); return r; };
  const kareler = [];
  for (let cj = 0; cj < nz - 1; cj += kare) for (let ci = 0; ci < nx - 1; ci += kare) {
    const cw = Math.min(kare, nx - 1 - ci), ch = Math.min(kare, nz - 1 - cj);
    // iri kademe karede her yönde en az iki hücre ister (kenar hücresinin yelpaze köşesi iç tarafta kalsın)
    const kad = adimlar.filter((s) => s === 1 || (Math.ceil(cw / s) >= 2 && Math.ceil(ch / s) >= 2));
    let del = false; if (delik) for (let j = cj; j < cj + ch && !del; j++) for (let i = ci; i < ci + cw; i++) if (delik[j * (nx - 1) + i]) { del = true; break; }
    kareler.push({ ci, cj, cw, ch, kad, hata: null, kutu: null, L: -1, bellek: [], del });
  }

  // kare kutusu ve kademe başına en büyük yükseklik farkı (iri hücrenin iki üçgeniyle aradeğerleme, araziOlustur ile aynı köşegen)
  const olc = (t) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let j = t.cj; j <= t.cj + t.ch; j++) for (let i = t.ci; i <= t.ci + t.cw; i++) {
      const k = (j * nx + i) * 3, x = P[k], y = P[k + 1], z = P[k + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    t.kutu = [x0, y0, z0, x1, y1, z1];
    t.hata = t.kad.map((s) => {
      if (s === 1) return 0;
      const xs = kord(t.ci, t.cw, s), zs = kord(t.cj, t.ch, s);
      let en = 0;
      for (let l = 0; l < zs.length - 1; l++) for (let k = 0; k < xs.length - 1; k++) {
        const i0 = xs[k], i1 = xs[k + 1], j0 = zs[l], j1 = zs[l + 1];
        if (etek && (i0 === 0 || j0 === 0 || i1 === nx - 1 || j1 === nz - 1)) continue; // ufuk eteği (1500 m aşağı) ölçülmez
        const ya = P[(j0 * nx + i0) * 3 + 1], yb = P[(j0 * nx + i1) * 3 + 1], yc = P[(j1 * nx + i0) * 3 + 1], yd = P[(j1 * nx + i1) * 3 + 1];
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const u = (i - i0) / (i1 - i0), v = (j - j0) / (j1 - j0);
          const y = u + v <= 1 ? ya + u * (yb - ya) + v * (yc - ya) : yd + (1 - u) * (yc - yd) + (1 - v) * (yb - yd);
          const f = Math.abs(P[(j * nx + i) * 3 + 1] - y);
          if (f > en) en = f;
        }
      }
      return en;
    });
  };

  // kademe s için kare dizini. s = 1: özgün ağın aynısı. s > 1: iç hücreler iki üçgen; kenara değen hücrelerde kenar tam
  // ayrıntılı, hücre iki kenarı da iç tarafta olan köşesinden yelpazeyle üçgenlenir. Üçgen yönü (ızgara düzleminde) yukarı bakar.
  const uret = (t, s, D, w) => {
    const xs = kord(t.ci, t.cw, s), zs = kord(t.cj, t.ch, s), K = xs.length - 1, M = zs.length - 1;
    const uc = (a, b, c) => {
      const ia = a % nx, ja = (a - ia) / nx, ib = b % nx, jb = (b - ib) / nx, ic = c % nx, jc = (c - ic) / nx;
      const cr = (ib - ia) * (jc - ja) - (jb - ja) * (ic - ia);
      if (cr === 0) return;
      D[w++] = a; if (cr < 0) { D[w++] = b; D[w++] = c; } else { D[w++] = c; D[w++] = b; }
    };
    const p = [];
    for (let l = 0; l < M; l++) for (let k = 0; k < K; k++) {
      const i0 = xs[k], i1 = xs[k + 1], j0 = zs[l], j1 = zs[l + 1];
      const a = j0 * nx + i0, b = j0 * nx + i1, c = j1 * nx + i0, d = j1 * nx + i1;
      const ust = s > 1 && l === 0, alt = s > 1 && l === M - 1, sol = s > 1 && k === 0, sag = s > 1 && k === K - 1;
      if (!ust && !alt && !sol && !sag) { D[w++] = a; D[w++] = c; D[w++] = b; D[w++] = b; D[w++] = c; D[w++] = d; continue; }
      p.length = 0; // çevre: üst (a→b), sağ (b→d), alt (d→c), sol (c→a)
      if (ust) for (let i = i0; i < i1; i++) p.push(j0 * nx + i); else p.push(a);
      if (sag) for (let j = j0; j < j1; j++) p.push(j * nx + i1); else p.push(b);
      if (alt) for (let i = i1; i > i0; i--) p.push(j1 * nx + i); else p.push(d);
      if (sol) for (let j = j1; j > j0; j--) p.push(j * nx + i0); else p.push(c);
      const C = !ust && !sol ? a : !ust && !sag ? b : !alt && !sag ? d : c, n = p.length, q = p.indexOf(C);
      for (let m = 1; m < n - 1; m++) uc(C, p[(q + m) % n], p[(q + m + 1) % n]);
    }
    return w;
  };
  // tam ayrıntı (özgün ağın aynısı) saklanmaz (bellek), her seferinde sıkı bir döngüyle yazılır
  const uret1 = (t, D, w, atla = false) => {
    if (atla && t.del) { for (let j = t.cj; j < t.cj + t.ch; j++) for (let i = t.ci; i < t.ci + t.cw; i++) { if (delik[j * (nx - 1) + i]) continue; const a = j * nx + i, c = a + nx; D[w] = a; D[w + 1] = c; D[w + 2] = a + 1; D[w + 3] = a + 1; D[w + 4] = c; D[w + 5] = c + 1; w += 6; } return w; }
    for (let j = t.cj, j1 = t.cj + t.ch; j < j1; j++) {
      let a = j * nx + t.ci;
      for (const son = a + t.cw; a < son; a++) { const c = a + nx; D[w] = a; D[w + 1] = c; D[w + 2] = a + 1; D[w + 3] = a + 1; D[w + 4] = c; D[w + 5] = c + 1; w += 6; }
    }
    return w;
  };
  // iri kademe dizinleri kare ölçülürken bir kez üretilip saklanır (yükseklikten bağımsız; kasabada ~2 MB, kaba arazide ~1 MB)
  const tampon = new Uint32Array(kare * kare * 6);
  const hazirla = (t) => { for (let q = 1; q < t.kad.length; q++) if (!t.bellek[q]) t.bellek[q] = tampon.slice(0, uret(t, t.kad[q], tampon, 0)); };
  const yaz = (t, w) => {
    if (t.L === 0) return uret1(t, A, w, true);
    const D = t.bellek[t.L];
    A.set(D, w);
    return w + D.length;
  };

  const sec = (t, cx, cy, cz) => {
    const [x0, y0, z0, x1, y1, z1] = t.kutu;
    const d = Math.hypot(Math.max(x0 - cx, 0, cx - x1), Math.max(y0 - cy, 0, cy - y1), Math.max(z0 - cz, 0, cz - z1));
    if (d < (t.del ? yakin * 3 : yakin)) return 0; // yatak 900 m'ye kadar kapanmaz
    let L = 0;
    for (let q = 1; q < t.kad.length && t.hata[q] <= d * ora; q++) L = q;
    return L;
  };

  // Normaller hep özgün (tam) üçgenlerle hesaplanır: three.js'in computeVertexNormals'ı o anki seyrek dizini kullanırdı (seyrek karelerin
  // kullanılmayan köşeleri sıfır normalle kalır, kare yakına gelince kararırdı). koyler.js kaba araziyi alçaltınca bunu çağırır.
  const kenar = [];
  if (duvarI) { // araziOlustur'daki etek köşe sırası: etek köşesi N0 + t, üstündeki köşe kenar[t]
    for (let i = 0; i < nx; i++) kenar.push(i);
    for (let j = 1; j < nz; j++) kenar.push(j * nx + nx - 1);
    for (let i = nx - 2; i >= 0; i--) kenar.push((nz - 1) * nx + i);
    for (let j = nz - 2; j >= 0; j--) kenar.push(j * nx);
  }
  const asilNormal = g.computeVertexNormals;
  g.computeVertexNormals = function () {
    const na = g.attributes.normal;
    if (!na || (duvarI && kenar.length * 12 !== duvarI.length)) return asilNormal.call(g);
    const n = na.array, tum = new Uint32Array(ANA), N0 = nx * nz;
    n.fill(0, 0, N0 * 3);
    let w = 0;
    for (const t of kareler) w = uret1(t, tum, w);
    for (let q = 0; q < w; q += 3) { // three.js ile aynı: (C − B) × (A − B), alanla ağırlıklı
      const a = tum[q] * 3, b = tum[q + 1] * 3, d = tum[q + 2] * 3;
      const e1x = P[d] - P[b], e1y = P[d + 1] - P[b + 1], e1z = P[d + 2] - P[b + 2], e2x = P[a] - P[b], e2y = P[a + 1] - P[b + 1], e2z = P[a + 2] - P[b + 2];
      const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
      n[a] += cx; n[a + 1] += cy; n[a + 2] += cz; n[b] += cx; n[b + 1] += cy; n[b + 2] += cz; n[d] += cx; n[d + 1] += cy; n[d + 2] += cz;
    }
    for (let o = 0; o < N0 * 3; o += 3) { const L = Math.hypot(n[o], n[o + 1], n[o + 2]) || 1; n[o] /= L; n[o + 1] /= L; n[o + 2] /= L; }
    kenar.forEach((k, t) => { const u = (N0 + t) * 3; n[u] = n[k * 3]; n[u + 1] = n[k * 3 + 1]; n[u + 2] = n[k * 3 + 2]; });
    na.needsUpdate = true;
  };

  const yeniden = () => {
    let w = 0;
    for (const t of kareler) w = yaz(t, w);
    if (duvarI) { A.set(duvarI, w); w += duvarI.length; }
    g.setDrawRange(0, w);
    idx.clearUpdateRanges(); idx.addUpdateRange(0, w); idx.needsUpdate = true;
    ucgen = w / 3;
  };

  // Hata ölçümü karelere bölünür (karede en çok ~1,5 ms; telefonda açılışta yeni takılma olmasın). Ölçüm bitene dek dizin olduğu
  // gibi kalır: başta özgün ağ; yükseklik sonradan değişirse önce bütün kareler tam ayrıntıya döner (eski ölçüyle seyreltilmiş kare
  // alçaltılan yerden taşmasın), ölçüm bitince yeniden seçilir.
  for (const t of kareler) t.L = 0; // özgün dizin = bütün kareler tam ayrıntı
  let surum = -1, sira = 0, sx = Infinity, sy = 0, sz = 0, ora = oran, ucgen = idx.count / 3;
  const api = {
    guncelle(k, oranYeni = oran, butceMs = 1.5) {
      const pos = g.attributes.position;
      if (pos.version !== surum) {
        if (surum !== -1 && kareler.some((t) => t.L !== 0)) { for (const t of kareler) t.L = 0; yeniden(); }
        surum = pos.version; sira = 0;
      }
      if (sira < kareler.length) { // ölçüm sürüyor: true döner (çağıran öteki ağı bu kareye katmaz)
        const t0 = performance.now();
        do { const t = kareler[sira++]; olc(t); hazirla(t); } while (sira < kareler.length && performance.now() - t0 < butceMs);
        if (sira < kareler.length) return true;
        sx = Infinity;
      }
      if (Math.abs(oranYeni - ora) > ora * 0.05) { ora = oranYeni; sx = Infinity; } // ekran döndü, görüş açısı değişti
      if (Math.hypot(k.x - sx, k.y - sy, k.z - sz) < adimM) return false;
      sx = k.x; sy = k.y; sz = k.z;
      let degisti = false;
      for (const t of kareler) { const L = sec(t, k.x, k.y, k.z); if (L !== t.L) { t.L = L; degisti = true; } }
      if (degisti) yeniden();
      return degisti; // dizin yeniden yazıldı
    },
    hazir: () => sira >= kareler.length,
    ucgen: () => ucgen,
    kademeler: () => kareler.map((t) => t.kad[t.L]),
  };
  return api;
}
