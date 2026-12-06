# Grave Acres — art guide

Since v27 every picture in the game is **hi-bit pixel art in a top-down 3/4 view**, drawn by code in
`art.js`: the camera looks down at an angle, so you see the tops of things as well as their fronts, like
a classic top-down farming game. Every sprite is original. Crops are spooky but PG, and no drawing may
look like a well-known character (the Spook Cap is purple with glowing green spots, not a famous
red-and-white video-game mushroom; the Lugnut has a round bald head, not a flat top with neck bolts).

## How a sprite is drawn
Each sprite is a grid of square pixels:

| Grid | Used for |
|---|---|
| 48×48 | zombies and townsfolk (full body) |
| 40×40 | crops, every growing stage, the rising hand |
| 48×30 | grave beds (`bed`, `bedOpen`) |
| 32×40 | headstones, obelisk, wooden board, lantern post, gargoyle, urn (no crosses) |
| 64×24 | `tileSky`, the night sky over a fight (stars and distant hills; repeats sideways, shown at 2×) |
| 24×16, 16×16 | critters (v45): `rat` and `beetle`, each drawn facing right and facing left (`ratL`, `beetleL`) with 4 running frames, 2 nibbling frames (`_eat`, `_eatL`) and a squashed pose (`_x`: flat, X eyes, stars; PG) |
| 56×8 | `footing` (v42): the grassy bank and stone footing every skyline building stands on, so none floats above the horizon (always shown at exactly 1×) |
| 48×48 | town buildings: `tPickle`, `tHay`, `tMud`, `tCobble`, `tFort`, `tCastle`, `tCapital` (one per town, in `TOWN_ART` in `game.js`), plus the plain `house` |
| 64×64 | the dead oak and the mausoleum |
| 32×32 | torch, chest, moon, ground and road tiles, app icon |
| 16×16 | icons (coin, bone, star, feeds …) and the fence tile (16×24) |
| 64×39 | the title logo |

Shapes are **lit like real objects**, with the light coming from the top left:

| Call | Lighting |
|---|---|
| `g.ball(cx, cy, rx, ry, color)` | a ball or egg (heads, fruit, caps, bushes) |
| `g.cyl(x, y, w, h, color)` | a standing cylinder (legs, stalks, bodies, posts) |
| `g.cylH(x, y, w, h, color)` | a lying cylinder (arms stretched out) |
| `g.poly(points, color, {round:true})` | any outline, lit as if it bulges toward you |
| `g.rect(…, {L})` / `g.poly(…, {L})` | a flat face: `L` is how brightly it's lit. In 3/4 view top faces are bright (~.9), fronts medium (~.55), undersides dark (~.3) |
| `g.line(x0, y0, x1, y1, color, {w})` | a line or branch, `w` pixels thick |
| `g.px(points, color)` / `g.eye(x, y)` | exact pixels in an exact color: faces, sparkles, spots |
| `g.shadow(cx, cy, rx, ry)` | a soft see-through shadow on the ground (draw it first) |
| `g.finish()` | turns the lighting into colors (always the last call) |

`finish()` does the hi-bit look in one go:
1. Each base color becomes a **5-tone ramp**: deep shadow, shadow, base, light, highlight. Shadows lean purple and highlights lean warm, so colors stay rich instead of going grey.
2. **Contact shadows:** where one part sits over another (an arm over a body, leaves over soil), the pixel just below is one tone darker, so the parts read separately.
3. A cool **moonlight rim** catches the right-hand edge of each shape.
4. **Soft outlines:** the outline is a dark shade of the color it wraps; on the bottom and right (away from the light) it is nearly black.
5. **Dithering** (a checkerboard between two tones) only where asked (`{fx:16}`), on big smooth surfaces like soil.

Option flags on any call: `{fx:1}` exact color (no lighting), `{fx:2}` no outline around it (floating sparks and spores), `{fx:16}` dither this surface, `{bias}` makes a lit shape a little brighter or darker.

## Animation
- **Characters (v43):** built from a kit of parts in `art.js`, each lit and outlined on its own so the body reads clearly: `head2` on `neck2`, `torso2` (narrow at the waist, wider at the shoulders), `arm2` in two pieces (upper arm and forearm, so the elbow shows) with a hand, `legs2` with knee creases and shoes. Arms and legs are drawn with `g.limb(x0, y0, x1, y1, width, color)`, a capsule lit like a cylinder at any angle. Bodies are slim: a torso about 14 pixels wide, limbs 3 to 4 pixels, a head about 16 pixels across.
- **Zombies** (`ZOMBIES` in `art.js`, drawn by `zombie()`) have **8 idle frames** plus the attack pose: frames 0 to 3 breathe with the arms hanging at the sides (`zpose`), 4 raises the arms, 5 and 6 reach and grasp, and 7 lowers them. **No zombie ever holds its arms straight out to the sides**, and when it reaches, its arms go **out, away from its body**, at a slant (v44): from the front they reach toward you, down and out past its hips (the hands a little bigger, because they're closer); from behind they reach away up the screen and out past its shoulders, clear of its head. The grasping frame reaches a little further out. `npm test` checks every zombie's hands with `zHand()`. Each zombie entry gives its colors and its own `clothes`, `face`, `top` (hair, hats, caps) and extras; `atkArm` and `armsUp` let the Lugnut raise both fists over his head instead. The `fz` flipbook in `index.html` plays the breathing about two and a half times, then the reach (a 16-step loop over `--zbeat`, 7.2 seconds).
- **Townsfolk** (`FOLK`, drawn by `folk()`) also have 8 idle frames (`tpose`): they breathe in and out, the head follows a frame behind, they **blink** on frame 5, and their tools sway. Each one's `arms` draws what it holds. The dog and the Scarecrow-Bot are drawn on their own (four legs and a wagging tail; jointed arms with straw fingers and creeping treads).
- **Back views:** each zombie also has `<id>_b`, drawn by the same function with `back = true` (no face, back of the head and clothes). In a fight your zombies stand at the bottom facing the town, so they use their back views; the townsfolk face you.
- **Growing stages move (v45):** every seedling, each seed's in-between picture (crops and rising zombies) and withered stalks have 4 frames: `swayRows()` in `art.js` slides the upper rows one pixel sideways and back (the soil never moves), like the tree, so pixels stay square. The `.sway` flipbook plays them slowly (2.4 s), each grave at its own point in the loop. The stirring dirt over a zombie seed has its own 4 frames: clods hop and the crack opens.
- **Two-frame sprites:** ripe crops sway; the torch has 4 flame frames; the gargoyle's eyes, the mausoleum's door glow, the crow in the tree and the loot chest flicker. `flame` (v40, 16×16) is the fire a torch mob sets on a zombie: a teardrop drawn row by row in flat fire colors (orange outside, yellow, a pale core, no shading or outline, because fire glows), whose tip leans one pixel-step left, then right. In a fight it sits over the middle of the burning zombie's picture (`.u .a>.flame`).
- The page shows exactly one frame at a time (`.f2` / `.f4` / `.f8` / `.fz` and `.pf0`…`.pf7` in `index.html`), with neighbors offset so a row doesn't move in lockstep: `--off` shifts each fighter, horde card, list row and grave along its loop by its place in the row (`.ch` lets townsfolk use the same offset). Everything else that moves does so **in steps** (about 12 frames a second) instead of gliding. With "reduce motion" on, the first frame just stays.

## The flat 3/4 scenes
The graveyard and the battlefield are flat pictures: nothing leans back, so every pixel stays square. Things lower on the screen are nearer and overlap what is behind them.
- **Graveyard:** a grass texture (`tileGrass`); along the back, the dead oak and the six graveyard buildings behind the iron fence (no gate). Each grave is a bed of tilled soil (`bed`, or `bedOpen` when it's empty) with its headstone standing at its head.
- **Graveyard buildings (v47):** 48×48 sprites with 2 frames, drawn by one function each in `art.js` (`barrelFn`, `scareFn`, `yardFn`, `cryptFn`, `stallFn`, `bellFn`) with a `grand` switch: `bBarrel` … `bBell` is the regular look (levels 1–4) and `bBarrel2` … `bBell2` the grand one (level 5). The frames only move small things (a drip, a sleeve, the bell, a glow), never the whole building. `bLot` is an empty lot (stakes, string and a sign with a hammer); the Crypt's empty lot is the old `mausoleum`. `dummy` (the yard's straw dummy alone) is the training icon. They share colors `BW` (wood), `BS` (stone), `ROOF`, `IRON` and `GOLD`, set just above them. Keep each building readable at about 40 px tall: big shapes, a dark outline, one or two details.
- **Battlefield:** grass with a dirt road (`tilePath`) between the town's side (top) and yours (bottom), and the town's cottages along the top.
- In code, any old "toward the camera" move (`translate3d` with a depth) is turned into a move up the screen automatically, so the fight moves still work.

## Growing stages
A grave shows the generic seedling (`sprout`) or disturbed dirt (`dirt`) until it is 45% grown (`GROW_STAGE`), then the seed's own stage (`<id>_g`), then the ripe crop or the risen zombie.

| Seed | Growing stage |
|---|---|
| Ghost Carrot | bushy tops with the pale shoulder of the root showing |
| Moon Corn | tall stalk with a young ear and a tassel |
| Moonflower | twining vine on a stake, heart leaves and a furled white bud |
| Grin Gourd | sprawling vine, big leaves and a small green gourd |
| Ghost Pepper | bushy plant with white flowers and little green peppers |
| Gloom Plum | leafy bush with a purple flower |
| Venus Snaptrap | a rosette of small open traps |
| Spook Cap | little purple "pins" poking up from threads of mycelium |
| Corpse Lily | the giant mottled bud, still closed |
| Shambler | a hand and the top of a head breaking the soil |
| Dasher | a sneaker kicking up out of the grave |
| Lugnut | a huge head bursting out, dirt flying |
| Mossback | a mossy mound with two eyes peeking out |
| Wrapster | a bandaged hand with a loose bandage |
| Night Count | a coffin lid sliding open, red eyes inside |
| Sporeling | orange mushroom caps sprouting, an eye in the dirt |

## Fonts and buttons
Reading text uses **Jersey 15**, a free font with a soft pixel look: between the tiny pixel font and a smooth one, and its look-alike letters (5 S, 0 O) are easy to tell apart (SIL Open Font License, `fonts/Jersey15-OFL.txt`). Its small letters are short, so `font-size-adjust` scales it up about 15% to read like other fonts at the same size. **Atkinson Hyperlegible Next** (`fonts/Atkinson-*`) fills in any symbol Jersey doesn't have. The tiny pixel font **Tiny5** (`fonts/OFL.txt`) is kept only for a few big, short words: VICTORY/DEFEAT, battle shouts, damage numbers and "Level 6!". The title screen uses the same fonts as the game. Keep text at 12px or bigger, and keep small print in `--muted` (it passes the strict 7:1 contrast check on the dark panels). Corners are square; buttons and panels have a light top-left edge and a dark bottom-right edge like old game windows.

## Adding or editing a drawing
1. Open `art.js` and find the section (icons, graveyard, crops, characters).
2. Copy a similar `def(…)` and change it. Keep the `id` the game already uses. Characters: `def(key, 48, draw, 4, 48, {atk:true})`. A new zombie goes in the `zombies` list (which makes its back view `<id>_b` too) and gets its own rising stage `<id>_g`. Example: the Bogsoak (`bogsoak()`, v41) stands in a flat-colored puddle instead of a plain shadow, wears a lily pad with a frog on it, and has pond weed on its arms; its water drips are drawn into the frames, each one 4 pixels lower every frame until it splashes into the puddle, so they fall without any sliding.
3. Draw the shadow first, then shapes from back to front, then exact-color details, then `g.finish()`.
4. Run `npm run art` to see every drawing on `previews/art-sheet.png`, and `npm test`.
5. Bump the version (`npm run bump`) so phones get the new art.

## Performance
Each sprite frame is turned into a tiny SVG image of crisp squares **once**, and every copy on screen shows that same image (`art(key)` returns an `<svg>` holding one `<image>` per frame). Putting every square straight into the page would make a full graveyard tens of thousands of elements. `artRects(key)` gives the plain squares, for tools that write files and for the page's repeating backgrounds (grass, beds, fence, road, moon).

## App icon
The home-screen icon is the `appIcon` drawing (a night sky, the moon, a headstone and a hand rising from a grave). `npm run icons` rebuilds the icon files from it (needs `rsvg-convert`).

## The title screen
The title screen follows the same rules as the rest of the game: nothing tilts, spins or zooms. The logo (one flat color per letter, a single 1-pixel edge and one solid dark outline, with no extra stripes or shadow so it stays sharp) drops in once and bobs 3px in two steps; the hand plays its own 2-frame finger wiggle and shakes a few pixels now and then; stars are square and blink; a blinking pixel arrow points at Play. Leaving the title screen is a quick fade. The styles are in the "Title screen (v30)" block at the end of the CSS in `index.html`.

## Smooth motion
Most motion moves in a few big steps, like an old game. The graveyard's background and fights are the exceptions and move as smoothly as pixel art allows. In the graveyard: the tree's sway is drawn into 8 frames (`def(..., 8)`, played by the `.f8` flipbook; each frame slides the finished rows sideways, the top most, so pixels stay square), and the fog and floating lights glide. Never slant, rotate or stretch a sprite to animate it; draw the frames instead.

In fights (v35), every move glides (the step-forcing wrapper in `game.js` leaves anything inside `#battle` alone, and the "Smooth fights" CSS block does the same for CSS animations), while fighters still flip through their drawn frames one at a time. Moves are slides and hops only; a spin attack or a knockdown tumbles in exact quarter turns (`steps(1,end)` between 90° keyframes), and a fallen fighter lies at exactly 90°. `npm test` checks that no fighter is ever squashed, stretched or tilted at an odd angle during a fight.
