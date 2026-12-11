// 4. Minyatür: Matrakçı Nasuh havası — gölgesiz kök boya paleti, kâğıt gök/sis ve mürekkep kontur.

const KIRMIZI = '#9b2d20';
const KAHVE = '#4a3424';
const DEVETUYU = '#c9a06e';
const PEMBE = '#c98b7e';
const SARI = '#d2a846';
const ZEYTIN = '#8e9468';
const MUREKKEP = '#2b211a';
const SU = '#a7bcae';
const KAGIT = '#efe6d2';

const yumusak = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Kök boya arazi renkleri (araziRengi ilk çağrıda Color nesnelerini kurar)
let R = null;
function renklerAl(c) {
  if (!R) {
    const C = c.constructor;
    R = {
      zeytin: new C(ZEYTIN),
      devetuyu: new C(DEVETUYU),
      sari: new C(SARI),
      pembe: new C(PEMBE),
      kahve: new C(KAHVE),
      su: new C(SU),
      kagit: new C(KAGIT),
    };
  }
  return R;
}

function gokKagit(gok, THREE, ufuk) {
  const pos = gok.geometry.attributes.position;
  const col = gok.geometry.attributes.color;
  if (!pos || !col) return;
  const tepe = new THREE.Color('#e8ddc4');
  const alt = new THREE.Color('#e4d6ba');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 150000;
    if (y >= 0) c.copy(ufuk).lerp(tepe, Math.pow(y, 0.7));
    else c.copy(ufuk).lerp(alt, Math.min(1, -y * 3));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
}

export default {
  ad: 'Minyatür',

  palet: {
    arazi: { yesil: ZEYTIN, bozkir: DEVETUYU, kahve: PEMBE, kaya: KAHVE, gri: SU, kar: KAGIT },
    yol: { ana: KAHVE, ara: KAHVE, sokak: DEVETUYU, servis: DEVETUYU, toprak: DEVETUYU, tas: SARI },
    su: SU,
    cizgi: KAGIT,
    cephe: [DEVETUYU, PEMBE, SARI, DEVETUYU, PEMBE, SU],
    cati: [KIRMIZI, KAHVE, PEMBE, SARI],
    tas: SARI,
    tasCati: KIRMIZI,
    kavakGovde: KAHVE,
    kavakTac: ZEYTIN,
    araba: { govde: KIRMIZI, cam: MUREKKEP, krom: SARI, far: SARI, farIsik: KAHVE, stop: KIRMIZI, stopIsik: KAHVE, lastik: MUREKKEP, jant: DEVETUYU },
  },

  araziRengi(h, tan, r, c) {
    const k = renklerAl(c);
    // Vadi zeytin, tepe etekleri devetüyü/sarı, dik yamaçlar pembe/kahve, yüksek zirve su ve kâğıt karı
    c.copy(k.zeytin).lerp(k.devetuyu, yumusak(1590, 1780, h));
    c.lerp(k.sari, yumusak(1820, 2150, h) * 0.55);
    c.lerp(k.pembe, yumusak(0.24, 0.52, tan) * 0.78);
    c.lerp(k.kahve, yumusak(0.65, 1.15, tan) * 0.65);
    c.lerp(k.su, yumusak(2750, 3450, h) * 0.65);
    c.lerp(k.kagit, yumusak(3850, 4250, h) * (1 - 0.45 * yumusak(1.0, 1.8, tan)));
    return c.multiplyScalar(0.96 + 0.08 * r);
  },

  malzeme(tur, oz, THREE) {
    // Gölgesiz ve ışığa çok az tepki veren düz kök boya yüzeyi (duvar köşeleri ve tepeler seçilebilir kalır).
    const m = new THREE.MeshLambertMaterial({ ...oz, flatShading: tur === 'agac' });
    if (tur === 'yol' || tur === 'agac') {
      m.userData.outlineParameters = { visible: false };
    } else if (tur === 'arazi') {
      m.userData.outlineParameters = { thickness: 0.0022 };
    }
    return m;
  },

  async ortam(o) {
    const { OutlineEffect } = await import('three/addons/effects/OutlineEffect.js');
    const { THREE, renderer, sahne, gunes, hemi, gok, ufuk, dunya } = o;

    ufuk.set(KAGIT);
    gokKagit(gok, THREE, ufuk);
    sahne.fog = new THREE.FogExp2(ufuk, 2.8e-5);

    gok.material.userData.outlineParameters = { visible: false };
    if (dunya?.gruplar?.isik?.material) {
      dunya.gruplar.isik.material.color.set(SARI);
      dunya.gruplar.isik.material.userData.outlineParameters = { visible: false };
    }

    // Gölge tamamen kapalı; çok yumuşak, neredeyse tekdüze kâğıt ışığı
    renderer.shadowMap.enabled = false;
    gunes.castShadow = false;
    hemi.color.set('#fffaf0');
    hemi.groundColor.set('#f5ebd6');
    hemi.intensity = 2.65;
    gunes.color.set('#fff6e0');
    gunes.intensity = 0.65;

    renderer.toneMapping = THREE.NoToneMapping;

    const murekkep = new THREE.Color(MUREKKEP).toArray();
    const efekt = new OutlineEffect(renderer, {
      defaultThickness: 0.0032,
      defaultColor: murekkep,
      defaultAlpha: 1.0,
      defaultKeepAlive: true,
    });
    o.ciz = (s, k) => efekt.render(s, k);
  },
};
