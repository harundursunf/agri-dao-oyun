# Diyadin (hastane): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/hastane/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''1 7 26 31 33 34 40 1005 1006 1007 1008 1011 1012 1013 1014 1015 1016 1017 1019 1027 1029 1030 1031 1032 1034 1035 1040 1041'''
KAT={2: 4, 5: 2, 13: 3, 14: 1, 18: 3, 19: 3, 24: 4, 25: 4, 35: 3, 36: 1, 38: 1, 41: 5}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'k',[-1024.0, -1768.6, -1012.1, -1778.3, -1004.0, -1771.9, -1017.1, -1761.0],'#a8322c')
