// Tutak kasabasının ev cepheleri: node araclar/tutak-cephe.mjs [--bak]   (saniyeler; mahalle-kur her koştuktan sonra bu da koşar)
//   veri/tutak/mahalle/<parça>.json içindeki binaların yalnız görünüşünü yazar: cephe, subasman, kat bandı, balkon, çerçeve, pencere ölçüsü, dükkân bandı, tente. Taban, kat ve dam değişmez.
//   Kaynak: VIDEO tablosu Harun'un videolarından okundu (v5 3. ve 16. sn, v1 68. sn; kamera çözülüp evler kareye izdüşürüldü). Öbür evler TAHMİN: aynı karelerdeki renk dağılımıyla
//   (çoğu beyaz ve krem; sonra açık sarı, pembe, açık mavi; tek tük yeşil, lila, turuncu; gri sıvasız), konumdan belirlenir: aynı ev her koşuda aynı rengi alır.
//   Sınıf dizisi (s sıvalı, b briket, k kerpiç, i inşaat, e elle verilmiş, r resmî) araclar/ilce/tutak/cephe-sinif.json'da durur; betik kendi yazdığı dosyada ikinci kez koşunca sonuç değişmez.
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), D = path.join(KOK, 'ornek/veri/tutak'), M = path.join(D, 'mahalle'), SINIF = path.join(import.meta.dirname, 'ilce/tutak/cephe-sinif.json'), BAK = process.argv.includes('--bak'), IZ = 'tutak-cephe.mjs';
// x z renk [kat bandı]: videoda görülen evin orta noktası
const VIDEO = `67 -56 #dca9b2; 92 -92 #ece9e3 #d98a3a; 11 -78 #d9cfcf; -7 -104 #e6cfa6; -69 -27 #e4e4e6; -102 96 #eceeed #2f4a44; 23 -66 #cfd3c9; 8 -98 #d3d4d6; -95 18 #e3c3c6 #f0ece8; -120 47 #e0bfc3 #f0ece8; 38 -65 #dcdcd2; -70 1 #e8e8e6; -70 -12 #e5e4df; -56 -27 #dfe3e4; -62 28 #cfd0d2; 66 -8 #8e9db4 #eceae6; 76 -74 #dedcae; -58 50 #d8cdc6; -126 93 #dcdad2; -140 95 #dfb5ae; -66 84 #f0ecdc; -152 130 #e0e6ea; -166 99 #dcd6dd; -23 302 #d98f72; 47 292 #b9b98c; 47 259 #b9b98c; -72 303 #e8e7e3; 69 -234 #d9d7d6; 78 -263 #dadfe2; 85 -196 #cdbfb2; 132 -192 #e6ecea; 119 -204 #e3ddd0; 164 -236 #e4e8ea; 203 -229 #8fd0c2; 209 -263 #e9e8e4; 145 -168 #e7e6e0; 110 -133 #e2dcab; 178 -100 #c9b9b4; 119 -46 #b9b4b6; 104 100 #e6c5c4; 120 100 #e2c0be; 153 100 #8fb5d0; 188 61 #e6e8ec; 236 83 #e4e6ea; 117 9 #ddb4b8; 14 -146 #e8e7e4; 7 -161 #e4e3dd; -629 41 #c9c3df #dccb8c; -616 -3 #cfcac0; -610 -35 #dcb47e; -672 -141 #ece4e2; -671 -176 #e8dfdd; -694 31 #e8ecf2; -686 -109 #e8e8e6; -778 -201 #e9e4d0; -595 -265 #e9e6e2 #b0483c`.split(';').map((s) => { const [x, z, renk, bant] = s.trim().split(' '); return { x: +x, z: +z, renk, bant }; });
// boya aileleri: [ağırlık, renkler]; ilk ikisi "beyaz" sayılır (yan yana gelebilir)
const AILE = [[33, ['#e6e5e0', '#e8e5db', '#dfe1e0', '#dfdcd3', '#e3e1dc']], [21, ['#e5dbc2', '#e1d4b6', '#dccfb8', '#e4d8c9']], [12, ['#ded29f', '#d9c78a', '#e1d6ad']], [9, ['#ddb7b0', '#d6a79c', '#e0c3bf']], [8, ['#b2c5d1', '#9db7c9', '#c4d0d6']], [6, ['#c2c3c2', '#b3b5b5', '#cbc6be']], [5, ['#a4c9be', '#b8c6a5', '#c7d0ba']], [1.5, ['#c4bed6']], [4.5, ['#d49f7b', '#d1b081', '#c78a6e']]];
const BRIKET = ['#9b968e', '#a8a39a', '#8f8a83', '#b0a898'], KERPIC = ['#b09c7c', '#a8926f', '#b8a585', '#a99a7f'], SIVA = new Set(['#dbd4c4', '#dbd9d3', '#d7cbaf', '#cfc8bb', '#dbd1b8', '#c4b193', '#b3b3af', '#c69f8d', '#abc0ca', '#bac1ac', '#d2bf86', '#c5a29b']);
const BANT = ['#f0eee8', '#b5694a', '#8d9aa6', '#c79a5a', '#6f8a7c', '#a35248', '#8a7a68'], CERCEVE = [[64, '#efece6'], [17, '#6b4a36'], [10, '#43474b'], [9, '#8a5a3a']];
const TABELA = ['#3a3b3d', '#8f2622', '#24572e', '#1f4e8c', '#d8d5cc', '#c99a26', '#23372a', '#6b2d5c', '#2f6f7f', '#b85a2a', '#1c2129', '#7d8b96'], TENTE = ['#c0503d', '#2f6f9f', '#3f8a4e', '#d9a21b', '#7d2f3a', '#4c5a66', '#c9c2b2', '#2f7f78'];
const hash = (x, z, t) => { const v = Math.sin(x * 12.9898 + z * 78.233 + t * 37.719) * 43758.5453; return v - Math.floor(v); }, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), ton = (h, k) => hex(rgb(h).map((v) => Math.min(244, v * k)));
const sec = (L, r) => { const t = L.reduce((a, [w]) => a + w, 0); let q = r * t; for (let i = 0; i < L.length; i++) if ((q -= L[i][0]) < 0) return i; return L.length - 1; }, fark = (a, b) => { const p = rgb(a), q = rgb(b); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); };
const orta = (p) => { let x = 0, z = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { x += p[i * 2] / n; z += p[i * 2 + 1] / n; } return [x, z]; }, icinde = (p, x, z) => { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) ic = !ic; return ic; };

const adlar = JSON.parse(fs.readFileSync(path.join(M, 'liste.json'))), sinif = fs.existsSync(SINIF) ? JSON.parse(fs.readFileSync(SINIF)) : {}, P = [], H = [];
for (const ad of adlar) {
  const yol = path.join(M, ad + '.json'), S = fs.readFileSync(yol, 'utf8').split('\n'), boyali = S[0].includes(IZ), B = [];
  S.forEach((s, i) => { if (s.startsWith('{"p":[') && s.includes('"cephe":')) B.push({ i, son: s.endsWith(',') ? ',' : '', b: JSON.parse(s.replace(/,$/, '')) }); });
  const kac = (JSON.parse(S.join('\n')).parcalar ?? []).reduce((t, q) => t + (q.binalar?.length ?? 0), 0); if (kac !== B.length) throw new Error(`${ad}: ${kac} binanın ${B.length} tanesi okundu`);
  if (!B.length) continue; if (!boyali) sinif[ad] = B.map(({ b }) => { const c = b.cephe; return b.tur === 'resmi' ? 'r' : SIVA.has(c) ? 's' : BRIKET.includes(c) ? 'b' : KERPIC.includes(c) ? 'k' : c === '#a7a49c' ? 'i' : 'e'; }).join('');
  if (sinif[ad]?.length !== B.length) throw new Error(`${ad}: sınıf dizisi uymuyor; önce mahalle-kur koştur`);
  P.push({ ad, yol, S }); B.forEach((q, k) => { const [x, z] = orta(q.b.p); H.push({ ...q, ad, S, sinif: sinif[ad][k], x, z }); });
}
// video: içine düştüğü ev, yoksa 6 m'den yakın en yakın ev
const videolu = new Map(); let bulunamadi = 0; for (const v of VIDEO) { let e = H.find((h) => icinde(h.b.p, v.x, v.z)); if (!e) { const y = H.map((h) => [Math.hypot(h.x - v.x, h.z - v.z), h]).sort((a, b) => a[0] - b[0])[0]; if (y[0] < 6) e = y[1]; } if (e) videolu.set(e, v); else { bulunamadi++; console.log('videodaki ev bulunamadı', v.x, v.z); } }
// yollar (tente ve balkon yola taşmasın): kasaba içi yol çizgileri
const { mahalleVeriHazirla } = await import('../ornek/mahalle.js'), sehir = JSON.parse(fs.readFileSync(path.join(D, 'sehir.json'))); mahalleVeriHazirla(sehir, {}, adlar.map((a) => JSON.parse(fs.readFileSync(path.join(M, a + '.json')))));
const YH = 40, yk = new Map(); for (const y of sehir.yollar) for (let i = 2; i < y.p.length; i += 2) { const q = [y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1], y.g / 2]; for (let a = Math.floor((Math.min(q[0], q[2]) - 14) / YH); a <= Math.floor((Math.max(q[0], q[2]) + 14) / YH); a++) for (let c = Math.floor((Math.min(q[1], q[3]) - 14) / YH); c <= Math.floor((Math.max(q[1], q[3]) + 14) / YH); c++) { const k = a + ',' + c; if (!yk.has(k)) yk.set(k, []); yk.get(k).push(q); } }
const yolPay = (x, z) => { let en = 14; for (const [ax, az, bx, bz, g] of yk.get(Math.floor(x / YH) + ',' + Math.floor(z / YH)) ?? []) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); en = Math.min(en, Math.hypot(ax + dx * t - x, az + dz * t - z) - g); } return en; };
const yuzPay = (p, L) => { const n = p.length / 2; let en = 14; for (const i of L) { const j = (i + 1) % n; for (let t = 0; t <= 1.001; t += 0.125) en = Math.min(en, yolPay(p[i * 2] + (p[j * 2] - p[i * 2]) * t, p[i * 2 + 1] + (p[j * 2 + 1] - p[i * 2 + 1]) * t)); } return en; };

const HK = 30, kova = new Map(), yakinlar = (h, R) => { const L = []; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const q of kova.get(Math.floor(h.x / HK) + a + ',' + (Math.floor(h.z / HK) + c)) ?? []) if (q !== h && Math.hypot(q.x - h.x, q.z - h.z) < R) L.push(q); return L; };
const sayac = { video: 0, elle: 0, siva: 0, briket: 0, kerpic: 0 };
// videodaki ve elle verilen evler önce: komşuları onlara göre renk seçer
H.sort((a, b) => (videolu.has(b) || b.sinif === 'e') - (videolu.has(a) || a.sinif === 'e') || a.x - b.x || a.z - b.z);
for (const h of H) {
  const { b } = h, r = (t) => hash(h.x, h.z, t), v = videolu.get(h), merkez = Math.hypot(h.x, h.z), kat = b.kat ?? 1; let s = h.sinif, c = null, aile = -1, komsu = yakinlar(h, 30);
  for (const k of ['bAralik', 'korkuluk', 'silmeRenk', 'pEn', 'pBoy', 'pAralik', 'tente', 'tenteRenk', 'kepenk']) delete b[k]; // alan sırası her koşuda aynı kalsın
  if (v) { c = v.renk; sayac.video++; } else if (s === 'e') { c = b.cephe; sayac.elle++; } else if (s === 'r') c = '#d9cfae'; else if (s === 'i') c = '#a7a49c'; else if (s === 'k') { c = KERPIC[Math.floor(r(1) * 4)]; sayac.kerpic++; } else if (s === 'b' && r(2) < (merkez < 700 ? 0.45 : 0.8)) { c = BRIKET[Math.floor(r(1) * 4)]; sayac.briket++; }
  if (!c) { sayac.siva++; const renkli = new Set(komsu.filter((q) => q.aile > 1 && Math.hypot(q.x - h.x, q.z - h.z) < 26).map((q) => q.aile));
    for (let d = 0; d < 12; d++) { aile = sec(AILE, r(10 + d)); if (aile > 1 && renkli.has(aile)) continue; const L = AILE[aile][1], a = rgb(L[Math.floor(r(30 + d) * L.length)]), par = 0.94 + 0.09 * r(50 + d), k = [r(70 + d) - 0.5, 0, r(90 + d) - 0.5]; c = hex(a.map((q, i) => Math.min(238, q * par + k[i] * 7))); if (komsu.every((q) => fark(q.b.cephe, c) > 9)) break; }
  }
  h.aile = aile; b.cephe = c; const taban = r(3); b.zemin = s === 'b' && BRIKET.includes(c) ? ton(c, 0.88) : taban < 0.6 ? ton(c, 0.87) : taban < 0.82 ? ['#a9a6a0', '#b5afa3', '#979aa0'][Math.floor(r(4) * 3)] : ton(c, 0.7);
  if (b.tur !== 'depo' && s !== 'k' && s !== 'i') {
    b.cerceve = CERCEVE[sec(CERCEVE, r(5))][1]; if (v && c === '#8e9db4') b.cerceve = '#efece6'; if (BRIKET.includes(c) && r(5) > 0.8) b.cerceve = '#6b4a36';
    if (b.tur === 'apartman' || (b.tur === 'mustakil' && kat >= 2)) {
      const uygun = !b.dukkan || yuzPay(b.p, b.onYuz ?? []) > 1.4; // balkon 1,2 m çıkar
      b.balkon = uygun && (kat >= 4 || (kat === 3 && r(6) < 0.62) || (kat === 2 && r(6) < (b.tur === 'apartman' ? 0.3 : 0.18)));
      if (b.balkon) { b.bAralik = r(7) < 0.62 ? 2 : 3; const q = r(8); b.korkuluk = q < 0.5 ? ton(c, 1.08) : q < 0.72 ? '#4a4c4f' : q < 0.9 ? '#e6e3dc' : ['#7d8b96', '#8a5a3a'][Math.floor(r(9) * 2)]; } else { delete b.bAralik; delete b.korkuluk; }
      b.silme = !!v?.bant || (kat >= 3 && r(20) < 0.7) || (kat === 2 && r(20) < 0.22); if (b.silme) { const q = r(21); b.silmeRenk = v?.bant ?? (q < 0.34 ? ton(c, 1.12) : q < 0.55 ? ton(c, 0.8) : BANT[Math.floor(r(22) * BANT.length)]); } else delete b.silmeRenk;
      const w = r(23); delete b.pEn; delete b.pBoy; delete b.pAralik; if (b.tur === 'apartman' && !b.balkon) Object.assign(b, w < 0.5 ? { pEn: 1.5, pBoy: 1.4, pAralik: 2.9 } : w < 0.75 ? { pEn: 1.9, pBoy: 1.5, pAralik: 3.4 } : { pEn: 1.2, pBoy: 1.5, pAralik: 2.6 }); else if (b.tur === 'apartman' && w < 0.35) Object.assign(b, { pEn: 1.7, pBoy: 1.4, pAralik: 3.4 });
    } else if (b.tur === 'mustakil') { const w = r(23); delete b.pEn; delete b.pBoy; delete b.pAralik; if (w < 0.22) Object.assign(b, { pEn: 1.5, pBoy: 1.2, pAralik: 3.8 }); }
    if (b.sagir) b.sagirRenk = r(24) < 0.5 ? '#a7a49c' : ton(c, 0.94);
  }
  const kk = Math.floor(h.x / HK) + ',' + Math.floor(h.z / HK); if (!kova.has(kk)) kova.set(kk, []); kova.get(kk).push(h);
}
// dükkân bandı ve tente: 32 m içindeki dükkânlarla aynı renk olmaz (olabildiğince)
const DK = H.filter((h) => h.b.dukkan), bitti = []; for (const h of DK) { const { b } = h, r = (t) => hash(h.x, h.z, t), y = bitti.filter((q) => Math.hypot(q.x - h.x, q.z - h.z) < 32), sira = (L, t, al) => { const i0 = Math.floor(r(t) * L.length); let en = null; for (let i = 0; i < L.length; i++) { const c = L[(i0 + i * 5) % L.length], k = y.filter((q) => q.b[al] === c).length; if (!en || k < en[0]) en = [k, c]; } return en[1]; };
  b.tabelaRenk = sira(TABELA, 40, 'tabelaRenk'); b.tente = r(41) < 0.42 && yuzPay(b.p, b.onYuz ?? []) > 1.75; if (b.tente) b.tenteRenk = sira(TENTE, 42, 'tenteRenk'); else delete b.tenteRenk; b.kepenk = ['#9aa3a8', '#8c9397', '#6f7f8c', '#b4b1a8'][Math.floor(r(43) * 4)]; bitti.push(h); }

for (const h of H) h.S[h.i] = JSON.stringify(h.b) + h.son;
if (!BAK) { for (const q of P) { if (!q.S[0].includes(IZ)) q.S[0] = q.S[0].replace('araclar/mahalle-kur.mjs üretir', `araclar/mahalle-kur.mjs ve ${IZ} üretir`); if (!q.S[0].includes(IZ)) throw new Error(q.ad + ': iz yazılamadı'); JSON.parse(q.S.join('\n')); fs.writeFileSync(q.yol, q.S.join('\n')); } fs.writeFileSync(SINIF, JSON.stringify(sinif) + '\n'); }

// ---------------- sayılar ve pencere ön ayarı (oyunun üreticisiyle) ----------------
const say = (f) => new Set(H.map(f).filter((q) => q !== undefined)).size; console.log(`${BAK ? 'BAKILDI' : 'YAZILDI'}: ${H.length} bina, cephe rengi ${say((h) => h.b.cephe)}, balkonlu ${H.filter((h) => h.b.balkon).length}, kat bandı ${H.filter((h) => h.b.silme).length} (${say((h) => h.b.silmeRenk)} renk), dükkânlı ${DK.length}, band rengi ${say((h) => h.b.tabelaRenk)}, tenteli ${DK.filter((h) => h.b.tente).length} (${say((h) => h.b.tenteRenk)} renk), videodan ${sayac.video}${bulunamadi ? ' (bulunamayan ' + bulunamadi + ')' : ''}, elle ${sayac.elle}, tahmin sıva ${sayac.siva}, briket ${sayac.briket}, kerpiç ${sayac.kerpic}`);
let ayni = 0, cift = 0; for (const h of H) for (const q of yakinlar(h, 18)) { cift++; if (q.b.cephe === h.b.cephe) ayni++; } console.log(`18 m içindeki komşuyla aynı renk: ${ayni / 2} / ${cift / 2}`);
{ const { binaYap, varsayilanTanim, Toplayici } = await import('../ornek/bina.js'), { cepheKayit } = await import('../ornek/bina-cephe.js'); let u0 = 0; for (const h of H) { const { p, ...ek } = h.b, t = new Toplayici(), z = { y: () => 0, yuzeyY: () => 0 }; const T = { ...varsayilanTanim({ id: 'x', p, kat: ek.kat, dukkan: ek.dukkan }), ...ek, taban: p }; binaYap(T, z, t, {}); u0 += t.ni / 3; } console.log('pencere ön ayarı', cepheKayit({ P: 99, W: 9, H: 9, alt: 9, katY: 9, zY: 9 }), '/ 399, bütün binaların üçgeni', Math.round(u0)); }
