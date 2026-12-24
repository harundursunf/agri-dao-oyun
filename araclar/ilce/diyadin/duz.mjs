// Diyadin'de arazisi elle düzeltilen yerler. Her iş kendi dosyasını yazar (duz-kanyon.mjs, duz-kaplica.mjs, duz-meya.mjs, duz-kamu.mjs); burası yalnız toplar.
// Dosya biçimi: export const alanlar = [{ p: [[x, z], …], kot: (x, z) => metre, omuz, solma }]; isteğe bağlı export const ortu = (x, z, s) => s (WorldCover sınıfı).
// Uygulama: node araclar/diyadin-arazi.mjs (kasabanın 16 m'lik ağı + köylerin 20 m'lik karoları)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const L = []; for (const a of ['kanyon', 'kaplica', 'meya', 'kamu']) { const f = path.join(import.meta.dirname, `duz-${a}.mjs`); if (!fs.existsSync(f)) continue; try { L.push(await import(pathToFileURL(f).href)); } catch (h) { console.error(`duz-${a}.mjs okunamadı:`, h.message); } }
export const alanlar = L.flatMap((d) => d.alanlar ?? []);
export const ortu = (x, z, s) => L.reduce((t, d) => (d.ortu ? d.ortu(x, z, t) : t), s);
