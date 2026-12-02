# Wycina auta z tła zdjęć galerii (rembg, isnet-general-use) do public/cutouts/galeria.
# Użycie: pip install rembg && python3 scripts/wytnij-galerie.py scripts/wytnij-galerie.txt
# Każda linia listy: <źródło względem public> <cel względem public>
import sys, os
from PIL import Image
import numpy as np
from rembg import new_session, remove
import pathlib
root=str(pathlib.Path(__file__).resolve().parent.parent/'public')
s=new_session('isnet-general-use')
jobs=[l.split() for l in open(sys.argv[1]) if l.strip()]
for src,dst in jobs:
    im=Image.open(f'{root}/{src}').convert('RGB')
    m=remove(im, session=s, only_mask=True, post_process_mask=True)
    a=np.asarray(m).astype(np.float32)
    a=np.clip((a-20)/(235-20),0,1)  # crisp up faint shadow residue
    a[a<0.04]=0
    rgba=np.dstack([np.asarray(im), (a*255).astype(np.uint8)])
    out=Image.fromarray(rgba,'RGBA')
    ys,xs=np.where(a>0.1); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
    pad=int(0.05*max(x1-x0,y1-y0))
    out=out.crop((max(0,x0-pad),max(0,y0-pad),min(im.width,x1+pad+1),min(im.height,y1+pad+1)))
    os.makedirs(os.path.dirname(f'{root}/{dst}'),exist_ok=True)
    out.save(f'{root}/{dst}','WEBP',quality=88,method=6,exact=False)
    print(dst,out.size)
