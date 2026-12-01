"""Backgrounds: outside, wall, wainscot, floors, window, curtains."""
import random, math
import numpy as np
from pxlib import *

W,H = 195,422
FLOOR_Y = 245
WIN = dict(x=20,y=75,w=95,h=115)      # window frame box (logical px)

# ---------------------------------------------------------------- wallpaper
def wall(variant='a'):
    s = Spr(W, FLOOR_Y)
    if variant=='a':        # cream + tiny daisies / buds, staggered
        s.rect(0,0,W-1,FLOOR_Y-1,'W1')
        daisy = [".XX.","XooX","XooX",".XX."]
        bud   = [".XX.","XXXX",".XX."]
        for r,y in enumerate(range(6,FLOOR_Y,13)):
            off = 0 if r%2==0 else 9
            for i,x in enumerate(range(-4+off,W,18)):
                g = daisy if (r+i)%2==0 else bud
                for j,row in enumerate(g):
                    for k,ch in enumerate(row):
                        if ch=='X': s.px(x+k,y+j,'W2')
                        elif ch=='o': s.px(x+k,y+j,'W0')
    elif variant=='b':      # pale sage, pinstripes + leaf pairs
        s.rect(0,0,W-1,FLOOR_Y-1,'S0')
        for x in range(5,W,12): s.vl(x,0,FLOOR_Y-1,'S1')
        leaf = ["XX..","XXX.",".XXX","..XX"]
        for r,y in enumerate(range(8,FLOOR_Y,16)):
            for i,x in enumerate(range(9 if r%2 else 21,W,24)):
                g = leaf if r%2 else [row[::-1] for row in leaf]
                for j,row in enumerate(g):
                    for k,ch in enumerate(row):
                        if ch=='X': s.px(x+k,y+j,'S1')
                s.rect(x+1,y+1,x+2,y+2,'W0')
    else:                   # 'c' cream broad stripes with scalloped dots
        s.rect(0,0,W-1,FLOOR_Y-1,'W1')
        for x in range(0,W,20):
            s.rect(x+10,0,x+19,FLOOR_Y-1,'W0')
            s.vl(x+10,0,FLOOR_Y-1,'W2')
            for y in range(7,FLOOR_Y,12): s.rect(x+4,y,x+5,y+1,'W2')
    return s

def crown():
    s = Spr(W,9)
    s.rect(0,0,W-1,3,'W0'); s.hl(0,W-1,4,'W1'); s.hl(0,W-1,5,'W2'); s.hl(0,W-1,6,'W0'); s.hl(0,W-1,7,'W3'); s.hl(0,W-1,8,'W2')
    return s

def wainscot():
    """chair rail + beadboard + baseboard, 46 px tall, bottom = floor line"""
    s = Spr(W,46)
    s.rect(0,5,W-1,36,'W0')
    for x in range(8,W,12):
        s.vl(x,5,36,'W2')
    s.hl(0,W-1,0,'W0'); s.rect(0,1,W-1,2,'W1'); s.hl(0,W-1,3,'W3'); s.hl(0,W-1,4,'W2')
    s.hl(0,W-1,37,'W3'); s.hl(0,W-1,38,'W0'); s.rect(0,39,W-1,43,'W1'); s.hl(0,W-1,44,'W3'); s.hl(0,W-1,45,'W4')
    return s

# ---------------------------------------------------------------- floors
def floor_wood():
    s = Spr(W, H-FLOOR_Y); rnd = random.Random(7)
    ph = 10
    s.rect(0,0,W-1,s.h-1,'O1')
    prev_j=[]
    for r in range(0,(s.h+ph-1)//ph):
        y0=r*ph
        # joints, staggered against previous row
        for _ in range(30):
            js=[]; x=-rnd.randint(8,40)
            while x<W:
                x+=rnd.randint(38,64); js.append(x)
            if all(abs(a-b)>=9 for a in js for b in prev_j): break
        prev_j=js
        xs=[-1]+[j for j in js if j<W]+[W]
        for i in range(len(xs)-1):
            a,b=xs[i]+1,xs[i+1]-1
            if b<a: continue
            tone = 'OA' if rnd.random()<0.34 else 'O1'
            s.rect(a,y0,min(b,W-1),y0+ph-2,tone)
            # top-edge catch light on some planks
            if rnd.random()<0.3 and tone=='O1':
                l=rnd.randint(8,18); xa=rnd.randint(a+1,max(a+1,b-l-1)); s.hl(xa,min(xa+l,b-1),y0,'O0')
            # grain clusters
            g = 'O2' if tone=='OA' else 'OA'
            for _g in range(rnd.choice([1,1,2])):
                l=rnd.randint(6,12)
                if b-a<l+8: continue
                xa=rnd.randint(a+3,b-l-3); ya=y0+rnd.randint(2,ph-5)
                s.hl(xa,xa+l,ya,g); s.hl(xa+3,xa+l+rnd.randint(2,4),ya+1,g)
        s.hl(0,W-1,y0+ph-1,'O2')
        for j in js:
            if 0<=j<W: s.vl(j,y0,y0+ph-2,'O2')
    # two knots
    for kx,ky in ((57,33),(151,94),(22,133)):
        s.rect(kx,ky,kx+2,ky+1,'O2'); s.px(kx+1,ky,'O3'); s.hl(kx-2,kx+4,ky+2,'O2' if s.get(kx,ky+2)!='O2' else 'O2')
    return s

def floor_tile():
    s = Spr(W, H-FLOOR_Y)
    tw,th=16,8
    for r in range(0,s.h//th+1):
        for c in range(-1,W//tw+2):
            x0=c*tw-(4); y0=r*th
            a = (r+c)%2==0
            s.rect(x0,y0,x0+tw-1,y0+th-1,'W1' if a else 'S1')
            if a: s.hl(x0,x0+tw-2,y0,'W0')
            else: s.hl(x0,x0+tw-1,y0+th-1,'G1')
    return s

# ---------------------------------------------------------------- outside
OW,OH = 89,107
def outside(night=False):
    s = Spr(OW,OH)
    if not night:
        s.rect(0,0,OW-1,OH-1,'B1')
        # lighter horizon band with a soft scalloped edge
        s.fn(lambda x,y: y> 46+3*np.sin(x/9.0)+2*np.sin(x/4.0+1), 'B0')
        hill1,hill2,hill3='G1','G2','G3'; trunk='O4'; tcol=('G2','G1','G3')
        hwall,hroof,hroof2,hwin='W1','R2','R3','B2'
    else:
        s.rect(0,0,OW-1,OH-1,'B5')
        s.fn(lambda x,y: y> 46+3*np.sin(x/9.0)+2*np.sin(x/4.0+1), 'B4')
        for (x,y) in ((8,10),(30,6),(52,22),(20,30),(70,36),(44,40),(80,14),(12,44)):
            s.px(x,y,'B2')
        for (x,y) in ((18,16),(74,24),(40,12)):
            s.px(x,y,'W0'); s.px(x-1,y,'B1'); s.px(x+1,y,'B1'); s.px(x,y-1,'B1'); s.px(x,y+1,'B1')
        # crescent moon
        s.ell(63,14,6,6,'Y0'); s.ell(65.5,12.5,5,5,'B5')
        hill1,hill2,hill3='B3','G4','B6'; trunk='O6'; tcol=('G4','G3','B6')
        hwall,hroof,hroof2,hwin='B3','R4','B6','Y1'
    # far hill
    s.fn(lambda x,y: y> 70-9*np.sin((x+8)/28.0)-3*np.sin(x/11.0), hill1)
    # house (left of centre), cream wall + coral roof
    hx0,hy0=14,60
    s.rect(hx0,hy0+8,hx0+21,hy0+24,hwall)
    for i in range(9):
        s.hl(hx0-3+i, hx0+24-i, hy0+8-i, hroof)
    s.hl(hx0-3,hx0+24,hy0+8,hroof2)
    for i in range(0,9,3): s.hl(hx0-2+i+1,hx0+23-i-1,hy0+8-i-1,hroof2) if i else None
    s.rect(hx0+4,hy0+12,hx0+8,hy0+17,hwin); s.rect(hx0+13,hy0+12,hx0+17,hy0+17,hwin)
    if not night:
        s.vl(hx0+6,hy0+12,hy0+17,'W0'); s.vl(hx0+15,hy0+12,hy0+17,'W0'); s.rect(hx0+18,hy0+9,hx0+21,hy0+24,'W2')
        s.rect(hx0+16,hy0-3,hx0+18,hy0+2,'R3')
    else:
        s.vl(hx0+6,hy0+12,hy0+17,'Y0'); s.rect(hx0+13,hy0+12,hx0+17,hy0+17,'B4')
    # near hill
    s.fn(lambda x,y: y> 86+6*np.sin((x-10)/21.0)+2*np.sin(x/7.0), hill2)
    s.fn(lambda x,y: y> 98+3*np.sin((x+30)/15.0), hill3)
    # tree on the right
    tx,ty=66,60
    s.rect(tx-1,ty+12,tx,ty+30,trunk)
    s.ell(tx,ty,11,10,tcol[0]); s.ell(tx-7,ty+7,7,6,tcol[0]); s.ell(tx+7,ty+8,7,6,tcol[0])
    s.ell(tx-3,ty-4,6,4,tcol[1]); s.ell(tx-9,ty+5,3.5,2.5,tcol[1]); s.ell(tx+5,ty+4,3.5,2,tcol[1])
    m = s.is_(tcol[0]); yy,xx=np.mgrid[0:OH,0:OW]
    s.setm(m & ~shift(m,-1,-1) & (xx>tx-4) & (yy>ty), tcol[2])
    s.ell(tx+7,ty+11,5,2.5,tcol[2]); s.ell(tx-6,ty+11,4,2,tcol[2])
    return s

def cloud(kind=0, night=False):
    a,b = ('W0','B0') if not night else ('B3','B4')
    if kind==0:
        s=Spr(26,10); s.ell(8,6,6,4,a); s.ell(15,4.5,6,4.5,a); s.ell(21,7,5,3,a); s.rect(3,7,23,9,a)
        s.hl(4,22,9,b); s.hl(10,20,8,b)
    else:
        s=Spr(17,7); s.ell(6,4,5,3,a); s.ell(11,3.5,4,3.5,a); s.rect(2,4,14,6,a); s.hl(3,13,6,b)
    # clip rows so the underside is flat
    return s

# ---------------------------------------------------------------- window
def window():
    w,h=WIN['w'],WIN['h']; m=3
    s=Spr(w+2*m,h+7)
    x0,y0,x1,y1=m,0,m+w-1,h-1
    s.rect(x0,y0,x1,y1,'O2')
    s.a[y0+5:y1-5+1, x0+5:x1-5+1]=0          # opening
    cx=x0+w//2; cy=y0+52
    s.rect(cx-1,y0+5,cx+1,y1-5,'O2'); s.rect(x0+5,cy-1,x1-5,cy+1,'O2')
    # light/shade bevels
    s.hl(x0,x1,y0,'O0'); s.hl(x0,x1,y0+1,'O1'); s.vl(x0,y0,y1,'O0'); s.vl(x0+1,y0+1,y1,'O1')
    s.hl(x0+4,x1-4,y0+4,'O3'); s.vl(x0+4,y0+4,y1-5,'O3')                    # inner reveal top/left in shade
    s.vl(x1-4,y0+5,y1-5,'O1'); s.vl(x1,y0+1,y1,'O3'); s.vl(x1-1,y0+2,y1,'O3')
    s.rect(x0+5,y1-6,x1-5,y1-5,'O0'); s.hl(x0+1,x1,y1,'O3')                   # inner sill top catches light
    s.vl(cx-1,y0+5,y1-7,'O1'); s.vl(cx+1,y0+5,y1-7,'O3')
    s.hl(x0+5,x1-5,cy-1,'O1'); s.hl(x0+5,x1-5,cy+1,'O3'); s.rect(cx-1,cy-1,cx+1,cy+1,'O2'); s.px(cx-1,cy-1,'O1')
    # thin dark line where glass meets frame (bottom/right of each bar = shadow on glass side handled by glass overlay)
    outline(s, lit='soft')
    # sill
    sy=h
    s.rect(0,sy,s.w-1,sy+1,'O0'); s.hl(1,s.w-2,sy+1,'O1'); s.rect(0,sy+2,s.w-1,sy+4,'O2'); s.hl(0,s.w-1,sy+5,'O3')
    s.hl(1,s.w-2,sy+6,'O5'); s.px(0,sy+5,'O5'); s.px(s.w-1,sy+5,'O5'); s.vl(0,sy+1,sy+4,'O4'); s.vl(s.w-1,sy,sy+4,'O5')
    s.hl(0,s.w-1,sy-1,'O5')
    return s

def glass():
    """overlay: flat tint + diagonal highlight clusters (flat alpha, flagged)."""
    w,h=WIN['w']-10,WIN['h']-10
    s=Spr(w,h)
    tint=col('B0',34); hi=col('W0',120); hi2=col('W0',70)
    s.a[:,:]=tint
    panes=[(0,0,w//2-2,46),(w//2+2,0,w-1,46),(0,50,w//2-2,h-1),(w//2+2,50,w-1,h-1)]
    for (a,b,c,d) in panes:
        for y in range(b,d+1):
            for x in range(a,c+1):
                k=(x-a)+(y-b)
                if 9<=k<=13 and (y-b)<22: s.a[y,x]=hi
                elif 17<=k<=18 and (y-b)<26: s.a[y,x]=hi2
        # shadow of frame top/left falling on glass: darker 1px line
        s.a[b,a:c+1]=col('B4',70); s.a[b:d+1,a]=col('B4',70)
    s.a[47:50,:]=0; s.a[:,w//2-1:w//2+2]=0
    return s

# ---------------------------------------------------------------- curtains
def curtain_rod():
    s=Spr(121,7)
    s.rect(3,2,117,3,'O3'); s.hl(3,117,2,'O1'); s.hl(3,117,4,'O5')
    for x in (0,116):
        s.rrect(x,0,x+4,5,2,'O2'); s.px(x+1,1,'O0'); s.px(x+2,1,'O0')
    outline(s, lit='soft')
    return s

def curtain(side='L'):
    CW,CH=30,132; tie=58
    s=Spr(CW,CH)
    def width(y):
        if y<tie:
            t=y/tie; return 12+14*(1-t**2.2)
        t=(y-tie)/(CH-1-tie); return 12+6*math.sin(min(1,t*1.4)*math.pi/2)
    nf=3.0
    for y in range(3,CH):
        wy=width(y)
        for x in range(CW):
            u=(x+.5)/wy
            if u>=1: continue
            ph=u*nf; f=ph-math.floor(ph)
            # hem scallop
            if y>=CH-2 and (f<0.15 or f>0.8): 
                if y==CH-1: continue
            c = 'W0' if f<0.16 else 'R0' if f<0.66 else 'R1' if f<0.9 else 'R2'
            # folds compress into shadow near the tie
            d=abs(y-tie)
            if d<10 and c=='W0': c='R0'
            if d<5 and c=='R0' and f>0.4: c='R1'
            s.px(x,y,c)
    # header tape + hem band
    for x in range(CW):
        if s.get(x,3): 
            s.px(x,3,'R1'); s.px(x,4,'R1' if (x%7) in (5,6) else 'R0')
    for x in range(CW):
        for y in range(CH-6,CH-4):
            if s.get(x,y) in ('W0','R0'): s.px(x,y,'W0' if y==CH-6 else 'R1')
    # rings
    for x in range(2,26,7):
        s.rect(x,0,x+1,2,'O2'); s.px(x,0,'O0')
    # tieback
    wy=int(width(tie))
    for x in range(0,wy+1):
        yy=tie-1+ (1 if x>wy*0.55 else 0)
        s.px(x,yy,'Y0'); s.px(x,yy+1,'Y1'); s.px(x,yy+2,'Y2')
    outline(s, lit='soft', keep=('Y0',))
    # tassel hanging from tie at the outer side
    s.rect(1,tie+3,2,tie+5,'Y1'); s.rect(0,tie+6,3,tie+10,'Y1'); s.vl(0,tie+6,tie+10,'Y0'); s.vl(3,tie+6,tie+11,'Y2'); s.hl(0,3,tie+6,'O3'); s.px(1,tie+11,'Y2')
    if side=='R': s=s.flipx()
    return s
