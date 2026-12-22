// 4. adım. node araclar/mahalle-bina-dok.mjs <mahalle adı> ciktilar/mahalle/<ad>/ms.json <haric dosya> : bitmiş adaların dışında kalan Microsoft/OSM tabanları (dünya koordinatı) + bitmiş alanlar
import fs from 'node:fs';const M=await import('../ornek/mahalle.js'),oku=f=>JSON.parse(fs.readFileSync(new URL('../ornek/veri/'+f,import.meta.url),'utf8'));
const [ad,cik,haric='']=process.argv.slice(2),ham=oku('sehir.json'),h=oku('mahalle/sinirlar.json').sinirlar.find(q=>q.ad===ad).p,P=M.MAHALLELER.filter(q=>q!==haric).map(q=>oku(`mahalle/${q}.json`));
const alan=P.flatMap(m=>(m.parcalar??[]).filter(p=>p.durum==='tamam').map(p=>M.alanHalka(p))),orta=p=>{let x=0,z=0;for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1]}return[x/(p.length/2),z/(p.length/2)]};
const o=[];ham.binalar.forEach((b,i)=>{if(!/^[mo]/.test(b.id))return;const c=orta(b.p);if(!M.icindeMi(...c,h)||alan.some(q=>M.icindeMi(...c,q)))return;o.push({id:b.id,p:b.p,kat:b.kat,tarihi:b.tarihi,ad:b.ad})});
fs.writeFileSync(cik,JSON.stringify({sinir:h,alan,binalar:o}));console.log(o.length,'bina',alan.length,'bitmiş alan',o.filter(q=>q.id[0]==='o').map(q=>q.id+' '+(q.ad??'')+' '+(q.tarihi??'')).join(' | '));
