---
name: vector-art
description: Author high-quality hand-drawn-looking vector game art as SVG paths — Bézier construction, organic outlines, line weight rules, flat and shaded fills, fused outlines, part separation for puppets, expression swaps, rendering to PNG. Use for SVG 일러스트, 손그림 스타일, 벡터 캐릭터/가구/소품, puppet parts, or when vector art looks like geometric clip-art.
---

# Vector art (SVG) with a hand-drawn feel

## Path craft
- Write `d` with cubic Béziers (`C`), absolute coordinates, on a known canvas (e.g. 400×400 for a character, ground line fixed). Avoid `<circle>/<rect>/<ellipse>` for visible forms — real objects are never perfect. An "oval" eye is fine; an oval body is not.
- **Fewest nodes that hold the form.** A limb is 4–6 nodes. Place nodes at extremes of curvature and at direction changes; keep handles about 1/3 of the segment length; opposite handles collinear on smooth nodes. Kinks come from non-collinear handles.
- **Asymmetry**: offset the two sides of every form (a belly sags, a cushion slumps to one side). Give each contour a rhythm: straight against curve, long curve against short.
- **Tangency & overlaps**: forms overlap decisively (≥ 6–8 px at 400 px scale) or stay clearly apart. Tangent edges flatten the drawing.
- Tapers: limbs narrow toward wrists/ankles then widen into paws; furniture legs taper; leaves taper to a tip.
- Draw the hidden part too (the leg continues under the body) so parts can rotate without gaps.

## Outline strategy
- **Fused outline** (recommended for simple styles): stroke every part of a group at 2× width *behind* all its fills, then paint the fills. Only the outer half shows, the group reads as one silhouette, and inner markings never bite the line. In `runtime/rig.js` this is the `g` (outline group) field.
- Internal lines are separate **open strokes**, thinner (0.6–0.8×), used sparingly: mouth, a thigh curve, a cushion seam. Stop lines before they touch the contour (line breaks read as hand-drawn and as light).
- Line colour: a dark warm brown, never black; in richer styles tint the line toward the fill it borders.
- Even weight (simple style) or subtle swelling at overlaps/undersides (premium). Round caps and joins.
- **Wobble**: a low-frequency displacement filter makes ruler-perfect curves look drawn (`feTurbulence baseFrequency≈0.03–0.04, numOctaves 2` → `feDisplacementMap scale 2–4` at 400 px). Keep the seed fixed per asset or the line will "boil" in animation (use boil deliberately, at ≤ 8 fps, or not at all). Apply at bake time, not per frame in the game.

## Fill & shading
- Simple style: flat fills, one contact shadow under the object. Decoration comes from markings and a single blush.
- Premium style: add **clipped shapes** on top of a flat fill — one form-shadow shape (side away from the light + undersides), one small highlight shape toward the light, optional ambient-occlusion sliver where parts meet. Shapes have designed edges (soft S-curves following the form), not blurs. Colours come from the palette ramp (hue-shifted), at 30–70% opacity if a single shape must work over several markings.
- Markings (blaze, socks, bib) are clipped to their part so they move with it and wrap its form; their edges follow cross-contours (curved, never straight chords across a rounded body).
- Texture: subtle paper grain or a few fur ticks along the contour — not per-hair detail. At phone size ~120 px tall, anything smaller than ~2 px on screen is noise.

## Parts for puppets
- One coherent rest-pose drawing; cut into parts by bone (head, ears, muzzle is part of head, chest, body, each leg (1–2 segments), tail (1–3), extra tufts). Pivot at the anatomical joint. Overlap parts generously under the parent so rotation ±30° opens no gap.
- Same-colour neighbours share an outline group so joints stay seamless; add a short open stroke to suggest the fold.
- Swappable variants via flags (`eyes:open|closed|happy`, `mouth:closed|open`, `pose:stand|sit|lie`): variant parts must share anchor points so nothing jumps on swap.
- Far-side limbs: darker ramp step, lower z, their own outline group.

## Rendering & review
`gat svg`, `gat sheet`, `gat bake` (see `art-pipeline`). Review at 1× display size and at 2–3× for faces. Typical bugs to look for: clip shapes with straight chords showing, parts not overlapping after rotation, strokes doubling where groups meet, highlights on the shadow side, markings identical on near and far limbs, wobble too strong at small sizes.

## Environment props in vector
Same rules: designed contours, shared camera pitch (tops are shallow ellipses with one squash ratio), one light. Wood = long tone bands + a few grain strokes following the form; fabric = soft S-curve folds and seams; glass = tinted fill + diagonal highlight bands + frame shadow; ceramic/metal = tight bright highlight with a hard edge; plants = overlapping leaf clusters in three depth tones.
