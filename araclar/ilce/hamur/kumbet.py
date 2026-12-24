# Kümbet (kumbet): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/kumbet/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''18 20 33 38 43 56 57 83 84 97 1000 1001 1002 1003 1004 1011 1019 1021 1022 1023 1025 1026 1030 1031 1032 1035 1039 1040 1042 1044
1046 1047 1048 1050 1053 1056 1057 1060 1063'''
KAT={8: 1, 11: 1, 30: 2, 44: 1, 46: 1, 51: 1, 52: 1, 55: 1, 59: 1, 72: 1, 73: 1, 82: 1, 86: 1, 91: 1, 95: 1, 96: 1}
EKLE={30: {'cephe': '#e3d3cd'}, 96: {'cephe': '#ebe4e0', 'catiRenk': '#96392f'}, 7: {'catiRenk': '#b5583a', 'cephe': '#c98a6a'}, 52: {'catiRenk': '#8a2f38'}, 1: {'catiRenk': '#6f2e3a', 'cephe': '#d9d2c8'}, 51: {'catiRenk': '#b02a48', 'cephe': '#e9e6e4'}, 49: {'cephe': '#f0c6c4'}, 26: {'catiRenk': '#ad4f2c'}, 44: {'catiRenk': '#ad4f2c'}, 55: {'catiRenk': '#8a4a3c'}, 50: {'catiRenk': '#6b3a38'}, 95: {'catiRenk': '#6b3a38'}, 86: {'cephe': '#a8766c', 'catiRenk': '#b9cfdc'}, 70: {'cephe': '#f0eeee'}, 54: {'cephe': '#f0eeee'}}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(1,'b',[252.5, -204.0, 265.7, -218.3, 269.5, -213.5, 261.0, -197.5],'#9fc4c8',**{'cephe': '#c9a79f'})
e(1,'b',[238.0, -179.5, 248.5, -198.5, 260.5, -191.0, 250.0, -171.0],'#9fc4c8',**{'cephe': '#d8d2cc'})
e(1,'k',[271.4, -208.6, 274.3, -218.3, 284.3, -209.3, 281.2, -202.0],'#b5384a',**{'cephe': '#ebe6e4'})
e(2,'k',[280.3, -200.5, 287.9, -210.3, 296.8, -194.5, 289.5, -193.5],'#c03a4e',**{'cephe': '#eceaf0'})
e(2,'k',[228.5, -171.8, 237.8, -169.0, 237.0, -154.3, 226.8, -153.8],'#b9bdb8',**{'cephe': '#cfdcc2', 'tur': 'resmi'})
e(1,'k',[211.6, -177.0, 215.8, -170.4, 211.6, -167.7, 207.4, -174.3],'#b8324a',**{'cephe': '#eeebea', 'zeminde': 1})
e(1,'k',[323.6, -151.0, 336.4, -160.7, 340.5, -157.0, 333.6, -150.6, 337.0, -144.5, 330.0, -140.0],'#e0503a',**{'cephe': '#ece9e6'})
e(1,'b',[340.7, -157.1, 353.0, -140.0, 348.3, -135.3, 334.4, -150.0],'#a9bcc6',**{'cephe': '#e4e2e0'})
e(3,'k',[402.8, -113.7, 409.5, -103.0, 421.7, -110.6, 415.0, -121.3],'#b4cdd8',**{'cephe': '#f2efee', 'zeminde': 1})
e(1,'d',[422.2, -109.8, 416.5, -101.3, 426.5, -108.0, 423.5, -112.8],'#b4cdd8',**{'cephe': '#e6e4e2', 'zeminde': 1})
e(1,'d',[387.2, -262.4, 386.0, -267.5, 383.1, -265.5, 384.3, -260.4],'#c4d6e2',**{'tur': 'depo', 'zeminde': 1})
