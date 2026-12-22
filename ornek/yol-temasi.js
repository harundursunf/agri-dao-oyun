import * as T from './lib/three.module.js';

// Araçların altında ana gölge haritasından bağımsız, yumuşak temas gölgesi.
// Yüzey, köy yolunun bombesini ve arazi eğimini örnekler.
function temasGolge(sahne) {
  const geo = new T.PlaneGeometry(1,1,6,8).rotateX(-Math.PI/2);
  const m = new T.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-6,
    uniforms:{ lastik:{value:new T.Vector2()} },
    vertexShader:`varying vec2 q;
      void main(){
        q=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 q; uniform vec2 lastik;
      void main(){
        vec2 t=abs(q)-lastik;
        float k=.78*exp(-dot(t*t,vec2(128.,230.)))+.73*exp(-dot(q*q,vec2(22.,14.)));
        gl_FragColor=vec4(.035,.043,.062,min(.92,k)*(1.-smoothstep(.38,.5,max(abs(q.x),abs(q.y)))));
        #include <colorspace_fragment>
      }`
  });
  const ag=new T.Mesh(geo,m);
  ag.name='surulen_arac_golgesi';ag.frustumCulled=false;ag.renderOrder=2;
  sahne.add(ag);
  const p=geo.attributes.position,u=geo.attributes.uv;
  let x=Infinity,z=Infinity,yon=0;
  return { ag, guncelle(s, noktalar, zemin) {
    ag.visible=true;
    if(Math.hypot(x-s.x,z-s.z)<.07 && Math.abs(yon-s.yon)<.02)return;
    x=s.x;z=s.z;yon=s.yon;
    const sx=Math.sin(yon),cz=Math.cos(yon),en=Math.abs(noktalar[0][0]),boy=(noktalar[0][1]-noktalar[2][1])*.5;
    const w=2*en+2.1,h=2*boy+3.7;
    m.uniforms.lastik.value.set(en/w,boy/h);
    for(let i=0;i<p.count;i++){
      const a=(u.getX(i)-.5)*w,b=(.5-u.getY(i))*h+noktalar[0][1]-boy;
      const px=x+cz*a+sx*b,pz=z+cz*b-sx*a;
      const y=Math.max(zemin.gorunurY?.(px,pz)??zemin.yuzeyY(px,pz),zemin.y(px,pz));
      p.setXYZ(i,px,y+.105,pz);
    }
    p.needsUpdate=true;
  }};
}

// Taze tabakayı yaran ön tekerlerle sıkışmış izdeki arka tekerleri ayrı örnekle.
// Ayarlar yalnız traktörün bu adımında geçerli, garajda başka araca taşınmaz.
function traktorSur(ctx,dt,girdi){
  const {surus:s,araba}=ctx.d, ez=ctx.yerEtkileri?.ez;
  const yerler=araba.model?.tekerNoktalari;
  if(!ez||!yerler)return s.guncelle(dt,girdi);
  ez.guncelle(s.x,s.z);
  let direnc=0, yumusak=0;
  const sn=Math.sin(s.yon),cs=Math.cos(s.yon);
  for(const [a,b] of yerler){
    const k=ez.katman(s.x+a*cs+b*sn,s.z-a*sn+b*cs);
    const taze=Math.max(0,k.D-k.oluk);
    direnc+=taze*(k.nem>.3?1.28:1);
    yumusak+=Math.min(1,(k.D+.4*taze)/.28)*.25;
  }
  const oz=s.oz,cekis=oz.cekis,yuvarlanma=oz.yuvarlanma;
  try{
    oz.cekis=cekis*(1-.31*yumusak);
    oz.yuvarlanma=yuvarlanma+Math.min(.8,direnc*(.74+.065*Math.abs(s.hiz)));
    s.guncelle(dt,girdi);
  }finally{
    oz.cekis=cekis;oz.yuvarlanma=yuvarlanma;
  }
}

export function yolTemasiKur(){
  let golge, onceki, noktalar;
  const iz=Array.from({length:4},()=>({x:Infinity,z:Infinity}));
  function birak(ctx){
    if(golge)golge.ag.visible=false;
    if(onceki?.grup.name==='dag_hatti_traktor')onceki.surucuGoster(false);
    for(let i=0;i<4;i++){
      ctx.yerEtkileri?.ez?.birak(i);
      iz[i].x=Infinity;
    }
    onceki=null;
  }
  function guncelle(ctx,dt){
    const e=ctx.yerEtkileri;
    if(!e)return;
    const {surus:s,araba}=ctx.d,m=araba.model,Z=ctx.zemin;
    if(!m)return;
    if(onceki!==m){
      birak(ctx);onceki=m;
      if(m.grup.name==='dag_hatti_traktor')m.surucuGoster(true);
      const a=(m.surusAyar?.aks??2.6)*.5;
      noktalar=m.tekerNoktalari?.length===4 ? m.tekerNoktalari : [[.78,a],[-.78,a],[.78,-a],[-.78,-a]];
    }
    const traktor=araba.tur==='traktor',kar=Z.hava?.kar??0;
    const kis=kar>.3;
    const v=Math.abs(s.hiz),pat=Math.abs(s.tekerHizi??s.hiz);
    const sina=Math.sin(s.yon),cosa=Math.cos(s.yon);
    golge??=temasGolge(ctx.sahne);
    golge.guncelle(s,noktalar,Z);
    e.seti?.ezik(s.x,s.z);
    if(!traktor)e.ez?.guncelle(s.x,s.z);
    const yuzey=(x,z)=>Z.gorunurY?.(x,z)??Z.yuzeyY(x,z);
    let karYuku=0,camurYuku=0;
    const kayma=Math.min(1,Math.abs(pat-v)/Math.max(1,pat));
    for(let i=0;i<4;i++){
      const [a,b]=noktalar[i],x=s.x+a*cosa+b*sina,z=s.z-a*sina+b*cosa;
      const y=yuzey(x,z),camur=Z.camur?.(x,z)??0;
      const tur=Z.zeminTuru?.(x,z)??s.zeminTur;
      const toprak=tur==='toprak'||tur==='stabilize';
      const karda=kis&&tur!=='asfalt'&&tur!=='buz'&&camur<.25;
      const islak=Math.max(camur,toprak?(Z.hava?.islaklik??0)*.78:0);
      const en=traktor?(i<2?.465:.59):.32;
      const tekerYon=s.yon+(i<2?(araba.onlar[i]?.rotation.y??0):0);
      if(karda||islak>.08)e.ez?.bas(i,x,z,y-.05,traktor&&!karda?{
        en,baski:i<2?.49:.66,kayma,yon:tekerYon,hiz:pat,
      }:null);
      else e.ez?.birak(i);
      const son=iz[i],mesafe=Math.hypot(x-son.x,z-son.z);
      if(mesafe>.32){
        if(mesafe<2.5&&(karda||islak>.1||toprak)){
          e.tekerIz.birak('teker',(son.x+x)/2,(son.z+z)/2,Math.atan2(x-son.x,z-son.z),
            en,mesafe+.04,karda?'kar':islak>.1?'camur':'cakil',
            karda&&toprak?{renk:[.095,.08,.072],guc:.69}:undefined);
        }
        son.x=x;son.z=z;
      }
      if(karda)karYuku+=.25;
      else camurYuku+=islak*.25;
      if(!karda&&islak<.08)continue;
      const hiz=Math.max(v,pat),yon=Math.sign(s.tekerHizi||s.hiz);
      const adet=dt*hiz*(karda?1.15:13*islak*(1+1.5*kayma))*(e.mobil?.55:1);
      const sn=Math.sin(tekerYon),cs=Math.cos(tekerYon);
      for(let j=0;j<adet;j++){
        if(Math.random()>adet-j)break;
        const yan=Math.sign(a)*(.32+Math.random()*Math.min(2.8,hiz*.44));
        const geri=-yon*(.45+Math.random()*Math.min(6,hiz*.83));
        const kenar=Math.sign(a)*en*.46,arka=yon*(traktor&&i>=2?.52:.35);
        const px=x-sn*arka+cs*kenar,pz=z-cs*arka-sn*kenar;
        const vx=cs*yan+sn*geri,vz=-sn*yan+cs*geri;
        if(karda){
          e.karToz.yay(px,y+.18,pz,vx,.25+Math.random()*.95,vz,.32+Math.random()*.56,.79,.49);
        }else{
          const tur=islak>.58&&Math.random()<.34?1:0;
          const boy=tur===1?.022+Math.random()*.037:.04+Math.random()*.085;
          e.sicrama.yay(px,y+.19,pz,vx,.48+Math.random()*Math.min(5,hiz*.83),vz,tur,boy,1.3);
        }
      }
    }
    if(traktor&&m.kir){
      const firlat=pat*(1+.8*kayma);
      m.kar.value=T.MathUtils.clamp(m.kar.value+dt*(kis?((pat*.019+.003)*karYuku*.52-.002):-.29),0,.68);
      m.kir.value=T.MathUtils.clamp(m.kir.value+dt*(firlat*camurYuku*.029-.002-.014*(Z.hava?.islaklik??0)*(1-camurYuku)),0,1);
    }
    e.tekerIz.karYagiyor(ctx.hava?.durum?.().tur==='kar'?1:0);
    e.tekerIz.guncelle(dt);
    e.sicrama.guncelle(dt);
    e.karToz.guncelle(dt,yuzey,ctx.kamera,ctx.renderer,{gunes:ctx.o?.gunes,ortam:ctx.sahne.fog?.color,gece:ctx.o?.zaman?.gece??0,sisYogunluk:ctx.sahne.fog?.density});
  }
  return {guncelle,birak,traktorSur};
}
