// yolMu kaplamanın dışında 80 cm pay içerir. En çok 60 cm aralıklı
// örnekler arasında 40 cm'lik çarpışma yarı kalınlığı da yola taşmaz.
export function duvariBol(ax, az, bx, bz, yolMu, ciz) {
  const dx = bx - ax, dz = bz - az, boy = Math.hypot(dx, dz);
  if (boy < .6) return;
  const n = Math.ceil(boy / .6);
  let ilk = -1;
  for (let i = 0; i <= n; i++) {
    const bos = !yolMu(ax + dx * i / n, az + dz * i / n);
    if (bos && ilk < 0) ilk = i;
    if (ilk < 0 || (bos && i < n)) continue;
    const son = bos ? i : i - 1;
    if ((son - ilk) * boy / n >= .6) {
      ciz(ax + dx * ilk / n, az + dz * ilk / n, ax + dx * son / n, az + dz * son / n);
    }
    ilk = -1;
  }
}
