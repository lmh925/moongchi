# 🎯 Art Target 시안 프롬프트 (3가지 방향 비교용)

> 목적: 캐릭터만이 아니라 **배경·가구·소품·조명·UI가 모두 들어간 실제 게임 화면 한 장**으로 A·B·C를 비교해요.
> 공정한 비교를 위해 **장면 구성과 UI 배치는 세 방향 모두 똑같이** 두고, 그림체만 바꿔요.
> 레퍼런스 게임 이름은 프롬프트에 넣지 않아요 (베낀 그림이 나오는 것을 막고, 상용 출시 시 저작권 위험을 피하기 위해).
> 생성 도구: GPT Image · Gemini 이미지 생성 (API가 연결되면 제가 직접 생성해요. 그 전에는 ChatGPT/Gemini 앱에서 바로 써도 돼요)

---

## 공통 장면 (세 방향에 똑같이 붙여요) — `{SCENE}`
```
Vertical mobile game screenshot, 9:16 portrait, full screen.
Scene: a cozy living-room corner of a puppy's home in warm late-afternoon light. A large window with soft curtains on the back wall, a woven dog bed with a cushion on the left, a small food bowl with kibble on the right, a round rug in the middle, a potted plant, a low wooden shelf with small toys, a wall clock, a few collectible decorations that make the room feel personally decorated.
Character: a Welsh Corgi puppy sitting on the rug, head slightly tilted, looking happily toward the player, tail wagging; a small thought bubble with a bone icon above its head. The puppy is the clear focal point and occupies about one quarter of the screen height.
UI (clean, polished, professional mobile game UI in the same art style, readable at phone size):
- Top bar: round profile badge with the puppy's face and a level ring, a short name label, a currency pill with a bone-coin icon and the number 120, a heart pill with the number 5, a mail button, a settings button.
- Left side: three small vertical shortcut buttons (daily tasks clipboard with a red badge, gift/event, shop bag).
- Bottom: three slim status gauges (food, cleanliness, affection) with icons, a row of four big round care buttons (food bowl, brush, heart hand, ball), and a bottom navigation bar with five tabs (house, map, wardrobe, game controller, diary) with the house tab selected.
UI labels may be blank or use simple icons only — no long text.
```

---

## A. 간결하고 귀여운 손그림 (Simple hand-drawn)
```
{SCENE}
Art style: simple, charming hand-drawn illustration with thin, slightly uneven warm-brown ink lines, flat soft colors with almost no shading, generous empty space, clean and airy composition, objects drawn with a gentle wobble as if sketched by hand. Character design is minimal and iconic: rounded simple shapes, tiny dot eyes, a small mouth, expressive through posture and small details rather than big eyes. Calm, light palette (cream, butter yellow, soft sage, warm wood, pale pink). UI uses the same hand-drawn line style on cream paper panels.
Avoid: glossy anime eyes, large eye highlights, gradients, 3D render look, thick black outlines, generic kawaii mascot style.
```

## B. 따뜻하고 감성적인 동화풍 일러스트 (Warm storybook)
```
{SCENE}
Art style: warm, emotional storybook illustration with soft painterly brushwork and subtle paper texture, gentle ambient light streaming through the window, soft shadows and glow, rich cozy palette (honey, terracotta, warm cream, muted rose, sage), rounded plush-like forms with soft fur texture, depth created with a soft foreground and background, every prop lovingly detailed but not cluttered. Character design: plush-toy proportions, big soft head, small body, gentle eyes with a single small highlight, rosy cheeks, fur rendered with soft strokes, very huggable and merchandise-ready. UI uses soft rounded panels with a light wood and paper texture, warm drop shadows, and hand-painted icons matching the illustration.
Avoid: glossy anime eyes, airbrushed plastic look, harsh black outlines, overly saturated colors, generic AI kawaii look.
```

## C. 현대적인 고품질 코지 픽셀 (Modern cozy pixel art)
```
{SCENE}
Art style: modern high-quality cozy pixel art at a consistent pixel scale (character about 64 pixels tall before upscaling, crisp integer upscaling, no blur), warm pastel palette with hue-shifted shading (shadows toward rose-purple, highlights toward warm yellow), colored dark-brown outlines instead of black, soft light rays and floating dust pixels, detailed but readable furniture tiles. Character design: chibi proportions, expressive tiny face with 2–3 pixel eyes and a highlight, fluffy fur suggested with clustered pixels. UI in matching pixel style: 9-slice rounded panels, pixel icons, pixel-font numbers.
Avoid: blurry upscaling, mixed pixel sizes, pure black outlines, retro arcade harshness, noisy dithering.
```

---

## 견종 캐릭터 시트 (그림체 확정 후 사용) — `{BREED_SHEET}`
그림체가 정해지면 아래로 견종마다 시트를 만들어요. **견종마다 체형·얼굴·주둥이·털·귀·꼬리·실루엣이 달라야 해요** (공통 몸에 귀·색만 바꾸지 않아요).
```
Character design sheet in the approved art style (attach the approved art target), for an original puppy character: {BREED}.
Show the SAME individual in three growth stages side by side — baby (very round, oversized head, stubby legs), kid (lankier, curious), adult (confident, full silhouette) — plus five facial expressions of the adult (happy, sleepy, curious, sulky, excited) and a back view. Emphasize what makes this breed unique in silhouette, proportions, muzzle, fur and tail.
Transparent background, no text.
```

| 견종 | `{BREED}` — 실루엣과 개성 |
| --- | --- |
| 웰시코기 | `Welsh Corgi — long low loaf-shaped body, very short legs, huge upright triangle ears, fox-like muzzle, fluffy heart-shaped rear with a tiny tail, white blaze and socks; cheerful and bossy` |
| 시바견 | `Shiba Inu — compact square body, small thick triangle ears, curled tail over the back, cream "urajiro" cheeks and chest, confident fox-like face with slightly narrow eyes; proud and a bit stubborn` |
| 말티즈 | `Maltese — tiny body hidden under long silky white hair that sweeps the floor, dark round eyes and nose, long floppy hair-covered ears, topknot with a bow; gentle and elegant` |
| 토이 푸들 | `Toy Poodle — springy curly apricot fur in puffy pom-pom shapes, long elegant legs, round curly ears, rounded muzzle, perky posture; playful and smart` |
| 치와와 | `Chihuahua — very small apple-domed head, enormous ears, big round expressive eyes, short smooth fawn coat, thin tail, trembly excited stance; brave and dramatic` |
