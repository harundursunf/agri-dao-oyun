import * as T from './lib/three.module.js';
import { traktor } from './traktor-model.js';

function kadranMalzemesi() {
  if (typeof document === 'undefined') return new T.MeshBasicMaterial();
  const cv = document.createElement('canvas');
  cv.width = 540; cv.height = 219;
  const c = cv.getContext('2d');
  c.fillStyle = '#161b20'; c.fillRect(0,0,540,219);
  c.textAlign='center';
  for (const [x,birim,adim] of [[138,'km/sa',10],[402,'dev/dk × 100',5]]) {
    c.strokeStyle='#9ca7b0'; c.lineWidth=4;
    c.beginPath(); c.arc(x,109,99,0,2*Math.PI); c.stroke();
    c.fillStyle='#f5f7fb'; c.font='bold 14px Arial';
    c.fillText(birim,x,148);
    for(let j=0;j<=30;j++){
      const a=j*4.4/30-2.2, sx=Math.sin(a), sy=-Math.cos(a), r=j%5?86:77;
      c.strokeStyle=j>=26?'#ff5e37':'#f5f7fb';
      c.beginPath(); c.moveTo(x+sx*r,109+sy*r); c.lineTo(x+sx*93,109+sy*93); c.stroke();
      if(j%5===0)c.fillText(String(j*adim/5),x+sx*63,114+sy*63);
    }
  }
  const map=new T.CanvasTexture(cv);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map});
}

// Trafikte düşük ayrıntılı model kalır. Oyuncu ve garaj aynı Dağ Hattı ağını kullanır.
export function traktorOlustur(sec = {}, bilgi = {}) {
  if (sec.ic === false) return null;
  const isik = { value: new T.Vector4() }, icBak = { value: 0 };
  const golgeMerkez = { value: new T.Vector3() }, geriVites={value:0};
  let kabin=false, surucu=true;
  const t = traktor(!!sec.mobil, {
    uniforms: { golgeMerkez },
    kod: 'uniform vec3 golgeMerkez; float gorunur(vec3 p){return 1.;}\n',
  }, { isik, icBak, geriVites });
  const grup = t.kok, gov = t.govde.children[0];
  grup.name = 'dag_hatti_traktor';
  grup.traverse(o => {
    if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true;
  });
  gov.onBeforeRender = () => golgeMerkez.value.setFromMatrixPosition(grup.matrixWorld);
  const boya = gov.geometry.attributes.color, k = new T.Color(0xd40d19), indeks = [];
  for (let i = 0; i < boya.count; i++) {
    if (Math.abs(boya.getX(i) - k.r) + Math.abs(boya.getY(i) - k.g) < .0001) indeks.push(i);
  }
  function renkAyarla(css) {
    k.set(!css || css === '#b82924' ? '#d40d19' : css);
    for (const i of indeks) boya.setXYZ(i, k.r, k.g, k.b);
    boya.needsUpdate = true;
  }
  renkAyarla(sec.renk);
  const plaka = new T.Mesh(new T.PlaneGeometry(.5, .13), sec.plakaMalzemesi(sec.plaka || bilgi.varsayilanPlaka));
  plaka.rotation.y = Math.PI;
  plaka.position.set(0, 1.38, -1.795);
  grup.add(plaka);
  const rom = new T.Mesh(sec.traktorRomorkGeometri(!!sec.mobil).geometri(true),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .81 }));
  rom.castShadow = rom.receiveShadow = true;
  rom.visible = !!sec.romork;
  grup.add(rom);
  // Simit, göbek ve kollar aynı yerel eksende döner.
  const kolon = new T.Group(), direksiyon = new T.Group();
  kolon.position.set(0, 2, -.23);
  kolon.rotation.x = .88;
  kolon.add(direksiyon);
  grup.add(kolon);
  const mat = new T.MeshStandardMaterial({ color: 0x24252a });
  direksiyon.add(new T.Mesh(new T.TorusGeometry(.232, .024, 6, 32), mat));
  const kol = new T.Mesh(new T.BoxGeometry(.46,.048,.047),mat);
  direksiyon.add(kol);
  const gosterge = new T.Group();
  gosterge.position.set(0, 2.01, .035);
  gosterge.rotation.x = .46;
  grup.add(gosterge);
  const kadran=new T.Mesh(new T.PlaneGeometry(.54,.219),kadranMalzemesi());
  kadran.rotation.y=Math.PI; kadran.position.z=-.032;
  gosterge.add(kadran);
  const ibre = new T.InstancedMesh(new T.BoxGeometry(.009,.078,.007).translate(0,.039,0),
    new T.MeshBasicMaterial({color:0xff9b38}),2);
  ibre.frustumCulled = false;
  gosterge.add(ibre);
  const matris = new T.Matrix4();
  function ayarla(i, oran) {
    ibre.setMatrixAt(i,matris.makeRotationZ((Math.min(1,oran)-.5)*4.4).setPosition(i ? -.132 : .132,0,-.038));
    ibre.instanceMatrix.needsUpdate = true;
  }
  ayarla(0,0); ayarla(1,0);
  const tk = [t.tekerler[2],t.tekerler[0],t.tekerler[3],t.tekerler[1]];
  for (const a of tk) a.last.userData.yaricap = a.R;
  return {
    grup, direksiyon, kir:t.kir, kar:t.kar,
    tekerler: tk.map(a=>a.last), onlar: tk.slice(0,2).map(a=>a.don),
    tekerNoktalari: tk.map(a=>[a.don.position.x,a.don.position.z]),
    tekerOfsetAyarla(dy) { for(let i=0;i<4;i++) tk[i].don.position.y=tk[i].R+dy[i]; },
    ibreler: { hiz(v){ayarla(0,v/60);}, devir(v){ayarla(1,v/3000);} },
    kabinGoz(v) { return v.set(0,2.49,-.74).applyMatrix4(grup.matrixWorld); },
    icGorunum(acik) { kabin=!!acik; icBak.value = Number(kabin||!surucu); },
    surucuGoster(acik) { surucu=acik; icBak.value=Number(kabin||!surucu); },
    surusAyar: { ...bilgi.surusAyar, aks:2.56, tekerYaricap:.63 },
    farNoktalari:[1,-1].map(s=>({x:.31*s,y:1.52,z:2.31})),
    stopNoktalari:[1,-1].map(s=>({x:1.02*s,y:1.71,z:-2.07})),
    renkAyarla, plakaAyarla(yazi){ plaka.material=sec.plakaMalzemesi(yazi || bilgi.varsayilanPlaka); },
    lambalar({far=0,stop,geri,sinyal,sinyalYanik}={}) {
      const yan = s => sinyalYanik && (sinyal===s || sinyal===2) ? 3.2 : 0;
      isik.value.set(far*1.8,stop?3.2:far?.84:0,yan(1),yan(-1));
      geriVites.value = geri ? 2.6 : 0;
    },
    farlar(acik){ isik.value.x=acik?1.8:0; },
    romorkAyarla(acik){rom.visible=!!acik;}, romorkAcikMi(){return rom.visible;},
  };
}
