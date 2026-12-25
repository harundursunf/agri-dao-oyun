// Kamp, ek kareler: seyir yeri yakından, gece ocak, karda park, yakından taş baba
import { S, kare } from './kamp.mjs';
export { PARCA } from './kamp.mjs';
const b = S.babalar.reduce((m, q) => { const u = Math.hypot(q.x - S.seyir.x, q.z - S.seyir.z); return u < m[0] ? [u, q] : m; }, [1e9])[1];
export const KARELER = [
  kare('seyir yeri, içeriden', S.seyir.otur, 3.4, S.seyir.otur.ry + Math.PI + 0.75, { by: 0.35, fov: 60 }),
  kare('göl kampı', S.kamp, 8, S.kamp.ry - 0.35, { by: 0.6, fov: 58, ek: 'gece' }),
  kare('park yeri', { x: (S.pano.x + S.tabela.x) / 2, z: (S.pano.z + S.tabela.z) / 2 }, 6, S.pano.ry - 0.2, { by: 1.3, fov: 58, ek: 'kar' }),
  kare('taş baba', b, 3.2, 0.9, { by: 0.5, fov: 50 }),
];
