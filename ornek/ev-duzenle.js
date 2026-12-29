// "Evini düzenle": köyde yürürken bir evin yanında G (telefonda düğme) → duvar, çatı, kat, anten, avlu seçimi.
// Amaç: oradaki biri kendi evini tanıyabilsin. Bina yeri ve biçimi gerçek veriden (OSM / Microsoft tabanları); görünüşü
// açık veride yok, burada kişi kendisi seçer. Kayıt: bu cihaz (localStorage); bu bilgisayarda isteğe bağlı oyun dosyasına
// (veri/duzen/koyler.json, herkes görür). Seçili ev sarı çerçeveyle gösterilir; her değişiklikte köy yeniden kurulur.

const DUVARLAR = [['tas', 'Kaba taş'], ['badana', 'Beyaz badana'], ['siva', 'Sıva'], ['briket', 'Gri briket'], ['kerpic', 'Kerpiç'], ['tugla', 'Tuğla']];
const DUVAR_RENK = ['#ece8de', '#e3d6b8', '#cfcbc2', '#e6c9b8', '#e8dc9c', '#c9d6dc', '#cfdcc0'];
const CATILAR = [['flat', 'Toprak dam'], ['gabled', 'Beşik saç'], ['hipped', 'Kırma saç'], ['shed', 'Tek eğim']];
const CATI_RENK = ['#a9adb0', '#3f6f8f', '#9a3b2f', '#4e7a4b', '#7a5a3c', '#b4553a'];

export function evDuzenleKur(ctx, { bildir = () => {} } = {}) {
  const { THREE, girdi, sahne } = ctx;
  const yerel = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  // ipucu
  const ipucu = document.createElement('button');
  ipucu.type = 'button'; ipucu.id = 'evDuzenIpucu';
  Object.assign(ipucu.style, { position: 'fixed', left: '50%', bottom: '86px', transform: 'translateX(-50%)', display: 'none', zIndex: 9, background: 'rgba(28,23,19,0.86)', color: '#ffe7a8', border: '1px solid rgba(226,183,74,0.6)', borderRadius: '6px', padding: '6px 12px', font: '600 13px system-ui, sans-serif', cursor: 'pointer' });
  document.body.appendChild(ipucu);
  // panel
  const panel = document.createElement('div');
  panel.id = 'evDuzenPanel';
  Object.assign(panel.style, { position: 'fixed', right: '12px', top: '64px', width: 'min(330px, calc(100vw - 24px))', maxHeight: 'calc(100vh - 90px)', overflowY: 'auto', display: 'none', zIndex: 12, background: 'rgba(24,20,17,0.94)', color: '#f3ead8', border: '1px solid rgba(226,183,74,0.45)', borderRadius: '8px', padding: '10px 12px', font: '13px system-ui, sans-serif', boxShadow: '0 6px 24px rgba(0,0,0,0.45)' });
  document.body.appendChild(panel);
  const stil = document.createElement('style');
  stil.textContent = `#evDuzenPanel h3{margin:0 0 2px;font:700 15px system-ui;color:#ffe7a8}#evDuzenPanel .alt{color:#b9ad97;font-size:11.5px;margin-bottom:8px}
#evDuzenPanel .bas{margin:9px 0 4px;font-weight:700;color:#e2c58a;font-size:12px}#evDuzenPanel .sec{display:flex;flex-wrap:wrap;gap:5px}
#evDuzenPanel .sec button{background:rgba(255,255,255,0.06);color:#f3ead8;border:1px solid rgba(255,255,255,0.16);border-radius:5px;padding:6px 9px;font:600 12px system-ui;cursor:pointer;min-height:32px}
#evDuzenPanel .sec button.on{background:rgba(226,183,74,0.28);border-color:#e2b74a;color:#fff}
#evDuzenPanel .renk{width:30px;height:30px;padding:0!important;border-radius:50%!important}#evDuzenPanel .renk.on{outline:3px solid #e2b74a;outline-offset:1px}
#evDuzenPanel .alt-dugmeler{display:flex;gap:6px;margin-top:12px;flex-wrap:wrap}#evDuzenPanel .alt-dugmeler button{flex:1;min-height:36px;border-radius:5px;border:1px solid rgba(226,183,74,0.55);background:#2c2620;color:#ffe7a8;font:700 12.5px system-ui;cursor:pointer}
html.foto-mod #evDuzenIpucu,html.foto-mod #evDuzenPanel{display:none!important}
#evDuzenPanel label{display:flex;gap:6px;align-items:center;margin-top:8px;font-size:12px;color:#d8ccb4}`;
  document.head.appendChild(stil);

  let hedef = null, acik = false, ayar = null, cerceve = null, sure = 0, ortakKaydet = false;
  const cerceveGoster = (b) => {
    if (cerceve) { sahne.remove(cerceve); cerceve.geometry.dispose(); cerceve = null; }
    if (!b) return;
    const pts = b.taban.map(([x, z]) => new THREE.Vector3(x, ctx.zemin.y(x, z) + 0.4, z));
    cerceve = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#ffd34d', depthTest: false, transparent: true }));
    cerceve.renderOrder = 999; cerceve.frustumCulled = false;
    sahne.add(cerceve);
  };
  const secimler = (baslik, liste, deger, yaz, renkMi = false) => {
    const kutu = document.createElement('div');
    kutu.innerHTML = `<div class="bas">${baslik}</div>`;
    const sec = document.createElement('div'); sec.className = 'sec';
    for (const [v, ad] of liste) {
      const b = document.createElement('button'); b.type = 'button';
      if (renkMi) { b.className = 'renk' + (deger === v ? ' on' : ''); b.style.background = v; b.title = v; }
      else { b.textContent = ad; if (deger === v) b.className = 'on'; }
      b.addEventListener('click', () => { yaz(v); uygula(); });
      sec.appendChild(b);
    }
    kutu.appendChild(sec);
    return kutu;
  };
  let uygulaZaman = null;
  const temiz = () => { const t = Object.fromEntries(Object.entries(ayar ?? {}).filter(([, v]) => v !== null)); return Object.keys(t).length ? t : null; }; // seçilmemiş alan kaydedilmez
  function uygula() { // değişiklik: köy hemen yeniden kurulur (kısa aralıkla birleştirilir), panel yeniden çizilir
    ciz();
    clearTimeout(uygulaZaman);
    uygulaZaman = setTimeout(() => { if (hedef) ctx.koyler.duzenYaz(hedef.id, temiz()); }, 60);
  }
  function ciz() {
    const b = hedef; if (!b) return;
    panel.innerHTML = `<h3>${b.ad} · ev ${b.sira}</h3><div class="alt">Bu evi kendi evine benzet. Yeri ve biçimi uydu verisinden; duvar, çatı ve katı sen seçersin. ${yerel ? '' : 'Seçimin bu cihazda saklanır.'}</div>`;
    panel.appendChild(secimler('Duvar', DUVARLAR, ayar.duvar, (v) => { ayar.duvar = v; }));
    if (ayar.duvar === 'badana' || ayar.duvar === 'siva') panel.appendChild(secimler('Duvar rengi', DUVAR_RENK.map((r) => [r, r]), ayar.duvarRenk, (v) => { ayar.duvarRenk = v; }, true));
    panel.appendChild(secimler('Çatı', CATILAR, ayar.cati, (v) => { ayar.cati = v; }));
    if (ayar.cati && ayar.cati !== 'flat') panel.appendChild(secimler('Çatı rengi', CATI_RENK.map((r) => [r, r]), ayar.catiRenk, (v) => { ayar.catiRenk = v; }, true));
    panel.appendChild(secimler('Kat', [[1, '1 kat'], [2, '2 kat'], [3, '3 kat']], ayar.kat, (v) => { ayar.kat = v; }));
    panel.appendChild(secimler('Damda çanak anten', [[true, 'Var'], [false, 'Yok']], ayar.anten, (v) => { ayar.anten = v; }));
    panel.appendChild(secimler('Avlu duvarı', [[true, 'Var'], [false, 'Yok']], ayar.avlu, (v) => { ayar.avlu = v; }));
    if (yerel) {
      const l = document.createElement('label');
      l.innerHTML = `<input type="checkbox" ${ortakKaydet ? 'checked' : ''}> Oyun dosyasına da kaydet (herkes görür)`;
      l.querySelector('input').addEventListener('change', (e) => { ortakKaydet = e.target.checked; });
      panel.appendChild(l);
    }
    const alt = document.createElement('div'); alt.className = 'alt-dugmeler';
    const dugme = (yazi, f) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = yazi; x.addEventListener('click', f); alt.appendChild(x); };
    dugme('Kaydet', async () => {
      const r = await ctx.koyler.duzenYaz(hedef.id, temiz(), { ortak: ortakKaydet });
      bildir(ortakKaydet ? (r?.ok ? `${hedef.ad} · ev ${hedef.sira}: oyun dosyasına kaydedildi` : 'Oyun dosyasına yazılamadı (yalnız bu cihaza kaydedildi)') : `${hedef.ad} · ev ${hedef.sira} kaydedildi`);
      kapat();
    });
    dugme('Varsayılana dön', async () => { await ctx.koyler.duzenYaz(hedef.id, null, { ortak: ortakKaydet }); bildir('Ev varsayılan görünüşüne döndü'); kapat(); });
    dugme('Kapat', kapat);
    panel.appendChild(alt);
  }
  function ac(b) {
    if (!(yerel && !new URLSearchParams(location.search).has('evucretli')) && ctx.ekonomi && !ctx.ekonomi.kilitBildir('ev')) return; // ev düzenleme izni satın alınmadan açılmaz (localhost serbest; ?evucretli ile ücretli denenir)
    hedef = b; acik = true;
    const eski = ctx.koyler.duzenAl(b.id) ?? {};
    ayar = { duvar: eski.duvar ?? null, duvarRenk: eski.duvarRenk ?? null, cati: eski.cati ?? null, catiRenk: eski.catiRenk ?? null, kat: eski.kat ?? null, anten: eski.anten ?? null, avlu: eski.avlu ?? null };
    panel.style.display = 'block'; ipucu.style.display = 'none';
    cerceveGoster(b); ciz();
  }
  function kapat() { acik = false; panel.style.display = 'none'; cerceveGoster(null); hedef = null; }
  ipucu.addEventListener('click', () => { if (hedef) ac(hedef); });
  window.__evBul = (x, z) => { // deneme: (x,z)'ye en yakın evin kapısı önü sayılabilecek bir nokta (tabanın ilk kenarının ortasından 2 m dışarı)
    const b = ctx.koyler?.binaBul(x, z, 200); if (!b) return null;
    const [a1, a2] = [b.taban[0], b.taban[1]], mx = (a1[0] + a2[0]) / 2, mz = (a1[1] + a2[1]) / 2, cx = b.taban.reduce((s2, q) => s2 + q[0], 0) / b.taban.length, cz = b.taban.reduce((s2, q) => s2 + q[1], 0) / b.taban.length, L = Math.hypot(mx - cx, mz - cz) || 1;
    return { x: mx + ((mx - cx) / L) * 2.5, z: mz + ((mz - cz) / L) * 2.5, yon: Math.atan2(cx - mx, cz - mz), id: b.id };
  };

  return {
    acikMi: () => acik,
    kapat,
    guncelle(dt) {
      if (!ctx.koyler) return;
      if (acik) { if (girdi.tusuAldi?.('Escape')) kapat(); return; }
      sure -= dt;
      if (sure <= 0) {
        sure = 0.25;
        const yaya = ctx.kip.aktifAd === 'yaya', k = ctx.kip.konum();
        hedef = yaya ? ctx.koyler.binaBul(k.x, k.z, 5) : null;
        if (hedef) { ipucu.innerHTML = `${document.documentElement.classList.contains('dok-acik') ? '' : '<kbd>G</kbd> · '}${hedef.ad} · ev ${hedef.sira}: evini düzenle`; ipucu.style.display = 'block'; }
        else ipucu.style.display = 'none';
      }
      if (hedef && girdi.tusuAldi?.('KeyG')) ac(hedef);
    },
  };
}
