# Kazım Karabekir (kazim-karabekir): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/kazim-karabekir/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''2 48 50 1000 1001 1002 1003 1004 1005 1006 1007 1008 1009 1010 1011 1012 1013 1014 1015 1016 1017 1018 1019 1022 1023 1024 1025 1026 1027 1029
1030 1031 1032 1033 1034 1035 1036 1037 1038 1039 1042 1043 1044 1045 1046 1047 1048 1049 1050 1051 1052 1053 1054 1055 1056 1057 1058 1059 1061 1062
1063 1064 1065 1066 1068 1069 1072 1075 1076 1077 1078 1079 1080 1081 1082 1083 1084 1085 1086 1087'''
KAT={1: 1, 3: 1, 7: 1, 16: 1, 24: 2, 26: 1, 29: 1, 30: 1, 35: 1, 38: 1, 41: 1, 45: 1, 46: 1, 59: 1, 62: 1, 63: 1, 64: 1}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'b',[-2013.1, -52.5, -2001.6, -55.6, -1999.4, -47.5, -2010.9, -44.4])
