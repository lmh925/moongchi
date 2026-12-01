"""Cast-shadow sprites and light overlays (the only semi-transparent PNGs; flat alpha / ordered dither, flagged overlay)."""
import numpy as np
from pxlib import *
SH_A = 62            # flat shadow alpha
def sh_col(a=SH_A): return col('V',a)

def wall_shadow(spr, dx=2, dy=2, clip_h=None):
    """silhouette of spr thrown lower-right onto the wall"""
    s=Spr(spr.w+dx,spr.h+dy); m=np.zeros((s.h,s.w),bool); m[dy:dy+spr.h,dx:dx+spr.w]=spr.mask()
    own=np.zeros_like(m); own[:spr.h,:spr.w]=spr.mask()
    m&=~own
    if clip_h is not None: m[clip_h:]=False
    s.a[m]=sh_col(); return s

def floor_shadow(rx, ry=None, a=SH_A):
    ry = rx*0.45 if ry is None else ry
    s=Spr(int(rx*2+1),int(ry*2+1)); s.a[s.ellmask(s.w/2,s.h/2,rx,ry)]=sh_col(a); return s

def box_shadow(w,h,skew=4):
    """soft-cornered slab shadow for long furniture (sofa)"""
    s=Spr(w+skew,h)
    for y in range(h):
        cut = 2 if y in (0,h-1) else 1 if y in (1,h-2) else 0
        s.a[y, cut+ (y*skew)//h : w+(y*skew)//h-cut]=sh_col()
    return s

def strip(w,h=2):
    s=Spr(w,h); s.a[:,:]=sh_col(); return s

def shaft(color='W0', a=62, dither_edge=True):
    """window light on the floor: 2x2 panes skewed to the lower right. local origin = (38,247)"""
    Wd,Hd=124,104; s=Spr(Wd,Hd); c=col(color,a)
    yy,xx=np.mgrid[0:Hd,0:Wd]
    sk=0.34
    u=xx-yy*sk                    # un-skewed x
    wtop,grow=64,0.22
    left=2+0*yy; right=left+wtop+yy*grow
    m=(u>=left)&(u<right)&(yy<Hd-2)
    mid=left+(right-left)*0.5
    m&=~((u>=mid-2.5)&(u<mid+2.5))
    m&=~((yy>=42)&(yy<48))
    if dither_edge:
        far=(yy>=Hd-14)
        m&=~(far&(((xx+yy)%2)==0)&(yy>=Hd-8))
        m&=~(far&((xx%2==0)&(yy%2==0))&(yy<Hd-8))
    s.a[m]=c; return s

def lamp_field(lamp=(181,172), base=(181,272), FY=245):
    """0..1 light field: fans up/down from the shade on the wall + ellipse pool on the floor."""
    Wd,Hd=195,422; yy,xx=np.mgrid[0:Hd,0:Wd].astype(np.float32)
    dy=yy-lamp[1]; dx=np.abs(xx-lamp[0])
    hw=10+0.7*np.abs(dy)
    R=np.where(dy<0,95.0,110.0)
    fw=np.clip(1-np.abs(dy)/R,0,1)*np.clip(1.25-dx/hw,0,1)
    fw=np.where(dx<hw*1.25,fw,0)
    el=np.sqrt(((xx-base[0])/78.0)**2+((yy-base[1]-6)/36.0)**2)
    ff=np.clip(1-el,0,1)*0.95
    return np.where(yy<FY,fw,ff)

def night_overlay(win_hole):
    """full-screen dim (B6, stepped flat alpha, ordered-dither transitions) opening toward the lamp; lighter over the window glass."""
    Wd,Hd=195,422; s=Spr(Wd,Hd); yy,xx=np.mgrid[0:Hd,0:Wd]
    f=lamp_field(); chk=((xx+yy)%2)==0
    th=[(0.52,34),(0.27,62),(0.06,88),(-1,112)]
    a=np.full((Hd,Wd),112,np.int32)
    for i in range(len(th)-1,-1,-1):
        t,al=th[i]; a[f>t]=al
        if i<len(th)-1: a[(f>t-0.035)&(f<=t)&chk]=al
    rgbv=RGB['B6']
    s.a[...,0]=rgbv[0]; s.a[...,1]=rgbv[1]; s.a[...,2]=rgbv[2]; s.a[...,3]=a
    x0,y0,x1,y1=win_hole; s.a[y0:y1+1,x0:x1+1,3]=34
    return s

def lamp_pool():
    Wd,Hd=195,422; s=Spr(Wd,Hd); yy,xx=np.mgrid[0:Hd,0:Wd]
    f=lamp_field(); chk=((xx+yy)%2)==0
    s.a[(f>0.27)|((f>0.235)&chk)]=col('Y1',30)
    s.a[(f>0.52)|((f>0.485)&chk)]=col('Y0',54)
    n,(ox,oy)=s.crop(); return n,(ox,oy)
