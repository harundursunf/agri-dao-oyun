# Yeni (carsi): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/carsi/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''3 8 10 15 16 17 18 19 20 21 25 27 28 29 30 32 34 37 45 50 52 56 60 61 65 67 68 1001 1002 1003
1004 1005 1007 1008 1009 1010 1011 1013 1016 1017 1019 1024 1025 1026 1027 1029 1031 1036 1041 1043 1045 1046 1048 1049 1053 1054'''
KAT={21: 1, 29: 2, 31: 1, 36: 3, 43: 1, 47: 2, 53: 1, 58: 1, 64: 1}
EKLE={36: {'cephe': '#e6b765', 'catiRenk': '#6b4636', 'tur': 'apartman', 'dukkan': False}, 47: {'cephe': '#eceae4', 'catiRenk': '#2f7f78'}, 29: {'cephe': '#ecebf0', 'catiRenk': '#9fb8d8', 'tur': 'resmi'}, 22: {'cephe': '#eeebe4'}, 49: {'cephe': '#e9e8e4'}}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(6,'k',[-5.0, -103.5, -25.0, -113.0, -31.5, -99.5, -12.0, -90.6],'#b23a4c',**{'cephe': '#9aa6b8', 'zeminde': 1, 'dukkan': False})
e(5,'k',[-45.7, -70.0, -35.4, -89.7, -16.4, -82.1, -26.4, -61.4],'#b23a4c',**{'cephe': '#74797f', 'dukkan': False})
e(4,'b',[-21.4, -65.0, -11.4, -79.3, -4.6, -73.6, -14.3, -60.7],'#b8505a',**{'cephe': '#ecc6a0', 'dukkan': False})
e(5,'k',[-83.6, -77.1, -73.6, -99.7, -57.1, -91.4, -67.9, -70.4],'#b03044',**{'cephe': '#7ba2d6', 'dukkan': False})
e(5,'k',[-123.6, -90.0, -113.6, -109.7, -95.7, -100.0, -105.0, -82.6],'#b23a4c',**{'cephe': '#dcdcde', 'dukkan': False})
e(3,'b',[-145.0, -102.5, -131.0, -95.0, -119.5, -119.5, -133.2, -127.0],'#f2f2f0',**{'cephe': '#f0efeb', 'tur': 'resmi'})
e(2,'k',[-108.6, -147.0, -95.5, -141.0, -100.4, -130.8, -113.5, -137.0],'#c04a66',**{'cephe': '#c3c6d4', 'zeminde': 1, 'dukkan': False})
e(1,'b',[-58.6, -81.7, -47.0, -103.0, -35.7, -99.3, -45.0, -75.7],'#8fb0b0',**{'tur': 'depo'})
e(4,'k',[75.5, -126.5, 93.6, -140.5, 103.6, -121.0, 87.0, -109.5],'#b8405a',**{'tur': 'apartman', 'dukkan': True, 'onYuz': [1, 2], 'caddeTabela': 1, 'levha': -1, 'tabelaRenk': '#3a3b3d', 'cephe': '#f1f0ec'})
e(3,'b',[73.6, -110.0, 80.0, -118.5, 87.0, -109.5, 82.0, -104.3],'#b8505a',**{'tur': 'apartman', 'dukkan': True, 'onYuz': [2], 'caddeTabela': 1, 'levha': -1, 'tabelaRenk': '#3a3b3d', 'cephe': '#ece8e4'})
e(2,'b',[42.5, -104.0, 51.0, -110.5, 68.0, -98.0, 55.5, -87.5],'#c03a48',**{'tur': 'apartman', 'dukkan': True, 'onYuz': [2], 'caddeTabela': 1, 'levha': -1, 'tabelaRenk': '#3a3b3d', 'dYuk': 3.7, 'cephe': '#d8d6d2'})
e(1,'b',[34.0, -96.0, 40.5, -102.5, 54.5, -87.0, 45.7, -80.7],'#a9c4c6',**{'tur': 'apartman', 'dukkan': True, 'onYuz': [2], 'caddeTabela': 1, 'levha': -1, 'tabelaRenk': '#3a3b3d', 'dYuk': 4.2, 'cephe': '#e3c9c4'})
e(2,'b',[4.4, -65.2, 12.0, -54.5, 24.3, -63.1, 16.7, -73.8],'#cfcfcd',**{'tur': 'apartman', 'dukkan': True, 'onYuz': [1], 'caddeTabela': 1, 'levha': -1, 'tabelaRenk': '#3a3b3d', 'dYuk': 3.7, 'cephe': '#d8cfd2'})
e(1,'k',[-27.0, -55.7, -20.0, -60.0, 2.0, -50.4, -17.8, -35.0],'#c2303c',**{'tur': 'apartman', 'dukkan': True, 'onYuz': [2], 'caddeTabela': 1, 'levha': -1, 'tabelaRenk': '#3a3b3d', 'dYuk': 4.2, 'cephe': '#e9e4dc'})
e(4,'k',[-107.9, -20.5, -72.2, -31.9, -65.3, -10.2, -100.9, 1.1],'#d5d6d4',**{'cephe': '#f1f0ec', 'dukkan': False, 'tur': 'apartman'})
e(2,'k',[-69.5, -58.5, -56.0, -64.5, -50.5, -55.0, -64.0, -47.8],'#e0442e',**{'cephe': '#e8edf2'})
e(2,'k',[-4.2, -20.8, 4.2, -26.3, 12.7, -13.3, 4.3, -7.8],'#b8404a',**{'tur': 'apartman', 'dukkan': True, 'onYuz': [0], 'caddeTabela': 1, 'levha': -1, 'tabelaRenk': '#3a3b3d', 'dYuk': 3.7, 'cephe': '#eec3bf'})
e(1,'b',[5.0, -26.5, 11.0, -34.0, 20.0, -25.5, 12.5, -16.5],'#8a7f80',**{'tur': 'apartman', 'dukkan': True, 'onYuz': [0], 'caddeTabela': 1, 'levha': -1, 'tabelaRenk': '#3a3b3d', 'dYuk': 4.2, 'cephe': '#cfe0d4'})
e(3,'b',[-67.9, 42.4, -59.3, 37.9, -37.0, 75.0, -43.6, 81.4],'#a8434c',**{'cephe': '#f1dca6', 'tur': 'resmi'})
e(2,'b',[-50.0, 45.7, -15.7, 24.3, -10.0, 37.5, -44.5, 56.0],'#a9cde0',**{'cephe': '#e6e4dc', 'tur': 'resmi'})
e(1,'d',[-38.6, 56.4, -13.6, 42.4, -5.7, 54.5, -30.7, 69.0],'#d9d3c6',**{'cephe': '#dcd9d2', 'tur': 'resmi'})
e(1,'d',[-57.0, 71.0, -49.0, 86.5, -70.0, 98.0, -78.0, 83.0],'#e4e4e4',**{'cephe': '#e6e4e0', 'zeminde': 1, 'tur': 'resmi'})
e(3,'k',[-140.0, 146.0, -132.5, 153.5, -108.5, 137.0, -113.0, 125.5],'#d3d5d2',**{'cephe': '#efcfae'})
e(2,'b',[-99.0, 135.5, -81.4, 173.5, -100.4, 182.3, -118.0, 144.3],'#f4f4f4',**{'cephe': '#eef0f2', 'tur': 'resmi', 'katYuk': 4, 'pencere': False, 'zeminde': 1})
e(2,'k',[-56.6, 147.6, -45.9, 150.1, -49.9, 163.9, -60.7, 160.5],'#b8442f',**{'cephe': '#9fd6cf', 'tur': 'resmi', 'zeminde': 1})
e(3,'k',[-156.5, 88.5, -168.1, 94.3, -163.2, 104.2, -151.6, 98.4],'#e6e6e4',**{'cephe': '#f1f0ec', 'tur': 'apartman', 'dukkan': False, 'zeminde': 1})
e(2,'b',[-237.5, -89.8, -255.9, -57.2, -229.7, -41.6, -211.3, -74.2],'#5f79a8',**{'cephe': '#eeeef2', 'tur': 'resmi', 'katYuk': 4.5, 'zeminde': 1})
e(1,'d',[-234.8, -94.6, -237.5, -89.8, -211.3, -74.2, -208.6, -79.0],'#8fa3bd',**{'cephe': '#eeeef2', 'tur': 'resmi', 'katYuk': 4.8, 'zeminde': 1})
