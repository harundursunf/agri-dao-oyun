// Şehirlerarası otobüs: Lüks GT yönteminde gerçekçi yeniden yapım (Gemini, Görev AP). Hazır olana dek null → eski model (otobusKur).
// Sözleşme: otobusOlustur(sec, bilgi) → aracModeliOlustur arayüzü (araclar-modeller.js) ya da null (eski model kullanılır).
//   sec: { mobil, renk, ic (false: trafik/galeri sade sürümü), plakaMalzemesi, ... }
export function otobusOlustur(sec = {}, bilgi = {}) { return null; }
