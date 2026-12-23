# Video karesi çeker: python araclar/taslicay-carsi-kare.py <a|b> <sn> [sn …] → ciktilar/ilce-video/taslicay/carsi-<a|b><sn>.jpg
import sys, glob, subprocess, os
D='C:/Users/harun/Downloads/'; V={'a':D+'TAŞLIÇAY.mp4','b':next(D+f for f in os.listdir(D) if f.startswith("Ağrı'nın Taşlıçay"))}
for s in sys.argv[2:]: subprocess.run(['ffmpeg','-v','error','-y','-ss',s,'-i',V[sys.argv[1]],'-frames:v','1','-q:v','2',f'C:/agridaoyun/ciktilar/ilce-video/taslicay/carsi-{sys.argv[1]}{s}.jpg'])
