# Kümbet (dogu): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/dogu/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''23 39 63 67 118 128 146 1002 1004 1013 1015 1026 1027 1028 1030 1031 1032 1034 1037 1045 1050 1051 1056 1058 1060 1064 1065 1070 1073 1075
1079 1082 1087 1088 1090 1091 1094 1111 1112 1113'''
KAT={16: 1, 25: 3, 33: 2, 34: 2, 39: 3, 40: 2, 59: 2, 70: 2, 72: 2, 116: 3}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(2,'k',[27.9, -43.6, 48.6, -55.7, 59.3, -38.6, 39.3, -24.3])
e(2,'b',[46.8, -57.0, 66.4, -69.3, 70.0, -61.4, 51.4, -49.3])
e(3,'k',[79.9, -79.7, 83.5, -75.5, 86.1, -77.7, 87.4, -72.2, 104.0, -86.9, 94.1, -92.6],'#a8323a')
