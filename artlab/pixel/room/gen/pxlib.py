"""Tiny pixel-exact drawing lib for the cozy room / UI generators (numpy + Pillow, no AA anywhere)."""
import json, math, os
import numpy as np
from PIL import Image

PAL = {
 # cream / plaster
 'W0':'#FFF9EA','W1':'#F8EBD0','W2':'#EDD7B6','W3':'#DCBC9C','W4':'#BE967E',
 # honey wood
 'O0':'#F6D79C','O1':'#E4B878','OA':'#DAAA6D','O2':'#C99159','O3':'#A56C47','O4':'#7A4A38','O5':'#5B3A2C','O6':'#3F2A2D',
 # sage
 'G0':'#D5E2A8','G1':'#A8C088','G2':'#789A70','G3':'#4F7462','G4':'#36504F',
 # coral
 'R0':'#FBD3B8','R1':'#F0A68C','R2':'#DA7C6F','R3':'#AB555D','R4':'#783E4F',
 # dusty blue -> night
 'B0':'#DDEFEC','B1':'#AED1D8','B2':'#82A6C1','B3':'#5C79A2','B4':'#424E7C','B5':'#2C2E57','B6':'#1E2042',
 # mustard
 'Y0':'#FCEBA4','Y1':'#EEC45C','Y2':'#D0953F',
 # pale sage (wallpaper / tile variant)
 'S0':'#E8EACB','S1':'#D6DCB4',
 # shadow violet-brown
 'V':'#6B4A5E',
}
def hx(h): h=h.lstrip('#'); return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),255)
RGB = {k:hx(v) for k,v in PAL.items()}
NAME = {v[:3]:k for k,v in RGB.items()}
RAMPS = {
 'W':['W0','W1','W2','W3','W4','O4','O5'],
 'O':['O0','O1','OA','O2','O3','O4','O5','O6'],
 'G':['G0','G1','G2','G3','G4'],
 'R':['R0','R1','R2','R3','R4'],
 'B':['B0','B1','B2','B3','B4','B5','B6'],
 'Y':['Y0','Y1','Y2','O3','O4','O5'],
 'S':['S0','S1','G1','G2','G3'],
 'V':['V','O6'],
}
LINE = {'W':'O4','O':'O5','G':'G4','R':'R4','B':'B4','Y':'O4','S':'G3','V':'O6'}
SOFT = {'W':'W4','O':'O4','G':'G3','R':'R3','B':'B3','Y':'Y2','S':'G2','V':'V'}
def ramp_of(n): return 'S' if n[0]=='S' else n[0]
def step(n, k=1):
    r = RAMPS[ramp_of(n)]; i = r.index(n) if n in r else 0
    return r[max(0,min(len(r)-1,i+k))]
def lum(n):
    r,g,b,_ = RGB[n]; return .3*r+.59*g+.11*b

def col(c, a=255):
    if c is None: return (0,0,0,0)
    if isinstance(c,tuple): return c
    r,g,b,_ = RGB[c]; return (r,g,b,a)

class Spr:
    def __init__(s, w, h):
        s.w, s.h = w, h; s.a = np.zeros((h,w,4), np.uint8)
    def copy(s):
        n = Spr(s.w,s.h); n.a = s.a.copy(); return n
    def px(s,x,y,c):
        x=int(x); y=int(y)
        if 0<=x<s.w and 0<=y<s.h: s.a[y,x]=col(c)
    def get(s,x,y):
        if 0<=x<s.w and 0<=y<s.h and s.a[y,x,3]: return NAME.get(tuple(s.a[y,x,:3]))
        return None
    def hl(s,x0,x1,y,c):
        if x1<x0: x0,x1=x1,x0
        if 0<=y<s.h: s.a[y,max(0,x0):max(0,x1+1)]=col(c)
    def vl(s,x,y0,y1,c):
        if y1<y0: y0,y1=y1,y0
        if 0<=x<s.w: s.a[max(0,y0):max(0,y1+1),x]=col(c)
    def rect(s,x0,y0,x1,y1,c):
        s.a[max(0,y0):max(0,y1+1),max(0,x0):max(0,x1+1)]=col(c)
    def ell(s,cx,cy,rx,ry,c,only=None):
        """filled ellipse, centre may be .5 ; pixel centres sampled."""
        m = s.ellmask(cx,cy,rx,ry)
        if only is not None: m &= only
        s.a[m]=col(c)
    def ellmask(s,cx,cy,rx,ry):
        yy,xx = np.mgrid[0:s.h,0:s.w]
        return (((xx+.5-cx)/max(rx,.01))**2+((yy+.5-cy)/max(ry,.01))**2)<=1.0
    def fn(s, f, c):
        """fill where f(x,y) (vectorised on pixel centres) is true"""
        yy,xx = np.mgrid[0:s.h,0:s.w]; m = f(xx+.5,yy+.5); s.a[m]=col(c); return m
    def poly(s, pts, c):
        from PIL import ImageDraw
        im = Image.new('L',(s.w,s.h),0); ImageDraw.Draw(im).polygon([(int(x),int(y)) for x,y in pts], fill=255)
        m = np.array(im)>0; s.a[m]=col(c); return m
    def line(s,x0,y0,x1,y1,c):
        from PIL import ImageDraw
        im = Image.new('L',(s.w,s.h),0); ImageDraw.Draw(im).line([(x0,y0),(x1,y1)], fill=255)
        s.a[np.array(im)>0]=col(c)
    def rrect(s,x0,y0,x1,y1,r,c):
        cuts = {0:[],1:[1],2:[2,1],3:[3,1,1],4:[4,2,1,1],5:[5,3,2,1,1],6:[6,4,2,2,1,1]}[r]
        for y in range(y0,y1+1):
            d = min(y-y0, y1-y); cut = cuts[d] if d<len(cuts) else 0
            s.hl(x0+cut,x1-cut,y,c)
    def mask(s): return s.a[...,3]>0
    def is_(s,*names):
        m = np.zeros((s.h,s.w),bool)
        for n in names:
            r,g,b,_=RGB[n]; m |= (s.a[...,0]==r)&(s.a[...,1]==g)&(s.a[...,2]==b)&(s.a[...,3]>0)
        return m
    def setm(s,m,c): s.a[m]=col(c)
    def blit(s,o,x,y):
        """alpha-over composite (o may have flat alpha)."""
        x0=max(0,x); y0=max(0,y); x1=min(s.w,x+o.w); y1=min(s.h,y+o.h)
        if x1<=x0 or y1<=y0: return
        src=o.a[y0-y:y1-y,x0-x:x1-x].astype(np.float32); dst=s.a[y0:y1,x0:x1].astype(np.float32)
        sa=src[...,3:4]/255.; da=dst[...,3:4]/255.
        oa=sa+da*(1-sa)
        rgbv=np.where(oa>0,(src[...,:3]*sa+dst[...,:3]*da*(1-sa))/np.maximum(oa,1e-6),0)
        out=np.concatenate([rgbv,oa*255],axis=2)
        s.a[y0:y1,x0:x1]=np.round(out).astype(np.uint8)
    def stamp(s,o,x,y):
        """hard paste of opaque pixels only"""
        x0=max(0,x); y0=max(0,y); x1=min(s.w,x+o.w); y1=min(s.h,y+o.h)
        if x1<=x0 or y1<=y0: return
        src=o.a[y0-y:y1-y,x0-x:x1-x]; m=src[...,3]>0
        s.a[y0:y1,x0:x1][m]=src[m]
    def img(s): return Image.fromarray(s.a,'RGBA')
    def save(s,path): os.makedirs(os.path.dirname(path),exist_ok=True); s.img().save(path)
    def crop(s):
        m=s.mask(); ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]
        n=Spr(xs[-1]-xs[0]+1, ys[-1]-ys[0]+1); n.a=s.a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1].copy()
        return n,(int(xs[0]),int(ys[0]))
    def flipx(s):
        n=Spr(s.w,s.h); n.a=s.a[:,::-1].copy(); return n
    def names(s):
        """2D list of palette names (None for transparent)"""
        return [[s.get(x,y) for x in range(s.w)] for y in range(s.h)]

def shift(m,dx,dy):
    """m shifted so that out[y,x]=m[y-dy,x-dx]; outside = False"""
    o=np.zeros_like(m); h,w=m.shape
    ys=slice(max(0,dy),min(h,h+dy)); xs=slice(max(0,dx),min(w,w+dx))
    ys2=slice(max(0,-dy),min(h,h-dy)); xs2=slice(max(0,-dx),min(w,w-dx))
    o[ys,xs]=m[ys2,xs2]; return o

def outline(s, lit='soft', only=None, keep=()):
    """Selective INNER outline: silhouette pixels become the dark of their own ramp.
    Edges exposed only to top/left (key light side) get the softer line colour (or stay, lit='none')."""
    m=s.mask()
    up=~shift(m,0,1); lf=~shift(m,1,0); dn=~shift(m,0,-1); rt=~shift(m,-1,0)
    edge=m&(up|lf|dn|rt)
    if only is not None: edge&=only
    hard=edge&(dn|rt)
    ys,xs=np.where(edge)
    for y,x in zip(ys,xs):
        n=s.get(x,y)
        if n is None or n in keep: continue
        r=ramp_of(n)
        if hard[y,x]: c=LINE[r]
        else:
            if lit=='none': continue
            c=SOFT[r] if lit=='soft' else LINE[r]
        if lum(c)<lum(n): s.a[y,x]=col(c)
    return s

def edge_light(s, base, hi, dx=1, dy=1, within=None):
    """pixels of colour `base` whose neighbour toward the light (-dx,-dy) is not `base`-region -> hi (rim light)."""
    m=s.is_(base) if isinstance(base,str) else base
    reg = m if within is None else within
    e=m&~shift(reg,dx,dy)
    s.setm(e,hi); return e

def lint_colors(s):
    return sorted({NAME.get(tuple(p[:3]),'?') for p in s.a.reshape(-1,4) if p[3]})

def upscale(im, k): return im.resize((im.width*k, im.height*k), Image.NEAREST)

def write_palette(path):
    json.dump({'name':'moongchi-cozy','colors':[PAL[k] for k in PAL],'names':PAL}, open(path,'w'), indent=1)

def grid(rows, cmap):
    """ASCII rows -> Spr ; cmap char->palette name ('.' transparent)"""
    s=Spr(max(len(r) for r in rows),len(rows))
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch!='.' and ch!=' ': s.px(x,y,cmap[ch])
    return s

def clean(s, keep=()):
    """interior orphan pixels (no same-colour 4-neighbour, all 4 neighbours opaque) -> majority neighbour colour."""
    from collections import Counter
    n=0
    for _ in range(2):
        nm=s.names()
        for y in range(1,s.h-1):
            for x in range(1,s.w-1):
                c=nm[y][x]
                if c is None or c in keep: continue
                nb=[nm[y-1][x],nm[y+1][x],nm[y][x-1],nm[y][x+1]]
                if None in nb or c in nb: continue
                # keep pixel if it continues a diagonal line of its colour on both sides (deliberate 1px diagonals)
                dg=[nm[y-1][x-1],nm[y+1][x+1],nm[y-1][x+1],nm[y+1][x-1]]
                if (dg[0]==c and dg[1]==c) or (dg[2]==c and dg[3]==c): continue
                s.px(x,y,Counter(nb).most_common(1)[0][0]); n+=1
    return s
