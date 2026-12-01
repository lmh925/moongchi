"""Builds every room PNG + manifest + composed previews + catalogue.  python3 build.py [--dog]"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pxlib import *
import assets_bg as bg, assets_furn as fu, assets_light as li
from PIL import Image, ImageDraw

ROOM = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
PREV = os.path.normpath(os.path.join(ROOM,'..','..','preview'))
W,H,FY = 195,422,245
ITEMS=[]; SPR={}
def add(id, spr, x, y, layer, depth, name, material=None, night=None, overlay=False, variants=None, **meta):
    SPR[id+'.png']=spr
    it=dict(id=id, layer=layer, file=id+'.png', night=None, x=x, y=y, w=spr.w, h=spr.h, depth=depth, overlay=overlay, variants={},
            meta=dict(name=name, material=material, pivot=[spr.w//2, spr.h-1], footprint=None, collide=False, interact=None, placeable=None))
    if night is not None:
        SPR[id+'_night.png']=night; it['night']=id+'_night.png'
    for k,v in (variants or {}).items():
        SPR[f'{id}_{k}.png']=v; it['variants'][k]=f'{id}_{k}.png'
    it['meta'].update(meta); ITEMS.append(it); return it
def shadow(id, spr, x, y, of, name='그림자'):
    add(id, spr, x, y, 'shadow', 0, name, 'shadow', overlay=True, of=of, blend='normal', alpha='flat')

# ---------------- backgrounds
add('outside', bg.outside(), 23,79,'outside',-1,'창밖 풍경','paint', night=bg.outside(True))
clip=[25,80,85,105]
add('cloud_a', bg.cloud(0), 30,88,'outside',-1,'구름 A','paint', night=bg.cloud(0,True), clip=clip, drift={'axis':'x','speed_px_s':1.5,'wrap':[0,112]})
add('cloud_b', bg.cloud(1), 74,99,'outside',-1,'구름 B','paint', night=bg.cloud(1,True), clip=clip, drift={'axis':'x','speed_px_s':1.0,'wrap':[0,112]})
add('wall', bg.wall('a'), 0,0,'wall',-1,'벽지','wallpaper', variants={'sage':bg.wall('b'),'stripe':bg.wall('c')}, swappable=True, window_cutout=[25,80,85,105],
    note='opaque; game must draw outside/clouds AFTER wall clipped to window_cutout, or use wall with cutout (file wall*.png already has the cutout punched)')
add('crown', bg.crown(), 0,0,'wall',-1,'천장 몰딩','painted wood')
add('wainscot', bg.wainscot(), 0,199,'wall',-1,'징두리 판벽 + 걸레받이','painted wood')
add('floor', bg.floor_wood(), 0,FY,'floor',-1,'허니 원목 마루','wood', variants={'tile':bg.floor_tile()}, swappable=True)
add('sh_baseboard', li.strip(W,2), 0,FY,'shadow',-1,'걸레받이 접지 그림자','shadow', overlay=True, of='wainscot', blend='normal', alpha='flat')
# ---------------- window group
win=bg.window()
add('sh_window', li.wall_shadow(win,2,3), 17,75,'shadow',-1,'창틀 그림자','shadow', overlay=True, of='window', blend='normal', alpha='flat')
add('glass', bg.glass(), 25,80,'window',-1,'유리 하이라이트','glass', overlay=True, blend='normal', alpha='flat')
add('window', win, 17,75,'window',-1,'창문 틀','wood', interact='window')
rod=bg.curtain_rod(); cl=bg.curtain('L'); cr=bg.curtain('R')
add('sh_curtain_l', li.wall_shadow(cl,2,2), 10,67,'shadow',-1,'커튼 그림자','shadow', overlay=True, of='curtain_l', blend='normal', alpha='flat')
add('sh_curtain_r', li.wall_shadow(cr,3,2), 95,67,'shadow',-1,'커튼 그림자','shadow', overlay=True, of='curtain_r', blend='normal', alpha='flat')
add('curtain_rod', rod, 7,64,'window',-1,'커튼 봉','wood')
add('curtain_l', cl, 10,67,'window',-1,'커튼 (왼쪽)','fabric')
add('curtain_r', cr, 95,67,'window',-1,'커튼 (오른쪽)','fabric')
# ---------------- wall decor
def decor(id,spr,x,y,name,mat,**kw):
    add('sh_'+id, li.wall_shadow(spr,2,2), x,y,'shadow',-1,name+' 그림자','shadow', overlay=True, of=id, blend='normal', alpha='flat')
    add(id,spr,x,y,'decor',-1,name,mat,placeable='wall',**kw)
decor('frame', fu.frame(), 129,76,'액자','wood')
decor('clock', fu.clock(), 163,82,'벽시계','wood')
decor('shelf', fu.shelf(), 124,124,'벽 선반','wood')
add('books', fu.books(), 153,107,'decor',-1,'책','paper', placeable='shelf')
add('plant_trail', fu.plant_trail(), 127,111,'decor',-1,'늘어지는 화분','leaf', placeable='shelf')
# ---------------- floor decals
add('light_day', li.shaft('Y0',74), 38,247,'light',-1,'낮 창문 빛 (바닥)','light', overlay=True, blend='normal', alpha='flat+dither', when='day',
    note='floor decal: paint after floor, before rug/shadows/furniture')
add('light_moon', li.shaft('B1',30), 38,247,'light',-1,'밤 달빛 (바닥)','light', overlay=True, blend='normal', alpha='flat+dither', when='night')
add('rug', fu.rug('a'), 36,302,'floor',-1,'러그','fabric', variants={'blue':fu.rug('b')}, interact='rug', placeable='floor', footprint={'cx':97,'cy':330,'rx':61,'ry':27})
# ---------------- furniture (y-sorted with the dog by depth)
def furn(id,spr,x,y,name,mat,sh=None,layer='furniture',depth=None,**kw):
    d = y+spr.h-1 if depth is None else depth
    if kw.pop('wallsh',False):
        add('shw_'+id, li.wall_shadow(spr,3,1,clip_h=FY-y), x,y,'shadow',-1,name+' 벽 그림자','shadow', overlay=True, of=id, blend='normal', alpha='flat')
    if sh is not None:
        ss,(sx,sy)=sh; shadow('sh_'+id, ss, sx, sy, id, name+' 그림자')
    add(id,spr,x,y,layer,d,name,mat,**kw)
lamp=fu.lamp(); sofa=fu.sofa(); tb=fu.side_table(); pb=fu.plant_big()
furn('plant_big', pb, 3,195,'큰 화분','leaf', wallsh=True, sh=(li.floor_shadow(13),(15,266)), collide=True, placeable='floor', footprint={'x':13,'y':268,'w':20,'h':7})
furn('side_table', tb, 50,237,'협탁','wood', wallsh=True, sh=(li.floor_shadow(15),(54,263)), collide=True, placeable='floor', footprint={'x':52,'y':264,'w':28,'h':9})
furn('plant_small', fu.plant_small(), 58,227,'작은 화분','leaf', depth=273, placeable='surface')
furn('lamp', lamp, 168,149,'플로어 스탠드','metal+fabric', wallsh=True, sh=(li.floor_shadow(11),(173,266)), night=fu.lamp(True), collide=True, placeable='floor', footprint={'x':172,'y':266,'w':18,'h':8})
furn('sofa', sofa, 87,215,'소파','fabric', wallsh=True, sh=(li.box_shadow(80,9,4),(90,272)), collide=True, interact='sofa', placeable='floor', footprint={'x':87,'y':268,'w':80,'h':11}, seat_y=255)
bedf=fu.bed('front'); bedfull=fu.bed()
furn('bed', bedfull, 5,279,'강아지 침대','fabric', sh=(li.floor_shadow(40,16),(8,291)), depth=296, interact='bed', placeable='floor', footprint={'cx':44,'cy':300,'rx':38,'ry':17},
     note='depth = back rim; draw bed_front above the dog when it lies in the bed')
add('bed_front', bedf, 5,279,'fg',321,'침대 앞 테두리','fabric', part_of='bed')
furn('bone', fu.bone(), 113,293,'뼈다귀 장난감','rubber', sh=(li.floor_shadow(8,2.5),(115,299)), layer='interactive', interact='bone', placeable='floor')
furn('plush', fu.plush(), 168,284,'곰 인형','plush', sh=(li.floor_shadow(8,3),(171,298)), layer='interactive', interact='plush', placeable='floor')
furn('bowl_food', fu.bowl('food'), 134,356,'밥그릇','ceramic', sh=(li.floor_shadow(12,4.5),(138,363)), layer='interactive', interact='bowl', placeable='floor')
furn('bowl_water', fu.bowl('water'), 162,359,'물그릇','ceramic', sh=(li.floor_shadow(12,4.5),(166,366)), layer='interactive', interact='water', placeable='floor')
furn('ball', fu.ball(), 28,342,'공','rubber', sh=(li.floor_shadow(6,2.5),(31,351)), layer='interactive', interact='ball', placeable='floor')
# ---------------- light
pool,(px_,py_)=li.lamp_pool()
add('light_night', li.night_overlay((25,80,109,184)), 0,0,'light',9999,'밤 어둠 오버레이','light', overlay=True, blend='normal', alpha='stepped+dither', when='night')
add('light_lamp', pool, px_,py_,'light',9999,'스탠드 불빛','light', overlay=True, blend='normal', alpha='stepped+dither', when='night')

# punch window cutout into wall variants so outside can simply sit underneath
for k in ('sofa.png','bed.png','bed_front.png','plant_big.png','plant_small.png','bowl_food.png','bowl_water.png','side_table.png','lamp.png','lamp_night.png','curtain_l.png','curtain_r.png','clock.png'):
    clean(SPR[k], keep=('W0',))
for k in ('wall.png','wall_sage.png','wall_stripe.png'):
    SPR[k].a[80:185,25:110]=0
# paint order: outside first, then wall
order={'outside':0,'wall':1,'window':2,'floor':3}
manifest=dict(size=[W,H], scale=2, floor_y=FY, squash=0.45, light='upper-left key; shadows lower-right',
    walk=dict(x0=10,x1=185,y0=284,y1=380),
    interact=dict(bed=dict(x=44,y=302),bowl=dict(x=132,y=372),water=dict(x=160,y=376),ball=dict(x=34,y=356),rug=dict(x=97,y=332),sofa=dict(x=127,y=282),window=dict(x=67,y=284),
                  bone=dict(x=121,y=302),plush=dict(x=160,y=302)),
    hud_safe=dict(top=48,bottom=55),
    palette='palette.json',
    notes=['items are in paint order for a static room; items with depth>=0 are y-sorted against the dog by depth (ground-contact y)',
           'overlay:true = semi-transparent PNG (flat alpha / ordered dither) — shadows, glass and light layers only; everything else is 1-bit alpha',
           'night: use item.night file when set, skip when=="day" items, draw when=="night" items; light_night/light_lamp go above the dog',
           'variants: alternate skins with identical size/anchor'],
    items=ITEMS)

def compose(night=False, dog=False, variant=None):
    c=Spr(W,H)
    for it in ITEMS:
        when=it['meta'].get('when')
        if when=='day' and night: continue
        if when=='night' and not night: continue
        f=it['file']
        if night and it['night']: f=it['night']
        if variant and it['id'] in variant: f=it['variants'][variant[it['id']]]
        c.blit(SPR[f],it['x'],it['y'])
        if dog and it['id']=='rug':
            d=Spr(48,38); d.a[:,:]=(200,120,70,255); c.blit(li.floor_shadow(22,5),78,333-4); c.blit(d,78,333-37)
    return c

if __name__=='__main__':
    for f,s in SPR.items(): s.save(os.path.join(ROOM,f))
    write_palette(os.path.join(ROOM,'palette.json'))
    json.dump(manifest, open(os.path.join(ROOM,'manifest.json'),'w'), ensure_ascii=False, indent=1, default=int)
    dog='--dog' in sys.argv
    for nm,night in (('day',False),('night',True)):
        c=compose(night,dog).img().convert('RGB')
        upscale(c,4).save(os.path.join(PREV,f'pixel_room_{nm}.png')); upscale(c,2).save(os.path.join(PREV,f'pixel_room_{nm}_2x.png'))
    v=compose(False,False,{'wall':'sage','floor':'tile','rug':'blue'}).img().convert('RGB'); upscale(v,4).save(os.path.join(PREV,'pixel_room_variant.png'))
    # catalogue: every PNG standalone at 4x, labelled
    K=4; skip=('light_night.png',)
    names=[f for f in SPR if f not in skip]
    big=['wall.png','wall_sage.png','wall_stripe.png','floor.png','floor_tile.png']
    cells=[]; 
    for f in names:
        s=SPR[f]
        if f in big or s.w>130: 
            n=Spr(min(s.w,96),min(s.h,64)); n.a=s.a[:n.h,:n.w].copy(); s=n; f=f+' (crop)'
        cells.append((f,s))
    cells.sort(key=lambda c:(c[1].h>70, c[1].h))
    Wc=470; x=4; y=14; rowh=0; pos=[]
    for f,s in cells:
        cw=max(s.w, int(len(f)*6.2/K)+2)
        if x+cw>Wc: x=4; y+=rowh+12; rowh=0
        pos.append((f,s,x,y)); x+=cw+6; rowh=max(rowh,s.h)
    Hc=y+rowh+14
    c=Spr(Wc,Hc); c.a[:,:]=(214,196,178,255)
    for f,s,x,y in pos:
        # checker backdrop so transparency / overlays read
        bgc=Spr(s.w,s.h); yy,xx=np.mgrid[0:s.h,0:s.w]; bgc.a[:,:]=RGB['W1']; bgc.a[((xx//4+yy//4)%2)==0]=RGB['W2']
        c.blit(bgc,x,y); c.blit(s,x,y)
    im=upscale(c.img().convert('RGB'),K); d=ImageDraw.Draw(im)
    d.text((8,8),'PIXEL ROOM ASSETS - each PNG standalone at 4x (overlays shown on checker; light_night omitted: full-screen)',fill=(91,58,44))
    for f,s,x,y in pos: d.text((x*K,(y+s.h)*K+3),f.replace('.png',''),fill=(91,58,44))
    im.save(os.path.join(PREV,'pixel_env_assets.png'))
    print(len(SPR),'pngs', len(ITEMS),'items')
