#!/bin/sh
# sh araclar/mahalle-hepsi.sh <ad> — elle düzeltme değişince zinciri baştan koşar: binalar → sokaklar → ağaç ve duvar → veri/mahalle/<ad>.json
cd "$(dirname "$0")/.." && U=ciktilar/mahalle/$1
python araclar/mahalle-bina-olc.py $U araclar/mahalle-el/$1.py && node araclar/mahalle-kur.mjs $1 --yol && { python araclar/mahalle-yesil-olc.py $U & python araclar/mahalle-duvar-olc.py $U & wait; } && node araclar/mahalle-kur.mjs $1
