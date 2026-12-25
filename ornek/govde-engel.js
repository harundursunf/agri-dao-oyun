// Uzun gövdeli ya da hızlı kiplerin (at, katır, eşek, kayakçı) kayaya çarpması. Engeller ctx.engelIt zincirinden gelir: Ağrı Dağı ve Tendürek kayaları, av sahasının gövdeleri.
// Yol kısa adımlara bölünür (hızlı kayakçı kayanın üstünden atlamasın); her adımda gövde boyunca birkaç nokta denetlenir, kayaya giren gövde en kısa yoldan dışarı itilir:
// kayaya yandan değen sıyırıp geçer, önden çarpan durur.
const ADIM = 0.35, SINIR = 0.9, S = { x: 0, z: 0, nx: 0, nz: 0, carpti: false, sinir: false }, I = [0, 0]; // SINIR: bir adımda en çok itilme (m); daha çoğu kayanın öbür yanına atlatırdı

// Gövdenin en derindeki noktası kayanın ne kadar içinde (m); çıkış yönü ve boyu E'ye
const E = [0, 0], derin = (engelIt, x, z, fx, fz, boy, r) => { let en = 0; for (const s of boy) { const px = x + fx * s, pz = z + fz * s, e = engelIt(px, pz, r); if (!e) continue; const u = e[0] - px, v = e[1] - pz, m = Math.hypot(u, v); if (m > en) { en = m; E[0] = u; E[1] = v; } } return en < 1e-4 ? 0 : en; };
// gövdenin kayadan çıkması için gereken kayma I'ya yazılır; iki kaya arasında sıkışıp çıkamıyorsa false
const itme = (engelIt, x, z, fx, fz, boy, r, sinir) => { I[0] = I[1] = 0; for (let t = 0; t < 6; t++) { if (!derin(engelIt, x + I[0], z + I[1], fx, fz, boy, r)) return true; I[0] += E[0]; I[1] += E[1]; if (Math.hypot(I[0], I[1]) > sinir) return false; } return false; };

// (x, z) → (dx, dz) kadar ilerlet. fx, fz: gövdenin baktığı birim yön · boy: gövde boyunca denetim noktaları (ileri +, m) · r: gövdenin yarı eni · olur(x, z): gidilebilir yer mi (bina, harita kenarı)
// Döner (aynı nesne, saklama): x, z yeni yer · carpti, nx, nz: kayadan dışarı birim yön · sinir: olur() izin vermedi
export function govdeIlerle(engelIt, x, z, dx, dz, fx, fz, boy, r, olur) {
  S.carpti = S.sinir = false; S.nx = S.nz = 0; const yol = Math.hypot(dx, dz), n = engelIt ? Math.max(1, Math.ceil(yol / ADIM)) : 1;
  for (let i = 0; i < n; i++) {
    let X = x + dx / n, Z = z + dz / n;
    if (engelIt) {
      if (!itme(engelIt, X, Z, fx, fz, boy, r, SINIR)) { // arası dar: girilmez; ancak derinliği azaltan adıma izin var
        const d = derin(engelIt, x, z, fx, fz, boy, r); if (d > SINIR) { itme(engelIt, x, z, fx, fz, boy, r, 40); X = x + I[0]; Z = z + I[1]; } // kayanın içine konmuş (binilen hayvan, ışınlanma): dışarı alınır
        else if (!yol || derin(engelIt, X, Z, fx, fz, boy, r) >= d) { S.carpti = true; if (yol) { S.nx = -dx / yol; S.nz = -dz / yol; } break; }
      } else if (I[0] || I[1]) { const l = Math.hypot(I[0], I[1]); S.carpti = true; S.nx = I[0] / l; S.nz = I[1] / l; X += I[0]; Z += I[1]; }
      else if (!yol) break;
    } else if (!yol) break;
    if (!olur(X, Z)) { S.sinir = true; break; } x = X; z = Z;
  }
  S.x = x; S.z = z; return S;
}

// Yerinde dönüş: yon → yeni. Dönünce burnu ya da sağrısı iki kaya arasına sıkışacaksa dönmez, eski yön kalır
export function govdeDon(engelIt, x, z, yon, yeni, boy, r) {
  if (!engelIt || yon === yeni) return yeni; const a = Math.sin(yeni), b = Math.cos(yeni); if (itme(engelIt, x, z, a, b, boy, r, SINIR)) return yeni;
  return derin(engelIt, x, z, a, b, boy, r) <= derin(engelIt, x, z, Math.sin(yon), Math.cos(yon), boy, r) ? yeni : yon;
}

// Kayaya ne kadar önden gidiliyor (0: sıyırıyor ya da uzaklaşıyor, 1: tam önden)
export const onden = (fx, fz, nx, nz) => Math.max(0, -(fx * nx + fz * nz));
// Kayanın yanından dolanma: çarpınca bir yana karar verir, temas kesildikten sonra da biraz o yanı tutar (iki kaya arasında sağa sola gidip gelmesin). Döner: yon'a eklenecek yön (+1 sola, −1 sağa). ters: o yana dönülemedi, öbür yanı dene
export const dolanKur = () => { let yan = 0, sure = 0; return { gec(dt) { if (sure > 0 && (sure -= dt) <= 0) yan = 0; }, sec(fx, fz, nx, nz) { if (!yan) yan = fz * nx - fx * nz < 0 ? -1 : 1; sure = 2; return yan; }, birak() { yan = sure = 0; }, ters() { yan = -yan; } }; };
