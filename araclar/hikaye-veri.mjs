// Hikâye denetiminin dünyası: bir ilçenin gerçek yolu, binası, suyu ve köyü oyundaki sırayla kurulur (tarayıcısız, çizimsiz).
//   const V = await hikayeVeriKur('hamur')  → { bina, yolD, yolAgi, su(x,z), koyler, baslangic, taksi, … }   (süreç başına tek ilçe: ilce.js adresi bir kez okur)
import './ilce-uc.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '../ornek'), oku = (a) => JSON.parse(fs.readFileSync(path.join(KOK, a), 'utf8')), var_ = (a) => fs.existsSync(path.join(KOK, a));
export async function hikayeVeriKur(ilce) {
  globalThis.location ??= { search: ilce === 'dogubayazit' ? '' : `?ilce=${ilce}`, hostname: 'deneme', href: 'http://deneme/' };
  globalThis.fetch = async (u) => { // yalnız yerel dosya
    const s = String(u?.href ?? u), y = s.startsWith('file:') ? fileURLToPath(s) : path.join(KOK, s), ok = fs.existsSync(y), b = ok ? fs.readFileSync(y) : null;
    return { ok, json: async () => JSON.parse(b.toString('utf8')), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), text: async () => b.toString('utf8') };
  };
  const { uyar, bilgi } = { uyar: console.warn, bilgi: console.log }; console.warn = () => {}; console.log = () => {}; // veri modüllerinin iç uyarıları
  try {
    const I = await import('../ornek/ilce.js'), { mahalleVeriHazirla, MAHALLELER } = await import('../ornek/mahalle.js'), { binaDizini, yolDizini } = await import('../ornek/sahne.js'), { yolAgiKur } = await import('../ornek/yol-agi.js');
    if (I.ILCE !== ilce) throw new Error(`ilçe açılmadı: ${ilce} (${I.ILCE})`);
    const sehir = oku(I.VERI + 'sehir.json'), meta = oku(I.VERI + 'meta.json'), ML = I.DOGU ? [...MAHALLELER, 'sinirlar', 'yollar'] : [...new Set([...(var_(I.VERI + 'mahalle/liste.json') ? oku(I.VERI + 'mahalle/liste.json') : []), 'sinirlar', 'yollar'])];
    mahalleVeriHazirla(sehir, {}, [...new Set(ML)].map((a) => `${I.VERI}mahalle/${a}.json`).filter(var_).map(oku));
    if (I.DOGU) { const A = await import('../ornek/avm.js'); A.avmVeriHazirla(sehir, {}); (await import('../ornek/stadyum.js')).stadyumVeriHazirla(sehir); (await import('../ornek/saray-cevre.js')).sarayCevreVeriHazirla(sehir, {}); meta.baslangic = { ...A.AVM.baslangic }; }
    await I.ilceYapiVeri(sehir, null, null);
    const K = oku(I.VERI + 'koyler.json'), bina = binaDizini(sehir.binalar.filter((b) => b.p?.length >= 6)), kasabaYol = sehir.yollar.filter((y) => !y.kaldir && y.p?.length >= 4);
    const dis = K.yollar.filter((y) => y.n?.length > 1).map((y) => ({ s: 'dis', g: y.g ?? ({ ana: 8.5, ara: 6 }[y.tur] ?? 5), ad: y.ad, p: y.n.flatMap((q) => [q[0], q[1]]) })), yolD = yolDizini([...kasabaYol, ...dis]), arabaYol = yolDizini([...kasabaYol.filter((y) => y.s !== 'yaya'), ...dis]);
    const koyD = binaDizini(K.koyler.flatMap((k) => (k.binalar ?? []).filter((b) => b.p?.length >= 3).map((b) => ({ p: b.p.flat() })))); // köy evlerinin tabanı
    const hat = [...(sehir.dereler ?? []).map((y) => ({ g: y.g ?? 6, n: y.p })), ...(K.sular ?? []).filter((y) => y.n && !y.alan).map((y) => ({ g: y.g ?? 4, n: y.n.flatMap((q) => [q[0], q[1]]) }))].filter((y) => y.n?.length >= 4);
    const su = (x, z) => hat.some((y) => { for (let i = 2; i < y.n.length; i += 2) { const ax = y.n[i - 2], az = y.n[i - 1], ex = y.n[i] - ax, ez = y.n[i + 1] - az; if (Math.min(Math.abs(ax - x), Math.abs(y.n[i] - x)) > 600) continue; const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < y.g / 2) return true; } return false; });
    const st = globalThis.setTimeout; globalThis.setTimeout = () => 0; const yolAgi = yolAgiKur({}, { sehir }); globalThis.setTimeout = st; await yolAgi.ilceYukle();
    const taksi = I.ilceYer('taksiDuragi') ?? { x: -3925.2, z: -2794.2, yon: 0.911 };
    return { ilce, I, sehir, meta, baslangic: meta.baslangic, bina, yolD, arabaYol, yolAgi, su, koyler: K.koyler, koyD, yerler: oku(I.VERI + 'yerler.json'), taksi, dizinDosya: pathToFileURL(KOK).href };
  } finally { console.warn = uyar; console.log = bilgi; }
}
