// Doğu sınırında Badişan'ın kıyısındaki toprak yol: nehir yatağı kasaba ağında oyuluyor, köy karosunda oyulmuyor; yol tam sınırda 8 m'lik basamağa denk geliyordu.
// Yolun altına, iki ucun doğal kotunda (1652 m) dar bir şerit. Yol çizgisi koyler.json / sehir.json'dan (2026-12-24).
const YOL = [[3733, 1536], [3744.4, 1541.3], [3755.3, 1546.3], [3770, 1557], [3785.8, 1571.8], [3797.1, 1581.3], [3811, 1592.8], [3821, 1602.1], [3839.6, 1613.3], [3853.2, 1627.3]], Y = 6;
const yan = (s) => YOL.map(([x, z], i) => { const [a, b] = YOL[Math.max(0, i - 1)], [c, d] = YOL[Math.min(YOL.length - 1, i + 1)], l = Math.hypot(c - a, d - b); return [x - ((d - b) / l) * Y * s, z + ((c - a) / l) * Y * s]; });
export const alanlar = [{ p: [...yan(1), ...yan(-1).reverse()], kot: () => 1652, omuz: 5, solma: 12 }];
