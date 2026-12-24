// Çevre yolunun iki ikiz köprüsünün başları (ornek/tutak-viyaduk.js): iki kolun ucu aynı kotta ve yana yatmadan karşılansın. Kotlar ham arazinin köprü uçlarındaki ortalaması.
const bas = (O, yon, kot) => { const [dx, dz] = yon, l = Math.hypot(dx, dz), u = [dx / l, dz / l], n = [-u[1], u[0]], q = (s, v) => [O[0] + u[0] * s + n[0] * v, O[1] + u[1] * s + n[1] * v]; return { p: [q(-3, -17), q(22, -17), q(22, 17), q(-3, 17)], kot: () => kot, omuz: 3, solma: 26 }; }; // O: iki kolun uçlarının ortası, yon: köprüden karaya
export const alanlar = [
  bas([-1001, -948.7], [-313, 134], 1614.4), bas([-688, -1082.7], [313, -134], 1625.7), // viyadük: batı ve doğu başı
  bas([-1691.6, 1484], [-8, -165], 1568.4), bas([-1686.5, 1650.2], [2, 100], 1563), // Murat köprüsü: kuzey ve güney başı
];
