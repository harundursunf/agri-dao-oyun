// 6. üslubun (Gerçekçi ikindi) denemeleri. Kullanıcı birini seçince aksam.js'e işlenir.
import { gercekPalet } from './gercek.js';
import aksam from './aksam.js';
import { gokKur } from './ortak.js';

// Doğu Anadolu kasabası: krem, hardal, toprak, kiremit tonlu sıvalar; pas-kırmızı ve gri saç çatılar
const canliPalet = {
  ...gercekPalet,
  arazi: { yesil: '#868d45', bozkir: '#b9995a', kahve: '#93704a', kaya: '#685445', gri: '#7a736b', kar: '#f4f6f9' },
  cephe: ['#e8d3a8', '#d9b98a', '#e6c7a0', '#c98f6a', '#e2d6bf', '#bfa07a', '#d4b48c', '#e9dcc3', '#b7aa98', '#d8a27c', '#efe4cf', '#c7b08e'],
  cati: ['#9c3f2e', '#8a3a2c', '#6e6a66', '#7d4a3a', '#a5523c'],
  yol: { ana: '#3a3836', ara: '#42403d', sokak: '#4b4845', servis: '#55514c', toprak: '#8e7553', tas: '#7d7062', yaya: '#b3a389' },
  kavakTac: '#5c7a32', araba: { govde: '#b0331f', cam: '#1c2329', krom: '#d0ccc2' },
};
const sicakPalet = { ...canliPalet, cephe: canliPalet.cephe.map((c, i) => (i % 3 === 0 ? '#e9cfa0' : c)) };

const golge = (o, r = 2) => { o.gunes.shadow.radius = r; };

export const simdiki = { ...aksam, ad: '6a · Şimdiki' };

export const canli = {
  ...aksam, ad: '6b · Daha canlı', palet: canliPalet,
  ortam(o) {
    gokKur(o, { yukseklik: 14, azimut: 250, bulaniklik: 3.2, rayleigh: 1.4, mie: 0.005, mieG: 0.82, ton: 'notr', pozlama: 0.85, gunesGucu: 2.6, gunesRengi: '#ffd2a0', ortamGucu: 0.35, sis: '#d2c4ae', sisYogunluk: 1.6e-5 });
    golge(o);
  },
};

export const altin = {
  ...aksam, ad: '6c · Altın saat', palet: sicakPalet,
  ortam(o) {
    gokKur(o, { yukseklik: 7, azimut: 258, bulaniklik: 6, rayleigh: 2.0, mie: 0.008, mieG: 0.88, ton: 'aces', pozlama: 0.75, gunesGucu: 2.6, gunesRengi: '#ffb877', ortamGucu: 0.3, sis: '#d8b892', sisYogunluk: 2.2e-5 });
    golge(o, 1.5);
  },
};

export const berrak = {
  ...aksam, ad: '6d · Berrak hava', palet: canliPalet,
  ortam(o) {
    gokKur(o, { yukseklik: 18, azimut: 245, bulaniklik: 2, rayleigh: 1.0, mie: 0.003, mieG: 0.8, ton: 'aces', pozlama: 0.62, gunesGucu: 2.4, gunesRengi: '#ffe2bc', ortamGucu: 0.45, sis: '#c9d3db', sisYogunluk: 1.0e-5 });
    golge(o, 1);
  },
};

export const sinema = {
  ...aksam, ad: '6e · Sinematik', palet: canliPalet,
  ortam(o) {
    gokKur(o, { yukseklik: 11, azimut: 252, bulaniklik: 3.8, rayleigh: 2.2, mie: 0.006, mieG: 0.86, ton: 'agx', pozlama: 1.0, gunesGucu: 3.0, gunesRengi: '#ffc58f', ortamGucu: 0.22, sis: '#cdb9a0', sisYogunluk: 1.8e-5 });
    golge(o, 1);
  },
};
