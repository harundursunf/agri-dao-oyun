// Oyunun bütün modüllerinde tanımsız ad arar (silinmiş bir sabitin unutulan kullanımı gibi: oyunda ancak o satıra gelince ReferenceError verir). Tarayıcısız, ~20 sn.
//   node araclar/tanimsiz-ad.mjs [dosya …]      dosya verilmezse ornek/ altındaki bütün modüller (lib, modeller, ses, varlik, veri hariç)
// TypeScript'in çözümleyicisini kullanır; projeye paket eklenmez, bu bilgisayardaki düzenleyicininki alınır (başka yerdeyse TS=<…/node_modules/typescript>).
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const EV = process.env.LOCALAPPDATA ?? '', yer = [process.env.TS, ...['Antigravity IDE', 'Antigravity', 'Microsoft VS Code'].map((a) => path.join(EV, 'Programs', a, 'resources/app/extensions/node_modules/typescript'))].find((y) => y && fs.existsSync(path.join(y, 'package.json')));
if (!yer) { console.error('TypeScript bulunamadı; TS=<…/node_modules/typescript> ver'); process.exit(2); }
const ts = createRequire(import.meta.url)(yer), gez = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(lib|modeller|ses|varlik|veri)$/.test(e.name) ? [] : gez(path.join(d, e.name))) : /\.m?js$/.test(e.name) ? [path.join(d, e.name)] : []));
const F = process.argv.length > 2 ? process.argv.slice(2) : gez(path.join(import.meta.dirname, '../ornek'));
const p = ts.createProgram(F, { allowJs: true, checkJs: true, noEmit: true, noResolve: true, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, lib: ['lib.esnext.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [], strict: false });
let n = 0; for (const f of p.getSourceFiles()) if (!f.isDeclarationFile) for (const d of p.getSemanticDiagnostics(f)) if ([2304, 2552, 18004].includes(d.code)) { n++; console.log(`${path.basename(f.fileName)}:${f.getLineAndCharacterOfPosition(d.start).line + 1} ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`); }
console.log(`${F.length} dosya, tanımsız ad: ${n}`); process.exit(n ? 1 : 0);
