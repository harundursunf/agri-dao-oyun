# Patnos harita zinciri: OSM düzeltme → sokakları kat → kasaba → köyler → köy yolu karoları → arazi → denetimler (yan yana). sh araclar/patnos-zincir.sh [devam]   (devam: OSM ve sokak adımlarını atlar) Günlükler: ciktilar/onbellek/patnos/zincir/
set -e; L=ciktilar/onbellek/patnos/zincir; mkdir -p $L
a() { ad=$1; shift; t=$(date +%s); if ! "$@" > $L/$ad.log 2>&1; then echo "OLMADI $ad"; tail -15 $L/$ad.log; exit 1; fi; echo "$ad $(( $(date +%s) - t )) s: $(tail -${S:-2} $L/$ad.log | cut -c1-400 | tr '\n' '|')"; }
if [ "$1" != devam ]; then a osm node araclar/patnos-osm.mjs; a ekle node araclar/patnos-sokak-ekle.mjs; fi
a hazirla node araclar/ilce-hazirla.mjs patnos
a carsi node araclar/patnos-carsi-yol.mjs ornek/veri/patnos/sehir.json yaz
a cadde node araclar/patnos-cadde.mjs
a koy node araclar/ilce-koy.mjs patnos
a yolkaro node araclar/patnos-yolkaro.mjs yaz
a arazi node araclar/patnos-arazi.mjs
