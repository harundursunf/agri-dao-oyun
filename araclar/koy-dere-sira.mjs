// Aynı anda en çok `kac` ağır betik (uydu karesi, üretim) koşsun: bilgisayarın belleği az. İş bitince ya da süreç ölünce yer açılır.
import fs from 'node:fs'; import path from 'node:path';
export async function yerAl(kac = 3) {
  const K = path.join(import.meta.dirname, '../ciktilar/onbellek/koy-dere-kilit'); fs.mkdirSync(K, { recursive: true }); const yasiyor = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
  for (let t = 0; t < 900; t++) { for (let i = 0; i < kac; i++) { const f = path.join(K, i + '.kilit'); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); process.on('exit', () => { try { fs.unlinkSync(f); } catch {} }); return; } catch { try { const p = +fs.readFileSync(f, 'utf8'); if ((p && !yasiyor(p)) || Date.now() - fs.statSync(f).mtimeMs > 180000) fs.unlinkSync(f); } catch {} } } await new Promise((r) => setTimeout(r, 300 + Math.random() * 400)); }
  throw new Error('sıra 10 dakikadır açılmadı');
}
