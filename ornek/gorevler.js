// Meslekler ve görevler (Görev U — kodla):
//   1. Taksi / dolmuş şoförlüğü (durakta bekleyen yolcu → bin → hedefe bırak)
//   2. Çay ocağı servisi (yürüyerek elde tepsiyle dükkânlara çay götür; koşarsan dökülür)
//   3. Turist rehberi (otogardan turist al → İshak Paşa Sarayı → 2 bilgi kartı gezdir)
//   4. Sabah ekmeği (06:00–09:00 arası fırından 3 bakkala ekmek dağıtımı)
//   5. Kayak slalom (4.450 m yamaçta 10 bayraklı kapı, süre yarışı)
//   6. Balon turist turu (sepete 2 turist → +140 m yüksel & 25 sn süzül → yumuşak iniş)
//   7. Ağrı Dağı zirve görevi (Eli → 1. Kamp → 2. Kamp → Zirve, süre ve nefes yönetimi)
// Her ilçenin görevleri ayrıdır (Harun, 2026-12-28): buradakiler Doğubayazıt'ın, taksi Ağrı Merkez'in. Öbür ilçelerinki gorev-<ilçe>.js'te,
// hikâye motoruyla oynar (hikaye.js). Çay servisi ayrıca her ilçede iş noktasından alınır (is-noktasi.js), o iştir.
import { ILCE, ilceListe, ilceYer } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { karakterOlustur } from './karakter.js';
import { DAG_NOKTALAR } from './dag.js';
import { slalomKapisi } from './dag-yerleri.js';
import { BALON_ALANI } from './balon.js';

const TAKSI_DURAKLAR = ilceListe('taksiHedef') ?? [
  { ad: 'Ağrı Cd. Merkez',     x: -3970, z: -2730 },
  { ad: 'Doğubayazıt Otogarı', x: -4246, z: -3122 },
  { ad: 'Çarşı Girişi',        x: -4285, z: -3110 },
  { ad: 'İshak Paşa Yolu',     x: -3180, z: -2120 },
  { ad: 'Hastane / Güney',     x: -3850, z: -3320 },
  { ad: 'Balon Alanı Yolu',    x: -2420, z: -2210 },
  { ad: 'İshak Paşa Sarayı',   x: 56,    z: 58    },
];

const OTOGAR = ilceListe('taksiHedef')?.[0] ?? { ad: 'Doğubayazıt Otogarı', x: -4246.8, z: -3122.1 };
const CAY_OCAGI = ilceYer('cay') ? { ad: 'Çarşı Çay Ocağı', ...ilceYer('cay') } : { ad: 'Çarşı Çay Ocağı', x: -3930, z: -2840 };
const FIRIN = ilceYer('simit') ? { ad: 'Çarşı Fırını', ...ilceYer('simit') } : { ad: 'Çarşı Fırını', x: -3995, z: -2888 };
const SARAY_GIRIS = { ad: 'İshak Paşa Sarayı', x: 56, z: 58 };

export const GOREV_HEPSI = [
  { id: 'taksi',      ilce: 'merkez', ad: 'Taksi / Dolmuş Şoförü',  odul: 240, basarim: 'taksi-soforu',     ozet: 'Duraktan yolcu al, hedefe güvenle bırak.' },
  { id: 'cay',        ad: 'Çay Ocağı Servisi',      odul: 240, basarim: 'cay-ustasi',       ozet: 'Yürüyerek elde tepsiyle 3 dükkâna çay götür (koşarsan dökülür!).' },
  { id: 'rehber',     ad: 'Turist Rehberi',         odul: 450, basarim: 'rehber',           ozet: 'Otogardan 2 turist al, Saray\'a götür, 2 tarihî bilgi kartı gezdir.' },
  { id: 'ekmek',      ad: 'Sabah Ekmeği Dağıtımı',  odul: 360, basarim: 'sabah-ekmegi',     ozet: '06:00–09:00 arası fırından 3 mahalle bakkalına sıcak ekmek.' },
  { id: 'slalom',     ad: 'Kayak Slalom',           odul: 380, basarim: 'slalom-sampiyonu', ozet: 'Ağrı Dağı kar yamacında 10 bayraklı kapıdan süreyle geç.' },
  { id: 'balonTur',   ad: 'Balon Turist Turu',      odul: 420, basarim: 'balon-kaptani',    ozet: 'Sepete 2 turist al, +140 m yüksel, 25 sn manzara göster ve in.' },
  { id: 'zirveGorev', ad: 'Ağrı Dağı Zirve Görevi', odul: 650, basarim: 'zirve-ustasi',     ozet: 'Eli → 1. Kamp → 2. Kamp → 5.137 m Zirve (süre + nefes yönetimi).' },
];
export const GOREV_LISTE = GOREV_HEPSI.filter((g) => (g.ilce ?? 'dogubayazit') === ILCE); // telefonda görünenler

// Elde kurye işi ya da görev varken yenisi: düğmeye ilk basış uyarır (yazısı değişir, true döner), ikincisi eskisini bırakıp başlatır.
// Telefondaki görev listesi (oyun-ui.js) ve iş tahtası (is-noktasi.js) aynı soruyu sorar.
export function eldekiSorulsun(gorevler, b) {
  const ad = gorevler?.elde?.();
  if (!ad || b.dataset.onay) return false;
  b.dataset.onay = '1'; b.textContent = `${ad} bırakılır · Yine de başlat`;
  return true;
}

export function gorevYoneticisiKur(ctx, {
  isler,
  zaman,
  tamamlananlar = [],
  onOdul,
  onBasarim,
  bildir,
  bolgeHazirla,
  balonHazirla,
}) {
  const { sahne, zemin } = ctx;
  const grup = new THREE.Group();
  grup.name = 'gorev_nesneleri';
  sahne.add(grup);

  const tamamSet = new Set(tamamlananlar);
  let aktif = null;
  let aktifNesneler = [];
  let slalomKapilar = [];
  let sepetTuristler = [];
  let bilgiSayac = new Set();

  // görev yolcusunun geometrisi ve iskeleti kendine özeldir, bırakılır; malzeme ortak, ona dokunulmaz
  const kisiBirak = (kok) => kok.traverse((o) => { if (o.isSkinnedMesh) { o.geometry.dispose(); o.skeleton?.dispose(); } });
  function temizle() {
    for (const o of new Set([...aktifNesneler, ...sepetTuristler])) { o.parent?.remove(o); kisiBirak(o); }
    aktifNesneler = [];
    sepetTuristler = [];
    slalomKapilar = [];
    bilgiSayac = new Set();
    ctx.yaya?.tepsiGoster?.(false);
  }

  function karakterKoy(tohum, x, z, yon = 0) {
    const k = karakterOlustur(tohum);
    const y = zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z);
    k.grup.position.set(x, y, z);
    k.grup.rotation.y = yon;
    grup.add(k.grup);
    aktifNesneler.push(k.grup);
    return k;
  }

  // araba: arabayla gidilen işte kapalı çarşıdaki ve yola uzak dükkânlar seçilmez (varış ölçüsü 11 m)
  function yakinDukkanlar(cx, cz, minR, maxR, adet, araba = false) {
    const olur = (d) => !araba || (isler?.arabaVarir?.(d) ?? true);
    const aday = (isler?.dukkanlar ?? [])
      .map((d) => ({ ...d, mes: Math.hypot(d.x - cx, d.z - cz) }))
      .filter((d) => d.mes >= minR && d.mes <= maxR)
      .sort((a, b) => a.mes - b.mes);
    const sec = [];
    for (const d of aday) {
      if (sec.every((s) => Math.hypot(s.x - d.x, s.z - d.z) > 26) && olur(d)) sec.push(d);
      if (sec.length >= adet) break;
    }
    if (sec.length < adet) {
      const yedek = ilceListe('dukkanlar') ?? [
        { ad: 'Çarşı Dükkânı 1', x: -3968, z: -2852 },
        { ad: 'Çarşı Dükkânı 2', x: -4018, z: -2825 },
        { ad: 'Çarşı Dükkânı 3', x: -3892, z: -2886 },
      ];
      if (araba) for (const d of yedek) { if (sec.length < adet && olur(d)) sec.push(d); }
      for (const d of araba ? yedek : yedek.slice(sec.length)) { if (sec.length < adet && !sec.includes(d)) sec.push(d); }
    }
    return sec;
  }

  function isinlanYaya(x, z, yon = 0) {
    if (ctx.pasaj?.icerde) ctx.pasaj.cik();
    bolgeHazirla?.(x, z);
    ctx.kip.gec('yaya', { x, z, yon });
  }

  function tamamla(ekPrim = 0, aciklama = '') {
    if (!aktif) return;
    const tanim = GOREV_HEPSI.find((g) => g.id === aktif.id);
    const toplam = (tanim?.odul ?? 200) + Math.round(ekPrim);
    tamamSet.add(aktif.id);
    onOdul?.(toplam, tanim?.ad ?? aktif.ad);
    if (tanim?.basarim) onBasarim?.(tanim.basarim);
    bildir?.(`Görev tamamlandı: ${tanim?.ad ?? aktif.ad} (+${toplam} ₺)${aciklama ? ' · ' + aciklama : ''}`);
    aktif = null;
    temizle();
  }

  function iptal() {
    if (!aktif) return;
    bildir?.(`Görev iptal edildi: ${aktif.ad}`);
    aktif = null;
    temizle();
  }

  function baslat(id) {
    // önce yeni görevin bütün koşulları: biri tutmazsa eldeki göreve, yolcuya ve kurye işine dokunulmaz
    const tanim = GOREV_HEPSI.find((g) => g.id === id);
    if (!tanim) return false;
    // kayak takımı ve balon bileti satın alınmadan bu görevler başlamaz (fiyat ve eksik para söylenir)
    if ((id === 'slalom' || id === 'balonTur') && ctx.ekonomi && !ctx.ekonomi.kilitBildir(id === 'slalom' ? 'kayak' : 'balon')) return false;
    if (id === 'ekmek') {
      const sSaat = zaman?.saat ?? 7.0;
      if (sSaat < 6.0 || sSaat >= 9.0) {
        bildir?.('Sabah ekmeği görevi yalnız 06:00–09:00 arasındadır.');
        return false;
      }
    }
    temizle(); aktif = null;
    if (isler?.etkin) isler.etkin = null;
    ctx.hikaye?.gorevBirak?.(); // süren ilçe görevi (gorev-<ilçe>.js)

    if (id === 'taksi') {
      const k = ctx.kip.konum();
      const sira = [...TAKSI_DURAKLAR].sort((a, b) => Math.hypot(a.x - k.x, a.z - k.z) - Math.hypot(b.x - k.x, b.z - k.z));
      const alis = sira[Math.min(1, sira.length - 1)];
      const hedefAday = TAKSI_DURAKLAR.filter((d) => d.ad !== alis.ad);
      const birak = hedefAday[Math.floor(Math.random() * hedefAday.length)];
      const yolcu = karakterKoy(3100 + Math.floor(Math.random() * 400), alis.x + 2.2, alis.z + 1.5, 0.5);
      aktif = {
        id, ad: tanim.ad, asama: 'alis', sure: 0,
        alis, birak, yolcu, rotaYol: true,
        bilgi: () => aktif.asama === 'alis' ? `Yolcuyu al: ${alis.ad}` : `Yolcuyu bırak: ${birak.ad}`,
        hedef: () => aktif.asama === 'alis' ? { x: alis.x, z: alis.z, ad: alis.ad, tur: 'alis' } : { x: birak.x, z: birak.z, ad: birak.ad, tur: 'teslim' },
      };
      bildir?.(`Taksi görevi başladı: ${alis.ad} durağından yolcuyu al!`);
      return true;
    }

    if (id === 'cay') {
      const hedefler = yakinDukkanlar(CAY_OCAGI.x, CAY_OCAGI.z, 35, 170, 3);
      isinlanYaya(CAY_OCAGI.x + 1.8, CAY_OCAGI.z + 1.4, 0);
      ctx.yaya?.tepsiGoster?.(true);
      aktif = {
        id, ad: tanim.ad, asama: 'servis', sure: 0,
        hedefler, idx: 0, dokuldu: false, rotaYol: false,
        bilgi: () => aktif.dokuldu
          ? 'Çay döküldü! Çay ocağına dönüp tazele (koşma!)'
          : `Çay götür (${aktif.idx + 1}/${hedefler.length}): ${hedefler[aktif.idx].ad} · Yavaş yürü`,
        hedef: () => aktif.dokuldu
          ? { x: CAY_OCAGI.x, z: CAY_OCAGI.z, ad: CAY_OCAGI.ad, tur: 'alis' }
          : { x: hedefler[aktif.idx].x, z: hedefler[aktif.idx].z, ad: hedefler[aktif.idx].ad, tur: 'teslim' },
      };
      bildir?.('Çay ocağı servisi: tepsi elinde, koşmadan 3 dükkâna çay götür!');
      return true;
    }

    if (id === 'rehber') {
      const t1 = karakterKoy(4101, OTOGAR.x + 2.5, OTOGAR.z + 1.5, 0.3);
      const t2 = karakterKoy(4102, OTOGAR.x + 3.9, OTOGAR.z + 2.1, -0.2);
      aktif = {
        id, ad: tanim.ad, asama: 'otogar', sure: 0,
        turistler: [t1, t2], rotaYol: true,
        bilgi: () => {
          if (aktif.asama === 'otogar') return 'Otogardan 2 turisti al';
          if (aktif.asama === 'saray') return 'Turistleri İshak Paşa Sarayı\'na götür';
          return `Saray çevresinde bilgi kartı gezdir (${bilgiSayac.size}/2 · F)`;
        },
        hedef: () => aktif.asama === 'otogar'
          ? { x: OTOGAR.x, z: OTOGAR.z, ad: OTOGAR.ad, tur: 'alis' }
          : { x: SARAY_GIRIS.x, z: SARAY_GIRIS.z, ad: SARAY_GIRIS.ad, tur: 'teslim' },
      };
      bildir?.('Turist rehberi: Otogardan turistleri al ve İshak Paşa Sarayı\'na götür!');
      return true;
    }

    if (id === 'ekmek') {
      const bakkallar = yakinDukkanlar(FIRIN.x, FIRIN.z, 180, 950, 3, true);
      aktif = {
        id, ad: tanim.ad, asama: 'firin', sure: 0,
        bakkallar, idx: 0, rotaYol: true,
        bilgi: () => aktif.asama === 'firin'
          ? (isler?.arabaVarir?.(FIRIN) ?? true) ? 'Çarşı Fırını\'ndan sıcak ekmek kasalarını al' : 'Fırın çarşının içinde: yakınında arabadan in, yürüyerek ekmek kasalarını al'
          : `Ekmek teslimi (${aktif.idx + 1}/${bakkallar.length}): ${bakkallar[aktif.idx].ad}`,
        hedef: () => aktif.asama === 'firin'
          ? { x: FIRIN.x, z: FIRIN.z, ad: FIRIN.ad, tur: 'alis' }
          : { x: bakkallar[aktif.idx].x, z: bakkallar[aktif.idx].z, ad: bakkallar[aktif.idx].ad, tur: 'teslim' },
      };
      bildir?.('Sabah ekmeği dağıtımı: Fırından sıcak ekmek al, 09:00\'dan önce 3 bakkala ulaştır!');
      return true;
    }

    if (id === 'slalom') {
      const p0 = DAG_NOKTALAR.kayak;
      bolgeHazirla?.(p0.x, p0.z);
      const kapilar = [];
      let gx = p0.x, gz = p0.z;
      for (let i = 0; i < 10; i++) {
        const hx = (zemin.y(gx + 6, gz) - zemin.y(gx - 6, gz)) / 12;
        const hz = (zemin.y(gx, gz + 6) - zemin.y(gx, gz - 6)) / 12;
        const L = Math.hypot(hx, hz) || 1;
        const fx = -hx / L, fz = -hz / L;
        const rx = -fz, rz = fx;
        gx += fx * 30;
        gz += fz * 30;
        const yan = (i % 2 === 0 ? 1 : -1) * 5.2;
        const kx = gx + rx * yan, kz = gz + rz * yan;
        const ky = zemin.y(kx, kz);
        const kapi = slalomKapisi(i % 2 === 0 ? '#d93829' : '#2463c2', i + 1);
        kapi.position.set(kx, ky, kz);
        kapi.rotation.y = Math.atan2(fx, fz);
        grup.add(kapi);
        aktifNesneler.push(kapi);
        kapilar.push({ x: kx, z: kz, mesh: kapi, gecti: false });
      }
      slalomKapilar = kapilar;
      const h0x = (zemin.y(p0.x + 6, p0.z) - zemin.y(p0.x - 6, p0.z)) / 12;
      const h0z = (zemin.y(p0.x, p0.z + 6) - zemin.y(p0.x, p0.z - 6)) / 12;
      const basYon = Math.atan2(-h0x, -h0z);
      if (ctx.pasaj?.icerde) ctx.pasaj.cik();
      ctx.kip.gec('kayak', { x: p0.x, z: p0.z, yon: basYon });
      aktif = {
        id, ad: tanim.ad, asama: 'yarista', sure: 0,
        idx: 0, rotaYol: false,
        bilgi: () => `Kayak Slalom · Kapı ${Math.min(10, aktif.idx + 1)}/10 · ${aktif.sure.toFixed(1)} sn`,
        hedef: () => {
          const k = slalomKapilar[Math.min(slalomKapilar.length - 1, aktif.idx)];
          return { x: k.x, z: k.z, ad: `Kapı ${aktif.idx + 1}`, tur: 'teslim' };
        },
      };
      bildir?.('Kayak slalom başladı! 10 bayraklı kapıdan hızla geç!');
      return true;
    }

    if (id === 'balonTur') {
      const bKip = balonHazirla?.();
      const t1 = karakterKoy(5201, BALON_ALANI.x + 3.2, BALON_ALANI.z + 1.8, -0.6);
      const t2 = karakterKoy(5202, BALON_ALANI.x + 4.4, BALON_ALANI.z + 2.6, -0.9);
      isinlanYaya(BALON_ALANI.x - 4, BALON_ALANI.z + 4, 0.7);
      aktif = {
        id, ad: tanim.ad, asama: 'bin', sure: 0,
        havadaSn: 0, turistler: [t1, t2], bKip, rotaYol: false,
        bilgi: () => {
          if (aktif.asama === 'bin') return 'Balona bin (F) — 2 turist sepette seni bekliyor';
          if (aktif.asama === 'ucus') return `Manzara turu: +140 m üstünde süzül (${Math.round(aktif.havadaSn)}/25 sn)`;
          return 'Tur tamam! Yere yumuşakça in (S ile alçal)';
        },
        hedef: () => ({ x: BALON_ALANI.x, z: BALON_ALANI.z, ad: 'Balon Alanı', tur: 'alis' }),
      };
      bildir?.('Balon turist turu: F ile balona bin, +140 m yüksel ve 25 sn Ağrı Dağı manzarası göster!');
      return true;
    }

    if (id === 'zirveGorev') {
      const noktalar = [
        { ad: DAG_NOKTALAR.kamp1.ad, x: DAG_NOKTALAR.kamp1.x, z: DAG_NOKTALAR.kamp1.z, r: 28 },
        { ad: DAG_NOKTALAR.kamp2.ad, x: DAG_NOKTALAR.kamp2.x, z: DAG_NOKTALAR.kamp2.z, r: 30 },
        { ad: 'Büyük Ağrı Zirvesi (5.137 m)', x: DAG_NOKTALAR.zirve.x, z: DAG_NOKTALAR.zirve.z, r: 65 },
      ];
      isinlanYaya(DAG_NOKTALAR.eli.x, DAG_NOKTALAR.eli.z, -0.38);
      aktif = {
        id, ad: tanim.ad, asama: 'tirmanis', sure: 0,
        noktalar, idx: 0, nefesTukenme: 0, rotaYol: false,
        bilgi: () => `Zirve Görevi (${aktif.idx + 1}/3): ${noktalar[aktif.idx].ad} · ${Math.floor(aktif.sure / 60)} dk ${Math.floor(aktif.sure % 60)} sn`,
        hedef: () => {
          const n = noktalar[aktif.idx];
          return { x: n.x, z: n.z, ad: n.ad, tur: 'teslim' };
        },
      };
      bildir?.('Zirve görevi başladı: Eli\'den 1. Kamp, 2. Kamp ve 5.137 m Zirve\'ye çık (nefesini koru)!');
      return true;
    }

    return false;
  }

  function bilgiOkundu(bilgiId) {
    if (!aktif || aktif.id !== 'rehber' || aktif.asama !== 'gezdir') return;
    if (!bilgiSayac.has(bilgiId)) {
      bilgiSayac.add(bilgiId);
      bildir?.(`Turistler bilgiyi dinledi (${bilgiSayac.size}/2)`);
      if (bilgiSayac.size >= 2) tamamla(80, 'Turistler çok memnun kaldı!');
    }
  }

  function guncelle(dt, k) {
    if (!aktif) return;
    aktif.sure += dt;

    if (aktif.id === 'taksi') {
      if (aktif.asama === 'alis') {
        aktif.yolcu.animasyon(dt, { hiz: 0, elSalla: true });
        if (Math.hypot(k.x - aktif.alis.x, k.z - aktif.alis.z) < 9.5 && ctx.kip.aktifAd === 'arac') {
          aktif.yolcu.grup.visible = false;
          aktif.asama = 'birak';
          bildir?.(`Yolcu bindi → ${aktif.birak.ad}`);
        }
      } else if (Math.hypot(k.x - aktif.birak.x, k.z - aktif.birak.z) < 10.5 && ctx.kip.aktifAd === 'arac' && k.hiz < 3.5) {
        const mes = Math.hypot(aktif.birak.x - aktif.alis.x, aktif.birak.z - aktif.alis.z);
        tamamla(Math.min(140, Math.round(mes * 0.05)), `${aktif.birak.ad} teslimi`);
      }
    } else if (aktif.id === 'cay') {
      if (ctx.kip.aktifAd === 'yaya') {
        ctx.yaya?.tepsiGoster?.(!aktif.dokuldu);
        if (!aktif.dokuldu && k.hiz > 4.1) {
          aktif.dokuldu = true;
          ctx.yaya?.tepsiGoster?.(false);
          bildir?.('Koşarken çay bardakları döküldü! Çay ocağına dönüp tazele.');
        }
      }
      if (aktif.dokuldu) {
        if (Math.hypot(k.x - CAY_OCAGI.x, k.z - CAY_OCAGI.z) < 6.5 && ctx.kip.aktifAd === 'yaya') {
          aktif.dokuldu = false;
          ctx.yaya?.tepsiGoster?.(true);
          bildir?.('Taze çaylar dolduruldu — sakin yürüyerek götür!');
        }
      } else {
        const h = aktif.hedefler[aktif.idx];
        if (Math.hypot(k.x - h.x, k.z - h.z) < 6.5 && ctx.kip.aktifAd === 'yaya') {
          aktif.idx++;
          if (aktif.idx >= aktif.hedefler.length) tamamla(40, '3 sıcak çay teslim!');
          else bildir?.(`Çay teslim (${aktif.idx}/${aktif.hedefler.length}) → sıradaki: ${aktif.hedefler[aktif.idx].ad}`);
        }
      }
    } else if (aktif.id === 'rehber') {
      if (aktif.asama === 'otogar') {
        for (const t of aktif.turistler) t.animasyon(dt, { hiz: 0, elSalla: true });
        if (Math.hypot(k.x - OTOGAR.x, k.z - OTOGAR.z) < 12 && ctx.kip.aktifAd === 'arac') {
          for (const t of aktif.turistler) t.grup.visible = false;
          aktif.asama = 'saray';
          bildir?.('Turistler araca bindi → İshak Paşa Sarayı\'na sür!');
        }
      } else if (aktif.asama === 'saray') {
        if (Math.hypot(k.x - SARAY_GIRIS.x, k.z - SARAY_GIRIS.z) < 26) {
          aktif.asama = 'gezdir';
          aktif.turistler.forEach((t, i) => {
            const tx = SARAY_GIRIS.x + (i ? 2.5 : -2.5), tz = SARAY_GIRIS.z - 4;
            t.grup.position.set(tx, zemin.yuzeyY ? zemin.yuzeyY(tx, tz) : zemin.y(tx, tz), tz);
            t.grup.visible = true;
          });
          bildir?.('Saraya vardınız! Arabadan in ve turistlere 2 bilgi kartı (F · Bilgi) gezdir.');
        }
      }
    } else if (aktif.id === 'ekmek') {
      if ((zaman?.saat ?? 7) >= 9.2) {
        bildir?.('Saat 09:00\'u geçti, sabah ekmek dağıtımı sona erdi.');
        iptal();
        return;
      }
      if (aktif.asama === 'firin') {
        if (Math.hypot(k.x - FIRIN.x, k.z - FIRIN.z) < 11) {
          aktif.asama = 'dagit';
          bildir?.(`Sıcak ekmekler yüklendi → ${aktif.bakkallar[0].ad}`);
        }
      } else {
        const b = aktif.bakkallar[aktif.idx];
        if (Math.hypot(k.x - b.x, k.z - b.z) < 11) {
          aktif.idx++;
          if (aktif.idx >= aktif.bakkallar.length) tamamla(60, 'Sabah ekmeği zamanında ulaştı!');
          else bildir?.(`Ekmek bırakıldı (${aktif.idx}/${aktif.bakkallar.length}) → ${aktif.bakkallar[aktif.idx].ad}`);
        }
      }
    } else if (aktif.id === 'slalom') {
      const kapi = slalomKapilar[aktif.idx];
      if (kapi && Math.hypot(k.x - kapi.x, k.z - kapi.z) < 6.8) {
        kapi.gecti = true;
        kapi.mesh.userData.direkM.color.set('#3ad46d');
        kapi.mesh.userData.bayrakM.color.set('#3ad46d');
        aktif.idx++;
        if (aktif.idx >= slalomKapilar.length) {
          const surePrim = Math.max(0, Math.round((55 - aktif.sure) * 6));
          tamamla(surePrim, `${aktif.sure.toFixed(1)} sn`);
        }
      }
    } else if (aktif.id === 'balonTur') {
      if (aktif.asama === 'bin') {
        for (const t of aktif.turistler) t.animasyon(dt, { hiz: 0, elSalla: true });
        if (ctx.kip.aktifAd === 'balon') {
          aktif.asama = 'ucus';
          const bGrup = aktif.bKip?.balonGrup ?? aktif.bKip?.balon?.grup;
          aktif.turistler.forEach((t, i) => {
            if (bGrup) {
              t.grup.parent?.remove(t.grup);
              t.grup.position.set(i ? 0.42 : -0.42, 0.14, i ? -0.35 : 0.35);
              t.grup.rotation.y = i ? 2.4 : -0.8;
              bGrup.add(t.grup);
              sepetTuristler.push(t.grup);
            } else {
              t.grup.visible = false;
            }
          });
          bildir?.('Turistler sepette! Space ile brülörü yak, +140 m üstünde 25 sn süzül.');
        }
      } else if (aktif.asama === 'ucus') {
        const yerY = zemin.y(k.x, k.z);
        if (ctx.kip.aktifAd === 'balon' && k.y - yerY >= 140) {
          aktif.havadaSn += dt;
          if (aktif.havadaSn >= 25) {
            aktif.asama = 'inis';
            bildir?.('Harika manzara! Şimdi S ile yavaşça yere in.');
          }
        }
      } else if (aktif.asama === 'inis') {
        const yerY = zemin.y(k.x, k.z);
        if (k.y - yerY < 1.5 && k.hiz < 3.5) tamamla(80, 'Kusursuz iniş!');
      }
    } else if (aktif.id === 'zirveGorev') {
      if (k.nefes !== undefined && k.nefes < 2) aktif.nefesTukenme += dt;
      const n = aktif.noktalar[aktif.idx];
      if (Math.hypot(k.x - n.x, k.z - n.z) < n.r || (aktif.idx === 2 && k.y >= 5060)) {
        aktif.idx++;
        if (aktif.idx >= aktif.noktalar.length) {
          const nefesPrim = aktif.nefesTukenme < 1 ? 150 : 0;
          tamamla(nefesPrim, nefesPrim ? 'Kusursuz nefes yönetimi!' : `${Math.floor(aktif.sure / 60)} dk`);
        } else {
          bildir?.(`${n.ad} geçildi (${aktif.idx}/3) → sıradaki: ${aktif.noktalar[aktif.idx].ad}`);
        }
      }
    }
  }

  return {
    get aktif() { return aktif; },
    tamamlananlar: () => [...tamamSet],
    tamamlandiMi: (id) => tamamSet.has(id),
    baslat,
    iptal,
    bilgiOkundu,
    guncelle,
    elde: () => (isler?.etkin ? 'Kurye işin' : aktif?.ad ?? ctx.hikaye?.gorevAdi?.() ?? null), // yeni görev başlarsa bırakılacak iş (eldekiSorulsun)
    hedef: () => aktif?.hedef?.() ?? null,
    bilgi: () => aktif?.bilgi?.() ?? '',
    rotaYol: () => !!aktif?.rotaYol,
  };
}
