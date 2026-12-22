// Üretilen çevrimdışı sayfada yalnız istenen açıları denetle.
import {chromium} from 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const tar=await chromium.launch({channel:'msedge',args:['--ignore-gpu-blocklist']});
const deri=process.argv.includes('--deri');
const dik=process.argv.includes('--dik');
const yer=dik?'ciktilar/baran-03/':deri?'ciktilar/baran-deri/':'ciktilar/baran/';
try{
  const s=await tar.newPage();
  const hatalar=[];
  s.on('pageerror',e=>hatalar.push(e.message));
  s.on('pageerror',e=>console.error(e.message));s.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))});
  await s.goto(pathToFileURL(yer+'Baran.html').href+'?cekim');
  await s.waitForFunction(()=>window.hazir,null,{timeout:18000});
  const acilar={goz:[.31,1.61,1.02,680,680,2.39],yuz:[.32,1.618,.978,864,864],on:[.07,.897,4.66,720,1350],yan:[1.51,1.604,1.07,760,850],arka:[3.03,.897,4.66,720,1350],portre:[.42,1.47,1.77,1296,1536],capraz:[.71,.897,4.66,720,1350]};
  if(deri)Object.assign(acilar,{capraz:[.707,.891,4.55,820,1365],yuz:[.712,1.643,1.057,872,872],portre:[.749,1.399,2.06,1140,1300],yan:[1.52,.881,4.69,810,1320],goz:[.712,1.643,1.057,660,660,2.39]});
  if(dik)Object.assign(acilar,{on:[0,.9,4.66,1110,1410],arka:[Math.PI,.9,4.66,1110,1410],yan:[1.571,.9,4.66,720,1410],capraz:[.55,.9,4.66,1060,1410],yuz:[.16,1.635,.967,970,970],portre:[.34,1.46,1.87,1230,1300],goz:[.16,1.635,.967,680,680,2.39]});
  for(const ad of process.argv.slice(2).filter(n=>!n.startsWith('--'))){
    if(ad==='dene'){
      await s.goto(pathToFileURL(yer+'Baran.html').href);
      await s.waitForFunction(()=>window.hazir&&window.bilgi().sure>0);
      const ilk=await s.evaluate(()=>window.bilgi());
      for(const [i,etiket] of ['Portre','Arka','Tam boy','Döndür'].entries()){
        const btn=s.getByRole('button',{name:etiket});await btn.click();
        await s.waitForTimeout(220);
        const b=await s.evaluate(()=>window.bilgi());
        if(await btn.getAttribute('aria-pressed')!=='true'||b.sure<=ilk.sure||b.ucgen<1000||
          (i===0&&b.aci[2]>2)||(i===1&&b.aci[2]>0)||(i===2&&b.aci[2]<3)||(i===3&&!b.donus))
          throw Error(etiket+' çalışmadı');
        console.log(etiket,'tamam');
      }
      continue;
    }
    const veri=ad==='Baran'?await s.evaluate(()=>window.dortlu()):await s.evaluate(a=>window.cekim(...a),acilar[ad]);
    const b=Buffer.from(veri.split(',')[1],'base64');fs.writeFileSync(yer+ad+'.png',b);console.log(ad,b.length);
  }
  if(hatalar.length)throw Error(hatalar.join(', '));
}finally{await tar.close()}
