// Paket kurmadan three.js eklentilerini oyunun kendi kopyasına bağla.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import * as T from '../ornek/lib/three.module.js';
import { tekerTemasKur } from '../ornek/teker-temas.js';

registerHooks({resolve(ad,ctx,devam){
  return devam(ad==='three'?new URL('../ornek/lib/three.module.js',import.meta.url).href:ad,ctx);
}});
const {aracModeliOlustur}=await import('../ornek/araclar-modeller.js');
for (const mobil of [false,true]){
  const m=aracModeliOlustur('traktor',{mobil,romork:true});
  let cizim=0,ucgen=0;
  m.grup.traverseVisible(o=>{
    if(!o.isMesh)return;
    cizim++;
    const g=o.geometry;
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    ucgen+=(g.index?.count??g.attributes.position.count)*(o.isInstancedMesh?o.count:1)/3;
  });
  assert.ok(cizim<=12&&(!mobil||ucgen<=40000));
  assert.equal(m.grup.name,'dag_hatti_traktor');
  assert.equal(m.romorkAcikMi(),true);
  m.romorkAyarla(false);assert.equal(m.romorkAcikMi(),false);
  m.renkAyarla('#2c4d6c');m.plakaAyarla('04 TR 284');
  m.lambalar({far:1,geri:true,sinyal:1,sinyalYanik:true});
  m.ibreler.hiz(30);m.ibreler.devir(1500);
  m.icGorunum(true);m.grup.updateMatrixWorld();
  assert.ok(m.kabinGoz(new T.Vector3()).y>2.3);
  m.icGorunum(false);
  const temas=tekerTemasKur(m);
  const yer=(x,z)=>.034*x+.021*z;
  temas.guncelle(m.grup,yer);
  for(const tk of m.tekerler){
    const p=tk.parent.position;
    assert.ok(Math.abs(p.y-tk.userData.yaricap-yer(p.x,p.z))<.001);
  }
  console.log({mobil,cizim,ucgen});
}
const sade=aracModeliOlustur('traktor',{mobil:true,ic:false});
assert.ok(sade.grup&&sade.grup.name!=='dag_hatti_traktor');
