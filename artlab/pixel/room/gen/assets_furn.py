"""Furniture, decor, interactive props."""
import math
import numpy as np
from pxlib import *

SQ = 0.45   # floor ellipse squash (camera pitch ~27 deg)

def recolor_rows(s, y0, y1, frm, to, x0=0, x1=None):
    x1 = s.w-1 if x1 is None else x1
    m = s.is_(*([frm] if isinstance(frm,str) else frm)); mm=np.zeros_like(m); mm[y0:y1+1,x0:x1+1]=True
    s.setm(m&mm,to)

# ------------------------------------------------------------------ sofa
def sofa():
    s=Spr(80,64)
    # back cushions
    for (a,b) in ((9,39),(40,70)):
        s.rrect(a,3,b,40,5,'G1')
    recolor_rows(s,3,6,'G1','G0')
    recolor_rows(s,33,40,'G1','G2')
    for (a,b) in ((9,39),(40,70)):
        s.vl(b,7,40,'G2'); s.vl(b-1,9,32,'G2')
        s.hl(a+4,b-6,7,'G0')                       # soft roll highlight under the top surface
        # tuft: a single stitched dimple with a tiny crease
        s.hl(a+5,b-8,8,'G0') if a<20 else None
    s.vl(39,5,40,'G3'); s.vl(40,6,40,'G2')
    # seat top (lit) + front
    s.rect(11,38,68,52,'G2'); s.rect(11,38,68,44,'G0'); s.hl(11,68,38,'G2'); s.hl(11,68,39,'G1')
    s.rect(12,40,15,44,'G1'); s.vl(12,40,44,'G2')                      # shadow of left arm on seat
    for (a,b) in ((11,39),(40,68)):
        s.rrect(a,45,b,52,2,'G1'); s.hl(a+1,b-1,45,'G0'); s.hl(a+2,b-2,52,'G2'); s.hl(a+1,b-1,51,'G2') 
    s.vl(39,41,52,'G3'); s.px(39,40,'G2'); s.vl(40,42,44,'G1')
    # base rail
    s.rect(4,53,75,59,'G2'); s.hl(4,75,53,'G3'); s.hl(4,75,59,'G3')
    # arms (rolled)
    for (a,b,right) in ((0,12,False),(67,79,True)):
        s.rrect(a,24,b,59,4,'G1')
        recolor_rows(s,24,28,'G1','G0',a,b)
        s.hl(a+3,b-3,29,'G0') if not right else None
        recolor_rows(s,55,59,'G1','G2',a,b)
        if right: s.rect(b-2,29,b,59,'G2'); s.vl(a,30,52,'G2')
        else: s.vl(b,30,44,'G3'); s.vl(b-1,31,59,'G2')
        # arm front panel seam
        s.hl(a+3,b-3,33,'G2')
    # legs
    for x in (6,71):
        s.rect(x,60,x+2,63,'O3'); s.vl(x,60,62,'O1')
    outline(s, lit='soft')
    # re-assert internal contour lines the silhouette pass can't know
    s.vl(12,30,37,'G3'); s.vl(67,30,44,'G3')
    # ---- mustard throw pillow with cream stripes, leaning on left arm/back
    p=Spr(17,16)
    p.rrect(1,1,15,14,3,'Y1')
    for y in (5,9): p.hl(2,14,y,'W0')
    for y in (6,10): p.hl(2,14,y,'Y0')
    m=p.mask()
    p.setm(m&~shift(m,-2,-2)&~p.is_('W0'),'Y2')
    p.px(1,1,'Y1'); p.px(0,0,None)
    outline(p, lit='soft')
    s.stamp(p,14,25)
    s.hl(17,30,41,'G1'); s.hl(20,31,42,'G1')         # pillow contact shadow on seat
    # ---- knitted throw over the right back corner
    b=Spr(16,26)
    b.rect(0,0,14,22,'W1')
    for y in (3,4,10,11,17,18): b.hl(0,14,y,'R1')
    for y in (4,11,18): b.hl(0,14,y,'R2')
    b.vl(14,0,22,'W3'); b.vl(13,0,22,'W2')
    for y in (4,11,18): b.px(13,y,'R3'); b.px(14,y,'R3')
    b.hl(0,14,0,'W0')
    for x in range(0,15,3): b.rect(x,23,x+1,25,'W1'); b.px(x+1,25,'W3')
    outline(b, lit='soft')
    s.stamp(b,53,2)
    return s

# ------------------------------------------------------------------ side table
def side_table():
    s=Spr(32,36)
    # legs first (behind top)
    for (x0,x1) in ((6,4),(25,27)):
        for y in range(9,35):
            x = round(x0+(x1-x0)*(y-9)/25)
            s.px(x,y,'O2'); s.px(x+1,y,'O3' if x0>10 else 'O2'); 
            if x0<10: s.px(x,y,'O1')
    for y in range(9,24): s.px(15,y,'O4'); s.px(16,y,'O4')     # back leg in shade
    # lower shelf
    s.ell(16,24,10,4.2,'O3'); s.ell(16,23,10,4.2,'O2'); s.ell(15,22.6,7,2.4,'OA')
    # top: thickness then surface
    for d in (3,2,1): s.ell(16,7+d,15.5,6.8,'O3')
    s.ell(16,7,15.5,6.8,'O1')
    s.ell(14.5,6,11,4.2,'O0'); s.ell(16.5,7,10,3.6,'O1')       # crescent of light upper-left
    s.hl(14,22,9,'OA'); s.hl(18,24,10,'OA'); s.hl(8,13,5,'OA')  # grain
    m=s.is_('O3'); yy,xx=np.mgrid[0:s.h,0:s.w]
    s.setm(m&(xx<12)&(yy<14),'O2')
    outline(s, lit='soft')
    return s

# ------------------------------------------------------------------ pet bed
def bed(part='full'):
    Wd,Hd=78,42; s=Spr(Wd,Hd)
    yy,xx=np.mgrid[0:Hd,0:Wd]
    top=s.ellmask(39,16,38.5,15.5)
    body=np.zeros_like(top)
    for d in range(0,11): body|=shift(top,0,d)
    hole=s.ellmask(39,17.5,27,9.5)|s.ellmask(39,23,15,6.5)
    wall=body&~top
    s.setm(body,'B2'); s.setm(top&~hole,'B1')
    # bolster roll: highlight band along the crest, upper-left weighted
    crest=(s.ellmask(38,15,35,13)&~s.ellmask(38,15.5,31.5,11))&top&~hole
    s.setm(crest&((xx<46)|(yy<9)),'B0')
    # shaded far-right & underside of the roll
    s.setm((top&~hole)&~shift(top,-2,-1)&(xx>40),'B2')
    s.setm(wall&~shift(body,0,-2),'B3'); s.setm(wall&(xx>58)&~shift(body,-3,0),'B3'); s.setm(wall&(xx>63),'B3')
    s.setm(wall&shift(top&~hole,0,1)&~shift(top,0,0),'B3')        # crease under the roll
    s.setm(wall&shift(top,0,2)&~shift(top,0,1)&(xx<34),'B1')      # bounce highlight on front wall
    # inside: back inner wall, then cushion
    inner=hole&~shift(hole,0,5)
    cush=hole&shift(hole,0,5)
    s.setm(inner,'B3'); s.setm(hole&~shift(hole,0,1),'B4')
    s.setm(cush,'W1')
    s.setm(cush&~shift(cush,0,2)&(xx<52),'W2'); s.setm(cush&~shift(cush,3,0)&(yy<24),'W2')   # rim shadow on cushion
    s.setm(s.ellmask(35,24,13,3.6)&cush&s.is_('W1'),'W0')
    # quilting: two soft seams + button
    for x in range(22,57):
        y=round(27.5+2.2*math.sin((x-22)/34*math.pi))
        if cush[y,x] and x%5 not in (0,): pass
    s.rect(45,24,46,25,'W3'); s.px(44,26,'W2'); s.px(47,23,'W2'); s.hl(48,51,24,'W2'); s.hl(40,43,26,'W2')
    # stitched label on the front wall
    s.rect(35,34,43,39,'W0'); s.hl(35,43,39,'W2'); s.vl(43,34,39,'W2')
    s.rect(37,35,38,36,'R2'); s.rect(40,35,41,36,'R2'); s.hl(38,40,37,'R2'); s.px(39,38,'R2'); s.px(37,35,'R1'); s.px(39,36,'R2')
    # seams on bolster
    for x in (13,64): s.vl(x,22,30,'B3')
    outline(s, lit='soft')
    front = (wall | ((top&~hole)&(yy>=17))) & (yy>=17)
    if part=='front':
        s.a[~(front&s.mask())]=0
    return s

# ------------------------------------------------------------------ rug
def rug(variant='a'):
    Wd,Hd=122,57; s=Spr(Wd,Hd); cx,cy=61,27.5
    A,Bc,Cc = ('R1','G1','R2') if variant=='a' else ('B2','Y1','B3')
    edge = 'R3' if variant=='a' else 'B4'
    def E(rx,c,dy=0): s.ell(cx,cy+dy,rx,rx*SQ,c)
    E(61,edge,1); E(61,A); E(57,'W0'); E(55.5,'W1'); E(45,Bc); E(42.5,'W0'); E(41.5,'W1')
    # stitch dashes on the border band
    for i in range(0,44):
        a=i/44*2*math.pi; x=cx+59*math.cos(a); y=cy+59*SQ*math.sin(a)
        if i%2==0: s.px(int(x),int(y),Cc); s.px(int(x)+(1 if abs(math.sin(a))>0.5 else 0),int(y)+(0 if abs(math.sin(a))>0.5 else 1),Cc)
    # woven dashes in the cream band
    for i in range(0,36):
        a=(i+.5)/36*2*math.pi; x=int(cx+50*math.cos(a)); y=int(cy+50*SQ*math.sin(a))
        s.hl(x-1,x+1,y,'W2')
    # centre paw, tone-on-tone
    s.ell(cx,cy+3,9,4.6,'W2'); s.ell(cx,cy+1.2,4,1.8,'W1')
    for dx,dy,r in ((-11,-3,3.2),(-4,-6.5,3.4),(4,-6.5,3.4),(11,-3,3.2)):
        s.ell(cx+dx,cy+dy,r,r*0.62,'W2')
    return s

# ------------------------------------------------------------------ bowls
def bowl(kind='food'):
    s=Spr(25,16); cx=12.5
    C0,C1,C2,C3 = ('R0','R1','R2','R3') if kind=='food' else ('B0','B1','B2','B3')
    yy,xx=np.mgrid[0:s.h,0:s.w]
    for y in range(6,16):
        t=(y-6)/9; hw=12-3.4*t**2.4
        if y==15: hw-=1
        s.hl(int(round(cx-hw)),int(round(cx+hw))-1,y,C2)
    rimm=s.ellmask(cx,6.5,12.4,4.6); s.setm(rimm,C1)
    inner=s.ellmask(cx,6.5,10,3.2)
    s.setm(inner,C3); s.setm(inner&~shift(inner,0,1),'R4' if kind=='food' else 'B4')
    body=s.is_(C2)
    s.setm(body&(xx<8),C1); s.setm(body&(xx>18),C3); s.setm(body&(yy>=14)&(xx>6),C3)
    s.hl(4,20,11,'W0'); s.hl(17,20,11,'W2'); s.rect(5,8,5,9,'W0'); s.px(6,8,'W0')
    rim=rimm&~inner; s.setm(rim&~shift(rimm,1,1)&(xx<13),C0); s.setm(rim&(yy>6)&(xx>15),C2)
    outline(s, lit='soft')
    if kind=='food':
        mound=(s.ellmask(cx,5.2,8.6,3.6)&(inner|(yy<7)))&~((yy>7)&~inner)
        s.setm(mound,'O3')
        s.setm(mound&~shift(mound,0,1),'O4'); s.setm(mound&~shift(mound,0,-1)&(yy>5),'O4')
        for x,y in ((7,4),(11,3),(15,4),(9,6),(13,6),(17,6)): s.rect(x,y,x+1,y+1,'O2'); s.px(x,y,'O1')
    else:
        fill=inner&shift(inner,0,2)
        s.setm(fill,'B1'); s.setm(fill&~shift(fill,0,1),'B2'); s.hl(7,12,7,'W0'); s.hl(14,16,8,'W0')
    return s

# ------------------------------------------------------------------ plants
def leaf(s, bx,by, ang, L, Wd, cols, rib=True):
    """almond leaf; cols=(hi, light, mid, line)"""
    t=Spr(s.w,s.h); a=math.radians(ang); dx,dy=math.cos(a),-math.sin(a)
    px_,py_=-dy,dx
    if px_+py_>0: px_,py_=-px_,-py_          # perp pointing to upper-left (lit side)
    yy,xx=np.mgrid[0:s.h,0:s.w]; X=xx+.5-bx; Y=yy+.5-by
    u=(X*dx+Y*dy)/L; v=X*px_+Y*py_
    uu=np.clip(u,0,1)
    wd=Wd/2*np.sin(np.pi*uu**0.75)**0.8
    m=(u>=0)&(u<=1)&(np.abs(v)<=wd)
    t.setm(m&(v>=0),cols[1]); t.setm(m&(v<0),cols[2])
    if rib: t.setm(m&(np.abs(v)<0.55)&(u>0.08)&(u<0.8),cols[0])
    t.setm(m&(v>wd-1.2)&(u>0.25)&(u<0.7)&(v>0),cols[0])
    outline(t, lit='soft')
    s.stamp(t,0,0)

def basket(s,cx,ytop,wt,wb,h):
    """woven basket body; returns nothing"""
    for i in range(h):
        y=ytop+i; t=i/(h-1); hw=(wt+(wb-wt)*t)/2
        x0=int(round(cx-hw)); x1=int(round(cx+hw))-1
        for x in range(x0,x1+1):
            lit = (x-x0)<(x1-x0)*0.3; dark=(x-x0)>(x1-x0)*0.72
            weave = ((x+ (2 if (i//2)%2 else 0))%4)<2
            if i<3: c='O1' if not dark else 'O2'                       # rolled rim
            elif i%2==0: c=('O1' if weave else 'O2') if not dark else ('O2' if weave else 'O3')
            else: c='O2' if not dark else 'O3'
            if lit and c=='O2' and i>=3 and i%2==0: c='O1'
            s.px(x,y,c)
        if i==2: s.hl(x0,x1,y,'O3')
        if i==0: s.hl(x0+1,int(cx),y,'O0')

def plant_big():
    s=Spr(46,80); cx=23
    G=('G0','G1','G2','G4'); D=('G1','G2','G3','G4')
    # stems
    for (x0,y0,x1,y1) in ((23,58,13,26),(23,58,22,14),(24,58,34,28),(22,58,8,42),(24,58,38,44)):
        s.line(x0,y0,x1,y1,'G3')
    # back leaves (darker)
    leaf(s,22,22,100,20,11,D); leaf(s,31,34,40,17,10,D); leaf(s,14,36,150,16,9,D)
    # basket
    basket(s,cx,56,24,18,23)
    s.hl(14,31,56,'O5'); s.hl(15,30,57,'O4')                    # soil line peeking
    # front leaves
    leaf(s,14,28,125,19,11,G); leaf(s,33,30,58,18,11,G); leaf(s,10,45,170,15,9,G); leaf(s,36,46,12,14,9,G)
    leaf(s,23,40,80,17,10,G); leaf(s,19,56,160,12,7,G); leaf(s,27,56,25,12,7,G)
    outline(s, lit='soft', only=s.is_('O0','O1','O2','O3'))
    return s

def plant_small():
    """succulent in a cream/blue glazed cup"""
    s=Spr(16,19)
    G=('G0','G1','G2','G4')
    leaf(s,8,10,90,9,5,G); leaf(s,7,11,135,8,5,G); leaf(s,9,11,45,8,5,G); leaf(s,6,12,170,6,4,G); leaf(s,10,12,10,6,4,G)
    p=Spr(16,19)
    for y in range(11,19):
        hw=5.5-(y-11)*0.22; p.hl(int(round(8-hw)),int(round(8+hw))-1,y,'W1')
    p.rect(3,14,12,15,'B2'); p.vl(4,11,17,'W0'); p.rect(11,11,12,18,'W2'); p.rect(11,14,12,15,'B3')
    p.a[18,3]=0; p.a[18,12]=0
    outline(p, lit='soft'); s.stamp(p,0,0)
    leaf(s,8,13,100,5,4,G,rib=False)
    return s

def plant_trail():
    """pothos trailing from a small coral pot (for the shelf)"""
    s=Spr(20,34)
    p=Spr(20,34)
    for y in range(4,13):
        hw=5-(y-4)*0.2; p.hl(int(round(9-hw)),int(round(9+hw))-1,y,'R2')
    p.rect(4,4,13,5,'R1'); p.vl(5,6,11,'R1'); p.rect(12,6,13,12,'R3'); p.hl(5,8,4,'R0')
    outline(p, lit='soft'); s.stamp(p,0,0)
    def lf(x,y,flip=False,c=('G0','G1','G2')):
        # 4x3 heart leaf
        pts=[(1,0),(2,0),(0,1),(1,1),(2,1),(3,1),(1,2),(2,2)]
        for (a,b) in pts: s.px(x+(3-a if flip else a),y+b,c[1])
        s.px(x+(3-1 if flip else 1),y,c[0]); s.px(x+(3-0 if flip else 0),y+1,c[0])
        s.px(x+(3-3 if flip else 3),y+1,c[2]); s.px(x+(3-2 if flip else 2),y+2,c[2]); s.px(x+(3-1 if flip else 1),y+2,c[2])
    # vines
    for (pts) in ([(4,6),(2,10),(2,16),(3,22),(2,29)],[(13,6),(16,10),(16,15),(15,20)],[(9,4),(9,2)]):
        for i in range(len(pts)-1): s.line(*pts[i],*pts[i+1],'G3')
    for (x,y,f) in ((6,1,False),(10,0,True),(3,2,False),(12,3,True)): lf(x,y,f)
    for (x,y,f) in ((0,8,False),(3,13,True),(0,17,False),(3,22,True),(0,26,False),(1,30,True)): lf(x,y,f)
    for (x,y,f) in ((14,8,True),(16,12,False),(13,16,True),(14,20,False)): lf(x,y,f)
    return s

# ------------------------------------------------------------------ toys
def ball():
    return grid([
    "....ooooo....",
    "..ooRRRRRoo..",
    ".oRRhhRRRRRo.",
    ".oRhhRRRRRrro",
    "oRRhRRRRwwwro"[:13],
    "oRRRRRwwwwvro"[:13],
    "oRRwwwwwwvrro",
    "owwwwwvvrrrro",
    "ovvvrrrrrrrdo",
    ".orrrrrrrrdo.",
    ".orrrrrrrddo.",
    "..oorrrddoo..",
    "....ooooo....",
    ],{'o':'R4','R':'R1','r':'R2','d':'R3','h':'W0','w':'W0','v':'W2'})

def bone():
    s=Spr(18,9)
    for (cx,cy) in ((3,2.5),(3,6.5),(15,2.5),(15,6.5)): s.ell(cx,cy,2.9,2.4,'W1')
    s.rect(3,3,14,5,'W1')
    s.hl(2,4,1,'W0'); s.hl(4,13,3,'W0'); s.hl(13,15,1,'W0'); s.px(1,2,'W0')
    s.hl(4,14,5,'W2'); s.hl(2,4,7,'W2'); s.hl(14,16,7,'W2'); s.px(16,6,'W2'); s.px(16,2,'W2')
    outline(s, lit='soft')
    return s

def plush():
    """sitting bear plush, mustard"""
    return grid([
    "..oo.......oo..",
    ".oHYo.....oYYo.",
    ".oYpYoooooYpyo.",
    "..oHHYYYYYYyo..",
    ".oHYYYYYYYYYyo.",
    ".oYYeYYYYYeYyo.",
    ".oYYeYwnwYeYyo.",
    ".oYpYwwwwwYpyo.",
    "..oyYYwwwYYyo..",
    "..oRRrRRRRRro..",
    ".oHYYRrwwwYYyo.",
    "oHYoYwwwwwYoYyo",
    "oYyoYwwwwwyoYyo",
    ".ooHYYwwwYYyoo.",
    ".oHYYoyyyoHYyo.",
    ".owwYo...owwyo.",
    "..ooo.....ooo..",
    ],{'o':'O4','Y':'Y1','y':'Y2','H':'Y0','p':'R1','R':'R2','r':'R3','e':'O5','n':'O5','w':'W1'})

# ------------------------------------------------------------------ lamp
def lamp(on=False):
    s=Spr(26,126); cx=13
    # base
    s.ell(cx,121.5,9.5,4.2,'O4'); s.ell(cx,120,9.5,4.2,'O3'); s.ell(cx-1.5,119.3,5.5,2,'O2')
    # pole
    s.rect(cx-1,22,cx,119,'O4'); s.vl(cx-1,22,118,'O2'); s.rect(cx-2,117,cx+1,119,'O3'); s.rect(cx-1,60,cx,61,'O1')
    # shade
    A,B,Cc,D = ('Y0','Y1','Y2','O3') if not on else ('W0','Y0','Y1','Y2')
    for y in range(0,22):
        t=y/21; hw=6.5+5.5*t
        x0=int(round(cx-hw)); x1=int(round(cx+hw))-1
        for x in range(x0,x1+1):
            f=(x-x0)/(x1-x0)
            c = A if f<0.28 else B if f<0.72 else Cc
            s.px(x,y,c)
        if y in (1,20): s.hl(x0,x1,y,'W1' if not on else 'W0'); s.hl(x0+int((x1-x0)*0.72),x1,y,'W3' if not on else 'W1')
    s.hl(8,17,0,Cc); s.hl(7,18,1,'W1' if not on else 'W0')
    # pleats: faint vertical ribs
    for x in (7,11,15,19):
        for y in range(3,19):
            if (x==7 and y<8) or (x==19 and y<8): continue
            n=s.get(x,y); s.px(x,y, step(n,1) if n in ('Y0','Y1','W0') else n)
    outline(s, lit='soft')
    s.rect(cx-1,22,cx,23,'W0' if on else 'W2')      # bulb glimpse
    s.vl(cx+4,22,27,'O3'); s.px(cx+4,28,'Y1')       # pull chain
    return s

# ------------------------------------------------------------------ wall decor
def shelf():
    s=Spr(64,11)
    s.rect(0,0,63,1,'O0'); s.hl(0,63,1,'O1'); s.rect(0,2,63,4,'O2'); s.hl(0,63,4,'O3')
    for x in range(9,60,23): s.hl(x,x+7,3,'OA')
    for bx in (8,52):
        for i in range(5): s.hl(bx,bx+4-i,5+i,'O3'); s.px(bx,5+i,'O4')
    outline(s, lit='soft')
    return s

def books():
    s=Spr(30,18)
    specs=[(0,5,6,'B3','B2','B4'),(6,3,8,'R2','R1','R3'),(11,6,5,'W2','W1','W4'),(16,4,7,'G2','G1','G3')]
    for (x,y,w,c,hi,sh) in specs:
        s.rect(x,y,x+w-2,17,c); s.vl(x,y,17,hi); s.vl(x+w-2,y,17,sh)
        s.hl(x+1,x+w-3,y+3,'Y0' if c!='W2' else 'R2'); s.hl(x+1,x+w-3,15,'Y0' if c!='W2' else 'R2')
        s.hl(x,x+w-2,y,hi)
    # leaning book
    for i in range(13):
        x=22+round(i*0.42); s.hl(x,x+3,17-i,'Y1'); s.px(x,17-i,'Y0'); s.px(x+3,17-i,'Y2')
    s.hl(24,27,13,'W0')
    outline(s, lit='soft')
    return s

def frame():
    s=Spr(26,30)
    s.rect(0,0,25,29,'O2'); s.rect(3,3,22,26,'W0'); s.rect(5,5,20,24,'B1')
    s.hl(0,25,0,'O0'); s.vl(0,0,29,'O0'); s.hl(1,25,1,'O1'); s.vl(1,1,29,'O1'); s.hl(1,25,29,'O3'); s.vl(25,1,29,'O3'); s.vl(24,2,28,'O3'); s.hl(2,24,28,'O3')
    s.hl(3,22,3,'W3'); s.vl(3,3,26,'W3'); s.hl(4,22,26,'W1'); s.vl(22,4,26,'W1')
    # picture: a little dog-bone kite? -> sun over two hills
    s.rect(14,9,17,12,'Y0'); s.rect(15,8,16,13,'Y0'); s.rect(13,10,18,11,'Y0'); s.rect(5,14,20,24,'B0')
    s.fn(lambda x,y:(x>=5)&(x<21)&(y<25)&(y>18-3*np.sin((x-3)/5.0)),'G1')
    s.fn(lambda x,y:(x>=5)&(x<21)&(y<25)&(y>22+2*np.sin((x)/4.0)),'G2')
    outline(s, lit='soft')
    return s

def clock():
    s=Spr(21,21); c=10.5
    s.ell(c,c,10.4,10.4,'O2'); s.ell(c,c,8,8,'W0')
    ring=s.is_('O2'); s.setm(ring&~shift(ring|s.is_('W0'),1,1),'O0'); s.setm(ring&~shift(ring|s.is_('W0'),-1,-1),'O3')
    face=s.is_('W0'); s.setm(face&~shift(face,2,2),'W2')
    for (x,y,w,h) in ((10,4,1,2),(10,16,1,2),(4,10,2,1),(16,10,2,1)): s.rect(x,y,x+w-1,y+h-1,'O4')
    s.vl(10,7,10,'O5'); s.hl(10,14,11,'O5'); s.px(10,10,'R2'); s.px(10,11,'R2')
    outline(s, lit='soft')
    return s
