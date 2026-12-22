import {chromium} from 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
const ad=process.argv[2]||'sonra',PORT=8174,url='http://127.0.0.1:'+PORT;
const klasor='ciktilar/traktor/';
fs.mkdirSync(klasor,{recursive:true});
const sunucu=spawn(process.execPath,['ornek/sunucu.mjs'],{env:{...process.env,PORT:String(PORT)},stdio:'ignore'});
let b;
try{
  b=await chromium.launch({channel:'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  const s=await b.newPage({viewport:{width:1040,height:620}});
  s.on('pageerror',e=>{console.log(e.message.slice(0,300));process.exitCode=1});
  s.on('response',r=>{if(r.status()===404)console.log('Bulunamadı',new URL(r.url()).pathname)});
  s.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text())||/kurulamadı/.test(m.text())){console.log(m.text().slice(-800));process.exitCode=1}});
  await s.goto(url+'/?'+(process.argv[3]||'mevsim=kis&saat=13'));
  await s.waitForFunction(()=>window.__oyun&&window.__garaj,null,{timeout:120000});
  await s.locator('button',{hasText:/Oyna/i}).first().click({force:true});
  await s.waitForTimeout(1100);
  await s.evaluate(()=>__oyun.koyYukle());
  console.log(await s.evaluate(()=>{
    if(!__garaj.aracUygula('traktor'))throw Error('Traktör yok');
    const p=__oyun.koyGit('Karabulak','arac');
    const q=__koyler.yolBul(p.x,p.z,24);
    if(!q)return p;
    const l=q.yol.n;let i=0;
    for(let j=1;j<l.length;j++)if(Math.hypot(l[j][0]-p.x,l[j][1]-p.z)<Math.hypot(l[i][0]-p.x,l[i][1]-p.z))i=j;
    i=Math.max(0,Math.min(l.length-2,i+(i>l.length/2?-5:5)));
    const [x,z]=l[i],yon=Math.atan2(l[i+1][0]-x,l[i+1][1]-z);
    __oyun.testGit(x,z,'arac',yon);
    return [q.yol.yuzey,x,z,yon,__araba.tur];
  }));
  await s.waitForTimeout(3000);
  const cek=async kare=>s.screenshot({path:klasor+ad+'-'+kare+'.jpg',quality:90});
  await cek('dur');
  await s.keyboard.down('w');await s.waitForTimeout(2450);await s.keyboard.up('w');
  console.log(await s.evaluate(()=>[__surus.hiz,__surus.zeminTur,__araba.model.kir?.value,__araba.model.kar?.value]));
  await cek('sur');
  if(ad!=='once'){
    if(ad==='sonra'||ad.startsWith('oluk')){
      await s.evaluate(()=>__hava.ayarla('yagmur',{aninda:true,mevsim:'yaz',otomatik:false}));
      await s.keyboard.down('w');await s.waitForTimeout(3400);await s.keyboard.up('w');
      console.log(await s.evaluate(()=>[__surus.hiz,__surus.zeminTur,__araba.model.kir?.value,__araba.model.kar?.value]));
      await cek('camur');
    }
    await s.evaluate(()=>__araba.model.romorkAyarla(true));
    for(let i=0;i<3;i++){await s.keyboard.press('c',{delay:150});await s.waitForTimeout(250)}
    await s.waitForTimeout(900);await cek('ic');
    await s.keyboard.press('c',{delay:180});
    await s.waitForTimeout(800);
    console.log(await s.evaluate(()=>[__araba.model.romorkAcikMi(),__garaj.aracUygula('sedan')]));
    await s.waitForTimeout(750);
    await s.evaluate(()=>__oyun.testGit(__surus.x+2,__surus.z,'yaya',__surus.yon));
    await s.waitForTimeout(600);
  }
}finally{await b?.close();sunucu.kill()}
