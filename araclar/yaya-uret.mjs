// Şehir yayaları (ornek/yaya-kalabalik.js): Microsoft Rocketbox avatarlarından (FBX + TGA, MIT) az üçgenli kalabalık verisi üretir.
//   node araclar/yaya-uret.mjs
// Kaynaklar ciktilar/karakter/rocketbox/kaynak/<avatar>/ ve .../hareket/<klip>.fbx (yoksa hareketler indirilir; avatarlar elle indirilir).
// Çıktı: ornek/modeller/yaya/yaya.json + yaya.bin (ağlar, iskelet, hareketler) ve yaya.webp + 512/yaya.webp (bütün giysi ve yüzler tek resim).
// Yöntem: · 80 kemik 22'ye iner (parmaklar ele, yüz başa); parmaklar yürüyüşteki gevşek hâliyle ağa işlenir.
//   · Hareketler dünya dönüşü olarak yazılır (erkek ve kadın ayrı); her avatarın kemik boyu kendinindir, oyunda birleştirilir.
//   · Ağ iki kademede sadeleştirilir (meshoptimizer). Giysi parçaları (üst, alt, örtü) işaretlenir: oyunda başka renge boyanır.
// Bağımlılıklar C:/agrioyun/node_modules'tan okunur (three, meshoptimizer, sharp); o depo salt okunur.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PROJE = 'C:/agrioyun', RB = path.join(KOK, 'ciktilar/karakter/rocketbox'), CIK = path.join(KOK, 'ornek/modeller/yaya');
const iste = createRequire(pathToFileURL(`${PROJE}/package.json`)), sharp = iste('sharp');
const THREE = await import(pathToFileURL(`${PROJE}/node_modules/three/build/three.module.js`).href);
globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
const { FBXLoader } = await import(pathToFileURL(`${PROJE}/node_modules/three/examples/jsm/loaders/FBXLoader.js`).href);
const { MeshoptSimplifier } = await import(pathToFileURL(`${PROJE}/node_modules/meshoptimizer/meshopt_simplifier.js`).href); await MeshoptSimplifier.ready;
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, uyar = console.warn; console.warn = (...a) => { if (!/THREE/.test(String(a[0]))) uyar(...a); };

// boy: gerçek boy (m); kisim: giysi parçasını elle belirleme (betiğin yazdığı parça sırası → sınıf: 0 boyanmaz, 1 üst, 2 alt, 3 örtü)
const KISILER = [
  { ad: 'Male_Adult_02', on: 'm003', c: 'e', boy: 1.76 }, { ad: 'Male_Adult_03', on: 'm004', c: 'e', boy: 1.74, kisim: { 6: 0 } }, { ad: 'Male_Adult_05', on: 'm009', c: 'e', boy: 1.72, kisim: { 5: 0, 6: 0, 7: 0, 13: 0 } }, { ad: 'Male_Adult_07', on: 'm013', c: 'e', boy: 1.78, kisim: { 5: 0, 8: 0, 19: 0 } },
  { ad: 'Male_Adult_14', on: 'm012', c: 'e', boy: 1.71 }, { ad: 'Male_Adult_20', on: 'm027', c: 'e', boy: 1.79, kisim: { 16: 0 } }, { ad: 'Female_Adult_06', on: 'f202', c: 'k', boy: 1.62, kisim: { 3: 3, 4: 3, 16: 3, 20: 3, 5: 1, 6: 1, 7: 1, 8: 1, 18: 1, 19: 1 }, sacak: 3, sacUz: 230 }, { ad: 'Female_Adult_09', on: 'f009', c: 'k', boy: 1.65, kisim: { 10: 0, 15: 0, 18: 0, 19: 0 } },
];
const KLIP = [ // yol: yürüyüş (ilerleme çıkarılır); ks: saniyede kare; sn: en çok süre
  { ad: 'yuru', e: 'm_walk_neutral_01', k: 'f_walk_neutral_01', yol: true, ks: 30 }, { ad: 'gez', e: 'm_walk_stroll_01', k: 'f_walk_slow_01', yol: true, ks: 30 },
  { ad: 'bekle', e: 'm_idle_neutral_06', k: 'f_idle_neutral_02', ks: 8, sn: 7 }, { ad: 'konus', e: 'm_gestic_talk_neutral_01', k: 'f_gestic_talk_neutral_01', ks: 10, sn: 6 },
  { ad: 'dinle', e: 'm_gestic_listen_relaxed_01', k: 'f_gestic_listen_neutral_02', ks: 8, sn: 6 }, { ad: 'telefon', e: 'm_cell_phone_textmessage', k: 'f_cell_phone_textmessage', ks: 8, sn: 6 },
];
const KEMIK = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['L', 'R'].flatMap((y) => ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0'].map((k) => `${y}_${k}`))].map((k) => `Bip01_${k}`), SIRA = new Map(KEMIK.map((k, i) => [k, i]));
const YAKIN = 2200, UZAK = 620, HUCRE = [768, 512], SUT = 2; // üçgen hedefleri; resimde kişi başına alan

const oku = (yol) => { const b = fs.readFileSync(yol); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); };
const kemikler = (g) => { const m = new Map(); g.traverse((o) => { if (/^Bip01/.test(o.name) && !m.has(o.name)) m.set(o.name, o); }); return m; };
const ust = (k) => { for (let p = k.parent; p; p = p.parent) if (SIRA.has(p.name)) return SIRA.get(p.name); return -1; };

// ---- hareketler ----
const DEPO = 'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Animations/all_animations_max_motextr_', agac = fs.readFileSync(path.join(RB, 'hareket/agac.txt'), 'utf8');
await Promise.all(KLIP.flatMap((k) => [k.e, k.k]).map(async (ad) => {
  const yol = path.join(RB, 'hareket', `${ad}.fbx`); if (fs.existsSync(yol)) return; const yon = agac.match(new RegExp(`motextr_(\\w+)/${ad}\\.max`))?.[1] ?? (/walk/.test(ad) ? 'xy' : 'static');
  const y = await fetch(`${DEPO}${yon}/${ad}.max.fbx`); if (!y.ok) throw new Error(`${ad} indirilemedi ${y.status}`); fs.writeFileSync(yol, Buffer.from(await y.arrayBuffer()));
}));
const parcalar = []; let bayt = 0; const yaz = (d) => { const b = Buffer.from(d.buffer, d.byteOffset, d.byteLength), y = bayt; parcalar.push(b); bayt += b.length; const e = (4 - bayt % 4) % 4; if (e) { parcalar.push(Buffer.alloc(e)); bayt += e; } return y; };
const cikti = { kemik: KEMIK.length, ust: null, klip: { e: {}, k: {} }, kisi: [] }, parmak = {};
for (const c of ['e', 'k']) for (const t of KLIP) {
  const g = oku(path.join(RB, 'hareket', `${t[c]}.fbx`)), klip = g.animations.sort((a, b) => b.tracks.length - a.tracks.length)[0]; g.scale.setScalar(0.01); const kb = kemikler(g), mk = new THREE.AnimationMixer(g); mk.clipAction(klip).play();
  const T = Math.min(klip.duration, t.sn ?? 99), n = Math.max(8, Math.round(T * t.ks)), P = (ad) => kb.get(`Bip01_${ad}`).getWorldPosition(new V3()), kare = [];
  const an = (z) => { mk.setTime(Math.min(z, klip.duration * 0.99999)); g.updateMatrixWorld(true); return { q: KEMIK.map((k) => kb.get(k).getWorldQuaternion(new Q4())), p: P('Pelvis'), sol: P('L_Foot'), sag: P('R_Foot') }; };
  for (let i = 0; i <= n; i++) kare.push(an(T * i / n));
  const ilk = an(0), bacak = P('L_Thigh').distanceTo(P('L_Calf')) + P('L_Calf').distanceTo(P('L_Foot'));
  if (t.ad === 'yuru') parmak[c] = new Map([...kb].filter(([k]) => /Finger/.test(k)).map(([k, o]) => [k, o.quaternion.clone()]));
  const hiz = t.yol ? kare[n].p.clone().sub(kare[0].p).divideScalar(T) : new V3(); hiz.y = 0; const orta = new V3();
  if (t.yol) { for (let i = 0; i < n; i++) orta.add(kare[i].p.clone().addScaledVector(hiz, -T * i / n)); orta.divideScalar(n); } else orta.addVectors(ilk.sol, ilk.sag).multiplyScalar(0.5);
  // yürüyüş yönü +z olsun
  const don = t.yol && hiz.length() > 0.1 ? new Q4().setFromUnitVectors(hiz.clone().normalize(), new V3(0, 0, 1)) : new Q4();
  const Q = new Int16Array(n * KEMIK.length * 4), K = new Float32Array(n * 3), once = [];
  for (let i = 0; i < n; i++) { // döngü: sonda ilk kareye yumuşak dönüş (yürüyüş kendisi kapanır)
    const f = t.yol ? 0 : THREE.MathUtils.smoothstep(i, n - 6, n), a = kare[i], b = kare[0], p = a.p.clone().addScaledVector(hiz, -T * i / n).lerp(b.p, f).sub(new V3(orta.x, 0, orta.z)).applyQuaternion(don).divideScalar(bacak); K.set(p.toArray(), i * 3);
    KEMIK.forEach((_, k) => { const q = don.clone().multiply(a.q[k].clone().slerp(b.q[k], f)); if (once[k] && once[k].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); once[k] = q; Q.set(q.toArray().map((v) => Math.round(v * 32767)), (i * KEMIK.length + k) * 4); });
  }
  cikti.klip[c][t.ad] = { n, ks: +(n / T).toFixed(3), hiz: +(hiz.length() / bacak).toFixed(4), q: yaz(Q), p: yaz(K) };
  cikti.ust ??= KEMIK.map((k) => ust(kb.get(k)));
  console.log(c, t.ad, t[c], 'süre', T.toFixed(2), 'kare', n, 'hız', hiz.length().toFixed(2), 'm/sn · yön', hiz.toArray().map((v) => v.toFixed(2)).join(','));
}

// ---- avatarlar ----
function tga(d) { const b = fs.readFileSync(d), w = b.readUInt16LE(12), h = b.readUInt16LE(14), k = b[16] / 8; if (b[2] !== 2) throw new Error(`TGA türü ${b[2]}: ${d}`); const s0 = 18 + b[0], usten = (b[17] & 0x20) !== 0, v = Buffer.alloc(w * h * 4, 255); for (let y = 0; y < h; y++) { let s = s0 + (usten ? y : h - 1 - y) * w * k, e = y * w * 4; for (let x = 0; x < w; x++, s += k, e += 4) { v[e] = b[s + 2]; v[e + 1] = b[s + 1]; v[e + 2] = b[s]; if (k === 4) v[e + 3] = b[s + 3]; } } return { v, w, h }; }
const EN = HUCRE[0] * SUT, BOY = HUCRE[1] * Math.ceil(KISILER.length / SUT), PAY = { body: [0, 0, 512], head: [512, 0, 256], opacity: [512, 256, 256] }, yama = [];
for (const [no, K] of KISILER.entries()) {
  const g = oku(path.join(RB, 'kaynak', K.ad, 'Export', `${K.ad}.fbx`)); let ag = null; g.traverse((o) => { if (o.isSkinnedMesh) ag ??= o; }); g.scale.setScalar(0.01); g.updateMatrixWorld(true);
  const kb = new Map(ag.skeleton.bones.map((b) => [b.name, b])); for (const [k, q] of parmak[K.c]) kb.get(k)?.quaternion.copy(q); g.updateMatrixWorld(true);
  const G = ag.geometry.attributes, N = G.position.count, P = new Float32Array(N * 3), Nr = new Float32Array(N * 3), v = new V3(), nn = new V3();
  for (let i = 0; i < N; i++) { v.fromBufferAttribute(G.position, i); nn.fromBufferAttribute(G.normal, i).multiplyScalar(0.5).add(v); ag.applyBoneTransform(i, v).applyMatrix4(ag.matrixWorld); ag.applyBoneTransform(i, nn).applyMatrix4(ag.matrixWorld); nn.sub(v).normalize(); P.set(v.toArray(), i * 3); Nr.set(nn.toArray(), i * 3); }
  let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 3) { y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); }
  const olc = K.boy / (y1 - y0), rest = KEMIK.map((k) => { const b = kb.get(k); if (!b) throw new Error(`${K.ad}: ${k} yok`); const p = b.getWorldPosition(new V3()); p.y -= y0; return { p: p.multiplyScalar(olc), q: b.getWorldQuaternion(new Q4()) }; });
  for (let i = 0; i < N; i++) { P[i * 3] *= olc; P[i * 3 + 1] = (P[i * 3 + 1] - y0) * olc; P[i * 3 + 2] *= olc; }
  // ağırlık: en ağır iki kemik
  const kem = ag.skeleton.bones.map((b) => { for (let p = b; p; p = p.parent) if (SIRA.has(p.name)) return SIRA.get(p.name); return 0; }), J = new Uint8Array(N * 2), W = new Float32Array(N);
  for (let i = 0; i < N; i++) { const t = new Map(); for (const e of ['getX', 'getY', 'getZ', 'getW']) { const w = G.skinWeight[e](i); if (w > 0) { const b = kem[G.skinIndex[e](i)]; t.set(b, (t.get(b) ?? 0) + w); } } const l = [...t].sort((a, b) => b[1] - a[1]); J[i * 2] = l[0]?.[0] ?? 0; J[i * 2 + 1] = l[1]?.[0] ?? J[i * 2]; W[i] = l[1] ? l[0][1] / (l[0][1] + l[1][1]) : 1; }
  // malzeme grupları; köşeleri birleştir (konum + uv)
  const mal = [].concat(ag.material), kat = [], koseNo = new Map(), kos = [];
  for (const q of ag.geometry.groups.length ? ag.geometry.groups : [{ start: 0, count: N, materialIndex: 0 }]) { const ad = (mal[q.materialIndex]?.name ?? '').toLowerCase(), tur = ad.includes('opacity') ? 'opacity' : ad.includes('head') ? 'head' : 'body';
    for (let i = q.start; i < q.start + q.count; i++) { const an = `${tur}|${P.slice(i * 3, i * 3 + 3).map((a) => Math.round(a * 5000)).join(',')}|${Math.round(G.uv.getX(i) * 4096)},${Math.round(G.uv.getY(i) * 4096)}`; let k = koseNo.get(an); if (k === undefined) { k = kos.length; koseNo.set(an, k); kos.push({ i, tur, n: [0, 0, 0] }); } for (let e = 0; e < 3; e++) kos[k].n[e] += Nr[i * 3 + e]; kat.push(k); } }
  // giysi parçaları: resimde birbirine bağlı üçgen kümeleri (uv adaları: ceket önü, sırtı, kolu, pantolon, el ayrı ada)
  const M = kos.length, ata = [...Array(M).keys()], bul = (a) => { while (ata[a] !== a) a = ata[a] = ata[ata[a]]; return a; };
  for (let i = 0; i < kat.length; i += 3) { ata[bul(kat[i])] = bul(kat[i + 1]); ata[bul(kat[i + 2])] = bul(kat[i + 1]); }
  const par = new Map(); kos.forEach((k, i) => { const r = bul(i), o = par.get(r) ?? par.set(r, { k: [], tur: k.tur }).get(r); o.k.push(i); });
  const sinif = new Uint8Array(M); let sir = 0; const rapor = [];
  const dok = {}; for (const [t, d] of [['body', 'body_color'], ['head', 'head_color'], ['opacity', 'opacity_color']]) { const f = path.join(RB, 'kaynak', K.ad, 'Textures', `${K.on}_${d}.tga`); if (fs.existsSync(f)) dok[t] = tga(f); }
  const renk = (k) => { const d = dok[k.tur]; if (!d) return [0, 0, 0]; const x = Math.min(d.w - 1, Math.floor((G.uv.getX(k.i) % 1 + 1) % 1 * d.w)), y = Math.min(d.h - 1, Math.floor((1 - (G.uv.getY(k.i) % 1 + 1) % 1) * d.h)), q = (y * d.w + x) * 4; return [d.v[q], d.v[q + 1], d.v[q + 2]]; };
  for (const o of [...par.values()].sort((a, b) => b.k.length - a.k.length)) { let yo = 0, yMin = 9, yMax = 0; const kk = new Float32Array(22), c = [0, 0, 0]; for (const i of o.k) { const y = P[kos[i].i * 3 + 1]; yo += y; yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); kk[J[kos[i].i * 2]]++; renk(kos[i]).forEach((q, e) => { c[e] += q; }); } yo /= o.k.length; const pay = (l) => l.reduce((a, k) => a + kk[SIRA.get(`Bip01_${k}`)], 0) / o.k.length;
    const el = pay(['L_Hand', 'R_Hand']), bas = pay(['Head', 'Neck']), ayak = pay(['L_Foot', 'R_Foot', 'L_Toe0', 'R_Toe0']), bac = pay(['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf']); let s = o.tur !== 'body' || el > 0.4 || bas > 0.6 || ayak > 0.6 || o.k.length < 12 ? 0 : bac > 0.5 || (yMin < 0.2 && yMax < 1.05) ? 2 : 1; s = K.kisim?.[sir] ?? (o.tur === 'opacity' ? K.sacak : null) ?? s; for (const i of o.k) sinif[i] = s;
    if (o.k.length > 40) rapor.push(`${sir}:${o.tur[0]}${o.k.length}k y${yMin.toFixed(2)}-${yMax.toFixed(2)} s${s} #${c.map((q) => Math.round(q / o.k.length).toString(16).padStart(2, '0')).join('')}`); sir++; }
  // dışarıdan görünmeyen üçgenler (ağız içi, göz küresinin arkası, ceketin altındaki gövde) atılır: 60 yönden dik izdüşümle bak
  const T3 = kat.length / 3, gorunen = new Uint8Array(T3), RS = 420, zt = new Float32Array(RS * RS), kt = new Int32Array(RS * RS), saydam = Uint8Array.from({ length: T3 }, (_, t) => (kos[kat[t * 3]].tur === 'opacity' ? 1 : 0));
  for (let a = 0; a < 60; a++) for (const yuz of [false, true]) { // yuz: yalnız baş, büyütülmüş
    const yy = 1 - 2 * (a + 0.5) / 60, rr = Math.sqrt(1 - yy * yy), f = a * 2.39996, D3 = new V3(Math.cos(f) * rr, yy * 0.8, Math.sin(f) * rr).normalize(), U3 = new V3(0, 1, 0).cross(D3).normalize(), W3 = D3.clone().cross(U3), mrk = new V3(0, yuz ? K.boy - 0.13 : K.boy / 2, 0), ol = RS / (yuz ? 0.36 : K.boy * 1.1); zt.fill(-1e9); kt.fill(-1);
    const px = new Float32Array(M * 3); for (let i = 0; i < M; i++) { v.set(P[kos[i].i * 3], P[kos[i].i * 3 + 1], P[kos[i].i * 3 + 2]).sub(mrk); px[i * 3] = v.dot(U3) * ol + RS / 2; px[i * 3 + 1] = v.dot(W3) * ol + RS / 2; px[i * 3 + 2] = v.dot(D3); }
    for (let t = 0; t < T3; t++) { if (saydam[t]) continue; const [A, B, C] = [kat[t * 3] * 3, kat[t * 3 + 1] * 3, kat[t * 3 + 2] * 3], al = (px[B] - px[A]) * (px[C + 1] - px[A + 1]) - (px[C] - px[A]) * (px[B + 1] - px[A + 1]); if (al <= 1e-6) continue; // arka yüz
      const x0 = Math.max(0, Math.ceil(Math.min(px[A], px[B], px[C]))), x1 = Math.min(RS - 1, Math.floor(Math.max(px[A], px[B], px[C]))), yA = Math.max(0, Math.ceil(Math.min(px[A + 1], px[B + 1], px[C + 1]))), yB = Math.min(RS - 1, Math.floor(Math.max(px[A + 1], px[B + 1], px[C + 1])));
      for (let y = yA; y <= yB; y++) for (let x = x0; x <= x1; x++) { const b = ((x - px[A]) * (px[C + 1] - px[A + 1]) - (px[C] - px[A]) * (y - px[A + 1])) / al, c = ((px[B] - px[A]) * (y - px[A + 1]) - (x - px[A]) * (px[B + 1] - px[A + 1])) / al; if (b < 0 || c < 0 || b + c > 1) continue; const z = px[A + 2] * (1 - b - c) + px[B + 2] * b + px[C + 2] * c, q = y * RS + x; if (z > zt[q]) { zt[q] = z; kt[q] = t; } } }
    for (const t of kt) if (t >= 0) gorunen[t] = 1; }
  const canli = new Uint8Array(M); for (let t = 0; t < T3; t++) if (gorunen[t]) for (let e = 0; e < 3; e++) canli[kat[t * 3 + e]] = 1;
  const kalan3 = []; for (let t = 0; t < T3; t++) if (saydam[t] || gorunen[t] || (canli[kat[t * 3]] && canli[kat[t * 3 + 1]] && canli[kat[t * 3 + 2]])) kalan3.push(kat[t * 3], kat[t * 3 + 1], kat[t * 3 + 2]);
  // telefon: sağ avuçta duran ince kutu (sınıf 4; oyunda yalnız telefona bakan yayada görünür)
  const kemP = (k) => { const p = kb.get(`Bip01_${k}`).getWorldPosition(new V3()); p.y -= y0; return p.multiplyScalar(olc); }, tel = (() => { const elK = SIRA.get('Bip01_R_Hand'), e0 = kemP('R_Hand'), f2 = kemP('R_Finger2'), uc = kemP('R_Finger22'), yan = kemP('R_Finger1').sub(kemP('R_Finger4')).normalize(), ileri = f2.clone().sub(e0).normalize(), avuc = uc.sub(f2).addScaledVector(ileri, -uc.dot(ileri)); avuc.addScaledVector(yan, -avuc.dot(yan)).normalize(); const o = f2.clone().addScaledVector(avuc, 0.03).addScaledVector(ileri, 0.01), l = [];
    for (const [n1, a1, b1, h, w1, w2] of [[avuc, ileri, yan, 0.005, 0.072, 0.036], [avuc.clone().negate(), yan, ileri, 0.005, 0.036, 0.072], [ileri, yan, avuc, 0.072, 0.036, 0.005], [ileri.clone().negate(), avuc, yan, 0.072, 0.005, 0.036], [yan, avuc, ileri, 0.036, 0.005, 0.072], [yan.clone().negate(), ileri, avuc, 0.036, 0.072, 0.005]]) { const kk = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => o.clone().addScaledVector(n1, h).addScaledVector(a1, x * w1).addScaledVector(b1, y * w2)), ters = kk[1].clone().sub(kk[0]).cross(kk[3].clone().sub(kk[0])).dot(n1) < 0; for (const i of ters ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) l.push({ p: kk[i], n: n1, el: elK }); } return l; })();
  // sadeleştirme (malzeme başına), iki kademe
  const kon = new Float32Array(M * 3), oz = new Float32Array(M * 5); kos.forEach((k, i) => { kon.set(P.subarray(k.i * 3, k.i * 3 + 3), i * 3); const L = Math.hypot(...k.n) || 1; k.n = k.n.map((e) => e / L); oz.set([...k.n, G.uv.getX(k.i), G.uv.getY(k.i)], i * 5); });
  const tl = { body: [], head: [], opacity: [] }; for (let i = 0; i < kalan3.length; i += 3) tl[kos[kalan3[i]].tur].push(kalan3[i], kalan3[i + 1], kalan3[i + 2]);
  const kis = Object.fromEntries(Object.entries(tl).map(([t, l]) => [t, l.length / 3])), kademe = (hedef, uz) => { const sac = Math.min(kis.opacity, uz ? K.sacUz ?? 60 : 380), kalan = hedef - sac, bas = Math.round(kalan * (uz ? 0.36 : 0.42)); return [['body', kalan - bas], ['head', bas], ['opacity', sac]].flatMap(([t, h]) => { const l = new Uint32Array(tl[t]); if (!l.length || !h) return []; if (l.length / 3 <= h) return [...l]; const [r] = MeshoptSimplifier.simplifyWithAttributes(l, kon, 3, oz, 5, t === 'head' ? [0.25, 0.25, 0.25, 2.5, 2.5] : uz ? [0.12, 0.12, 0.12, 0.3, 0.3] : [0.3, 0.3, 0.3, 0.8, 0.8], null, h * 3, 1, uz && t === 'body' ? ['Prune'] : []); return [...r]; }); };
  const [hx, hy] = [(no % SUT) * HUCRE[0], Math.floor(no / SUT) * HUCRE[1]];
  const kaydet = (l) => { const e = new Map(), d = []; const ix = new Uint16Array(l.map((k) => { let q = e.get(k); if (q === undefined) { q = d.length; e.set(k, q); d.push(k); } return q; })); const D0 = d.length, B = new Int16Array((D0 + tel.length) * 3), T = new Uint16Array((D0 + tel.length) * 2), X = new Uint8Array((D0 + tel.length) * 8);
    tel.forEach((k, q) => { q += D0; B.set(k.p.toArray().map((a) => Math.round(a * 10000)), q * 3); X.set([...k.n.toArray().map((a) => Math.round(a * 127) + 128), k.el, k.el, 255, 4, 0], q * 8); }); const ix2 = new Uint16Array([...ix, ...tel.map((_, q) => D0 + q)]);
    d.forEach((k, q) => { const o = kos[k], [px, py, s] = PAY[o.tur], u = Math.min(0.998, Math.max(0.002, (G.uv.getX(o.i) % 1 + 1) % 1)), w = Math.min(0.998, Math.max(0.002, (G.uv.getY(o.i) % 1 + 1) % 1)); B.set([0, 1, 2].map((a) => Math.round(P[o.i * 3 + a] * 10000)), q * 3); T.set([(hx + px + u * s) / EN * 65535, (1 - (hy + py + (1 - w) * s) / BOY) * 65535], q * 2); X.set([...o.n.map((a) => Math.round(a * 127) + 128), J[o.i * 2], J[o.i * 2 + 1], Math.round(W[o.i] * 255), sinif[k], o.tur === 'opacity' ? 1 : 0], q * 8); });
    return { kose: D0 + tel.length, ucgen: ix2.length / 3, konum: yaz(B), uv: yaz(T), ek: yaz(X), dizin: yaz(ix2) }; };
  const yk = kaydet(kademe(YAKIN, false)), uz = kaydet(kademe(UZAK + (K.sacUz ? 110 : 0), true));
  // sınıf başına ortalama parlaklık (doğrusal): boyarken kumaşın deseni kalsın
  const lum = [0, 1, 2, 3].map((s) => { let t = 0, n = 0; kos.forEach((k, i) => { if (sinif[i] !== s || (!s && k.tur !== 'body')) return; const c = renk(k).map((q) => (q / 255) ** 2.2); t += c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; n++; }); return n ? +(t / n).toFixed(4) : 0; });
  const D = (a) => a.map((q) => +q.toFixed(5)); cikti.kisi.push({ ad: K.ad, c: K.c, boy: K.boy, bacak: +(rest[SIRA.get('Bip01_L_Thigh')].p.distanceTo(rest[SIRA.get('Bip01_L_Calf')].p) + rest[SIRA.get('Bip01_L_Calf')].p.distanceTo(rest[SIRA.get('Bip01_L_Foot')].p)).toFixed(4), p: rest.flatMap((r) => D(r.p.toArray())), q: rest.flatMap((r) => D(r.q.toArray())), lum, yakin: yk, uzak: uz });
  for (const [t, [px, py, s]] of Object.entries(PAY)) if (dok[t]) yama.push({ input: await sharp(dok[t].v, { raw: { width: dok[t].w, height: dok[t].h, channels: 4 } }).resize(s, s, { kernel: 'lanczos3' }).png().toBuffer(), left: hx + px, top: hy + py });
  console.log(K.ad, 'üçgen', T3, 'görünen', JSON.stringify(kis), '→', yk.ucgen, uz.ucgen, 'lum', lum.join(' '), '\n   ', rapor.join(' | '));
}
fs.mkdirSync(path.join(CIK, '512'), { recursive: true }); fs.writeFileSync(path.join(CIK, 'yaya.bin'), Buffer.concat(parcalar)); fs.writeFileSync(path.join(CIK, 'yaya.json'), JSON.stringify(cikti));
const res = await sharp({ create: { width: EN, height: BOY, channels: 4, background: { r: 60, g: 50, b: 45, alpha: 1 } } }).composite(yama.map((y) => ({ ...y, blend: 'source' in y ? 'over' : 'over' }))).png().toBuffer();
// saydam saç resminin alfası korunmalı: composite alfa karıştırır, bu yüzden saydam alan ayrı yazılır
const ham = await sharp(res).ensureAlpha().raw().toBuffer(); for (const y of yama) { const { data, info } = await sharp(y.input).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); for (let j = 0; j < info.height; j++) for (let i = 0; i < info.width; i++) { const s = (j * info.width + i) * 4, d = ((y.top + j) * EN + y.left + i) * 4; for (let e = 0; e < 4; e++) ham[d + e] = data[s + e]; } }
const kay = (k) => sharp(ham, { raw: { width: EN, height: BOY, channels: 4 } }).resize(EN / k, BOY / k).webp({ quality: 84, alphaQuality: 90, exact: true });
await kay(1).toFile(path.join(CIK, 'yaya.webp')); await kay(2).toFile(path.join(CIK, '512/yaya.webp'));
for (const f of ['yaya.json', 'yaya.bin', 'yaya.webp', '512/yaya.webp']) console.log(f, Math.round(fs.statSync(path.join(CIK, f)).size / 1024), 'KB'); console.log('resim', EN, BOY);
