// Baran • biçimler milimetre cinsinden; +Y yukarı, +Z yüzün baktığı yön.
import * as T from '../../ornek/lib/three.module.js';
import {createRequire} from 'node:module';
const al=createRequire('C:/agrioyun/package.json');
const {Document,NodeIO}=al('@gltf-transform/core');
const sharp=al('sharp');
export const {sin,cos,PI,abs,sqrt,hypot,exp,pow,min,max,sign,atan2}=Math;
export const TAU=PI*2, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const lerp=(a,b,t)=>a+(b-a)*t, sat=x=>min(1,max(0,x)), s=x=>sat(x)**2*(3-2*sat(x)), g=(x,y=0)=>exp(-x*x-y*y), sp=(x,n)=>sign(x)*abs(x)**n;
export const mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],sat(t))), mul=(a,t)=>a.map(x=>x*t);
let seed=10243;
export function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export function egri(d,x){
  let i=1;while(i<d.length-1 && x>d[i][0])i++;
  const a=d[i-1],b=d[i],l=d[max(0,i-2)],r=d[min(d.length-1,i+1)];
  const h=b[0]-a[0],t=sat((x-a[0])/h);
  return a.slice(1).map((p,k)=>{
    const j=k+1;
    return lerp(p,b[j],s(t))+t*(1-t)*h*((1-t)*(b[j]-l[j])/(b[0]-l[0])-t*(r[j]-p)/(r[0]-a[0]));
  });
}
export const karisim=(a,b,t)=>({[a]:1-sat(t),[b]:sat(t)});
const doc=new Document(), buf=doc.createBuffer(), scene=doc.createScene('Baran');
doc.getRoot().setDefaultScene(scene);
const attr=(name,type,ar)=>doc.createAccessor(name).setType(type).setArray(ar).setBuffer(buf);
const joints=[],kemikler={},sira={},merkez={};
export function kemik(ad,ust,p){
  const q=doc.createNode(ad);
  merkez[ad]=v(...p);
  q.setTranslation(merkez[ad].clone().sub(merkez[ust]||v()).multiplyScalar(.001).toArray());
  (kemikler[ust]||scene).addChild(q);
  kemikler[ad]=q;sira[ad]=joints.length;joints.push(q);
}
const gruplar=[];
export function malzeme(ad,rough=.75,metal=0){
  const mat=doc.createMaterial(ad).setRoughnessFactor(rough).setMetallicFactor(metal).setDoubleSided(true);
  const obj={ad,mat,p:[],c:[],i:[],uv:[],j:[],w:[],goz:[],kip:false};
  gruplar.push(obj);return obj;
}
export async function doku(m,n,h,fn){
  const pixels=Buffer.alloc(n*h*3);
  for(let y=0;y<h;y++)for(let x=0;x<n;x++){
    const rgb=fn((x+.5)/n,(y+.5)/h,x,y);
    for(let k=0;k<3;k++)pixels[3*(n*y+x)+k]=max(0,min(255,Math.round(rgb[k])));
  }
  const png=await sharp(pixels,{raw:{width:n,height:h,channels:3}}).png().toBuffer();
  m.mat.setBaseColorTexture(doc.createTexture(m.ad).setImage(png).setMimeType('image/png'));
}
const lineer=Array.from({length:256},(_,i)=>i<11?i/3294.6:((i/255+.055)/1.055)**2.4);
export function ag(m,n,r,fn,kapali=false,ters=false){
  const bas=m.p.length/3, en=kapali?n:n+1;
  for(let j=0;j<=r;j++)for(let i=0;i<en;i++){
    const [p,c,b,uv,kip]=fn(i/n,j/r,i,j);
    m.p.push(p.x*.001,p.y*.001,p.z*.001);
    for(const x of c)m.c.push(lineer[min(255,max(0,Math.round(x)))]);
    m.uv.push(...(uv||[i/n,j/r]));
    const kem=typeof b==='string'?[[b,1]]:Object.entries(b);
    if(kem.length>4)throw Error('Ağırlık sayısı '+m.ad);
    while(kem.length<4)kem.push(['Root',0]);
    for(const [ad,w] of kem){
      if(sira[ad]===undefined) throw Error('Eksik kemik '+ad);
      m.j.push(sira[ad]);m.w.push(w);
    }
    if(kip){m.goz.push(...kip.clone().sub(p).multiplyScalar(.001).toArray());m.kip=true;}
    else m.goz.push(0,0,0);
    if(i<n && j<r){
      const a=bas+j*en+i,b=bas+j*en+(i+1)%en;
      if(ters)m.i.push(a,a+en,b,b,a+en,b+en);else m.i.push(a,b,a+en,b,b+en,a+en);
    }
  }
}
export function top(m,p,rad,c,b,n=20,r=12,rot=0){
  ag(m,n,r,(u,t)=>{
    const f=(t-.5)*(PI-.0001),a=u*TAU,x=rad[0]*cos(f)*sin(a),y=rad[1]*sin(f);
    return [p.clone().add(v(x*cos(rot)-y*sin(rot),y*cos(rot)+x*sin(rot),rad[2]*cos(f)*cos(a))),typeof c==='function'?c(a,t):c,b];
  },true);
}
export function yol(noktalar){
  const cr=new T.CatmullRomCurve3(noktalar.map(a=>a.isVector?a:v(...a)));
  return t=>cr.getPoint(sat(t));
}
// Eğri boyunca tutarlı kesit eksenleri. Bükülen tutamlar, kordonlar ve dikişler.
export function boru(m,fn,rad,c,b,adet=20,cevre=8,opt={}){
  const f=Array.isArray(fn)?yol(fn):fn;
  let z=opt.normal||v(0,0,1), x, p;
  ag(m,cevre,adet,(u,t,i)=>{
    if(!i){
      p=f(t);
      const d=f(min(1,t+.001)).sub(f(max(0,t-.001))).normalize();
      if(abs(d.dot(z))>.998)z=abs(d.y)<.96?v(0,1,0):v(1,0,0);
      x=d.clone().cross(z).normalize();z=x.clone().cross(d).normalize();
    }
    const a=u*TAU, r=typeof rad==='function'?rad(t,a):rad,[w,h]=Array.isArray(r)?r:[r,r];
    const q=p.clone().addScaledVector(x,sin(a)*w).addScaledVector(z,cos(a)*h);
    return [q,typeof c==='function'?c(t,a,q):c,typeof b==='function'?b(t,q):b,opt.uv?.(t,a,q),opt.kip?.(t,q,p)];
  },!opt.uv);
}
export async function yaz(dosya,capraz=false,dik=false){
  const skin=doc.createSkin('Baran').setSkeleton(kemikler.Root);
  const ib=[];
  for(const k of joints){
    skin.addJoint(k);
    ib.push(...new T.Matrix4().fromArray(k.getWorldMatrix()).invert().toArray());
  }
  skin.setInverseBindMatrices(attr('bağ','MAT4',new Float32Array(ib)));
  let say=0;const gozler=[],boyanacak=[];
  for(const m of gruplar){
    if(!m.p.length)continue;
    if(![m.p,m.c,m.uv,m.w,m.goz].every(a=>a.every(Number.isFinite)))throw Error('Geçersiz köşe '+m.ad);
    const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(m.p,3)).setIndex(m.i);
    geo.computeVertexNormals();
    // Göz ve dudak uçlarında kapanan kesitler, komşu köşenin normalini paylaşır.
    const nor=geo.attributes.normal;
    for(let i=0;i<nor.count;i++){
      if(nor.getX(i)**2+nor.getY(i)**2+nor.getZ(i)**2<.5){
        let k=i;
        const gecerli=j=>j>=0 && j<nor.count && nor.getX(j)**2+nor.getY(j)**2+nor.getZ(j)**2>.5;
        for(let d=1;d<nor.count;d++){
          if(gecerli(i+d)){k=i+d;break;}
          if(gecerli(i-d)){k=i-d;break;}
        }
        if(k===i)throw Error('Normal eksik '+m.ad);
        nor.setXYZ(i,nor.getX(k),nor.getY(k),nor.getZ(k));
      }
    }
    const pr=doc.createPrimitive().setMaterial(m.mat).setIndices(attr('indis','SCALAR',geo.index.array));
    const renk=new Uint16Array(m.c.map(x=>Math.round(x*65535)));
    if(capraz)boyanacak.push({m,nor,renk});
    pr.setAttribute('POSITION',attr('konum','VEC3',geo.attributes.position.array))
      .setAttribute('NORMAL',attr('normal','VEC3',geo.attributes.normal.array))
      .setAttribute('COLOR_0',attr('renk','VEC3',renk).setNormalized(true))
      .setAttribute('JOINTS_0',attr('eklem','VEC4',new Uint8Array(m.j)))
      .setAttribute('WEIGHTS_0',attr('pay','VEC4',new Float32Array(m.w)));
    if(m.mat.getBaseColorTexture())pr.setAttribute('TEXCOORD_0',attr('doku','VEC2',new Float32Array(m.uv)));
    const mesh=doc.createMesh(m.ad).addPrimitive(pr);
    const node=doc.createNode(m.ad).setMesh(mesh).setSkin(skin);
    if(m.kip){
      pr.addTarget(doc.createPrimitiveTarget().setAttribute('POSITION',attr('kırp','VEC3',new Float32Array(m.goz))));
      mesh.setWeights([0]).setExtras({targetNames:['Blink']});gozler.push(node);
    }
    scene.addChild(node);
    say+=m.i.length/3;
    console.log(m.ad,m.i.length/3);
  }
  // Statik açılış pozu ile aynı noktada başlayıp biten bekleme hareketi.
  if(!dik)kemikler.head.setTranslation(capraz?[0,.087,.035]:[0,.075,.031]);
  if(capraz)kemikler.head.setScale([1.171,1.165,1.136]);
  if(!capraz&&!dik)for(const [ad,rot] of Object.entries({
    lowerarm_l:[-.04,0,-.023],lowerarm_r:[-.146,0,.061],
    hand_l:[.07,-.13,.085],hand_r:[.07,.24,.13],
    upperarm_l:[.012,0,.03],upperarm_r:[.026,0,-.018]
  }))kemikler[ad].setRotation(new T.Quaternion().setFromEuler(new T.Euler(...rot)).toArray());
  const anim=doc.createAnimation('Baran');
  function iz(node,path,t,y){
    const sm=doc.createAnimationSampler().setInput(attr('zaman','SCALAR',new Float32Array(t)))
      .setOutput(attr(path,path==='weights'?'SCALAR':'VEC4',new Float32Array(y)));
    anim.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(sm));
  }
  for(const o of gozler)iz(o,'weights',[0,2.3,2.385,2.41,2.55,5.98,6.06,6.1,6.23,8],[0,0,1,1,0,0,1,1,0,0]);
  for(const [ad,fn] of Object.entries({
    head:t=>capraz?[.343+.012*sin(TAU*t/4),.56+.043*sin(TAU*t/8),-.012+.013*sin(TAU*t/8)]:
      [ .025+.018*sin(TAU*t/4),.061+.092*sin(TAU*t/8),-.097+.021*sin(TAU*t/8)],
    spine_03:t=>[.013*sin(TAU*t/4),.009*sin(TAU*t/8),.008*sin(TAU*t/8)],
    spine_01:t=>capraz?[-.165,0,-.028+.008*sin(TAU*t/8)]:[0,0,.028-.012*sin(TAU*t/8)]
  })){
    if(!kemikler[ad])continue;
    if(dik)continue;
    const t=Array.from({length:65},(_,i)=>i/8),q=t.flatMap(x=>new T.Quaternion().setFromEuler(new T.Euler(...fn(x))).toArray());
    kemikler[ad].setRotation(q.slice(0,4));iz(kemikler[ad],'rotation',t,q);
  }
  if(capraz){
    const {golgele}=await import('./golge.mjs');
    golgele(boyanacak,joints,ib);
  }
  const io=new NodeIO();
  await io.write(dosya,doc);
  const kok=(await io.read(dosya)).getRoot();
  const n=kok.listSkins()[0].listJoints().length;
  for(const mesh of kok.listMeshes()){
    for(const p of mesh.listPrimitives()){
      const nor=p.getAttribute('NORMAL'),agirlik=p.getAttribute('WEIGHTS_0'),eklem=p.getAttribute('JOINTS_0');
      for(let i=0;i<nor.getCount();i++){
        if(Math.abs(Math.hypot(...nor.getElement(i,[]))-1)>.001 ||
           Math.abs(agirlik.getElement(i,[]).reduce((a,b)=>a+b,0)-1)>1e-5 ||
           Math.max(...eklem.getElement(i,[]))>=n) throw Error(mesh.getName()+' geçersiz köşe '+i);
      }
    }
  }
  console.log(n,'eklem, normal ve ağırlık denetimi geçti');
  console.log('Toplam üçgen',say);
}
