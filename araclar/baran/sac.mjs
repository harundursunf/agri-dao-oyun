import {v,PI,TAU,sin,cos,abs,max,min,sat,s,g,lerp,rnd,boru,malzeme,mul,ag,yol,doku} from './atolye.mjs';
const bas='head';
export async function sacKur(){
  const sac=malzeme('Dalgalı saç',.535);
  const dalga=Array.from({length:256},()=>rnd());
  await doku(sac,512,256,(u,t)=>{
    const a=TAU*u+.19*sin(t*5)+.052*sin(t*8+u*TAU*4);
    const x=(a/TAU+3)*256, i=Math.floor(x);
    const c=lerp(dalga[i%256],dalga[(i+1)%256],x-i);
    const f=149+70*c+20*cos(a*12)+15*cos(a*23)+17*sin(a*75)+7*sin(t*18+a*3);
    return [f,f,f];
  });
  const tac=(a,t)=>{
    const arka=(1-cos(a))/2;
    const alt=209-136*arka-12*s((abs(sin(a))-.61)/.22);
    const f=lerp(Math.asin(max(-.95,(alt-171)/112)),1.566,t);
    return v(86*sin(a)*cos(f),1500+171+107*sin(f),43+111*cos(a)*cos(f));
  };
  ag(sac,76,24,(u,t)=>[tac(u*TAU,t),[25,15,17],bas],true);
  function tutam(p,r,n,renk=1,ana=false){
    const f=yol(p),faz=rnd()*6,kalin=rnd()*.2+.91;
    const renk0=mul([49,30,30],renk*(.88+.25*rnd()));
    const genis=t=>r*kalin*(.21*(1-t)*s(t*10)+.9*sin(PI*t)**.54+.009);
    boru(sac,f,(t,a)=>{
      const z=genis(t)*(.96+.12*cos(5*a+faz+t*2)+.058*cos(8*a-3*t));
      return [z,z*.83];
    },(t,a)=>{
      const parlak=.84+.18*sin(PI*t)+.17*cos(6*a+faz+t*2)+.075*sin(9*a-t);
      return mul(renk0,parlak);
    },bas,n,ana?26:14,{uv:(t,a)=>[a/TAU,t]});
    if(ana){
      // Ana dalgadan ayrılan ince kıvrımlar
      for(let j=0;j<8;j++){
        const angle=j*TAU/8;
        boru(sac,t=>f(t).add(v(.49*cos(4*t+angle),cos(angle+t),sin(angle+t)).multiplyScalar(genis(t)*(.895+.19*sin(6*t+faz+j)))),
          t=>(j%3===1?.45:1.25)*sin(PI*t)**.7+.014,mul(renk0,j%2?1.23:1.04),bas,n,5);
      }
    }
  }
  // Ense ve şakaklarda kısa bukleler; katlar tepeye doğru uzar.
  for(let kat=0;kat<4;kat++){
    const say=kat===0?29:24;
    for(let i=0;i<say;i++){
      const a=.91+(TAU-1.82)*(i+.46*(kat%2)+.45*rnd())/say;
      const b=(a<PI?1:-1)*(rnd()<.31?-1:1), t=kat*.212-.025+.121*rnd();
      const point=(u,h,f)=>{
        const q=tac(a+b*u,t+h);
        return q.add(v(sin(a),.27+kat*.15,cos(a)).multiplyScalar(f));
      };
      const d=.065+rnd()*.23;
      tutam([point(-.18,.32,-9),point(-.03,.24,2),point(d,.154,5+rnd()*6),
        point(d+.09,.077,4),point(.045,-.012,-6)],9+kat*1.7+rnd()*3,16,.8+.08*kat);
    }
  }
  // Enseye doğru kısalan alt katman, kulak arkasındaki saç çizgisini örter.
  ag(sac,80,26,(u,t)=>{
    const a=1.41+(TAU-2.82)*u;
    const k=abs(sin(a)),y=82+34*k**3+74*t;
    const x=lerp(59,82,s((y-69)/84))+2*sin(a*24+t*3);
    const d=lerp(81,110,s((y-65)/79));
    return [v(x*sin(a),1500+y+3*sin(11*a),42+d*cos(a)),[37,21,20],bas];
  });
  for(let i=0;i<32;i++){
    const a=1.5+i*(TAU-3)/31, r=a<PI?1:-1;
    const q=(o,y,w)=>v(sin(a+o*r)*(70+w),1500+y,42+cos(a+o*r)*(96+w));
    const son=86+28*abs(sin(a))**3+5*rnd();
    tutam([q(-.05,son+80,5),q(-.035,son+49,12),q(.095,son+31,12),q(.11,son+14,6),q(.18,son,-4)],6+2*rnd(),12,.76);
  }
  // Kenardan tepeye doğru katlanmış iri kıvrımlar
  for(let j=0;j<8;j++){
    const z=102-j*17,h=-.43*j*j+rnd()*10;
    tutam([[-70,1682,z],[-87,1717+h,z-13],[-63,1756+h,z],[-27,1774+h,z+6],[7,1763+h,z],[42,1772+h,z-14],[79,1733+h,z-27]],
      18+rnd()*6,30,.97,true);
  }
  const bukleler=[
    [[-72,1683,106],[-94,1707,116],[-89,1728,112],[-74,1733,126],[-65,1722,137],[-74,1704,139],[-83,1700,130]],
    [[-49,1696,137],[-80,1714,135],[-70,1736,139],[-39,1752,144],[-6,1740,149],[12,1710,140]],
    [[-53,1707,119],[-43,1753,104],[-21,1777,111],[9,1774,117],[32,1758,133],[36,1726,142],[18,1703,143]],
    [[-10,1705,146],[-7,1735,155],[30,1766,133],[59,1769,118],[82,1753,113],[83,1730,93],[69,1715,80]],
    [[27,1699,141],[57,1733,143],[84,1731,131],[95,1711,118],[82,1696,117],[75,1689,111]],
    [[5,1699,139],[3,1723,158],[-20,1735,160],[-43,1727,162],[-63,1703,156],[-74,1696,148],[-78,1706,142]],
    [[17,1698,144],[15,1731,163],[-7,1752,158],[-37,1759,151],[-55,1747,149],[-68,1732,156]],
    [[34,1702,130],[55,1722,145],[74,1714,138],[79,1683,126],[71,1668,110]],
    [[-48,1706,132],[-66,1724,132],[-87,1715,115],[-85,1696,96],[-80,1674,79]],
    [[-44,1713,145],[-57,1714,158],[-68,1693,162],[-57,1683,154],[-49,1688,152]],
    [[-44,1743,113],[-21,1764,126],[14,1788,110],[38,1786,105],[41,1775,100],[27,1762,95]],
    [[36,1723,110],[71,1750,111],[95,1744,90],[89,1725,76],[75,1720,68]]
  ];
  bukleler.forEach((p,i)=>tutam(p,[11,16,19,17,12,11,9,9,10,5,5,6][i],32,1.05,true));
  for(let i=0;i<12;i++){
    const x=i*5-23;
    tutam([[x+8,1691,132],[x+19,1712,145],[x+14,1739,148],[x-9,1755,142],[x-26,1754,136],[x-54,1722,123]],4+5*rnd(),24,1.1);
  }
  // Ufak ters dalgalar dış çizgiyi kırar.
  for(let i=0;i<13;i++){
    const x=-60+10*i, y=1772-abs(x)*.51;
    const k=cos(i*7);
    tutam([[x-13,y-15,87],[x-24,y+5,72],[x-11,y+19+k*6,81],[x+8,y+19,86],
      [x+14,y+5,110],[x+4,y+1,122]],2+rnd()*3.2,20,.97);
  }
  for(const r of [-1,1]){
    for(let i=0;i<7;i++){
      const a=i*4;
      tutam([[r*70,1704+a,95],[r*89,1686+a,82],[r*88,1675+a,51],
        [r*82,1662+a,34],[r*80,1657+a,5],[r*71,1640+a,-22]],4.6+rnd()*2.8,20,.89);
    }
    for(let i=0;i<4;i++){
      const a=.95+i*.14;
      tutam([tac(r*a,.52),v(90*r,1719,106-i*12),v(85*r,1692,102-i*9),v(78*r,1671-i*4,85-i*6),v(76*r,1644,76)],9,15,.79);
    }
  }
}
