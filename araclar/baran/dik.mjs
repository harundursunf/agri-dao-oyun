import {v,PI,TAU,sin,cos,s,g,lerp,egri,mul,karisim,kemik,ag,boru,yol} from './atolye.mjs';

const ten=[205,127,90],deri=[44,42,46],fitil=[26,24,27];
export function kolKur(r,m,el){
  const yan=r>0?'l':'r',kopru='clavicle_'+yan,ust='upperarm_'+yan,alt='lowerarm_'+yan,bilek='hand_'+yan;
  const om=v(187.5*r,1383,0),dir=v(371*r,1171,0),p=v(540*r,976,27);
  kemik(kopru,'spine_03',[r*43,1423,-4]);
  kemik(ust,kopru,om.toArray());kemik(alt,ust,dir.toArray());kemik(bilek,alt,p.toArray());
  const eksen=v(.655*r,-.756,0).normalize(),ic=v(-.756*r,-.655,0).normalize(),on=v(0,0,1);
  const olcu=[[-60,6],[-43,43],[-16,62],[26,69],[105,67],[172,61],[244,54],[283,53],[334,57],[405,51],[488,41],[494,43],[530,41]];
  const pay=h=>{
    if(h<140){
      const a=s((h+54)/175),b=.56*(1-a);
      return {spine_03:1-a-b,[kopru]:b,[ust]:a};
    }
    if(h<415)return karisim(ust,alt,s((h-208)/145));
    return karisim(alt,bilek,.28*s((h-475)/75));
  };
  function nok(h,a,ek=0){
    const d=egri(olcu,h)[0]+ek+s(h/75)*s((491-h)/28)*
      (1.4*cos(4*a+h*.014)+1.9*sin(.066*h+2*sin(3*a))+g((h-277)/72)*3*sin(.143*h+3*cos(a)));
    return om.clone().addScaledVector(eksen,h).addScaledVector(on,27*Math.max(0,(h-280)/250)+d*cos(a))
      .addScaledVector(ic,d*sin(a));
  }
  ag(m,48,127,(u,t)=>{
    const h=-60+590*t,a=u*TAU;
    return [nok(h,a),mul(h>490?fitil:deri,.97+.08*cos(4*a)+.04*sin(.061*h)),pay(h)];
  },true,r<0);
  for(const h of [489,495,528])boru(m,t=>nok(h,t*TAU,1),h===495?.92:1.85,fitil,pay(h),54,8);
  for(const a of [-1.5,1.5])boru(m,t=>nok(t*478+11,a,.6),1.3,fitil,t=>pay(t*478+11),79,7);
  ag(m,48,3,(u,t)=>[nok(530,u*TAU,-22*t),fitil,pay(530)],true);
  const q=(h,z,y=0)=>p.clone().addScaledVector(eksen,h).addScaledVector(on,z).addScaledVector(ic,y);
  ag(el,40,24,(u,t)=>{
    const h=-19+119*t,a=u*TAU;
    const [w,d]=egri([[-19,31,26],[12,30,20],[48,42,19],[74,41,14],[84,36,10],[95,8,2]],h);
    return [q(h,w*cos(a),d*sin(a)),mul(ten,.96+.045*cos(2*a)),bilek];
  },true,r<0);
  for(let i=0;i<5;i++){
    const bas=i===4,ad=['index','middle','ring','pinky','thumb'][i];
    const h=[84,89,86,78,28][i],z=[29,10,-10,-29,23][i],l=[75,81,76,61,65][i];
    const a=[13,4,-5,-14,65][i]*PI/180;
    const f=yol([0,.4,.73,1].map(t=>q(h+l*t*cos(a),z+l*t*sin(a)*(bas?.766:1),bas?4+l*t*sin(a)*.643:4*t*t)));
    const b=[1,2,3].map(j=>ad+'_0'+j+'_'+yan);
    b.forEach((k,j)=>kemik(k,b[j-1]||bilek,f([0,.333,.667][j]).toArray()));
    const w=t=>t<.5?karisim(b[0],b[1],s((t-.22)/.22)):karisim(b[1],b[2],s((t-.55)/.23));
    const rad=t=>(bas?16-7*t:10.6-.58*i-2.5*t)+.72*cos(t*6*PI);
    boru(el,f,t=>rad(t)*Math.sqrt(1-Math.min(1,Math.max(0,(t-.87)/.131))**2),
      t=>mul(ten,.98+.026*cos(6*PI*t)),w,32,16);
    ag(el,20,7,(u,t)=>{
      const k=.826+.083*t*cos(TAU*u),a=.53*t*sin(TAU*u);
      const n=rad(k)+.42-.55*t*t;
      return [f(k).addScaledVector(ic,-n*cos(a)).addScaledVector(on,n*sin(a)),[218,145,113],b[2]];
    },true);
  }
}
