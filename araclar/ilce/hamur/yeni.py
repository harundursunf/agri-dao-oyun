# Yeni (yeni): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/yeni/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''0 52 1001 1010 1011 1013 1018 1019 1020 1024 1026 1032 1035 1036 1037 1041 1042 1043 1044'''
KAT={8: 2, 16: 1, 22: 2, 63: 1}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
