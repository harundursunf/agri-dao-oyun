// Boks köşesinin ekranı (kendi kutusu, kendi stili): güç ve nefes çubukları, raunt saati, hakem yazıları, torba sayacı, sonuç kartı, geçiş perdesi.
//   boksEkranKur() → { mac(m), torba(a, dizi), gizle(), yazi(s, sn, buyuk), sonuc({ baslik, satirlar, alt }, devam), sonucKapat(), perde(ac), kare(dt), kaldir() }
const STIL = `
#boksHud{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:6;width:min(560px,58vw);display:none;pointer-events:none;color:#fff;font:700 13px/1.2 var(--yazi,Barlow,system-ui,sans-serif);text-shadow:0 1px 4px rgba(0,0,0,.6)}
#boksHud .sira{display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:center;background:var(--cam,rgba(14,16,20,.52));border-radius:10px;padding:8px 14px}
#boksHud .ad{letter-spacing:.08em;margin-bottom:4px;display:flex;justify-content:space-between}
#boksHud .sag .ad{flex-direction:row-reverse}
#boksHud .cubuk{height:9px;border-radius:5px;background:rgba(255,255,255,.16);overflow:hidden}
#boksHud .cubuk i{display:block;height:100%;width:100%;transform-origin:0 50%;background:var(--iyi,#3fd47f);border-radius:5px}
#boksHud .sag .cubuk i{transform-origin:100% 50%;background:var(--kotu,#e5484d)}
#boksHud .cubuk.nf{height:5px;margin-top:4px}#boksHud .cubuk.nf i{background:#6fc6ff}
#boksHud .orta{text-align:center;min-width:92px}
#boksHud .orta b{display:block;font:800 32px/1 var(--yaziDar,var(--yazi,system-ui));font-variant-numeric:tabular-nums}
#boksHud .orta small{font-size:11px;letter-spacing:.12em;opacity:.85}
#boksHud .istek{margin:8px auto 0;width:fit-content;background:var(--panel,rgba(8,9,12,.94));border-radius:8px;padding:6px 12px;font-size:16px;display:flex;gap:8px;align-items:center}
#boksHud .istek i{font-style:normal;padding:2px 9px;border-radius:6px;background:rgba(255,255,255,.12)}#boksHud .istek i.oldu{background:var(--iyi,#3fd47f);color:#08130c;text-shadow:none}
#boksYazi{position:fixed;left:50%;top:27%;transform:translate(-50%,-50%);z-index:6;pointer-events:none;color:#fff;font:800 34px/1.1 var(--yaziDar,var(--yazi,system-ui));text-align:center;text-shadow:0 2px 12px rgba(0,0,0,.75);opacity:0;transition:opacity .16s;max-width:80vw}
#boksYazi.buyuk{font-size:76px}
#boksSonuc{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:8;display:none;min-width:270px;max-width:88vw;background:var(--panel,rgba(8,9,12,.94));color:#fff;border-radius:12px;padding:18px 22px;font:600 15px/1.5 var(--yazi,system-ui);text-align:center;cursor:pointer}
#boksSonuc h3{margin:0 0 6px;font:800 26px/1.1 var(--yaziDar,var(--yazi,system-ui));color:var(--alt,#f5b041)}
#boksSonuc .sat{display:flex;justify-content:space-between;gap:26px;padding:2px 0}#boksSonuc .sat b{font-variant-numeric:tabular-nums}
#boksSonuc .alt{margin-top:10px;opacity:.75;font-size:13px}
#boksPerde{position:fixed;inset:0;z-index:7;background:#0b0908;opacity:0;pointer-events:none;transition:opacity .2s}
@media (max-height:480px){#boksHud .sira{padding:5px 10px;gap:10px}#boksHud .orta b{font-size:23px}#boksHud{font-size:11px;width:min(430px,50vw)}#boksHud .istek{font-size:13px;margin-top:5px;padding:4px 9px}#boksYazi{font-size:25px}#boksYazi.buyuk{font-size:52px}#boksSonuc{padding:11px 16px;font-size:13px}#boksSonuc h3{font-size:21px}}`;
const EL = { l: 'Sol', r: 'Sağ', t: 'Tekme' };

export function boksEkranKur() {
  const $ = (tur, id, ic) => { const e = document.createElement(tur); if (id) e.id = id; if (ic) e.innerHTML = ic; return e; };
  const stil = $('style'); stil.textContent = STIL; document.head.appendChild(stil);
  const yan = (s, ad) => `<div class="${s}"><div class="ad"><span class="isim">${ad}</span><span class="puan"></span></div><div class="cubuk"><i class="guc"></i></div><div class="cubuk nf"><i class="nefes"></i></div></div>`;
  const hud = $('div', 'boksHud', `<div class="sira">${yan('sol', 'Sen')}<div class="orta"><small></small><b></b></div>${yan('sag', '')}</div><div class="istek"></div>`);
  const yazi = $('div', 'boksYazi'), sonuc = $('div', 'boksSonuc'), perde = $('div', 'boksPerde'); for (const e of [hud, yazi, sonuc, perde]) document.body.appendChild(e);
  const q = (s) => hud.querySelector(s), H = { solP: q('.sol .puan'), sagP: q('.sag .puan'), sagAd: q('.sag .isim'), solAd: q('.sol .isim'), og: q('.sol .guc'), on: q('.sol .nefes'), rg: q('.sag .guc'), rn: q('.sag .nefes'), kucuk: q('.orta small'), saat: q('.orta b'), istek: q('.istek') };
  const son = {}; let yaziSn = 0, devamF = null;
  const met = (k, v) => { if (son[k] !== v) { son[k] = v; H[k].textContent = v; } }, bar = (k, v) => { const w = Math.round(v * 2) / 200; if (son[k] !== w) { son[k] = w; H[k].style.transform = `scaleX(${w})`; } };
  const goster = (e, d) => { if (e._d !== d) { e._d = d; e.style.display = d; } };
  sonuc.addEventListener('click', () => devamF?.());
  return {
    mac(m) { goster(hud, 'block'); goster(H.istek, 'none'); met('solAd', 'Sen'); met('sagAd', m.R.ad); met('solP', String(m.oyuncu.puan)); met('sagP', String(m.rakip.puan)); bar('og', m.oyuncu.guc); bar('on', m.oyuncu.nefes); bar('rg', m.rakip.guc); bar('rn', m.rakip.nefes);
      met('kucuk', m.durum === 'selam' ? 'Selam' : m.durum === 'ara' ? 'Mola' : `${m.raunt}. raunt`); met('saat', m.durum === 'ara' ? String(Math.max(0, Math.ceil(m.araKalan ?? 0))) : String(Math.ceil(m.kalan))); },
    torba(a) { goster(hud, 'block'); goster(H.istek, 'flex'); met('solAd', 'Vuruş'); met('sagAd', 'Puan'); met('solP', String(a.vurus)); met('sagP', String(a.puan)); bar('og', Math.min(100, a.vurus * 1.6)); bar('on', a.ritim * 100); bar('rg', a.rekor ? Math.min(100, (a.puan / a.rekor) * 100) : Math.min(100, a.puan)); bar('rn', a.kombo * 12 > 100 ? 100 : a.kombo * 12);
      met('kucuk', a.durum === 'hazir' ? 'Hazırlan' : 'Torba'); met('saat', String(a.kalanSn)); const k = a.istek.ad + a.adim; if (son.istek !== k) { son.istek = k; H.istek.innerHTML = a.istek.dizi.map((e, i) => `<i class="${i < a.adim ? 'oldu' : ''}">${EL[e]}</i>`).join(''); } },
    gizle() { goster(hud, 'none'); },
    yazi(s, sn = 1.5, buyuk = false) { yazi.textContent = s; yazi.className = buyuk ? 'buyuk' : ''; yazi.style.opacity = 1; yaziSn = sn; },
    sonuc({ baslik, satirlar = [], alt = '' }, devam) { devamF = devam; sonuc.innerHTML = `<h3>${baslik}</h3>${satirlar.map(([a, b]) => `<div class="sat"><span>${a}</span><b>${b}</b></div>`).join('')}<div class="alt">${alt}</div>`; goster(sonuc, 'block'); },
    sonucKapat() { devamF = null; goster(sonuc, 'none'); },
    perde(ac) { perde.style.opacity = ac ? 1 : 0; },
    kare(dt) { if (yaziSn > 0) { yaziSn -= dt; if (yaziSn <= 0) yazi.style.opacity = 0; } },
    temizle() { yaziSn = 0; yazi.style.opacity = 0; goster(hud, 'none'); goster(sonuc, 'none'); devamF = null; },
  };
}
