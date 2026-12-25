// Kısa bir ses penceresinden yaklaşık ağız açıklığı ve dudak biçimi.
// Düşük frekanslar baskınsa dudaklar yuvarlanır, parlak seslerde yayılır.
// Fonem tanımaz. Sessiz aralıkta çene, dişler ve dudaklar dinlenmeye döner.
const sinirla = x => Math.min(1, Math.max(0, x));

export function dudakOlc(tampon, saniye) {
  const hz = tampon.sampleRate, veri = tampon.getChannelData(0);
  // Dudak hareketi sesten biraz önce başlar. Kare hızına bağlı sayaç kullanılmaz.
  const bas = Math.max(0, Math.floor((saniye - 0.018) * hz));
  const son = Math.min(veri.length, Math.floor((saniye + 0.064) * hz));
  const k1 = 1 - Math.exp(-2 * Math.PI * 350 / hz);
  const k2 = 1 - Math.exp(-2 * Math.PI * 1550 / hz);
  let alt = 0, orta = 0, toplam = 0, ince = 0, govde = 0, agirlik = 0;
  for (let i = bas; i < son; i++) {
    const x = veri[i], t = (i - bas) / (son - bas), w = t * (1 - t);
    alt += (x - alt) * k1;
    orta += (x - orta) * k2;
    toplam += w * x * x;
    ince += w * (x - orta) ** 2;
    govde += w * (orta - alt) ** 2;
    agirlik += w;
  }
  const ses = Math.sqrt(toplam / Math.max(1, agirlik));
  const enerji = sinirla((ses - .008) * 8);
  const tiz = ince / (toplam + 1e-8);
  const aciklik = sinirla((govde / (toplam + 1e-8) - .04) * 3.2);
  const acik = Math.sqrt(enerji) * (.24 + .69 * aciklik) * (1 - .7 * sinirla(tiz * 1.6));
  const yuvarla = enerji * sinirla((.105 - tiz) * 13) * (1 - .72 * aciklik);
  const yay = Math.sqrt(enerji) * sinirla((tiz - .08) * 4.8) * .81;
  return { acik, yuvarla, yay };
}
