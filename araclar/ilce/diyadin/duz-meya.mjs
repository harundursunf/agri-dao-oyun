// Meya Mağaraları'nın yarı, Meya Şelalesi'nin basamağı ve Toklucak'ın kaya düzü için arazi düzeltmesi (köy karolarının 20 m'lik düğümleri).
// Hedef kotlar modüllerin kendisinden gelir (ornek/diyadin-meya.js ARAZI, ornek/diyadin-toklucak.js ARAZI): çizim ile arazi hep aynı ölçüden çıkar.
//   Yar: önündeki düğümler duvarın ayağına iner, düzlük yerinde kalır; aradaki geçişi modülün çizdiği düzlük örter.
//   Şelale: vadi tabanı ~12 m kuzeye kayar (yükselti verisi dereyi güneyde gösteriyor), üst dere 2098,6 m'de tutulur, gölcüğün altı 2092,6 m'ye iner.
//   Toklucak: yalnız kaya düzünün altı (merdiven çukuruna yer açılır). Köy evlerinin ve yolların altındaki düğümlere değmez.
import '../../ilce-uc.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '../../..'), O = path.join(KOK, 'ciktilar/onbellek/diyadin'), V = path.join(KOK, 'ornek/veri/diyadin'), K = JSON.parse(fs.readFileSync(path.join(V, 'koyler.json'), 'utf8')).karo;
const f = fs.existsSync(path.join(O, 'duz-oncesi-koyler.bin')) ? path.join(O, 'duz-oncesi-koyler.bin') : path.join(V, 'koyler.bin'), H = new Uint16Array(new Uint8Array(fs.readFileSync(f)).buffer), DZ = new Map(K.liste.map(([a, c], i) => [a + ',' + c, i])), N = K.n;
const dugum = (x, z) => { const a = Math.min(Math.floor((x - K.x0) / K.boy)), c = Math.floor((z - K.z0) / K.boy), q = DZ.get(a + ',' + c); if (q === undefined) return null; const fx = Math.min((x - K.x0 - a * K.boy) / K.adim, N - 1.000001), fz = Math.min((z - K.z0 - c * K.boy) / K.adim, N - 1.000001), i = Math.floor(fx), j = Math.floor(fz), s = fx - i, t = fz - j, h = (k) => 1000 + H[q * N * N + k] / 10, A = h(j * N + i), B = h(j * N + i + 1), C = h((j + 1) * N + i), D = h((j + 1) * N + i + 1); return s + t <= 1 ? A + (B - A) * s + (C - A) * t : D + (C - D) * (1 - s) + (B - D) * (1 - t); };
export const ham = (x, z) => dugum(x, z) ?? dugum(x - 0.01, z) ?? dugum(x, z - 0.01) ?? 0;
export const alanlar = [];
for (const m of ['diyadin-meya', 'diyadin-toklucak']) { const y = path.join(KOK, 'ornek', m + '.js'); if (!fs.existsSync(y)) continue; const { ARAZI } = await import(pathToFileURL(y).href); for (const [x0, z0, x1, z1] of ARAZI.kutular) alanlar.push({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], omuz: 0, solma: 1, kot: (x, z) => ARAZI.kot(x, z, ham) }); }
// örtü sınıfı: yarın önündeki yamaç çıplak (60), altındaki iri bloklu düzlük çayır (30). Uydudaki gibi
export const ortu = (x, z, s) => { if (x < -10340 || x > -9400 || z < 5700 || z > 6290) return s; const c = (x > -10215 && x < -9950 && z > 6072 + Math.max(0, x + 10060) * 0.1 && z < 6250 - (x + 10200) * 0.32); return c ? 30 : z > 5990 && x < -9900 && z < 6072 ? 60 : s; };
