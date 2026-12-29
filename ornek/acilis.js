// Sayfanın ilk betiği (index.html). Başlangıç ilçesi daha seçilmediyse önce o sorulur, sonra oyun yüklenir: ilce.js açık ilçeyi yüklenirken
// bir kez okur, soru ondan önce gelirse yalnız seçilen ilçe indirilir ve kurulur.
import { basSorulsunMu } from './ilce-kilit.js';

const oyun = () => import('./ornek.js');
if (basSorulsunMu()) import('./bas-soru.js').then((m) => m.basSor()).catch((h) => console.error('ilçe sorusu açılamadı', h)).then(oyun);
else oyun();
