// İnsan ve hayvanla çarpışma: araba içlerinden geçmez, yürüyen oyuncu da geçmez. Araba yaklaşınca önündeki canlı yana kaçar; kaçamazsa araba durur.
// Kimseye zarar gelmez: değen canlı yana itilir, araba hız keser, oyuncuya uyarı yazısı çıkar.
//   canliKaynagiEkle(fn): fn(x, z, R, cb) çevredeki her canlı için cb(cx, cz, r, it, hafif) çağırır; silmek için dönen işlevi çağır.
//     r: yarıçap · it(dx, dz, temas): canlıyı o kadar kaydırmayı dener, kaydırabildiyse true (null: yerinden oynamaz; temas: araba değdi, itiliyor; ağır hayvan itilmez, false döner) · hafif: tavuk, kedi (araba yavaşlamaz)
//   canliArabaCoz(surus, dt, olay): etkin arabanın çevresi; olay(hız) 2,5 sn'de en çok bir kez, hızlı değince
//   canliIt(x, z, r) → [x, z] | null: yürüyen oyuncu canlıya girdiyse çıkacağı yer
const kaynaklar = new Set();
export function canliKaynagiEkle(fn) { kaynaklar.add(fn); return () => kaynaklar.delete(fn); }

let bekle = 0;
export function canliArabaCoz(s, dt, olay) {
  bekle = Math.max(0, bekle - dt); if (!kaynaklar.size) return;
  const fx = Math.sin(s.yon), fz = Math.cos(s.yon), B = s.oz?.burun ?? 2.15, E = s.oz?.yariEn ?? 0.8; let vur = 0;
  const cb = (cx, cz, r, it, hafif) => {
    const yis = s.hiz < 0 ? -1 : 1, v = Math.abs(s.hiz); let dx = cx - s.x, dz = cz - s.z, on = (dx * fx + dz * fz) * yis, yn = dx * fz - dz * fx; // yn > 0: arabanın solunda
    // önünde: yana kaç (araba durmuşsa yalnız burnunun dibindeki ağır ağır çekilir)
    if (it && on > 0 && Math.abs(yn) < E + r + 0.7 && on < (v > 1 ? B + 2 + v * 1.1 : B + r + 1)) {
      const a = (v > 1 ? Math.min(4.6, 2.4 + v * 0.2) : 0.8) * dt, y = yn >= 0 ? 1 : -1;
      if (it(fz * y * a, -fx * y * a)) yn += y * a; else if (Math.abs(yn) < 0.5 && it(-fz * y * a, fx * y * a)) yn -= y * a;
    }
    const gir = E + r - Math.abs(yn); if (gir <= 0 || Math.abs(on) >= B + r) return;
    const y = yn >= 0 ? 1 : -1, yana = !!it && gir < 0.75 && it(fz * y * gir, -fx * y * gir, true); // gövdenin altında kalmaz
    if (hafif) return;
    if (v > 1.5 && on > -B) vur = Math.max(vur, v);
    if (on <= 0) return; // arkada ya da yanda kaldı
    if (yana) { s.hiz *= Math.exp(-7 * dt); return; }
    s.hiz = 0; s.yanalHiz = 0; const geri = Math.min(0.5, B + r - on); s.x -= fx * yis * geri; s.z -= fz * yis * geri; // önü kapalı: burnu değince durur
  };
  for (const k of kaynaklar) k(s.x, s.z, 26, cb);
  if (vur && !bekle) { bekle = 2.5; olay?.(vur); }
}

const _p = [0, 0];
export function canliIt(x, z, r) {
  let oldu = false; _p[0] = x; _p[1] = z;
  const cb = (cx, cz, cr) => { const dx = _p[0] - cx, dz = _p[1] - cz, m = Math.hypot(dx, dz), n = r + cr; if (m >= n) return; const k = m > 0.01 ? (n - m) / m : 0; if (k) { _p[0] += dx * k; _p[1] += dz * k; } else _p[0] += n; oldu = true; };
  for (const k of kaynaklar) k(x, z, 3, cb);
  return oldu ? _p : null;
}
