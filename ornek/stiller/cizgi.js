// 3. Çizgi film: 4 kademeli cel gölgeleme (MeshToonMaterial) ve koyu mürekkep kontur (OutlineEffect).

const KADEMELER = new Uint8Array([
  72, 72, 72, 255,
  132, 132, 132, 255,
  196, 196, 196, 255,
  255, 255, 255, 255,
]);

let gradyan = null;
function gradyanAl(THREE) {
  if (!gradyan) {
    gradyan = new THREE.DataTexture(KADEMELER, 4, 1, THREE.RGBAFormat);
    gradyan.minFilter = THREE.NearestFilter;
    gradyan.magFilter = THREE.NearestFilter;
    gradyan.generateMipmaps = false;
    gradyan.needsUpdate = true;
  }
  return gradyan;
}

function gokBoya(gok, THREE, ufuk, tepeHex, altHex) {
  const pos = gok.geometry.attributes.position;
  const col = gok.geometry.attributes.color;
  if (!pos || !col) return;
  const tepe = new THREE.Color(tepeHex);
  const alt = new THREE.Color(altHex);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 150000;
    if (y >= 0) c.copy(ufuk).lerp(tepe, Math.pow(y, 0.52));
    else c.copy(ufuk).lerp(alt, Math.min(1, -y * 4));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
}

export default {
  ad: 'Çizgi film',

  palet: {
    arazi: { yesil: '#98b454', bozkir: '#d9bc73', kahve: '#b28759', kaya: '#897461', gri: '#9aa0a6', kar: '#f7fbff' },
    yol: { ana: '#44464b', ara: '#54555a', sokak: '#656468', servis: '#75716c', toprak: '#b59467', tas: '#9e8d77' },
    su: '#58a4b0',
    cizgi: '#fff8e1',
    cephe: ['#f4e5c8', '#ebd0a0', '#f0b889', '#d2e0e4', '#f2dbb6', '#d9bfa2', '#cca889', '#efc8be', '#b2ccd6', '#e6da9e', '#f8f2e4', '#d8d0c2'],
    cati: ['#948b83', '#a99e90', '#798b96', '#a8604c', '#b5a28c'],
    tas: '#dbb17a',
    tasCati: '#b88f5c',
    kavakGovde: '#6e4c36',
    kavakTac: '#639a3b',
    araba: { govde: '#d4452c', cam: '#2b4052', krom: '#ebe6d8', far: '#fff6c2', farIsik: '#7a7052', stop: '#e0291e', stopIsik: '#4a0b08', lastik: '#232122', jant: '#d4cfc4' },
  },

  malzeme(tur, oz, THREE) {
    // MeshToonMaterial'da flatShading özelliği yok; konsol uyarısı çıkmaması için ayıklanır.
    const { flatShading: _fs, ...ayar } = oz;
    const m = new THREE.MeshToonMaterial({ ...ayar, gradientMap: gradyanAl(THREE) });
    if (tur === 'yol' || tur === 'agac') {
      // Yol şeritleri düz şerit; ağaçlar InstancedMesh (OutlineEffect vertex shader'ında instanceMatrix yok).
      m.userData.outlineParameters = { visible: false };
    } else if (tur === 'arazi') {
      m.userData.outlineParameters = { thickness: 0.002 };
    }
    return m;
  },

  async ortam(o) {
    const { OutlineEffect } = await import('three/addons/effects/OutlineEffect.js');
    const { THREE, renderer, sahne, gunes, hemi, gok, ufuk, dunya } = o;

    ufuk.set('#e8e4d4');
    gokBoya(gok, THREE, ufuk, '#5ca4de', '#d4cbb5');
    sahne.fog = new THREE.FogExp2(ufuk, 2.4e-5);

    gok.material.userData.outlineParameters = { visible: false };
    if (dunya?.gruplar?.isik?.material) {
      dunya.gruplar.isik.material.userData.outlineParameters = { visible: false };
    }

    hemi.color.set('#d8efff');
    hemi.groundColor.set('#9c8462');
    hemi.intensity = 1.35;
    gunes.color.set('#fff5e0');
    gunes.intensity = 2.6;

    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;

    const konturRengi = new THREE.Color('#221915').toArray();
    const efekt = new OutlineEffect(renderer, {
      defaultThickness: 0.0035,
      defaultColor: konturRengi,
      defaultAlpha: 1.0,
      defaultKeepAlive: true,
    });
    o.ciz = (s, k) => efekt.render(s, k);
  },
};
