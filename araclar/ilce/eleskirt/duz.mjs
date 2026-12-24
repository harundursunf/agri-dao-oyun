// Eleşkirt'te arazisi elle düzeltilen yerler. Her iş kendi dosyasını yazar (duz-<ad>.mjs); burası yalnız toplar, elle değiştirme.
// Dosya biçimi: export const alanlar = [{ p: [[x, z], …], kot: (x, z) => metre, omuz, solma }]; isteğe bağlı export const ortu = (x, z, s) => s (WorldCover sınıfı).
// Uygulama: node araclar/eleskirt-arazi.mjs (kasabanın 16 m'lik ağı + köylerin 20 m'lik karoları)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const L = []; for (const f of fs.readdirSync(import.meta.dirname).filter((f) => /^duz-(?!yol\.)[\w-]+\.mjs$/.test(f)).sort()) try { L.push(await import(pathToFileURL(path.join(import.meta.dirname, f)).href)); } catch (h) { console.error(`${f} okunamadı:`, h.message); }
export const alanlar = L.flatMap((d) => d.alanlar ?? []);
export const ortu = (x, z, s) => L.reduce((t, d) => (d.ortu ? d.ortu(x, z, t) : t), s);
