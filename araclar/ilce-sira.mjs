// Ağır adımlar bütün oturumlarda aynı anda en çok 2 tane koşar (bilgisayar 7,4 GB); fazlası sırada bekler. Yer: ciktilar/mahalle/.sira/<n>/pid
// Tarayıcılı deneme ayrıca boş belleğin 1,3 GB'ı geçmesini bekler (2026-12-23: bellek dolunca Claude Code kapandı, ajanlar yarıda kaldı).
// siraAl(1) bir yer alır (ilce-kipi); siraAl(2) ikisini birden alır (tarayıcılı deneme: o sırada ölçüm koşmaz). Süreç bitince kendiliğinden boşalır.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const S = path.join(import.meta.dirname, '..', 'ciktilar/mahalle/.sira'), YER = [1, 2];
const canli = (d) => { try { process.kill(+fs.readFileSync(path.join(d, 'pid'), 'utf8'), 0); return true; } catch (e) { return e.code === 'EPERM' || (e.code === 'ENOENT' && fs.existsSync(d) && Date.now() - fs.statSync(d).mtimeMs < 5000); } };
const dene = (n) => { const d = path.join(S, String(n)); try { fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'pid'), String(process.pid)); return d; } catch { try { if (!canli(d)) fs.rmSync(d, { recursive: true, force: true }); } catch {} return null; } };
const ONCE = path.join(S, 'once'); // iki yeri birden isteyen buraya yazar; tek yer isteyenler o alana kadar bekler (yoksa hiç sıra gelmez)
const onceVar = () => { try { const p = +fs.readFileSync(ONCE, 'utf8'); if (p === process.pid) return false; process.kill(p, 0); return true; } catch { return false; } };
export async function siraAl(kac = 1, dakika = 15) {
  fs.mkdirSync(S, { recursive: true }); const bas = Date.now(), al = []; process.on('exit', () => { for (const d of al) try { fs.rmSync(d, { recursive: true, force: true }); } catch {} });
  if (kac > 1) { fs.writeFileSync(ONCE, String(process.pid)); al.push(ONCE); } const hedef = al.length + kac, ek = al.length;
  while (al.length < hedef) { // ikisini isteyen hep 1'den başlar: iki bekleyen birbirini kilitlemez
    for (const n of kac > 1 ? [YER[al.length - ek]] : onceVar() ? [] : YER) { const d = dene(n); if (d) { al.push(d); break; } }
    if (al.length < hedef) { if (Date.now() - bas > dakika * 60e3) throw new Error(`${dakika} dakikadır sıra gelmedi: ${S}`); await new Promise((r) => setTimeout(r, 250 + Math.random() * 250)); }
  }
  if (kac > 1) for (let i = 0; os.freemem() < 1.3e9; i++) { if (!i) console.log(`bellek bekleniyor (boş ${(os.freemem() / 1e9).toFixed(2)} GB)`); if (i > 150) throw new Error('bellek 5 dakikadır yetmiyor; başka ağır iş bitince yeniden koş'); await new Promise((r) => setTimeout(r, 2000)); }
  if (kac > 1) { al.splice(al.indexOf(ONCE), 1); try { fs.rmSync(ONCE, { force: true }); } catch {} }
}
