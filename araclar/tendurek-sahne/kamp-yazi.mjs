// Kamp: seyir yeri yakından, yön tabelası, karda kamp, yakından taş baba
import { S, kare } from './kamp.mjs';
export { PARCA } from './kamp.mjs';
const b = S.babalar.reduce((m, q) => { const u = Math.hypot(q.x - S.seyir.x, q.z - S.seyir.z); return u < m[0] ? [u, q] : m; }, [1e9])[1];
export const KARELER = [
  kare('seyir yeri, içeriden', S.seyir.otur, 3.4, S.seyir.otur.ry + Math.PI + 0.75, { by: 0.35, fov: 60 }),
  kare('yön tabelası', S.tabela, 3.6, S.pano.ry + 0.4, { by: 1.9, fov: 50 }),
  kare('göl kampı', S.kamp, 9, S.kamp.ry + Math.PI - 0.6, { goz: 1.7, by: 0.6, fov: 60, ek: 'kar' }),
  kare('taş baba', b, 3.2, 0.9, { by: 0.5, fov: 50 }),
];
