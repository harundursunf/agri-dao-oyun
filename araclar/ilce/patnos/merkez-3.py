# Patnos (merkez-3): otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.
# Numaralar ciktilar/mahalle/merkez-3/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.
SIL='''59 84 109 181 235 239 1009 1011 1012 1014 1015 1042 1066 1069 1071 1073 1074 1076 1110'''
KAT={}
EKLE={}
E=[]
def e(kat,cati,p,renk=None,**x):
    if renk: x['catiRenk']=renk
    E.append((kat,cati,p,x))
e(4,'b',[-411.5, 98.0, -393.5, 106.0, -401.5, 139.1, -420.5, 134.1],'#b0b9bb',**{'cephe': '#cfc9bb'})
e(1,'b',[-387.5, 109.0, -376.5, 114.0, -388.5, 141.1, -398.5, 138.1],'#c3ccce')
e(2,'b',[-422.5, 140.1, -405.5, 145.1, -408.5, 174.1, -429.5, 168.1],'#94293f',**{'cephe': '#d9cdb8'})
e(2,'b',[-400.5, 142.1, -388.5, 145.1, -391.5, 170.1, -406.5, 174.1],'#8f283d',**{'cephe': '#d9cdb8'})
e(6,'k',[-349.5, 193.1, -330.5, 193.1, -334.5, 218.1, -352.5, 216.1],'#952a40',**{'cephe': '#e3ddd2'})
e(3,'b',[-325.5, 151.1, -315.5, 152.1, -315.5, 171.1, -325.5, 170.1],'#b4bcbe',**{'cephe': '#d8d3c6'})
e(5,'b',[-306.5, 156.1, -295.5, 156.1, -295.5, 171.1, -306.5, 171.1],'#be4742',**{'cephe': '#d8cdb4'})
e(2,'b',[-290.5, 149.1, -268.5, 151.1, -269.5, 166.1, -290.5, 166.1],'#bfc9cb')
e(4,'d',[-258.5, 152.1, -235.5, 155.1, -237.5, 171.1, -258.5, 171.1],'#abb3b5',**{'cephe': '#cbc8bf'})
