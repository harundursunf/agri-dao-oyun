// Her karede yinelenen ses ayarları (motor perdesi, yol uğultusu, rüzgâr…) buradan geçer.
// Tarayıcı setTargetAtTime emirlerini bir listede tutar ve yenisini eklerken listeyi baştan gezer; eskileri yalnız ses işlenirken siler.
// Ses uyurken (arama, uygulama değiştirme, iPhone'da kesinti) liste hiç boşalmıyordu: araba yerinde dururken kare başına yük
// 10 dakikada 3 ms'den 37 ms'ye çıkıyordu. Bu yüzden değişmeyen değer gönderilmez; ses uyurken yalnız son değer saklanır,
// uyanınca bir kez gönderilir (o sırada susturulan ses açık kalmasın).
export function sesAyarKur(baglam) {
  const son = new WeakMap(), bekleyen = new Map(), dinlenen = new WeakSet();
  const bosalt = (ac) => { if (ac.state !== 'running') return; for (const [p, q] of bekleyen) if (q.ac === ac) { p.setTargetAtTime(q.v, ac.currentTime, q.sure); bekleyen.delete(p); } };
  return (p, v, t, sure) => {
    const o = son.get(p); if (o !== undefined && Math.abs(v - o) <= Math.abs(o) * 0.002 + 1e-6) return; // binde iki: perdede ~3 sent, seste ~0,02 dB, duyulmaz
    son.set(p, v); const ac = baglam();
    if ((ac.state ?? 'running') === 'running') { bekleyen.delete(p); p.setTargetAtTime(v, t, sure); return; }
    if (!dinlenen.has(ac)) { dinlenen.add(ac); ac.addEventListener('statechange', () => bosalt(ac)); }
    bekleyen.set(p, { ac, v, sure });
  };
}
