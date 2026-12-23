// İlçe seçme/yükleme için ortak oyun dosyalarına girecek satırlar, TEK liste. Ortak dosyalarda başka sohbetler çalışırken bekler; deneme sunucusu
// (ilce-sunucu.mjs) dosyaları giderken bu listeyle yamalar, diskte bir şey değişmez.
//   node araclar/ilce-yama.mjs --denetle     her satır dosyasında tam bir kez bulunuyor mu, yamalı dosya sözdizimi doğru mu
//   node araclar/ilce-yama.mjs --uygula      listeyi ornek/ dosyalarına yazar (satır sonları korunur; önce denetler, bir satır tutmazsa hiçbir şey yazmaz)
// Kayıt: [aranan, karşılığı] ya da [aranan, karşılığı, dosyada kaç kez geçtiği]. Aranan metin tam geçmeli. ILK: dosyanın ilk import/export/const satırının önüne eklenir.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process'; import os from 'node:os';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), ILK = Symbol('ilk');
const al = (...a) => [ILK, `import { ${a.join(', ')} } from './ilce.js';`];

export const YAMA = {
  'mahalle.js': [al('DOGU', 'VERI'),
    ["const d = await Promise.all([...MAHALLELER, 'sinirlar'].map((ad) => getir(`veri/mahalle/${ad}.json`, true)));",
      "const liste = DOGU ? MAHALLELER : (await getir(`${VERI}mahalle/liste.json`, true)) ?? []; // öbür ilçelerin listesi verisiyle gelir\n  const d = await Promise.all([...liste, 'sinirlar'].map((ad) => getir(`${VERI}mahalle/${ad}.json`, true)));"]],
  'koyler.js': [al('DOGU', 'VERI', 'ilceListe'),
    ["new URL('./veri/' + f, import.meta.url)", "new URL('./' + VERI + f, import.meta.url)"],
    ['const OZEL = [', "const OZEL = ilceListe('koyOzel') ?? ["],
    ['if (dd < avD) { avD = dd; avKoy = k; }', 'if (DOGU && dd < avD) { avD = dd; avKoy = k; }']],
  'yol-agi.js': [al('VERI'), ["new URL('./veri/koyler.json', import.meta.url)", "new URL('./' + VERI + 'koyler.json', import.meta.url)"], ['(sehir?.yollar ?? []).filter(', '[...(sehir?.yollar ?? []), ...(sehir?.altYollar ?? [])].filter(']],
  'sehir-zemin.js': [al('ilceZeminBoya'), ['{ mobil = false } = {}) {', '{ mobil = false, sinif = null } = {}) {'], ['  const T = new DataTexture(d, nx, nz,', '  ilceZeminBoya(d, nx, nz, x0, z0, H, sinif); // öbür ilçelerde türü uydudan (ilce.js)\n  const T = new DataTexture(d, nx, nz,']],
  'isik-havuzu.js': [["const koy = sahne.getObjectByName('koyler'); const gorulen = new Set();", "const koy = sahne.getObjectByName('koyler'), ilceY = ['bulvar', 'millet_bahcesi', 'havalimani', 'merkez_stadyum', 'merkez_giris', 'merkez_carsi', 'kamu_adalet', 'kamu_egitim', 'kamu_belediye', 'merkez_bati', 'taslicay_kiyi', 'taslicay_stat', 'taslicay_hastane', 'taslicay_karsi', 'taslicay_carsi', 'taslicay_dogu', 'taslicay_istasyon'].map((ad) => sahne.getObjectByName(ad)), gorulen = new Set();\n    for (const blv of ilceY) if (blv?.userData.lambalar) { gorulen.add(blv.uuid); if (!dinamik.has(blv.uuid)) dinamik.set(blv.uuid, blv.userData.lambalar.map(([x, y, z]) => [x, y, z, (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z))])); } // ilçe yapılarının direkleri: grubun userData.lambalar listesi"]],
  'yaya-npc.js': [al('DOGU'), [/\by\.ty\b/g, '(DOGU ? y.ty : y.cadde)', 3],
    ['yuzey = (x, z) => (zemin.yuzeyY ?', 'yuzey = (x, z) => (zemin.ustYuzey ? zemin.ustYuzey(x, z) : zemin.yuzeyY ?'], ['|| !!zemin.engelMi?.(x, z);', '|| !!zemin.engelMi?.(x, z) || !!zemin.yayaYok?.(x, z);']],
  'trafik.js': [[/zemin\.yuzeyY \? zemin\.yuzeyY\((.+?)\) : zemin\.yolY/g, 'zemin.yuzeyKat ? zemin.yuzeyKat(a, $1) : zemin.yuzeyY ? zemin.yuzeyY($1) : zemin.yolY', 3], // alt geçitte her araç kendi katında
    ['const bak = (bx, bz) => {', 'const bak = (bx, bz, by = a.y) => {\n        if (Math.abs(by - a.y) > 3) return false; // alt geçidin öbür katı'], ['bak(oyuncu.x, oyuncu.z)', 'bak(oyuncu.x, oyuncu.z, oyuncu.y)'], ['bak(surus.x, surus.z)', 'bak(surus.x, surus.z, surus.y)'], ['bak(araclar[j].x, araclar[j].z)', 'bak(araclar[j].x, araclar[j].z, araclar[j].y)'],
    ['if (cMes < 3.55 && cMes > 0.01) {', 'if (cMes < 3.55 && cMes > 0.01 && Math.abs(surus.y - a.y) < 3) {']],
  'kabin.js': [['      d.pos.y = Math.max(d.pos.y, yuzey(d.pos.x, d.pos.z) + yerPay - 0.1);', '      d.pos.y = Math.max(d.pos.y, yuzey(d.pos.x, d.pos.z) + yerPay - 0.1);\n      const tavan = c?.zemin?.tavanY?.(d.pos.x, d.pos.z) ?? null; if (tavan !== null) d.pos.y = Math.min(d.pos.y, tavan - 0.3); // alt geçidin içinde kamera tavanın altında']],
  'sahne.js': [al('DOGU', 'ilceBos'), ['sehirZeminKur(sehir.sehirZemin, { mobil: AYAR.mobil });', 'sehirZeminKur(sehir.sehirZemin, { mobil: AYAR.mobil, sinif: sehir.zeminSinif });'],
    ['z1: sarayA.z1 + 0.5 }] : null })', 'z1: sarayA.z1 + 0.5 }] : sehir.araziAlcalt ?? null })'], ['const yd = yolDizini(cizilen);', 'const yd = yolDizini(sehir.altAlan ? [...cizilen, ...sehir.altAlan] : cizilen);'], // alt geçit: arazi ağı alçalır, rampaya kaldırım ve direk konmaz
    ['b.p.length < 6 || Math.abs(alan(b.p)) < 12) return;', 'b.p.length < 6 || (Math.abs(alan(b.p)) < 12 && (DOGU || !b.ek?.minare))) return; // çatılı caminin minare kaidesi 5–7 m²'],
    ['sinif: y.s, ty: y.ty }', 'sinif: y.s, ty: DOGU ? y.ty : y.cadde }'],
    ['} else if (cami && yd.mesafe(y.x, y.z) > 6) {', '} else if (cami && yd.mesafe(y.x, y.z) > 6 && (DOGU || !ilceBos(y.x, y.z))) {'],
    ['const saray = sarayOlustur(sehir.saray, zemin);', 'const saray = sehir.saray ? sarayOlustur(sehir.saray, zemin) : null;'],
    ['if (Math.hypot(y.x, y.z) < 700) continue;', 'if (DOGU && Math.hypot(y.x, y.z) < 700) continue;'],
    ['const yerlerGrup = yerlerKur(yerler, zemin, malzeme, PALET, { dizin, yd, saray, mobil: AYAR.mobil });', 'const yerlerGrup = DOGU ? yerlerKur(yerler, zemin, malzeme, PALET, { dizin, yd, saray, mobil: AYAR.mobil }) : null; // saray çevresinin yapıları ve kayalıkları'],
    ['const dagDonati = dagKur(zemin, malzeme, PALET);', 'const dagDonati = DOGU ? dagKur(zemin, malzeme, PALET) : new THREE.Group();'],
    ['|| cevreBos(x, z) || stadyumBos(x, z) || geziBos(x, z)', '|| (DOGU ? cevreBos(x, z) || stadyumBos(x, z) || geziBos(x, z) : ilceBos(x, z))']],
  'sokak.js': [al('DOGU'),
    ["from './carsi.js';", "from './carsi.js';\nimport { tasDosemeDokusu } from './tas-doseme.js';"], ['mat.map = carsiDosemeDokusu(carsiEn, mobil);', 'mat.map = DOGU ? carsiDosemeDokusu(carsiEn, mobil) : tasDosemeDokusu(carsiEn, mobil);'],
    ['if (cadde && refujYakin(', 'if (cadde && (!DOGU || refujYakin('], ['P.x, P.z, 24)) continue; // refüjün direkleri yeter', 'P.x, P.z, 24))) continue; // refüjün direkleri yeter; öbür ilçede direkleri ilce-cadde.js diker'],
    ["y.s === 'ara' || cadde) {", "y.s === 'ara' || (DOGU && cadde)) {"],
    [/\by\.ty\b/g, '(DOGU ? y.ty : y.cadde)', 5], // çift kollu donatı yalnız refüjlü caddenin kollarına; öbür ilçede y.ty yalnız trafik yönüdür
    ['for (const ad in carsi) carsi[ad].push(...Y[ad]);', "if (DOGU) for (const ad in carsi) carsi[ad].push(...Y[ad]); // Merkez'in çarşı donatısı merkez-carsi.js'te"]],
  'hayat.js': [al('ILCE_AD', 'ilceListe', 'ilceYer'),
    ['export const AKARYAKIT_YER = {', "export const AKARYAKIT_YER = ilceYer('akaryakit') ?? {"], ['g.rotation.y = 0.25;', 'g.rotation.y = AKARYAKIT_YER.yon ?? 0.25;'],
    ['const cay = { x: -3930', "const cay = ilceYer('cay') ?? { x: -3930"], ['const sim = { x: -3995', "const sim = ilceYer('simit') ?? { x: -3995"], ['const bak = { x: -4045', "const bak = ilceYer('bakkal') ?? { x: -4045"],
    ['const kavsaklar = [', "const kavsaklar = ilceListe('kavsaklar') ?? ["], ['const duraklar = [', "const duraklar = ilceListe('duraklar') ?? ["],
    ['const hatPts = yol ?', "const hatIlce = ilceListe('hat'), hatPts = hatIlce ? (hatIlce.length ? yenidenOrnekle(hatIlce, 6) : []) : yol ?"],
    ['const kopek = i >= 10, ox = -3960 + ((i * 53) % 240) - 120, oz = -2860 + ((i * 37) % 190) - 95;', "const sokakYer = ilceYer('sokakHayvani') ?? { x: -3960, z: -2860 }, kopek = i >= 10, ox = sokakYer.x + ((i * 53) % 240) - 120, oz = sokakYer.z + ((i * 37) % 190) - 95;"],
    ['const suruMerkez = {', "const suruMerkez = ilceYer('suru') ?? {"], ['const cepler = [', "const cepler = ilceListe('cepler') ?? ["],
    ['Sıcak Doğubayazıt çayı içtin!', "Sıcak ' + ILCE_AD + ' çayı içtin!"]],
  'gorevler.js': [al('DOGU', 'ilceListe', 'ilceYer'),
    ['const TAKSI_DURAKLAR = [', "const TAKSI_DURAKLAR = ilceListe('taksiHedef') ?? ["], ['const OTOGAR = {', "const OTOGAR = ilceListe('taksiHedef')?.[0] ?? {"],
    ['const CAY_OCAGI = {', "const CAY_OCAGI = ilceYer('cay') ? { ad: 'Çarşı Çay Ocağı', ...ilceYer('cay') } : {"], ['const FIRIN = {', "const FIRIN = ilceYer('simit') ? { ad: 'Çarşı Fırını', ...ilceYer('simit') } : {"],
    ["(süre + nefes yönetimi).' },\n];", "(süre + nefes yönetimi).' },\n].filter((g) => DOGU || ['taksi', 'cay', 'ekmek'].includes(g.id)); // öbürleri saray, dağ ve balon alanı ister"],
    ['const yedek = [', "const yedek = ilceListe('dukkanlar') ?? ["]],
  'tasima.js': [al('ilceYer'), ['const CARSI = {', "const CARSI = ilceYer('carsi') ?? {"]],
  'is-noktasi.js': [al('ilceYer'), ['const CARSI = {', "const CARSI = ilceYer('carsi') ?? {"]],
  'galeri.js': [al('ilceYer'), ['export const GALERI = { x: -', "export const GALERI = ilceYer('galeri') ?? { x: -"], ['export const TAKSI_DURAGI = { x: -', "export const TAKSI_DURAGI = ilceYer('taksiDuragi') ?? { x: -"]],
  'pasaj.js': [al('ilceListe'), ['export const PASAJ_GIRISLERI = [', "export const PASAJ_GIRISLERI = ilceListe('pasajlar') ?? ["]],
  'elektrik.js': [al('ILCE_MERKEZ'), ['merkez = [-3950, -2860]', 'merkez = ILCE_MERKEZ']],
  'bitki.js': [al('ILCE_MERKEZ'), ['merkez = [-3950, -2860]', 'merkez = ILCE_MERKEZ']],
  'arac-ekran.js': [al('ILCE_AD'), ["|| 'Doğubayazıt';", '|| ILCE_AD;']],
  'cay-ocagi.js': [al('DOGU as DOGU_ILCE'), ['DAMGA_YERLERI.push({ id:', 'if (DOGU_ILCE) DAMGA_YERLERI.push({ id:']],
  'harita.js': [al('DOGU', 'ILCE_AD', 'ILCE_KAPI_DURAK', 'ilceListe', 'ilceYer'),
    ['const HARITA_SINIR = {', "const HARITA_SINIR = ilceYer('sinir') ?? {"], ['export const HIZLI_DURAKLAR = [', "export const HIZLI_DURAKLAR = ilceListe('hizliDuraklar') ?? ["],
    ["· fişek al']].map((", "· fişek al']].filter((t) => DOGU || t[0] !== 'avbayi').map(("],
    ["const kok = document.getElementById('haritaModal');", "const kok = document.getElementById('haritaModal'); if (!DOGU) kok?.querySelector('#haritaNot')?.remove(); // dipnot Ağrı Dağı kamplarını anlatır"],
    ['[...tesisDuraklari(), ...HIZLI_DURAKLAR];', '[...tesisDuraklari(), ...HIZLI_DURAKLAR, ...ILCE_KAPI_DURAK];'],
    ['if (katman.duraklar) { const [px, py] = cevir(AT_YERI', 'if (DOGU && katman.duraklar) { const [px, py] = cevir(AT_YERI']],
  'giris.js': [al('ILCE'),
    ["b: 43.05, not: 'İl merkezi' }", "b: 43.05, acik: true, not: 'İl merkezi · Murat Nehri' }"],
    ["b: 43.38, not: 'Balık Gölü' }", "b: 43.38, acik: true, not: 'Balık Gölü · Murat Nehri' }"],
    ["${q.acik ? 'Oynanabilir' : 'Yakında'}</i>", "${q.acik ? (q.id === ILCE ? 'Açık' : 'Yüklenecek') : 'Yakında'}</i>"]],
  'oyun-ui.js': [al('DOGU', 'ILCE', 'ILCE_AD', 'ILCE_GECIS', 'ilceyeGit'),
    ['ilce: ILCE_VARSAYILAN }; // ilce: şimdilik tek açık ilçe', 'ilce: ILCE }; // ilce: şu an yüklü olan (ilce.js)'], ['girisGoster, ILCE_VARSAYILAN }', 'girisGoster }'],
    ['if (!menuAcik || menuEl) return;\n    menuEl = document', "if (!menuAcik || menuEl) return;\n    if (ILCE_GECIS?.tur === 'yol') { menuKapat({ ...baslangicOku(), saat: 'kayit' }); return; } // başka ilçeden arabayla gelindi: menüsüz devam\n    menuEl = document"],
    ['devam: () => { ilceSecildi = true; baslaCiz(); }', "devam: () => { if (sec.ilce !== ILCE) { kaydet(); ilceyeGit(sec.ilce, { tur: 'menu' }); return; } ilceSecildi = true; baslaCiz(); }"],
    ['<div id="menuAlt">Doğubayazıt<b>', '<div id="menuAlt">${ILCE_AD}<b>'],
    ['menuKapat({ ...baslangicOku(), saat: avSec.saat', "if (!DOGU) { kaydet(); ilceyeGit('dogubayazit', { tur: 'av', saat: avSec.saat, mevsim: avSec.mevsim }); return; } // av sahası Doğubayazıt'ta\n        menuKapat({ ...baslangicOku(), saat: avSec.saat"],
    ["$('menuAv')?.addEventListener('click', avCiz);", "$('menuAv')?.addEventListener('click', avCiz);\n    if (ILCE_GECIS?.tur === 'menu') { ilceSecildi = true; baslaCiz(); } // ilçe menüden seçildi, sayfa yeni ilçeyle geldi: saat seçimine devam\n    else if (ILCE_GECIS?.tur === 'av') { menuKapat({ ...baslangicOku(), saat: ILCE_GECIS.saat ?? 'kayit', mevsim: ILCE_GECIS.mevsim ?? baslangicOku().mevsim, av: true }); return; }"],
    ['for (const d of DAMGA_YERLERI) {\n        if (!damgaSet', 'for (const d of DOGU ? DAMGA_YERLERI : []) {\n        if (!damgaSet'],
    ["if (!basarimSet.has('zirve') &&", "if (DOGU && !basarimSet.has('zirve') &&"]],
  // İlçe yapılarının stadyum.js'ten aldığı yardımcılar: çalışma ağacında zaten dışa açık (başka oturumun commit'siz işi), commit'li hâlde değil
  'stadyum.js': [['\nclass Ag {', '\nexport class Ag {', '?'], ['\nconst tuval = ', '\nexport const tuval = ', '?'], ['\nconst dokuYap = ', '\nexport const dokuYap = ', '?'], ['\nfunction puruzDoku(', "\nexport function bayrakCiz(g, x0, y0, G) {\n  const y = y0 + G / 2; g.fillStyle = '#e30a17'; g.fillRect(x0, y0, 1.5 * G + 4, G); const daire = (x, r, renk) => { g.fillStyle = renk; g.beginPath(); g.arc(x0 + x * G, y, r * G, 0, 2 * Math.PI); g.fill(); }; daire(0.5, 0.25, '#ffffff'); daire(0.5625, 0.2, '#e30a17');\n  g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 5; i++) { const t = Math.PI + (i * 4 * Math.PI) / 5; g[i ? 'lineTo' : 'moveTo'](x0 + 0.8208 * G + Math.cos(t) * 0.125 * G, y + Math.sin(t) * 0.125 * G); } g.closePath(); g.fill();\n}\nexport function puruzDoku(", '?']],
  'ornek.js': [al('DOGU', 'ILCE as ILCE_KOD', 'ILCE_AD', 'ILCE_GECIS', 'ILCE_MERKEZ', 'VERI', 'ilceKapisi', 'ILCE_YAPI_GRUP', 'ilceVaris', 'ilceYapiGece', 'ilceYapiKur', 'ilceYapiVeri', 'ilceYer', 'ilceyeGit'),
    ['{ yollar: sehir.yollar }', '{ yollar: [...sehir.yollar, ...(sehir.altYollar ?? [])] }'], // alt geçit yolları (merkez-altgecit.js)
    ["getirIstegeBagli('veri/bolgeler.json', true)", 'getirIstegeBagli(`${VERI}bolgeler.json`, true)'], ['getirIstegeBagli(`veri/duzen/${k}.json`, true)', 'getirIstegeBagli(`${VERI}duzen/${k}.json`, true)'],
    ["P.get('sarayarazi') === '0' ? null : getirIstegeBagli('veri/saray-arazi.bin')", "!DOGU || P.get('sarayarazi') === '0' ? null : getirIstegeBagli('veri/saray-arazi.bin')"],
    ["getir('veri/meta.json', true), getir('veri/yakin.bin'), getir('veri/uzak.bin'), getir('veri/sehir.json', true),", "getir(`${VERI}meta.json`, true), getir(`${VERI}yakin.bin`), getir(`${VERI}uzak.bin`), getir(`${VERI}sehir.json`, true),"],
    ["getirIstegeBagli('veri/yakin-ortu.bin'), getirIstegeBagli('veri/uzak-ortu.bin')", "getirIstegeBagli(`${VERI}yakin-ortu.bin`), getirIstegeBagli(`${VERI}uzak-ortu.bin`)"],
    ["getirIstegeBagli('veri/yerler.json', true), getirIstegeBagli('veri/bilgiler.json', true)", "getirIstegeBagli(`${VERI}yerler.json`, true), DOGU ? getirIstegeBagli('veri/bilgiler.json', true) : null"],
    ["getirIstegeBagli('veri/duzen/yollar.json', true)", "DOGU ? getirIstegeBagli('veri/duzen/yollar.json', true) : null"], ["getirIstegeBagli('veri/' + b.dosya)", 'getirIstegeBagli(VERI + b.dosya)'],
    ['if (sehir) avmVeriHazirla(sehir, duzen);', 'if (DOGU && sehir) avmVeriHazirla(sehir, duzen);'], ['if (sehir) { stadyumVeriHazirla(sehir);', 'if (DOGU && sehir) { stadyumVeriHazirla(sehir);'],
    ['if (sehir) sarayCevreVeriHazirla(sehir, duzen);', 'if (DOGU && sehir) sarayCevreVeriHazirla(sehir, duzen);\n  if (sehir) await ilceYapiVeri(sehir, meta.yakin, yakinOrtu); // açık ilçenin kendi büyük yapıları (ilce.js)'],
    ["'saray_cevre']);", "'saray_cevre', ...ILCE_YAPI_GRUP]);"], ['sarayCevre?.guncelle(zaman.gece);', 'sarayCevre?.guncelle(zaman.gece); ilceYapiGece(zaman.gece);'],
    ['meta.baslangic = { ...AVM.baslangic };', 'if (DOGU) meta.baslangic = { ...AVM.baslangic };'],
    ["  const ekler = Object.fromEntries((await Promise.all(", "  { const v = ilceVaris(); if (v) meta.baslangic = { ...meta.baslangic, ...v }; document.title = `ROTA AĞRI · ${ILCE_AD}`; const hb = document.querySelector('#haritaBaslik b'); if (hb) hb.textContent = `${ILCE_AD} Haritası`;\n    const h = ilceYer('hedef'); if (h) { meta.hedef = { x: h.x, z: h.z }; for (const q of ['#ust small', '#etiket']) { const e = document.querySelector(q); if (e) e.textContent = h.ad ?? ILCE_AD; } } } // başka ilçeden arabayla gelindiyse (ilce.js) yolun başında\n  const ekler = Object.fromEntries((await Promise.all("],
    ["yukle(45, 'Doğubayazıt arazisi ve yapılar kuruluyor…');", 'yukle(45, `${ILCE_AD} arazisi ve yapılar kuruluyor…`);'],
    ['const zindan = zindanSistemiKur(', 'const zindan = !DOGU ? null : zindanSistemiKur('],
    ['const dagda = px > 3500 || pz < -6000;', 'const dagda = DOGU && (px > 3500 || pz < -6000);'],
    ['if (!santiyeKip && Math', 'if (DOGU && !santiyeKip && Math'], ['if (!dogalYerler && (Math', 'if (DOGU && !dogalYerler && (Math'], ['if (!cayOcagi && Math', 'if (DOGU && !cayOcagi && Math'],
    ['if (!avm && Math', 'if (DOGU && !avm && Math'], ['if (!stadyum && sehir', 'if (DOGU && !stadyum && sehir'], ['if (!hastaneCevre && sehir', 'if (DOGU && !hastaneCevre && sehir', '?'], ['if (!sarayCevre && Math', 'if (DOGU && !sarayCevre && Math'],
    ['cayOcagiGorev ??= cayOcagiGorevKur(ctx, cayUi);', 'ilceYapiKur(px, pz, zemin, sahne, MOBIL, d.dizin);\n    if (DOGU) cayOcagiGorev ??= cayOcagiGorevKur(ctx, cayUi);'],
    ["isinlan(durak, hedefKip) {\n", "isinlan(durak, hedefKip) {\n      if (durak.ilce) { ilceGecisPerdesi(); oyunUi.kaydet(); setTimeout(() => ilceyeGit(durak.ilce, { tur: 'yol', kapi: ILCE_KOD, kip: hedefKip === 'arazi' ? 'arazi' : 'arac' }), 60); return; } // haritadan öbür ilçeye\n"],
    ["  function isinlanHemen(durak, hedefKip) {", "  const ilceGecisPerdesi = (ad) => { durum.style.display = 'flex'; yukle(100, ad ? `${ad} yükleniyor…` : 'İlçe yükleniyor…'); };\n  // başka ilçeden arabayla varış: kasaba dışındaki yol ve arazi köy karolarında; onlar gelene kadar perde açık kalır (araba boş arazide görünmesin)\n  const ilceVarisHazirla = async () => {\n    const b = meta.baslangic; AYAR.arkaBekle = 0; durum.style.display = 'flex'; yukle(100, `${ILCE_AD} yolu hazırlanıyor…`);\n    try {\n      await koyleriYukle(); koyDunya?.hazirla(b.x, b.z);\n      if (ILCE_GECIS.kip === 'arazi' && ctx.arazi) { ctx.arazi.konumla(b.x, b.z, b.yon); ctx.kip.gec('arazi'); }\n      else { Object.assign(surus, { x: b.x, z: b.z, yon: b.yon, hiz: 0, yanalHiz: 0, dir: 0 }); surus.y = zemin.yuzeyY(b.x, b.z); araba.grup.position.set(surus.x, surus.y, surus.z); araba.grup.rotation.set(0, surus.yon, 0); }\n    } finally { durum.style.display = 'none'; ilceVardi = true; oyunUi.bildir(`${ILCE_AD} ilçesindesin`); window.__ilceVardi = true; /* deneme */ }\n  };\n  let ilceVardi = ILCE_GECIS?.tur !== 'yol';\n  function isinlanHemen(durak, hedefKip) {"],
    ["if (ctx.ekonomi && !ctx.ekonomi.kilitBildir('av')) return false; avaCik(); return true;", "if (ctx.ekonomi && !ctx.ekonomi.kilitBildir('av')) return false; if (!DOGU) { ilceGecisPerdesi('Doğubayazıt'); oyunUi.kaydet(); setTimeout(() => ilceyeGit('dogubayazit', { tur: 'av' }), 60); return true; } avaCik(); return true;"],
    ['if (secim?.ilkGiris) ilkIsYonlendir(); },', "if (secim?.ilkGiris) ilkIsYonlendir(); if (ILCE_GECIS?.tur === 'yol') ilceVarisHazirla(); },"],
    ["setTimeout(() => import('./av-bayii.js')", "if (DOGU) setTimeout(() => import('./av-bayii.js')"],
    ["kas('cay', 'Çay ocağı', 'Iğdır yolu · çay servisi', CAY_ISTAHTASI, ['cay']);", "if (DOGU) kas('cay', 'Çay ocağı', 'Iğdır yolu · çay servisi', CAY_ISTAHTASI, ['cay']); else kas('cay', 'Çay ocağı', 'Çarşı · çay servisi', { ...ilceYer('cay'), uzak: 8 }, ['cay'], ilceYer('cay'));"],
    ["kas('hal', 'Hal', 'Çarşı · ürün taşıma', { x: -3950, z: -2880, uzak: 12 }, ['tasima'], { x: -3950, z: -2880 });", "const HAL = ilceYer('hal') ?? { x: -3950, z: -2880 }, KURTARMA = ilceYer('kurtarma') ?? { x: -5785, z: -3694 }, ALT = ilceYer('isAltYazi') ?? {};\n      kas('hal', 'Hal', ALT.hal ?? 'Çarşı · ürün taşıma', { x: HAL.x, z: HAL.z, uzak: 12 }, ['tasima'], HAL);"],
    ["'Çarşı · kış erzağı (4x4, yalnız kışın)', { x: -3950, z: -2880, uzak: 24, enCok: 90, yolaYakin: 7 }, ['kis'], { x: -3950, z: -2880 });", "ALT.kis ?? 'Çarşı · kış erzağı (4x4, yalnız kışın)', { x: HAL.x, z: HAL.z, uzak: 24, enCok: 90, yolaYakin: 7 }, ['kis'], HAL);"],
    ["'Batı çıkışı · araç kurtarma (4x4 + vinç)', { x: -5785, z: -3694, uzak: 14, enCok: 90, yolaYakin: 7 }, ['cekme'], { x: -5785, z: -3694 });", "ALT.kurtarma ?? 'Batı çıkışı · araç kurtarma (4x4 + vinç)', { x: KURTARMA.x, z: KURTARMA.z, uzak: 14, enCok: 90, yolaYakin: 7 }, ['cekme'], KURTARMA);"],
    ["sonra('balon', () => {\n    if (!balonKip) {", "sonra('balon', () => {\n    if (DOGU && !balonKip) {"],
    ['    bolgeHazirla(k.x, k.z);\n    if (ctx.kip.aktifAd !== \'balon\')', "    bolgeHazirla(k.x, k.z);\n    if (ilceVardi && !pasaj.icerde && !zindan?.icerde) ilceKapisi(k, ctx.kip.aktifAd, { bildir: oyunUi.bildir, kaydet: oyunUi.kaydet, isVar: () => !!oyunUi.etkinRota?.(), kapanis: ilceGecisPerdesi }); // ana yolun ucunda öbür ilçe\n    if (ctx.kip.aktifAd !== 'balon')"],
    ['carsida: Math.hypot(k.x + 3980, k.z + 2920) < 900,', 'carsida: (DOGU ? Math.hypot(k.x + 3980, k.z + 2920) : Math.hypot(k.x - ILCE_MERKEZ[0], k.z - ILCE_MERKEZ[1])) < 900,']],
};

export function yamala(dosya, metin) {
  const L = YAMA[dosya]; if (!L) return { metin, hata: [] };
  const crlf = metin.includes('\r\n'), hata = []; let s = crlf ? metin.replaceAll('\r\n', '\n') : metin;
  for (const [a, b, n = 1] of L) {
    if (a === ILK) { if (s.includes("from './ilce.js'")) { hata.push('zaten yamalı'); break; } const m = /^(import|export|const)\b/m.exec(s); s = s.slice(0, m.index) + b + '\n' + s.slice(m.index); continue; }
    const say = typeof a === 'string' ? s.split(a).length - 1 : (s.match(a) ?? []).length;
    if (n === '?' && !say) continue; // commit'lenmiş hâlde henüz olmayan satır (ilce-uzak.mjs o hâli yamalar)
    if (say !== (n === '?' ? 1 : n)) { hata.push(`${say} kez (beklenen ${n}): ${String(a).slice(0, 110).replaceAll('\n', '⏎')}`); continue; }
    s = typeof a !== 'string' ? s.replace(a, b) : s.replaceAll(a, () => b);
  }
  return { metin: crlf ? s.replaceAll('\n', '\r\n') : s, hata };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const uygula = process.argv.includes('--uygula'), sonuc = []; let bozuk = 0; const gec = fs.mkdtempSync(path.join(os.tmpdir(), 'ilce-yama-'));
  for (const f in YAMA) {
    const yol = path.join(KOK, 'ornek', f), { metin, hata } = yamala(f, fs.readFileSync(yol, 'utf8')); for (const h of hata) { bozuk++; console.log(`${f}: ${h}`); }
    const g = path.join(gec, f.replace(/\.js$/, '.mjs')); fs.writeFileSync(g, metin); const r = spawnSync(process.execPath, ['--check', g], { encoding: 'utf8' }); if (r.status) { bozuk++; console.log(`${f}: SÖZDİZİMİ ${r.stderr.split('\n').slice(0, 5).join(' | ').slice(0, 400)}`); }
    sonuc.push([yol, metin]);
  }
  fs.rmSync(gec, { recursive: true }); console.log(bozuk ? `${bozuk} sorun; hiçbir şey yazılmadı` : `${sonuc.length} dosyada ${Object.values(YAMA).flat().length} satır tutuyor`);
  if (uygula && !bozuk) { for (const [y, m] of sonuc) fs.writeFileSync(y, m); console.log('yazıldı'); } process.exit(bozuk ? 1 : 0);
}
