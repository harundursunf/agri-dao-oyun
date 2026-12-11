// Hızlı yolculuk haritası (H tuşu): gölgelemeli yükselti haritası (kodla) + duraklar + ışınlanma.
// Duraklar: Çarşı, İshak Paşa Sarayı, Eli Köyü (çıkış), Ağrı Dağı 1. Kamp, 2. Kamp, Zirve Yakını, Küçük Ağrı Eteği.
import { DAG_NOKTALAR } from './dag.js';
import { BALON_ALANI } from './balon.js';
import { SANTIYE_MERKEZ } from './santiye.js';
import { DOGAL_NOKTALAR } from './dogal.js';

const HARITA_SINIR = { x0: -5800, x1: 28200, z0: -25200, z1: 13200 };

export const HIZLI_DURAKLAR = [
  { id: 'carsi',         ad: 'Doğubayazıt Çarşısı',          x: -3950, z: -2880, yon: 0.9,  arac: true,  not: 'İlçe merkezi (~1.600 m)' },
  { id: 'balon',         ad: 'Balon Alanı',                  x: BALON_ALANI.x - 10, z: BALON_ALANI.z + 10, yon: 0.7, arac: true, not: 'Sıcak hava balonu kalkışı (~1.620 m)' },
  { id: 'saray',         ad: 'İshak Paşa Sarayı',            x: 56,    z: 58,    yon: -2.0, arac: true,  not: 'Doğu girişi önü (~1.935 m)' },
  { id: 'santiye',       ad: 'Şantiye (Kepçe / Dozer)',      x: SANTIYE_MERKEZ.x - 16, z: SANTIYE_MERKEZ.z + 12, yon: 0.7, arac: true, not: 'Ağrı Dağı eteği kazı alanı (~1.955 m)' },
  { id: 'eli',           ad: DAG_NOKTALAR.eli.ad,            x: DAG_NOKTALAR.eli.x,           z: DAG_NOKTALAR.eli.z,           yon: -0.38, arac: true,  not: DAG_NOKTALAR.eli.aciklama },
  { id: 'kamp1',         ad: DAG_NOKTALAR.kamp1.ad,          x: DAG_NOKTALAR.kamp1.x,         z: DAG_NOKTALAR.kamp1.z,         yon: -0.38, arac: false, not: DAG_NOKTALAR.kamp1.aciklama },
  { id: 'kamp2',         ad: DAG_NOKTALAR.kamp2.ad,          x: DAG_NOKTALAR.kamp2.x,         z: DAG_NOKTALAR.kamp2.z,         yon: -0.38, arac: false, not: DAG_NOKTALAR.kamp2.aciklama },
  { id: 'zirveYakin',    ad: DAG_NOKTALAR.zirveYakin.ad,     x: DAG_NOKTALAR.zirveYakin.x,    z: DAG_NOKTALAR.zirveYakin.z,    yon: 2.75,  arac: false, not: DAG_NOKTALAR.zirveYakin.aciklama },
  { id: 'kucukAgriEtek', ad: DAG_NOKTALAR.kucukAgriEtek.ad,  x: DAG_NOKTALAR.kucukAgriEtek.x, z: DAG_NOKTALAR.kucukAgriEtek.z, yon: 0.65,  arac: true,  not: DAG_NOKTALAR.kucukAgriEtek.aciklama },
  { id: 'nuh',           ad: "Durupınar (Nuh'un Gemisi)",    x: DOGAL_NOKTALAR.nuh.x + 68,     z: DOGAL_NOKTALAR.nuh.z - 22,     yon: -1.3,  arac: true,  not: 'Telçeker yakını gemi izi (~1.960 m)' },
  { id: 'meteor',        ad: 'Meteor Çukuru',                x: DOGAL_NOKTALAR.meteor.x - 32,  z: DOGAL_NOKTALAR.meteor.z + 6,   yon: 1.5,   arac: true,  not: 'Sarıçavuş / Gürbulak yakını (~1.670 m)' },
];

// Yükseltiye ve eğime göre kabartma gölgelemeli harita resmi üret (bir kez, ~20 ms)
function kabartmaHaritaCiz(canvas, zemin) {
  const W = canvas.width, H = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const D = img.data;
  const { x0, x1, z0, z1 } = HARITA_SINIR;
  const dx = (x1 - x0) / W, dz = (z1 - z0) / H;

  const yukRenk = (h) => {
    if (h < 1650) return [156, 174, 114];      // ova yeşili
    if (h < 2100) return [194, 174, 124];      // bozkır sarısı
    if (h < 2800) return [166, 138, 102];      // yamaç kahvesi
    if (h < 3500) return [134, 122, 114];      // volkanik gri-kahve
    if (h < 3950) return [152, 149, 148];      // yüksek kaya
    return [240, 244, 248];                    // kalıcı kar / buzul
  };

  for (let py = 0; py < H; py++) {
    const z = z0 + py * dz;
    for (let px = 0; px < W; px++) {
      const x = x0 + px * dx;
      const h = zemin.y(x, z);
      const hx = (zemin.y(x + dx, z) - zemin.y(x - dx, z)) / (2 * dx);
      const hz = (zemin.y(x, z + dz) - zemin.y(x, z - dz)) / (2 * dz);
      // Kuzeybatı güneşinden kabartma gölgeleme
      const nx = -hx, ny = 1, nz = -hz;
      const nL = Math.hypot(nx, ny, nz) || 1;
      const isik = Math.max(0.45, Math.min(1.22, 0.55 + ((-0.55 * nx + 0.72 * ny - 0.42 * nz) / nL) * 0.72));
      const [r, g, b] = yukRenk(h);
      // 250 m eşyükselti izi
      const iz = Math.abs((h % 250) / 250 - 0.5) > 0.47 ? 0.91 : 1.0;
      const k = (py * W + px) * 4;
      D[k]     = Math.min(255, Math.round(r * isik * iz));
      D[k + 1] = Math.min(255, Math.round(g * isik * iz));
      D[k + 2] = Math.min(255, Math.round(b * isik * iz));
      D[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Güney tırmanış rota çizgisi (kesikli turuncu)
  const cevir = (wx, wz) => [((wx - x0) / (x1 - x0)) * W, ((wz - z0) / (z1 - z0)) * H];
  const rota = [DAG_NOKTALAR.eli, DAG_NOKTALAR.kamp1, DAG_NOKTALAR.kamp2, DAG_NOKTALAR.zirve];
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 92, 34, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  rota.forEach((p, idx) => {
    const [cx, cy] = cevir(p.x, p.z);
    if (idx === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
  ctx.restore();

  // Zirve üçgen işaretleri
  for (const [etiket, n] of [['Büyük Ağrı (5.137 m)', DAG_NOKTALAR.zirve], ['Küçük Ağrı', DAG_NOKTALAR.kucukAgriZirve]]) {
    const [cx, cy] = cevir(n.x, n.z);
    ctx.fillStyle = '#2b211a';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6); ctx.lineTo(cx + 5, cy + 4); ctx.lineTo(cx - 5, cy + 4);
    ctx.closePath(); ctx.fill();
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#2b211a';
    ctx.fillText(etiket, cx + 8, cy + 4);
  }
}

export function haritaSistemiKur(ctx, { isinlan }) {
  const kok = document.getElementById('haritaModal');
  if (!kok) return { acikMi: () => false, acKapa: () => {}, kapat: () => {} };

  const cv = document.getElementById('buyukHarita');
  const listeEl = document.getElementById('haritaListe');
  const kipSecEl = document.getElementById('haritaKip');
  const kapatBtn = document.getElementById('haritaKapat');

  let acik = false;
  let tabanHazir = false;
  let tabanCv = null;
  let seciliYontem = 'otomatik'; // 'otomatik' | 'yaya' | 'arac'

  const cevir = (wx, wz) => [
    ((wx - HARITA_SINIR.x0) / (HARITA_SINIR.x1 - HARITA_SINIR.x0)) * cv.width,
    ((wz - HARITA_SINIR.z0) / (HARITA_SINIR.z1 - HARITA_SINIR.z0)) * cv.height,
  ];

  function git(durak) {
    const aracaUygun = durak.arac && (seciliYontem === 'arac' || (seciliYontem === 'otomatik' && ctx.kip.aktifAd === 'arac'));
    isinlan(durak, aracaUygun ? 'arac' : 'yaya');
    kapat();
  }

  // Durak düğmelerini oluştur
  listeEl.innerHTML = '';
  for (const d of HIZLI_DURAKLAR) {
    const btn = document.createElement('button');
    btn.className = 'durakBtn';
    btn.type = 'button';
    btn.innerHTML = `<b>${d.ad}</b><small>${d.not} · ${d.arac ? 'Araç / Yaya' : 'Yaya'}</small>`;
    btn.addEventListener('click', () => git(d));
    listeEl.appendChild(btn);
  }

  kipSecEl?.addEventListener('change', () => { seciliYontem = kipSecEl.value; });
  kapatBtn?.addEventListener('click', kapat);
  kok.addEventListener('click', (e) => { if (e.target === kok) kapat(); });

  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * cv.width;
    const my = ((e.clientY - r.top) / r.height) * cv.height;
    let en = null, enD = 22;
    for (const d of HIZLI_DURAKLAR) {
      const [px, py] = cevir(d.x, d.z);
      const mes = Math.hypot(px - mx, py - my);
      if (mes < enD) { enD = mes; en = d; }
    }
    if (en) git(en);
  });

  function ciz() {
    if (!tabanHazir) {
      tabanCv = document.createElement('canvas');
      tabanCv.width = cv.width; tabanCv.height = cv.height;
      kabartmaHaritaCiz(tabanCv, ctx.zemin);
      tabanHazir = true;
    }
    const g = cv.getContext('2d');
    g.drawImage(tabanCv, 0, 0);

    // Durak iğneleri
    for (const d of HIZLI_DURAKLAR) {
      const [px, py] = cevir(d.x, d.z);
      g.fillStyle = d.arac ? '#e2b74a' : '#e05c22';
      g.strokeStyle = '#2b211a';
      g.lineWidth = 2;
      g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill(); g.stroke();
      g.font = '600 11px system-ui, sans-serif';
      g.fillStyle = '#fff9ec';
      g.strokeStyle = 'rgba(30, 22, 16, 0.85)';
      g.lineWidth = 3;
      const etiket = d.ad.replace('Ağrı Dağı ', '');
      g.strokeText(etiket, px + 9, py + 4);
      g.fillText(etiket, px + 9, py + 4);
    }

    // Oyuncu anlık konumu (mavi/beyaz çember)
    const k = ctx.kip.konum();
    const [ox, oy] = cevir(k.x, k.z);
    g.fillStyle = '#2575fc';
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(ox, oy, 6.5, 0, Math.PI * 2); g.fill(); g.stroke();
  }

  function ac() {
    acik = true;
    kok.style.display = 'flex';
    ciz();
  }
  function kapat() {
    acik = false;
    kok.style.display = 'none';
  }
  function acKapa() { if (acik) kapat(); else ac(); }

  return { acikMi: () => acik, ac, kapat, acKapa };
}
