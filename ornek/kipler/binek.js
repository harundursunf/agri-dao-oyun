// Binek kipi: Eli köyünde ve Ağrı Dağı kamplarında duran atlar ve eşekler.
// F ile bin/in; yamaçta yayadan hızlı ve yorulmadan çıkar, çok dik uçurumda durur.
import { binekOlustur } from '../binek.js';
import { DAG_NOKTALAR } from '../dag.js';

const KAMERALAR = [
  { geri: 5.6, yuk: 2.6, bakYuk: 1.8 },
  { geri: 9.8, yuk: 4.3, bakYuk: 1.9 },
];

export function binekKipiKur(ctx) {
  const { THREE, sahne, zemin, etkilesim } = ctx;
  const grup = new THREE.Group();
  grup.name = 'dag_binekler';
  sahne.add(grup);

  const BINEK_YERLERI = [
    { id: 'eli-at',      tur: 'at',    renk: '#6b3820', x: DAG_NOKTALAR.eli.x + 5,           z: DAG_NOKTALAR.eli.z + 6,           yon: -0.4 },
    { id: 'eli-katir',   tur: 'katir', renk: '#5b3f2e', x: DAG_NOKTALAR.eli.x + 7.5,         z: DAG_NOKTALAR.eli.z + 5,           yon: -0.55 },
    { id: 'eli-esek',    tur: 'esek',  renk: '#837f78', x: DAG_NOKTALAR.eli.x + 10,          z: DAG_NOKTALAR.eli.z + 3.5,         yon: -0.7 },
    { id: 'kamp1-at',    tur: 'at',    renk: '#4a2b1a', x: DAG_NOKTALAR.kamp1.x + 11,        z: DAG_NOKTALAR.kamp1.z + 2,         yon: -0.5 },
    { id: 'kamp1-katir', tur: 'katir', renk: '#614635', x: DAG_NOKTALAR.kamp1.x + 13.5,      z: DAG_NOKTALAR.kamp1.z + 0.5,       yon: -0.35 },
    { id: 'kamp1-esek',  tur: 'esek',  renk: '#75716b', x: DAG_NOKTALAR.kamp1.x + 16,        z: DAG_NOKTALAR.kamp1.z - 1.5,       yon: -0.2 },
    { id: 'ka-katir',    tur: 'katir', renk: '#5a4132', x: DAG_NOKTALAR.kucukAgriEtek.x + 5, z: DAG_NOKTALAR.kucukAgriEtek.z - 2, yon: 0.6 },
  ];

  const binekler = BINEK_YERLERI.map((b) => {
    const model = binekOlustur(b.tur, b.renk);
    const y = zemin.y(b.x, b.z);
    model.grup.position.set(b.x, y, b.z);
    model.grup.rotation.y = b.yon;
    grup.add(model.grup);
    const veri = { ...b, y, egim: 0, model };

    etkilesim.ekle({
      id: `bin-${b.id}`,
      x: () => veri.x,
      z: () => veri.z,
      r: 4.0,
      yazi: `F · ${model.ad === 'At' ? 'Ata' : model.ad === 'Katır' ? 'Katıra' : 'Eşeğe'} bin`,
      kosul: (c) => c.kip.aktifAd === 'yaya',
      eylem: (c) => c.kip.gec('binek', { binek: veri }),
    });
    return veri;
  });

  // Binekten inme etkileşimi (her zaman menzil içinde)
  etkilesim.ekle({
    id: 'binekten-in',
    x: (c) => c.kip.konum().x,
    z: (c) => c.kip.konum().z,
    r: 10,
    yazi: 'F · İn',
    kosul: (c) => c.kip.aktifAd === 'binek',
    eylem: (c) => {
      if (!aktif) return;
      const sx = aktif.x + Math.cos(aktif.yon) * 1.45;
      const sz = aktif.z - Math.sin(aktif.yon) * 1.45;
      c.kip.gec('yaya', { x: sx, z: sz, yon: aktif.yon });
    },
  });

  let aktif = null;
  let hiz = 0, vy = 0, havada = false;
  let kamYon = 0, kamEgim = 0.24, kameraKipi = 0, ilkKare = true, kamPos = null;
  const yuzey = (c, px, pz) => (c.zemin.yuzeyY ? c.zemin.yuzeyY(px, pz) : c.zemin.y(px, pz));

  return {
    ad: 'binek',
    grup,
    binekler,

    gir(c, veri) {
      aktif = veri?.binek ?? binekler[0];
      hiz = 0; vy = 0; havada = false;
      kamYon = aktif.yon;
      kamEgim = 0.24;
      ilkKare = true;
      // Yaya karakterini eyer üstüne oturt
      const kar = c.yaya?.karakter;
      if (kar) {
        kar.grup.visible = true;
        kar.animasyon(0, { hiz: 0 });
      }
      c.hud.ipucuAyarla(
        '<kbd>W</kbd><kbd>S</kbd> ilerle · <kbd>A</kbd><kbd>D</kbd> dön · <kbd>Shift</kbd> dörtnala · <kbd>Boşluk</kbd> sıçra<br>' +
        '<kbd>Fare</kbd> kamera · <kbd>C</kbd> açı · <kbd>F</kbd> in · <kbd>H</kbd> harita',
      );
    },

    cik(c) {
      if (aktif) aktif.model.animasyon(0.1, { hiz: 0 });
      aktif = null;
      const kar = c.yaya?.karakter;
      if (kar) kar.grup.visible = false;
    },

    guncelle(c, dt) {
      // Boşta duran diğer binekler hafifçe nefes/kuyruk sallasın
      for (const b of binekler) {
        if (b !== aktif) b.model.animasyon(dt, { hiz: 0 });
      }
      if (!aktif) return;

      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      if (g.fare.surukle) {
        kamYon -= g.fare.dx * 0.006;
        kamEgim = Math.max(-0.2, Math.min(1.0, kamEgim + g.fare.dy * 0.005));
      }

      const ileri = (g.basili.gaz ? 1 : 0) - (g.basili.fren ? 1 : 0);
      const don = (g.basili.sol ? 1 : 0) - (g.basili.sag ? 1 : 0);
      const kos = !!g.basili.kos;

      // Direksiyon
      const donHiz = hiz > 5 ? 1.55 : 2.15;
      aktif.yon += don * donHiz * dt;
      if (!g.fare.surukle) {
        let fark = aktif.yon - kamYon;
        fark = Math.atan2(Math.sin(fark), Math.cos(fark));
        kamYon += fark * Math.min(1, dt * 3.5);
      }

      // Yamaç eğimi (yayadan daha dik ve hızlı çıkar, uçurumda durur)
      const fx = Math.sin(aktif.yon), fz = Math.cos(aktif.yon);
      const y0 = yuzey(c, aktif.x, aktif.z);
      const y1 = yuzey(c, aktif.x + fx * 1.4, aktif.z + fz * 1.4);
      const egim = (y1 - y0) / 1.4;
      aktif.egim += (Math.atan2(y1 - y0, 1.4) - aktif.egim) * Math.min(1, dt * 8);

      const m = aktif.model;
      let hedefHiz = 0;
      if (ileri > 0) {
        hedefHiz = kos ? m.hizDortnala : m.hizTiris;
        if (egim > 1.05) hedefHiz = 0; // tırmanılamaz dik kaya
        else if (egim > 0.35) hedefHiz *= Math.max(0.42, 1 - (egim - 0.35) * 0.65);
      } else if (ileri < 0) {
        hedefHiz = -2.2;
      }

      hiz += (hedefHiz - hiz) * Math.min(1, dt * (ileri !== 0 ? 4.5 : 6.0));
      if (Math.abs(hiz) < 0.04 && ileri === 0) hiz = 0;

      // Yatay hareket + harita / bina koruması
      if (Math.abs(hiz) > 0.01) {
        const nx = aktif.x + fx * hiz * dt;
        const nz = aktif.z + fz * hiz * dt;
        const icinde = c.zemin.icinde ? c.zemin.icinde(nx, nz, 55) : c.zemin.yakin.icinde(nx, nz, 55);
        if (icinde && !c.d.dizin.icinde(nx, nz)) {
          aktif.x = nx;
          aktif.z = nz;
        } else {
          hiz *= -0.2;
        }
      }

      // Zıplama + zemin teması
      const zeminY = yuzey(c, aktif.x, aktif.z);
      if (!havada && g.tusuAldi('Space')) { vy = 5.6; havada = true; }
      if (havada) {
        vy -= 16.0 * dt;
        aktif.y += vy * dt;
        if (aktif.y <= zeminY) { aktif.y = zeminY; vy = 0; havada = false; }
      } else {
        aktif.y += (zeminY - aktif.y) * Math.min(1, dt * 16);
      }

      m.grup.position.set(aktif.x, aktif.y, aktif.z);
      m.grup.rotation.set(-aktif.egim * 0.75, aktif.yon, 0);
      m.animasyon(dt, { hiz, adimCb: (k) => c.ses.adimSesi(k) });

      // Binici karakterini eyerin üstünde tut (bacaklar üzengide, eller dizginde!)
      const kar = c.yaya?.karakter;
      if (kar) {
        kar.grup.position.set(aktif.x, aktif.y + m.biniciY - 0.74, aktif.z);
        kar.grup.rotation.set(-aktif.egim * 0.5, aktif.yon, 0);
        kar.animasyon(dt, { hiz, kosuyor: Math.abs(hiz) > 6.5, binici: true });
      }
    },

    kamera(c, dt) {
      if (!aktif) return;
      const { THREE: T, kamera } = c;
      const K = KAMERALAR[kameraKipi];
      const hedefFov = Math.abs(hiz) > 7 ? 65 : 60;
      if (Math.abs(kamera.fov - hedefFov) > 0.05) {
        kamera.fov += (hedefFov - kamera.fov) * Math.min(1, dt * 5);
        kamera.updateProjectionMatrix();
      }
      const yatay = Math.cos(kamEgim) * K.geri;
      const hx = aktif.x - Math.sin(kamYon) * yatay;
      const hz = aktif.z - Math.cos(kamYon) * yatay;
      let hy = aktif.y + K.bakYuk + Math.sin(kamEgim) * K.geri + (K.yuk - K.bakYuk) * 0.35;
      hy = Math.max(hy, yuzey(c, hx, hz) + 0.9);
      if (!kamPos) kamPos = new T.Vector3(hx, hy, hz);
      if (ilkKare) { kamPos.set(hx, hy, hz); ilkKare = false; }
      else kamPos.lerp(new T.Vector3(hx, hy, hz), 1 - Math.exp(-dt * 8));
      kamPos.y = Math.max(kamPos.y, yuzey(c, kamPos.x, kamPos.z) + 0.8);
      kamera.position.copy(kamPos);
      kamera.lookAt(aktif.x, aktif.y + K.bakYuk, aktif.z);
    },

    konum() {
      if (!aktif) return { x: 0, y: 0, z: 0, yon: 0, hiz: 0, vites: 'Binek', rpm: 0 };
      return { x: aktif.x, y: aktif.y, z: aktif.z, yon: aktif.yon, hiz: Math.abs(hiz), vites: aktif.model.ad, rpm: 0 };
    },
  };
}
