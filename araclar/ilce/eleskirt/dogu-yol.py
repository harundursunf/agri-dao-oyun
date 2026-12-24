# İstiklal (dogu-yol): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/dogu-yol/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''16 33 34 1000 1001 1002 1003 1004 1005 1006 1007 1008 1009 1010 1011 1012 1013 1014 1015 1016 1017 1018 1019 1020 1021 1022 1023 1024 1025 1026
1028 1029 1030 1031 1032'''
KAT={5: 1, 6: 1, 8: 2, 9: 1, 14: 3, 16: 3, 18: 3, 27: 1, 30: 1, 33: 3, 36: 3, 39: 3, 46: 1}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(3,'k',[1032.2, -354.1, 1044.2, -356.1, 1047.2, -341.6, 1035.4, -339.4])
e(3,'k',[1242.2, -301.9, 1256.7, -299.4, 1253.9, -284.9, 1239.0, -287.7])
