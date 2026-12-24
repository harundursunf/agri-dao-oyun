# Yeni (bati): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/bati/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''63 74 106 1000 1001 1006 1011 1014 1023 1024 1025 1026 1036 1039 1040 1041 1042 1044 1045 1046 1047 1049 1050 1052 1054 1058 1059 1060 1063 1064
1069 1071 1072 1074 1078 1082 1083 1087 1089 1092 1099 1100'''
KAT={0: 2, 6: 2, 15: 1, 78: 1, 87: 2, 111: 2, 118: 1, 119: 2}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(2,'d',[-280.3, 175.0, -265.6, 165.6, -261.3, 173.0, -273.8, 183.8],'#3a3d40')
e(2,'d',[-298.5, 188.8, -283.0, 177.5, -278.8, 185.6, -293.0, 195.0],'#3a3d40')
e(1,'k',[-283.8, 206.3, -271.3, 196.9, -264.4, 206.3, -280.0, 215.6])
e(2,'d',[-271.9, 189.4, -251.3, 174.4, -243.8, 182.5, -263.8, 199.4],'#55595c')
