// Sadece göz çevresindeki uzun kenarları ortadan böl. İki komşu da aynı köşeyi kullanır.
export function siklastir(K,Y,mobil,O,agiz=false){
 const [gx,gy,,derinlik] = O.goz ?? [-9,1597,16,0];
 for(let tur=0;tur<2;tur++){
  const ara=new Map(), eski=Y.splice(0);
  function bol(a,b){
   const A=K[a],B=K[b],p=A.p.clone().lerp(B.p,.5);
   const disarida = agiz
     ? p.z<O.onZ-.005 || Math.abs(p.y-O.y)>.014 || Math.abs(p.x-O.x0)>.034
     : p.z*1000+derinlik<73 || Math.abs(p.y*1000-gy-5)>24 || Math.abs(Math.abs(p.x*1000-gx)-34)>24;
   if(disarida || A.p.distanceTo(B.p)<(mobil ? .004 : .0028))return -1;
   const k=Math.min(a,b)*100000+Math.max(a,b);
   if(!ara.has(k)){
    const g=new Map();
    for(const v of [A,B])for(const [j,w] of v.g)g.set(j,(g.get(j)||0)+w/2);
    ara.set(k,K.length);
    K.push({p,n:A.n.clone().lerp(B.n,.5).normalize(),uv:A.uv.map((x,i)=>(x+B.uv[i])/2),g});
   }
   return ara.get(k);
  }
  for(const u of eski){
   const v=u.map((a,i)=>bol(a,u[(i+1)%3])), say=v.filter(x=>x>=0).length;
   if(!say){Y.push(u);continue}
   if(say===3){for(let i=0;i<3;i++)Y.push([u[i],v[i],v[(i+2)%3]]);Y.push(v);continue}
   const i=v.findIndex(x=>say===1?x>=0:x<0),j=(i+1)%3,k=(i+2)%3;
   if(say===1)Y.push([u[i],v[i],u[k]],[v[i],u[j],u[k]]);
   else Y.push([u[k],v[k],v[j]],[u[i],u[j],v[j]],[u[i],v[j],v[k]]);
  }
 }
}
const sinir=t=>Math.max(0,Math.min(1,t));
function gec(a,b,x){const t=sinir((x-a)/(b-a));return t*t*(3-2*t)}
// Apo'nun gözleri ağız ortasının biraz solunda. Ölçüler dinlenme pozunda, mm.
function fark(p, ad, O) {
  // Göz ortası (x,y), kaş yüksekliği ve yüz derinliği düzeltmesi, mm.
  const [gx,gy,kasY,dz0] = O.goz ?? [-9,1597,16,0];
  const [x,y,z0] = p.map(v => v*1000), z = z0+dz0;
  if (y<O.y*1000-45 || y>gy+43 || z<65 || Math.abs(x)>85) return [0,0,0];
  const s = Math.sign(x-gx), u = Math.abs(x-gx), d = u-(O.aralik ?? 29);
  const h = y-gy-(O.egim ?? -.04)*d-(O.fark ?? 0)*s;
  const goz = gec(21,12,Math.abs(d))*gec(14,6,Math.abs(h));
  const kas = gec(5,18,u)*gec(65,45,u)*gec(kasY>14?15:11,5,Math.abs(y-gy-kasY+(O.biyik ? .007*d*d : -.18*d)));
  const ic = gec(49,14,u), yanak = gec(70,40,u)*gec(14,33,u)*gec(32,9,Math.abs(y-gy+39));
  const a = Math.abs(x-O.x0*1000)*.035/O.yarim, yon = Math.sign(x-O.x0*1000), r = y-O.y*1000+O.sarkma*1000*(a/35)**2;
  const kose = gec(54,33,a)*gec(3,30,a)*gec(28,5,Math.abs(r))*gec(75,100,z);
  // Üst dudağın üstündeki bıyık uçları dudaktan daha az öne gelir.
  const dudak = gec(42,18,a)*gec(r>0?14:21,5,Math.abs(r))*gec(78,109,z);
  let dx=0,dy=0,dz=0;
  switch(ad){
    case 'Kirp': dy=-.97*(h+1.45-.007*d*d)*goz; dz=.8*goz; break;
    case 'Bakis': dx=1.12*gec(14,5,Math.abs(d))*gec(8,3,Math.abs(h)); break;
    case 'Mutlu': dy=((O.biyik?4.6:3.25)+.5*yon)*kose+2.7*yanak+(.9+.3*s)*kas+.7*goz; dx=yon*1.8*kose; dz=yanak; break;
    case 'Uzgun': dy=kas*((6.8-.5*s)*ic-1.6)-3.7*kose; dx=-yon*kose-s*ic*kas; break;
    case 'Sinirli': dy=kas*(1.1-(6.1+.4*s)*ic)-1.7*kose; dx=-s*2*ic*kas; break;
    case 'Saskin': dy=kas*(5.4+.4*s)+goz*.15*h-kose*1.5; dx=-yon*2*kose; break;
    case 'Yuvarla': dx=-yon*(O.biyik?3.7:6.1)*gec(0,24,a)*dudak; dy=-.09*r*dudak; dz=(O.biyik?3:4.1)*dudak; break;
    case 'Yay': dx=yon*2.4*gec(0,22,a)*dudak; dy=kose*.85; dz=-.4*dudak; break;
  }
  const w=gec(65,85,z)/1000;
  return [dx*w,dy*w,dz*w];
}
export function mimikler(doc,er,mesh,prim,noktalar,O){
 const adlar=['Kirp','Bakis','Mutlu','Uzgun','Sinirli','Saskin','Yuvarla','Yay'];
 mesh.setExtras({...mesh.getExtras(),targetNames:adlar}).setWeights(adlar.map(()=>0));
 for(const ad of adlar){
  const dizi=new Float32Array(noktalar.length*3);
  noktalar.forEach((v,i)=>{
    if (v.sabit) return;
    const delta = fark(Array.isArray(v.p)?v.p:v.p.toArray(),ad,O);
    if (v.goz) {
      const {dx,h,bombe} = v.goz;
      if (ad==='Kirp') {
        delta[1] = (-h-1.45+.007*dx*dx)/1000;
        delta[2] = -(bombe+.92)/1000;
      }
      if (ad==='Bakis') delta[0] = 1.32*gec(O.gozyari ?? 12.65,6,Math.abs(dx))/1000;
    }
    dizi.set(delta,3*i);
  });
  prim.addTarget(doc.createPrimitiveTarget().setName(ad).setAttribute('POSITION',er('VEC3',dizi)));
 }
}
