// 6. Reels çekim dosyalarını (araclar/reels6-*.mjs) tek Colab hücresine paketler; herkese açık depoya bir şey gönderilmez.
//   node araclar/reels6-paket.mjs  → iletisim/reels6-colab.py   (colab.py tanımlandıktan sonra ayrı hücrede çalıştırılır)
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const D = import.meta.dirname, L = fs.readdirSync(D).filter((f) => /^reels6-(cek|ortak|sahne-\d)\.mjs$/.test(f)), paket = Object.fromEntries(L.map((f) => [f, fs.readFileSync(path.join(D, f), 'utf8')]));
const b = zlib.gzipSync(JSON.stringify(paket), { level: 9 }).toString('base64'), yer = path.join(D, '..', 'iletisim', 'reels6-colab.py');
fs.writeFileSync(yer, `# 6. Reels çekim dosyaları (${L.join(', ')}). colab.py hücresinden sonra çalıştır; yeni paket gelince yeniden çalıştır.
import base64, gzip, json, os
def reels6_koy(kok='/content/oyun'):
    p = json.loads(gzip.decompress(base64.b64decode(PAKET)))
    os.makedirs(f'{kok}/araclar', exist_ok=True)
    for ad, metin in p.items():
        with open(f'{kok}/araclar/{ad}', 'w', encoding='utf-8') as f: f.write(metin)
    print('yazıldı:', ', '.join(p))
PAKET = '${b}'
`); console.log(`${yer}: ${L.length} dosya, ${(fs.statSync(yer).size / 1024).toFixed(1)} KB`);
