"""Pixel icon set, drawn parametrically at 16 and 24 px with per-size hand fixes. Same palette + selective-outline grammar as the room."""
import sys, os, math
sys.path.insert(0, os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','room','gen')))
from pxlib import *
import numpy as np

def vol(s, m, base, hi, sh, k=1, kh=1):
    s.setm(m,base); s.setm(m&~shift(m,-k,-k),sh); s.setm(m&~shift(m,kh,kh),hi)
def E(s,n,cx,cy,rx,ry): return s.ellmask(cx*n,cy*n,rx*n,ry*n)
def R(s,n,x0,y0,x1,y1):
    m=np.zeros((s.h,s.w),bool); m[int(round(y0*n)):int(round(y1*n)),int(round(x0*n)):int(round(x1*n))]=True; return m
def P(s,n,pts):
    t=Spr(s.w,s.h); return t.poly([(round(x*n),round(y*n)) for x,y in pts],'W0')
def XY(s):
    yy,xx=np.mgrid[0:s.h,0:s.w]; return xx,yy

FOOD16=[
"................",
"................",
".....bbbbbb.....",
"...bbkKKkkkbb...",
"..bkKkkkKKkkkb..",
".oobkkKkkkkkboo.",
"oHHRoobbbbooRRro",
"oHRRRRooooRRRrdo",
"oRRrrrrrrrrrrrdo",
".oRwwwwwwwwvrdo.",
".oRrrrrrrrrrrdo.",
"..orrrrrrrrrdo..",
"..oddddddddddo..",
"...oooooooooo...",
"................",
"................"]
PET16=[
"................",
".oo.oo..........",
"oPRoRRo...oo....",
"oRRRRRo.ooWHo...",
".oRRRdooWHoHHoo.",
"..oRdoWHoHHoHHHo",
"...o.oHHoHHoHHHo",
".....oHHHHHHHHho",
"..oo.oHHHHHHHHho",
".oWHooHHHHHHHHho",
".oHHHHHHHHHHHhho",
"..oHHHHHHHHHhho.",
"...ohHHHHHHhho..",
"....oohhhhhoo...",
"......ooooo.....",
"................"]
GEAR16=[
"......oooo......",
"..oo..oHWo..oo..",
".oHWooWWWWooWWo.",
".oWWWWWWWWWWWSo.",
"..oWWWSooSWWSo..",
"..oWWSo..oWWSo..",
"ooWWSo....oWWSoo",
"oHWWo......oWWSo",
"oWWWo......oWWSo",
"ooWWSo....oWSSoo",
"..oWWSo..oWWSo..",
"..oWWWSooWWSSo..",
".oWWWWWWWWWSSSo.",
".oWSooWWSSooSSo.",
"..oo..oSSo..oo..",
"......oooo......"]
def food(n):
    if n==16: return grid(FOOD16,{'b':'O5','k':'O3','K':'O1','o':'R4','H':'R0','R':'R1','r':'R2','d':'R3','w':'W0','v':'W2'})
    s=Spr(n,n); xx,yy=XY(s)
    body=np.zeros((n,n),bool)
    for y in range(int(n*.5),n-1):
        t=(y-n*.5)/(n*.5-1); hw=n*(.47-.13*t**2); body[y,int(round(n/2-hw)):int(round(n/2+hw))]=True
    rim=E(s,n,.5,.5,.47,.15)
    vol(s,body|rim,'R2','R1','R3',max(1,n//12))
    s.setm(rim,'R1'); s.setm(rim&~shift(rim,1,1),'R0')
    mound=E(s,n,.5,.40,.34,.22)&((yy<n*.5)|E(s,n,.5,.5,.38,.09))
    vol(s,mound,'O3','O2','O4')
    for (x,y) in ((.34,.34),(.55,.26),(.62,.42),(.42,.46)):
        a,b=int(x*n),int(y*n); s.rect(a,b,a+max(1,n//12)-(0 if n>16 else 0),b,'O1')
    s.hl(int(n*.22),int(n*.62),int(n*.74),'W0')
    return outline(s,'soft')

def water(n):
    s=Spr(n,n); xx,yy=XY(s)
    m=E(s,n,.5,.62,.32,.32)
    for y in range(int(n*.06),int(n*.62)):
        t=max(0,(y-n*.06)/(n*.56)); hw=max(1.0,n*.34*t**0.8); m[y,int(round(n/2-hw)):int(round(n/2+hw))]=True
    vol(s,m,'B2','B1','B3',max(1,n//10))
    s.setm(E(s,n,.4,.62,.07,.12),'W0'); 
    return outline(s,'soft')

def play(n):
    s=Spr(n,n); xx,yy=XY(s)
    m=E(s,n,.5,.5,.46,.46)
    vol(s,m,'R2','R1','R3',max(1,n//8))
    band=m&(np.abs((yy+.5-n*.52)+0.55*(xx+.5-n*.5)-0.045*(xx+.5-n*.5)**2*16/n)<n*.10)
    s.setm(band,'W0'); s.setm(band&~shift(m,-max(1,n//8),-max(1,n//8)),'W2')
    s.setm(E(s,n,.33,.27,.08,.06),'W0')
    return outline(s,'soft')

def heart_mask(s,n,cx,cy,r):
    xx,yy=XY(s); m=s.ellmask((cx-r*.5)*n,(cy-r*.3)*n,r*.56*n,r*.56*n)|s.ellmask((cx+r*.5)*n,(cy-r*.3)*n,r*.56*n,r*.56*n)
    X=(xx+.5)/n-cx; Y=(yy+.5)/n-cy
    m|=(Y>=-r*.3)&(Y<=r*.95)&(np.abs(X)<=(r*1.06)*(1-(Y+r*.3)/(r*1.25)))
    return m
def heart(n):
    s=Spr(n,n); m=heart_mask(s,n,.5,.5,.44)
    vol(s,m,'R2','R1','R3',max(1,n//10))
    s.setm(E(s,n,.3,.3,.08,.07),'W0')
    return outline(s,'soft')

def pet(n):
    """open hand stroking + small heart"""
    if n==16: return grid(PET16,{'o':'R4','P':'R0','R':'R2','d':'R3','H':'R0','W':'W0','h':'R1'})
    s=Spr(n,n); xx,yy=XY(s)
    palm=E(s,n,.55,.68,.30,.26)
    for (x,w,t) in ((.30,.13,.36),(.47,.13,.26),(.64,.13,.30),(.80,.12,.42)):
        palm|=R(s,n,x-w/2,t+.06,x+w/2,.7)|E(s,n,x,t+.07,w/2,.07)
    palm|=E(s,n,.20,.66,.12,.09)   # thumb
    vol(s,palm,'R0','W0','R1',max(1,n//12))
    outline(s,'soft')
    h=Spr(n,n); hm=heart_mask(h,n,.24,.2,.2); vol(h,hm,'R2','R1','R3'); outline(h,'soft'); s.stamp(h,0,0)
    return s

def sleep(n):
    s=Spr(n,n)
    m=E(s,n,.42,.58,.38,.38)&~E(s,n,.60,.44,.32,.32)
    vol(s,m,'Y1','Y0','Y2')
    outline(s,'soft')
    def z(x,y,k,c='B3'):
        s.hl(x,x+k,y,c); s.hl(x,x+k,y+k,c)
        for i in range(1,k): s.px(x+k-i,y+i,c)
    if n==16: z(10,1,3); z(12,7,2)
    else: z(15,2,5); z(18,11,3); 
    return s

def shop(n):
    s=Spr(n,n); xx,yy=XY(s)
    body=R(s,n,.12,.44,.88,.94); s.setm(body,'W1'); s.setm(body&(xx>=int(n*.76)),'W2')
    door=R(s,n,.54,.58,.76,.94); s.setm(door,'O2'); s.setm(door&~shift(door,1,0),'O1')
    win=R(s,n,.22,.58,.44,.80); s.setm(win,'B1'); s.setm(win&~shift(win,-1,-1),'B2')
    aw=R(s,n,.04,.12,.96,.44); 
    k=n//4 if n==16 else n//6
    s.setm(aw,'R2')
    s.setm(aw&(((xx-int(n*.04))//(k//2 if n==16 else k))%2==1),'W0')
    top=R(s,n,.04,.12,.96,.2); s.setm(top&s.is_('R2'),'R1'); 
    # scallop bottom
    y0=int(round(n*.44))
    for x in range(int(n*.04),int(round(n*.96))):
        ph=(x-int(n*.04))%(k//2 if n==16 else k)
        if ph in (0,(k//2 if n==16 else k)-1) and n>16: s.a[y0-1,x]=0
    roof=R(s,n,.10,.04,.90,.12); s.setm(roof,'O3')
    outline(s,'soft')
    return s

def bag(n):
    s=Spr(n,n); xx,yy=XY(s)
    h=E(s,n,.5,.2,.2,.16)&~E(s,n,.5,.22,.11,.09); s.setm(h,'O4')
    t=Spr(n,n); t.rrect(int(n*.12),int(n*.22),int(round(n*.88))-1,n-2,3 if n==16 else 5,'O2'); body=t.mask()
    vol(s,body,'O2','O1','O3',max(1,n//10))
    flap=body&(yy<n*.46); s.setm(flap&~s.is_('O1'),'O3'); s.setm(flap&~shift(flap,0,-1),'O4')
    pk=R(s,n,.28,.62,.72,.84); s.setm(pk,'O1'); s.setm(pk&~shift(pk,0,1),'O0'); s.setm(pk&~shift(pk,-1,-1),'O3')
    bk=R(s,n,.42,.40,.58,.54); s.setm(bk,'Y1'); s.setm(bk&~shift(bk,1,1),'Y0')
    return outline(s,'soft')

def decorate(n):
    s=Spr(n,n); xx,yy=XY(s)
    t=Spr(n,n); t.rrect(int(n*.16),int(n*.16),int(round(n*.84))-1,int(n*.7),2 if n==16 else 3,'G1'); back=t.mask()
    vol(s,back,'G1','G0','G2')
    seat=R(s,n,.16,.52,.84,.80); s.setm(seat,'G1'); s.setm(seat&~shift(seat,0,1),'G0'); s.setm(seat&~shift(seat,0,-1),'G2')
    for (a,b) in ((.02,.26),(.74,.98)):
        t=Spr(n,n); t.rrect(int(round(n*a)),int(n*.40),int(round(n*b))-1,int(n*.84),2,'G1'); am=t.mask()
        vol(s,am,'G1','G0','G2')
    leg=R(s,n,.10,.84,.20,.96)|R(s,n,.80,.84,.90,.96); s.setm(leg,'O3')
    s.vl(n//2,int(n*.2),int(n*.78),'G2')
    return outline(s,'soft')

def wardrobe(n):
    s=Spr(n,n); xx,yy=XY(s)
    body=R(s,n,.26,.14,.74,.94)
    sl=P(s,n,[(.26,.14),(.0,.36),(.14,.56),(.30,.44)])|P(s,n,[(.74,.14),(1-1/n,.36),(.86-1/n,.56),(.70,.44)])
    m=body|sl
    vol(s,m,'B2','B1','B3',max(1,n//12))
    neck=E(s,n,.5,.12,.14,.12); s.setm(neck&m,'B4'); s.setm(shift(neck,0,-1)&neck&m,None) if False else None
    s.a[neck&(yy<n*.16)]=0
    pk=R(s,n,.56,.42,.68,.54); s.setm(pk,'W0') if n>16 else s.px(10,7,'W0')
    s.hl(int(n*.3),int(n*.7)-1,int(n*.82),'B1')
    return outline(s,'soft')

def photo(n):
    s=Spr(n,n); xx,yy=XY(s)
    bump=R(s,n,.30,.14,.62,.34); s.setm(bump,'B3')
    t=Spr(n,n); t.rrect(int(n*.04),int(n*.28),int(round(n*.96))-1,int(n*.86),2,'B2'); body=t.mask()
    vol(s,body,'B2','B1','B3',max(1,n//12))
    band=body&(yy>=int(n*.28))&(yy<int(n*.40)); s.setm(band&~s.is_('B1'),'W1'); s.setm(band&(xx>n*.8),'W2')
    lens=E(s,n,.5,.60,.22,.22); s.setm(lens,'B4'); s.setm(E(s,n,.5,.60,.15,.15),'B3'); s.setm(E(s,n,.45,.55,.07,.07),'W0')
    fl=R(s,n,.74,.30,.88,.38) if n>16 else R(s,n,.75,.31,.88,.38); s.setm(fl,'Y1')
    return outline(s,'soft')

def settings(n):
    if n==16: return grid(GEAR16,{'o':'O4','H':'W0','W':'W2','S':'W4'})
    s=Spr(n,n); xx,yy=XY(s); c=n/2
    m=E(s,n,.5,.5,.34,.34)
    tw=1 if n==16 else 2
    for a in range(0,360,45):
        r=math.radians(a); 
        for d in np.arange(n*.28,n*.47,0.25):
            x=c+d*math.cos(r); y=c+d*math.sin(r)
            x0=int(math.floor(x-tw+.5)) if True else 0; y0=int(math.floor(y-tw+.5))
            m[max(0,y0):y0+tw*2, max(0,x0):x0+tw*2]=True
    vol(s,m,'W3','W1','W4',1)
    hole=E(s,n,.5,.5,.15,.15); s.setm(hole,'O4'); s.setm(E(s,n,.5,.5,.24,.24)&~hole&~s.is_('W1'),'W2')
    outline(s,'soft'); s.a[E(s,n,.5,.5,.09,.09) if n>16 else np.zeros((n,n),bool)]=0
    return s

def coin(n):
    s=Spr(n,n); m=E(s,n,.5,.5,.46,.46)
    vol(s,m,'Y1','Y0','Y2',max(1,n//10))
    inn=E(s,n,.5,.5,.33,.33); ring=inn&~shift(inn,1,1); s.setm(ring,'Y2'); s.setm(inn&~shift(inn,-1,-1),'Y0')
    # paw emboss
    pm=E(s,n,.5,.60,.13,.10)
    for dx in (-.14,0,.14): pm|=E(s,n,.5+dx,.40+abs(dx)*.3,.06,.07)
    s.setm(pm,'Y2') if n>16 else (s.rect(7,8,8,10,'Y2'), s.px(6,6,'Y2'), s.px(9,6,'Y2'), s.hl(7,8,5,'Y2'))
    return outline(s,'soft')

def bone(n):
    s=Spr(n,n)
    m=np.zeros((n,n),bool)
    # diagonal bone (lower-left to upper-right)
    r=.155
    for (cx,cy) in ((.15,.63),(.37,.85),(.63,.15),(.85,.37)): m|=E(s,n,cx,cy,r,r)
    t=Spr(n,n); w=.075
    m|=P(s,n,[(.25-w,.75-w),(.75-w,.25-w),(.75+w,.25+w),(.25+w,.75+w)])
    vol(s,m,'W1','W0','W3',max(1,n//12))
    return outline(s,'soft')

PAW16=[
"................",
"....oo....oo....",
"...oHPo..oHPo...",
"...oPPo..oPPo...",
".oo.oo....oo.oo.",
"oHPo........oHPo",
"oPPo..oooo..oPPo",
".oo..oHPPPo..oo.",
"....oHPPPPPo....",
"...oHPPPPPPPo...",
"...oPPPPPPPdo...",
"...oPPPPPPddo...",
"....oPddddoo....",
".....oooooo.....",
"................",
"................"]
def paw(n):
    if n==16: return grid(PAW16,{'o':'O5','P':'O3','H':'O2','d':'O4'})
    s=Spr(n,n)
    m=E(s,n,.5,.72,.28,.21)|E(s,n,.5,.62,.17,.12)
    for (cx,cy,rx,ry) in ((.14,.46,.115,.135),(.35,.20,.105,.15),(.65,.20,.105,.15),(.86,.46,.115,.135)): m|=E(s,n,cx,cy,rx,ry)
    vol(s,m,'O3','O2','O4',1)
    return outline(s,'soft')

def plus(n):
    s=Spr(n,n); a,b=(5,11) if n==16 else (8,16)
    m=np.zeros((n,n),bool); m[1:n-1,a:b]=True; m[a:b,1:n-1]=True
    vol(s,m,'G1','G0','G2',1); return outline(s,'soft')

def close(n):
    s=Spr(n,n); m=np.zeros((n,n),bool); t=5 if n==16 else 7
    for i in range(1,n-1-t+1):
        m[i,i:i+t]=True; m[i,n-i-t:n-i]=True
        m[min(n-2,i+1),i:i+t]=True; m[min(n-2,i+1),n-i-t:n-i]=True
    vol(s,m,'R2','R1','R3',1); return outline(s,'soft')

def back(n, flip=False):
    s=Spr(n,n); m=np.zeros((n,n),bool); c=n//2
    for y in range(1,n-1):
        d=abs(y+.5-n/2); x0=int(1+d); 
        if d<n*.36: m[y,x0:c+1]=True
    m[int(n*.34):int(round(n*.66)),c:n-1]=True
    vol(s,m,'Y1','Y0','Y2',1); outline(s,'soft')
    return s.flipx() if flip else s

ICONS=[('food',food),('water',water),('play',play),('pet',pet),('sleep',sleep),('shop',shop),('bag',bag),('decorate',decorate),('wardrobe',wardrobe),
       ('photo',photo),('settings',settings),('coin',coin),('heart',heart),('bone',bone),('paw',paw),('plus',plus),('close',close),('back',back),('next',lambda n: back(n,True))]
