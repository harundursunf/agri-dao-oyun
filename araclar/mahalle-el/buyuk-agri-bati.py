# Büyük Ağrı (buyuk-agri-bati): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/buyuk-agri-bati/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''0 121 271 368 1000 1002 1003 1005 1006 1007 1008 1009 1010 1011 1012 1013 1014 1015 1016 1017 1018 1019 1020 1021 1022 1023 1024 1025 1026 1027
1028 1029 1030 1031 1032 1033 1034 1035 1036 1037 1038 1039 1040 1041 1042 1043 1044 1045 1046 1047 1048 1049 1050 1051 1052 1053 1054 1055 1056 1057
1058 1059 1060 1061 1063 1064 1065 1066 1067 1068 1069 1070 1071 1072 1073 1075 1076 1077 1078 1079 1080 1081 1082 1084 1085 1086 1087 1088 1089'''
KAT={}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'d',[-7340.0, -4050.0, -7330.0, -4048.0, -7333.5, -4029.5, -7344.0, -4031.0],'#e2dfd6',**{'tur': 'cami', 'katYuk': 7, 'kubbe': 9, 'kubbeRenk': '#3f8f63', 'minare': 1, 'minareYuk': 22, 'cephe': '#dcd9d0', 'silme': True, 'silmeRenk': '#ece9e0', 'pEn': 1.1, 'pBoy': 2.4})
