// Dış varlıklar (ornek/varlik/): CC0 fotoğraf dokuları ve kayıtlı sesler; kaynak ve lisanslar ornek/varlik/KAYNAKLAR.md'de.
// Dosya yoksa ya da açılamazsa null döner: çağıran kodla çizilen yedeğiyle devam eder (oyun varlıksız da çalışır).
// Her dosya bir kez yüklenir (söz önbelleği). Uzantı verilmezse sırayla jpg, webp, png denenir.
import * as THREE from './lib/three.module.js';

const KOK = new URL('./varlik/', import.meta.url).href;
const dokular = new Map(), sesler = new Map();
const yukleyici = new THREE.TextureLoader();
const UZANTI = ['jpg', 'webp', 'png'];
let KUCUK = false; // telefonda önce doku/512/ (küçültülmüş kopyalar), yoksa asıl boyut
export function varlikAyarla({ mobil = false } = {}) { KUCUK = !!mobil; }

function dokuDene(adlar, coz, ayar) {
  if (!adlar.length) { coz(null); return; }
  yukleyici.load(KOK + 'doku/' + adlar[0], (t) => {
    t.colorSpace = ayar.renk ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (ayar.tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = ayar.aniso; t.name = adlar[0];
    coz(t);
  }, undefined, () => dokuDene(adlar.slice(1), coz, ayar));
}
// ad: 'orman_taban_renk' (uzantısız) ya da 'dal_ladin_1.png'; renk: sRGB (renk dokusu) / doğrusal (normal, pürüz)
export function doku(ad, { renk = true, tekrar = true, aniso = 8 } = {}) {
  const k = `${ad}|${renk}|${tekrar}`;
  if (!dokular.has(k)) {
    const adlar = /\.\w+$/.test(ad) ? [ad] : UZANTI.map((u) => `${ad}.${u}`);
    dokular.set(k, new Promise((coz) => dokuDene(KUCUK ? [...adlar.map((a) => `512/${a}`), ...adlar] : adlar, coz, { renk, tekrar, aniso: KUCUK ? 2 : aniso })));
  }
  return dokular.get(k);
}
// kayıtlı ses: AudioContext ile çözülmüş AudioBuffer ya da null
export function ses(ac, ad) {
  const k = ad;
  if (!sesler.has(k)) {
    const adlar = /\.\w+$/.test(ad) ? [ad] : [`${ad}.mp3`, `${ad}.ogg`];
    sesler.set(k, (async () => {
      for (const a of adlar) {
        try { const r = await fetch(KOK + 'ses/' + a); if (!r.ok) continue; return await ac.decodeAudioData(await r.arrayBuffer()); } catch {}
      }
      return null;
    })());
  }
  return sesler.get(k);
}
// birden çok sesi birden (ör. adim_kar_1..4): yalnız bulunanlar döner
export async function sesler4(ac, ad, n = 4) {
  const l = await Promise.all(Array.from({ length: n }, (_, i) => ses(ac, `${ad}_${i + 1}`)));
  return l.filter(Boolean);
}
