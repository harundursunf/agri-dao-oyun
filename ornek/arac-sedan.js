// Eski tip sedan ve taksi (sec.taksi): Lüks GT yönteminde gerçekçi yeniden yapım (Claude-Sedan). Hazır olana dek null → eski model (araclar-modeller.js sedanKur).
// Sözleşme: sedanOlustur(sec, bilgi) → aracModeliOlustur arayüzü (araclar-modeller.js) ya da null (eski model kullanılır).
//   sec: { mobil, renk, ic (false: trafik/galeri sade sürümü), romork, plakaMalzemesi, ... }
export function sedanOlustur(sec = {}, bilgi = {}) { return null; }
