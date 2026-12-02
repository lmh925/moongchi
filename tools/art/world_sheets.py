"""강아지 말고 게임 세계 그림을 Codex로 만들어요 (A안: 간결하고 귀여운 손그림).

  python3 tools/art/world_sheets.py list            # 만들 목록 보기
  python3 tools/art/world_sheets.py all             # 아직 없는 것 전부 (6개씩 동시에)
  python3 tools/art/world_sheets.py run_meadow_far room_day …   # 골라서

결과: docs/art_tests/codex/world/<이름>.png (+ 실행 기록 .jsonl)
스타일 참조: 사용자가 고른 A 화면, 기준 코기 (그림체만 참조, 내용은 각 프롬프트대로)
"""
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEN = os.path.join(ROOT, "tools/art/codex_gen.sh")
OUT = os.path.join(ROOT, "docs/art_tests/codex/world")
A_SCREEN = os.path.join(ROOT, "docs/art_tests/codex/styles/A_screen.webp")
CORGI = os.path.join(ROOT, "docs/art_tests/codex/a_corgi/base_v5.png")

STYLE = ("STYLE: match the attached reference images exactly — the same simple, charming hand-drawn 2D game art: warm brown outlines with "
         "consistent weight, bright warm colors, clean flat coloring with soft shading, cozy and cute, readable on a phone. "
         "The corgi image is only a style reference; do not draw any dog unless asked. No text, no letters, no numbers, no watermark.")

RUN_COMMON = ("This is art for a cute side-scrolling endless-runner minigame where a puppy runs to the right. Side view (flat, no perspective). ")

MAPS = {
    "meadow": ("Green Meadow", "rolling green hills, small round trees, flower fields, a few fluffy clouds, a tiny farmhouse far away",
               "low bushes, wildflowers and a light wooden fence", "bright green grass on top of warm brown soil with small pebbles",
               "a red fire hydrant", "a bone-shaped golden coin"),
    "beach": ("Sunny Beach", "turquoise sea with gentle waves, a distant island with palm trees, sailboat, seagulls, bright sky",
              "palm trees, beach umbrellas and seashells along the shore", "pale golden sand with tiny shells and wet sand edge",
              "a sandcastle with a little red flag", "a pink seashell coin"),
    "snow": ("Snowflake Village", "snowy mountains, pine trees with snow, cozy cottages with warm windows, gentle falling snow",
             "snowy pine shrubs, a small snowy fence and lanterns", "fluffy white snow on top of icy blue ground",
             "a snowman with a red scarf", "a sparkly snowflake coin"),
    "candy": ("Candy Land", "pastel cotton-candy hills, lollipop trees, gumdrop houses, a chocolate river far away, rainbow",
              "giant lollipops, candy canes and gummy bushes", "pink frosting on top of cookie-crumb ground with sprinkles",
              "a cupcake with a cherry", "a wrapped candy coin"),
}

SHEETS = {}
for key, (name, far, near, ground, low, coin) in MAPS.items():
    SHEETS[f"run_{key}_far"] = (RUN_COMMON + f"Map: {name}. Create the FAR BACKGROUND layer: a wide horizontal panorama (about 3:1) with sky and far scenery "
                                f"({far}). Soft, slightly hazy and lower contrast so foreground objects stand out. No ground strip at the bottom edge, "
                                "no characters, no obstacles. The left and right edges must continue seamlessly so it can loop horizontally. Opaque image.", "16:9")
    SHEETS[f"run_{key}_near"] = (RUN_COMMON + f"Map: {name}. Create the NEAR SCENERY layer: a wide horizontal strip (about 4:1) of {near}, standing on an invisible "
                                 "baseline at the bottom edge, spaced out with gaps. Transparent background (real alpha) everywhere above and between them. "
                                 "Must loop seamlessly left-right.", "16:9")
    SHEETS[f"run_{key}_ground"] = (RUN_COMMON + f"Map: {name}. Create the GROUND strip: a wide horizontal side-view strip (about 6:1) of {ground}. "
                                   "Flat top edge, fills to the bottom, simple and clean so the puppy and obstacles read clearly. Must tile seamlessly left-right. Opaque.", "16:9")
    SHEETS[f"run_{key}_objects"] = (RUN_COMMON + f"Map: {name}. Create an OBJECT SHEET, separate items in a clean grid with spacing, transparent background (real alpha), "
                                    f"side view, all at a consistent game scale: 1) {low} (a low obstacle to jump over); 2) a stack of three big toy blocks in bright "
                                    "map-matching colors with star marks (tall obstacle); 3) a stack of two cardboard crates; 4) a clothesline between two short posts "
                                    "with a sock, a shirt and a striped towel hanging (the puppy slides under it); 5) a cute round bird flying with wings up; "
                                    "6) the same bird with wings down; 7) a floating platform piece made of " + ground + " (wide, flat top); "
                                    f"8) {coin} (small collectible); 9) the dark rim of a hole in the ground seen from the side (left edge piece); 10) its right edge piece.", "3:2")
SHEETS["run_items"] = (RUN_COMMON + "Create a COMMON ITEM SHEET, separate icons in a grid with spacing, transparent background (real alpha), each about the same size: "
                       "1) a big shiny gold star (bonus), 2) a pink heart (stamina up), 3) a stamina drink bottle with a bone label (start booster), "
                       "4) a red horseshoe magnet with sparkles, 5) a small cute rocket (dash), 6) a fire flame with a smiling face (fever), "
                       "7) a pair of white angel wings (continue), 8) a shield with a paw print, 9) a dust puff cloud, 10) a sparkle burst, "
                       "11) a round pink JUMP button with an up arrow and a paw (no text), 12) a round blue SLIDE button with a down arrow and a paw (no text).", "3:2")
SHEETS["run_finish"] = (RUN_COMMON + "Create the FINISH LINE set, transparent background (real alpha): 1) a cheerful finish gate arch made of two posts with a "
                        "checkered banner and bunting flags (no text), 2) the same gate's checkered ground stripe, 3) a small checkered flag on a pole, "
                        "4) confetti pieces and party streamers (a few loose pieces).", "3:2")
# 집 방 (세로 화면, 강아지가 놓일 가운데 바닥을 비움). 꾸미기를 위해 가구는 따로
SHEETS["room_day"] = ("Create the HOME ROOM BACKGROUND for a cozy mobile puppy-raising game, vertical 9:16, empty room only. CAMERA: straight-on FRONT view with "
                      "simple ONE-POINT perspective, the viewer faces the back wall squarely. The back wall is a flat rectangle filling the upper ~45% with a "
                      "soft wallpaper pattern and a baseboard running perfectly horizontal. ONE window sits IN THE MIDDLE of the back wall, facing the viewer as a "
                      "flat rectangle (not angled, not on a side wall), with curtains on both sides, showing a sunny sky and garden. Wooden floor in the lower "
                      "~55%: floorboards run from the viewer toward the back wall, converging gently to the center; no diagonal boards. No side walls, or only "
                      "very thin symmetric side wall edges. A little warm sunlight patch on the floor below the window. NO furniture, NO rug, NO characters, NO UI "
                      "— the room will be decorated with separate front-facing furniture sprites. Leave the floor open. Everything in the image must share this "
                      "one front-facing viewpoint.", "9:16")
SHEETS["room_night"] = ("EDIT the attached room background (edit target): keep everything identical (same layout, wall, window, floor) but make it a cozy "
                        "NIGHT scene: dark blue starry sky with a moon in the window, room lit by warm lamp-like light, softer shadows. No furniture, no characters.", "9:16")
SHEETS["furniture_1"] = ("Create a FURNITURE SHEET for decorating the puppy's room, separate items in a grid with spacing, transparent background (real alpha), "
                         "all in the same three-quarter top-down view matching a room with a wooden floor, consistent scale: 1) a round woven dog bed with "
                         "a cushion, 2) a food bowl and a water bowl pair, 3) a low wooden toy shelf with toys, 4) a potted plant, 5) a round soft rug, "
                         "6) a small sofa, 7) a standing lamp, 8) a toy box with a ball and a rope toy.", "3:2")
SHEETS["furniture_2"] = ("Create a second FURNITURE SHEET (same view, scale and style), separate items, transparent background (real alpha): 1) a round wall "
                         "clock, 2) a framed picture of a paw print, 3) a wall shelf with small decorations, 4) a cozy armchair, 5) a small side table with "
                         "a vase of flowers, 6) a dog house (indoor, cute), 7) a bookshelf, 8) a cushion pile.", "3:2")
# 핵심 UI
SHEETS["ui_icons_1"] = ("Create a GAME UI ICON SHEET, 16 round-cornered square icons in a 4x4 grid, each centered with spacing, transparent background (real alpha), "
                        "consistent size and style, no text: 1) bone coin, 2) pink heart gem, 3) food bowl (feed), 4) brush (groom), 5) open hand with heart (pet), "
                        "6) ball (play), 7) bathtub with bubbles (bath), 8) moon and Zz (sleep), 9) treat cookie, 10) camera (photo), 11) gift box (event), "
                        "12) envelope (mail), 13) gear (settings), 14) checklist clipboard (missions), 15) shopping bag (shop), 16) paw print (care menu).", "1:1")
SHEETS["ui_icons_2"] = ("Create a second GAME UI ICON SHEET (same size and style as a set), 16 icons in a 4x4 grid, transparent background (real alpha), no text: "
                        "1) village map, 2) house (home), 3) wardrobe hanger (decorate), 4) game controller (minigames), 5) diary book (diary), 6) trophy, "
                        "7) star badge, 8) school cap (training), 9) speech bubble (chat), 10) two puppies (friends), 11) calendar, 12) sound speaker, "
                        "13) music note, 14) lock, 15) green check mark, 16) close X button.", "1:1")
SHEETS["ui_panels"] = ("Create a GAME UI KIT SHEET, transparent background (real alpha), no text: 1) a large rounded cream panel with a warm brown outline "
                       "and soft shadow (for dialogs), 2) a wide rounded wooden header bar, 3) a pill-shaped pink primary button, 4) a pill-shaped cream "
                       "secondary button, 5) a round icon button base, 6) a horizontal progress bar frame and its pink fill, 7) a small red notification "
                       "dot badge, 8) a speech bubble with a tail, 9) a thought bubble, 10) a bottom-sheet panel top edge with a grab handle.", "3:2")


def run(name, prompt, size):
    os.makedirs(OUT, exist_ok=True)
    refs = [os.path.join(OUT, "_ref_A_screen.png"), CORGI]
    if name == "room_night":
        refs = [os.path.join(OUT, "room_day.png")]
    full = f"Generate exactly one image, aspect ratio {size}.\n\n{prompt}\n\n{STYLE}"
    r = subprocess.run([GEN, OUT, name, full, *refs], capture_output=True, text=True)
    print(name, (r.stdout.strip().splitlines() or ["?"])[-1], flush=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    ref = os.path.join(OUT, "_ref_A_screen.png")
    if not os.path.exists(ref):
        Image.open(A_SCREEN).convert("RGB").save(ref)
    arg = sys.argv[1:] or ["list"]
    if arg == ["list"]:
        for k in SHEETS:
            print(k, "✅" if os.path.exists(os.path.join(OUT, k + ".png")) else "")
        return
    names = [k for k in SHEETS if not os.path.exists(os.path.join(OUT, k + ".png"))] if arg == ["all"] else arg
    first = [n for n in names if n != "room_night"]
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(lambda n: run(n, *SHEETS[n]), first))
    if "room_night" in names and os.path.exists(os.path.join(OUT, "room_day.png")):
        run("room_night", *SHEETS["room_night"])


if __name__ == "__main__":
    main()
