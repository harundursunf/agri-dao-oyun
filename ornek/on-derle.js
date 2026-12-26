// Telefon: gölgelendirici derlemesini parçalara böler. Android'de (Adreno 618 sürücüsü) KHR_parallel_shader_compile yok: three.js
// derlemenin bittiğini soramaz, compileAsync hemen "hazır" der ve bekleyen bütün derlemeler ilk çizimde birden beklenir (menüden
// önce ve sonra 9–11 sn donma). Burada her program ayrı gönderilir, bittiği fenceSync ile sorulur (ana iş parçacığı beklemez),
// ilk kullanım sorguları (link durumu, değişken listesi) o zaman yapılır. Sıra: 0 ilk karede görünenler, 1 istenenler (yeni araç,
// köy, karakter) ve sahnede görünür olanlar, 2 gizli nesneler, 3 far açık/kapalı öbür ışık durumu.
//   onDerleKur(renderer, { durum }) → { toplu, ilkKare, farIcin, bitir, olcum }      renderer.compileAsync bunun üstünden çalışır
//     durum(): 'yukleme' (ilk kareden önce) | 'menu' | 'bekle' (Başla geçişi) | 'oyun'
// ?parcali=0 kapatır (ornek.js).
import * as THREE from './lib/three.module.js';

const isikIster = (m) => m.isMeshLambertMaterial || m.isMeshToonMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial || m.isShadowMaterial || (m.isShaderMaterial && m.lights === true); // three: materialNeedsLights
const cizilir = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const kare = () => new Promise((r) => { let b = false; const f = () => { if (!b) { b = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 300); }); // arka plandaki sekmede rAF gelmez

export function onDerleKur(renderer, { durum = () => 'yukleme' } = {}) {
  const gl = renderer.getContext(), paralel = renderer.extensions.has('KHR_parallel_shader_compile'), programlar = renderer.info.programs;
  const derle = renderer.compile.bind(renderer), sira = [[], [], [], []], ucusta = [], yapilan = new WeakMap();
  const olcum = { program: 0, gonderMs: 0, ilkKullanMs: 0, enUzunMs: 0, ilkSay: 0, ilkMs: 0, dokuMs: 0 };
  let calisiyor = false, farlar = [], acele = false; // acele: bitir() sürüyor, sahne çizilmiyor; bütün sıralar tam hızla derlenir

  // Derleme kendi ışık kaydıyla yapılır (ayrı Scene): ana sahnenin ışık sürümü değişmez, bütün malzemeler yeniden yoklanmaz.
  // Işık nesneleri sahnenin kendisinindir; far türevleri için ışığın görünürlüğüne dokunulmaz, yalnız bu listeye eklenir/çıkarılır.
  const golge = new THREE.Scene(); let isiklar = [], isikIz = '';
  golge.traverseVisible = (f) => { for (const l of isiklar) f(l); };
  function isikTopla(q) {
    isiklar = [...q.ekIsik]; q.sahne.traverseVisible((o) => { if (o.isLight && o.layers.test(q.kamera.layers)) isiklar.push(o); });
    if (q.ters) { const acik = isiklar.some((l) => farlar.includes(l)); isiklar = isiklar.filter((l) => !farlar.includes(l)); if (!acik) isiklar.push(...farlar); }
    golge.environment = q.sahne.environment; golge.fog = q.sahne.fog;
    isikIz = isiklar.map((l) => l.type[0] + (l.castShadow ? 1 : 0)).sort().join('') + (golge.environment ? 'o' : '') + (golge.fog ? 's' : '');
  }
  // aynı malzemenin aynı türevi ikinci kez yoklanmasın (three'nin program anahtarına nesneden giren alanlar)
  const iz = (o, m) => { const g = o.geometry, a = g.attributes, b = g.morphAttributes; return [m.version, isikIster(m) ? isikIz : isikIz.slice(-2), o.type, +!!o.isInstancedMesh, +!!o.instanceColor, +!!o.isBatchedMesh, +!!o._colorsTexture, +!!o.isSkinnedMesh, +!!o.morphTexture, +!!a.normal, a.color?.itemSize ?? 0, +!!a.tangent, +!!a.uv, b.position?.length ?? 0, b.normal?.length ?? 0, b.color?.length ?? 0].join(); };

  // tek nesneyi derlemeye gönderir; yeni program doğduysa uçuştakilere eklenir
  function gonder(q) {
    const o = q.o, L = [].concat(o.material).filter(Boolean);
    if (!L.length || !o.geometry?.attributes?.position || (q.ters && !L.some(isikIster))) return 0; // geometrisi boş yer tutucu: yanlış türev derlenirdi
    let eksik = false;
    for (const m of L) { const s = yapilan.get(m) ?? new Set(), k = iz(o, m); if (!s.has(k)) { s.add(k); yapilan.set(m, s); eksik = true; } }
    if (!eksik) return 0;
    const n = programlar.length, t0 = performance.now();
    try { derle({ traverse: (f) => f(o), traverseVisible() {} }, q.kamera, golge); } catch (h) { console.warn('ön derleme atlandı', o.name, h); return 0; }
    olcum.gonderMs += performance.now() - t0;
    const yeni = programlar.slice(n); if (!yeni.length) return 0;
    const es = paralel ? null : gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    olcum.program += yeni.length; ucusta.push({ yeni, es, t: performance.now(), isler: [] }); return yeni.length;
  }
  function bitti(u) {
    if (paralel) return u.yeni.every((p) => !p.program || p.isReady());
    if (!u.es || performance.now() - u.t > 8000) return true;
    const d = gl.clientWaitSync(u.es, 0, 0); return d !== gl.TIMEOUT_EXPIRED;
  }
  // bitenlerin ilk kullanım sorguları burada yapılır; çizimde beklenmez
  function topla() {
    while (ucusta.length && bitti(ucusta[0])) {
      const u = ucusta.shift(), t0 = performance.now(); if (u.es) gl.deleteSync(u.es);
      for (const p of u.yeni) if (p.program) { try { p.getUniforms(); } catch (h) { console.warn('ön derleme', h); } }
      const ms = performance.now() - t0; olcum.ilkKullanMs += ms; olcum.enUzunMs = Math.max(olcum.enUzunMs, Math.round(ms));
      for (const is of u.isler) is.bitir();
    }
  }
  const kapat = (q) => { if (ucusta.length) ucusta[ucusta.length - 1].isler.push(q.is); else q.is.bitir(); }; // söz, kendinden önce gönderilenler bitince tutulur

  async function pompa() {
    if (calisiyor) return; calisiyor = true;
    try {
      for (let nefes = performance.now(); ; ) {
        topla(); if (performance.now() - nefes > 12) { await uyu(0); nefes = performance.now(); } // yükleme ekranı canlı kalsın
        const d = acele ? 'yukleme' : durum(); if (d === 'bekle') { await uyu(100); continue; }
        const s = sira.findIndex((l) => l.length); if (s < 0 && !ucusta.length) break;
        const pencere = d === 'yukleme' ? 6 : 1; // yüklemede sürücü hiç boş kalmasın; oyunda aynı anda tek derleme (kareler araya girsin)
        if (s < 0 || ucusta.length >= pencere || (d === 'yukleme' && s > 1 && !acele)) { await uyu(s > 1 && d === 'yukleme' && !ucusta.length ? 60 : 4); continue; }
        let n = 0; const t0 = performance.now(); isikTopla(sira[s][0]); const ilk = sira[s][0];
        while (sira[s].length && !n && performance.now() - t0 < 5) { const q = sira[s][0]; if (q.sahne !== ilk.sahne || q.ters !== ilk.ters || q.ekIsik !== ilk.ekIsik) break; sira[s].shift(); n = gonder(q); kapat(q); }
        if (d === 'yukleme') { if (!n) await uyu(0); }
        else if (!n) await uyu(4);
        else if (d === 'menu') await kare();
        else if (s < 2) { await kare(); await kare(); }
        else for (let t = 0; t < 12 && !acele && sira[0].length + sira[1].length === 0; t++) await uyu(100); // gizliler ve far türevleri oyunda seyrek
      }
    } finally { calisiyor = false; }
  }
  const isKur = (n, coz) => ({ n, bitir() { if (--this.n <= 0) coz?.(); } });
  function ekle(liste, seviye, { sahne, kamera, ters = false, ekIsik = [] }) {
    if (!liste.length) return Promise.resolve();
    return new Promise((coz) => { const is = isKur(liste.length, coz); for (const o of liste) sira[seviye].push({ o, sahne, kamera, ters, ekIsik, is }); pompa(); });
  }
  const ayir = (kok) => { const acik = [], gizli = []; (function dolas(o, g) { g &&= o.visible; if (cizilir(o)) (g ? acik : gizli).push(o); for (const c of o.children) dolas(c, g); })(kok, true); return [acik, gizli]; };

  // three'nin compileAsync'i yerine: liste çağrı anında toplanır, söz gerçekten bitince tutulur
  renderer.compileAsync = (nesne, kamera, hedef = null) => {
    const sahne = hedef ?? nesne;
    if (nesne === sahne) { const [acik, gizli] = ayir(sahne); const soz = ekle(acik, 1, { sahne, kamera }); ekle(gizli, 2, { sahne, kamera }); return soz.then(() => nesne); }
    const liste = [], ekIsik = []; nesne.traverse((o) => { if (cizilir(o)) liste.push(o); });
    let k = nesne; while (k.parent) k = k.parent; if (k !== sahne) nesne.traverseVisible((o) => { if (o.isLight) ekIsik.push(o); });
    return ekle(liste, 1, { sahne, kamera, ekIsik }).then(() => nesne);
  };

  const F = new THREE.Frustum(), M = new THREE.Matrix4();
  // three'nin projectObject'iyle aynı eleme: bu karede gerçekten çizilecek nesneler
  function gorunenler(sahne, kamera) {
    sahne.updateMatrixWorld(); if (!kamera.parent) kamera.updateMatrixWorld();
    F.setFromProjectionMatrix(M.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse), kamera.coordinateSystem, kamera.reversedDepth);
    const liste = [];
    (function dolas(o) {
      if (!o.visible) return;
      if (o.layers.test(kamera.layers)) { if (o.isLOD) { if (o.autoUpdate) o.update(kamera); } else if (cizilir(o) && (!o.frustumCulled || o.intersectsFrustum(F))) liste.push(o); }
      for (const c of o.children) dolas(c);
    })(sahne);
    return liste;
  }

  return {
    olcum,
    set farlar(l) { farlar = l; },
    // başlangıç yerinden görünenleri beklemeden toptan gönderir (arkadan uzun bir kurulum işi gelirken sürücü boş durmasın).
    // Kamera henüz yerinde değil: arabanın arkasına konup geri alınır
    toplu(sahne, kamera, yer) {
      const p = kamera.position.clone(), r = kamera.quaternion.clone(), sx = Math.sin(yer.yon), cx = Math.cos(yer.yon);
      kamera.position.set(yer.x - sx * 7, yer.y + 3, yer.z - cx * 7); kamera.lookAt(yer.x + sx * 20, yer.y + 1, yer.z + cx * 20);
      const q = { sahne, kamera, ters: false, ekIsik: [] }; isikTopla(q); for (const o of gorunenler(sahne, kamera)) gonder({ ...q, o });
      kamera.position.copy(p); kamera.quaternion.copy(r); kamera.updateMatrixWorld();
    },
    // ilk karede çizilecekler: programları ve dokuları hazırlar; ilerleme(biten, toplam)
    async ilkKare(sahne, kamera, ilerleme) {
      const t0 = performance.now(), liste = gorunenler(sahne, kamera), bas = olcum.program; let kalan = liste.length;
      const soz = ekle(liste, 0, { sahne, kamera }); let tamam = false; soz.then(() => { tamam = true; });
      while (!tamam) { kalan = sira[0].length; ilerleme?.(liste.length - kalan, liste.length + 1); await uyu(60); }
      olcum.ilkSay = olcum.program - bas; olcum.ilkMs = Math.round(performance.now() - t0);
      const dokular = new Set(), t1 = performance.now(), al = (v) => { if (v?.isTexture && !v.isRenderTargetTexture && v.image) dokular.add(v); };
      for (const o of liste) for (const m of [].concat(o.material)) if (m) { for (const k in m) al(m[k]); const u = renderer.properties.get(m).uniforms; for (const k in u) { const v = u[k]?.value; if (Array.isArray(v)) v.forEach(al); else al(v); } }
      let t = performance.now(); for (const v of dokular) { try { renderer.initTexture(v); } catch { /* çizimde yüklenir */ } if (performance.now() - t > 12) { gl.flush(); await uyu(0); t = performance.now(); } }
      olcum.dokuMs = Math.round(performance.now() - t1);
    },
    // menüde bitmeyenler oyuna yayılınca bir dakika boyunca saniyede bir iki kez takılıyordu (28 yerine 14 kare): Devam'a basınca
    // yükleme ekranında biter. Çağıran bu sürede sahneyi çizmez (ornek.js derlemeBitir). ilerleme(biten, toplam)
    async bitir(ilerleme, enCok = 25000) {
      const kalan = () => sira.reduce((t, l) => t + l.length, 0), top = kalan(), t0 = performance.now(); if (!top && !ucusta.length) return;
      acele = true; pompa();
      try { while ((kalan() || ucusta.length) && performance.now() - t0 < enCok) { ilerleme?.(Math.max(0, top - kalan()), Math.max(1, top)); await uyu(80); } } finally { acele = false; olcum.bitirMs = Math.round(performance.now() - t0); }
    },
    // far açık/kapalı öbür ışık durumunun türevleri: yalnız ışık alan malzemeler, en son sırada
    farIcin(nesne, sahne, kamera) { if (!farlar.length) return Promise.resolve(); const liste = []; nesne.traverse((o) => { if (cizilir(o)) liste.push(o); }); ekle(liste, 3, { sahne, kamera, ters: true }); return Promise.resolve(); },
    get bekleyen() { return sira.map((l) => l.length); },
    get mesgul() { return ucusta.length > 0 || sira.some((l) => l.length > 0); }, // gönderilmiş ama bitmemiş derleme de sayılır
  };
}
