// Hikâye denetiminin ince engelleri: ilçenin ağaç gövdesi, sokak direği, konteyner, park etmiş araç ve bahçe duvarı, oyunun kendi modülleriyle (sokak.js, elektrik.js) kurulur; tarayıcısız, birkaç saniye.
//   const Z = await engelKur(V)   (V: hikaye-veri.mjs)  → { inceYakin(x, z, r, cb), engelMi(x, z), … }   İlçe yapılarının kendi engelleri (köprü korkuluğu, çit) burada yoktur.
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '../ornek');
export async function engelKur(V) {
  const THREE = await import('../ornek/lib/three.module.js'), { varsayilanTanim } = await import('../ornek/bina.js'), { sokakKur } = await import('../ornek/sokak.js'), { elektrikKur } = await import('../ornek/elektrik.js'), uyar = console.warn, bilgi = console.log; console.warn = console.log = () => {};
  try {
    const zemin = { y: () => 0, yuzeyY: () => 0, icinde: () => true, yakin: { icinde: () => true } }, bolgeler = JSON.parse(fs.readFileSync(path.join(KOK, V.I.VERI, 'bolgeler.json'), 'utf8')), tanim = new Map(V.sehir.binalar.map((b) => [b.id, Object.assign(varsayilanTanim(b), b.ek)])), mal = (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors });
    elektrikKur(V.sehir.yollar, zemin, mal, { dizin: V.bina, yd: V.yolD }); sokakKur(V.sehir, zemin, bolgeler, mal, {}, V.bina, tanim, V.yolD); return zemin;
  } finally { console.warn = uyar; console.log = bilgi; }
}
