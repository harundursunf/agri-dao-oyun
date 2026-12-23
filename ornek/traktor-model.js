import * as T from './lib/three.module.js';

const V=T.Vector3, pi=Math.PI, {sin,cos}=Math;
const kirmizi=0xd40d19, bordo=0x790b13, siyah=0x161a20, demir=0x383e46, celik=0xa6abb0, beyaz=0xedeee7;
const renk=new T.Color();

// Boyalı sac, kauçuk ve metal aynı ağda. Köşe başına ayrı yüzey pürüzü.
function yumusak(w,h,d,r){
  const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal;
  const limit=new V(w/2-r,h/2-r,d/2-r),alt=limit.clone().negate();
  for(let i=0;i<p.count;i++){
    const v=new V().fromBufferAttribute(p,i);
    for(const a of ['x','y','z'])if(Math.abs(v[a])<limit[a]+r*.5)v[a]=Math.sign(v[a])*limit[a];
    const merkez=v.clone().clamp(alt,limit),yon=v.sub(merkez).normalize();
    merkez.addScaledVector(yon,r);
    p.setXYZ(i,...merkez);n.setXYZ(i,...yon);
  }
  return g;
}
function parcalar(){
  const p=[],n=[],c=[],r=[];
  function ekle(g,x,y,z,kaba,ton){
    const a=g.attributes.position,b=g.attributes.normal;
    renk.set(ton);
    for(let i=0;i<(g.index?.count??a.count);i++){
      const j=g.index?g.index.getX(i):i;
      p.push(a.getX(j)+x,a.getY(j)+y,a.getZ(j)+z);
      n.push(b.getX(j),b.getY(j),b.getZ(j));
      c.push(renk.r,renk.g,renk.b);
      r.push(kaba);
    }
  }
  function kutu(x,y,z,w,h,d,t,k=.62,rx=0,ry=0,rz=0){
    ekle((Math.min(w,h,d)>.074?yumusak(w,h,d,Math.min(.082,w*.39,h*.39,d*.39)):new T.BoxGeometry(w,h,d)).rotateX(rx).rotateY(ry).rotateZ(rz),x,y,z,k,t);
  }
  function boru(a,b,cap,t,k=.45,m=10){
    const v=new V(...a),u=new V(...b).sub(v),g=new T.CylinderGeometry(cap,cap,u.length(),m);
    v.addScaledVector(u,.5);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),u.normalize()));
    ekle(g,v.x,v.y,v.z,k,t);
  }
  // Boyuna kesitler [z, alt, üst, yarı genişlik, köşe yarıçapı]
  function sac(kesit,t,k=.24){
    const pts=[],ix=[];
    for(const [z,l,h,w,d] of kesit){
      for(let i=0;i<4;i++) for(let j=0;j<=3;j++){
        const a=(i+j/3)*pi/2;
        pts.push((i===0||i===3?w-d:d-w)+d*cos(a),(i<2?h-d:l+d)+d*sin(a),z);
      }
    }
    const son=pts.length/3-16;
    for(let i=0;i<son;i++){
      const j=i%16===15?i-15:i+1;
      ix.push(i,j,j+16,i,j+16,i+16);
    }
    for(let i=1;i<15;i++) ix.push(0,i+1,i,son,son+i,son+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();
    ekle(g,0,0,0,k,t);
  }
  function akt(){
    const g=new T.BufferGeometry();
    for(const [ad,a] of Object.entries({position:p,normal:n,color:c,kaba:r}))
      g.setAttribute(ad,new T.Float32BufferAttribute(a,ad==='kaba'?1:3));
    return g;
  }
  return {ekle,kutu,boru,sac,akt};
}

function lastik(s,R,W,mobil){
  const {ekle,boru,akt}=parcalar();
  function halka(profil,t,k){
    const g=new T.LatheGeometry(profil.map(([r,x])=>new T.Vector2(r*R,x*W)),mobil?28:48);
    ekle(g.rotateZ(-pi/2),0,0,0,k,t);
  }
  halka([[.51,-.39],[.6,-.46],[.72,-.5],[.85,-.5],[.899,-.43],[.903,-.32],[.903,.32],[.899,.43],[.85,.5],[.72,.5],[.6,.46],[.51,.39]],0x202125,.84);
  halka([[.01,-.15],[.4,-.15],[.48,-.32],[.51,-.46],[.555,-.46],[.555,.46],[.51,.46],[.48,.32],[.4,.15],[.01,.15]],beyaz,.32);
  for(const i of [-1,1]){
    for(const q of [.585,.802]) ekle(new T.TorusGeometry(q*R,.009,4,mobil?24:40).rotateY(pi/2),i*W*(q<.6?.46:.496),0,0,.8,0x131519);
    const adet=mobil?14:19;
    for(let j=0;j<adet;j++){
      const a=(j+(i>0?.48:0))*2*pi/adet;
      const g=yumusak(W*.57,R*.132,R*.107,.014);
      const p=g.attributes.position;
      for(let v=0;v<p.count;v++){
        const x=p.getX(v),y=p.getY(v);
        p.setXYZ(v,x*.94,y-Math.max(0,i*x)*.33,p.getZ(v)-i*x*.77-.32*x*x/R);
      }
      g.computeVertexNormals();g.rotateX(a);
      ekle(g,i*W*.242,.936*R*cos(a),.936*R*sin(a),.82,0x292a2c);
    }
  }
  const cyl=(x1,x2,rad,y,z,t,m=16)=>boru([x1*s*W,y,z],[x2*s*W,y,z],R*rad,t,.35,m);
  cyl(.12,.27,.32,0,0,0xf5f5ee);cyl(.27,.48,.2,0,0,demir);cyl(.48,.51,.145,0,0,siyah);
  for(let j=0;j<8;j++) cyl(.265,.32,.032,.255*R*cos(j*pi/4),.255*R*sin(j*pi/4),0x999da1,6);
  return akt();
}

export function traktor(mobil,golge,oyun=null){
  const kok=new T.Group(),govde=new T.Group(),tekerler=[],kir={value:0},kar={value:oyun?0:1};
  kok.add(govde);
  const donus={value:0};
  const m=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.14,clearcoat:1,clearcoatRoughness:.12});
  m.onBeforeRender=()=>{donus.value=(performance.now()*.008)%(2*pi)};
  m.customProgramCacheKey=()=>oyun?'dag-hatti-oyun-6':'doruk-sac-v6';
  m.onBeforeCompile=f=>{
    Object.assign(f.uniforms,{kir,kar,donus},golge.uniforms,oyun);
    f.vertexShader='attribute float kaba; varying float vK; varying vec3 vP;\n'+f.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vK=kaba;vP=position;');
    f.fragmentShader=golge.kod+'uniform float kir,kar,donus; varying float vK; varying vec3 vP;\n'+f.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float h=fract(sin(dot(floor(vP*76.),vec3(12.43,41.32,76.5)))*4231.);
      float l=sin(vP.x*33.+sin(vP.z*23.))*cos(vP.y*53.+vP.z*37.);
      ${oyun ? `
      // Yerel koordinatlar sayesinde birikinti lastikle birlikte döner.
      float lastik=step(.78,vK);
      float cizgi=sin(21.*vP.z+4.*sin(vP.x*11.)+2.*l);
      float serpinti=.24*l+.17*cizgi+.34*(h-.5);
      float alt=clamp(1.38-vP.y*.72,0.,1.)*smoothstep(.28,.74,abs(vP.x)+.12);
      float yuva=smoothstep(.65,.83,abs(vP.x))*(1.-smoothstep(1.52,2.01,vP.y));
      float tutun=mix(max(alt,.64*yuva),.9+.12*cizgi,lastik)*step(.1,vK);
      float camTabaka=smoothstep(.24,.81,tutun*kir+serpinti)*smoothstep(.0,.23,kir*tutun);
      float karTabaka=smoothstep(.37,.83,(vK>.78?.78:clamp(1.43-vP.y*.84,0.,.8))*kar+(h-.55)*.47+l*.23)*step(.001,kar);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.116,.061,.032)*(.62+.7*h),camTabaka);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.77,.83)*(.67+.45*h),karTabaka*.87);
      float roughnessFactor=mix(mix(vK,.32,camTabaka),.49,karTabaka);
      ` : `
      float q=vK>.78 ? .78 : clamp(1.43-vP.y*.84,0.,.8);
      float sale=smoothstep(.37,.83,q*kir+(h-.55)*.47+l*.23);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.125,.067,.035),vec3(.71,.77,.83),kar)*(.67+.45*h),sale*.87);
      float roughnessFactor=mix(vK,.49,sale);
      `}
    `).replace('#include <emissivemap_fragment>','if(vK<.1)totalEmissiveRadiance+=diffuseColor.rgb*1.35;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoat *= (abs(vK-.19)<.002 ? 1. : 0.)*(1.-smoothstep(.19,.4,roughnessFactor));
      `)
      .replace('#include <opaque_fragment>',`
        if(vP.y>3.30 && vK<.1){
          vec2 yon=(vP.xz+vec2(.705,1.34))/.085;
          float huzme=max(0.,dot(yon,vec2(cos(donus),sin(donus))));
          outgoingLight+=vec3(3.,1.45,.16)*pow(huzme,9.);
        }
        vec3 N=normalize(normal*mat3(viewMatrix));
        vec3 V=normalize(vViewPosition*mat3(viewMatrix));
        vec3 L=normalize(vec3(.65,1.,.48));
        vec3 P=cameraPosition-vViewPosition*mat3(viewMatrix);
        float direct=max(0.,dot(N,L))*gorunur(P+N*.014);
        float shine=pow(max(0.,dot(normalize(L+V),N)),mix(190.,12.,vK));
        float ao=smoothstep(-.3,1.6,P.y-golgeMerkez.y);
        if(vK>.1){
          outgoingLight*=mix(.22,.63,ao);
          outgoingLight+=direct*(diffuseColor.rgb*.95+vec3(1.,.92,.82)*shine*(1.-vK)*.54);
        }
        #include <opaque_fragment>
      `);
    if(oyun){
      f.fragmentShader='uniform vec4 isik; uniform float icBak, geriVites;\n'+f.fragmentShader
        .replace('if(vK<.1)totalEmissiveRadiance+=diffuseColor.rgb*1.35;',`
          if(icBak>.5 && abs(vK-.73)<.002)discard;
          if(vK<.1){
            float guc=vP.z>0.?isik.x:(vK>.09?(vP.x>0.?isik.z:isik.w):isik.y);
            if(vP.y>3.2)guc=.8;
            if(vP.y>2.9 && vP.y<3.2)guc=isik.x;
            if(vK>.075 && vK<.085)guc=geriVites;
            if(vK>.09)guc=vP.x>0.?isik.z:isik.w;
            totalEmissiveRadiance+=diffuseColor.rgb*guc;
          }
        `)
        .replace('mix(.22,.63,ao)','mix(.46,.81,ao)')
        .replace('direct*(diffuseColor.rgb','direct*min(1.,length(outgoingLight)*4.)*(diffuseColor.rgb')
        .replace('#include <opaque_fragment>',`
          if(vK>.78)outgoingLight+=vec3(.009,.011,.016)*smoothstep(0.,.03,length(outgoingLight));
          #include <opaque_fragment>
        `);
    }
  };
  const {kutu:b,boru:c,sac,ekle,akt}=parcalar();
  b(0,.75,0,.91,.45,3.72,siyah);
  b(0,1.07,-.78,1.52,.38,1.88,demir);
  for(const z of [-1.24,1.32]) c([-1,z<0?.92:.63,z],[1,z<0?.92:.63,z],.14,siyah);
  // Kaput, ön maske ve ağırlık plakaları
  sac([[.12,1,2.01,.55,.17],[.24,.96,2.065,.61,.19],[.52,.94,2.06,.625,.2],
    [.94,.96,2.02,.61,.21],[1.35,.99,1.957,.59,.22],[1.71,1,1.88,.56,.21],
    [1.96,1.01,1.8,.53,.19],[2.12,1.04,1.73,.495,.16],[2.2,1.09,1.65,.44,.14],
    [2.23,1.18,1.56,.37,.09]],kirmizi,.19);
  sac([[2.04,1.02,1.6,.47,.12],[2.18,1,1.65,.482,.1],[2.245,1.02,1.615,.45,.08],
    [2.27,1.065,1.57,.395,.055]],0x0b0e12,.64);
  for(let j=0;j<10;j++) b(0,1.087+j*.036,2.275,.728+j*.007,.012,.019,0x34383b,.56);
  for(let i=-5;i<=5;i++){
    b(i*.092,.66,2.3,.086,.46,.5,0x24282c,.6,-.12);
    b(i*.092,.862,2.19,.081,.15,.28,siyah,.6,-.12);
  }
  c([-.47,.824,2.52],[.47,.824,2.52],.038,siyah);
  for(const x of [-.45,.45]) c([x,.825,2.49],[x,.825,2.56],.041,celik,.34,6);
  b(0,.68,2.56,.38,.14,.04,siyah);
  for(const s of [-1,1]){
    b(.295*s,1.507,2.263,.343,.162,.092,0x090e14,.31,0,0,s*.16);
    for(const a of [.22,.31,.4]) b(a*s,1.52+(a-.31)*.16,2.311,.066,.055,.012,0xf3fbff,.05,0,0,s*.16);
    b(.296*s,1.456,2.312,.308,.018,.014,0xbceaff,.05,0,0,s*.16);
    b(.438*s,1.517,2.311,.017,.081,.014,0xbceaff,.05,0,0,-s*.25);
    // Menfez ve sac?n e?imini izleyen krom ??ta
    b(.579*s,1.54,1.29,.048,.29,1.07,siyah,.56,.145,-s*.087);
    for(let j=0;j<16;j++) b(s*(.646-j*.00535),1.606-j*.009, .845+j*.061,.018,.216,.019,0x464d53,.55,-.28,-s*.087);
    for(const [x,y,z,X,Y,Z] of [[.621,1.854,.36,.614,1.817,.91],[.614,1.817,.91,.587,1.748,1.4],[.587,1.748,1.4,.545,1.649,1.84],[.545,1.649,1.84,.51,1.582,2.02]])
      c([s*x,y,z],[s*X,Y,Z],.018,0xd8dce0,.18,8);
    // Kabin direkleri, basamaklar ve aynalar
    for(const z of [-1.64,.3]) c([.78*s,1.21,z],[.725*s,3.05,z<0?-1.55:.08],.044,siyah);
    c([.78*s,1.3,-.53],[.75*s,3,-.55],.032,siyah);
    c([.762*s,1.83,-1.6],[.762*s,1.83,.222],.018,siyah);
    b(.8*s,1.97,-.39,.04,.04,.21,demir);
    b(.796*s,1.51,-.01,.04,.046,.63,demir);
    for(const z of [-.32,.17]) c([s*.78,1.19,z],[s*1.02,.37,z],.029,demir);
    for(let j=0;j<3;j++) b(s*(1.01-j*.085),.37+j*.29,-.075,.32,.046,.55,demir);
    for(let j=0;j<3;j++)for(let i=-2;i<=2;i++)
      b(s*(1.01-j*.085),.397+j*.29,-.075+i*.099,.29,.011,.022,siyah);
    c([s*.73,2.89,.05],[s*1.21,2.89,.25],.022,siyah);
    c([s*1.21,2.89,.25],[s*1.21,2.6,.25],.022,siyah);
    b(s*1.21,2.61,.25,.19,.32,.085,siyah,.41,0,-s*.25);
    b(s*1.22,2.61,.204,.16,.28,.01,celik,.12,0,-s*.25);
    // Kavisli çamurluklar
    for(const on of [true,false]){
      const R=on?.735:1.04,z=on?1.32:-1.24,y=on?.63:.92;
      const w=on?.269:.34,h=on?.035:.069,lip=on?.056:.151;
      const profil=[[-w,-h],[-w,-.022],[-w+.023,0],[w-.039,0],[w-.009,-.012],[w,-.035],
        [w,-lip],[w-.035,-lip],[w-.048,-h],[-w,-h]];
      if(s<0)profil.reverse();
      const g=new T.LatheGeometry(profil.map(([x,r])=>new T.Vector2(R+r,x*s)),mobil?18:36,-pi/2-.93,1.86);
      ekle(g.rotateZ(-pi/2),s*.995,y,z,on?.55:.19,on?siyah:kirmizi);
    }
    b(s*1.02,1.7,-2,.45,.18,.09,siyah);
    b(s*1.02,1.71,-2.05,.37,.105,.023,0xff1812,.055);
    b(s*1.155,1.71,-2.067,.095,.105,.023,0xff8707,.095);
    if(oyun){
      b(s*.89,1.71,-2.067,.076,.098,.022,0xe4edf4,.08);
      b(s*.784,1.94,.29,.119,.079,.08,0xff8005,.095);
    }
    c([s*.28,.84,-1.74],[s*.45,.46,-2.36],.054,demir);
    c([s*.45,.46,-2.29],[s*.45,1.12,-1.91],.035,celik);
    c([s*.27,.91,-1.77],[s*.45,.97,-2.09],.069,demir);
    c([s*.46,.53,-2.35],[s*.46,.53,-2.42],.072,celik);
    for(let i=0;i<3;i++) c([s*.24,1.04+i*.09,-1.69],[s*.24,1.04+i*.09,-1.83],.034,i===1?bordo:celik);
    for(const z of [-1.71,.245]){
      b(.58*s,3.005,z,.42,.154,.13,siyah);
      for(const x of [.48,.65]) c([s*x,3,z],[s*x,3,z+(z>0?.083:-.083)],.057,0xf2faff,.06);
    }
    for(const on of [true,false]){
      const R=on?.63:.92,don=new T.Group(),last=new T.Mesh(lastik(s,R,on?.465:.59,mobil),m);
      don.position.set(.992*s,R,on?1.32:-1.24);
      don.add(last);kok.add(don);tekerler.push({don,last,on,R});
    }
  }
  b(0,.7,-1.94,.35,.46,.18,demir);
  for(const y of [.58,.71,.84])b(0,y,-2.07,.34,.038,.23,siyah);
  c([0,.5,-2.14],[0,.93,-2.14],.035,celik);
  b(0,1.38,-1.76,.51,.16,.035,siyah);
  for(let i=-3;i<=3;i++)b(i*.06,1.38,-1.78,.028,.075,.009,celik);
  sac([[-1.83,3.05,3.14,.82,.04],[-1.65,3.02,3.22,.91,.07],[-.6,3.02,3.265,.92,.09],[.12,3.02,3.22,.91,.08],[.36,3.036,3.17,.88,.06],[.45,3.06,3.127,.82,.03]],kirmizi,.19);
  b(0,2.991,-.72,1.58,.114,1.76,siyah);
  b(0,1.36,-1.68,1.55,.38,.13,bordo);
  b(0,1.86,-1.644,1.54,.054,.066,siyah);
  c([0,2.91,-1.58],[.27,2.23,-1.643],.015,siyah);
  c([-.22,2.19,-1.657],[.55,2.28,-1.657],.013,siyah);
  b(0,.96,-.31,1.42,.56,.91,0x25282b,.62);
  c([-.62,1.21,.08],[-.62,1.3,.08],.075,siyah);
  c([-.665,1.41,.51],[-.665,2.39,.51],.095,0x22262b,.52,24);
  for(const y of [1.843,2.36])c([-.665,y,.51],[-.665,y+.026,.51],.1,demir,.4,20);
  for(let i=0;i<10;i++)for(let j=0;j<14;j++){
    const a=(j+i%2*.5)*pi/7;
    b(-.665+.095*sin(a),1.89+i*.049,.51+.095*cos(a),.018,.029,.003,0x060708,.68,0,a);
  }
  c([-.665,2.3,.51],[-.665,2.97,.51],.056,siyah);
  c([-.665,2.94,.51],[-.665,3.03,.65],.058,siyah);
  c([-.705,3.18,-1.34],[-.705,3.31,-1.34],.094,siyah);
  c([-.705,3.31,-1.34],[-.705,3.46,-1.34],.085,0xff8e04,.07,16);
  // Sürücü, koltuk, direksiyon
  b(0,1.55,-.86,.64,.29,.64,siyah);
  b(0,1.98,-1.16,.65,.86,.18,demir,.7,-.12);
  b(0,1.68,.16,1.4,.49,.34,siyah);
  b(0,1.925,.086,.54,.187,.26,demir,.52,-.23);
  b(0,1.944,-.048,.37,.097,.015,0x152932,.24,-.23);
  for(const x of [-.121,.121])c([x,1.944,-.052],[x,1.944,-.063],.043,celik,.31,16);
  c([0,1.65,.17],[0,2,-.23],.035,demir);
  if(!oyun)ekle(new T.TorusGeometry(.232,.024,6,24).rotateX(.88),0,2,-.23,.65,siyah);
  const oval=(x,y,z,w,h,d,t)=>ekle(new T.SphereGeometry(1,14,10).scale(w,h,d),x,y,z,.73,t);
  oval(0,2,-.8,.29,.423,.21,0x343f49);
  oval(0,2.48,-.77,.157,.21,.17,0xae7251);
  oval(0,2.57,-.79,.174,.152,.187,0x22272c);
  oval(0,2.57,-.624,.16,.022,.125,siyah);
  for(const s of [-1,1]){
    c([s*.244,2.2,-.79],[s*.346,1.91,-.54],.088,0x343f49);
    c([s*.346,1.91,-.54],[s*.215,2.02,-.25],.073,0x343f49);
    oval(s*.215,2.02,-.25,.067,.078,.08,siyah);
  }
  govde.add(new T.Mesh(akt(),m));
  const cam=parcalar();
  cam.sac([[-1.64,1.47,2.98,.739,.028],[.175,1.47,2.98,.739,.028]],0xffffff);
  const g=cam.akt(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=(p.getY(i)-1.47)/1.51;
    p.setX(i,p.getX(i)+Math.sign(p.getX(i))*(.039-.052*t));
    p.setZ(i,p.getZ(i)+(p.getZ(i)>0?.104-.19*t:.09*t));
  }
  g.computeVertexNormals();
  govde.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0x4b756a,roughness:.1,metalness:.36,transparent:true,opacity:.29,depthWrite:false,envMapIntensity:1.8})));
  return {kok,govde,tekerler,kir,kar};
}
