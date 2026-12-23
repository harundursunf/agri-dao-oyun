// Karın fotoğraf dokusu ve rengi (stiller/ortak.js ile dag-yerleri.js kullanır). Buraya içe aktarma ekleme: 'three' adını yalnız tarayıcı çözer.
export const KAR_RENK_GLSL = `vec3 kisKarRengi(vec2 p) {
  float parlaklik = 0.55;
  if (uKarFotoVar > 0.5) {
    vec3 kf = texture2D(tKarFoto, p / 2.7).rgb * 0.6 + texture2D(tKarFoto, p / 9.3 + vec2(0.37, 0.71)).rgb * 0.4;
    parlaklik = dot(kf, vec3(0.299, 0.587, 0.114)) * 1.42;
  }
  return vec3(1.0, 0.995, 0.985) * parlaklik;
}`;
export const KAR_FOTO = (globalThis.__agridaKarFoto ??= {
  renk: { value: null },
  normal: { value: null },
  var: { value: 0 },
});
