# Patnos (dogu-1): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/dogu-1/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''19 21 32 86 139 1031 1113 1158'''
KAT={}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(4,'b',[227.3, 4.0, 225.1, 16.4, 208.4, 13.4, 210.6, 1.0],'#bec7c9',**{'cephe': '#e4e2dc'})
e(3,'b',[241.4, 13.6, 239.2, 26.2, 227.3, 24.1, 229.6, 11.6],'#b3433e')
e(1,'b',[219.9, 17.4, 218.5, 25.1, 212.1, 23.9, 213.5, 16.4],'#94293f',**{'tur': 'mustakil'})
e(1,'b',[212.8, 14.1, 211.6, 21.2, 207.7, 20.4, 208.9, 13.4],'#5a4941',**{'tur': 'mustakil'})
e(1,'b',[227.8, 18.9, 226.3, 27.1, 219.9, 25.9, 221.4, 17.8],'#785443',**{'tur': 'mustakil'})
