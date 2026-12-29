#!/bin/sh
# Ekran işini (harita, sürüş ekranı, menü, telefon düzeni) deneme-ekran dalına gönderir. Depo herkese açık: çalışma notları (GOREV, DEVAM,
# KAYNAKLAR, RAPOR…) ve sınır betiği DALA GİTMEZ; diskte kalır. Koşmak için: DAL=deneme-ekran node araclar/ilce-uzak.mjs kos "<komut>"
#   sh araclar/ekran-gonder.sh denetle | gonder
[ "$1" = gonder ] && { echo 'DUR: ilce-uzak gonder yerel gecmisi de tasiyor; Colab sohbetinin temiz gonderme betigi beklenecek'; exit 1; }
L="$(mktemp)"; trap 'rm -f "$L"' EXIT
printf '%s\n' 'araclar/ilce/*/*.md' 'araclar/patnos-parca.mjs' 'araclar/patnos-gonder.sh' > "$L"
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.excludesFile GIT_CONFIG_VALUE_0="$(cygpath -m "$L")" DAL=deneme-ekran
E='ornek/index.html ornek/mobil.css ornek/giris.js ornek/isik-havuzu.js ornek/ornek.js ornek/oyun-ui.js ornek/dokunmatik.js ornek/navigasyon.js'
for f in ornek/harita*.js ornek/ekran-*.css ornek/ekran-*.js ornek/tema-renk.js ornek/surus-ekran.js ornek/telefon-ekran.js ornek/varlik/direksiyon/* ornek/varlik/ekran/* ornek/yola-don.js ornek/ipucu.js ornek/baglam-koru.js araclar/ekran-*.mjs araclar/harita-*.mjs araclar/yola-*.mjs araclar/ipucu-*.mjs; do [ -f "$f" ] && E="$E $f"; done
export EKLE="$E"
if git ls-files --others --exclude-standard araclar | grep -qE '\.md$|patnos-parca\.mjs'; then echo 'DUR: not dosyası listede'; exit 1; fi
node araclar/ilce-uzak.mjs "$1" | cut -c1-900
