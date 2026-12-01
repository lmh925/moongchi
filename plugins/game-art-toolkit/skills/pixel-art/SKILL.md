---
name: pixel-art
description: Produce and review modern high-quality pixel art for games — resolution and density choice, palettes and hue-shifted ramps, clusters, selective outlining, manual anti-aliasing, dithering, avoiding pillow shading, jaggies, banding and orphan pixels, integer scaling, sprite sheets. Use for 도트/픽셀 아트, pixel sprites, tiles, pixel UI, or when pixel art looks crude, noisy or blurry.
---

# Pixel art

Pixel art is not "low resolution vector art". Every pixel is a decision; quality is cluster shape, ramp choice and edge control.

## Decide first
- **On-screen size** → logical resolution → **integer** scale only (e.g. 195×422 logical ×2 CSS on a 390-wide phone = ×6 device px on a 3× display). One pixel density for characters, props, background and (if pixel) UI. Never rotate or non-integer scale sprites at runtime; never let the engine filter them (`image-rendering: pixelated`, Phaser `pixelArt: true`, round positions to whole pixels).
- **Frame size vs. occupied size**: a 64×64 cell may hold a 46×38 character. Choose by what the face needs: expressions need ≥ ~3×3 px eyes with a glint and a 2-px-high mouth, i.e. a head ≥ ~22 px wide. 32 px cells = icon-like, emotion by pose only; 48 = readable face, limited expression; 64 = comfortable expressions and a 4-beat walk; 96–128 = illustration-like, every frame costs far more and reads as "HD pixel" — only worth it if the room is drawn to the same density.
- Higher resolution is not higher quality. Judge at real display size.

## Palette
- Master palette for the whole game (32–64 colours), each sprite uses a subset (8–24). Build **ramps** of 3–5 steps: shadows shift hue toward red-violet/blue and lose a little saturation; lights shift toward yellow. Neighbouring ramps share end colours (a dark warm brown serves several ramps) — that is what makes a palette cohesive.
- No pure black/white. Value steps even enough that each step is visible at 1×.

## Form
- **Silhouette first**, in one colour. Then big light/shadow shapes, then details.
- **Clusters**: groups of same-colour pixels with clean, intentional shapes. Avoid single isolated pixels (except eye glints, sparkles), 1-px-wide wiggly lines, and checkerboard noise.
- **Lines and curves**: run lengths change monotonically (…4,3,2,1,1,2,3…); a stray 1 inside a slope is a **jaggy**. No doubled pixels on 1-px lines (L-shaped corners) unless marking a corner.
- **Outline**: 1 px. *Selective outlining* (selout): the outline takes a darker, hue-shifted version of the fill next to it; lighter or broken on edges facing the light, darkest underneath. Internal overlaps use a mid-dark of the local ramp, not the outer outline colour.
- **Light**: one direction for the whole game. Shade by planes facing/away from the light and by cast shadows. **Pillow shading** (darker toward every edge, lighter in the middle) is forbidden. **Banding** (shade bands hugging the outline or each other in parallel 1-px rows) is forbidden — vary band width, let shadows have designed shapes.
- **Anti-aliasing**: by hand, inside the sprite only, with the mid colour between the two meeting colours, on the longer runs of shallow curves. Never AA the outer edge against transparency (it halos on other backgrounds). No semi-transparent pixels in sprites.
- **Dithering**: sparingly; only for large soft transitions (sky, light pools) or texture. Never on small characters.
- **Sub-pixel animation**: shift a highlight or an AA pixel instead of moving the whole form to show < 1 px motion (breathing).

## Materials at pixel scale
Wood: 2–3 tones in long horizontal clusters, staggered plank joints, a few grain marks. Fabric: broad soft ramps, a seam line, sag. Glass: tinted base + 2–3 diagonal highlight clusters. Metal/ceramic: high contrast, small hard highlight next to the darkest tone. Foliage: clusters of leaf-shaped blobs in 3 tones, dark gaps between.

## Workflows that work without a paint program
1. **ASCII grid + palette JSON** → `px.py grid`. Best for ≤ 48 px sprites, icons, hand-fixes. One character per palette colour; keep rows in a list so diffs are readable.
2. **Rig-derived** (for animation consistency): render vector rig frames flat (no outline, no AA concerns) at 8× → `px.py downsample --factor 8 --palette` (majority vote per cell) → selective outline → ramp shading pass by light direction → **stamp** hand-drawn face pixels (eyes/nose/mouth) at the rig's anchor positions so they are identical in every frame → `px.py clean` → hand patches per frame where needed. The rig guarantees proportions and timing; the stamps and patches supply pixel-level decisions.
3. **Procedural generators** (Python/Pillow, no AA): good for floors, wallpaper, repeated props — but art-direct the output and patch by hand.
Always finish with `px.py lint` (objective) and a zoomed + 1× look (subjective).

## Review checklist
Readable silhouette · consistent light · no pillow shading/banding/jaggies/orphans · palette within budget and shared · outline rule applied · face identical across frames · baseline constant across frames (`px.py lint --cell`) · nothing blurry or semi-transparent · shown at integer scale in the real screen next to the background.
