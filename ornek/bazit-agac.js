// Doğubayazıt: uydudan ağaç sanılmış gölge, çimen, enkaz ve dere otları (veri/bazit-agac.bin; araclar/bazit-agac.py ölçer). Kasaba videolardakinin 2–3 katı ağaçlık
// görünüyordu; sahte olanlar çıkar, gerçek ağaçların yeri ve boyu değişmez.   agacEle(sehir, bayt) → çıkan ağaç sayısı (mahalle.js'ten hemen sonra, ornek.js)
export function agacEle(sehir, bayt) {
  if (!bayt || !sehir.mahalleAgac || String.fromCharCode(...bayt.subarray(0, 4)) !== 'AGC1') return 0;
  const n = new DataView(bayt.buffer, bayt.byteOffset).getUint32(4, true), sil = new Set(); let o = 8, k = 0;
  for (let i = 0; i < n; i++) { let d = 0, s = 1, b; do { b = bayt[o++]; d += (b & 127) * s; s *= 128; } while (b & 128); k += d; sil.add(k); }
  const once = sehir.mahalleAgac.length;
  sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => a[4] /* refüj ağacı */ || !sil.has(Math.floor((a[0] + 10200) * 2 + 0.5) * 40000 + Math.floor((a[1] + 7200) * 2 + 0.5)));
  return once - sehir.mahalleAgac.length;
}
