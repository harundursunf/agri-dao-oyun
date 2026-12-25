// Karakterlerin göz ve ağız ayrıntıları. İkinci çizimde, ağız içiyle aynı malzemede.
// Ölçüler milimetre, renkler doğrusal RGB.
const karistir = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
const gec = (a,b,x) => {
  const t = Math.max(0, Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const birim = (x,y,z) => {
  const uzunluk = Math.hypot(x,y,z);
  return [x/uzunluk,y/uzunluk,z/uzunluk];
};

// Sütunlarla tanımlanan yüzeyi komşu sütunlarla birleştir.
function serit(sutun, sayi, IU) {
  let once;
  for (let i=0;i<=sayi;i++) {
    const s=sutun(i/sayi);
    if (once) for(let j=1;j<s.length;j++){
      IU.push([once[j-1],s[j-1],once[j]], [once[j],s[j-1],s[j]]);
    }
    once=s;
  }
}

// Kesici dişler ortada daha geniş, köpek dişlerinde hafif sivrilme ve arkaya dönüş.
export function disler(O,zTepe,g,nokta,IU){
  const sinir=O.biyik ? [0,7.25,13.1,18.1,22.4] : [0,6.55,11.65,16.1,19.8];
  for(const yon of [-1,1]) for(let i=0;i<4;i++){
    serit(t=>{
      const u=sinir[i]+(sinir[i+1]-sinir[i])*t;
      const yan=gec(0,19.8,u), bombeli=Math.sin(Math.PI*t);
      const x=O.x0+yon*u/1000, derinlik=zTepe-((O.disDerinlik ?? 7.9)+.023*u*u-.38*bombeli)/1000;
      const boy=[2.7,2.16,2.21,1.85][i]-.38*yan+.1*yon+(O.disKavis ?? 0)*u*u;
      const alt=O.y+(.65*(1-bombeli)**3-boy-(i===2?.36*bombeli:0))/1000;
      const aralik=.53+.47*gec(0,.23,t)*gec(1,.77,t);
      const normal=birim(.038*yon*u+yon*(t-.5)*.55,0,1);
      return [0,.12,.43,1].map((v,j)=>{
        const z=derinlik+[0,.16,.08,-.5][j]/1000;
        const k=(1-.76*yan)*aralik*[.57,.86,.76,.15][j];
        return nokta([x,alt+(O.y+.004-alt)*v,z],O.biyik ? [.39*k,.318*k,.242*k] : [.50*k,.446*k,.366*k],g,normal);
      });
    },6,IU);
  }
}

// Dil sırtı alt çeneyi kısmen takip eder. Yanaklara doğru koyulaşır.
export function dil(O, zTepe, bas, cene, nokta, IU) {
  const agirlik = new Map([[bas,.30],[cene,.70]]);
  serit(t=>{
    const u=2*t-1, x=O.x0+u*.015;
    return [0,.2,.48,.73,1].map((v,j)=>{
      const y=O.y-.0046+.0048*Math.sin(v*Math.PI)-.0022*u*u-.0005*Math.exp(-18*u*u);
      const z=zTepe-.009-.010*v-.003*u*u;
      const k=[.36,.68,.41,.17,.04][j]*(1-.8*u*u);
      return nokta([x,y,z],[.155*k,.042*k,.043*k],agirlik,birim(u*.26,v+.16,1-v));
    });
  },16,IU);
}

// Kesişimi sadece gözlerin karşısındaki yüz üçgenlerinde ara.
function derinlik(K,Y,gx,gy) {
  const ucgenler=[];
  for(const indis of Y){
    const a=K[indis[0]].p;
    if (a.z<0 || Math.abs(a.y*1000-gy)>25 || Math.abs(a.x*1000-gx)>64) continue;
    const b=K[indis[1]].p,c=K[indis[2]].p;
    const det=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    if(Math.abs(det)>1e-12)ucgenler.push({a,b,c,det});
  }
  return (x,y)=>{
    let z=-Infinity;
    for(const {a,b,c,det} of ucgenler){
      const u=((x-a.x)*(c.y-a.y)-(y-a.y)*(c.x-a.x))/det;
      const v=((b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x))/det;
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)z=Math.max(z,a.z+u*(b.z-a.z)+v*(c.z-a.z));
    }
    if(!Number.isFinite(z))throw Error('Gözün altında yüz bulunamadı');
    return z;
  };
}

function gozRengi(x,y,t,u,O){
  const r=Math.hypot(x,y-.42), aci=Math.atan2(y-.42,x);
  const ton=.72+.17*Math.sin(aci*23)+.11*Math.cos(aci*37);
  const damar=ton*(.72+.28*gec(3,-3,y));
  const iris=karistir([.017,.009,.005],O.iris ?? [.129,.062,.025],damar*gec(5.7,4.7,r));
  const merkez=karistir([.004,.003,.003],iris,gec(2.05,2.63,r));
  const ak=karistir([.35,.309,.28],[.135,.061,.044],gec(.38,.99,Math.abs(u)));
  const renk=karistir(merkez,ak,gec(5.55,6.2,r));
  const golge=(1-.73*gec(.48,.94,t))*(.44+.56*gec(0,.3,t));
  const isilti=.53*Math.exp(-((x-1.65)**2+(y-1.77)**2)/.36);
  const goz=renk.map(v=>golge*v+isilti);
  return karistir(goz,[.023,.010,.008],gec(.79,.965,t));
}

export function gozler(K,Y,O,bas,IK,IU,nokta,mobil){
  const [gx,gy]=O.goz, yaz=gy===1642;
  const zBul=derinlik(K,Y,gx,gy);
  const agirlik=new Map([[bas,1]]), satir=mobil?10:16;
  for(const yon of [-1,1]){
    const merkez=gx+yon*(O.aralik ?? (yaz?29.6:29.25));
    serit(t=>{
      const u=t*2-1, dx=(O.gozyari ?? 12.65)*u;
      const genislik=(1-u*u)**.84;
      const hat=(yaz?-.15:0)+(O.fark ?? .19)*yon+(O.egim ?? .42/12.65)*dx*yon;
      const x=(merkez+dx)/1000;
      const s=[];
      for(let j=0;j<=satir;j++){
        const v=j/satir, h=hat+genislik*((O.aciklik ?? (yaz?7.65:7.96))*v-(O.altKapak ?? 3.8));
        const y=(gy+h)/1000;
        // Kapak kenarı ve göz bebeği farklı hızlarda kayarken yüzün önünde kalır.
        const bombe=genislik*(.62+.58*Math.sin(v*Math.PI));
        const z0=zBul(x,y);
        const z=Math.max(z0,zBul(x-.00065,y)-.00016,zBul(x+.00065,y)-.00016,
          zBul(x,y+.00065)-.00016,zBul(x,y-.00065)-.00016)+(bombe+.51)/1000;
        const renk=gozRengi(dx+yon*.38,h,v,u,O);
        const id=nokta([x,y,z],renk,agirlik,birim(dx/17,h/14,1));
        IK[id].goz={dx,h,bombe,yon};
        s.push(id);
      }
      return s;
    },mobil?32:48,IU);
  }
}
