// Oturan GLB karakteri canlandırır (Apo; oturan-oyuncu.js canli: true). Kayıtlar Microsoft Rocketbox'tan (MIT):
// modeller/karakter/hareket-otur.json + .bin (araclar/hareket-donustur.mjs otur). Oturuş duruşu (temel) ve bacaklar değişmez:
//   omurga, boyun, baş: temel · kaydın kendi ortalamasından farkı
//   kollar: temel (eller dizde) ile kaydın dönüşü arasında, kaydın ağırlığı kadar; el havaya kalkınca dizden ayrılır, inince döner
//   parmaklar: el dizden kalktıkça düz hâlden kaydın el duruşuna
//   çene ('cene' kemiği, araclar/agiz-ekle.mjs): sesin şiddetiyle açılır
// Kayıt değişirken eski duruşla yenisinin farkı saklanıp söndürülür: geçiş ortasında yeniden geçilse de sıçrama olmaz.
// Dizdeki el gövde kıpırdayınca kaymaz (bilek yerinde tutulur, kol IK ile uyar). Eller bacağa ve göbeğe girmez: oturmuş gövdenin yüzeyi bir kez ölçülür (yuzeyKur), içeri giren el kolla birlikte dışarı itilir.
//   const c = await canliKur({ model, grup, kemik, temel });   // model temel duruşta, grup: oturan yereli (+z ön, +y yukarı)
//   c.guncelle(dt, { seviye, konusuyor, kalan, dinliyor, sohbet });   // kemiklerin yerel dönüşünü yazar
import * as THREE from './lib/three.module.js';
import { dunyaKonum, ikiKemikIK } from './iskelet-ik.js';

const CENE_ACI = 7.5 * Math.PI / 180; // en açık hâl
// Yüz şekilleri gövdede ve ağız içinde birlikte sürülür. Ses şiddetinden
// hece vurgusu alınır; sesbirim bilgisi olmadığından dudak biçimi yaklaşık.
function yuzKur(model) {
  const yuzler = [];
  model.traverse(o => {
    const d = o.morphTargetDictionary;
    if (d?.Kirp != null && d.Yuvarla != null) yuzler.push({ d, w: o.morphTargetInfluences });
  });
  if (!yuzler.length) return null;
  let kirp = 1.4, bak = 1.8, yon = 0, once = 0, hece = 0, yuvarla = 0, vurgu = 0;
  const { smoothstep, damp } = THREE.MathUtils;
  return (dt, acik, dinliyor, sohbet, dudak) => {
    kirp -= dt;
    if (kirp < -0.27) kirp = 2.1 + Math.random() * 3.3;
    const kapak = smoothstep(-kirp, 0, 0.085) * (1 - smoothstep(-kirp, 0.12, 0.26));
    if ((bak -= dt) <= 0) {
      yon = yon ? 0 : (Math.random() - 0.5) * (sohbet ? 0.85 : 1.7);
      bak = yon ? 0.35 + Math.random() * 0.5 : 1.5 + Math.random() * 2;
    }
    hece -= dt;
    if (!dudak && acik > 0.15 && hece <= 0 && acik > once) {
      hece = 0.14 + Math.random() * 0.1;
      yuvarla = Math.random();
    }
    vurgu = damp(vurgu, acik, 6, dt);
    once = acik;
    for (const { d, w } of yuzler) {
      w[d.Kirp] = kapak;
      w[d.Bakis] = damp(w[d.Bakis], yon * (1 - kapak), 24, dt);
      w[d.Mutlu] = damp(w[d.Mutlu], dinliyor ? 0.4 : sohbet ? 0.15 : 0, 4, dt);
      w[d.Saskin] = vurgu * 0.36 * (1 - kapak);
      w[d.Yuvarla] = damp(w[d.Yuvarla], dudak?.yuvarla ?? yuvarla * acik, 17, dt);
      w[d.Yay] = damp(w[d.Yay], dudak?.yay ?? (1 - yuvarla) * acik, 17, dt);
    }
  };
}
// Oyuncu ve Apo aynı çene denetimini kullanır. Oturuş hareketi bundan bağımsızdır.
export function konusanYuzKur(model, kemik, temel) {
  if (!kemik.cene) return null;
  const cene = { b: kemik.cene, temel: temel.get(kemik.cene) };
  const yuz = yuzKur(model), X = new THREE.Vector3(1, 0, 0), _q = new THREE.Quaternion();
  let acik = 0, tepe = 0, dip = 0;
  return (dt, seviye, dinliyor, sohbet, dudak) => {
    // ses cümle boyunca yüksek kalır; heceler görünsün diye şiddet yakın geçmişin en yükseği ile en alçağı arasına yayılır
    tepe = Math.max(seviye, tepe - tepe * dt * 1.5); dip = Math.min(seviye, dip + (tepe - dip) * dt * 2);
    const hedef = tepe > 0.04 ? Math.max(0, (seviye - dip * 0.8) / (tepe - dip * 0.8 + 0.05)) * Math.min(1, 0.35 + tepe) : 0;
    if (dudak) acik = THREE.MathUtils.damp(acik, dudak.acik, 32, dt);
    else acik += (hedef - acik) * Math.min(1, dt * (hedef > acik ? 32 : 24));
    cene.b.quaternion.copy(cene.temel).multiply(_q.setFromAxisAngle(X, CENE_ACI * acik));
    yuz?.(dt, acik, dinliyor, sohbet, dudak);
    return acik;
  };
}

let veriP = null;
function otururVeri() {
  veriP ??= (async () => {
    const taban = new URL('./modeller/karakter/hareket-otur', import.meta.url).href;
    const [j, b] = await Promise.all([fetch(`${taban}.json`), fetch(`${taban}.bin`)]);
    if (!j.ok || !b.ok) throw new Error(`oturma hareketi yok (${j.status}/${b.status})`);
    const bilgi = await j.json(), tampon = await b.arrayBuffer(), n = bilgi.govde.length + bilgi.kollar.length;
    return { ...bilgi, klipler: bilgi.klipler.map((k) => ({ ...k, don: new Int16Array(tampon, k.don, n * k.kare * 4), agir: new Uint8Array(tampon, k.agir, k.kare * 2), el: new Int16Array(tampon, k.el, bilgi.parmaklar.length * 4) })) };
  })();
  veriP.catch(() => { veriP = null; });
  return veriP;
}

// Izgara: her (a, b) hücresinde yüzeyin en uzak noktası (uyluk: yükseklik y, gövde: ön z). Kenarlardan eğimle iner ki el yandan
// yaklaşırken bir anda itilmesin.
const HUCRE = 0.02, EGIM = 1.6;
function izgara(a0, a1, b0, b1) {
  const nA = Math.ceil((a1 - a0) / HUCRE), nB = Math.ceil((b1 - b0) / HUCRE), h = new Float32Array(nA * nB).fill(-9);
  return {
    koy(a, b, d) { const i = Math.floor((a - a0) / HUCRE), j = Math.floor((b - b0) / HUCRE); if (i >= 0 && j >= 0 && i < nA && j < nB && d > h[i * nB + j]) h[i * nB + j] = d; },
    yay() {
      const o = h.slice(), R = 6;
      for (let i = 0; i < nA; i++) for (let j = 0; j < nB; j++) {
        const d = o[i * nB + j]; if (d < -8) continue;
        for (let k = Math.max(0, i - R); k <= Math.min(nA - 1, i + R); k++) for (let l = Math.max(0, j - R); l <= Math.min(nB - 1, j + R); l++) {
          const e = d - Math.max(0, Math.hypot(k - i, l - j) - 0.8) * HUCRE * EGIM; if (e > h[k * nB + l]) h[k * nB + l] = e;
        }
      }
    },
    oku(a, b) { // iki yönde doğrusal
      const u = Math.min(nA - 1.001, Math.max(0, (a - a0) / HUCRE - 0.5)), v = Math.min(nB - 1.001, Math.max(0, (b - b0) / HUCRE - 0.5)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
      return (h[i * nB + j] * (1 - g) + h[i * nB + j + 1] * g) * (1 - f) + (h[(i + 1) * nB + j] * (1 - g) + h[(i + 1) * nB + j + 1] * g) * f;
    },
  };
}
function yuzeyKur(model, grup, kalcaY) {
  grup.updateWorldMatrix(true, true);
  const ters = new THREE.Matrix4().copy(grup.matrixWorld).invert(), v = new THREE.Vector3(), bacak = izgara(-0.4, 0.4, -0.2, 0.7), govde = izgara(-0.35, 0.35, kalcaY - 0.05, kalcaY + 0.65);
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const { position, skinIndex, skinWeight } = o.geometry.attributes, tur = o.skeleton.bones.map((b) => (/^(thigh|calf)_/.test(b.name) ? 1 : /^(pelvis|spine_)/.test(b.name) ? 2 : 0));
    const adim = position.count > 16000 ? 2 : 1;
    for (let i = 0; i < position.count; i += adim) {
      let en = 0, t = 0; for (let k = 0; k < 4; k++) { const w = skinWeight.getComponent(i, k); if (w > en) { en = w; t = tur[skinIndex.getComponent(i, k)]; } }
      if (!t) continue;
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).applyMatrix4(ters);
      if (t === 1) bacak.koy(v.x, v.z, v.y); else govde.koy(v.x, v.y, v.z);
    }
  });
  bacak.yay(); govde.yay();
  return { bacak, govde };
}

export async function canliKur({ model, grup, kemik, temel }) {
  const veri = await otururVeri(), nG = veri.govde.length;
  const adlar = [...veri.govde, ...veri.kollar];
  const kemikler = adlar.map((ad, i) => ({ b: kemik[ad], temel: temel.get(kemik[ad]), govde: i < nG, kol: /_l$/.test(ad) ? 0 : 1, poz: new THREE.Quaternion(), fark: new THREE.Quaternion() }));
  if (kemikler.some((k) => !k.b || !k.temel)) throw new Error('oturan karakterde kemik eksik');
  const parmak = veri.parmaklar.map((ad, i) => ({ b: kemik[ad], temel: temel.get(kemik[ad]), poz: new THREE.Quaternion().copy(temel.get(kemik[ad]) ?? { x: 0, y: 0, z: 0, w: 1 }), kol: /_l$/.test(ad) ? 0 : 1, i })).filter((p) => p.b);
  const konusanYuz = konusanYuzKur(model, kemik, temel);
  const tur = (t) => veri.klipler.filter((k) => k.tur === t);
  const KONUS = tur('konus'), DINLE = tur('dinle'), BEKLE = tur('bekle'), OLAY = tur('olay');
  const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), BIR = new THREE.Quaternion();

  const _p = new THREE.Vector3(), _w = new THREE.Vector3(), _qe = new THREE.Quaternion(), _qu = new THREE.Quaternion(), _s = new THREE.Vector3();
  const yuzey = yuzeyKur(model, grup, grup.worldToLocal(dunyaKonum(kemik.pelvis, _p)).y);
  const eller = ['l', 'r'].map((y) => ({ ust: kemik[`upperarm_${y}`], alt: kemik[`lowerarm_${y}`], el: kemik[`hand_${y}`],
    nokta: [['hand', 0.036], ['index_01', 0.027], ['pinky_01', 0.024], ['middle_02', 0.019], ['index_03', 0.015], ['pinky_03', 0.014]].map(([a, r]) => [kemik[`${a}_${y}`], r]).filter(([b]) => b), dur: new THREE.Vector3(), durQ: new THREE.Quaternion(), tut: 1 }));
  const _qg = new THREE.Quaternion(), _qh = new THREE.Quaternion();
  for (const e of eller) { // dizdeki yer ve yön, oturan yerelinde
    grup.worldToLocal(dunyaKonum(e.el, e.dur));
    grup.matrixWorld.decompose(_s, _qg, _w); e.el.matrixWorld.decompose(_s, e.durQ, _w); e.durQ.premultiply(_qg.invert());
  }
  const bilegeGotur = (e, x, y, z, q) => { // bilek (oturan yereli) ve elin dünya dönüşü
    ikiKemikIK(e.ust, e.alt, e.el, grup.localToWorld(_p.set(x, y, z)));
    e.alt.matrixWorld.decompose(_s, _qu, _w);
    e.el.quaternion.copy(_qu.invert().multiply(q)).normalize(); e.el.updateMatrixWorld(true);
  };
  // 1. el dizdeyken (kayıt ağırlığı 0) bilek yerinde kalır; 2. el (kalınlığıyla birlikte) bacak ya da göbek yüzeyinin içindeyse
  // bilek dışarı taşınır, elin yönü korunur
  function elleriYerlestir(dt) {
    kemik.spine_01.updateWorldMatrix(true, true);
    grup.matrixWorld.decompose(_s, _qg, _w);
    for (const [y, e] of eller.entries()) {
      e.tut += (1 - agir[y] - e.tut) * Math.min(1, dt * 9);
      if (e.tut > 0.002) {
        const t = e.tut * e.tut * (3 - 2 * e.tut); // ortası hızlı: kalkan el dizde oyalanmaz
        e.el.matrixWorld.decompose(_s, _qe, _w); _qe.slerp(_qh.copy(_qg).multiply(e.durQ), t);
        grup.worldToLocal(dunyaKonum(e.el, _p)).lerp(e.dur, t); bilegeGotur(e, _p.x, _p.y, _p.z, _qe);
      }
      let dy = 0, dz = k.ad === 'yuz' ? 0.03 * agir[y] * Math.min(1, gecT / gecS) : 0; // çenesini sıvazlarken parmaklar boyna girmesin
      for (const [b, r] of e.nokta) { grup.worldToLocal(dunyaKonum(b, _p)); const d = yuzey.govde.oku(_p.x, _p.y) + r - _p.z; if (d > dz && d < 0.3) dz = d; }
      for (const [b, r] of e.nokta) { grup.worldToLocal(dunyaKonum(b, _p)); const d = yuzey.bacak.oku(_p.x, _p.z + dz) + r - _p.y; if (d > dy && d < 0.25) dy = d; }
      if (dy < 0.001 && dz < 0.001) continue;
      e.el.matrixWorld.decompose(_s, _qe, _w);
      grup.worldToLocal(dunyaKonum(e.el, _p)); bilegeGotur(e, _p.x, _p.y + dy, _p.z + dz, _qe);
    }
  }

  let k = BEKLE[0], kt = 0, gecT = 0, gecS = 0.8, ilk = true, basOlcek = 1, sus = 9, ara = 0, olayS = 6, dinleS = -1, dinledi = false, acik = 0;
  const agir = [0, 0], son = new Map(), bekleT = new Map(BEKLE.map((b) => [b, 0]));
  for (const x of kemikler) x.poz.copy(x.temel);

  // kaydın t anındaki duruşu (geçiş farkı eklenmeden)
  function ornekle(klip, t) {
    const u = Math.min(klip.kare - 1.001, Math.max(0, (t / klip.sure_s) * (klip.kare - 1))), i = Math.floor(u), f = u - i;
    for (const y of [0, 1]) agir[y] = (klip.agir[i * 2 + y] * (1 - f) + klip.agir[i * 2 + 2 + y] * f) / 255;
    return (no, hedef) => {
      const x = kemikler[no], a = (no * klip.kare + i) * 4, d = klip.don;
      _r.set(d[a] * (1 - f) + d[a + 4] * f, d[a + 1] * (1 - f) + d[a + 5] * f, d[a + 2] * (1 - f) + d[a + 6] * f, d[a + 3] * (1 - f) + d[a + 7] * f).normalize();
      if (x.govde) return hedef.copy(x.temel).multiply(basOlcek < 1 && no >= nG - 2 ? _r.slerp(BIR, 1 - basOlcek) : _r);
      return hedef.copy(x.temel).slerp(_r, agir[x.kol]);
    };
  }
  function gec(klip, sure, t0 = 0) {
    if (k.tur === 'bekle') bekleT.set(k, kt);
    const al = ornekle(klip, t0);
    kemikler.forEach((x, no) => { al(no, _q); x.fark.copy(_q).invert().multiply(x.poz); if (x.fark.w < 0) x.fark.set(-x.fark.x, -x.fark.y, -x.fark.z, -x.fark.w); });
    k = klip; kt = t0; gecT = 0; gecS = sure;
  }
  // aynı kayıt üst üste gelmez; jestte cümlenin kalanına sığan seçilir (hiçbiri sığmıyorsa en kısalar)
  function sec(liste, kalan = Infinity) {
    let a = liste.filter((x) => x.sure_s <= kalan + 1.2);
    if (a.length < 3) a = [...liste].sort((p, q) => p.sure_s - q.sure_s).slice(0, Math.min(5, liste.length));
    const onceki = son.get(liste) ?? [], b = a.filter((x) => !onceki.includes(x)), s = (b.length ? b : a)[Math.floor(Math.random() * (b.length || a.length))];
    son.set(liste, [s, ...onceki].slice(0, liste.length > 5 ? 3 : 1));
    return s;
  }
  function bekle(sure) { const b = k.tur === 'bekle' ? BEKLE[(BEKLE.indexOf(k) + 1) % BEKLE.length] : BEKLE.reduce((a, x) => (bekleT.get(x) > 0 ? x : a), BEKLE[0]); gec(b, sure, bekleT.get(b) % (b.sure_s - 0.1)); }

  function guncelle(dt, { seviye = 0, konusuyor = false, kalan = Infinity, dinliyor = false, sohbet = false, dudak = null } = {}) {
    if (ilk) { ilk = false; gec(BEKLE[Math.floor(Math.random() * BEKLE.length)], 0.8, Math.random() * 20); }
    kt += dt; gecT += dt;
    basOlcek += ((sohbet ? 0.5 : 1) - basOlcek) * Math.min(1, dt * 2); // sohbette gözü başka yere kaymaz
    sus = konusuyor ? 0 : sus + dt;
    if (konusuyor) {
      if (k.tur !== 'konus') { ara -= dt; if (ara <= 0) gec(sec(KONUS, kalan), 0.45); }
      else if (kt >= k.sure_s) { // arada kısa soluk: eller dizde, sonra yeni jest
        if (Math.random() < 0.4) { ara = 0.4 + Math.random() * 0.9; bekle(0.6); } else gec(sec(KONUS, kalan), 0.5);
      }
    } else {
      ara = 0;
      if (k.tur === 'konus' && sus > 0.3 && (kt >= k.sure_s || k.sure_s - kt > 1.5)) bekle(kt >= k.sure_s ? 0.6 : 0.95); // sonu yakınsa jestini bitirir
      else if ((k.tur === 'dinle' || k.tur === 'olay') && (kt >= k.sure_s || (k.tur === 'olay' && sohbet))) bekle(0.7);
    }
    if (k.tur === 'bekle' && kt >= k.sure_s) { bekleT.set(k, 0); bekle(1); bekleT.forEach((_, x) => { if (x !== k) bekleT.set(x, 0); }); }
    // dinlerken arada başıyla onaylar
    if (!dinliyor) { dinledi = false; dinleS = -1; } else if (!dinledi) {
      if (dinleS < 0) dinleS = 0.4 + Math.random() * 0.8;
      else if ((dinleS -= dt) <= 0) { dinledi = true; if (k.tur === 'bekle' && Math.random() < 0.8) gec(sec(DINLE), 0.5); }
    }
    // kimse konuşmuyorken küçük hareketler: çevreye bakma, yüzüne dokunma, düşünme, üstünü silkme
    if (!sohbet && !konusuyor && k.tur === 'bekle' && (olayS -= dt) <= 0) { olayS = 8 + Math.random() * 12; gec(sec(OLAY), 0.6); }

    const al = ornekle(k, kt), g = Math.min(1, gecT / gecS), sonum = 1 - g * g * (3 - 2 * g);
    kemikler.forEach((x, no) => {
      al(no, x.poz);
      if (sonum > 0) x.poz.multiply(_q.copy(BIR).slerp(x.fark, sonum));
      x.b.quaternion.copy(x.poz);
    });
    const h = Math.min(1, dt * 7);
    for (const p of parmak) p.b.quaternion.copy(p.poz.slerp(_q.copy(p.temel).slerp(_r.fromArray(k.el, p.i * 4).normalize(), agir[p.kol]), h));
    elleriYerlestir(dt);
    if (konusanYuz) acik = konusanYuz(dt, seviye, dinliyor, sohbet, dudak);
  }
  return {
    guncelle,
    get yuzeEl() { return k.ad === 'yuz' || k.ad === 'dusun'; }, // el yüzdeyken baş yana dönmez
    get durum() { return { klip: k.ad, tur: k.tur, t: kt, agir: [...agir], agiz: acik }; },
    klipler: veri.klipler.map((x) => x.ad),
    oyna(ad, sure = 0.5) { const x = veri.klipler.find((y) => y.ad === ad); if (x) { ilk = false; gec(x, sure); } return !!x; }, // deneme
  };
}
