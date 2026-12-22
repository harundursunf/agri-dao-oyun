import {v,TAU,PI,sin,cos,abs,max,min,s,g,sat,lerp,rnd,mul,malzeme,doku,ag,boru,yol} from './atolye.mjs';

// Ense ve şakaklar kafatasını takip eder, üst kat geriye ve sağa taranır.
export async function kisaSac(dik=false){
  const sac=malzeme(dik?'Kestane saç':'Kestane',.6),bas='head';
  const lif=Array.from({length:192},rnd);
  await doku(sac,512,192,(u,t)=>{
    const a=TAU*u+.085*sin(5*t+u*5)+.09*t;
    const k=192*(2+a/TAU),i=Math.floor(k),p=lerp(lif[i%192],lif[(i+1)%192],k-i);
    const y=157+63*p+21*sin(a*17)+17*cos(a*38)+10*sin(a*61+5*t);
    return [y,y*.985,y*.98];
  });
  function dip(a,t,h=0){
    const arka=(1-cos(a))*.5;
    const alt=207-126*s((arka-.075)/.81)-24*g((arka-.36)/.072)+3.5*sin(a*5);
    const f=lerp(Math.asin((alt-166)/107),1.57,t);
    return v((88+5*s(sin(f)*2)+h)*sin(a)*cos(f),1666+109*sin(f),46+(116+h)*cos(a)*cos(f));
  }
  ag(sac,112,44,(u,t)=>[dip(TAU*u,t),[51,29,23],bas,[u*3,t]]);
  for(let i=0;i<130;i++){
    const a=.78+4.73*i/130,dir=a<PI?1:-1;
    const e=.41+.3*rnd(),u=.13+.17*rnd(),h=rnd()*3;
    boru(sac,t=>dip(a+dir*u*(1-t),e*t,rnd()*.12+(3+h)*sin(t*PI)),t=>.05+(3+h)*sin(t*PI)**.66,
      mul([54,33,26],.8+.33*rnd()),bas,12,7,{uv:(t,b)=>[b/TAU,t]});
  }
  function lokma(p,rad,ton){
    const f=yol(p),faz=TAU*rnd(),renk=mul([55,35,29],ton);
    const hacim=t=>rad*(.014+sin(t*PI)**.66*(1.21-.49*t));
    boru(sac,f,(t,a)=>{
      const k=hacim(t)*(1+.084*sin(a*7+faz+1.8*t));
      return [k,k*.79];
    },(t,a)=>mul(renk,.87+.13*sin(PI*t)+.09*cos(7*a+faz)),bas,25,20,{uv:(t,a)=>[a/TAU,t]});
    for(let i=0;i<6;i++){
      const a=TAU*i/6;
      boru(sac,t=>f(t).add(v(.16*sin(a),cos(a+.3*t),sin(a+.3*t)).multiplyScalar(hacim(t)*.91)),
        t=>.04+(i%3===0?.62:1.48)*sin(t*PI)**.77,mul(renk,.94+.26*rnd()),bas,21,5);
    }
  }
  // İri tepeler ve aralarında incelen katmanlar
  for(let j=0;j<10;j++){
    const z=111-j*13,y=-.66*j*j;
    lokma([[66,1699+y,z-30],[50,1742+y,z],[10,1764+y,z+7],[-34,1756+y,z+3],[-72,1746+y,z+8],[-91,1752+y+9*rnd(),z+10]],
      19+rnd()*5,.87+.15*rnd());
  }
  const teller=[
    [[51,1693,118],[45,1722,141],[11,1755,138],[-36,1769,134],[-65,1786,119]],
    [[64,1698,108],[57,1730,116],[24,1768,123],[-4,1779,118],[-28,1793,105]],
    [[39,1698,128],[11,1729,150],[-33,1749,144],[-68,1750,138],[-96,1766,114]],
    [[26,1704,121],[-14,1718,153],[-45,1734,148],[-74,1736,126],[-98,1748,107]],
    [[5,1700,141],[-33,1717,147],[-64,1710,134],[-91,1720,92],[-99,1734,83]],
    [[-39,1697,141],[-57,1706,132],[-77,1694,108],[-83,1669,83]],
    [[56,1702,111],[66,1724,91],[85,1714,62],[94,1691,49]],
    [[66,1682,110],[77,1699,94],[87,1686,73],[88,1667,42]],
    [[62,1685,106],[72,1728,80],[68,1743,60],[61,1759,58]]
  ];
  teller.forEach((p,i)=>lokma(p,[18,13,17,14,12,6,12,9,7][i],1.04+.15*rnd()));
  for(let j=0;j<16;j++){
    const a=1.31+.247*j,f=t=>dip(a+.42*t,.27+.72*t,2+1.1*sin(PI*t));
    boru(sac,f,(t,k)=>.03+(7+3*sin(a*7)+.8*cos(k*5))*sin(PI*t)**.75,mul([53,32,26],.86+.27*rnd()),bas,28,13,{uv:(t,b)=>[b/TAU,t]});
  }
  for(let j=0;j<11;j++){
    const z=104+3.5*j;
    lokma([[52,1714,z-22],[33,1751,z-14],[4,1767,z],[-34,1766-j*1.5,z],[-62,1782-j*2,z-4]],
      1.3+3*rnd(),1.15);
  }
}
