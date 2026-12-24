// Patnos'ta arazisi elle düzeltilen yerler. Her iş kendi dosyasını yazar (duz-<ad>.mjs); burası yalnız toplar, elle değiştirme.
// Dosya biçimi: export const alanlar = [{ p: [[x, z], …], kot: (x, z) => metre, omuz, solma }]; isteğe bağlı export const ortu = (x, z, s) => s (WorldCover sınıfı).
// Uygulama: node araclar/patnos-arazi.mjs (kasabanın 16 m'lik ağı + köylerin 20 m'lik karoları)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const L = []; for (const f of fs.readdirSync(import.meta.dirname).filter((f) => /^duz-(?!yol\.)[\w-]+\.mjs$/.test(f)).sort()) try { L.push(await import(pathToFileURL(path.join(import.meta.dirname, f)).href)); } catch (h) { console.error(`${f} okunamadı:`, h.message); }
export const alanlar = L.flatMap((d) => d.alanlar ?? []);
export const ortu = (x, z, s) => L.reduce((t, d) => (d.ortu ? d.ortu(x, z, t) : t), s);
// Kasaba ağının (16 m) son dokunuşu: yolların boyuna eğimi (araclar/patnos-kasaba-yol.mjs), sonra yana yatması (ortak ilce-yolduz.mjs). Köy karolarında koşmaz (onları patnos-arazi.mjs düzeltir).
// Bir düzeltme dosyası kendi düğümlerini korumak isterse (yar kenarı gibi) `export const dokunma = (x, z) => true/false` verir.
export async function sonra(zemin, m) { if (m.dx !== 16) return; const { kasabaYollari, yolDuz } = await import('../../ilce-yolduz.mjs'), { kasabaYolEgim } = await import('../../patnos-kasaba-yol.mjs'), S = await kasabaYollari('patnos'), sular = S.dereler.filter((d) => d.nehir || d.kol || d.g >= 6), dokunma = (x, z) => L.some((d) => d.dokunma?.(x, z)), R = [];
  for (let t = 0; t < 3; t++) { R.push(kasabaYolEgim(zemin, m, { yollar: S.yollar, sular, dokunma })); R.push(yolDuz(zemin, m, { yollar: S.yollar, sular, dokunma })); } return R; }
