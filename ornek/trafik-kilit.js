// Oyuncunun arabası ile trafik aracı birbirini beklerken kilitlenmesin (trafik.js ve kir-trafik.js ortak; saf hesap, Node'da da çalışır).
// Trafik aracı önünde oyuncuyu görünce durur; oyuncunun arkası da kapalıysa (direk, duvar) ikisi de çıkamıyordu.
//   kilitMi(a, c, hiz, dt) → true: bu araç başka yere gitsin. a: trafik aracı, c: kutuCakisma sonucu (değmiyorsa null), hiz: oyuncunun hızı
//   uzaklasir(a, x, z, yariBoy) → R ile yola dönülen yerde duran araç mı
const DERIN = 0.35, IC_ICE = 1; // iki aracın arasında kalınca ikisi de geri itiyordu: bu kadar (m) iç içe, bu kadar (sn) sürerse
const DAYALI = 2.5; // oyuncu gaza basıp araca toplam bu kadar (sn) dayanırsa. Ayrılınca yavaş iner: ileri geri deneyen oyuncu hep değmiyor
const CABA = 0.003; // çarpıp gazı bırakan oyuncunun hızı 0'dır: sayaç işlemez, araç yerinde kalır. Yokuşta, çamurda gaz bir karede çok az hız verir
const INIS = 0.05; // yokuşta araba her denemede geri kayar, değme kısa sürer
export function kilitMi(a, c, hiz, dt) {
  a.sikis = c && c.d > DERIN ? (a.sikis ?? 0) + dt : 0;
  a.dayali = c && Math.abs(hiz) > CABA ? (a.dayali ?? 0) + dt : Math.max(0, (a.dayali ?? 0) - dt * INIS);
  if (a.sikis <= IC_ICE && a.dayali <= DAYALI) return false;
  a.sikis = a.dayali = 0; return true;
}
export const uzaklasir = (a, x, z, yariBoy = 2.5) => Math.hypot(a.x - x, a.z - z) < 6 + yariBoy;
