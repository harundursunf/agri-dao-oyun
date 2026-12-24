# Diyadin (dogu-kenar): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/dogu-kenar/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''15 46 64 95 104 162 1000 1001 1002 1003 1004 1005 1006 1007 1008 1009 1010 1011 1012 1013 1014 1015 1016 1017 1018 1019 1020 1021 1022 1023
1024 1025 1026 1027 1028 1029 1030 1031 1032 1033 1034 1035 1036 1037 1038 1039 1040 1041 1042 1043 1044 1045 1046 1047 1048'''
KAT={0: 3, 1: 2, 6: 2, 14: 1, 20: 1, 27: 2, 31: 2, 33: 1, 38: 1, 40: 2, 42: 1, 48: 2, 63: 1, 71: 1, 77: 3, 90: 2, 94: 1, 98: 1, 102: 2, 106: 2, 109: 2, 115: 1, 142: 2, 155: 2, 160: 2, 1008: 1}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
