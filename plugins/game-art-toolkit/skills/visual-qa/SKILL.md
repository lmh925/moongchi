---
name: visual-qa
description: Review rendered game art critically and independently — blind species/breed identification, appeal, anatomy, silhouette, colour and light, perspective, style consistency, animation frame review, pixel lint, before/after comparison, structured scoring with concrete fixes. Use for 그래픽 검수, 품질 평가, art critique, blind tests, or before declaring any asset done.
---

# Visual QA

You judge **pixels on screen**, not intentions. Review only from rendered images (and playback frames); do not read the author's reasoning first.

## Two separate tracks — never mix them
**A. Objective checks (tools, pass/fail)**
- Pixel sprites: `px.py lint file.png --cell WxH --max-colors N` → colour count, semi-transparent pixels, orphans, jaggies, banding, light bias, frame bleed, baseline range.
- Sheets: equal cell size, constant ground line/pivot, no clipped frames, padding.
- Screens: integer scale for pixel art, no blurry filtering, text contrast, touch target sizes, safe areas.
- Consistency: palette subset of master palette (`px.py palette`), same outline colour, same eye sizes across cast (measure).
**B. Subjective evaluation (eyes, scored with evidence)** — appeal, readability, craft. Tools cannot answer these; say so.

## Blind tests (characters)
Receive the image with no label. Answer in order, before any discussion:
1. What animal is this? (confidence %) What else could it be mistaken for, and which feature causes that?
2. If a dog/cat/etc.: which breed? Top-3 guesses with the visual evidence for each.
3. In a line-up: match each silhouette to a breed; which two are most alike?
4. Age/stage? Mood? Would you want this as a sticker/plush — why / why not?
Record raw answers. A design passes only if species is right at high confidence and the intended breed is the first guess.

## Rubric (0–5, with a one-line reason and the most valuable fix each)
| Area | 0–1 | 3 | 5 |
|---|---|---|---|
| Species/breed read | wrong animal | right animal, generic breed | unmistakable without colour |
| Silhouette | blob | readable | iconic, distinct in the cast |
| Face & appeal | off/uncanny | pleasant | charming, has attitude |
| Anatomy/construction | parts pasted on | plausible | masses, joints, weight convincing |
| Colour | muddy/garish | harmonious | deliberate ramps, character pops |
| Light & shading | none/pillow/contradictory | consistent | adds form and mood |
| Perspective & scale | mixed views | mostly consistent | one camera, believable scale |
| Material read | all one substance | some | wood/fabric/glass/metal distinct |
| Style consistency | assets from different worlds | minor drift | one hand throughout |
| Animation | sliding/popping/stiff | acceptable loop | weight, overlap, clean transitions |
| UI harmony & legibility | test screen | usable | belongs to the world, effortless |
Overall verdict: **reject / iterate / acceptable for prototype / shippable candidate** — "shippable" is a recommendation to the human, never a final call.

## How to look
- Real display size first (what the player sees), then 3–6× zoom for faults.
- Greyscale/squint: does the character separate from the room? Flip horizontally: lopsidedness shows.
- Silhouette render. Line-up with the rest of the cast at the same ground line.
- Animation: frame strip with ground line (count contacts, look for sliding and baseline jitter), then several screenshots of live playback, then the loop seam and each state transition.
- In context: the actual game screen with UI on top.

## Before / after
Put old and new side by side at the same scale (`px.py diff` for pixels). For each claimed improvement, point to where it is visible. Note regressions. If a round changed little, say "no visible gain" — that is the signal to change method.

## Report format
```
VERDICT: iterate
BLIND: dog 95% (could read as fox: long thin muzzle) · breed guesses: corgi, shiba, basenji
SCORES: breed 4 · silhouette 4 · face 3 · anatomy 3 · colour 4 · light 2 · …
TOP FIXES (ordered by impact):
1. Far eye sits on the blaze edge → move 6 px left; face reads cross-eyed at 1×.
2. …
OBJECTIVE: lint ok (colours 14, orphans 1 = eye glint, baseline 62–62)
NOT VERIFIED: night palette, run cycle
```
Be specific, be blunt, propose the smallest change that fixes each issue, and never round up.
