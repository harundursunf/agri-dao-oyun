// Örnek sahne kabuğu (ornek-sahne.html): görüntüleyici, ton eşleme, gölgeler; sahne modülü (yol.js / ev.js) kurar.
// Deneme betiği: araclar/ornek-dene.mjs → window.__ciz(gorunus) ve window.__hazir.
import * as THREE from 'three';

const P = new URLSearchParams(location.search);
const AD = P.get('sahne') ?? 'yol', HAL = P.get('hal') ?? (AD === 'ev' ? 'gunduz' : 'yagmur');
const EN = +(P.get('en') ?? 1280), BOY = +(P.get('boy') ?? 720);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(EN, BOY);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const sahne = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(52, EN / BOY, 0.1, 120000);

const mod = AD === 'ev' ? await import('./ev.js') : await import('./yol.js');
const api = await mod.kur({ sahne, renderer, kamera }, { hal: HAL });
// ortam gölgesi (GTAO; oyunun canlı üslubunda da var): köşe, girinti ve saçak altı temas gölgesi
let composer = null;
if (api.ao && P.get('ao') !== '0') {
  const { EffectComposer } = await import('/lib/jsm/postprocessing/EffectComposer.js');
  const { RenderPass } = await import('/lib/jsm/postprocessing/RenderPass.js');
  const { GTAOPass } = await import('/lib/jsm/postprocessing/GTAOPass.js');
  const { OutputPass } = await import('/lib/jsm/postprocessing/OutputPass.js');
  composer = new EffectComposer(renderer); composer.setSize(EN, BOY);
  composer.addPass(new RenderPass(sahne, kamera));
  const ao = new GTAOPass(sahne, kamera, EN, BOY); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 16 }); ao.blendIntensity = 0.85; composer.addPass(ao);
  composer.addPass(new OutputPass());
}
window.__ciz = (g) => { api.gorunus(g); kamera.updateMatrixWorld(); for (let i = 0; i < 2; i++) composer ? composer.render() : renderer.render(sahne, kamera); return { ...renderer.info.render }; };
window.__hazir = true;
