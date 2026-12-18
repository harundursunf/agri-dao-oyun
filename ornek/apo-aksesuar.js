// Apo (çay ocağı) için GLB karaktere kodla eklenen yöresel ayrıntılar: kasket, kır pala bıyık, kırlaşmış saç.
// MakeHuman CC0 paketinde bıyık ve kasket yok. Parçalar karakterin bekleme duruşunda, göz ve saç ağlarının (iskelet
// uygulanmış) sınır kutularına göre dünyada yerleştirilir, sonra baş kemiğine bağlanır (attach: dünya konumu korunur;
// baş döndükçe birlikte döner). Model +Z'ye bakar.
//   apoAksesuar({ THREE, model, bas, mobil, kazak })   → { kasket, biyik }
//   kazak: giysi siyah kazak + koyu pantolon olur (kazaklı model male_casualsuit02; göğüsteki logo ve kol şeritleri kaybolur)
export function apoAksesuar({ THREE, model, bas, mobil = false, kazak = true }) {
  model.updateMatrixWorld(true);
  const kutu = (adDeseni) => {
    const k = new THREE.Box3();
    model.traverse((o) => {
      if (!o.isMesh || !adDeseni.test(o.name)) return;
      if (o.isSkinnedMesh) { o.computeBoundingBox(); k.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
      else { o.geometry.computeBoundingBox(); k.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
    });
    return k;
  };
  const sacK = kutu(/^sac$/i), gozK = kutu(/goz/i);
  const basP = bas.getWorldPosition(new THREE.Vector3());
  const goz = gozK.isEmpty() ? basP.clone().add(new THREE.Vector3(0, 0.09, 0.08)) : gozK.getCenter(new THREE.Vector3());
  const ortaX = goz.x;
  const olcek = new THREE.Vector3(); model.getWorldScale(olcek);
  const s = olcek.y || 1;
  // yüzün orta hattı (deri ağı, iskelet uygulanmış): 2 mm'lik dilimlerde en öndeki z → burun ucu, burun altı, ağız çizgisi
  const profil = new Map(), _p = new THREE.Vector3(), yuzNokta = [];
  model.traverse((o) => {
    if (!o.isMesh || !/^govde$/i.test(o.name)) return;
    const n = o.geometry.attributes.position.count;
    for (let i = 0; i < n; i++) {
      o.getVertexPosition(i, _p).applyMatrix4(o.matrixWorld);
      if (Math.abs(_p.x - ortaX) < 0.05 * s && _p.y > goz.y - 0.11 * s && _p.y < goz.y - 0.02 * s && _p.z > goz.z - 0.04 * s) yuzNokta.push(_p.x, _p.y, _p.z);
      if (Math.abs(_p.x - ortaX) > 0.007 * s || _p.y < goz.y - 0.13 * s || _p.y > goz.y + 0.02 * s) continue;
      const d = Math.round((_p.y - goz.y) / (0.002 * s));
      if (!profil.has(d) || profil.get(d) < _p.z) profil.set(d, _p.z);
    }
  });
  const yuzZ = (x, y) => { // yüzün (x, y) noktasındaki önü: yakın köşelerin ağırlıklı en önü
    let en = -Infinity, r = 0.006 * s;
    for (let k = 0; k < 3 && en === -Infinity; k++, r *= 1.8)
      for (let i = 0; i < yuzNokta.length; i += 3) if (Math.abs(yuzNokta[i] - x) < r && Math.abs(yuzNokta[i + 1] - y) < r && yuzNokta[i + 2] > en) en = yuzNokta[i + 2];
    return en === -Infinity ? goz.z + 0.02 * s : en;
  };
  const zAt = (dy) => { // göz merkezine göre dy (m) yüksekliğinde yüzün önü
    const d = Math.round(dy / (0.002 * s));
    for (let k = 0; k < 4; k++) for (const e of [d + k, d - k]) if (profil.has(e)) return profil.get(e);
    return goz.z + 0.02 * s;
  };
  let burunY = -0.045 * s, burunZ = -Infinity;
  for (let dy = -0.075 * s; dy <= -0.015 * s; dy += 0.002 * s) { const z = zAt(dy); if (z > burunZ) { burunZ = z; burunY = dy; } }
  let altY = burunY - 0.012 * s, altZ = Infinity; // burun altı: burun ucunun altındaki en geri nokta (3 cm içinde)
  for (let dy = burunY - 0.004 * s; dy >= burunY - 0.03 * s; dy -= 0.002 * s) { const z = zAt(dy); if (z < altZ) { altZ = z; altY = dy; } }
  const tepe = sacK.isEmpty() ? goz.y + 0.12 * s : sacK.max.y;
  const sacGen = sacK.isEmpty() ? 0.16 * s : sacK.max.x - sacK.min.x, sacDer = sacK.isEmpty() ? 0.2 * s : sacK.max.z - sacK.min.z;
  const sacOrtaZ = sacK.isEmpty() ? goz.z - 0.08 * s : (sacK.min.z + sacK.max.z) / 2;

  // ---- deri: üretimde koyu saç deriye de işlenmiş (saç arasından görünmesin diye). Saç kırlaşınca kulağın üstünde koyu leke
  //      kalıyordu: koyu izler kulakta ten rengine, başın kalanında kır saça çevrilir (köşe özniteliği apoBolge: 1 kulak, 0,5 baş)
  model.traverse((o) => {
    if (!o.isMesh || !/^govde$/i.test(o.name)) return;
    const g = o.geometry, n = g.attributes.position.count, bolge = new Float32Array(n), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld);
      const dx = Math.abs(v.x - ortaX), dy = v.y - goz.y, dz = v.z - goz.z;
      if (dy > -0.06 * s && dy < 0.04 * s && dx > 0.058 * s && dz < -0.04 * s && dz > -0.15 * s) bolge[i] = 1; // kulak ve çevresi
      else if (dy > 0.03 * s || (dy > -0.06 * s && dz < -0.04 * s)) bolge[i] = 0.5;                       // saçlı deri, ense, favori
    }
    g.setAttribute('apoBolge', new THREE.BufferAttribute(bolge, 1));
    const m = o.material.clone();
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float apoBolge;\nvarying float vApoBolge;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvApoBolge = apoBolge;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vApoBolge;')
        .replace('#include <map_fragment>', `#include <map_fragment>
        if (vApoBolge > 0.25) {
          float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          float koyu = smoothstep(0.13, 0.03, l);                      // doğrusal uzayda: saç izi koyu, ten açık
          vec3 ten = vec3(0.40, 0.195, 0.108), kir = vec3(0.30, 0.29, 0.28); // ten: kulak memesi ve yanakla ölçülerek eşlendi
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(kir, ten, step(0.75, vApoBolge)), koyu);
        }`);
    };
    m.customProgramCacheKey = () => 'apo-deri';
    o.material = m;
  });

  // ---- giysi: siyah kazak (üst gövde) + koyu pantolon; kıvrım gölgeleri dokudan, renk ve logo değil ----
  if (kazak) model.traverse((o) => {
    if (!o.isMesh || !/^giysi$/i.test(o.name) || !o.isSkinnedMesh) return;
    const g = o.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const ustKemik = o.skeleton.bones.map((b) => /^(spine_0[23]|neck|clavicle|upperarm|lowerarm|hand|head)/.test(b.name));
    const ust = new Float32Array(si.count);
    for (let i = 0; i < si.count; i++) {
      let t = 0;
      if (ustKemik[si.getX(i)]) t += sw.getX(i); if (ustKemik[si.getY(i)]) t += sw.getY(i);
      if (ustKemik[si.getZ(i)]) t += sw.getZ(i); if (ustKemik[si.getW(i)]) t += sw.getW(i);
      ust[i] = t;
    }
    g.setAttribute('apoUst', new THREE.BufferAttribute(ust, 1));
    const m = o.material.clone();
    m.roughness = 0.95;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float apoUst;\nvarying float vApoUst;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvApoUst = apoUst;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vApoUst;')
        .replace('#include <map_fragment>', `#include <map_fragment>
        { float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          float d = clamp(l / 0.09, 0.55, 1.35);                          // kıvrım ve gölge izi (logo ve şerit bastırılır)
          vec3 kazakR = vec3(0.018, 0.018, 0.02), pantolon = vec3(0.045, 0.04, 0.036);
          diffuseColor.rgb = mix(pantolon, kazakR, smoothstep(0.35, 0.65, vApoUst)) * mix(1.0, d, 0.45); }`);
    };
    m.customProgramCacheKey = () => 'apo-kazak';
    o.material = m;
  });

  // ---- saç: kır (tuz biber); saç dokusu koyu, renk karıştırılarak açılır ----
  model.traverse((o) => {
    if (!o.isMesh || !/^sac$/i.test(o.name)) return;
    const m = o.material.clone();
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float l = dot(diffuseColor.rgb, vec3(0.333)); vec3 gri = vec3(l) * 0.55 + vec3(0.30, 0.295, 0.29);
          diffuseColor.rgb = mix(diffuseColor.rgb, gri, 0.72); }`);
    };
    m.customProgramCacheKey = () => 'apo-sac-kir';
    o.material = m;
  });

  // ---- doku: yün tüvit (kasket) ----
  const tuvit = (() => {
    const c = document.createElement('canvas'); c.width = c.height = mobil ? 64 : 128;
    const x = c.getContext('2d'), n = c.width;
    x.fillStyle = '#4a3f35'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < n * 5; i++) { // balıksırtı izlenimi: çapraz kısa lifler
      const px = Math.random() * n, py = Math.random() * n, yon = (Math.floor(py / 6) % 2) ? 1 : -1, a = 0.08 + Math.random() * 0.12;
      x.strokeStyle = Math.random() < 0.5 ? `rgba(120,104,86,${a})` : `rgba(28,22,18,${a})`;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + 3 * yon, py + 3); x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
    return t;
  })();
  const kumas = new THREE.MeshStandardMaterial({ color: '#ffffff', map: tuvit, roughness: 0.95 });

  // ---- kasket: saçın üstünü örten, önü alçalan yassı tepe + kısa siper (kafa ölçüsü saç ağından) ----
  const kasket = new THREE.Group(); kasket.name = 'apo_kasket';
  const rx = sacGen / 2 + 0.007 * s, rz = sacDer / 2 + 0.006 * s;
  // bant kaşların ~5 cm üstünde; tepe saçın en üstünü 1 cm aşar. Kasket biçimi: arkası ve ortası yüksek, ön paneli sipere
  // doğru alçalıp öne taşar (yassı "ördek burnu"); beyzbol şapkası gibi yuvarlak kubbe değil
  const bantY = goz.y + 0.058 * s, H = Math.max(0.06 * s, tepe + 0.012 * s - bantY);
  const tepeG = new THREE.SphereGeometry(1, mobil ? 18 : 32, mobil ? 8 : 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
  // kafanın kasket altındaki yüksekliği (kasket yereli, 1 cm'lik ızgara): saç ve kafa derisi. Kasketin önü basık; saçın ve kafanın
  // en yüksek yeri öndeki eğimin altında kalmazsa tepeden saç çıkıyordu → o noktada kasket kafanın en az 6 mm üstüne çıkar
  const kasketKonum = new THREE.Vector3(ortaX, bantY, sacOrtaZ + 0.006 * s), kasketTers = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.06);
  const izgara = new Map(), hucre = 0.01 * s, _k = new THREE.Vector3();
  model.traverse((o) => {
    if (!o.isMesh || !/^(sac|govde)$/i.test(o.name)) return;
    const n = o.geometry.attributes.position.count;
    for (let i = 0; i < n; i++) {
      o.getVertexPosition(i, _k).applyMatrix4(o.matrixWorld);
      if (_k.y < bantY - 0.01 * s) continue;
      _k.sub(kasketKonum).applyQuaternion(kasketTers);
      const a = `${Math.round(_k.x / hucre)},${Math.round(_k.z / hucre)}`;
      if (!izgara.has(a) || izgara.get(a) < _k.y) izgara.set(a, _k.y);
    }
  });
  const kafaY = (x, z) => { let en = -Infinity; const i0 = Math.round(x / hucre), j0 = Math.round(z / hucre);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const v = izgara.get(`${i},${j}`); if (v !== undefined && v > en) en = v; }
    return en; };
  {
    const p = tepeG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), on = Math.max(0, vz);
      const ust = Math.pow(Math.max(0, vy), 0.55); // tepe düzleşir (yuvarlak kubbe değil)
      const h = H * (1 - on * 0.62);                // önde alçalır
      const X = vx * rx * (1 + on * 0.06), Z = vz * (vz > 0 ? rz * (1.08 + on * 0.14) : rz);
      let Y = ust * h;
      if (vy > 0.15) { const k = kafaY(X, Z); if (Number.isFinite(k)) Y = Math.max(Y, k + 0.006 * s); } // kenar banda bağlı kalır
      p.setXYZ(i, X, Y, Z);
    }
    tepeG.computeVertexNormals();
  }
  const tepeM = new THREE.Mesh(tepeG, kumas); tepeM.castShadow = !mobil; kasket.add(tepeM);
  const bant = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.014 * s, mobil ? 18 : 32, 1, true), kumas);
  bant.scale.set(rx * 1.005, 1, rz * 1.005); bant.position.y = -0.005 * s; kasket.add(bant);
  // tepe ile bandın arasındaki dikiş: ince koyu çizgi (kasketin üst paneli ile yan parçası)
  const dikis = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0016 * s, 4, mobil ? 18 : 32), new THREE.MeshStandardMaterial({ color: '#2a221c', roughness: 1 }));
  dikis.rotation.x = Math.PI / 2; dikis.scale.set(rx * 1.004, rz * 1.004, 1); dikis.position.y = 0.002 * s; kasket.add(dikis);
  const siperS = new THREE.Shape();
  siperS.moveTo(-rx * 0.78, 0);
  siperS.absellipse(0, 0, rx * 0.74, 0.03 * s, Math.PI, 0, true);
  siperS.lineTo(-rx * 0.78, 0);
  const siper = new THREE.Mesh(new THREE.ExtrudeGeometry(siperS, { depth: 0.004 * s, bevelEnabled: true, bevelThickness: 0.0015 * s, bevelSize: 0.0015 * s, bevelSegments: 1, curveSegments: mobil ? 8 : 16 }), kumas);
  siper.rotation.x = Math.PI / 2 + 0.3; siper.position.set(0, -0.004 * s, rz * 1.02); kasket.add(siper);
  kasket.position.set(ortaX, bantY, sacOrtaZ + 0.006 * s);
  kasket.rotation.x = 0.06;
  (model.parent ?? model).add(kasket); kasket.updateMatrixWorld(true); bas.attach(kasket);

  // ---- bıyık: kır pala bıyık. Tek parça kalın plaka (silüet), her köşesi yüzün yüzeyine oturtulur; kıl dokulu ----
  const kil = (() => {
    const c = document.createElement('canvas'); c.width = mobil ? 64 : 128; c.height = mobil ? 32 : 64;
    const x = c.getContext('2d'), w = c.width, h = c.height;
    x.fillStyle = '#76706a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w * 9; i++) { // kıllar: ortadan dışa ve aşağı taranmış, kır ve koyu karışık
      const px = Math.random() * w, py = Math.random() * h, yan = px < w / 2 ? -1 : 1, boy = 4 + Math.random() * 7;
      const g = Math.random(); x.strokeStyle = g < 0.4 ? `rgba(150,145,138,${0.2 + Math.random() * 0.2})` : g < 0.8 ? `rgba(84,78,72,${0.18 + Math.random() * 0.22})` : `rgba(122,116,109,0.35)`;
      x.lineWidth = 0.5 + Math.random() * 0.4;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + yan * boy * 0.45, py + boy); x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const G = 0.064 * s, Y = 0.04 * s; // dokunun kapladığı alan (m)
  kil.repeat.set(1 / G, 1 / Y); kil.offset.set(0.5, 0.75);
  const biyikM = new THREE.MeshStandardMaterial({ color: '#d8d4ce', map: kil, roughness: 1, envMapIntensity: 0.25 });
  const S2 = (u, v) => new THREE.Vector2(u * s, v * s);
  const sil = new THREE.Shape();
  sil.moveTo(0, 0.0045 * s);
  sil.bezierCurveTo(0.010 * s, 0.0065 * s, 0.022 * s, 0.004 * s, 0.028 * s, -0.004 * s);    // üst kenar: burun altından köşeye
  sil.bezierCurveTo(0.032 * s, -0.011 * s, 0.032 * s, -0.019 * s, 0.028 * s, -0.023 * s);  // dış uç aşağı sarkar
  sil.bezierCurveTo(0.024 * s, -0.021 * s, 0.021 * s, -0.014 * s, 0.014 * s, -0.0105 * s);  // uçun iç kenarı
  sil.bezierCurveTo(0.008 * s, -0.0078 * s, 0.003 * s, -0.0078 * s, 0, -0.0065 * s);           // alt kenar (dudak üstü)
  sil.bezierCurveTo(-0.003 * s, -0.0078 * s, -0.008 * s, -0.0078 * s, -0.014 * s, -0.0105 * s);
  sil.bezierCurveTo(-0.021 * s, -0.014 * s, -0.024 * s, -0.021 * s, -0.028 * s, -0.023 * s);
  sil.bezierCurveTo(-0.032 * s, -0.019 * s, -0.032 * s, -0.011 * s, -0.028 * s, -0.004 * s);
  sil.bezierCurveTo(-0.022 * s, 0.004 * s, -0.010 * s, 0.0065 * s, 0, 0.0045 * s);
  void S2;
  const kal = 0.0042 * s;
  const bg = new THREE.ExtrudeGeometry(sil, { depth: kal, bevelEnabled: true, bevelThickness: 0.0016 * s, bevelSize: 0.0012 * s, bevelSegments: 2, curveSegments: mobil ? 6 : 12 });
  // yüze oturt: her köşe (u, v) yüzün o noktasının önüne; kalınlık yüzden dışa. Ortası biraz daha kabarık
  const by = altY + 0.0015 * s, ox = ortaX, oy = goz.y + by;
  const ucgen = []; // [ax, ay, az, bx, by, bz, cx, cy, cz] … ağız çevresinde, öne bakan
  model.traverse((o) => {
    if (!o.isMesh || !/^govde$/i.test(o.name)) return;
    const g = o.geometry, idx = g.index, n = g.attributes.position.count, P = new Float32Array(n * 3), v = new THREE.Vector3();
    const icinde = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
      icinde[i] = Math.abs(v.x - ox) < 0.05 * s && v.y > oy - 0.045 * s && v.y < oy + 0.02 * s && v.z > goz.z - 0.06 * s ? 1 : 0;
    }
    const say = idx ? idx.count : n;
    for (let t = 0; t < say; t += 3) {
      const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2;
      if (!icinde[a] && !icinde[b] && !icinde[c]) continue;
      ucgen.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2], P[c * 3], P[c * 3 + 1], P[c * 3 + 2]);
    }
  });
  const yuzey = (x, y) => { // (x, y)'den -z yönünde inen ışının deriye ilk değdiği z (önden izdüşüm; en öndeki üçgen)
    let en = -Infinity;
    for (let i = 0; i < ucgen.length; i += 9) {
      const ax = ucgen[i], ay = ucgen[i + 1], bx = ucgen[i + 3], bY = ucgen[i + 4], cx = ucgen[i + 6], cy = ucgen[i + 7];
      const d = (bY - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-12) continue;
      const l1 = ((bY - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
      const z = l1 * ucgen[i + 2] + l2 * ucgen[i + 5] + l3 * ucgen[i + 8];
      if (z > en) en = z;
    }
    return en === -Infinity ? yuzZ(x, y) : en;
  };
  { const p = bg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), d = p.getZ(i) + 0.0016 * s; // 0 … kal + 2·bevel
      const x = ox + u, y = oy + v, kabar = 1 + 0.35 * Math.max(0, 1 - Math.abs(u) / (0.03 * s));
      // deri üçgenlerine önden izdüşümle tam oturur (seyrek köşe örneğiyle ağız köşesinde bir yanda derinin altına girip
      // kopuk görünüyor, öbür yanda havada kalıyordu). Deriden 0,7 mm dışarıda başlar
      p.setXYZ(i, x, y, yuzey(x, y) + 0.0007 * s + d * kabar);
    }
    // normaller tek yöne (öne ve hafif yukarı): eğilmiş ekstrüzyonun yan yüzleri buruşuk folyo gibi parlıyordu
    const nn = new Float32Array(p.count * 3), nv = new THREE.Vector3(0, 0.38, 0.92).normalize();
    for (let i = 0; i < p.count; i++) nn.set([nv.x, nv.y, nv.z], i * 3);
    bg.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); }
  // yan yüzler düz kır (ekstrüzyonun yan dokusu çizgili görünüyordu)
  const biyik = new THREE.Mesh(bg, [biyikM, new THREE.MeshStandardMaterial({ color: '#6c6761', roughness: 1, envMapIntensity: 0.25 })]); biyik.name = 'apo_biyik'; biyik.castShadow = !mobil;
  (model.parent ?? model).add(biyik); biyik.updateMatrixWorld(true); bas.attach(biyik);

  return { kasket, biyik };
}
