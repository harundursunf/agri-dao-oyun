import * as T from './lib/three.module.js';

// Yalnız Esnemez merkezinde, kenarda yumuşak geçiş.
export const esnemezPay = (x,z) => 1 - T.MathUtils.smoothstep(Math.hypot(x+19215,z-6160), 415, 510);
const kesit = [-1,-.83,-.62,-.45,-.29,-.16,0,.16,.29,.45,.62,.83,1];
function kabarti(x,z,o) {
  const d = Math.abs(o);
  return .026*Math.sin(x*1.58+z*.93)*Math.cos(z*2.1-x*.43)
    + .038*Math.exp(-d*d*5) - .024*Math.exp(-22*(d-.84)**2);
}

export function esnemezYolu(mesh,mobil,kar) {
  const m = mesh.material, derle = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s,r) => {
    derle.call(m,s,r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float esPay; varying float vEs;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEs = esPay;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEs;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      if (vEs > 0.0 && uHavaKar < 0.1) {
        vec2 p = vDk.xz;
        float f = dkN(p*.55)-.5, n = dkN(p*3.7)-.5;
        float d = abs(vKis.x + f*.19 + n*.075);
        float iz = 1.-smoothstep(.09,.42,abs(d-.84)+n*.12);
        float kenar = smoothstep(1.38,2.36,d+f*.65+n*.3);
        vec3 toprak = texture2D(tKisCamur,p*.26).rgb;
        vec3 tas = diffuseColor.rgb;
        vec3 yol = mix(tas*vec3(.83,.78,.72),toprak*vec3(1.35,1.16,.98),clamp(.32+.54*iz+f*.52+n*.26,.05,.96));
        yol *= (1.+f*.36+n*.21)*(1.-iz*(.27+.18*sin(vKis.z*.83)));
        yol = mix(yol,tas*vec3(.63,.64,.36),kenar*.72);
        diffuseColor.rgb = mix(tas,yol,vEs*(1.-smoothstep(0.,.1,uHavaKar)));
      }`);
  };
  m.customProgramCacheKey = () => anahtar()+'|es-yol-1';
  const grup = new T.Mesh(new T.BufferGeometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  grup.name = 'esnemez_cakil_ot';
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
  mesh.add(grup);
  let P,C,K,kok;
  const renk = new T.Color();
  function uc(a,b,c,k) {
    P.push(...a,...b,...c);
    K.push(...kok,...kok,...kok);
    for(let i=0;i<3;i++) C.push(renk.r*k,renk.g*k,renk.b*k);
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
  function bitir() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));
    g.setAttribute('kok',new T.Float32BufferAttribute(K,4));
    g.computeVertexNormals();
    grup.geometry.dispose();
    grup.geometry=g;
    P=C=K=null;
  }
  return {grup,menzil,kesit,kabarti,serp,bas(){P=[];C=[];K=[];},bitir};
}
