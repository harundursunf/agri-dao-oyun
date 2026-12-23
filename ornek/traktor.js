import * as T from './lib/three.module.js';
import {traktor} from './traktor-model.js';
import {yol,yukseklik,derinlik,arazi,golgeKur} from './traktor-arazi.js';

const {sin,cos,abs,atan2,exp,random}=Math,clamp=T.MathUtils.clamp;
const $=id=>document.getElementById(id),mobil=matchMedia('(pointer:coarse)').matches||location.search.includes('mobil');
const r=new T.WebGLRenderer({antialias:!mobil,powerPreference:'high-performance'});
document.body.appendChild(r.domElement);
const sahne=new T.Scene(),kamera=new T.PerspectiveCamera(44,1,.08,890);
function boyut(){
  kamera.aspect=innerWidth/innerHeight;
  kamera.fov=kamera.aspect<1?60:44;kamera.updateProjectionMatrix();
  r.setPixelRatio(Math.min(devicePixelRatio,mobil?1:1.45));r.setSize(innerWidth,innerHeight);
}
onresize=boyut;boyut();
const golge=golgeKur(mobil);
const {kok,govde,tekerler,kir,kar}=traktor(mobil,golge),konum={value:new T.Vector4()};
kok.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.layers.enable(2)});
sahne.add(kok);
const alan=await arazi(sahne,mobil,kar,konum,golge);
$('bekle').remove();

const tus=new Set(),gaz=()=>Number(tus.has('w'))-Number(tus.has('s'));
let x,z,a,v,yon,kayma,izMesafe,oto=false,mod=0,aci= .85,dikey=.155,uzak=7.5,elle=false,gecis=0;
let sesler=[];
function otomatik(y){
  oto=y;$('oto').classList.toggle('aktif',oto);$('oto').textContent=oto?'Sürüşü durdur':'Otomatik sürüş';
}
function basa(){
  x=0;z=0;a=.095;v=yon=kayma=izMesafe=0;kir.value=.055;
  mod=0;aci=.85;dikey=.155;elle=false;gecis=0;alan.temizle();otomatik(false);
  toz.forEach(t=>t.omur=0);
}
function mevsim(k){
  if(kar.value===k)return;
  kar.value=k;kir.value=.07;alan.temizle();
  $('kis').classList.toggle('aktif',!!k);$('bahar').classList.toggle('aktif',!k);
}
$('kis').onclick=()=>mevsim(1);$('bahar').onclick=()=>mevsim(0);
$('oto').onclick=()=>{otomatik(!oto);if(!oto)v=0};
$('sifirla').onclick=basa;
$('bak').onclick=()=>{mod=(mod+1)%4;elle=false;gecis=0};
$('ses').onclick=()=>{
  if(!sesler.length){
    sesler=['dizel_rolanti','dizel_yuksek','orman_ruzgar','camur_vicik_1'].map(ad=>{
      const ses=new Audio('./varlik/ses/'+ad+'.mp3');ses.loop=true;ses.volume=0;return ses;
    });
  }
  const ac=sesler[0].paused;
  for(const s of sesler)ac?s.play().catch(()=>{}):s.pause();
  $('ses').textContent=ac?'Sesi kapat':'Ses aç';
};
function bas(k){
  if(['a','s','w','d',' '].includes(k)){otomatik(false);tus.add(k)}
}
const kod=e=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'})[e.key]??e.key.toLowerCase();
onkeydown=e=>{
  if(e.key===' ')e.preventDefault();
  if(e.repeat)return;
  if(kod(e)==='r')basa();if(kod(e)==='c')$('bak').click();bas(kod(e));
};
onkeyup=e=>tus.delete(kod(e));onblur=()=>tus.clear();
for(const b of document.querySelectorAll('[data-k]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);bas(b.dataset.k)};
  b.onlostpointercapture=()=>tus.delete(b.dataset.k);
}
r.domElement.onpointerdown=e=>r.domElement.setPointerCapture(e.pointerId);
r.domElement.onpointermove=e=>{
  if(!r.domElement.hasPointerCapture(e.pointerId))return;
  elle=true;aci-=e.movementX*.008;dikey=clamp(dikey+e.movementY*.007,-.045,1.25);
};
r.domElement.onwheel=e=>uzak=clamp(uzak+e.deltaY*.006,5.6,14);

const adet=mobil?180:420,parca=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial(),adet);
const toz=Array.from({length:adet},()=>({omur:0})),nesne=new T.Object3D(),renk=new T.Color();
let indis=0;
parca.frustumCulled=false;sahne.add(parca);
const yagis=new T.BufferGeometry(),noktalar=new Float32Array((mobil?650:1850)*3);
for(let i=0;i<noktalar.length;i++)noktalar[i]=(random()-.5)*27;
yagis.setAttribute('position',new T.BufferAttribute(noktalar,3));
const karlar=new T.Points(yagis,new T.PointsMaterial({size:.031,color:0xffffff,transparent:true,opacity:.76,depthWrite:false}));
sahne.add(karlar);
function parcacik(dt){
  let j=0;
  for(const t of toz){
    t.omur-=dt;if(t.omur<=0)continue;
    t.y+=dt*t.vy;t.vy-=dt*11;t.x+=dt*t.vx;t.z+=dt*t.vz;
    if(t.y<yukseklik(t.x,t.z)){t.omur=0;continue}
    nesne.position.set(t.x,t.y,t.z);nesne.rotation.set(t.omur*9,t.x,0);
    nesne.scale.setScalar(t.r*Math.min(1,t.omur*5));nesne.scale.y*=.65;nesne.updateMatrix();
    parca.setMatrixAt(j,nesne.matrix);
    parca.setColorAt(j++,renk.set(t.k?0xdce7ee:0x50331e).multiplyScalar(t.ton));
  }
  parca.count=j;parca.instanceMatrix.needsUpdate=true;if(parca.instanceColor)parca.instanceColor.needsUpdate=true;
  karlar.visible=!!kar.value;
  if(!kar.value)return;
  for(let i=0;i<noktalar.length;i+=3){
    noktalar[i]+=dt*.49;noktalar[i+1]-=dt*(1.21+i%7*.16);
    for(let l=0;l<3;l++){
      const d=noktalar[i+l]-kok.position.getComponent(l);
      if(abs(d)>13.5)noktalar[i+l]-=Math.sign(d)*27;
    }
  }
  yagis.attributes.position.needsUpdate=true;karlar.frustumCulled=false;
}
function adim(dt){
  const k=kar.value,h=derinlik(x,z),bat=h*(k?.38:1);
  const it=oto?clamp((6.7-v)*.96,0,1):gaz(),fren=tus.has(' ');
  const hata=atan2(yol(z+5)-x,5)-a;
  const hedef=oto?clamp(atan2(sin(hata),cos(hata))*.96,-.59,.59):.55*(Number(tus.has('a'))-Number(tus.has('d')));
  yon+=(hedef-yon)*(1-exp(-dt*5.6));
  const ivme=it*(it*v<0?6:3.4-bat*1.8)-v*(.27+bat*.32)-.9*(yukseklik(x,z+.6)-yukseklik(x,z-.6));
  v=clamp(v+(it||v?ivme:0)*dt,-4.1,11.5);
  v=Math.sign(v)*Math.max(0,abs(v)-dt*(fren?8:.36+bat*.47));
  kayma+=(it*bat*2.65-kayma)*(1-exp(-dt*4));
  a+=dt*v*Math.tan(yon)/2.56*(1-.22*bat-.13*k*h);
  const sx=sin(a),cz=cos(a);
  z+=dt*v*cz;x+=dt*v*sx;
  if(abs(x-yol(z))>4.1){
    x=yol(z)+Math.sign(x-yol(z))*4.1;v*=exp(-dt*4);
  }
  if(z>248||z< -137){const devam=oto;basa();otomatik(devam);return}
  izMesafe+=abs(v)*dt;
  const basIz=izMesafe>=.235;if(basIz)izMesafe%=.235;
  let y=0,on=0,sol=0;
  for(const t of tekerler){
    const p=t.don.position,tx=x+p.x*cz+p.z*sx,tz=z+p.z*cz-p.x*sx;
    const ty=yukseklik(tx,tz)-derinlik(tx,tz)*(k?.046:.099);
    p.y=ty+t.R;y+=ty;on+=t.on?ty:-ty;sol+=ty*Math.sign(p.x);
    t.don.rotation.y=t.on?yon:0;
    t.last.rotation.x+=dt*(v+kayma)/t.R;
    if(basIz)alan.damga(tx,tz,a+t.don.rotation.y);
    const pat=abs(v+kayma);
    for(let i=0,n=pat*dt*(k?12:10)*(t.on?.52:1);i<n;i++){
      if(random()>n-i)break;
      const geri=-Math.sign(v+kayma)*random()*pat*.7,yan=(random()-.23)*Math.sign(p.x)*2.7;
      Object.assign(toz[indis++%adet],{x:tx+.21*Math.sign(p.x)*cz-.39*Math.sign(v)*sx,y:ty+.16,z:tz-.39*Math.sign(v)*cz-.21*Math.sign(p.x)*sx,
        vx:geri*sx+yan*cz,vy:.65+random()*Math.min(5.1,pat*.88),vz:geri*cz-yan*sx,
        r:.018+random()*.065,k,ton:.5+random()*.75,omur:.33+random()*.5});
    }
  }
  kok.position.set(x,0,z);kok.rotation.y=a;
  const yum=1-exp(-dt*13);
  govde.position.y+=(y*.25-govde.position.y)*yum;
  govde.rotation.x+=(-atan2(on,5.12)+it*.012-govde.rotation.x)*yum;
  govde.rotation.z+=(atan2(sol,3.97)+yon*v*.008-govde.rotation.z)*yum;
  konum.value.set(x,z,sx,cz);
  kir.value=Math.min(k?.68:1,kir.value+dt*abs(v+kayma)*(.006+.016*bat));
}
let once=performance.now();
basa();govde.position.y=yukseklik(0,0);
function kare(simdi){
  const dt=Math.min(.1,(simdi-once)/1000);once=simdi;
  const n=Math.ceil(dt*70);
  for(let i=0;i<n;i++)adim(dt/n);
  parcacik(dt);
  if(!elle){
    if(mod===0&&abs(v)>.5)gecis=Math.min(1,gecis+dt*.53);
    const t=gecis*gecis*(3-2*gecis);
    aci=[.85+2.29*t,Math.PI,.87,1.59][mod];
    dikey=[.155+.22*t,.38,.105,.17][mod];
  }
  const d=(uzak+2.15*Math.max(0,-cos(aci)))*Math.max(1,.86/kamera.aspect),b=a+aci;
  const cx=x+sin(b)*cos(dikey)*d,cz=z+cos(b)*cos(dikey)*d;
  const h=govde.position.y+1.45;
  kamera.position.set(cx,Math.max(yukseklik(cx,cz)+.51,h+d*sin(dikey)),cz);
  kamera.lookAt(x,h,z);alan.guncelle(kamera);
  const devir=Math.min(1,abs(v+kayma)/9+.18*abs(gaz()));
  $('hiz').textContent=String(Math.round(abs(v)*3.6)).padStart(2,'0');
  $('vites').textContent=abs(v)<.12?'N':v<0?'R':'D'+(1+Math.floor(v/3));
  $('devir').style.width=(14+86*devir)+'%';
  if(sesler.length){
    sesler[0].volume=.53*(1-devir);sesler[1].volume=.56*devir;sesler[1].playbackRate=.79+.46*devir;
    sesler[2].volume=.17;sesler[3].volume=kar.value?0:devir*.33;
  }
  golge.ciz(r,sahne,x,govde.position.y,z);
  r.render(sahne,kamera);
}
r.setAnimationLoop(kare);
