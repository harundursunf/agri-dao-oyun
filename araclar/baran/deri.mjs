// Baran'ın ikinci pozu. Giysi kesitleri, kollar ve parmaklar bu pozda bağlanır.
import {v,PI,TAU,sin,cos,abs,s,sat,lerp,sp,max,min,sqrt,g,rnd,mix,mul,egri,karisim,yol,ag,boru,top,kemik,malzeme,doku} from './atolye.mjs';
import {ayakkabi} from './giysi.mjs';
const sirt='spine_03',ten=[203,126,86],antrasit=[46,43,44],gri=[68,64,62],siyah=[24,22,24],ip=[126,91,60],metal=[163,152,135];
function bel(y){
  if(y<1080)return karisim('pelvis','spine_01',s((y-965)/110));
  return y<1170?karisim('spine_01','spine_02',s((y-1080)/90)):karisim('spine_02',sirt,s((y-1170)/85));
}
const beden=[
  [901,176,134,5],[950,166,125,3],[1000,166,126,0],[1080,150,112,1],[1185,155,117,0],
  [1280,173,123,-2],[1350,191,123,0],[1389,194,110,-2],[1420,181,91,1],[1445,137,79,9],[1459,74,66,14]
];
function gogus(a,y,pay=0){
  const [x,z,c]=egri(beden,y);
  const belK=s((y-951)/29)*s((1330-y)/165);
  const b=y+22*cos(3*a+y*.021)+12*sin(4*a+.51);
  const kat=(4.3*sin(.053*b+a)+2.5*cos(6*a-.033*y)+2.5*sin(9*a+y*.018)-4*g((b-991)/10))*belK;
  const w=pay+kat+3.8*g((y-973)/13)+2*sin(9*a+.015*y)*s((y-947)/30);
  return v(sp(sin(a),.94)*(x+w),y+2*sin(2*a),c+sp(cos(a),.91)*(z+w));
}
const aci=y=>.205+.065*s((1028-y)/98)+.135*s((y-1355)/102);
function bedenKur(m,kumas,el,nikel){
  ag(el,46,24,(u,t)=>{
    const a=TAU*u,y=1380+220*t;
    const [w,d,z]=egri([[1380,125,93,0],[1432,78,70,12],[1493,55,57,19],[1557,57,61,29],[1600,56,60,33]],y);
    return [v(w*sin(a),y,z+d*cos(a)),mul(ten,.89-.37*s((y-1440)/92)-.24*max(0,cos(a))*g((y-1503)/47)),y<1490?karisim(sirt,'neck_01',s((y-1442)/48)):karisim('neck_01','head',s((y-1490)/83))];
  },true);
  const yaka=a=>v(84*sin(a),1452-38*max(0,cos(a)),15+80*cos(a));
  ag(kumas,68,65,(u,t)=>{
    const a=u*TAU,h=yaka(a),y=930+t*(h.y-930);
    return [gogus(a,y,-3).lerp(h,s((t-.88)/.12)),mul([64,60,60],.83+.03*cos(y*.1)-.22*g((y-1180)/112)-.14*s((abs(sin(a))-.14)/.14)),bel(y)];
  },true);
  boru(kumas,t=>yaka(t*TAU),4,[47,43,42],sirt,60,9);
  for(const h of [943,949])boru(kumas,t=>gogus(TAU*t,h,-2.2),1.25,h>945?gri:siyah,'pelvis',60,7);
  ag(m,128,106,(u,t)=>{
    const y=913+522*t,k=aci(y),a=k+u*(TAU-2*k);
    const f=.85+.065*cos(a*6)+.045*sin(y*.027+4*a)-.39*g((y-1180)/101)*max(0,cos(a))-.28*g((y-1290)/105,(abs(sin(a))-.89)/.21);
    return [gogus(a,y,14),mul(y<949?siyah:antrasit,f+.14),bel(y)];
  });
  for(const h of [915,948,952,1326,1331]){
    const k=aci(h);
    boru(m,t=>gogus(k+(TAU-2*k)*t,h,14.8),h===948||h===1326?2.5:1.4,h===952||h===1331?gri:siyah,bel(h),108,6);
  }
  for(const r of [-1,1]){
    const fermuar=(t,a=0,h=15)=>{
      const y=917+t*518;
      return gogus(r*(aci(y)+a),y,h);
    };
    const w=t=>bel(917+t*518);
    boru(m,t=>fermuar(t,.009,12),[7.8,5.3],siyah,w,104,12);
    boru(m,t=>fermuar(t,.064),1.03,[80,72,65],w,96,6);
    boru(nikel,t=>fermuar(t,-.009,16),[2.5,2.9],t=>mul(metal,.47+.52*cos(t*TAU*83)**2),w,332,6);
    if(r>0){
      const p=fermuar(.018,-.01,20);
      top(nikel,p,[5,8,3],metal,'pelvis');
      boru(nikel,[[p.x-4,p.y,p.z],[p.x-6,p.y-21,p.z+3],[p.x+4,p.y-21,p.z+3],[p.x+3,p.y,p.z]],1.6,metal,'pelvis',18,7);
    }
    const cep=(t,k)=>gogus(r*(1.06-t*.39+k),991+t*137,16);
    boru(m,t=>cep(t,0),[10,3],siyah,t=>bel(991+t*137),32,8);
    for(const k of [-.06,.06])boru(m,t=>cep(t,k),1.63,gri,t=>bel(991+t*137),36,7);
    // Dik motosiklet yakası
    const kl=(u,t)=>{
      const a=aci(1435)+(PI-aci(1435))*u;
      const p=gogus(a*r,1435,14);
      const q=v(r*94*sin(a),1502-26*cos(a),15+92*cos(a));
      return p.lerp(q,t).add(v(3*r*sin(a),0,3*cos(a)).multiplyScalar(sin(PI*t)));
    };
    ag(m,48,12,(u,t)=>[kl(u,t),mul(antrasit,.77+.23*t),sirt],false,r<0);
    boru(m,t=>kl(t,1),3,siyah,sirt,58,10);
    boru(m,t=>kl(t,.9),.97,gri,sirt,56,6);
    boru(m,t=>kl(0,t),2.3,siyah,sirt,12,6);
    boru(m,t=>kl(t,.17),1.2,siyah,sirt,52,6);
    if(r<0)top(nikel,kl(.051,.58),[5.7,5.7,3.9],[111,97,81],sirt,18,10);
  }
}
function kollar(r,m,deri){
  const sol=r>0,yan=sol?'l':'r',ust='upperarm_'+yan,alt='lowerarm_'+yan,el='hand_'+yan;
  const omuz=v(184*r,1380,0),dirsek=sol?v(197,1132,159):v(-192,1106,146);
  const bilek=sol?v(-79,1231,215):v(88,1187,162);
  kemik('clavicle_'+yan,sirt,[r*43,1423,-4]);kemik(ust,'clavicle_'+yan,omuz.toArray());
  kemik(alt,ust,dirsek.toArray());kemik(el,alt,bilek.toArray());
  const ana=yol([[137*r,1417,-21],[184*r,1372,4],[210*r,1319,49],[215*r,1243,91],dirsek]);
  const kolW=t=>t<.5?karisim(sirt,ust,s((t-.02)/.29)):karisim(ust,alt,.5*s((t-.78)/.22));
  const kr=(t,a)=>{
    const rad=egri([[0,9],[.14,66],[.26,74],[.55,70],[.78,64],[1,57]],t)[0];
    return rad+(1.1*sin(4*a+t*13)+1.5*cos(6*a+5*t)+2*sin(25*t-2*sin(3*a))+3.6*sin(49*t+3*cos(a*2))*s((t-.54)/.4))*s(t*7);
  };
  boru(m,ana,kr,(t,a,q)=>{
    const x=r*q.x;
    const temas=.39*g((q.y-1235)/49,(x-189)/60)*s((q.z-92)/58);
    return mul(antrasit,.92+.08*sin(3*a)+.06*cos(4*a+t*6)-temas-.22*s((168-x)/42));
  },kolW,76,48);
  top(m,dirsek,[61,59,61],antrasit,karisim(ust,alt,.5),40,25);
  // Sağ önkol alttan, sol önkol üstten geçer.
  const yolAlt=sol?yol([dirsek,[153,1146,197],[84,1168,228],[-6,1198,236],bilek]):
    yol([dirsek,[-144,1103,169],[-43,1102,181],[44,1131,179],bilek]);
  const w=t=>karisim(ust,alt,.5+.5*s(t/.23));
  const nok=(t,a,h=0)=>{
    const p=yolAlt(t),d=yolAlt(t+.0001).sub(yolAlt(t-.0001)).normalize();
    const x=d.clone().cross(v(0,0,1)).normalize(),z=x.clone().cross(d);
    const f=sin(47*t+3*sin(2*a)+2*cos(4*a+t*7));
    const k=s(t/.21)*s((.89-t)/.18);
    const rad=lerp(59,44,s(t))+k*(7+3.3*f+1.67*cos(32*t+3*a)+3*sin(17*t+sin(a*4)))+h;
    return p.addScaledVector(x,rad*sin(a)).addScaledVector(z,rad*cos(a));
  };
  ag(m,46,82,(u,t)=>[nok(t,TAU*u),mul(t>.88?siyah:antrasit,.97+.055*cos(TAU*u*4)-(sol?.16:.34)*g((t-.54)/.32)*s((.6-cos(TAU*u))/.78)),w(t)],true);
  for(const t of [.878,.893,.995]){
    boru(m,u=>nok(t,TAU*u,.9),t===.893?.84:2,t===.893?gri:siyah,w(t),52,7);
  }
  ag(m,40,4,(u,t)=>[nok(1,TAU*u,-16*t),siyah,alt],true);
  boru(m,t=>nok(t,sol?.91:3.2,1),1.15,fitil, w,60,6);
  eller(r,bilek,el,deri);
}
const fitil=[30,27,26];
function eller(r,p,ad,m){
  const sol=r>0,yan=sol?'l':'r';
  const f=sol?yol([p,[ -109,1242,209],[-137,1250,186],[-160,1253,156]]):
    yol([p,[114,1199,176],[146,1213,180],[166,1221,181],[180,1226,178]]);
  boru(m,f,t=>[(34+9*sin(PI*t))*(1-s((t-.73)/.28)),(31-14*t)*(1-s((t-.66)/.35))],(t,a)=>mul(ten,.87+.105*cos(a)),ad,22,27);
  for(let i=0;i<5;i++){
    const thumb=i===4,h=(1.5-i)*19;
    const pf=sol?yol([[-135,1244+h,175],[-148,1246+h,152],[-158,1248+h,129],[-155,1249+h,108]]):
      yol([[153,1218+h,180+i*3],[179,1228+h,170+i*8],[205-i,1239+h-i,162+i*10],[225-i*1.8,1244+h,149+i*11],[233+[0,5,2,-8][i],1243+h,141+i*11]]);
    const pouce=sol?yol([p,[-125,1221,173],[-149,1215,158],[-164,1221,142]]):
      yol([[113,1204,164],[139,1242,167],[155,1260,149],[168,1269,130]]);
    const voie=thumb?pouce:pf;
    const isim=['index','middle','ring','pinky','thumb'][i];
    const b=[1,2,3].map(j=>isim+'_0'+j+'_'+yan);
    b.forEach((k,j)=>kemik(k,b[j-1]||ad,voie(j*.34).toArray()));
    const pay=t=>t<.5?karisim(b[0],b[1],s((t-.24)/.22)):karisim(b[1],b[2],s((t-.54)/.24));
    boru(m,voie,t=>(thumb?15-4*t:(11.2-i*.37-1.68*t)*(1+.05*cos(PI*(t-.42)*5)))*sqrt(1-sat((t-.83)/.1702)**2),
      (t,a)=>mul(ten,.94+.065*cos(a)-.05*t+.02*sin(PI*t*4)),pay,33,16);
    if(!sol&&!thumb){
      // Tırnağı son boğumun dışa bakan eğrisine yatır.
      ag(m,16,9,(u,t)=>{
        const a=TAU*u,h=.819+.083*cos(a)*t;
        const d=voie(h+.005).sub(voie(h-.005)).normalize();
        const y=v(0,1).cross(d).normalize().negate(),x=y.clone().cross(d);
        const aci=sin(a)*t*.52;
        const rad=(11.2-i*.37-1.68*h)*(1+.05*cos(PI*(h-.42)*5))*sqrt(1-sat((h-.83)/.1702)**2)+.39-.45*t*t;
        return [voie(h).addScaledVector(y,cos(aci)*rad).addScaledVector(x,sin(aci)*rad),mul([216,144,106],1-.068*t),b[2]];
      },true,true);
    }
  }
}

function kot(r,m,ayakk,dik){
  const yan=r>0?'l':'r',u='thigh_'+yan,k='calf_'+yan,ay='foot_'+yan,par='ball_'+yan;
  const dz=dik?0:r>0?165:203;
  const bacak=dik?[
    [85,135,0,56,60],[127,134,2,64,69],[171,132,3,65,71],[240,128,2,59,63],
    [365,122,-4,67,76],[475,119,7,65,72],[518,117,13,69,77],
    [596,113,8,74,83],[714,104,4,86,99],[812,94,1,94,112],
    [870,88,0,94,116],[945,82,0,92,111],[980,80,0,82,99]
  ]:[
    [85,69,dz,55,56],[127,71,dz+4,61,68],[171,73,dz+18,64,68],
    [242,77,dz+31,57,64],[390,80,dz+58,61,68],[478,80,dz+85,63,69],
    [525,79,dz+89,67,76],[586,84,dz+64,72,89],[698,87,167+r*-12,81,112],
    [834,89,53,89,120],[888,81,17,90,123],[945,74,3,85,105],[980,71,-1,81,95]
  ];
  const p=y=>{const [x,z]=egri(bacak,y);return [r*x,y,z]};
  kemik(u,'pelvis',dik?[110*r,950,0]:p(945));kemik(k,u,p(518));kemik(ay,k,p(88));kemik(par,ay,[r*(dik?135:69),28,dz+155]);
  const w=y=>dik&&y>760?(()=>{
    const f=s((y-760)/188),a=.09*s((y-864)/98);
    return {[u]:1-f,pelvis:f-a,spine_01:a};
  })():y>760?karisim(u,'pelvis',s((y-796)/133)):y>290?karisim(k,u,s((y-452)/120)):karisim(ay,k,s((y-90)/80));
  const pant=(a,y,ek=0)=>{
    const [x,z,b,d]=egri(bacak,y);
    const alt=g((y-166)/64),diz=g((y-509)/78),bel=g((y-822)/82);
    if(dik)a*=r;
    const l=y+20*sin(a+.013*y)+6*cos(a*3-.04*y);
    const kat=alt*(6*sin(.096*l)+4*sin(.16*y+4*a)+3*cos(.213*l))+
      diz*(4.5*cos(l*.088)+2.9*sin(.169*l+3*a))*(1-.56*cos(a))+
      bel*(3.2*sin(.083*l+1.6*cos(2*a))+3*sin(7*a+.031*l));
    const o=ek+kat+1.7*sin(6*a+.013*l)+1.4*cos(4*a-y*.019);
    const p=v(r*x+(dik?r:1)*sp(sin(a),.93)*(b+o),y,z+sp(cos(a),.92)*(d+o));
    if(dik&&y>765){
      const k=s((y-765)/89);
      const u=(a%TAU+TAU)%TAU;
      const ic=u>PI;
      const ac=ic?u-.021*sin(u):u;
      const X=ic?0:r*(172-13*s((y-850)/66)+o*.43)*sp(sin(ac),.83);
      const Z=(116-8*s((y-850)/72)+o*.36)*sp(cos(ac),.94);
      p.lerp(v(X,y,Z),k);
    }
    return p;
  };
  ag(m,64,128,(u,t)=>{
    const y=116+850*t,a=TAU*u;
    const asinti=.98-.33*s((y-844)/70)+.09*cos(a*4-.4)+.24*max(0,cos(a))*(g((y-506)/59)+g((y-746)/128))-.31*max(0,-r*sin(a))*s((y-543)/270);
    return [pant(a,y),mul([48,67,90],asinti),w(y)];
  },true);
  for(const a of [1.53,1.58,-1.38]){
    const f=t=>pant(a*r,122+t*(dik&&a<0?664:789),1.1);
    boru(m,f,a===1.53?1.9:.91,a===1.58?ip:[30,43,61],(t,p)=>w(p.y),114,6);
  }
  for(const h of [117,126])boru(m,t=>pant(t*TAU,h,1),h===117?1.9:1.1,h===117?[31,40,61]:ip,w(h),66,7);
  for(const off of [0,5])boru(m,t=>pant(r*(.43+1.07*t),907-63*t-off,1.3),off===0?2:1,off===0?[27,42,57]:ip,(t,p)=>w(p.y),27,6);
  const poche=(t,h)=>pant(r*(dik?2.16+t*.83:2.26+t*1.14),738+h*135-17*sin(t*PI)*(1-h),5);
  ag(m,24,18,(u,t)=>{const p=poche(u,t);return [p,[43,58,78],w(p.y)]},false,r<0);
  for(const n of [0,1]){
    boru(m,t=>poche(t,n),1.15,ip,(t,p)=>w(p.y),24,6);
    boru(m,t=>poche(n,t),1.1,ip,(t,p)=>w(p.y),24,6);
  }
  const j=ayakk.p.length/3;
  ayakkabi(r,dz,ay,par,ayakk,true);
  // Bileği daralt, burun yönünü paralel tut, taban kauçuğunu açık bırak.
  for(let i=3*j;i<ayakk.p.length;i+=3){
    const y=ayakk.p[i+1],z=ayakk.p[i+2]-.001*dz;
    ayakk.p[i]=.96*(ayakk.p[i]-r*(.155+.133*z))+r*.069;
    if(dik){
      const x=(ayakk.p[i]-r*.069)/.96+.133*r*z;
      ayakk.p[i]=r*.135+.98*(.98*x-.18*r*z);
      ayakk.p[i+2]=.18*r*x+.98*z;
    }
    const bagcik=y>.081 && z>.046 && z<.18 && ayakk.c[i]>.89 && ayakk.c[i+2]<ayakk.c[i];
    const renk=y<.039?.42:bagcik?.185:.061;
    for(let a=0;a<3;a++)ayakk.c[i+a]*=renk*(y>.039?[.83,.95,1.17][a]:1);
  }
}
export async function deriKur(dik=false){
  const m=malzeme('Koyu deri',.63),kumas=malzeme('Pamuk',.93),el=malzeme('Boyun ve eller',.66),nikel=malzeme('Fermuar',.36,.61);
  const denim=malzeme(dik?'Kot kumaş':'İndigo',.89),ayakk=malzeme('Gri spor',.7);
  bedenKur(m,kumas,el,nikel);
  if(dik)for(const parca of [m,kumas,nikel])for(let i=0;i<parca.p.length;i+=3){
    const y=parca.p[i+1],x=abs(parca.p[i]);
    parca.p[i+1]+=.021*s((y-1.31)/.124)*s((x-.062)/.107);
  }
  const kol=dik?(await import('./dik.mjs')).kolKur:kollar;
  for(const r of [-1,1]){kol(r,m,el);kot(r,denim,ayakk,dik)}
  if(dik){
    for(const off of [0,7])boru(denim,t=>v(off,841+76*t,114-6*t),1.1,off?ip:siyah,'pelvis',24,6);
  }else ag(denim,72,26,(u,t)=>{
    const a=u*TAU,y=823+159*t-47*abs(sin(a))*(1-t);
    return [v(152*sin(a),y,14+98*(.34+.66*s(t*1.8))*cos(a)),[37,52,71],'pelvis'];
  },true);
  await doku(denim,256,256,(u,t,x,y)=>{
    const k=215+17*sin((x+y)*PI/2)+32*(rnd()-.5)+6*sin(71*TAU*t)+5*cos(TAU*u*5);
    return [k,k,k];
  });
  await doku(m,256,256,()=>{const k=236+33*(rnd()-.5);return [k,k,k]});
  for(const obj of [m,denim])for(let i=0;i<obj.p.length/3;i++){
    const [x,y,z]=obj.p.slice(i*3,i*3+3);
    obj.uv[2*i]=5*(x+.68*z);obj.uv[2*i+1]=5*(y-.25*z);
  }
}
