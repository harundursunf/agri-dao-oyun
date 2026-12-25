// Hikâye denetiminin engelleri: ilçenin ağaç gövdesi, sokak direği, konteyner, park etmiş araç ve bahçe duvarı (sokak.js, elektrik.js), ilçenin kendi yapılarının duvarı, çiti, korkuluğu
// ve araca kapalı çarşı döşemesi (ilceYapiKur, bazit-park.js) oyunun kendi modülleriyle kurulur; tarayıcısız, birkaç saniye.
//   const Z = await engelKur(V, noktalar)   (V: hikaye-veri.mjs; noktalar: çevresindeki yapılar da kurulsun, {x, z})  → V.zemin: { inceYakin(x, z, r, cb), engelMi(x, z), yayaMi(x, z), … }
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '../ornek');
// yapı modülleri tabela dokusu çizer: burada boş tuval yeter
const cizim = new Proxy({}, { get: (_, k) => (k === 'canvas' ? tuval() : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (a, b, w, h) => ({ width: w ?? a, height: h ?? b, data: new Uint8ClampedArray(4 * (w ?? a) * (h ?? b)) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'createPattern' ? () => ({}) : () => {}), set: () => true });
function tuval() { return { width: 1, height: 1, style: {}, getContext: () => cizim, toDataURL: () => '' }; }
export async function engelKur(V, noktalar = []) {
  const THREE = await import('../ornek/lib/three.module.js'), { varsayilanTanim } = await import('../ornek/bina.js'), { sokakKur } = await import('../ornek/sokak.js'), { elektrikKur } = await import('../ornek/elektrik.js'), uyar = console.warn, bilgi = console.log, yanlis = console.error, zemin = V.zemin, hatalar = []; console.warn = console.log = console.error = () => {};
  try {
    const bolgeler = JSON.parse(fs.readFileSync(path.join(KOK, V.I.VERI, 'bolgeler.json'), 'utf8')), tanim = new Map(V.sehir.binalar.map((b) => [b.id, Object.assign(varsayilanTanim(b), b.ek)])), mal = (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors });
    elektrikKur(V.sehir.yollar, zemin, mal, { dizin: V.bina, yd: V.yolD }); sokakKur(V.sehir, zemin, bolgeler, mal, {}, V.bina, tanim, V.yolD);
    const eski = globalThis.document; globalThis.document ??= { createElement: tuval, createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }), documentElement: { classList: { contains: () => false } }, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {} } };
    const S = new THREE.Scene(); // her çağrıda en çok bir yapı kurulur (oyunda da öyle)
    for (const p of [V.baslangic, ...noktalar]) for (let i = 0; i < 40; i++) { const n = S.children.length; try { V.I.ilceYapiKur(p.x, p.z, zemin, S, false, V.bina); } catch (h) { hatalar.push(h.message); if (hatalar.length > 8) break; continue; } if (S.children.length === n) break; }
    if (V.I.DOGU) try { (await import('../ornek/bazit-park.js')).bazitParkKur(zemin, { mobil: false }); } catch (h) { hatalar.push(h.message); }
    if (eski === undefined) delete globalThis.document;
    if (V.yolAgi.rota(V.baslangic.x, V.baslangic.z, V.baslangic.x + 50, V.baslangic.z)) await new Promise((r) => setTimeout(r, 20)); // döşemeler kapalı alanı büyüttü: yol ağı yeniden kurulur (yol-agi.js tazeMi)
    zemin.yapilar = S.children.map((c) => c.name); zemin.yapiHata = hatalar; return zemin;
  } finally { console.warn = uyar; console.log = bilgi; console.error = yanlis; }
}
