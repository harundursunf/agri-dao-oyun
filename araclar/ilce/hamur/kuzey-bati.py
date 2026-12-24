# Yeni (kuzey-bati): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/kuzey-bati/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''4 5 31 65 1001 1002 1003 1004 1008 1012 1014 1016 1018 1019 1020 1022 1030 1033'''
KAT={6: 1, 10: 1, 11: 1, 15: 1, 19: 1, 23: 1, 27: 2, 28: 2, 34: 1, 37: 2, 42: 1, 43: 2, 61: 1, 63: 2}
EKLE={6: {'cephe': '#b9b3ae', 'catiRenk': '#a9b0b8'}, 42: {'cephe': '#d0b184', 'catiRenk': '#a6abb8'}, 37: {'cephe': '#efeaf2'}, 27: {'cephe': '#f0e6ec'}, 47: {'cephe': '#d8cec8'}, 63: {'cephe': '#b9b4b4'}, 64: {'cephe': '#c4bfbc'}, 43: {'cephe': '#a59d9a', 'catiRenk': '#e9e6e4'}, 28: {'cephe': '#b0abae'}, 33: {'cephe': '#b4b3bb'}, 9: {'cephe': '#e8abbe'}, 14: {'cephe': '#a9c8ea'}, 25: {'cephe': '#eccbd0'}, 56: {'cephe': '#dcdcb4'}, 1: {'cephe': '#ece6d8'}, 39: {'cephe': '#e7c4c0'}, 36: {'catiRenk': '#b9d4e2'}}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(3,'k',[-166.4, -129.3, -182.6, -129.6, -183.1, -109.8, -166.8, -109.4],'#cfdce6',**{'cephe': '#efd9c6', 'zeminde': 1, 'tur': 'apartman', 'dukkan': False})
e(1,'d',[-299.0, -120.6, -291.8, -120.6, -291.8, -115.6, -299.0, -115.6],'#c9dfe8',**{'cephe': '#eceae8'})
e(1,'b',[-234.3, -238.9, -232.3, -240.8, -237.6, -246.3, -239.6, -244.4],'#c3dbe8',**{'cephe': '#a9c8ea', 'tur': 'depo', 'zeminde': 1})
e(1,'b',[-239.3, -194.5, -245.1, -202.7, -249.6, -199.5, -243.8, -191.3],'#b8324a',**{'cephe': '#6f6a6c', 'tur': 'depo', 'zeminde': 1})
e(1,'b',[-332.4, -288.8, -330.1, -284.6, -335.4, -281.7, -337.7, -285.9],'#e3e8ec',**{'tur': 'depo', 'zeminde': 1})
