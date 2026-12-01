---
name: art-pipeline
description: Entry point for producing ANY 2D game graphic with code and no image-generation AI — characters, sprites, animation, rooms, furniture, props, icons, UI. Use whenever asked to make, redraw, improve or review game art / 게임 그래픽 / 캐릭터 / 스프라이트 / 배경 / 가구 / UI. Defines the mandatory render-look-fix loop, the toolkit CLIs, the project art config, and which specialist skill and agent to load next.
---

# Game art pipeline

You are making real game art by authoring data (vector paths, puppet rigs, pixel grids) and rendering it.
There is no image model in this loop. Quality comes from craft knowledge + **looking at every render** + independent critique.

## Hard rules
1. **A script that runs is not a finished asset.** Render → open the PNG with the Read tool → judge → fix. Only what you saw counts.
2. **No primitive spam.** Circles/rects/ellipses glued together is the failure mode this toolkit exists to prevent. Every shape is a designed path with a reason (anatomy, material, perspective).
3. **One design, many outputs.** A character has ONE master (model sheet / rig). Every pose, frame and style derives from it. Never redraw a face per pose.
4. **Separate objective checks from taste.** Lint tools catch stray pixels, palette drift, baseline jitter. They never say "this is cute". A separate critic (the `art-critic` agent) and finally the human do.
5. **No external art.** No downloaded sprites, asset packs, tilesets, or other projects' example art. Fonts only with an open licence, kept with their licence file.
6. **Stop polishing when it stops improving.** If two rounds bring no visible gain, change the method (different construction, resolution, style rule) and say so.
7. Never open a local web server to preview; use `gat shot` (serves files from disk by request interception).

## Tools (bundled)
Run from the plugin: `node "${CLAUDE_SKILL_DIR}/../../scripts/gat.mjs"` and `python3 "${CLAUDE_SKILL_DIR}/../../scripts/px.py"` (no args = usage).

| Need | Command |
|---|---|
| SVG → PNG | `gat svg in.svg out.png --scale 2` |
| Look at a rig (poses/anims contact sheet) | `gat sheet rig.js out.png --style A --anims walk --frames 8 --rest --ground --labels` |
| Rig → sprite sheet + atlas JSON | `gat bake rig.js outDir --style B --fps 12 --scale 0.5` |
| Screenshot an HTML page/game from disk | `gat shot <root> page.html out.png --w 390 --h 844 --dpr 2` |
| Motion review (n screenshots dt ms apart) | `gat frames <root> page.html outDir --n 12 --dt 80` |
| ASCII grid → pixel PNG | `px.py grid sprite.json out.png` |
| Hi-res flat render → pixel art | `px.py downsample in.png out.png --factor 8 --palette pal.json` |
| Palette snap / outline / orphan cleanup | `px.py snap`, `px.py outline --selective 0.55`, `px.py clean` |
| Objective pixel checks | `px.py lint sheet.png --cell 64x64 --max-colors 24` |
| View pixels | `px.py scale in.png out.png --by 6`, `px.py gif out.gif --sheet s.png --cell 64x64` |
| Compare versions | `px.py diff old.png new.png out.png`, `px.py silhouette` |

Runtime for games and viewers (copy into the project): `runtime/rig.js` (puppet rig + animation state machine with crossfades), `runtime/anim-helpers.js`, `runtime/styles.js`.
Requirements: Node ≥ 20 with Playwright + Chromium (`npm i -g playwright && npx playwright install chromium` once), Python ≥ 3.9 with Pillow.

## The loop (every asset)
1. **Brief**: what, where it is shown, on-screen size in CSS px, camera, light, style (read the project art config, below).
2. **Silhouette first**: block the shape; render with a silhouette style; it must read before any detail.
3. **Build** with the specialist skill for the asset type.
4. **Render** real PNG/SVG.
5. **Look** at 1× display size AND zoomed. Characters: also next to the other characters. Props: inside the room.
6. **Write down concrete flaws** (not "improve face" but "muzzle is 6px too short, reads as cat").
7. **Fix only those**, re-render, **compare with the previous version** (`px.py diff` / side by side).
8. **Independent critique**: hand the PNG (not your reasoning) to `art-critic`. For characters use the blind test: do not tell it the species/breed.
9. Iterate (typically 3–6 rounds). 10. Export final assets + metadata. 11. **Integrate and screenshot the actual game screen** — an asset is only done in context. 12. Show the human.

## Which skill next
| Task | Skill | Agent |
|---|---|---|
| Choose/define a style, palette, references, quality bar | `art-direction` | `art-director` |
| Animal/creature/character design, breeds, model sheet, growth stages | `character-design` | `character-designer` |
| SVG illustration, hand-drawn look, puppet parts | `vector-art` | `vector-artist` |
| Pixel sprites, palettes, tiles | `pixel-art` | `pixel-artist` |
| Rooms, perspective, furniture, props, lighting, modular sets | `environment-design` | `environment-artist` |
| Rigging, walk cycles, state machines, sprite sheets | `sprite-animation` | `animator` |
| HUD, icons, shop/inventory, mobile ergonomics | `game-ui-design` | `game-ui-designer` |
| Reviewing any render, blind tests, before/after | `visual-qa` | `art-critic` |

## Project art config
Game-specific rules do NOT live in this plugin. Each game keeps an `art/ART_CONFIG.md` (or similar) with: screen size & camera, light direction, palette, outline rule, character proportions and face grammar, per-character distinguishing features, asset metadata conventions, output paths. Read it before drawing; if it does not exist, create it with the `art-direction` skill before producing assets. See `references/art-config-template.md`.

## Honesty
Report what you verified by looking, what is still weak, and what resisted improvement. Do not claim "commercial quality" on your own judgement.
