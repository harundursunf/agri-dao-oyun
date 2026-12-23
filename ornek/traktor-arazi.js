import * as T from './lib/three.module.js';
import {doku} from './varlik.js';
import {dalAtlasi,camKartGeometrisi,caliKartGeometrisi} from './av-agac-kart.js';
import {rastgele} from './av-agac.js';

const {sin,cos,abs,exp}=Math;
export const yol=z=>6*sin(z*.059)-3*sin(z*.118)+4*sin(z*.024);
export function yukseklik(x,z){
  const d=abs(x-yol(z)), r=Math.max(0,d-2.55);
  return .9*sin(z*.072)+.47*cos(.15*z)+.14*sin(x*.87+z*.41)
    +.052*sin(z*1.4+x)*cos(1.9*x)+.024*sin(z*3.7-.6*x)
    -.113*exp(-((d-1)**2)*6)+r*(.145+.093*sin(.21*z+x*.145))
    +Math.min(1,r*.24)*(.65*sin(x*.53)*cos(z*.36)+.15*sin(1.1*x+z));
}
export function derinlik(x,z){
  const d=abs(x-yol(z));
  return Math.max(0,Math.min(1,.19+.54*exp(-((d-1)**2)*1.8)+.21*cos(z*.64+x*.47)+.12*sin(z*1.3)));
}

// Tek derinlik geçişinde yalnız gövde ve dört tekerlek.
export function golgeKur(mobil){
  const n=mobil?512:1024,hedef=new T.WebGLRenderTarget(n,n);
  hedef.depthTexture=new T.DepthTexture(n,n);
  const bak=new T.OrthographicCamera(-4,4,4,-4,.2,27),mat=new T.Matrix4(),merkez=new T.Vector3();
  bak.layers.set(2);
  const uniforms={golgeHarita:{value:hedef.depthTexture},golgeMat:{value:mat},golgeMerkez:{value:merkez}};
  const kod=`
    uniform sampler2D golgeHarita;
    uniform mat4 golgeMat;
    uniform vec3 golgeMerkez;
    float gorunur(vec3 p){
      vec3 q=(golgeMat*vec4(p,1.)).xyz*.5+.5;
      if(any(greaterThan(abs(q.xy-.5),vec2(.496))))return 1.;
      float v=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
        v+=step(q.z-.00054,texture2D(golgeHarita,q.xy+vec2(float(i),float(j))*${(1/n).toFixed(8)}).r);
      return v/9.;
    }
  `;
  const derin=new T.MeshDepthMaterial();
  return {uniforms,kod,ciz(r,s,x,y,z){
    merkez.set(x,y,z);bak.position.set(x+6.5,y+10,z+4.8);bak.lookAt(merkez);
    bak.updateMatrixWorld();mat.multiplyMatrices(bak.projectionMatrix,bak.matrixWorldInverse);
    s.overrideMaterial=derin;r.setRenderTarget(hedef);r.render(s,bak);r.setRenderTarget(null);s.overrideMaterial=null;
  }};
}

export async function arazi(s,mobil,kar,konum,golge){
  const [gok,karD,camur,toprak,kaya,normal,kn,calilar,dal]=await Promise.all([
    doku('gok_gunduz'),doku('kar_renk'),doku('camur_renk'),doku('cayir_renk'),doku('kaya_renk'),
    doku('camur_normal',{renk:false}),doku('kar_normal',{renk:false}),doku('cali_kuru_1.png'),dalAtlasi()
  ]);
  const ortam=gok.clone();ortam.mapping=T.EquirectangularReflectionMapping;ortam.needsUpdate=true;
  s.environment=ortam;s.environmentIntensity=1.84;
  const kubbe=new T.Mesh(new T.SphereGeometry(730,48,24),new T.MeshBasicMaterial({map:gok,side:T.BackSide,fog:false,depthWrite:false}));
  kubbe.renderOrder=-10;s.add(kubbe);
  s.fog=new T.FogExp2(0xcbd7df,.0104);
  const cv=document.createElement('canvas');cv.width=mobil?512:1024;cv.height=4096;
  const ctx=cv.getContext('2d'),iz=new T.CanvasTexture(cv);
  iz.generateMipmaps=false;iz.minFilter=T.LinearFilter;iz.flipY=false;
  function damga(x,z,a){
    ctx.setTransform(cv.width/32,0,0,cv.height/410,cv.width*(.5+(x-yol(z))/32),cv.height*(z+150)/410);
    ctx.rotate(-a);ctx.fillStyle='rgba(255,255,255,.21)';ctx.fillRect(-.29,-.15,.58,.31);
    for(const k of [-1,1]){
      ctx.fillStyle='rgba(255,255,255,.65)';ctx.beginPath();ctx.moveTo(0,.12);
      ctx.lineTo(.275*k,-.04);ctx.lineTo(.275*k,-.14);ctx.lineTo(0,.01);ctx.fill();
    }
    iz.needsUpdate=true;
  }
  function temizle(){ctx.resetTransform();ctx.clearRect(0,0,cv.width,cv.height);iz.needsUpdate=true}
  // Yolun iki yanında daha seyrek, tekerleklerin altında sık bir ağ.
  const nx=mobil?94:144,nz=mobil?820:1366;
  const g=new T.PlaneGeometry(1,1,nx,nz),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=-150+410*Math.floor(i/(nx+1))/nz,u=2*(i%(nx+1))/nx-1;
    const x=yol(z)+u*12+u**7*92;
    p.setXYZ(i,x,yukseklik(x,z),z);
    g.attributes.uv.setXY(i,x-yol(z),(z+150)/410);
  }
  g.computeVertexNormals();
  const orman=document.createElement('canvas');orman.width=512;orman.height=2048;
  const oc=orman.getContext('2d'),gO=new T.CanvasTexture(orman);gO.flipY=false;
  const m=new T.ShaderMaterial({
    uniforms:{...golge.uniforms,neve:kar,arac:konum,...Object.fromEntries(Object.entries({karD,camur,toprak,kaya,normalD:normal,kn,iz,gO}).map(([k,value])=>[k,{value}]))},
    vertexShader:`
      varying vec3 P,N; varying vec2 U;
      uniform sampler2D iz;
      uniform float neve;
      void main(){
        P=position;N=normal;U=uv;
        P.y-=texture2D(iz,vec2(.5+U.x/32.,U.y)).a*mix(.082,.048,neve);
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:golge.kod+`
      varying vec3 P,N; varying vec2 U;
      uniform sampler2D karD,camur,toprak,kaya,normalD,kn,iz,gO;
      uniform float neve; uniform vec4 arac;
      void main(){
        vec2 q=P.xz;vec2 uv=q*.26; float d=abs(U.x);
        vec3 stone=texture2D(kaya,q*.095).rgb;
        vec3 soil=texture2D(camur,uv).rgb;
        float f=texture2D(normalD,q*.062).r-.5;
        float borda=smoothstep(2.23,3.42,d+f*2.+(stone.g-.2)*2.);
        float trilha=exp(-3.8*pow(abs(d-1.+f*.32),2.));
        float wet=smoothstep(.08,.85,.35+trilha*.5+.23*cos(q.y*.64+q.x*.47)+.12*sin(q.y*1.3)+f);
        vec2 iuv=vec2(.5+U.x/32.,U.y);
        float marca=texture2D(iz,iuv).a;
        vec2 kenar=vec2(texture2D(iz,iuv+vec2(.002,0.)).a,texture2D(iz,iuv+vec2(0.,.00025)).a)-marca;
        vec3 a=texture2D(normalD,uv).rgb*2.-1.;
        vec3 b=texture2D(kn,q*.38).rgb*2.-1.;
        vec3 norm=mix(a,b,neve);
        float su=smoothstep(.86,1.0,wet+f*.51)*(1.-neve)*(1.-borda);
        vec3 n=normalize(mix(N,vec3(0.,1.,0.),su*.86)+norm.xzy*vec3(.52,0.,.52)*(1.-.76*wet*(1.-neve))+vec3(kenar.x,0.,kenar.y)*.68);
        vec3 v=normalize(cameraPosition-P);
        float luz=clamp(.68+.59*dot(n,normalize(vec3(.62,.81,.47))),.26,1.21);
        vec3 pasto=texture2D(toprak,q*.17).rgb*vec3(.91,.77,.51);
        vec3 mud=mix(soil*vec3(1.24,1.01,.85)*(1.-.32*wet),pasto,borda);
        vec3 snow=texture2D(karD,q*.38).rgb*vec3(1.04,1.13,1.22);
        snow=mix(snow,snow*vec3(.54,.61,.69),trilha*.65);
        snow=mix(snow,soil,.77*smoothstep(.75,1.16,wet+f*.9+trilha*.06)*(1.-borda));
        vec3 col=mix(mud,snow,neve);
        col=mix(col,stone,smoothstep(.25,.65,1.-N.y+f*.48)*borda);
        col*=luz*(.89+stone.r*.42)*(1.-marca*.64);
        float refl=pow(1.-max(0.,dot(n,v)),4.);
        col+=vec3(.34,.42,.5)*(refl+.14*wet)*wet*(1.-borda)*(1.-neve)*(.86-.57*marca);
        col=mix(col,vec3(.48,.59,.69),su*(.14+.61*refl)*(1.-marca*.85));
        float bosque=texture2D(gO,vec2(q.x/100.+.5,U.y)).a;
        float sun=gorunur(P);
        col*=mix(vec3(.38,.48,.61),vec3(1.),sun*(1.-bosque*.79));
        vec2 e=q-arac.xy;
        vec2 l=vec2(dot(e,vec2(arac.w,-arac.z)),dot(e,arac.zw));
        float shade=exp(-dot(l*l,vec2(.7,.22)));
        vec2 t=abs(l)-vec2(.99,1.28);
        col*=max(.04,1.-.95*shade-.86*exp(-dot(t,t)*6.));
        float dist=length(cameraPosition-P);
        col=mix(col,vec3(.61,.69,.76),1.-exp(-dist*dist*.000113));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  s.add(new T.Mesh(g,m));
  const rnd=rastgele(271),o=new T.Object3D();
  function serp(geo,mat,liste){
    const mesh=new T.InstancedMesh(geo,mat,liste.length);
    liste.forEach(([x,y,z,w,h,d,a],i)=>{
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=a;o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
    });s.add(mesh);
  }
  const agac=[],cali=[],tas=[],kazik=[],bant=[];
  for(let i=0;i<(mobil?470:780);i++){
    const z=rnd()*410-150,x=yol(z)+(rnd()<.5?1:-1)*(6.9+43*rnd()**1.42),w=.28+.86*rnd();
    agac.push([x,yukseklik(x,z)-.49,z,w,w*(.82+.34*rnd()),w,rnd()*6]);
    oc.setTransform(5.12,0,0,2048/410,(x+50)*5.12,(z+150)*2048/410);
    oc.rotate(.636);oc.scale(w,w);
    const grad=oc.createRadialGradient(0,0,0,0,0,4);
    grad.addColorStop(0,'#000d');grad.addColorStop(1,'#0000');
    oc.fillStyle=grad;oc.fillRect(-4,-4,8,8);
    oc.fillStyle='#0007';oc.beginPath();oc.moveTo(-12,0);
    for(const j of [-1,1]){
      for(let i=0;i<=20;i++){
        const t=j<0?i:20-i;oc.lineTo(-12+.51*t,j*(.12+t*.15)*(t%2?.55:1));
      }
    }
    oc.fill();
  }
  const yaprak=new T.MeshBasicMaterial({map:dal.tex,vertexColors:true,side:T.DoubleSide,alphaTest:.42});
  yaprak.customProgramCacheKey=()=>'ladin-kar-2';
  yaprak.onBeforeCompile=f=>{
    f.uniforms.kis=kar;
    f.fragmentShader='uniform float kis;\n'+f.fragmentShader.replace('#include <color_fragment>',`
      float kat=smoothstep(.022,.17,diffuseColor.g);
      diffuseColor.rgb=mix(diffuseColor.rgb*.64,diffuseColor.rgb*.4+vec3(.64,.71,.82)*kat,kis);
      #include <color_fragment>`);
  };
  serp(camKartGeometrisi(dal.n,.6),yaprak,agac);
  serp(new T.CylinderGeometry(.032,.21,14,6).translate(0,7,0),new T.MeshBasicMaterial({color:0x372d2a}),agac);
  for(let j=0;j<1550;j++){
    const z=rnd()*410-150,x=yol(z)+(rnd()<.5?1:-1)*(3.1+rnd()**2*17),w=.17+rnd()**3;
    (j%3?cali:tas).push([x,yukseklik(x,z)-.08,z,w,w*.8,w*.83,6*rnd()]);
  }
  serp(caliKartGeometrisi(),new T.MeshBasicMaterial({map:calilar,side:T.DoubleSide,alphaTest:.4}),cali);
  serp(new T.DodecahedronGeometry(.83,1),new T.MeshStandardMaterial({map:kaya,roughness:1}),tas);
  for(let z=-142;z<255;z+=17)for(const k of [-1,1]){
    const x=yol(z)+3.56*k,y=yukseklik(x,z);
    kazik.push([x,y+.55,z,.065,1.4,.065,0]);bant.push([x,y+1.06,z,.068,.19,.068,0]);
  }
  serp(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x464347}),kazik);
  serp(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xff7324}),bant);
  // Uzak sıradağlar
  const dag=new T.CylinderGeometry(380,380,1,300,26,true),dp=dag.attributes.position;
  for(let i=0;i<dp.count;i++){
    const a=Math.atan2(dp.getX(i),dp.getZ(i)),t=dp.getY(i)+.5;
    const h=71+32*sin(5*a)+17*cos(13*a)+10*sin(37*a)+rnd()*6;
    const R=180+190*t+13*sin(a*31+t*3)+rnd()*12;
    dp.setXYZ(i,R*sin(a),t*(h+24)-24,R*cos(a));
  }
  dag.computeVertexNormals();kaya.repeat.set(21,6);
  const mont=new T.Mesh(dag,new T.MeshBasicMaterial({map:kaya,side:T.DoubleSide,fog:false}));
  mont.material.customProgramCacheKey=()=>'daglar-1';
  mont.material.onBeforeCompile=f=>{
    f.fragmentShader=f.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.rgb=mix(vec3(.48,.57,.65),diffuseColor.rgb+smoothstep(.53,.88,vMapUv.y/6.+diffuseColor.r*.38)*.58,.45);`);
  };
  s.add(mont);
  return {damga,temizle,guncelle(kamera){kubbe.position.copy(kamera.position);mont.position.set(kamera.position.x,0,kamera.position.z)}};
}
