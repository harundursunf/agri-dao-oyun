# Oyunu Google Colab'ın ekran kartında dener: araclar/ içindeki tarayıcılı betikler orada değiştirilmeden çalışır.
# Bu bilgisayarı yormaz; GitHub sunucusunda ekran kartı yoktur, burada vardır (akıcılık ölçülür, kare hızlı çekilir).
#
# Kullanım: bu dosyanın tamamı Colab'da bir hücreye konup çalıştırılır (yalnız işlevleri tanımlar), sonra başka hücrede:
#   calistir('node araclar/arac-oyun.mjs bak suv')                                   → main dalı
#   calistir('node araclar/a.mjs', 'node araclar/b.mjs', dal='deneme-tutak')         → yan yana (en çok 3 iş birden)
#   kapat()                                                                          → makineyi kapatır (açık durdukça birim harcar)
# Yeni çıkan ciktilar/ dosyaları tek zip olarak tarayıcının İndirilenler klasörüne iner (indir=False ile inmez).
# Seçenekler: dal, sure (iş başına saniye), indir, ad (zip adı). İlk çağrı kurulumu da yapar, sonrakiler atlar.
#
# Bağlanma (colab-mcp): open_colab_browser_connection yeni sekme açar; 2026-12-24'ten beri ana hesap Pro'dur, sol üstte PRO yazmalı.
# Makine türünü betik seçemez, her yeni sekmede Harun seçer: Çalışma zamanı → Çalışma zamanı türünü değiştir → T4 GPU + Yüksek RAM
# (8 çekirdek; 2 çekirdekli makinede oyun 7-13 FPS). Sıra: bağlan, dene, dosyanın indiğini gör, kapat(). Aynı anda tek sohbet kullanır.
#
# Bilinmesi gerekenler:
# - Yalnız GitHub'a gönderilmiş dal denenir (depo herkese açık: göndermeden önce kullanıcıya sor).
# - Vulkan ayarı kullanılmaz: ışıklandırma bozuk çıkıyor, zemin simsiyah oluyor. Doğru olan gl-egl.
# - Aynı anda üç oyun FPS'i düşürür (60 → 40-44): akıcılık ölçerken tek iş koş. Telefon akıcılığı burada ölçülemez.
# - Açılıştan sonraki ~35 sn gölgelendirici derlemesiyle geçer (8 FPS görünür): akıcılığı ondan sonra ölç.
# - Zip inmezse Chrome "birden çok dosya indirme" izni soruyordur: Colab sekmesinde izin verilince bekleyenler iner.
# - Yan yana işlere ayrı PORT verilir; PORT'u okumayan bir betik kendisiyle aynı anda koşulmaz.
import os, subprocess, time, zipfile
from concurrent.futures import ThreadPoolExecutor

DEPO, OYUN, PW = 'https://github.com/harundursunf/agri-dao-oyun.git', '/content/oyun', '/content/pw'
# Betikler Edge'i açar: Edge'in yerine Chromium'u T4 ayarlarıyla başlatan bu dosya konur. Betiğin kendi çizim ayarı ayıklanır.
EDGE = r'''#!/bin/bash
a=(); for x in "$@"; do case "$x" in --use-angle=*|--use-gl=*|--enable-unsafe-swiftshader|--disable-gpu) ;; *) a+=("$x");; esac; done
export LD_LIBRARY_PATH="/usr/lib64-nvidia:$LD_LIBRARY_PATH"
exec "@KROM@" --no-sandbox --ignore-gpu-blocklist --enable-gpu --use-gl=angle --use-angle=gl-egl "${a[@]}"
'''
# Betiklerle aynı yoldan (C:/agrioyun + msedge) tarayıcı açıp ekran kartının adını yazar
SINA = r'''const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const t = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader'] }), s = await t.newPage();
console.log(await s.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : 'WebGL2 yok'; }));
await t.close();'''


def _kos(komut, sure=600):
    r = subprocess.run(['bash', '-c', komut], capture_output=True, text=True, timeout=sure)
    if r.returncode:
        raise RuntimeError(f'komut başarısız: {komut[:100]}\n{(r.stdout + r.stderr)[-1500:]}')
    return r.stdout.strip()


def _yaz(yol, metin, kip=0o644):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, 'w') as f:
        f.write(metin)
    os.chmod(yol, kip)


def kur(dal='main'):
    t0 = time.time()
    if not os.path.exists(f'{PW}/tamam'):
        if not os.path.exists('/usr/lib64-nvidia/libEGL_nvidia.so.0'):
            raise RuntimeError('ekran kartı yok: Çalışma zamanı → Çalışma zamanı türünü değiştir → T4 GPU + Yüksek RAM')
        os.makedirs(PW, exist_ok=True)
        _kos('apt-get update -qq && apt-get install -y -qq libegl1 libgles2')
        _kos(f'cd {PW} && npm init -y && npm i --no-save --no-audit --no-fund playwright@1 && npx playwright install --with-deps --no-shell chromium')
        _yaz('/usr/share/glvnd/egl_vendor.d/10_nvidia.json', '{"file_format_version":"1.0.0","ICD":{"library_path":"/usr/lib64-nvidia/libEGL_nvidia.so.0"}}')
        krom = _kos(f'''cd {PW} && node -e "console.log(require('playwright').chromium.executablePath())"''')
        _yaz('/opt/microsoft/msedge/msedge', EDGE.replace('@KROM@', krom), 0o755)
        # betiklerdeki file:///C:/agrioyun/... Linux'ta /C:/agrioyun/... yoluna çözülür
        os.makedirs('/C:/agrioyun', exist_ok=True)
        _kos(f'ln -sfn {PW}/node_modules /C:/agrioyun/node_modules')
        _yaz(f'{PW}/sina.mjs', SINA)
        kart = _kos(f'node {PW}/sina.mjs', 90)
        if 'NVIDIA' not in kart:
            raise RuntimeError(f'tarayıcı ekran kartını kullanmıyor: {kart}')
        print('ekran kartı:', kart)
        _yaz(f'{PW}/tamam', '')
    if not os.path.exists(f'{OYUN}/.git'):
        _kos(f'git init -q {OYUN} && git -C {OYUN} remote add origin {DEPO}')
    _kos(f'cd {OYUN} && git fetch -q --depth 1 origin "{dal}" && git checkout -q -f FETCH_HEAD && ln -sfn {PW}/node_modules node_modules && mkdir -p ciktilar')
    print(f"dal {dal}: {_kos(f'git -C {OYUN} log -1 --format=%h·%ci·%s')} · kurulum {time.time() - t0:.0f} sn")


def calistir(*komutlar, dal='main', sure=600, indir=True, ad='colab-cikti'):
    kur(dal)
    t0 = time.time()

    def isle(i):
        t, gunluk = time.time(), f'/tmp/colab-is-{i}.txt'
        with open(gunluk, 'w') as g:
            kod = subprocess.run(['timeout', '-k', '10', str(sure), 'bash', '-c', komutlar[i]], cwd=OYUN, stdout=g, stderr=subprocess.STDOUT,
                                 env={**os.environ, 'PORT': str(8400 + 10 * i), 'TARAYICI': 'msedge', 'YEREL': '1'}).returncode
        return kod, time.time() - t, open(gunluk, errors='replace').read()

    with ThreadPoolExecutor(3) as havuz:
        sonuc = list(havuz.map(isle, range(len(komutlar))))
    for komut, (kod, gecen, metin) in zip(komutlar, sonuc):
        durum = {0: 'tamam', 124: 'SÜRE DOLDU', 137: 'SÜRE DOLDU'}.get(kod, f'HATA (kod {kod})')
        satir = metin.strip().split('\n')
        print(f'\n== {durum} · {gecen:.0f} sn · {komut}')
        print('\n'.join(([f'… ({len(satir) - 40} satır atlandı)'] if len(satir) > 40 else []) + [s[:400] for s in satir[-40:]]))
    yeni = [os.path.join(k, d) for k, _, ds in os.walk(f'{OYUN}/ciktilar') for d in ds if os.path.getmtime(os.path.join(k, d)) >= t0 - 1]
    print(f'\n{len(yeni)} yeni çıktı dosyası')
    if yeni and indir:
        from google.colab import files
        zip_yolu = f'/content/{ad}.zip'
        with zipfile.ZipFile(zip_yolu, 'w', zipfile.ZIP_DEFLATED) as z:
            for y in yeni:
                z.write(y, os.path.relpath(y, OYUN))
        print(f'İndirilenler klasörüne iniyor: {ad}.zip ({os.path.getsize(zip_yolu) / 1048576:.1f} MB)')
        files.download(zip_yolu)
    return all(kod == 0 for kod, _, _ in sonuc)


def kapat():
    # İndirme bittikten sonra çağrılır: makine ve içindeki bütün dosyalar silinir
    from google.colab import runtime
    runtime.unassign()
