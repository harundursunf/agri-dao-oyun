// Kamp: göl tabelası, gece ocak, karda zirve, yakından taş baba
import { S, kare } from './kamp.mjs';
export { PARCA } from './kamp.mjs';
const b = S.babalar.reduce((m, q) => { const u = Math.hypot(q.x - S.seyir.x, q.z - S.seyir.z); return u < m[0] ? [u, q] : m; }, [1e9])[1];
export const KARELER = [
  kare('göl tabelası', S.golTabela, 4.5, S.golTabela.ry + 0.35, { by: 1.2, fov: 55 }),
  kare('kamp', S.kamp, 10, S.kamp.ry + 0.3, { by: 0.6, fov: 52, ek: 'gece' }),
  kare('zirve', S.zirve.yigin, 6.5, S.zirve.levha.ry, { by: 1.2, fov: 62, ek: 'kar' }),
  kare('taş baba', b, 3.2, 0.9, { by: 0.5, fov: 50 }),
];
