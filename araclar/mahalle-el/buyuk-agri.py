# Büyük Ağrı (buyuk-agri): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/buyuk-agri/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''1000 1002 1003 1004 1005 1006 1007 1009 1010 1013 1015 1016 1017 1018 1019 1020 1021 1022 1023 1024 1025 1026 1027 1028 1029 1030 1031 1032 1033 1034
1035 1036 1038 1041 1042 1043 1044 1046 1047 1048 1049 1050 1052 1053 1055 1056 1057 1058 1059 1060 1061 1062 1063 1064 1065 1066 1068 1069 1070 1071
1072 1073 1074 1075 1076 1077 1078 1079 1080 1081 1083 1084 1085 1086 1087 1088 1089 1090 1091 1092 1094 1095 1096 1097 1098 1099 1100 1101 1102 1103
1104 1105 1106 1107 1108 1110 1111 1112 1113 1114 1115'''
KAT={}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'k',[-5828.8, -4368.0, -5821.8, -4362.0, -5828.8, -4353.8, -5835.8, -4360.0],'#8c4a42')
