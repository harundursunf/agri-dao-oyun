// Tarayıcısız denemelerde 'three' ve 'three/addons/…' adlarını ornek/lib'e bağlar (oyunda bunu index.html'deki importmap yapar).
//   Betiğin başında: import './ilce-uc.mjs'; ya da: node --import ./araclar/ilce-uc.mjs <betik>
import { registerHooks } from 'node:module';
const LIB = new URL('../ornek/lib/', import.meta.url);
registerHooks({ resolve: (ad, b, sonraki) => (ad === 'three' ? { url: new URL('three.module.js', LIB).href, shortCircuit: true } : ad.startsWith('three/addons/') ? { url: new URL('jsm/' + ad.slice(13), LIB).href, shortCircuit: true } : sonraki(ad, b)) });
