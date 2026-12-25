#!/bin/sh
# sh araclar/patnos-bak.sh patnos <ad> k ad=x0,z0,x1,z1 … : kurulan yol ve binaları uydu üstünde kare kare çizer (yan yana koşar) → ciktilar/mahalle/<ilçe>/<ad>/v-<ad>.jpg
cd "$(dirname "$0")/.."; I=$1; A=$2; K=$3; shift 3
for q in "$@"; do set -- $(echo "${q#*=}" | tr ',' ' '); node araclar/patnos-kipi.mjs mahalle-yol-bak ciktilar/mahalle/$A ciktilar/mahalle/$A/v-${q%%=*}.jpg $1 $2 $3 $4 $K 1 & done; wait
