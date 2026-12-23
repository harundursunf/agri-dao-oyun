import fs from 'node:fs';
// Tek dosya: model ve three.js modülleri sayfaya gömülür. İnternet ve sunucu gerekmez.
export function sahne(yer,deri=false,dik=false){
  const oku=ad=>fs.readFileSync('ornek/lib/'+ad,'utf8');
  const kaynak={};
  for(const [isim,dosya] of Object.entries({
    cekirdek:'three.core.js',three:'three.module.js',yukle:'jsm/loaders/GLTFLoader.js',
    geometri:'jsm/utils/BufferGeometryUtils.js',iskelet:'jsm/utils/SkeletonUtils.js',
    kumanda:'jsm/controls/OrbitControls.js',oda:'jsm/environments/RoomEnvironment.js'
  })){
    kaynak[isim]=oku(dosya).replaceAll("'./three.core.js'","'cekirdek'").replaceAll("'../utils/BufferGeometryUtils.js'","'geometri'").replaceAll("'../utils/SkeletonUtils.js'","'iskelet'");
  }
  const moduller=JSON.stringify(kaynak).replaceAll('<','\\u003c');
  const veri=fs.readFileSync(yer+'/Baran.glb').toString('base64');
  const sayfa=fs.readFileSync(new URL('./vitrin.html',import.meta.url),'utf8')
    .replace('const dik=false;', 'const dik='+dik+';')
    .replace('const deri=false;', 'const deri='+deri+';')
    .replace('MODULLER_BURADA',()=>moduller).replace('MODEL_BURADA',()=>veri).replace('LISANS_BURADA',()=>oku('three-LICENSE'));
  fs.writeFileSync(yer+'/Baran.html',sayfa);
}
