// Durduğu pozdaki modelin çevreden aldığı ışığı örnekle. Yumuşak temas
// gölgeleri doğrudan köşe rengine işlenir, tarayıcıda ek işlem gerekmez.
import * as T from '../../ornek/lib/three.module.js';

const boy=896, oran=boy/2.22, adim=24;

function ciz(d,ind,x,y,z){
  for(let j=0;j<ind.length;j+=3){
    const a=ind[j],b=ind[j+1],c=ind[j+2],ax=x[a],ay=y[a];
    const bx=x[b]-ax,by=y[b]-ay,cx=x[c]-ax,cy=y[c]-ay,det=bx*cy-by*cx;
    if(Math.abs(det)<.0001)continue;
    const l=Math.ceil(Math.min(ax,x[b],x[c])),r=Math.floor(Math.max(ax,x[b],x[c]));
    const lo=Math.ceil(Math.min(ay,y[b],y[c])),hi=Math.floor(Math.max(ay,y[b],y[c]));
    for(let v=lo;v<=hi;v++)for(let u=l;u<=r;u++){
      const p=((u-ax)*cy-(v-ay)*cx)/det;
      if(p<0||p>1)continue;
      const q=((v-ay)*bx-(u-ax)*by)/det;
      if(q<0||q+p>1)continue;
      const k=v*boy+u,h=z[a]*(1-p-q)+z[b]*p+z[c]*q;
      if(h>d[k])d[k]=h;
    }
  }
}

function hazirla({m,nor,renk},donus){
  const n=nor.count,P=new Float32Array(3*n),N=new Float32Array(3*n);
  const mat=new T.Matrix4(),p=new T.Vector3();
  for(let i=0;i<n;i++){
    mat.elements.fill(0);
    for(let j=i*4;j<i*4+4;j++){
      if(!m.w[j])continue;
      const katsayi=donus[m.j[j]].elements;
      for(let k=0;k<16;k++)mat.elements[k]+=katsayi[k]*m.w[j];
    }
    p.fromArray(m.p,3*i).applyMatrix4(mat);
    p.y-=.9;p.z-=.12;p.toArray(P,3*i);
    p.fromBufferAttribute(nor,i).transformDirection(mat).toArray(N,3*i);
  }
  const alan=()=>new Float32Array(n);
  return {m,n,renk,P,N,x:alan(),y:alan(),z:alan(),pay:alan(),isik:alan()};
}

function boya({m,n,renk,pay,isik}){
  if(m.kip)return;
  const k=m.ad==='Ten'?.63:m.ad==='Yüz ayrıntıları'?.51:.86;
  const c=new Float32Array(n),agirlik=new Float32Array(n);
  for(let i=0;i<n;i++)isik[i]/=Math.max(.01,pay[i]);
  // Komşu üçgenler boyunca süzerek örnek yönlerinin izini gider.
  for(let tur=0;tur<4;tur++){
    c.fill(0);agirlik.fill(0);
    for(let j=0;j<m.i.length;j+=3){
      const a=m.i[j],b=m.i[j+1],d=m.i[j+2],h=(isik[a]+isik[b]+isik[d])/3;
      c[a]+=h;c[b]+=h;c[d]+=h;
      agirlik[a]++;agirlik[b]++;agirlik[d]++;
    }
    for(let i=0;i<n;i++)isik[i]=c[i]/Math.max(1,agirlik[i]);
  }
  for(let i=0;i<n;i++){
    const f=1-k*isik[i];
    for(let j=0;j<3;j++)renk[i*3+j]*=f;
  }
}

export function golgele(gruplar,joints,ib){
  const donus=joints.map((k,i)=>new T.Matrix4().fromArray(k.getWorldMatrix()).multiply(new T.Matrix4().fromArray(ib,i*16)));
  const parcalar=gruplar.map(p=>hazirla(p,donus)),d=new Float32Array(boy*boy);
  for(let j=0;j<adim;j++){
    const t=(j+.5)*2/adim-1,a=j*2.39996323,r=Math.sqrt(1-t*t);
    const w=new T.Vector3(Math.sin(a)*r,t,Math.cos(a)*r);
    const u=new T.Vector3(w.z,0,-w.x).normalize(),v=new T.Vector3().crossVectors(w,u);
    d.fill(-10);
    for(const {m,n,P,x,y,z} of parcalar){
      for(let i=0;i<n;i++){
        const A=P[i*3],B=P[i*3+1],C=P[i*3+2];
        x[i]=boy/2+oran*(A*u.x+C*u.z);
        y[i]=boy/2+oran*(A*v.x+B*v.y+C*v.z);
        z[i]=A*w.x+B*w.y+C*w.z;
      }
      ciz(d,m.i,x,y,z);
    }
    for(const {n,N,x,y,z,pay,isik} of parcalar)for(let i=0;i<n;i++){
      const h=N[3*i]*w.x+N[3*i+1]*w.y+N[3*i+2]*w.z;
      if(h<.075)continue;
      const fark=d[Math.round(y[i])*boy+Math.round(x[i])]-z[i];
      pay[i]+=h;
      if(fark>.0018+.0018/h)isik[i]+=h;
    }
  }
  parcalar.forEach(boya);
}
