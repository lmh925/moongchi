---
name: sprite-animation
description: Animate game characters — puppet rigging with pivots, quadruped and biped walk and run cycles, the 12 principles (anticipation, squash and stretch, follow-through, arcs, timing, ease), pose transitions (sit, lie, sleep), expressions, sprite sheets, atlases, pivots and ground lines, and an animation state machine with priorities, interrupts and crossfades. Use for 애니메이션, 걷기 사이클, 리깅, 스프라이트 시트, 상태 머신, or when motion is just a static image wobbling.
---

# Character animation

## Choose the technique per action
| Technique | Use for | Notes |
|---|---|---|
| **Puppet rig** (parts + bones, `runtime/rig.js`) | Locomotion, idles, reactions, anything looping; many characters sharing one clip library | Smooth at any fps, crossfades between states, tiny data. Needs alternate drawn parts for big pose changes. |
| **Part swaps inside a rig** (flags) | Eyes, mouths, paws, sit/lie leg sets | Swap on a fast frame (during a blink or the fastest part of the move) so it is invisible. |
| **Frame-by-frame** | Poses the rig cannot reach (roll over, belly-up, turn-around), smears, pixel art finals | Costly; draw keys from the model sheet parts so identity holds. |
| **Baked sprite sheet** (`gat bake`) | Shipping to an engine, pixel styles, low-end devices | Bake from the rig at the target fps; keep rig as source of truth. |
Rotating/bobbing a single static image is not animation.

## Rig setup
Bones: root (ground point) → body/hips → chest → neck/head → ears, jaw; tail (1–3 links); each leg 1–2 links (+paw). Pivots at joints. Draw one rest pose; parts overlap under parents. Tracks are **deltas from rest** (`'legNF.r': [[t, value, ease], …]`, t in 0..1), so clips add up: a base clip (walk) plus overlays (blink, tail_wag, breathe, ear_twitch) evaluated together.

## Quadruped locomotion
- **Walk** = 4-beat lateral sequence: near-hind → near-fore → far-hind → far-fore, each ¼ cycle apart; each paw on the ground ~60–65% of the cycle (duty), so 2–3 paws are always down. `anim-helpers.legCycle(phase, {swing, lift, duty})` with phases NH 0, NF 0.75, FH 0.5, FF 0.25 (facing right).
- **No foot sliding**: during stance the paw moves backward at constant speed relative to the body. Ground speed must equal `stride / (duty × cycleDuration)`… in practice store `stride` (px per cycle at rig scale) in the clip and move the character `stride × cyclesPerSecond`. Verify with a ground line and a fixed mark.
- Body: two small vertical bounces per cycle (lowest just after each fore paw lands), shoulders and hips counter-rotate slightly; head bobs with a small lag, stays level-ish; ears and tail trail by ~⅛–¼ cycle (follow-through). Short-legged breeds: smaller swing, faster cadence, more rump sway. Long coats: hem sways late.
- **Trot** (medium speed): diagonal pairs together, 2-beat, more bounce, brief suspension. **Run/gallop/bound**: gather (legs under) → extend (stretch), spine flexes; for chibi dogs a bunny-hop bound with squash on landing and stretch in the air reads best; ears pin back, tail streams.
- **Turn**: for side-view sprites flip on a contact frame with a 1–2 frame squash, or draw a front-facing in-between.

## Pose transitions
Every transition = anticipation → action → overshoot → settle. `sit_down`: weight shifts forward and slightly up (anticipation 2–3 f), hips drop along an arc, hind-leg set swaps mid-drop, rump overshoots 1–2 px, chest settles, tail and ears settle last. `stand_up`: reverse with a push from the fore legs. `lie_down`: from sit, front paws walk forward, chest lowers, chin last. `sleep_idle`: slow breathing 3–4 s cycle (chest scale 2–3%), occasional ear/paw twitch. `wake_up`: eye half-open hold → head lift → stretch (play-bow) → stand. Clip ends must equal the next clip's start pose.

## The 12 principles, applied
Squash & stretch (keep volume: sx×sy≈1) · anticipation (opposite move first, ~20% of the action time) · staging (clear silhouette at the key pose) · pose-to-pose keys then in-betweens · follow-through & overlap (ears, tail, coat lag 2–4 frames) · slow in/out (ease on every key; linear only for stance legs) · arcs (head and paws travel on curves) · secondary action (tail wag under a head tilt) · timing (fewer frames = snappier; hold key poses ≥ 4 frames so they read) · exaggeration · solid drawing (same proportions every frame) · appeal.

## Frame counts (starting points, judge by eye)
idle/breathe 4–8 · blink 3 (open-half-closed) · walk 6–8 · run 6–8 · sit_down / stand_up 5–8 · lie_down 6–10 · eat loop 6–8 · happy/jump 8–12 · roll over 10–16 · reactions 6–10. Rigs are continuous; these apply when baking (12 fps for hand-drawn feel, 8–10 fps for pixel).

## State machine (`runtime/rig.js` → `Animator`)
```js
const graph = { initial:'idle', fade:0.15,
  states:{ idle:{anim:'idle'}, walk:{anim:'walk'}, sit_down:{anim:'sit_down', next:'sit_idle', interruptible:false},
           sit_idle:{anim:'sit_idle'}, stand_up:{anim:'stand_up', next:'idle', interruptible:false},
           eat:{anim:'eat', priority:2, interruptible:false, next:'happy'}, happy:{anim:'happy', next:'idle'} },
  paths:{ 'idle>sit_idle':['sit_down','sit_idle'], 'sit_idle>walk':['stand_up','walk'], 'sit_idle>idle':['stand_up','idle'] },
  overlays:{ blink:{anim:'blink', every:[2.5,5.5]}, tail:{anim:'tail_wag', loop:true} } };
```
- Loops run until a request; one-shots emit `complete` and go to `next` or the queued state.
- `paths` routes requests through required in-between clips, so the character never pops from sitting to walking.
- `priority` + `interruptible:false` protect committed actions; lower-priority requests queue.
- Crossfade (pose blend) hides remaining differences; set `fade:0` for clips whose ends already match exactly.
- Drive requests from game state: needs (hunger → approach bowl → eat → happy), fatigue (yawn → lie_down → sleep), touch (pet_reaction interrupts idle but not eat), random idle variety (weighted picks every 4–10 s: sniff, head_tilt, scratch, stretch), locomotion speed ↔ walk/run clip with `stride` syncing.
- Furniture interaction: move to the asset's `interact` point, face the right way, play its action clip, emit events for sound/particles (`events:[[0.25,'step']]`).

## Sprite sheets & atlases
Fixed cell size, **same pivot (ground point) in every frame**, 1–2 px transparent padding (extrude for filtered textures), one row per clip or a packed atlas with JSON (`frames` hash + per-clip frame lists, fps, loop, events). Power-of-two atlas ≤ 2048². Check baseline with `px.py lint --cell WxH`.

## Review (never from a still sheet alone)
Frame strip with ground line (contacts, sliding) · real-time playback in the scene (`gat frames` screenshots or the project's viewer) · loop seam · arcs of head/paws · volume/proportion constant · face identical · overlap present on ears/tail · transitions without pops · timing feels like the animal (weight!) at game speed.
