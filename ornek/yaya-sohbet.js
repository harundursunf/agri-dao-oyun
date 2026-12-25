// Sokaktaki yayalar kendi aralarında konuşur; oyuncu yanlarından geçerken sözleri başlarının üstünde kısa yazıyla çıkar (yaya-sozler.js).
// 1) Duran çiftler: altyapı (yaya-npc.js) zaten konuşturur, burada yalnız söz eklenir ve sıra sözün boyuna uydurulur.
// 2) Karşılaşanlar: yolda karşı karşıya gelen iki yaya devralınır, durup selamlaşır, kısa konuşur, vedalaşıp yoluna gider. Bazen üçüncü biri katılır.
// Oyuncunun yayalarla konuşması yok. Yeni çizim yok: yazı HTML katmanında, en çok iki balon. Uzaktaki yaya için hesap yapılmaz.
//   yayaSohbetKur(N, { ctx, zemin, dizin, mobil, saat }) → mod (N.ekle ile bağlanır)      deneme (tarayıcısız): node araclar/yaya-sohbet-dene.mjs
import * as THREE from './lib/three.module.js';
import { ILCE } from './ilce.js';
import { SELAM, SOHBET, VEDA } from './yaya-sozler.js';

const DUYMA = 9, DUYMA_CIK = 10.5; // m: söz bu yakınlıkta çıkar, bunun ötesinde kaybolur
const BOY = [1.76, 1.74, 1.72, 1.78, 1.71, 1.79, 1.62, 1.65]; // yaya.json 'boy'
const SURE = (s) => Math.min(4.4, Math.max(1.7, 1.1 + s.length * 0.055)), ARA = 0.3; // satırın ekranda kalma süresi, iki satır arası (sn)
const aci = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// seslenme: 0 ve 5 genç, 1 ve 2 kır saçlı, 3 ve 4 orta yaş erkek; 6 ve 7 kadın
const GENC = new Set([0, 5]), YASLI = new Set([1, 2]);
export function hitap(kim, kime) {
  if (kime === 6 || kime === 7) return 'abla';
  if (GENC.has(kime)) return YASLI.has(kim) ? 'yeğenim' : 'komşu';
  if (YASLI.has(kime)) return YASLI.has(kim) ? 'komşu' : 'dayı';
  return YASLI.has(kim) ? 'komşu' : 'abi';
}
const doldur = (s, kim, kime) => { const t = s.replace('{h}', hitap(kim, kime)); return t[0].toLocaleUpperCase('tr') + t.slice(1); };

// o anki ilçe, mevsim, hava ve saate uyan sözler; son söylenenler yeniden seçilmez
export function uygunMu(q, o, n = 2) {
  return (q.n ?? 2) === n && (!q.i || q.i.includes(o.ilce)) && (!q.m || q.m.split(' ').includes(o.mevsim)) && (!q.h || q.h.split(' ').includes(o.hava)) && (!q.s || (o.saat >= q.s[0] && o.saat < q.s[1]));
}
export function sozSecici(liste, sakla, r = Math.random) {
  const son = [];
  return (o, n) => {
    const L = liste.filter((q) => uygunMu(q, o, n)); if (!L.length) return null;
    const yeni = L.filter((q) => !son.includes(q)), M = yeni.length ? yeni : [son.find((q) => L.includes(q))];
    const agir = (q) => 1 + (q.i ? 2 : 0) + (q.h ? 2 : 0) + (q.m ? 0.6 : 0); // yere ve havaya özgü sözler daha sık
    let t = r() * M.reduce((a, q) => a + agir(q), 0), s = M[M.length - 1]; for (const q of M) if ((t -= agir(q)) <= 0) { s = q; break; }
    const k = son.indexOf(s); if (k >= 0) son.splice(k, 1); son.push(s); if (son.length > sakla) son.shift(); return s;
  };
}

export function yayaSohbetKur(N, { ctx = null, zemin = null, dizin = null, mobil = false, saat = () => 12, rasgele = Math.random, ortam = null, ekran = null } = {}) {
  const r = rasgele, EN_COK = mobil ? 2 : 3, uyeler = new Map(), ciftler = new Map(), kendi = new Set(); // uyeler: devralınan yaya → sohbet · ciftler: altyapının çifti → sohbet
  const sohbetSec = sozSecici(SOHBET, 26, r), selamSec = sozSecici(SELAM, 4, r), vedaSec = sozSecici(VEDA, 3, r);
  const an = ortam ?? (() => { const h = ctx?.hava?.durum?.(); return { ilce: ILCE, mevsim: h?.mevsim ?? 'yaz', hava: h?.hedefTur ?? 'acik', saat: saat() }; });
  const E = ekran ?? (typeof document === 'undefined' ? null : balonlar(ctx));
  let zaman = 0, tara = 0, bul = 0;

  const X = (w) => w.x + w.kx, Z = (w) => w.z + w.kz, uzak = (w, q) => Math.hypot(X(w) - q.x, Z(w) - q.z);
  const bosta = (w, tur = 'yuru') => !w.gizli && !w.sahip && w.tur === tur && !w.es && !(w.kacT > 0) && !w.bek && w.gor > 0.9 && (w.sohbetT ?? 0) < zaman;
  const bos = (x, z) => !N.dolu(x, z) && !zemin?.engelMi?.(x, z);
  const yolAcik = (a, b) => { // arada engel yok, kaldırımdaki yaya araç yoluna inmiyor
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2), yolda = !!zemin?.yolUstunde?.(a.x, a.z);
    for (let i = 1; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; if (!bos(x, z) || (!yolda && zemin?.yolUstunde?.(x, z))) return false; } return true;
  };

  // ---- satırlar: { k: konuşan üye, yazi } ----
  const satirla = (q, uye, ilk = 0) => (q?.t ?? []).map((s, i) => { const k = (ilk + i) % uye.length; return { k, yazi: doldur(s, uye[k].kisi, uye[(k + 1) % uye.length].kisi) }; });
  const soyle = (S, i) => { S.no = i; const q = S.satir[i]; S.soz = q ?? null; S.kalan = q ? SURE(q.yazi) : 0; };

  // ---- 1) altyapının duran çiftleri ----
  function ciftSohbeti(S, dt) {
    const l = S.uye[0], e = S.uye[1], konusan = l.klip === 'konus' ? 0 : 1;
    if (S.bekle > 0) { if ((S.bekle -= dt) > 0) return; const o = an(), q = sohbetSec(o, 2); if (!q) { S.bekle = 10; return; }
      S.satir = satirla(q, S.uye, konusan); if (++S.kac >= 2 && r() < 0.5) { S.satir.push(...satirla(vedaSec(o, 2), S.uye, (S.satir.at(-1).k + 1) % 2)); S.ayril = true; } soyle(S, 0); l.sira = Math.max(l.sira, S.kalan + ARA + 0.2); return; }
    if (S.kalan > 0) { if ((S.kalan -= dt) > 0) return; S.soz = null; S.ara = ARA; return; }
    if ((S.ara -= dt) > 0) return; const s = S.satir[S.no + 1];
    if (!s) { if (S.ayril) { ciftler.delete(l); for (const w of S.uye) { N.al(w, mod); w.sohbetT = zaman + 60 + r() * 60; } N.birak(l); N.birak(e); } else S.bekle = 4 + r() * 6; return; }
    if (konusan !== s.k) { l.sira = 0; return; } // sırayı altyapı bir sonraki karede değiştirir
    soyle(S, S.no + 1); l.sira = Math.max(l.sira, S.kalan + ARA + 0.2);
  }

  // ---- 2) yolda karşılaşanlar ----
  // M: buluşma yeri. Kaldırımın bina yanına çekilir; yolun üstünde, engelde ya da başkasının dibinde olmaz.
  function yerBul(a, b, oy) {
    const h = a.h, i = a.i, nx = h.nx[i], nz = h.nz[i], mx = (X(a) + X(b)) / 2, mz = (Z(a) + Z(b)) / 2, simdi = (mx - h.x[i]) * nx + (mz - h.z[i]) * nz, d0 = h.yaya ? 0.6 : h.kaldirim[i] ? 0.42 : 1.1, s = Math.sign((X(a) - X(b)) * -nz + (Z(a) - Z(b)) * nx) || 1;
    for (const d of [d0, d0 / 2, 0]) {
      const M = { x: mx + nx * (d - simdi), z: mz + nz * (d - simdi), nx, nz }; if (Math.hypot(M.x - oy.x, M.z - oy.z) < 1.6) continue;
      const Y = [1, -1].map((q) => ({ x: M.x - nz * 0.47 * q * s, z: M.z + nx * 0.47 * q * s })); if (!yerIyi(M, Y, [a, b], h, i) || !yolAcik({ x: X(a), z: Z(a) }, Y[0]) || !yolAcik({ x: X(b), z: Z(b) }, Y[1])) continue; return { M, Y };
    }
    return null;
  }
  function yerIyi(M, Y, uye, h, i) {
    const y0 = N.yuzey(M.x, M.z); for (const p of [M, ...Y]) if (!bos(p.x, p.z) || Math.abs(N.yuzey(p.x, p.z) - y0) > 0.12 || (h.kaldirim[i] && !h.yaya && zemin?.yolUstunde?.(p.x, p.z))) return false;
    return !N.yayalar.some((w) => !w.gizli && !uye.includes(w) && uzak(w, M) < 1.25);
  }
  const ucuncuYer = (M, c, uye, h, i) => { for (const s of [-1, 1]) { const p = { x: M.x + M.nx * 0.82 * s, z: M.z + M.nz * 0.82 * s }; if (yerIyi(M, [p], uye, h, i) && yolAcik({ x: X(c), z: Z(c) }, p)) return p; } return null; };

  function basla(uye, yer, M) {
    const S = { uye, yer, M, asama: 'yaklas', t: 0, soz: null, kalan: 0, ara: 0, no: -1, satir: null, eski: uye.map((w) => [w.h, w.yonIs]) };
    for (const w of uye) if (!N.al(w, mod)) { for (const q of uye) if (q.sahip === mod) N.birak(q); return null; }
    const o = an(), q = sohbetSec(o, uye.length) ?? sohbetSec(o, 2); S.satir = satirla(selamSec(o, 2), uye); const sirada = () => (S.satir.at(-1).k + 1) % uye.length;
    S.satir.push(...satirla(q, uye, uye.length === 3 ? 0 : sirada())); S.satir.push(...satirla(vedaSec(o, 2), uye, sirada())); // üçlüde ilk söz sonradan gelenin
    for (const w of uye) uyeler.set(w, S); kendi.add(S); return S;
  }
  // sohbet kapanır: herkes serbest, geldiği yönde yürümeyi sürdürür (alınan: başkasının devraldığı ya da gizlenen yaya, ona dokunulmaz)
  function kapat(S, alinan = null) {
    if (!kendi.delete(S)) return; S.soz = null; for (const w of S.uye) uyeler.delete(w);
    S.uye.forEach((w, k) => { w.sohbetT = zaman + 35 + r() * 45; if (w === alinan || w.sahip !== mod) return; N.birak(w); const [h, yon] = S.eski[k]; if (w.tur !== 'yuru' || w.h !== h || !yon) return; const j = w.i + yon; if (h.x[j] === undefined || !N.gecerli(h, j) || !N.acik(X(w), Z(w), h.x[j], h.z[j])) return; w.yonIs = yon; w.i = j; });
  }
  function bulusma(oy) {
    const L = N.yayalar.filter((w) => bosta(w) && uzak(w, oy) < 34 && !(w.h.kaldirim[w.i] && !w.h.yaya && zemin?.yolUstunde?.(X(w), Z(w)))); // yolun ortasındakini durdurma
    // konuşan iki kişinin yanından geçen üçüncü katılır: gelince lafa o girer
    for (const S of kendi) { if (S.uye.length !== 2 || S.asama !== 'konus' || S.soruldu || S.no < 1) continue; const c = L.find((w) => { const d = uzak(w, S.M); return d > 1.6 && d < 7 && (Math.sin(w.yon) * (S.M.x - X(w)) + Math.cos(w.yon) * (S.M.z - Z(w))) / d > 0.3; }); if (!c) continue;
      S.soruldu = true; if (r() > 0.7) continue; const h = c.h, yon = c.yonIs, p = ucuncuYer(S.M, c, [...S.uye, c], S.uye[0].h, S.uye[0].i); if (!p || !N.al(c, mod)) continue;
      S.uye.push(c); S.yer.push(p); S.eski.push([h, yon]); S.gelen = c; S.gelT = 0; uyeler.set(c, S); const o = an(); S.satir = [...S.satir.slice(0, S.no + 1), ...satirla(sohbetSec(o, 3) ?? sohbetSec(o, 2), S.uye, 2)]; S.satir.push(...satirla(vedaSec(o, 2), S.uye, (S.satir.at(-1).k + 1) % 3)); return; }
    if (kendi.size >= EN_COK) return;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], dx = X(b) - X(a), dz = Z(b) - Z(a), d = Math.hypot(dx, dz); if (d < 1.6 || d > 6.5) continue;
      if ((Math.sin(a.yon) * dx + Math.cos(a.yon) * dz) / d < 0.5 || (Math.sin(b.yon) * dx + Math.cos(b.yon) * dz) / d > -0.5) continue; // karşı karşıya geliyorlar
      if (r() > 0.8) { a.sohbetT = b.sohbetT = zaman + 9; continue; } // her karşılaşan durmaz
      const Y = yerBul(a, b, oy); if (!Y) { a.sohbetT = b.sohbetT = zaman + 3; continue; } let uye = [a, b];
      if (r() < 0.5) { const c = L.find((w) => w !== a && w !== b && uzak(w, Y.M) < 7); if (c) { const p = ucuncuYer(Y.M, c, [a, b, c], a.h, a.i); if (p) { uye = [c, a, b]; Y.Y.unshift(p); } } }
      if (basla(uye, Y.Y, Y.M)) return;
    }
    // kaldırımda bekleyen birinin yanından geçen durup hâl hatır sorar: bekleyen yerinden kımıldamaz
    for (const b of N.yayalar) { if (!bosta(b, 'bekle') || uzak(b, oy) > 34) continue; const a = L.find((w) => { const d = uzak(w, { x: X(b), z: Z(b) }); return d > 1.4 && d < 5 && (Math.sin(w.yon) * (X(b) - X(w)) + Math.cos(w.yon) * (Z(b) - Z(w))) / d > 0.4; }); if (!a) continue;
      if (r() > 0.75) { b.sohbetT = a.sohbetT = zaman + 9; continue; } const h = b.h, i = b.i, tx = -h.nz[i], tz = h.nx[i], s = Math.sign((X(a) - X(b)) * tx + (Z(a) - Z(b)) * tz) || 1, B = { x: X(b), z: Z(b) };
      for (const [u, v] of [[0.8, 0.5], [0.95, 0], [0.3, 0.9]]) { const p = { x: B.x + tx * u * s - h.nx[i] * v, z: B.z + tz * u * s - h.nz[i] * v }, M = { x: (p.x + B.x) / 2, z: (p.z + B.z) / 2, nx: h.nx[i], nz: h.nz[i] }; if (Math.hypot(p.x - oy.x, p.z - oy.z) < 1.4 || !yerIyi(M, [p], [a, b], h, i) || !yolAcik({ x: X(a), z: Z(a) }, p)) continue; if (basla([a, b], [p, B], M)) return; break; } }
    // duran çiftin yanından geçen tanıdık katılır: üçü birlikte devralınır, çift yerinden kımıldamaz
    for (const [l, C] of ciftler) { if (!(C.bekle > 0) || C.katil || uzak(l, oy) < 2.5) continue; const e = l.es, M = { x: (l.x + e.x) / 2, z: (l.z + e.z) / 2, nx: l.h.nx[l.i], nz: l.h.nz[l.i] }, c = L.find((w) => uzak(w, M) < 5 && Math.sin(w.yon) * (M.x - X(w)) + Math.cos(w.yon) * (M.z - Z(w)) > 0); if (!c) continue;
      C.katil = true; if (r() > 0.4) continue; const p = ucuncuYer(M, c, [l, e, c], l.h, l.i); if (!p) continue; const uye = [c, l, e]; if (basla(uye, [p, { x: l.x, z: l.z }, { x: e.x, z: e.z }], M)) { ciftler.delete(l); return; } }
  }
  function kendiSohbeti(S, dt, araba, arabaEtkin) {
    S.t += dt; if (arabaEtkin && araba && Math.abs(araba.hiz ?? 0) > 2 && Math.hypot(araba.x - S.M.x, araba.z - S.M.z) < 4.5) return kapat(S); // araba geliyor: dağılırlar
    let en = 0; S.uye.forEach((w, k) => { const u = Math.hypot(w.x - S.yer[k].x, w.z - S.yer[k].z); if (w !== S.gelen) en = Math.max(en, u); else if (u < 0.2) S.gelen = null; else if ((S.gelT += dt) > 9) en = 99; });
    if (S.asama === 'yaklas') { if (en < 0.3) { S.asama = 'konus'; S.ara = 0.15; } else if (S.t > 9) return kapat(S); return; }
    if (en > 1.3) return kapat(S); // itilen oldu
    if (S.kalan > 0) { if ((S.kalan -= dt) <= 0) { S.soz = null; S.ara = ARA; } return; }
    if ((S.ara -= dt) > 0 || S.gelen) return; if (!S.satir[S.no + 1]) return kapat(S); soyle(S, S.no + 1);
  }

  const mod = {
    ad: 'sohbet',
    guncelle(dt, oyuncu, araba, arabaEtkin) {
      zaman += dt; const yaya = ctx ? ctx.kip.aktifAd === 'yaya' : !arabaEtkin;
      if ((tara += dt) > 0.3) { tara = 0; for (const [l, S] of ciftler) if (!yaya || l.gizli || l.sahip || l.es !== S.uye[1] || uzak(l, oyuncu) > 14) ciftler.delete(l);
        if (yaya) for (const w of N.yayalar) if (!w.gizli && !w.sahip && w.tur === 'konus' && w.es && !ciftler.has(w) && uzak(w, oyuncu) < DUYMA + 2) ciftler.set(w, { uye: [w, w.es], soz: null, bekle: 0.2 + r() * 1.5, kalan: 0, ara: 0, no: -1, satir: [], kac: 0, ayril: false }); }
      if ((bul += dt) > 0.5) { bul = 0; bulusma(oyuncu); }
      for (const [l, S] of ciftler) { if (l.gizli || l.es !== S.uye[1]) ciftler.delete(l); else ciftSohbeti(S, dt); }
      for (const S of [...kendi]) kendiSohbeti(S, dt, araba, arabaEtkin);
      if (!E) return; const L = []; // en yakın iki söz
      if (yaya) for (const S of [...ciftler.values(), ...kendi]) { if (!S.soz) continue; const w = S.uye[S.soz.k], d = uzak(w, oyuncu); if (d < (S.gorunur ? DUYMA_CIK : DUYMA) && !duvarVar(oyuncu, w)) { S.gorunur = true; L.push({ S, w, d, yazi: S.soz.yazi, x: X(w), y: w.y + BOY[w.kisi] + 0.16, z: Z(w) }); } else S.gorunur = false; }
      L.sort((a, b) => a.d - b.d); L.length = Math.min(2, L.length); E.ciz(L, dt);
    },
    // devralınan yaya: yerine yürür, sonra konuşana (konuşan ötekilere) döner
    sur(w, dt) {
      const S = uyeler.get(w); if (!S) { N.birak(w); return 0; } const k = S.uye.indexOf(w), p = S.yer[k], dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz);
      if (d > (S.asama === 'yaklas' || S.gelen === w ? 0.12 : 0.35)) { const T = N.veri().yer[w.kisi].yuru, f = aci(Math.atan2(dx, dz) - w.yon); w.yon += Math.max(-5 * dt, Math.min(5 * dt, f)); const v = Math.min(T.hiz * w.tempo, 0.35 + d * 1.6) * Math.max(0.15, Math.cos(f)), a = Math.min(d, v * dt); w.x += (dx / d) * a; w.z += (dz / d) * a; N.klip(w, 'yuru'); return v; }
      const kon = S.soz?.k ?? S.satir[Math.max(0, S.no)]?.k ?? 0; let hx = 0, hz = 0; if (k !== kon) { hx = S.uye[kon].x - w.x; hz = S.uye[kon].z - w.z; } else for (const q of S.uye) if (q !== w) { hx += q.x - w.x; hz += q.z - w.z; }
      const f = aci(Math.atan2(hx, hz) - w.yon); w.yon += Math.max(-3 * dt, Math.min(3 * dt, f)) * Math.min(1, Math.abs(f) * 4); N.klip(w, S.asama === 'yaklas' ? 'bekle' : k === kon ? 'konus' : 'dinle'); return 0;
    },
    birak(w) { const S = uyeler.get(w); if (S) kapat(S, w); }, // başka iş aldı ya da yaya gizlendi
    durum: () => ({ cift: ciftler.size, kendi: [...kendi].map((S) => ({ n: S.uye.length, asama: S.asama, soz: S.soz?.yazi ?? null })), sozler: [...ciftler.values(), ...kendi].filter((S) => S.soz).map((S) => S.soz.yazi) }),
    _ic: { ciftler, kendi, uyeler, basla, yerBul }, // deneme
  };
  // arada bina var mı: duvarın arkasındaki konuşmanın yazısı çıkmaz
  function duvarVar(o, w) { if (!dizin) return false; const n = Math.ceil(uzak(w, o) / 0.7); for (let i = 1; i < n; i++) if (dizin.icinde(o.x + ((X(w) - o.x) * i) / n, o.z + ((Z(w) - o.z) * i) / n)) return true; return false; }
  return N.ekle(mod);
}

// ---- yazı katmanı: iki balon; düğmelerin, kartların ve birbirinin üstüne binmez, sığmazsa çıkmaz ----
const STIL = `#yayaSoz{position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden}
html.menu-acik #yayaSoz,html.konusma-acik #yayaSoz,html.foto #yayaSoz,html.foto-mod #yayaSoz,html.ekran-ortulu #yayaSoz{display:none}
#yayaSoz div{position:absolute;left:0;top:0;width:max-content;max-width:min(230px,42vw);padding:6px 11px 7px;border-radius:12px;background:var(--bg);color:var(--fg);font:600 15px/1.25 var(--yazi);text-align:center;opacity:0;transition:opacity .16s;will-change:transform}
#yayaSoz div.gor{opacity:1}
#yayaSoz div::after{content:"";position:absolute;left:calc(50% + var(--uc,0px));bottom:-6px;margin-left:-6px;border:6px solid transparent;border-top-color:var(--bg);border-bottom:0}
#yayaSoz div.uzak::after{display:none}`;
const KACIN = '#ust,#hkKart.gor,#hkOran.gor,#hkAlt.gor,#hkKisalt.gor,#harita,#sagDugmeler,#etkilesim,#ipucu,#tuslar,#bildirim,#navKart,#gosterge,#nefesKutu,#rotaBilgi,#tarlaHud,#dokJoy,#dokunmatik button';
const KAPALI = ['#hkDefter.gor', '#hkTel.gor', '#hkPerde.gor', '#hkBitti.gor'], PANEL = ['telefon', 'bilgiKart', 'fisPanel', 'haritaModal', 'avBayi', 'agridaGaraj', 'evDuzenPanel'];
const GORUNUR = { checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true };
export function balonlar(ctx) {
  const stil = document.createElement('style'); stil.textContent = STIL; document.head.append(stil);
  const kat = document.createElement('div'); kat.id = 'yayaSoz'; kat.setAttribute('aria-hidden', 'true'); document.body.append(kat);
  const B = [0, 1].map(() => { const el = document.createElement('div'); kat.append(el); return { el, S: null, yazi: '', en: 0, boy: 0, kx: 0, ky: 0, gor: false }; }), P = new THREE.Vector3();
  let bak = 9, kapali = false, kutular = [], bosMu = true;
  const goster = (b, g) => { if (b.gor !== g) { b.gor = g; b.el.classList.toggle('gor', g); } };
  const ortulu = () => !!(ctx.harita?.acikMi?.() || ctx.garaj?.acikMi?.() || ctx.pasaj?.icerde || ctx.zindan?.icerde || ctx.boks?.icerde || ctx.isNoktalari?.panoAcikMi?.() || document.querySelector(KAPALI.join(',')) || PANEL.some((i) => { const e = document.getElementById(i); return e?.style.display && e.style.display !== 'none'; }));
  const carpisan = (x, y, b, L) => L.find((k) => x < k.x1 + 6 && x + b.en > k.x0 - 6 && y < k.y1 + 6 && y + b.boy > k.y0 - 6);
  return {
    ciz(L, dt) {
      if (!L.length) { if (!bosMu) { bosMu = true; for (const b of B) { goster(b, false); b.S = null; } } bak = 9; return; } bosMu = false;
      if ((bak += dt) > 0.25) { bak = 0; kapali = ortulu(); kutular = kapali ? [] : [...document.querySelectorAll(KACIN)].filter((e) => e.checkVisibility?.(GORUNUR) ?? true).map((e) => e.getBoundingClientRect()).filter((k) => k.width > 1 && k.height > 1).map((k) => ({ x0: k.left, x1: k.right, y0: k.top, y1: k.bottom })); }
      if (kapali) { for (const b of B) goster(b, false); return; }
      for (const b of B) if (!L.some((q) => q.S === b.S)) { goster(b, false); b.S = null; }
      const W = innerWidth, H = innerHeight, K = ctx.kamera, dolu = [...kutular]; K.updateMatrixWorld();
      for (const q of L) {
        const b = B.find((c) => c.S === q.S) ?? B.find((c) => !c.S); if (!b) continue; if (b.S !== q.S) { b.S = q.S; b.kx = b.ky = 0; }
        P.set(q.x, q.y, q.z).project(K); if (P.z > 1 || P.z < -1 || Math.abs(P.x) > 1.02 || Math.abs(P.y) > 1.1) { goster(b, false); continue; }
        if (b.yazi !== q.yazi) { b.yazi = q.yazi; b.el.textContent = q.yazi; b.en = b.el.offsetWidth; b.boy = b.el.offsetHeight; }
        const bx = (P.x * 0.5 + 0.5) * W, by = (0.5 - P.y * 0.5) * H - 8, sx = (x) => Math.max(8, Math.min(W - b.en - 8, x)), sy = (y) => Math.max(8, Math.min(H - b.boy - 8, y)); let x = sx(bx - b.en / 2), y = sy(by - b.boy); const x0 = x, y0 = y;
        const k = carpisan(x, y, b, dolu); if (k) { const A = [[x, k.y1 + 8], [x, k.y0 - b.boy - 8], [k.x1 + 8, y], [k.x0 - b.en - 8, y]].filter(([a, c]) => a === sx(a) && c === sy(c) && Math.hypot(a - x0, c - y0) < 95 && !carpisan(a, c, b, dolu)).sort((a, c) => Math.hypot(a[0] - x0, a[1] - y0) - Math.hypot(c[0] - x0, c[1] - y0))[0]; if (!A) { goster(b, false); continue; } [x, y] = A; }
        const e = b.gor ? Math.min(1, dt * 10) : 1; b.kx += (x - x0 - b.kx) * e; b.ky += (y - y0 - b.ky) * e; x = x0 + b.kx; y = y0 + b.ky; // kaçış yumuşak
        const uc = bx - x - b.en / 2; b.el.style.setProperty('--uc', `${Math.max(-b.en / 2 + 14, Math.min(b.en / 2 - 14, uc)).toFixed(0)}px`); b.el.classList.toggle('uzak', Math.abs(uc) > b.en / 2 + 6 || Math.abs(by - y - b.boy) > 26);
        b.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; goster(b, true); dolu.push({ x0: x, x1: x + b.en, y0: y, y1: y + b.boy });
      }
    },
  };
}
