---
name: art-direction
description: Define or re-evaluate a game's visual direction — style comparison (simple hand-drawn, premium hand-drawn, cozy pixel art, storybook), palette, line and shading rules, reference analysis, quality bar, style guide / ART_CONFIG. Use for 아트 디렉션, 스타일 가이드, 컬러 팔레트, art style decisions, or when assets from different sources look inconsistent.
---

# Art direction

Goal: one coherent world. A weaker style applied consistently beats a mix of strong pieces.

## Process
1. **Audit what exists.** Screenshot the real game screen. List problems by category: character read, silhouette, colour, light, perspective, material, UI harmony, motion.
2. **Reference analysis — principles, not copies.** For each reference game write: line (weight, colour, evenness), fill (flat / ramps / painterly), head-to-body ratio, eye grammar, how species/individuals differ (silhouette vs. colour), how emotion is shown (face vs. pose), background density vs. character, UI share of the screen, lighting mood. Never put another game's characters, icons or signature motifs into the product. Style family similarity ≠ plagiarism; copying a specific character's face/proportions is.
3. **Candidate styles on equal terms.** Give every candidate the same quality goals (cuteness, readability, merchandisability) and the same scene. Do not handicap one (e.g. forcing pixel art to a tiny resolution or stripping shading only from the simple style).
4. **Build a real test for each**: the same full game screen (hero character + room + props + light + UI) and the same animation (walk + one emotional reaction). Judge in motion, at phone size.
5. **Score with a fixed rubric** (see below) — but let the human pick. State uncertainty.
6. **Freeze the choice into ART_CONFIG** (`art-pipeline/references/art-config-template.md`) before mass production: palette file, line rule, light rule, face grammar, camera, scale, naming.

## Palette construction
- Start from mood words → pick a wall/floor pair (largest areas), then the hero character colours, then 2–3 accents. Characters must be the highest-contrast, most saturated thing on screen; backgrounds are quieter (lower saturation, compressed value range).
- Ramps: 3 (simple) to 5 (rich) steps per hue. **Hue shift**: shadows drift toward the ambient (often red-violet/blue), lights toward the key light (yellow). Saturation peaks in the mid-tone, drops at both ends. Never darken by adding black.
- No pure black/white/grey. Outline = darkest warm brown or a dark version of the local colour.
- White characters need a tinted "white" (ivory) with lavender-grey or warm-beige shadows, and a background at least ~12% darker/more saturated behind them.
- Check values: convert a screenshot to greyscale; the character must still pop and the UI text must still read.
- Night/time-of-day: do not just multiply by navy. Shift the whole palette (cooler, lower value), keep one warm pool of light, keep faces readable.

## Line & shading rules to decide explicitly
Line weight at reference size and whether it varies; line colour (fixed vs. tinted per fill); where internal lines are allowed; number of shading steps; light direction; cast-shadow shape and colour; highlight rule; texture (none / paper grain / dither).

## Rubric (0–5 each, written evidence required)
cuteness & appeal · species/breed readability (blind) · silhouette · face quality · colour harmony · light/shading logic · perspective consistency · room mood · animation naturalness · asset consistency · UI harmony & legibility · production cost per asset · iteration friendliness · long-term content scalability.

## Outputs
`ART_CONFIG.md`, `palette.json`, a style test screen per candidate, and a one-page comparison with the rubric and honest limits.
