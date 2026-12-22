import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as T from '../ornek/lib/three.module.js';
import { Surus, surusAyarindan } from '../ornek/surus.js';
import { yolTemasiKur } from '../ornek/yol-temasi.js';

registerHooks({resolve(ad,ctx,devam){
  const yol=ad==='three'?'three.module.js':ad.startsWith('three/addons/')?ad.replace('three/addons/','jsm/'):null;
  return devam(yol?new URL('../ornek/lib/'+yol,import.meta.url).href:ad,ctx);
}});
// Sayısal denemede doku dosyasına ve tarayıcıya gerek yok.
T.TextureLoader.prototype.load=function(ad,ok){ok(new T.Texture())};
const {ezilenZeminKur}=await import('../ornek/ezilen-zemin.js');
const {HAVA_U}=await import('../ornek/stiller/ortak.js');
for(const mobil of [false,true]){
  const zemin={yuzeyY:()=>0,y:()=>0,icinde:()=>true,zeminTuru:x=>x>7?'asfalt':x< -6?'cayir':'stabilize',hava:{kar:1,islaklik:0}};
  const dizin={icinde:()=>false};
  const ctx={sahne:new T.Scene(),zemin,d:{dizin}};
  const ez=ezilenZeminKur(ctx,{mobil,yolBul:x=>Math.abs(x)<5?{yol:{yuzey:'stabilize'},d:Math.abs(x)-3}:null});
  HAVA_U.kar.value=1;HAVA_U.islaklik.value=0;
  ez.guncelle(0,0);
  assert.equal(ez.katman(10,0).D,0);
  assert.equal(ez.katman(0,0).D,0);
  assert.ok(ez.katman(-9,0).D>.2);
  HAVA_U.kar.value=0;HAVA_U.islaklik.value=1;
  const tabaka=ez.katman(0,0).D;
  assert.ok(tabaka>.11);
  const bas=(id,en,baski)=>ez.bas(id,0,0,-.05,{en,baski,kayma:0,yon:0,hiz:0});
  bas(0,.465,.49);
  const on=ez.katman(0,0).oluk;
  assert.equal(ez.katman(.25,0).oluk,0);
  assert.ok(ez.katman(mobil?.5:.375,0).kabarma>0);
  for(let i=0;i<120;i++)bas(0,.465,.49);
  assert.equal(ez.katman(0,0).oluk,on);
  bas(2,.59,.66);
  const arka=ez.katman(0,0).oluk;
  assert.ok(arka>on&&ez.katman(.25,0).oluk>0);
  ez.birak(2);bas(2,.59,.66);
  const ikinci=ez.katman(0,0).oluk;
  assert.ok(ikinci>arka&&ikinci<=tabaka);
  HAVA_U.kar.value=0;HAVA_U.islaklik.value=1;
  const islak=ez.katman(0,0).D;assert.ok(islak>.08);
  HAVA_U.islaklik.value=0;assert.equal(ez.katman(0,0).D,0);
  ez.guncelle(0,70);ez.guncelle(0,0);
  HAVA_U.islaklik.value=1;assert.equal(ez.katman(0,0).oluk,ikinci);
  HAVA_U.islaklik.value=0;HAVA_U.kar.value=1;
  // Halka adresi, merkez negatif yönde iki eksende kayınca da eski izi doğru yere getirmeli.
  ez.guncelle(-31,-41);
  ez.bas(1,-31,-41,-.05);
  const arazi=ez.katman(-31,-41).oluk;
  assert.ok(arazi>.15);
  ez.guncelle(-42,-52);
  assert.equal(ez.katman(-31,-41).oluk,arazi);
  ez.guncelle(0,0);
  assert.equal(ez.katman(0,0).oluk,0);
  assert.equal(ez.katman(1,-9).oluk,0);
  ez.guncelle(-31,-41);
  assert.equal(ez.katman(-31,-41).oluk,arazi);
  ez.guncelle(0,0);
  ctx.yerEtkileri={ez};
  const tekerNoktalari=[[1,1.32],[-1,1.32],[1,-1.24],[-1,-1.24]];
  ctx.d.araba={model:{tekerNoktalari}};
  const t=yolTemasiKur();
  function sur(x){
    const s=ctx.d.surus=new Surus(zemin,dizin,{x,z:0,yon:0},surusAyarindan({maxHiz:12.5,ivme:5.5,agirlik:3200},'traktor'));
    const eski={...s.oz};
    let pat=0;
    for(let j=0;j<120;j++){
      t.traktorSur(ctx,1/60,{gaz:true});
      pat=Math.max(pat,s.patinaj);
    }
    assert.equal(s.oz.cekis,eski.cekis);assert.equal(s.oz.yuvarlanma,eski.yuvarlanma);
    return [s.hiz,pat];
  }
  const yol=sur(0),derin=sur(-10);
  assert.ok(yol[0]>derin[0]&&derin[0]>0&&derin[1]>0);
  console.log({mobil,tabaka,on,arka,ikinci,islak,yol,derin});
}
