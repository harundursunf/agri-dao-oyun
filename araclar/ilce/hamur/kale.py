# Kale (kale): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/kale/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''4 7 9 11 20 32 44 46 47 51 56 1001 1003 1007 1010 1012 1015 1016 1022 1026 1027 1028 1029 1030 1033 1034 1036 1037 1039 1041
1043 1046 1047 1048 1050 1055 1058 1062'''
KAT={1: 1, 6: 3, 13: 1, 24: 2, 25: 1, 26: 1, 28: 1, 33: 1, 60: 1, 71: 2, 1013: 1, 1060: 1}
EKLE={6: {'cephe': '#efece6', 'tur': 'apartman', 'dukkan': False}, 43: {'cephe': '#f1ece6', 'tur': 'resmi'}, 62: {'cephe': '#ecdf9e'}, 24: {'cephe': '#ece9e4', 'catiRenk': '#8a6a62'}, 12: {'cephe': '#d3e6e6'}, 28: {'catiRenk': '#7d4a3e', 'cephe': '#dfe3da'}, 37: {'cephe': '#e3c98f'}, 18: {'cephe': '#ecebe8'}, 71: {'cephe': '#f0e8e6', 'catiRenk': '#d0808c'}, 50: {'catiRenk': '#b8405a', 'cephe': '#e9e4e0'}}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(3,'k',[159.0, -285.5, 142.0, -298.6, 133.8, -287.9, 150.8, -274.8],'#cc4560',**{'cephe': '#f1eeec', 'zeminde': 1, 'tur': 'apartman', 'dukkan': False})
e(3,'k',[127.2, -285.8, 116.5, -294.0, 103.7, -277.4, 114.4, -269.2],'#cc4560',**{'cephe': '#f1eeec', 'zeminde': 1, 'tur': 'apartman', 'dukkan': False})
e(1,'b',[243.5, -341.5, 258.0, -333.0, 255.0, -327.5, 240.5, -336.0],'#6e6b6c')
e(1,'d',[305.5, -352.5, 309.5, -355.5, 312.5, -351.0, 308.5, -348.0])
e(1,'k',[271.5, -328.0, 278.0, -335.5, 287.5, -329.5, 281.0, -322.5],'#3f6a5a',**{'cephe': '#dcd8d2', 'zeminde': 1})
