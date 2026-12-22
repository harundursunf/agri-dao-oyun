import {v,TAU,PI,sin,cos,abs,sqrt,exp,s,min,max,g,lerp,sat,sp,egri,mix,mul,ag,boru,top,malzeme,doku,karisim,kemik,rnd,yol} from './atolye.mjs';
const siyah=[35,32,37],acik=[49,46,51],fitil=[27,24,28],kenar=[60,54,56],koyu=[17,15,18],beyaz=[237,234,229];
const omurga=y=>{
  if(y<1060)return karisim('pelvis','spine_01',s((y-952)/108));
  if(y<1160)return karisim('spine_01','spine_02',s((y-1060)/100));
  return karisim('spine_02','spine_03',s((y-1160)/112));
};
const ten=[206,127,90],gumus=[201,194,184],gri=[91,87,87],govde='spine_03';
const profil=[
  [900,160,115,14],[949,168,122,10],[1008,159,118,9],[1075,146,108,6],
  [1150,145,109,3],[1250,166,121,2],[1328,185,132,3],[1372,192,121,1],
  [1407,191,100,-1],[1434,164,86,6],[1451,108,72,10],[1462,73,67,11]
];
function tisort(a,y,ek=0){
  const [w,d,z]=egri(profil,y),on=cos(a);
  const dalga=sin(.11*y+2*sin(3*a)+3.2*a)*1.3+2.2*sin(7*a+.041*y);
  const burus=g((y-1034)/119)*(2.8*sin(y*.12+4*cos(5*a+y*.02))+2*sin(.21*y+6*a)+2.7*cos(5*a-y*.046));
  const r=(dalga+burus)*s((1380-y)/200)+ek;
  return v((w+r)*sp(sin(a),.94),y,z+(d+r)*sp(on,.94));
}
function aciklik(y){
  return .225+.275*s((1160-y)/214)+.25*s((y-1310)/184)+.055*cos(y*.014);
}
function mont(a,y,ek=0){
  const [w,d,z]=egri(profil,y);
  const bel=s((y-932)/35)*s((1007-y)/30);
  const b=y+26*cos(a*3.1+sin(y*.012))+7*sin(a*7);
  const kiris=3.8*sin(b*.056+2*cos(a*4))*g((y-1050)/95)+3*sin(a*12+y*.03)+3*sin(a*7-y*.019);
  const kat=-8*g((y-1018+42*sin(2*a))/9)+5*g((y-1003+46*sin(2*a))/12)
    -6*g((y-1112-74*sin(2*a))/15)+5*g((y-1100-72*sin(2*a))/17);
  const r=ek+17+8*g((y-957)/43)+(kiris+.65*kat)*s((1340-y)/275)*s((y-983)/21)-5*bel+7*g((y-999)/13);
  const yaka=s((y-1400)/60);
  const x=sp(sin(a),.9)*(w+r),zz=z+sp(cos(a),.89)*(d+r);
  return v(x,y+sin(3*a)*3.1*(1-yaka),zz);
}
function yaka(a){
  const y=1457-29*max(0,cos(a));
  return v(84*sin(a),y,16+75*cos(a));
}
function ustKur(m,tenM,metal){
  // Boyun ve köprücükler
  ag(tenM,52,28,(u,t)=>{
    const a=TAU*u,y=1374+t*218;
    const [w,d,z]=egri([[1374,146,94,7],[1433,84,70,13],[1494,58,60,20],[1540,56,60,32],[1592,59,61,35]],y);
    const golge=1-.3*s((y-1460)/89)*max(0,cos(a))-.17*g((y-1433)/22);
    return [v(w*sin(a),y,z+d*cos(a)),mul(ten,golge),y<1500?karisim(govde,'neck_01',s((y-1436)/59)):karisim('neck_01','head',s((y-1500)/80))];
  },true);
  ag(m,76,80,(u,t)=>{
    const a=u*TAU,q=yaka(a),y=915+t*(q.y-915)+4*sin(a*3)*s((1-t)*6);
    const v1=tisort(a,y,12*s((985-y)/55)).lerp(q,s((t-.87)/.13));
    v1.z-=15*s((954-y)/35)*s(-cos(a)*1.6);
    const ao=.98-.23*s((abs(sin(a))-.19)/.38)-.18*s((t-.86)/.14)-.1*g((t-.028)/.005);
    return [v1,mul(beyaz,ao),omurga(y)];
  },true);
  for(const [dy,rad,c] of [[0,4,[223,217,211]],[-8,1.2,[192,184,178]]])
    boru(m,t=>yaka(t*TAU).add(v(0,dy,0)),rad,c,govde,64,8);
  // Açık ceket. Omuz dikişleri, bel lastiği, kapak ve yaka ayrı kesitler.
  ag(m,107,100,(u,t)=>{
    const y=931+528*t,k=aciklik(y),a=k+u*(TAU-2*k);
    const yiv=y<983?.86+.105*sin(a*169):1;
    const ton=(.86+.13*cos(4*a+y*.006)+.07*sin(10*a+.023*y))*yiv;
    return [mont(a,y),mul(y<983?fitil:acik,ton),omurga(y)];
  });
  for(const h of [935,980,985,1359,1365]){
    const k=h>1100?1.63:aciklik(h);
    boru(m,t=>mont(k+(TAU-2*k)*t,h,1.2),h===980?2.2:1.1,h===985||h===1365?kenar:koyu,omurga(h),108,6);
  }
  for(const r of [-1,1]){
    const kenarN=(t,duz=0,ek=2)=>{
      const y=933+t*475;return mont(r*(aciklik(y)+duz),y,ek);
    };
    const zipW=t=>omurga(933+t*475);
    boru(m,t=>kenarN(t,.028,0),[8,5],fitil,zipW,92,10);
    boru(m,t=>kenarN(t,.064,3),1.2,kenar,zipW,92,6);
    boru(m,t=>kenarN(t,0,2),[2.8,2.6],koyu,zipW,92,8);
    boru(m,t=>kenarN(t,0,3),[1.95,2.15],(t)=>mul([158,153,153],.5+.5*cos(TAU*89*t)**2),zipW,356,5);
    const q=kenarN(.019,0,6);
    if(r===1){
      top(metal,q,[5.1,9,3.8],gumus,'pelvis');
      boru(metal,[[q.x-4,q.y,q.z],[q.x-3,q.y-21,q.z+5],[q.x+4,q.y-21,q.z+5],[q.x+3,q.y,q.z]],1.65,gumus,'pelvis',15,6);
    }
    // Cep ağzı
    const cep=(t,d)=>mont(r*(1.17-.36*t+d),1013+145*t,3);
    for(const d of [-.056,.056,0]){
      boru(m,t=>cep(t,d),d===0?[9,2.9]:[2,1.8],d===0?koyu:kenar,t=>omurga(1013+t*145),34,7);
    }
    const kl=(u,t)=>{
      const a=.58+(PI-.58)*t;
      const k=lerp(83,116,u)+22*g(t/.21)*u;
      return v(r*(k*sin(a)+10*g(t/.12)*u),1482-58*u-(22+8*u)*g(t/.13),14+(83+32*u)*cos(a)+g(t/.17)*(9+21*u));
    };
    ag(m,18,44,(u,t)=>[kl(u,t),mul(acik,.82+.14*u+.12*cos(t*3)),govde],false,r>0);
    boru(m,t=>kl(1,t),2.4,fitil,govde,44,8);
    boru(m,t=>kl(.94,t),.84,kenar,govde,44,5);
    boru(m,t=>kl(t,0),1.6,kenar,govde,18,6);
    boru(m,t=>kl(0,t),3.2,fitil,govde,44,8);
    // Yaka ile omuz arasındaki iç kat
    ag(m,8,44,(u,t)=>{
      const a=.58+(PI-.58)*t;
      return [mont(r*a,1421,-10).lerp(kl(0,t),u),[29,26,30],govde];
    });
  }
}
function kolKur(r,m,deri,metal){
  const yan=r>0?'l':'r',ust='upperarm_'+yan,alt='lowerarm_'+yan,el='hand_'+yan;
  const omuz=v(r*178,1396,1),dirsek=v(r*239,1137,-6),bilek=v(r*254,877,55+r*11);
  kemik('clavicle_'+yan,govde,[r*45,1431,1]);kemik(ust,'clavicle_'+yan,omuz.toArray());
  kemik(alt,ust,dirsek.toArray());kemik(el,alt,bilek.toArray());
  const kol=y=>{
    const [x,z,w]=egri([[868,254,56,33],[956,254,38,37],[1040,250,13,44],[1137,239,-6,52],[1220,222,0,58],[1330,202,0,64],[1384,186,1,66],[1414,173,1,62],[1432,162,1,49],[1445,153,0,30],[1452,146,0,3]],y);
    return [r*x,z+r*11*s((1137-y)/250),w];
  };
  const mixKol=y=>y>1270?karisim(ust,govde,s((y-1325)/153)*.83):karisim(alt,ust,s((y-1074)/120));
  const kolYuz=(a,y,ek=0)=>{
    const [x,z,w]=kol(y),t=s((y-1075)/12)*s((1340-y)/140);
    const b=y+21*cos(a*2+.011*y)+11*sin(a*3-.023*y+r);
    const kir=4.2*sin(.101*b)+2.4*sin(.138*y+sin(3*a)+a)+1.35*sin(.19*y+2*a)+3*sin(a*3+y*.052)-5*g((y-1157-20*sin(a))/7);
    const c=y<1073?4+.55*cos(22*a):9*s((1448-y)/40)+8*g((y-1083)/18);
    const yaricap=w+c+t*kir+ek;
    return v(x+yaricap*sin(a),y,z+1.075*yaricap*cos(a));
  };
  ag(m,58,99,(u,t)=>{
    const y=1017+435*t,a=TAU*u,p=kolYuz(a,y);
    const k=.91+.06*sin(a*5+.03*y)-.27*max(0,-sin(a)*r)+.06*cos(a*3);
    return [p,mul(y<1073?fitil:acik,k),mixKol(y)];
  },true);
  for(const y of [1019,1070,1076]){
    boru(m,t=>kolYuz(TAU*t,y,.3),y===1070?2.9:1.5,y===1076?kenar:fitil,mixKol(y),56,6);
  }
  ag(m,44,4,(u,t)=>[kolYuz(TAU*u,1017,-15*t),fitil,alt],true);
  ag(deri,36,26,(u,t)=>{
    const y=868+t*184,a=TAU*u,[x,z,w]=kol(y);
    return [v(x+(w-3)*sin(a),y,z+(w+2)*cos(a)).lerp(bilek.clone().add(v(29*sin(a),y-bilek.y,34*cos(a))),s((894-y)/26)),mul(ten,1-.28*s((y-966)/52)),karisim(el,alt,s((y-854)/52))];
  },true);
  if(r>0){
    ag(m,40,6,(u,t)=>[v(bilek.x+34*sin(u*TAU),891+29*t,bilek.z-6+40*cos(u*TAU)),[20,18,19],alt],true);
    const q=bilek.clone().add(v(31,28,1));
    for(const [dep,rad,c,mat] of [[0,25,gumus,metal],[4.2,22,koyu,m],[6,18,[51,54,61],m]]){
      ag(mat,48,6,(u,t)=>[q.clone().add(v(dep+4*t,rad*sin(TAU*u),rad*cos(TAU*u))),c,alt],true);
      top(mat,q.clone().add(v(dep+4,0,0)),[1,rad,rad],c,alt);
    }
    for(const a of [1.25,3.13])boru(metal,t=>q.clone().add(v(11,t*15*sin(a),t*15*cos(a))),.9,beyaz,alt,5,6);
  }
  elKur(r,el,bilek,deri,metal);
}

function elKur(r,el,p,m,metal){
  const yon=r>0?'l':'r';
  function q(x,y,z){
    return p.clone().add(v(r*(x*.91-z*.4+3),-y,z*.91+x*.4+9));
  }
  ag(m,40,28,(u,t)=>{
    const [x,z]=egri([[0,29,32],[23,29,35],[54,26,43],[74,22,43],[84,17,41],[94,2,8]],t*94);
    const a=u*TAU;
    return [q(x*sin(a),94*t-4,z*cos(a)).lerp(p.clone().add(v(29*r*sin(a),4-94*t,34*cos(a))),1-s(t*2.9)),mul(ten,.985+.015*sin(a)),el];
  },true,r>0);
  const nag=[220,149,118];
  for(let i=0;i<4;i++){
    const ad=['index','middle','ring','pinky'][i],z=31.5-i*21,k=[1,1.08,.99,.8][i],h=69+2*i;
    const kem=[1,2,3].map(a=>ad+'_0'+a+'_'+yon);
    const f=t=>q(1-7*t-(r>0?12:25)*t*t,h+86*t*k,z+(1.7-i)*3*t);
    kem.forEach((ad,j)=>kemik(ad,kem[j-1]||el,f([0,.46,.75][j]).toArray()));
    const w=t=>t<.25?karisim(el,kem[0],s(t*6)):t<.58?karisim(kem[0],kem[1],s((t-.33)/.22)):karisim(kem[1],kem[2],s((t-.66)/.15));
    const rad=t=>(11.8-2.5*t+.8*g((t-.46)/.08))*sqrt(k)*sqrt(1-sat((t-.89)/.111)**2);
    boru(m,f,rad,(t,a)=>mix(ten,[191,105,79],.33*t+.22*cos(14*t)),w,26,12);
    top(m,f(.875).add(v(6*r,-3.9,2.7)),[1.55,5.4,4.2],nag,kem[2],10,8,-r*.5);
    if(i===2&&r<0)boru(metal,t=>f(.19+.085*t),12.24,gumus,kem[0],4,16);
  }
  const parmak=yol([q(-5,26,22),q(-12,57,42),q(r>0?-31:-18,79,53),q(r>0?-49:-27,106,r>0?45:56)]);
  if(r>0){
    const telefon=malzeme('Telefon',.28,.34);
    const telefonP=(a,t)=>{
      const x=-28+6.5*s((t+.94)/1.88)*2-6.5;
      const h=1-.034*t**10;
      return q(x,130+75*h*sp(sin(a),.19),9+37*h*sp(cos(a),.19));
    };
    ag(telefon,64,22,(u,t)=>{
      const a=TAU*u,f=t*2-1;
      const y=telefonP(a,f);
      if(abs(f)>.887)y.lerp(q(-28+6.5*Math.sign(f),130,9),s((abs(f)-.887)/.113));
      return [y,abs(f)>.88?[22,23,29]:[53,53,59],el];
    },true);
    for(const h of [170,187])top(telefon,q(-21,h,30),[2.8,7.3,7.1],[11,12,19],el);
  }
  const b=[1,2,3].map(i=>'thumb_0'+i+'_'+yon);
  b.forEach((a,i)=>kemik(a,b[i-1]||el,parmak(i*.34).toArray()));
  boru(m,parmak,t=>(18-7*t)*sqrt(1-sat((t-.86)/.141)**2),ten,t=>t<.5?karisim(b[0],b[1],s((t-.16)/.33)):karisim(b[1],b[2],s((t-.56)/.25)),22,14);
}
function bacakKur(r,m,deri){
  const yan=r>0?'l':'r',u='thigh_'+yan,k='calf_'+yan,ay='foot_'+yan,par='ball_'+yan;
  const ofset=r===1?-32:35;
  const merkez=y=>{
    const [x,z,w,d]=egri([[64,155,4,52,54],[110,155,4,61,65],[164,153,1,67,72],
      [250,149,0,62,73],[395,139,4,64,77],[498,131,28,65,73],[559,126,25,67,79],[726,111,12,84,93],
      [830,97,4,94,105],[895,85,0,92,99],[948,75,0,78,84],[979,69,0,70,85]],y);
    return [x*r,z+ofset*s((815-y)/703),w,d];
  };
  const p=y=>{const [x,z]=merkez(y);return [x,y,z]};
  kemik(u,'pelvis',p(945));kemik(k,u,p(505));kemik(ay,k,p(88));kemik(par,ay,[r*188,29,156+ofset]);
  const w=y=>y>740?karisim(u,'pelvis',s((y-787)/162)):y>290?karisim(k,u,s((y-454)/122)):karisim(ay,k,s((y-88)/68));
  const pant=(a,y,ek=0)=>{
    const [x,z,b,d]=merkez(y),alt=g((y-152)/90),diz=g((y-496)/90);
    const l=y+27*sin(a+sin(y*.02))+11*cos(3*a+y*.017);
    const kat=(alt+1.12*diz)*(5*sin(l*.098)+3.5*sin(y*.137+3*a)+3.8*cos(l*.053)+1.8*sin(l*.22));
    const o=ek+kat+2.2*sin(a*7+y*.013)+1.6*sin(a*3+sin(y*.046))+3*cos(3*a-y*.017);
    return v(x+sp(sin(a),.92)*(b+o),y,z+sp(cos(a),.91)*(d+o));
  };
  ag(m,54,112,(u,t)=>{
    const y=122+848*t,a=TAU*u;
    const f=.84+.083*cos(5*a+.014*y)+.05*cos(11*a+y*.01)-.19*max(0,-r*sin(a));
    return [pant(a,y),mul([42,39,44],f),w(y)];
  },true);
  for(const a of [1.52,1.59,-1.56]){
    boru(m,t=>pant(r*a,128+803*t,1),a===1.52?1.33:.9,a===1.52?koyu:acik,t=>w(128+803*t),107,6);
  }
  const hat=(u,t,arka=false,kapak=false,ek=0)=>{
    const a=r*(arka?2.86+(u-.5)*1.17:1.38+(u-.5)*1.38);
    const y=(arka?754:574)+t*(arka?133:161)+7*abs(2*u-1)**3*(1-t)-6*cos(u*PI);
    const kalin=arka?5:11;
    const yuk=kalin*(.62+.48*sin(PI*t)+.15*sin(3*PI*u))+(kapak?6:0);
    return pant(a,y,yuk+ek);
  };
  for(const arka of [true,false]){
    const taban=(arka?754:574),boy=arka?133:161;
    for(const kapak of (arka?[false]:[false,true])){
      const fn=(u,v1)=>hat(u,kapak?.76+v1*.28:v1,arka,kapak);
      ag(m,23,kapak?6:24,(u,t)=>{
        const p=fn(u,t);
        return [p,mul(kapak?acik:siyah,.76+.23*sin(PI*u)+.07*cos(t*12)),w(p.y)];
      },false,r<0);
      for(const t of [0,1]){
        const f=u=>fn(u,t);
        boru(m,f,2.3,koyu,(u,p)=>w(p.y),26,6);
        boru(m,u=>fn(u,t===1?.94:.06),.84,kenar,(u,p)=>w(p.y),26,5);
      }
      for(const i of [0,1]){
        const f=t=>fn(i,t);
        boru(m,f,2,koyu,(u,p)=>w(p.y),26,6);
        ag(m,3,22,(u,t)=>{
          const p=f(t),a=r*(arka?2.86+(i-.5)*1.17:1.38+(i-.5)*1.38);
          return [p.lerp(pant(a,p.y,-3),u),fitil,w(p.y)];
        });
      }
      if(kapak)for(const u of [.18,.82])top(m,fn(u,.36),[5,5,5],fitil,w(taban+boy));
    }
  }
  boru(m,t=>pant(r*(.43+.7*t),935-111*t,1.6),3.5,koyu,(t,p)=>w(p.y),26,7);
  ag(m,54,6,(u,t)=>{
    const p=pant(TAU*u,122,-19*t);
    return [p,fitil,w(122)];
  },true);
  for(const h of [124,130,138])boru(m,t=>pant(t*TAU,h,1),h===124?2.3:1.05,h===130?kenar:koyu,w(h),56,6);
  ayakkabi(r,ofset,ay,par,deri);
}
export function ayakkabi(r,z0,ay,par,m,capraz=false){
  const q=(x,y,z)=>v(r*155+x*.98+z*.18*r,y,z0+z*.98-x*.18*r);
  const w=z=>karisim(ay,par,s((z-91)/105));
  const alt=[ [0,61,144],[4,66,150],[11,67,151],[27,67,150],[31,66,149],[33,64,148],[36,64,147] ];
  const plan=(a,y,ek=0)=>{
    const [x,d]=egri(alt,y);
    const z=61+(d+ek)*sp(cos(a),.79);
    return q(sp(sin(a),.84)*(x+ek+4*sin(z*.021)),y+7*s((z-156)/58),z);
  };
  ag(m,60,12,(u,t)=>{
    const p=plan(u*TAU,39*t);
    return [p,t<.25?[197,192,191]:beyaz,w(p.z-z0)];
  },true);
  ag(m,60,6,(u,t)=>[plan(u*TAU,36).lerp(q(0,36,48),t),[228,225,221],ay],true);
  ag(m,60,12,(u,t)=>[plan(u*TAU,0).lerp(q(0,0,48),t),[191,184,182],ay],true);
  for(const h of [1,9,30,35])boru(m,t=>plan(TAU*t,h,.65),.99,h===30?[160,153,146]:[223,221,221],(t,p)=>w(p.z-z0),64,5);
  const kes=(a,t,e=0)=>{
    const x=sp(sin(a),.86),z=61+146*sp(cos(a),.79),d=s((z-40)/131);
    const ust=147-75*d+15*g((z-73)/50);
    const ox=x*(64+4*sin(z*.021))*(1-.24*t*t);
    const yz=lerp(30+5*d,ust,t);
    return q(ox+x*e,yz,z-(z-25)*t**3*.25+e*cos(a));
  };
  ag(m,64,22,(u,t)=>{
    const p=kes(u*TAU,t);
    return [p,mul(beyaz,.84+.14*t),w(p.z-z0)];
  },true);
  ag(m,64,12,(u,t)=>{
    const p=kes(u*TAU,1).lerp(q(0,116,4),t);
    p.y+=sin(t*PI)*6;
    return [p,beyaz,w(p.z-z0)];
  },true);
  for(const y of [.07,.96])boru(m,t=>kes(TAU*t,y,1.25),1.25,[193,185,181],(t,p)=>w(p.z-z0),68,6);
  for(const i of [-1,1]){
    boru(m,t=>kes(i*(1.07+t*1.3),.99-.67*sin(t*PI*.86),2),2,[198,194,189],ay,27,6);
    boru(m,t=>kes(i*(1.07+t*1.3),.94-.67*sin(t*PI*.86),2),.88,[183,181,178],ay,27,6);
  }
  // Bağcık yatağı ve yanlardaki iki sıra kuşgözü.
  const dil=(u,t)=>{
    const x=(u-.5)*85;
    return q(x,158-85*t+6*sin(t*PI)-8*(2*u-1)**2,60+105*t);
  };
  ag(m,22,30,(u,t)=>[dil(u,t),mul(beyaz,.91+.06*cos(t*27)),w(60+105*t)]);
  for(const r of [0,1]){
    ag(m,9,24,(u,t)=>{
      const k=r===0?-1:1;
      const a=dil(r,t).lerp(q(k*57,117-60*t,56+103*t),u);
      return [a,[223,220,216],w(60+105*t)];
    });
    boru(m,t=>dil(r,t),2.4,beyaz,t=>w(60+t*105),24,7);
  }
  for(let i=0;i<6;i++){
    const k=.07+.139*i;
    if(!capraz){
      boru(m,t=>dil(t,k+.052*t).add(v(0,4*sin(PI*t),4*sin(PI*t))),[3,3.3],[249,247,242],w(60+105*k),14,8);
      continue;
    }
    for(const yan of [0,1]){
      const f=dil(yan,k),pay=w(60+105*k);
      boru(m,t=>f.clone().add(v(4.9*cos(TAU*t),3*sin(TAU*t)+1.9,-3.8*sin(TAU*t)+1.8)),1.7,[157,155,151],pay,16,7);
      if(i===5&&yan===1)continue;
      boru(m,t=>{
        const p=dil(yan===0?t:1-t,k+(i<5?.139*t:0));
        const h=1.3+(yan===1?9.4:5.4)*sin(PI*t);
        return p.add(v(0,h,.91*h));
      },[2.9,3.2],[249,247,242],pay,20,9);
    }
  }
}
export async function giysi(){
  const m=malzeme('Kumaş',.87),deri=malzeme('Eller ve boyun',.61),metal=malzeme('Saat ve aksesuar',.31,.67);
  // Hafif dokuma ve çapraz iplik deseni, yüzey üzerinde milimetreye göre ölçeklenir.
  await doku(m,256,256,(u,t,x,y)=>{
    const k=223+11*sin((x+.25*y)*PI/2)+9*cos(y*PI/2)+8*cos((x+y)*PI/4)+28*(rnd()-.5);
    return [k,k,k];
  });
  const spor=malzeme('Spor ayakkabı',.7);
  ustKur(m,deri,metal);
  for(const r of [-1,1]){
    kolKur(r,m,deri,metal);
    bacakKur(r,m,spor);
  }
  ag(m,72,32,(u,t)=>{
    const a=u*TAU,x=151*sin(a),f=s((t-.02)/.84);
    const y=853+t*111-(1-t)*62*s(abs(x)/54);
    const z=(5+98*f+14*g((t-.48)/.33))*cos(a);
    return [v(x,y,z),mul(siyah,.72+.26*f-.08*g(x/6)),'pelvis'];
  },true);
  boru(m,t=>v(9,862+53*t,9+97*s((.092+t*.48)/.84)+13*g((t-.71)/.48)),1.3,fitil,'pelvis',24,6);
  for(let i=0;i<m.p.length/3;i++){
    const [x,y,z]=m.p.slice(i*3,i*3+3);
    m.uv[i*2]=(x+.62*z)*5.2;m.uv[i*2+1]=(y-.18*z)*5.2;
  }
}
