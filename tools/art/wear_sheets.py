"""👒 옷 아이템 그림 시트 (Codex): 시트마다 아이템 6개 = 4개(1줄 정면·2줄 옆) + 2개(3줄 정면·옆)
  python3 tools/art/wear_sheets.py prompt <시트번호>   → 프롬프트 출력
  python3 tools/art/wear_sheets.py names <시트번호>    → 자르기 이름 (cut_sheet_items.py 순서)
"""
import sys
SHEETS = [
    [('sprout', 'tiny green sprout hair pin with two round leaves'), ('bear_hat', 'brown teddy-bear beanie hat with two round bear ears on top'),
     ('cat_ears', 'cat-ear headband: thin pink band with two pointy cat ears'), ('bunny_ears', 'bunny-ear headband: thin white band with two tall bunny ears with pink insides'),
     ('flower', 'flower crown ring made of small pink, yellow and white flowers with green leaves'), ('straw_hat', 'straw sun hat with a red ribbon band')],
    [('santa', 'red Santa hat with white fluffy trim and a white pompom, tip flopping to the side'), ('pirate', 'black pirate captain tricorn hat with a small white skull and gold trim'),
     ('halo', 'golden glowing angel halo ring floating, with a thin small stand'), ('hw_pumpkin_hat', 'orange pumpkin hat with a green stem and a curly vine'),
     ('hw_witch_hat', 'black witch hat with a purple band and a little orange buckle, pointy bent tip'), ('xm_antlers', 'reindeer antlers headband: brown antlers with tiny red holly berries')],
    [('clover', 'green four-leaf clover hair pin'), ('tr_grad_cap', 'black graduation mortarboard cap with a gold tassel'),
     ('tr_headband', 'red champion sports headband with a gold star emblem in the middle'), ('tr_detective_hat', 'brown checkered detective deerstalker hat'),
     ('bd_party_hat', 'birthday party cone hat with colorful polka dots and a pompom on top'), ('sp_cloud_pin', 'fluffy white cloud hair pin with a tiny rainbow')],
    [('sp_explorer_hat', 'khaki explorer safari hat with a brown band'), ('sp_captain_cap', 'navy blue captain cap with gold anchor badge and black visor'),
     ('sp_propeller_hat', 'rainbow propeller beanie cap with a small red propeller on top'), ('sp_jelly_pin', 'pink jelly paw-print hair pin, glossy and translucent'),
     ('heart_glasses', 'pink heart-shaped glasses'), ('star_glasses', 'yellow star-shaped glasses')],
    [('sunglasses', 'black cool sunglasses with dark lenses'), ('tr_star_shades', 'sparkly gold runway sunglasses with star-shaped corners'),
     ('bib', 'white baby bib with a light blue trim and a tiny bear print, tied around the neck'), ('bell', 'red collar with a big golden jingle bell in front'),
     ('scarf', 'cozy blue knitted scarf wrapped around the neck with fringed ends hanging down'), ('pearl', 'white pearl necklace')],
    [('bowtie', 'red bow tie on a thin collar'), ('medal', 'gold medal on a red-white-blue ribbon around the neck'),
     ('hw_bat_bow', 'black bat-wing shaped bow tie on a thin purple collar'), ('xm_holly', 'green holly leaf necklace with red berries'),
     ('xm_bell', 'green collar with three small golden jingle bells'), ('tr_heart_scarf', 'pink scarf with small red hearts, wrapped around the neck')],
    [('tr_rainbow_medal', 'rainbow-striped medal with a big star on a rainbow ribbon'), ('sp_heart_locket', 'big red heart locket on a gold chain necklace')],
]

PROMPT = """Create ONE image: a sprite sheet of dog accessories for a cute Korean kids' dog-raising game. Match the art style of the attached reference dog exactly: soft hand-painted cartoon, warm colors, clean dark-brown (#4a3330) outline of even thickness, gentle shading, no harsh highlights.
Layout: a {cols} columns x {rows} rows grid on a PURE WHITE (#ffffff) background, every item centered in its own cell with lots of white space around it, items never touching each other or the cell edges, NO grid lines, NO text, NO labels, NO shadows on the ground, NO dog, NO mannequin, NO neck or head shapes. Every item drawn at the same scale as if worn by the reference dog. Items worn around the neck are drawn as if around an invisible neck (just the item).
{rows_text}
Size: 1536x{h}."""

def plan(i):
    items = SHEETS[i]
    if len(items) == 2:
        rows = [f'Row 1: 1) {items[0][1]}, FRONT view (straight from the front, symmetric), 2) the same item SIDE view (exact right-side profile, front of the item pointing RIGHT), 3) {items[1][1]}, FRONT view, 4) the same item SIDE view facing RIGHT.']
        names = [f'{items[0][0]}_f', f'{items[0][0]}_s', f'{items[1][0]}_f', f'{items[1][0]}_s']
        return 4, 1, rows, names
    a, b = items[:4], items[4:]
    rows = ['Row 1 (FRONT view, seen straight from the front, symmetric): ' + ', '.join(f'{k + 1}) {d}' for k, (_, d) in enumerate(a)) + '.',
            'Row 2 (SIDE view, the SAME four items seen exactly from the right side profile, front of the item pointing RIGHT), same order as row 1.',
            f'Row 3: 1) {b[0][1]}, FRONT view, 2) the same item SIDE view facing RIGHT, 3) {b[1][1]}, FRONT view, 4) the same item SIDE view facing RIGHT.']
    names = [f'{n}_f' for n, _ in a] + [f'{n}_s' for n, _ in a] + [f'{b[0][0]}_f', f'{b[0][0]}_s', f'{b[1][0]}_f', f'{b[1][0]}_s']
    return 4, 3, rows, names

if __name__ == '__main__':
    cmd, i = sys.argv[1], int(sys.argv[2])
    cols, rows, text, names = plan(i)
    if cmd == 'prompt': print(PROMPT.format(cols=cols, rows=rows, rows_text='\n'.join(text), h=1152 if rows == 3 else 512))
    elif cmd == 'names': print(cols, rows, ' '.join(names))
    elif cmd == 'count': print(len(SHEETS))
