// node araclar/cadde-bina-yaz.mjs — Ağrı Cd. binaları: uydudaki dam köşeleri (parçanın u, v metresi) + videodan kat, renk, cephe. Yalnız "binalar" ve "durum" yazar.
import fs from 'node:fs';
const KOK = import.meta.dirname + '/..';
const YOL = KOK + '/ornek/veri/mahalle/agri-caddesi.json', J = JSON.parse(fs.readFileSync(YOL, 'utf8'));
const B = { 'agri-1': [], 'agri-2': [], 'agri-3': [], 'agri-4': [] }; let L;
const soluk = (h, k = 0.6) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), g = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return '#' + c.map((v) => Math.round(Math.min(255, (g + (v - g) * k) * 0.93 + 16)).toString(16).padStart(2, '0')).join(''); };
// cephe kalıpları
const APT = { balkon: true, bAralik: 2, yarim: false }, SADE = { balkon: false, yarim: false }, IS = { balkon: false, yarim: false, pEn: 1.9, pBoy: 1.7, pAralik: 2.7, pAlt: 0.8 };
const CAM = (cam = '#3d6a86') => ({ balkon: false, yarim: false, pEn: 2.5, pBoy: 2.3, pAralik: 2.8, pAlt: 0.35, cam, cerceve: '#c9ced1' });
const ALCAK = { balkon: false, yarim: false, dYuk: 3.9 };
const kose = (k) => (k.length === 4 ? { k } : { p: k });
const on = (k, kat, catiRenk, cephe, ek = {}) => L.push({ ...kose(k), kat, cati: 'duz', catiRenk, cephe, dukkan: true, ...ek });       // caddeye bakan, altı dükkân
const ark = (k, kat, catiRenk, ek = {}) => L.push({ ...kose(k), kat, cati: /^#(b|c|d|e)[0-9a-f][4-9a]/.test(catiRenk) && !ek.cati ? 'kirma' : 'duz', catiRenk, ...ek }); // arka sıra
const KIR = { cati: 'kirma' }, BES = { cati: 'besik' };

// ================= agri-1 =================
L = B['agri-1'];
// kuzey
on([-104, -32, -98, -31, -103, -12, -110, -14], 3, '#d2ccbd', '#d8cfbd', SADE);
on([-98, -25, -91, -22, -95, -7.5, -103, -10], 1, '#d8dcd6', '#cfd2cc', ALCAK);
on([-87, -31, -80.2, -30, -86, -9.5, -94, -10], 1, '#7f9c86', '#b9b5a8', { ...ALCAK, ...BES, egim: 10 });
on([-79.8, -30, -71, -27, -72, -12.5, -84.5, -12.5], 1, '#cfd1ca', '#c9c4b8', ALCAK);
on([-64, -15, -55.2, -15, -55.2, -8, -62.5, -8], 1, '#8fb0b0', '#8c8a82', ALCAK);
on([-54, -16.5, -30, -16.5, -30, -5.8, -54, -5.8], 2, '#dba9a0', '#d9cdb8', { ...IS, ...BES, egim: 9, katYuk: 2.9 });
on([-29.8, -16.8, -13, -17.8, -13, -5.5, -29.8, -5.5], 2, '#c47f77', '#c9b79c', { ...SADE, ...BES, egim: 9, katYuk: 2.9 });
ark([-7, -48, 17, -48, 17, -23.5, -7, -23.5], 3, '#c77a72', { tur: 'resmi', cephe: '#e2d3b4', dukkan: false });
ark([-91, -47, -86, -47, -86, -38.5, -90, -38.5], 1, '#c98476');
on([51, -28, 54, -28, 55, -37, 57, -37, 57.8, -20, 62, -20, 62, -6, 50.5, -6], 5, '#d28a80', '#c4574c', { ...APT, silme: true, silmeRenk: '#e9b7ac', korkuluk: '#e8c9bf' });
on([58, -34, 90.4, -33, 90, -2.5, 77, -2.5, 77, -4, 69.5, -4, 69.5, -15, 64, -17.5, 58, -19.5], 6, '#8f7469', '#d9cfbd', { ...APT, silme: true, silmeRenk: '#a8806a', dYuk: 4.4, zemin: '#33353a' });
on([90.8, -33, 104, -33, 104, -7, 103.6, -6, 91, -4.5], 4, '#c4605a', '#ece8df', { ...APT, ...KIR, korkuluk: '#f3f1ec' });
ark([95, -52, 108, -52, 108, -34, 95, -34], 3, '#c96f68');
ark([61, -54, 90, -54, 90, -42.5, 61, -42.5], 4, '#b89a86', { cati: 'duz' });
// güney
ark([-107, 29.5, -93.5, 30.5, -93.5, 41, -108, 41], 1, '#a89478', { cephe: '#a89a84', cati: 'duz' });
on([-90, 17, -78, 17, -80, 30, -94.5, 30.5], 2, '#b5655f', '#d8c7a6', { ...SADE, ...KIR, dukkan: false });
ark([-74.5, 29, -69.4, 29, -71.8, 42, -75, 42], 1, '#a89478', { cephe: '#9f968a', cati: 'duz' });
on([-65, 17, -59.6, 17, -65, 48, -71.5, 48], 1, '#eceae4', '#d8d6cf', { ...ALCAK, dYuk: 3.6 });
on([-50, 15.5, -45.5, 15.5, -45.5, 20, -50, 20], 1, '#e5e0d4', '#6f6b66', { ...ALCAK, dYuk: 2.9 });
on([-44.5, 15.2, -40.5, 15.2, -40.5, 21.5, -44.5, 21.5], 1, '#c98f6c', '#8a7f74', { ...ALCAK, dYuk: 2.9 });
ark([-39, 38.5, -33, 38.5, -33.5, 50, -40, 50], 2, '#d08a68');
on([-6.5, 17.5, 2.3, 17.5, -0.8, 35, -10, 35], 6, '#8fabb0', '#dad6cc', { dukkanlar: ['ECZANE'], ...APT, bAralik: 3, silme: true, silmeRenk: '#8f8a82', sagir: [1, 3], sagirRenk: '#c9c5bb' });
on([4, 15.8, 15, 15.8, 8, 50, -4.5, 50], 3, '#c4706a', '#d9c39a', { ...SADE, ...KIR });
on([21.5, 11.7, 26, 11.7, 25.5, 25, 20.7, 25], 1, '#c25c52', '#5f5a55', { ...ALCAK, ...BES, dYuk: 4.2 });
on([26.4, 12.5, 40, 12.5, 41, 25, 39.5, 35.5, 20, 34, 20.6, 26, 25.8, 25.5], 2, '#ece6da', '#ece9e2', { ...IS, katYuk: 3.6, dYuk: 4.6, dukkanlar: ['MOBİLYA','HALI · PERDE'], zemin: '#b4543f', silme: true, silmeRenk: '#b4543f' });
on([41.2, 17, 54, 17, 51, 41, 41.6, 40.5], 5, '#8d7b70', '#cf5f40', { ...APT, silme: true, silmeRenk: '#e8d9c6', korkuluk: '#e6b49f' });
on([54.6, 15, 62, 15, 61, 30, 52.5, 30], 4, '#9dbabd', '#9a9b99', { ...APT, bAralik: 3, silme: true, silmeRenk: '#dfe0de' });
on([62.4, 15, 66, 15, 65, 27, 61.6, 27], 2, '#5f6e68', '#c2bdb2', SADE);
ark([53.6, 30.6, 64.5, 30.6, 61.5, 39.5, 53.6, 39], 2, '#e3ded2', { cati: 'duz' });
on([74, 13.5, 85.5, 13.5, 85.5, 12.8, 93.3, 12.8, 92, 25, 86, 25.6, 85.5, 36, 78, 36.5, 70.8, 32.5, 72.4, 24], 3, '#b86a63', '#2d2f33', { ...CAM('#56707f'), ...KIR, dYuk: 4.2, silme: true, silmeRenk: '#b9bcbd' });
on([100.5, 13.2, 105.6, 13.2, 104.6, 23, 98, 22], 1, '#d98f88', '#c9c3b6', { ...ALCAK, ...BES, egim: 10 });
on([106, 13.5, 116, 13.5, 113, 29, 104.5, 27.5], 1, '#e6dccb', '#d7d2c6', { ...ALCAK, dYuk: 4.4 });
ark([84, 39.5, 100, 40.5, 99, 52, 84, 52], 2, '#dd958c');

// ================= agri-2 =================
L = B['agri-2'];
// kuzey
on([-119, -19, -107.3, -19, -107.3, -6.5, -119, -6.5], 4, '#b4c2ae', '#a9cfdd', { ...APT, korkuluk: '#dfeef2', silme: true, silmeRenk: '#e7f1f3' });
on([-107, -16, -101.3, -16, -102, -6.5, -107, -6.5], 2, '#dc8f86', '#cbb79f', SADE);
ark([-113, -31, -101, -30.5, -101, -19.4, -113, -19.4], 3, '#cf7d78');
ark([-114, -52, -98, -52, -100, -32.5, -114, -32.5], 3, '#c96f68');
on([-93, -13.5, -81, -12, -81, -2, -87, -2, -95, -5], 5, '#cc6a64', '#d2694a', { dukkanlar: ['GİYİM'], ...APT, ...KIR, korkuluk: '#efd2c2', silme: true, silmeRenk: '#efd9c9' });
ark([-91, -52, -73, -52, -75.5, -32, -91, -33], 4, '#b5605a');
ark([-91, -32, -77, -31, -79.5, -14.5, -82, -14.5, -93, -22], 3, '#cfd6d6');
on([-80, -17.5, -71.6, -17.5, -71.6, -5, -80, -5], 2, '#dc948b', '#b9b3a6', { ...SADE, tente: true });
on([-71, -14, -60.5, -14, -61.5, -2.8, -69.4, -2.8], 4, '#d98a84', '#c9c2b2', { ...APT, ...KIR, silme: true, silmeRenk: '#8f887c' });
ark([-69, -52, -51, -52, -55, -34, -59.5, -18.5, -73.5, -20, -71, -35], 3, '#d9877c');
on([-55.5, -24.5, -44.6, -23.5, -45.5, -3.4, -57, -3.4, -60, -14], 5, '#dfe9e8', '#d9d3c4', { ...APT, sagir: [1], sagirRenk: '#cfcabd', korkuluk: '#b9b09c' });
ark([-43.5, -32.5, -25.5, -31, -27.5, -19, -44.4, -19], 5, '#dfe5e3', { cephe: '#d99a93', balkon: true, silme: true, silmeRenk: '#efd7d2', yarim: false });
on([-44.6, -18.5, -29.5, -18.5, -30, -8, -44.4, -8], 1, '#e8b0a6', '#bdb5a5', { dukkanlar: ['MANAV','MARKET'], ...ALCAK, tente: true });
on([-26, -21, -18.6, -21, -18.6, -8.6, -26, -8.6], 1, '#9c9482', '#a39b8c', { ...ALCAK, dYuk: 3.3, tente: true });
on([-18.2, -21.5, -14.4, -21.5, -14.4, -8.6, -18.2, -8.6], 2, '#e2a097', '#d2c6af', { ...SADE, ...BES, egim: 9 });
on([-13.6, -16, -4.6, -16, -4.6, -4.5, -13.6, -4.5], 4, '#eef0ec', '#dccfae', { ...APT, silme: true, silmeRenk: '#b98d55' });
on([-4.2, -20, 8.4, -20, 7.5, -12.5, -4, -11], 2, '#e6a89d', '#c3bcae', { ...SADE, tente: true });
ark([-12, -52, 8, -52, 8, -38, 5.5, -30, 5.5, -20.6, -5, -20.6, -5, -35], 4, '#94786c', { balkon: true });
on([19, -17, 24.8, -17, 24.8, -9.4, 19, -9.4], 1, '#c98c78', '#b3aa9a', { ...ALCAK, dYuk: 3.1, tente: true });
on([25, -17, 29.4, -17, 29.4, -11, 25, -11], 1, '#e5d6bf', '#b9b1a0', { ...ALCAK, dYuk: 3.1, tente: true });
ark([20, -25, 25, -25, 25, -20, 20, -20], 1, '#a8a496');
on([44, -25, 51.5, -25.5, 56.8, -8, 43.5, -8], 4, '#efe0da', '#5b9fc4', { ...IS, silme: true, silmeRenk: '#e7eef1', dukkanlar: ['MARKET'], zemin: '#34608a' });
on([58, -21, 71.8, -21, 71.8, -8, 57.4, -8], 2, '#dfa9a2', '#d8c04a', { dukkanlar: ['BOYA','NALBUR'], ...IS, ...KIR, zemin: '#a83a2e' });
on([73.5, -27, 92.4, -25.5, 92.4, -18, 80, -18, 80, -6.3, 72.6, -6.3], 1, '#ddd3c0', '#e3d9c4', { ...ALCAK, dYuk: 4.1 });
on([80.4, -17.6, 89, -17.6, 88.5, -5, 80.4, -5], 1, '#e0a8a0', '#a7543e', { dukkanlar: ['PASTANE'], ...ALCAK, ...BES, egim: 10, dYuk: 4.3 });
on([92.6, -19.5, 108.5, -20.5, 109, -8, 92.6, -8], 2, '#dfa69f', '#c4b698', { ...SADE, ...KIR });
ark([92.5, -39, 110.5, -38, 110.5, -30, 92.5, -30.5], 3, '#ece0d2');
ark([93, -54, 111, -54, 110.5, -39, 93, -39.6], 4, '#c4706a');
ark([61, -52, 77, -52, 75, -37, 72.5, -35, 61.5, -38.5], 2, '#ece2d2');
// güney
on([-95.5, 10.7, -82.4, 10.7, -85.4, 21, -98.5, 16.4], 2, '#c08a80', '#a79f93', { ...SADE, cerceve: '#cfcac0' });
on([-82, 11.6, -70.6, 11.6, -73, 24, -85, 23.5], 3, '#dccdb8', '#a8463a', { ...SADE, silme: true, silmeRenk: '#d9b5a6' });
L.push({ p: [-70.5, 17, -58, 15.5, -55.5, 27, -60, 31.5, -69, 31.5, -72.5, 26], tur: 'cami', kat: 1, katYuk: 8, cati: 'duz', catiRenk: '#9aa2a4', cephe: '#cbb994', zemin: '#bfae8a', cerceve: '#efe9da', kubbe: 11, kubbeRenk: '#8b979c', minare: 2, minareYuk: 27, pEn: 1.3, pBoy: 2.8, zeminde: true, silme: true, silmeRenk: '#ddd0b2' });
ark([-102, 23.5, -88, 28, -93, 37, -106, 35], 1, '#ece0d2'); ark([-109, 36.5, -96, 38, -96.5, 43, -110, 43], 1, '#e6d6c2', { cati: 'duz' });
on([-51.5, 15.7, -40, 15.7, -37.4, 19.5, -39.6, 37.5, -49, 37.5, -54, 34, -53, 22], 5, '#8f9b80', '#e0d3b8', { ...APT, korkuluk: '#f1ede3', silme: true, silmeRenk: '#c8b48e' });
ark([-73.4, 33.3, -44, 37.1, -46.6, 52.4, -76.6, 49.7], 3, '#d9877c'); // caminin arkası: uyduda çoğu gölgede, yalnız doğu ucu güneşte
on([-26.5, 14.7, -4.8, 14.7, -4.8, 34, -12.5, 32.5, -16, 30.5, -29.5, 26], 5, '#9b9080', '#8d8076', { ...APT, bAralik: 3, silme: true, silmeRenk: '#cfc6b8', korkuluk: '#6f655d' });
ark([-30, 29, -12, 33.6, -17, 45, -17, 52, -36, 52], 3, '#cfe0e0');
on([0, 17, 9, 19, 7, 38, -4.4, 36.5, -3, 26], 5, '#cf6f68', '#a3a5a6', { ...APT, ...KIR, korkuluk: '#e3e3e0', bDer: 1.4 });
ark([-13, 39, -4.6, 38, -3, 52, -13, 52], 2, '#ecd2b4', { cati: 'duz' });
on([15.5, 14, 36, 14, 34, 27, 26, 27, 25, 28.5, 14.5, 28], 3, '#97706a', '#ab4a3e', { ...IS, ...KIR, silme: true, silmeRenk: '#e0c9bb' });
on([43, 12.6, 56.4, 12.6, 54.5, 24, 42, 24], 2, '#8d8a84', '#ebe9e4', { ...IS, katYuk: 3.1 });
ark([45.5, 27.5, 67, 33, 64, 52, 41, 45], 6, '#cf7d78', { balkon: true, cephe: '#d9c7a8', yarim: false });
on([59.5, 15, 70, 15.5, 68, 27.5, 55.8, 26], 5, '#a79c8a', '#6fae6a', { ...APT, korkuluk: '#dfeedb', silme: true, silmeRenk: '#dfe9d6' });
on([71.4, 11.7, 74.6, 11.7, 72.4, 20, 70.4, 19.4], 1, '#d59584', '#47513f', ALCAK);
on([75.5, 12, 84.5, 12, 84, 17, 79.5, 19.5, 77.5, 26, 72.6, 25], 2, '#cf7f70', '#2f4d3e', { ...CAM('#3e6454'), dYuk: 4 });
on([89, 14.6, 100.5, 14.6, 97.5, 21.5, 87.5, 21], 5, '#cdbf9f', '#8f9c8a', { ...APT, korkuluk: '#e2c23c', silme: true, silmeRenk: '#d7dccf', dukkanlar: ['MARKET'], zemin: '#c23a2c' });
ark([85, 29, 97.5, 29, 94, 41.5, 77.5, 39, 79.5, 33], 3, '#dde3e4'); ark([70, 40, 90, 43, 90, 52, 68, 52], 2, '#9a877c');

// ================= agri-3 =================
L = B['agri-3'];
// kuzey
on([-108.3, -24, -100.2, -22.6, -100.2, -7, -109, -8], 3, '#cf8379', '#d6cbb4', { dukkanlar: ['TEKSTİL','HALI · PERDE'], ...IS, ...KIR, silme: true, silmeRenk: '#7d3f38' });
on([-99.8, -22, -85.6, -21, -86, -7, -99.8, -7], 5, '#edbdb4', '#e3e3e0', { dukkanlar: ['BEYAZ EŞYA'], ...CAM('#64757f'), ...BES, egim: 8, silme: true, silmeRenk: '#8b8f92' });
ark([-106.5, -41, -100, -41, -100, -29, -107, -27.5], 2, '#eadfca', { cati: 'duz' }); ark([-99, -52, -85, -52, -86, -39.5, -99, -39.5], 2, '#ddcdae', { cati: 'duz' });
ark([-81, -52, -60, -52, -64, -40, -68.5, -39, -71.5, -23, -77.5, -23.6, -79, -17.6, -81.5, -17.6, -81.5, -20.5, -85.4, -21], 4, '#c4766e', { balkon: true });
on([-82, -17, -70.6, -16, -70.6, -5.2, -78, -5.5, -82, -7], 4, '#dd9489', '#86b08a', { ...APT, ...KIR, korkuluk: '#e3a6a0', silme: true, silmeRenk: '#e9c9c4' });
on([-68, -16.6, -51.5, -10.6, -54, -3, -71, -3.8], 5, '#e2a69c', '#6d7fb0', { ...APT, ...KIR, silme: true, silmeRenk: '#a08fc0', korkuluk: '#c8cbe0' });
ark([-56, -34, -40.5, -27, -43, -21, -46, -16.5, -51, -11.4, -64, -17], 5, '#c4655f', { balkon: true, cephe: '#8aa7b8', yarim: false });
on([-47, -15, -34.4, -14, -36.8, -4.4, -50.5, -4.7, -47.5, -13], 4, '#e3aaa0', '#5f9a6a', { ...APT, ...KIR, korkuluk: '#dbe7d8', silme: true, silmeRenk: '#cfe0cc' });
ark([-34.5, -33, -24.8, -28, -29, -19, -36, -15.2, -43.5, -17.5], 4, '#e9e0d2', { balkon: true });
on([-33, -12, -29, -16, -17.6, -12.5, -20, -7, -22.5, -3.2, -36.4, -3.2, -35.2, -9], 4, '#e9dfcf', '#a9a9a6', { dukkanlar: ['ECZANE'], ...IS, silme: true, silmeRenk: '#d6d6d2' });
ark([-22.5, -29.5, 0, -21, -2.5, -12.4, -17, -13.4, -15, -20, -25.2, -26], 2, '#b5605a');
on([-13.8, -11.8, -2.6, -11.4, -2.6, -3.2, -15, -3.2], 3, '#eccfc3', '#cdc3b0', { ...IS, ...KIR });
on([1, -26, 47, -21.5, 44, -4, -2, -3.6, -1.5, -17], 4, '#e9e8e2', '#a3a6a8', { balkon: false, yarim: false, ...KIR, egim: 14, pEn: 1.25, pBoy: 2.3, pAralik: 1.9, pAlt: 0.45, silme: false, zemin: '#8b8e90', dYuk: 4.2, cerceve: '#e6e8e8' });
on([51, -24, 73, -21.5, 71.5, -1.5, 48.4, -2], 7, '#cc7a71', '#e4d8bb', { ...APT, ...KIR, korkuluk: '#f0e8d4', silme: true, silmeRenk: '#c4a873' });
on([73.6, -19, 83, -18.6, 82.4, -5.4, 72.8, -5.4], 2, '#e0bba9', '#c8c0ae', { ...APT, ...KIR, korkuluk: '#6fa36f' });
on([83.6, -19.5, 94.5, -19.5, 94, -5, 83.4, -5], 4, '#a3978a', '#cdbf9f', { ...APT, korkuluk: '#5d9a62', silme: true, silmeRenk: '#7fae7f' });
on([100.5, -20.5, 114.4, -20.5, 113.6, -5.7, 98.5, -5], 3, '#eaaea8', '#a8473b', { ...IS, katYuk: 3.3, dYuk: 4.5, silme: true, silmeRenk: '#d9c0b0' });
ark([25, -52, 41, -52, 39, -42, 32, -37, 27, -37], 2, '#e08c74'); ark([101, -52, 113, -52, 113, -41, 101, -41], 2, '#ddd0bd', { cati: 'duz' });
// güney
on([-113.5, 11.6, -88.6, 11.6, -88.2, 23.6, -108, 22.6, -116, 25], 2, '#b5625c', '#b5a88c', { ...SADE, ...KIR, katYuk: 2.8, dYuk: 3.4, cerceve: '#cfcac0', tente: true });
ark([-108, 24.6, -89, 25.4, -91, 32, -113.5, 26.4], 1, '#dfa29b');
ark([-91, 32.4, -89.5, 27, -75.6, 27, -76, 52, -96, 52], 3, '#c4766e');
on([-86.5, 15, -72.6, 14.6, -73.6, 26, -80, 25, -88, 24.5], 5, '#ece2d2', '#ddcfae', { ...APT, korkuluk: '#efe7d2' });
on([-72, 14, -60.6, 14, -62.6, 25, -73, 26], 4, '#6f6a66', '#6b4a3a', { ...IS, silme: true, silmeRenk: '#ece8e0', cerceve: '#f0eee8' });
ark([-70.5, 37, -57, 41, -59, 52, -74, 52], 6, '#cf7d78', { balkon: true, yarim: false });
on([-60, 15.7, -49, 16, -52.5, 30, -56, 33.5, -57, 26.5, -62, 25.5], 5, '#e6d6c2', '#c67042', { ...APT, yarim: true, korkuluk: '#d9a27f' });
on([-45.5, 16, -35.6, 16, -39.5, 31.5, -49, 31], 5, '#dcdace', '#4f8fc0', { ...APT, korkuluk: '#cfe2ee', silme: true, silmeRenk: '#dce9f0' });
ark([-50.5, 34, -34.5, 34, -36, 40, -53, 40.6], 3, '#ecdcc6', { cati: 'duz' }); ark([-53, 41.2, -35.5, 41.2, -37, 52, -57, 52], 3, '#d5e2de');
on([-35.2, 12.7, -31.2, 12.7, -32.4, 30, -36.6, 30], 2, '#c98078', '#3fa79a', { ...SADE });
on([-28.8, 15.6, -24.4, 15.6, -24.6, 24, -18.6, 24.6, -20.5, 35, -32.5, 30.5, -30.5, 24], 4, '#e6dccb', '#9fa2a3', { dukkanlar: ['ECZANE'], ...IS });
on([-19.6, 12.6, -10.6, 12.6, -11, 23, -14.5, 24.4, -18.4, 25.4], 1, '#b5786c', '#8f877a', { ...ALCAK, dYuk: 3.5 });
on([-10.2, 12.6, -2.6, 13, -6, 28, -9.5, 27, -10.2, 23], 1, '#c98078', '#b5a994', { ...ALCAK, dYuk: 3.5 });
ark([-15, 25.6, -10, 25, -10.5, 33, -15.5, 33], 1, '#e8c9a4', { cati: 'duz' });
on([4, 13.5, 10, 13.5, 10, 18.3, 3.5, 18], 1, '#cf8a80', '#b3a996', { ...ALCAK, dYuk: 3.2 });
on([13.5, 15.6, 22, 15.6, 15, 36, -2, 31, 2, 23.4, 10, 23.6], 3, '#c4706a', '#a49b8e', { ...SADE, ...KIR, cerceve: '#cfcac0' });
ark([-1.5, 32.4, 13.5, 36.6, 10, 43.5, -4, 38], 2, '#e8e6df'); ark([-4, 39.5, 9, 44.4, 8, 52, -6, 52], 1, '#7fa592');
ark([30.5, 26, 41, 30.5, 37, 40, 27, 36], 1, '#b5605a', { katYuk: 3.6 }); ark([43, 32, 56, 36, 52.5, 45, 39, 44], 2, '#ddd5c6');
on([48, 14.6, 57, 15, 54, 28, 45, 23.6], 2, '#c98a83', '#9cc3dc', { ...SADE, ...BES, egim: 16, sagir: [3], sagirRenk: '#a5c8de', dYuk: 3.6 });
on([59, 14.6, 74.6, 15, 73.5, 24.5, 70, 33, 54.8, 28], 2, '#d8504e', '#d9622c', { ...CAM('#5b4a3f'), ...KIR, egim: 12, dYuk: 4, dukkanlar: ['PASTANE','CAFE'], zemin: '#c9531f' });
on([79.6, 15, 114, 14.6, 100, 35.5, 94, 45, 85, 40, 78, 34, 75, 28.5, 77, 20], 1, '#b5706a', '#b7ab97', { ...ALCAK, ...KIR, egim: 9, dYuk: 4.4, tente: true });
ark([107, 28.4, 112, 30, 105, 43.5, 99.4, 40], 1, '#e0e0d8');

// ================= agri-4 =================
L = B['agri-4'];
// kuzey
on([-103.6, -17, -95.4, -16, -96.2, -5.2, -104, -5.2], 3, '#a69480', '#3f4a52', { ...CAM('#4a6f86'), silme: true, silmeRenk: '#c2c8cb' });
on([-95, -15, -88.6, -15, -88.6, -4.6, -95.8, -4.6], 3, '#8f9189', '#b7ab93', { ...IS });
ark([-106, -41, -87, -38, -88.8, -16, -104, -18, -109.5, -20, -107.5, -29], 4, '#927a70', { balkon: true });
on([-86.5, -36.5, -67.7, -33, -70, -18, -72, -2.4, -88, -2, -88, -19], 6, '#8f776e', '#e6dabd', { ...APT, silme: true, silmeRenk: '#b39a6c', korkuluk: '#f0e7d0', dYuk: 4.4, dukkanlar: ['GİYİM','SPOR GİYİM'], zemin: '#2e2f33' });
on([-66, -37, -58.4, -36, -62.4, -7.5, -71.4, -7.5, -68.5, -22], 3, '#cf7d78', '#a85c44', { ...IS, ...KIR });
on([-61, -19, -55.2, -19, -55.2, -7.5, -62, -7.5], 3, '#e9dfcf', '#9a9c9b', { ...IS });
on([-53, -16.5, -45.4, -16.5, -46.2, -7, -54.8, -6.8], 4, '#e09088', '#a5402f', { ...APT, ...KIR, korkuluk: '#d8a598' });
on([-45, -16, -37, -16, -37.8, -7, -45.8, -6.8], 3, '#eab8b0', '#2f3136', { ...CAM('#50606b'), ...KIR });
on([-36.5, -16.5, -30, -18.5, -27, -18, -28, -8, -37.4, -7.6], 2, '#e2e4de', '#c7ccce', { ...CAM('#5f7f92') });
ark([-41.5, -32, -29, -29, -31, -19.4, -43.5, -17.2], 3, '#b5605a'); ark([-51, -35, -43.5, -33.5, -44.5, -26.5, -50.5, -27], 2, '#eadcc6', { cati: 'duz' });
ark([-75.5, -52, -62.4, -52, -64.4, -39, -75.5, -41], 2, '#e8ebe8'); ark([-62, -52, -51, -52, -54, -37.5, -64, -39], 2, '#d9877c'); ark([-49, -52, -38, -52, -40, -34, -51.5, -38], 2, '#e8a398');
ark([-37, -47, -25, -47, -20, -39, -8.5, -33, -12.5, -27, -24, -29.8, -39.4, -33.4], 2, '#e8938a'); ark([-9, -45.5, -1.5, -40, -6, -32, -9, -33.6, -17, -39], 2, '#d98078');
on([-25, -29, -16.6, -27, -17.6, -8, -21, -8, -23, -13.5, -26, -13.5, -26, -19], 2, '#b57268', '#b9ad98', { dukkanlar: ['TAVUK DÖNER'], ...SADE });
on([-15, -26, -10.4, -25.5, -11.8, -8, -16.8, -8], 1, '#d5dcd6', '#c3bfb4', { ...ALCAK });
on([-10, -25.5, -5.2, -24, -6.8, -8, -11.4, -8], 1, '#7fa98f', '#a7a294', { ...ALCAK });
on([-4.8, -24, 20.5, -18, 19, -9.6, -6.4, -10], 1, '#d9978c', '#bcae94', { ...ALCAK, ...KIR, egim: 14, dYuk: 3.7, tente: true });
on([33, -14, 43, -13.5, 43, -5, 31.8, -5], 5, '#e09a90', '#ebe3cf', { ...APT, ...KIR, korkuluk: '#f3efe4', silme: true, silmeRenk: '#cdb98d' });
on([43.4, -14, 52, -14, 51.5, -6, 43.4, -6], 5, '#e2978d', '#26282c', { ...CAM('#2f3b45'), silme: true, silmeRenk: '#eef0f0', zemin: '#d8a92a' });
ark([34, -36, 55, -34, 53, -21, 43, -22, 41, -30, 36, -30, 36, -26, 33, -26], 4, '#e6dccb', { cati: 'duz', balkon: true });
on([58, -18, 62.8, -18, 63.2, -9, 57, -9], 3, '#efdfd0', '#eae8e2', { ...SADE }); ark([59, -42.5, 66, -41.5, 64.5, -30, 59, -30], 2, '#eee0d2', { cati: 'duz' });
on([66, -28, 74, -27, 74, -23.6, 79.2, -21, 78, -11, 72, -11, 71.5, -7.8, 63.8, -9, 65, -19], 4, '#c4655f', '#4d88ad', { ...CAM('#3b7096'), ...KIR, silme: true, silmeRenk: '#dfe7eb' });
ark([75, -43, 84, -42, 83, -26, 74.5, -24.4], 3, '#eee2ce', { cati: 'duz' });
on([80, -17, 82.4, -16.5, 81.6, -6, 79.2, -6], 1, '#dd8272', '#a99e8b', ALCAK);
on([84, -13, 96.8, -12, 96.4, -1.6, 82.4, -3.2], 5, '#8fbf95', '#4a4d52', { ...KIR, balkon: false, yarim: false, pEn: 1.2, pBoy: 2.3, pAralik: 2.1, pAlt: 0.4, cerceve: '#d8dadb', silme: true, silmeRenk: '#8d9195' });
on([87, -26, 107, -20, 108, -12, 105.5, -1.6, 97, -1.6, 97.2, -12.2, 84, -13.4], 5, '#cf7d78', '#54575c', { ...KIR, balkon: false, yarim: false, pEn: 1.2, pBoy: 2.3, pAralik: 2.1, pAlt: 0.4, cerceve: '#d8dadb', silme: true, silmeRenk: '#8d9195' });
// güney
on([-96, 17, -80, 15.8, -80.2, 24, -85, 24.6, -90, 25.5, -98.5, 23], 4, '#cbb3a0', '#dcbcae', { ...APT, silme: true, silmeRenk: '#b98a7c', korkuluk: '#efdcd2' });
on([-79.6, 13, -76, 13, -77.4, 24.5, -79.8, 24.5], 2, '#cf8074', '#c9bda6', SADE);
on([-70, 18, -62, 18.5, -66, 32.5, -74, 30], 4, '#e4e8e4', '#7fae74', { ...APT, korkuluk: '#e1ecd9', silme: true, silmeRenk: '#dbe8d2' });
on([-61, 13, -54.8, 13, -56.4, 26, -62.6, 26], 1, '#6f6a62', '#b9ad97', { dukkanlar: ['FIRIN'], ...ALCAK, dYuk: 3.5, tente: true });
on([-53, 15, -46.3, 15, -48.4, 28.5, -55.5, 26], 6, '#c0706a', '#a4a6a7', { ...APT, bAralik: 3, silme: true, dukkanlar: ['BEYAZ EŞYA'], silmeRenk: '#e0a93a', korkuluk: '#d9742e' });
on([-45.9, 15.5, -37.8, 15.5, -40.4, 29.5, -48, 29.5], 4, '#b56a64', '#c99a3a', { ...IS, silme: true, silmeRenk: '#efe0bd' });
on([-37.4, 15, -33.4, 15, -32.4, 27, -34.6, 47, -45, 47, -40, 30], 5, '#eee0c8', '#e9ddc0', { ...APT, bAralik: 1, korkuluk: '#5d8fc0' });
on([-28.4, 18.2, -20.4, 18, -24.5, 36, -32, 37.5, -30, 27], 5, '#c8665c', '#5a90b4', { ...CAM('#2f6a92'), ...KIR, silme: true, silmeRenk: '#d9e4ea' });
on([-15.5, 15, -6.2, 14.6, -5.4, 24, -9, 36, -20, 35.5, -17, 22], 6, '#cf7d78', '#e8dcc0', { ...APT, ...KIR, bDer: 1.4, korkuluk: '#f2ead6', silme: true, silmeRenk: '#c9b283' });
on([-4.5, 13.2, 3.6, 13.2, 3.6, 22, -4.5, 22], 2, '#cf7068', '#34383d', { dukkanlar: ['LOKANTA'], ...CAM('#3a4852'), dYuk: 4 });
on([4.4, 15, 14.6, 15, 13.5, 28, 4.2, 28.5], 5, '#d97a72', '#86ab78', { ...APT, ...KIR, pBoy: 1.9, korkuluk: '#e6eedf', silme: true, silmeRenk: '#e6ecdc' });
on([16, 16, 37, 16, 35.5, 32, 28, 32, 27, 27.5, 22.5, 27.5, 21.5, 31, 15, 31], 6, '#b5786c', '#cf6a62', { ...APT, bAralik: 1, korkuluk: '#efc4be', silme: true, silmeRenk: '#efd6d0' });
ark([15.5, 33, 36, 35, 37.5, 52, 15.5, 52], 4, '#efe3cf', { cati: 'duz', balkon: true });
on([40.5, 14, 64.4, 14, 63.5, 25, 60.5, 32.5, 50, 33, 49.5, 25, 40, 24.5], 6, '#f1ece0', '#d8c7a0', { ...APT, bAralik: 3, silme: true, silmeRenk: '#a88a58', korkuluk: '#c9b283', dYuk: 4.3 });
on([71, 17, 80.8, 18, 78.4, 29.4, 70, 28], 6, '#b3a68e', '#7f94a6', { ...APT, silme: true, silmeRenk: '#c04a3c', korkuluk: '#d8dde1' });
on([81.6, 18, 104, 25.8, 94.5, 35, 79.4, 30.4], 6, '#8f8d84', '#e6d594', { ...APT, silme: true, silmeRenk: '#c9a84e', korkuluk: '#f2e9c6' });
on([106, 22.5, 116, 33, 116, 50, 112, 45, 99, 32, 104.8, 27], 3, '#cf6f68', '#cbb79a', { ...SADE, ...KIR });
ark([69, 29.6, 78, 31.4, 92, 37, 84, 43, 68.5, 38.5], 3, '#d97a72'); ark([68, 42, 84, 44.6, 84, 52, 67, 52], 2, '#cf7068');
ark([-6, 37.5, 14, 37, 13.5, 41, -5, 43], 2, '#c4706a'); ark([4, 43, 14, 43, 14, 52, 4, 52], 2, '#d9877c'); ark([-28, 39, -21.5, 37.5, -24, 52, -32, 52], 2, '#eaa8a0');
ark([-60, 33.5, -46, 37, -48, 45, -52, 52, -66, 52], 3, '#c4766e'); ark([-73, 33, -62.5, 36, -66, 52, -77, 52], 2, '#8f9a88');
ark([-101.5, 32, -88.4, 33, -90, 40, -104, 37.5], 1, '#a9b0aa'); ark([-105, 40, -89.5, 44.4, -92, 52, -108, 52], 2, '#cf6f68'); ark([-84, 27.6, -78, 27.6, -77.5, 36, -82, 38, -86.5, 41], 2, '#e8a398');

for (const p of J.parcalar) { p.binalar = B[p.id]; p.durum = 'tamam'; for (const b of p.binalar) for (const k of ['cephe', 'silmeRenk', 'korkuluk', 'sagirRenk', 'zemin']) if (b[k]) b[k] = soluk(b[k], k === 'cephe' ? 0.58 : 0.7); }
// kaldırım çizgisine oturt: tabanı caddenin kaldırımına (2,2 m) ya da sokağın kaplamasına giren köşe, yolun dışına itilir
{ const M = await import('../ornek/mahalle.js'), oku = (f) => JSON.parse(fs.readFileSync(KOK + '/ornek/veri/' + f, 'utf8')), sehir = oku('sehir.json');
  M.yollariDuzelt(sehir, [oku('mahalle/ciftepinar.json'), structuredClone(J), oku('mahalle/yollar.json')]);
  const X = J.parcalar.map((p) => p.merkez), yakin = sehir.yollar.filter((y) => y.s !== 'yaya' && y.p.some((v, i) => i % 2 === 0 && X.some(([a, b]) => Math.hypot(a - v, b - y.p[i + 1]) < 200)));
  let itilen = 0, enCok = 0; const sessiz = [];
  for (const P of J.parcalar) { const D = M.parcaDonusum(P); for (const b of P.binalar) { if (b.tur === 'cami') continue; const u = b.k ? [b.k[0], b.k[1], b.k[2], b.k[1], b.k[2], b.k[3], b.k[0], b.k[3]] : b.p.slice(); let degisti = false;
    for (let tur = 0; tur < 4; tur++) { const z = M.binaZemini(J, P, { ...b, k: undefined, p: u }, D); let oldu = false;
      for (let i = 0; i < z.length; i += 2) for (const y of yakin) { const pay = y.g / 2 + (y.ty ? 2.25 : 0.35); let en = [Infinity];
        for (let j = 2; j < y.p.length; j += 2) { const ax = y.p[j - 2], az = y.p[j - 1], dx = y.p[j] - ax, dz = y.p[j + 1] - az, t = Math.max(0, Math.min(1, ((z[i] - ax) * dx + (z[i + 1] - az) * dz) / (dx * dx + dz * dz || 1))), ex = z[i] - ax - dx * t, ez = z[i + 1] - az - dz * t, d = Math.hypot(ex, ez); if (d < en[0]) en = [d, ex, ez]; }
        if (en[0] > pay - 0.05 || en[0] < 0.05) continue; const k = (pay - en[0]) / en[0], [u0, v0] = D.yerel(z[i], z[i + 1]), [u1, v1] = D.yerel(z[i] + en[1] * k, z[i + 1] + en[2] * k);
        u[i] = Math.round((u[i] + u1 - u0) * 10) / 10; u[i + 1] = Math.round((u[i + 1] + v1 - v0) * 10) / 10; oldu = degisti = true; itilen++; enCok = Math.max(enCok, pay - en[0]); break; }
      if (!oldu) break; }
    if (degisti) { delete b.k; b.p = u; }
    if (b.dukkan) { const z = M.binaZemini(J, P, b, D), n = z.length / 2, F = []; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += z[i * 2] * z[j * 2 + 1] - z[j * 2] * z[i * 2 + 1]; }
      const uzak = (y, x, zz) => { let en = [Infinity]; for (let j = 2; j < y.p.length; j += 2) { const ax = y.p[j - 2], az = y.p[j - 1], dx = y.p[j] - ax, dz = y.p[j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (zz - az) * dz) / (dx * dx + dz * dz || 1))), ex = ax + dx * t - x, ez = az + dz * t - zz, d = Math.hypot(ex, ez); if (d < en[0]) en = [d, ex / (d || 1), ez / (d || 1)]; } en[0] -= y.g / 2; return en; };
      const kol = yakin.filter((y) => y.ty), ara = yakin.filter((y) => !y.ty), kolda = (x, zz) => Math.min(...kol.map((y) => uzak(y, x, zz)[0]));
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = z[i * 2], az = z[i * 2 + 1], bx = z[j * 2], bz = z[j * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 2.6) continue;
        const s = A > 0 ? 1 : -1, nx = (s * (bz - az)) / L, nz = (-s * (bx - ax)) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2, bak = (y, sinir, esik) => { const [d, ex, ez] = uzak(y, mx, mz); return d < sinir && ex * nx + ez * nz > esik; };
        if (kol.some((y) => bak(y, 17, 0.7)) || (L >= 4 && Math.min(kolda(ax, az), kolda(bx, bz)) < 8 && ara.some((y) => bak(y, 4.5, 0.75)))) F.push(i); }
      if (F.length) { b.onYuz = F; b.caddeTabela = 1; b.levha = -1; b.tabelaRenk ??= '#3a3b3d'; } else sessiz.push(P.id + '#' + P.binalar.indexOf(b)); } } }
  console.log('caddeye bakmayan dükkân:', sessiz.join(' ') || 'yok');
  console.log('itilen köşe', itilen, 'en çok', enCok.toFixed(1), 'm'); }
J.kaynak = 'Uydu görüntüsü (dam köşeleri, gölge boyundan yükseklik) + kullanıcının sürüş videoları (kat, renk, cephe; 2026-12-22). Bina adları ve işletme adları yazılmadı.';
// okunur ama kısa: her bina bir satır
const satir = (o) => JSON.stringify(o);
let s = '{\n "ad": ' + satir(J.ad) + ',\n "kaynak": ' + satir(J.kaynak) + ',\n "egiklik": ' + satir(J.egiklik) + ',\n "caddeler": [\n  ' + J.caddeler.map(satir).join(',\n  ') + '\n ],\n "sokaklar": [\n  ' + (J.sokaklar ?? []).map(satir).join(',\n  ') + '\n ],\n "parcalar": [\n' + J.parcalar.map((p) => { const { binalar, ...r } = p; return '  ' + satir(r).slice(0, -1) + ', "binalar": [\n   ' + binalar.map(satir).join(',\n   ') + '\n  ]}'; }).join(',\n') + '\n ]\n}\n';
JSON.parse(s); fs.writeFileSync(YOL, s);
console.log(Object.entries(B).map(([k, v]) => k + ': ' + v.length).join(', '), 'toplam', Object.values(B).flat().length);
