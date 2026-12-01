# ART_CONFIG template (one per game — keep it in the game repo, not in the plugin)

```md
# <Game> art config
## Screen & camera
- Logical screen: 390×844 portrait. Pixel art logical size / integer scale (if pixel): 195×422 ×2.
- Camera: e.g. front "dollhouse" view, floor seen from ~25–30° above, parallel projection (no vanishing point).
- Floor ellipse squash ratio: 0.35. Verticals stay vertical.
## Light
- Key: upper-left, warm. Cast shadows: lower-right, hue-shifted (never black). Night rule: …
## Palette
- Master palette file: art/palette.json. Outline colour. Ramp rule (3 steps, hue shift). Forbidden: pure black/grey.
## Line & rendering
- Style id(s) and their rig style presets (line width at rig canvas size, wobble, shading parts tag).
## Characters
- Rig canvas, ground line, default facing, required bones/flags/anim names.
- Shared face grammar (eye sizes, glint, blush, nose) — what makes every character belong to one world.
- Per character: distinguishing STRUCTURE (head, muzzle, ears, body, legs, coat silhouette, tail), signature pose, movement personality, palette keys.
- Growth stages and what changes (proportions) vs. what stays (identity markers).
## Environment
- Object scale relative to the hero character. Material rendering rules. Layer list. Metadata schema for furniture
  (pivot, footprint, collide, depth, interact point, placeable surface).
## UI
- Fonts (+licence), touch target minimum, panel/button/icon grammar, what is on the main screen vs. in sheets.
## Output
- Paths, naming, atlas format, frame rates, pivots.
## Review
- Who approves; blind-test questions; reference screenshots of approved targets.
```
