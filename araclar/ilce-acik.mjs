// Menüyü gerçekten açan denemeler (navigator.webdriver kapatılır) için: sekiz ilçe de açık sayılır, "Oyun nereden başlasın?" sorulmaz (ornek/ilce-kilit.js).
//   import { hepsiAcik } from './ilce-acik.mjs';   await baglam.addInitScript(hepsiAcik);
// Sorunun ve kilidin kendi denemeleri: ilk-soru-dene.mjs (tarayıcı), ilce-kilit-dene.mjs (tarayıcısız).
export const hepsiAcik = () => { try { if (!localStorage.getItem('agrida_ilceler_v1')) localStorage.setItem('agrida_ilceler_v1', JSON.stringify({ surum: 1, bas: 'dogubayazit', acik: ['dogubayazit', 'merkez', 'diyadin', 'taslicay', 'eleskirt', 'hamur', 'tutak', 'patnos'] })); } catch {} };
