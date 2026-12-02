"""견종 하나의 전체 시트를 Codex로 만들어요 (코기에서 검증한 것과 같은 시트·같은 동작).

  python3 tools/art/breed_sheets.py <견종폴더> base          # 기준 그림 후보 2장
  python3 tools/art/breed_sheets.py <견종폴더> sheets [이름…]  # 기준 그림(base.png)을 참조로 시트 생성 (6개씩 동시에)

견종폴더/breed.txt : 견종 설명 (영어, 체형·머리·귀·꼬리·털·무늬). 견종 특징이 먼저예요.
"""
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEN = os.path.join(ROOT, "tools/art/codex_gen.sh")
STYLE_REF = os.path.join(ROOT, "docs/art_tests/codex/a_corgi/ref_A_screen_dog.png")
CORGI_REF = os.path.join(ROOT, "docs/art_tests/codex/a_corgi/base_v5.png")
BICHON_REF = os.path.join(ROOT, "docs/art_tests/codex/a_bichon/base.png")

COMMON = ("The attached reference image(s) show the approved main character (character + style reference). Keep EXACTLY the same dog: "
          "same face, eyes, blush, coat color and texture, markings, head shape, ear shape, tail, body proportions, outline style and coloring. "
          "Keep this breed's real features. Same scale as the reference for every figure. Side view facing RIGHT unless stated. "
          "Transparent background (real alpha), no ground shadows, no text, no labels, no motion lines, no props unless stated, "
          "generous spacing so nothing overlaps. Arrange in a clean grid, reading order left-to-right, top-to-bottom.")

SHEETS = {
    "pose_sheet": "POSE SHEET, 2x2: 1) SITTING side view facing right, rear on the ground, front legs straight, happy; 2) LYING DOWN side view facing right, belly on the ground, front paws forward, chin up, relaxed half-closed eyes; 3) FRONT VIEW SITTING, looking straight at the viewer with big curious eyes; 4) FRONT VIEW HEAD TILT, head tilted to one side in curiosity.",
    "turnaround": "CHARACTER TURNAROUND, standing calmly with a gentle smile, five views in one row, same height and ground line: 1) side view facing right, 2) three-quarter front view facing right, 3) front view, 4) three-quarter back view facing away to the right, 5) back view.",
    "head_expressions": "EXPRESSION SHEET of the HEAD ONLY in the same side view facing right as the reference (same size and same head angle in every cell, neck cut off cleanly at the same place), 6 heads in a 3x2 grid: 1) neutral, eyes open, closed-mouth smile; 2) blink, eyes fully closed relaxed; 3) happy, eyes closed in upward arcs, open smile with small tongue, stronger blush; 4) sleepy, half-closed droopy eyes; 5) surprised, wide eyes, small 'o' mouth; 6) sad, eyebrows up, eyes looking down, small frown.",
    "head_front": "EXPRESSION SHEET of the HEAD ONLY in FRONT VIEW (facing the viewer, same size and angle in every cell, neck cut off cleanly at the same place), 6 heads in a 3x2 grid: 1) neutral smile, eyes open; 2) blink; 3) happy, eyes closed in arcs, open smile with small tongue, stronger blush; 4) sleepy; 5) surprised, small 'o' mouth; 6) sad, eyebrows up, small frown.",
    "walk_sheet": "WALK CYCLE sprite sheet: 6 frames in one horizontal row, side view facing right, same scale and same ground line, evenly spaced. Natural trot for this breed: diagonal leg pairs alternate, body bobs slightly, fur and tail bounce a little. Must loop smoothly.",
    "walk_front": "WALK CYCLE of the dog walking TOWARD the viewer (front view), 6 frames in one row, same scale and ground line, evenly spaced, legs alternate, head bobs slightly, happy face. Must loop smoothly.",
    "walk_back": "WALK CYCLE of the dog walking AWAY from the viewer (back view: we see the back, rear and tail), 6 frames in one row, same scale and ground line, evenly spaced, legs alternate, rear and tail wiggle a little. Must loop smoothly.",
    "petted": "Three BEING-PETTED reaction poses (do NOT draw the hand), one row: 1) side view facing right, standing, head raised and pushed upward into a hand, eyes closed in blissful happy arcs, big smile, stronger blush, tail wagging; 2) same but leaning further, mouth open with small tongue, one front paw slightly lifted; 3) BELLY UP: lying on its back with all four paws in the air, wiggling happily, eyes closed happy, tongue out.",
    "k_care": "CARE & WALK sheet, 2 rows x 4: 1) EATING A: standing, head lowered all the way down to bowl height (no bowl drawn); 2) EATING B: same, munching, eyes happily closed; 3) DRINKING A: head down, small pink tongue out lapping; 4) DRINKING B: same, tongue curled back; 5) SNIFFING A: walking slowly with nose to the ground, curious; 6) SNIFFING B: other legs forward, nose twitching; 7) DIGGING A: front down, rear up, one front paw scooping the ground; 8) DIGGING B: the other front paw scooping, excited face.",
    "k_rest": "REST sheet, 2 rows x 3: 1) SLEEPING CURLED A: curled into a cozy donut, eyes closed, breathing in; 2) SLEEPING CURLED B: same, breathing out, tiny smile; 3) YAWNING: sitting, mouth wide open, eyes squeezed shut; 4) MORNING STRETCH: front legs stretched far forward and low, rear up, eyes closed contentedly; 5) LYING ON SIDE: relaxed, flat on its side with legs out, eyes half closed; 6) SCRATCHING EAR: sitting, scratching the side of the head with a hind leg, eyes squinting happily.",
    "k_tricks1": "TRICKS sheet 1, 2 rows x 4: 1) GIVE PAW: sitting, one front paw raised forward at chest height; 2) HIGH FIVE: sitting, one front paw raised high, happy open mouth; 3) WAVE A: sitting, paw raised waving to one side; 4) WAVE B: paw to the other side; 5) BEG: sitting up on its rear with both front paws tucked at the chest, pleading eyes; 6) STAND ON HIND LEGS: upright on hind legs, front paws up, balancing; 7) DANCE A: on hind legs leaning left, front paws up, joyful; 8) DANCE B: on hind legs leaning right.",
    "k_tricks2": "TRICKS sheet 2, 2 rows x 4: 1) PLAY DEAD: lying on its side, legs stiff and straight out, eyes closed, tongue out a little (cute); 2) ROLL OVER step 1: lying on the belly starting to tip; 3) ROLL OVER step 2: on its side mid-roll; 4) ROLL OVER step 3: on its back, paws up; 5) ROLL OVER step 4: on the other side coming back up; 6) HIDE FACE (shy): lying down, both front paws covering the eyes, blushing; 7) HOWL / SING: sitting, head up to the sky, mouth in a small round 'o', eyes closed; 8) PROUD SIT: sitting tall, chest out, eyes closed, smug happy smile.",
    "k_play": "PLAY sheet, 2 rows x 4: 1) PLAY BOW: front down on the elbows, rear up high, eager; 2) TUG OF WAR A: leaning back hard, mouth clenched as if holding a rope (no rope drawn); 3) TUG OF WAR B: head shaking to the side; 4) CARRYING IN MOUTH: standing proudly, jaw slightly open in a holding shape (no toy drawn); 5) CATCH IN THE AIR: leaping up, mouth wide open (no frisbee drawn), front paws up; 6) STARTLED: jumping back in surprise, all paws off the ground, wide eyes; 7) BEGGING FOR TREAT (front view): sitting facing the viewer, looking up with sparkling hopeful eyes; 8) CATCHING TREAT (front view): sitting facing the viewer, mouth wide open looking up.",
    "k_bath": "BATH sheet, one row of 5, all FRONT VIEW: 1) SHAKE A: shaking off water, head and body twisted left, fur flying, eyes squeezed shut; 2) SHAKE B: twisted right; 3) SHAKE C: fully fluffed-up puffball after shaking, surprised blinking face; 4) WET & SAD: sitting, fur flattened and dripping wet, pouting; 5) TOWEL: sitting wrapped in a small fluffy mint towel over the head and back, cozy happy face (towel allowed).",
    "run_cycle": "RUN CYCLE for an endless-runner game: 6 frames in one row, same scale and ground line, evenly spaced. A fast, joyful gallop: body stretches and gathers, legs reach and push, fur and tail flowing back, mouth open happy with small tongue. Must loop smoothly.",
    "run_jump": "JUMP sequence for an endless-runner game, one row, same scale, evenly spaced: 1) takeoff crouch; 2) launching upward, front paws up, body diagonal; 3) peak: tucked into a cute round ball shape, eyes happy; 4) falling, paws reaching down; 5) landing squash; 6) DOUBLE-JUMP ball: curled into a tight round ball (to be spun), eyes closed happy.",
    "run_actions": "ACTION sheet for an endless-runner game, 2 rows x 4: 1) SLIDE A: belly sliding flat, front paws stretched far forward, excited; 2) SLIDE B: slight variation for a 2-frame loop; 3) HURT: bumped and recoiling backward, dizzy swirl eyes, small 'o' mouth; 4) FALLING INTO A HOLE: flailing legs in the air, surprised; 5) READY: crouched at the start line, rear up and front down, eager; 6) GAME OVER: lying flat on the belly, dizzy swirl eyes; 7) CHEER: jumping for joy with all paws off the ground; 8) CATCH: running with mouth wide open to catch a treat (no treat drawn).",
}
# 기준 그림을 고친 것들 (같은 캔버스·위치 유지)
EDITS = {
    "body_only": "EDIT the attached image (edit target). Keep EVERYTHING identical — same canvas size, same position, same scale, same colors and outlines — except: remove the head (including ears and head fluff) and the tail. Where the head joined, finish the neck and chest fluff naturally with a clean rounded top edge and outline, as if the head is a separate piece placed on top. Where the tail was, finish the rear naturally. Transparent background (real alpha), no text.",
    "tail_only": "EDIT the attached image (edit target). Keep the same canvas size, position and scale, but remove EVERYTHING except the tail: only the tail remains, drawn complete with its full outline including the part that normally joins the body. Transparent background (real alpha), no text.",
}


def run(folder, name, prompt, refs):
    r = subprocess.run([GEN, folder, name, prompt, *refs], capture_output=True, text=True)
    print(name, (r.stdout.strip().splitlines() or ["?"])[-1])


def main():
    folder = os.path.abspath(sys.argv[1])
    mode = sys.argv[2]
    breed = open(os.path.join(folder, "breed.txt")).read().strip()
    if mode == "base":
        p = (f"Character: {breed}\n\nPose: full body, side view (slight three-quarter) facing RIGHT, standing calmly on all four legs with all legs visible, "
             "gentle happy closed-mouth smile, eyes open. No collar or accessories. Centered, large in frame with margin. Transparent background (real alpha), no ground shadow, no text.\n\n"
             "Cuteness: extremely cute and lovable like a plush toy; big round eyes with one white highlight (dark eyes unless the breed description says otherwise); a clear, readable face; soft pink blush. "
             "Colors: accurate breed colors; white fur must be pure white with very light COOL gray shadows (never yellow or cream unless the breed is cream).\n\n"
             "Style: match the art style of the attached reference images (warm brown outlines, clean flat colors with soft shading, friendly face) — the corgi and bichon are only STYLE references, "
             "do not copy their breed features; keep this breed's real features first.")
        with ThreadPoolExecutor(2) as ex:
            for n in ("base_v1", "base_v2"):
                ex.submit(run, folder, n, p, [STYLE_REF, CORGI_REF, BICHON_REF])
        return
    base = os.path.join(folder, "base.png")
    names = sys.argv[3:] or list(SHEETS) + list(EDITS)
    jobs = []
    for n in names:
        if n in EDITS:
            jobs.append((n, EDITS[n], [base]))
        else:
            jobs.append((n, f"Character: {breed}\n\n{COMMON}\n\n{SHEETS[n]}", [base]))
    with ThreadPoolExecutor(6) as ex:
        for j in jobs:
            ex.submit(run, folder, *j)


if __name__ == "__main__":
    main()
