"""Builds the pixel UI kit: icons.png/json, 9-slice pieces + slice.json, previews."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from icons import *
from PIL import Image, ImageDraw
UI=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
PREV=os.path.normpath(os.path.join(UI,'..','..','preview'))
PIECES={}; SLICE={}
def piece(name, s, l,t,r,b, **kw):
    PIECES[name]=s; SLICE[name]=dict(file=name+'.png', w=s.w, h=s.h, slice=dict(left=l,top=t,right=r,bottom=b), **kw)

def panel_wood():
    s=Spr(24,24)
    s.rrect(0,0,23,23,4,'O5'); s.rrect(1,1,22,22,3,'O2'); s.rrect(3,3,20,20,2,'O4'); s.rrect(4,4,19,19,1,'W0')
    s.hl(4,19,1,'O0'); s.vl(1,4,19,'O0'); s.hl(3,20,2,'O1'); s.vl(2,3,20,'O1'); s.px(2,2,'O0'); s.px(3,1,'O0'); s.px(1,3,'O0')
    s.hl(4,20,22,'O3'); s.vl(22,4,20,'O3'); s.px(21,21,'O3'); s.hl(5,19,4,'W2'); s.vl(4,5,19,'W2')
    return s
def panel_paper():
    s=Spr(24,26)
    s.rrect(0,0,23,25,4,'O4'); s.rrect(1,1,22,24,3,'W3'); s.rrect(1,1,22,21,3,'W0')
    s.hl(4,19,21,'W2'); s.px(2,20,'W2'); s.px(3,21,'W2'); s.px(21,20,'W2'); s.px(20,21,'W2')
    return s
def button(c, pressed=False):
    base,hi,sh,ln={'yellow':('Y1','Y0','Y2','O4'),'coral':('R1','R0','R2','R4'),'sage':('G1','G0','G2','G4'),'cream':('W1','W0','W3','O4')}[c]
    s=Spr(24,24); dy=2 if pressed else 0; lip=1 if pressed else 3
    s.rrect(0,dy,23,23,4,ln)
    s.rrect(1,dy+1,22,22,3,sh)
    s.rrect(1,dy+1,22,22-lip,3,base)
    s.hl(4,19,dy+1,hi); s.hl(3,5,dy+2,hi); s.px(2,dy+3,hi)
    if not pressed: s.hl(5,18,19,sh if False else base)
    return s
def gauge_frame():
    s=Spr(16,10)
    s.rrect(0,0,15,9,3,'O5'); s.rrect(1,1,14,8,2,'W4'); s.rrect(2,2,13,7,1,'W3'); s.hl(2,13,2,'W4'); s.hl(3,12,8,'W2')
    return s
def gauge_fill(c):
    base,hi,sh={'coral':('R2','R1','R3'),'blue':('B2','B1','B3'),'sage':('G1','G0','G2'),'yellow':('Y1','Y0','Y2')}[c]
    s=Spr(8,6); s.rrect(0,0,7,5,1,base); s.hl(1,6,1,hi); s.hl(1,6,5,sh); s.hl(1,6,0,base); s.vl(7,1,4,sh)
    return s
def bubble():
    s=Spr(24,24); s.rrect(0,0,23,23,5,'O4'); s.rrect(1,1,22,22,4,'W0'); s.hl(5,18,22,'W2'); s.vl(22,5,18,'W2'); s.px(21,20,'W2'); s.px(20,21,'W2'); s.px(21,19,'W2'); s.px(19,21,'W2')
    return s
def bubble_tail():
    return grid(["WWWWWWWWW","oWWWWWWvo",".oWWWWvo.","..oWWvo..","...oWo...","....o...."],{'W':'W0','v':'W2','o':'O4'})
def nameplate():
    s=Spr(32,16)
    s.rrect(0,1,31,15,3,'O5'); s.rrect(1,2,30,14,2,'O3'); s.rrect(1,2,30,12,2,'O1'); s.hl(3,28,2,'O0'); s.hl(3,28,12,'O2')
    for x in (10,22): s.hl(x,x+5,7,'OA')
    for x in (3,27): s.rect(x,6,x+1,7,'O4'); s.px(x,6,'W1')
    return s
def slot():
    s=Spr(28,28); m=s.ellmask(14,14,14,14); s.setm(m,'O4'); s.ell(14,14,13,13,'W3'); s.ell(14,13,13,12.4,'W0')
    f=s.is_('W0'); s.setm(f&~shift(f,-1,-2),'W1')
    return s

piece('panel_wood',panel_wood(),8,8,8,8, content=[6,6,6,6])
piece('panel_paper',panel_paper(),8,8,8,10, content=[5,5,5,7])
for c in ('yellow','coral','sage','cream'):
    piece(f'button_{c}',button(c),8,8,8,10, content=[6,4,6,7], state='normal')
    piece(f'button_{c}_pressed',button(c,True),8,10,8,8, content=[6,6,6,5], state='pressed')
piece('gauge_frame',gauge_frame(),5,4,5,4, content=[2,2,2,2], note='fill area inset 2px; fill height 6')
for c in ('coral','blue','sage','yellow'): piece(f'gauge_fill_{c}',gauge_fill(c),2,0,2,0, note='3-slice horizontal; stretch middle to value')
piece('bubble',bubble(),8,8,8,8, content=[6,5,6,5])
piece('bubble_tail',bubble_tail(),0,0,0,0, note='attach under bubble, overlapping its bottom border by 1px')
piece('nameplate',nameplate(),8,0,8,0, content=[8,3,8,5], note='3-slice horizontal')
piece('slot_round',slot(),0,0,0,0, note='28x28 round icon button base; centre a 16 or 24 icon')

def nine(s, w, h, sl):
    l,t,r,b=sl['left'],sl['top'],sl['right'],sl['bottom']; o=Spr(w,h)
    xs=[(0,l,0,l),(l,s.w-r,l,w-r),(s.w-r,s.w,w-r,w)]; ys=[(0,t,0,t),(t,s.h-b,t,h-b),(s.h-b,s.h,h-b,h)]
    for (sy0,sy1,dy0,dy1) in ys:
        for (sx0,sx1,dx0,dx1) in xs:
            if sx1<=sx0 or sy1<=sy0 or dx1<=dx0 or dy1<=dy0: continue
            src=s.a[sy0:sy1,sx0:sx1]
            iy=(np.arange(dy1-dy0)*(sy1-sy0)//max(1,(dy1-dy0))) if (dy1-dy0)!=(sy1-sy0) else np.arange(sy1-sy0)
            ix=(np.arange(dx1-dx0)*(sx1-sx0)//max(1,(dx1-dx0))) if (dx1-dx0)!=(sx1-sx0) else np.arange(sx1-sx0)
            o.a[dy0:dy1,dx0:dx1]=src[iy][:,ix]
    return o
def gauge(w, frac, c):
    g=nine(PIECES['gauge_frame'],w,10,SLICE['gauge_frame']['slice']); fw=max(4,int((w-4)*frac))
    g.blit(nine(PIECES['gauge_fill_'+c],fw,6,SLICE['gauge_fill_'+c]['slice']),2,2); return g

def label(d,x,y,txt): d.text((x,y),txt,fill=(91,58,44))

if __name__=='__main__':
    # icon sheet: row 0 = 16px, row 1 = 24px, on a 24px column pitch
    n=len(ICONS); sh=Spr(n*24,40); meta={}
    for i,(nm,f) in enumerate(ICONS):
        a=f(16); b=f(24); sh.stamp(a,i*24,0); sh.stamp(b,i*24,16)
        meta[nm+'_16']=[i*24,0,16,16]; meta[nm+'_24']=[i*24,16,24,24]
        a.save(os.path.join(UI,'icons16',nm+'.png')); b.save(os.path.join(UI,'icons24',nm+'.png'))
    sh.save(os.path.join(UI,'icons.png')); json.dump(meta,open(os.path.join(UI,'icons.json'),'w'),indent=1)
    for k,s in PIECES.items(): s.save(os.path.join(UI,k+'.png'))
    json.dump(SLICE,open(os.path.join(UI,'slice.json'),'w'),indent=1)
    # ---------- mock HUD over the room (195x422)
    room=Image.open(os.path.join(PREV,'pixel_room_day_2x.png')).resize((195,422),Image.NEAREST).convert('RGBA')
    m=Spr(195,422); m.a=np.array(room)
    ic=lambda nm,n: dict(ICONS)[nm](n)
    # top: nameplate + currencies + gauges
    m.blit(nine(PIECES['nameplate'],58,16,SLICE['nameplate']['slice']),4,5); m.blit(ic('paw',16),8,4)
    for i,(nm,c) in enumerate((('coin','yellow'),('bone','cream'))):
        x=108+i*43; m.blit(nine(PIECES['panel_paper'],40,16,dict(left=8,top=6,right=8,bottom=8)),x,5); m.blit(ic(nm,16),x-3,4)
    for i,(nm,c,v) in enumerate((('food','coral',.8),('water','blue',.55),('play','yellow',.7),('heart','coral',.9),('sleep','sage',.4))):
        x=4+i*38; m.blit(gauge(26,v,c),x+10,29); m.blit(ic(nm,16),x-1,25)
    # right column round buttons
    for i,nm in enumerate(('settings','photo')):
        m.blit(PIECES['slot_round'],163-i*31,45); m.blit(ic(nm,16),169-i*31,51)
    # speech bubble
    bb=nine(PIECES['bubble'],40,22,SLICE['bubble']['slice']); m.blit(bb,78,262); m.blit(PIECES['bubble_tail'],92,283); m.blit(ic('heart',16),82,265); m.blit(ic('bone',16),98,265)
    # bottom bar
    m.blit(nine(PIECES['panel_wood'],195,50,SLICE['panel_wood']['slice']),0,374)
    for i,(nm,c) in enumerate((('food','yellow'),('play','yellow'),('pet','coral'),('decorate','sage'),('shop','cream'))):
        x=7+i*37; pr=(i==1)
        m.blit(nine(PIECES[f'button_{c}'+('_pressed' if pr else '')],33,36,SLICE[f'button_{c}'+('_pressed' if pr else '')]['slice']),x,381)
        m.blit(ic(nm,24),x+4,385+(2 if pr else 0))
    upscale(m.img().convert('RGB'),4).save(os.path.join(PREV,'pixel_ui_mock.png')); upscale(m.img().convert('RGB'),2).save(os.path.join(PREV,'pixel_ui_mock_2x.png'))
    # ---------- labelled kit preview (4x)
    K=4; Wp,Hp=330,300; c=Spr(Wp,Hp); c.a[:,:]=RGB['W1']
    labels=[]
    for i,(nm,f) in enumerate(ICONS):
        col_,row=i%10,i//10; x=6+col_*32; y=14+row*62
        c.blit(f(16),x+4,y); c.blit(f(24),x,y+20); labels.append((x,y+46,nm))
    y=142; x=6
    for k in ('panel_wood','panel_paper','bubble','nameplate','slot_round','gauge_frame','gauge_fill_coral','gauge_fill_blue','gauge_fill_sage','gauge_fill_yellow','bubble_tail'):
        c.blit(PIECES[k],x,y); labels.append((x,y+30,k.replace('gauge_','g_').replace('panel_','p_'))); x+=PIECES[k].w+12 if PIECES[k].w>20 else 34
    y=186; x=6
    for cc in ('yellow','coral','sage','cream'):
        c.blit(PIECES[f'button_{cc}'],x,y); c.blit(PIECES[f'button_{cc}_pressed'],x+28,y); labels.append((x,y+26,'btn_'+cc+' n/p')); x+=80
    # stretched examples
    y=228
    c.blit(nine(PIECES['panel_wood'],90,44,SLICE['panel_wood']['slice']),6,y); c.blit(nine(PIECES['panel_paper'],70,44,SLICE['panel_paper']['slice']),102,y)
    c.blit(nine(PIECES['button_yellow'],60,26,SLICE['button_yellow']['slice']),14,y+9); c.blit(f:=dict(ICONS)['bone'](16),20,y+12)
    c.blit(gauge(56,.7,'coral'),109,y+8); c.blit(gauge(56,.4,'blue'),109,y+20); c.blit(dict(ICONS)['heart'](16),104-6+0,y+4) if False else None
    bb=nine(PIECES['bubble'],64,30,SLICE['bubble']['slice']); c.blit(bb,180,y); c.blit(PIECES['bubble_tail'],196,y+29); c.blit(dict(ICONS)['food'](24),186,y+3); c.blit(dict(ICONS)['heart'](16),214,y+7)
    c.blit(nine(PIECES['nameplate'],70,16,SLICE['nameplate']['slice']),254,y+4); c.blit(dict(ICONS)['paw'](16),258,y+3)
    labels.append((6,y+48,'9-slice stretched examples'))
    im=upscale(c.img().convert('RGB'),K); d=ImageDraw.Draw(im)
    d.text((8,6),'PIXEL UI KIT  - icons 16px (top) / 24px (bottom), 9-slice pieces - shown at 4x',fill=(91,58,44))
    for (x,y,tx) in labels: d.text((x*K,y*K),tx,fill=(122,74,56))
    im.save(os.path.join(PREV,'pixel_ui_kit.png'))
    print('ui ok',len(ICONS),'icons',len(PIECES),'pieces')
