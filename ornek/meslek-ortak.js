// Mesleklerin (taksi.js, tasima.js) ortak parçaları: üst orta bilgi kartı, yerde parlayan hedef işareti, rota izleme
// (ortak yol ağı ctx.yolAgi; yoksa düz çizgi), sürüş memnuniyeti ve küçük yardımcılar.
import * as THREE from './lib/three.module.js';
import { tussuz } from './telefon-ekran.js';

export const TL = (v) => `${Math.round(v).toLocaleString('tr-TR')} ₺`;
export const KM = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`);
const YONLER = ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'];
// dünya ekseni: x doğu, z güney → kuzey −z
export const yonAdi = (dx, dz) => YONLER[((Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) % 8) + 8) % 8];

// üst orta kart (sofor.js kartıyla aynı görünüş); tıklanınca data-<ad> değeriyle geri çağırır
export function kartKur(id, tikla) {
  const kart = document.createElement('div');
  kart.id = id;
  Object.assign(kart.style, { position: 'fixed', top: 'calc(10px + env(safe-area-inset-top, 0px))', left: '50%', transform: 'translateX(-50%)', zIndex: 6, display: 'none', minWidth: '220px', maxWidth: 'min(480px, 56vw)', background: 'rgba(24, 20, 16, 0.86)', border: '1px solid rgba(226, 183, 74, 0.55)', borderRadius: '6px', padding: '7px 10px', color: '#f3ead8', font: '600 12.5px var(--yazi)', lineHeight: '1.38', pointerEvents: 'auto', textAlign: 'left' });
  document.body.appendChild(kart);
  let html = '';
  kart.addEventListener('click', (e) => { const b = e.target.closest('[data-is]'); if (b) tikla?.(b.dataset.is); });
  return {
    yaz(h) { if (h === html) return; html = h; kart.innerHTML = tussuz(h); kart.style.display = h ? 'block' : 'none'; },
    gizle() { this.yaz(''); },
  };
}
export const dugme = (eylem, yazi) => `<button type="button" data-is="${eylem}" style="margin:4px 4px 0 0;min-height:30px;padding:3px 10px;border-radius:5px;border:1px solid rgba(226,183,74,0.6);background:#2c2620;color:#ffe7a8;font:700 12px var(--yazi);cursor:pointer">${yazi}</button>`;

// yerde parlayan halka + ince ışık sütunu (hedef); renk ve boy ayarlanabilir
export function isaretKur(sahne, { renk = '#f2c14e', ic = 3.2, dis = 3.9, sutun = true, ad = 'meslek_isaret' } = {}) {
  const g = new THREE.Group(); g.name = ad;
  const hM = new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide });
  const halka = new THREE.Mesh(new THREE.RingGeometry(ic, dis, 36).rotateX(-Math.PI / 2), hM);
  g.add(halka);
  if (sutun) {
    const sM = new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 40, 12, 1, true).translate(0, 20, 0), sM));
  }
  g.visible = false; sahne.add(g);
  let t = 0;
  return {
    grup: g,
    goster(x, y, z) { g.visible = true; g.position.set(x, y + 0.12, z); },
    gizle() { g.visible = false; },
    nabiz(dt) { t += dt; const s = 1 + Math.sin(t * 3) * 0.06; halka.scale.set(s, 1, s); },
  };
}

// rota: ctx.yolAgi.rota (A*, kasaba + ilçe yolları); sapınca ya da hedef değişince yeniden; geçilen noktalar atılır.
// Hesaplanan çizgi sabit durur, sapma onun kesitlerine izdüşümle ölçülür (oyuncunun konumu çizgiye katılmaz: katılırsa sapma hiç büyümez).
export function rotaTakipKur(ctx, { mobil = false } = {}) {
  const SAPMA = 45, ARALIK = mobil ? 6 : 2.5, ILERI = 40; // m, sn, önde bakılan kesit sayısı
  let sabit = null, kum = null, sira = 0, gorunen = null, hedef = null, zaman = 0, yolsuz = false, surum = null, hesapYer = null, aralik = ARALIK;
  function izle(x, z) { // en yakın kesit (sira) ve ona uzaklık; geriye yalnız iki kesit bakılır
    let en = Infinity, k = sira;
    for (let i = Math.max(0, sira - 2), son = Math.min(sabit.length - 1, sira + ILERI); i < son; i++) {
      const [ax, az] = sabit[i], ex = sabit[i + 1][0] - ax, ez = sabit[i + 1][1] - az, L2 = ex * ex + ez * ez, t = L2 ? Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2)) : 0, m = Math.hypot(ax + ex * t - x, az + ez * t - z);
      if (m <= en) { en = m; k = i; }
    }
    if (k !== sira || !gorunen) { sira = k; gorunen = [[x, z], ...sabit.slice(k + 1)]; }
    gorunen[0][0] = x; gorunen[0][1] = z;
    return en;
  }
  function hesapla(x, z, hx, hz) {
    const r = ctx.yolAgi?.rota?.(x, z, hx, hz); yolsuz = !(r?.noktalar?.length >= 2);
    sabit = yolsuz ? [[x, z], [hx, hz]] : r.noktalar.map((p) => [p[0], p[1]]);
    kum = [0]; for (let i = 1; i < sabit.length; i++) kum.push(kum[i - 1] + Math.hypot(sabit[i][0] - sabit[i - 1][0], sabit[i][1] - sabit[i - 1][1]));
    sira = 0; gorunen = null; hedef = [hx, hz]; hesapYer = [x, z]; zaman = aralik; surum = ctx.yolAgi?.surum;
    izle(x, z);
  }
  return {
    get noktalar() { return gorunen; },
    temizle() { sabit = null; gorunen = null; hedef = null; },
    guncelle(dt, x, z, hx, hz) {
      zaman -= dt;
      if (!sabit || !hedef || hedef[0] !== hx || hedef[1] !== hz) { aralik = ARALIK; hesapla(x, z, hx, hz); return; }
      const sapma = izle(x, z);
      // dururken ya da olduğu yerde dönerken yinelenmez; yol ağı sonradan büyüdüyse yolsuz (düz) çizgi yenilenir
      if (zaman <= 0 && ((sapma > SAPMA && Math.hypot(x - hesapYer[0], z - hesapYer[1]) > 25) || (yolsuz && surum !== ctx.yolAgi?.surum))) {
        aralik = aralik - zaman < 14 ? Math.min(12, aralik * 2) : ARALIK; hesapla(x, z, hx, hz); // arka arkaya saparsa (tarlada dolaşırken) aralık açılır
      }
    },
    kalan() { return sabit ? Math.hypot(sabit[sira + 1][0] - gorunen[0][0], sabit[sira + 1][1] - gorunen[0][1]) + kum[kum.length - 1] - kum[sira + 1] : 0; },
  };
}

// sürüş memnuniyeti (0..100): darbe, sert viraj ve fren, kasabada ve köyde hız; ceza → uyarı metni (ya da null)
export function memnuniyetKur() {
  let uyariBekle = 0, oncekiHiz = 0;
  return {
    guncelle(dt, s, m, { kasabada = false, koyde = false } = {}) {
      const v = Math.abs(s.hiz ?? 0), yanal = Math.abs((s.hiz ?? 0) * (s.yawHiz ?? 0)), fren = (oncekiHiz - v) / Math.max(dt, 1e-3);
      oncekiHiz = v;
      let ceza = 0, neden = null;
      if ((s.sonDarbe ?? 0) > 0.3) { ceza += s.sonDarbe * 9; neden = 'Yolcu: "Dikkat et!"'; }
      if (yanal > 6.2) { ceza += (yanal - 6.2) * dt * 6; neden ??= 'Yolcu: "Yavaş dön!"'; }
      if (fren > 9) { ceza += (fren - 9) * dt * 1.5; neden ??= 'Yolcu: "Sert frene bastın"'; }
      const sinir = koyde ? 50 / 3.6 : kasabada ? 65 / 3.6 : 100 / 3.6;
      if (v > sinir) { ceza += (v - sinir) * dt * 0.8; neden ??= koyde ? 'Yolcu: "Köyde yavaş git!"' : 'Yolcu: "Çok hızlı gidiyoruz"'; }
      uyariBekle -= dt;
      let uyari = null;
      if (ceza > 0 && neden && uyariBekle <= 0 && ceza > dt * 3) { uyari = neden; uyariBekle = 7; }
      return { m: Math.max(0, m - ceza), uyari };
    },
  };
}
// ödeme: memnuniyet düşükse kesinti, yüksekse bahşiş
export function odeme(ucret, m) {
  const carpan = m < 50 ? 0.5 + m / 100 : 1;
  const bahsis = m > 75 ? Math.round((ucret * 0.2 * (m - 75)) / 25 / 5) * 5 : 0;
  return { toplam: Math.round(ucret * carpan) + bahsis, bahsis, kesinti: Math.round(ucret * (1 - carpan)) };
}
