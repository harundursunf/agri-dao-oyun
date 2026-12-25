#!/bin/sh
# Patnos'u deneme dalına gönderir. Depo herkese açık: çalışma notları (GOREV, DEVAM, KAYNAKLAR, RAPOR…) ve sınır betiği DALA GİTMEZ; diskte kalır.
#   sh araclar/patnos-gonder.sh denetle | gonder      (kos için doğrudan: DAL=deneme-patnos node araclar/ilce-uzak.mjs kos "…")
L="$(mktemp)"; trap 'rm -f "$L"' EXIT
printf '%s\n' 'araclar/ilce/*/*.md' 'araclar/patnos-parca.mjs' 'araclar/patnos-gonder.sh' > "$L"
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.excludesFile GIT_CONFIG_VALUE_0="$(cygpath -m "$L")" DAL=deneme-patnos
export EKLE="ornek/giris.js ornek/isik-havuzu.js ${EK_DOSYA:-}" # ilce-uzak bu ikisini kendiliğinden göndermez; onlarsız Patnos menüde "hazır değil" görünür
echo "dala gidecek commit'siz not: $(git ls-files --others --exclude-standard araclar/ilce | grep -c '\.md$')"
if git ls-files --others --exclude-standard araclar | grep -qE '\.md$|patnos-parca\.mjs'; then echo 'DUR: not dosyası listede'; exit 1; fi
node araclar/ilce-uzak.mjs "$1" | cut -c1-200
