# Hamur (dogu-koy): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/dogu-koy/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''11 16 21 54 57 1000 1001 1002 1004 1006 1007 1008 1009 1011 1013 1014 1017 1022 1024 1026 1027 1028 1029 1034 1037 1038 1040 1042 1043 1049
1053 1056 1057 1059 1062 1063 1064 1067 1068 1069 1070 1072 1074 1075 1077'''
KAT={}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'d',[1215.0, 907.0, 1224.0, 909.3, 1216.7, 935.3, 1208.0, 933.0])
