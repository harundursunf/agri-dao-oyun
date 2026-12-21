// Köy kayıtlarını ve haritadan gelen duvarları çizim yapmadan denetler.
import fs from 'node:fs';
import { duvariBol } from '../ornek/koy-duvar-yol.js';
import assert from 'node:assert/strict';
const oku = ad => JSON.parse(fs.readFileSync(new URL('../ornek/veri/' + ad + '.json', import.meta.url)));
const veri = oku('koyler'), koyler = veri.koyler.filter(k => k.tur === 'village');
const ekKenarlar = [];
for (const ad of oku('koy/dizin')) {
  const a = oku('koy/' + ad), k = koyler.find(k => k.id === a.id);
  if (a.ekBinalar) {
    for (const b of a.ekBinalar) for (let i=0; i<b.p.length; i++) ekKenarlar.push([...b.p[i], ...b.p[(i+1)%b.p.length]]);
    k.binalar.push(...a.ekBinalar);
    continue;
  }
  k.binalar = a.binalar;
  k.duvar = [...(k.duvar ?? []), ...(a.duvarlar ?? [])];
  if (a.osmYolSil) veri.yollar = veri.yollar.filter(y => !a.osmYolSil.some(([x,z]) => Math.abs(y.n[0][0]-x)<.05 && Math.abs(y.n[0][1]-z)<.05));
  veri.yollar.push(...(a.yollar ?? []));
}
const yolKova = new Map(), hucre = x => Math.floor(x/40);
for (const y of veri.yollar) {
  const r = (y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : y.tur === 'sokak' ? 5 : y.yuzey === 'stabilize' ? 4.6 : 3.6))/2;
  for (let i=1; i<y.n.length; i++) {
    const [x,z] = y.n[i-1], [u,v] = y.n[i], dx=u-x, dz=v-z;
    const parca = {x,z,dx,dz,r,l:dx*dx+dz*dz || 1};
    for(let a=hucre(Math.min(x,u)-r-1); a<=hucre(Math.max(x,u)+r+1); a++)
      for(let b=hucre(Math.min(z,v)-r-1); b<=hucre(Math.max(z,v)+r+1); b++) {
        const id=a+4096*b;
        if(!yolKova.has(id)) yolKova.set(id,[]);
        yolKova.get(id).push(parca);
      }
  }
}
function yolda(x,z,pay=.8) {
  return yolKova.get(hucre(x)+4096*hucre(z))?.some(s=>{
    const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.l));
    return Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)<s.r+pay;
  }) ?? false;
}
function tasiyor(x,z,u,v) {
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.1));
  for(let i=0;i<=n;i++) if(yolda(x+(u-x)*i/n,z+(v-z)*i/n,.4)) return true;
  return false;
}
for (const kenar of ekKenarlar) assert.ok(!tasiyor(...kenar), 'Ek yapı yola taşıyor');
const rapor = koyler.map(k=>{
  let bozuk=0, tekrar=0, duvar=0, once=0, sonra=0;
  const gorulen=new Set();
  for(const {p} of k.binalar) {
    const id=p.map(v=>v.join(',')).sort().join('|');
    if(gorulen.has(id)) tekrar++;
    gorulen.add(id);
    const alan=p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-z*u;},0);
    if(p.length<3 || !Number.isFinite(alan) || Math.abs(alan)<.01) bozuk++;
  }
  for(const d of k.duvar ?? []) for(let i=1;i<d.length;i++){
    const p=[...d[i-1],...d[i]];
    duvar++;
    if(tasiyor(...p)) once++;
    duvariBol(...p,yolda,(...q)=>{if(tasiyor(...q)) sonra++;});
  }
  return {ad:k.ad,bina:k.binalar.length,bozuk,tekrar,duvar,once,sonra};
});
const toplam=Object.fromEntries(Object.keys(rapor[0]).slice(1).map(k=>[k,rapor.reduce((s,r)=>s+r[k],0)]));
console.log(koyler.length,toplam);
if(process.argv.includes('--liste')) console.table(rapor);
else console.log(rapor.filter(r=>!r.bina||r.bozuk||r.tekrar||r.sonra));
assert.equal(toplam.sonra,0);
assert.equal(toplam.bozuk,0);
const iki=[];
duvariBol(-10,0,10,0,x=>Math.abs(x)<3,(...p)=>iki.push(p));
assert.equal(iki.length,2);
assert.ok(iki[0][2]<=-3 && iki[1][0]>=3);
