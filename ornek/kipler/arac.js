// Araç kipi: Sürüş v4 (surus.js), ortak sürüş kamerası (kabin.js: yaylı takip, viraja önden bakış, hıza göre FOV, darbe
// sarsıntısı; kabin kamerası: sürücü gözü, baş hareketleri, fareyle bakış), direksiyon ve ibreler (garaj modelinde varsa),
// motor/kayma/vites sesleri, lambalar (ctx.isiklar: far, stop, geri, sinyal), F ile inme. C ile kamera.
import { surusKamerasiKur } from '../kabin.js';
import { tekerTemasKur } from '../teker-temas.js';
import { yolTemasiKur } from '../yol-temasi.js';
import { aracSurusKur } from '../arac-surus.js'; // dört ayrı yay, kaldırım, kar ve çamur tutuşu
import { aracSesKur } from '../arac-ses.js'; // türe göre motor, yol, kar, kaldırım sesleri

const KAMERALAR = [
  { ad: 'Yakın', geri: 8.6, yuk: 3.1, bakIleri: 4.5, bakYuk: 1.35 },
  { ad: 'Geniş', geri: 16.5, yuk: 6.4, bakIleri: 6.5, bakYuk: 1.8 },
  { ad: 'Yüksek', geri: 48, yuk: 34, bakIleri: 8, bakYuk: 2.0 },
  { ad: 'Kabin', kabin: true },
];
// büyük araçlarda kamera biraz daha geride ve yukarıda
const OLCEK = { minibus: 1.35, panelvan: 1.25, kamyonet: 1.12, pikap: 1.14, kamyon: 1.42, otobus: 1.95, traktor: 1.1, motor: 0.5, enduro: 0.55, hiper: 0.5, naked: 0.52 };
// tekerin oturduğu görünen yüzey (köy yollarında çizilen kesit; yoksa sürüş yüzeyi)
const gorunur = (z) => (z._gorunurFn ??= (x, w) => (z.gorunurY ? z.gorunurY(x, w) : z.yuzeyY ? z.yuzeyY(x, w) : z.y(x, w))); // köyler sonradan yüklenir: çağrıda bakılır

export function aracKipiKur() {
  let kameraKipi = 0;
  let etkId = null;
  const kam = surusKamerasiKur();
  const temas = yolTemasiKur();
  const yayli = aracSurusKur();
  let aSes = null;
  let tanitim = 0, sonModel;

  if (typeof window !== 'undefined') window.__aracKip = { yayli, get ses() { return aSes; } }; // deneme (araclar/arac-yol-dene.mjs)

  return {
    ad: 'arac',

    gir(ctx) {
      kam.sifirla();
      ctx.hud.ipucuAyarla(
        '<kbd>W</kbd><kbd>S</kbd> gaz/fren · <kbd>A</kbd><kbd>D</kbd> yön · <kbd>Boşluk</kbd> el freni · <kbd>C</kbd> kamera (kabin)<br>' +
        '<kbd>J</kbd> far · <kbd>Q</kbd><kbd>E</kbd> sinyal · <kbd>F</kbd> in · <kbd>Fare</kbd> bak · <kbd>M</kbd> ses · <kbd>R</kbd> yola dön',
      );
      if (!etkId) {
        etkId = ctx.etkilesim.ekle({
          id: 'arabadan-in',
          x: (c) => c.d.surus.x,
          z: (c) => c.d.surus.z,
          r: 6,
          yazi: 'F · Araçtan in',
          kosul: (c) => c.kip.aktifAd === 'arac' && Math.abs(c.d.surus.hiz) < 5.5,
          eylem: (c) => {
            const s = c.d.surus;
            s.hiz = 0; s.yanalHiz = 0; s.kayma = 0; s.yawHiz = 0;
            c.ses.kapiSesi(true);
            // Sürücü kapısı (sol taraf) boşsa orada, bina varsa sağ tarafta belir
            const fx = Math.sin(s.yon), fz = Math.cos(s.yon);
            const lx = fz, lz = -fx;
            // duvar, çit, direk, park etmiş araba da dolu sayılır; hiçbir yan boş değilse binasız ilk yan
            const bina = (x, z) => c.d.dizin.icinde(x, z), dolu = (x, z) => bina(x, z) || !!c.zemin.engelMi?.(x, z);
            const yer = [[lx * 2.1, lz * 2.1], [-lx * 2.1, -lz * 2.1], [-fx * 3, -fz * 3], [fx * 3.2, fz * 3.2]].map(([a, b]) => [s.x + a, s.z + b]);
            const [px, pz] = yer.find((q) => !dolu(...q)) ?? yer.find((q) => !bina(...q)) ?? yer[0];
            c.kip.gec('yaya', { x: px, z: pz, yon: s.yon });
          },
        });
      }
    },

    cik(ctx) {
      temas.birak(ctx);
      aSes?.dur();
      sonModel = null;
      ctx.ses.motorGuncelle(850, 0, false);
      ctx.ses.motosikletGuncelle?.(null);
      ctx.ses.kaymaGuncelle(0);
      ctx.ses.yolGuncelle?.(0, 'asfalt', false);
      kam.birak(ctx, ctx.d.araba.model);
      ctx.isiklar?.birak?.(ctx.d.araba);
    },

    guncelle(ctx, dt) {
      const { surus, araba } = ctx.d;
      const g = ctx.girdi;

      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      if (g.tusuAldi('KeyR')) {
        if (ctx.yolaDon) ctx.yolaDon.don(); else { surus.sifirla(); kam.sifirla(); } // en yakın yola (yola-don.js); eskiden sormadan ilçenin başına
        ctx.hud.varisSifirla();
      }

      let olaylar = null;
      if (araba.tur === 'traktor') { yayli.coz(); temas.traktorSur(ctx,dt,g.basili); }
      else olaylar = yayli.guncelle(dt, surus, araba.model, araba.tur, g.basili);
      if (surus.sonDarbe > 0) kam.darbe(surus.sonDarbe);

      // Araba mesh, tekerlekler, direksiyon ve ibreler
      araba.grup.position.set(surus.x, surus.y, surus.z);
      araba.grup.rotation.set(-surus.egim, surus.yon, surus.yatis);
      // her teker kendi altındaki zemine oturur (gövde yaylanıp eğilirken teker gömülmez; teker-temas.js)
      const m = araba.model;
      if (m) { m._temas ??= tekerTemasKur(m); m._temas.guncelle(araba.grup, gorunur(ctx.zemin), surus); }
      for (const t of araba.tekerler) t.rotation.x += ((surus.tekerHizi ?? surus.hiz) * dt) / (t.userData?.yaricap ?? araba.tekerYaricap ?? 0.34);
      for (const o of araba.onlar) o.rotation.y = Math.max(-0.62, Math.min(0.62, surus.dir * 1.5)); // görünen teker açısı (en çok ~35°)
      m?.guncelle?.(dt, surus); // modelin kendi hareketi (motosiklet: viraja yatış, ön takım, süspansiyon, sürücü)
      kam.icGuncelle(araba.model, surus);
      temas.guncelle(ctx, dt);

      // Ses: motor (RPM + gaz), kayma, vites geçişi, yol/lastik, el freni; lambalar
      const sesP = m?.sesProfili;
      let yeniSes = false;
      if (sesP && ctx.ses.motosikletGuncelle) { // motosiklet: kendi motor sesi ve sanal şanzımanı (motor-ses.js)
        ctx.ses.motorGuncelle(850, 0, false);
        const mo = ctx.ses.motosikletGuncelle(sesP, dt, surus);
        if (mo) { surus.motoRpm = mo.rpm; surus.motoVites = mo.vites; }
      } else {
        ctx.ses.motosikletGuncelle?.(null);
        aSes ??= aracSesKur(ctx.ses);
        const kar = ctx.zemin.hava?.kar ?? 0, zt = surus.zeminTur, topr = zt === 'toprak' || zt === 'stabilize' || zt === 'cayir' ? 1 : 0;
        yeniSes = aSes.guncelle(dt, surus, araba.tur, { kabin: !!KAMERALAR[kameraKipi].kabin, toprak: topr * (1 - Math.min(1, kar)), kar: kar > 0.25 ? kar * (topr ? 1 : 0.45) : 0, islak: ctx.zemin.hava?.islaklik ?? 0, camur: surus.camurYog });
        if (yeniSes) for (const o of olaylar ?? []) aSes.kaldirim(o);
        ctx.ses.motorGuncelle(surus.rpm, surus.gazOrani, !yeniSes);
      }
      if (sesP) aSes?.dur();
      ctx.ses.kaymaGuncelle(surus.kayma);
      ctx.ses.yolGuncelle?.(Math.abs(surus.hiz), surus.zeminTur, !yeniSes);
      if (surus.vitesOlay) { if (!sesP) ctx.ses.vitesSesi?.(surus.vitesOlay, surus.oz.agirlik ?? 1080); surus.vitesOlay = 0; }
      ctx.ses.elFreniGuncelle?.(!!g.basili.elFreni && Math.abs(surus.hiz) < 40);
      ctx.isiklar?.surus(dt, { s: surus, model: araba.model ?? araba, grup: araba.grup, tur: araba.tur, spot: araba.model?.spot ?? null }); // spot: kamyon ve otobüsün gündüz elle yakılan farı (gece bütün araçlar GECE_FAR: arac-isiklari.js)
    },

    kamera(ctx, dt) {
      const { zemin, d } = ctx;
      const s = d.surus, K = KAMERALAR[kameraKipi], tur = d.araba.tur ?? 'varsayilan';
      if (K.kabin) { kam.kabin(ctx, dt, { s, model: d.araba.model, grup: d.araba.grup, tur }); return; }
      if (kam.kabinde) kam.birak(ctx, d.araba.model);
      if (sonModel !== d.araba.model) {
        sonModel = d.araba.model;
        tanitim = Math.abs(s.hiz) > .4 ? 1 : 0;
      }
      if (tur === 'traktor' && kameraKipi === 0) {
        if (Math.abs(s.hiz) > .35 || tanitim > 0) tanitim = Math.min(1, tanitim + dt * .56);
        const t = tanitim * tanitim * (3 - 2 * tanitim);
        const cek = d.araba.model.romorkAcikMi?.() ? 3.6 : 0;
        const mesafe = (7.5 + 2.15*t + cek) * Math.max(1, .86 / ctx.kamera.aspect);
        const egim = .155 + .22*t;
        kam.takip(ctx, dt, { s, dizin:d.dizin, yuzey:gorunur(zemin), K:{
          ad: K.ad, fov:ctx.kamera.aspect<1?60:44, hizFov:4, araziGor:true,
          aci: (.85-Math.PI)*(1-t), geri:mesafe*Math.cos(egim), yuk:1.45+mesafe*Math.sin(egim),
          bakIleri:0, bakYuk:1.45, yerPay:.7,
        } });
        return;
      }
      const o = OLCEK[tur] ?? 1;
      kam.takip(ctx, dt, { s, K: o === 1 || K.geri > 30 ? K : { ...K, geri: K.geri * o, yuk: K.yuk * o, bakYuk: K.bakYuk * o }, dizin: d.dizin, yuzey: (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z)) });
    },

    konum(ctx) {
      const s = ctx.d.surus;
      return { x: s.x, y: s.y, z: s.z, yon: s.yon, hiz: Math.abs(s.hiz), vites: s.vites, rpm: s.rpm };
    },
  };
}
