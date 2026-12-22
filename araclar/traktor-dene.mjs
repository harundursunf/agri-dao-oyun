import {chromium} from 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs';
import {pathToFileURL} from 'node:url';
const dizin='ciktilar/traktor/';
const b=await chromium.launch({channel:'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
try{
  const mobil=process.argv.includes('--mobil');
  const p=await b.newPage({viewport:mobil?{width:844,height:390}:{width:1040,height:620},hasTouch:mobil,isMobile:mobil,offline:true});
  p.on('pageerror',e=>{process.exitCode=1;console.error(e.message.slice(0,500))});
  p.on('console',m=>{if(m.type()==='error'){process.exitCode=1;console.error(m.text().slice(0,900))}});
  await p.addInitScript(()=>{
    window.kayit=[];
    window.Audio=class extends Audio{constructor(url){super(url);window.kayit.push(this)}};
  });
  await p.goto(pathToFileURL(dizin+'Dag-Hatti.html').href);
  await p.waitForSelector('#bekle',{state:'detached',timeout:12000});
  async function foto(ad){
    await p.waitForTimeout(550);
    console.log(ad,await p.locator('#hiz').textContent());
    await p.screenshot({path:dizin+ad+'.jpg',quality:90});
  }
  await p.click('#ses');
  await p.waitForFunction(()=>window.kayit.length===4&&window.kayit.every(s=>s.currentTime>0));
  await p.click('#ses');console.log('Çevrimdışı ses geçti');
  if(mobil){
    await p.tap('#bahar');
    const g=await p.locator('[data-k=w]').boundingBox();
    const c=await p.context().newCDPSession(p);
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:g.x+10,y:g.y+10}]});
    await p.waitForFunction(()=>Number(document.querySelector('#hiz').textContent)>8);
    await foto('mobil');
    await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
  await foto('kar');
  await p.click('#oto');await p.waitForFunction(()=>Number(document.querySelector('#hiz').textContent)>10);
  await p.click('#bak');await p.click('#bahar');await p.waitForTimeout(1300);await foto('camur');
  await p.click('#sifirla');await p.keyboard.down('w');await p.waitForFunction(()=>Number(document.querySelector('#hiz').textContent)>4);await p.keyboard.up('w');
  await p.keyboard.down('Space');await p.waitForFunction(()=>document.querySelector('#hiz').textContent==='00');console.log('Fren geçti');
  }
}finally{await b.close()}
