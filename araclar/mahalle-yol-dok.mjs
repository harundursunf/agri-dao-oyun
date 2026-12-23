// 3. adım. node araclar/mahalle-yol-dok.mjs <mahalle adı> ciktilar/mahalle/<ad>/yollar.json <haric mahalle dosyası> : düzeltilecek yolların bugünkü hâli
import fs from 'node:fs';const M=await import('../ornek/mahalle.js'),oku=f=>JSON.parse(fs.readFileSync(new URL('../ornek/veri/'+f,import.meta.url),'utf8'));
const [ad,cik,haric='']=process.argv.slice(2),ham=oku('sehir.json').yollar,s={yollar:structuredClone(ham)},sin=oku('mahalle/sinirlar.json').sinirlar;
M.yollariDuzelt(s,M.MAHALLELER.filter(q=>q!==haric).map(q=>oku(`mahalle/${q}.json`)));const h=ad[0]==='@'?(await import(`./mahalle-el/${ad.slice(1)}.mjs`)).SINIR:sin.find(q=>q.ad===ad).p; // '@dosya': sınır mahalle-el/<dosya>.mjs'deki SINIR (parça parça yapılan mahalle; mahalle-kirp gerekmez)
const o=[];s.yollar.forEach((y,i)=>{let ic=0;for(let k=0;k<y.p.length;k+=2)if(M.icindeMi(y.p[k],y.p[k+1],h))ic++;const e=i<ham.length?ham[i].p:null;o.push({i,s:y.s,g:y.g,ad:y.ad||'',ty:y.ty?1:0,sabit:y.sabit?1:0,ek:e?0:1,ic:y.kaldir?0:ic/(y.p.length/2),eski:e?[e[0],e[1],e.at(-2),e.at(-1)]:null,p:y.p})});
fs.writeFileSync(cik,JSON.stringify({sinir:h,yollar:o}));console.log(o.length,'yol,',o.filter(q=>q.ic>0).length,'içeride');
