"""quick look: python look.py module.func(args) scale out.png"""
import sys; sys.path.insert(0,'/home/user/moongchi/artlab/pixel/room/gen')
from pxlib import *
def show(sprs, k, out, bg=(246,231,207,255), pad=4):
    w=sum(s.w for s in sprs)+pad*(len(sprs)+1); h=max(s.h for s in sprs)+2*pad
    c=Spr(w,h); c.a[:,:]=bg; x=pad
    for s in sprs: c.blit(s,x,pad); x+=s.w+pad
    upscale(c.img(),k).save(out)
