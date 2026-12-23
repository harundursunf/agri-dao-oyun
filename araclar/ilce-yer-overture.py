# İlçedeki cami ve okul konumlarını Overture Maps "places" verisinden çeker (CDLA-Permissive 2.0). GitHub'da koşar:
#   pip install -q duckdb && python araclar/ilce-yer-overture.py 42.60 39.40 43.52 40.06 ciktilar/ilce-koy/merkez/overture.json
# Yalnız ibadet yeri ve okul türündeki kayıtlar alınır; işletme adı alınmaz.
import sys, json, re, urllib.request, os, duckdb
x0, y0, x1, y1 = map(float, sys.argv[1:5]); cik = sys.argv[5]
KOK = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
l = urllib.request.urlopen(KOK + '?list-type=2&prefix=release/&delimiter=/', timeout=60).read().decode()
s = sorted(set(re.findall(r'release/(\d{4}-\d\d-\d\d\.\d+)/', l)))[-1]; print('sürüm', s)
c = duckdb.connect(); c.execute("install httpfs; load httpfs; set s3_region='us-west-2';")
yol = f"s3://overturemaps-us-west-2/release/{s}/theme=places/type=place/*"
sut = [r[0] for r in c.execute(f"describe select * from read_parquet('{yol}', hive_partitioning=1) limit 1").fetchall()]; print(sut)
tur = [k for k in ('categories', 'taxonomy', 'basic_category') if k in sut]
q = f"""select (bbox.xmin+bbox.xmax)/2 lon, (bbox.ymin+bbox.ymax)/2 lat, names.primary ad, confidence, {', '.join(f'to_json({k})::varchar' for k in tur)}
from read_parquet('{yol}', hive_partitioning=1) where bbox.xmin between {x0} and {x1} and bbox.ymin between {y0} and {y1}"""
L = c.execute(q).fetchall(); print('kayıt', len(L)); out = []
for r in L:
    t = ' '.join(str(v) for v in r[4:]).lower(); ad = r[2] or ''
    cami = re.search(r'mosque|islamic', t) or re.search(r'\bcami|mescid|mescit', ad.lower().replace('i̇', 'i'))
    okul = re.search(r'elementary_school|middle_school|primary_school|"school"|public_school|high_school', t) or re.search(r'ilkokul|ortaokul|ilköğretim|i̇lkokul', ad.lower())
    if cami or okul: out.append({'tur': 'cami' if cami else 'okul', 'lon': round(r[0], 6), 'lat': round(r[1], 6), 'ad': ad if not cami or re.search('cami|mesci', ad.lower().replace('i̇', 'i')) else '', 'guven': r[3]})
os.makedirs(os.path.dirname(cik), exist_ok=True); json.dump({'surum': s, 'yerler': out}, open(cik, 'w', encoding='utf8'), ensure_ascii=False)
print('cami', sum(o['tur'] == 'cami' for o in out), 'okul', sum(o['tur'] == 'okul' for o in out))
