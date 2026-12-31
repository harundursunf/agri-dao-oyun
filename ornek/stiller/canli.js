// 7. Canlı gerçekçi: parlak gün ışığı, doygun ama Doğubayazıt'a uygun renkler, kodla üretilen yüzey desenleri
// (asfalt, sıva, kilit taşı kaldırım, çarşıda taş plak) ve ortam gölgesi (GTAO). Resim dosyası yok.
import * as THREE from 'three';
import { gercekAraziRengi } from './gercek.js';
import { dokuEkle, gokKur, HAVA_U, PROFIL } from './ortak.js';
import { yolGolgelendiriciEkle } from '../yol-malzeme.js';
import { DOGU, YENI } from '../ilce.js';
import { HAFIF } from '../golge-hafif.js';

const palet = {
  arazi: { yesil: '#8f9a4c', bozkir: '#bea676', kahve: '#977c5c', kaya: '#6f5b4a', gri: '#7c766e', kar: '#f6f8fa' }, // bozkır: soluk bej-kahve (turuncu değil)
  yol: { ana: '#4b4f57', ara: '#50545b', sokak: '#575a60', servis: '#5f6165', toprak: '#97805d', tas: '#8a7f72', yaya: '#bcb1a0' },
  su: '#4f8796', cizgi: '#f4f1ea', pencereCam: '#2c4250',
  cephe: ['#f2e2c4', '#e9c98f', '#f0b89a', '#cfe0c8', '#d6dde3', '#f6efe2', '#e3a47c', '#efd6a8', '#c9d3c0', '#f3d9c9', '#e7e2d6', '#d9b48a'],
  cati: ['#a8432f', '#8e3b2d', '#6d6f72', '#9a5a3c', '#b4513a'],
  tas: '#cfa67a', tasCati: '#a9845c', kavakGovde: '#5e4836', kavakTac: '#5f8f34',
  araba: { govde: '#d9842b', cam: '#1d2a33', krom: '#dcd8cf' },
};

// Kış (?mevsim=kis): karlı arazi ve damlar, karlı ağaçlar, ıslak asfalt, kapalı gök, kar yağışı
const KIS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('mevsim') === 'kis';
const YAGMUR = !KIS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('hava') === 'yagmur';
const YER = DOGU && !KIS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('yerrenk') !== '0'; // arazi rengi uydudan (yer-renk.js)
const GOK = YENI && typeof location !== 'undefined' && new URLSearchParams(location.search).get('gok') !== '0'; // görünen gök videolardaki mavide (gokKur gercek)
const kisPalet = {
  ...palet,
  arazi: { yesil: '#e8edf2', bozkir: '#f1f4f7', kahve: '#d4d8dd', kaya: '#6d6661', gri: '#8d8b88', kar: '#f7f9fb' },
  yol: { ana: '#3a3e45', ara: '#3f434a', sokak: '#5d6168', servis: '#7a7e84', toprak: '#cfd3d8', tas: '#9a948c', yaya: '#d9dbde' },
  cati: ['#eef1f4', '#e6eaee', '#dfe4e9', '#f3f5f7', '#d9dde2'],
  kavakTac: '#c9d6cf',
};

// mevcut malzemenin köşe rengi ve derinlik kaydırma ayarlarını koruyarak yeni (desenli) malzeme
const desenli = (eski, ek, katman, secenek) => dokuEkle(new THREE.MeshStandardMaterial({
  vertexColors: eski?.vertexColors ?? true, polygonOffset: eski?.polygonOffset ?? false,
  polygonOffsetFactor: eski?.polygonOffsetFactor ?? 0, polygonOffsetUnits: eski?.polygonOffsetUnits ?? 0, metalness: 0, ...ek,
}), katman, secenek);

// Telefon: arazi opakların en sonunda, gök ondan da sonra çizilir. three.js malzeme numarasına göre dizer, arazi hep ilk çiziliyordu:
// bütün ekran boyanıyor, sonra üstüne yol ve evler geliyordu (Diyadin çarşısında görünen arazi %1, boyanan %74). Yalnız renderOrder'ı
// aynı olanların içinde sona kayar. Arazinin içinde önce köy karoları: kaba arazi onların altından da geçer. Arazide derinlik LESS:
// tam eşit derinlikte eskisi gibi öbür ağ görünür.
const sonda = (r) => { const s = r.material.userData.sonCiz ?? 0; return s === 1 && r.object.name.startsWith('koy_arazi') ? 0.5 : s; };
const cizimSira = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || sonda(a) - sonda(b)
  || a.material.id - b.material.id || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;

export default {
  ad: KIS ? 'Canlı gerçekçi · kış' : 'Canlı gerçekçi',
  palet: KIS ? kisPalet : palet,
  araziRengi: gercekAraziRengi,
  yerRengi: YER,
  malzeme(tur, oz) {
    const std = (ek) => new THREE.MeshStandardMaterial({ ...oz, metalness: 0, ...ek });
    if (tur === 'arazi') return dokuEkle(std({ flatShading: false, roughness: 0.96, ...(PROFIL.mobil ? { depthFunc: THREE.LessDepth, userData: { sonCiz: 1 } } : {}) }), [[2.5, 0.08], [20, 0.1], [150, 0.07]], { sari: YER ? 0.06 : 0.3, sariOlcek: 220, kaya: true, havaTur: 'arazi', yerRenk: YER });
    // yol: kodla üretilen asfalt/çakıl dokusu, yol çizgileri, ıslaklık (yol-malzeme.js). Bilgisayarda su filmi için clearcoat
    // (pikselde ıslaklığa göre açılır; kuru yolda 0); telefonda Standard (düşük pürüzlülük + Fresnel gök yansıması)
    if (tur === 'yol') {
      const m = PROFIL.mobil ? std({ roughness: 0.88 }) : new THREE.MeshPhysicalMaterial({ ...oz, metalness: 0, roughness: 0.88, clearcoat: 1, clearcoatRoughness: 0.1 });
      return yolGolgelendiriciEkle(dokuEkle(m, [[12, 0.04]], { havaTur: 'yol', yolYeni: true }), { mobil: PROFIL.mobil });
    }
    if (tur === 'bina') return dokuEkle(std({ roughness: 0.85 }), [[1.6, 0.035]], { havaTur: 'bina' });
    if (tur === 'agac') return std({ roughness: 0.9 });
    if (tur === 'araba') return std({ roughness: 0.35, metalness: 0.25 });
    return null;
  },
  async ortam(o) {
    if (KIS) {
      HAVA_U.kar.value = 1;
      gokKur(o, { yukseklik: 24, azimut: 210, bulaniklik: 9, rayleigh: 3.0, mie: 0.012, mieG: 0.7, ton: 'notr', pozlama: 0.78, gunesGucu: 1.65, gunesRengi: '#efeee9', ortamGucu: 0.42, ortamKapali: { tepe: [5.9, 5.95, 6.1], yer: [1.4, 1.42, 1.47] }, sis: '#c3cad3', sisYogunluk: 5.5e-5 });
      const { karYagdir } = await import('../kar.js');
      karYagdir(o.sahne, o.kamera, PROFIL.mobil ? { adet: 1800, kutu: 44 } : { adet: 6000, kutu: 50 });
      o.gokMesh.visible = false; o.sahne.background = new THREE.Color('#c3cad3'); // kapalı, gri gök
    } else if (YAGMUR) {
      HAVA_U.islaklik.value = 1;
      gokKur(o, { yukseklik: 30, azimut: 220, bulaniklik: 8, rayleigh: 2.5, mie: 0.01, mieG: 0.7, ton: 'notr', pozlama: 0.66, gunesGucu: 0.55, gunesRengi: '#dfe5ee', ortamGucu: 0.32, sis: '#8c959f', sisYogunluk: 7e-5 });
      o.gokMesh.visible = false; o.sahne.background = new THREE.Color('#8f98a3');
      const { yagmurYagdir } = await import('../yagmur.js');
      yagmurYagdir(o.sahne, o.kamera, { adet: PROFIL.mobil ? 1600 : 7000 });
    } else gokKur(o, { yukseklik: 38, azimut: 228, bulaniklik: 2.4, rayleigh: 1.3, mie: 0.004, ton: 'notr', ...(HAFIF.isik ? { pozlama: 1.08, gunesGucu: 4.93, ortamGucu: 0.072 } : { pozlama: 1.0, gunesGucu: 3.4, ortamGucu: 0.1 }), gunesRengi: '#fff0d8', sis: '#c6d3de', sisYogunluk: 2.6e-5, gercek: GOK }); // hava perspektifi: 25 km'de ~%34 pus (uzak dağlar mavimsi), 5 km'de ~%2
    if (PROFIL.mobil) { o.renderer.setOpaqueSort(cizimSira); o.gokMesh.material.userData.sonCiz = 2; }
    o.gunes.shadow.radius = 2.5;
    // ?saat=HH(.5) : sabit gün saati (akan zaman oyun döngüsünden; bkz. zaman.js)
    // gün saati ön derlemeden ÖNCE kurulur (gece pencere gölgelendiricisi de ön derlemeye girsin, ilk karede yeniden
    // derleme olmasın). ?saat=HH sabit saat; yoksa kayıtlı saat ya da 16:00, akan (1 gerçek sn = 1 oyun dk).
    // Kışta ve yağmurda sis/ışık üslubun kendisinde: gün saati durgun bir yer tutucu.
    const saat = new URLSearchParams(location.search).get('saat');
    if (!KIS && !YAGMUR) {
      let kayitli; try { kayitli = JSON.parse(localStorage.getItem('agrida_kayit_v1') ?? 'null')?.saat; } catch {}
      const { zamanKur } = await import('../zaman.js');
      o.zaman = zamanKur(o, { saat: saat !== null ? +saat : kayitli ?? 16, hiz: saat !== null ? 0 : 1, yer: o.yerYansi });
    } else o.zaman = { saat: 12, hiz: 0, gece: 0, yukseklik: 30, guncelle() {}, ayarla() {} };

    // kaldırım: 40×20 cm kilit taşı; yaya çarşısı: caddeye hizalı taş plak
    const s = o.dunya.gruplar.sokak, kaldirim = s?.getObjectByName('kaldirim') ?? s?.getObjectByName('kaldirim_yaya'), doseme = s?.getObjectByName('yaya_doseme');
    if (kaldirim) kaldirim.material = desenli(kaldirim.material, { roughness: 0.9 }, [[3, 0.04]], { parke: { en: 0.4, boy: 0.2, harc: 0.012, koyu: 0.35 } });
    if (doseme) doseme.material = desenli(doseme.material, { roughness: 0.85, map: doseme.material.map }, [[4, 0.03]], {});
    if (doseme && DOGU) (await import('../carsi-doseme.js')).carsiKisBagla(doseme.material); // kışın çiğnenmiş çarşı

    // gölgelendiricileri ilk kareden önce paralel derle (ilk saniyelerdeki takılmayı azaltır). Beklenmez: derleme ekran kartı
    // sürücüsünde sürerken ornek.js araçları ve arayüzü kurar (açılış bu kadar kısalır); ilk kare bitmiş programları kullanır,
    // bitmemiş olanı orada bekler. o.onDerleme: söz (ölçüm için), o.onDerlemeMs: süre.
    if (o.onDerle) o.onDerle.toplu(o.sahne, o.kamera, o.dunya.surus); // telefon: görünür dünya sürücüye gönderilir, ilk karede beklenir (on-derle.js)
    else { const t0 = performance.now(); o.onDerleme = o.renderer.compileAsync(o.sahne, o.kamera).then(() => { o.onDerlemeMs = Math.round(performance.now() - t0); console.info('gölgelendirici ön derleme süre', o.onDerlemeMs, 'ms'); }, (h) => console.warn('ön derleme atlandı', h)); }

    // ortam gölgesi (köşelerde, duvar diplerinde koyulaşma); ?ao=0 kapatır (zayıf ekran kartı için)
    // telefon: işlem geçişi (köşe gölgesi) yok; uyarlamalı çözünürlük. Keskin başlar (ornek.js: orta 1,75 / yüksek 2,0).
    // 45 karelik ortalama kare sınırını (PROFIL.kareSinir, telefonda 30 FPS) tutmuyorsa bir adım (0,1) iner. İnmek kareyi
    // en az %5 hızlandırmadıysa (darboğaz piksel değil, üçgen ya da işlemci) geri çıkar ve 90 sn inmez: görüntü boşuna
    // bulanıklaşmaz. Sınırı rahat tutarsa (3 pencere) bir adım çıkmayı dener; tutamazsa geri iner, 60 sn yeniden denemez.
    // Açılışın ilk 10 sn'si ve çizimsiz aralar (garaj açıkken, 500 ms üstü) sayılmaz. Kare sınırı yoksa eski eşikler (36 / 24 ms).
    if (PROFIL.mobil) {
      const r = o.renderer;
      const enAz = { dusuk: 0.85, orta: 1.2, yuksek: 1.4 }[PROFIL.kalite] ?? 1.0, enCok = r.getPixelRatio();
      const butce = PROFIL.kareSinir ? 1000 / PROFIL.kareSinir : 0;
      const agirEsik = butce ? butce * 1.12 : 36, hafifEsik = butce ? butce * 1.04 : 24;
      const olcumBas = performance.now() + 10000;
      let olcek = enCok, say = 0, top = 0, onceki = 0, rahat = 0, deneme = null, inmeKilit = 0, cikmaKilit = 0;
      const ayarla = (yeni, neden) => { olcek = Math.round(yeni * 100) / 100; r.setPixelRatio(olcek); console.info('çözünürlük ölçeği', olcek.toFixed(2), neden); };
      o.ciz = (s, k) => {
        const t = performance.now(), ara = t - onceki; onceki = t;
        if (t > olcumBas && ara < 500) { top += ara; say++; }
        if (say >= 45) {
          const ort = top / say; say = 0; top = 0;
          const agir = ort > agirEsik, hafif = ort < hafifEsik;
          if (deneme) { // son adımın sonucu
            if (deneme.yon < 0 && ort > deneme.ort * 0.95) { ayarla(deneme.olcek, `inmek hızlandırmadı (${deneme.ort.toFixed(1)} → ${ort.toFixed(1)} ms), 90 sn inmez`); inmeKilit = t + 90000; }
            else if (deneme.yon > 0 && agir) { ayarla(deneme.olcek, `çıkınca tutamadı (${ort.toFixed(1)} ms), 60 sn denemez`); cikmaKilit = t + 60000; }
            deneme = null; rahat = 0;
          } else if (agir && olcek > enAz && t > inmeKilit) {
            deneme = { yon: -1, olcek, ort }; ayarla(Math.max(enAz, olcek - 0.1), `ağır (${ort.toFixed(1)} ms)`); rahat = 0;
          } else if (hafif && olcek < enCok && t > cikmaKilit) {
            if (++rahat >= 3) { deneme = { yon: 1, olcek, ort }; ayarla(Math.min(enCok, olcek + 0.1), `rahat (${ort.toFixed(1)} ms), çıkmayı dener`); rahat = 0; }
          } else rahat = 0;
        }
        r.render(s, k);
      };
      return;
    }
    if (new URLSearchParams(location.search).get('ao') === '0') return;
    const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/GTAOPass.js'), import('three/addons/postprocessing/OutputPass.js'),
    ]);
    const r = o.renderer, pr = r.getPixelRatio();
    const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType, samples: 4 }));
    comp.addPass(new RenderPass(o.sahne, o.kamera));
    const ao = new GTAOPass(o.sahne, o.kamera, Math.round(innerWidth / 2), Math.round(innerHeight / 2)); // yarım çözünürlük
    ao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 12 });
    comp.addPass(ao);
    comp.addPass(new OutputPass());
    // uyarlamalı: ortalama kare süresi 30 ms üstündeyse (yaklaşık 33 FPS altı) köşe gölgesi kendiliğinden kapanır
    // köşe gölgesi ilk 1,5 sn kapalı: gölgelendiricisi menü ekrandayken derlenir (görüntü kipinde hemen açık)
    let aoAcik = /[?&]foto/.test(location.search), sayac = 0, toplam = 0, onceki = performance.now();
    if (!aoAcik) setTimeout(() => { aoAcik = true; sayac = 0; toplam = 0; }, 1500);
    // dinamik çözünürlük: 60 karelik ortalama 34 ms'yi aşarsa piksel oranı 0,6'ya kadar iner, 22 ms altında geri çıkar
    const prEn = r.getPixelRatio();
    let olcek = prEn, dSayac = 0, dToplam = 0;
    const prAyarla = (yeni) => { olcek = yeni; r.setPixelRatio(olcek); comp.setPixelRatio?.(olcek); console.info("çözünürlük ölçeği", olcek.toFixed(2)); };
    o.ciz = (s, k) => {
      const simdi = performance.now(), dt = simdi - onceki; onceki = simdi;
      if (aoAcik && dt < 200) {
        toplam += dt;
        if (++sayac === 90) { if (toplam / sayac > 30) { aoAcik = false; console.info('köşe gölgesi kapatıldı, kare süresi', (toplam / sayac).toFixed(1), 'ms'); } sayac = 0; toplam = 0; }
      }
      if (dt < 200) {
        dToplam += dt;
        if (++dSayac === 60) {
          const ort = dToplam / dSayac;
          if (ort > 34 && olcek > 0.6) prAyarla(Math.max(0.6, olcek - 0.15));
          else if (ort < 22 && olcek < prEn) prAyarla(Math.min(prEn, olcek + 0.1));
          dSayac = 0; dToplam = 0;
        }
      }
      // kabin kamerasında köşe gölgesi atlanır: kabinin kendi ışık hesabı var (kabin-isik.js); AO geçişi, gölgelendiricide
      // gizlenen sürücü kollarını ve normalsiz ayna ağını da görüp siyaha boyuyordu. Zincir aynı kalır (yeniden derleme yok)
      ao.enabled = !r.kabinde; r.dogrusalCizim = aoAcik; // dogrusalCizim: arac-ayna.js dokusunu ana çizimin renk yoluna uydurur
      if (aoAcik) comp.render(); else r.render(s, k);
    };
    o.boyut = (w, h) => { comp.setSize(w, h); ao.setSize(Math.round(w / 2), Math.round(h / 2)); };
  },
};
