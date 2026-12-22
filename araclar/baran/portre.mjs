import {v,TAU,PI,sin,cos,abs,sqrt,exp,s,min,max,g,lerp,sat,sp,egri,mix,mul,ag,boru,yol,top,malzeme,doku,atan2,hypot,karisim} from './atolye.mjs';
const kafa='head', Y=1500, beyaz=[255,255,255], kil=[34,18,17];
const profil=[
  [20,.5,118,116],[22,16,132,99],[27,31,143,74],[38,48,153,37],
  [52,62,157,3],[73,70,159,-23],[94,75,158,-42],[116,80,156,-52],
  [140,81,152,-58],[160,81,151,-60],[180,82,154,-59],[201,81,151,-53],
  [218,77,144,-43],[237,63,129,-28],[250,41,103,-4],[258,12,67,30],[259,.2,48,47]
];
const yay=x=>78+9.6*(x/40)**2+.018*x;
function bicim(x,y){
  const a=abs(x);
  const dx=a-32, goz=g(dx/24,(y-143)/16);
  const cene=5*g(a/30,(y-40)/15);
  const kas=5.5*g(dx/28,(y-166)/10);
  const yanak=8*g((a-47)/24,(y-113)/20);
  const gamze=-3.6*g((a-40)/6,(y-89)/6);
  const ust=4*g(a/36,(y-87)/15);
  const kok=12.5*g(a/10.7,(y-138)/27);
  const burun=22*g(a/13,(y-112)/12)+8.5*g((a-12)/6,(y-107)/6)+5*g(a/5,(y-103)/6);
  return kok+burun+yanak+kast(ust+gamze+cene+kas-7.2*goz,a);
}
function kast(z,a){return z*s((82-a)/15)}
function kesit(x,y,arka=false){
  const [w,f,b]=egri(profil,y),k=sat(abs(x)/w);
  const orta=(f+b)*.5;
  const r=sqrt(max(0,1-k**(arka?2:2.33)));
  return orta+(arka?-1:1)*(f-b)*.5*r+(arka?0:bicim(x,y)*s(r*3.5));
}
const nokta=(x,y,d=0)=>v(x,y+Y,kesit(x,y)+d);
function hash(x,y){
  let k=Math.imul(x,1566083941)+Math.imul(y,668265263);
  k=Math.imul(k^(k>>>13),1274126177);
  return ((k^(k>>>16))>>>0)/4294967296;
}
function gur(x,y){
  const a=Math.floor(x),b=Math.floor(y),r=s(x-a),t=s(y-b);
  return lerp(lerp(hash(a,b),hash(a+1,b),r),lerp(hash(a,b+1),hash(a+1,b+1),r),t)-.5;
}
// İnce kıllar elmacıkta aşağı, bıyıkta dışarı, çenede merkeze doğru uzar.
const teller=new Float32Array(1024*864);
for(let i=0;i<15500;i++){
  const x=186*hash(i,8)-93,y=26+125*hash(i,3),b=abs(x)<41&&y>78;
  const a=(b?1.02:-.36)*Math.sign(x)+.49*(hash(i,6)-.5);
  const uzunluk=4+hash(i,4)*14;
  for(let k=0;k<uzunluk;k++){
    const X=(x+160)*3.2+k*sin(a),Y=(270-y)*3.2+k*cos(a);
    const j=Math.floor(X)+Math.floor(Y)*1024,t=hash(i,7)*sin(PI*k/uzunluk)**.45;
    teller[j]=max(teller[j],t*(1-X%1));teller[j+1]=max(teller[j+1],t*(X%1));
  }
}
// Renk ve yüz kabartısı aynı ağız eğrisini izler.
function dudak(X,y){
  const x=abs(X),orta=g(x/5),yay=g((x-9)/5);
  const hat=78.6+3.85*(x/32)**2+.038*X-.12*orta+.12*yay;
  const d=y-hat,uc=s((32-x)/19),genis=s((32-x)/4.5);
  const ust=(4.25+.6*yay-.55*orta)*(.27+.73*uc);
  const alt=5.4*(.23+.77*s((32-x)/22));
  const k=d/(d>0?ust:alt),kose=g((x-30.8)/2.45,d/1.76);
  const dolgu=genis*(.18+.82*uc)*((d>0?1.56:1.33)*g((abs(k)-.16)/.93)-.32*g(d/.86));
  const z=dolgu-1.08*kose-.36*g(x/16,(d+7)/3.4)+.31*g((x-4)/2.45,(d-10)/5.7);
  return {z,k,d,kose,genis,uc};
}
function cilt(u,vv,ix,iy,kisa=false,dik=false){
  const X=(u-.5)*320,y=(1-vv)*270,x=abs(X),n=gur(X*3,y*3),p=gur(X*.16,y*.16);
  const dx=x-32,goz=g(dx/23,(y-146)/18),yanak=g((x-47)/21,(y-117)/19);
  const burun=g(x/18,(y-109)/13),d=gur(X*.055,y*.055);
  const gamze=g((x-40)/3.5,(y-87)/5);
  const alt=g(dx/18,(y-129)/5);
  const hat=g((x-36+.73*(y-94))/3,(y-96)/12);
  const ton=6*n+5*p+5*d-33*goz-10*alt-25*gamze-10*hat-14*s((x-54)/30)-12*g(x/25,(y-57)/5)-30*g(x/17,(y-101)/4);
  const sicak=yanak+.7*burun+.28*goz;
  let c=[210+ton+15*sicak,126+ton-17*sicak,89+ton-10*sicak];
  c=mix(c,[135,65,49],.47*g((x-12)/4,(y-105)/2));
  c=mix(c,[127,68,47],.34*g(dx/18,(y-156+dx*dx*.022)/1.8));
  c=mix(c,[114,65,52],s((y-190+8*s((x-32)/41))/25)*.7);
  // Farklı yönlerde uzayan ince tüyler ve kademeli sakal sınırı.
  const sakalUst=64+.007*x*x+.00008*x*x*x+20*s((x-63)/14)+p*7;
  const sakal=s((sakalUst-y+18)/38)*s((x-15)/14+(62-y)/8);
  const yan=s((x-68)/12)*s((167-y)/24);
  const biy=s(((kisa?40:42)-x)/10)*s((99-y-.005*x*x+2*p)/7)*s((y-80-.0048*x*x)/5);
  const cene=.76*g(x/13,(y-52)/8);
  const kilYonu=gur(x*2-y*(biy>.2?-1.6:.86),y*.34);
  const derinlik=max(sakal,yan,(kisa?1.03:.87)*biy,cene)*s((107-x)/18);
  const sacTon=28+31*kilYonu+10*n+14*p+7*g(x/28,(y-33)/10);
  c=mix(c,[sacTon+10,sacTon,sacTon+1],derinlik*((kisa?.49:.85)+kilYonu*.22+n*.21));
  const tel=teller[ix+1024*iy];
  c=mix(c,[34,16,15],sat(tel*(kisa?.59:1.13))*s((derinlik-.01)*7));
  if(dik&&x<47&&y>51&&y<104){
    const {k,d,kose,genis,uc}=dudak(X,y);
    const ince=gur(X*1.31,d*.26)*8+n*5;
    const ton=mix([146,75,56],[184,95,71],s((2-d)/4));
    const isik=9*g((k+.48)/.24,x/15);
    c=mix(c,ton.map(v=>v+ince+isik),genis*s((1.24-abs(k))/.65)*.79);
    c=mix(c,[82,38,29],.9*genis*g(d/(.61+.12*uc)));
    c=mul(c,1-.34*kose-.065*g(x/17,(d+7.4)/3.2));
  }
  return c;
}
function iris(u,w){
  const x=(u-.5)*46,y=(w-.5)*46,r=hypot(x,y),a=atan2(y,x);
  const lif=gur(a*37,r*.6)*33+9*sin(89*a+sin(3*a));
  const halka=(.21+.68*g((r-8.5)/2.4))*s((r-4)/1.6),bal=(.66+.46*s((y+4)/11));
  let c=mix([213,195,173],[18+bal*halka*(138+lif),10+bal*halka*(71+lif*.5),10+halka*(33+lif*.25)],s((10.55-r)/.72));
  c=mul(c,1-.41*s((-y+3)/11)-.24*s((abs(x)-12)/7));
  c=mix(c,[157,187,223],.075*g((x+2)/7,(y+5)/4));
  c=mix(c,[255,254,239],.96*s((1.66-hypot(x+3.3,y+4))/.45));
  c=mix(c,[255,233,192],.82*g((x+5.6)/.7,(y+1.2)/.7));
  return c;
}
export async function portre(kisa=false,dik=false){
  const bas=malzeme('Ten',.63),detay=malzeme('Yüz ayrıntıları',.63),goz=malzeme('Kahverengi gözler',.49),kapak=malzeme('Göz kapakları',.69);
  await doku(bas,1024,864,(...a)=>cilt(...a,kisa,dik));
  await doku(goz,384,384,iris);
  // Ağız çevresinde sık kesitler, diğer bölgelerde mevcut örnek aralıkları.
  const bol=(i,ilk,son,n)=>i<=ilk?i:i<=ilk+(son-ilk)*n?ilk+(i-ilk)/n:i-(son-ilk)*(n-1);
  ag(bas,dik?200:152,dik?176:128,(u,t,i,j)=>{
    const a=((dik?bol(i,64,88,3)/152:u)-.5)*TAU;
    const y=20+(dik?bol(j,24,40,4)/128:t)*239,[w]=egri(profil,y),x=w*sin(a),arka=cos(a)<0;
    const z=kesit(x,y,arka)+(dik&&!arka?dudak(x,y).z:0);
    const U=x+Math.sign(x)*(13*s((103-z)/53)+70*s((50-z)/65));
    return [v(x,Y+y,z),beyaz,kafa,[.5+min(158,max(-158,U))/320,1-y/270]];
  });
  for(const r of [-1,1]){
    // Kepçe, iç kıkırdak ve kulak memesi
    const kulak=(u,t)=>{
      const a=TAU*u, k=sin(a),l=cos(a);
      const x=84+15*k*t+4*l*t, y=125+26*l*t;
      const d=10*g((t-.76)/.18)+4*g((t-.38)/.14)-5*g(t/.45);
      return v(r*x,Y+y,69+d-8*k*t);
    };
    ag(detay,44,14,(u,t)=>[kulak(u,.001+t),mix([125,54,42],[206,119,85],.21+.66*s(t*1.7)+.09*cos(t*24)),kafa],true,r<0);
    top(detay,v(r*84,Y+125,64),[15,25.9,10],[176,92,65],kafa,28,16,-r*.14);
    boru(detay,t=>kulak(.06+t*.46,.48),t=>1.9*sin(t*PI)**.55,[196,105,76],kafa,24,7);
    if(kisa){
      const ic=yol([[r*81,1637,76],[r*86,1638,75],[r*90,1632,73],[r*89,1624,70],[r*84,1619,74],[r*83,1613,77]]);
      boru(detay,ic,t=>.12+2.5*sin(PI*t)**.65,t=>mul([196,102,70],.88+.13*cos(PI*t)),kafa,23,9);
      top(detay,v(r*79,1622,75),[3.6,6,3],[183,90,63],kafa);
    }
    // Göz akı, iris ve göz çevresi aynı badem biçimini takip eder.
    const bak=(t,w)=>{
      const f=sin(PI*t)**.72;
      const x=r*(14+35*t),base=142+1.1*t;
      const y=base+f*lerp(kisa?-5.9:-5.5,10.2,w),d=.54+f*(2.1+2.8*sin(w*PI));
      return nokta(x,y,d);
    };
    const kirp=t=>bak(t,.23);
    ag(goz,44,16,(t,w)=>{
      const q=bak(t,w);
      return [q,beyaz,kafa,[.5+(q.x-r*(kisa?31.5:30.5)-(kisa&&!dik?1.34:0))/46,.5-(q.y-Y-143.9+(kisa?-.52:0))/46],kirp(t)];
    },false,r<0);
    for(const ust of [true,false]){
      const f=t=>bak(t,ust?1:0);
      ag(kapak,44,6,(t,w)=>{
        const a=f(t),k=kirp(t),bos=sin(PI*t)**.6,dx=r*(t-.5)*3*w;
        const y=a.y-Y+(ust?1:-1)*w*bos*(ust?5:3.5);
        const p=nokta(a.x+dx,y,lerp(a.z-kesit(a.x,a.y-Y),-.25,w)+sin(PI*w)*1.45*bos);
        const renk=mix(ust?[109,49,35]:[161,83,60],[204,129,96],.2+.8*w);
        return [p,renk,kafa,null,k.lerp(p,w)];
      },false,(r<0)===ust);
      boru(kapak,f,t=>.05+(ust?1.41:.34)*sin(PI*t)**.62,ust?[48,23,20]:[125,57,40],kafa,40,8,
        {kip:(t,q,p)=>kirp(t).add(q).sub(p)});
    }
    // Volümlü kaş, köke doğru dolgun, dış uçta incelir.
    const kas=t=>nokta(r*(9+48*t),(kisa?162.6:164)+(kisa?3.95:2.9)*sin(t*PI)-(kisa?2.15:3.4)*t+(r>0?2:0),1.15);
    boru(detay,kas,(t,a)=>{
      const h=(kisa?5.31:5.75)*(1-.49*t**2)*s(t*(kisa?11:17)+.08)*s((1-t)*(kisa?5:9)+.1);
      return [h,2.8*s(h/2)];
    },(t,a)=>mul(kil,.93+.19*cos(a)),kafa,38,14);
    for(let i=0;i<28;i++){
      const b=i*.033;
      boru(detay,t=>{
        const p=kas(b+t*.087);
        p.y+=(t-.5)*(9-5*b*b);p.z+=(kisa?2.49:2.85)-.5*(2*t-1)**2;return p;
      },t=>.22*sin(PI*t)**.55,[58,33,27],kafa,6,4);
    }
    // Burun delikleri, yanak çizgileri
    ag(detay,20,5,(u,t)=>{
      const x=8.7+4.5*cos(TAU*u)*t,y=105+1.55*sin(TAU*u)*t+.21*(x-8.7);
      return [nokta(x*r,y,.43),mix([62,26,23],[159,80,53],t*t),kafa];
    },true,r>0);
  }
  if(dik)return;
  if(kisa){
    // Kapalı ağız ve çok hafif asimetrik gülümseme
    const cizgi=x=>78.2+3.05*(x/33)**2+.042*x+.18*cos(x*.32);
    for(const i of [1,-1]){
      ag(detay,66,10,(t,w)=>{
        const x=(t*2-1)*32,f=sin(t*PI)**.55;
        const y=cizgi(x)+i*f*w*(i>0?4.9-.79*cos(x*.37):6.7);
        const ton=mix(i>0?[139,71,54]:[161,87,65],[208,122,89],w*.98);
        return [nokta(x,y,.24+f*(1.71*(1-w)+1.35*sin(w*PI))),ton,kafa];
      },false,i<0);
    }
    boru(detay,t=>{const x=(t*2-1)*32;return nokta(x,cizgi(x),.41+1.71*sin(t*PI)**.55)},
      t=>.14+.78*sin(t*PI)**.45,[105,49,38],kafa,56,7);
    return;
  }
  // Gülüşün eğrisini izleyen dudaklar, dişler ve ağız içi
  function agiz(t,w,d=0){
    const x=38.3*(t*2-1),k=sin(PI*t)**.81;
    return nokta(x,yay(x)+lerp(-4.75,5.15,w)*k,d+.65+k*1.48);
  }
  ag(detay,68,8,(t,w)=>[agiz(t,w),[90,37,26],kafa]);
  ag(detay,64,10,(t,w)=>{
    const k=sin(t*PI),q=agiz(.075+.85*t,lerp(.71-.43*k,.97,w),.4);
    const val=.926-.21*s((w-.65)/.35)-.063*abs(cos(PI*8*t))**32-.32*(1-k);
    return [q,mul([251,239,214],val),kafa];
  });
  for(const ust of [true,false]){
    ag(detay,66,10,(t,w)=>{
      const k=sin(PI*t)**.82, p=agiz(t,ust?1:0),x=p.x,y=p.y-Y;
      const h=y+(ust?1:-1)*w*k*(ust?2.8-.61*cos(x*.4):5.7);
      const ton=ust?mix([128,52,40],[176,85,65],w):mix([153,67,52],[201,111,78],sin(PI*w*.84));
      return [nokta(x,h,(1-w)*(.85+1.5*k)+sin(w*PI)*k*(ust?1.9:3.3)),ton,kafa];
    },false,!ust);
  }
}
