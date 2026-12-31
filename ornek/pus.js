// Uzak pusu (yalnız Doğubayazıt): açık havada bile uzak sırtlar soluk ve mavimsi görünür. three.js'in karesel sisi 5 km'de %2 bırakıyordu,
// tepeler dibindeymiş gibi keskindi. Burada havanın gerçek sönümü eklenir: 5 km'de ~%16, 20 km'de ovada ~%50. Pus yükseldikçe seyrelir
// (1.500 m'de üçte birine iner): Ağrı Dağı'nın eteği solar, zirvesi parlak kalır. Rengi havanın sis renginden gelir; gece, yağmur ve karda ona uyar.
//   pusGLSL(y): gl_FragColor'a uygulanır; y noktanın dünya yüksekliği (GLSL). sis parçasını kendi yazan malzemeler de bunu ekler. ?pus=0 kapatır
import { ShaderChunk } from './lib/three.module.js';
import { YENI, ILCE } from './ilce.js';
const S = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('pus') : null;
export const PUS = YENI ? +(S ?? 3.5e-5) || 0 : 0; // metre başına sönüm (görüş ~110 km: çok açık bir gün)
const RAKIM = { dogubayazit: '1560.0', tutak: '1565.0', patnos: '1635.0', merkez: '1640.0', hamur: '1685.0', taslicay: '1760.0', eleskirt: '1810.0', diyadin: '1930.0' }[ILCE] ?? '1640.0'; // çarşının kotu (yakin.bin)
const KAT = `exp(-max(cameraPosition.y - ${RAKIM}, 0.0) / 1500.0)`; // kameranın yüksekliğindeki pus
export const pusGLSL = (y = null) => !PUS ? '' : `{
          ${y ? `float pusT = (${y} - cameraPosition.y) / 1500.0, pusY = abs(pusT) < 0.01 ? 1.0 : (1.0 - exp(-pusT)) / pusT;` : 'const float pusY = 1.0;'}
          float pusF = 1.0 - exp(-${PUS.toExponential(3)} * vFogDepth * ${KAT} * pusY);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * mix(vec3(0.80, 0.93, 1.06), vec3(1.0), pusF), pusF); }`;
export const pusKalan = () => (PUS ? `exp(-${PUS.toExponential(3)} * vFogDepth * ${KAT})` : '1.0'); // pusun arkasındakinin görünen payı (koyultma örtüleri için)
if (PUS && !ShaderChunk.fog_fragment.includes('pusF')) ShaderChunk.fog_fragment = ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(', `${pusGLSL()}\n\tgl_FragColor.rgb = mix(`);
