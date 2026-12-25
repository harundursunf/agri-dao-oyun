// Garajdan araç değişince eski modelin ekran kartı belleğini geri verir. Sahneden çıkarmak yetmez: three.js köşe durumunu geometri
// numarasıyla saklar, dispose çağrılmazsa köşe dizileri ve tamponlar oyun boyunca kalır.
//   aracKaydet(model): model kurulur kurulmaz çağrılır; o an içindeki ağlar modelin kendisinindir. Modeli geri verir.
//   aracBirak(model, { sahne, renderer, malzeme }): model sahneden çıkarıldıktan sonra. Kaydı olmayan modele dokunulmaz.
// Bırakılmayanlar (ortak ya da belirsiz):
//   - sonradan eklenen GLB sürücü: geometrisi, malzemesi ve dokusu oyuncu karakteriyle ortak (glb-karakter.js). Yalnız kopyaya özel kemik dokusu gider
//   - plaka dokuları (önbellekte, aynı plaka başka araçta da olabilir), fotoğraf dokuları (varlik.js), ortam haritası
//   - malzemeler: aynı gölgelendiriciyi yeni araç ve trafik de kullanır; son kullanan bırakınca yeniden derlenir, telefon takılır.
//     Bellekleri küçüktür, çöp toplayıcı alır. Garajın kendi çizicisi eskiden beri bırakır (malzeme: true)
//   - sahne verilirse: orada başka bir nesnenin kullandığı her geometri ve doku
// Deneme: node araclar/arac-birak-dene.mjs (yeni araç kendi dokusunu getirirse sayım orada artar, aşağıdaki ada eklenir)
const KAYIT = new WeakMap(); // model → { aglar, geo }
const KENDI_DOKU = /^(kokpit_ekranlar|motor_gosterge|otobus_boya|otobus_ekranlar)$/; // map'i araca özel çizilen ağlar
const KENDI_UNIFORM = ['uKIsik', 'uOrta']; // kabin ışığı (kabin-isik.js), otobüsün orta ekranı
const malzemeler = (o) => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []);
const kendiDokusu = (o, grup) => KENDI_DOKU.test(o.name) || (grup.name === 'dag_hatti_traktor' && o.parent !== grup); // traktörün göstergesi adsızdır (plakası doğrudan gruptadır)
const dene = (is) => { try { is(); } catch (h) { console.warn('eski araç bırakılırken', h); } };

export function aracKaydet(model) {
  if (!model?.grup) return model;
  const aglar = [], geo = new Set();
  model.grup.traverse((o) => { if (o.geometry && !o.isSkinnedMesh) { aglar.push(o); geo.add(o.geometry); } });
  KAYIT.set(model, { aglar, geo });
  return model;
}

export function aracBirak(model, { sahne = null, renderer = null, malzeme = false } = {}) {
  const k = model ? KAYIT.get(model) : null;
  if (!k) return null;
  KAYIT.delete(model);
  const { grup } = model, geo = new Set(k.geo), doku = new Set(), iskelet = new Set();
  const topla = () => { for (const o of k.aglar) if (o.geometry) geo.add(o.geometry); };
  dene(() => model.icGorunum?.(false)); // kabin bakışı açık kaldıysa sürücünün kesme küresi eski yerinde kalmasın
  dene(() => model.aynalar?.birak?.()); // ayna görüntüsü (çizim hedefi)
  dene(() => model.yukBosalt?.());      // kamyonun kasasındaki yük kendi dokusunu bırakır
  topla();
  if (model.yolcuAyarla) for (const n of [1, 0]) dene(() => { model.yolcuAyarla(n); topla(); }); // otobüs boşken ve doluyken iki ayrı geometri kullanır
  grup.traverse((o) => {
    if (o.isSkinnedMesh && o.skeleton) iskelet.add(o.skeleton);
    if (o.name === 'motor_kask') o.traverse((p) => { if (p.geometry) geo.add(p.geometry); }); // kask her sürücüye yeniden çizilir (motor-surucu.js)
  });
  for (const o of k.aglar) for (const m of malzemeler(o)) {
    if (m.map && kendiDokusu(o, grup)) doku.add(m.map);
    const u = renderer?.properties?.has(m) ? renderer.properties.get(m).uniforms : null;
    if (u) for (const ad of KENDI_UNIFORM) if (u[ad]?.value?.isTexture) doku.add(u[ad].value);
  }
  sahne?.traverse((o) => {
    if (o.geometry) geo.delete(o.geometry);
    if (doku.size) for (const m of malzemeler(o)) if (m.map) doku.delete(m.map);
  });
  for (const g of geo) g.dispose();
  for (const o of k.aglar) if (o.isInstancedMesh) o.dispose();
  for (const t of doku) t.dispose();
  for (const s of iskelet) s.dispose();
  if (malzeme) for (const o of k.aglar) if (!/plaka/.test(o.name)) for (const m of malzemeler(o)) m.dispose(); // motosiklet plakasının malzemesi önbellekte
  return { geometri: geo.size, doku: doku.size };
}
