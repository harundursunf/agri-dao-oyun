// Yol kenarlarında yalnız sabit dünya hücrelerine bağlı çalılar üretilir.
import * as T from './lib/three.module.js';
import { caliKartGeometrisi } from './av-agac-kart.js';
import { rastgele } from './av-agac.js';
import { doku } from './varlik.js';
import { otMesafe } from './ot-mesafe.js';
import { gercekAlan } from './koy-gercek.js';

export function yolKenariGuncelle(ctx,x,z,mobil){
  if(!ctx.yolKenari){
    const q=ctx.koyler.yolBul(x,z,12);
    if(!q||q.yol.yuzey==='asfalt')return;
    ctx.yolKenari={};
    yolKenariKur(ctx,mobil).then(k=>{if(k)ctx.yolKenari=k;}).catch(h=>console.warn('Yol kenarı kurulamadı',h));
  }
  ctx.yolKenari.guncelle?.(x,z);
}

async function yolKenariKur(ctx,mobil){
  const {sahne,zemin:Z}=ctx;
  const cali=await doku('cali_kuru_1.png');
  if(!cali)return null;
  const grup=new T.Group();grup.name='dag_hatti_yol_kenari';
  sahne.add(grup);
  const kapasite=mobil?104:218,nesne=new T.Object3D();
  function coklu(geo,m,n){
    const ag=new T.InstancedMesh(geo,m,n);
    ag.count=0;ag.frustumCulled=false;grup.add(ag);
    return ag;
  }
  const ot=coklu(caliKartGeometrisi(),new T.MeshBasicMaterial({map:cali,side:T.DoubleSide,alphaTest:.44}),kapasite*2);
  otMesafe(ot.material, (mobil ? 64 : 95) - 16);
  let mx=Infinity,mz=Infinity,parsel;
  function ekle(ag,x,y,z,w,h,a){
    nesne.position.set(x,y,z);nesne.scale.set(w,h,w);nesne.rotation.y=a;nesne.updateMatrix();
    ag.setMatrixAt(ag.count++,nesne.matrix);
  }
  function guncelle(x,z){
    ot.material.color.setRGB(5.2,4.7,4.4).multiplyScalar(1-.93*(ctx.o?.zaman?.gece??0)); // çalı fotoğrafı çok koyu (ortalama #2b2311): açılmazsa kapkara leke görünür
    if(Math.hypot(x-mx,z-mz)<14 && parsel===ctx.tarla?.parselMerkezi)return;
    parsel=ctx.tarla?.parselMerkezi;
    mx=x;mz=z;
    for(const a of grup.children)a.count=0;
    const adaylar=[],r=mobil?64:95;
    for(let i=Math.floor((x-r)/6);i<=(x+r)/6;i++){
      for(let j=Math.floor((z-r)/6);j<=(z+r)/6;j++){
        const rnd=rastgele(Math.imul(i,73856093)^Math.imul(j,19349663));
        const px=(i+rnd())*6,pz=(j+rnd())*6;
        const mesafe=Math.hypot(px-x,pz-z);
        if(mesafe>r||gercekAlan(px,pz))continue; // gerçekçi köyde çalıyı koy-zemin.js çizer
        const q=ctx.koyler.yolBul(px,pz,28);
        if(!q||q.yol.yuzey==='asfalt'||q.d<1.3)continue;
        if(Z.engelMi?.(px,pz)||Z.yayaMi?.(px,pz)||ctx.d.dizin.icinde(px,pz)||ctx.tarla?.parseldeMi(px,pz,3))continue;
        if((Z.camur?.(px,pz)??0)>.3)continue; // dere yatağında çalı olmaz
        const y=Z.gorunurY?.(px,pz)??Z.yuzeyY(px,pz);
        if(!Number.isFinite(y))continue;
        // Önceki çalı yoğunluğunu ve konumlarını koru.
        if(q.d>4.8&&rnd()<.85)continue;
        const w=.17+.47*rnd();
        adaylar.push({px,y,pz,w,h:w*(.75+rnd()*.26),a:rnd()*6.28,mesafe});
      }
    }
    adaylar.sort((a,b)=>a.mesafe-b.mesafe);
    for(const {px,y,pz,w,h,a} of adaylar){
      if(ot.count>=kapasite*2)break;
      ekle(ot,px,y-.06,pz,w,h,a);
    }
    for(const a of grup.children)a.instanceMatrix.needsUpdate=true;
  }
  return {guncelle,grup};
}
