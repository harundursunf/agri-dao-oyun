# Barış (baris-bati): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/baris-bati/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''96 104 235 395 1000 1001 1002 1004 1006 1012 1013 1014 1015 1016 1017 1018 1019 1020 1021 1022 1023 1024 1025 1027 1028 1029 1030 1031 1032 1033
1034 1035 1036 1037 1038 1039 1040 1041 1042 1043 1044 1045 1046 1047 1048 1049 1051 1052 1054 1055 1056 1057 1058 1059 1060 1061 1062 1063 1064 1065
1066 1068 1069'''
KAT={}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(2,'d',[-7837.0, -2311.3, -7817.7, -2316.3, -7813.3, -2298.3, -7833.3, -2292.3])
e(1,'d',[-7782.0, -2331.3, -7757.0, -2334.0, -7755.0, -2320.7, -7779.7, -2318.0])
e(1,'d',[-7042.3, -2488.0, -7034.0, -2492.7, -7020.0, -2490.3, -7021.3, -2473.7, -7040.7, -2475.3])
e(1,'d',[-7156.3, -2108.7, -7141.7, -2107.7, -7142.0, -2099.0, -7155.3, -2099.3])
