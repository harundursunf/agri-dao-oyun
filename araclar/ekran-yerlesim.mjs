// Telefon ekranının yerleşim denetimi (tarayıcısız, ~1 sn). Kutular gerçek CSS'ten hesaplanır: index.html, ekran-*.css, mobil.css
// ve oyun betiklerinin sayfaya eklediği üsluplar (av.js, tarla.js, binek.js, harita-tema.js, navigasyon.js, sofor.js, meslek-ortak.js).
// Yalnız öğe ağacı (AGAC) elle yazılıdır; yazı genişliği Barlow yazı tipinin kendi ölçüsünden.
//   node araclar/ekran-yerlesim.mjs                  bütün ekranlar ve kipler: çakışma, 44 px'ten küçük dokunma alanı, taşma, başparmak altındaki bilgi
//   node araclar/ekran-yerlesim.mjs 667x375 arac     bir ekran, bir kip: bütün kutular
//   node araclar/ekran-yerlesim.mjs 844x331,47,47,21      listede olmayan ekran (ölçü, isteğe bağlı sol, sağ, alt çentik payı)
//   node araclar/ekran-yerlesim.mjs --eski           gece işinden önceki yerleşim (dosyalar 9d7259c kaydından okunur)
//   node araclar/ekran-yerlesim.mjs dokun            dokunmatik.js: sahte DOM'da basılı kalma, bırakma, çok parmak denemesi
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('..', import.meta.url)), ORNEK = KOK + 'ornek/';
const ARG = process.argv.slice(2), ESKI = ARG.includes('--eski');
const ESKI_KAYIT = '9d7259c'; // gece işinden önceki son kayıt
const OKUNAN = new Map(), oku = (ad) => { let v = OKUNAN.get(ad); if (v === undefined) OKUNAN.set(ad, (v = dosyaOku(ad))); return v; };
const dosyaOku = (ad) => { if (ESKI) { try { return execFileSync('git', ['-C', KOK, 'show', `${ESKI_KAYIT}:ornek/${ad}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } } return existsSync(ORNEK + ad) ? readFileSync(ORNEK + ad, 'utf8') : ''; };

// ---------------- CSS okuma ----------------
function kuralOku(css, W, H, sira) {
  const cikti = []; css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const gez = (m) => {
    let i = 0;
    while (i < m.length) {
      const a = m.indexOf('{', i); if (a < 0) break;
      const bas = m.slice(i, a).trim(); let d = 1, j = a + 1;
      while (j < m.length && d) { if (m[j] === '{') d++; else if (m[j] === '}') d--; j++; }
      const ic = m.slice(a + 1, j - 1); i = j;
      if (/^@media/.test(bas)) { if (ortam(bas, W, H)) gez(ic); continue; }
      if (/^@supports/.test(bas)) { gez(ic); continue; }
      if (bas.startsWith('@')) continue;
      const bild = [];
      for (const q of ic.match(/(?:[^;"'(]|"[^"]*"|'[^']*'|\((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\))+/g) ?? []) {
        const n = q.indexOf(':'); if (n < 0) continue;
        let v = q.slice(n + 1).trim(); const on = /!important$/.test(v); if (on) v = v.replace(/\s*!important$/, '');
        const ad = q.slice(0, n).trim(); if (ad) bild.push([ad, v, on]);
      }
      for (const s of bas.split(/,(?![^(]*\))/)) cikti.push({ s: secici(s.trim()), bild, sira: sira.n++ });
    }
  };
  gez(css); return cikti;
}
const ortam = (t, W, H) => t.split(',').some((q) => [...q.matchAll(/\((max|min)-(width|height):\s*([\d.]+)px\)/g)].every(([, y, e, v]) => { const g = e === 'width' ? W : H; return y === 'max' ? g <= +v : g >= +v; }) && !/pointer:\s*fine|prefers-reduced/.test(q) && (!/orientation:/.test(q) || /orientation:\s*portrait/.test(q) === H > W)); // virgül: ya da
function secici(s) {
  let sonra = null; s = s.replace(/::?(before|after)$/, (_, a) => { sonra = a; return ''; });
  const parca = []; let oz = [0, 0, 0], bag = ' ';
  for (const t of s.replace(/\s*>\s*/g, ' > ').split(/\s+/).filter(Boolean)) {
    if (t === '>') { bag = '>'; continue; }
    const p = { bag, id: null, sinif: [], etiket: null, oznit: [], degil: [], icinde: [], yok: false };
    let u = t.replace(/:not\(((?:[^()]|\([^()]*\))*)\)/g, (_, ic) => { p.degil.push(secici(ic)); return ''; }).replace(/:has\(([^()]*)\)/g, (_, ic) => { p.icinde.push(secici(ic)); return ''; });
    u = u.replace(/\[([\w-]+)(?:(\$?)="?([^"\]]*)"?)?\]/g, (_, a, son, v) => { p.oznit.push([a, v, son]); oz[1]++; return ''; });
    if (/:/.test(u)) { if (!/^:root$/.test(u)) p.yok = true; else { p.etiket = 'html'; oz[1]++; } u = u.replace(/:.*$/, ''); }
    for (const m of u.matchAll(/([#.]?)([\w-]+)/g)) { if (m[1] === '#') { p.id = m[2]; oz[0]++; } else if (m[1] === '.') { p.sinif.push(m[2]); oz[1]++; } else { p.etiket = m[2]; oz[2]++; } }
    for (const d of [...p.degil, ...p.icinde]) oz = oz.map((v, i) => v + d.oz[i]);
    parca.push(p); bag = ' ';
  }
  return { parca, oz, sonra };
}
const tekUyar = (p, e) => !p.yok && (!p.id || p.id === e.id) && (!p.etiket || p.etiket === e.etiket) && p.sinif.every((c) => e.sinif.includes(c)) && p.oznit.every(([a, v, son]) => { const d = a === 'id' ? e.id || undefined : e.oznit?.[a]; return d !== undefined && (v === undefined || (son ? d.endsWith(v) : d === v)); }) && p.degil.every((d) => !uyar(d, e)) && p.icinde.every((d) => altta(d, e));
const altta = (d, e) => e.cocuk.some((c) => uyar(d, c) || altta(d, c)); // :has()
function uyar(s, e, i = s.parca.length - 1) {
  if (i < 0) return true; if (!e || !tekUyar(s.parca[i], e)) return false;
  if (i === 0) return true;
  if (s.parca[i].bag === '>') return uyar(s, e.ust, i - 1);
  for (let u = e.ust; u; u = u.ust) if (uyar(s, u, i - 1)) return true;
  return false;
}
const dort = (v) => { const p = v.match(/(?:[^\s(]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))+/g) ?? ['0']; return [p[0], p[1] ?? p[0], p[2] ?? p[0], p[3] ?? p[1] ?? p[0]]; };
const YON = ['top', 'right', 'bottom', 'left'];
function yay(m, ad, v) { // kısa yazımları aç
  if (ad === 'inset') dort(v).forEach((q, i) => { m[YON[i]] = q; });
  else if (ad === 'padding' || ad === 'margin') dort(v).forEach((q, i) => { m[ad + '-' + YON[i]] = q; });
  else if (ad === 'border') m['border-width'] = v === '0' || v === 'none' ? '0px' : (v.match(/[\d.]+px/) ?? ['0px'])[0];
  else if (/^border-(top|right|bottom|left)$/.test(ad)) m[ad + '-width'] = v === '0' || v === 'none' ? '0px' : (v.match(/[\d.]+px/) ?? ['0px'])[0];
  else if (ad === 'gap') { const p = v.split(/\s+/); m['row-gap'] = p[0]; m['column-gap'] = p[1] ?? p[0]; }
  else if (ad === 'font') { const q = v.match(/^(?:(\d{3}|bold|normal)\s+)?((?:clamp|calc|min|max)\([^)]*\)|[\d.]+px)(?:\s*\/\s*([\d.]+))?\s+(.+)$/); if (q) { m['font-weight'] = q[1] ?? '400'; m['font-size'] = q[2]; m['line-height'] = q[3] ?? 'normal'; m['font-family'] = q[4]; } }
  else m[ad] = v;
}

// ---------------- yazı genişliği (TTF: cmap + hmtx) ----------------
const yaziTipi = (ad) => {
  const b = readFileSync(ORNEK + 'yazi/' + ad + '.ttf'), T = {};
  for (let i = 0, n = b.readUInt16BE(4); i < n; i++) { const o = 12 + i * 16; T[b.toString('latin1', o, o + 4)] = b.readUInt32BE(o + 8); }
  const birim = b.readUInt16BE(T.head + 18), nH = b.readUInt16BE(T.hhea + 34), cm = T.cmap; let f4 = 0;
  for (let i = 0, n = b.readUInt16BE(cm + 2); i < n; i++) { const o = cm + b.readUInt32BE(cm + 8 + i * 8); if (b.readUInt16BE(o) === 4) f4 = o; }
  const sc = b.readUInt16BE(f4 + 6) / 2;
  const glif = (c) => { for (let i = 0; i < sc; i++) { const son = b.readUInt16BE(f4 + 14 + i * 2); if (c > son) continue; const bas = b.readUInt16BE(f4 + 16 + sc * 2 + i * 2); if (c < bas) return 0; const d = b.readUInt16BE(f4 + 16 + sc * 4 + i * 2), ro = f4 + 16 + sc * 6 + i * 2, r = b.readUInt16BE(ro); return r ? (b.readUInt16BE(ro + r + (c - bas) * 2) + d) & 65535 : (c + d) & 65535; } return 0; };
  const kasa = new Map();
  return (c) => { let v = kasa.get(c); if (v === undefined) { const g = Math.min(glif(c), nH - 1); v = b.readUInt16BE(T.hmtx + g * 4) / birim; kasa.set(c, v); } return v; };
};
const TIP = {}; const tip = (ad) => (TIP[ad] ??= yaziTipi(ad));

// kurallar, uyacağı öğenin anahtarına (#kimlik, .sınıf, etiket) göre ayrılır: her öğe için bütün üslup taranmaz
const dizinle = (kurallar) => { const m = new Map(); for (const k of kurallar) { const p = k.s.parca.at(-1); if (!p || p.yok) continue; const a = p.id ? '#' + p.id : p.sinif.length ? '.' + p.sinif[0] : p.etiket ?? '*'; m.has(a) ? m.get(a).push(k) : m.set(a, [k]); } return m; };

// ---------------- yerleşim ----------------
function Yerlesim(kurallar, W, H, cent) {
  const stil = new Map(), dizin = (kurallar.dizin ??= dizinle(kurallar));
  const st = (e, sonra = null) => {
    const an = sonra ? e.id + '|' + sonra : e; let m = stil.get(an); if (m) return m;
    if (sonra) { m = (e._s ??= {})[sonra]; if (m) return m; }
    const l = [];
    for (const a of ['#' + e.id, ...e.sinif.map((c) => '.' + c), e.etiket, '*']) for (const k of dizin.get(a) ?? []) if (k.s.sonra === sonra && uyar(k.s, e)) for (const [ad, v, on] of k.bild) l.push([on ? 1 : 0, ...k.s.oz, k.sira, ad, v]);
    if (!sonra && e.satirIci) for (const [ad, v] of Object.entries(e.satirIci)) l.push([0, 9, 9, 9, 1e9, ad.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), String(v)]);
    l.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3] || a[4] - b[4]);
    m = {}; for (const q of l) yay(m, q[5], q[6]);
    if (sonra) (e._s ??= {})[sonra] = m; else stil.set(e, m);
    return m;
  };
  const kalit = (e, ad) => { for (let u = e; u; u = u.ust) { const v = st(u)[ad]; if (v !== undefined && v !== 'inherit') return v; } return undefined; };
  const cozVar = (e, v) => {
    for (let n = 0; n < 12 && /var\(/.test(v); n++) v = v.replace(/var\((--[\w-]+)(?:,((?:[^()]|\((?:[^()]|\([^()]*\))*\))*))?\)/, (_, ad, yedek) => kalit(e, ad) ?? (yedek ?? '0px').trim());
    return v.replace(/env\(safe-area-inset-(\w+)(?:,[^)]*)?\)/g, (_, y) => cent[y] + 'px');
  };
  const px = (e, v, taban = 0) => {
    if (v === undefined || v === 'auto' || v === 'none' || v === 'normal' || v === 'max-content' || v === 'fit-content') return null;
    v = cozVar(e, String(v)); if (v === 'auto' || v === 'none') return null;
    const ifade = v.replace(/\bcalc\(/g, '(').replace(/\b(min|max)\(/g, 'Math.$1(').replace(/\bclamp\(/g, 'KIS(')
      .replace(/(\d*\.?\d+)(px|d?vh|d?vw|svh|lvh|em|ch|%)/g, (_, n, b) => `(${n}*${b === 'px' ? 1 : b === 'ch' ? olcYazi(e, '0') : /vh/.test(b) ? H / 100 : /vw/.test(b) ? W / 100 : b === 'em' ? boy(e) : taban / 100})`);
    try { const r = Function('KIS', 'return ' + ifade)((a, b, c) => Math.max(a, Math.min(b, c))); return Number.isFinite(r) ? r : null; } catch { throw new Error('CSS değeri okunamadı: ' + v); }
  };
  const boy = (e) => { for (let u = e; u; u = u.ust) { const v = st(u)['font-size']; if (v !== undefined) return px(u.ust ?? u, v) ?? 13; } return 13; };
  const olcYazi = (e, yazi) => {
    const f = boy(e), aile = cozVar(e, kalit(e, 'font-family') ?? '').split(',')[0].replace(/['"]/g, ''), kal = +(kalit(e, 'font-weight') === 'bold' ? 700 : kalit(e, 'font-weight') ?? 500) || 500;
    const dosya = aile === 'Barlow C' ? 'BarlowCondensed-Bold' : kal >= 700 ? 'BarlowSemiCondensed-Bold' : kal >= 600 ? 'BarlowSemiCondensed-SemiBold' : 'BarlowSemiCondensed-Medium';
    const carp = /Barlow/.test(aile) ? 1 : 1.12, ha = px(e, kalit(e, 'letter-spacing')) ?? 0; // sistem yazısı Barlow'dan geniş
    const t = kalit(e, 'text-transform') === 'uppercase' ? yazi.toLocaleUpperCase('tr') : yazi;
    let w = 0; for (const c of t) w += tip(dosya)(c.codePointAt(0)) * f * carp + ha; return w;
  };
  const gorunur = (e) => { if (e.kosul === false) return false; for (let u = e; u; u = u.ust) if (st(u).display === 'none' || (u !== e && u.kosul === false)) return false; return kalit(e, 'visibility') !== 'hidden'; };
  const ac = (L) => L.flatMap((c) => (c.kosul !== false && st(c).display === 'contents' ? ac(c.cocuk) : [c])); // display: contents: kutunun yerini çocukları alır
  const akis = (e) => ac(e.cocuk).filter((c) => c.kosul !== false && st(c).display !== 'none' && !/absolute|fixed/.test(st(c).position ?? ''));
  const kenar = (e, y) => (px(e, st(e)['padding-' + y]) ?? (e.etiket === 'button' ? 1 : 0)) + (px(e, st(e)['border-' + y + '-width'] ?? st(e)['border-width']) ?? (e.etiket === 'button' ? 2 : 0));
  const kis = (e, v, a, ub) => { const en = px(e, st(e)['max-' + a], ub), ek = px(e, st(e)['min-' + a], ub); if (en !== null) v = Math.min(v, en); if (ek !== null) v = Math.max(v, ek); return v; };
  // kenarlık kutusunun boyu; genis: kullanılabilir en, zorla: ızgara/iki kenardan gelen en
  function olcu(e, genis, zorla = null, uH = H) {
    const yk = kenar(e, 'left') + kenar(e, 'right'), dk = kenar(e, 'top') + kenar(e, 'bottom');
    let w = px(e, st(e).width, genis) ?? (e.ic ? e.ic[0] : null) ?? zorla;
    if (w === null) w = Math.min(genis, icerik(e, Math.max(0, kis(e, genis, 'width', genis) - yk)).w + yk);
    w = kis(e, w, 'width', genis);
    const y = icerik(e, w - yk);
    let h = px(e, st(e).height, uH) ?? (e.ic ? e.ic[1] : null) ?? y.h + dk;
    h = kis(e, h, 'height', uH); return { w, h, y };
  }
  const izgaraSay = (v) => (v ?? '').replace(/minmax\(0(?:px)?,\s*1fr\)/g, '1fr').replace(/repeat\((\d+),\s*([^)]+)\)/g, (_, n, t) => Array(+n).fill(t).join(' ')).split(/\s+/).filter(Boolean);
  function icerik(e, genis) {
    const c = akis(e), s = st(e), yer = new Map();
    if (!c.length) {
      if (e.yazi === undefined) return { w: 0, h: 0, yer };
      const lh = kalit(e, 'line-height'), satir = (lh && lh !== 'normal' ? +cozVar(e, lh) || 1.2 : 1.2) * boy(e);
      const satirlar = e.yazi.split('\n').map((t) => olcYazi(e, t)), en = Math.max(...satirlar), dar = kalit(e, 'white-space') === 'nowrap';
      const n = dar ? satirlar.length : satirlar.reduce((t, w) => t + Math.max(1, Math.ceil((w - 0.01) / Math.max(20, genis))), 0), enCok = +(s['-webkit-line-clamp'] ?? 99);
      return { w: Math.min(en, dar ? 1e9 : genis), h: Math.min(n, enCok) * satir, yer };
    }
    const rg = px(e, s['row-gap']) ?? 0, cg = px(e, s['column-gap']) ?? 0;
    if (/flex/.test(s.display ?? '')) {
      const sutun = /column/.test(s['flex-direction'] ?? ''), hiza = s['align-items'] ?? 'stretch';
      const uzat = sutun && hiza === 'stretch' && (px(e, s.width) !== null || e._stretch);
      const l = c.map((q) => [q, olcu(q, genis, uzat ? genis : null)]).sort((a, b) => (+(st(a[0]).order ?? 0)) - (+(st(b[0]).order ?? 0)));
      const satirlar = [[]]; let x = 0;
      for (const q of l) { if (!sutun && /^wrap/.test(s['flex-wrap'] ?? '') && x > 0 && x + q[1].w > genis + 0.01) { satirlar.push([]); x = 0; } satirlar.at(-1).push(q); x += q[1].w + cg; }
      if (sutun) { const en = Math.max(...l.map((q) => q[1].w)); let y = 0; const W2 = px(e, s.width) !== null || e._stretch ? genis : en; for (const [q, o] of l) { yer.set(q, { x: /end/.test(hiza) ? W2 - o.w : hiza === 'center' ? (W2 - o.w) / 2 : 0, y, w: o.w, h: o.h, o }); y += o.h + rg; } return { w: en, h: y - rg, yer }; }
      let y = 0, en = 0;
      for (const sr of satirlar) {
        const b = Math.max(...sr.map((q) => q[1].h)), top = sr.reduce((t, q) => t + q[1].w + cg, -cg); en = Math.max(en, top);
        const sabit = px(e, s.height); const B = sabit !== null && satirlar.length === 1 ? sabit - kenar(e, 'top') - kenar(e, 'bottom') : b;
        let px0 = /center/.test(s['justify-content'] ?? '') && genis < 1e8 && px(e, s.width) !== null ? (genis - top) / 2 : 0;
        const ara = /space-between/.test(s['justify-content'] ?? '') && sr.length > 1 && genis < 1e6 && px(e, s.width) !== null ? Math.max(0, genis - top) / (sr.length - 1) : 0;
        for (const [q, o] of sr) { yer.set(q, { x: px0, y: y + (/end/.test(hiza) ? B - o.h : hiza === 'center' ? (B - o.h) / 2 : 0), w: o.w, h: o.h, o }); px0 += o.w + cg + ara; }
        y += B + rg;
      }
      return { w: en, h: y - rg, yer };
    }
    if (s.display === 'grid') {
      const kol = izgaraSay(cozVar(e, s['grid-template-columns'] ?? '')), sat = izgaraSay(cozVar(e, s['grid-template-rows'] ?? '')), dolu = new Set(), P = [];
      const oku2 = (v) => { if (!v || v === 'auto') return [null, 1]; const [a, b] = v.split('/').map((t) => t.trim()); const sp = (t) => +(t?.match(/span\s+(\d+)/)?.[1] ?? 0); return sp(a) ? [null, sp(a)] : [+a || null, sp(b) || (b && +b ? +b - +a : 1)]; };
      const sutunAkis = /column/.test(s['grid-auto-flow'] ?? '');
      const kapla = (r, k, rs, ks, yap) => { for (let i = 0; i < rs; i++) for (let j = 0; j < ks; j++) { const a = (r + i) + ',' + (k + j); if (yap) dolu.add(a); else if (dolu.has(a)) return false; } return true; };
      const l = c.map((q) => { const a = st(q)['grid-area']; const [r, rs] = oku2(a ? a.split('/')[0] : st(q)['grid-row']), [k, ks] = oku2(a ? (a.split('/')[1] ?? a.split('/')[0]) : st(q)['grid-column']); return { q, r, rs, k, ks, sira: +(st(q).order ?? 0) }; }).sort((a, b) => a.sira - b.sira);
      for (const o of l) if (o.r && o.k) { kapla(o.r, o.k, o.rs, o.ks, true); P.push(o); }
      let ir = 1, ik = 1; // kendiliğinden yerleştirme imleci (seyrek)
      for (const o of l) {
        if (o.r && o.k) continue;
        if (sutunAkis) {
          const enCok = Math.max(1, sat.length);
          if (o.r) { if (o.r < ir) ik++; ir = o.r; while (!kapla(ir, ik, o.rs, o.ks)) ik++; }
          else while (!(ir + o.rs - 1 <= enCok && kapla(ir, ik, o.rs, o.ks))) { ir++; if (ir > enCok) { ir = 1; ik++; } }
        } else {
          const enCok = Math.max(1, kol.length);
          if (o.k) { if (o.k < ik) ir++; ik = o.k; while (!kapla(ir, ik, o.rs, o.ks)) ir++; }
          else while (!(ik + o.ks - 1 <= enCok && kapla(ir, ik, o.rs, o.ks))) { ik++; if (ik > enCok) { ik = 1; ir++; } }
        }
        o.r = ir; o.k = ik; kapla(ir, ik, o.rs, o.ks, true); P.push(o);
      }
      const nk = Math.max(kol.length, ...P.map((o) => o.k + o.ks - 1)), nr = Math.max(sat.length, ...P.map((o) => o.r + o.rs - 1));
      const G = Array(nk).fill(0), Y = Array(nr).fill(0);
      for (let i = 0; i < nk; i++) { const t = kol[i] ?? 'auto'; if (/^[\d.]+px$/.test(t)) G[i] = parseFloat(t); }
      const sabitK = (i) => /px$/.test(kol[i] ?? '');
      for (const o of P) o.o = olcu(o.q, genis);
      for (const o of [...P].sort((a, b) => a.ks - b.ks)) { const ks = [...Array(o.ks).keys()].map((i) => o.k - 1 + i), var_ = ks.filter((i) => !sabitK(i)); const eksik = o.o.w - ks.reduce((t, i) => t + G[i], 0) - (o.ks - 1) * cg; if (eksik > 0 && var_.length) for (const i of var_) G[i] += eksik / var_.length; }
      const fr = kol.map((t, i) => (/fr$/.test(t) ? i : -1)).filter((i) => i >= 0);
      if (fr.length && (px(e, s.width) !== null || e._stretch)) { const kalan = genis - G.reduce((t, v, i) => t + (fr.includes(i) ? 0 : v), 0) - (nk - 1) * cg; for (const i of fr) G[i] = kalan / fr.length; }
      else if (fr.length) { const b = Math.max(...fr.map((i) => G[i])); for (const i of fr) G[i] = b; }
      { let fazla = G.reduce((t, v) => t + v, 0) + (nk - 1) * cg - genis; if (fazla > 0.5 && genis < 1e5) for (const i of [...G.keys()].filter((i) => !sabitK(i)).sort((a, b) => G[b] - G[a])) { const k = Math.min(fazla, Math.max(0, G[i] - 40)); G[i] -= k; fazla -= k; if (fazla <= 0) break; } }
      for (const o of P) { const alan = [...Array(o.ks).keys()].reduce((t, i) => t + G[o.k - 1 + i], 0) + (o.ks - 1) * cg; o.alan = alan; const js = st(o.q)['justify-self'] ?? s['justify-items'] ?? 'stretch'; o.js = js; o.o = olcu(o.q, alan, js === 'stretch' ? alan : null); }
      for (const o of [...P].sort((a, b) => a.rs - b.rs)) { const eksik = o.o.h - [...Array(o.rs).keys()].reduce((t, i) => t + Y[o.r - 1 + i], 0) - (o.rs - 1) * rg; if (eksik > 0) Y[o.r - 1 + o.rs - 1] += eksik; }
      const kx = (i) => G.slice(0, i).reduce((t, v) => t + v + cg, 0), ky = (i) => Y.slice(0, i).reduce((t, v) => t + v + rg, 0);
      for (const o of P) { const ah = [...Array(o.rs).keys()].reduce((t, i) => t + Y[o.r - 1 + i], 0) + (o.rs - 1) * rg, as = st(o.q)['align-self'] ?? s['align-items'] ?? 'stretch'; yer.set(o.q, { x: kx(o.k - 1) + (/end/.test(o.js) ? o.alan - o.o.w : o.js === 'center' ? (o.alan - o.o.w) / 2 : 0), y: ky(o.r - 1) + (/end/.test(as) ? ah - o.o.h : as === 'center' ? (ah - o.o.h) / 2 : 0), w: o.o.w, h: o.o.h, o: o.o }); }
      return { w: kx(nk) - cg, h: ky(nr) - rg, yer };
    }
    let y = 0, en = 0; for (const q of c) { const o = olcu(q, genis); yer.set(q, { x: 0, y, w: o.w, h: o.h, o }); y += o.h + (px(q, st(q)['margin-bottom']) ?? 0) + (px(q, st(q)['margin-top']) ?? 0); en = Math.max(en, o.w); }
    return { w: en, h: y, yer };
  }
  const kutu = new Map(), EKRAN = { x: 0, y: 0, w: W, h: H };
  const donustur = (e, b) => { const t = cozVar(e, st(e).transform ?? '').match(/translate(X|Y)?\(([^)]*)\)/); if (!t) return; const p = t[2].split(',').map((q) => q.trim()); if (t[1] !== 'Y') b.x += px(e, p[0], b.w) ?? 0; const yv = t[1] === 'Y' ? p[0] : t[1] ? null : p[1]; if (yv) b.y += px(e, yv, b.h) ?? 0; };
  function yerlestir(e, tasiyan) { // tasiyan: en yakın konumlu atanın kutusu
    if (e.kosul === false || st(e).display === 'none') return;
    const s = st(e), p = s.position ?? 'static'; let b = kutu.get(e), y = b?.y2;
    if (/absolute|fixed/.test(p) || !e.ust) {
      const c = p === 'fixed' || !e.ust ? EKRAN : tasiyan, L = px(e, s.left, c.w), R = px(e, s.right, c.w), T = px(e, s.top, c.h), B = px(e, s.bottom, c.h);
      const iki = L !== null && R !== null && px(e, s.width, c.w) === null; if (iki) e._stretch = true;
      const o = olcu(e, iki ? c.w - L - R : c.w - (L ?? 0) - (R ?? 0), iki ? c.w - L - R : null, c.h);
      if (T !== null && B !== null && px(e, s.height, c.h) === null) o.h = kis(e, c.h - T - B, 'height', c.h);
      b = { x: c.x + (L ?? (R !== null ? c.w - R - o.w : 0)), y: c.y + (T ?? (B !== null ? c.h - B - o.h : 0)), w: o.w, h: o.h }; if (iki && s['margin-left'] === 'auto' && s['margin-right'] === 'auto') b.x += Math.max(0, c.w - L - R - o.w) / 2; y = o.y; donustur(e, b); kutu.set(e, b);
    }
    if (!b) return;
    const tas = p !== 'static' || !e.ust ? b : tasiyan, ox = b.x + kenar(e, 'left'), oy = b.y + kenar(e, 'top');
    y = icerik(e, b.w - kenar(e, 'left') - kenar(e, 'right'));
    for (const q of ac(e.cocuk)) { const o = y.yer.get(q); if (o) kutu.set(q, { x: ox + o.x, y: oy + o.y, w: o.w, h: o.h }); yerlestir(q, tas); }
  }
  // dokunma alanı: görünen kutu + ::before/::after ile genişletme (pointer-events: none değilse)
  const dokunma = (e) => {
    const b = kutu.get(e), r = { ...b };
    for (const q of ['before', 'after']) { const s = st(e, q); if (!s.content || s.position !== 'absolute' || s['pointer-events'] === 'none') continue; const [L, R, T, B] = ['left', 'right', 'top', 'bottom'].map((y, i) => px(e, s[y], i < 2 ? b.w : b.h) ?? 0); const x1 = Math.min(r.x, b.x + L), y1 = Math.min(r.y, b.y + T), x2 = Math.max(r.x + r.w, b.x + b.w - R), y2 = Math.max(r.y + r.h, b.y + b.h - B); Object.assign(r, { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }); }
    return r;
  };
  // düğmenin içine sığmayan yazı (px): kesilmesi üslupta istenmişse (overflow: hidden + ellipsis) sayılmaz
  const sigmaz = (e) => {
    const b = kutu.get(e), ic = e.cocuk.find((c) => c.yazi !== undefined) ?? e; if (ic.yazi === undefined || /fr\)/.test(st(e)['grid-template-columns'] ?? '') || (ESKI && st(ic)['text-overflow'] === 'ellipsis')) return 0;
    const enCok = +(st(ic)['-webkit-line-clamp'] ?? 0);
    if (enCok && kalit(ic, 'white-space') === 'normal') { // sözcük sözcük satıra dizilir; fazla satır ya da düğmeden uzun yazı taşmadır
      const en = b.w - kenar(e, 'left') - kenar(e, 'right'), lh = +cozVar(ic, kalit(ic, 'line-height') ?? '1.2') || 1.2; let satir = '', n = 1, tas = 0;
      for (const k of ic.yazi.split(' ')) { const y = satir ? satir + ' ' + k : k; if (satir && olcYazi(ic, y) > en) { n++; satir = k; } else satir = y; tas = Math.max(tas, olcYazi(ic, satir) - en); }
      return Math.max(tas, n > enCok ? (n - enCok) * 100 : 0, n * lh * boy(ic) - (b.h - 4));
    }
    return icerik(e, 1e6).w - (b.w - kenar(e, 'left') - kenar(e, 'right'));
  };
  return { yerlestir, kutu, gorunur, dokunma, st, sigmaz };
}

// ---------------- öğe ağacı: tur dok (dokunulur) · bilgi (yalnız okunur) · yok (kap, sayılmaz) ----------------
const E = (ad, o = {}, ...cocuk) => { const m = ad.match(/^(\w+)?(?:#([\w-]+))?((?:\.[\w-]+)*)$/); return { etiket: m[1] ?? 'div', id: m[2] ?? '', sinif: m[3].split('.').filter(Boolean), tur: 'yok', ...o, cocuk }; };
const SVG = () => E('svg'), YZ = (t) => E('span', { yazi: t });
const D = (ad, ...c) => E('button' + ad, { tur: 'dok' }, ...c), DY = (ad, yazi, o = {}) => E('button' + ad, { tur: 'dok', yazi, ...o });
const satirIci = (dosya, desen) => { const q = oku(dosya).match(desen); return q ? Function('return (' + q[1] + ')')() : {}; };
// iş makinesi ve 4x4 düğmelerinin yazıları index.html'den okunur
const makineYazi = (m) => [...(oku('index.html').split(`class="dokGrup" data-makine="${m}"`)[1] ?? '').split('</div>')[0].matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((q) => q[1]);
// o.ekran: Ayarlar'dan seçilen sürüş ekranı (araba, sade, buyuk) · o.durgun: araç duruyor (inme kapısı ve görevi bırakma düğmesi çıkar)
function agac(kip, o) {
  const surus = kip === 'arac' || kip === 'arazi' || kip === 'minibus', aracli = surus || kip === 'santiye', kart = !ESKI && /#seKart/.test(oku('ekran-surus.css'));
  const ekran = surus && !ESKI ? o.ekran ?? 'araba' : '', durgun = o.durgun ?? !!(o.yola || o.eylem), yigin = surus ? !!o.yola + !!o.eylem + !!o.vinc : 0, cikis = aracli && !o.eylem;
  const grup = (m) => E('.dokGrup', { oznit: { 'data-makine': m }, satirIci: { display: o.makine === m ? 'grid' : 'none' } }, ...makineYazi(m).map((t) => DY('', t, m === 'arazi' ? { satirIci: { gridColumn: 'span 2' } } : {})));
  const tam = o.eylem ?? (aracli ? 'Araçtan in' : 'Hanı incele'), uzun = !ESKI && tam.length > 18, eylemYazi = ESKI && tam.length > 18 ? tam.slice(0, 17) + '…' : tam;
  const g = E('#dokunmatik', { satirIci: { display: 'block' } },
    E('#dokJoy', { tur: 'dok' }), E('#dokDireksiyon', { tur: 'dok' }),
    E('#dokPedal', {}, D('#dokFren.pedal', E('i'), YZ('Fren')), D('#dokGaz.pedal', E('i'), YZ('Gaz'))),
    E('#dokSag', {},
      DY('#dokVinc', 'Vinç: basılı tut', { kosul: !!o.vinc }),
      D('#dokEylem.hazir' + (uzun ? '.uzun' : '') + (ESKI ? '' : cikis ? '.cikis' : '.ozel'), ...(cikis ? [SVG()] : []), YZ(eylemYazi)), D('#dokKamera', SVG()), D('#dokElFreni', SVG()),
      D('#dokKos', SVG(), ...(ESKI ? [YZ('Koş')] : [])), D('#dokZipla', SVG(), ...(ESKI ? [YZ('Zıpla')] : [])),
      ...(ESKI ? [] : [DY('.boks', 'Sol', { oznit: { 'data-dok-tik': 'KeyU' } }), DY('.boks', 'Gard', { oznit: { 'data-dok': 'KeyI' } }), DY('.boks', 'Sağ', { oznit: { 'data-dok-tik': 'KeyO' } }), DY('#dokTekme.boks', 'Tekme', { oznit: { 'data-dok-tik': 'KeyY' } })]),
      ...(ESKI ? [] : [D('#dokYola', SVG(), YZ('Yola dön')), D('#dokBrulor', SVG(), YZ('Brülör'))].map((e) => (e.id === 'dokYola' ? { ...e, kosul: !!o.yola } : e)))),
    E('#dokMakine', {}, ...['yukleyici', 'kepce', 'dozer', 'silindir', 'kamyon', 'arazi'].map(grup)),
    E('#dokSurus', { satirIci: { display: surus ? 'flex' : 'none' } }, D('.dIk.sinyal', SVG()), ...(ESKI ? [D('.dIk.far', SVG())] : []), D('.dIk.korna', SVG()), D('.dIk.sinyal', SVG())));
  const kucuk = (id, y) => D('#' + id, SVG(), YZ(y));
  const menuIc = ESKI ? [['telBtn', 'TELEFON'], ['garajBtn', 'GARAJ'], ['farBtn', 'FAR: OTO'], ['havaBtn', 'HAVA: BULUTLU'], ['sesBtn', 'SES: AÇIK'], ['kaliteBtn', 'GRAFİK: YÜKSEK']].map(([id, y]) => kucuk(id, y))
    : [...(ekran === 'sade' ? [['telBtn', 'Telefon'], ['kamBtn', 'Kamera']] : []), ['garajBtn', 'Garaj'], ['avBtn', 'Ava çık'], ...(surus ? [['farBtn', 'Far: Kapalı']] : []), ['havaBtn', 'Hava: Bulutlu'], ['sesBtn', 'Ses: Kapalı'], ['kaliteBtn', 'Grafik: Yüksek'], ['durakBtn', 'Duraklat'], ['defterBtn', 'Defter']].map(([id, y]) => kucuk(id, y));
  const av = E('#avHud', {}, E('#avPusula', { tur: 'dok', satirIci: { display: 'block' } }), E('#avIz', { tur: 'bilgi', yazi: 'İz: yaban domuzu · 12 dk önce', satirIci: { display: 'block' } }),
    E('#avPanel', { tur: 'bilgi' }, E('.fsAd', { yazi: 'Tüfek · Kurşun' }), E('.fs', { yazi: '5/ 30' }), E('.torba', { yazi: 'Torba: 1 tavşan' })), DY('#avSoru', '?'),
    E('#avDok', {}, ...['ates', 'nisan', 'doldur', 'comel', 'kos', 'silah'].map((s) => DY('.' + s, s, { oznit: { 'data-av': s } }))));
  const BINEK = () => E('#binekHud', { tur: 'bilgi', satirIci: { display: 'flex' } }, E('.bhUst', {}, E('b', { yazi: 'Doru' }), DY('', 'Ad Değiştir')), E('div', {}, YZ('Sevgi %45'), E('.bhBar')));
  const tarlaHud = () => E('#tarlaHud.acik', { tur: 'bilgi', kosul: !!o.tarla }, ...(o.hasat ? [YZ('Yukarı Karabulak · Hasat'), YZ('Tank %100'), E('.th-cubuk', {}, E('.th-dolgu.hasat')), YZ('Biçilen %100'), E('span.th-tus', { yazi: 'Römorka boşalt' })] : [YZ('Karabulak · 12 dönüm'), YZ('Pulluk (İnik)'), E('.th-cubuk', {}, E('.th-dolgu')), YZ('Sürüm %35'), E('span.th-tus', { yazi: 'V · İndir/Kaldır' })]));
  const ORTA = () => [
    E('#santiyeHud.panel', { tur: 'bilgi', kosul: kip === 'santiye', satirIci: { display: 'flex' } }, E('.shSatir', { yazi: 'Kova 0,8 m³ · Kamyon %45 · 12,5 m³ · 1.250 ₺' }), E('.shYardim', { yazi: 'Kepçeyi kamyonun üstüne getir, Boşalt düğmesine bas' })),
    E('#taksiKart', { tur: 'bilgi', kosul: !!o.isKart, satirIci: { ...satirIci('meslek-ortak.js', /Object\.assign\(kart\.style, (\{[^}]*\})\)/), display: 'block' }, ...(o.teklif ? { ic: [213, 230] } : {}), yazi: 'Taksi · yolcu bekliyor\nHastane → Otogar · 1,2 km kuzeydoğu\nMemnuniyet %92 · 85 ₺' }),
    ...(ESKI ? [] : [tarlaHud(), E('#seYakit', { etiket: 'button', tur: 'dok', kosul: !!o.yakit, yazi: 'En yakın akaryakıt · 1,2 km' })]),
    E('#bildirim.panel', { tur: 'bilgi', yazi: 'Kış lastiği takılı: karda daha iyi tutunur', satirIci: { display: 'block' }, kosul: kip !== 'av' || !!o.bildirim }),
  ];
  const govde = E('body', {},
    E('#ust.panel', { tur: ESKI ? 'bilgi' : 'yok' }, E('i.ustPin'),
      ...(kart ? [E('#seKart', { tur: 'bilgi', oznit: { 'data-kaynak': 'hikaye' }, kosul: kip !== 'santiye' }, E('.seBas', {}, E('b.seAd', { yazi: 'Köy seferi' }), E('i.seSira', { yazi: '2/5' }), E('em.seSure', { yazi: '12:40' })), E('.seYol', {}, E('svg.seOk'), E('.seSay', {}, E('b.seUzak', { yazi: '12,4 km' }), E('span.seDonus', { yazi: '350 m sonra hafif sağa' }))), E('.seYazi', { yazi: 'Yolcu: Hastane yanındaki duraktan üç kişiyi al, köye götür' }), E('.seDetay', { yazi: '3 yolcu · memnuniyet %92' }), D('.seBitir'))] : []),
      E('div', {}, E('small', { yazi: 'İshak Paşa Sarayı' }), E('span#mesafe', { yazi: '12,4 km' }), E('span#saatGosterge', { yazi: '16:00' })),
      ...(kart ? [E('button#seSerit', { tur: 'dok', kosul: ekran === 'buyuk' }, E('svg.ssOk'), E('b.ssUzak', { yazi: '350 m' }), E('b.ssToplam', { yazi: '12,4 km' }), E('span.ssYazi', { yazi: 'Ağrı Caddesi’ne dön' }), E('span.ssSaat', { yazi: '16:00' }))] : []),
      ...(kart && o.binek ? [BINEK()] : [])),
    E('canvas#harita', { tur: ESKI ? 'bilgi' : 'dok' }),
    E('#sagDugmeler', {}, kucuk('haritaBtn', 'HARİTA'), ...(ESKI ? [kucuk('telBtn', 'TELEFON'), kucuk('garajBtn', 'GARAJ')] : ekran === 'sade' ? [] : [kucuk('telBtn', 'Telefon'), kucuk('kamBtn', 'Kamera')]), kucuk('ayarBtn', ESKI ? 'AYARLAR' : 'Menü'), E('#sagAyar' + (o.menu ? '.acik' : ''), {}, ...(ESKI ? menuIc.filter((e) => /hava|kalite/.test(e.id)) : menuIc))),
    ...(kart ? [E('#ustOrta', {}, ...ORTA())] : ORTA()),
    E('#nefesKutu.panel', { tur: 'bilgi', kosul: kip === 'yaya', satirIci: { display: 'flex' } }, YZ('Nefes'), E('#nefesCubuk')),
    E('#gosterge.panel', { tur: 'bilgi' }, ...(ESKI ? [] : [E('span#hiz', { yazi: '112' }), E('span.gYan', { tur: 'bilgi' }, E('span.birim', { yazi: 'km/sa' }), E('span#vites', { yazi: kip === 'arazi' ? '4H D' : kip === 'santiye' ? 'Yükleyici' : 'D' }), E('span.gRakim', { yazi: '2.240 m' })), E('.ddYakit' + (o.yakit ? '.dusuk' : ''), { tur: 'bilgi' }, SVG(), E('b', {}, E('i')))])),
    E('#hkAlt.gor', { tur: 'bilgi', kosul: !!o.alt, yazi: 'Dayı: Şu taşlı yoldan yukarı çık, köprüyü geçince sağda kalan ilk evin önünde dur.' }),
    E('#yerAdi', { tur: 'bilgi' }, YZ('Abdigör Mahallesi')),
    E('#navKart', { tur: 'bilgi', kosul: !!o.nav && !kart, satirIci: { ...satirIci('navigasyon.js', /Object\.assign\(kart\.style, (\{[^}]*\})\)/), display: 'flex' } }, E('span', { ic: [26, 26] }), E('span', { satirIci: { display: 'flex', flexDirection: 'column' } }, E('b', { yazi: 'Benzinlik' }), YZ('350 m sonra sağa dön')), DY('#navIptal', '✕', { satirIci: { marginLeft: '6px', border: '1px solid red', padding: '2px 8px', font: '600 13px var(--yazi)' } })),
    ...(ESKI ? [tarlaHud()] : []),
    E('button#dokTarlaBtn.gorunur', { tur: 'dok', kosul: !!o.tarla, yazi: 'Alet Kaldır' }),
    ...(o.binek && !kart ? [BINEK()] : []),
    ...(kip === 'av' ? [av] : []), g);
  const html = E('html', { sinif: ['dok-acik', aracli ? 'dok-arac' : kip === 'yaya' ? 'dok-yaya' : 'dok-diger', ...(kip === 'av' ? ['av-kip'] : []), ...(kart ? ['se-var', ...(kip === 'santiye' ? [] : ['se-dolu'])] : []), ...(surus && !ESKI ? ['dok-surus'] : []), ...(durgun ? ['dok-durgun'] : []), ...(o.sinif ?? [])], oznit: ESKI ? {} : { 'data-kip': o.kipAd ?? kip, 'data-makine': o.makine ?? (o.tarla ? 'tarla' : ''), 'data-ekran': ekran, 'data-yigin': String(yigin || '') } }, govde);
  const bagla = (e) => { for (const c of e.cocuk) { c.ust = e; bagla(c); } }; bagla(html); return html;
}

const EKRANLAR = [['667x375', 0, 0, 0], ['740x360', 0, 0, 0], ['844x390', 47, 47, 21], ['915x412', 0, 0, 0], ['932x430', 59, 59, 21], ['1024x768', 0, 0, 0]];
// araba, 4x4 ve minibüs üç ekranla da denetlenir (adın sonunda ·sade, ·buyuk)
const SURUS = [
  ['arac', 'arac', { isKart: true }], ['arac+durdu', 'arac', { durgun: true }], ['arac+yola dön', 'arac', { yola: true }], ['arac+menü', 'arac', { menu: true }], ['arac+yakıt', 'arac', { yakit: true }], ['arac+iş seçimi', 'arac', { isKart: true, teklif: true }], ['traktör', 'arac', { tarla: true, durgun: true }], ['biçerdöver', 'arac', { tarla: true, hasat: true }],
  ['arac+benzin bitti', 'arac', { yola: true, eylem: 'Benzin bitti: yol yardımı çağır (100 ₺)' }], ['arac+alt yazı', 'arac', { alt: true }], ['arac+eylem+alt yazı', 'arac', { alt: true, eylem: 'Yükü al' }],
  ['arazi', 'arazi', { makine: 'arazi', yola: true }], ['arazi+vinç', 'arazi', { makine: 'arazi', vinc: true, yola: true, isKart: true }], ['arazi+vinç+alt yazı', 'arazi', { makine: 'arazi', vinc: true, eylem: 'Teslim et: Karabulak', alt: true }], ['minibus', 'minibus', { isKart: true }],
];
const KIPLER = [
  ...SURUS.flatMap(([a, k, o]) => (ESKI ? ['araba'] : ['araba', 'sade', 'buyuk']).map((ekran) => [ekran === 'araba' ? a : `${a}·${ekran}`, k, { ...o, ekran }])),
  ['yaya+uzun eylem', 'yaya', { eylem: 'Bakkaldan su & atıştırmalık (25 ₺)' }], ['diger (at)+uzun eylem', 'diger', { kipAd: 'binek', binek: true, eylem: 'Katıra yük bağla → 2. Kamp (500 ₺)' }],
  ['santiye (kepçe)', 'santiye', { makine: 'kepce' }], ['santiye (yükleyici)', 'santiye', { makine: 'yukleyici' }], ['santiye (dozer)', 'santiye', { makine: 'dozer' }],
  ['yaya', 'yaya', {}], ['yaya+menü', 'yaya', { menu: true }], ['yaya+boks', 'yaya', { sinif: ['boks-acik'] }], ['diger (at)', 'diger', { kipAd: 'binek', binek: true }], ['diger (balon)', 'diger', { kipAd: 'balon' }], ['diger (kayak)', 'diger', { kipAd: 'kayak' }], ['av', 'av', { eylem: 'Avı torbaya koy' }],
];
// üst üste binmesi istenen çiftler: yer adı küçük haritanın alt kenarına oturur
const IZIN = [['harita', 'yerAdi']];
const ISTISNA = (a, b, ekran) => IZIN.some(([p, q]) => (a.id === p && b.id === q) || (a.id === q && b.id === p)) || [[a, b], [b, a]].some(([d, q]) => d.id === 'dokDireksiyon' && ((ekran === 'sade' && q.ust?.id === 'dokSurus') || (ekran === 'buyuk' && (q.id === 'gosterge' || q.ust?.id === 'gosterge')))); // sinyal ve korna ince halkanın, hız büyük simidin içinde durur
const ad = (e) => (e.id ? '#' + e.id : e.oznit?.['data-av'] ? 'av:' + e.oznit['data-av'] : (e.yazi ?? '') + (e.sinif.length ? '.' + e.sinif.join('.') : ''));

function css(W, H) {
  const sira = { n: 0 }, index = oku('index.html'), l = [];
  l.push(index.slice(index.indexOf('<style>') + 7, index.indexOf('</style>')));
  if (!ESKI) l.push(oku('ekran-harita.css'), oku('ekran-surus.css'), oku('ekran-menu.css'));
  l.push(oku('mobil.css'), oku('ekran-telefon.css')); if (!ESKI) l.push(oku('hikaye.css'));
  // betiklerin sonradan eklediği üsluplar (belgede en sonda: eşit özgüllükte onlar kazanır)
  for (const d of ['harita-tema.js', 'navigasyon.js', 'kipler/binek.js', 'tarla.js', 'kipler/av.js', ...(ESKI ? [] : ['surus-ekran.js'])]) for (const m of oku(d).matchAll(/\.textContent = (?:`([^`]*\{[^`]*)`|'([^'\n]*\{[^'\n]*)')/g)) l.push((m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, ''));
  return l.flatMap((t) => kuralOku(t, W, H, sira));
}

function denetle(ekran, [baslik, kip, o]) {
  const [olc, sol, sag, alt] = ekran, [W, H] = olc.split('x').map(Number), Y = Yerlesim((css.kasa ??= {})[olc] ??= css(W, H), W, H, { top: 0, left: sol, right: sag, bottom: alt });
  const kok = agac(kip, o); Y.yerlestir(kok, null);
  const l = []; const gez = (e) => { if (e.tur !== 'yok' && Y.kutu.get(e) && Y.gorunur(e)) l.push(e); e.cocuk.forEach(gez); }; gez(kok);
  const K = (e) => Y.kutu.get(e), atasi = (a, b) => { for (let u = b; u; u = u.ust) if (u === a) return true; return false; };
  // direksiyon daire sayılır (kutusunun köşeleri boştur)
  const kesis = (a, A, b, B) => { const daire = (e) => !ESKI && (e.id === 'dokDireksiyon' || (e.id === 'gosterge' && o.ekran === 'buyuk')), da = daire(a), db = daire(b); if (da === db) return kes(A, B); const [c, k] = da ? [A, B] : [B, A], R = c.w / 2, mx = c.x + R, my = c.y + c.h / 2; return R - Math.hypot(Math.max(k.x - mx, 0, mx - k.x - k.w), Math.max(k.y - my, 0, my - k.y - k.h)); };
  const kes = (a, b) => Math.min(Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const s = { cakisma: [], kucuk: [], tasan: [], basparmak: [], komsu: [], yazi: [] };
  const menuIci = (e) => { for (let u = e; u; u = u.ust) if (u.id === 'sagAyar') return true; return false; };
  for (let i = 0; i < l.length; i++) {
    const a = l[i], A = K(a), dA = a.tur === 'dok' ? Y.dokunma(a) : A;
    for (let j = i + 1; j < l.length; j++) {
      const b = l[j]; if (atasi(a, b) || atasi(b, a) || ISTISNA(a, b, o.ekran)) continue;
      if (menuIci(a) !== menuIci(b) && !(a.id === 'ayarBtn' || b.id === 'ayarBtn')) continue; // açık menü bilgi öğelerinin üstünü bilerek örter
      const p = kesis(a, A, b, K(b)); if (p > 0.5) { s.cakisma.push(`${ad(a)} × ${ad(b)} (${p.toFixed(0)} px)`); continue; }
      if (a.tur === 'dok' && b.tur === 'dok') { const q = Math.max(kesis(a, dA, b, K(b)), kesis(a, A, b, Y.dokunma(b))); if (q > 0.5) s.komsu.push(`${ad(a)} / ${ad(b)} (${q.toFixed(0)} px)`); }
    }
    if (a.tur === 'dok' && Math.min(dA.w, dA.h) < 43.9) s.kucuk.push(`${ad(a)} ${dA.w.toFixed(0)}×${dA.h.toFixed(0)}`);
    if (a.tur === 'dok') { const q = Y.sigmaz(a); if (q > 1) s.yazi.push(`${ad(a)} (${q.toFixed(0)} px)`); }
    if (A.x < sol - 0.5 || A.y < -0.5 || A.x + A.w > W - sag + 0.5 || A.y + A.h > H + 0.5) s.tasan.push(`${ad(a)} [${A.x.toFixed(0)}..${(A.x + A.w).toFixed(0)}, ${A.y.toFixed(0)}..${(A.y + A.h).toFixed(0)}]`);
    if (a.tur === 'bilgi' && !(o.ekran === 'buyuk' && (a.id === 'gosterge' || a.ust?.id === 'gosterge'))) { const dy = Math.max(0, H - (A.y + A.h)); if (Math.hypot(Math.max(0, A.x - sol), dy) < 190 || Math.hypot(Math.max(0, W - sag - A.x - A.w), dy) < 190) s.basparmak.push(ad(a)); }
  }
  return { s, l, K, Y };
}

if (ARG.includes('dokun')) await dokunDene();
else {
  const sec = ARG.find((a) => /^\d+x\d+/.test(a))?.split(','), secE = sec?.[0], secK = ARG.find((a) => !/^--|^\d+x\d+/.test(a));
  const EKR = secE && (sec[1] || !EKRANLAR.some((e) => e[0] === secE)) ? [[secE, +(sec[1] ?? 0), +(sec[2] ?? 0), +(sec[3] ?? 0)]] : EKRANLAR; // listede olmayan ölçü de denenebilir
  const SIFIR = { cakisma: 0, kucuk: 0, tasan: 0, basparmak: 0, komsu: 0, yazi: 0 }, T = { ...SIFIR }, ADLAR = { cakisma: 'çakışan', kucuk: '44 px altı', tasan: 'taşan', basparmak: 'başparmak altında bilgi', komsu: 'komşuya taşan dokunma', yazi: 'düğmeye sığmayan yazı' };
  for (const ek of EKR) {
    if (secE && ek[0] !== secE) continue;
    const E0 = { ...SIFIR };
    for (const k of KIPLER) {
      if (secK && !k[0].startsWith(secK)) continue;
      const { s, l, K, Y } = denetle(ek, k);
      for (const a in s) { T[a] += s[a].length; E0[a] += s[a].length; }
      if (secE && secK) for (const e of l) { const b = K(e), d = e.tur === 'dok' ? Y.dokunma(e) : null; console.log(`   ${ad(e).padEnd(22)} x ${b.x.toFixed(0).padStart(4)}..${(b.x + b.w).toFixed(0).padStart(4)}  y ${b.y.toFixed(0).padStart(4)}..${(b.y + b.h).toFixed(0).padStart(4)}  ${b.w.toFixed(0)}×${b.h.toFixed(0)}${d && (d.w > b.w + 0.5 || d.h > b.h + 0.5) ? `  dokunma ${d.w.toFixed(0)}×${d.h.toFixed(0)}` : ''}`); }
      if (secE || ARG.includes('--ayrinti')) for (const a in s) if (s[a].length) console.log(`${ek[0]} ${k[0]}: ${ADLAR[a]}: ${s[a].join(' · ')}`);
    }
    console.log(`${ek[0].padEnd(9)} ${Object.entries(E0).map(([a, n]) => `${ADLAR[a]} ${n}`).join(' · ')}`);
  }
  console.log(`TOPLAM (${ESKI ? 'eski' : 'yeni'}) ${Object.entries(T).map(([a, n]) => `${ADLAR[a]} ${n}`).join(' · ')}`);
  if (Object.values(T).some((n) => n > 0) && !ESKI) process.exitCode = 1;
}

// ---------------- dokunmatik.js davranışı: sahte DOM (yalnız dosyanın kullandığı kadarı) ----------------
async function dokunDene() {
  let yazma = 0; const saatler = new Map(); let saatNo = 0, kareler = [], zaman = 0;
  const olayli = (o) => { o.din = {}; o.addEventListener = (t, f, s) => { (o.din[t] ??= []).push([f, s === true || !!s?.capture]); }; o.removeEventListener = () => {}; return o; };
  const oge = (id = '', etiket = 'DIV', kutu = [0, 0, 48, 48]) => {
    const sinif = new Set(), oz = {}, alt = new Map(), stil = new Proxy({ setProperty(a, v) { if (stil0[a] !== v) yazma++; stil0[a] = v; } }, { get: (t, a) => t[a] ?? stil0[a] ?? '', set: (t, a, v) => { yazma++; stil0[a] = v; return true; } }), stil0 = {};
    const e = olayli({ id, tagName: etiket, style: stil, dataset: new Proxy({}, { set: (t, a, v) => { yazma++; t[a] = v; return true; } }), children: [], ust: null, className: '',
      classList: { add: (...c) => c.forEach((q) => { if (!sinif.has(q)) yazma++; sinif.add(q); }), remove: (...c) => c.forEach((q) => { if (sinif.delete(q)) yazma++; }), toggle: (q, v = !sinif.has(q)) => { if (v !== sinif.has(q)) yazma++; v ? sinif.add(q) : sinif.delete(q); return v; }, contains: (q) => sinif.has(q) },
      setAttribute(a, v) { yazma++; oz[a] = v; }, hasAttribute: (a) => a in oz, appendChild(c) { return e.insertBefore(c, null); }, insertBefore(c, once) { if (c.ust?.children) c.ust.children = c.ust.children.filter((q) => q !== c); c.ust = e; const i = once ? e.children.indexOf(once) : -1; i < 0 ? e.children.push(c) : e.children.splice(i, 0, c); if (c.id) idler.set(c.id, c); return c; }, append(...c) { c.forEach((q) => e.appendChild(q)); }, insertAdjacentHTML() {},
      querySelector(s) { if (!alt.has(s)) alt.set(s, oge()); return alt.get(s); }, contains: (q) => { for (; q; q = q.ust) if (q === e) return true; return false; }, closest: (s) => { const l = s.split(',').map((q) => q.trim()); for (let q = e; q; q = q.ust) if (l.some((a) => (a[0] === '#' ? q.id === a.slice(1) : a[0] === '.' ? q.classList?.contains(a.slice(1)) : q.tagName === a.toUpperCase()))) return q; return null; },
      getBoundingClientRect: () => ({ left: kutu[0], top: kutu[1], width: kutu[2], height: kutu[3] }), get clientWidth() { return kutu[2]; }, setPointerCapture() { if (yakalamaYok) throw new Error('reddedildi'); }, click() { yolla(e, 'click'); } });
    let metin = ''; for (const a of ['innerHTML', 'textContent']) Object.defineProperty(e, a, { get: () => metin, set: (v) => { yazma++; metin = v; if (a === 'innerHTML') { e.children = [oge(), oge()]; } } });
    Object.defineProperty(e, 'lastElementChild', { get: () => e.children.at(-1) }); Object.defineProperty(e, 'firstChild', { get: () => e.children[0] ?? null }); return e;
  };
  let yakalamaYok = false, altta = null; const idler = new Map(), W = olayli(globalThis);
  const kur = (id, etiket, kutu, ek) => { const e = oge(id, etiket, kutu); Object.assign(e.dataset, ek ?? {}); idler.set(id, e); return e; };
  for (const [id, k] of Object.entries({ dokunmatik: [0, 0, 667, 375], dokJoy: [18, 221, 140, 140], dokTop: [0, 0, 50, 50], dokDireksiyon: [12, 211, 158, 158], dokSag: [300, 200, 187, 165], dokEylem: [357, 317, 130, 48], dokKamera: [439, 259, 48, 48], dokKos: [0, 0, 82, 48], dokZipla: [0, 0, 93, 48], dokYatay: [0, 0, 667, 375], sagDugmeler: [555, 132, 104, 48], haritaBtn: [555, 132, 48, 48], telBtn: [0, 0, 94, 52], garajBtn: [0, 0, 94, 52], havaBtn: [0, 0, 94, 52], gosterge: [441, 4, 104, 122], etkilesim: [0, 0, 100, 20], telefon: [0, 0, 300, 300], vites: [0, 0, 10, 10], yakit: [0, 0, 10, 10], yakitSpan: [0, 0, 10, 10], bilgiKart: [0, 0, 100, 100] })) kur(id, /Btn/.test(id) ? 'BUTTON' : 'DIV', k);
  const G = kur('dokGaz', 'BUTTON', [595, 230, 60, 135], { dok: 'gaz' }), F = kur('dokFren', 'BUTTON', [501, 264, 84, 101], { dok: 'fren' }), H = kur('dokElFreni', 'BUTTON', [519, 202, 48, 48], { dok: 'elFreni' });
  const KEPCE = kur('kepce', 'BUTTON', [191, 261, 68, 48], { dok: 'KeyJ' }), D = idler.get('dokDireksiyon');
  idler.get('etkilesim').style.display = 'none'; idler.get('yakit').textContent = '80';
  const kok = oge('', 'HTML'), govde = oge('', 'BODY');
  const belge = olayli({ documentElement: kok, body: govde, hidden: false, activeElement: null, fullscreenElement: null, elementFromPoint: () => altta, getElementById: (id) => idler.get(id) ?? null, createElement: (t) => oge('', t.toUpperCase()), querySelectorAll: (s) => (/data-dok\]/.test(s) ? [G, F, H, KEPCE, ...[...idler.get('dokSag').children].filter((e) => e.dataset.dok)] : []) });
  const kisa = { document: belge, innerWidth: 667, innerHeight: 375, screen: {}, localStorage: { getItem: () => null, setItem() {} }, location: { reload() {}, search: '' }, window: globalThis, scrollTo() {}, Capacitor: undefined, visualViewport: undefined,
    setInterval: (f) => { saatler.set(++saatNo, f); return saatNo; }, clearInterval: (n) => saatler.delete(n), requestAnimationFrame: (f) => { kareler.push(f); return kareler.length; }, cancelAnimationFrame: () => { kareler = []; } };
  for (const [a, v] of Object.entries(kisa)) Object.defineProperty(globalThis, a, { value: v, configurable: true, writable: true });
  // olay önce pencerenin yakalama dinleyicilerine, sonra öğeye ve atalarına, en son pencerenin öbür dinleyicilerine gider
  function yolla(hedef, tur, ek = {}) { let dur = false; const e = { type: tur, target: hedef, pointerType: 'touch', isPrimary: true, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() { dur = true; }, ...ek }; for (const [f, c] of W.din[tur] ?? []) if (c && !dur) f(e); if (dur) return; for (let q = hedef; q && q !== W; q = q.ust) for (const [f] of q.din?.[tur] ?? []) f(e); for (const [f, c] of W.din[tur] ?? []) if (!c) f(e); }
  const b = {}, basildi = new Set(); let onerilir = false, donSay = 0, haritaAcik = false, hiz = 20;
  const ctx = { kip: { aktifAd: 'arac', konum: () => ({ hiz }) }, d: { araba: { tur: 'sedan' } }, isiklar: { sinyal: 0, farKip: 'oto' }, harita: { acikMi: () => haritaAcik }, garaj: { acikMi: () => false }, yolaDon: null, renderer: { domElement: oge('tuval', 'CANVAS') } };
  globalThis.__surus = { rpm: 2500 };
  const kaynak = ESKI ? 'data:text/javascript;charset=utf-8,' + encodeURIComponent(oku('dokunmatik.js')) : new URL('../ornek/dokunmatik.js', import.meta.url).href;
  const { dokunmatikKur } = await import(kaynak); dokunmatikKur({ girdi: { basili: b, basildi }, ctx, ses: { baslat() {}, sessiz: false }, $: (id) => idler.get(id) ?? null });
  const tik = (n = 1) => { for (let i = 0; i < n; i++) for (const f of [...saatler.values()]) f(); };
  const kare = (ms) => { zaman += ms; const l = kareler; kareler = []; for (const f of l) f(zaman); };
  const parmaklar = new Map(); // basılı parmak → son yeri; ilk basılan "birincil"dir
  const asagi = (e, id, x, y) => { const r = e.getBoundingClientRect(), P = { clientX: x ?? r.left + r.width / 2, clientY: y ?? r.top + r.height / 2 }, birincil = !parmaklar.size; parmaklar.set(id, P); yolla(e, 'pointerdown', { pointerId: id, isPrimary: birincil, ...P }); };
  const yukari = (e, id, tur = 'pointerup', kay = 0) => { const P = parmaklar.get(id) ?? { clientX: 0, clientY: 0 }; parmaklar.delete(id); yolla(e, tur, { pointerId: id, clientX: P.clientX + kay, clientY: P.clientY }); }, oynat = (e, id, x, y) => yolla(e, 'pointermove', { pointerId: id, clientX: x, clientY: y });
  let iyi = 0, kotu = 0; const bak = (ad2, f) => { let r = false; try { r = f(); } catch (h) { r = false; ad2 += ` (${h.message})`; } r ? iyi++ : kotu++; console.log(`${r ? 'tamam ' : 'KUSUR '} ${ad2}`); };
  const temiz = () => { for (let i = 1; i < 9; i++) yukari(govde, i); for (const a of ['gaz', 'fren', 'elFreni', 'KeyJ']) b[a] = false; for (let i = 0; i < 80; i++) kare(16.7); };
  // simit: merkezi (91, 290), parmak 70 px uzakta; cevir: tuttuğu yerden derece kadar (30°'lik adımlarla)
  let pAci = 0; const nokta = () => [91 + 70 * Math.cos(pAci * Math.PI / 180), 290 + 70 * Math.sin(pAci * Math.PI / 180)];
  const tut = (id) => { pAci = -90; asagi(D, id, ...nokta()); }, cevir = (id, d) => { for (let k = Math.abs(d); k > 0; k -= 30) { pAci += Math.sign(d) * Math.min(30, k); oynat(D, id, ...nokta()); } };
  const simitAci = () => parseFloat(D.querySelector('.simit').style.transform.slice(7)) || 0, yakin = (a, c, p = 0.02) => Math.abs(a - c) < p;
  const bosMu = () => !b.gaz && !b.fren && !b.elFreni && !b.KeyJ && !b.direksiyon;
  tik(2);
  bak('gaz: parmak düğmenin dışına kayınca kesilmez, başka yerde kalkınca bırakılır', () => { asagi(G, 1); oynat(govde, 1, 300, 100); const a = b.gaz; yukari(govde, 1); return a && !b.gaz && !G.classList.contains('etkin'); }); temiz();
  bak('gaz + direksiyon + el freni aynı anda; direksiyonu bırakınca öbürleri sürer', () => { asagi(G, 1); asagi(D, 2, 91, 220); oynat(D, 2, 150, 250); asagi(H, 3); const a = b.gaz && b.elFreni && b.direksiyon < -0.2; yukari(D, 2); return a && b.gaz && b.elFreni; }); temiz();
  bak('aynı pedalda iki parmak: biri kalkınca gaz sürer', () => { asagi(G, 1); asagi(G, 2); yukari(G, 1); const a = b.gaz; yukari(G, 2); return a && !b.gaz; }); temiz();
  bak('simitte ikinci parmak devralmaz, birinci sürer', () => { asagi(D, 1, 91, 220); oynat(D, 1, 150, 250); const v = b.direksiyon; asagi(D, 2, 91, 360); yukari(D, 2); oynat(D, 1, 165, 290); return v < 0 && b.direksiyon < v; }); temiz();
  bak('parmak simidin göbeğinden geçince direksiyon savrulmaz', () => { asagi(D, 1, 91, 220); oynat(D, 1, 92, 288); oynat(D, 1, 91, 292); oynat(D, 1, 90, 291); return Math.abs(b.direksiyon) < 0.1; }); temiz();
  for (const [ad2, f] of [['sekme değişince (visibilitychange)', () => { belge.hidden = true; for (const [q] of belge.din.visibilitychange ?? []) q(); belge.hidden = false; }], ['odak gidince (blur)', () => yolla(W, 'blur')], ['pointercancel', () => { for (let i = 1; i < 5; i++) yukari(govde, i, 'pointercancel'); }], ['harita açılınca', () => { haritaAcik = true; tik(); haritaAcik = false; }], ['telefon paneli açılınca', () => { idler.get('telefon').style.display = 'flex'; tik(); idler.get('telefon').style.display = 'none'; }], ['kip değişince (iş makinesi → yaya)', () => { ctx.kip.aktifAd = 'yaya'; tik(); ctx.kip.aktifAd = 'arac'; }], ['pointerup kaybolup touchend gelince', () => yolla(govde, 'touchend', { touches: [] })]])
    bak(`${ad2}: gaz, fren, el freni, kepçe tuşu ve direksiyon bırakılır`, () => { asagi(G, 1); asagi(H, 2); asagi(KEPCE, 3); asagi(D, 4, 91, 220); oynat(D, 4, 150, 250); const a = b.gaz && b.elFreni && b.KeyJ && b.direksiyon; f(); for (let i = 0; i < 80; i++) kare(16.7); const r = a && bosMu() && !G.classList.contains('etkin'); tik(); temiz(); return r; });
  bak('pointer capture reddedilse de basılı kalmaz', () => { yakalamaYok = true; asagi(G, 1); const a = b.gaz; yukari(govde, 1); yakalamaYok = false; return a && !b.gaz; }); temiz();
  const donusSure = (ms) => { asagi(D, 1, 91, 220); oynat(D, 1, 165, 290); yukari(D, 1); let t = 0; while (Math.abs(b.direksiyon) > 0.05 && t < 2000) { kare(ms); t += ms; } temiz(); return t; };
  { const s = [33.3, 16.7, 8.3].map(donusSure); bak(`direksiyon ortaya dönüş süresi kare hızından bağımsız (30/60/120: ${s.map((v) => v.toFixed(0)).join('/')} ms)`, () => Math.max(...s) - Math.min(...s) < 45); }
  bak('yola-don.js yokken ve önermezken "Yola dön" çıkmaz; önerince çıkar, dokununca don() bir kez çalışır', () => { const y = idler.get('dokYola'); tik(); const a = y.style.display === 'none'; ctx.yolaDon = { onerilir: () => onerilir, don: () => { donSay++; onerilir = false; } }; tik(); const c = y.style.display === 'none'; onerilir = true; tik(); const d = y.style.display === ''; y.click(); tik(); return a && c && d && donSay === 1 && y.style.display === 'none'; });
  bak('uzun eylem yazısı iki satıra iner, ücreti kesilmez; kısa yazıda tek satır', () => {
    const etk = idler.get('etkilesim'), e = idler.get('dokEylem'), yazi = (m) => { etk.style.display = 'block'; etk.textContent = m; tik(); return e.lastElementChild.textContent; };
    const a = yazi('F · Benzin bitti: yol yardımı çağır (100 ₺)') === 'Benzin bitti: yol yardımı çağır (100 ₺)' && e.classList.contains('uzun'), c = yazi('F · Bilgi: Çok uzun adlı eski bir yapının uzun uzun başlığı (1.250 ₺)'), d = yazi('F · Çay iç (15 ₺)') === 'Çay iç (15 ₺)' && !e.classList.contains('uzun');
    etk.style.display = 'none'; tik(); return a && d && c.length <= 44 && c.endsWith('(1.250 ₺)'); });
  if (!ESKI) {
    const { ekranSec } = await import(new URL('../ornek/telefon-ekran.js', import.meta.url).href), sag2 = idler.get('sagDugmeler'), ayar = idler.get('sagAyar'), panel = idler.get('dokSurus'), [solB, kornaB] = panel.children;
    bak('direksiyon iki yana birer buçuk tur döner (540°), sonda durur, geri çevirince teker beklemez', () => {
      hiz = 0; tut(1); cevir(1, 540); const a = simitAci() === 540 && b.direksiyon === -1; cevir(1, 90); const c = simitAci() === 540; cevir(1, -30); const d = simitAci() === 510 && b.direksiyon > -1; cevir(1, -1050); const e = simitAci() === -540 && b.direksiyon === 1; return a && c && d && e; }); temiz();
    bak('dururken 90° az kırar, 80 km/sa hızda çok kırar', () => { hiz = 0; tut(1); cevir(1, 90); const a = -b.direksiyon; temiz(); hiz = 22; tut(1); cevir(1, 90); const c = -b.direksiyon; return yakin(a, 0.167) && yakin(c, 0.657); }); temiz();
    { hiz = 0; tut(1); cevir(1, 540); yukari(govde, 1); let t = 0, once = 540, duz = true; while (simitAci() && t < 3000) { kare(16.7); t += 16.7; if (simitAci() > once) duz = false; once = simitAci(); } bak(`bırakınca kendi toplanır, ortada durur (540°'den ${t.toFixed(0)} ms)`, () => duz && t > 300 && t < 650 && b.direksiyon === 0 && !kareler.length); } temiz();
    bak('göbek kornadır; parmak göbekten kayınca korna susar, direksiyon döner', () => { asagi(D, 1); const a = b.KeyB && !b.direksiyon; yukari(govde, 1); const c = !b.KeyB; asagi(D, 1); oynat(D, 1, 91, 245); const d = !b.KeyB; oynat(D, 1, 130, 265); return a && c && d && b.direksiyon < 0; }); temiz();
    bak('iş makinesinde 167° sonuna kadar kırar, göbek korna çalmaz', () => { hiz = 1; ctx.kip.aktifAd = 'santiye'; tik(); tut(1); cevir(1, 84); const a = yakin(-b.direksiyon, 0.5); cevir(1, 83); const c = b.direksiyon < -0.99; temiz(); asagi(D, 1); const d = !b.KeyB; yukari(govde, 1); ctx.kip.aktifAd = 'arac'; tik(); return a && c && d; }); temiz();
    bak('inme kapısı araç durunca çıkar, yavaş giderken yanıp sönmez', () => { const v = (h) => { hiz = h; tik(); return kok.classList.contains('dok-durgun'); }; return !v(3) && !v(1) && v(0.5) && v(1.2) && !v(1.6); });
    bak('"Araçtan in" yalnız kapı simgesidir, yapılacak iş yazıyla; sağdaki düğme sayısı yazılır', () => { const e = idler.get('dokEylem'), etk = idler.get('etkilesim'); tik(); const a = e.classList.contains('cikis') && !e.classList.contains('ozel') && kok.dataset.yigin === ''; etk.style.display = 'block'; etk.textContent = 'F · Yükü al'; onerilir = true; tik(); const c = !e.classList.contains('cikis') && e.classList.contains('ozel') && kok.dataset.yigin === 2; etk.style.display = 'none'; onerilir = false; tik(); return a && c; });
    bak('ikinci parmakla düğmeye basılır (gaz basılıyken menü); tarayıcı da click üretirse iki kez basılmaz; kayan parmak basmaz', () => {
      const m = idler.get('ayarBtn'); let n = 0; m.addEventListener('click', () => n++); altta = m; asagi(G, 1); asagi(m, 2); yukari(m, 2); const a = n === 1 && b.gaz; yolla(m, 'click', { isTrusted: true }); const c = n === 1; asagi(m, 2); yukari(m, 2, 'pointerup', 30); const d = n === 1; altta = F; asagi(F, 2); let f = 0; F.addEventListener('click', () => f++); yukari(F, 2); yukari(govde, 1); altta = m; asagi(m, 1); yukari(m, 1); altta = null; return a && c && d && !f && n === 1; }); temiz();
    const img = D.querySelector('.simit').querySelector('img'), yer = (id) => (idler.get(id).ust === ayar ? 'kutu' : idler.get(id).ust === sag2 ? 'sira' : '?');
    bak('ekran değişince (sayfa yenilenmeden) düğmeler yer değiştirir; "Boş ekran"da direksiyon resmi inmez', () => {
      const a = kok.dataset.ekran === 'araba' && img.src === 'varlik/direksiyon/sedan.webp' && yer('kamBtn') === 'sira' && yer('telBtn') === 'sira'; ekranSec('sade'); const c = kok.dataset.ekran === 'sade' && yer('kamBtn') === 'kutu' && yer('telBtn') === 'kutu'; ctx.d.araba.tur = 'suv'; tik(); const d = img.src === 'varlik/direksiyon/sedan.webp';
      ekranSec('buyuk'); const e = kok.dataset.ekran === 'buyuk' && yer('kamBtn') === 'sira' && img.src === 'varlik/direksiyon/suv.webp'; ctx.kip.aktifAd = 'yaya'; tik(); const f = kok.dataset.ekran === ''; ctx.kip.aktifAd = 'arac'; ekranSec('sade'); tik(); return a && c && d && e && f && kok.dataset.ekran === 'sade'; });
    bak('"Boş ekran": halkadaki sinyale dokunmak sinyal verir, kaydırmak direksiyonu çevirir; korna ayrı düğme, göbek değil', () => {
      hiz = 20; basildi.clear(); asagi(solB, 1, 60, 260); yukari(solB, 1); const a = basildi.has('KeyQ'); basildi.clear(); asagi(solB, 1, 60, 260); oynat(solB, 1, 64, 262); const c = !b.direksiyon; oynat(solB, 1, 75, 245); oynat(solB, 1, 110, 235); const d = b.direksiyon < 0; yukari(govde, 1); const e = !basildi.has('KeyQ'); temiz(); asagi(D, 1); const f = !b.KeyB; yukari(govde, 1); temiz(); asagi(kornaB, 1); const g = b.KeyB; yukari(govde, 1); return a && c && d && e && f && g && !b.KeyB; }); temiz();
    ekranSec('araba'); hiz = 20; tik();
    bak('öbür ekranlarda sinyal dokunur dokunmaz yanar', () => { basildi.clear(); asagi(solB, 1); const a = basildi.has('KeyQ'); yukari(govde, 1); return a; }); temiz();
  }
  bak('menüdeki Duraklat oyunu durdurur (bağlıysa ctx.oyunUi.duraklat, değilse telefondaki düğme)', () => {
    let n = 0, m = 0; const d = idler.get('durakBtn'), tm = kur('telMenu', 'BUTTON', [0, 0, 60, 44]); tm.addEventListener('click', () => m++); d.click(); ctx.oyunUi = { duraklat: () => n++ }; d.click(); return m === 1 && n === 1; });
  { tik(3); yazma = 0; tik(40); const n = yazma; bak(`değer değişmezken 40 denetimde DOM'a yazma: ${n}`, () => n === 0); }
  bak(`boşta tek saat döner (denetim), kare döngüsü durur (${saatler.size} saat, ${kareler.length} döngü)`, () => ESKI || (saatler.size === 1 && !kareler.length));
  console.log(`dokunmatik.js (${ESKI ? 'eski' : 'yeni'}): ${iyi} tamam, ${kotu} kusur`); if (kotu && !ESKI) process.exitCode = 1;
}
