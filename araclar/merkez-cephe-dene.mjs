// node araclar/merkez-cephe-dene.mjs — tarayıcı ve veri üretimi gerektirmez.
import assert from 'node:assert/strict';
import { merkezCepheleri } from '../ornek/merkez-cephe.js';
import { varsayilanTanim } from '../ornek/bina.js';
import { binaDizini, yolDizini } from '../ornek/sahne.js';

const p = [0, 0, 0, 12, 16, 12, 16, 0];
const sinir = [-5, -5, 20, -5, 20, 20, -5, 20];
function dene({ taban = p, yol = -7, dukkan = true, tur = 'apartman', ek = {}, elle = {}, engel } = {}) {
  const b = { id: 'ev', kat: 4, p: taban, dukkan, ek };
  const t = { ...varsayilanTanim(b), tur, yarim: false, ...ek, ...elle };
  const once = structuredClone(t);
  const sehir = { binalar: [b], mahalleSinirlari: [{ p: sinir }] };
  const yd = yolDizini([{ p: [-20, yol, 30, yol], g: 6, s: 'ara' }]);
  const dizin = binaDizini(engel ? [b, { p: engel }] : [b]);
  merkezCepheleri(new Map([[b.id, t]]), sehir, { binalar: { ev: elle } }, null, yd, dizin, { y: () => 0 });
  assert.deepEqual(t.taban, once.taban);
  assert.equal(t.kat, once.kat);
  return { t, once };
}

for (const taban of [p, [16, 0, 16, 12, 0, 12, 0, 0]]) {
  assert.equal(dene({ taban }).t.giris, true);
  assert.ok(!dene({ taban, yol: -3.4 }).t.giris);
  assert.ok(!dene({ taban, engel: [0, -0.8, 16, -0.8, 16, -0.2, 0, -0.2] }).t.giris);
  assert.ok(dene({ taban, dukkan: false }).t.sove);
}
const secim = dene({ ek: { cephe: '#675441', giris: false }, elle: { sove: '#eddece', silme: false } }).t;
assert.deepEqual([secim.cephe, secim.giris, secim.sove, secim.silme], ['#675441', false, '#eddece', false]);
for (const ayar of [{ tur: 'cami' }, { tur: 'resmi' }, { tur: 'tarihi' }, { taban: p.map(v => v + 1000) }]) {
  const { t, once } = dene(ayar);
  assert.deepEqual(t, once);
}
assert.deepEqual(dene().t, dene().t);
console.log('Merkez cepheleri, giriş açıklığı, bina yönü ve elle yapılan düzenlemeler doğrulandı.');
