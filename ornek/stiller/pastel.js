// 2. Canlı oyun: yumuşak gölgeli yüzeyler, parlak temiz renkler, renkli cepheler; mobil oyun havası.
import * as THREE from 'three';
import { gokOlustur } from '../sahne.js';

export default {
  ad: 'Canlı oyun',
  palet: {
    arazi: { yesil: '#9cbc5c', bozkir: '#d6c07c', kahve: '#c29a6c', kaya: '#9c8a7a', gri: '#b0aaa6', kar: '#ffffff' },
    yol: { ana: '#525860', ara: '#5a6068', sokak: '#656a71', servis: '#70747a', toprak: '#c7a878', tas: '#a8998a' },
    su: '#5fb3c9', cizgi: '#ffffff',
    cephe: ['#f2c14e', '#f28f6b', '#7fc8a9', '#ee8fa6', '#8fb8e8', '#f5e6c8', '#e86a5c', '#b6d77a', '#f7d08a', '#9fd3e0', '#ffffff', '#f4a259'],
    cati: ['#c0504d', '#8b8b8b', '#6d7b8d', '#a0522d'],
    tas: '#e0b98a', tasCati: '#c99a66', kavakGovde: '#7a5a3a', kavakTac: '#5dbb4c',
    araba: { govde: '#e8553f' },
  },
  malzeme(tur, oz) {
    return new THREE.MeshLambertMaterial(tur === 'agac' ? oz : { ...oz, flatShading: false });
  },
  ortam(o) {
    const ufuk = new THREE.Color('#d9ecf5');
    o.gok.visible = false;
    o.sahne.add(gokOlustur(ufuk));
    o.sahne.fog = new THREE.FogExp2(ufuk, 1.6e-5);
    o.renderer.toneMappingExposure = 1.05;
    o.hemi.color.set('#d4ecff'); o.hemi.groundColor.set('#a08a60'); o.hemi.intensity = 1.9;
    o.gunes.intensity = 2.6;
    o.gunes.shadow.radius = 3;
  },
};
