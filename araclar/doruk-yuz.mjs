// Baran'ın başına özel yüzeyler. Ölçüler modelin dinlenme pozunda milimetre.
import { crc32, deflateSync } from 'node:zlib';

const { abs, exp, sqrt, sin, cos, hypot, PI } = Math;
const sat = x => Math.min(1, Math.max(0, x));
const yumusak = t => sat(t) ** 2 * (3 - 2 * sat(t));
const gauss = (x,y) => exp(-x*x-y*y);
const karistir = (a,b,t) => a + (b-a)*t;

// GLB içinde taşınan, dış bağımlılığı olmayan RGB dokusu
function png(n, renk) {
  const sayi = x => { const b=Buffer.alloc(4); b.writeUInt32BE(x); return b; };
  function blok(tip, veri) {
    const b=Buffer.concat([Buffer.from(tip),veri]);
    return Buffer.concat([sayi(veri.length),b,sayi(crc32(b))]);
  }
  const veri=Buffer.alloc(n*(3*n+1));
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const c=renk((x+.5)/n,(y+.5)/n);
    for(let i=0;i<3;i++) veri[y*(3*n+1)+3*x+1+i]=Math.round(255*sat(c[i]/255));
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
    blok('IHDR',Buffer.concat([sayi(n),sayi(n),Buffer.from([8,2,0,0,0])])),
    blok('IDAT',deflateSync(veri)),blok('IEND',Buffer.alloc(0))]);
}
function karma(x,y) {
  let t=Math.imul(x,374761393)+Math.imul(y,668265263);
  t=Math.imul(t^(t>>>13),1274126177);
  return ((t^(t>>>16))>>>0)/4294967296;
}
function gurultu(x,y) {
  const a=Math.floor(x),b=Math.floor(y), u=yumusak(x-a), v=yumusak(y-b);
  return karistir(karistir(karma(a,b),karma(a+1,b),u),karistir(karma(a,b+1),karma(a+1,b+1),u),v)-.5;
}

export function yuzDokusu() {
  return png(768,(u,v)=>{
    const X=(u-.5)*260, x=abs(X), y=1770-260*v-1500;
    const p=gurultu(X*.19,y*.19), ince=gurultu(X*3,y*3);
    // Doku köşesindeki iki kulağın ortak alanı. İç kıvrım gölgede, dış kenar daha açık.
    if(X>104 && y<85){
      const z=30+(X-106)/.54, h=y+80;
      const ic=gauss((z-52)/7,(h-128)/11);
      const kivrim=gauss((z-46)/3.5,(h-137)/10);
      const kenar=gauss((z-41)/4,(h-135)/17);
      const ton=ince*7+p*5+kenar*10-ic*38-kivrim*19;
      return [185+ton,123+ton-ic*9,100+ton-ic*5];
    }
    const renk=gurultu(X*.055,y*.055)*9+p*6+ince*11;
    const yanak=gauss((x-46)/25,(y-122)/17), burun=gauss(x/15,(y-113)/12);
    const goz=gauss((x-31)/21,(y-151)/12), alti=gauss((x-32)/18,(y-138)/6);
    const agiz=gauss(x/30,(y-79)/9);
    const alin=gauss(x/47,(y-191)/27);
    const sacDibi=yumusak((y-202+.004*x*x+3*p)/18);
    const kenar=gauss((x-12-.54*(105-y))/2.7,(y-94)/16);
    let k=renk+4*alin-27*goz-9*alti-10*kenar-6*agiz-9*yumusak((x-56)/34)-21*sacDibi;
    // Göz kapağı kıvrımı, göz altı ve burun kanatları
    const dx=(x-31)/15;
    k-=30*gauss(dx,(y-156+4*dx*dx)/.85)+12*gauss(dx,(y-139-3*dx*dx)/1.1);
    k-=80*gauss(dx,(y-152+4.3*dx*dx)/1.45)+32*gauss(dx,(y-144-3*dx*dx)/1.2);
    k-=76*gauss((x-9)/4.7,(y-105-.2*(x-9))/2.2)+14*gauss((x-16)/2,(y-110)/6);
    k-=14*gauss(x/11,(y-101)/3.5);
    k-=13*gauss(x/15,(y-64)/3);
    k-=5*gauss((x-7)/1.3,(y-169)/7);
    for(const a of [182,190]) k-=4*gauss(x/34,(y-a-.002*x*x-p)/.65);
    const sicak=yanak+burun*.86+agiz*.65;
    let r=181+k+7*sicak, g=129+k-6*sicak, b=102+k-4*sicak+4*alti;
    function boya(rr,gg,bb,t){
      r=karistir(r,rr,t);g=karistir(g,gg,t);b=karistir(b,bb,t);
    }
    // Dudak köşeleri, üst dudağın yayı ve alt dudak
    const cizgi=79.2-.0024*x*x+.24*cos(x*.5);
    const dudak=yumusak((24-x)/5)*yumusak((y-69-.015*x*x)/3)*yumusak((88-2*cos(x*.4)-.014*x*x-y)/3);
    const alt=yumusak((cizgi-y)/2);
    boya(131+alt*26+renk,76+alt*14+renk,70+alt*10+renk,dudak);
    boya(48,22,20,.88*gauss(x/21,(y-cizgi)/1.16));
    // Sakal sınırı ve farklı yönlerde uzanan kısa teller
    const bicim=sinirSakal(x,y,p);
    const tel=gurultu(x*3.6-y*.89,y*.55);
    const kir=gurultu(X*1.4,y*1.4);
    const ton=36+tel*38+kir*26+p*21;
    boya(ton+6,ton,ton-4,sat(bicim*(.96+kir*.26)));
    const yay=164+3.1*sin((x-12)/42*PI)-.005*(x-28)**2+(X>0?.5:0);
    const genislik=.75+2.5*yumusak((52-x)/25);
    const kil=gurultu(x*2+(y-164)*(x/24),y*.48);
    const kas=yumusak((x-9+kil*3)/9)*yumusak((56-x)/8)*yumusak((genislik+1.5-abs(y-yay)+kil*3.6)/2.8);
    boya(37+kil*26,29+kil*23,25+kil*20,.93*kas);
    return [r,g,b];
  });
}
function sinirSakal(x,y,p) {
  const sinir=72+.35*x+.0065*x*x+11*yumusak((x-58)/14)+p*11;
  const cenede=yumusak((sinir-y)/18)*yumusak((y-30)/19)*yumusak((x-11)/13+(69-y)/8);
  const favori=yumusak((x-65)/13)*yumusak((161-y)/20);
  const biyik=yumusak((33-x)/12)*yumusak((y-84+.014*x*x)/5)*yumusak((102-.015*x*x-y+p*5)/8);
  const alt=.83*gauss(x/12,(y-59)/8);
  return Math.max(cenede,favori,biyik,alt)*yumusak((93-x)/12);
}

export function gozDokusu(){
  return png(256,(u,v)=>{
    const x=(u-.5)*36,y=(v-.5)*36,d=hypot(x,y),a=Math.atan2(y,x);
    const isik=1-.48*yumusak((-y+1)/6)-.33*yumusak((abs(x)-7)/8);
    const damar=gurultu(a*47,d*.7)*25+8*cos(a*81);
    const iris=yumusak((6.5-d)/.7);
    const f=(.48+.52*gauss((d-4)/1.35,0))*yumusak((d-2.15)/.48);
    const parilti=162*gauss((x+1.9)/.73,(y+2)/.57)+68*gauss((x+1)/.31,(y+2.2)/.34);
    return [151,142,132].map((c,i)=>isik*karistir(c,9+([75,47,26][i]+damar)*f,iris)+parilti);
  });
}
