// Yürüme çarşısının eşya çizimleri (makine-orgu.js nesnesiyle; +Z caddeye bakar): siyah çıtalı çöp kutusu, turuncu mavi geri dönüşüm kutusu,
// etiketli elektrik dolabı, turkuaz giysi kumbarası, çizgili tenteli sokak tezgâhı, camlı sıcak yiyecek tezgâhının ayağı, menü panoları, bisiklet, çiçeklik.
// Kaynak: v02, v06, v10 ve iki eski yürüyüş videosu. Bank ile çiçeklik videolarda görünmüyor (kullanıcının isteği; taksi durağı ucunda).
import * as THREE from './lib/three.module.js';
import { yuzey } from './makine-orgu.js';
import { bankCiz, carsiCopCiz, carsiDolapCiz, carsiMasaCiz, cayMasasiCiz } from './sokak-esya.js';

const PI = Math.PI, DIK = [0, 0, 0, 0, 0, PI / 2], sf = { pah: 0 }, R = {}, r = (hex) => (R[hex] ??= yuzey(hex, 0.6, 0, 0)), rast = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

export const CARSI_ESYA = {
  cop: carsiCopCiz, dolap: carsiDolapCiz, masa: carsiMasaCiz,
  siyahCop(o) { // süslü ayak, çıtalı kova, iki yanında yuvarlak beyaz arma, tepesinde topuz
    const K = r('#1a1c1d'), C = r('#26292a');
    o.torna(K, [[0, 0], [0, 0.16], [0.03, 0.15], [0.07, 0.07], [0.16, 0.05], [0.22, 0.085], [0.28, 0.05], [0.42, 0.05], [0.47, 0.13], [0.5, 0.2]], 10, DIK);
    o.torna(C, [[0.49, 0], [0.49, 0.18], [1.1, 0.2], [1.1, 0.17], [1.0, 0.16], [1.0, 0]], 12, DIK); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * PI * 2; o.kutu(K, 0.05, 0.62, 0.02, [Math.sin(a) * 0.205, 0.8, Math.cos(a) * 0.205, 0, a, 0], sf); }
    for (const y of [0.5, 1.09]) o.torna(K, [[y - 0.014, 0.2], [y - 0.014, 0.222], [y + 0.014, 0.222], [y + 0.014, 0.2]], 14, DIK);
    for (const a of [0, PI / 2, PI, -PI / 2]) o.cubuk(K, [Math.sin(a) * 0.2, 1.1, Math.cos(a) * 0.2], [Math.sin(a) * 0.05, 1.27, Math.cos(a) * 0.05], 0.011, 0.011, 5, true); o.torna(K, [[1.24, 0], [1.24, 0.09], [1.3, 0.06], [1.34, 0.025], [1.36, 0.05], [1.41, 0.05], [1.44, 0]], 10, DIK);
    for (const s of [1, -1]) { o.silindir(r('#eceae2'), 0.1, 0.02, 14, [s * 0.222, 0.83, 0], sf); o.silindir(r('#9aa1a0'), 0.045, 0.024, 10, [s * 0.222, 0.83, 0], sf); }
  },
  ikili(o) { // turuncu ve mavi iki gözlü geri dönüşüm kutusu
    o.kutu(r('#b9953a'), 0.94, 1.0, 0.44, [0, 0.55, 0], { pah: 0.015 }); o.kutu(r('#3b3f42'), 0.96, 0.05, 0.46, [0, 0.03, 0], sf); o.kutu(r('#c9a94a'), 0.98, 0.04, 0.48, [0, 1.07, 0], { pah: 0.01 });
    for (const s of [1, -1]) { const X = s * 0.232, B = r(s > 0 ? '#e08a22' : '#2b86bd'); for (const z of [1, -1]) { o.kutu(B, 0.42, 0.9, 0.02, [X, 0.53, z * 0.222], { pah: 0.006 }); o.kutu(r('#1c1e1f'), 0.27, 0.13, 0.01, [X, 0.86, z * 0.234], sf); o.kutu(r('#f1efe8'), 0.13, 0.17, 0.006, [X, 0.53, z * 0.235], sf); } o.kutu(B, 0.02, 0.9, 0.38, [s * 0.472, 0.53, 0], sf); }
  },
  etiketli(o) { // üstü etiket ve ilan dolu yüksek dolap
    const G = r('#8b9490'), K = r('#7b8480'); o.kutu(r('#6a716e'), 0.84, 0.1, 0.54, [0, 0.05, 0], sf); o.kutu(G, 0.8, 1.45, 0.5, [0, 0.82, 0], { pah: 0.015 }); o.kutu(K, 0.9, 0.05, 0.6, [0, 1.57, 0, 0.06], { pah: 0.012 });
    for (const z of [1, -1]) { o.kutu(K, 0.7, 1.3, 0.012, [0, 0.83, z * 0.252], { pah: 0.004 }); for (let i = 0; i < 4; i++) o.kutu(r('#5b6260'), 0.24, 0.012, 0.01, [0.12, 0.3 + i * 0.035, z * 0.26], sf);
      for (const [x, y, w, h, c] of [[-0.02, 1.33, 0.42, 0.26, '#dfe9ee'], [-0.16, 1.02, 0.2, 0.26, '#e9e6dc'], [0.13, 0.98, 0.24, 0.17, '#8fb2c4'], [0.05, 0.76, 0.16, 0.2, '#c9463c'], [-0.2, 0.68, 0.18, 0.14, '#d8d2c2'], [0.2, 0.62, 0.13, 0.16, '#3d4a52'], [-0.05, 0.52, 0.22, 0.12, '#e3c14a']]) o.kutu(r(c), w, h, 0.004, [x * z, y, z * 0.262, 0, 0, (rast(y * 9, x * 7) - 0.5) * 0.2], sf); }
    for (const [y, c] of [[1.2, '#dbe4e6'], [0.85, '#b9b2a2']]) for (const s of [1, -1]) o.kutu(r(c), 0.004, 0.28, 0.2, [s * 0.402, y, 0.06], sf);
  },
  kumbara(o) { // turkuaz giysi kumbarası
    const T = r('#2c98a6'), K = r('#237c88'); o.kutu(r('#4c5254'), 1.06, 0.12, 0.96, [0, 0.06, 0], sf); o.kutu(T, 1.1, 1.5, 1.0, [0, 0.86, 0], { pah: 0.03 });
    for (const s of [1, -1]) o.kutu(K, 1.16, 0.045, 0.58, [0, 1.73, s * 0.26, s * 0.38], { pah: 0.01 }); for (const s of [1, -1]) o.kutu(T, 1.06, 0.2, 0.02, [0, 1.66, s * 0.47], sf);
    for (const z of [1, -1]) { o.kutu(r('#e9f1f0'), 0.82, 0.42, 0.012, [0, 0.95, z * 0.505], sf); o.kutu(r('#1f6f7a'), 0.66, 0.07, 0.006, [0, 1.05, z * 0.514], sf); for (let i = 0; i < 2; i++) o.kutu(r('#6fa6ab'), 0.6 - i * 0.14, 0.035, 0.006, [0, 0.92 - i * 0.07, z * 0.514], sf); o.kutu(r('#16393f'), 0.56, 0.2, 0.012, [0, 1.42, z * 0.505], sf); } for (const s of [1, -1]) o.kutu(K, 0.012, 1.3, 0.8, [s * 0.552, 0.84, 0], sf);
  },
  tezgah(o) { // koyu bordo arabalı tezgâh: camlı bölme, altın çizgili krem tente
    const B = r('#5d2520'), C = r('#f1e8d2'), A = r('#c29a45'); o.kutu(B, 1.35, 0.72, 0.74, [0, 0.56, 0], { pah: 0.015 }); o.kutu(r('#7a3830'), 1.42, 0.05, 0.82, [0, 0.94, 0], { pah: 0.01 }); for (const s of [1, -1]) o.silindir(r('#2a2c2e'), 0.17, 0.06, 14, [s * 0.5, 0.17, 0.34, 0, PI / 2, 0], sf);
    for (const z of [1, -1]) { o.kutu(r('#efece2'), 0.5, 0.3, 0.012, [0.1 * z, 0.62, z * 0.375], sf); o.kutu(r('#6d3a2a'), 0.36, 0.05, 0.004, [0.1 * z, 0.68, z * 0.383], sf); } for (const x of [0.62, -0.62]) for (const z of [0.33, -0.33]) o.dikey(r('#b9bcba'), 0.016, 1.06, 6, x, 1.49, z, sf);
    o.kutu(r('#e8c98a'), 1.1, 0.24, 0.5, [0, 1.1, 0], { pah: 0.03 }); o.kutu(r('#c98f3f'), 0.9, 0.12, 0.36, [0, 1.27, 0], { pah: 0.03 }); o.kutu(r('#d9dcda'), 1.26, 0.025, 0.68, [0, 1.52, 0], sf);
    for (const z of [1, -1]) for (let i = 0; i < 11; i++) { const x = -0.8 + i * 0.16; o.kutu(i % 2 ? A : C, 0.16, 0.022, 0.62, [x, 2.13, z * 0.28, z * 0.42], sf); o.kutu(i % 2 ? A : C, 0.16, 0.13, 0.012, [x, 1.945, z * 0.565], sf); } for (const s of [1, -1]) o.kutu(C, 0.012, 0.13, 1.12, [s * 0.88, 1.945, 0], sf);
  },
  totem(o) { // dükkânın önündeki ışıklı ayaklı kutu: bej yanlar, koyu çerçeve, eğik beyaz tabla
    const K = r('#3f4142'), B = r('#cdb48f'); o.kutu(K, 0.86, 0.08, 0.6, [0, 0.04, 0], sf); o.kutu(B, 0.8, 1.02, 0.54, [0, 0.58, 0], { pah: 0.01 }); for (const x of [1, -1]) for (const z of [1, -1]) o.kutu(K, 0.06, 1.05, 0.06, [x * 0.39, 0.6, z * 0.26], sf); o.kutu(K, 0.88, 0.06, 0.64, [0, 1.13, 0, 0.12], { pah: 0.01 }); o.kutu(r('#eceae4'), 0.78, 0.012, 0.52, [0, 1.166, 0, 0.12], sf);
  },
  beyaz(o) { // beyaz soğutmalı dolap
    o.kutu(r('#e6e8e8'), 0.98, 1.2, 0.72, [0, 0.66, 0], { pah: 0.03 }); o.kutu(r('#c5cacb'), 1.02, 0.05, 0.76, [0, 1.28, 0], { pah: 0.012 }); o.kutu(r('#54595b'), 0.94, 0.08, 0.68, [0, 0.04, 0], sf); for (const z of [1, -1]) { o.silindir(r('#23272a'), 0.17, 0.012, 16, [0, 0.82, z * 0.364, 0, PI / 2, 0], sf); o.silindir(r('#e6e8e8'), 0.07, 0.016, 10, [0, 0.82, z * 0.364, 0, PI / 2, 0], sf); } o.kutu(r('#9aa0a2'), 0.02, 0.5, 0.03, [0.42, 0.8, 0.37], sf);
  },
  ayakli(o) { // iki yüzü menü yazılı ayaklı pano
    for (const s of [1, -1]) o.yer([0, 0, s * 0.16, -s * 0.22, 0, 0], () => { o.kutu(r('#e5e3dc'), 0.62, 1.02, 0.025, [0, 0.55, 0], { pah: 0.006 }); o.kutu(r(s > 0 ? '#7c2420' : '#233038'), 0.52, 0.84, 0.006, [0, 0.58, s * 0.016], sf); o.kutu(r('#f0ddb0'), 0.4, 0.12, 0.004, [0, 0.9, s * 0.02], sf); for (let i = 0; i < 5; i++) o.kutu(r(i % 2 ? '#d9b26a' : '#efe9dc'), 0.36 - (i % 3) * 0.06, 0.035, 0.004, [0, 0.74 - i * 0.09, s * 0.02], sf); });
  },
  menu(o) { // altı fotoğraflı kırmızı menü panosu
    for (const x of [0.36, -0.36]) o.kutu(r('#3a3c3d'), 0.05, 0.05, 0.42, [x, 0.03, 0], sf); o.kutu(r('#efe9d6'), 0.94, 1.32, 0.06, [0, 0.76, 0], { pah: 0.01 });
    for (const z of [1, -1]) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { o.kutu(r('#a82a22'), 0.4, 0.37, 0.006, [(i - 0.5) * 0.45, 0.33 + j * 0.42, z * 0.033], sf); o.silindir(r(['#d99a4a', '#8a3a22', '#e6c87a'][(i + j) % 3]), 0.12, 0.01, 10, [(i - 0.5) * 0.45, 0.34 + j * 0.42, z * 0.034, 0, PI / 2, 0], sf); }
  },
  bisiklet(o) { // sepet kutulu bisiklet; boyu caddeye paralel (X)
    o.yer([0, 0, 0, 0, PI / 2, 0], () => { const F = r('#c9cdcf'), K = r('#1c1e20'), T = [[0, 0.3, 0.52], [0, 0.3, -0.5]]; for (const t of T) { o.geo(K, new THREE.TorusGeometry(0.28, 0.022, 6, 18), [...t, 0, PI / 2, 0]); for (let i = 0; i < 4; i++) o.kutu(r('#a9adaf'), 0.006, 0.54, 0.006, [...t, (i * PI) / 4], sf); }
      const c = (a, b, k = 0.017) => o.cubuk(F, a, b, k, k, 6, true); c([0, 0.3, -0.06], [0, 0.8, -0.2]); c([0, 0.3, -0.06], [0, 0.72, 0.34]); c([0, 0.5, -0.1], [0, 0.66, 0.34]); c(T[1], [0, 0.3, -0.06], 0.013); c(T[1], [0, 0.62, -0.16], 0.011); c(T[0], [0, 0.98, 0.3], 0.015);
      o.boru(K, [[0.27, 1.0, 0.16], [0.14, 1.03, 0.28], [-0.14, 1.03, 0.28], [-0.27, 1.0, 0.16]], 0.013, 5, 8); o.kutu(K, 0.17, 0.06, 0.25, [0, 0.85, -0.22], { pah: 0.02 }); o.kutu(r('#74797c'), 0.14, 0.02, 0.36, [0, 0.66, -0.5], sf); o.kutu(r('#1e2022'), 0.34, 0.27, 0.34, [0, 0.81, -0.54], { pah: 0.03 }); o.cubuk(r('#83898c'), [0, 0.28, -0.05], [0.2, 0, -0.1], 0.01, 0.01, 5, true); });
  },
  cay: (o) => cayMasasiCiz(o, { tabure: 4 }), bank: (o) => bankCiz(o, 1.7),
  saksi(o) { // yuvarlak beton çiçeklik
    o.torna(r('#a9a496'), [[0, 0], [0, 0.36], [0.05, 0.4], [0.42, 0.5], [0.5, 0.5], [0.5, 0.43], [0.44, 0.42], [0.44, 0]], 14, DIK); o.torna(r('#4a3b2c'), [[0.445, 0], [0.45, 0.42]], 12, DIK);
    for (let i = 0; i < 9; i++) { const a = (i / 8) * PI * 2, d = i === 8 ? 0 : 0.24, h = 0.17 + rast(i, 3) * 0.07; o.geo(r(['#4f6e33', '#5f7f3b', '#45622e'][i % 3]), new THREE.IcosahedronGeometry(1, 1), [Math.cos(a) * d, 0.5 + h * 0.5, Math.sin(a) * d, i, i * 2, 0], [h, h * 0.95, h]); }
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.06 + 0.31 * rast(i, 5); o.kutu(r(['#c9394a', '#e8b93a', '#e9e4ea', '#b5487f'][i % 4]), 0.05, 0.04, 0.05, [Math.cos(a) * d, 0.7 + 0.1 * rast(i, 7) - d * 0.24, Math.sin(a) * d, a, a, 0], sf); }
  },
};
// yürüyeni durduran taban: yarı en (X), yarı boy (Z)
export const CARSI_KATI = { cop: [0.36, 0.26], siyahCop: [0.23, 0.23], ikili: [0.49, 0.24], dolap: [0.56, 0.33], etiketli: [0.45, 0.3], kumbara: [0.58, 0.53], masa: [0.98, 0.42], tezgah: [0.78, 0.46], totem: [0.45, 0.33], beyaz: [0.51, 0.38], ayakli: [0.32, 0.3], menu: [0.48, 0.21], bisiklet: [0.82, 0.24], cay: [0.62, 0.6], bank: [0.88, 0.3], saksi: [0.48, 0.48], kulube: [1.06, 1.06] };
