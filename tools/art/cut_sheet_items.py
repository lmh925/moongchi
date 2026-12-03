from PIL import Image
import numpy as np
from scipy import ndimage
im=Image.open('docs/art_tests/codex/world/food_sheet.png').convert('RGBA')
a=np.array(im); H,W=a.shape[:2]
white=(a[:,:,0]>=236)&(a[:,:,1]>=236)&(a[:,:,2]>=236)
lab,n=ndimage.label(white)
edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
bg=np.isin(lab,list(edge)); a[bg,3]=0
fg=~bg; flab,fn=ndimage.label(fg)
sizes=ndimage.sum(fg,flab,range(1,fn+1)); objs=ndimage.find_objects(flab)
cent=[((s[0].start+s[0].stop)/2,(s[1].start+s[1].stop)/2,i+1,s) for i,s in enumerate(objs) if sizes[i]>3000]
cent.sort(key=lambda t:(t[0]>H/2,t[1]))
names=['kibble','milk','bone','cookie','potato','jerky','cake','poop']
for name,(cy,cx,i,s) in zip(names,cent):
    piece=a[s].copy(); mask=ndimage.binary_fill_holes(flab[s]==i); piece[~mask,3]=0
    img=Image.fromarray(piece); img.thumbnail((256,256),Image.LANCZOS)
    img.save(f'apps/meongmung/public/assets/food/{name}.webp',quality=90)
