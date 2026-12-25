# Patnos harita denetimleri, bağımsız olanlar yan yana (~40 sn). sh araclar/patnos-denetle.sh   Ayrıntı: ciktilar/onbellek/patnos/zincir/d-*.log
L=ciktilar/onbellek/patnos/zincir; mkdir -p $L
k() { ad=$1; n=$2; shift 2; "$@" > $L/d-$ad.log 2>&1; r=$?; echo "== $ad ($r)
$(grep -v 'sokak bulunamadı' $L/d-$ad.log | tail -$n | cut -c1-420)"; }
k denetle 14 node araclar/ilce-denetle.mjs patnos & k koyyol 3 node araclar/ilce-koy-yol-dene.mjs patnos & k dik 8 node araclar/patnos-dik-yer.mjs & k yuzey 8 node araclar/patnos-yuzey.mjs & wait
k yan 6 node araclar/patnos-yan-egim.mjs & k cerceve 2 node araclar/patnos-cerceve.mjs & k yolbina 4 node araclar/patnos-yol-bina.mjs & k yolkaro 1 node araclar/patnos-yolkaro.mjs & k cadde 6 node araclar/ilce-cadde-dene.mjs patnos & wait
