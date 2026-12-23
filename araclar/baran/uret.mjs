// Depo kökünde: node araclar/baran/uret.mjs
import {kemik,yaz} from './atolye.mjs';
import {giysi} from './giysi.mjs';
import {portre} from './portre.mjs';
import {sacKur} from './sac.mjs';
import {sahne} from './vitrin.mjs';
import fs from 'node:fs';
const dik=process.argv.includes('--dik');
const capraz=process.argv.includes('--deri');
const dizin=dik?'ciktilar/baran-03':capraz?'ciktilar/baran-deri':'ciktilar/baran';
fs.mkdirSync(dizin,{recursive:true});
kemik('Root',null,[0,0,0]);
kemik('pelvis','Root',[0,949,0]);
kemik('spine_01','pelvis',[0,1040,-12]);
kemik('spine_02','spine_01',[0,1135,-12]);
kemik('spine_03','spine_02',[0,1250,-10]);
kemik('neck_01','spine_03',[0,1458,12]);
kemik('head','neck_01',[0,1550,42]);
await portre(capraz||dik,dik);
if(capraz||dik){
  const {kisaSac}=await import('./kisa-sac.mjs');
  const {deriKur}=await import('./deri.mjs');
  await kisaSac(dik);
  await deriKur(dik);
}else{
  await sacKur();
  await giysi();
}
await yaz(dizin+'/Baran.glb',capraz,dik);
sahne(dizin,capraz||dik,dik);
