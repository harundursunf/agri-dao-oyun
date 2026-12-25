# Mahalle ölçüm betiklerini (araclar/mahalle-*.py) başka bir ilçenin verisiyle koşturur: ILCE=<ilçe> python araclar/ilce-kanca.py <betik.py> …
# araclar/ilce-kanca.mjs'nin eşi: betikler değişmez, okudukları yerler ilçeye çevrilir. Doğrudan değil araclar/ilce-kipi.mjs ile kullanılır.
import sys,os,builtins,runpy,subprocess
ILCE=os.environ['ILCE'];KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BU=os.path.abspath(__file__)
Y=lambda *a:os.path.normcase(os.path.join(KOK,*a))+os.sep
D=[(Y('ornek','veri'),Y('ornek','veri',ILCE),()),(Y('araclar','mahalle-el'),Y('araclar','ilce',ILCE),()),(Y('ciktilar','mahalle'),Y('ciktilar','mahalle',ILCE),('karo',))]
def cevir(f):
    if not isinstance(f,(str,os.PathLike)): return f
    s=os.path.abspath(os.fspath(f));n=os.path.normcase(s)+os.sep
    for a,b,haric in D:
        if n.startswith(a): return f if n.startswith(b) or n[len(a):].split(os.sep)[0] in haric else b+s[len(a):]
    return f
_open=builtins.open
def sar(modul,ad):
    eski=getattr(modul,ad);setattr(modul,ad,lambda f,*a,**k:eski(cevir(f),*a,**k))
sar(builtins,'open');sar(os,'makedirs');sar(os,'listdir');[sar(os.path,q) for q in ('exists','isfile','getmtime')]
_run=subprocess.run
def run(a,*b,**k): # alt betik de aynı ilçede
    a=list(a);i=next((i for i,q in enumerate(a) if str(q).endswith('.py')),None)
    if i is not None and a[0]==sys.executable: a.insert(i,BU)
    return _run(a,*b,**k)
subprocess.run=run
sys.argv=sys.argv[1:];sys.path[0]=os.path.dirname(os.path.abspath(sys.argv[0]))
if os.path.basename(sys.argv[0])=='mahalle-bina-olc.py': # kat = kuzeydeki koyu boy / (3 m × golge); golge ilçenin uydu görüntüsünden (araclar/ilce/<ilçe>.mjs)
    s=_open(sys.argv[0],encoding='utf8').read();g=f"{3*float(os.environ['ILCE_GOLGE']):.2f}"
    for a,b in (("b['golge']/4.26+.12",f"b['golge']/{g}+.12"),("(1 if A<48 else min(v,(2 if b['golge']>=7 else 1) if dz and A<105 else 2 if A<115 else 3 if A<230 else 4))","(1 if A<60 else (1 if dz or v>2 else v) if A<130 else (v if v<3 else 3 if v==3 and A>170 else 2) if A<230 else min(v,4) if A<330 else min(v,6))"),("b['no']<2000 and b['a']<13","b['a']<(40 if 1000<=b['no']<2000 else 13 if b['no']<1000 else 0)")): # küçük evin gölgesi uzun çıkıyorsa gölge ağacındır (kat 1-2'de tutulur); küçük renk öbeği çoğunlukla araba
        if a not in s: raise SystemExit('mahalle-bina-olc.py değişmiş, bulunamadı: '+a)
        s=s.replace(a,b)
    exec(compile(s,sys.argv[0],'exec'),{'__name__':'__main__','__file__':os.path.abspath(sys.argv[0])})
else: runpy.run_path(sys.argv[0],run_name='__main__')
