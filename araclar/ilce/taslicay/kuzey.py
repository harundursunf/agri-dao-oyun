# Taşlıçay (kuzey): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/kuzey/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''13 31 86 106 112 116 133 170 180 198 212 228 249 257 260 1002 1006 1008 1011 1017 1018 1020 1021 1022 1023 1025 1034 1036 1040 1041
1053 1058 1059 1060 1061 1063 1067 1071 1074'''
KAT={1: 1, 8: 1, 11: 1, 12: 3, 14: 1, 47: 1, 51: 1, 59: 2, 90: 1, 96: 1, 97: 4, 115: 3, 123: 3, 125: 1, 139: 1, 160: 1, 171: 1, 176: 1, 215: 1, 225: 1, 227: 1, 233: 1, 237: 1, 244: 1}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'b',[-542.8, -829.0, -536.2, -829.2, -536.2, -822.5, -542.5, -822.2],'#8fa9b0')
e(1,'d',[-4.8, -516.2, 2.5, -518.2, 8.5, -503.8, 0.0, -501.0],'#bcc9c8')
e(1,'b',[14.4, -503.8, 20.0, -505.6, 27.8, -497.2, 20.2, -491.6, 10.9, -496.0, 9.4, -502.5],'#8a6552')
e(1,'b',[30.0, -454.4, 39.4, -463.8, 50.0, -453.5, 41.0, -445.6],'#b9cbcb')
