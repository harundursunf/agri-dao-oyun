# Büyük Ağrı (buyuk-agri-kb): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/buyuk-agri-kb/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''10 11 13 14 15 17 18 1004 1005 1006 1007 1008 1009 1010 1011 1012 1013 1014'''
KAT={7: 1, 16: 1}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'d',[-7350.0, -5860.2, -7329.2, -5867.7, -7324.2, -5851.8, -7346.7, -5846.8],'#d8ccb4')
e(1,'d',[-7328.3, -5879.3, -7312.5, -5885.2, -7306.7, -5866.0, -7321.7, -5861.0],'#d5c8ae')
e(1,'d',[-7379.2, -5846.0, -7365.0, -5847.7, -7363.3, -5835.2, -7376.7, -5832.7],'#d8ccb4')
