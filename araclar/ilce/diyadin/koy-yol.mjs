// Diyadin köy ve kır yollarının elle onarımı (uydu karesine bakılarak; hepsi aynı seviyede, OSM'de köprü ya da katman etiketi yok). diyadin-arazi.mjs araziyi yola oturtmadan önce çağırır; kaç kez koşulsa aynı sonuç.
//   Yerler koordinatla bulunur (yol numarası ham veriyle değişir). Bulunamayan yer ilk koşuda zaten onarılmıştır.
import { koseleriYumusat } from '../../../ornek/yol-yumusat.js'; import { yolAc } from '../../ilce-koy-yolac.mjs';
const R = 2.5, r1 = (v) => Math.round(v * 10) / 10, uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// kesişen ama ortak düğümü olmayan yollar: o noktada ortak düğüm
const BAG = [[-7439.9, 6568.6], [-10374.7, -1249.7], [-17125.8, -1797.3], [3132.3, 9033.6], [-228, 10373.9], [-4291.7, -642.7], [687.1, 32449.2], [8966.2, 10015.1], [8781.8, 9638]];
// ucu öbür yolun üstünde boydan boya giden ya da yolu geçip boşta biten yol: `uc`tan `kal`a kadarı atılır, yol `bag`da bağlanır
const KES = [
  { uc: [-6544, 12193.2], kal: [-6507, 12158.4], bag: [-6525.5, 12162.4] }, { uc: [-7787.9, -2675.9], kal: [-7769.4, -2710], bag: [-7773.8, -2694.9] }, { uc: [-5369.5, -4477.3], kal: [-5346.1, -4450.3], bag: [-5367.4, -4474.9] },
  { uc: [-3466, 11487], kal: [-3432, 11460], bag: [-3443, 11461] }, { uc: [-10658, -5254], kal: [-10622, -5268], bag: [-10643.9, -5259.5] },
];
// uyduda süren ama haritada birkaç metre önce kesilen yol: son nokta en yakın yola oturur
const UZAT = [
  { uc: [9760, 1364.6], ye: [[9804, 1374]] }, { uc: [-6984, 6846], ye: [[-6999, 6835]] }, { uc: [5986.8, -12189.8], ye: [[5988, -12201], [5982, -12217.6]] },
  { uc: [9689.6, -6635], ye: [[9697, -6626.5]] }, { uc: [-14557.6, 9815.8], ye: [[-14563, 9804]] }, { uc: [-4359.6, -7220.6], ye: [[-4349, -7212.6], [-4336, -7209]] },
];
const TASI = [[[2461, 11193.4], [2459.9, 11195.7]], [[2475, 11200], [2473.9, 11202.3]]]; // Hacıhalit okulunun önü: çizgi yoldan 2–3 m kuzeydeydi, okulun basamakları yolun içindeydi
const SIL = [[[-20681.7, 6771.4], [-20685.5, 6777.2]]]; // derenin içinde 7 m'lik, hiçbir yola bağlanmayan parça

// haritada dere çizgisi yolun içinden gidiyordu; uyduda yatak yolun yanında: [eski köşe, yeni köşeler]
const DERE = [
  // Kocaçoban
  [[-15094.5, 8413.8], [[-15092.6, 8417.7]]], [[-15090.9, 8410.8], [[-15088, 8415.4]]], [[-15081.7, 8408.6], [[-15080.4, 8410.6]]], [[-15074.3, 8404.6], [[-15073.2, 8406]]], [[-15068, 8394.8], [[-15064.6, 8399.4]]], [[-15064.3, 8390.7], [[-15059.9, 8395.4]]], [[-15057.7, 8386.7], [[-15054.3, 8390.4]]],
  [[-15541.6, 8508.6], [[-15546, 8511.8]]], [[-15531.7, 8504.9], [[-15532.9, 8508.6]]],
  // Ulukent, dere yatağındaki yol: su yolu bir kez keser
  [[-7122.3, 10249.2], [[-7128, 10258]]], [[-7104.8, 10242.7], [[-7108, 10255], [-7099, 10247]]], [[-7083.2, 10221.2], [[-7078, 10228.5]]],
  // Omuzbaşı köprüsü: Murat köprünün altından bir kez geçer, tabla boyunca gitmez
  [[-5454.9, -4120.3], [[-5453.6, -4119.9]]], [[-5454.4, -4124.9], [[-5452.4, -4124.3]]], [[-5449.8, -4151.9], [[-5446.5, -4138], [-5445, -4151]]],
  // Kuşlu
  [[-21096.1, 6473.2], [[-21097.3, 6473.9]]], [[-21092.9, 6477.3], [[-21094.8, 6478.4]]], [[-21088.3, 6485.5], [[-21090.2, 6486.6]]],
];

const izd = (p, [a, b], [c, d]) => { const dx = c - a, dz = d - b, t = Math.min(1, Math.max(0, ((p[0] - a) * dx + (p[1] - b) * dz) / (dx * dx + dz * dz || 1))), q = [a + dx * t, b + dz * t]; return { q, d: uz(q, p) }; };
const enYakin = (p, yollar, haric) => { let e = null; for (const y of yollar) { if (y === haric) continue; for (let i = 1; i < y.n.length; i++) { const v = izd(p, y.n[i - 1], y.n[i]); if (!e || v.d < e.d) e = { ...v, y, i }; } } return e; };
function dugum(yollar, P) { // P'nin R yakınından geçen bütün yollara P köşesi
  let n = 0; for (const y of yollar) {
    const yakin = y.n.map((q, i) => [uz(q, P), i]).filter((q) => q[0] <= R); if (yakin.length === 1 && yakin[0][0] < 0.01) continue;
    if (yakin.length) { const i0 = yakin[0][1], i1 = yakin.at(-1)[1]; if (i1 - i0 >= yakin.length) continue; /* aynı yere dönen halka */ y.n.splice(i0, i1 - i0 + 1, [...P]); n++; continue; }
    const e = enYakin(P, [y], null); if (e.d <= R) { y.n.splice(e.i, 0, [...P]); n++; } }
  return n;
}
export function yolOnar(D) {
  const Y = D.yollar, say = { bag: 0, kes: 0, uzat: 0, tasi: 0, sil: 0, dere: 0, tabela: 0 };
  for (const [e, y] of DERE) for (const r of D.dereler) { const i = r.n.findIndex((q) => uz(q, e) < 0.05); if (i < 0) continue; r.n.splice(i, 1, ...y.map((q) => [...q])); say.dere++; }
  for (const [a, b] of TASI) for (const y of Y) y.n.forEach((q, i) => { if (uz(q, a) < 0.05) { y.n[i] = [...b]; say.tasi++; } });
  for (const [a, b] of SIL) { const i = Y.findIndex((y) => y.n.length === 2 && uz(y.n[0], a) < 0.2 && uz(y.n[1], b) < 0.2); if (i >= 0) { Y.splice(i, 1); say.sil++; } }
  for (const { uc, kal, bag } of KES) for (const y of Y) for (const ters of [false, true]) { const n = ters ? [...y.n].reverse() : y.n, k = n.findIndex((q) => uz(q, kal) < 0.2); if (uz(n[0], uc) > 0.2 || k < 1) continue; const m = [[...bag], ...n.slice(k)]; y.n = ters ? m.reverse() : m; say.kes++; dugum(Y, bag); break; }
  for (const { uc, ye } of UZAT) { const y = Y.find((q) => uz(q.n[0], uc) < 0.2 || uz(q.n.at(-1), uc) < 0.2); if (!y) continue; const e = enYakin(ye.at(-1), Y, y); if (e.d > 6) throw new Error(`koy-yol: ${uc} için yol bulunamadı (${e.d.toFixed(1)} m)`); let P = e.q.map(r1); const kose = e.y.n.find((q) => uz(q, P) < R); if (kose) P = [...kose];
    const ek = [...ye.slice(0, -1), P]; if (uz(y.n.at(-1), uc) < 0.2) y.n.push(...ek); else y.n.unshift(...ek.reverse()); if (!kose) e.y.n.splice(e.i, 0, [...P]); say.uzat++; }
  for (const P of BAG) say.bag += dugum(Y, P) ? 1 : 0;
  // evler ve köy tabelaları: oyunun çizdiği (köşeleri yumuşatılmış) yola göre
  const gen = (y) => y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : y.tur === 'sokak' ? 5 : y.yuzey === 'stabilize' ? 4.6 : 3.6), S = koseleriYumusat(Y);
  const ev = yolAc(D.koyler.filter((k) => k.ayrintili !== false), S.map((y) => ({ ...y, gen: gen(y) + 0.4 })), D.dereler); // kenara 0,2 m'den yakın ev de çekilir: arabanın yanı sürtünüyordu
  const bos = (p) => { let e = 1e9; for (const y of S) for (let i = 1; i < y.n.length; i++) { const [a, b] = y.n[i - 1], [c, d] = y.n[i]; if (Math.min(a, c) > p[0] + 20 || Math.max(a, c) < p[0] - 20 || Math.min(b, d) > p[1] + 20 || Math.max(b, d) < p[1] - 20) continue; e = Math.min(e, izd(p, [a, b], [c, d]).d - gen(y) / 2); } return e; };
  for (const t of D.tabelalar) { if (bos([t.x, t.z]) > 0.9) continue; bul: for (let r = 1; r <= 14; r += 0.5) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, p = [r1(t.x + Math.cos(a) * r), r1(t.z + Math.sin(a) * r)]; if (bos(p) < 1.2) continue; t.x = p[0]; t.z = p[1]; say.tabela++; break bul; } }
  return { ...say, ev: ev.say, kalan: ev.kalan };
}
