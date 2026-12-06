"""src/h-break-clean.png for films/slate-tut-help.py: the connection-break screen without its banner. The strip under the
banner is the same strip of h-fatal.png (the same paper under the cover), undimmed by the cover's dim, fitted per channel
on the question text above the banner (out = 0.36 in + k, rms 1.2 levels). Run in the film dir:
  python3 blender/pilot2/films/slate-tut-help-clean.py"""
import numpy as np
from PIL import Image
L=lambda n: np.asarray(Image.open(f'src/{n}').convert('RGB')).astype(float)
b,f=L('h-credit-connection-break.png'),L('h-fatal.png')
fit=[(0.3609,-0.3615),(0.3593,0.2892),(0.3587,0.2122)]
x0,y0,x1,y1=770,1325,1790,1585
out=b.copy()
for c,(a,k) in enumerate(fit):
    out[y0:y1,x0:x1,c]=(f[y0:y1,x0:x1,c]-k)/a
Image.fromarray(np.clip(np.round(out),0,255).astype(np.uint8)).save('src/h-break-clean.png')
