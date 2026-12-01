---
name: game-ui-design
description: Design mobile game UI that matches the game's art — HUD information architecture, buttons and custom icons (no emoji), gauges, currency, shop, inventory, decoration mode, popups, bottom sheets, theming with tokens, touch targets, readability and accessibility. Use for 게임 UI, HUD, 아이콘, 상점, 인벤토리, 팝업, or when the interface looks like a developer test screen.
---

# Mobile game UI

## Principles
1. **The game world is the screen; UI is a frame around it.** On the main screen show only what is needed every minute: identity (name/level), 1–2 currencies, 2–3 needs at a glance, 4–5 primary actions. Everything else sits one tap away in sheets. If a control is used less than once per session it does not belong on the HUD.
2. **One visual grammar with the art**: same outline colour and weight family, same corner softness, same palette ramps, same light direction for highlights/shadows. UI may be cleaner than the art (flat vector UI over pixel art is fine) but must share colour and shape language.
3. **No emoji, no stock icon fonts.** Draw every icon on one grid (24 px) with the same stroke weight, corner radius, perspective (front/¾) and fill rule; check them as a set and at 1×.
4. **Thumb ergonomics** (portrait): primary actions in the bottom third; destructive/rare actions top corners; touch targets ≥ 48×48 CSS px with ≥ 8 px gaps; respect safe-area insets.
5. **Legibility**: body text ≥ 14 px (kids ≥ 16), contrast ≥ 4.5:1, numbers tabular, labels ≤ 4–5 Korean characters on buttons, never text over busy art without a panel/outline.

## Components to design as a system
Tokens (colours, radii, stroke, shadow, spacing 4/8 grid, type scale) → primitives (panel, chip, button sizes S/M/L with normal/pressed/disabled, icon button, gauge, tab, badge, price tag, toggle) → patterns (name plate, currency bar, need gauges, action dock, bottom sheet with grabber, item card with states owned/locked/new/equipped, modal popup, toast, speech bubble, tutorial pointer) → screens (HUD, shop, inventory, decoration/placement mode with grid + confirm/cancel/rotate, wardrobe, growth/celebration, character select, settings).
Theme by tokens so several art styles can share one component structure.

## Details that separate "game" from "prototype"
- Depth cue per style: flat outline + offset solid shadow (simple hand-drawn), soft inner highlight + drop shadow (premium), stepped corners + 1-px bevel (pixel).
- Buttons look pressable (bottom lip/shadow) and squash 2–4% on press (80–120 ms), release with a small overshoot.
- Gauges have an icon, a track, a fill with a lighter top band, and a state change (colour/shake) when low — never a bare rectangle.
- Currency: icon + number in a pill with a "+" affordance; count-up animation on gain.
- Sheets slide up with ease-out (200–250 ms), dim the world ≤ 40%, keep the pet visible when possible.
- Empty/locked/new states are designed, not left blank.
- Pixel UI: text only at the font's native size multiples; panels as 9-slice; everything on the pixel grid; no CSS border-radius curves.

## Process
Wireframe the hierarchy (what, how often, where) → style tiles on top of a real game screenshot → build components with tokens → render at 390×844 @2× (`gat shot`) → look → fix hierarchy first, then spacing, then polish → test smallest (360×640) and tall (430×932) screens → colour-blind and greyscale check → have `art-critic` review harmony with the art.

## Checklist
Pet and room dominate (UI ≤ ~20% of the main screen) · every icon self-drawn and consistent · targets ≥ 48 px · contrast OK · states designed · no feature dump on the HUD · same light/outline grammar as the art · motion ≤ 250 ms and optional (prefers-reduced-motion).
