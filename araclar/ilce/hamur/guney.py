# Yeni (guney): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/guney/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''37 57 84 89 1003 1004 1013 1015 1016 1019 1020 1021 1022 1023 1024 1026 1031 1035 1036 1037 1039 1040 1042 1045 1047 1048 1051 1053 1054 1061'''
KAT={27: 2, 37: 5, 57: 6, 85: 1}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(6,'k',[58.0, 175.0, 66.0, 163.0, 83.0, 180.6, 73.5, 191.5],'#e6e6e2')
e(5,'d',[33.8, 138.0, 46.0, 147.5, 23.5, 176.7, 11.3, 167.2],'#e2e0d8')
e(4,'d',[11.3, 167.2, 23.5, 176.7, 15.6, 187.0, 3.4, 177.5],'#e6e6e2')
