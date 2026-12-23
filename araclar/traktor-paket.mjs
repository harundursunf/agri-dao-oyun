// Çevrimdışı önizleme için modülleri ve kullanılan varlıkları tek dosyaya koy.
import fs from 'node:fs';
import {traktor} from '../ornek/traktor-model.js';
import {yol,yukseklik,derinlik} from '../ornek/traktor-arazi.js';

const oku=f=>fs.readFileSync('ornek/'+f,'utf8');
const veri=(tip,b)=>'data:'+tip+';base64,'+Buffer.from(b).toString('base64');
const varlik={},imports={};
for(const ad of ['gok_gunduz','kar_renk','camur_renk','cayir_renk','kaya_renk','camur_normal','kar_normal','cali_kuru_1.png','dal_ladin_1.png','dal_ladin_2.png','dal_ladin_3.png','dizel_rolanti','dizel_yuksek','orman_ruzgar','camur_vicik_1']){
  const ses=/dizel|orman|vicik/.test(ad),png=ad.endsWith('png');
  const f=ses?'ses/'+ad+'.mp3':'doku/'+ad+(png?'':'.jpg');
  varlik[f]=veri(ses?'audio/mpeg':png?'image/png':'image/jpeg',fs.readFileSync('ornek/varlik/'+f));
}
for(const f of ['lib/three.core.js','lib/three.module.js','av-agac.js','av-agac-kart.js','varlik.js','traktor-model.js','traktor-arazi.js','traktor.js']){
  const kod=oku(f).replaceAll("from './","from '").replace("new URL('./varlik/', import.meta.url).href","''")
    .replace("KOK + 'doku/' + adlar[0]","window.varlik['doku/'+adlar[0]]")
    .replace("new Audio('./varlik/ses/'+ad+'.mp3')","new Audio(window.varlik['ses/'+ad+'.mp3'])");
  imports[f.replace('lib/three.core','three.core')]=veri('text/javascript',kod);
}
for(const mobil of [false,true]){
  let c=0,u=0;
  traktor(mobil).kok.traverse(o=>{if(o.isMesh){c++;u+=o.geometry.attributes.position.count/3}});
  if(c>12||mobil&&u>40000)throw Error('Bütçe aşıldı');
  console.log({mobil,c,u});
}
for(let z=-140;z<250;z+=.1){
  const x=yol(z),d=derinlik(x,z);
  if(!(d>=0&&d<=1&&Number.isFinite(yukseklik(x,z))))throw Error('Zemin');
}
fs.mkdirSync('ciktilar/traktor',{recursive:true});
fs.writeFileSync('ciktilar/traktor/Dag-Hatti.html',oku('traktor.html').replace('<script type="module" src="./traktor.js"></script>',()=>`<script>window.varlik=${JSON.stringify(varlik)}</script>
<script type="importmap">${JSON.stringify({imports})}</script><script type="module">import 'traktor.js'</script>
<!-- ${oku('lib/three-LICENSE')} -->`));
