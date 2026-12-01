---
name: environment-design
description: Design game rooms, backgrounds, furniture and props that feel like one place — camera and projection choice, consistent perspective, object scale, material rendering (wood, fabric, glass, metal, ceramic, plants), lighting and cast shadows, depth layers, day/night, modular assets with placement metadata. Use for 배경, 실내 공간, 가구, 소품, 방 꾸미기, 조명, or when a room looks like flat rectangles with mismatched perspective.
---

# Environment, furniture & prop design

## 1. Camera (choose once, write it in ART_CONFIG)
| View | Looks like | Good for | Cost |
|---|---|---|---|
| Front "dollhouse" + pitched floor (parallel, no vanishing point) | Back wall flat-on, floor seen from ~25–30° above, object tops visible as shallow shapes | Pet/room games on portrait phones; side-view characters walk left/right and a little in depth; easy furniture placement on a 2D floor | Low — one sprite per furniture |
| ¾ oblique (cabinet) | Front face flat, depth drawn at an angle | More depth, corner rooms | Medium — characters need ¾ views to match |
| Isometric (2:1) | Diamond floor | Free decoration grids, rotation in 4 directions | High — every asset ×2–4 directions, characters need iso directions |
Decide by: which way characters face and move, how decoration placement works, portrait vs. landscape, production budget.

**Consistency rules for the pitched front view:** verticals stay vertical; every circular top/base is an ellipse with the *same* squash ratio (e.g. 0.35); box tops are shallow parallelograms/rectangles of consistent depth; farther = higher on screen and (optionally) slightly smaller; floor boards run toward the viewer or sideways consistently. An object drawn from a different pitch is the #1 reason rooms look amateur.

## 2. Scale
Anchor everything to the hero character at its real on-screen size. Write a scale table (door, sofa seat height, table height, bed, bowl, plant) in character-heights. Chibi worlds use slightly oversized props (bowls, toys) and undersized architecture, but ratios stay fixed for every asset.

## 3. Shape design
No bare boxes. Each object gets: a clear big shape, a secondary shape (arm, cushion, shelf lip), tertiary detail clustered in one or two places, rounded/chamfered corners with thickness, a slight lean or sag, and overlap with its neighbours. Furniture has construction logic: legs under corners, seat thickness, stretcher bars, drawer gaps, hinges.

## 4. Materials (what to draw so it reads)
- **Wood**: plank/panel breaks, 2–3 close tones, grain as a few long strokes following the board, end grain on tops, a lighter top plane, small chips at edges.
- **Fabric / cushions**: soft S-curve silhouette, sag in the middle, seam or piping line, puckers at buttons/corners, broad soft shadow in the hollows, pattern that bends with the form.
- **Curtains**: folds as alternating wide light / narrow dark columns that pinch at the tie-back and fan out below; scalloped hem.
- **Glass**: tinted, lighter toward the light, 2–3 diagonal highlight bands, a thin dark inner edge at the frame, what is behind is lower contrast.
- **Metal**: high contrast, sharp narrow highlight beside the darkest tone, reflected warm/cool. **Ceramic**: smooth ramp, soft-edged highlight blob, darker inside of bowls with a rim ellipse.
- **Plants**: leaves overlap in 3 depth tones, each species has one leaf shape repeated with size/angle variation, stems visible, pot has rim thickness and a soil ellipse.
- **Rug**: border band, fringe or stitched edge, low contrast pattern, flattened ellipse/rounded rect following the floor pitch.
- **Walls**: quiet wallpaper motif (low contrast, large repeat), wainscot/chair rail/baseboard to break the height, a subtle vertical gradient or vignette; wall objects cast small offset shadows.

## 5. Light
One key light with a position (e.g. window upper-left). For every object: lit planes, form-shadow planes, a **cast shadow** on the floor/wall with a designed shape offset away from the light, and a tight **contact shadow** where it touches the ground. Shadow colour = surface colour shifted darker toward violet/brown, never grey/black. Light effects as separate layers: window light shaft on wall/floor, bounce glow, dust motes, lamp pools. Night = shifted palette + cool ambient layer + warm local pools; keep characters readable.

## 6. Composition for a playable room
- Value plan: background mid/low contrast, character highest contrast. Squint/greyscale test.
- Keep a calm open floor zone where the character lives; cluster furniture into 2–3 groups with breathing space; leave HUD zones quiet.
- Depth: background (outside view, wall) → midground furniture → character plane → a foreground element that can overlap the character.
- Colour: 60/30/10 (dominant wall+floor / secondary furniture / accents). Repeat each accent at least twice.

## 7. Modular production
Split into layers: outside view (day/night/weather), wall (wallpaper variants), trim, floor (variants), window, each furniture piece, decor, interactive objects, shadows, light overlays, foreground. Each asset ships with metadata:
```json
{ "id":"sofa_basic", "category":"furniture", "placeable":"floor", "size":[190,160],
  "pivot":[95,150], "footprint":{"x":8,"y":118,"w":174,"h":40}, "collide":true,
  "depth":"pivot.y", "interact":{"x":95,"y":140,"action":"sit"}, "shadow":"sofa_basic_shadow",
  "variants":["sage","coral"], "theme":"cozy_basic" }
```
Pivot = point on the ground contact line used for placement and y-sorting. Footprint = floor area it occupies. Interact = where the character stands/sits and the animation to play. Shadows are separate so they can be dropped at night or under different lights.

## 8. Review
At phone size inside the real screen with the character: perspective agreement of every object, scale table respected, one light, materials distinguishable in greyscale, calm centre, nothing fights the character, HUD zones readable, night version still inviting.
