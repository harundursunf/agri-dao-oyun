// Patnos'un camileri: merkezdeki büyük cami (avlusu, şadırvanı, mermer merdivenleriyle), yanındaki eski taş cami ve meydanı, doğudaki çok kubbeli cami, kasabanın öbür camileri.
//   Ölçüler patnos-cami-veri.js'te. Bütün camiler tek malzemeyle çizilir: köşe başına aKod (x, y, tip, ek) gölgelendiriciye yüzeyin ne olduğunu söyler
//   (taş, sac, kurşun, kemerli pencere, kapı …), gece ışığı da oradan gelir; yeni ışık kaynağı yok. Avlu parmaklığı ikinci malzemedir (kodla çizilen saydam doku).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { BUYUK, AVLU, KAPI, SADIRVAN, KAMELYA, CIM, BANK, DIREK, AVLU_AGAC, HIZMET, TAS, MEYDAN, TAS_DUVAR, DOGU, KUCUK } from './patnos-cami-veri.js';

const SIVA = 0, KESME = 1, SAC = 2, KURSUN = 3, KEMER = 4, KAPI_T = 5, ALMASIK = 6, KORKULUK = 7, ISIK = 8, DOSEME = 9, CIMEN = 10, PENCERE = 11, TAS_K = 12, BASAMAK = 13, MERMER = 14, HASIR = 15, SEBEKE = 16, KEMER_A = 17, PENCERE_K = 18, KAFES_P = 19, TACKAPI = 20, AHSAP = 21, MADALYON = 22, CELIK = 23, ZIKZAK = 24, NIS = 25, KAPI_D = 26;
const T2 = Math.PI * 2, kis = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)), bir = (v) => Math.round(v * 10) / 10;
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const cift = (p) => (Array.isArray(p[0]) ? p : Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]));

// ---------- Malzeme ----------
const GLSL_BAS = `varying vec4 vKod; uniform float uCamiGece; float camiPz; float camiMt; vec3 camiIs;
float camiR(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float camiN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(camiR(i), camiR(i + vec2(1., 0.)), f.x), mix(camiR(i + vec2(0., 1.)), camiR(i + vec2(1.)), f.x), f.y); }
float camiCz(float f, float en, float w) { return smoothstep(0.5 - en - w, 0.5 - en * 0.5, f); }`;
const GLSL_RENK = `camiPz = -1.; camiMt = 0.; camiIs = vec3(0.);
{ float T = floor(vKod.z + 0.5), e = vKod.w; vec2 q = vKod.xy, w = max(fwidth(q), vec2(1e-5)); vec3 D = diffuseColor.rgb; float f = max(w.x, w.y);
  if (T < 0.5) { D *= mix(0.84, 1., smoothstep(-0.2, 0.9, q.y)) * (0.97 + 0.06 * camiR(floor(q / 3.))); camiIs = D * e; }
  else if (T < 1.5) { vec2 b = vec2(q.x / 0.62 + 0.5 * mod(floor(q.y / 0.31), 2.), q.y / 0.31), g = abs(fract(b) - 0.5), wb = w / vec2(0.62, 0.31); float son = 1. - smoothstep(0.18, 0.6, max(wb.x, wb.y)), r = camiR(floor(b));
    D *= mix(1., 0.74 + 0.5 * r, son); D = mix(D, D * 0.55 + 0.1, max(camiCz(g.x, 0.03, wb.x), camiCz(g.y, 0.055, wb.y)) * son * 0.7); camiIs = D * e; }
  else if (T < 2.5) { float x = fract(q.x / 0.33), wx = w.x / 0.33, son = 1. - smoothstep(0.2, 0.7, wx); D *= mix(1., 0.84 + 0.34 * smoothstep(0., 0.14 + wx, x) * (1. - smoothstep(0.24, 0.4 + wx, x)), son); D *= 0.95 + 0.1 * camiR(floor(vec2(q.x / 1.1, 3.))); camiPz = 0.5; camiMt = 0.12; }
  else if (T < 3.5) { float g = abs(fract(q.x) - 0.5), son = 1. - smoothstep(0.15, 0.5, w.x), h = abs(fract(q.y / 1.3) - 0.5); D *= mix(1., 0.95 + 0.1 * camiR(floor(vec2(q.x, q.y / 1.3))), son); D *= 1. + son * (0.32 * camiCz(g, 0.04, w.x) - 0.1 * camiCz(h, 0.02, w.y / 1.3)); D *= 0.88 + 0.24 * camiN(q * vec2(0.9, 0.35)); camiPz = 0.42; camiMt = 0.22; camiIs = D * e; }
  else if (T < 5.5) { float H = mod(e, 10.), k = floor(e / 10.), d = q.y > H - 1. ? length(vec2(q.x, q.y - H + 1.)) : abs(q.x), sv = 1. - smoothstep(1. - f, 1. + f, d), ic = (1. - smoothstep(0.78 - f, 0.78 + f, d)) * smoothstep(0.13 - f, 0.13 + f, q.y), son = 1. - smoothstep(0.06, 0.25, f);
    vec3 S = mix(D * 1.1, vec3(0.6, 0.56, 0.48), step(D.r, 0.35)); D = mix(D, S, sv);
    if (T < 4.5) { float kl = (1. - smoothstep(0.035, 0.035 + f, min(abs(q.x), abs(fract(q.y / 0.62 + 0.5) - 0.5) * 0.62))) * son; vec3 cam = vec3(0.028, 0.036, 0.045) + 0.05 * smoothstep(0.3, 1., q.y / H); D = mix(D, mix(cam, vec3(0.5, 0.49, 0.46), kl), ic); camiPz = mix(0.86, 0.14, ic * (1. - kl)); camiIs = ic * (1. - 0.75 * kl) * k / 9. * vec3(1., 0.66, 0.3); }
    else { vec3 A = k < 0.5 ? vec3(0.09, 0.04, 0.022) : k < 1.5 ? vec3(0.2, 0.055, 0.035) : k < 2.5 ? vec3(0.07, 0.13, 0.11) : vec3(0.55); vec2 p = vec2(abs(abs(q.x) - 0.39), abs(fract(q.y / 0.95) - 0.5)); float pn = max(camiCz(1. - 2. * p.x - 0.5, 0.0, 0.) * 0., max(1. - smoothstep(0.02, 0.02 + f, abs(q.x)), smoothstep(0.27 - f, 0.3, p.x) * 0.5 + smoothstep(0.38 - f, 0.42, p.y) * 0.5)); D = mix(D, A * (1.25 - 0.6 * pn * son), ic); camiPz = mix(0.86, 0.55, ic); } }
  else if (T < 6.5) { float t = mod(floor(q.x), 2.), g = abs(fract(q.x) - 0.5), son = 1. - smoothstep(0.2, 0.7, w.x); D = mix(D * 1.03, vec3(0.27, 0.225, 0.2), t * 0.72); D *= 1. - 0.3 * camiCz(g, 0.04, w.x) * son; }
  else if (T < 7.5) { float x = abs(fract(q.x / 0.24) - 0.5), wx = w.x / 0.24, son = 1. - smoothstep(0.25, 0.8, wx); D *= mix(0.78, 1. - 0.62 * (1. - smoothstep(0.2, 0.26 + wx, x)) * smoothstep(0.16, 0.24, q.y) * (1. - smoothstep(0.78, 0.86, q.y)), son); camiIs = D * e; }
  else if (T < 8.5) { camiIs = D * e; }
  else if (T < 9.5) { vec2 b = q / vec2(0.6, 0.4), g = abs(fract(b) - 0.5), wb = w / vec2(0.6, 0.4), B = floor(q / 3.6); float son = 1. - smoothstep(0.15, 0.5, max(wb.x, wb.y)); D *= mix(1., 0.86 + 0.24 * camiR(floor(b)), son); D *= 0.94 + 0.12 * camiR(B); D *= 1. - 0.28 * son * max(camiCz(g.x, 0.03, wb.x), camiCz(g.y, 0.04, wb.y)); camiPz = 0.8; }
  else if (T < 10.5) { D *= 0.62 + 0.4 * camiN(q * 0.7) + 0.4 * camiN(q * 5.3) * (1. - smoothstep(0.1, 0.4, f)); D = mix(D, vec3(0.17, 0.125, 0.08), 0.6 * smoothstep(0.58, 0.8, camiN(q * 0.42 + 3.))); camiPz = 0.97; }
  else if (T < 11.5) { float H = mod(e, 10.), k = floor(e / 10.), r = min(1. - abs(q.x), min(q.y, H - q.y)), ic = smoothstep(0.15 - f, 0.15 + f, r), kl = 1. - smoothstep(0.045, 0.045 + f, min(abs(q.x), abs(q.y - H * 0.7))); vec3 cam = vec3(0.03, 0.038, 0.048) + 0.05 * q.y / H; D = mix(vec3(0.62, 0.61, 0.58), cam, ic * (1. - kl)); camiPz = mix(0.7, 0.14, ic); camiIs = ic * (1. - kl) * k / 9. * vec3(1., 0.72, 0.4); }
  else if (T < 12.5) { vec2 s = vec2(0.92, 0.46), b = vec2(q.x / s.x + 0.5 * mod(floor(q.y / s.y), 2.), q.y / s.y), g = abs(fract(b) - 0.5), wb = w / s; float son = 1. - smoothstep(0.15, 0.55, max(wb.x, wb.y)), r = camiR(floor(b)), r2 = camiR(floor(b) + 7.3);
    D *= mix(1., 0.955 + 0.085 * r, son); D *= mix(vec3(1.), vec3(1.01, 0.988, 0.955), r2 * son); D *= 0.92 + 0.1 * camiN(q * vec2(0.5, 0.22)) + 0.06 * camiN(q * vec2(2.4, 0.4) + 9.); D *= 1. - 0.13 * son * max(camiCz(g.x, 0.005, wb.x), camiCz(g.y, 0.01, wb.y));
    if (q.y < 400.) D *= mix(0.84, 1., smoothstep(-0.2, 1.2, q.y)); camiPz = 0.84; camiIs = D * e; }
  else if (T < 13.5) { float y = fract(q.y), son = 1. - smoothstep(0.2, 0.7, w.y); D *= mix(0.88, mix(0.68, 1., smoothstep(0.3 - w.y, 0.3 + w.y, y)), son); camiPz = 0.5; }
  else if (T < 14.5) { vec2 b = q / vec2(1.2, 0.6), g = abs(fract(b) - 0.5), wb = w / vec2(1.2, 0.6); float son = 1. - smoothstep(0.15, 0.5, max(wb.x, wb.y)); D *= 0.92 + 0.1 * camiR(floor(b)); D *= 0.93 + 0.1 * camiN(q * vec2(1.3, 2.1)); D *= 1. - 0.18 * son * max(camiCz(g.x, 0.015, wb.x), camiCz(g.y, 0.025, wb.y)); camiPz = 0.5; }
  else if (T < 15.5) { vec2 b = q / 0.5, h = floor(b), p = fract(b); if (mod(h.x + h.y, 2.) > 0.5) p = p.yx; float wb = f / 0.5, son = 1. - smoothstep(0.06, 0.34, wb), k = floor(p.y * 2.), r = camiR(h + vec2(k * 0.37, k * 0.71)), dz = max(camiCz(abs(p.x - 0.5), 0.011, wb), camiCz(abs(fract(p.y * 2.) - 0.5), 0.022, wb * 2.)) * son, n = camiN(q * 0.3);
    D *= mix(1., 0.8 + 0.36 * r, son); D *= 0.86 + 0.2 * camiN(q * 0.16 + 5.) + 0.1 * camiN(q * 3.1); D *= 1. - 0.5 * dz; D = mix(D, vec3(0.07, 0.085, 0.035), dz * smoothstep(0.55, 0.8, n) * 0.7); camiPz = 0.86; }
  else if (T < 16.5) { vec2 p = fract(vec2(q.x, q.y * 0.95) / 0.19) - 0.5; float wx = max(w.x, w.y * 0.95) / 0.19, son = 1. - smoothstep(0.35, 1.1, wx), l = length(p), a = abs(abs(p.x) - abs(p.y)), dolu = max(1. - smoothstep(0.075, 0.075 + wx, a), 1. - smoothstep(0.05, 0.05 + wx, abs(l - 0.36))), ic = step(0.13, q.y) * step(q.y, 0.86);
    D *= mix(1., mix(0.56, mix(0.1, 1., dolu), son), ic); camiPz = 0.55; camiIs = D * e; }
  else if (T < 17.5) { float H = mod(e, 10.), k = floor(e / 10.), u = step(H - 1., q.y), son = 1. - smoothstep(0.05, 0.3, f), d = u > 0.5 ? length(vec2(q.x, q.y - H + 1.)) : abs(q.x), sv = 1. - smoothstep(1. - f, 1. + f, d), ic = 1. - smoothstep(0.72 - f, 0.72 + f, d), t = mod(floor(atan(q.x, max(q.y - H + 1., 0.0001)) / 3.14159 * 13. + 20.5), 2.);
    vec3 A = u > 0.5 ? mix(D * 1.05, vec3(0.3, 0.235, 0.21), t * 0.8 * mix(0.5, 1., son)) : D * mix(0.8, 1.08, smoothstep(0., 0.12, min(1. - d, d - 0.72))); D = mix(D, A, sv); D = mix(D, D * vec3(0.16, 0.155, 0.15) * (0.5 + 1.1 * (1. - q.y / H)), ic); camiPz = 0.85; camiIs = ic * k / 9. * vec3(1., 0.66, 0.3) * 0.8; }
  else if (T < 18.5) { float H = mod(e, 10.), k = floor(e / 10.), r = min(1. - abs(q.x), min(q.y, H - q.y)), ic = smoothstep(0.24 - f, 0.24 + f, r), son = 1. - smoothstep(0.05, 0.22, f), kl = max(1. - smoothstep(0.035, 0.035 + f, abs(fract(q.x * 1.6 + 0.5) - 0.5) / 1.6), 1. - smoothstep(0.03, 0.03 + f, abs(fract(q.y * 1.3) - 0.5) / 1.3)) * son; vec3 cam = vec3(0.022, 0.026, 0.032) + 0.045 * smoothstep(0.3, 1., q.y / H) * (1. - smoothstep(H - 0.75, H - 0.35, q.y));
    D *= mix(1.06, 0.82, (1. - smoothstep(0., 0.05 + f, abs(r - 0.2))) * son); D = mix(D, mix(cam, vec3(0.05, 0.048, 0.045), kl), ic); camiPz = mix(0.8, 0.2, ic * (1. - kl)); camiIs = ic * (1. - kl) * k / 9. * vec3(1., 0.72, 0.4); }
  else if (T < 19.5) { float H = mod(e, 10.), k = floor(e / 10.), d = q.y > H - 1. ? length(vec2(q.x, q.y - H + 1.)) : abs(q.x), sv = 1. - smoothstep(1. - f, 1. + f, d), ic = (1. - smoothstep(0.76 - f, 0.76 + f, d)) * smoothstep(0.2 - f, 0.2 + f, q.y), wb = f / 0.42, son = 1. - smoothstep(0.2, 0.7, wb); vec2 p = q / vec2(0.42, 0.364); p.x += 0.5 * mod(floor(p.y), 2.); float gz = 1. - smoothstep(0.34 - wb, 0.34 + wb, length((fract(p) - 0.5) * vec2(1., 0.9)));
    D = mix(D, D * (1.07 - 0.25 * (1. - smoothstep(0., 0.05 + f, abs(d - 0.8)))), sv); vec3 kr = vec3(0.028, 0.032, 0.04), ak = D * 0.8; D = mix(D, mix(mix(ak, kr, 0.62), mix(ak, kr, gz), son), ic); camiPz = 0.7; camiIs = ic * mix(0.45, gz, son) * k / 9. * vec3(1., 0.66, 0.3); }
  else if (T < 20.5) { float x = abs(q.x), y = q.y, son = 1. - smoothstep(0.03, 0.14, f), k1 = max(x - 2.9, y - 7.2), ln = 0.; D *= 0.92 + 0.12 * camiN(q * vec2(1.2, 2.6)); ln = max(ln, 1. - smoothstep(0.018, 0.018 + f, abs(k1 + 0.14))); ln = max(ln, 1. - smoothstep(0.018, 0.018 + f, abs(k1 + 0.52))); ln = max(ln, 1. - smoothstep(0.03, 0.03 + f, abs(k1 + 0.78))); D *= 1. - 0.42 * ln;
    float bz = step(k1, -0.16) * step(-0.5, k1), bt = (x > 2.38 ? y : q.x) / 0.34; D *= 1. - 0.3 * bz * son * smoothstep(0.1, 0.16, abs(length(vec2(fract(bt) - 0.5, (k1 + 0.33) / 0.34)) - 0.32) < 0.07 ? 1. : 0.);
    float ic = smoothstep(-f, f, 5.55 - 0.75 * x - 0.4 * x * x - y) * (1. - smoothstep(1.62 - f, 1.62 + f, x)), kt = (y - 3.35) / 0.36, ds = fract(q.x / 0.36 + 0.5 * mod(floor(kt), 2.)); vec3 N = D * (y > 3.35 ? 0.4 + 0.36 * son * (1. - abs(ds - 0.5) * 2.) * (0.35 + 0.65 * fract(kt)) + 0.1 : 0.7); D = mix(D, N, ic);
    float sv = (1. - smoothstep(1.36 - f, 1.36 + f, x)) * (1. - smoothstep(3.08 - f, 3.08 + f, y)), kp = (1. - smoothstep(1.12 - f, 1.12 + f, x)) * (1. - smoothstep(2.82 - f, 2.82 + f, y)); D = mix(D, diffuseColor.rgb * 0.95, sv); vec2 p = vec2(abs(x - 0.56), abs(fract(y / 0.94) - 0.5)); float pn = max(1. - smoothstep(0.02, 0.02 + f, x), max(smoothstep(0.36 - f, 0.4, p.x), smoothstep(0.38 - f, 0.42, p.y))); D = mix(D, vec3(0.085, 0.042, 0.024) * (1.25 - 0.65 * pn * son), kp);
    float lv = step(x, 0.95) * step(abs(y - 6.12), 0.24); D = mix(D, mix(vec3(0.03, 0.05, 0.045), vec3(0.42, 0.3, 0.1), son * step(0.52, camiN(q * vec2(9., 14.))) * step(abs(y - 6.12), 0.15) * step(x, 0.85)), lv); camiPz = mix(0.55, 0.5, kp); camiIs = D * e; }
  else if (T < 21.5) { float x = fract(q.x / 0.6), wx = w.x / 0.6, son = 1. - smoothstep(0.2, 0.6, wx); D *= mix(1., 0.86 + 0.3 * camiR(vec2(floor(q.x / 0.6), 2.)), son); D *= 0.9 + 0.2 * camiN(q * vec2(9., 0.9)); D *= 1. - 0.5 * son * (1. - smoothstep(0.02, 0.03 + wx, abs(x - 0.5))); camiPz = 0.6; }
  else if (T < 22.5) { float d = length(q), a = atan(q.y, q.x), sv = 1. - smoothstep(1. - f, 1. + f, d), yl = smoothstep(-f, f, 0.5 + 0.2 * cos(a * 8.) - d) * smoothstep(-f, f, d - 0.2), hl = max(1. - smoothstep(0.035, 0.035 + f, abs(d - 0.93)), 1. - smoothstep(0.02, 0.02 + f, abs(d - 0.78))); vec3 A = mix(D * 0.72, D * 1.12, yl); A = mix(A, vec3(0.2, 0.19, 0.18), hl * 0.7); D = mix(D, A, sv); camiIs = D * e; }
  else if (T < 23.5) { camiPz = 0.3; camiMt = 0.4; }
  else if (T < 24.5) { float t = abs(fract(q.x / 0.24) - 0.5) * 0.09, y = (q.y + t) / 0.13, x = q.x / 0.24 + 0.5 * mod(floor(y), 2.), wb = f / 0.13, son = 1. - smoothstep(0.15, 0.6, wb); D *= mix(1., 0.86 + 0.26 * camiR(floor(vec2(x, y))), son); D *= 0.84 + 0.22 * camiN(q * 0.2) + 0.1 * camiN(q * 1.6); D *= 1. - 0.5 * son * max(camiCz(abs(fract(x) - 0.5), 0.025, w.x / 0.24), camiCz(abs(fract(y) - 0.5), 0.05, wb)); camiPz = 0.88; }
  else if (T < 25.5) { float H = mod(e, 10.), d = q.y > H - 1. ? length(vec2(q.x, q.y - H + 1.)) : abs(q.x), sv = 1. - smoothstep(1. - f, 1. + f, d), ic = (1. - smoothstep(0.78 - f, 0.78 + f, d)) * smoothstep(0.12, 0.12 + f, q.y), m = smoothstep(H - 1.7, H - 0.3, q.y); D *= mix(1., 1.06, sv); D *= mix(1., 0.84 - 0.3 * m * (0.5 + 0.5 * step(0.5, fract(q.y * 3.))), ic); camiPz = 0.85; }
  else { float H = mod(e, 10.), k = floor(e / 10.), r = min(1. - abs(q.x), H - q.y), ic = smoothstep(0.2 - f, 0.2 + f, r), son = 1. - smoothstep(0.06, 0.25, f); vec3 A = k < 0.5 ? vec3(0.1, 0.046, 0.026) : vec3(0.15, 0.04, 0.03); vec2 p = vec2(abs(abs(q.x) - 0.4), abs(fract(q.y / 1.05) - 0.5)); float pn = max(1. - smoothstep(0.02, 0.02 + f, abs(q.x)), max(smoothstep(0.27 - f, 0.3, p.x), smoothstep(0.4 - f, 0.44, p.y)));
    D *= mix(1.08, 0.8, (1. - smoothstep(0., 0.05 + f, abs(r - 0.17))) * son); D = mix(D, A * (1.25 - 0.6 * pn * son) * (1. - 0.45 * smoothstep(H - 0.6, H - 0.2, q.y)), ic); camiPz = mix(0.8, 0.5, ic); }
  diffuseColor.rgb = D; }`;
let ortak = null;
function malzemeler(mobil) {
  if (ortak?.mobil === mobil) return ortak;
  const uGece = { value: 0 }, yap = (oz) => { const m = AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, ...oz }); m.userData.outlineParameters = { visible: false }; return m; };
  const m = yap({ vertexColors: true }), once = m.onBeforeCompile, anahtar = m.customProgramCacheKey.bind(m); m.name = 'patnos_cami';
  m.onBeforeCompile = (s, r) => {
    once?.call(m, s, r); s.uniforms.uCamiGece = uGece;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKod; varying vec4 vKod;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKod = aKod;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL_BAS}`).replace('#include <color_fragment>', `#include <color_fragment>\n${GLSL_RENK}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (camiPz >= 0.) roughnessFactor = camiPz;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, camiMt);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += camiIs * uCamiGece;');
  };
  m.customProgramCacheKey = () => anahtar() + '|patnos-cami-2';
  // parmaklık: dik ve yatay ince demirler, saydam doku (0,8 m × 1,1 m'lik göz)
  const n = 128, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dik = i % 16 < 2, yat = j % 25 < 2 || j < 4 || j > 123, k = (j * n + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = dik || yat ? 255 : 0; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = mobil ? 1 : 4; t.needsUpdate = true;
  const kafes = yap({ color: '#17191b', map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }); kafes.name = 'patnos_cami_kafes';
  return (ortak = { mobil, m, kafes, uGece });
}

// ---------- Örgü ve yerel çerçeve ----------
const RENK = new Map(), renkAl = (h) => { let c = RENK.get(h); if (!c) { const q = new THREE.Color(h); RENK.set(h, (c = [q.r, q.g, q.b])); } return c; };
class Orgu {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  // N: dışbükey çokgen; dis: yüzün baktığı yön (sırayı kendisi düzeltir); q: köşe başına (x, y) kodu, verilmezse yüzeyin metresi; ek: sayı ya da köşe başına
  cok(N, renk, dis, { nk = null, tip = SIVA, q = null, ek = 0, O = [0, 0, 0] } = {}) {
    const a = N[0], g = [0, 0, 0]; for (let k = 1; k + 1 < N.length; k++) { const b = N[k], c = N[k + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; g[0] += u[1] * v[2] - u[2] * v[1]; g[1] += u[2] * v[0] - u[0] * v[2]; g[2] += u[0] * v[1] - u[1] * v[0]; }
    const l = Math.hypot(...g); if (l < 1e-7) return; const ters = g[0] * dis[0] + g[1] * dis[1] + g[2] * dis[2] < 0, [nx, ny, nz] = g.map((v) => (ters ? -v : v) / l), k0 = this.p.length / 3, r = renkAl(renk), hl = Math.hypot(nx, nz) || 1, hx = nz / hl, hz = -nx / hl;
    N.forEach((v, i) => {
      this.p.push(v[0], v[1], v[2]); this.n.push(...(nk ? nk[i] : [nx, ny, nz])); this.c.push(...r); const dx = v[0] - O[0], dy = v[1] - O[1], dz = v[2] - O[2];
      const X = q ? q[i][0] : Math.abs(ny) > 0.97 ? dx : dx * hx + dz * hz, Y = q ? q[i][1] : Math.abs(ny) > 0.97 ? dz + 500 : Math.abs(ny) < 0.3 ? dy : dx * ny * hz + dy * (nz * hx - nx * hz) - dz * ny * hx + 500;
      this.k.push(X, Y, tip, Array.isArray(ek) ? ek[i] : ek);
    });
    for (let k = 1; k + 1 < N.length; k++) this.i.push(k0, k0 + (ters ? k + 1 : k), k0 + (ters ? k : k + 1));
  }
  geo([ox, oy, oz], uv = false) {
    const g = new THREE.BufferGeometry(), P = new Float32Array(this.p); for (let i = 0; i < P.length; i += 3) { P[i] -= ox; P[i + 1] -= oy; P[i + 2] -= oz; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.k.filter((_, i) => i % 4 < 2), 2)); else { g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aKod', new THREE.Float32BufferAttribute(this.k, 4)); }
    g.computeBoundingSphere(); return g;
  }
}
// Yerel çerçeve: u doğuya, v güneye, y çerçevenin kotundan yukarı. Noktalar [u, v, y], yönler [du, dv, dy].
function cerceve(S, [ox, oz], aci, Y0, G = S.G) {
  const r = (aci * Math.PI) / 180, a = Math.cos(r), b = Math.sin(r);
  return { S, G, O: [ox, Y0, oz], Y0, mobil: S.mobil, a, b, W: (u, v) => [ox + a * u - b * v, oz + b * u + a * v], P: (u, v, y) => [ox + a * u - b * v, Y0 + y, oz + b * u + a * v], D: (u, v, y = 0) => [a * u - b * v, y, b * u + a * v], ic: (x, z) => [a * (x - ox) + b * (z - oz), -b * (x - ox) + a * (z - oz)] };
}
const cok = (C, N, renk, dis, o = {}) => C.G.cok(N.map((p) => C.P(...p)), renk, C.D(...dis), { ...o, tip: o.tip ?? (C.tas && TASLI.has(renk) ? TAS_K : SIVA), O: C.O, nk: o.nk ? o.nk.map((n) => C.D(...n)) : null });
const engel = (C, u0, v0, u1, v1, r = 0.12) => C.S.engel.push([...C.W(u0, v0), ...C.W(u1, v1), r]);
const engelKutu = (C, u0, v0, u1, v1, yon = 'KGDB') => { const r = 0.12; if (yon.includes('K')) engel(C, u0, v0 + r, u1, v0 + r); if (yon.includes('G')) engel(C, u0, v1 - r, u1, v1 - r); if (yon.includes('B')) engel(C, u0 + r, v0, u0 + r, v1); if (yon.includes('D')) engel(C, u1 - r, v0, u1 - r, v1); };
const YON = { K: [0, -1], G: [0, 1], D: [1, 0], B: [-1, 0] };
function kutu(C, u0, v0, u1, v1, y0, y1, renk, { tip, ust = renk, ustTip, yuz = 'KGDB', alt = false, ek = 0 } = {}) {
  if (u0 > u1) [u0, u1] = [u1, u0]; if (v0 > v1) [v0, v1] = [v1, v0];
  const K = { K: [u0, v0, u1, v0], G: [u0, v1, u1, v1], D: [u1, v0, u1, v1], B: [u0, v0, u0, v1] };
  for (const h of yuz) { const [a, b, c, d] = K[h]; cok(C, [[a, b, y0], [c, d, y0], [c, d, y1], [a, b, y1]], renk, [...YON[h], 0], { tip, ek }); }
  const q = (y) => [[u0, v0, y], [u1, v0, y], [u1, v1, y], [u0, v1, y]]; if (ust) cok(C, q(y1), ust, [0, 0, 1], { tip: ustTip }); if (alt) cok(C, q(y0), alt === true ? renk : alt, [0, 0, -1]);
}
// yüz: s boyunca, y yukarı, o dışarı; kenar K G D B ya da açı
const yuz = (k, c) => { const n = YON[k]; return { n, t: n[0] ? [0, 1] : [1, 0], p: (s, y, o = 0) => (n[0] ? [c + n[0] * o, s, y] : [s, c + n[1] * o, y]) }; };
const yuzA = (u, v, t, R) => { const c = Math.cos(t), s = Math.sin(t); return { n: [c, s], t: [-s, c], p: (e, y, o = 0) => [u + c * (R + o) - s * e, v + s * (R + o) + c * e, y] }; };
const dort = (C, F, s0, s1, y0, y1, renk, o = 0.04, ek = {}) => cok(C, [F.p(s0, y0, o), F.p(s1, y0, o), F.p(s1, y1, o), F.p(s0, y1, o)], renk, [...F.n, 0], ek);
// kemerli ya da dikdörtgen açıklık (tek dörtgen): s orta, y alt, w × h; k: gece parlaklığı 0–9 (kapıda renk)
const acik = (C, F, s, y, w, h, renk, { tip = KEMER, k, o = 0.04 } = {}) => { const H = Math.min(9.9, h / (w / 2)), g = k ?? (C.S.ras() < 0.6 ? 3 + Math.floor(C.S.ras() * 3) : 1); dort(C, F, s - w / 2, s + w / 2, y, y + h, renk, o, { tip, q: [[-1, 0], [1, 0], [1, H], [-1, H]], ek: H + 10 * g }); };
const sira = (C, F, s0, s1, n, y, w, h, renk, ek) => { for (let i = 0; i < n; i++) acik(C, F, n > 1 ? s0 + ((s1 - s0) * i) / (n - 1) : (s0 + s1) / 2, y, w, h, renk, ek); };
function silindir(C, u, v, y0, y1, r0, r1, n, renk, { a0 = 0, a1 = T2, duz = false, tip, dilim = 0, ek = 0 } = {}) {
  const da = (a1 - a0) / n, eg = (r0 - r1) / (y1 - y0 || 1e-3), nl = Math.hypot(1, eg), nr = (t) => [Math.cos(t) / nl, Math.sin(t) / nl, eg / nl], p = (t, r, y) => [u + Math.cos(t) * r, v + Math.sin(t) * r, y], R = Math.max(r0, r1), e0 = Array.isArray(ek) ? ek[0] : ek, e1 = Array.isArray(ek) ? ek[1] : ek;
  for (let i = 0; i < n; i++) {
    const a = a0 + da * i, b = a + da, m = (a + b) / 2, x0 = dilim ? (i * dilim) / n : a * R, x1 = dilim ? ((i + 1) * dilim) / n : b * R, kr = tip === KORKULUK || tip === SEBEKE, h0 = kr ? 0 : y0, h1 = kr ? 1 : y1;
    if (r1 > 1e-3) cok(C, [p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1)], renk, [Math.cos(m), Math.sin(m), eg], { tip, q: [[x0, h0], [x1, h0], [x1, h1], [x0, h1]], ek: [e0, e0, e1, e1], nk: duz ? null : [nr(a), nr(b), nr(b), nr(a)] });
    else cok(C, [p(a, r0, y0), p(b, r0, y0), [u, v, y1]], renk, [Math.cos(m), Math.sin(m), eg], { tip, q: [[x0, h0], [x1, h0], [(x0 + x1) / 2, h1]], ek: [e0, e0, e1], nk: duz ? null : [nr(a), nr(b), nr(m)] });
  }
}
const tabla = (C, u, v, y, r, n, renk, yon = 1, tip = undefined, { a0 = 0, a1 = T2, ek = 0 } = {}) => cok(C, Array.from({ length: n + (a1 - a0 < T2 - 0.01 ? 1 : 0) }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return [u + Math.cos(t) * r, v + Math.sin(t) * r, y]; }), renk, [0, 0, yon], { tip, ek });
function kubbe(C, u, v, y, r, h, renk, { n = 12, m = 4, a0 = 0, a1 = T2, dilim = 16, ek = 0 } = {}) {
  const da = (a1 - a0) / n, L = (dilim * (a1 - a0)) / T2, p = (t, f) => [u + Math.cos(t) * Math.cos(f) * r, v + Math.sin(t) * Math.cos(f) * r, y + Math.sin(f) * h], nk = (t, f) => { const a = Math.cos(f) / r, b = Math.sin(f) / h, l = Math.hypot(a, b); return [(Math.cos(t) * a) / l, (Math.sin(t) * a) / l, b / l]; }, yay = (Math.PI / 2) * ((r + h) / 2);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const f0 = (j / m) * (Math.PI / 2), f1 = ((j + 1) / m) * (Math.PI / 2), a = a0 + da * i, b = a + da, x0 = (L * i) / n, x1 = (L * (i + 1)) / n, y0 = (yay * j) / m, y1 = (yay * (j + 1)) / m, son = j === m - 1, orta = (a + b) / 2;
    cok(C, son ? [p(a, f0), p(b, f0), [u, v, y + h]] : [p(a, f0), p(b, f0), p(b, f1), p(a, f1)], renk, [Math.cos(orta), Math.sin(orta), 0.6], { tip: KURSUN, ek, q: son ? [[x0, y0], [x1, y0], [(x0 + x1) / 2, y1]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], nk: son ? [nk(a, f0), nk(b, f0), [0, 0, 1]] : [nk(a, f0), nk(b, f0), nk(b, f1), nk(a, f1)] });
  }
}
const ALTIN = '#c8983a';
// küre lamba: y alt nokta
const kure = (C, u, v, y, r, n, renk, ek) => { const o = { tip: ISIK, ek }; silindir(C, u, v, y, y + r * 0.5, r * 0.35, r * 0.87, n, renk, o); silindir(C, u, v, y + r * 0.5, y + r * 1.5, r * 0.98, r * 0.98, n, renk, o); silindir(C, u, v, y + r * 1.5, y + r * 2, r * 0.87, 0, n, renk, o); };
// alem: ince mil, boğum ve (yakın camilerde) hilal
function alem(C, u, v, y, h, { hilal = 0, renk = ALTIN } = {}) {
  const r = h * 0.09; if (C.mobil) { silindir(C, u, v, y, y + h, r, 0, 3, renk); return; }
  silindir(C, u, v, y, y + h, r * 0.5, 0, 4, renk); silindir(C, u, v, y + h * 0.08, y + h * 0.26, r * 0.5, r * 1.6, 5, renk); silindir(C, u, v, y + h * 0.26, y + h * 0.42, r * 1.6, 0.02, 5, renk);
  if (hilal) for (const s of [-1, 1]) for (let i = 0; i < hilal; i++) { const R = h * 0.2, q = (t, k) => { const a = -Math.PI / 2 + (t - 0.5) * 5.1, e = k ? 0.98 : 1; return [u + Math.cos(a) * R * (k ? 0.74 : 1) * e, v, y + h * 0.88 + (k ? R * 0.24 : 0) + Math.sin(a) * R * (k ? 0.74 : 1)]; }; cok(C, [q(i / hilal, 0), q((i + 1) / hilal, 0), q((i + 1) / hilal, 1), q(i / hilal, 1)], renk, [0, s, 0]); }
}
// kırma dam: saçak, alın tahtası, dört eğim
function kirma(C, u0, v0, u1, v1, y, yuk, renk, { sacak = 0.5, alin = '#8d8a84', kal = 0.2, tip = SAC, alt = true } = {}) {
  const a = u0 - sacak, b = v0 - sacak, c = u1 + sacak, d = v1 + sacak, uzun = c - a >= d - b, g = Math.min(c - a, d - b) / 2, um = (a + c) / 2, vm = (b + d) / 2, A = uzun ? [a + g, vm, y + yuk] : [um, b + g, y + yuk], B = uzun ? [c - g, vm, y + yuk] : [um, d - g, y + yuk], K = [[a, b, y], [c, b, y], [c, d, y], [a, d, y]], o = { tip };
  cok(C, uzun ? [K[0], K[1], B, A] : [K[0], K[1], A], renk, [0, -1, 1], o); cok(C, uzun ? [K[2], K[3], A, B] : [K[2], K[3], B], renk, [0, 1, 1], o); cok(C, uzun ? [K[1], K[2], B] : [K[1], K[2], B, A], renk, [1, 0, 1], o); cok(C, uzun ? [K[3], K[0], A] : [K[3], K[0], A, B], renk, [-1, 0, 1], o);
  if (kal) kutu(C, a, b, c, d, y - kal, y, alin, { ust: null, alt });
}
// piramit başlık (kule ve sütun başlarının kurşun örtüsü)
function baslik(C, u0, v0, u1, v1, y, yuk, renk, sacak = 0.2, kal = 0.14, tip = SAC) { if (u0 > u1) [u0, u1] = [u1, u0]; if (v0 > v1) [v0, v1] = [v1, v0]; const a = u0 - sacak, b = v0 - sacak, c = u1 + sacak, d = v1 + sacak, t = [(a + c) / 2, (b + d) / 2, y + kal + yuk], K = [[a, b], [c, b], [c, d], [a, d]].map((q) => [...q, y + kal]); kutu(C, a, b, c, d, y, y + kal, tip === KURSUN ? KENAR : renk, { ust: null, alt: !C.mobil }); K.forEach((q, i) => { const s = K[(i + 1) % 4]; cok(C, [q, s, t], renk, [(q[0] + s[0]) / 2 - t[0], (q[1] + s[1]) / 2 - t[1], 1], { tip }); }); }
// kemer dizisi: L = [{ s, r, y, a, b }] (kemer ortası, yarıçapı, üzengi kotu, gözün iki ucu); üstü yUst'e kadar duvar
function kemerler(C, F, L, { ust, kal, renk, ic = renk, n = C.mobil ? 6 : 12, tas = 0, tasG = 0.5, arka = true }) {
  const D = (ds, dn, dy) => [F.t[0] * ds + F.n[0] * dn, F.t[1] * ds + F.n[1] * dn, dy];
  for (const { s, r, y, a, b } of L) {
    for (const [p, q] of [[a, s - r], [s + r, b]]) if (q - p > 0.02) { dort(C, F, p, q, y, ust, renk, 0); if (arka) cok(C, [F.p(p, y, -kal), F.p(q, y, -kal), F.p(q, ust, -kal), F.p(p, ust, -kal)], ic, D(0, -1, 0)); cok(C, [F.p(p, y, 0), F.p(q, y, 0), F.p(q, y, -kal), F.p(p, y, -kal)], renk, [0, 0, -1]); }
    for (let i = 0; i < n; i++) {
      const k = (j, R = r) => { const t = Math.PI * (1 - j / n); return [s + Math.cos(t) * R, y + Math.sin(t) * R]; }, A = k(i), B = k(i + 1), m = Math.PI * (1 - (i + 0.5) / n);
      cok(C, [F.p(...A, 0), F.p(...B, 0), F.p(B[0], ust, 0), F.p(A[0], ust, 0)], renk, D(0, 1, 0)); if (arka) cok(C, [F.p(...A, -kal), F.p(...B, -kal), F.p(B[0], ust, -kal), F.p(A[0], ust, -kal)], ic, D(0, -1, 0));
      cok(C, [F.p(...A, 0), F.p(...B, 0), F.p(...B, -kal), F.p(...A, -kal)], ic, D(-Math.cos(m), 0, -Math.sin(m)));
      if (tas) { const sik = ([p, h]) => [kis(p, a, b), h], E = sik(k(i, r + tasG)), G = sik(k(i + 1, r + tasG)), x0 = (i / n) * tas, x1 = ((i + 1) / n) * tas; cok(C, [F.p(...A, 0.05), F.p(...B, 0.05), F.p(...G, 0.05), F.p(...E, 0.05)], renk, D(0, 1, 0), { tip: ALMASIK, q: [[x0, 0], [x1, 0], [x1, 1], [x0, 1]] }); }
    }
  }
}
// kareden çokgene geçen minare pabucu
function pabuc(C, u, v, y0, y1, yari, r, n, renk, ek = 0) { const kare = (t) => { const k = yari / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); return [u + Math.cos(t) * k, v + Math.sin(t) * k, y0]; }, m = Math.ceil(n / 4) * 4, of = Math.PI / 4; for (let i = 0; i < m; i++) { const a = of + (i / m) * T2, b = of + ((i + 1) / m) * T2, c = (a + b) / 2; cok(C, [kare(a), kare(b), [u + Math.cos(b) * r, v + Math.sin(b) * r, y1], [u + Math.cos(a) * r, v + Math.sin(a) * r, y1]], renk, [Math.cos(c), Math.sin(c), 0.4], { ek }); } }
// minare: ky kaide yarısı, kh kaide tepesi, ph pabuç tepesi, r → r2 gövde, S şerefe kotları (korkuluk üstü), kul külah tabanı, uc külah ucu, boy alem ucu
function minare(C, u, v, o) {
  const { ky, kh, ph, r, r2 = r * 0.86, S, kul, uc, boy, renk, kr, n = C.mobil ? 6 : 8, taban = -1.2, kTip, kRenk = renk, cik = 0.62, gTip, hilal = 0, buyuk = false, duz = !buyuk, korkTip = KORKULUK, korkRenk = renk, silme = null, alemRenk = ALTIN } = o, R = (y) => r + ((r2 - r) * (y - ph)) / (kul - ph);
  kutu(C, u - ky, v - ky, u + ky, v + ky, taban, kh, kRenk, { tip: kTip, ust: null }); pabuc(C, u, v, kh, ph, ky, r, n, renk);
  if (!C.mobil) { silindir(C, u, v, ph - 0.12, ph + 0.18, r + 0.13, r + 0.13, n, renk); tabla(C, u, v, ph + 0.18, r + 0.13, n, renk); }
  let y = ph; if (silme && !C.mobil) { kutu(C, u - ky - 0.12, v - ky - 0.12, u + ky + 0.12, v + ky + 0.12, kh - 0.14, kh + 0.04, silme, { alt: true }); silindir(C, u, v, ph + 0.18, ph + 0.26, r + 0.2, r + 0.1, n, silme); }
  for (const s of S) {
    const a = s - 1.05, d = Math.min(1.5, cik * 1.9); silindir(C, u, v, y, a, R(y), R(a), n, renk, { duz, tip: gTip, ek: [0, 0.32] }); // gövde; tepesi şerefe ışığıyla aydınlanır
    if (buyuk && !C.mobil) { silindir(C, u, v, a - d, a - d * 0.5, R(a), R(a) + cik * 0.5, n, renk, { duz: true, ek: 0.3 }); silindir(C, u, v, a - d * 0.5, a, R(a) + cik * 0.5, R(a) + cik, n, renk, { duz: true, ek: 0.4 }); } else silindir(C, u, v, a - d, a, R(a), R(a) + cik, n, renk, { duz: true, ek: 0.35 });
    if (!C.mobil) silindir(C, u, v, a, a + 0.14, R(a) + cik + 0.06, R(a) + cik + 0.06, n, '#ffdfa6', { tip: ISIK, ek: 0.9 });
    silindir(C, u, v, a + (C.mobil ? 0 : 0.14), s, R(a) + cik, R(a) + cik, n, korkRenk, { duz: true, tip: korkTip, ek: 0.35 }); if (!C.mobil) tabla(C, u, v, a + 0.3, R(a) + cik, n, renk); y = a;
  }
  silindir(C, u, v, y, kul, R(y), r2, n, renk, { duz, tip: gTip, ek: [0.35, 0.12] }); if (!C.mobil) { silindir(C, u, v, kul - 0.25, kul, r2 + 0.16, r2 + 0.16, n, renk); tabla(C, u, v, kul - 0.25, r2 + 0.16, n, renk, -1); }
  silindir(C, u, v, kul, uc, r2 + 0.2, 0, n, kr, { tip: buyuk ? KURSUN : SIVA, dilim: buyuk ? n : 0 }); alem(C, u, v, uc - 0.15, boy - uc + 0.15, { hilal, renk: alemRenk }); engelKutu(C, u - ky, v - ky, u + ky, v + ky);
}
// basamaklar: kenar = basamağın indiği yönler, duvar = düz duvarla biten yönler
function merdiven(C, [u0, v0, u1, v1], y0, n, dy, t, kenar, renk, { duvar = '', dRenk = renk, alt = -1.2 } = {}) {
  const has = (h) => (kenar.includes(h) ? 1 : 0); { // yer alçaksa altına basamak eklenir
    const g = Math.min(...[[u0, v0], [(u0 + u1) / 2, v0], [u1, v0], [u0, (v0 + v1) / 2], [u1, (v0 + v1) / 2], [u0, v1], [u1, v1]].filter(([u, v]) => (v === v0 && has('K')) || (v === v1 && has('G')) || (u === u0 && has('B')) || (u === u1 && has('D'))).map((q) => C.S.Y(...C.W(...q)) - C.Y0)) - y0, e = alt < 0 ? kis(Math.ceil((-g - 0.12) / dy), 0, 7) : 0; u0 -= has('B') * t * e; v0 -= has('K') * t * e; u1 += has('D') * t * e; v1 += has('G') * t * e; y0 -= dy * e; n += e; }
  const R = (i) => [u0 + has('B') * t * i, v0 + has('K') * t * i, u1 - has('D') * t * i, v1 - has('G') * t * i];
  if (!C.mobil) for (let i = 0; i < n; i++) { const [a, b, c, d] = R(i); kutu(C, a, b, c, d, i ? y0 + dy * i : y0 + alt, y0 + dy * (i + 1), RIHT, { ust: renk, ustTip: i === n - 1 ? MERMER : SIVA, yuz: kenar }); if (duvar) kutu(C, a, b, c, d, i ? y0 + dy * i : y0 + alt, y0 + dy * (i + 1), dRenk, { ust: null, yuz: duvar }); }
  else {
    const A = R(0), B = R(n - 1), y1 = y0 + dy * n, K = { K: [[A[0], A[1]], [A[2], A[1]], [B[2], B[1]], [B[0], B[1]]], G: [[A[0], A[3]], [A[2], A[3]], [B[2], B[3]], [B[0], B[3]]], D: [[A[2], A[1]], [A[2], A[3]], [B[2], B[3]], [B[2], B[1]]], B: [[A[0], A[1]], [A[0], A[3]], [B[0], B[3]], [B[0], B[1]]] };
    for (const h of kenar) { const [a, b, c, d] = K[h]; cok(C, [[...a, y0], [...b, y0], [...c, y1], [...d, y1]], renk, [...YON[h], 0.5], { tip: BASAMAK, q: [[0, 0], [9, 0], [9, n], [0, n]] }); }
    for (const h of duvar) { const [a, b, c, d] = K[h]; cok(C, [[...a, y0 + alt], [...b, y0 + alt], [...b, y0], [...c, y1], [...d, y1], [...a, y0]], dRenk, [...YON[h], 0]); } cok(C, [[B[0], B[1], y1], [B[2], B[1], y1], [B[2], B[3], y1], [B[0], B[3], y1]], renk, [0, 0, 1], { tip: MERMER });
  }
  yuru(C, u0, v0, u1, v1, (u, v) => { const d = Math.min(...[...kenar].map((h) => (h === 'K' ? v - v0 : h === 'G' ? v1 - v : h === 'D' ? u1 - u : u - u0))); return y0 + dy * Math.min(n, d / t + 0.5); }); return [u0, v0, u1, v1, y0];
}
// yürünen yüzey: yerel dikdörtgen, f(u, v) → yerel kot
const yuru = (C, u0, v0, u1, v1, f) => C.S.yuru.push({ K: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((q) => C.W(...q)), f: (x, z) => { const [u, v] = C.ic(x, z); return u < u0 || u > u1 || v < v0 || v > v1 ? null : C.Y0 + f(u, v); } });

// ---------- Araziye serilen döşeme ----------
const kirp = (P, a, b, c) => { const N = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], d = a * p[0] + b * p[1] - c, e = a * q[0] + b * q[1] - c; if (d >= 0) N.push(p); if (d >= 0 !== e >= 0) { const t = d / (d - e); N.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return N; };
// P: dünya çokgeni; aci: döşemenin yönü; bos(x, z): atlanacak yerler
function doseme(S, P, aci, e, renk, tip, adim, bos = null) {
  const m = P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]), C = cerceve(S, m, aci, 0), L = P.map((q) => C.ic(...q)), u0 = Math.min(...L.map((q) => q[0])), u1 = Math.max(...L.map((q) => q[0])), v0 = Math.min(...L.map((q) => q[1])), v1 = Math.max(...L.map((q) => q[1])), nu = Math.max(1, Math.round((u1 - u0) / adim)), nv = Math.max(1, Math.round((v1 - v0) / adim)), du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = u0 + du * i, b = v0 + dv * j; let Q = kirp(kirp(kirp(kirp(L, 1, 0, a), -1, 0, -a - du), 0, 1, b), 0, -1, -b - dv); if (Q.length < 3) continue; Q = Q.filter((q, k) => { const o = Q[(k + 1) % Q.length]; return Math.hypot(o[0] - q[0], o[1] - q[1]) > 1e-3; }); if (Q.length < 3 || (bos && Q.every((q) => bos(...C.W(...q))))) continue; const N = Q.map((q) => C.W(...q)).map(([x, z]) => [x, S.Y(x, z) + e, z]); S.G.cok(N, renk, [0, 1, 0], { tip, q: Q }); }
}
// iki dünya noktası arasında alçak duvar ya da bordür
function serit(S, A, B, en, h, renk, { tip = SIVA, alt = -0.6, adim = 8, ust = renk, eng = true } = {}) { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / adim)), aci = (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI; for (let i = 0; i < n; i++) { const p = [0, 1].map((k) => [A[0] + ((B[0] - A[0]) * (i + k)) / n, A[1] + ((B[1] - A[1]) * (i + k)) / n]), y = p.map((q) => S.Y(...q)), C = cerceve(S, p[0], aci, y[0]), d = y[1] - y[0], L = l / n; for (const s of [-1, 1]) cok(C, [[0, (s * en) / 2, alt], [L, (s * en) / 2, alt + d], [L, (s * en) / 2, h + d], [0, (s * en) / 2, h]], renk, [0, s, 0], { tip }); cok(C, [[0, -en / 2, h], [L, -en / 2, h + d], [L, en / 2, h + d], [0, en / 2, h]], ust, [0, 0, 1]); } if (eng) S.engel.push([...A, ...B, en / 2]); }

// eğik ince boru (tırabzan, kol): A, B yerel [u, v, y]
function boru(C, A, B, r, renk, { n = 4, tip = CELIK } = {}) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1, t = d.map((v) => v / l), kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], h = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], x0 = kr(t, h), xl = Math.hypot(...x0), x = x0.map((v) => v / xl), y = kr(t, x), nr = (a) => [0, 1, 2].map((k) => x[k] * Math.cos(a) + y[k] * Math.sin(a)), ek = (P, m) => P.map((v, k) => v + m[k] * r);
  for (let i = 0; i < n; i++) { const a = nr((i / n) * T2 + 0.785), b = nr(((i + 1) / n) * T2 + 0.785); cok(C, [ek(A, a), ek(A, b), ek(B, b), ek(B, a)], renk, nr(((i + 0.5) / n) * T2 + 0.785), { tip, nk: [a, b, b, a] }); }
}
// paslanmaz tırabzan: iki boy boru, ayaklar
function tirabzan(C, A, B, h = 0.92) { const p = (t, y) => [0, 1, 2].map((k) => A[k] + (B[k] - A[k]) * t + (k === 2 ? y : 0)), n = Math.max(2, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 1.4)); boru(C, p(0, h), p(1, h), 0.03, CELIK_R); boru(C, p(0, h * 0.55), p(1, h * 0.55), 0.018, CELIK_R); for (let i = 0; i <= n; i++) boru(C, p(i / n, -0.05), p(i / n, h), 0.024, CELIK_R); }
// delikli mermer korkuluk: A → B, h yükseklik; iki uçta ayak
function korkuluk(C, A, B, h, renk) {
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l], q = (P, o, y) => [P[0] + n[0] * o, P[1] + n[1] * o, P[2] + y];
  for (const s of [-0.06, 0.06]) cok(C, [q(A, s, 0), q(B, s, 0), q(B, s, h), q(A, s, h)], renk, [n[0] * s, n[1] * s, 0], { tip: SEBEKE, ek: 0.12, q: [[0, 0], [l, 0], [l, 1], [0, 1]] }); if (C.mobil) return; cok(C, [q(A, -0.09, h), q(B, -0.09, h), q(B, 0.09, h), q(A, 0.09, h)], renk, [0, 0, 1]);
  for (const s of [-0.09, 0.09]) cok(C, [q(A, s, h - 0.09), q(B, s, h - 0.09), q(B, s, h), q(A, s, h)], renk, [n[0] * s, n[1] * s, 0]); for (const P of [A, B]) kutu(C, P[0] - 0.11, P[1] - 0.11, P[0] + 0.11, P[1] + 0.11, P[2], P[2] + h + 0.1, renk);
}
// kapı sundurması: duvardan (u, y + 0,5) dışarı alçalan ince kurşun dam, koyu alın, demir payandalar; s dışarının yönü
function sundurma(C, s, u, v0, v1, cik, y) {
  const e = u + s * cik, K = '#3a3c40', y1 = y + 0.5; cok(C, [[u, v0, y1], [u, v1, y1], [e, v1, y], [e, v0, y]], DAM, [s * 0.5, 0, cik], { tip: KURSUN }); cok(C, [[u, v0, y1 - 0.16], [u, v1, y1 - 0.16], [e, v1, y - 0.12], [e, v0, y - 0.12]], '#5a4c40', [0, 0, -1]); cok(C, [[e, v0, y - 0.12], [e, v1, y - 0.12], [e, v1, y], [e, v0, y]], K, [s, 0, 0]);
  for (const [v, d] of [[v0, -1], [v1, 1]]) { cok(C, [[u, v, y1 - 0.16], [e, v, y - 0.12], [e, v, y], [u, v, y1]], K, [0, d, 0]); if (!C.mobil) boru(C, [u, v - d * 0.12, y - 0.85], [u + s * cik * 0.82, v - d * 0.12, y - 0.08], 0.035, K, { tip: SIVA }); }
}
// kabartma kemer şeridi: s orta, y üzengi, r0–r1
function yaySerit(C, F, s, y, r0, r1, renk, n = 12, o = 0.07, ek = 0) { const k = (j, r) => { const t = Math.PI * (1 - j / n); return F.p(s + Math.cos(t) * r, y + Math.sin(t) * r, o); }; for (let i = 0; i < n; i++) cok(C, [k(i, r0), k(i + 1, r0), k(i + 1, r1), k(i, r1)], renk, [...F.n, 0], { ek }); }
// yüzden dışarı çıkan ayak (payanda, plaster): o çıkıntı; ust verilirse tepesi o renkte eğik kurşun
function cikinti(C, F, s0, s1, y0, y1, o, renk, { ust = null, egim = 0 } = {}) {
  dort(C, F, s0, s1, y0, y1, renk, o); for (const [s, e] of [[s0, -1], [s1, 1]]) cok(C, [F.p(s, y0, 0), F.p(s, y0, o), F.p(s, y1, o), F.p(s, y1 + egim, 0)], renk, [F.t[0] * e, F.t[1] * e, 0]);
  cok(C, [F.p(s0 - 0.05, y1, o + 0.08), F.p(s1 + 0.05, y1, o + 0.08), F.p(s1 + 0.05, y1 + egim + 0.03, 0), F.p(s0 - 0.05, y1 + egim + 0.03, 0)], ust ?? renk, [F.n[0] * 0.3, F.n[1] * 0.3, 1], ust ? { tip: KURSUN } : {});
}
// dalgalı saçak halkası: lob sayısı kadar dışbükey dilim (kasnak ve yarım kubbe tepeleri)
function dalga(C, u, v, y0, y1, r, g, lob, { a0 = 0, a1 = T2, ek = 0 } = {}) {
  const n = lob * 5, q = (i, y, k = 0) => { const t = a0 + ((a1 - a0) * i) / n, R = k || r + g * Math.sqrt(Math.abs(Math.sin((Math.PI * i) / 5))); return [u + Math.cos(t) * R, v + Math.sin(t) * R, y]; };
  for (let i = 0; i < n; i++) { const m = a0 + ((a1 - a0) * (i + 0.5)) / n, d = [Math.cos(m), Math.sin(m)]; cok(C, [q(i, y0), q(i + 1, y0), q(i + 1, y1), q(i, y1)], MER, [...d, 0], { ek }); cok(C, [q(i, y1), q(i + 1, y1), q(i + 1, y1 + 0.12, r - 0.25), q(i, y1 + 0.12, r - 0.25)], MER, [0, 0, 1], { ek }); cok(C, [q(i, y0), q(i + 1, y0), q(i + 1, y0 - 0.1, r - 0.3), q(i, y0 - 0.1, r - 0.3)], MER2, [0, 0, -1], { ek }); }
}
// kazılı yazı: harfler ince çizgi dörtgenlerinden; s orta, boy harf yüksekliği. Yalnız kuzey yüzünde (okuyan güneye bakar)
const HARF = { H: '0001 6061 0565', E: '0001 0050 0545 0151', R: '0001 0151 5155 0555 2560', C: '0001 0151 0050', A: '0031 3160 1454', N: '0001 0160 6061', L: '0001 0050', I: '3031', 'Ö': '0001 6061 0060 0161', 'Ü': '0001 6061 0060', M: '0001 0134 3461 6160', T: '3031 0161', D: '0001 0141 4168 6862 6240 4000', K: '0001 0451 1560' };
function yazi(C, F, metin, s, y, boy, renk) {
  const ad = boy * 0.86, x0 = (metin.length * ad) / 2 - ad * 0.13, k = boy * 0.075, sx = (c) => (+c / 10) * boy, sy = (c) => (c === '1' ? 1 : +c / 10) * boy, cz = (a, b, c, d) => { const l = Math.hypot(c - a, d - b) || 1, p = (-(d - b) / l) * k, q = ((c - a) / l) * k, u = ((c - a) / l) * k * 0.8, w = ((d - b) / l) * k * 0.8; cok(C, [[a - u + p, b - w + q], [c + u + p, d + w + q], [c + u - p, d + w - q], [a - u - p, b - w - q]].map(([e, f]) => F.p(s + x0 - e, y + f, 0.012)), renk, [...F.n, 0]); };
  [...metin].forEach((h, i) => { const o = i * ad; for (const z of (HARF[h] ?? '').split(' ')) if (z) cz(o + sx(z[0]), sy(z[1]), o + sx(z[2]), sy(z[3])); if ('ÖÜ'.includes(h)) for (const e of [0.16, 0.44]) cz(o + e * boy - 0.002, boy * 1.2, o + e * boy + 0.002, boy * 1.2); });
}
// iki renkli desenli döşeme: BOL = C0 çerçevesinde [u0, v0, u1, v1] dikdörtgenleri renk2 olur; ızgara çizgileri kenarlara oturur, üst üste binen yüz yoktur
function desenli(S, P, C0, e, [renk, renk2], tip, adim, BOL, bos) {
  const L = P.map((q) => C0.ic(...q)), cizgi = (k) => { const a = Math.min(...L.map((q) => q[k])), b = Math.max(...L.map((q) => q[k])), K = [...new Set([a, b, ...BOL.flatMap((r) => [r[k], r[k + 2]]).filter((t) => t > a && t < b)])].sort((p, q) => p - q), N = [a]; K.forEach((t, i) => { if (!i) return; const o = K[i - 1], n = Math.max(1, Math.round((t - o) / adim)); for (let j = 1; j <= n; j++) N.push(o + ((t - o) * j) / n); }); return N; }, U = cizgi(0), V = cizgi(1);
  for (let i = 1; i < U.length; i++) for (let j = 1; j < V.length; j++) { const Q = kirp(kirp(kirp(kirp(L, 1, 0, U[i - 1]), -1, 0, -U[i]), 0, 1, V[j - 1]), 0, -1, -V[j]).filter((q, k, H) => { const o = H[(k + 1) % H.length]; return Math.hypot(o[0] - q[0], o[1] - q[1]) > 1e-3; }); if (Q.length < 3 || Q.every((q) => bos(...C0.W(...q)))) continue; const m = [(U[i] + U[i - 1]) / 2, (V[j] + V[j - 1]) / 2]; S.G.cok(Q.map((q) => C0.W(...q)).map(([x, z]) => [x, S.Y(x, z) + e, z]), BOL.some((r) => m[0] > r[0] && m[0] < r[2] && m[1] > r[1] && m[1] < r[3]) ? renk2 : renk, [0, 1, 0], { tip, q: Q }); }
}

// ---------- 1. Büyük cami ----------
//   Yüzey, renk ve ayrıntı Harun'un 25 Aralık 2026 videolarından: açık bej kesme taş, mavimsi gri kurşun, almaşık kemerler, mermer taçkapı, delikli korkuluk.
const KREM = '#c9bfad', KREM2 = '#d3cabb', DAM = '#787e87', KUBBE_B = '#6c737e', MER = '#cfccc5', MER2 = '#bfbcb4', TUNC = '#8c7a50', MERMER_R = '#b6b6b1', RIHT = '#a09f99', KENAR = '#45474b', CELIK_R = '#c3c8cc';
const TASLI = new Set([KREM, KREM2]); // C.tas açıkken bu iki renk kesme taş olur
function buyukCami(S) {
  const on = [BUYUK.O[0] + Math.sin((BUYUK.aci * Math.PI) / 180) * 13, BUYUK.O[1] - Math.cos((BUYUK.aci * Math.PI) / 180) * 13], C = cerceve(S, BUYUK.O, BUYUK.aci, S.Y(...on) + 0.05), M = C.mobil, T = -2.2, KR = { tip: KURSUN }, MR = M ? '#9b9b97' : MERMER_R; C.tas = true;
  const kapak = (u0, v0, u1, v1, y, k = 0.35) => kutu(C, u0 - 0.35, v0 - 0.35, u1 + 0.35, v1 + 0.35, y, y + k, KENAR, { ust: DAM, ustTip: KURSUN, alt: M ? false : KREM });
  // son cemaat yeri: mermer kaplı taban, döşeme, kemerler, sütunlar, tavan, dam ve kubbeler
  kutu(C, -15.4, 0, 15.4, 8, T, 2.7, MER2, { tip: MERMER, ust: '#cfccc4', ustTip: MERMER, yuz: 'KDB' }); yuru(C, -15.4, -0.6, 15.4, 8, () => 2.7); if (!M) kutu(C, -15.55, -0.14, 15.55, 4.9, 2.52, 2.71, MER, { ust: null, yuz: 'KDB', alt: true });
  const FK = yuz('K', 0), FO = yuz('K', -0.5);
  for (const s of [-1, 1]) {
    kemerler(C, FK, [{ s: s * 7.8, r: 2.05, y: 7, a: s > 0 ? 5.2 : -10.05, b: s > 0 ? 10.05 : -5.2 }, { s: s * 12.6, r: 2.05, y: 7, a: s > 0 ? 10.05 : -15.4, b: s > 0 ? 15.4 : -10.05 }], { ust: 10.8, kal: 0.75, renk: KREM, tas: 21, tasG: 0.68 });
    kemerler(C, yuz(s > 0 ? 'D' : 'B', s * 15.4), [{ s: 2.75, r: 1.85, y: 7, a: 0, b: 4.9 }], { ust: 10.8, kal: 0.75, renk: KREM, tas: 19, tasG: 0.68 });
    for (const u of [6.6, 8.6, 11.6, 13.7]) { acik(C, FK, s * u, 0.45, 0.85, 1.45, MER, { tip: PENCERE_K, k: 2 }); if (!M) dort(C, FK, s * u - 0.72, s * u + 0.72, 0.22, 2.2, MER2, 0.02, { tip: SIVA }); }
  }
  kemerler(C, FO, [{ s: 0, r: 4.25, y: 7.5, a: -5.2, b: 5.2 }], { ust: 12.9, kal: 0.9, renk: KREM, n: M ? 10 : 24, tas: 35, tasG: 0.95 }); for (const s of [-1, 1]) kutu(C, s * 5.2, -0.5, s * 4.6, 8, 10.55, 12.9, KREM, { ust: null, yuz: 'DB' }); if (!M) for (const s of [-1, 1]) kutu(C, s * 5.2, -0.5, s * 5.18, 0, 7.5, 10.8, KREM, { ust: null, yuz: s > 0 ? 'D' : 'B' });
  const TV = '#d6d0c4'; for (const s of [-1, 1]) cok(C, [[s * 4.6, 0.7, 10.6], [s * 15.4, 0.7, 10.6], [s * 15.4, 8, 10.6], [s * 4.6, 8, 10.6]], TV, [0, 0, -1], { ek: 0.35 }); cok(C, [[-4.6, 0.3, 12.7], [4.6, 0.3, 12.7], [4.6, 8, 12.7], [-4.6, 8, 12.7]], TV, [0, 0, -1], { ek: 0.35 });
  if (!M) for (const [u, y, r] of [[0, 12.66, 3], [-7.8, 10.56, 1.8], [7.8, 10.56, 1.8], [-12.6, 10.56, 1.8], [12.6, 10.56, 1.8]]) cok(C, [[u - r, 4.2 - r, y], [u + r, 4.2 - r, y], [u + r, 4.2 + r, y], [u - r, 4.2 + r, y]], TV, [0, 0, -1], { tip: MADALYON, ek: 0.35, q: [[-1, -1], [1, -1], [1, 1], [-1, 1]] }); // tavan göbekleri
  // sütunlar: kare kaide, bilezik, kademeli (mukarnas) başlık, tabla
  const sutun = (u, v, y, r) => {
    engel(C, u, v, u, v, r + 0.1); if (M) { silindir(C, u, v, 2.7, y - 0.75, r, r * 0.88, 6, MER); silindir(C, u, v, y - 0.75, y, r * 0.88, r * 1.7, 4, MER, { duz: true }); return; }
    kutu(C, u - r * 1.45, v - r * 1.45, u + r * 1.45, v + r * 1.45, 2.7, 2.92, MER); silindir(C, u, v, 2.92, 3.1, r * 1.32, r * 1.08, 12, MER); silindir(C, u, v, 3.1, y - 1.05, r, r * 0.88, 12, MER); silindir(C, u, v, y - 1.05, y - 0.95, r * 1.02, r * 1.02, 12, TUNC);
    silindir(C, u, v, y - 0.95, y - 0.66, r * 0.9, r * 1.16, 8, MER2, { duz: true }); silindir(C, u, v, y - 0.66, y - 0.58, r * 1.32, r * 1.32, 8, MER, { duz: true }); tabla(C, u, v, y - 0.66, r * 1.32, 8, MER2, -1); silindir(C, u, v, y - 0.58, y - 0.22, r * 1.3, r * 1.72, 8, MER2, { duz: true }); kutu(C, u - r * 1.66, v - r * 1.66, u + r * 1.66, v + r * 1.66, y - 0.22, y, MER, { ust: null, alt: true });
  };
  for (const s of [-1, 1]) { sutun(s * 15.02, 0.38, 7, 0.32); sutun(s * 10.05, 0.38, 7, 0.36); sutun(s * 4.98, 0.02, 7, 0.44); kutu(C, s * 4.22, -0.56, s * 5.74, 0.75, 7, 7.52, KREM2, { ust: null, alt: !M }); }
  // sütun araları: delikli mermer korkuluk
  for (const s of [-1, 1]) { for (const [a, b] of [[5.55, 9.55], [10.55, 14.6]]) korkuluk(C, [s * a, 0.34, 2.7], [s * b, 0.34, 2.7], 0.95, MER); korkuluk(C, [s * 15.02, 0.75, 2.7], [s * 15.02, 4.85, 2.7], 0.95, MER); engel(C, s * 5.4, 0.35, s * 15.3, 0.35, 0.15); engel(C, s * 15.1, 0.3, s * 15.1, 5, 0.15); }
  // iç duvar: mermer taçkapı, koyu ahşap kuşak, kafesli kemerli pencereler, madalyonlar, kabartma kemerler
  const FD = yuz('K', 8); kutu(C, -2.9, 7.55, 2.9, 8, 2.7, 9.9, MER, { yuz: 'KDB' }); dort(C, yuz('K', 7.55), -2.9, 2.9, 2.7, 9.9, MER, 0.03, { tip: TACKAPI, ek: 0.12, q: [[-2.9, 0], [2.9, 0], [2.9, 7.2], [-2.9, 7.2]] }); if (!M) kutu(C, -3.05, 7.4, 3.05, 8, 9.9, 10.15, MER, { alt: true, yuz: 'KDB' });
  for (const s of [-1, 1]) {
    if (M) dort(C, FD, s * 3, s * 15.2, 2.7, 4.2, '#3b2a20', 0.05, { tip: AHSAP }); else kutu(C, s * 3, 7.86, s * 13.2, 8, 2.7, 4.2, '#3b2a20', { tip: AHSAP, ust: '#4a372b', yuz: 'KDB' });
    for (const u of [3.75, 6.85, 8.75, 11.65]) acik(C, FD, s * u, 5.7, 0.95, 1.95, KREM2, { tip: KAFES_P, k: 5 });
    if (!M) { for (const [u, y, r] of [[5.25, 8.9, 0.5], [10.2, 8.9, 0.55]]) dort(C, FD, s * u - r, s * u + r, y - r, y + r, KREM, 0.05, { tip: MADALYON, q: [[-1, -1], [1, -1], [1, 1], [-1, 1]] }); for (const u of [7.8, 12.6]) yaySerit(C, FD, s * u, 7, 1.98, 2.14, KREM2, 14, 0.07); }
  }
  if (!M) yaySerit(C, FD, 0, 7.5, 4.15, 4.35, KREM2, 20, 0.07); engel(C, -15.4, 7.85, 15.4, 7.85);
  for (const s of [-1, 1]) { kutu(C, s * 5.2, -0.55, s * 15.95, 8, 10.8, 11.15, KENAR, { ust: DAM, ustTip: KURSUN, alt: M ? false : KREM }); if (!M) kutu(C, s * 5.2, -0.16, s * 15.56, 0, 10.45, 10.8, KREM2, { yuz: s > 0 ? 'KD' : 'KB', alt: true }); }
  if (!M) kutu(C, -5.3, -0.66, 5.3, -0.5, 12.62, 12.84, KREM2, { yuz: 'KDB', alt: true, ust: null }); kirma(C, -5.2, -0.5, 5.2, 8, 13.1, 1, DAM, { ...KR, sacak: 0.5, alin: KENAR, kal: 0.28 });
  const kb = (u, v, y, r, h, n, m, ek = {}) => { silindir(C, u, v, y - 0.5, y, r + 0.12, r + 0.12, n, DAM, { duz: true }); kubbe(C, u, v, y, r, h, KUBBE_B, { n, m, dilim: n, ...ek }); alem(C, u, v, y + h - 0.05, r * 0.34 + 0.4, { renk: TUNC }); }, kN = M ? 8 : 20, kM = M ? 2 : 5;
  if (!M) { silindir(C, 0, 4, 13.3, 13.55, 3.35, 3.2, 8, DAM, { duz: true, tip: KURSUN }); tabla(C, 0, 4, 13.55, 3.2, 8, DAM); } kb(0, 4, 13.7, 2.75, 2.15, kN, kM); for (const s of [-1, 1]) for (const u of [7.8, 12.6]) kb(s * u, 3.8, 11.55, 2, 1.8, M ? 6 : 16, M ? 2 : 4);
  // gövde ve üstteki kademeler
  kutu(C, -13.6, 8, 13.6, 41, T, 13.3, KREM, { ust: DAM, ustTip: KURSUN }); kapak(-13.6, 8, 13.6, 41, 13.3, 0.35);
  const ayna = (f) => { for (const s of [-1, 1]) f(s); }, GV = 28.2;
  ayna((s) => {
    const D = s > 0 ? 'D' : 'B', X = (u) => s * u, ke = (u0, v0, u1, v1, y0, y1, o = {}) => kutu(C, X(u0), v0, X(u1), v1, y0, y1, KREM, { ust: null, yuz: 'KG' + D, ...o }), F = (u) => yuz(D, X(u)), PK = { tip: PENCERE_K };
    // kuzey ucu, 1. kule, revaklı kanat, 2. kule, güney ucu
    ke(13.6, 9.15, 17.2, 13, T, 10.6); cok(C, [[X(17.75), 9.15, 10.45], [X(17.75), 13, 10.45], [X(13.6), 13, 12.1], [X(13.6), 9.15, 12.1]], DAM, [s, 0, 3], KR); kutu(C, X(17.1), 9.15, X(17.75), 13, 10.1, 10.45, KENAR, { ust: null, yuz: D, alt: M ? false : KREM }); ke(13.6, 13, 19, 15.6, T, 14.2); baslik(C, X(13.6), 13, X(19), 15.6, 14.2, 0.8, DAM, 0.3, 0.2, KURSUN);
    ke(13.6, 15.6, 18.2, 28.4, T, 10.2, { yuz: D }); cok(C, [[X(18.85), 15.6, 10.15], [X(18.85), 28.4, 10.15], [X(13.6), 28.4, 12.1], [X(13.6), 15.6, 12.1]], DAM, [s, 0, 3], KR); kutu(C, X(18.2), 15.6, X(18.85), 28.4, 9.8, 10.15, KENAR, { ust: null, yuz: D, alt: M ? false : KREM });
    ke(13.6, 28.4, 19.6, 31.2, T, 14.6); baslik(C, X(13.6), 28.4, X(19.6), 31.2, 14.6, 0.8, DAM, 0.3, 0.2, KURSUN); ke(13.6, 31.2, 17.8, 40.5, T, 10.4); kirma(C, Math.min(X(13), X(17.8)), 31.2, Math.max(X(13), X(17.8)), 40.5, 10.65, 1.2, DAM, { ...KR, sacak: 0.45, alin: KENAR, kal: 0.28 });
    // revaklı kanat: üstte dar pencereler, ortada almaşık kemerli revak ve küçük sütunları, altta bodrum pencereleri
    const R = F(18.2), cs = (i, n, a, b) => a + ((b - a) * (i + 0.5)) / n;
    for (let i = 0; i < 6; i++) { const v = cs(i, 6, 16.2, 27.8); acik(C, R, v, 7.75, 0.85, 1.4, KREM2, PK); acik(C, R, v, 3.85, 1.86, 3.05, KREM2, { tip: KEMER_A, k: 3 }); if (i !== 2 && i !== 3) acik(C, R, v, 1.15, 0.85, 1.35, KREM2, PK); }
    if (!M) { kutu(C, X(18.2), 16.1, X(18.5), 27.9, 3.5, 3.85, KREM2, { yuz: 'KG' + D, alt: true }); for (let i = 0; i <= 6; i++) { const v = 16.2 + (11.6 * i) / 6; silindir(C, X(18.3), v, 3.85, 5.62, 0.1, 0.09, 6, MER); silindir(C, X(18.3), v, 5.62, 5.95, 0.1, 0.2, 6, MER, { duz: true }); } kutu(C, X(18.2), 16.1, X(18.28), 27.9, 7.2, 7.32, KREM2, { yuz: 'KG' + D, alt: true }); }
    acik(C, R, 22, -0.75, 1.9, 2.75, KREM2, { tip: KAPI_D, k: 0 }); sundurma(C, s, X(18.2), 20.6, 23.4, 1.6, 2.45);
    // kulelerde sağır nişler
    for (const [u, v] of [[19, 14.3], [19.6, 29.8]]) { acik(C, F(u), v, 3.4, 1.1, 4.4, KREM2, { tip: NIS, k: 0 }); if (!M) { acik(C, F(u), v, 11.6, 0.75, 1.25, KREM2, PK); dort(C, F(u), v - 0.85, v + 0.85, 9.1, 9.22, KREM2, 0.09); } }
    for (const y of [0.2, 3.5, 7.1]) { for (const v of [33.4, 38.2]) acik(C, F(17.8), v, y, 0.95, 1.6, KREM2, PK); if (!M) acik(C, yuz('G', 40.5), X(15.7), y, 0.95, 1.6, KREM2, PK); }
    // kuzey ucu: iki pencere, geniş sundurmalı kapı, iki yanında dar pencere; minare kaidesinde küçük sundurmalı bordo kapı (mermer sahanlığa açılırlar)
    for (const v of [10.25, 12.05]) acik(C, F(17.2), v, 6.95, 0.75, 1.5, KREM2, PK); acik(C, F(17.2), 11.15, 2.7, 1.55, 2.45, KREM2, { tip: KAPI_D, k: 0 }); for (const v of [9.92, 12.38]) acik(C, F(17.2), v, 3.05, 0.6, 1.95, MER, PK); sundurma(C, s, X(17.2), 9.35, 12.95, 2, 5.6);
    acik(C, F(17.55), 7.85, 2.7, 1.25, 2.35, KREM2, { tip: KAPI_D, k: 1 }); acik(C, F(17.55), 7.85, 6.75, 0.85, 1.15, KREM2, PK); sundurma(C, s, X(17.55), 7, 8.75, 1.35, 5.4);
    // gövdenin yan üst penceresi: üç kümede kabartma kemer içinde kemerli pencereler
    if (!M) for (const v of [24.3, 28.2, 32.1]) { for (const e of [-1, 0, 1]) acik(C, F(13.6), v + e * 0.78, 12.05, e ? 0.42 : 0.56, e ? 0.62 : 0.95, KREM2, { tip: KAFES_P }); yaySerit(C, F(13.6), v, 11.95, 1.16, 1.32, KREM2, 12, 0.08); }
    // köşe kutuları ve kubbeleri
    for (const v of [16.7, 2 * GV - 16.7]) { const w = 2.75; kutu(C, X(8.2), v - w, X(13.7), v + w, 13.3, 14.6, KREM, { ust: null }); kapak(Math.min(X(8.2), X(13.7)), v - w, Math.max(X(8.2), X(13.7)), v + w, 14.6, 0.22); kb(X(10.95), v, 15, 2.3, 1.95, M ? 6 : 16, M ? 2 : 4); if (!M) for (const [G, u] of [[yuz(D, X(13.7)), v], [yuz(v < GV ? 'K' : 'G', v + (v < GV ? -w : w)), X(10.95)]]) for (const e of [-1, 0, 1]) acik(C, G, u + e * 1, 13.38, 0.6, e ? 0.8 : 1.1, KREM2, { tip: KAFES_P }); }
    // yan küçük kubbeler
    for (const [v, r, h] of [[24.2, 1.3, 1.1], [28.2, 2, 1.7], [32.2, 1.3, 1.1]]) kb(X(10.7), v, 14, r, h, M ? 6 : 14, M ? 2 : 4);
    // yarım kubbelerin iki yanındaki payanda blokları ve merkez küpün külahlı köşe kuleleri
    for (const g of [-1, 1]) { const vv = (v) => GV + g * (GV - v); kutu(C, X(6.1), vv(13.5), X(8.3), vv(16.4), 13.3, 15.5, KREM, { ust: null }); baslik(C, X(6.1), vv(13.5), X(8.3), vv(16.4), 15.5, 0.6, DAM, 0.22, 0.14, KURSUN); kutu(C, X(6.2), vv(17), X(8.7), vv(20.4), 13.3, 17.3, KREM, { ust: null }); baslik(C, X(6.2), vv(17), X(8.7), vv(20.4), 17.3, 0.6, DAM, 0.22, 0.14, KURSUN);
      const n = M ? 6 : 12, a = X(7.75), b = vv(20.6); silindir(C, a, b, 13.3, 19.2, 0.95, 0.95, n, KREM2); silindir(C, a, b, 19.2, 20.5, 1.2, 0, n, DAM, { ...KR, dilim: n }); if (!M) { tabla(C, a, b, 19.2, 1.2, n, KREM2, -1); silindir(C, a, b, 18.95, 19.2, 1.1, 1.1, n, KREM2); alem(C, a, b, 20.4, 0.7, { renk: TUNC }); for (let i = 0; i < 6; i++) acik(C, yuzA(a, b, (i / 6) * T2, 0.95 * Math.cos(Math.PI / n)), 0, 17.7, 0.4, 0.95, KREM2, { tip: KAFES_P, k: 3, o: 0.05 }); } }
  });
  // merkez küp: basamaklı kemer omuzları (dört yüz), yan yüzlerde pencereli kemer aynası
  const BM = [[7.7, 13.3, 17.2], [6.5, 17.2, 18.4], [5.3, 18.4, 19.4], [4.1, 19.4, 20.3], [2.7, 20.3, 20.9]]; for (const [w, y0, y1] of BM) { kutu(C, -w, 20.6, w, 35.8, y0, y1, KREM, { ust: null, yuz: 'KG' }); kutu(C, -7.7, GV - w, 7.7, GV + w, y0, y1, KREM, { ust: null, yuz: 'DB' }); }
  for (let i = 0; i < BM.length - 1; i++) { const [w, , y] = BM[i], x = BM[i + 1][0], t = i ? 0.15 : 0; /* en alt omuz yüzle sıfır: pencereli aynanın önünden çizgi geçmesin */ for (const s of [-1, 1]) { cok(C, [[s * x, 20.45, y + 0.02], [s * (w + t), 20.45, y + 0.02], [s * (w + t), 35.95, y + 0.02], [s * x, 35.95, y + 0.02]], DAM, [0, 0, 1], KR); cok(C, [[-7.85, GV + s * x, y + 0.02], [7.85, GV + s * x, y + 0.02], [7.85, GV + s * (w + t), y + 0.02], [-7.85, GV + s * (w + t), y + 0.02]], DAM, [0, 0, 1], KR); } }
  // basamakların dik yüzleri (kurşun kaplı): omuzlar dolu gövde olur, kasnağın altı köşelerde kapanır
  for (let i = 1; i < BM.length; i++) { const [w, y0, y1] = BM[i], o = { ust: null, tip: KURSUN }; kutu(C, -w, 20.6, w, 35.8, y0, y1 + 0.02, DAM, { ...o, yuz: 'DB' }); kutu(C, -7.7, GV - w, 7.7, GV + w, y0, y1 + 0.02, DAM, { ...o, yuz: 'KG' }); }
  // omuz kenarlarında ince koyu kurşun saçak çizgisi
  if (!M) for (const [w, , y1] of BM) for (const h of ['K', 'G', 'D', 'B']) { const F = yuz(h, h === 'K' ? 20.6 : h === 'G' ? 35.8 : h === 'D' ? 7.7 : -7.7), m = h === 'K' || h === 'G' ? 0 : GV; for (const s of [-1, 1]) dort(C, F, m + s * (w - 1.25 > 0 ? w - 1.25 : 0), m + s * (w + 0.1), y1 - 0.12, y1 + 0.06, KENAR, 0.13); }
  cok(C, [[-7.8, GV - 2.7, 20.92], [7.8, GV - 2.7, 20.92], [7.8, GV + 2.7, 20.92], [-7.8, GV + 2.7, 20.92]], DAM, [0, 0, 1], KR); cok(C, [[-2.7, 20.5, 20.92], [2.7, 20.5, 20.92], [2.7, 35.9, 20.92], [-2.7, 35.9, 20.92]], DAM, [0, 0, 1], KR);
  for (const h of ['D', 'B']) { const F = yuz(h, h === 'D' ? 7.7 : -7.7), n = M ? 8 : 20, kf = { tip: KAFES_P, k: 5 }; yaySerit(C, F, GV, 13.9, 5.7, 6.15, KREM2, n, 0.1, 0.25); if (!M) yaySerit(C, F, GV, 13.9, 6.15, 6.3, DAM, n, 0.1); sira(C, F, GV - 4.2, GV + 4.2, M ? 5 : 8, 14.6, 0.78, 1.4, KREM2, kf); sira(C, F, GV - 2.4, GV + 2.4, M ? 3 : 5, 16.75, 0.78, 1.5, KREM2, kf); if (!M) acik(C, F, GV, 18.5, 0.62, 0.8, KREM2, kf); }
  // yarım kubbeler: kafesli pencereler, dalgalı beyaz saçak, kurşun kubbe
  for (const g of [-1, 1]) { const v = GV + g * 7.6, a0 = g < 0 ? Math.PI : 0, a1 = a0 + Math.PI, n = M ? 8 : 22, p = M ? 7 : 13; silindir(C, 0, v, 13.3, 15.5, 6, 6, n, KREM2, { a0, a1 }); if (M) silindir(C, 0, v, 15.45, 15.85, 6.35, 6.35, n, MER, { a0, a1 }); else dalga(C, 0, v, 15.4, 15.8, 6.2, 0.22, 13, { a0, a1 }); kubbe(C, 0, v, 15.85, 6.2, 4.85, KUBBE_B, { n, m: M ? 3 : 7, a0, a1, dilim: 44 });
    for (let i = 0; i < p; i++) acik(C, yuzA(0, v, a0 + (Math.PI * (i + 0.5)) / p, 6 * Math.cos(Math.PI / n / 2)), 0, 13.85, 0.7, 1.45, KREM2, { tip: KAFES_P, k: 5, o: 0.09 }); if (!M) for (let i = 1; i < p; i++) cikinti(C, yuzA(0, v, a0 + (Math.PI * i) / p, 6 * Math.cos(Math.PI / n / 2)), -0.16, 0.16, 13.6, 15.4, 0.2, KREM2, { ust: null }); }
  // ana kubbe: kafesli pencereli kasnak, sekiz payanda, aralarda plasterler, dalgalı beyaz saçak, kurşun kubbe, alem
  { const n = M ? 14 : 36, p = M ? 12 : 24, ic = 7.05 * Math.cos(Math.PI / n); silindir(C, 0, GV, 19.3, 24, 7.05, 7.05, n, KREM2, { ek: 0.18 }); /* alt kenar omuzların (19,4) içine iner */ for (let i = 0; i < p; i++) acik(C, yuzA(0, GV, ((i + 0.5) / p) * T2, ic), 0, 21.1, 0.9, 2.15, KREM2, { tip: KAFES_P, k: 6, o: 0.1 });
    for (let i = 0; i < (M ? 8 : 24); i++) { const b = M || i % 3 === 0, F = yuzA(0, GV, (i / (M ? 8 : 24)) * T2, ic); if (b) cikinti(C, F, -0.55, 0.55, 19.6, 22.6, 0.95, KREM2, { ust: DAM, egim: 0.55 }); else cikinti(C, F, -0.2, 0.2, 20.4, 23.6, 0.2, KREM2, { ust: null }); }
    if (M) silindir(C, 0, GV, 23.8, 24.25, 7.5, 7.5, n, MER, { ek: 0.2 }); else { silindir(C, 0, GV, 23.45, 23.62, 7.2, 7.2, n, KREM2, { ek: 0.2 }); dalga(C, 0, GV, 23.62, 24.2, 7.28, 0.3, 24, { ek: 0.2 }); } silindir(C, 0, GV, 24.2, 24.5, 7.32, 6.95, n, DAM, { tip: KURSUN, dilim: 48 }); kubbe(C, 0, GV, 24.4, 6.95, 5, KUBBE_B, { n, m: M ? 4 : 10, dilim: 48, ek: 0.05 }); alem(C, 0, GV, 29.3, 3.4, { hilal: M ? 0 : 10, renk: TUNC }); }
  // minareler: on altıgen taş gövde, delikli şerefe korkuluğu, uzun koyu külah
  for (const s of [-1, 1]) minare(C, s * 15.4, 7, { ky: 2.15, kh: 9.6, ph: 15.1, r: 1.5, r2: 1.25, S: [30.9, 39.9], kul: 43.6, uc: 52, boy: 54.2, renk: KREM2, kr: '#454b55', n: M ? 8 : 16, taban: T, cik: 0.75, hilal: M ? 0 : 8, buyuk: true, duz: true, korkTip: SEBEKE, korkRenk: MER, silme: KENAR, alemRenk: TUNC });
  // mermer merdivenler, paslanmaz tırabzanlar
  const a0 = merdiven(C, [-10.8, -12.8, 10.8, 0], 0, 10, 0.15, 0.32, 'KDB', MR); merdiven(C, [-6.2, -3.4, 6.2, 0], 1.5, 8, 0.15, 0.3, 'KDB', MR, { alt: 0 });
  if (!M) for (const s of [-1, 1]) { tirabzan(C, [s * 7.2, a0[1] + 0.15, a0[4] + 0.15], [s * 7.2, -9.9, 1.5]); tirabzan(C, [s * 4.1, -3.25, 1.65], [s * 4.1, -1.15, 2.7]); }
  for (const s of [-1, 1]) {
    const L = merdiven(C, s > 0 ? [17.2, 1.4, 28, 15.6] : [-28, 1.4, -17.2, 15.6], 0, 18, 0.15, 0.3, s > 0 ? 'KD' : 'KB', MR, { duvar: M ? 'G' : '', dRenk: KREM, alt: T }), uc = s > 0 ? L[2] : L[0]; engel(C, s * 18.2, 15.7, uc, 15.7, 0.2); engel(C, s * 17.2, 1.4, s * 17.2, 4.9, 0.1);
    // güney kenarında sahanlık kotunda düz istinat duvarı, üstünde delikli korkuluk
    if (!M) { kutu(C, s * 18, 15.45, uc, 15.8, T, 2.75, KREM); kutu(C, s * 18, 15.38, uc + s * 0.08, 15.87, 2.75, 2.9, MER, { alt: true }); korkuluk(C, [s * 19.2, 15.62, 2.9], [uc, 15.62, 2.9], 0.8, MER); tirabzan(C, [uc - s * 0.15, 13.6, L[4] + 0.15], [s * 22.9, 13.6, 2.7]); tirabzan(C, [uc - s * 0.15, 8.4, L[4] + 0.15], [s * 22.9, 8.4, 2.7]); }
  }
  // çarpışma: gövde ve kanatların dış çizgisi
  for (const s of [-1, 1]) { const L = [[15.4, 9], [17.1, 9.3], [17.1, 13], [18.9, 13], [18.9, 15.5], [18.1, 15.6], [18.1, 28.4], [19.5, 28.4], [19.5, 31.2], [17.7, 31.2], [17.7, 40.4], [0, 40.9]]; for (let i = 1; i < L.length; i++) engel(C, s * L[i - 1][0], L[i - 1][1], s * L[i][0], L[i][1]); }
  // güney yüz: mihrap çıkıntısı ve pencereler
  silindir(C, 0, 41, T, 6.5, 1.9, 1.9, M ? 4 : 8, KREM, { a0: 0, a1: Math.PI }); silindir(C, 0, 41, 6.5, 7.6, 2.05, 0, M ? 4 : 8, DAM, { a0: 0, a1: Math.PI, tip: SAC }); for (const s of [-1, 1]) for (const u of [4.6, 8.2, 11.6]) { acik(C, yuz('G', 41), s * u, 7.4, 1.35, 3, KREM2, { tip: KAFES_P }); acik(C, yuz('G', 41), s * u, 2.6, 1.05, 2.1, KREM2, { tip: PENCERE_K }); }
  S.lamba.push(C.P(0, 5, 9.5), C.P(-10, 4, 9), C.P(10, 4, 9), C.P(-24, 12, 6), C.P(24, 12, 6)); return C;
}

// ---------- Büyük caminin avlusu ----------
//   Yerler caminin yerel metresiyle: u doğu, v güney; cephe v = 0, ön merdivenin ucu v = -12,8.
//   Kırmızı parke bantları ve oturakların yeri videodan, ölçüsü yaklaşık.
const PEMBE = [[-9, -18, 9, -14.5], [11.5, -9.5, 34, -6.5], [-36, -4.5, -12.5, -1.5], [30.5, -2, 33.5, 20], [-33.5, 2, -30.5, 20], [-5, -38, 9.5, -35.5], [-5, -25.5, 9.5, -23], [-5, -35.5, -3, -25.5], [7, -35.5, 9.5, -25.5]];
const OTURAK = [[-17, -4.9, 0], [-21.5, -4.9, 0], [18.6, -17.5, 21], [29.2, -14.2, 18], [39.2, -10.7, 21], [-11.7, -29.5, -90]];
function avlu(S) {
  const M = S.mobil, C0 = cerceve(S, BUYUK.O, BUYUK.aci, 0), govde = (x, z) => { const [u, v] = C0.ic(x, z); return Math.abs(u) < 17 && v > 1 && v < 40; }, CIM_R = '#5f6a41', BORD = '#b9b6ad';
  desenli(S, AVLU, C0, 0.07, ['#9f9c90', '#a57d74'], HASIR, M ? 14 : 7, PEMBE, govde);
  const ada = Array.from({ length: M ? 8 : 14 }, (_, i, L) => { const t = (i / (M ? 8 : 14)) * T2; return C0.W(14 + Math.cos(t) * 2.5, -12.6 + Math.sin(t) * 1.7); }); // ön merdivenin köşesindeki yuvarlak çim ada
  for (const P of [...CIM, ada]) { doseme(S, P, BUYUK.aci, 0.13, CIM_R, CIMEN, M ? 12 : 6); if (!M) P.forEach((q, i) => serit(S, q, P[(i + 1) % P.length], 0.16, 0.22, BORD, { alt: -0.1, eng: false, adim: 9 })); }
  // çit boyunca yeşil şerit (kuzeydoğu ve doğu kenarı)
  const ic = (A, B, a, b, w) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-d[1], d[0]], q = (s, o) => [A[0] + d[0] * s + n[0] * o, A[1] + d[1] * s + n[1] * o]; doseme(S, [q(a, 0.6), q(l - b, 0.6), q(l - b, w), q(a, w)], (Math.atan2(d[1], d[0]) * 180) / Math.PI, 0.12, CIM_R, CIMEN, M ? 14 : 7); };
  // çit: alt duvar, ayaklar, üst kiriş, demir ızgara; kapı kuzey yüzünde
  const R = '#d8d4c2', kap = KAPI.yer, U = [AVLU[1][0] - AVLU[0][0], AVLU[1][1] - AVLU[0][1]], ul = Math.hypot(...U), t0 = ((kap[0] - AVLU[0][0]) * U[0] + (kap[1] - AVLU[0][1]) * U[1]) / ul, kq = (s) => [AVLU[0][0] + (U[0] * s) / ul, AVLU[0][1] + (U[1] * s) / ul], hat = []; AVLU.forEach((q, i) => { const o = AVLU[(i + 1) % AVLU.length]; if (i) hat.push([q, o]); else hat.push([q, kq(t0 - KAPI.yari - 0.6)], [kq(t0 + KAPI.yari + 0.6), o]); });
  let say = 0; for (const [A, B] of hat) {
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / (M ? 4.6 : 2.3))), aci = (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI, L = l / n; S.engel.push([...A, ...B, 0.22]);
    for (let i = 0; i < n; i++) {
      const p = [A[0] + ((B[0] - A[0]) * i) / n, A[1] + ((B[1] - A[1]) * i) / n], q = [A[0] + ((B[0] - A[0]) * (i + 1)) / n, A[1] + ((B[1] - A[1]) * (i + 1)) / n], y = S.Y(...p), C = cerceve(S, p, aci, y), e = S.Y(...q) - y;
      const egik = (a, b, z, y0, y1, renk, ust = true, alt = false) => { const h = (u) => (e * u) / L; for (const s of [-1, 1]) cok(C, [[a, s * z, y0 + h(a)], [b, s * z, y0 + h(b)], [b, s * z, y1 + h(b)], [a, s * z, y1 + h(a)]], renk, [0, s, 0]); if (ust) cok(C, [[a, -z, y1 + h(a)], [b, -z, y1 + h(b)], [b, z, y1 + h(b)], [a, z, y1 + h(a)]], renk, [0, 0, 1]); if (alt) cok(C, [[a, -z, y0 + h(a)], [b, -z, y0 + h(b)], [b, z, y0 + h(b)], [a, z, y0 + h(a)]], renk, [0, 0, -1]); };
      egik(0, L, 0.15, -0.6, 0.55, R); egik(0, L, 0.19, 1.98, 2.3, R, true, !M); kutu(C, -0.2, -0.17, 0.2, 0.17, 0.5, 2, R, { ust: null }); { const g = cerceve(S, p, aci, y, S.KF), h = (u) => (e * u) / L; cok(g, [[0.2, 0, 0.5], [L - 0.2, 0, 0.5 + h(L)], [L - 0.2, 0, 2 + h(L)], [0.2, 0, 2]], '#ffffff', [0, 1, 0], { q: [[0, 0], [(L - 0.4) / 1.05, 0], [(L - 0.4) / 1.05, 1], [0, 1]] }); }
      if (!M && say++ % 2 === 0) { silindir(C, 0, 0, 2.3, 2.48, 0.05, 0.05, 3, '#2a2c2e'); kure(C, 0, 0, 2.46, 0.14, 6, '#efe9dc', 0.85); }
    }
  }
  { // kapı: iki yüksek krem ayak, kemerli demir kanat açık durur
    const aci = (Math.atan2(U[1], U[0]) * 180) / Math.PI, m = kq(t0), y = S.Y(...m), C = cerceve(S, m, aci, y), w = KAPI.yari; for (const s of [-1, 1]) { kutu(C, s * w, -0.32, s * (w + 0.75), 0.32, -0.6, 3.15, R); kutu(C, s * (w - 0.08), -0.4, s * (w + 0.83), 0.4, 3.15, 3.35, R); engelKutu(C, Math.min(s * w, s * (w + 0.75)), -0.32, Math.max(s * w, s * (w + 0.75)), 0.32); if (!M) { kure(C, s * (w + 0.37), 0, 3.35, 0.22, 10, '#efe9dc', 0.9); }
      // kanat içeri açık: demir ızgara, üstü yay
      const K = cerceve(S, C.W(s * (w - 0.05), 0.35), aci + 90 + s * 8, y, S.KF); cok(K, [[0, 0, 0.12], [2.2, 0, 0.12], [2.2, 0, 3.3], [1.4, 0, 3.05], [0.7, 0, 2.6], [0, 0, 2.05]], '#ffffff', [0, 1, 0], { q: [[0, 0.06], [2.1, 0.06], [2.1, 2.05], [1.33, 1.9], [0.66, 1.6], [0, 1.3]].map(([a, b]) => [a, b * 0.47]) }); if (!M) { const E = cerceve(S, C.W(s * (w - 0.05), 0.35), aci + 90 + s * 8, y), d = '#17191b', o = { tip: SIVA }, L = [[0, 0.1], [0, 2.05], [0.7, 2.6], [1.4, 3.05], [2.2, 3.3], [2.2, 0.1], [0, 0.1]]; for (let k = 1; k < L.length; k++) boru(E, [L[k - 1][0], 0, L[k - 1][1]], [L[k][0], 0, L[k][1]], 0.04, d, o); boru(E, [0, 0, 1.45], [2.2, 0, 1.45], 0.03, d, o); kutu(E, 0, -0.015, 2.2, 0.015, 0.12, 0.62, d); } const g = [K.W(0, 0), K.W(2.2, 0)]; S.engel.push([...g[0], ...g[1], 0.06]); }
    S.lamba.push([m[0], y + 3.6, m[1]]);
  }
  { // şadırvan: iki basamaklı mermer taban, sekiz mermer sütun, basık kemerli kuşak, geniş beyaz saçak, büyük kurşun kubbe, ortada koyu külahlı hazne
    const [x, z] = SADIRVAN, C = cerceve(S, SADIRVAN, BUYUK.aci + 22.5, Math.max(S.Y(x, z), S.Y(x + 3, z), S.Y(x - 3, z), S.Y(x, z + 3), S.Y(x, z - 3))), n = 8, R = 3.7, o = { duz: true }, om = { duz: true, tip: MERMER }, ap = R * Math.cos(Math.PI / 8), yg = R * Math.sin(Math.PI / 8);
    silindir(C, 0, 0, -0.8, 0.17, 5, 5, n, MER2, om); tabla(C, 0, 0, 0.17, 5, n, MER, 1, MERMER); silindir(C, 0, 0, 0.17, 0.34, 4.55, 4.55, n, MER2, om); tabla(C, 0, 0, 0.34, 4.55, n, MER, 1, MERMER); yuru(C, -5, -5, 5, 5, (u, v) => { const r = Math.hypot(u, v); return r < 4.4 ? 0.34 : r < 4.85 ? 0.17 : -5; });
    for (let i = 0; i < n; i++) {
      const t = (i / n) * T2, u = Math.cos(t) * R, v = Math.sin(t) * R; engel(C, u, v, u, v, 0.2); if (M) { silindir(C, u, v, 0.34, 3.05, 0.2, 0.2, 4, MER); continue; }
      silindir(C, u, v, 0.34, 0.56, 0.3, 0.26, 8, MER, o); silindir(C, u, v, 0.56, 2.42, 0.19, 0.17, 10, MER); silindir(C, u, v, 2.42, 2.5, 0.22, 0.22, 8, MER2, o); silindir(C, u, v, 2.5, 2.98, 0.18, 0.4, 8, MER, o); silindir(C, u, v, 2.98, 3.62, 0.21, 0.21, 8, MER, o);
      // iki sütun arası basık kemer: ön, arka ve alt yüz
      const F = yuzA(0, 0, t + Math.PI / 8, ap), K = [[-yg, 2.98], [-1.16, 2.98], [-1.02, 3.2], [-0.66, 3.34], [0.66, 3.34], [1.02, 3.2], [1.16, 2.98], [yg, 2.98]]; for (let k = 1; k < K.length; k++) { const [a, p] = K[k - 1], [b, q] = K[k]; for (const e of [0.15, -0.15]) cok(C, [F.p(a, p, e), F.p(b, q, e), F.p(b, 3.62, e), F.p(a, 3.62, e)], MER, [F.n[0] * e, F.n[1] * e, 0]); cok(C, [F.p(a, p, -0.15), F.p(b, q, -0.15), F.p(b, q, 0.15), F.p(a, p, 0.15)], MER2, [0, 0, -1]); }
    }
    if (M) silindir(C, 0, 0, 3.02, 3.62, 3.85, 3.85, n, MER, o); tabla(C, 0, 0, 3.6, 3.75, n, MER, -1); silindir(C, 0, 0, 3.55, 3.95, 3.8, 5, n, MER, o); silindir(C, 0, 0, 3.95, 4.1, 5, 5, n, KENAR, o); silindir(C, 0, 0, 4.1, 4.55, 5, 3.4, n, DAM, { duz: true, tip: KURSUN }); silindir(C, 0, 0, 4.45, 4.75, 3.35, 3.35, M ? 8 : 24, DAM); kubbe(C, 0, 0, 4.75, 3.3, 2.6, KUBBE_B, { n: M ? 8 : 24, m: M ? 2 : 6, dilim: 20 }); alem(C, 0, 0, 7.3, 0.9, { renk: TUNC });
    // hazne
    silindir(C, 0, 0, 0.34, 1.2, 1.3, 1.3, n, MER2, om); silindir(C, 0, 0, 1.2, 1.75, 1.3, 1.3, n, MER, { duz: true, tip: SEBEKE }); if (!M) { silindir(C, 0, 0, 1.75, 1.83, 1.36, 1.36, n, MER, o); tabla(C, 0, 0, 1.83, 1.36, n, MER); tabla(C, 0, 0, 2.4, 1.45, n, '#2b2b2d', -1); } silindir(C, 0, 0, 1.75, 2.4, 1.2, 1.2, n, '#1c1f24', o); silindir(C, 0, 0, 2.4, 3.2, 1.45, 0, n, '#3a3a3d', { duz: true, tip: KURSUN, dilim: 16 }); engel(C, -0.6, 0, 0.6, 0, 1); engel(C, 0, -0.6, 0, 0.6, 1); S.lamba.push([x, C.Y0 + 2.9, z]);
    if (!M) for (let i = 0; i < n; i++) { const F = yuzA(0, 0, ((i + 0.5) / n) * T2, 1.3 * Math.cos(Math.PI / 8)), [a, b] = F.p(0, 0, 0.75); silindir(C, a, b, 0.34, 0.78, 0.2, 0.22, 8, MER2); tabla(C, a, b, 0.78, 0.22, 8, MER); boru(C, F.p(0, 1.02, 0), F.p(0, 1, 0.16), 0.025, CELIK_R); }
  }
  for (const p of KAMELYA) { // kameriye: beton taban, dört ahşap direk, iki katlı kahverengi ahşap dam, masa ve oturaklar
    const C = cerceve(S, p, BUYUK.aci, S.Y(...p) + 0.12), k = 1.6, A = '#4b382b', D = '#8a7560', D2 = '#5e4a3a', d = (h, y) => [[-h, -h, y], [h, -h, y], [h, h, y], [-h, h, y]], cati = (a, b, y0, y1, r) => { const K = d(a, y0), L = b ? d(b, y1) : null; K.forEach((q, i) => { const s = K[(i + 1) % 4], dis = [(q[0] + s[0]) / 2, (q[1] + s[1]) / 2, a]; cok(C, L ? [q, s, L[(i + 1) % 4], L[i]] : [q, s, [0, 0, y1]], r, dis, { tip: SAC }); }); };
    kutu(C, -k, -k, k, k, -0.7, 0.08, '#b9b6ad'); for (const s of [-1, 1]) for (const t of [-1, 1]) { const a = s * (k - 0.13), b = t * (k - 0.13); kutu(C, a - 0.08, b - 0.08, a + 0.08, b + 0.08, 0.08, 2.4, A, { ust: null, yuz: M ? (s > 0 ? 'D' : 'B') + (t > 0 ? 'G' : 'K') : 'KGDB' }); engel(C, a, b, a, b, 0.1); if (!M) { boru(C, [a, b, 1.75], [a - s * 0.6, b, 2.36], 0.045, A, { tip: SIVA }); boru(C, [a, b, 1.75], [a, b - t * 0.6, 2.36], 0.045, A, { tip: SIVA }); } }
    kutu(C, -k - 0.6, -k - 0.6, k + 0.6, k + 0.6, 2.3, 2.42, D2, { ust: null, alt: M ? false : D2 }); cati(k + 0.62, 0.55, 2.42, 3.2, D); kutu(C, -0.55, -0.55, 0.55, 0.55, 3.15, 3.42, D2, { ust: null }); if (!M) cok(C, d(0.95, 3.4), D2, [0, 0, -1]); cati(0.95, 0, 3.4, 3.95, D); if (!M) silindir(C, 0, 0, 3.9, 4.15, 0.05, 0.02, 4, A);
    if (!M) { kutu(C, -0.75, -0.38, 0.75, 0.38, 0.74, 0.81, '#6d4f39', { alt: true }); for (const s of [-1, 1]) { kutu(C, s * 0.5, -0.3, s * 0.42, 0.3, 0.08, 0.74, A, { ust: null }); kutu(C, -1.15, s * 0.78, 1.15, s * 1.12, 0.45, 0.51, '#6d4f39', { alt: true }); kutu(C, -1.15, s * 1.12, 1.15, s * 1.17, 0.62, 0.9, '#6d4f39'); for (const e of [-1, 1]) kutu(C, e * 0.95, s * 0.82, e * 0.87, s * 1.16, 0.08, 0.88, A, { ust: null }); } } engelKutu(C, -0.75, -1.1, 0.75, 1.1);
  }
  for (const p of BANK) { // musalla taşları: mermer tabla, iki ayak, yazılı alınlık
    const C = cerceve(S, p, BUYUK.aci, S.Y(...p) + 0.07); kutu(C, -1.2, -0.45, 1.2, 0.45, 0.92, 1.04, '#eceae5', { alt: true }); for (const s of [-1, 1]) kutu(C, s * 1.05, -0.36, s * 0.88, 0.36, -0.2, 0.92, MER, { ust: null }); kutu(C, -0.88, -0.24, 0.88, -0.16, 0.42, 0.92, MER, { ust: null, alt: true, yuz: 'KG' }); if (!M) { kutu(C, -1.35, -0.6, 1.35, 0.6, -0.2, 0.06, BORD); yazi(C, yuz('K', -0.24), 'HER CANLI ÖLÜMÜ TADACAKTIR', 0, 0.63, 0.072, '#2a2c2e'); } engelKutu(C, -1.2, -0.45, 1.2, 0.45);
  }
  for (const [u, v, a] of OTURAK) { // oturaklar: bir yanı beyaz, öbür yanı turkuaz beton, koyu ahşap oturak
    const C = cerceve(S, C0.W(u, v), BUYUK.aci + a, S.Y(...C0.W(u, v)) + 0.07), A = '#4a3527', y = [[-0.36, -0.1], [0.36, -0.1], [0.36, 0.42], [0.26, 0.56], [-0.02, 0.68], [-0.2, 0.92], [-0.36, 0.94]]; engelKutu(C, -0.9, -0.36, 0.9, 0.36);
    if (M) { kutu(C, -0.9, -0.3, 0.9, 0.3, -0.1, 0.46, '#5fa0a6'); continue; } for (const s of [-1, 1]) { const r = s > 0 ? '#e6e5e1' : '#3f929c', a0 = s * 0.78, a1 = s * 0.92; for (const [e, o] of [[a0, -s], [a1, s]]) cok(C, y.map(([q, h]) => [e, q, h]), r, [o, 0, 0]); y.forEach(([q, h], i) => { const [p, k] = y[(i + 1) % y.length]; if (i) cok(C, [[a0, q, h], [a1, q, h], [a1, p, k], [a0, p, k]], r, [0, k - h, p - q > 0 ? 1 : p - q < 0 ? q - p : 0]); }); }
    for (const q of [-0.18, 0.02, 0.22]) kutu(C, -0.78, q - 0.08, 0.78, q + 0.08, 0.41, 0.46, A, { alt: true }); for (const h of [0.58, 0.76]) kutu(C, -0.78, -0.31, 0.78, -0.26, h, h + 0.13, A, { alt: true });
  }
  DIREK.forEach((p, i) => { // siyah süslü direk: kıvrık kol, çan biçimli lamba; her üçüncüsü çift kollu
    const C = cerceve(S, p, BUYUK.aci + (i % 2 ? 90 : 0) + (i % 4 > 1 ? 180 : 0), S.Y(...p)), r = '#1b1d1f', n = M ? 3 : 6; silindir(C, 0, 0, -0.3, 0.75, 0.17, 0.1, n, r); if (!M) { silindir(C, 0, 0, 0.75, 0.87, 0.13, 0.13, n, r); silindir(C, 0, 0, 1.05, 1.35, 0.075, 0.075, n, '#b59a3a'); silindir(C, 0, 0, 3.1, 3.22, 0.09, 0.09, n, r); } silindir(C, 0, 0, 0.75, 4.75, 0.062, 0.045, n, r);
    for (const s of i % 3 ? [1] : [-1, 1]) { const Y = [[0, 4.7], [0.03, 5.05], [0.16, 5.32], [0.38, 5.43], [0.6, 5.35], [0.74, 5.14], [0.76, 4.9]].filter((_, k) => !M || k % 2 === 0); for (let k = 1; k < Y.length; k++) boru(C, [s * Y[k - 1][0], 0, Y[k - 1][1]], [s * Y[k][0], 0, Y[k][1]], 0.035, r, { n: 3, tip: SIVA }); if (!M) for (let k = 0; k < 7; k++) { const q = (e) => { const t = (e / 8) * T2 + 2.4; return [s * (0.3 + Math.cos(t) * 0.17), 0, 5.02 + Math.sin(t) * 0.17]; }; boru(C, q(k), q(k + 1), 0.022, r, { n: 3, tip: SIVA }); } silindir(C, s * 0.76, 0, 4.72, 4.95, 0.24, 0.07, n, r); silindir(C, s * 0.76, 0, 4.6, 4.72, 0.12, 0.2, n, '#f3e6c8', { tip: ISIK, ek: 1 }); if (!M) tabla(C, s * 0.76, 0, 4.6, 0.12, n, '#f3e6c8', -1, ISIK, { ek: 1 }); }
    S.engel.push([...p, ...p, 0.15]); if (i % 2 === 0) S.lamba.push([...C.W(0.76, 0), 0].map((q, k, L) => [L[0], C.Y0 + 4.6, L[1]][k]));
  });
  if (!M) for (const P of CIM.slice(0, 7)) for (let k = 0; k < 5; k++) { // yatakların ladin fidanları (videoda sık, küçük; tek tek yeri yaklaşık)
    const s = 0.16 + 0.17 * k, t = k % 2 ? 0.72 : 0.28, a = [0, 1].map((e) => P[0][e] + (P[1][e] - P[0][e]) * s), b = [0, 1].map((e) => P[3][e] + (P[2][e] - P[3][e]) * s), p = [0, 1].map((e) => a[e] + (b[e] - a[e]) * t); if (KAMELYA.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.9) || AVLU_AGAC.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.6)) continue; const h = 1.1 + S.ras() * 1.1, C = cerceve(S, p, k * 40, S.Y(...p)); silindir(C, 0, 0, 0, h * 0.2, 0.05, 0.05, 4, '#4a3a2a'); [[0.1, 0.55, 0.32, 0.1], [0.38, 0.82, 0.24, 0.06], [0.66, 1.12, 0.15, 0]].forEach(([y0, y1, r0, r1], j) => silindir(C, 0, 0, h * y0, h * y1, h * r0, h * r1, 6, ['#2f3d27', '#384729', '#42522f'][j], { duz: true }));
  }
  { // hizmet yapısı: krem duvar, koyu kırma dam, bacalar; güneyinde alçak ek
    const { O, aci, en, boy } = HIZMET, u = en / 2, v = boy / 2, C = cerceve(S, O, aci, kot(S, O, aci, u, v)); kutu(C, -u, -v, u, v, -1.2, 3.8, KREM, { ust: null }); kirma(C, -u, -v, u, v, 3.95, 1.9, DAM, { sacak: 0.6, alin: DAM }); kutu(C, -u + 1, v, u - 1, v + 3, -1.2, 2.7, KREM, { ust: null, yuz: 'GDB' }); cok(C, [[-u + 0.6, v, 3.4], [u - 0.6, v, 3.4], [u - 0.6, v + 3.4, 2.7], [-u + 0.6, v + 3.4, 2.7]], DAM, [0, 1, 4], { tip: SAC });
    if (!M) for (const [a, b] of [[1.6, -2], [-2, 2.5]]) { kutu(C, a - 0.35, b - 0.35, a + 0.35, b + 0.35, 4.6, 6.4, KREM); baslik(C, a - 0.35, b - 0.35, a + 0.35, b + 0.35, 6.4, 0.3, DAM, 0.12, 0.06); } sira(C, yuz('D', u), -5, 5, 4, 1.2, 1, 1.2, KREM, { tip: PENCERE }); acik(C, yuz('K', -v), 0, 0, 1.2, 2.2, KREM, { tip: KAPI_T, k: 3 }); if (!M) { sira(C, yuz('B', -u), -5, 5, 4, 1.2, 1, 1.2, KREM, { tip: PENCERE }); sira(C, yuz('K', -v), -3.5, 3.5, 2, 1.2, 1, 1.2, KREM, { tip: PENCERE }); } engelKutu(C, -u, -v, u, v); engelKutu(C, -u + 1, v, u - 1, v + 3, 'GDB');
  }
}
// yapının sıfır kotu: tabanın köşe ve kenar ortalarında en yüksek arazi
const kot = (S, O, aci, u, v) => { const C = cerceve(S, O, aci, 0), L = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) L.push(S.Y(...C.W(a * u, b * v))); return Math.max(...L) + 0.06; };

// ---------- 2. Eski taş cami ve meydanı ----------
const MEYDAN_K = [[-27.5, -44.5, -25, -43], [-31, -39.5, -27, -37.5], [-32, -52.5, -29, -51], [-30.5, -31.5, -28.5, -30]]; // kırmızı yamalar (yeri yaklaşık)
function tasCami(S) {
  const M = S.mobil, u = TAS.en / 2, v = TAS.boy / 2, C = cerceve(S, TAS.O, TAS.aci, kot(S, TAS.O, TAS.aci, u, v)), T = '#7e5449', B = '#cbbfae', TA = { tip: KESME };
  kutu(C, -u, -v, u, v, -1.5, 6.8, T, { ...TA, ust: null }); kutu(C, -u - 0.05, -v - 0.05, u + 0.05, v + 0.05, 3.9, 4.12, B, { ust: B }); if (!M) kutu(C, -u - 0.08, -v - 0.08, u + 0.08, v + 0.08, -1.5, 0.35, '#6e4a40', TA);
  kirma(C, -u, -v, u, v, 6.95, 3.6, '#aab2b6', { sacak: 0.45, alin: '#c4c9cb', kal: 0.18 });
  const K = yuz('K', -v), G = yuz('G', v), cev = (F, s, y, w, h) => acik(C, F, s, y, w, h, T, { o: 0.05 }); acik(C, K, 0, 0, 2.5, 3.3, T, { tip: KAPI_T, k: 1, o: 0.09 }); for (const s of [-4.4, 4.4]) cev(K, s, 0.75, 1.5, 2.35); acik(C, K, 0, 4.75, 0.7, 1.1, T, { k: 0, o: 0.05 });
  for (const h of ['D', 'B']) { const F = yuz(h, h === 'D' ? u : -u); sira(C, F, -10.6, 10.6, 6, 4.45, 1.05, 1.7, T, { o: 0.05 }); sira(C, F, -8.5, 8.5, 5, 1.35, 0.95, 1.35, T, { o: 0.05 }); } for (const s of [-4.4, 4.4]) { cev(G, s, 4.45, 1.05, 1.7); if (!M) cev(G, s, 1.3, 1.05, 1.5); }
  engelKutu(C, -u, -v, u, v); if (!M) { kutu(C, -1.7, -v - 0.9, 1.7, -v, -0.6, 0.02, '#a89f92', { tip: MERMER, ustTip: MERMER }); }
  // tek kalın beyaz minare (kuzeybatı köşesi)
  const D = cerceve(S, TAS.min, TAS.aci, C.Y0), W = '#e3e4e2'; kutu(D, -1.35, -1.35, 1.35, 1.35, -1.5, 5.2, W); engelKutu(D, -1.35, -1.35, 1.35, 1.35); minare(D, 0, 0, { ky: 1.12, kh: 7.6, ph: 8.7, r: 1, r2: 0.82, S: [18, 28], kul: 33.8, uc: 38.6, boy: 40, renk: W, kr: '#8f979c', n: M ? 6 : 10, taban: 5.2, cik: 0.6, hilal: M ? 0 : 5 }); if (!M) for (const y of [11, 14.5, 21, 24.5, 30.5]) dort(D, yuz('K', -0.93), -0.11, 0.11, y, y + 0.55, '#3a3d40', 0.04);
  // taş döşeli meydan (çevresindeki eski dükkânlar kalkmış hâliyle), batı duvarı
  const ic = (x, z) => { const [a, b] = C.ic(x, z); return Math.abs(a) < u - 0.4 && Math.abs(b) < v - 0.4; }; desenli(S, MEYDAN, cerceve(S, BUYUK.O, BUYUK.aci, 0), 0.07, ['#b0aca4', '#a87a72'], ZIKZAK, M ? 11 : 6, MEYDAN_K, ic); serit(S, ...TAS_DUVAR, 0.3, 2.1, '#a9a69e', { adim: M ? 13 : 6 });
  S.lamba.push(C.P(0, -v - 1.5, 3.8), C.P(u + 1.5, 0, 4.5)); return C;
}

// ---------- 3. Çok kubbeli iki minareli cami (cephesi tahmin) ----------
function doguCami(S) {
  const M = S.mobil, C = cerceve(S, DOGU.O, DOGU.aci, kot(S, DOGU.O, DOGU.aci, 15, 17)), T = -1.6, R = '#dcd6c9', DAM = '#bdb9ae', KB = '#a9b0b6', kb = (u, v, y, r, h = r * 0.85) => { if (!M) silindir(C, u, v, y - 0.35, y, r + 0.08, r + 0.08, 8, R, { duz: true }); kubbe(C, u, v, y - (M ? 0.2 : 0), r, h, KB, { n: M ? 5 : 8, m: M ? 1 : 3, dilim: 8 }); if (!M) silindir(C, u, v, y + h - 0.05, y + h + 0.8, 0.06, 0, 3, ALTIN); };
  kutu(C, -13, -14.5, 13, 14.5, T, 11.5, R, { ust: DAM }); if (!M) kutu(C, -13.3, -14.8, 13.3, 14.8, 11.2, 11.65, '#e6e1d6', { ust: DAM, alt: true }); kutu(C, -18, -11, -13, 14, T, 9, R, { ust: DAM, yuz: 'KGB' }); if (!M) kutu(C, -18.25, -11.25, -13, 14.25, 8.75, 9.15, '#e6e1d6', { ust: DAM, alt: true, yuz: 'KGB' });
  // revak
  const F = yuz('K', -21), n = 5, w = 25 / n; kemerler(C, F, Array.from({ length: n }, (_, i) => ({ s: -12.5 + w * (i + 0.5), r: 1.95, y: 4.4, a: -12.5 + w * i, b: -12.5 + w * (i + 1) })), { ust: 7.5, kal: 0.6, renk: R, n: M ? 4 : 10 }); for (const s of [-1, 1]) kemerler(C, yuz(s > 0 ? 'D' : 'B', s * 12.5), [{ s: -17.75, r: 2.3, y: 4.4, a: -21, b: -14.5 }], { ust: 7.5, kal: 0.6, renk: R, n: M ? 4 : 10 });
  for (let i = 0; i <= n; i++) { const u = kis(-12.5 + w * i, -12.2, 12.2); silindir(C, u, -20.7, 0.3, 4.4, 0.3, 0.27, M ? 4 : 8, '#d8d4c9'); engel(C, u, -20.7, u, -20.7, 0.35); } kutu(C, -12.6, -21.1, 12.6, -14.5, T, 0.3, '#c2bdb1', { ustTip: MERMER, yuz: 'KDB' }); yuru(C, -12.6, -21.4, 12.6, -14.5, () => 0.3); kutu(C, -12.9, -21.4, 12.9, -14.5, 7.5, 7.8, '#e6e1d6', { ust: DAM, yuz: 'KDB', alt: true }); for (let i = 0; i < n; i++) kb(-10 + i * 5, -17.8, 8.1, 1.75);
  acik(C, yuz('K', -14.5), 0, 0.3, 2.6, 4, R, { tip: KAPI_T, k: 0 }); for (const s of [-1, 1]) for (const u of [4.8, 9.6]) acik(C, yuz('K', -14.5), s * u, 1.6, 1.3, 2.2, R);
  // cepheler: iki sıra pencere
  const cep = (F, a, b, k, y2 = true) => { sira(C, F, a, b, k, 1.5, 1.3, 2, R, { tip: PENCERE }); if (y2) sira(C, F, a, b, k, 6.3, 1.35, 3, R); }; cep(yuz('D', 13), -11.5, 11.5, M ? 5 : 7); cep(yuz('G', 14.5), -10, 10, M ? 4 : 6); cep(yuz('B', -18), -8.5, 11.5, M ? 4 : 6, false); sira(C, yuz('B', -18), -8.5, 11.5, M ? 4 : 6, 5, 1.2, 2.5, R); if (!M) { sira(C, yuz('K', -14.5), -10, 10, 5, 8.3, 1.1, 2.1, R); }
  // kubbeler
  const KY = 12; for (const u of [-10.2, -5.1, 0, 5.1, 10.2]) kb(u, -11.8, KY, 1.7); for (const u of [-10.4, -5.4, 5.4, 10.4]) kb(u, -6.6, KY, 1.7); for (const v of [-1.4, 3.8, 9, 13]) for (const s of [-1, 1]) kb(s * 10.8, v, KY, v === 13 ? 1.35 : 1.7); for (const v of [-8.4, -3.4, 1.6, 6.6, 11.4]) kb(-15.5, v, 9.5, 1.7);
  const N = M ? 12 : 28, p = M ? 8 : 20; silindir(C, -0.8, 5, 11.5, 14.1, 8.1, 8.1, N, '#e2ddd2', { ek: 0.15 }); for (let i = 0; i < p; i++) acik(C, yuzA(-0.8, 5, ((i + 0.5) / p) * T2, 8.1 * Math.cos(Math.PI / N)), 0, 12.1, 0.85, 1.6, '#e2ddd2', { k: 5, o: 0.12 }); if (!M) { silindir(C, -0.8, 5, 13.95, 14.3, 8.4, 8.4, N, '#e8e4da'); tabla(C, -0.8, 5, 13.95, 8.4, N, R, -1); } silindir(C, -0.8, 5, 14.1, 14.45, 8.4, 7.9, N, KB, { tip: KURSUN, dilim: 32 }); kubbe(C, -0.8, 5, 14.4, 7.9, 6.1, KB, { n: N, m: M ? 3 : 8, dilim: 40, ek: 0.04 }); alem(C, -0.8, 5, 20.4, 3, { hilal: M ? 0 : 6 });
  for (const q of DOGU.min) { const [a, b] = C.ic(...q); minare(C, a, b, { ky: 1.75, kh: 10.5, ph: 14, r: 1.25, r2: 1.05, S: [30, 40], kul: 46, uc: 54, boy: 56.5, renk: '#e3ded3', kr: '#7f888f', n: M ? 6 : 12, taban: T, cik: 0.66, hilal: M ? 0 : 6, buyuk: true }); }
  engelKutu(C, -18, -14.5, 13, 14.5, 'GD'); engel(C, -13, -14.4, 13, -14.4); engel(C, -13, -14.4, -13, -11); engel(C, -18, -10.9, -13, -10.9); engel(C, -17.9, -11, -17.9, 14.4); S.lamba.push(C.P(0, -18, 6), C.P(-8, -18, 6), C.P(8, -18, 6)); return C;
}

// ---------- 4. Küçük camiler (uydudan yer, boy, dam, minare; cepheler tahmin) ----------
function kucukCami(S, c) {
  const M = S.mobil, u = c.en / 2, v = c.boy / 2, C = cerceve(S, c.m, c.a, kot(S, c.m, c.a, u, v)), T = -1.5, h = c.h, dam = c.dam ?? 'kirma', R = c.d, SB = '#8f887c', iki = h >= 6, sek = dam === 'piramit';
  if (sek) { const r = u / Math.cos(Math.PI / 8), D = cerceve(S, c.m, 22.5, C.Y0); silindir(D, 0, 0, T, h, r, r, 8, R, { duz: true }); if (!M) silindir(D, 0, 0, T, 0.55, r + 0.06, r + 0.06, 8, SB, { duz: true }); silindir(D, 0, 0, h - 0.2, h, r + 0.55, r + 0.55, 8, '#c8c5bc', { duz: true }); if (!M) tabla(D, 0, 0, h - 0.2, r + 0.55, 8, '#cfcabd', -1); silindir(D, 0, 0, h, h + 3.6, r + 0.55, 0, 8, c.r, { duz: true, tip: SAC }); alem(D, 0, 0, h + 3.5, 1.3); for (let i = 0; i < 8; i++) { const F = yuzA(0, 0, (i / 8) * T2, u), n = i === 6 ? 0 : 2; for (let k = 0; k < n; k++) acik(C, F, (k - 0.5) * 3, 1.5, 1.25, 2.7, R); } for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * T2, b = ((i + 1.5) / 8) * T2; engel(C, Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r); } }
  else {
    kutu(C, -u, -v, u, v, T, h, R, { ust: null }); if (!M) kutu(C, -u - 0.05, -v - 0.05, u + 0.05, v + 0.05, T, 0.6, SB); engelKutu(C, -u, -v, u, v);
    if (dam === 'kirma') kirma(C, -u, -v, u, v, h + 0.15, Math.min(u, v) * 0.42, c.r, { alt: !M });
    else { kutu(C, -u - 0.25, -v - 0.25, u + 0.25, v + 0.25, h - 0.15, h + 0.35, '#d8d4c8', { ust: c.r, alt: !M }); const k = c.kubbe, n = M ? 9 : 22, mr = '#b2b9be'; silindir(C, 0, k.v, h + 0.3, h + 1.5, k.r + 0.1, k.r + 0.1, n, R); kubbe(C, 0, k.v, h + 1.5, k.r + 0.12, k.h, mr, { n, m: M ? 3 : 6, dilim: 24 }); alem(C, 0, k.v, h + 1.45 + k.h, 1.5); if (!M) for (let i = 0; i < 12; i++) acik(C, yuzA(0, k.v, ((i + 0.5) / 12) * T2, (k.r + 0.1) * Math.cos(Math.PI / n)), 0, h + 0.5, 0.55, 0.85, R, { o: 0.1 }); for (let i = 0; i < (k.on ?? 0); i++) { const a = (i - (k.on - 1) / 2) * (k.onR * 2 + 0.6); kubbe(C, a, k.onV, h + 0.35, k.onR, k.onR * 0.85, mr, { n: M ? 5 : 10, m: M ? 1 : 3, dilim: 8 }); } }
    // pencereler: iki yan ve güney; yüksek olanda iki sıra
    const n = Math.max(2, Math.round((c.boy - 2) / 3.4)), a = v - (c.boy / n) * 0.5, g = Math.max(2, Math.round((c.en - 3) / 3.6)), b = u - (c.en / g) * 0.5, sat = (F, s, k) => { if (iki) { sira(C, F, -s, s, k, 1.1, 1.05, 1.35, R, { tip: PENCERE }); sira(C, F, -s, s, k, h - 2.9, 1.1, 2.1, R); } else sira(C, F, -s, s, k, 1.15, 1.2, Math.min(2.3, h - 2), R); };
    sat(yuz('D', u), a, n); sat(yuz('B', -u), a, n); { const F = yuz('G', v); for (const s of [-1, 1]) acik(C, F, s * u * 0.58, h * 0.35, 1.1, Math.min(2.2, h * 0.45), R); if (!M && !c.gomulu) { silindir(C, 0, v, T, h * 0.62, 1.15, 1.15, 5, R, { a0: 0, a1: Math.PI }); silindir(C, 0, v, h * 0.62, h * 0.62 + 0.7, 1.25, 0, 5, c.r, { a0: 0, a1: Math.PI }); } }
    // kuzey yüz: kapı, saçak, iki pencere
    const F = yuz('K', -v); if (c.revak) { const [d, y, r] = c.revak; kutu(C, -u + 0.4, -v - d, u - 0.4, -v, T, 0.12, '#b7b1a4', { ustTip: MERMER, yuz: 'KDB' }); cok(C, [[-u + 0.1, -v - d - 0.3, y], [u - 0.1, -v - d - 0.3, y], [u - 0.1, -v, y + 1.1], [-u + 0.1, -v, y + 1.1]], r, [0, -1, 4], { tip: SAC }); kutu(C, -u + 0.1, -v - d - 0.3, u - 0.1, -v, y - 0.25, y, '#cfcabd', { ust: null, yuz: 'KDB', alt: true }); for (let i = 0; i < 5; i++) { const s = -u + 0.7 + ((c.en - 1.4) * i) / 4; silindir(C, s, -v - d + 0.2, 0.12, y - 0.2, 0.16, 0.16, M ? 3 : 6, '#ddd8cc'); engel(C, s, -v - d + 0.2, s, -v - d + 0.2, 0.2); } yuru(C, -u + 0.4, -v - d, u - 0.4, -v, () => 0.12); }
    else if (c.teras) { const [d, y] = c.teras; kutu(C, -u, -v - d, u, -v, T, y, R, { yuz: 'KDB', ust: '#b9b4a8' }); if (!M) kutu(C, -u - 0.1, -v - d - 0.1, u + 0.1, -v, y, y + 0.25, '#d8d2c3', { yuz: 'KDB', ust: '#b9b4a8' }); engelKutu(C, -u, -v - d, u, -v, 'KDB'); }
    const o = c.teras ? c.teras[0] : 0, FF = o ? yuz('K', -v - o) : F, us = Math.min(u * 0.62, 4.2); acik(C, FF, 0, 0, 1.9, 2.75, R, { tip: KAPI_T, k: (Math.abs(Math.round(c.m[0])) % 2) * 2 }); for (const s of [-1, 1]) if (!(c.ek && Math.abs(c.ek[1] - c.m[1]) > v - 2)) acik(C, FF, s * us, 1.15, 1.15, 1.9, R); if (iki && !M) for (const s of [-1, 1]) acik(C, F, s * us, h - 2.6, 1.05, 1.8, R);
    if (!c.revak && !M) { const s = cerceve(S, C.W(0, -v - o), c.a, C.Y0); kutu(s, -1.6, -1.35, 1.6, 0, 2.95, 3.08, c.r, { yuz: 'KDB', alt: '#d5cfc2' }); for (const e of [-1, 1]) { kutu(s, e * 1.5, -1.3, e * 1.4, -1.2, -0.3, 2.95, '#7d7a74', { ust: null }); } kutu(s, -1.4, -1.2, 1.4, 0, T, 0.02, '#a9a295'); }
  }
  if (c.ek) { const [x0, z0, x1, z1, y, r] = c.ek, D = cerceve(S, [(x0 + x1) / 2, (z0 + z1) / 2], c.a, C.Y0), a = (x1 - x0) / 2, b = (z1 - z0) / 2; kutu(D, -a, -b, a, b, T, y, R, { ust: null }); if (M) kutu(D, -a - 0.2, -b - 0.2, a + 0.2, b + 0.2, y, y + 0.2, r, { ustTip: SAC }); else kirma(D, -a, -b, a, b, y + 0.12, Math.min(a, b) * 0.4, r, { sacak: 0.25, kal: 0.14 }); acik(D, yuz('K', -b), 0, 0, 1.5, 2.3, R, { tip: KAPI_T, k: 3 }); if (!M) for (const [k, e] of [['D', a], ['B', -a]]) acik(D, yuz(k, e), 0, 1.1, 0.95, 1.1, R, { tip: PENCERE }); engelKutu(D, -a, -b, a, b); }
  if (c.min) { const [x, z, H] = c.min, D = cerceve(S, [x, z], c.a, C.Y0), s = c.s ?? 1, kh = Math.min(h * 0.95, H * 0.23), r = kis(H * 0.03 + 0.08, 0.6, 0.88), W = c.mr ?? '#e0dccf'; minare(D, 0, 0, { ky: r * 1.45, kh, ph: kh + H * 0.055, r, S: s > 1 ? [H * 0.49, H * 0.67] : [H * 0.65], kul: H * 0.79, uc: H * 0.945, boy: H, renk: W, kr: c.kr ?? (c.tasMin ? '#5d5a55' : '#77828a'), n: M ? 5 : 8, taban: T, cik: r * 0.62, kTip: c.tasMin ? KESME : SIVA, gTip: c.tasMin ? KESME : SIVA, hilal: M ? 0 : 4 });
    if (c.bant) for (const k of [0.53, 0.735, 0.765]) { const p = kh + H * 0.055, y = H * k, a = r * (1 - (0.14 * (y - p)) / (H * 0.79 - p)) + 0.035; silindir(D, 0, 0, y, y + H * 0.013, a, a, M ? 5 : 8, '#8f3a30', { tip: SIVA }); } // külahın ve şerefenin altındaki kırmızı bilezikler
  }
  S.lamba.push(C.P(0, -v - 1.6 - (c.revak?.[0] ?? c.teras?.[0] ?? 0), 3.2)); return C;
}

// ---------- Veri: haritadaki tabanlar ----------
const dikdortgen = (O, aci, [u0, v0, u1, v1]) => { const r = (aci * Math.PI) / 180, a = Math.cos(r), b = Math.sin(r); return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [O[0] + a * u - b * v, O[1] + b * u + a * v]); };
const TABAN = {
  buyuk: dikdortgen(BUYUK.O, BUYUK.aci, [-19.6, 0, 19.6, 41]), hizmet: dikdortgen(HIZMET.O, HIZMET.aci, [-HIZMET.en / 2, -HIZMET.boy / 2, HIZMET.en / 2, HIZMET.boy / 2 + 3]), tas: dikdortgen(TAS.O, TAS.aci, [-TAS.en / 2, -TAS.boy / 2, TAS.en / 2, TAS.boy / 2]), dogu: dikdortgen(DOGU.O, DOGU.aci, [-18, -21, 13, 14.5]),
  ...Object.fromEntries(KUCUK.map((c) => [c.ad, dikdortgen(c.m, c.a, [-c.en / 2, -c.boy / 2 - (c.revak?.[0] ?? c.teras?.[0] ?? 0), c.en / 2, c.boy / 2])])),
};
const EK_TABAN = Object.fromEntries([...KUCUK.filter((c) => c.ek).map((c) => [c.ad + '-ek', [[c.ek[0], c.ek[1]], [c.ek[2], c.ek[1]], [c.ek[2], c.ek[3]], [c.ek[0], c.ek[3]]]]), ...KUCUK.filter((c) => c.min).map((c) => [c.ad + '-min', dikdortgen(c.min, c.a, [-1.1, -1.1, 1.1, 1.1])]), ['tas-min', dikdortgen(TAS.min, TAS.aci, [-1.35, -1.35, 1.35, 1.35])]]);
export const PATNOS_CAMI_YER = [{ x: -62, z: -30, r: 75 }, { x: DOGU.O[0], z: DOGU.O[1], r: 32 }, ...KUCUK.map((c) => ({ x: c.m[0], z: c.m[1], r: Math.ceil(Math.hypot(c.en, c.boy) / 2 + 5) }))];
const kutula = (P) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const q of P) { const x = q[0], z = q[1]; if (x < a) a = x; if (z < b) b = z; if (x > c) c = x; if (z > d) d = z; } return [a, b, c, d]; }, bosluk = (P, p) => { const m = P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]); return P.map((q) => { const l = Math.hypot(q[0] - m[0], q[1] - m[1]); return [m[0] + ((q[0] - m[0]) * (l + p)) / l, m[1] + ((q[1] - m[1]) * (l + p)) / l]; }); };
const BOS = [...[AVLU, MEYDAN], ...Object.values(TABAN).map((P) => bosluk(P, 1.2)), ...Object.values(EK_TABAN).map((P) => bosluk(P, 0.6))].map((P) => ({ P, K: kutula(P) }));
const icBos = (x, z, L = BOS) => L.some(({ P, K }) => x >= K[0] && x <= K[2] && z >= K[1] && z <= K[3] && icinde(x, z, P));
// avlular, meydan ve cami tabanları: buraya kaba ev, bahçe duvarı, rastgele ağaç konmaz
export const patnosCamiBos = (x, z) => icBos(x, z);
// ortak alan payı: b çokgeninin t içinde ve t'nin b içinde kalan oranı
function ortme(b, t) { const k = kutula(b), a = 0.8; let n = 0, i = 0, m = 0, j = 0; for (let x = k[0] + a / 2; x < k[2]; x += a) for (let z = k[1] + a / 2; z < k[3]; z += a) if (icinde(x, z, b)) { n++; if (icinde(x, z, t)) i++; } const q = kutula(t); for (let x = q[0] + a / 2; x < q[2]; x += a) for (let z = q[1] + a / 2; z < q[3]; z += a) if (icinde(x, z, t)) { m++; if (icinde(x, z, b)) j++; } return [n ? i / n : 0, m ? j / m : 0]; }
const SERVI = [0.06, 0.22, 0.38, 0.54, 0.7, 0.86].map((t) => [TAS_DUVAR[0][0] + (TAS_DUVAR[1][0] - TAS_DUVAR[0][0]) * t + 1.1, TAS_DUVAR[0][1] + (TAS_DUVAR[1][1] - TAS_DUVAR[0][1]) * t, 0, 3.6]);
const CADDE_AGAC = [[-78.5, -80.5], [-80.9, -74.6], [-83.2, -68.8], [-101.2, -98.2], [-94.2, -94.6], [-87.4, -91]].map(([x, z]) => [x, z, 1, 3.4]);
export function patnosCamiVeri(sehir) {
  if (!Array.isArray(sehir?.binalar) || sehir.patnosCami || !sehir.yollar?.some((y) => y.ad === 'Patnos-Malazgirt yolu')) return 0; sehir.patnosCami = true;
  const T = [...Object.values(TABAN), ...Object.values(EK_TABAN)], KT = T.map(kutula), alan = [AVLU, MEYDAN].map((P) => ({ P, K: kutula(P) })), once = sehir.binalar.length;
  sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !b.p) return true; const p = cift(b.p), k = kutula(p), m = p.reduce((t, q) => [t[0] + q[0] / p.length, t[1] + q[1] / p.length], [0, 0]); if (icBos(...m, alan)) return false; return !T.some((t, i) => KT[i][0] < k[2] && KT[i][2] > k[0] && KT[i][1] < k[3] && KT[i][3] > k[1] && (([a, c]) => a > 0.25 || c > 0.25)(ortme(p, t))); });
  // köşesi camiye giren komşu ev (dam kayması düşülmeden çizilmiş) en az ötelemeyle dışarı alınır, en çok 5 m
  const YERL = Object.values(TABAN); for (const b of sehir.binalar) { if (b.ozel || !b.p) continue; const p = cift(b.p), k = kutula(p); for (let i = 0; i < YERL.length; i++) { const t = YERL[i], K = kutula(t); if (K[0] > k[2] || K[2] < k[0] || K[1] > k[3] || K[3] < k[1]) continue; const giren = (o) => ortme(p.map((q) => [q[0] + o[0], q[1] + o[1]]), t)[0]; if (giren([0, 0]) < 0.015) continue; const e = [t[1][0] - t[0][0], t[1][1] - t[0][1]], l = Math.hypot(...e), U = [e[0] / l, e[1] / l]; let o = null; for (let m = 0.5; m <= 5 && !o; m += 0.5) o = [[U[0], U[1]], [-U[0], -U[1]], [-U[1], U[0]], [U[1], -U[0]]].map((d) => [d[0] * m, d[1] * m]).find((d) => giren(d) < 0.004) ?? null; if (o) { b.p = Array.isArray(b.p[0]) ? p.map((q) => [bir(q[0] + o[0]), bir(q[1] + o[1])]) : p.flatMap((q) => [bir(q[0] + o[0]), bir(q[1] + o[1])]); break; } } }
  const silinen = once - sehir.binalar.length; for (const [ad, P] of Object.entries(TABAN)) sehir.binalar.push({ id: `ozel-patnos-cami-${ad}`, p: P.flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true });
  (sehir.agacOlculu ??= []).push(...BOS.map(({ P }) => P.flat().map(bir)));
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => !cift(w.p ?? w).some((q, i, L) => { if (icBos(q[0], q[1])) return true; if (i) { const o = L[i - 1]; for (let k = 0; k < 9; k++) { const t = (k + 1) / 10; if (icBos(o[0] + (q[0] - o[0]) * t, o[1] + (q[1] - o[1]) * t)) return true; } } return false; }));
  sehir.mahalleAgac = [...(sehir.mahalleAgac ?? []).filter((a) => !icBos(a[0], a[1])), ...SERVI, ...CADDE_AGAC, ...AVLU_AGAC.map(([x, z, h]) => [x, z, 1, h])]; return silinen;
}

// ---------- Kurulum ----------
export function patnosCamiKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(), M = malzemeler(mobil), engeller = [], yuruL = [], lambalar = []; grup.name = 'patnos_cami'; let ucgen = 0, tohum = 7;
  const kume = (ad, [ox, oz], ciz) => {
    const S = { G: new Orgu(), KF: new Orgu(), Y: (x, z) => zemin.y(x, z), mobil, engel: engeller, yuru: yuruL, lamba: lambalar, ras: () => { tohum = (Math.imul(tohum, 48271) >>> 0) % 2147483647; return tohum / 2147483647; } }, K = [ox, zemin.y(ox, oz), oz]; ciz(S);
    for (const [A, m, ek] of [[S.G, M.m, ''], [S.KF, M.kafes, '_kafes']]) { if (!A.i.length) continue; const o = new THREE.Mesh(A.geo(K, !!ek), m); o.name = `patnos_cami_${ad}${ek}`; o.position.set(...K); o.castShadow = !mobil && !ek; o.receiveShadow = true; grup.add(o); ucgen += A.i.length / 3; }
  };
  kume('merkez', BUYUK.O, (S) => { buyukCami(S); avlu(S); tasCami(S); }); kume('dogu', DOGU.O, doguCami);
  const say = mobil ? 3 : 5, grupla = mobil ? [0, 0, 1, 2, 2] : [0, 1, 2, 3, 4]; for (let i = 0; i < say; i++) { const L = KUCUK.filter((c) => grupla[c.kum] === i); kume('kucuk_' + i, [L.reduce((t, c) => t + c.m[0], 0) / L.length, L.reduce((t, c) => t + c.m[1], 0) / L.length], (S) => { for (const c of L) kucukCami(S, c); }); }
  grup.userData.lambalar = lambalar.map((p) => p.map(bir)); grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  // çarpışma ve yürünen yüzey: 8 m'lik göz ızgarası
  const H = 8, goz = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H), kova = new Map(), yk = new Map(), ekle = (m, x0, z0, x1, z1, i) => { for (let p = Math.floor(x0 / H); p <= Math.floor(x1 / H); p++) for (let q = Math.floor(z0 / H); q <= Math.floor(z1 / H); q++) { const k = p * 65536 + q; if (!m.has(k)) m.set(k, []); m.get(k).push(i); } };
  engeller.forEach(([a, b, c, d, r], i) => ekle(kova, Math.min(a, c) - r - 0.2, Math.min(b, d) - r - 0.2, Math.max(a, c) + r + 0.2, Math.max(b, d) + r + 0.2, i)); yuruL.forEach((y, i) => ekle(yk, ...kutula(y.K), i));
  const yuruY = (x, z) => { let en = null; for (const i of yk.get(goz(x, z)) ?? []) { const y = yuruL[i].f(x, z); if (y !== null && (en === null || y > en)) en = y; } return en; }, eskiY = zemin.yuzeyY, eskiE = zemin.engelMi;
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k), y = yuruY(x, z); return y === null ? e : Math.max(e, y); };
  zemin.engelMi = (x, z, ...k) => { for (const i of kova.get(goz(x, z)) ?? []) { const [a, b, c, d, r] = engeller[i], dx = c - a, dz = d - b, t = kis(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  const geceAyarla = (g = 0) => { M.uGece.value = kis(g); }; geceAyarla(0);
  return { grup, geceAyarla, engel: engeller, yuruY, sayi: { cizim: grup.children.length, ucgen, lamba: lambalar.length } };
}
const _c = (u, v) => { const r = (BUYUK.aci * Math.PI) / 180; return [BUYUK.O[0] + Math.cos(r) * u - Math.sin(r) * v, BUYUK.O[1] + Math.sin(r) * u + Math.cos(r) * v]; };
export const PATNOS_CAMI_OLCU = {
  TABAN, BUYUK, TAS, DOGU,
  YURU: [[[-49.4, -76.5], [-51.7, -70], [-46.9, -62.5], [-47.2, -53], _c(0, -15), _c(0, -6), _c(0, -1), _c(0, 4), _c(0, 7)], [_c(-22, -4), _c(-22, 4), _c(-20.5, 10), _c(-18.6, 11.2)], [_c(33, 11), _c(26, 11), _c(20, 11.2)]],
};
