// Köy toprak yollarının ayrıntısı (av-yol.js yolOrtuKur kullanır): hafif kabartılı kesit, iki teker izi, kenarda ota
// karışan toprak, yola serpilmiş taş ve ot öbekleri. Önce yalnız Esnemez merkezinde denendi, şimdi yüzeyi 'toprak'
// olan bütün köy yollarında. Yalnız görüntü: fizik ve çarpışma değişmez. Karda kapanır (kış görünümü kis-zemin.js'te).
import * as T from './lib/three.module.js';
import { GERCEK_YOL_GLSL, gercekAlan } from './koy-gercek.js';

// Kesit sütunları (yarı genişliğe oran, 13 sütun): iz (0,84 m) ve sırt yol ekseninden metreyle ölçülür, kaplama kenarı
// ve banket yolun genişliğine göre. 3,6 m'lik yolda ilk denemedeki kesitle aynı; dar yolda iç sütunlar sıkışır.
function kesit(kapW, yarim) {
  const s = Math.min(1, kapW / 1.8);
  const sag = [.46*s, .84*s, 1.3*s, kapW, kapW+.6, yarim].map(o => o/yarim);
  return [...sag.map(o => -o).reverse(), 0, ...sag];
}
function kabarti(x,z,o) {
  const d = Math.abs(o);
  return .026*Math.sin(x*1.58+z*.93)*Math.cos(z*2.1-x*.43)
    + .038*Math.exp(-d*d*5) - .024*Math.exp(-22*(d-.84)**2);
}

export function toprakYolu(mesh,mobil,kar) {
  const m = mesh.material, derle = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s,r) => {
    derle.call(m,s,r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aToprakYol; varying float vToprakYol;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvToprakYol = aToprakYol;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vToprakYol;\n' + GERCEK_YOL_GLSL)
      .replace('#include <map_fragment>', `#include <map_fragment>
      if (vToprakYol > 1.5 && uHavaKar < 0.1 && gercekM(vDk.xz) > 0.0) { // stabilize: gri-bej sıkışmış çakıl, tekerin ezdiği yer daha açık ve düz
        vec2 p = vDk.xz;
        float f = dkN(p*.4)-.5, n = dkN(p*4.3)-.5, d = abs(vKis.x + f*.25), tl = dot(diffuseColor.rgb,vec3(.3,.59,.11));
        float iz = 1.-smoothstep(.16,.6,abs(d-.95)+n*.15), kenar = smoothstep(vKis.y-.5,vKis.y+.5,abs(vKis.x)+f*.6+n*.3);
        vec3 y = mix(vec3(tl),diffuseColor.rgb,.2)*vec3(1.06,.98,.87);
        y = mix(y, vec3(.3,.272,.232)*(.7+1.2*tl), .5*iz);
        y *= 1.+.3*f+.2*n; y = mix(y, y*vec3(.86,.78,.66), kenar);
        diffuseColor.rgb = mix(diffuseColor.rgb, y, 1.-smoothstep(0.,.1,uHavaKar));
      }
      if (vToprakYol > 0.0 && vToprakYol < 1.5 && uHavaKar < 0.1) {
        vec2 p = vDk.xz;
        float f = dkN(p*.55)-.5, n = dkN(p*3.7)-.5;
        float d = abs(vKis.x + f*.19 + n*.075);
        float iz = 1.-smoothstep(.09,.42,abs(d-.84)+n*.12);
        float kenar = smoothstep(vKis.y-.42,vKis.y+.56,d+f*.65+n*.3); // vKis.y: kaplamanın yarı genişliği
        vec3 toprak = texture2D(tKisCamur,p*.26).rgb;
        vec3 tas = diffuseColor.rgb;
        vec3 yol = mix(tas*vec3(.83,.78,.72),toprak*vec3(1.35,1.16,.98),clamp(.32+.54*iz+f*.52+n*.26,.05,.96));
        yol *= (1.+f*.36+n*.21)*(1.-iz*(.27+.18*sin(vKis.z*.83)));
        yol = mix(yol,tas*vec3(.63,.64,.36),kenar*.72);
        // gerçekçi köy: kırmızı iz yerine tekerin ezdiği soluk, ince tozlu toprak; ortası ve kenarı taşlı
        float gm = gercekM(p);
        if (gm > 0.0) {
          float tl = dot(tas,vec3(.3,.59,.11)), pl = dot(toprak,vec3(.3,.59,.11));
          vec3 cakil = mix(vec3(tl),tas,.5)*vec3(.92,.86,.78);
          vec3 toz = vec3(.265,.215,.16)*(.72+.75*tl+1.1*pl)*(1.+.22*f+.12*n);
          vec3 y2 = mix(cakil,toz,clamp(.34+.52*iz+f*.7+n*.22,.06,.94));
          y2 *= 1.-.16*iz*(.6+.4*sin(vKis.z*.83));
          y2 = mix(y2,cakil*vec3(.86,.86,.68),kenar*.6);
          yol = mix(yol,y2,gm);
        }
        diffuseColor.rgb = mix(tas,yol,vToprakYol*(1.-smoothstep(0.,.1,uHavaKar)));
      }`)
      // kis-zemin.js'in ıslak yolu ve karda açılan teker izi: gerçekçi köyde kızıl kil değil, koyu kahverengi çamur
      .replace('diffuseColor.rgb = mix(diffuseColor.rgb,kil*', 'kil = mix(kil, (.05+dot(kil,vec3(.3,.59,.11)))*vec3(2.35,1.72,1.16), gercekM(vDk.xz));\n  diffuseColor.rgb = mix(diffuseColor.rgb,kil*')
      .replace('vec3 zem = mix(islak, camur,', 'camur = mix(camur, dot(camur,vec3(.3,.59,.11))*vec3(1.16,.99,.83), gercekM(vDk.xz));\n  vec3 zem = mix(islak, camur,');
  };
  m.customProgramCacheKey = () => anahtar()+'|toprak-yol-7';
  const grup = new T.Mesh(new T.BufferGeometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  grup.name = 'toprak_yol_cakil_ot';
  // Yol 120 m aralıkla yenilense de ot ve taşlar görüşün dışında eklenir.
  const menzil = mobil ? 100 : 162;
  grup.material.onBeforeCompile = s => {
    s.uniforms.uYolKari = kar;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 kok; uniform float uYolKari;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float uzaklik = distance(cameraPosition.xz, kok.xz);
        float boy = 1.0 - smoothstep(${(menzil*.45).toFixed(1)}, ${menzil.toFixed(1)}, uzaklik);
        boy *= 1.0 - smoothstep(.02,.7,uYolKari) * mix(1.,.52,kok.w);
        transformed = mix(kok.xyz, transformed, boy);`);
  };
  grup.material.customProgramCacheKey = () => 'es-ot-2-' + menzil;
  grup.receiveShadow = true;
  grup.frustumCulled = false; // kameranın çevresine serpilir: hep görüşte (sınır küresi hesabı gereksiz)
  mesh.add(grup);
  // Üçgenler doğrudan tipli dizilere yazılır, normal yüzeyden hesaplanır (JS dizisi + dönüştürme + computeVertexNormals
  // yoğun köyde kurulumu tek karede 100 ms'ye çıkarıyordu). Her kurulum kendi dizilerini açar, ağa kopyasız verilir.
  let P,N,C,K,kok,adet=0,kap=0,onceki=0;
  const renk = new T.Color();
  function buyut(yeni) {
    const tasi = (eski,b) => { const d = new Float32Array(yeni*b); if (eski) d.set(eski.subarray(0,adet*b)); return d; };
    P = tasi(P,3); N = tasi(N,3); C = tasi(C,3); K = tasi(K,4); kap = yeni;
  }
  function uc(a,b,c,k) {
    if (adet+3 > kap) buyut(kap*2);
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
    let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    const boy=Math.hypot(nx,ny,nz)||1, r=renk.r*k, g=renk.g*k, m=renk.b*k;
    nx/=boy; ny/=boy; nz/=boy;
    for (const p of [a,b,c]) {
      const i=adet*3, j=adet*4;
      P[i]=p[0]; P[i+1]=p[1]; P[i+2]=p[2];
      N[i]=nx; N[i+1]=ny; N[i+2]=nz;
      C[i]=r; C[i+1]=g; C[i+2]=m;
      K[j]=kok[0]; K[j+1]=kok[1]; K[j+2]=kok[2]; K[j+3]=kok[3];
      adet++;
    }
  }
  function serp(p,a,b,oran,yolBul) {
    let durum = (Math.round(p[a*3]*101)*73856093 ^ Math.round(p[a*3+2]*101)*19349663)>>>0;
    const rnd = () => ((durum = (Math.imul(durum,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<(mobil?4:10)*oran;i++) {
      const ot = i%3===0, j = ot ? 0 : Math.floor(rnd()*6), q = rnd()<.5 ? j : 11-j;
      const u=rnd(), v=rnd(), h=u+v>1;
      // Yüzeye oturtmak için yol üçgeninin içinde örnekle.
      const nokta = t => p[(h?b+q+1:a+q)*3+t]*Math.abs(1-u-v)
        +p[(a+q+1)*3+t]*(h?1-v:u)+p[(b+q)*3+t]*(h?1-u:v);
      const x=nokta(0), y=nokta(1), z=nokta(2);
      if(yolBul(x,z,1.5)?.yol.yuzey==='asfalt') continue;
      if(ot && gercekAlan(x,z)) continue; // gerçekçi köyde fotoğraf ot (koy-zemin.js)
      kok=[x,y,z,ot?1:0];
      if(ot) {
        renk.set(rnd()<.5?0x948344:0x797537);
        for(let k=0;k<8;k++) {
          const dx=rnd()*.27-.135,dz=rnd()*.27-.135;
          uc([x+dx-.017,y-.067,z+dz],[x+dx+.017,y-.067,z+dz+.023],[x+dx*1.85,y+.08+rnd()*.21,z+dz*1.85],.68+rnd()*.55);
        }
      } else {
        const r=(.034+rnd()**2*.114)*(j===3?.4:1);
        renk.set([0x90785e,0x756956,0xafa18c,0x655f54][Math.floor(rnd()*4)]);
        const haut=[x+r*.21,y+r*(.29+rnd()*.46),z], bord=[];
        for(let k=0;k<5;k++) {
          const t=k*1.2566+rnd()*.38;
          bord.push([x+r*Math.cos(t),y-r*.34,z+r*.83*Math.sin(t)]);
        }
        for(let k=0;k<5;k++) uc(haut,bord[(k+1)%5],bord[k],.79+rnd()*.27);
      }
    }
  }
  function bas() {
    P=N=C=K=null; adet=0;
    buyut(Math.max(6000,Math.ceil(onceki*1.15))); // bir önceki kurulum kadar yer: çoğu kez büyütmeden biter
  }
  function bitir() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(P.subarray(0,adet*3),3));
    g.setAttribute('normal',new T.BufferAttribute(N.subarray(0,adet*3),3));
    g.setAttribute('color',new T.BufferAttribute(C.subarray(0,adet*3),3));
    g.setAttribute('kok',new T.BufferAttribute(K.subarray(0,adet*4),4));
    grup.geometry.dispose();
    grup.geometry=g;
    onceki=adet;
    P=N=C=K=null;
  }
  return {grup,menzil,kesit,kabarti,serp,bas,bitir};
}
