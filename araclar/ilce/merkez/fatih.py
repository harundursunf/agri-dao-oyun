# Fatih Mahallesi (fatih): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/fatih/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''171 401 1012 1018 1030 1033 1034 1036 1042 1043 1044 1055 1058 1060 1061 1064 1065 1068 1069 1071 1075 1078 1079 1082 1094 1096 1097 1109 1111 1112
1126 1128 1135 1137'''
KAT={132: 2, 191: 1, 277: 1, 278: 2, 379: 1, 393: 2}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'b',[23.5, -1981.0, 32.0, -1982.0, 32.5, -1972.0, 24.0, -1971.5],'#d5dcdc')
e(1,'b',[62.9, -1832.7, 67.1, -1831.3, 65.0, -1822.7, 60.4, -1824.9],'#a9babb')
