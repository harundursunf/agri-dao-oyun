// Deneme sürücüsü: yol ağını izleyerek TUŞLARLA sürer (ışınlanmaz). Sağ şeritten gider, virajdan önce yavaşlar, takılınca geri çıkıp yanından dolaşır, olmazsa R (yola dön).
// Kendi kendine yeter (dışarıdan hiçbir şey kullanmaz): hikaye-dene.mjs sayfaya metin olarak koyar, hikaye-sur-dene.mjs Node'da gerçek araba fiziğiyle koşar.
//   const s = surucuKur({ S, yolAgi, tut(tuş, basılı), bas(tuş), engel(x, z), yuk(x, z), yaz(satır), hiz }); her karede s.sur(hedef, dt) → true: vardı ve durdu
//   s.durum() → { satir, geri, donus, umutsuz, enUzak }: umutsuz true ise sürücü kendi başına çıkamıyor
export function surucuKur({ S, yolAgi, tut, bas, engel, yuk = null, yaz = () => {}, hiz: TAVAN = 13 }) {
  const fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), uzk = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), TUSLAR = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space'];
  let Q = [], H = [], V = [], N = [], ham = [], kurulu = 0, i = 0, hedefA = '', sn = 0, yazT = 0, geri = 0, geriF = 0, ek = 0, ekSon = -1, pes = 0, takX = 1e9, takZ = 0, durgun = 0, ileriI = 0, ileriT = 0, sapma = 0, son = null, sayGeri = 0, sayDon = 0, umutsuz = false, vardi = 0, enUzak = 0, darbe = 0;
  const birak = () => TUSLAR.forEach((k) => tut(k, false));
  function rotaKur(h) { // güzergâh: 2 m'lik noktalar
    const r = yolAgi.rota(S.x, S.z, h.x, h.z), R = r?.noktalar ?? [[S.x, S.z], [h.x, h.z]], u = yolAgi.enYakinYol(S.x, S.z, 60), s = yolAgi.enYakinYol(h.x, h.z, 60); let P = [[S.x, S.z]], M = R.slice(1, -1);
    const bas0 = u ? [u.x, u.z] : P[0]; while (M.length > 1 && uzk(M[1], bas0) < uzk(M[1], M[0])) M.shift(); if (s) while (M.length > 1 && uzk(M[M.length - 2], [s.x, s.z]) < uzk(M[M.length - 2], M[M.length - 1])) M.pop(); // uçta en yakın düğüme gidip geri dönmesin
    P.push(...M); P.push(s ? [s.x, s.z] : [h.x, h.z]); P = P.filter((p, k) => !k || uzk(p, P[k - 1]) > 0.3); Q = [P[0]];
    for (let k = 1; k < P.length; k++) { const L = uzk(P[k], P[k - 1]), n = Math.max(1, Math.round(L / 2)); for (let j = 1; j <= n; j++) Q.push([P[k - 1][0] + ((P[k][0] - P[k - 1][0]) * j) / n, P[k - 1][1] + ((P[k][1] - P[k - 1][1]) * j) / n]); }
    N = Q.map((_, k) => { const a = Q[Math.max(0, k - 2)], b = Q[Math.min(Q.length - 1, k + 2)], L = uzk(a, b) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }); // sağ yan
    H = Q.map((p) => p.slice()); V = Q.map(() => TAVAN); ham = []; kurulu = 0; i = 0; ileriI = 0; ileriT = sn; durgun = 0; sapma = 0; ek = 0; ekSon = -1; seritKur();
  }
  function seritKur() { // sıradaki 300 m: hangi yandan gidilir, ne hızla (uzağın engeli daha yüklenmemiş olabilir; ilerledikçe kurulur)
    const a0 = kurulu, a1 = Math.min(Q.length, kurulu + 150); if (a0 >= a1) return;
    const bos = (k, o) => [-1.15, 0, 1.15].every((e) => !engel(Q[k][0] + N[k][0] * (o + e), Q[k][1] + N[k][1] * (o + e))), duz = (k, o) => !yuk || [o - 1, o + 1].every((w) => { let y = yuk(Q[k][0], Q[k][1]); for (let t = 0.25; t <= Math.abs(w) + 0.01; t += 0.25) { const g = yuk(Q[k][0] + N[k][0] * t * Math.sign(w), Q[k][1] + N[k][1] * t * Math.sign(w)); if (Math.abs(g - y) > 0.07) return false; y = g; } return true; });
    const SEC = [1.6, 1.2, 0.8, 0.4, 0, -0.4, -0.8, -1.4, -2], son1 = Math.min(Q.length, a1 + 8); for (let k = ham.length; k < son1; k++) ham.push(SEC.find((o) => bos(k, o) && duz(k, o)) ?? SEC.find((o) => bos(k, o)) ?? 0);
    const dar = (k) => { let en = ham[k]; for (let j = Math.max(0, k - 4); j <= Math.min(ham.length - 1, k + 6); j++) if (ham[j] < en) en = ham[j]; return en; };
    for (let k = a0; k < a1; k++) { let t = 0, n = 0; for (let j = Math.max(0, k - 2); j <= Math.min(ham.length - 1, k + 2); j++) { t += dar(j); n++; } H[k] = [Q[k][0] + N[k][0] * (t / n), Q[k][1] + N[k][1] * (t / n)]; }
    for (let k = Math.max(0, a0 - 4); k < a1; k++) { const b = H[k], a = H[Math.max(0, k - 3)], c = H[Math.min(H.length - 1, k + 3)], w = Math.abs(fark(Math.atan2(c[0] - b[0], c[1] - b[1]), Math.atan2(b[0] - a[0], b[1] - a[1]))); V[k] = k === a1 - 1 && a1 < Q.length ? TAVAN : Math.max(2.6, Math.min(TAVAN, w > 0.02 ? Math.sqrt(18 / w) : 99)); } if (a1 === Q.length) V[a1 - 1] = 1.5; // virajda yanal ivme en çok 3 m/sn²
    for (let k = a1 - 2; k >= Math.max(0, a0 - 60); k--) V[k] = Math.min(V[k], Math.sqrt(V[k + 1] ** 2 + 12.8)); // fren 3,2 m/sn²
    kurulu = a1;
  }
  const satir = (h) => `x ${S.x.toFixed(1)} z ${S.z.toFixed(1)} yön ${S.yon.toFixed(2)} hız ${(S.hiz * 3.6).toFixed(0)} km/sa · hedefe ${Math.hypot(h.x - S.x, h.z - S.z).toFixed(0)} m · nokta ${i}/${H.length - 1} (${H[Math.min(i + 3, H.length - 1)]?.map((q) => q.toFixed(1)).join(', ')}) · son çarpma ${son ? `${(sn - son.sn).toFixed(0)} sn önce ${son.x.toFixed(1)}, ${son.z.toFixed(1)}` : 'yok'} · geri çıkma ${sayGeri}, R ${sayDon}`;
  function sur(h, dt) {
    dt = Math.min(0.05, dt); sn += dt; const a = `${Math.round(h.x)},${Math.round(h.z)}`; if (a !== hedefA) { hedefA = a; umutsuz = false; vardi = 0; geri = 0; rotaKur(h); yaz(`yeni hedef ${a}, ${H.length * 2} m · ${satir(h)}`); yazT = 5; }
    if (S.sonDarbe > 0) { if (!son || sn - son.sn > 1) darbe++; son = { x: S.x, z: S.z, sn }; } if ((yazT -= dt) <= 0) { yazT = 5; yaz(satir(h)); }
    const uz = Math.hypot(h.x - S.x, h.z - S.z), kalan = (H.length - 1 - i) * 2; if (uz < (h.kisi ? 7 : 9) || (kalan < 6 && uz < 30)) { for (const k of ['KeyW', 'KeyA', 'KeyD', 'KeyS']) tut(k, false); tut('Space', Math.abs(S.hiz) > 0.4); vardi += dt; if (vardi > 12 && uz > 5 && !h.kisi) { hedefA = ''; vardi = 0; } return Math.abs(S.hiz) < 0.6; } vardi = 0; tut('Space', false);
    let en = 1e9, bi = i; for (let k = i; k < Math.min(H.length, i + 14); k++) { const d = Math.hypot(H[k][0] - S.x, H[k][1] - S.z); if (d < en) { en = d; bi = k; } } i = bi; if (i + 80 > kurulu) seritKur(); if (i > ileriI) { ileriI = i; ileriT = sn; }  if (pes && Math.hypot(S.x - takX, S.z - takZ) > 22) pes = 0; if (i > ekSon) ek += -ek * Math.min(1, dt * 1.5); enUzak = Math.max(enUzak, i < 4 ? 0 : en);
    if ((sapma = en > 9 ? sapma + dt : 0) > 2) { yaz(`güzergâhtan ${en.toFixed(0)} m uzakta, yeniden hesaplanıyor`); hedefA = ''; return false; }
    const n = Math.min(H.length - 1, i + Math.max(3, Math.round((Math.abs(S.hiz) * 0.55 + 4) / 2))), e = i < ekSon + 4 ? ek : 0, f = fark(Math.atan2(H[n][0] + N[n][0] * e - S.x, H[n][1] + N[n][1] * e - S.z), S.yon);
    if (geri > 0) { geri -= dt; tut('KeyW', false); tut('KeyS', true); tut('KeyA', geriF < -0.2); tut('KeyD', geriF > 0.2); if (geri <= 0) { tut('KeyS', false); durgun = 0; ileriT = sn; } return false; } // geri giderken direksiyon ters: burun hedefe döner
    const hedefHiz = Math.abs(f) > 0.9 ? 2.6 : pes ? Math.min(4, V[i]) : V[i]; tut('KeyA', f > 0.03); tut('KeyD', f < -0.03); tut('KeyW', S.hiz < hedefHiz); tut('KeyS', S.hiz > hedefHiz + 1.2);
    durgun = Math.abs(S.hiz) < 0.5 ? durgun + dt : 0; if (durgun < 1.8 && sn - ileriT < 9) return false;
    // takıldı: geri çık, sonraki 16 metrede bir soldan bir sağdan, her seferinde biraz daha açıktan dolaş (gerekirse kaldırımdan); sekiz kez olmazsa R
    if (!pes) { takX = S.x; takZ = S.z; } pes++; sayGeri++; yaz(`takıldı (${pes}), geri çıkıyor · ${satir(h)}`); if (pes > 8) { pes = 0; durgun = 0; ileriT = sn; if (++sayDon % 4 === 0) { umutsuz = true; birak(); return false; } bas('KeyR'); hedefA = ''; return false; }
    geri = 1.3 + 0.25 * pes; geriF = Math.abs(f) > 0.25 ? f : 0; const acik = [-2.4, 1.8, -3.6, 3, -5, 4.4, -6.5, 6].filter((o) => [3, 5, 7, 9].every((k) => { const q = Math.min(H.length - 1, i + k); return [-0.9, 0, 0.9].every((e) => !engel(H[q][0] + N[q][0] * (o + e), H[q][1] + N[q][1] * (o + e))); })); ek = acik.length ? acik[(pes - 1) % acik.length] : 0; ekSon = i + 8; return false;
  }
  return { sur, birak, durum: () => ({ geri: sayGeri, donus: sayDon, umutsuz, darbe, enUzak, satir: hedefA ? `nokta ${i}/${H.length - 1}` : '' }), satir };
}
