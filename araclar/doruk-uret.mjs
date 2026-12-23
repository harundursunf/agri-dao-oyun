// Depo kökünden node araclar/doruk-uret.mjs
import fs from 'node:fs';
import { yuzDokusu, gozDokusu } from './doruk-yuz.mjs';
import * as T from '../ornek/lib/three.module.js';
import { MeshoptDecoder } from '../ornek/lib/jsm/libs/meshopt_decoder.module.js';
await MeshoptDecoder.ready;
const dizin = 'ornek/modeller/karakter/';
const yaz = process.argv.includes('--yaz');
const ad = yaz ? 'dorukyaz-erkek' : 'doruk-erkek';
const kaynak = dizin+'makehuman-erkek', hedef = dizin+ad;
const dosya = fs.readFileSync(kaynak+'.glb'), son = 20+dosya.readUInt32LE(12);
const j = JSON.parse(dosya.subarray(20,son)), bin = dosya.subarray(son+8);
function oku(i) {
  const a=j.accessors[i], v=j.bufferViews[a.bufferView], e=v.extensions?.EXT_meshopt_compression;
  const b=e ? new Uint8Array(v.byteLength) : bin.subarray(v.byteOffset);
  if(e) MeshoptDecoder.decodeGltfBuffer(b,e.count,e.byteStride,bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter);
  const Tip=({5126:Float32Array,5123:Uint16Array,5122:Int16Array,5121:Uint8Array,5120:Int8Array})[a.componentType];
  const n=({MAT4:16,VEC3:3,VEC4:4,SCALAR:1})[a.type];
  const bit=Tip.BYTES_PER_ELEMENT*8-Number(Tip===Int16Array||Tip===Int8Array);
  return Array.from({length:a.count},(_,k)=>Array.from(new Tip(b.buffer,b.byteOffset+(a.byteOffset||0)+k*(v.byteStride||n*Tip.BYTES_PER_ELEMENT),n),x=>x/(a.normalized?2**bit-1:1)));
}
const dugum=j.nodes.map(n=>{const o=new T.Object3D();if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});
j.nodes.forEach((n,i)=>n.children?.forEach(c=>dugum[i].add(dugum[c])));
const V=T.Vector3;
function mat(i) {
  const s=j.skins[i], k=s.joints[0];
  dugum[k].updateWorldMatrix(true,false);
  return dugum[k].matrixWorld.clone().multiply(new T.Matrix4().fromArray(oku(s.inverseBindMatrices)[0]));
}
const noktalar=i=>oku(j.meshes[i].primitives[0].attributes.POSITION).map(p=>new V(...p).applyMatrix4(matris[i]));
const matris=j.skins.map((_,i)=>mat(i));

const parcalar=[bin];
function ekle(dizi,type,n,hedef=34962) {
  const b=Buffer.from(dizi.buffer), byteOffset=parcalar.reduce((a,b)=>a+b.length,0);
  parcalar.push(b,Buffer.alloc((4-b.length%4)%4));
  const bufferView=j.bufferViews.push({buffer:0,byteOffset,byteLength:b.length,target:hedef})-1;
  const a={bufferView,componentType:dizi instanceof Float32Array?5126:5123,count:dizi.length/n,type};
  if(type==='VEC3' && hedef===34962){
    const kutu=new T.Box3().setFromArray(dizi);
    a.min=kutu.min.toArray(); a.max=kutu.max.toArray();
  }
  return j.accessors.push(a)-1;
}
const renk=(i,...rgb)=>j.materials[i].pbrMetallicRoughness.baseColorFactor=[...rgb,1];
renk(0,.45,.31,.23); renk(1,.23,.24,.27); renk(2,.84,.72,.64); renk(5,.24,.21,.19);
j.materials[5].alphaCutoff=.7;
j.materials[5].pbrMetallicRoughness.roughnessFactor=.83;
const {sin,cos,PI,abs,pow}=Math, sinir=x=>Math.min(1,Math.max(0,x));
const ucgen=a=>ekle(new Uint16Array(a),'SCALAR',1,34963);
const giysi=j.meshes[1].primitives[0], gp=noktalar(1);
const eski=oku(giysi.indices).flat();
// Pantolonla tişört belde örtüşüyor. Bağlı yüzleri paçadan başlayarak ayır.
const kok=gp.map((_,i)=>i);
const bul=i=>kok[i]===i?i:(kok[i]=bul(kok[i]));
eski.forEach((i,k)=>{kok[bul(i)]=bul(eski[k-k%3]);});
const kot=new Set(gp.flatMap((v,i)=>v.y<.5?[bul(i)]:[]));
if(!yaz)giysi.indices=ucgen(eski.filter(i=>kot.has(bul(i))));
renk(1,1,1,1);
giysi.attributes.COLOR_0=ekle(new Float32Array(gp.flatMap((v,i)=>{
  if(kot.has(bul(i)))return [.23,.24,.27];
  const kenar=abs(v.x)>.215 && v.y<1.315;
  return kenar?[.026,.055,.062]:[.056,.205,.207];
})),'VEC3',3);
// Dikişli mont, kapüşon ve örme bere. Kesitler metre cinsinden.
const pos=[],renkler=[],kemik=[],agirlik=[],ind=[];
const ters=matris[1].clone().invert();
const lacivert=0x284052, koyu=0x18242f, pas=0xc65a29, siyah=0x101821;
function yuzey(n,m,fn,kapali=true) {
  const bas=pos.length/3, en=kapali?n:n+1;
  for(let k=0;k<=m;k++)for(let i=0;i<en;i++){
    const [v,c,w,f=1]=fn(i/n,k/m,k,i);
    pos.push(...v.applyMatrix4(ters).toArray());
    renkler.push(...new T.Color(c).multiplyScalar(f).toArray());
    const a=Object.entries(w);
    while(a.length<4)a.push([52,0]);
    for(const [id,x] of a){kemik.push(j.skins[1].joints.indexOf(+id));agirlik.push(x);}
    if(k<m && i<n){
      const l=bas+k*en+i,r=bas+k*en+(i+1)%en;
      ind.push(l,r,l+en,r,r+en,l+en);
    }
  }
}
function bel(y){
  const t=sinir((y-.97)/.24);
  return {51:1-t,40:t};
}
const kesit=[[.912,.18,.138],[.92,.199,.151],[.958,.199,.151],[.966,.205,.155],[1.09,.187,.143],[1.29,.207,.152],[1.414,.224,.14],[1.46,.198,.12],[1.5,.123,.095],[1.512,.065,.069]];
function mont(a,y){
  let i=1;
  while(i<kesit.length-1 && kesit[i][0]<y)i++;
  const [h,x,z]=kesit[i-1],[h2,x2,z2]=kesit[i], t=(y-h)/(h2-h);
  const s=(y-.966)*PI/.085+.18*sin(3*a)+.09*sin(7*a+y*23);
  const p=y<.966?0:.011*pow(abs(sin(s)),.48)+.002*sin(9*a+y*40);
  const q=b=>Math.sign(b)*pow(abs(b),.83);
  return new V(q(sin(a))*(x+t*(x2-x)+p),y,.023+q(cos(a))*(z+t*(z2-z)+p));
}
if(!yaz){
yuzey(64,76,(u,t)=>{
  const a=u*2*PI,y=.912+.6*t,v=mont(a,y);
  return [v,y<.96||y>1.37?koyu:lacivert,bel(y),.78+.24*abs(sin((y-.966)*PI/.085+.18*sin(3*a)))];
});
for(const r of [1,-1]){
  const kol=r===1?17:36;
  const [omuz,dirsek,bilek]=[kol,kol-1,kol-2].map(i=>dugum[i].getWorldPosition(new V()));
  const yon=dirsek.clone().sub(omuz).normalize(), alt=bilek.clone().sub(dirsek).normalize();
  yuzey(36,48,(u,t)=>{
    const a=2*PI*u,h=t*2.32-.32,d=sinir((h-.68)/.64);
    const v=h<1?omuz.clone().lerp(dirsek,h):dirsek.clone().lerp(bilek,h-1);
    const eksen=yon.clone().lerp(alt,d).normalize(), x=new V(0,0,1).cross(eksen).normalize(),z=eksen.clone().cross(x);
    const b=h<-.01?Math.sqrt(Math.max(.01,1-(h/.33)**2)):1;
    const p=h>1.82?.044:(.091-.018*h+.007*abs(sin(h*10+a*.3+.3*sin(a))))*b;
    v.x-=r*.027*sinir(1-h*2);
    const w=sinir((h+.28)/.54);
    return [v.addScaledVector(x,p*sin(a)).addScaledVector(z,p*cos(a)),h<.38||h>1.82?koyu:lacivert,{40:1-w,[kol]:w-d,[kol-1]:d},.93+.07*sin(h*23+sin(a))];
  });
}
// Katlanmış kapüşon
yuzey(64,24,(u,t)=>{
  const a=2*PI*u,b=t*PI*2,arka=(1-cos(a))/2;
  const p=.093+.032*sin(b)+.041*arka;
  return [new V(p*sin(a),1.449+.045*cos(b)-.105*arka**4+.019*sin(a),.018+p*cos(a)-.043*arka),t>.71?koyu:lacivert,{40:1},.87+.12*cos(b*3+2*sin(a))];
});
yuzey(56,12,(u,t)=>{
  const a=u*2*PI,r=.102-.04*t**9;
  return [new V(r*sin(a),1.434+t*.102-.012*cos(a),.024+r*cos(a)),koyu,{40:1},.86+.14*cos(5*PI*t)];
});
function bande(x,y,w,c,z){
  yuzey(2,68,(u,t)=>{
    const h=y(t),v=mont(x(t)+(u-.5)*w,h);v.z+=z;
    return [v,c,bel(h)];
  },false);
}
bande(()=>0,t=>.92+t*.57,.058,siyah,.003);
bande(()=>0,t=>.92+t*.57,.009,0x85909a,.005);
bande(()=>0,t=>1.395+t*.047,.027,pas,.009);
for(const r of [-1,1])bande(t=>r*(.94-t*.44),t=>.982+t*.123,.074,siyah,.006);
// Bere
yuzey(96,20,(u,t)=>{
  const a=u*PI*2, p=((t<.37?.094:.09)+.00065*cos(48*a))*Math.sqrt(1-sinir((t-.42)/.58)**2);
  return [new V(p*sin(a),1.648+.028*cos(a)*(1-t)+.143*t,.052+p*1.22*cos(a)-.014*t),t<.37?0x34434b:0x24343e,{38:1},.88+.12*cos(48*a)];
});
}
// Yüz üçgenlerinden eşit alan yoğunluğunda kısa sakal telleri
let tohum=72;
const rastgele=()=>((tohum=Math.imul(tohum,1664525)+1013904223>>>0)/4294967296);
const yuz=noktalar(2), indis=oku(j.meshes[2].primitives[0].indices).flat();
for(let i=0;i<indis.length;i+=3){
  const [a,b,c]=indis.slice(i,i+3).map(k=>yuz[k]);
  if(a.y<1.48||a.y>1.67)continue;
  const tri=new T.Triangle(a,b,c), normal=tri.getNormal(new V());
  const adet=Math.floor(tri.getArea()*155000+rastgele());
  for(let k=0;k<adet;k++){
    const s=Math.sqrt(rastgele()),t=rastgele();
    const v=a.clone().multiplyScalar(1-s).addScaledVector(b,s*(1-t)).addScaledVector(c,s*t);
    const x=abs(v.x),y=v.y;
    if(v.z<.078||y<1.538||x>.067)continue;
    if(y>1.552+x*.63||x<.028&&y>1.55)continue;
    const l=pos.length/3, yan=new V(normal.z,0,-normal.x).normalize().multiplyScalar(.00032);
    const uc=v.clone().addScaledVector(normal,.0004+.0007*rastgele());
    uc.y-=.001+.0018*rastgele();
    uc.x-=.0007*Math.sign(v.x);
    const ton=.018+.034*rastgele();
    for(const p of [v.clone().sub(yan),v.clone().add(yan),uc]){
      pos.push(...p.applyMatrix4(ters).toArray());renkler.push(ton,ton*.64,ton*.41);
      kemik.push(j.skins[1].joints.indexOf(38),0,0,0);agirlik.push(1,0,0,0);
    }
    ind.push(l,l+1,l+2);
  }
}


const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
geo.setIndex(ind);geo.computeVertexNormals();
const material=j.materials.push({name:'Doruk',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.83}})-1;
const attributes={POSITION:ekle(new Float32Array(pos),'VEC3',3),NORMAL:ekle(geo.attributes.normal.array,'VEC3',3),
  COLOR_0:ekle(new Float32Array(renkler),'VEC3',3),JOINTS_0:ekle(new Uint16Array(kemik),'VEC4',4),WEIGHTS_0:ekle(new Float32Array(agirlik),'VEC4',4)};
j.meshes[1].primitives.push({attributes,material,indices:ucgen(ind)});
// Baş ve el aynı ağda. Yalnız başa yeni yüzey ve doku koordinatları ver.
function dokuEkle(ad, veri) {
  const byteOffset=parcalar.reduce((a,b)=>a+b.length,0);
  parcalar.push(veri,Buffer.alloc((4-veri.length%4)%4));
  const bufferView=j.bufferViews.push({buffer:0,byteOffset,byteLength:veri.length})-1;
  const source=j.images.push({name:ad,mimeType:'image/png',bufferView})-1;
  return {index:j.textures.push({source,sampler:0})-1};
}
const ten=j.meshes[2].primitives[0];
// Saç tutamları arasından açık renkli bir çizgi görünmesin.
ten.attributes.COLOR_0=ekle(new Float32Array(yuz.flatMap(({y,z})=>{
  const dip=sinir((y-1.587-Math.max(0,z+.017)*.98)/.035);
  const f=1-.989*dip;
  return [f,f,f];
})),'VEC3',3);
const bas=[],govde=[],kulak=[];
const a=ten.attributes;
const normal=oku(a.NORMAL).map(p=>new V(...p).normalize());
const bag=oku(a.JOINTS_0), pay=oku(a.WEIGHTS_0);
// Göz kapaklarını biraz indir, dudakların aralığını kapat.
for(const v of yuz){
  const x=abs(v.x);
  if(v.z>.135 && x<.046 && x>.016 && v.y>1.65 && v.y<1.656)
    v.y-=.00076*sinir((.016-abs(x-.031))/.009);
  if(v.z>.143 && v.y>1.573 && v.y<1.587)
    v.y+=sinir((.025-x)/.01)*Math.max(-.00072,Math.min(.00072,1.5796-v.y));
}
// Yüzün kıvrımlarını yumuşat. Ortak kenarları bir kez böl, hareketli boyun sınırını koru.
const ara=new Map();
function orta(i,k) {
  const anahtar=Math.min(i,k)*65536+Math.max(i,k);
  if(ara.has(anahtar))return ara.get(anahtar);
  const p=yuz[i].clone().lerp(yuz[k],.5);
  const e=yuz[k].clone().sub(yuz[i]);
  if(p.z>.08 && p.y>1.537 && p.y<1.71){
    const miktar=Math.min(.12,.002/Math.max(.001,e.length()));
    p.addScaledVector(normal[i],-miktar*normal[i].dot(e));
    p.addScaledVector(normal[k],miktar*normal[k].dot(e));
  }
  const son=yuz.push(p)-1;
  normal.push(normal[i].clone().add(normal[k]).normalize());
  const oran=new Map();
  for(const u of [i,k])bag[u].forEach((b,l)=>oran.set(b,(oran.get(b)||0)+pay[u][l]*.5));
  const liste=[...oran].sort((a,b)=>b[1]-a[1]).slice(0,4);
  while(liste.length<4)liste.push([0,0]);
  const toplam=liste.reduce((t,b)=>t+b[1],0);
  bag.push(liste.map(b=>b[0]));pay.push(liste.map(b=>b[1]/toplam));
  ara.set(anahtar,son);
  return son;
}
for(let i=0;i<indis.length;i+=3){
  const uc=indis.slice(i,i+3);
  // Kulak kepçeleri eski saç dokusuna taşıyordu. İki tarafı da yüz malzemesine al.
  if(uc.every(k=>{
    const {x,y,z}=yuz[k];
    return abs(x)>.059 && y>1.597 && y<1.66 && z>.030 && z<.069;
  })){
    kulak.push(...uc);continue;
  }
  if(uc.some(k=>yuz[k].y<1.52)||uc.every(k=>yuz[k].z<.07)||uc.every(k=>yuz[k].z<.14&&abs(yuz[k].x)<.024&&yuz[k].y>1.56&&yuz[k].y<1.59)){
    govde.push(...uc);continue;
  }
  const [r,s,t]=uc, u=orta(r,s),v=orta(s,t),w=orta(t,r);
  bas.push(r,u,w,u,s,v,w,v,t,u,v,w);
}
ten.indices=ucgen(govde);
const yerel=matris[2].clone().invert();
const basUV=yuz.flatMap(({x,y,z})=>{
  const u=1000*x+Math.sign(x)*.46*Math.max(0,130-z*1000);
  return [sinir(.5+u/260),z<.038?.04:sinir((1.77-y)/.26)];
});
// Yüzle birleşen kenarlardaki doku koordinatlarını ayır, deri ağırlıklarını koru.
const kulakKose=new Map();
for(const i of kulak){
  if(!kulakKose.has(i)){
    const p=yuz[i];
    kulakKose.set(i,yuz.length);
    yuz.push(p);normal.push(normal[i]);bag.push(bag[i]);pay.push(pay[i]);
    basUV.push(.5+(106+(p.z*1000-30)*.54)/260,1-(p.y*1000-1590)/260);
  }
  bas.push(kulakKose.get(i));
}
const basMalzeme=j.materials.push({name:'Doruk yüz',pbrMetallicRoughness:{
  metallicFactor:0,roughnessFactor:.72,baseColorTexture:dokuEkle('ten',yuzDokusu())
}})-1;
// Gövde tek ağ kalmalı, kabin kamerası sürücüyü bu ağdan izler.
const basAg={material:basMalzeme,indices:ucgen(bas),attributes:{
  POSITION:ekle(new Float32Array(yuz.flatMap(p=>p.clone().applyMatrix4(yerel).toArray())),'VEC3',3),
  NORMAL:ekle(new Float32Array(normal.flatMap(p=>p.toArray())),'VEC3',3),
  JOINTS_0:ekle(new Uint16Array(bag.flat()),'VEC4',4),
  WEIGHTS_0:ekle(new Float32Array(pay.flat()),'VEC4',4),
  TEXCOORD_0:ekle(new Float32Array(basUV),'VEC2',2)}};
const goz=j.meshes[3].primitives[0];
const gozUV=noktalar(3).flatMap(({x,y})=>[.5+(x*1000-31*Math.sign(x))/36,.5+(1.649-y)/.036]);
goz.attributes.TEXCOORD_0=ekle(new Float32Array(gozUV),'VEC2',2);
j.materials[3].pbrMetallicRoughness.baseColorTexture=dokuEkle('iris',gozDokusu());
j.materials[3].pbrMetallicRoughness.roughnessFactor=.36;
// Göz kapağı çizgisi artık yüz dokusunda, saydam kirpik kartlarına gerek yok.
j.meshes[4]={name:'yuz',primitives:[basAg]};
Object.assign(j.nodes.find(n=>n.mesh===4),{name:'yuz',skin:2});
const veri=Buffer.concat(parcalar);
j.buffers[0].byteLength=veri.length;
const json=Buffer.from(JSON.stringify(j));
const metin=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const baslik=(...a)=>Buffer.from(new Uint32Array(a).buffer);
fs.writeFileSync(hedef+'.glb',Buffer.concat([baslik(0x46546c67,2,28+metin.length+veri.length,metin.length,0x4e4f534a),metin,baslik(veri.length,0x004e4942),veri]));
const bilgi=JSON.parse(fs.readFileSync(kaynak+'.json'));
bilgi.ad=ad;bilgi.kaynak='makehuman-erkek.glb + araclar/doruk-uret.mjs'+(yaz?' --yaz':'');
const aglar=j.nodes.filter(n=>n.mesh!==undefined).flatMap(n=>j.meshes[n.mesh].primitives);
const sayi=aglar.reduce((n,p)=>n+j.accessors[p.indices].count/3,0);
bilgi.ucgen={pc:sayi,mobil:sayi};bilgi.cizim={pc:aglar.length,mobil:aglar.length};
fs.writeFileSync(hedef+'.json',JSON.stringify(bilgi,null,2)+'\n');
console.log(sayi);

