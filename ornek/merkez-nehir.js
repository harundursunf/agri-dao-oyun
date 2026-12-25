// Ağrı Merkez, şehir içi nehir: Taşlı Çay kanalının kıyı duvarları, parmaklıkları, basamaklı beton kenarı, eşikleri ve şehirdeki yol köprülerinin
// korkuluğu, kenar kirişi, ayakları. Kodla çizim.
// Duvar çizgileri uydudan GÖZLE okundu (4 piksel/m şerit, ±1 m); duvarlı görünen tek nehir Taşlı Çay'dır (kuzeyde z ≈ −1286'dan çevre yolu köprüsüne).
//   Murat, Küpkıran ve Şeriyan'ın kıyısı doğal: duvar yok. Çizilen su haritadaki çizgiyi izlediğinden duvar yer yer suyun dışına (en çok 11 m) alındı;
//   batı kıyıda z −260…−180 arasında haritadaki toprak yola değmesin diye en çok 5,6 m içeri çekildi.
// Biçim videolardan: park karşısında kaba taş duvar + açık yeşil parmaklık, stadyum tarafında gri döküm beton + kahve parmaklık, park kıyısında mızrak uçlu
//   koyu parmaklık, bulvarın güneyinde kabartmalı açık beton + topuzlu siyah parmaklık; bulvar köprüsünde kıvrımlı gri, Murat Köprüsü'nde mavi-krem panolu
//   korkuluk ve çelik bariyer; ayaklar yuvarlak sütun + başlık kirişi.
// Tahmin: duvar yükseklikleri (arazi verisi kıyıyı eğimli verir; duvarın arkası toprak setle doldurulur), z < −363 bölümünde parmaklık olmaması, ayak aralıkları,
//   çevre yolu dışındaki öbür köprülerin düz gri korkuluğu, eşiklerin yüksekliği.
// Parkın gezintisi, yaya köprüsü ve bulvar köprüsünün kuzey korkuluğu millet-bahcesi.js'tedir, burada çizilmez.
//   nehirVeri(sehir): dunyaKur'dan önce, caddeVeri ve milletVeri'den sonra: köprüleri ve kıyıdaki yolları okur; kanalın içinde kalan ağaç ve bahçe duvarını siler.
//   nehirKur(zemin, { mobil }) → { grup, sayi }: ~460 m'lik parçalar, parça başına tek çizim; uzaktaki parça çizilmez (THREE.LOD).  nehirBos(x, z): ot, kaya, ağaç konmaz.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Ag, tuval, dokuYap } from './stadyum.js';

// ===== çizgiler (dünya x, z; kuzeyden güneye, akış yönünde) =====
// D, B: bulvarın kuzeyindeki doğu ve batı duvarı · GD, GB: güneyindekiler · ID, IB: güneyde suyun iki yanındaki alçak beton kenar · EKSEN: haritadaki su çizgisi
const D = [-864.1, -1286.2, -857.8, -1260.3, -855.4, -1249, -853.4, -1237.7, -851.6, -1221.5, -849.8, -1208.5, -849.5, -1204, -849.5, -1190, -847.9, -1172.2, -847.8, -1163.3, -848.4, -1150, -850.6, -1136.9, -854, -1124.1, -858.3, -1112.1, -863.2, -1100.3, -868.8, -1088.9, -872.9, -1081.5, -879.6, -1070.5, -886.6, -1060.3, -917.5, -1017.7, -928.6, -1004.7, -937.6, -995.6, -950.1, -984.3, -960.2, -976.4, -966.2, -970.5, -971.4, -963.3, -981.1, -947.3, -986.5, -940, -998.2, -926.9, -1007.3, -918.4, -1020.7, -903.5, -1030.8, -893.5, -1046.1, -875, -1064.6, -848.2, -1094.2, -807.5, -1104.1, -794, -1124.5, -767.6, -1140.4, -743.3, -1151, -724.4, -1157.1, -711.9, -1168.3, -693, -1174.9, -678.5, -1176.2, -674.5, -1179.7, -657.8, -1182.9, -645.4, -1188.3, -629.3, -1191.5, -621.3, -1208.5, -585, -1224.2, -547.8, -1230.2, -536.3, -1239.4, -521.8, -1241.7, -517.9, -1243.6, -513.9, -1253.3, -491.2, -1259.2, -475.3, -1264.1, -463.3, -1284.3, -401.2, -1293.5, -371.2, -1302.7, -345.7, -1306.7, -335.5, -1314.8, -310.6, -1318.9, -295.9, -1320.5, -284.5, -1320.8, -276.7, -1320.5, -251.9, -1321.2, -239.3, -1322.8, -222.7, -1326.1, -199.1, -1327.1, -187.7, -1326.9, -183.9, -1325.7, -176.2, -1322.5, -166, -1317.4, -155, -1314.4, -150.4, -1312.3, -145.5, -1307.7, -138.8, -1305.9, -136.6, -1298.8, -130, -1290.1, -123.3, -1278, -115.2, -1268.7, -109.8, -1255.9, -102.8, -1227.9, -89.5, -1160.4, -52.4, -1114.9, -26.3, -1076.6, -3.6, -1042.3, 17.6, -1001.7, 43.8, -974.8, 60.7, -967.8, 64.6, -952.4, 71.7, -945, 76.4, -920, 91, -906.5, 105.5, -905, 111];
const B = [-908, -1284.8, -900.3, -1257.3, -888.7, -1222.3, -887.2, -1214.2, -886.7, -1205.9, -887.2, -1190.6, -888.4, -1177.5, -890.6, -1162, -892.4, -1153.3, -894.7, -1144.6, -896.5, -1139.2, -901.8, -1126.9, -904.7, -1121, -909.6, -1112.3, -916.9, -1100.7, -956.4, -1046.1, -966.8, -1033.3, -983.7, -1011.5, -995.3, -995.7, -1004.6, -982.1, -1007.2, -978.8, -1010.2, -975.9, -1013.4, -973.3, -1031, -960.8, -1040.8, -952.3, -1050, -943.5, -1058.5, -934.1, -1071.7, -917.9, -1083.6, -900.4, -1099.9, -872.9, -1108.4, -860, -1119.7, -844, -1146, -809.3, -1157.1, -791.5, -1174, -763, -1182.2, -748.6, -1188.1, -737.4, -1194.6, -721.6, -1200.3, -709.7, -1207.1, -693.1, -1212.4, -681.5, -1215.8, -674.8, -1224.8, -659.5, -1230.9, -647.2, -1241.1, -629.2, -1246.9, -618.1, -1254, -602.7, -1260.3, -587.2, -1265.8, -573, -1270, -561.1, -1273.6, -552.3, -1278.1, -539.1, -1287.7, -515.4, -1290.9, -506.3, -1294.8, -493, -1297.9, -484.9, -1301.5, -476.8, -1313.5, -442, -1326.8, -399.5, -1337.8, -360.8, -1342.9, -340.4, -1349.3, -320, -1351.5, -311.6, -1353, -298.8, -1354.6, -265.8, -1357.1, -240, -1363.1, -205.5, -1364.1, -196.9, -1364.4, -192.4, -1364.1, -188.1, -1362.8, -179.3, -1359.7, -165.6, -1353.7, -146.7, -1351.9, -142.2, -1345.2, -129, -1333.5, -113.7, -1323.8, -103.9, -1311.4, -92.3, -1301.6, -84, -1294.8, -78.8, -1287.8, -73.7, -1276.7, -67.2, -1257.6, -57.7];
const GD = [-893.5, 129, -896, 134, -900.1, 146.5, -899.6, 150.9, -899.8, 168.6, -898.4, 203.1, -891.2, 265.3, -882.2, 324.3, -875.8, 363.7, -862.4, 462.7, -850.2, 545.5, -841.1, 592.6, -836.4, 620.7, -833, 644.9, -828.1, 684.9, -823.6, 712.2, -811.7, 794.3, -809, 810.1, -804.1, 834.3, -802.1, 846.7, -800.1, 863.3, -799.4, 875.6, -798.8, 892.1, -798.8, 900.8, -799.8, 913.9, -801.8, 926.8, -803.7, 935.4, -807.3, 948.1, -813.2, 964.3, -818.1, 976.4, -823.6, 988.2, -829.9, 999.8, -836.9, 1010.8, -844.5, 1021.5, -851.8, 1030.8];
const GB = [-968.5, 129, -964, 141, -955.2, 161, -950.3, 174.5, -947.2, 184.8, -943.6, 198.8, -939.7, 216.9, -938.7, 225.9, -922.7, 334.6, -907.6, 433.9, -902.2, 473.3, -894.7, 520.6, -890.7, 553, -887.7, 569.7, -880.9, 603.9, -877, 626.8, -873.7, 649.8, -868.9, 689, -864.3, 717.3, -853.1, 797.8, -849.8, 817.8, -845, 840.2, -843, 851.1, -841.1, 866, -839.6, 899.8, -839.8, 910.2, -840.1, 913.7, -841.1, 920.6, -842.7, 927.2, -850.7, 950, -854.7, 959.5, -859.2, 968.8, -864.3, 977.8, -870.3, 986.2, -872.8, 988.9, -878, 993.4, -888, 1000.9, -898.2, 1009.6];
const ID = [-913, 149.9, -912.4, 171, -911, 183.3, -909.7, 203.8, -908.6, 211.9, -907.6, 223.6, -891.5, 329.7, -872.7, 456.3, -863.6, 515.6, -859.7, 547.3, -854.9, 574.7, -850.5, 606.6, -845.4, 626.1, -844.1, 634.1, -840.6, 658, -836.8, 689.7, -831.4, 725.2, -828, 744.8, -821.6, 792.2, -818.4, 811.9, -813.6, 835.7, -811.6, 847.7, -809.8, 863.9, -808.3, 880, -808, 888.2, -808.3, 900.5, -810, 917.1, -811.4, 925.3, -814.1, 937.4, -820.2, 957.3, -826.2, 972.7, -831.6, 983.9, -837.7, 994.7, -844.6, 1005.1, -850.1, 1012.8];
const IB = [-940.6, 157.2, -937.7, 164.2, -935.2, 171.4, -932.2, 182.4, -929.1, 197.4, -927.7, 208.8, -926.5, 225, -926, 229.3, -902.7, 388.3, -882.8, 518.7, -878.6, 550.8, -869.6, 597.9, -863.9, 632.7, -861.5, 648.3, -856.6, 687.7, -850.1, 731.8, -839.4, 799.5, -832.5, 838.4, -830.5, 853.6, -829.5, 865.2, -829.1, 877, -829, 900, -829.9, 911.1, -831.3, 922.1, -832.6, 929.3, -836.4, 943.6, -838.7, 950.6, -841.4, 957.5, -844.4, 964.3, -849.5, 974.1, -856.9, 985.8];
const EKSEN = [-900.2, -1307.4, -895.5, -1288, -888, -1261.1, -879.2, -1234.5, -866.4, -1200.8, -863.3, -1189.2, -861.8, -1181.4, -860.6, -1161.4, -861.5, -1149.4, -862.8, -1141.6, -865.6, -1129.9, -869.6, -1118.6, -874.1, -1107.5, -879.4, -1096.7, -885.1, -1086.1, -891.4, -1075.9, -921.7, -1033.7, -928.9, -1024.1, -936.7, -1014.9, -947.9, -1003.5, -956.9, -995.5, -966.3, -988.1, -989.4, -972.3, -1013.3, -957.7, -1023, -950.7, -1032.1, -942.9, -1040.7, -934.5, -1051.4, -922.6, -1061.4, -910.1, -1068.3, -900.3, -1088.9, -866.1, -1100, -849.4, -1116.5, -826.8, -1141.1, -795.3, -1148.1, -785.5, -1158.6, -768.5, -1166.4, -754.5, -1174.8, -736.4, -1180.5, -721.4, -1183.8, -709.9, -1186.3, -698.2, -1190.3, -670.4, -1192.7, -658.7, -1197.1, -643.3, -1204.1, -624.6, -1219.5, -592, -1235, -555.2, -1242.4, -541, -1248.9, -530.9, -1256.1, -521.3, -1271.7, -503.1, -1278.5, -493.2, -1284.5, -482.8, -1289.5, -471.9, -1293.6, -460.6, -1302.5, -434.1, -1314.4, -395.9, -1326.4, -353.6, -1329.1, -341.9, -1331.7, -326.1, -1333.4, -310.2, -1334.1, -298.2, -1333.4, -254.2, -1334.2, -238.2, -1339.9, -190.6, -1340.7, -166.6, -1338.3, -150.8, -1332.5, -136, -1323.2, -122.9, -1301.9, -104.8, -1288.9, -95.5, -1268.2, -83.3, -1253.9, -76.2, -1239.1, -70, -1199.8, -50.3, -1121.9, -9.3, -1083.7, 12.5, -1049.5, 33.2, -964.8, 86.3, -955.2, 93.5, -949.5, 99.1, -944.4, 105.2, -939.9, 111.9, -936.1, 118.9, -931.8, 130.1, -924.6, 153, -921, 168.6, -918.9, 180.4, -916.9, 196.3, -915.6, 224.2, -910.1, 267.9, -901.5, 327.2, -891.9, 386.5, -882.1, 441.6, -864.9, 548.2, -855, 595.2, -850.4, 622.8, -847.2, 646.6, -843.3, 686.4, -837.8, 730.1, -831.7, 769.6, -819.9, 836.5, -818, 852.4, -816.4, 876.4, -815.8, 900.4, -816.5, 912.3, -818, 924.2, -822.3, 943.8, -826, 955.2, -830.4, 966.3, -837.4, 980.7, -845.8, 994.3, -852.8, 1004.1, -873, 1028.8, -894, 1058.1];const SU_YARI = 12; // çizilen su şeridinin yarısı (sehir.dereler g: 24)

// Bölümler: p çizgi, y su yönü (akışa bakınca +1: su sağda), bas/son: çizginin kullanılan parçası (en yakın köşe), h suyun üstünde, az arazinin üstünde en az yükseklik,
// par setten yükselen korkuluk duvarı, ust: duvarın arkasındaki düz bantlar [en, renk], yamac: setin eğimli yüzü
const CAKIL = '#a59d8c', YAMAC = '#9a937f', CIM = '#8c9a5b', KALDIRIM = '#cbc3b2';
const BOLUM = [
  { ad: 'kuzeydogu', p: D, y: 1, son: [-1295.5, -363.4], tur: 'tas', h: 2.1, az: 1.15, par: 0.42, ust: [[2.4, CAKIL]], yamac: YAMAC, incel: 1 },
  { ad: 'tasyesil', p: D, y: 1, bas: [-1295.5, -363.4], son: [-1234.5, -92.6], tur: 'tas', cit: 'yesil', h: 2.3, az: 1.15, par: 0.12, ust: [[2.4, CAKIL]], yamac: YAMAC, direk: '#cfc6b4' },
  { ad: 'stadyum', p: D, y: 1, bas: [-1230.1, -90.7], tur: 'beton', cit: 'kahve', h: 2.5, az: 1.1, par: 0.12, ust: [[2, CIM]], yamac: CIM },
  { ad: 'kuzeybati', p: B, y: -1, son: [-1362.7, -210.9], tur: 'tas', h: 2.1, az: 1.15, par: 0.42, ust: [[2.4, CAKIL]], yamac: YAMAC, incel: 1 },
  { ad: 'park', p: B, y: -1, bas: [-1362.7, -210.9], tur: 'beton', cit: 'mizrak', h: 1.1, az: 0.35, par: 0.15, ust: [[0.6, KALDIRIM]], yamac: CIM },
  { ad: 'guneydogu', p: GD, y: 1, tur: 'kabartma', cit: 'siyah', h: 2.7, az: 1.2, par: 0.3, ust: [[2.2, KALDIRIM], [1.4, '#5d4a4c'], [2.4, '#5f9fc6']], yamac: CIM },
  { ad: 'guneybati', p: GB, y: -1, tur: 'kabartma', cit: 'siyah', h: 2.7, az: 1.2, par: 0.3, ust: [[2.4, KALDIRIM]], yamac: YAMAC },
];
const ESIK = [[[-1022.3, -901.3], [-1059.2, -933.3]], [[-969.7, 63.9], [-990.5, 97.5]]]; // suyu kesen alçak beton eşikler
const YAYA_KOPRU = [[-1257, -47.5], [-1230.5, -94.5]]; // millet-bahcesi.js'in köprüsü: doğu ağzı açık kalır
const PARK_KIYI = [-1361, -168, -1352.5, -145, -1343.7, -125, -1330, -107.5, -1315, -93.7, -1296, -78.7, -1280, -68.7, -1257, -56, -1257, -20, -1400, -20, -1400, -168]; // parkın çimi: set buraya girmez
const YOL_PAY = { ana: 0.5, ara: 0.46, sokak: 0.42, servis: 0.4, toprak: 0.36 }; // sahne.js ile aynı: köprü şeridinin araziden yüksekliği
const KOPRU_KUTU = [-1720, -1900, 2300, 1560]; // şehir: bu kutunun dışındaki köprüler (köy yolları) çizilmez

export const NEHIR = [ // kurulma noktaları (ilce.js yaklaşınca kurar)
  { ad: 'Taşlı Çay kanalı', x: -960, z: -1000, r: 420 }, { x: -1250, z: -400, r: 420 }, { x: -1060, z: 50, r: 400 }, { x: -880, z: 550, r: 520 },
  { ad: 'Murat Köprüsü', x: -115, z: 1440, r: 200 }, { ad: 'Küpkıran köprüleri', x: 1100, z: 850, r: 700 },
];

// ===== geometri yardımcıları =====
const uzak2 = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const uzakCizgi = (x, z, p) => { let en = 1e9; for (let i = 2; i < p.length; i += 2) en = Math.min(en, uzak2(x, z, p[i - 2], p[i - 1], p[i], p[i + 1])); return en; };
const icinde = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) ic = !ic; return ic; };
const yumusak = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const rast = (i, t = 0) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };
// çizgide en yakın yer: [uzaklık, baştan metre, x, z, yön x, yön z]
function izdusum(p, x, z) {
  let en = [1e9, 0, 0, 0, 0, 1], L = 0;
  for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - t * dx, z - az - t * dz); if (d < en[0]) en = [d, L + l * t, ax + dx * t, az + dz * t, dx / l, dz / l]; L += l; }
  return en;
}
// çizginin [s0, s1] arası, en çok `adim` metrede bir örneklenir: { x, z, s, tx, tz }
function ornekle(p, adim, s0 = 0, s1 = 1e9) {
  const L = [0]; for (let i = 2; i < p.length; i += 2) L.push(L.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); s1 = Math.min(s1, L.at(-1)); const n = Math.max(1, Math.round((s1 - s0) / adim)), r = []; let k = 1;
  for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; while (k < L.length - 1 && L[k] < s) k++; const t = (s - L[k - 1]) / (L[k] - L[k - 1] || 1); r.push({ x: p[k * 2 - 2] + (p[k * 2] - p[k * 2 - 2]) * t, z: p[k * 2 - 1] + (p[k * 2 + 1] - p[k * 2 - 1]) * t, s }); }
  r.forEach((q, i) => { const a = r[Math.max(0, i - 1)], b = r[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; }); return r;
}

// ===== kanalın içi ve veri =====
const ters = (p) => { const r = []; for (let i = p.length - 2; i >= 0; i -= 2) r.push(p[i], p[i + 1]); return r; };
const KANAL = [[...D, ...ters(B)], [...GD, ...ters(GB)]];
export const kanalda = (x, z) => x > -1400 && x < -790 && z > -1290 && z < 1040 && KANAL.some((p) => icinde(x, z, p));
const _bos = new Map(); // 3 m'lik hücre: kanal ya da duvarın 3 m arkası
export function nehirBos(x, z) {
  if (x < -1400 || x > -790 || z < -1300 || z > 1050) return false; const i = Math.floor(x / 3), j = Math.floor(z / 3), k = i * 65536 + j; let v = _bos.get(k);
  if (v === undefined) { const X = (i + 0.5) * 3, Z = (j + 0.5) * 3; _bos.set(k, (v = kanalda(X, Z) || [D, B, GD, GB].some((p) => uzakCizgi(X, Z, p) < 4))); } return v;
}
let KOPRULER = [], YOLLAR = [], BINALAR = [];
export function nehirVeri(sehir) {
  if (!Array.isArray(sehir?.yollar)) return { kopru: 0 };
  const [kx0, kz0, kx1, kz1] = KOPRU_KUTU, kutu = (p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
  const KY = sehir.yollar.filter((y) => y.k && y.p?.length > 3).map((y) => ({ y, k: kutu(y.p) })).filter(({ k }) => k[0] > kx0 && k[2] < kx1 && k[1] > kz0 && k[3] < kz1);
  KOPRULER = KY.map(({ y }) => ({ p: [...y.p], g: y.g, s: y.s, ad: y.ad ?? '', cadde: y.cadde ?? null }));
  const yakin = (k) => (k[2] > -1430 && k[0] < -770 && k[3] > -1310 && k[1] < 1070) || KY.some(({ k: q }) => k[2] > q[0] - 25 && k[0] < q[2] + 25 && k[3] > q[1] - 25 && k[1] < q[3] + 25);
  YOLLAR = sehir.yollar.filter((y) => !y.k && y.p?.length > 3 && yakin(kutu(y.p))).map((y) => ({ p: [...y.p], g: y.g }));
  BINALAR = (sehir.binalar ?? []).filter((b) => b.p?.length >= 6 && b.p[0] > -1430 && b.p[0] < -770 && b.p[1] > -1310 && b.p[1] < 1070).map((b) => b.p);
  const once = [sehir.mahalleAgac?.length ?? 0, sehir.mahalleDuvar?.length ?? 0], dolu = (x, z) => kanalda(x, z) || (nehirBos(x, z) && [D, B, GD, GB].some((p) => uzakCizgi(x, z, p) < 1.6));
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !dolu(a[0], a[1]));
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = w.p ?? w; for (let i = 0; i < p.length; i += 2) if (dolu(p[i], p[i + 1])) return false; return true; });
  return { kopru: KOPRULER.length, agac: once[0] - (sehir.mahalleAgac?.length ?? 0), duvar: once[1] - (sehir.mahalleDuvar?.length ?? 0) };
}

// ===== doku: tek atlas, yatayda 8 m'de bir yinelenir =====
// satırlar: [üst, alt] (1024'lük ölçüde). Duvarlar 3,2 m, parmaklıklar 1,2 m yüksekliğe karşılık gelir
const SATIR = { tas: [0, 256], kabartma: [256, 448], duz: [448, 492], beton: [492, 544], siyah: [544, 604], mizrak: [604, 664], yesil: [664, 724], kahve: [724, 784], kivrim: [784, 844], gri: [844, 904], murat: [904, 964], bariyer: [964, 1024] };
const CIT_H = 1.2, DUVAR_H = 3.2, U_BOY = 8;
const vv = (ad, t) => { const [a, b] = SATIR[ad]; return 1 - (a + 2 + (b - a - 4) * Math.max(0, Math.min(1, t))) / 1024; };
function atlas(mobil) {
  const [c, g] = tuval(mobil ? 512 : 1024, mobil ? 512 : 1024); g.scale(c.width / 1024, c.width / 1024); g.clearRect(0, 0, 1024, 1024); let t = 9; const r = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  const kes = (ad, f) => { const [a, b] = SATIR[ad]; g.save(); g.beginPath(); g.rect(0, a, 1024, b - a); g.clip(); g.translate(0, a); f(b - a); g.restore(); }, sar = (x, w, f) => { f(x); if (x + w > 1024) f(x - 1024); if (x - w < 0) f(x + 1024); };
  const benek = (H, n, k) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,250,240' : '60,54,46'},${(0.03 + r() * k).toFixed(3)})`; const s = 1 + r() * 4; g.fillRect(r() * 1024, r() * H, s * 1.6, s); } };
  const leke = (H, n, renk) => { for (let i = 0; i < n; i++) { const x = r() * 1024, w = 6 + r() * 26, h = H * (0.3 + r() * 0.7), q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(${renk},${(0.1 + r() * 0.2).toFixed(2)})`); q.addColorStop(1, `rgba(${renk},0)`); g.fillStyle = q; sar(x, w, (u) => g.fillRect(u, 0, w, h)); } };
  kes('tas', (H) => { // kaba moloz taş: düzensiz çokgenler, koyu derz
    g.fillStyle = '#938a79'; g.fillRect(0, 0, 1024, H); const T = ['#b3a894', '#a2977f', '#c1b7a2', '#948a78', '#aaa292', '#b9aa8c', '#8d867b'];
    for (let y = -6, s = 0; y < H + 8; s++) { const h = 19 + r() * 13; let x = -r() * 40; const x0 = x; while (x < x0 + 1024) { let w = 22 + r() * 36; if (x + w > x0 + 1010) w = x0 + 1024 - x; const n = 7, renk = T[Math.floor(r() * T.length)], K = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + 0.4 + r() * 0.3, c = Math.cos(a), k = Math.sin(a), m = (0.45 + r() * 0.05) / (c ** 4 + k ** 4) ** 0.25; return [w / 2 + c * w * m, h / 2 + k * h * m]; }), dy = (r() - 0.5) * 6; sar(x, w + 8, (u) => { for (const [ox, oy, q] of [[1.6, 2, 'rgba(48,42,34,0.55)'], [0, 0, renk], [-1.2, -1.6, 'rgba(255,248,232,0.16)']]) { g.fillStyle = q; g.beginPath(); K.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](u + a + ox, y + dy + b + oy)); g.closePath(); g.fill(); } }); x += w; } y += h * 0.93; }
    benek(H, 2600, 0.12); const q = g.createLinearGradient(0, H * 0.45, 0, H); q.addColorStop(0, 'rgba(58,52,42,0)'); q.addColorStop(1, 'rgba(58,52,42,0.4)'); g.fillStyle = q; g.fillRect(0, 0, 1024, H); });
  kes('kabartma', (H) => { // açık beton, şaşırtmalı küçük kabarıklar; 4 m'de bir derz
    g.fillStyle = '#cdc6b6'; g.fillRect(0, 0, 1024, H); for (let j = 0; j < 17; j++) for (let i = 0; i < 64; i++) { const x = i * 16 + (j % 2 ? 8 : 0), y = 12 + j * 11; g.fillStyle = 'rgba(96,86,70,0.3)'; g.fillRect(x + 2, y + 2, 9, 5.5); g.fillStyle = 'rgba(230,224,210,0.7)'; g.fillRect(x, y, 9, 5); }
    g.fillStyle = 'rgba(70,62,50,0.5)'; for (const x of [0, 512]) g.fillRect(x, 0, 2.5, H); leke(H, 46, '92,80,60'); benek(H, 900, 0.08); const q = g.createLinearGradient(0, H * 0.6, 0, H); q.addColorStop(0, 'rgba(84,74,56,0)'); q.addColorStop(1, 'rgba(84,74,56,0.35)'); g.fillStyle = q; g.fillRect(0, 0, 1024, H); });
  kes('beton', (H) => { g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, 1024, H); g.fillStyle = 'rgba(80,76,68,0.4)'; for (const x of [0, 340, 682]) g.fillRect(x, 0, 2, H); leke(H, 34, '110,102,90'); benek(H, 1300, 0.07); });
  kes('duz', (H) => { // düz zemin (çim set, gezinti, eğik beton): yönü belli olmayan yumuşak lekeler
    g.fillStyle = '#dedbd4'; g.fillRect(0, 0, 1024, H); for (let i = 0; i < 260; i++) { const w = 26 + r() * 90, h = 2 + r() * 5, x = r() * 1024, y = r() * H; g.fillStyle = `rgba(${r() < 0.5 ? '255,252,244' : '84,78,66'},${(0.02 + r() * 0.035).toFixed(3)})`; sar(x, w, (u) => { g.beginPath(); g.ellipse(u, y, w / 2, h / 2, 0, 0, 7); g.fill(); }); } });
  // parmaklıklar: boşluk, çubuğun renginde ama saydam (uzakta kenarı kararmasın)
  const cit = (ad, renk, f) => kes(ad, (H) => { g.fillStyle = renk; g.globalAlpha = 0.03; g.fillRect(0, 0, 1024, H); g.globalAlpha = 1; f(H); }), cubuk = (ara, en, y0, y1) => { for (let x = ara / 2; x < 1024; x += ara) g.fillRect(x - en / 2, y0, en, y1 - y0); }, ray = (y, h) => g.fillRect(0, y, 1024, h), direk = (ara, en, y0, y1) => { for (let x = 0; x < 1024; x += ara) sar(x, en, (u) => g.fillRect(u - en / 2, y0, en, y1 - y0)); };
  cit('siyah', '#1d1d1f', (H) => { cubuk(16, 3.8, 6, H - 2); ray(12, 3); ray(21, 3); ray(H - 11, 3.5); g.strokeStyle = '#1d1d1f'; g.lineWidth = 2.4; for (let x = 0; x < 1024; x += 16) { g.beginPath(); g.arc(x, 18, 3.6, 0, 7); g.stroke(); } g.fillStyle = '#a8946c'; for (let x = 8; x < 1024; x += 16) { g.fillRect(x - 3.6, 30, 7.2, 9); g.beginPath(); g.arc(x, 5, 3.4, 0, 7); g.fill(); } g.fillStyle = '#1d1d1f'; direk(256, 15, 3, H); });
  cit('mizrak', '#3a3029', (H) => { cubuk(16, 4.6, 8, H - 4); for (let x = 8; x < 1024; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4.6, 9); g.lineTo(x - 4.6, 9); g.fill(); } ray(13, 3); ray(H - 9, 3.5); g.strokeStyle = '#3a3029'; g.lineWidth = 2.2; for (let x = 0; x < 1024; x += 32) { g.beginPath(); g.arc(x, 31, 6, 0, 7); g.stroke(); } direk(256, 9, 4, H); });
  cit('yesil', '#79b795', (H) => { cubuk(12.8, 4, 14, H - 6); ray(12, 4); ray(H - 9, 4); g.fillStyle = '#cfc6b4'; direk(512, 38, 0, H); });
  cit('kahve', '#5a4738', (H) => { cubuk(17.07, 4.8, 10, H - 4); ray(9, 3.5); ray(H - 11, 3.5); direk(341.34, 13, 2, H); });
  cit('kivrim', '#c3c7cd', (H) => { ray(2, 5); ray(12, 2.6); ray(H - 7, 4); g.strokeStyle = '#c3c7cd'; g.lineWidth = 3.4; for (let i = 0; i < 16; i++) { const x = i * 64 + 32, m = i % 2 ? -1 : 1; for (const [a, b, q] of [[-13, 25, 1], [13, 40, -1]]) { g.beginPath(); for (let k = 0; k <= 20; k++) { const f = (k / 20) * 7.4, R = 13 * (1 - k / 25); g[k ? 'lineTo' : 'moveTo'](x + a * m + Math.cos(f) * R * m * q, b + Math.sin(f) * R * 0.86); } g.stroke(); } g.beginPath(); g.moveTo(x - 30, 34 + m * 14); g.quadraticCurveTo(x, 34 - m * 6, x + 30, 34 + m * 14); g.stroke(); } direk(128, 8, 0, H); });
  cit('gri', '#b9bec2', (H) => { cubuk(16, 5, 12, H - 6); ray(2, 5); ray(12, 3); ray(H - 9, 4); direk(256, 11, 0, H); });
  cit('murat', '#dcdac0', (H) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#e3e0c6' : '#3c87c4'; for (let x = i * 256 + 8; x < i * 256 + 256; x += 16) g.fillRect(x - 4, 10, 8, H - 18); g.fillRect(i * 256, 6, 256, 5); g.fillRect(i * 256, H - 11, 256, 4); } g.fillStyle = '#d6d6cc'; direk(256, 9, 2, H); });
  cit('bariyer', '#aeb3b6', (H) => { ray(16, 20); g.fillStyle = 'rgba(70,74,78,0.55)'; ray(24, 4); g.fillStyle = 'rgba(255,255,255,0.35)'; ray(17, 3); ray(30, 3); g.fillStyle = '#8d9296'; direk(256, 12, 18, H); });
  const d = dokuYap(c); d.anisotropy = 8; return d;
}

// ===== kurulum =====
const PARCA = 465, EKSEN_ORTA = ornekle(EKSEN, PARCA / 2).filter((_, i) => i % 2 === 1), KUME = { murat: [-115, 1440], kupkiran: [850, 1080], dogu: [1820, 280], bati: [-1560, 280] };
export function nehirKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'merkez_nehir'; const Y = (x, z) => zemin.y(x, z), UST = [0, 1, 0], ALT = [0, -1, 0], parca = new Map(), engel = [], yuzey = [], ADIM = mobil ? 12 : 6;
  const al = (ad, x, z) => { let A = parca.get(ad); if (!A) { A = Object.assign(new Ag(4), { kok: [x, Y(x, z), z] }); parca.set(ad, A); } return A; };
  const kanalParca = (x, z) => { const k = Math.min(EKSEN_ORTA.length - 1, Math.floor(izdusum(EKSEN, x, z)[1] / PARCA)), o = EKSEN_ORTA[k]; return al('kanal' + k, o.x, o.z); };
  const suY = (x, z) => { const [, , ax, az, tx, tz] = izdusum(EKSEN, x, z); return (Y(ax - tz * SU_YARI, az + tx * SU_YARI) + Y(ax + tz * SU_YARI, az - tx * SU_YARI)) / 2 + 0.3; }; // çizilen su yüzü (sahne.js: arazi + 0,3)
  const pur = (s0, s1) => [[s0 / U_BOY, vv('duz', 0)], [s1 / U_BOY, vv('duz', 0)], [s1 / U_BOY, vv('duz', 1)], [s0 / U_BOY, vv('duz', 1)]]; // düz yüzey: q[0]→q[1] hat boyunca
  const zem = (A, q, renk, ton, s0, s1) => { A.dort(q, renk, UST, { uv: pur(s0, s1), ton }); yuzey.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); };
  const kutu = (A, o, u, a0, a1, b0, b1, y0, y1, renk, { alt = false, ust = true } = {}) => { // o: [x, z], u: a ekseni (yatay birim), b: soluna dik
    const w = [-u[1], u[0]], q = (a, b, y) => [o[0] + u[0] * a + w[0] * b, y, o[1] + u[1] * a + w[1] * b], y = (k, d) => A.dort(k, renk, d, { uv: k.map((p) => [(p[0] + p[2]) / U_BOY, vv('beton', (y1 - p[1]) / DUVAR_H)]) });
    y([q(a0, b0, y0), q(a1, b0, y0), q(a1, b0, y1), q(a0, b0, y1)], [-w[0], 0, -w[1]]); y([q(a0, b1, y0), q(a1, b1, y0), q(a1, b1, y1), q(a0, b1, y1)], [w[0], 0, w[1]]); y([q(a0, b0, y0), q(a0, b1, y0), q(a0, b1, y1), q(a0, b0, y1)], [-u[0], 0, -u[1]]); y([q(a1, b0, y0), q(a1, b1, y0), q(a1, b1, y1), q(a1, b0, y1)], [u[0], 0, u[1]]);
    if (ust) y([q(a0, b0, y1), q(a1, b0, y1), q(a1, b1, y1), q(a0, b1, y1)], UST); if (alt) y([q(a0, b0, y0), q(a1, b0, y0), q(a1, b1, y0), q(a0, b1, y0)], ALT);
  };
  const cit = (A, ad, a, b, ya, yb, s0, s1, dis) => A.dort([[a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], yb + CIT_H, b[1]], [a[0], ya + CIT_H, a[1]]], '#ffffff', dis, { uv: [[s0 / U_BOY, vv(ad, 1)], [s1 / U_BOY, vv(ad, 1)], [s1 / U_BOY, vv(ad, 0)], [s0 / U_BOY, vv(ad, 0)]] });

  // yol ve bina parçaları (setin sınırı): merkez noktasına yakın olanlar bir kez süzülür
  const YP = []; for (const { p, g } of YOLLAR) for (let i = 2; i < p.length; i += 2) YP.push([p[i - 2], p[i - 1], p[i], p[i + 1], g / 2]);
  const BP = BINALAR.map((p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } x /= p.length / 2; z /= p.length / 2; let r = 0; for (let i = 0; i < p.length; i += 2) r = Math.max(r, Math.hypot(p[i] - x, p[i + 1] - z)); return { p, x, z, r }; });
  const cevre = (x, z, R) => { const y = YP.filter(([a, b, c, d, g]) => uzak2(x, z, a, b, c, d) < R + g + 1), b = BP.filter((q) => Math.hypot(q.x - x, q.z - z) < R + q.r + 1); return (px, pz, pay) => y.some(([a, q, c, d, g]) => uzak2(px, pz, a, q, c, d) < g + pay) || b.some((q) => icinde(px, pz, q.p) || uzakCizgi(px, pz, [...q.p, q.p[0], q.p[1]]) < pay); };

  // parkın yaya köprüsünün doğu ucu (kotu millet-bahcesi.js'teki gibi bulunur): duvar burada güverteye iner
  const agiz = (() => { const [a, b] = YAYA_KOPRU; let ya = Y(...a) + 0.12, yb = Y(...b) + 0.2; for (let i = 0; i <= 26; i++) { const t = i / 26, f = Y(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) + 0.1 - (ya + (yb - ya) * t); if (f > 0) { ya += f * (1 - t); yb += f * t; } } return { x: b[0], z: b[1], y: yb - 0.04 }; })();

  // ----- kıyı duvarları: yüz, harpuşta, arkasındaki set, parmaklık -----
  const kesitler = [];
  for (const b of BOLUM) {
    const K = ornekle(b.p, ADIM, b.bas ? izdusum(b.p, ...b.bas)[1] : 0, b.son ? izdusum(b.p, ...b.son)[1] : 1e9), N = K.length - 1;
    K.forEach((q) => { q.nx = -q.tz * b.y; q.nz = q.tx * b.y; q.su = suY(q.x, q.z); q.yer = Math.max(Y(q.x, q.z), Y(q.x - q.nx * 0.5, q.z - q.nz * 0.5)); q.u = Math.max(q.su + b.h, q.yer + b.az); q.par = b.par; });
    for (let t = 0; t < 3; t++) { const e = K.map((q) => q.u); K.forEach((q, i) => { q.u = Math.max((e[Math.max(0, i - 1)] + 2 * e[i] + e[Math.min(N, i + 1)]) / 4, q.yer + b.az * 0.85); }); }
    K.forEach((q) => { // açık uçta yere iner, yaya köprüsünün ağzında güverteye
      if (b.incel) { const k = yumusak((q.s - K[0].s) / 22); const a = Math.max(q.yer + 0.2, q.su + 0.35); q.u = a + (q.u - a) * k; q.par *= k; } const d = Math.hypot(q.x - agiz.x, q.z - agiz.z); if (b.p === D && d < 13) { const k = yumusak((d - 2.6) / 9); q.u = Math.max(agiz.y + (q.u - agiz.y) * k, q.yer + 0.05); q.par *= k; }
      const dolu = cevre(q.x, q.z, 17), pt = (m) => [q.x - q.nx * m, q.z - q.nz * m]; let d1 = 0.5; while (d1 < 16) { const p = pt(d1 + 0.5); if (dolu(...p, 0.35) || (b.ad === 'park' && icinde(...p, PARK_KIYI))) break; d1 += 0.5; } q.enCok = d1; });
    const eb = K.map((q) => q.enCok), en = b.ust.reduce((t, [e]) => t + e, 0.5);
    K.forEach((q, i) => {
      q.enCok = Math.min(eb[Math.max(0, i - 1)], eb[i], eb[Math.min(N, i + 1)]); const yer = (d) => Y(q.x - q.nx * d, q.z - q.nz * d); q.dc = Math.min(en, q.enCok - 0.6); if (q.dc < 0.9) q.dc = 0.5;
      q.yc = q.u - q.par; if (q.dc > 0.5) for (const t of [0.5, 1]) q.yc = Math.max(q.yc, yer(0.5 + (q.dc - 0.5) * t) + 0.04);
      let d = q.dc; while (d < q.enCok && q.yc - (d - q.dc) * 0.2 > yer(d)) d += 0.25; q.dt = Math.min(d + 0.4, Math.max(q.enCok, q.dc)); });
    const dt = K.map((q) => q.dt); K.forEach((q, i) => { q.dt = Math.max(q.dc, Math.min(q.enCok, (dt[Math.max(0, i - 1)] + 2 * dt[i] + dt[Math.min(N, i + 1)]) / 4)); q.yt = Y(q.x - q.nx * q.dt, q.z - q.nz * q.dt) - (q.dt > q.dc ? 0.05 : 0.15); q.alt = Math.min(Y(q.x, q.z), Y(q.x + q.nx * 0.8, q.z + q.nz * 0.8), q.su, q.u) - 0.4; });
    kesitler.push({ b, K }); const P = (q, d, y) => [q.x - q.nx * d, y, q.z - q.nz * d];
    for (let i = 1; i <= N; i++) {
      const p = K[i - 1], q = K[i], A = kanalParca((p.x + q.x) / 2, (p.z + q.z) / 2), ic = [p.nx + q.nx, 0, p.nz + q.nz], dis = ic.map((v) => -v), ton = 0.94 + 0.1 * rast(i, b.y + 2), U = (k) => k.s / U_BOY, V = (k, y) => vv(b.tur, (k.u - y) / DUVAR_H), HAR = b.tur === 'tas' ? '#d2cbbb' : '#dedad0';
      const yatik = (d0, a0, b0, d1, a1, b1, renk, yon, t0, t1) => A.dort([P(p, d0, a0), P(q, d0, b0), P(q, d1, b1), P(p, d1, a1)], renk, yon, { uv: [[U(p), vv('beton', t0)], [U(q), vv('beton', t0)], [U(q), vv('beton', t1)], [U(p), vv('beton', t1)]] });
      A.dort([P(p, -0.16, p.alt), P(q, -0.16, q.alt), P(q, 0, q.u - 0.18), P(p, 0, p.u - 0.18)], '#ffffff', ic, { ton, uv: [[U(p), V(p, p.alt)], [U(q), V(q, q.alt)], [U(q), V(q, q.u - 0.18)], [U(p), V(p, p.u - 0.18)]] });
      yatik(-0.07, p.u - 0.18, q.u - 0.18, -0.07, p.u, q.u, HAR, ic, 0.1, 0.02); yatik(-0.07, p.u, q.u, 0.5, p.u, q.u, HAR, UST, 0.02, 0.2);
      const set = p.dc > 0.5 || q.dc > 0.5, arka = (k) => Math.min(k.u, set ? k.yc - 0.05 : k.yt); yatik(0.5, arka(p), arka(q), 0.5, p.u, q.u, HAR, dis, 0.3, 0.02);
      if (set) { let d0 = 0.5; for (const [e, renk] of b.ust) { const d1 = d0 + e, k = (o, d) => 0.5 + ((d - 0.5) * (o.dc - 0.5)) / (en - 0.5); zem(A, [P(p, k(p, d0), p.yc), P(q, k(q, d0), q.yc), P(q, k(q, d1), q.yc), P(p, k(p, d1), p.yc)], renk, 0.97 + 0.05 * rast(i, 5), p.s, q.s); d0 = d1; } zem(A, [P(p, p.dc, p.yc), P(q, q.dc, q.yc), P(q, q.dt, q.yt), P(p, p.dt, p.yt)], b.yamac, 0.95 + 0.08 * rast(i, 7), p.s, q.s); }
      if (b.cit) { cit(A, b.cit, P(p, 0.22, 0).filter((_, j) => j !== 1), P(q, 0.22, 0).filter((_, j) => j !== 1), p.u - 0.03, q.u - 0.03, p.s, q.s, ic); if (b.direk && !mobil) for (let s = Math.ceil(p.s / 4) * 4; s < q.s; s += 4) { const t = (s - p.s) / (q.s - p.s), o = [p.x + (q.x - p.x) * t - p.nx * 0.22, p.z + (q.z - p.z) * t - p.nz * 0.22], y = p.u + (q.u - p.u) * t; kutu(A, o, [p.tx, p.tz], -0.15, 0.15, -0.15, 0.15, y, y + 1.24, b.direk); } }
      if (p.u - p.yer > 0.45 || q.u - q.yer > 0.45 || b.cit) engel.push([p.x - p.nx * 0.2, p.z - p.nz * 0.2, q.x - q.nx * 0.2, q.z - q.nz * 0.2, 0.36]);
    }
    for (const [q, yon] of [[K[0], -1], [K[N], 1]]) { if (b.incel && yon < 0) continue; const r = [P(q, 0, q.alt), P(q, 0, q.u), P(q, q.dc, q.dc > 0.5 ? q.yc : q.u), P(q, q.dt, q.yt - 0.1)]; kanalParca(q.x, q.z).dort(r, '#c9c3b5', [q.tx * yon, 0, q.tz * yon], { uv: r.map((k) => [(k[0] + k[2]) / U_BOY, vv('beton', (q.u - k[1]) / DUVAR_H)]) }); } // duvarın açık ucu
  }

  // ----- bulvarın güneyi: suyun iki yanındaki alçak beton kenar (duvar dibine kadar) -----
  const kenarlar = [];
  for (const [p, dis, y] of [[ID, GD, 1], [IB, GB, -1]]) {
    const K = ornekle(p, ADIM).map((q) => { const [de, , ex, ez] = izdusum(EKSEN, q.x, q.z), ke = Math.min(1, (SU_YARI - 0.4) / de); q = { ...q, x: ex + (q.x - ex) * ke, z: ez + (q.z - ez) * ke }; const [, , ox, oz] = izdusum(dis, q.x, q.z), su = suY(q.x, q.z), yi = su + 0.34; let yo = su + 0.5; for (const t of [0.3, 0.45, 0.6, 0.75, 0.9, 1]) yo = Math.max(yo, (Y(q.x + (ox - q.x) * t, q.z + (oz - q.z) * t) + 0.05 - yi * (1 - t)) / t); return { ...q, ox, oz, su, yi, yo: Math.min(yo, su + 3.2), nx: -q.tz * y, nz: q.tx * y }; }); kenarlar.push(K);
    for (let i = 1; i < K.length; i++) { const a = K[i - 1], b = K[i], A = kanalParca((a.x + b.x) / 2, (a.z + b.z) / 2), u = [a.s / U_BOY, b.s / U_BOY], q = [[a.x, a.yi, a.z], [b.x, b.yi, b.z], [b.ox, b.yo, b.oz], [a.ox, a.yo, a.oz]]; A.dort(q, '#d8cbb0', UST, { ton: 0.95 + 0.08 * rast(i, 11), uv: pur(a.s, b.s) }); yuzey.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
      A.dort([[a.x, a.su - 0.5, a.z], [b.x, b.su - 0.5, b.z], [b.x, b.yi, b.z], [a.x, a.yi, a.z]], '#b3a993', [a.nx, 0, a.nz], { uv: [[u[0], vv('beton', 0.3)], [u[1], vv('beton', 0.3)], [u[1], vv('beton', 0.02)], [u[0], vv('beton', 0.02)]] }); }
    for (const [q, yon] of [[K[0], -1], [K.at(-1), 1]]) kanalParca(q.x, q.z).dort([[q.x, q.su - 0.6, q.z], [q.x, q.yi, q.z], [q.ox, q.yo, q.oz], [q.ox, q.su - 0.6, q.oz]], '#b3a993', [q.tx * yon, 0, q.tz * yon], { uv: [[0, vv('beton', 0.3)], [0, vv('beton', 0.02)], [1, vv('beton', 0.02)], [1, vv('beton', 0.3)]] });
  }
  for (const [a0, b0] of ESIK) { // yalnız çizilen suyun üstünde
    const t = Array.from({ length: 41 }, (_, i) => i / 40).filter((k) => izdusum(EKSEN, a0[0] + (b0[0] - a0[0]) * k, a0[1] + (b0[1] - a0[1]) * k)[0] < SU_YARI + 1), [a, b] = [t[0], t.at(-1)].map((k) => [a0[0] + (b0[0] - a0[0]) * k, a0[1] + (b0[1] - a0[1]) * k]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], y = suY(...o); kutu(kanalParca(...o), o, [(b[0] - a[0]) / L, (b[1] - a[1]) / L], -L / 2, L / 2, -0.55, 0.55, y - 0.7, y + 0.26, '#aaa598');
    const c = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], ust = (s, d) => [o[0] + c[0] * s - c[1] * d, y + 0.26, o[1] + c[1] * s + c[0] * d], q = [ust(-L / 2, -0.55), ust(L / 2, -0.55), ust(L / 2, 0.55), ust(-L / 2, 0.55)]; yuzey.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); } // eşiğin üstünde yürünür

  // ----- yol köprüleri: bordür, korkuluk, kenar kirişi, alt yüz, başlık kirişi ve sütunlar -----
  const guverteler = [], KALIN = 0.85, KEN = 0.75, prizma = (A, x, z, r, y0, y1, n, renk) => { for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832], m = (a + b) / 2; A.dort([[x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(b) * r, y0, z + Math.sin(b) * r], [x + Math.cos(b) * r, y1, z + Math.sin(b) * r], [x + Math.cos(a) * r, y1, z + Math.sin(a) * r]], renk, [Math.cos(m), 0, Math.sin(m)], { uv: [[i * 0.05, vv('beton', 0.9)], [i * 0.05 + 0.05, vv('beton', 0.9)], [i * 0.05 + 0.05, vv('beton', 0.1)], [i * 0.05, vv('beton', 0.1)]] }); } };
  for (const k of KOPRULER) {
    const w = k.g / 2, K = ornekle(k.p, mobil ? 16 : 7), L = K.at(-1).s, N = K.length - 1, pay = YOL_PAY[k.s] ?? 0.42, yA = Y(k.p[0], k.p[1]) + pay, yB = Y(k.p.at(-2), k.p.at(-1)) + pay, gy = (s) => yA + ((yB - yA) * s) / L, orta = K[Math.round(N / 2)];
    const A = orta.z < -1650 ? al('kanal0', EKSEN_ORTA[0].x, EKSEN_ORTA[0].z) : izdusum(EKSEN, orta.x, orta.z)[0] < 120 ? kanalParca(orta.x, orta.z) : (() => { const [ad, c] = Object.entries(KUME).map((e) => [...e, Math.hypot(e[1][0] - orta.x, e[1][1] - orta.z)]).sort((a, b) => a[2] - b[2])[0]; return al(ad, ...c); })();
    const murat = k.ad.startsWith('Tutak'), bulvar = !!k.cadde && orta.x > -1100 && orta.x < -800, tur = murat ? 'murat' : bulvar ? 'kivrim' : 'gri', kes = [];
    for (const o of [1, -1]) { // akışına göre sol, sağ
      const m = [-orta.tz * o, orta.tx * o], yani = (d) => KOPRULER.find((e) => e !== k && uzakCizgi(orta.x + m[0] * d, orta.z + m[1] * d, e.p) < e.g / 2), refuj = k.cadde && yani(w + 3), dar = !refuj && yani(w + 1.7), park = bulvar && !refuj && m[1] < 0; // park: korkuluğu millet-bahcesi.js çizer
      kes.push({ o, refuj: !!refuj, park, e: refuj ? w + 1.12 : park ? w + 0.5 : dar ? w + 0.4 : w + KEN, kork: !refuj && !dar && !park });
    }
    const Q = (q, o, d, y) => [q.x - q.tz * o * d, y, q.z + q.tx * o * d], yollar = cevre(orta.x, orta.z, L / 2 + 12), U = (s) => s / U_BOY; guverteler.push({ k, L, gy, K, kes, w });
    for (let i = 1; i <= N; i++) {
      const p = K[i - 1], q = K[i], a = gy(p.s), b = gy(q.s);
      { const [s, g] = kes, r = [Q(p, s.o, s.e, a - KALIN), Q(q, s.o, s.e, b - KALIN), Q(q, g.o, g.e, b - KALIN), Q(p, g.o, g.e, a - KALIN)]; A.dort(r, '#8f8b82', ALT, { uv: pur(p.s, q.s) }); }
      for (const s of kes) {
        if (s.refuj) { const r = [Q(p, s.o, w - 0.02, a + 0.15), Q(q, s.o, w - 0.02, b + 0.15), Q(q, s.o, s.e + 0.05, b + 0.15), Q(p, s.o, s.e + 0.05, a + 0.15)]; yuzey.push([r[0], r[1], r[2]], [r[0], r[2], r[3]]); continue; } // iki güverte arasındaki refüj (ilce-cadde.js çizer): üstünde yürünür, arasına düşülmez
        const dis = [-(p.tz + q.tz) * s.o, 0, (p.tx + q.tx) * s.o], uv = (t0, t1) => [[U(p.s), vv('beton', t0)], [U(q.s), vv('beton', t0)], [U(q.s), vv('beton', t1)], [U(p.s), vv('beton', t1)]], us = s.park ? -0.5 : 0.15;
        A.dort([Q(p, s.o, s.e, a - KALIN), Q(q, s.o, s.e, b - KALIN), Q(q, s.o, s.e, b + us), Q(p, s.o, s.e, a + us)], '#c6c1b5', dis, { uv: uv(0.34, 0.02) });
        const kapali = [0, 0.2, 0.4, 0.6, 0.8, 1].some((t) => { const c = Q({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, tx: p.tx, tz: p.tz }, s.o, w + 0.55, 0); return yollar(c[0], c[2], 0.35); }), h = s.park ? 0.08 : 0.15; if (kapali) continue; // buraya başka yol bağlanıyor: açık kalır
        A.dort([Q(p, s.o, w - 0.1, a + h), Q(q, s.o, w - 0.1, b + h), Q(q, s.o, s.e, b + h), Q(p, s.o, s.e, a + h)], '#cfcabe', UST, { uv: uv(0.3, 0.05) }); A.dort([Q(p, s.o, w - 0.1, a - 0.05), Q(q, s.o, w - 0.1, b - 0.05), Q(q, s.o, w - 0.1, b + h), Q(p, s.o, w - 0.1, a + h)], '#bdb8ac', dis.map((v) => -v), { uv: uv(0.1, 0.02) });
        if (!s.kork) continue; const c = (e, d) => { const v = Q(e, s.o, d, 0); return [v[0], v[2]]; }; cit(A, tur, c(p, w + 0.55), c(q, w + 0.55), a + 0.13, b + 0.13, p.s, q.s, dis); if (murat) cit(A, 'bariyer', c(p, w + 0.02), c(q, w + 0.02), a + 0.02, b + 0.02, p.s, q.s, dis); engel.push([...c(p, w + 0.55), ...c(q, w + 0.55), 0.3]);
      }
    }
    // ayaklar: güverte ile arazi arasında yer olan her ~17 m'de
    const n = Math.max(1, Math.round(L / 17)), [so, sa] = kes; for (let j = 1; j < n; j++) {
      const s = (L * j) / n, i = Math.max(1, K.findIndex((q) => q.s >= s)), a = K[i - 1], b = K[i], t = (s - a.s) / (b.s - a.s), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = gy(s) - KALIN, u = [b.tx, b.tz], sol = [-u[1], u[0]], yer = Y(x, z); if (y - yer < 1.1) continue;
      const l = (so.o > 0 ? so : sa).e - 0.1, r = (so.o > 0 ? sa : so).e - 0.1; kutu(A, [x, z], u, -0.5, 0.5, -r, l, y - 0.55, y + 0.02, '#bcb6a9', { alt: !mobil, ust: false }); if (!mobil) kutu(A, [x, z], u, -0.7, 0.7, -r, l, yer - 0.5, Math.min(yer + 0.75, y - 0.6), '#aaa497');
      const c = Math.max(2, Math.round((l + r) / (mobil ? 3.4 : 2.5))); for (let q = 0; q < c; q++) { const d = -r + 0.7 + ((l + r - 1.4) * q) / (c - 1); prizma(A, x + sol[0] * d, z + sol[1] * d, 0.38, yer - 0.4, y - 0.5, mobil ? 4 : 7, '#c2bcae'); }
    }
  }
  // kenar ayak: duvarların köprü altındaki devamı (bulvar, çevre yolu)
  const alti = (x, z) => { let en = null; for (const { k, K, gy, w } of guverteler) if (uzakCizgi(x, z, k.p) < w + 2) { const q = K.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)); en = Math.min(en ?? 1e9, gy(q.s) - KALIN); } return en; };
  for (const [a, b, y] of [[D.slice(-2), GD.slice(0, 2), 1], [[-978.2, 112], GB.slice(0, 2), -1], [GD.slice(-2), [-870.8, 1062.1], 1], [GB.slice(-2), [-915.9, 1042.2], -1]]) {
    if (!KOPRULER.length) break; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = mobil ? 2 : 4, S = Array.from({ length: N + 1 }, (_, i) => { const x = a[0] + (t[0] * L * i) / N, z = a[1] + (t[1] * L * i) / N; return { x, z, s: (L * i) / N, u: alti(x, z), alt: Math.min(Y(x, z), suY(x, z)) - 0.5 }; }), var_ = S.filter((q) => q.u !== null).map((q) => q.u); if (!var_.length) continue; const A = kanalParca((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    S.forEach((q) => { q.u ??= Math.min(...var_); }); for (let i = 1; i <= N; i++) { const p = S[i - 1], q = S[i], v = (k, h) => [k.s / U_BOY, vv('beton', (k.u - h) / DUVAR_H)]; A.dort([[p.x, p.alt, p.z], [q.x, q.alt, q.z], [q.x, q.u, q.z], [p.x, p.u, p.z]], '#bdb7aa', [-t[1] * y, 0, t[0] * y], { uv: [v(p, p.alt), v(q, q.alt), v(q, q.u), v(p, p.u)] }); }
  }

  // ----- ağlar -----
  const m = AYAR.malzeme?.('bina', { vertexColors: true, map: typeof document === 'undefined' ? null : atlas(mobil), alphaTest: 0.3, side: THREE.DoubleSide }, THREE) ?? new THREE.MeshLambertMaterial({ vertexColors: true, map: typeof document === 'undefined' ? null : atlas(mobil), alphaTest: 0.3, side: THREE.DoubleSide });
  const MENZIL = mobil ? 650 : 1500, parcalar = []; let ucgen = 0;
  for (const [ad, A] of parca) {
    const o = A.ag(m, 'nehir_' + ad); o.castShadow = !mobil; o.receiveShadow = true; o.geometry.computeBoundingSphere(); const k = o.geometry.boundingSphere, r = k.center.length() + k.radius, u = o.geometry.index.count / 3, l = new THREE.LOD(); l.name = 'nehir_lod_' + ad; l.position.set(...A.kok); l.addLevel(o, 0); l.addLevel(new THREE.Object3D(), MENZIL + r); grup.add(l);
    parcalar.push({ ad, x: A.kok[0] + k.center.x, z: A.kok[2] + k.center.z, r: k.radius, ucgen: u, uzak: MENZIL + r, kok: A.kok }); ucgen += u;
  }
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });

  // ----- çarpışma ve üstünde yürünen yüzey (setler, beton kenar) -----
  const H = 8, ek = new Map(), yk = new Map(), koy = (M, i, j, n) => { const k = i * 65536 + j; let l = M.get(k); if (!l) M.set(k, (l = [])); if (l.at(-1) !== n) l.push(n); };
  engel.forEach(([a, b, c, d, r], n) => { for (let i = Math.floor((Math.min(a, c) - r) / H); i <= Math.floor((Math.max(a, c) + r) / H); i++) for (let j = Math.floor((Math.min(b, d) - r) / H); j <= Math.floor((Math.max(b, d) + r) / H); j++) koy(ek, i, j, n); });
  yuzey.forEach((t, n) => { const x = t.map((q) => q[0]), z = t.map((q) => q[2]); for (let i = Math.floor(Math.min(...x) / H); i <= Math.floor(Math.max(...x) / H); i++) for (let j = Math.floor(Math.min(...z) / H); j <= Math.floor(Math.max(...z) / H); j++) koy(yk, i, j, n); });
  const setY = (x, z) => { const l = yk.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (!l) return null; let en = null; for (const n of l) { const [a, b, c] = yuzey[n], d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-6) continue; const p = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, q = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (p < -1e-4 || q < -1e-4 || p + q > 1.0001) continue; const y = p * a[1] + q * b[1] + (1 - p - q) * c[1]; if (en === null || y > en) en = y; } return en; };
  const eskiE = zemin.engelMi, eskiY = zemin.yuzeyY;
  zemin.engelMi = (x, z, ...k) => { const l = ek.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (l) for (const n of l) { const [a, b, c, d, r] = engel[n]; if (uzak2(x, z, a, b, c, d) < r) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  zemin.yuzeyY = (x, z, ...k) => { const e = eskiY ? eskiY.call(zemin, x, z, ...k) : Y(x, z); if (x < -1420 || x > -770 || z < -1310 || z > 1060) return e; const y = setY(x, z); return y === null ? e : Math.max(e, y); };
  return { grup, sayi: { cizim: parcalar.length, ucgen }, parcalar, kesitler, kenarlar, guverteler, engel, setY };
}
