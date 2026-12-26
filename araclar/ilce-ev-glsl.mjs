// Küçük GLSL ES 3.00 denetleyicisi ve işlemcide çalıştırıcısı: gölgelendirici parçasını tarayıcısız sınar.
//  - derle(kaynak, { tanim }) : #if / #ifdef ayıklar, ayrıştırır, TÜR denetler (int/float karışması, tanımsız ad, yanlış vec boyu hata verir).
//  - Dönen nesne: { calistir(dortlu, uniform), dalTurev, dalDoku } : 2×2 piksel birlikte yürür (dFdx/dFdy/fwidth/texture2D gerçek komşu değerle).
//    Türev bir if içinde kalıp komşu piksel o dala girmediyse komşunun değeri "kalıntı" sayılır (GLSL'de tanımsız): dalTurev sayar.
//  - 'flat varying' üçgen boyunca sabittir: duz listesinde döner; koşulu onunla başlayan if dal sayılmaz.
//  - tepeDerle(köşe metni) : bina-cephe.js'in köşeye eklediği kod; varying çıktıları ek.ek_<ad> olur.
// Desteklenen: float/int/bool/vec2-4, fonksiyon, if/else, for, ?:, swizzle (okuma ve yazma), discard, texture2D, textureLod, textureGrad. Matris ve struct yok.
const YERLESIK_YAZI = new Set(['if', 'else', 'for', 'return', 'discard', 'break', 'continue', 'const', 'uniform', 'varying', 'in', 'out', 'inout', 'highp', 'mediump', 'lowp', 'precision', 'struct', 'while', 'do']);
const TUR = new Set(['float', 'int', 'bool', 'void', 'vec2', 'vec3', 'vec4', 'sampler2D']);
const boy = (t) => (t[0] === 'v' && t !== 'void' ? +t[3] : 1);
const vec = (n) => (n === 1 ? 'float' : 'vec' + n);

export function onIsle(s, tanim = {}) {
  const D = new Map(Object.entries(tanim)), cik = [], yig = []; // yig: [etkin mi, bir kolu alındı mı]
  const kosul = (e, l) => { const x = e.replace(/\bdefined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (_, a, b) => (D.has(a ?? b) ? '1' : '0')).replace(/\b[A-Za-z_]\w*\b/g, (w) => (/^\d+$/.test(D.get(w) ?? '') ? D.get(w) : '?')); if (!/^[\d\s()!&|<>=]+$/.test(x)) throw new Error('ön işlemci: ' + l); return !!new Function(`return (${x})`)(); }; // yalnız defined(), sayı ve && || !; başkası hatadır
  for (const satir of s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).split(/\r?\n/)) {
    const l = satir.replace(/\/\/.*$/, ''), m = l.match(/^\s*#\s*(\w+)\s*(.*)$/), acik = yig.every((q) => q[0]);
    if (!m) { cik.push(acik ? l.replace(/\b[A-Za-z_]\w*\b/g, (w) => (D.has(w) && D.get(w) !== '' ? D.get(w) : w)) : ''); continue; }
    const [, k, r] = m; cik.push('');
    const ac = (v) => yig.push([v, v]);
    if (k === 'ifdef') ac(D.has(r.trim())); else if (k === 'ifndef') ac(!D.has(r.trim())); else if (k === 'if') ac(acik && kosul(r, l));
    else if (k === 'elif') { const q = yig.at(-1), ust = yig.slice(0, -1).every((y) => y[0]); q[0] = ust && !q[1] && kosul(r, l); q[1] ||= q[0]; } else if (k === 'else') { const q = yig.at(-1); q[0] = !q[1]; q[1] = true; } else if (k === 'endif') yig.pop();
    else if (k === 'define') { if (acik) { const q = r.match(/^(\w+)\s*(.*)$/); D.set(q[1], q[2].trim()); } } else throw new Error('ön işlemci: ' + l);
  }
  if (yig.length) throw new Error('#endif eksik');
  return cik.join('\n');
}

function sozcukle(s) {
  const L = [], re = /\s+|(\d+\.\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|\d+e[+-]?\d+|\d+)|([A-Za-z_]\w*)|(\+\+|--|\+=|-=|\*=|\/=|==|!=|<=|>=|&&|\|\||[-+*\/<>=!?:;,.(){}\[\]])/gy; let m, i = 0, satir = 1;
  while (i < s.length) { re.lastIndex = i; m = re.exec(s); if (!m) throw new Error(`satır ${satir}: tanınmayan karakter "${s[i]}"`); if (m[1]) L.push({ k: 's', v: m[1], l: satir }); else if (m[2]) L.push({ k: 'a', v: m[2], l: satir }); else if (m[3]) L.push({ k: 'i', v: m[3], l: satir }); satir += (m[0].match(/\n/g) || []).length; i += m[0].length; }
  L.push({ k: 'son', v: '<son>', l: satir }); return L;
}

// ---- çalışma zamanı yardımcıları ----
const V = {};
for (const n of [2, 3, 4]) { const I = [...Array(n).keys()];
  for (const [ad, op] of [['ek', '+'], ['ci', '-'], ['ca', '*'], ['bo', '/']]) {
    V[ad + 'vv' + n] = new Function('a', 'b', `return [${I.map((i) => `a[${i}]${op}b[${i}]`)}]`); V[ad + 'vs' + n] = new Function('a', 'b', `return [${I.map((i) => `a[${i}]${op}b`)}]`); V[ad + 'sv' + n] = new Function('a', 'b', `return [${I.map((i) => `a${op}b[${i}]`)}]`); } }
const h1 = { abs: Math.abs, floor: Math.floor, ceil: Math.ceil, sqrt: Math.sqrt, inversesqrt: (a) => 1 / Math.sqrt(a), sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, exp: Math.exp, exp2: (a) => 2 ** a, log: Math.log, log2: Math.log2, fract: (a) => a - Math.floor(a), sign: (a) => (a > 0 ? 1 : a < 0 ? -1 : a === 0 ? 0 : NaN), saturate: (a) => Math.min(1, Math.max(0, a)), radians: (a) => a * Math.PI / 180 };
const h2 = { min: Math.min, max: Math.max, mod: (a, b) => a - b * Math.floor(a / b), pow: (a, b) => (a < 0 || (a === 0 && b <= 0) ? NaN : a ** b), step: (e, x) => (x < e ? 0 : 1), atan: Math.atan2 };
const ss = (a, b, x) => { if (!(a < b)) KUSUR.add('smoothstep kenarları ters ya da eşit'); const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const KUSUR = new Set();
const H = { isl: 0, dok: 0, sat: {},
  h1, h2, ss, mix: (a, b, t) => a * (1 - t) + b * t, clamp: (x, a, b) => Math.min(b, Math.max(a, x)),
  ha1: (f, a) => a.map(f), ha2: (f, a, b) => a.map((v, i) => f(v, Array.isArray(b) ? b[i] : b)), ha2s: (f, a, b) => b.map((v) => f(a, v)),
  hmix: (a, b, t) => a.map((v, i) => { const k = Array.isArray(t) ? t[i] : t; return v * (1 - k) + b[i] * k; }), hclamp: (x, a, b) => x.map((v, i) => Math.min(Array.isArray(b) ? b[i] : b, Math.max(Array.isArray(a) ? a[i] : a, v))), hss: (a, b, x) => x.map((v, i) => ss(Array.isArray(a) ? a[i] : a, Array.isArray(b) ? b[i] : b, v)),
  dot: (a, b) => { let t = 0; for (let i = 0; i < a.length; i++) t += a[i] * b[i]; return t; }, dot1: (a, b) => a * b, len: (a) => Math.hypot(...a), dist: (a, b) => Math.hypot(...a.map((v, i) => v - b[i])),
  norm: (a) => { let t = 0; for (const v of a) t += v * v; if (t === 0) KUSUR.add('normalize(0)'); const k = 1 / Math.sqrt(t); return a.map((v) => v * k); }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  reflect: (I, N) => { const d = 2 * (I[0] * N[0] + I[1] * N[1] + I[2] * N[2]); return I.map((v, i) => v - d * N[i]); }, yay: (n, v) => Array(n).fill(v), duz: (...L) => L.flat(), yaz: (a, ix, v) => { const o = a.slice(); ix.forEach((k, i) => { o[k] = Array.isArray(v) ? v[i] : v; }); return o; }, esit: (a, b) => (Array.isArray(a) ? a.every((v, i) => v === b[i]) : a === b),
  isnan: (a) => (Array.isArray(a) ? a.some(Number.isNaN) : Number.isNaN(a)), isinf: (a) => (Array.isArray(a) ? a : [a]).some((v) => v === Infinity || v === -Infinity),
};

const SAT = (l, k) => (process.env.SATIR ? `H.sat[${l}]=(H.sat[${l}]||0)+${k};` : ''); // SATIR=1: işlem dökümü satır satır
export function derle(kaynak, { tanim = {} } = {}) {
  const T = sozcukle(onIsle(kaynak, tanim)); let p = 0, yer = 0, dal = 0, isl = 0; const dalTurev = [], dalDoku = [];
  const hata = (m, t = T[p]) => { throw new Error(`GLSL satır ${t.l}: ${m} (yakın: ${T.slice(Math.max(0, p - 4), p + 4).map((q) => q.v).join(' ')})`); };
  const bak = (v) => T[p].v === v && T[p].k !== 's', al = (v) => { if (v !== undefined && T[p].v !== v) hata(`"${v}" bekleniyordu, "${T[p].v}" geldi`); return T[p++]; }, varsa = (v) => (bak(v) ? (p++, true) : false);
  const F = new Map(), kapsam = [new Map()], ara = (a) => { for (let i = kapsam.length - 1; i >= 0; i--) if (kapsam[i].has(a)) return kapsam[i].get(a); return null; };
  let fonk = null; const uni = [], vary = [], govde = [], duz = [];
  const tanimla = (a, t, ek = {}) => { if (kapsam.at(-1).has(a)) hata(`"${a}" aynı kapsamda iki kez tanımlı`); if (F.has(a) && kapsam.length === 1) hata(`"${a}" fonksiyon adı`); const js = '$' + a + (kapsam.length > 1 ? '_' + (yer++) : ''); const o = { t, js, ...ek }; kapsam.at(-1).set(a, o); return o; };
  const ayni = (a, b, m) => { if (a !== b) hata(`${m}: ${a} ile ${b}`); };
  const ikili = (op, a, b) => {
    if ('&&||==!=<=>='.includes(op)) isl++;
    if (op === '&&' || op === '||') { ayni(a.t, 'bool', op); ayni(b.t, 'bool', op); return { t: 'bool', c: `(${a.c}${op}${b.c})` }; }
    if (op === '==' || op === '!=') { ayni(a.t, b.t, op); return { t: 'bool', c: `(${op === '!=' ? '!' : ''}H.esit(${a.c},${b.c}))` }; }
    if ('<><=>='.includes(op)) { ayni(a.t, b.t, op); if (boy(a.t) > 1 || a.t === 'bool') hata('karşılaştırma yalnız float/int'); return { t: 'bool', c: `(${a.c}${op}${b.c})` }; }
    if (a.t === 'bool' || b.t === 'bool') hata('bool ile aritmetik'); if ((a.t === 'int') !== (b.t === 'int')) hata(`int ile float karışık: ${a.t} ${op} ${b.t}`);
    const na = boy(a.t), nb = boy(b.t); if (na > 1 && nb > 1 && na !== nb) hata(`vec boyu: ${a.t} ${op} ${b.t}`);
    if (na === 1 && nb === 1) isl++; if (na === 1 && nb === 1) return { t: a.t, c: a.t === 'int' && op === '/' ? `Math.trunc(${a.c}/${b.c})` : `(${a.c}${op}${op === '-' ? ' ' : ''}${b.c})` };
    isl += Math.max(na, nb); const n = Math.max(na, nb), ad = { '+': 'ek', '-': 'ci', '*': 'ca', '/': 'bo' }[op]; return { t: vec(n), c: `V.${ad}${na > 1 ? 'v' : 's'}${nb > 1 ? 'v' : 's'}${n}(${a.c},${b.c})` };
  };
  const cagri = (ad, A, tk) => {
    const n = A.map((q) => boy(q.t)), C = A.map((q) => q.c), say = (...k) => { if (!k.includes(A.length)) hata(`${ad}: ${A.length} girdi`, tk); }, fl = () => A.forEach((q) => { if (q.t === 'int' || q.t === 'bool' || q.t === 'sampler2D') hata(`${ad}: ${q.t} girdi`, tk); });
    if (/^vec[234]$/.test(ad)) { const N = +ad[3]; if (A.length === 1 && n[0] === 1) return { t: ad, c: `H.yay(${N},${C[0]})` }; const top = n.reduce((x, y) => x + y, 0); if (A.length === 1 && n[0] > N) return { t: ad, c: `${C[0]}.slice(0,${N})` }; if (top !== N) hata(`${ad} için ${top} bileşen`, tk); return { t: ad, c: n.every((q) => q === 1) ? `[${C}]` : `H.duz(${C})` }; }
    if (ad === 'float') { say(1); return { t: 'float', c: A[0].t === 'bool' ? `(${C[0]}?1:0)` : C[0] }; } if (ad === 'int') { say(1); return { t: 'int', c: `Math.trunc(${C[0]})` }; }
    const EN = { mix: 2, clamp: 1, smoothstep: 5, dot: 1, length: 2, distance: 3, normalize: 2, cross: 3, reflect: 3, pow: 4, sin: 4, cos: 4, exp: 4, atan: 8, fwidth: 3 }; if (!F.has(ad) && !/^texture/.test(ad)) isl += (EN[ad] ?? 1) * Math.max(...n);
    if (F.has(ad)) { const f = F.get(ad); if (f.a.length !== A.length) hata(`${ad}: ${A.length} girdi, ${f.a.length} olmalı`, tk); f.a.forEach((t, i) => ayni(A[i].t, t, `${ad} girdi ${i + 1}`)); if (f.gen) { if (dal && f.turev) dalTurev.push(`satır ${tk.l}: ${ad}()`); fonk.gen = true; fonk.turev ||= f.turev; return { t: f.t, c: `(yield* f_${ad}(${C}))` }; } return { t: f.t, c: `f_${ad}(${C})` }; }
    if (ad === 'texture2D' || ad === 'texture') { say(2); ayni(A[0].t, 'sampler2D', ad); ayni(A[1].t, 'vec2', ad); if (dal) dalDoku.push(`satır ${tk.l}`); fonk.gen = true; return { t: 'vec4', c: `(yield [${yer++},${C[1]},3,${C[0]}])` }; }
    if (ad === 'textureGrad') { say(4); ayni(A[0].t, 'sampler2D', ad); for (const q of A.slice(1)) ayni(q.t, 'vec2', ad); return { t: 'vec4', c: `(H.dok++,${C[0]}.al(${C[1]},${C[2]},${C[3]}))` }; }
    if (ad === 'textureLod') { say(3); ayni(A[0].t, 'sampler2D', ad); ayni(A[1].t, 'vec2', ad); ayni(A[2].t, 'float', ad); return { t: 'vec4', c: `(H.dok++,${C[0]}.lod(${C[1]},${C[2]}))` }; } // türevsiz: dalda serbest
    fl();
    if (['dFdx', 'dFdy', 'fwidth'].includes(ad)) { say(1); fonk.gen = true; fonk.turev = true; if (dal) dalTurev.push(`satır ${tk.l}: ${ad}`); return { t: A[0].t, c: `(yield [${yer++},${C[0]},${['dFdx', 'dFdy', 'fwidth'].indexOf(ad)}])` }; }
    if (ad === 'isnan' || ad === 'isinf') { say(1); return { t: 'bool', c: `H.${ad}(${C[0]})` }; }
    if (h1[ad]) { say(1); return { t: A[0].t, c: n[0] === 1 ? `h1.${ad}(${C[0]})` : `H.ha1(h1.${ad},${C[0]})` }; }
    if (h2[ad]) { say(2); if (n[0] === 1 && n[1] === 1) return { t: 'float', c: `h2.${ad}(${C})` }; if (n[0] === n[1] || (n[1] === 1 && ad !== 'pow' && ad !== 'step' && ad !== 'atan')) return { t: A[0].t, c: `H.ha2(h2.${ad},${C})` }; if (ad === 'step' && n[0] === 1) return { t: A[1].t, c: `H.ha2s(h2.step,${C})` }; hata(`${ad}: ${A.map((q) => q.t)}`, tk); }
    if (ad === 'mix') { say(3); ayni(A[0].t, A[1].t, 'mix'); if (n[2] !== 1 && n[2] !== n[0]) hata('mix oranı', tk); return { t: A[0].t, c: n[0] === 1 ? `H.mix(${C})` : `H.hmix(${C})` }; }
    if (ad === 'clamp') { say(3); ayni(A[1].t, A[2].t, 'clamp'); if (n[1] !== 1 && n[1] !== n[0]) hata('clamp sınırı', tk); return { t: A[0].t, c: n[0] === 1 ? `H.clamp(${C})` : `H.hclamp(${C})` }; }
    if (ad === 'smoothstep') { say(3); ayni(A[0].t, A[1].t, 'smoothstep'); if (n[0] !== 1 && n[0] !== n[2]) hata('smoothstep', tk); return { t: A[2].t, c: n[2] === 1 ? `H.ss(${C})` : `H.hss(${C})` }; }
    if (ad === 'dot') { say(2); ayni(A[0].t, A[1].t, 'dot'); return { t: 'float', c: n[0] === 1 ? `H.dot1(${C})` : `H.dot(${C})` }; }
    if (ad === 'length') { say(1); return { t: 'float', c: n[0] === 1 ? `Math.abs(${C})` : `H.len(${C})` }; } if (ad === 'distance') { say(2); ayni(A[0].t, A[1].t, ad); return { t: 'float', c: `H.dist(${C})` }; }
    if (ad === 'normalize') { say(1); return { t: A[0].t, c: `H.norm(${C})` }; } if (ad === 'cross') { say(2); ayni(A[0].t, 'vec3', ad); ayni(A[1].t, 'vec3', ad); return { t: 'vec3', c: `H.cross(${C})` }; } if (ad === 'reflect') { say(2); ayni(A[0].t, 'vec3', ad); ayni(A[1].t, 'vec3', ad); return { t: 'vec3', c: `H.reflect(${C})` }; }
    hata(`bilinmeyen fonksiyon "${ad}"`, tk);
  };
  const SW = 'xyzwrgbastpq', swiz = (s) => [...s].map((c) => { const i = SW.indexOf(c); return i < 0 ? -1 : i % 4; });
  const birincil = () => {
    const t = al(); let e;
    if (t.k === 's') e = { t: /[.e]/.test(t.v) ? 'float' : 'int', c: t.v.replace(/\.$/, '.0') };
    else if (t.v === '(') { e = ifade(); al(')'); e = { t: e.t, c: `(${e.c})` }; }
    else if (t.k === 'a') { if (t.v === 'true' || t.v === 'false') e = { t: 'bool', c: t.v }; else if (bak('(')) { al('('); const A = []; if (!bak(')')) do A.push(ifade()); while (varsa(',')); al(')'); e = cagri(t.v, A, t); } else { const d = ara(t.v); if (!d) hata(`tanımsız ad "${t.v}"`, t); e = { t: d.t, c: d.js, ad: t.v }; } }
    else hata(`beklenmeyen "${t.v}"`, t);
    while (bak('.')) { al('.'); const s = al().v, ix = swiz(s), n = boy(e.t); if (n === 1 || ix.some((i) => i < 0 || i >= n)) hata(`.${s} yok: ${e.t}`); e = { t: vec(ix.length), c: ix.length === 1 ? `${e.c}[${ix[0]}]` : `H.sw(${e.c},${JSON.stringify(ix)})`, kok: e.ad, ix }; }
    return e;
  };
  const tekli = () => { if (varsa('-')) { const e = tekli(); return { t: e.t, c: boy(e.t) === 1 ? `(-${e.c})` : `V.casv${boy(e.t)}(-1,${e.c})` }; } if (varsa('+')) return tekli(); if (varsa('!')) { const e = tekli(); ayni(e.t, 'bool', '!'); return { t: 'bool', c: `(!${e.c})` }; } return birincil(); };
  const ON = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/']];
  const kat = (k) => { if (k === ON.length) return tekli(); let a = kat(k + 1); while (T[p].k === 'i' && ON[k].includes(T[p].v)) { const op = al().v; a = ikili(op, a, kat(k + 1)); } return a; };
  const ifade = () => { const a = kat(0); if (!varsa('?')) return a; ayni(a.t, 'bool', '?:'); const x = ifade(); al(':'); const y = ifade(); ayni(x.t, y.t, '?:'); return { t: x.t, c: `(${a.c}?${x.c}:${y.c})` }; };
  const atama = () => { // ad (.swizzle) op ifade
    const t = al(), d = ara(t.v); if (!d) hata(`tanımsız ad "${t.v}"`, t); if (d.sabit) hata(`"${t.v}" yazılamaz`, t); let ix = null; if (varsa('.')) { ix = swiz(al().v); if (ix.some((i) => i < 0 || i >= boy(d.t))) hata('swizzle'); }
    if (varsa('++')) return `${d.js}++`; const op = al().v, hedef = { t: ix ? vec(ix.length) : d.t, c: ix ? (ix.length === 1 ? `${d.js}[${ix[0]}]` : `H.sw(${d.js},${JSON.stringify(ix)})`) : d.js }; let e = ifade(); if (op !== '=') { if (!/^[-+*/]=$/.test(op)) hata(`atama "${op}"`); e = ikili(op[0], hedef, e); } ayni(hedef.t, e.t, `${t.v} ${op}`); return ix ? `${d.js}=H.yaz(${d.js},${JSON.stringify(ix)},${e.c})` : `${d.js}=${e.c}`;
  };
  const bildirim = () => { while (['const', 'highp', 'mediump', 'lowp'].includes(T[p].v)) p++; const t = al().v; if (!TUR.has(t)) hata(`tür "${t}"`); const L = []; do { const a = al(); if (a.k !== 'a' || YERLESIK_YAZI.has(a.v) || TUR.has(a.v)) hata(`ad "${a.v}"`, a); let e = null; if (varsa('=')) { e = ifade(); ayni(t, e.t, `${a.v} =`); } const d = tanimla(a.v, t); L.push(`${d.js}=${e ? e.c : boy(t) > 1 ? `H.yay(${boy(t)},NaN)` : t === 'bool' ? 'false' : 'NaN'}`); } while (varsa(',')); return 'let ' + L.join(','); };
  const blok = () => { kapsam.push(new Map()); let c = '{'; if (varsa('{')) { while (!bak('}')) c += deyim(); al('}'); } else c += deyim(); kapsam.pop(); return c + '}'; };
  const deyim = () => { if (/^(if|for|\{|;)$/.test(T[p].v)) return deyim1(); const i0 = isl, l = T[p].l, c = deyim1(), k = isl - i0; return k ? `H.isl+=${k};${SAT(l, k)}${c}` : c; };
  const deyim1 = () => {
    if (varsa(';')) return ''; if (bak('{')) return blok();
    if (varsa('if')) { al('('); const i0 = isl, l0 = T[p].l, e = ifade(), kos = isl - i0; ayni(e.t, 'bool', 'if'); al(')'); const sabit = (duz.length ? new RegExp(`^\\(*\\$(cTip|duvar|cK|${duz.join('|')})(_|\\b|\\[)`) : /^\(*\$(vMapUv|cU|cTip|duvar|cK)(_|\b|\[)/).test(e.c); if (!sabit) dal++; let c = `H.isl+=${kos + 1};${SAT(l0, kos + 1)}if(${e.c})${blok()}`; if (varsa('else')) c += ` else ${bak('if') ? `{${deyim()}}` : blok()}`; if (!sabit) dal--; return c; } // cU.x, cTip, cK: üçgen boyunca sabit
    if (varsa('for')) { al('('); kapsam.push(new Map()); const a = bildirim(); al(';'); const b = ifade(); al(';'); const q = atama(); al(')'); const g = blok(); kapsam.pop(); return `for(${a};${b.c};${q})${g}`; }
    if (varsa('return')) { if (varsa(';')) return 'return;'; const e = ifade(); ayni(e.t, fonk.t, 'return'); al(';'); return `return ${e.c};`; }
    if (varsa('discard')) { al(';'); return 'return "at";'; } if (varsa('break')) { al(';'); return 'break;'; }
    const c = TUR.has(T[p].v) && T[p + 1].v !== '(' || T[p].v === 'const' ? bildirim() : atama(); al(';'); return c + ';';
  };
  while (T[p].k !== 'son') {
    if (varsa(';')) continue; if (varsa('precision')) { al(); al(); al(';'); continue; }
    const flat = varsa('flat'); if (flat && !bak('varying')) hata('"flat" yalnız varying önünde'); const nit = ['uniform', 'varying', 'in', 'const'].includes(T[p].v) ? al().v : ''; if (['highp', 'mediump', 'lowp'].includes(T[p].v)) p++;
    const t = al().v; if (!TUR.has(t)) hata(`tür "${t}"`); const a = al();
    if (varsa('(')) {
      fonk = { t, a: [], gen: false, turev: false }; kapsam.push(new Map()); const P = []; if (!bak(')')) do { while (['const', 'in', 'highp'].includes(T[p].v)) p++; const pt = al().v; if (!TUR.has(pt)) hata(`tür "${pt}"`); const d = tanimla(al().v, pt); fonk.a.push(pt); P.push(d.js); } while (varsa(',')); al(')');
      const f = fonk; al('{'); let c = ''; while (!bak('}')) c += deyim(); al('}'); kapsam.pop(); if (F.has(a.v)) hata(`"${a.v}" iki kez tanımlı`); F.set(a.v, f); govde.push(`function${f.gen ? '*' : ''} f_${a.v}(${P}){${c}}`);
    } else if (nit === 'const') { al('='); const e = ifade(); ayni(t, e.t, a.v); const d = tanimla(a.v, t, { sabit: true }); govde.push(`const ${d.js}=${e.c};`); al(';'); }
    else { const d = tanimla(a.v, t, { sabit: nit === 'uniform' || nit === 'varying' }); if (flat) duz.push(a.v); (nit === 'uniform' ? uni : nit === 'varying' ? vary : (govde.push(`let ${d.js}=H.yay(${boy(t)},0);`), [])).push([a.v, d.js, t]); al(';'); }
  }
  H.sw = (a, ix) => ix.map((i) => a[i]);
  if (!F.has('main')) throw new Error('main yok');
  // her piksel için ayrı kapanış: uniform'lar ortak, varying'ler girdi; main bitince gl_FragColor döner
  const kaynakJs = `${uni.map(([a, j]) => `const ${j}=U.${a};`).join('')} return function*(G){${vary.map(([a, j]) => `const ${j}=G.${a};`).join('')} const $gl_FragColor0=null; ${govde.filter((g) => !g.startsWith('function* f_main') && !g.startsWith('function f_main')).join('\n')}\n${govde.find((g) => g.includes(' f_main('))}\n const r=yield* f_main(); return r==="at"?null:{ renk:${ara('gl_FragColor')?.js ?? 'null'}, ek:{${[...kapsam[0].keys()].filter((k) => k.startsWith('ek_')).map((k) => `${k}:${kapsam[0].get(k).js}`)}} };}`;
  let uret = null, U0 = null; const F0 = new Function('H', 'V', 'h1', 'h2', 'U', kaynakJs);
  // dortlu: [sol üst, sağ üst, sol alt, sağ alt] varying nesneleri; kalinti: dala girmeyen komşunun değeri
  const calistir = (dortlu, U, { kalinti = NaN, say = null } = {}) => {
    if (U !== U0) { uret = F0(H, V, h1, h2, U); U0 = U; }
    const G = dortlu.map((g) => uret(g)), S = G.map((g) => g.next());
    for (;;) {
      let en = Infinity; for (const s of S) if (!s.done && s.value[0] < en) en = s.value[0]; if (en === Infinity) break;
      const etkin = S.map((s) => !s.done && s.value[0] === en), D = S.map((s, i) => (etkin[i] ? s.value[1] : null)); let bozuk = false;
      const fark = (i, k) => { const a = D[i], b = D[k]; if (b === null) { bozuk = true; return Array.isArray(a) ? a.map(() => kalinti) : kalinti; } return Array.isArray(a) ? a.map((v, q) => (k > i ? b[q] - v : v - b[q])) : k > i ? b - a : a - b; };
      const SON = S.slice();
      for (let i = 0; i < 4; i++) { if (!etkin[i]) continue; const tur = SON[i].value[2], x = i ^ 1, y = i ^ 2; let r;
        if (tur === 3) H.dok++; if (tur === 0) r = fark(i, x); else if (tur === 1) r = fark(i, y); else { const a = fark(i, x), b = fark(i, y); if (tur === 2) r = Array.isArray(a) ? a.map((v, q) => Math.abs(v) + Math.abs(b[q])) : Math.abs(a) + Math.abs(b); else r = SON[i].value[3].al(D[i], a, b); }
        S[i] = G[i].next(r); }
      if (bozuk && say) say.karma++;
    }
    return S.map((s) => s.value);
  };
  return { calistir, dalTurev, dalDoku, duz, js: kaynakJs, sayac: H }; // sayac.isl: skaler işlem, sayac.dok: doku okuması (sıfırla, çalıştır, oku)
}

// bina-cephe.js'in köşe gölgelendiricisine eklediği kod (cTepe ve öncesi). Girdiler: iP dünya konumu, iN normal, iK uv, iC renk, iE aCep; renk: cTepe'nin sonucu.
// Bütün varying'ler (duz: 'flat' olanlar) ek.ek_<ad> olarak döner. govde: main'e eklenen satırlar da olduğu gibi yürür; metin beklenenden başkaysa hata verir.
export function tepeDerle(kose, { tanim = {}, govde = false } = {}) {
  if (!kose.includes('cTepe(')) return null; const cik = [], duz = []; let [ust, alt] = kose.split('#include <begin_vertex>');
  ust = ust.replace(/^\s*#include.*$/gm, '').replace(/\battribute \w+ \w+;/g, '').replace(/\b(flat )?varying (\w+) (\w+);/g, (_, f, t, a) => { cik.push(a); if (f) duz.push(a); return `${t} ${a};`; });
  let ana = 'gl_FragColor = vec4(cTepe(iP, iN, iK, iC), 1.0);';
  if (govde) { const deg = (a, b) => { if (!alt?.includes(a)) throw new Error('köşe metni değişmiş, bulunamadı: ' + a); alt = alt.replaceAll(a, b); }; deg('normalize(mat3(modelMatrix) * objectNormal)', 'iN'); deg('(modelMatrix * vec4(transformed, 1.0)).xyz', 'iP'); deg('aCep', 'iE');
    ust += '\nvec3 vColor; vec2 vMapUv;'; cik.push('vMapUv'); ana = `vColor = iC; vMapUv = iK;\n${alt.replace(/\buv\b/g, 'iK')}\ngl_FragColor = vec4(vColor, 1.0);`; }
  const ad = new RegExp(`\\b(${[...new Set([...cik, 'vColor'])].join('|')})\\b`, 'g');
  return Object.assign(derle(`${ust}\nvarying vec3 iP; varying vec3 iN; varying vec2 iK; varying vec3 iC; varying vec4 iE; vec4 gl_FragColor;\nvoid main() {\n${ana}\n}`.replace(ad, 'ek_$1'), { tanim }), { cik: [...new Set(cik)], duz });
}

// RGBA8 / float doku örnekleyicisi (döşenir, doğrusal + mip; en yakın: yalnız float tablo)
export function dokuYap(veri, en, boyu, { yakin = false } = {}) {
  if (yakin) return { al: ([u]) => { const i = Math.min(en - 1, Math.max(0, Math.floor(u * en))) * 4; return [veri[i], veri[i + 1], veri[i + 2], veri[i + 3]]; } };
  const M = [{ n: en, m: boyu, d: Float32Array.from(veri, (v) => v / 255) }];
  while (M.at(-1).n > 1) { const a = M.at(-1), n = a.n >> 1, m = a.m >> 1, d = new Float32Array(n * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) for (let k = 0; k < 4; k++) d[(y * n + x) * 4 + k] = (a.d[(2 * y * a.n + 2 * x) * 4 + k] + a.d[(2 * y * a.n + 2 * x + 1) * 4 + k] + a.d[((2 * y + 1) * a.n + 2 * x) * 4 + k] + a.d[((2 * y + 1) * a.n + 2 * x + 1) * 4 + k]) / 4; M.push({ n, m, d }); }
  const bir = (L, u, v, o, w) => { const fx = u * L.n - 0.5, fy = v * L.m - 0.5, x = Math.floor(fx), y = Math.floor(fy), a = fx - x, b = fy - y, X0 = ((x % L.n) + L.n) % L.n, X1 = (X0 + 1) % L.n, Y0 = ((y % L.m) + L.m) % L.m, Y1 = (Y0 + 1) % L.m, d = L.d; for (let k = 0; k < 4; k++) o[k] += w * ((d[(Y0 * L.n + X0) * 4 + k] * (1 - a) + d[(Y0 * L.n + X1) * 4 + k] * a) * (1 - b) + (d[(Y1 * L.n + X0) * 4 + k] * (1 - a) + d[(Y1 * L.n + X1) * 4 + k] * a) * b); };
  const lod = ([u, v], l0) => { const l = Math.min(M.length - 1, Math.max(0, l0)), i = Math.floor(l), f = l - i, o = [0, 0, 0, 0]; bir(M[i], u, v, o, 1 - f); if (f > 0) bir(M[Math.min(i + 1, M.length - 1)], u, v, o, f); return o; };
  return { lod, al: ([u, v], dx, dy) => { const r = Math.max(Math.hypot(dx[0] * en, dx[1] * boyu), Math.hypot(dy[0] * en, dy[1] * boyu)), l = Math.min(M.length - 1, Math.max(0, Number.isFinite(r) && r > 0 ? Math.log2(r) - 0.6 : 0)), i = Math.floor(l), f = l - i, o = [0, 0, 0, 0]; bir(M[i], u, v, o, 1 - f); if (f > 0) bir(M[Math.min(i + 1, M.length - 1)], u, v, o, f); return o; } };
}
