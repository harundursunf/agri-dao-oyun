// Mahallenin sokakları açık mı: kaplamaya giren bahçe duvarı ve ağaç (saniyeler, tarayıcısız). node araclar/mahalle-yol-acik.mjs <ad>
import fs from 'node:fs'; import { yollariDuzelt, MAHALLELER } from '../ornek/mahalle.js';
const o=f=>JSON.parse(fs.readFileSync(new URL('../ornek/veri/'+f,import.meta.url))),s=o('sehir.json');yollariDuzelt(s,MAHALLELER.map(a=>o(`mahalle/${a}.json`)));s.yollar=s.yollar.filter(y=>!y.kaldir);const P=o(`mahalle/${process.argv[2]}.json`).parcalar[0];
const S=[];for(const y of s.yollar)if(!y.k)for(let i=2;i<y.p.length;i+=2)S.push([y.p[i-2],y.p[i-1],y.p[i],y.p[i+1],y.g/2,y.s]);
const pay=(x,z)=>{let en=-9,t='';for(const[a,b,c,d,g,tr]of S){if(Math.max(a,c)<x-12||Math.min(a,c)>x+12||Math.max(b,d)<z-12||Math.min(b,d)>z+12)continue;const ex=c-a,ez=d-b,L=ex*ex+ez*ez||1,q=Math.max(0,Math.min(1,((x-a)*ex+(z-b)*ez)/L)),m=g-Math.hypot(a+ex*q-x,b+ez*q-z);if(m>en){en=m;t=tr}}return[en,t]};
let D=0,A=0,B=0;const yer=[];for(const p of P.duvarlar)for(let i=2;i<p.length;i+=2){const L=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);for(let u=0;u<=L;u+=0.5){const x=p[i-2]+(p[i]-p[i-2])*u/L,z=p[i-1]+(p[i+1]-p[i-1])*u/L,[m,t]=pay(x,z);if(m>0.1){D++;if(m>0.3)yer.push(`${x.toFixed(0)},${z.toFixed(0)} ${t} ${m.toFixed(1)}`)}}}
for(const a of P.agaclar){const[m,t]=pay(a[0],a[1]);if(m>-0.2)A++;}
console.log('kaplamaya giren duvar noktası',D,'(0,3 m üstü',yer.length+')',[...new Set(yer)].slice(0,12).join(' | '));console.log('kaplamadaki ağaç',A);
process.exit(D||A?1:0);
