# Büyük Ağrı (buyuk-agri-kuzey): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/buyuk-agri-kuzey/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''0 3 9 10 12 14 17 31 32 34 40 42 48 52 54 60 61 62 65 74 75 76 81 84 1001 1002 1003 1004 1005 1006
1007 1008 1009 1010 1011 1012 1013 1014 1015 1016 1017 1018 1019 1020 1021 1022 1023 1024 1025 1026 1027 1028 1030 1031 1032 1033 1034 1035 1036 1037
1038 1039 1040 1041 1042 1043 1044 1045 1047 1048 1049 1050 1051'''
KAT={}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'d',[-5888.8, -5561.6, -5872.2, -5567.8, -5860.5, -5544.9, -5875.1, -5537.4],'#a8443c')
