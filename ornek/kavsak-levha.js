// Iğdır kavşağının ve çevre yolunun tabelaları: hepsi tek tuvalde, bütün bölgeler aynı dokuyu ve malzemeyi kullanır; bölge başına bir ağ, bir çizim.
//   Yazılar yalnız iş türüdür; uydurma işyeri adı, telefon, marka yok. Gerçek ad yalnız ikisinde: ERTUR HOTEL (kullanıcının videosunda okunuyor), GRAND AĞA HOTEL (OpenStreetMap).
//   levhaAg(ad, L, K, zemin, mobil) → { ag, ucgen }   L: [{ F, s: [s0, s1], y: [y0, y1], o, no }]  F: tutak-ortak.js yuz()   |   levhaGece(n)
import * as THREE from './lib/three.module.js';
import { levhaCiz } from './levha-cizim.js';
import { yazi, dolgu } from './tutak-levha.js';

const EN = 2048, BOY = 1024, HG = 512, HY = 96; // hücre: 512 × 96 (en/boy 5,33); altta özel levhalar
// [yazı, alt satır, zemin, yazı rengi, biçim, simge]
export const IS = [
  ['LASTİK', 'TAMİR · BALANS', '#f2c21b', '#17171a', 'isikli', 'cark'], ['OTO ELEKTRİK', 'AKÜ · MARŞ', '#1f3f78', '#ffffff', 'isikli', 'ampul'], ['KAPORTA BOYA', '', '#e9e7e0', '#a01d24', 'teneke', 'firca'], ['YEDEK PARÇA', 'AĞIR VASITA', '#b3261e', '#ffffff', 'isikli', 'cark'],
  ['OTO YIKAMA', 'YAĞLAMA', '#2a7fb5', '#ffffff', 'harf', 'damla'], ['AKÜ', 'OTO · TRAKTÖR', '#22252b', '#f2c21b', 'isikli', 'ampul'], ['ROT BALANS', '', '#e6e3da', '#1f4e8c', 'serit', 'cark'], ['EGZOZ', 'TAMİR · MONTAJ', '#7c2a22', '#f3ead6', 'teneke', null],
  ['MOTOR TAMİR', 'DİZEL · BENZİNLİ', '#2f5d3a', '#ffffff', 'teneke', 'cark'], ['RADYATÖR', '', '#d9d6cc', '#22344a', 'teneke', null], ['FREN · BALATA', '', '#c8472a', '#ffffff', 'isikli', 'cark'], ['OTO CAM', 'DÖŞEME', '#e8ecec', '#0f6f86', 'serit', null],
  ['YAĞ DEĞİŞİM', 'FİLTRE', '#d98a1d', '#1c1c1e', 'isikli', 'damla'], ['OTO GALERİ', 'ALIM · SATIM', '#16365c', '#ffffff', 'harf', null], ['MAZOT POMPASI', 'ENJEKTÖR', '#4a5a50', '#f1eee4', 'teneke', null], ['TORNA · KAYNAK', '', '#8f8a80', '#1d1d1f', 'teneke', 'cekic'],
  ['NAKLİYAT', 'ŞEHİRLERARASI', '#14406e', '#ffffff', 'harf', null], ['TIR PARKI', '', '#1f5fa8', '#ffffff', 'isikli', null], ['BRANDA', 'TENTE · ÇADIR', '#2e7d4f', '#ffffff', 'teneke', 'semsiye'], ['İŞ MAKİNESİ', 'KEPÇE · VİNÇ', '#e0a81f', '#1a1a1c', 'isikli', null],
  ['MARKET', '', '#c2281f', '#ffffff', 'isikli', 'sepet'], ['LOKANTA', 'ÇORBA · PİDE', '#1c1b1a', '#ecc260', 'harf', 'catal'], ['ÇAY EVİ', '', '#54361f', '#f2dfb6', 'ahsap', 'cay'], ['HIRDAVAT', 'BOYA · NALBUR', '#ef8a1d', '#1c1c1e', 'isikli', 'cekic'],
  ['İNŞAAT MALZEMESİ', '', '#26394d', '#ffffff', 'harf', 'baret'], ['DEMİR · PROFİL', '', '#8a8d8f', '#7a1d1a', 'teneke', null], ['PVC DOĞRAMA', 'CAM BALKON', '#f1f2f0', '#1f6f9f', 'serit', null], ['MOBİLYA', '', '#6b3f28', '#f3e4c4', 'ahsap', 'koltuk'],
  ['TOPTAN GIDA', '', '#2f7a3f', '#ffffff', 'isikli', 'cuval'], ['YEM · GÜBRE', 'TARIM', '#dcd3b4', '#2f5d3a', 'teneke', 'cuval'], ['HALI YIKAMA', '', '#1f7a92', '#ffffff', 'isikli', 'hali'], ['ECZANE', '', '#f6f7f5', '#c8202b', 'isikli', 'e'],
];
export const NO = Object.fromEntries(IS.map((q, i) => [q[0], i])); // yazı → hücre
// özel levhalar: [ad, x, y, en, boy, çiz]
const satir = (g, w, y, h, ad, r) => { dolgu(g, '#10181d', w * 0.1, y, w * 0.8, h); yazi(g, ad, w * 0.14, y + h * 0.54, h * 0.5, '#e9e7df', { hiza: 'left', en: w * 0.4 }); dolgu(g, r, w * 0.6, y + h * 0.22, w * 0.25, h * 0.56); };
const OZEL = [
  // direkli otel levhası: kırmızı çerçeveli beyaz pano, lacivert yazı; altında kırmızı yuvarlak nişan ve beyaz fiyat şeritleri (videodaki düzen; küçük yazılar okunmuyor, boş)
  ['ertur', 0, 768, 320, 160, (g, w, h) => { dolgu(g, '#a8323a', 0, 0, w, h); dolgu(g, '#f0eee8', 6, 6, w - 12, h - 12); yazi(g, 'ERTUR', w * 0.5, h * 0.38, h * 0.42, '#1d2c4f', { en: w * 0.86, kalin: 900 }); yazi(g, 'HOTEL', w * 0.5, h * 0.75, h * 0.38, '#1d2c4f', { en: w * 0.86, kalin: 900, ara: 4 }); }],
  ['nisan', 0, 928, 96, 96, (g, w, h) => { dolgu(g, '#eceae3', 0, 0, w, h); g.fillStyle = '#b3241f'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.42, 0, 7); g.fill(); g.strokeStyle = '#eceae3'; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, h / 2, h * 0.25, 0, 7); g.stroke(); }],
  ['fiyat-ak', 96, 928, 128, 96, (g, w, h) => { dolgu(g, '#c9c7c0', 0, 0, w, h); for (let i = 0; i < 4; i++) { dolgu(g, '#f1efe9', 4, 3 + (i * h) / 4, w - 8, h / 4 - 5); dolgu(g, '#3b4048', 10, 9 + (i * h) / 4, w * (0.3 + 0.08 * (i % 3)), h / 4 - 16); dolgu(g, i === 2 ? '#a8323a' : '#3b4048', w * 0.62, 8 + (i * h) / 4, w * 0.28, h / 4 - 14); } }],
  ['duz', 224, 928, 96, 96, (g, w, h) => dolgu(g, '#ffffff', 0, 0, w, h)], // düz beyaz: köşe rengiyle boyanan parçalar (teller)
  ['ertur-uzun', 320, 768, 512, 96, (g, w, h) => { dolgu(g, '#e9e6dd', 0, 0, w, h); yazi(g, 'ERTUR HOTEL', w / 2, h * 0.54, h * 0.66, '#8f1f1b', { en: w * 0.92, kalin: 900, ara: 4 }); }],
  ['aga', 320, 864, 512, 96, (g, w, h) => { dolgu(g, '#17181a', 0, 0, w, h); yazi(g, 'GRAND AĞA HOTEL', w / 2, h * 0.54, h * 0.52, '#e8d9b0', { en: w * 0.92, kalin: 700, ara: 5 }); }],
  // istasyon: fiyat panosu (rakamsız, markasız) ve sundurma alnı
  ['fiyat', 832, 768, 160, 256, (g, w, h) => { dolgu(g, '#1f7a5c', 0, 0, w, h); ['BENZİN', 'MOTORİN', 'OTOGAZ', 'MARKET'].forEach((a, i) => satir(g, w, h * (0.06 + i * 0.235), h * 0.19, a, i < 3 ? '#23302a' : '#8d1f1a')); }],
  ['pompa', 992, 768, 256, 256, (g, w, h) => { dolgu(g, '#1f8f98', 0, 0, w, h); g.fillStyle = '#f0f0ea'; g.beginPath(); g.arc(w / 2, h * 0.42, h * 0.3, 0, 7); g.fill(); g.fillStyle = '#2c8a4a'; g.beginPath(); g.arc(w / 2, h * 0.42, h * 0.24, 0, 7); g.fill(); dolgu(g, '#f0f0ea', w * 0.41, h * 0.28, w * 0.14, h * 0.27); dolgu(g, '#2c8a4a', w * 0.435, h * 0.31, w * 0.09, h * 0.08); yazi(g, 'AKARYAKIT', w / 2, h * 0.86, h * 0.15, '#ffffff', { en: w * 0.9 }); }],
  ['akaryakit-ak', 1248, 768, 512, 64, (g, w, h) => { dolgu(g, '#eceae4', 0, 0, w, h); dolgu(g, '#b3241f', 0, h * 0.8, w, h * 0.2); yazi(g, 'AKARYAKIT', w / 2, h * 0.42, h * 0.62, '#b3241f', { en: w * 0.8, ara: 8 }); }],
  ['akaryakit-turkuaz', 1248, 832, 512, 64, (g, w, h) => { dolgu(g, '#1f8f98', 0, 0, w, h); yazi(g, 'AKARYAKIT', w / 2, h * 0.54, h * 0.62, '#ffffff', { en: w * 0.8, ara: 8 }); }],
  ['otogaz', 1248, 896, 256, 64, (g, w, h) => { dolgu(g, '#e8e6df', 0, 0, w, h); yazi(g, 'OTOGAZ', w / 2, h * 0.54, h * 0.62, '#1f5fa8', { en: w * 0.86 }); }],
  ['durak', 1504, 896, 256, 64, (g, w, h) => { dolgu(g, '#1f8f98', 0, 0, w, h); yazi(g, 'DURAK', w / 2, h * 0.54, h * 0.62, '#ffffff', { en: w * 0.86 }); }],
  // duvara elle yazılmış yazılar
  ['yazi-yikama', 1760, 768, 288, 64, (g, w, h) => boya(g, w, h, 'OTO YIKAMA', '#1f4e8c')], ['yazi-lastik', 1760, 832, 288, 64, (g, w, h) => boya(g, w, h, 'LASTİK TAMİRİ', '#8f1f1b')], ['yazi-hurda', 1760, 896, 288, 64, (g, w, h) => boya(g, w, h, 'HURDA ALINIR', '#26282a')], ['yazi-kaynak', 1760, 960, 288, 64, (g, w, h) => boya(g, w, h, 'KAYNAK · TORNA', '#1f5a3a')],
];
function boya(g, w, h, ad, renk) { dolgu(g, '#cfc9bb', 0, 0, w, h); g.save(); g.translate(w / 2, h * 0.54); g.rotate(-0.012); yazi(g, ad, 0, 0, h * 0.62, renk, { en: w * 0.9, kalin: 700 }); g.restore(); g.globalAlpha = 0.25; for (let i = 0; i < 26; i++) dolgu(g, i % 3 ? '#cfc9bb' : '#8f8877', (Math.sin(i * 12.9) * 0.5 + 0.5) * w, (Math.sin(i * 78.2) * 0.5 + 0.5) * h, 5 + (i % 5) * 4, 2 + (i % 3)); g.globalAlpha = 1; }
const YER = new Map(OZEL.map((q) => [q[0], q.slice(1, 5)]));
const KARANLIK = OZEL.filter((q) => q[0].startsWith('yazi-') || q[0] === 'duz').map((q) => q.slice(1, 5));

let ortak = null;
function malzeme(mobil) {
  if (ortak?.mobil === mobil) return ortak.m; let map = null, isik = null;
  if (typeof document !== 'undefined') {
    const k = mobil ? 0.5 : 1, c = document.createElement('canvas'); c.width = EN * k; c.height = BOY * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#8f8a80'; g.fillRect(0, 0, EN, BOY);
    IS.forEach(([ad, alt, zemin, renk, bicim, simge], i) => levhaCiz(g, (i % 4) * HG, Math.floor(i / 4) * HY, HG, HY, { yazi: ad, alt, zemin, renk, bicim, simge, tohum: i + 11, kir: 1.5 }));
    for (const [, x, y, w, h, ciz] of OZEL) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); ciz(g, w, h); g.restore(); }
    const doku = (t) => { const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = mobil ? 2 : 8; return d; }; map = doku(c);
    const t = document.createElement('canvas'), k2 = k / 4; t.width = EN * k2; t.height = BOY * k2; const q = t.getContext('2d'); q.drawImage(c, 0, 0, t.width, t.height); q.fillStyle = '#000000'; for (const v of KARANLIK) q.fillRect(...v.map((n) => n * k2)); // duvar yazısı ve boyalı teneke gece parlamaz
    IS.forEach((s, i) => { if (s[4] === 'teneke' || s[4] === 'ahsap') q.fillRect((i % 4) * HG * k2, Math.floor(i / 4) * HY * k2, HG * k2, HY * k2); }); isik = doku(t);
  }
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: isik }); m.userData.outlineParameters = { visible: false }; ortak = { mobil, m }; return m; // dükkân tabelalarıyla aynı kuruluş: yeni gölgelendirici derlenmez
}
export const levhaGece = (n = 0) => { if (ortak) ortak.m.emissiveIntensity = n * 0.34; };

export function levhaAg(ad, L, [ox, oy, oz], mobil, tel = []) { // tel: [[a, b, yarıçap]] üç yüzlü ince tel
  if (!L.length && !tel.length) return null; const P = [], N = [], C = [], U = [], I = [];
  for (const { F, s: [s0, s1], y: [y0, y1], o = 0.02, no, solgun = 1 } of L) {
    const [x, y, w, h] = typeof no === 'string' ? YER.get(no) : [(no % 4) * HG, Math.floor(no / 4) * HY, HG, HY], p = 2, u0 = (x + p) / EN, u1 = (x + w - p) / EN, v1 = 1 - (y + p) / BOY, v0 = 1 - (y + h - p) / BOY, k = P.length / 3;
    for (const q of [F.P(s0, y0, o), F.P(s1, y0, o), F.P(s1, y1, o), F.P(s0, y1, o)]) { P.push(q[0] - ox, q[1] - oy, q[2] - oz); N.push(...F.n); C.push(solgun, solgun, solgun); } U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const [dx, dy, dw, dh] = YER.get('duz'), du = (dx + dw / 2) / EN, dv = 1 - (dy + dh / 2) / BOY; for (const [a, b, r] of tel) {
    const X = b[0] - a[0], Z = b[2] - a[2], l = Math.hypot(X, Z) || 1, k = P.length / 3, H = [[-Z / l, 0.5, X / l], [Z / l, 0.5, -X / l], [0, -1, 0]]; for (const q of [a, b]) for (const n of H) { P.push(q[0] + n[0] * r - ox, q[1] + n[1] * r - oy, q[2] + n[2] * r - oz); N.push(...n); C.push(0.02, 0.021, 0.023); U.push(du, dv); }
    for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) I.push(k + i, k + i + 3, k + j, k + j, k + i + 3, k + j + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
  const a = new THREE.Mesh(g, malzeme(mobil)); a.name = `${ad}_levha`; a.position.set(ox, oy, oz); a.receiveShadow = true; a.updateMatrix(); a.matrixAutoUpdate = false; return { ag: a, ucgen: I.length / 3 };
}
