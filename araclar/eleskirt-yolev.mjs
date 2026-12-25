// Eleşkirt köylerinde yolun evin içinden geçtiği yerler (ilce-koy-el denetimi bunu yakalamaz): yol orta çizgisi yapının içinde en az 1 m. Değiştirmez, yalnız yazar.
//   node araclar/eleskirt-yolev.mjs [köy id …]   (id verilmezse bütün köyler)
import fs from 'node:fs'; import path from 'node:path'; import { uygula } from './ilce-koy-el.mjs';
const D=path.join(import.meta.dirname,'../ciktilar/ilce-koy/eleskirt/'), S=JSON.parse(fs.readFileSync(D+'sayfa.json'));
const H=JSON.parse(fs.readFileSync(D+'ham.json')); H.koyler.forEach(k=>k.binalar.forEach((b,i)=>b.no=i)); H.yollar.forEach((y,i)=>y.no=i); const ids=process.argv[2]?process.argv.slice(2):H.koyler.map(k=>k.id);
const eski=new Map(H.yollar.map(y=>[y.no,JSON.stringify(y.n)]));
const {hata}=uygula('eleskirt',H.koyler,H.yollar,{}); console.log('hata',hata.length);
const ic=(x,z,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[e,f]=P[j];if(b>z!==f>z&&x<(e-a)*(z-b)/(f-b)+a)c=!c;}return c;};
let n0=0; for(const id of ids){const k=H.koyler.find(q=>q.id===id);if(!k?.binalar?.length||!S[id])continue;const yer=(x,z)=>{const i=S[id].findIndex(q=>x>=q.x&&x<q.x+200&&z>=q.z&&z<q.z+200);return i<0?`(${x|0},${z|0})`:`s${i}:${((x-S[id][i].x)*5)|0},${((z-S[id][i].z)*5)|0}`};
 let xs=k.binalar.flatMap(b=>b.p.map(q=>q[0])),zs=k.binalar.flatMap(b=>b.p.map(q=>q[1]));const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
 for(const y of H.yollar){const say=new Map();for(let i=1;i<y.n.length;i++){const [a,b]=y.n[i-1],[c,d]=y.n[i];if(Math.max(a,c)<x0||Math.min(a,c)>x1||Math.max(b,d)<z0||Math.min(b,d)>z1)continue;const L=Math.hypot(c-a,d-b),n=Math.ceil(L/0.5);for(let t=0;t<n;t++){const x=a+(c-a)*t/n,z=b+(d-b)*t/n;for(const e of k.binalar){if(Math.abs(e.p[0][0]-x)>60||Math.abs(e.p[0][1]-z)>60)continue;if(ic(x,z,e.p)){const s=say.get(e)??[0,x,z];s[0]+=0.5;say.set(e,s);}}}}
  for(const [e,s] of say)if(s[0]>=1)n0++,console.log(k.ad??'adsız',id,'yol',y.no??'yeni',y.tur??'',y.no!=null&&eski.get(y.no)===JSON.stringify(y.n)?'(eski)':'(benim)','ev',e.no??'yeni',e.tur,s[0]+' m',yer(s[1],s[2]));}}
console.log('toplam',n0);
