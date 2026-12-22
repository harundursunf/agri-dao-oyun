// Keşif 4x4, yeni gövde (2026-12-19; özgün, markasız, logo ve yazı yok). Hedef: Whitepass kalitesinde gerçekçi arazi aracı.
// Kutu gibi dik hatlı 5 kapılı arazi aracı: düz yan paneller (omuz çizgili), 3–4 cm yuvarlatılmış kenarlar, yüksek bel çizgisi,
// dik ön cam, siyah sert tavan ve direkler (iki renk), kare kesimli iri çamurluk kemerleri (dokulu siyah plastik, cıvatalı),
// yatay çıtalı ızgara (arkasında radyatör) ve krom çerçeveli yuvarlak LED farlar, vinçli çelik tampon (sis farlı), kaya
// korumaları, büyük ayna, platform tavan bagajı (LED bar, bidonlar, kurtarma tahtaları, çanta, kürek, kriko), arka kapıda açık
// jantlı gerçek stepne (tekerleklerin 5. örneği), dikey LED stoplar, görünür menteşeler ve süspansiyon; kapı/kaput/bagaj
// derzleri ve karakter çizgileri gölgelendiricide. Kaput tek parça ızgara yüzey (bombe + güç kabartısı).
// Gövde ve kabin dolu bloklardır ama içi görünür: gövdenin üst yüzü kabinin altında çizilmez, kabin kabuğu cam yerlerinde
// açılır (ayrıntı malzemesi çift yüzlü). Boya: pullu metalik alt katman + vernik, açık hava yansıma ortamı (arac-ortam.js).
// Lastik, jant, iç mekân, silecek ve lamba kanalları arac-kesif.js ile ortak (lastik ağı R 0,40 için kurulu, burada ×1,175:
// R 0,47; iz 0,80, dingil 1,55). Kir, çamur, kar (üst yüzey), karda sürüş (dişte kar, gövdede yapışık kar) ortak gölgelendirici.
// Bütçe: masaüstü ≤ 12 çizim çağrısı; telefon (mobil) ≤ 40 bin üçgen, ≤ 12 çizim (ince ayrıntılar kurulmaz; kesif-dene denetler).
// Sözleşme: kesifAraciOlustur ile aynı + onCam (ön cam düzlemi: cam-camur.js bunu okur), karSurusAyarla(teker, sicrama).
import * as THREE from './lib/three.module.js';
import { toCreasedNormals } from './lib/jsm/utils/BufferGeometryUtils.js';
import { C, lambaMalzemesiKur, MALZ } from './arac-ic.js';
import { M, K, Yigin, ayrintiMalzemesi, plakaYedekMalzeme, yerYansimasi, yumusak } from './arac-ortak.js';
import { icMekanKur, icYiginHazirla, arkaSiraKur } from './arac-ic-kur.js';
import { KABIN_TON } from './kabin-isik.js';
import { doku } from './varlik.js';
import { havaOrtamBagla } from './arac-ortam.js';
import {
  boyaMalzemeBagla, kesifAyrintiMalzemesi, kesifTekerMalzemesi, kesifTekerYigini, silecekGeometrisi,
  YEDEK_CAMUR, YEDEK_SICRAMA, YEDEK_LASTIK_R, YEDEK_NORMAL,
} from './arac-kesif.js';

// ---- fizik ve ana ölçüler (m) ----
const R = 0.47, IZ = 0.80, AKS = 1.55; // R: ~37" iri arazi lastiği (lastik ağı 0,40 için kurulu: örnekte ×1,175 ölçeklenir)
const TEKER_OLCEK = R / 0.40;
const TEK = [[IZ, AKS], [-IZ, AKS], [IZ, -AKS], [-IZ, -AKS]];
const BS = 0.03;                  // gövde çekme pahı (kenar yuvarlaklığı, dışa)
const GX = 0.90;                  // yan panel (kapı) yarı genişliği
const BEL = 1.30;                 // bel çizgisi (cam altı)
const Z_ON = 2.27, Z_ARKA = -2.21; // ön yüz / arka yüz
const KX = 0.87;                  // kabin (cam evi) yarı genişliği (tabanda)
const GOZ = [0.40, 1.60, 0.10];
// ön cam: dış yüzey tabanı ve yukarı yönü (z, y düzleminde), dış normal
const CAM_YON = new THREE.Vector2(-0.28, 0.55).normalize();  // (dz, dy)
const CAM_N = new THREE.Vector2(CAM_YON.y, -CAM_YON.x);       // (nz, ny): öne-yukarı
const CAM_TABAN = new THREE.Vector2(0.945 + CAM_N.x * BS, 1.29 + CAM_N.y * BS); // (z, y)
const CAM_BOY = 0.617;
const camNokta = (s, ofs = 0) => [CAM_TABAN.x + CAM_YON.x * s + CAM_N.x * ofs, CAM_TABAN.y + CAM_YON.y * s + CAM_N.y * ofs]; // (z, y)
const Z_CAM_ON = CAM_TABAN.x, Z_CAM_UST = camNokta(CAM_BOY)[0];
const kabinDaral = (y) => 1 - 0.055 * Math.min(1, Math.max(0, (y - BEL) / 0.6)); // tavana doğru içe eğim
const kabinX = (y) => KX * kabinDaral(y);

const STEPNE = [0, 1.17, Z_ARKA - 0.225]; // arka kapıdaki stepnenin merkezi (dış yüzü arkaya bakar)
const SILECEK_PIVOT = [0.60, -0.06], SILECEK_S0 = 0.03, SILECEK_ACI = 1.95;
// hem [x, y, z] dizisi hem {x, y, z} olarak okunan nokta (ışıklar ikisini de kullanır)
const nokta = (x, y, z) => Object.assign([x, y, z], { x, y, z });

const BOYA_SIYAH = '#141619', PLASTIK = '#16181a', CELIK = '#2a2d31', ALU = '#8c9197';

// ---------------------------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------------------------
// (z, y) dış hattı X boyunca çek: kal = toplam kalınlık (kapak→kapak), egim = kapaktaki pah, pah = yan duvar genişlemesi
function cek(noktalar, kal, { egim = 0.035, pah = BS, seg = 4, delikler = [] } = {}) {
  const s = new THREE.Shape(noktalar.map(([z, y]) => new THREE.Vector2(z, y)));
  for (const d of delikler) s.holes.push(new THREE.Path(d.map(([z, y]) => new THREE.Vector2(z, y))));
  const derin = Math.max(0.002, kal - 2 * egim);
  const g = new THREE.ExtrudeGeometry(s, { depth: derin, bevelEnabled: true, bevelThickness: egim, bevelSize: pah, bevelSegments: seg, curveSegments: 4, steps: 1 });
  g.translate(0, 0, -derin / 2);
  g.rotateY(-Math.PI / 2); // şekil x → dünya z, çekme → dünya x
  return g;
}
// pürüzsüz pah, keskin büyük yüzeyler (35° üstü kırık kalır)
function kirik(g, aci = 0.62) { g.deleteAttribute('normal'); const n = toCreasedNormals(g, aci); g.dispose(); return n; }
// süperelips üst yay (kare köşeli kemer): zc merkez, r yarıçap, yKes altındaki uçlar kesilir; z artarak (arkadan öne)
function kemerYay(zc, yc, rx, ry, yKes, p = 0.55, n = 22) {
  const t0 = Math.asin(Math.min(0.999, Math.pow(Math.max(0, (yKes - yc) / ry), 1 / p)));
  const r = [];
  for (let i = 0; i <= n; i++) {
    const t = Math.PI - t0 - ((Math.PI - 2 * t0) * i) / n, c = Math.cos(t), sn = Math.abs(Math.sin(t));
    r.push([zc + rx * Math.sign(c) * Math.pow(Math.abs(c), p), yc + ry * Math.pow(sn, p)]);
  }
  return r;
}

// xy düzleminde yuvarlak köşeli dikdörtgen plaka (z ∈ [0, d]; ön yüzü +z): ayna camları
function yuvarlakPlaka(w, h, r, d, seg = 5) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg });
}
// Ayna yönü: merkezdeki c noktasından göze ve arkaya (bakilan) giden yönlerin açıortayı cam normalidir: sürücü aynada arkayı
// görür (yansıma ortam haritasında ufku, yeri ve göğü gösterir). Dönen: taban matrisi (yerel +z = cam normali)
function aynaMatrisi(c, goz, bakilan) {
  const n = new THREE.Vector3().subVectors(goz, c).normalize().add(bakilan.clone().normalize()).normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(n).normalize(), v = new THREE.Vector3().crossVectors(n, u);
  return new THREE.Matrix4().makeBasis(u, v, n).setPosition(c);
}

export function kesif2AraciOlustur({ mobil = false, renk = '#b5541c', plaka = '04 AG 404', plakaMalzemesi = null } = {}) {
  const L = mobil ? 1 : 2, az = L < 2;
  const plakaMalz = typeof plakaMalzemesi === 'function' ? plakaMalzemesi : plakaYedekMalzeme;
  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'kesif_araci';

  const U = {
    uKir: { value: 0 }, uToz: { value: 0 }, uKar: { value: 0 }, uKarSicrama: { value: 0 }, uKarTeker: { value: 0 },
    uCamurDoku: { value: YEDEK_CAMUR }, uSicramaDoku: { value: YEDEK_SICRAMA },
    uLastikRenk: { value: YEDEK_LASTIK_R }, uLastikNormal: { value: YEDEK_NORMAL },
    uOrtamHava: { value: 0 }, // 1: açık hava yansıma ortamı bağlı (arac-ortam.js)
    uLedBar: { value: 0 },    // tavan LED barının ışıması (lamba kanalı 9; ledBarAyarla)
  };
  const lamba = lambaMalzemesiKur();
  const uSabit = { value: new THREE.Vector2(1.4, 1.0) };

  // ---- malzemeler ----
  // metalik vernikli boya: alt katman pullu metalik (orta pürüzlü, boya renginde yansır), üstünde keskin yansıyan vernik;
  // ortam yansıması güçlü (gök, kar, ufuk: arac-ortam.js). Kir/çamur/kar gölgelendiricisi ortak; kirde ve karda vernik söner
  const boyaM = new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0.42, roughness: 0.44, clearcoat: 1.0, clearcoatRoughness: 0.035 });
  boyaMalzemeBagla(boyaM, U);
  { // derzler: kapı, kaput, bagaj kapağı ve depo kapağı (ince koyu çizgi; uzakta söner); kirden önce
    const eski = boyaM.onBeforeCompile;
    boyaM.onBeforeCompile = (sh, r) => {
      eski(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('float kirOran = 0.0;', `// kabinin altında gövdenin üst yüzü yok (gövde dolu blok: içerisi, torpido ve koltuklar görünsün)
if (vKP.y > 1.26 && normalize(vKN).y > 0.6 && vKP.z < 0.905 && vKP.z > -2.105 && abs(vKP.x) < 0.835) discard;
{
  float aa = max(fwidth(vKP.z), fwidth(vKP.y)), sonum = 1.0 - smoothstep(0.004, 0.018, aa);
  float cizgi(float d) { return 0.0; }
  float g = 0.0, ys = step(0.585, vKP.y) * step(vKP.y, ${(BEL - 0.004).toFixed(3)});
  float yan = smoothstep(0.85, 0.97, abs(normalize(vKN).x)), ust = smoothstep(0.80, 0.95, normalize(vKN).y), arka = smoothstep(0.80, 0.95, -normalize(vKN).z);
  #define DERZ(d) (1.0 - smoothstep(0.0022, 0.0022 + aa * 1.6, abs(d)))
  g = max(g, DERZ(vKP.z - 0.985) * ys * yan);
  g = max(g, DERZ(vKP.z + 0.065) * ys * yan);
  g = max(g, DERZ(vKP.z + 1.045) * ys * yan * step(1.00, vKP.y));
  g = max(g, DERZ(vKP.y - 0.598) * step(-1.045, vKP.z) * step(vKP.z, 0.985) * yan);
  g = max(g, DERZ(abs(vKP.x) - 0.845) * step(1.10, vKP.z) * ust);
  g = max(g, DERZ(vKP.z - 1.085) * step(abs(vKP.x), 0.845) * ust);
  g = max(g, DERZ(vKP.z - 2.197) * step(abs(vKP.x), 0.845) * ust);
  g = max(g, DERZ(abs(vKP.x) - 0.835) * step(0.62, vKP.y) * step(vKP.y, 1.27) * arka);
  { vec2 q = abs(vec2(vKP.z + 1.40, vKP.y - 1.231)) - vec2(0.058, 0.019); // yakıt kapağı (sağ arka, kemerin üstünde)
    g = max(g, DERZ(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.012) * step(vKP.x, 0.0) * yan); }
  diffuseColor.rgb *= 1.0 - g * sonum * 0.85;
}
float kirOran = 0.0;`).replace('float cizgi(float d) { return 0.0; }', '')
        // metalik pul: nesne uzayında ~1,3 mm hücreler, her biri rastgele eğik küçük ayna (yalnız alt katman; vernik düz kalır).
        // Yakında ışıldar; hücre piksel altına inince söner (uzakta kırpışmaz), kirli ve karlı yerde yok
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
material.clearcoatF0 = vec3(0.05); // kalın vernik (0,04 yerine): yansımalar biraz daha belirgin`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ // yan panelde karakter çizgileri: cam altında omuz çizgisi (üstü hafif içe çekik) ve marşpiyel üstünde ince kabartı
  float yanK = smoothstep(0.85, 0.97, abs(normalize(vKN).x));
  float hK = -0.0045 * smoothstep(-0.011, 0.011, vKP.y - 1.228) + 0.0030 * exp(-pow((vKP.y - 0.735) / 0.014, 2.0));
  normal = kKabart(-vViewPosition, normal, hK * yanK, faceDirection);
}
{
  vec3 pp = vKP * 760.0;
  float pg = (1.0 - smoothstep(0.35, 1.3, length(fwidth(pp)))) * (1.0 - max(max(kirOran, karOran), tozOran * 2.0));
  vec3 hc = floor(pp);
  normal = normalize(normal + (vec3(kHash(hc), kHash(hc + 17.3), kHash(hc + 41.7)) * 2.0 - 1.0) * 0.17 * pg);
}`);
    };
    boyaM.customProgramCacheKey = () => 'agrida-kesif2-boya-v5';
  }
  // Ayrıntı malzemesi çift yüzlü: kabin (dolu blok) cam yerlerinde çizilmez (disMi = 2 köşeler), içeriden direkler ve arka
  // duvar görünür; dışarıdan camın arkasında iç mekân (koltuklar, direksiyon, sürücü) seçilir
  const ayrM = kesifAyrintiMalzemesi(lamba.uL, uSabit, U);
  ayrM.side = THREE.DoubleSide;
  // Kabin kamerasında (uKabinIc = 1) kabin hacminin içine uzanan dış parçalar çizilmez: iri lastik ve çamurluk astarının arka ucu
  // ayak boşluğunun, arkadakiler bagaj yanının içinde kalır (gerçek araçta orada davlumbaz kabartması olur). Sürerken üstleri
  // karla kaplanınca kabinden bakan "ayaklarımın dibinden dışarısı, kar görünüyor" diyordu. Dış görünümde hepsi aynen çizilir.
  // Kutu: iç duvarın içi, taban ile bel arası, arka duvar ile ön taban perdesi arası (z1 kokpit kurulunca kesinleşir)
  const uKabinIc = { value: 0 }, kabinKutu = { x: GX - 0.045, y0: 0.51, y1: BEL - 0.04, z0: -2.12, z1: 1.17 };
  {
    const eski = ayrM.onBeforeCompile, f = (v) => v.toFixed(4);
    const ustC = camNokta(CAM_BOY, -BS), aEgim = (ustC[0] - 0.945) / (ustC[1] - BEL);
    ayrM.onBeforeCompile = (sh, r) => {
      eski(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace(AYNA_ESKI, AYNA_YENI).replace('#include <color_fragment>', `#include <color_fragment>
if (vDis > 1.5) {
  vec3 nK = normalize(vKN); float y = vKP.y, z = vKP.z, ax = abs(vKP.x);
  bool camYeri = false;
  if (abs(nK.x) > 0.6) { // yan camlar (ön kapı, arka kapı, arka yan)
    float aOn = ${f(0.945 - 0.075)} + ${f(aEgim)} * (y - ${f(BEL)}), arka = mix(-2.05, -2.0, clamp((y - 1.38) / 0.42, 0.0, 1.0));
    camYeri = y > 1.36 && y < 1.80 && ((z < aOn && z > 0.02) || (z < -0.11 && z > -0.975) || (z < -1.115 && z > arka));
  } else if (nK.z > 0.35) { // ön cam
    float sC = dot(vec2(z - ${f(CAM_TABAN.x)}, y - ${f(CAM_TABAN.y)}), vec2(${f(CAM_YON.x)}, ${f(CAM_YON.y)}));
    float xs = mix(0.79, 0.74, clamp((sC - 0.04) / ${f(CAM_BOY - 0.085)}, 0.0, 1.0)) * (1.0 - 0.055 * clamp((y - ${f(BEL)}) / 0.6, 0.0, 1.0));
    camYeri = sC > 0.04 && sC < ${f(CAM_BOY - 0.045)} && ax < xs;
  } else if (nK.z < -0.6) { // arka cam
    camYeri = y > 1.37 && y < 1.80 && ax < mix(0.74, 0.70, clamp((y - 1.37) / 0.43, 0.0, 1.0));
  }
  // kabin bloğunun alt yüzü (bel hizasında, aşağı bakan): çift yüzlü çizimde kabinin içinde yatay bir tabla gibi görünüp
  // koltukları, direksiyonun alt yarısını ve torpidonun altını kesiyordu
  if (nK.y < -0.5 && y < ${f(BEL + 0.02)}) camYeri = true;
  if (camYeri) discard;
  if (uKabinIc > 0.5) diffuseColor.rgb = vec3(0.175, 0.166, 0.150); // kabinden: direk ve çerçeve döşemesi (kumaş)
} else if (vDis > 0.5 && uKabinIc > 0.5 && abs(vKP.x) < ${f(kabinKutu.x)} && vKP.y > ${f(kabinKutu.y0)} && vKP.y < ${f(kabinKutu.y1)} && vKP.z > ${f(kabinKutu.z0)} && vKP.z < ${f(kabinKutu.z1)}) discard;`)
        .replace('#include <common>', '#include <common>\nuniform float uKabinIc, uKNotr, uKPoz;')
        .replace('#include <tonemapping_fragment>', KABIN_TON.replace('uKNotr', '( uKNotr * uKabinIc * step( 1.5, vDis ) )')); // kabin çerçevesi iç döşemeyle aynı tonda
      sh.uniforms.uKabinIc = uKabinIc; sh.uniforms.uKNotr = icm.uIsik.uKNotr; sh.uniforms.uKPoz = icm.uIsik.uKPoz;
    };
    ayrM.customProgramCacheKey = () => 'agrida-kesif2-ayrinti-v5|' + kabinKutu.z1.toFixed(4);
  }
  // Ayna gibi yüzeylerde (krom, pürüz < 0,1) ortam yansıması yer kısmasına uğramaz: aynalar arkadaki ufku, yeri ve göğü
  // olduğu gibi gösterir (öbür yüzeylerde yer yansıması kısık kalır)
  const AYNA_ESKI = 'envMapColor.rgb * envMapIntensity * yerOrtu( reflectVec )';
  const AYNA_YENI = 'envMapColor.rgb * envMapIntensity * mix( 1.0, yerOrtu( reflectVec ), smoothstep( 0.06, 0.2, roughness ) )';
  const temizIcM = ayrintiMalzemesi(lamba.uL, uSabit);
  {
    const eski = temizIcM.onBeforeCompile;
    temizIcM.onBeforeCompile = (sh, r) => { eski(sh, r); sh.fragmentShader = sh.fragmentShader.replace(AYNA_ESKI, AYNA_YENI); };
    temizIcM.customProgramCacheKey = () => 'agrida-kesif2-ic-v1';
  }
  const uCamIc = { value: 1.0 };
  const camM = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: 1.0, roughness: 0.02, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide });
  camM.userData.outlineParameters = { visible: false };
  camM.forceSinglePass = true; // saydam + çift yüzlü malzemeyi three.js iki geçişte çizer ve her karede iki kez program denetler; düz camlarda tek geçiş yeter
  camM.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uCamIc = uCamIc;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uCamIc;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (diffuseColor.a < 0.88) diffuseColor.a *= uCamIc;');
  };
  camM.customProgramCacheKey = () => 'agrida-kesif2-cam-v1';

  doku('camur_renk').then((t) => { if (t) U.uCamurDoku.value = t; });
  doku('camur_sicrama.png', { tekrar: false }).then((t) => { if (t) U.uSicramaDoku.value = t; });
  doku('lastik_dis_renk').then((t) => { if (t) U.uLastikRenk.value = t; });
  doku('lastik_dis_normal', { renk: false }).then((t) => { if (t) U.uLastikNormal.value = t; });

  const boya = new Yigin(), ayr = new Yigin(), ic = icYiginHazirla(new Yigin()), cam = [], yanAynalar = [];
  ayr.ince = ic.ince = !az;
  boya.ayar('#ffffff', [0, 0]);
  const camDortgen = (a, b, c, d, n, rgba) => { for (const p of [a, b, c, a, c, d]) cam.push({ p, n, c: rgba }); };
  const SEG = az ? 2 : 4;
  const KN = az ? 12 : 22; // kemer yayının nokta sayısı (telefonda yarısı: kemer kaplaması ve astarı ~2 bin üçgen hafifler)

  // ============================ 1) ALT GÖVDE: düz yan paneller, kaput, kare kemerler ============================
  let kaputY = () => 1.25; // kaput yüzeyi yüksekliği (x, z): aşağıda kurulur
  const kabinAralik = [0, 0];  // kabin kabuğunun ayrıntı yığınındaki köşe aralığı (cam yerleri gölgelendiricide açılır)
  {
    const yk = 0.58, rx = 0.59, ry = 0.63; // kemer: çıkış yüksekliği ve yay (pah 3 cm içeri: açıklık ~0.60)
    const hat = [
      [Z_ON - BS - 0.02, 0.62], [Z_ON - BS, 0.80], [Z_ON - BS, 1.14], [Z_ON - BS - 0.02, 1.175],
      [1.10, 1.255], [1.00, BEL - BS], [-2.14, BEL - BS], [Z_ARKA + BS, BEL - BS - 0.03], [Z_ARKA + BS, 0.62], [-2.165, 0.60],
      ...kemerYay(-AKS, R, rx, ry, yk, 0.55, KN), [-0.93, 0.53], [0.93, 0.53], ...kemerYay(AKS, R, rx, ry, yk, 0.55, KN), [2.19, 0.60],
    ];
    boya.geo(kirik(cek(hat, 2 * GX, { egim: 0.04, pah: BS, seg: SEG })));
    // kaput: tek parça yüzey (ayrı kutu değil). Derz çizgilerinin içindeki ızgara ağ kaputun eğimine oturur: enine hafif bombe +
    // ortada yumuşak omuzlu, öne doğru daralan güç kabartısı; kenarlarda ve uçlarda sıfıra iner (düz gövdeyle dikişsiz birleşir)
    const kEgim = Math.atan2(1.255 - 1.175, 2.22 - 1.10);
    const Z_K0 = 1.10, Z_K1 = 2.195, X_K = 0.845;
    const kaputDuz = (z) => 1.175 + (2.22 - z) * Math.tan(kEgim) + BS / Math.cos(kEgim);
    const kaputEk = (x, z) => {
      const uc = yumusak(Z_K0, Z_K0 + 0.10, z) * (1 - yumusak(Z_K1 - 0.14, Z_K1, z));
      const bombe = 0.010 * (1 - (x / X_K) ** 2) * uc;
      const w = 0.43 - 0.11 * (z - Z_K0) / (Z_K1 - Z_K0);
      const kabarti = 0.021 * (1 - yumusak(w - 0.11, w + 0.11, Math.abs(x))) * yumusak(Z_K0 + 0.02, Z_K0 + 0.26, z) * (1 - yumusak(Z_K1 - 0.40, Z_K1 - 0.03, z));
      return 0.0015 + bombe + kabarti;
    };
    kaputY = (x, z) => kaputDuz(z) + kaputEk(x, z);
    {
      const nx = az ? 12 : 28, nz = az ? 8 : 18, e = 0.004;
      const P = (i, j) => { const x = -X_K + (2 * X_K * i) / nx, z = Z_K0 + ((Z_K1 - Z_K0) * j) / nz; return [x, kaputY(x, z), z]; };
      const N = (i, j) => { // çözümsel normal (merkezî fark)
        const [x, , z] = P(i, j), dx = (kaputY(x + e, z) - kaputY(x - e, z)) / (2 * e), dz = (kaputY(x, z + e) - kaputY(x, z - e)) / (2 * e), L = Math.hypot(dx, 1, dz);
        return [-dx / L, 1 / L, -dz / L];
      };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), na = N(i, j), nb = N(i + 1, j), nc = N(i + 1, j + 1), nd = N(i, j + 1);
        boya.ucgen(a, c, b, na, nc, nb); boya.ucgen(a, d, c, na, nd, nc);
      }
    }
    // kaputun iki yanında havalandırma çıtaları (yüzeye oturur)
    const kM = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(kEgim));
    ayr.ayar(PLASTIK, M.DOKULU);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const z = 1.24 + i * 0.045; ayr.yKutu(0, 0, 0, 0.22, 0.012, 0.016, 0.004, 1, kM(s * 0.63, kaputY(s * 0.63, z) + 0.001, z)); }
  }

  // ============================ 2) KABİN: siyah sert tavan ve direkler, camlar ============================
  {
    const ust = camNokta(CAM_BOY, -BS);
    const hat = [[0.945, BEL - 0.02], [ust[0], ust[1]], [0.61, 1.872], [-2.03, 1.876], [-2.095, 1.85], [-2.145, BEL - 0.02]];
    const g = cek(hat, 2 * KX, { egim: 0.045, pah: BS, seg: SEG });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * kabinDaral(p.getY(i)));
    ayr.ayar(BOYA_SIYAH, [0.28, 0.25]);
    kabinAralik[0] = ayr.P.length / 3;
    ayr.geo(kirik(g));
    kabinAralik[1] = ayr.P.length / 3;
    // camlar: koyu füme, yansımalı; kenarı siyah çerçeve (kabin)
    const camR = [0.10, 0.12, 0.14, 0.62];
    const yanCam = (s, nok) => { // nok: (z, y) dörtgen, x kabin yüzeyinde
      const P = nok.map(([z, y]) => [s * (kabinX(y) + 0.004), y, z]);
      const n = [s, 0, 0];
      if (s > 0) camDortgen(P[0], P[1], P[2], P[3], n, camR); else camDortgen(P[0], P[3], P[2], P[1], n, camR);
    };
    const aOn = (y) => { const t = (y - BEL) / (ust[1] - BEL); return 0.945 + (ust[0] - 0.945) * t - 0.075; }; // A direği arkası
    for (const s of [1, -1]) {
      yanCam(s, [[aOn(1.36), 1.36], [aOn(1.80), 1.80], [0.02, 1.80], [0.02, 1.36]]);
      yanCam(s, [[-0.11, 1.36], [-0.11, 1.80], [-0.975, 1.80], [-0.975, 1.36]]);
      yanCam(s, [[-1.115, 1.36], [-1.115, 1.80], [-2.0, 1.80], [-2.05, 1.38]]);
    }
    // ön cam (dış yüzeyin 4 mm önünde)
    const camP = (s, x) => { const [z, y] = camNokta(s, 0.004); return [x * kabinDaral(y), y, z]; };
    const nC = [0, CAM_N.y, CAM_N.x];
    camDortgen(camP(0.04, 0.79), camP(0.04, -0.79), camP(CAM_BOY - 0.045, -0.74), camP(CAM_BOY - 0.045, 0.74), nC, [0.10, 0.12, 0.13, 0.5]);
    // arka cam (hafif eğik)
    const aY = (y) => -2.145 - BS - 0.004 + (y - BEL) * 0.12;
    camDortgen([0.74, 1.37, aY(1.37)], [-0.74, 1.37, aY(1.37)], [-0.70, 1.80, aY(1.80) + 0.04], [0.70, 1.80, aY(1.80) + 0.04], [0, 0.1, -1], camR);
  }

  // ============================ 3) ÇAMURLUK KEMERLERİ (dokulu plastik, cıvatalı), KAYA KORUMASI, AYNA, KOLLAR ============================
  {
    ayr.ayar(PLASTIK, M.DOKULU);
    for (const zc of [AKS, -AKS]) {
      const dis = kemerYay(zc, R, 0.68, 0.72, 0.52, 0.55, KN), icY = kemerYay(zc, R, 0.57, 0.605, 0.54, 0.55, KN).reverse();
      const hat = [...dis, ...icY];
      for (const s of [1, -1]) {
        const g = cek(hat, 0.105, { egim: 0.018, pah: 0.012, seg: 2 });
        g.translate(s * (GX + 0.035), 0, 0);
        ayr.geo(kirik(g));
      }
      // çamurluk astarı (kemerin içi siyah): turuncu iç duvarı örter
      ayr.ayar('#0f1012', M.DOKULU);
      { const g = cek([...kemerYay(zc, R, 0.575, 0.612, 0.55, 0.55, KN), ...kemerYay(zc, R, 0.55, 0.585, 0.55, 0.55, KN).reverse()], 0.36, { egim: 0.004, pah: 0.002, seg: 1 });
        for (const s of [1, -1]) ayr.geo(g.clone().translate(s * 0.72, 0, 0)); g.dispose(); }
      // cıvatalar (telefonda yok)
      ayr.ayar('#3a3e44', M.SATEN);
      if (!az) for (const s of [1, -1]) for (let i = 1; i < 9; i++) {
        const t = Math.PI - (Math.PI * i) / 9, c = Math.cos(t), sn = Math.sin(t);
        const z = zc + 0.625 * Math.sign(c) * Math.pow(Math.abs(c), 0.55), y = R + 0.66 * Math.pow(sn, 0.55);
        if (y < 0.56) continue;
        ayr.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 6).rotateZ(Math.PI / 2).translate(s * (GX + 0.093), y, z));
      }
      ayr.ayar(PLASTIK, M.DOKULU);
    }
    // marşpiyel altı siyah koruma + boru kaya koruması
    for (const s of [1, -1]) {
      ayr.kutu(s * (GX - 0.03), s * (GX + 0.012), 0.47, 0.66, -0.965, 0.965); // alt koruma bandı (dokulu siyah); iç yüzü kabin iç duvarının (GX - 0,05) dışında kalır
      ayr.ayar(CELIK, M.SATEN);
      ayr.boru([s * 0.955, 0.50, -0.92], [s * 0.955, 0.50, 0.92], 0.032, 10);
      for (const z of [-0.8, 0, 0.8]) ayr.boru([s * 0.955, 0.50, z], [s * 0.78, 0.47, z], 0.02, 6);
      // kapı kolları (siyah)
      ayr.ayar(PLASTIK, M.SIYAH);
      for (const z of [0.62, -0.40]) ayr.yKutu(s * (GX + 0.01), 1.185, z, 0.022, 0.028, 0.15, 0.01, 1);
      // yan ayna: yuvarlak hatlı gövde, sürücüye dönük cam (arkayı gösterecek açıda), ön yüzünde LED sinyal şeridi, kapıya
      // oturan ayak. Cam ortamı yansıtır: kabinden bakınca arkadaki ufuk görünür
      {
        const aC = new THREE.Vector3(s * 1.045, 1.415, 0.80), aM = aynaMatrisi(aC, new THREE.Vector3(...GOZ), new THREE.Vector3(s * 0.05, 0, -1));
        ayr.ayar('#111315', [0.38, 0.1]);
        ayr.yKutu(0, 0, -0.052, 0.225, 0.168, 0.10, 0.04, az ? 1 : 3, aM);
        ayr.yKutu(s * (GX + 0.008), 1.34, 0.85, 0.022, 0.075, 0.12, 0.008, 1);
        ayr.boru([s * 0.895, 1.338, 0.845], [s * 0.985, 1.37, 0.79], 0.024, az ? 5 : 8);
        yanAynalar.push({ c: new THREE.Vector3(0, 0, 0.0042).applyMatrix4(aM), u: new THREE.Vector3().setFromMatrixColumn(aM, 0), v: new THREE.Vector3().setFromMatrixColumn(aM, 1), n: new THREE.Vector3().setFromMatrixColumn(aM, 2), w: 0.192, h: 0.134, kose: 0.36, disbukey: 1.7 }); // gerçek ayna (arac-ayna.js)
        ayr.ayar('#a9b8c6', M.KROM);
        ayr.geo(yuvarlakPlaka(0.198, 0.14, 0.03, 0.004, az ? 3 : 6).translate(0, 0, -0.001), aM);
        ayr.ayar('#ffa31a', M.LENS, s > 0 ? K.SOL : K.SAG);
        ayr.yKutu(0, -0.035, -0.1035, 0.15, 0.012, 0.006, 0.003, 1, aM);
      }
      ayr.ayar(PLASTIK, M.DOKULU);
      // çamurluk lastikleri (paçalık)
      for (const z of [AKS - 0.62, -AKS - 0.62]) ayr.kutu(s * (IZ - 0.17), s * (IZ + 0.17), 0.22, 0.52, z - 0.012, z + 0.012);
      // anten (sol arka)
      if (s < 0) { ayr.ayar('#101112', M.SIYAH); ayr.boru([s * 0.86, 1.29, -1.95], [s * 0.86, 2.30, -1.98], 0.0035, 4, 0.002); }
    }
  }

  // ============================ 3b) GÖVDE AYRINTILARI (özgün, markasız) ============================
  {
    // kapı menteşeleri (görünür, siyah): ön ve arka kapının ön kenarında ikişer; arka kapı (sağdan menteşeli) ve kolu
    ayr.ayar('#15171a', M.SATEN);
    const mSeg = 10;
    if (!az) for (const s of [1, -1]) for (const zs of [0.985, -0.065]) for (const y of [0.80, 1.115]) {
      ayr.geo(new THREE.CylinderGeometry(0.0125, 0.0125, 0.085, mSeg).translate(s * (GX + 0.011), y, zs));
      for (const d of [0.028, -0.028]) ayr.kutu(s * (GX - 0.002), s * (GX + 0.007), y - 0.034, y + 0.034, zs + d - 0.022, zs + d + 0.022);
    }
    if (!az) for (const y of [0.80, 1.17]) {
      ayr.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.10, mSeg).translate(-0.835, y, Z_ARKA - 0.012));
      for (const d of [0.03, -0.03]) ayr.kutu(-0.835 + d - 0.024, -0.835 + d + 0.024, y - 0.04, y + 0.04, Z_ARKA - 0.008, Z_ARKA + 0.002);
    }
    ayr.ayar('#0e0f11', M.SIYAH);
    ayr.yKutu(0.625, 1.02, Z_ARKA - 0.006, 0.15, 0.065, 0.014, 0.006, 1); // arka kapı kolu yuvası
    ayr.ayar(PLASTIK, M.SATEN);
    ayr.yKutu(0.625, 1.025, Z_ARKA - 0.022, 0.125, 0.026, 0.022, 0.008, 1); // kol
    // ön çamurluk havalandırması: kemerin üstünde, omuz çizgisinin altında yatay siyah yuva ve üç çıta
    for (const s of [1, -1]) {
      ayr.ayar('#0d0e10', M.SIYAH);
      ayr.yKutu(s * (GX + 0.001), 1.207, 1.165, 0.012, 0.034, 0.25, 0.005, 1);
      if (!az) { ayr.ayar('#3a3e44', M.SATEN); for (let i = 0; i < 3; i++) ayr.kutu(s * (GX + 0.004), s * (GX + 0.011), 1.196 + i * 0.0105, 1.200 + i * 0.0105, 1.05, 1.28); }
    }
    if (!az) {
      // cam altı çıtası (saten) ve yan cam fitilleri (kauçuk): camların çevresinde ince siyah çerçeve
      const fitil = (s, a, b) => ayr.boru([s * (kabinX(a[1]) + 0.005), a[1], a[0]], [s * (kabinX(b[1]) + 0.005), b[1], b[0]], 0.0075, 4);
      const ustCam = camNokta(CAM_BOY, -BS), aOn = (y) => 0.945 + (ustCam[0] - 0.945) * ((y - BEL) / (ustCam[1] - BEL)) - 0.075;
      for (const s of [1, -1]) {
        ayr.ayar('#7d838a', M.SATEN);
        ayr.kutu(s * (kabinX(1.325) + 0.001), s * (kabinX(1.325) + 0.009), 1.312, 1.338, -2.06, aOn(1.325) + 0.03);
        ayr.ayar('#08090a', M.LASTIK);
        for (const c of [[[aOn(1.36), 1.36], [aOn(1.80), 1.80], [0.02, 1.80], [0.02, 1.36]], [[-0.11, 1.36], [-0.11, 1.80], [-0.975, 1.80], [-0.975, 1.36]], [[-1.115, 1.36], [-1.115, 1.80], [-2.0, 1.80], [-2.05, 1.38]]]) {
          for (let i = 0; i < 4; i++) fitil(s, c[i], c[(i + 1) % 4]);
        }
      }
      // ön ve arka cam fitili
      const cP = (sc, x, o = 0.006) => { const [z, y] = camNokta(sc, o); return [x * kabinDaral(y), y, z]; };
      const on = [cP(0.04, 0.79), cP(0.04, -0.79), cP(CAM_BOY - 0.045, -0.74), cP(CAM_BOY - 0.045, 0.74)];
      for (let i = 0; i < 4; i++) ayr.boru(on[i], on[(i + 1) % 4], 0.009, 4);
      const aY = (y) => -2.145 - BS - 0.006 + (y - BEL) * 0.12;
      const ar = [[0.74, 1.37, aY(1.37)], [-0.74, 1.37, aY(1.37)], [-0.70, 1.80, aY(1.80) + 0.04], [0.70, 1.80, aY(1.80) + 0.04]];
      for (let i = 0; i < 4; i++) ayr.boru(ar[i], ar[(i + 1) % 4], 0.009, 4);
    }
  }

  // ============================ 4) ÖN YÜZ: ızgara, yuvarlak LED farlar, sinyaller ============================
  const farNoktalari = [], stopNoktalari = [];
  let ledBarNokta = nokta(0, 2.03, 0.58); // tavan LED barının yeri (ışık oradan çıkar)
  {
    const zY = Z_ON + 0.002;
    ayr.ayar('#0d0e10', M.SIYAH);
    ayr.yKutu(0, 1.0, zY, 1.20, 0.32, 0.03, 0.012, 1); // ızgara yuvası
    { // radyatör peteği (çıtaların arkasında): açıklı koyulu ince dikey kanatlar
      const n = az ? 14 : 44, w = 1.06 / n, zR = zY + 0.0165;
      for (let i = 0; i < n; i++) {
        ayr.ayar(i % 2 ? '#3b4046' : '#16181b', M.ALU_MAT);
        const x0 = -0.53 + i * w;
        ayr.dortgen([x0, 0.865, zR], [x0 + w, 0.865, zR], [x0 + w, 1.135, zR], [x0, 1.135, zR], [0, 0, 1]);
      }
    }
    ayr.ayar('#1c1e21', [0.4, 0.3]);
    for (let i = 0; i < 5; i++) ayr.yKutu(0, 0.885 + i * 0.058, zY + 0.02, 1.08, 0.022, 0.03, 0.008, 1); // yatay çıtalar
    for (const s of [1, -1]) {
      const fx = s * 0.715, fy = 1.0;
      farNoktalari.push(nokta(fx, fy, Z_ON + 0.05));
      ayr.ayar('#101113', M.SIYAH);
      ayr.geo(new THREE.CylinderGeometry(0.128, 0.128, 0.05, 24).rotateX(Math.PI / 2).translate(fx, fy, Z_ON + 0.012));
      ayr.ayar('#cfd6dd', M.KROM);
      ayr.geo(new THREE.TorusGeometry(0.115, 0.013, 8, 28).translate(fx, fy, Z_ON + 0.04));
      ayr.ayar('#59636d', M.REFLEKTOR);                                 // yansıtıcı çanak (koyu krom)
      ayr.geo(new THREE.CircleGeometry(0.102, 28).translate(fx, fy, Z_ON + 0.034));
      ayr.ayar('#f4f8ff', M.LED, K.GUNDUZ);                             // gündüz halkası
      ayr.geo(new THREE.TorusGeometry(0.088, 0.006, 6, 28).translate(fx, fy, Z_ON + 0.042));
      ayr.ayar('#16181b', M.SIYAH);                                     // yatay bölme çubuğu
      ayr.yKutu(fx, fy, Z_ON + 0.043, 0.165, 0.016, 0.012, 0.004, 1);
      ayr.ayar('#e6edf5', M.LENS, K.FAR);                               // mercekler (kısa/uzun)
      for (const dy of [0.038, -0.038]) ayr.geo(new THREE.CircleGeometry(0.026, 14).translate(fx, fy + dy, Z_ON + 0.046));
      if (!az) { ayr.ayar('#aab2ba', M.KROM); for (const dy of [0.038, -0.038]) ayr.geo(new THREE.TorusGeometry(0.029, 0.004, 5, 16).translate(fx, fy + dy, Z_ON + 0.046)); }
      // sinyal (yanda, kehribar)
      ayr.ayar('#ffa31a', M.LENS, s > 0 ? K.SOL : K.SAG);
      ayr.yKutu(s * 0.895, 1.0, Z_ON - 0.03, 0.03, 0.10, 0.06, 0.01, 1);
    }
  }

  // ============================ 5) TAMPONLAR, VİNÇ, KORUMA, ARKA LAMBALAR, STEPNE ============================
  {
    // ön çelik tampon (uçları geriye açılı), vinç ve kılavuz, çeki halkaları, karter koruması
    ayr.ayar(CELIK, [0.45, 0.55]);
    ayr.yKutu(0, 0.59, Z_ON + 0.10, 1.52, 0.24, 0.20, 0.02, 2);
    for (const s of [1, -1]) {
      const m = new THREE.Matrix4().makeTranslation(s * 0.86, 0.59, Z_ON + 0.04).multiply(new THREE.Matrix4().makeRotationY(s * 0.55));
      ayr.yKutu(0, 0, 0, 0.30, 0.22, 0.16, 0.02, 2, m);
    }
    ayr.ayar('#1a1c1f', M.SATEN);
    ayr.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 16).rotateZ(Math.PI / 2).translate(0, 0.62, Z_ON + 0.12));
    ayr.ayar('#9aa0a6', M.ALU);
    ayr.yKutu(0, 0.655, Z_ON + 0.205, 0.26, 0.085, 0.03, 0.008, 1); // halat kılavuzu (plakanın üstünde)
    ayr.ayar('#0a0b0c', M.SIYAH);
    ayr.yKutu(0, 0.655, Z_ON + 0.2195, 0.19, 0.03, 0.006, 0.002, 1); // kılavuz yarığı
    if (!az) { ayr.ayar('#b3261e', M.SATEN); ayr.yKutu(0.05, 0.655, Z_ON + 0.232, 0.05, 0.045, 0.03, 0.01, 1); } // kanca
    // sis farları (tamponun içinde gömme, farlarla birlikte yanar)
    for (const s of [1, -1]) {
      ayr.ayar('#0c0d0f', M.SIYAH);
      ayr.geo(new THREE.CylinderGeometry(0.058, 0.058, 0.02, az ? 10 : 18).rotateX(Math.PI / 2).translate(s * 0.60, 0.615, Z_ON + 0.193));
      ayr.ayar('#f1ecd8', M.LENS, K.FAR);
      ayr.geo(new THREE.CircleGeometry(0.046, az ? 10 : 18).translate(s * 0.60, 0.615, Z_ON + 0.2045));
      if (!az) { ayr.ayar('#b9bfc6', M.KROM); ayr.geo(new THREE.TorusGeometry(0.049, 0.005, 5, 18).translate(s * 0.60, 0.615, Z_ON + 0.204)); }
    }
    ayr.ayar('#c92622', M.SATEN);
    for (const s of [1, -1]) ayr.geo(new THREE.TorusGeometry(0.042, 0.013, 6, 14).rotateY(Math.PI / 2).translate(s * 0.52, 0.50, Z_ON + 0.21));
    ayr.ayar(ALU, M.ALU_MAT);
    ayr.kutu(-0.55, 0.55, 0.40, 0.43, Z_ON - 0.45, Z_ON + 0.12);
    // arka tampon ve çeki
    ayr.ayar(CELIK, [0.45, 0.55]);
    ayr.yKutu(0, 0.585, Z_ARKA - 0.08, 1.86, 0.20, 0.17, 0.02, 2);
    ayr.ayar('#c92622', M.SATEN);
    for (const s of [1, -1]) ayr.geo(new THREE.TorusGeometry(0.04, 0.012, 6, 14).rotateY(Math.PI / 2).translate(s * 0.62, 0.50, Z_ARKA - 0.17));
    ayr.ayar('#202226', M.SATEN);
    ayr.yKutu(0, 0.47, Z_ARKA - 0.2, 0.09, 0.07, 0.14, 0.01, 1);
    // dikey LED stoplar (köşelerde) + üçüncü stop
    for (const s of [1, -1]) {
      ayr.ayar('#0e0f11', M.SIYAH);
      ayr.yKutu(s * 0.83, 1.08, Z_ARKA - 0.006, 0.12, 0.40, 0.02, 0.01, 1);
      ayr.ayar('#c41a14', M.LENS, K.STOP);
      ayr.yKutu(s * 0.83, 1.15, Z_ARKA - 0.017, 0.085, 0.22, 0.01, 0.006, 1);
      ayr.ayar('#ff9a1a', M.LENS, s > 0 ? K.SOL : K.SAG);
      ayr.yKutu(s * 0.83, 0.985, Z_ARKA - 0.017, 0.085, 0.07, 0.01, 0.006, 1);
      ayr.ayar('#f4f4f4', M.LENS, K.GERI);
      ayr.yKutu(s * 0.83, 0.92, Z_ARKA - 0.017, 0.085, 0.045, 0.01, 0.006, 1);
      stopNoktalari.push(nokta(s * 0.83, 1.15, Z_ARKA - 0.03));
    }
    ayr.ayar('#c41a14', M.LENS, K.STOP);
    ayr.yKutu(0, 1.905, -2.12, 0.30, 0.025, 0.03, 0.008, 1);
    // stepne taşıyıcısı (stepnenin kendisi tekerleklerin 5. örneği: açık jantlı gerçek lastik, bkz. 11): kapıya cıvatalı
    // çelik taban sacı, jantın arkasına oturan flanş, aradaki boru göbek ve iki çapraz destek
    {
      const [, yT, zT] = STEPNE, zKapi = Z_ARKA - 0.004, zFlans = zT - 0.0624 * TEKER_OLCEK; // jant yüzünün arkası (kapıya bakan yanı)
      ayr.ayar(CELIK, [0.45, 0.6]);
      ayr.yKutu(0, yT, zKapi - 0.014, 0.36, 0.32, 0.03, 0.012, 1);
      ayr.geo(new THREE.CylinderGeometry(0.058, 0.066, zKapi - 0.028 - zFlans, az ? 8 : 14).rotateX(Math.PI / 2).translate(0, yT, (zKapi - 0.028 + zFlans) / 2));
      ayr.geo(new THREE.CylinderGeometry(0.135, 0.135, 0.018, az ? 10 : 18).rotateX(Math.PI / 2).translate(0, yT, zFlans + 0.009));
      for (const s of [1, -1]) {
        ayr.boru([s * 0.045, yT - 0.03, zFlans + 0.03], [s * 0.15, yT - 0.13, zKapi - 0.026], 0.016, 6);
        ayr.boru([s * 0.045, yT + 0.03, zFlans + 0.03], [s * 0.15, yT + 0.13, zKapi - 0.026], 0.016, 6);
      }
      ayr.ayar('#b9bec4', M.ALU);
      for (const sx of [1, -1]) for (const sy of [1, -1]) ayr.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 6).rotateX(Math.PI / 2).translate(sx * 0.145, yT + sy * 0.125, zKapi - 0.034));
    }
  }

  // ============================ 6) TAVAN BAGAJI: platform, LED bar, bidonlar, kurtarma tahtaları ============================
  {
    const yR = 1.985, z0 = 0.52, z1 = -2.0, xR = 0.76;
    ayr.ayar('#141517', [0.5, 0.4]);
    for (const s of [1, -1]) ayr.boru([s * xR, yR, z1], [s * xR, yR, z0], 0.017, 8);
    ayr.boru([xR, yR, z0], [-xR, yR, z0], 0.017, 8);
    ayr.boru([xR, yR, z1], [-xR, yR, z1], 0.017, 8);
    for (let z = z1 + 0.25; z < z0; z += 0.25) ayr.kutu(-xR, xR, yR - 0.012, yR + 0.004, z - 0.02, z + 0.02);
    for (const s of [1, -1]) for (const z of [0.35, -0.75, -1.85]) ayr.kutu(s * (xR - 0.03), s * (xR + 0.015), 1.88, yR, z - 0.03, z + 0.03);
    // LED bar (önde)
    ayr.ayar('#111214', M.SIYAH);
    ayr.yKutu(0, yR + 0.04, z0 + 0.02, 1.10, 0.07, 0.07, 0.012, 1);
    ayr.ayar('#e4ecf4', M.LENS, 9); // lamba kanalı 9: LED bar (uLedBar)
    ayr.kutu(-0.52, 0.52, yR + 0.015, yR + 0.065, z0 + 0.054, z0 + 0.058);
    ledBarNokta = nokta(0, yR + 0.04, z0 + 0.06);
    // kurtarma tahtaları (turuncu) ve bidonlar
    ayr.ayar('#e8631c', [0.6, 0]);
    for (const x of [0.30, -0.30]) ayr.yKutu(x, yR + 0.03, -0.70, 0.30, 0.04, 1.05, 0.015, 1);
    ayr.ayar('#3d4a35', [0.55, 0.1]);
    for (const x of [0.45, 0.13]) ayr.yKutu(x, yR + 0.17, -1.62, 0.17, 0.32, 0.34, 0.02, 2);
    ayr.ayar('#202226', M.SIYAH);
    for (const x of [0.45, 0.13]) ayr.boru([x, yR + 0.33, -1.55], [x, yR + 0.36, -1.62], 0.014, 6);
    // yük: yumuşak çanta (kayışlı), kürek, yüksek kriko (bagajın sol kenarında)
    ayr.ayar('#4b4f47', [0.86, 0]);
    ayr.yKutu(-0.36, yR + 0.145, -1.50, 0.50, 0.27, 0.66, 0.10, az ? 2 : 3);
    if (!az) {
      ayr.ayar('#17181a', M.KUMAS);
      for (const z of [-1.68, -1.32]) ayr.yKutu(-0.36, yR + 0.147, z, 0.515, 0.285, 0.035, 0.012, 2);
      ayr.yKutu(-0.36, yR + 0.29, -1.50, 0.16, 0.02, 0.05, 0.008, 1); // tutma sapı
    }
    ayr.ayar('#8a6a45', [0.7, 0]);
    ayr.boru([-0.64, yR + 0.045, -1.12], [-0.64, yR + 0.045, -0.26], 0.017, 6); // kürek sapı (ahşap)
    ayr.ayar('#3d4147', M.SATEN);
    ayr.yKutu(-0.64, yR + 0.04, -0.12, 0.20, 0.016, 0.27, 0.007, 1);          // kürek ağzı
    if (!az) ayr.geo(new THREE.TorusGeometry(0.045, 0.011, 5, 10, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(-0.64, yR + 0.045, -1.12));
    if (!az) {
      ayr.ayar('#30343a', M.SATEN);
      ayr.kutu(0.655, 0.695, yR + 0.03, yR + 0.085, -1.15, 0.10);              // kriko kirişi
      ayr.ayar('#b3261e', [0.5, 0.2]);
      ayr.yKutu(0.675, yR + 0.075, -0.62, 0.075, 0.13, 0.15, 0.012, 1);        // kriko mekanizması
      ayr.ayar('#30343a', M.SATEN);
      ayr.kutu(0.63, 0.72, yR + 0.02, yR + 0.035, 0.02, 0.16);                 // taban
      ayr.boru([0.725, yR + 0.07, -0.60], [0.725, yR + 0.07, 0.05], 0.011, 6); // kol
    }
  }

  // ============================ 7) ALT TAKIM: şasi, akslar, diferansiyel, egzoz ============================
  {
    ayr.ayar('#16181a', M.DOKULU);
    for (const s of [1, -1]) ayr.kutu(s * 0.42, s * 0.51, 0.36, 0.50, -2.15, 2.15);
    ayr.ayar('#1f2124', M.SATEN);
    for (const zc of [AKS, -AKS]) {
      ayr.boru([-0.70, R, zc], [0.70, R, zc], 0.045, 8);
      ayr.geo(new THREE.SphereGeometry(0.135, 10, 8).translate(zc > 0 ? -0.16 : 0.0, R, zc + (zc > 0 ? -0.04 : 0.04)));
    }
    ayr.boru([0, 0.40, -AKS + 0.12], [0, 0.40, AKS - 0.12], 0.034, 6);
    // görünür süspansiyon: amortisörler, helezon yaylar, salıncak kolları, ön rot (kemerin içinden görünür)
    for (const zc of [AKS, -AKS]) for (const s of [1, -1]) {
      const yon = zc > 0 ? -1 : 1, zA = zc + yon * 0.17;
      ayr.ayar('#c49a24', [0.45, 0.35]);
      ayr.boru([s * 0.585, R - 0.03, zA], [s * 0.545, R + 0.27, zA], 0.030, az ? 6 : 10); // amortisör gövdesi
      ayr.ayar('#c9ced4', M.KROM);
      ayr.boru([s * 0.545, R + 0.27, zA], [s * 0.515, R + 0.50, zA], 0.013, 6);            // mil
      if (!az) {
        ayr.ayar('#1f2124', M.SATEN);
        ayr.boru([s * 0.46, 0.44, zc + yon * 0.82], [s * 0.54, R - 0.03, zc + yon * 0.03], 0.024, 6); // salıncak kolu
        ayr.boru([s * 0.40, 0.50, zc + yon * 0.62], [s * 0.30, R + 0.09, zc + yon * 0.04], 0.018, 5); // üst kol
        // helezon yay (aks ile şasi arasında)
        const N = 5.2, yay = new THREE.Curve();
        yay.getPoint = (t, v = new THREE.Vector3()) => v.set(s * 0.50 + Math.cos(t * N * Math.PI * 2) * 0.062, R + 0.05 + t * 0.40, zc - yon * 0.01 + Math.sin(t * N * Math.PI * 2) * 0.062);
        ayr.ayar('#23262b', [0.5, 0.5]);
        ayr.geo(new THREE.TubeGeometry(yay, 44, 0.0115, 5, false));
      }
    }
    if (!az) {
      ayr.ayar('#2a2d31', M.SATEN);
      ayr.boru([-0.62, R - 0.05, AKS - 0.17], [0.62, R - 0.05, AKS - 0.17], 0.013, 5);   // rot
      for (const zc of [AKS, -AKS]) ayr.boru([0.47, R + 0.13, zc + 0.11], [-0.56, R - 0.01, zc + 0.11], 0.016, 5); // yanal çubuk
    }
    ayr.ayar('#55595e', M.ALU_MAT);
    ayr.boru([-0.62, 0.38, -1.9], [-0.66, 0.36, Z_ARKA - 0.05], 0.032, 8);
  }

  // ============================ 8) PLAKALAR ============================
  const plakaYerleri = [{ x: 0, y: 0.538, z: Z_ON + 0.205, arka: false }, { x: 0, y: 0.585, z: Z_ARKA - 0.168, arka: true }];
  ayr.ayar('#0b0c0e', M.SIYAH);
  for (const pl of plakaYerleri) { const dz = pl.arka ? -1 : 1; ayr.kutu(pl.x - 0.26, pl.x + 0.26, pl.y - 0.06, pl.y + 0.06, Math.min(pl.z - dz * 0.02, pl.z), Math.max(pl.z - dz * 0.02, pl.z)); }
  ayr.ayar('#fff6e0', M.LED, K.PLAKA);
  ayr.kutu(-0.08, 0.08, 0.655, 0.662, Z_ARKA - 0.17, Z_ARKA - 0.16);
  const plakaGeo = (() => {
    const P = [], N = [], Uv = [];
    for (const { x, y, z, arka } of plakaYerleri) {
      const hw = 0.245, hh = 0.054, zz = z + (arka ? -0.003 : 0.003);
      const a = arka ? [x + hw, y - hh, zz] : [x - hw, y - hh, zz], b = arka ? [x - hw, y - hh, zz] : [x + hw, y - hh, zz];
      const c = arka ? [x - hw, y + hh, zz] : [x + hw, y + hh, zz], d = arka ? [x + hw, y + hh, zz] : [x - hw, y + hh, zz];
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) N.push(0, 0, arka ? -1 : 1);
      Uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2));
    g.computeBoundingSphere();
    return g;
  })();

  // ============================ 9) İÇ MEKÂN (temiz malzeme, disMi = 0) ============================
  const yTaban = 0.54;
  const korunan = new Set();
  const camYuksek = (z) => { const s = (CAM_TABAN.x - z) / -CAM_YON.x; return CAM_TABAN.y + CAM_YON.y * Math.max(0, Math.min(CAM_BOY, s)); };
  // iç dikiz aynası: çerçevesiz, ön camın tepesinde (9b'de çizilir); gerçek görüntüsü arac-ayna.js'ten
  const icAynaM = aynaMatrisi(new THREE.Vector3(0.0, 1.84 - 0.118, Z_CAM_UST - 0.085), new THREE.Vector3(...GOZ), new THREE.Vector3(0, -0.05, -1));
  const icAynaTanim = { c: new THREE.Vector3(0, 0, 0.0022).applyMatrix4(icAynaM), u: new THREE.Vector3().setFromMatrixColumn(icAynaM, 0), v: new THREE.Vector3().setFromMatrixColumn(icAynaM, 1), n: new THREE.Vector3().setFromMatrixColumn(icAynaM, 2), w: 0.264, h: 0.068, kose: 0.36 };
  const icm = icMekanKur({
    sec: { mobil }, mobil, az, grup, korunan, ic, ayr: ic, ayrM: temizIcM, lamba, uSabit, ad: 'kesif', tur: 'suv', yanAynalar,
    cfg: {
      goz: GOZ, yTaban, zCamAlt: Z_CAM_ON, icAynaDisi: icAynaTanim,
      camTabanY: () => BEL,
      duvarX: (z, y) => (y <= BEL - 0.005 ? GX - 0.045 : kabinX(y) - 0.035),
      yBel: () => BEL,
      zKapiArka: -0.10,
      zZeminArka: -1.42,
      yTavan: 1.84,
      zOnCamUst: Z_CAM_UST,
      direksiyonR: 0.19, direksiyonIleri: 0.56, direksiyonAsagi: 0.36, kolonEgim: 0.34,
      maxKmh: 180, maxRpm: 5000, torpidoAsagi: 0.28, torpidoDerin: 0.16,
      onCamY: (z) => camYuksek(z) - 0.014,
      tutamakYok: true, aynaYok: true, // iç dikiz aynası aşağıda (9b): arkayı gösterecek açıda, çerçevesiz
      // geniş panoramik ekran: 12,3" gösterge + 14,6" orta ekran tek cam panelde (siperliksiz), orta ekran sürücüye dönük
      ekran: { gW: 0.31, gH: 0.116, gY: -0.022, oW: 0.37, oH: 0.208, oX: -0.002, oY: 0.014, oZ: -0.05, oDon: 0.5, siperlikYok: true },
      tema: {
        vurgu: '#c85a1e', ortam: '#ff9e44', dikis: '#c85a1e', koltukYan: '#2b2825', koltukOrta: '#4a4036', koltukOrtaMalz: [M.DERI, MALZ.DELIKLI_DERI], desen: null,
        tavan: '#b5b0a6', torpido: '#262524', torpidoOrta: '#242322', torpidoAlt: '#222120', torpidoDeri: true, kumas: '#4a4036', kapiPanelMalz: M.DERI, sus: ['#4a4b4d', [0.36, 0.85], MALZ.METAL], duzTaban: false, surusKipi: '4x4 ARAZI', ekranVurgu: '#e07828',
      },
    },
  });
  const kok = icm.kok;
  if (kok?.olcu) kabinKutu.z1 = kok.olcu.zL + 0.35; // ön taban perdesinin (zL + 0,345) hemen önü
  kabinKutu.y0 = yTaban - 0.03;
  const icSon = icm;
  {
    arkaSiraKur(ic, { y: yTaban + 0.10, z: -0.86, hw: 0.70, hwSirt: 0.70, sirtBoy: 0.60, egim: -0.22, az, renk: '#2b2825', orta: '#4a4036', dikis: '#c85a1e', ortaMalz: [M.DERI, MALZ.DELIKLI_DERI], basliklar: [0.44, 0, -0.44], x0: 0.42 });
    ic.ayar('#201f1d', M.HALI);
    ic.kutu(-0.81, 0.81, yTaban + 0.08, yTaban + 0.11, -2.09, -0.92); // bagaj tabanı yan panellerin altına kadar (arada yer görünmesin)
    ic.ayar('#1f2022', M.PLASTIK);
    for (const s of [1, -1]) {
      ic.kutu(s * 0.80, s * 0.855, yTaban + 0.04, BEL - 0.02, -2.09, -0.10); // arka kapı ve bagaj yan panelleri (ön kapı döşemesi kokpitten: kolçak, kol, hoparlör, ortam ışığı)
      ic.kutu(s * 0.835, s * 0.892, yTaban - 0.005, BEL - 0.02, -0.112, -0.082); // B direği dibi: ön kapı döşemesinin arka ucu ile arka panel arasındaki dikey yarığı kapatır
    }
    ic.kutu(-0.81, 0.81, yTaban + 0.04, BEL + 0.012, -2.152, -2.088); // bagaj kapağının iç döşemesi (arka camın altı açıktı: stepne ve yer görünüyordu)
    ic.ayar('#bdb8ae', M.KUMAS);
    ic.kutu(-0.80, 0.80, 1.835, 1.85, -2.05, 0.62); // tavan döşemesi
    // A direğinde tutamaklar (iki yanda)
    ic.ayar('#1b1c1e', M.PLASTIK);
    for (const s of [1, -1]) {
      const a = [s * 0.775, 1.45, 0.80], b = [s * 0.745, 1.68, 0.685];
      ic.boru(a, b, 0.011, az ? 5 : 8);
      ic.boru([s * 0.81, 1.43, 0.83], a, 0.011, 5); ic.boru([s * 0.78, 1.70, 0.70], b, 0.011, 5);
    }
  }

  // ============================ 9b) SON MODEL DONANIM (4x4'e özel) ============================
  // Panoramik cam ekran (gösterge + orta ekran arası cam köprü, altında ortam ışığı), yolcu ekranı, arazi düğme paneli,
  // yolcu tutamağı, tavan tutamakları, arka kapı kolçağı/kolu/ortam ışığı, ayak boşluğu ışığı, çerçevesiz iç dikiz aynası.
  // Ekran içerikleri köşe renkli dörtgenlerden (doku yok); ışıyan parçalar ekran kanalında (hep yanık) ya da iç ışık kanalında.
  if (kok?.olcu) {
    const { zL, yD } = kok.olcu, EY = kok.ekranYer, ORTAM = '#ff9e44';
    const onQ = (xa, xb, y0, y1, z) => ic.dortgen([xa, y0, z], [xb, y0, z], [xb, y1, z], [xa, y1, z], [0, 0, -1]); // sürücüye bakan dörtgen (xa > xb)
    const dQ = (a, b, c, d) => ic.dortgen(a.toArray(), b.toArray(), c.toArray(), d.toArray());
    if (EY) { // 1) panoramik ekran
      const kose = (e, su, sv, geri) => e.c.clone().addScaledVector(e.t.u, su * e.w / 2).addScaledVector(e.t.v, sv * e.h / 2).addScaledVector(e.t.n, -geri);
      const g = EY.g, o = EY.o;
      ic.ayar('#07080a', M.PARLAK_SIYAH); // cam köprü: iki ekran tek panel gibi
      dQ(kose(g, 1.03, -1.1, 0.004), kose(o, -1.02, -1.03, 0.004), kose(o, -1.02, 1.03, 0.004), kose(g, 1.03, 1.1, 0.004));
      ic.ayar(ORTAM, M.LED, K.IC);         // panelin altında ince ortam ışığı
      dQ(kose(g, -1.04, -1.2, 0.002), kose(g, 1.04, -1.2, 0.002), kose(g, 1.04, -1.13, 0.002), kose(g, -1.04, -1.13, 0.002));
      dQ(kose(o, -1.03, -1.075, 0.002), kose(o, 1.03, -1.075, 0.002), kose(o, 1.03, -1.045, 0.002), kose(o, -1.03, -1.045, 0.002));
    }
    { // 2) yolcu ekranı: ince geniş panel (müzik kartı + arazi bilgisi: eğim, yatış, rakım)
      const zs = zL - 0.016, y0 = yD - 0.079, y1 = yD - 0.019;
      ic.ayar('#090a0c', M.PARLAK_SIYAH);
      ic.yKutu(-0.42, (y0 + y1) / 2, zL - 0.005, 0.37, y1 - y0 + 0.012, 0.022, 0.006, 1);
      ic.ayar('#0a1522', M.EKRAN, K.EKRAN); onQ(-0.245, -0.595, y0, y1, zs);
      const z2 = zs - 0.0007;
      ic.ayar('#e07828', M.EKRAN, K.EKRAN); onQ(-0.256, -0.298, y0 + 0.009, y1 - 0.009, z2);
      if (!az) {
        ic.ayar('#ffb469', M.EKRAN, K.EKRAN); onQ(-0.262, -0.280, y1 - 0.027, y1 - 0.013, z2 - 0.0005);
        ic.ayar('#d6dee7', M.EKRAN, K.EKRAN); onQ(-0.310, -0.412, y1 - 0.019, y1 - 0.012, z2);
        ic.ayar('#7a8592', M.EKRAN, K.EKRAN); onQ(-0.310, -0.378, y1 - 0.031, y1 - 0.026, z2);
        ic.ayar('#2b3543', M.EKRAN, K.EKRAN); onQ(-0.310, -0.445, y0 + 0.012, y0 + 0.015, z2);
        ic.ayar(ORTAM, M.EKRAN, K.EKRAN); onQ(-0.310, -0.368, y0 + 0.012, y0 + 0.015, z2 - 0.0004);
        // arazi bilgisi: üç kutucuk (eğim, yatış, rakım), her birinde renkli gösterge çubuğu
        [['#58e070', 0.6], ['#4aa8ff', 0.35], [ORTAM, 0.8]].forEach(([renk, oran], i) => {
          const xa = -0.470 - i * 0.042, xb = xa - 0.036;
          ic.ayar('#132131', M.EKRAN, K.EKRAN); onQ(xa, xb, y0 + 0.009, y1 - 0.009, z2);
          ic.ayar('#93a0ae', M.EKRAN, K.EKRAN); onQ(xa - 0.006, xb + 0.006, y1 - 0.019, y1 - 0.015, z2 - 0.0004);
          ic.ayar(renk, M.EKRAN, K.EKRAN); onQ(xa - 0.006, xa - 0.006 - 0.024 * oran, y0 + 0.014, y0 + 0.02, z2 - 0.0004);
        });
      }
    }
    { // 3) arazi düğme paneli (klima şeridinin altında, sonradan takılmış): altı ışıklı düğme
      const yP = yD - 0.24, zP = zL + 0.032;
      ic.ayar('#0d0e10', M.DOKULU); ic.yKutu(0, yP, zP, 0.245, 0.054, 0.03, 0.008, 1);
      ic.ayar('#3a3e44', M.SATEN); ic.yKutu(0, yP, zP - 0.013, 0.252, 0.06, 0.004, 0.004, 1);
      const LED = ['#ffb030', '#58e070', '#4aa8ff', '#ff4a3a', '#ffb030', '#e8eef4'];
      if (!az) LED.forEach((renk, i) => {
        const x = 0.0875 - i * 0.035;
        ic.ayar('#191b1e', M.PLASTIK); ic.yKutu(x, yP, zP - 0.0165, 0.028, 0.038, 0.008, 0.003, 1);
        ic.ayar(renk, M.EKRAN, K.EKRAN); onQ(x + 0.009, x - 0.009, yP + 0.007, yP + 0.012, zP - 0.0212);
        ic.ayar('#7d848c', M.PLASTIK); onQ(x + 0.006, x - 0.006, yP - 0.011, yP - 0.004, zP - 0.0212);
      });
    }
    // 4) yolcu tutamağı (torpidonun üstünde yatay bar)
    ic.ayar('#1c1d20', M.SATEN);
    ic.boru([-0.235, yD + 0.014, zL - 0.048], [-0.605, yD + 0.014, zL - 0.048], 0.0125, az ? 5 : 10);
    for (const x of [-0.255, -0.585]) ic.boru([x, yD + 0.014, zL - 0.048], [x, yD - 0.012, zL - 0.004], 0.0095, 5);
    // 5) arka kapılar: kolçak, krom kol, cam düğmesi, ortam ışığı çizgisi; ayak boşluğu ışığı; tavan tutamakları
    for (const s of [1, -1]) {
      ic.ayar('#18191c', M.DERI); ic.yKutu(s * 0.772, 1.045, -0.56, 0.075, 0.046, 0.44, 0.018, az ? 1 : 2);
      ic.ayar('#c9cdd2', M.KROM); ic.yKutu(s * 0.794, 1.165, -0.30, 0.008, 0.016, 0.09, 0.005, 1);
      ic.ayar(ORTAM, M.LED, K.IC); ic.kutu(s * 0.794, s * 0.8005, 1.212, 1.217, -0.98, -0.16);
      if (!az) {
        ic.ayar('#9da2a8', M.SATEN); ic.yKutu(s * 0.772, 1.072, -0.42, 0.016, 0.008, 0.014, 0.003, 1);
        ic.ayar(ORTAM, M.LED, K.IC); onQ(s > 0 ? 0.72 : -0.10, s > 0 ? 0.10 : -0.72, yTaban + 0.115, yTaban + 0.121, zL + 0.325); // ayak boşluğu
        ic.ayar('#26272a', M.PLASTIK);
        for (const z of [0.30, -0.62]) { // tavan tutamağı
          const x = s * (kabinX(1.79) - 0.045);
          ic.boru([x, 1.782, z - 0.075], [x, 1.782, z + 0.075], 0.0095, 6);
          for (const d of [-0.075, 0.075]) ic.boru([x, 1.782, z + d], [x + s * 0.03, 1.81, z + d], 0.0095, 5);
        }
      }
    }
    { // 6) iç dikiz aynası: çerçevesiz, yuvarlak köşeli; cam ön camın tepesindeki yuvaya küresel mafsalla bağlı
      const yTv = 1.84, zU = Z_CAM_UST, aC = new THREE.Vector3(0.0, yTv - 0.118, zU - 0.085);
      const aM = aynaMatrisi(aC, new THREE.Vector3(...GOZ), new THREE.Vector3(0, -0.05, -1));
      ic.ayar('#111214', M.PLASTIK);
      ic.yKutu(0, yTv - 0.03, zU - 0.035, 0.075, 0.05, 0.06, 0.014, 1);
      ic.boru([0, yTv - 0.05, zU - 0.045], [0, yTv - 0.105, zU - 0.068], 0.008, 6);
      ic.geo(new THREE.SphereGeometry(0.013, 8, 6).translate(0, yTv - 0.105, zU - 0.068));
      ic.ayar('#0b0c0e', M.PARLAK_SIYAH);
      ic.geo(yuvarlakPlaka(0.278, 0.082, 0.026, 0.016, az ? 3 : 6).translate(0, 0, -0.0165), aM);
      ic.ayar('#a7b6c4', M.KROM);
      ic.geo(yuvarlakPlaka(0.270, 0.074, 0.023, 0.002, az ? 3 : 6).translate(0, 0, -0.0005), aM);
      ic.ayar('#58e070', M.LED, K.EKRAN); ic.yKutu(0.118, -0.03, 0.002, 0.004, 0.004, 0.001, 0.0004, 1, aM); // durum ışığı
    }
  }

  // ============================ 10) SİLECEKLER (ön cam düzleminde) ============================
  const silEs = new THREE.Vector3(0, CAM_YON.y, CAM_YON.x), silEx = new THREE.Vector3(1, 0, 0);
  const silEn = new THREE.Vector3().crossVectors(silEx, silEs).normalize();
  // sileceklerin kendi malzeme nesnesi (aynı program): iç mekân ağıyla (örneksiz) paylaşılırsa her çizimde örnekli/örneksiz
  // program değişimi denetlenir (telefonda boşa işlemci)
  const silecekM = ayrintiMalzemesi(lamba.uL, uSabit);
  const silecekIM = new THREE.InstancedMesh(silecekGeometrisi(az), silecekM, 2);
  silecekIM.name = 'kesif_silecekler'; silecekIM.frustumCulled = false; silecekIM.castShadow = !mobil;
  const _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _sp = new THREE.Vector3(), _sm = new THREE.Matrix4();
  function silecekAyarla(a = 0) {
    const aa = Math.max(0, Math.min(1, Number(a) || 0)), th = Math.PI - aa * SILECEK_ACI, ct = Math.cos(th), st = Math.sin(th);
    _bx.copy(silEx).multiplyScalar(ct).addScaledVector(silEs, st);
    _by.copy(silEx).multiplyScalar(-st).addScaledVector(silEs, ct);
    for (let i = 0; i < 2; i++) {
      _sp.set(SILECEK_PIVOT[i], CAM_TABAN.y, CAM_TABAN.x).addScaledVector(silEs, SILECEK_S0).addScaledVector(silEn, 0.007);
      _sm.makeBasis(_bx, _by, silEn).setPosition(_sp);
      silecekIM.setMatrixAt(i, _sm);
    }
    silecekIM.instanceMatrix.needsUpdate = true;
  }
  silecekAyarla(0);

  // ============================ 11) TEKERLER VE BİRLEŞİK AĞLAR ============================
  // 5. örnek stepne: aynı lastik ve jant (dönmez, fren diski/kaliperi gölgelendiricide gizlenir), dış yüzü arkaya bakar
  const uTek = { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1, 1)] };
  // kabin kamerasında tekerin kabin hacmine (ayak boşluğu, bagaj yanı) giren parçası çizilmez; stepne (z < -2,2) kutunun dışında
  const tekerM = kesifTekerMalzemesi(uTek, U, { adet: 5, kabin: { u: uKabinIc, x: kabinKutu.x, y: kabinKutu.y0, z0: kabinKutu.z0, z1: kabinKutu.z1 } });
  const tekerIM = new THREE.InstancedMesh(kesifTekerYigini(L).geometri({ sabit: true }), tekerM, 5);
  tekerIM.name = 'kesif_tekerler';
  const _m = new THREE.Matrix4();
  const _olc = new THREE.Matrix4().makeScale(TEKER_OLCEK, TEKER_OLCEK, TEKER_OLCEK);
  TEK.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R, z).multiply(_olc)));
  tekerIM.setMatrixAt(4, _m.makeTranslation(...STEPNE).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(_olc));
  tekerIM.instanceMatrix.needsUpdate = true; tekerIM.frustumCulled = false; tekerIM.castShadow = true; tekerIM.receiveShadow = true;

  const govde = new THREE.Mesh(boya.geometri(), boyaM);
  govde.name = 'kesif_govde'; govde.castShadow = true; govde.receiveShadow = true;
  const nDis = ayr.P.length / 3;
  const birlesik = new Yigin(); birlesik.ekle(ayr); // iç mekân ayrı çizim (kesif_ic): fotoğraf malzemesi ve kabin ışığı
  const ayrGeo = birlesik.geometri();
  const disDizi = new Float32Array(nDis); disDizi.fill(1.0, 0, nDis); disDizi.fill(2.0, kabinAralik[0], kabinAralik[1]);
  ayrGeo.setAttribute('disMi', new THREE.BufferAttribute(disDizi, 1));
  const ayrMesh = new THREE.Mesh(ayrGeo, ayrM);
  ayrMesh.name = 'kesif_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
  const camGeo = (() => {
    const P = new Float32Array(cam.length * 3), N = new Float32Array(cam.length * 3), Cc = new Float32Array(cam.length * 4);
    cam.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(Cc, 4));
    g.computeBoundingSphere();
    return g;
  })();
  const camMesh = new THREE.Mesh(camGeo, camM); camMesh.name = 'kesif_cam'; camMesh.renderOrder = 2;
  const plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plaka)); plakaMesh.name = 'kesif_plaka';
  grup.add(govde, ayrMesh, camMesh, plakaMesh, tekerIM, silecekIM);
  icm.bitir([boya.P, ayr.P]);
  // ortam: [malzeme, güç (stüdyo/garaj: sahnenin ortamı), güç (oyunda: açık hava ortamı, gerçek parlaklıkta)]
  havaOrtamBagla(govde, [[boyaM, 0.95, 1.0], [ayrM, 1.0, 2.2], [temizIcM, 0.9, 1.0], [icm.malzeme, 1.0, 1.0], [silecekM, 0.9, 1.0], [camM, 2.2, 2.4], [tekerM, 0.85, 2.4]], { mobil, uHava: U.uOrtamHava });

  lamba.guncelle({});
  const donusAci = [0, 0, 0, 0];
  return {
    grup, govde, R, farNoktalari, stopNoktalari,
    ledBarNokta, ledBarAyarla(acik, guc = 1) { U.uLedBar.value = acik ? 2.6 * guc : 0; }, // tavan LED barı (ayrı tuş: kipler/arazi.js)
    // ön cam düzlemi (cam-camur.js): taban noktası (y, z), cam boyunca yukarı (dy, dz), dış normal (ny, nz)
    onCam: { taban: [CAM_TABAN.y, CAM_TABAN.x], yukari: [CAM_YON.y, CAM_YON.x], normal: [CAM_N.y, CAM_N.x], boy: CAM_BOY },
    direksiyon: icSon.direksiyon, ibreler: icSon.ibreler, kollariGuncelle: icSon.kollariGuncelle, aynalar: icm.aynalar,
    lambalar(durum) { lamba.guncelle(durum); },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    tekerlerAyarla(ytler, dAci, dir = 0, dirSimit = 0) {
      const u = uTek.value;
      for (let i = 0; i < 4; i++) {
        donusAci[i] += Array.isArray(dAci) ? (dAci[i] ?? 0) : (Number(dAci) || 0);
        const [x, z] = TEK[i], sag = x < 0, yt = ytler?.[i] ?? R;
        tekerIM.setMatrixAt(i, _m.makeTranslation(x, yt, z).multiply(_olc));
        u[i].x = z > 0 ? dir : 0; u[i].y = sag ? -donusAci[i] : donusAci[i];
      }
      tekerIM.instanceMatrix.needsUpdate = true;
      if (icSon.direksiyon) icSon.direksiyon.rotation.z = -dirSimit;
      icSon.kollariGuncelle?.();
    },
    kirAyarla(c, t = 0) { U.uKir.value = Math.max(0, Math.min(1, Number(c) || 0)); U.uToz.value = Math.max(0, Math.min(1, Number(t) || 0)); },
    karAyarla(k = 0) { U.uKar.value = Math.max(0, Math.min(1, Number(k) || 0)); },
    karSurusAyarla(teker = 0, sicrama = 0) { U.uKarTeker.value = Math.max(0, Math.min(1, teker)); U.uKarSicrama.value = Math.max(0, Math.min(1, sicrama)); },
    silecekAyarla,
    farlar(acik, guc = 1) { const a = !!acik; lamba.guncelle({ far: a ? guc : 0, stop: a, plaka: a, ic: a }); uSabit.value.x = a ? 1.8 + 0.4 * guc : 1.3; },
    icGorunum(acik) { uCamIc.value = acik ? 0.24 : 1.0; uKabinIc.value = acik ? 1 : 0; icSon.icGorunum(!!acik); },
    kabinGoz(v) { return v.set(GOZ[0], GOZ[1], GOZ[2]).applyMatrix4(grup.matrixWorld); },
    kabinBak(v, aci = 0, egim = 0) { return v.set(GOZ[0] + Math.sin(aci) * 10, GOZ[1] - 0.12 + egim * 10, GOZ[2] + Math.cos(aci) * 10).applyMatrix4(grup.matrixWorld); },
    tekerDunya(i, v, ytler) { const [x, z] = TEK[i]; return v.set(x, (ytler?.[i] ?? R) - R + 0.05, z).applyMatrix4(grup.matrixWorld); },
  };
}
