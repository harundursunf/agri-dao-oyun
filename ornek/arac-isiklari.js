// Oyuncu aracının lambaları: far kipi (J: oto → kısa → uzun → kapalı), sinyaller (Q sol, E sağ; aynı tuş kapatır; dönüş
// bitince kendiliğinden söner; röle tık takı), stop (frende), geri vites lambası, gece gösterge aydınlatması, korna (B).
// İki paylaşılan SpotLight (ornek.js farIsiklari) sürülen aracın farlarına taşınır; ışık sayısı değişmez (gölgelendiriciler
// yeniden derlenmez). Uzun farda koni daralır, menzil uzar. Model arayüzü (araclar-modeller.js, Gemini):
//   lambalar({ far: 0|1|2, stop, geri, sinyal: -1|0|1, sinyalYanik, ic }), farNoktalari [{x,y,z}]; yoksa farlar(gece) ya da
//   varsayılan far konumları. Göstergede ◀ ▶ sinyal okları ve far simgesi.
const FAR_KIP = ['oto', 'kisa', 'uzun', 'kapali'];
const FAR_AD = { oto: 'Farlar: otomatik', kisa: 'Kısa far', uzun: 'Uzun far', kapali: 'Farlar kapalı' };
const VARSAYILAN_FAR = { varsayilan: [[0.56, 0.74, 2.15], [-0.56, 0.74, 2.15]], arazi: [[0.72, 0.99, 2.7], [-0.72, 0.99, 2.7]], minibus: [[0.72, 0.92, 2.62], [-0.72, 0.92, 2.62]] };
// Gece farı (4x4 dışında bütün araçlar). Far camı 0,6–1,1 m yüksekte: ışık yola neredeyse yatay gelir, güç artınca duvar ve öndeki
// araç patlar, yol karanlık kalır. Bu yüzden gece iki spot farın hizasında 3 m yukarı çıkar (gölge atmazlar, yeri belli olmaz) ve
// aşağı bakar: huzmenin üst kenarı ufkun hemen altında (gerçek kısa far gibi), alt kenarı tamponun önünde; aracın kendisi huzmenin dışında.
// Güç uzaklıkla sönmez: yol 3–20 m arasında gözle seçilir, sonra söner. Dik yüzeye (1 m yükseklikte) düşen ışık kamyonun eski farını geçmez. Ölçüm: araclar/far-olc.mjs
const GECE_ACI = 38 * Math.PI / 180, GECE_EGIM = 38.4 * Math.PI / 180; // koninin yarı açısı; eksenin aşağı eğimi (aradaki fark: üst kenar ufkun ne kadar altında)
const GECE_FAR = { yuk: 3, kisa: { guc: 2.5, pen: 0.42, menzil: 85 }, uzun: { guc: 3.05, pen: 0.3, menzil: 150 } };

export function aracIsiklariKur(ctx, { farlar = [], bildir = () => {} } = {}) {
  let farKip = 'oto', sinyal = 0, sinyalT = 0, sinyalYanik = false, donusBirikim = 0, surulen = null, buKare = false, uzunEtkin = false;
  const hud = document.createElement('span');
  hud.id = 'lambaHud';
  Object.assign(hud.style, { display: 'none', gap: '4px', alignItems: 'center', marginLeft: '6px', font: '800 13px system-ui, sans-serif' });
  hud.innerHTML = '<span data-s="-1">◀</span><span data-f>●</span><span data-s="1">▶</span>';
  document.getElementById('gosterge')?.prepend(hud);
  const [okSol, farIsaret, okSag] = hud.children;
  let sonHud = 'none', sonSol = '', sonSag = '', sonFarR = '', sonTitle = '';

  // led: tavan LED barı açık (yalnız 4x4). Yeni ışık eklenmez (ışık sayısı değişirse bütün gölgelendiriciler yeniden derlenir):
  // iki paylaşılan spot bara doğru yükselir, koni genişler, menzil ve güç artar (yakın çevre ve uzak birlikte aydınlanır)
  // spot: { sonum, kisa, uzun, led } isteğe bağlı güç ayarı (4x4: ışık uzaklıkla daha yavaş söner; kar tarlasında yalnız
  // burnun dibi değil, ilerisi ve karşıdaki ağaç/ev de aydınlanır). led alanı olan (4x4) her saatte
  // bu ayarda kalır; ötekiler gece GECE_FAR'a geçer, gündüz elle yakılırsa bu ayar ya da eski değerler sürer.
  let ledAcik = false, ledY = null, spot = null;
  const yuva = farlar.map((f) => ({ p: f.position.clone(), h: f.target.position.clone() })); // farın araçtaki gerçek yeri ve hedefi (gündüz düzeni)
  function farlariTasi(grup, model, tur, noktalar) {
    if (!farlar.length || !grup) return;
    let n = noktalar ?? model?.farNoktalari?.map((p) => [p.x, p.y, p.z]);
    if (!n && model?.surusAyar) { const a = model.surusAyar, z = (a.aks ?? 2.6) / 2 + 0.85, y = 0.55 + (a.yerdenYukseklik ?? 0.2) * 1.2; n = [[0.62, y, z], [-0.62, y, z]]; }
    n ??= VARSAYILAN_FAR[tur] ?? VARSAYILAN_FAR.varsayilan;
    farlar.forEach((f, i) => {
      const [x, y, z] = n[Math.min(i, n.length - 1)];
      if (f.parent !== grup) { grup.add(f); grup.add(f.target); }
      const yL = ledAcik && ledY !== null ? y + (ledY - y) * 0.7 : y;
      f.position.set(x, yL, z);
      f.target.position.set(x * (ledAcik ? 1.1 : 0.6), yL - (ledAcik ? 1.3 : 0.55), z + (ledAcik ? 46 : uzunEtkin ? 60 : 22));
      yuva[i].p.copy(f.position); yuva[i].h.copy(f.target.position);
    });
  }
  function spotAyarla(gece, acik, uzun) {
    // k: 0 gündüz düzeni, 1 gece düzeni (farlar kendiliğinden gece 0,2'de yanar: o an tam gece düzeni)
    const k = ledAcik || spot?.led ? 0 : Math.min(1, gece / 0.2), ara = (a, b) => a + (b - a) * k, G = uzun ? GECE_FAR.uzun : GECE_FAR.kisa;
    farlar.forEach((f, i) => {
      f.visible = acik;
      if (!acik) return;
      const guc = (uzun ? spot?.uzun ?? 120 : spot?.kisa ?? 65) + (ledAcik ? spot?.led ?? 170 : 0), { p, h } = yuva[i];
      f.intensity = guc * (G.guc / guc) ** k * Math.max(0.35, gece); // güç oranla geçer: sönüm değişirken ara değerler patlamasın
      f.decay = ara(spot?.sonum ?? 2, 0);
      f.distance = ara(ledAcik ? 200 : uzun ? 150 : spot ? 85 : 60, G.menzil);
      f.angle = ara(ledAcik ? Math.PI / 3.6 : uzun ? Math.PI / 7.5 : Math.PI / 4.8, GECE_ACI);
      f.penumbra = ara(ledAcik ? 0.6 : uzun ? 0.35 : 0.45, G.pen);
      f.position.set(p.x, ara(p.y, GECE_FAR.yuk), p.z);
      f.target.position.set(ara(h.x, p.x), ara(h.y, GECE_FAR.yuk - 20 * Math.sin(GECE_EGIM)), ara(h.z, p.z + 20 * Math.cos(GECE_EGIM)));
    });
  }

  return {
    get farKip() { return farKip; },
    get sinyal() { return sinyal; },
    // sürülen araç her karede çağırır: tuşlar, sinyal, lambalar, farların konumu
    surus(dt, { s, model, grup, tur = 'varsayilan', farNoktalari = null, ledBar = false, spot: spotAyar = null }) {
      spot = spotAyar;
      buKare = true;
      const g = ctx.girdi, gece = ctx.o?.zaman?.gece ?? 0;
      if (g.tusuAldi('KeyJ')) { farKip = FAR_KIP[(FAR_KIP.indexOf(farKip) + 1) % FAR_KIP.length]; bildir(FAR_AD[farKip]); }
      if (g.tusuAldi('KeyQ')) { sinyal = sinyal === 1 ? 0 : 1; sinyalT = 0; donusBirikim = 0; }  // sol (+): araç yerelinde +x sol
      if (g.tusuAldi('KeyE')) { sinyal = sinyal === -1 ? 0 : -1; sinyalT = 0; donusBirikim = 0; }
      ctx.ses.korna?.(!!g.basili.KeyB);
      // sinyal: 1,5 Hz; dönüş yapıldıktan sonra direksiyon düzelince kendiliğinden söner
      if (sinyal) {
        sinyalT += dt;
        const yanik = sinyalT % 0.68 < 0.36;
        if (yanik !== sinyalYanik) { sinyalYanik = yanik; ctx.ses.sinyalTik?.(yanik); }
        const donus = (s.yawHiz ?? 0) * dt * Math.sign(sinyal);
        if (donus > 0) donusBirikim += donus;
        if (donusBirikim > 0.9 && Math.abs(s.dir ?? 0) < 0.04) { sinyal = 0; sinyalYanik = false; }
      } else sinyalYanik = false;
      const otoAcik = gece > 0.2, farAcik = farKip === 'kisa' || farKip === 'uzun' || (farKip === 'oto' && otoAcik);
      const uzunOnce = uzunEtkin, led = !!ledBar && !!model?.ledBarNokta;
      uzunEtkin = farKip === 'uzun';
      if (surulen !== grup || led !== ledAcik || uzunOnce !== uzunEtkin) { surulen = grup; ledAcik = led; ledY = led ? model.ledBarNokta.y : null; farlariTasi(grup, model, tur, farNoktalari); }
      spotAyarla(gece, farAcik || led, uzunEtkin);
      const durum = { far: farAcik ? (uzunEtkin ? 2 : 1) : 0, stop: !!s.stop, geri: !!s.geriVites, sinyal, sinyalYanik, ic: farAcik || gece > 0.25, gece };
      if (model?.lambalar) model.lambalar(durum);
      else model?.farlar?.(farAcik, Math.max(gece, farAcik ? 0.6 : 0));
      // gösterge (yalnız değer değişince DOM'a yaz)
      if (sonHud !== 'inline-flex') { sonHud = 'inline-flex'; hud.style.display = 'inline-flex'; }
      const cSol = sinyal === 1 && sinyalYanik ? '#4cd964' : 'rgba(255,255,255,0.18)';
      if (cSol !== sonSol) { sonSol = cSol; okSol.style.color = cSol; }
      const cSag = sinyal === -1 && sinyalYanik ? '#4cd964' : 'rgba(255,255,255,0.18)';
      if (cSag !== sonSag) { sonSag = cSag; okSag.style.color = cSag; }
      const cFar = !farAcik ? 'rgba(255,255,255,0.18)' : uzunEtkin ? '#4aa3ff' : '#9be26a';
      if (cFar !== sonFarR) { sonFarR = cFar; farIsaret.style.color = cFar; }
      const baslik = FAR_AD[farKip];
      if (baslik !== sonTitle) { sonTitle = baslik; farIsaret.title = baslik; }
    },
    // araçtan inince: sinyal söner, gösterge gizlenir (farlar araçta kalır, oto kipte gece yanar)
    birak(model) {
      sinyal = 0; sinyalYanik = false;
      if (sonHud !== 'none') { sonHud = 'none'; hud.style.display = 'none'; }
      ctx.ses.korna?.(false);
      ledAcik = false; surulen = null; // LED bar inince söner; farlar bir sonraki sürüşte yerine konur
      const gece = ctx.o?.zaman?.gece ?? 0;
      if (model?.lambalar) model.lambalar({ far: 0, stop: false, geri: false, sinyal: 0, sinyalYanik: false, ic: false, gece });
    },
    // her karenin sonunda (ornek.js): bu kare araç sürülmediyse park hâlindeki araçta farlar oto kipte gece yanar
    kare() {
      if (!buKare) { const gece = ctx.o?.zaman?.gece ?? 0; spot = null; spotAyarla(gece, gece > 0.2, false); }
      buKare = false;
    },
    // garajda araç değişince: farlar yeni modelin noktalarına (binmeden de: park hâlindeki otobüsün içinde yanmasın)
    aracDegisti() { surulen = null; const a = ctx.d?.araba; if (a?.grup && farlar[0]?.parent === a.grup) farlariTasi(a.grup, a.model, a.tur); },
  };
}
