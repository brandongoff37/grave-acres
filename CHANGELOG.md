# Changelog




## v49 — critters wait for you instead of vanishing (2026-12-07)

- **Fixed:** opening a menu (or switching tabs, starting the walkthrough, or switching apps) while a critter was going after a crop made it disappear without being squashed, so a menu was a free way to get rid of one. Now critters **freeze where they are** whenever something covers the graveyard: nothing moves and nothing gets eaten while they're frozen. When you come back they carry on, and one that was already nibbling waits at least a second and a half before its bite, so you always get a fair chance to squash it.
- Critters also freeze while the level-up card is showing, since it can cover the spot where one is eating.
- Tools: the playtest checks that a menu, another screen and the game going into the background each freeze critters, that nothing is eaten meanwhile, that they come back, and that they can still be squashed.

## v48 — graves keep answering taps on iPhones (2026-12-07)

- **Fixed:** on iPhones, after a few minutes of play, tapping a grave could stop doing anything (no seed list, no harvesting) until the game was closed and reopened. Other buttons kept working. The cause: iPhones send a finger's lift-off to the exact picture it first touched. If the game redrew that grave while the finger was down (a crop ripening, a new growing stage), the lift-off went to a picture that was no longer on the screen, the game thought that finger was still down, and every later tap in the graveyard looked like the start of a two-finger pinch, so it was ignored.
- Now a grave or building isn't redrawn while a finger is on it (it updates the moment the finger lifts), and a fresh tap, switching apps or locking the phone clears any finger the game lost track of. Pinch zoom works as before.
- Tools: the playtest now reproduces the lost lift-off, checks that the next tap still opens the seed list, that a real two-finger pinch still works, and taps empty graves over and over with real touches while crops ripen next to them.

## v47 — a real economy: slower growing, a living market, special orders, buildings, training and endless conquest (2026-12-06)

The big one. Coins used to pour in far faster than there was anything to buy (a bot playing the game beat The Capital 26 minutes in and sat on hundreds of thousands of useless coins), so the economy has been rebuilt from the ground up.

- **Crops and zombies take real time now.** Ghost Carrots still pop up in 20 seconds and Moon Corn in a minute (they pay the most per minute while you're playing), but bigger crops take minutes to hours: Grin Gourds 8 minutes, Ghost Peppers 20, Gloom Plums 45, Spook Caps 2 hours, Corpse Lilies 4 hours. They pay far more per harvest and stay ripe 3 times as long as they took to grow, so plant them before you put the phone down. Zombies take 1 minute (Shambler) to 2 hours (Sporeling). Timers show hours. Graves you already had growing keep the same share of the way done.
- **Levels take longer** and matter more: each one opens new seeds, towns, soil feeds and building upgrades, and the level-up card says which. The Capital takes about 10 days of regular play instead of half an hour.
- **A living market.** Every crop you sell knocks its price down a little for a couple of hours, so a mix of crops pays better than 20 of the same one. One crop a day is in hot demand at 1.5 times the price. The Market shows today's prices, and so does the seed list.
- **Special orders.** From level 2, townsfolk post orders for a bundle of crops and pay 2.4 times the normal price, plus XP and sometimes bones. Your harvests fill them automatically. A small row on the graveyard screen shows the next one due; the Market shows them all.
- **Six graveyard buildings**, each with 5 levels, standing behind the back fence where you can watch your graveyard grow: the **Rain Barrel** (new plantings start watered, then grow faster), the **Scarecrow** (fewer, slower critters), the **Training Yard** (train your zombies), the **Crypt** (the old crypt, restored: room for more zombies), the **Market Stall** (more and better orders, prices recover faster) and the **Bell Tower** (defenders fight harder against torch mobs). Each has its own pixel art and a grand look at level 5. The top two levels cost bones too.
- **Zombie training.** With a Training Yard, tap a zombie to train it: +7% attack and health per level, up to level 20. Each level costs more than the last (bones too, from level 6), so there's always something worth buying. Trained zombies crawl home after a fall far more often.
- **Endless conquest.** Past The Capital the map keeps going: region after region of new towns, each tougher and richer, with a lord's keep at the end of each region. A town you overrun takes time to rebuild before you can raid it again, and repeat raids pay less each time.
- **Know the cost before you raid.** The squad sheet now says how many zombies will likely fall, even on an easy win.
- **Torch mobs, retuned.** Their strength now follows your level from a tuned table instead of growing with every raid, so a fresh horde has a fair chance, while a trained horde with a Bell Tower holds the line. A mob that wins goes home to celebrate, so the next one comes later. They steal 10% of your coins, at most 60 per level (half with a level-5 Bell Tower).
- **Rewards that keep up.** Daily streak, job and level-up rewards grow with your level, goal rewards were resized, and there are 24 goals (was 14), including building, training, orders and conquering new regions. New daily jobs: fill an order, squash critters, train zombies.
- Fixes: a Corpse Lily that blooms is sold for 5× instead of going to an order; time labels drop empty parts ("1m", not "1m 0s").
- Tools: `npm run economy` plays three kinds of player (a 3-hour binge, 10 minutes six times a day, 5 minutes three times a day) on a fast clock with the real game code and checks the pacing targets in `docs/DESIGN.md`. It runs as part of `npm run check`. The balance report checks torch mobs against untrained and trained squads. The playtest checks every new system and that old saves carry over.

## v46 — one bite eats the crop (2026-12-04)

- **Critters are deadlier.** A Grave Rat or Rot Beetle that reaches a crop now eats the whole thing in one bite, about 3 seconds after it starts nibbling. The crop is gone, the grave is left empty for replanting, a spray of leaf bits flies up ("Ghost Carrot eaten!"), and the critter runs off, full. Squash them fast!
- The chewed-leaf marks and the "sells for less" price cut from v45 are gone, since a bitten crop no longer survives.

## v45 — critters, swaying crops, and the timer below the crop (2026-12-04)

- **The timer and growth bar no longer cover your crops.** The countdown now sits at the bottom-left corner of each grave, half over the grave's edge and half in the gap below, and the growth bar is a thinner line beside it. The soil-feed icon moved up to the top-left corner to make room.
- **Every crop stage moves a little.** Seedlings, every in-between growing picture (crops and rising zombies) and withered stalks now sway gently, each grave at its own pace, and the dirt over a zombie seed stirs as something moves underneath. Ripe crops still sway as before.
- **Critters!** From level 2, while you're looking at your graveyard, a Grave Rat or a Rot Beetle sometimes scurries in (sometimes two) and starts nibbling a crop. Tap it to squash it flat (+2 coins). Leave it, and every few seconds it takes a bite: each bite takes 20% off what that crop sells for, up to 3 bites, and the grave shows a chewed leaf per bite. They only come while you're watching the graveyard, so nothing gets eaten while you're on another tab or away from the game.
- Real-garden tie-ins: rats won't touch a Ghost Pepper (the burn drives off mammals), and a beetle that goes for a Venus Snaptrap gets snapped up.
- Critter sounds: a rustle when one runs in, a crunch per bite, and a squeaky or crunchy splat when you squash one.
- How to play explains critters, and the Ghost Pepper and Snaptrap traits mention them.

## v44 — zombies reach outward (2026-12-04)

- When a zombie reaches for the townsfolk, its arms now go **out, away from its body**, instead of curling in toward its chest or head. From behind (in fights) the arms rise up and out past the shoulders, clear of the head; from the front they reach down and out toward you. They stay at a slant, so arms are still never held straight out to the sides. When it grasps, its hands stretch a little further out.

## v43 — redrawn characters: slimmer, more detailed, and zombies that reach (2026-12-04)

- **Every zombie and townsperson is redrawn** with slimmer, better-defined bodies: a head on a neck, shoulders and a waist, arms in two pieces with elbows and hands, legs with knees and shoes. Each part is shaded and outlined on its own, so the figures read clearly even small.
- **More detail.** The Shambler has stitches, rips and a rope belt; the Dasher's track jacket has a zip and its legs jog in place; the Lugnut has big fists, a bib with buttons and a scar across his scalp; the Mossback wears a moss mantle with a flower; the Wrapster trails a loose bandage; the Night Count's cape has a red lining and a high collar; the Sporeling has three caps and drifting spores; the Bogsoak drips into its puddle. The farmer has overalls with a bib pocket, the constable a mustache and a whistle, the sheriff a vest, star and buckle, the guard a tabard and nose guard, the knight plate bands and a visor with breathing holes, the wizard a long beard and a starry robe, the dog four legs and a collar tag, and the Scarecrow-Bot jointed arms with straw fingers.
- **Twice the animation frames.** Every character now has 8 idle frames instead of 4. Townsfolk breathe, blink and sway their tools.
- **Zombies reach for the townsfolk.** No zombie holds its arms straight out to the sides anymore. They stand with their arms hanging, then every so often raise them toward the townsfolk, grasp, and lower them again, over and over. Each zombie reaches at its own time, so a row never moves together. In fights (seen from behind) their hands rise beside their heads; in the Horde (seen from the front) they reach toward you. The Lugnut still raises both fists over his head to smash.

## v42 — grounded skylines, slower fights, and fight voices (2026-12-04)

- **No more floating buildings.** In every fight, each building along the horizon (town houses, barns, the town's landmark, and your own graveyard's gargoyle, headstones, mausoleum and lamp post at home) now stands on the grass below the horizon, on its own grassy bank with a stone footing.
- **Slower fights.** Each move takes 1.3 seconds instead of 0.9, and the hit flashes, damage numbers, tumbles and knockdowns play longer to match. Speed ×2 and ×4 still speed everything up.
- **Hit sounds.** Every blow lands with a thump (harder with a crack on a critical hit), metal rings when a Town Guard, Knight or Scarecrow-Bot gets hit, and a Bogsoak's slap splashes.
- **Every fighter has a voice.** Whoever gets hit cries out in its own voice: a slow Shambler groan, a Dasher snarl, a deep Lugnut grunt, a gurgling Mossback, a Wrapster muffled under bandages, a bubbly Bogsoak, a hissing Night Count, a wheezing Sporeling, and for the townsfolk an "oof!", a higher "hup!", "oh!", a gruff "agh", armored grunts, a quavering wizard, a yelping dog and a buzzing robot. Two of the same kind never sound quite alike, and mutants sound deeper.
- **Knock-out sounds.** A fighter knocked out gives a long falling cry, then the thud of its body hitting the ground (armor clatters, the robot powers down, a Bogsoak splashes, a Sporeling puffs). Burns sizzle and a douse splashes.

## v41 — the Bogsoak, a fireproof swamp zombie (2026-12-04)

- **New zombie: the Bogsoak** (level 7, 170 coins, grows in 4m 20s, attack 6, health 36). A waterlogged swamp zombie with a lily pad for a hat (a little frog rides on top), pond weed hanging off its arms, water dripping off it frame by frame, and a puddle at its feet. It rises from the grave lily pad first, out of a bubbling puddle.
- **Waterlogged:** wet things can't burn until the water boils away, and the Bogsoak is soaked right through. Torches can't set it on fire (you'll see a puff of steam, "Fizz!", and "too soggy to burn" in the log), and at the start of each of its turns it sloshes swamp water over the burning squadmate who's worst off and puts the fire out ("Doused!"). Then it still attacks, with a wet slap that splashes water.
- **Your graveyard knows it.** When a torch mob comes, a Bogsoak counts 40% stronger when your defenders are picked, because one holds the line about as well as a Night Count. With a level-10 horde, one Bogsoak takes the defense from 50% (with a Mossback in that slot) to 58%, and two take it to 71%. At level 7 two Bogsoaks win about 89% of the time. Raids still pick by plain power, where a Bogsoak is a sturdy but plain fighter.
- How to play has a new "Fight fire with water" tip, and the torch mob card and warning mention Bogsoaks from level 7.

## v40 — torch mobs bring fire (2026-12-04)

- **Torches burn.** Every hit from a torch sets the zombie on fire. A burning zombie loses 8% of its health at the start of each of its next 2 turns, and another hit lights it again. Burning zombies wear a flickering flame, sparks fly when the fire bites, and the fight log says "and sets them on fire" and "is on fire and burns for 2". Mob dogs just bite, and town raids never burn.
- **Burned for good.** Zombies who fall to a torch mob crawl back only 1 time in 10 (it's still 1 in 5 after a raid). The result card now says how many defenders "burned up for good".
- **Deadlier at every level past the start.** Typical home hordes now lose about 2 defenders for good to a level-4 mob (was 1.5) and 4 to 5 at levels 7 to 10 (was 3), and win a little less often (about 72% at level 4, 38% at level 7, 61% at level 10). Level-2 mobs are still an easy win for new players. The townsfolk's plain hits are a touch softer (`MOB_ATK` 0.75 → 0.7) because the fire now does much of the damage.
- How to play, the torch mob card and the design notes explain the fire.
- **Bug fix:** the Sporeling's Spores ability now really does its splash damage. Since v37 the fight log showed "Spores drift onto …" but the second townsperson never lost the health.

## v39 — holes in the wall, and a bigger sky (2026-12-04)

- **The wall breaks open in holes.** Instead of the whole wall falling, it breaks open right where the Lugnuts hit it. Two Lugnuts always knock **one hole**; every extra Lugnut knocks one more (three Lugnuts, two holes; four, three).
- **Through the wall one at a time.** Each hole lets one zombie squeeze through per round. Once through, a zombie walks into the townsfolk's yard and hits in full; everyone still behind the wall keeps attacking from a distance at half damage ("hits Farmer for 3 from behind the wall"). More holes get your horde through faster.
- **A more compact battlefield with more sky.** The night sky is taller with the moon high in it, fighters stand in one row on each side (they shrink a little on narrow screens instead of wrapping onto a second row), and the road is narrower. The wall now runs along the zombies' side of the road, so the road is the townsfolk's yard. On small phones the whole fight now fits the screen, and on computers the fight scene no longer stretches as the fight log grows.
- The "Raiding …" label is back in the top corner of the sky.
- Towns retuned for the slower push through the wall (first tries still about 90% at the teaching towns, 25–35% in the middle, ~85% at The Capital with mutants). Cobble Creek's wall eased slightly (46 → 40) so it stays winnable for a level-5 squad.

## v38 — tougher town walls (2026-12-04)

- **Walls are harder to break, and get harder town by town.** Wall strength goes 20, 28, 36, 46, 56, 66, 80 from Pickleton to The Capital (it was 12 → 48), and still grows each time a town rebuilds. Two Lugnuts now need about 10 slams to bring down Cobble Creek's wall, 12 at Fort Turnip and 14 at Castle Kale (it was 6–9).
- **The Capital is a fortress.** Two ordinary Lugnuts almost never break its wall. Bring three (it falls about 4 times in 10), four (about 9 in 10), or mutant or veteran Lugnuts.
- Each town's townsfolk were retuned so first tries stay in the same "harder but winnable" range: about 90% at Pickleton and Hayford, 25–35% from Mudbury to Castle Kale, and about 85% at The Capital with 3 mutants. Since the wall stands longer, more of each fight is spent at half damage, so fights in the walled-up towns run a little longer.

## v37 — town walls, Wallbreaker Lugnuts, tougher townsfolk, and wrecked graves (2026-12-04)

- **Every town has a wall.** It runs along the townsfolk's side of the road in raids. While it stands, your zombies only do **half damage** to the townsfolk ("hits Constable for 2 over the wall").
- **Lugnut's new ability: Wallbreaker** (it replaces Tough). Every turn the wall stands, each Lugnut slams it instead of attacking, and hurts himself doing it (7% of his health each time, which can knock him out). The townsfolk patch the wall back up between rounds, so **one Lugnut can never break it**, though he'll keep trying. **Two or more** Lugnuts hitting it in the same round wear it down until it falls to rubble ("WALL DOWN!"), and from then on every hit lands in full. The wall shows cracks and a strength bar while it's being battered.
- **Townsfolk have 50% more health**, so fights last about 2 to 2½ times longer. Raids are **harder but winnable**: each town's attack was retuned so a typical first try wins about 90% at Pickleton and Hayford, about 25–35% from Mudbury to Castle Kale (it was 40–60%), and about 85–90% at The Capital with 3 mutants.
- **Torch mobs wreck graves.** When a mob wins, it ruins graves: 1 for a small mob, up to 4 for the biggest. Whatever was growing there is lost, and a wrecked grave (torn-up soil, a snapped headstone) can't be planted until you tap it and pay to repair it (20 + 10 × your level coins), or repair them all at once. Ghost Peppers are still too hot to touch. Mobs still steal 15% of your coins, and they hit a little softer to make up for their extra health.
- **Better odds.** The Easy / Fair / Risky / Deadly labels now come from 40 quick practice fights with your squad (wall and all), since a simple power comparison can't account for the wall. The squad picker also tells you whether your squad can break the wall.
- How to play explains walls, Wallbreaker and wrecked graves.

## v36 — a night sky over fights, and staggered houses (2026-12-04)

- **A sky behind the fight.** A strip of pixel-art night sky now runs across the top of the fight scene: darker at the top and lighter toward the horizon, with stars and a line of distant hills. The moon hangs in the sky instead of looking like it's sitting on the grass.
- **Staggered houses.** The town's buildings no longer stand in one straight row. Two small, dim ones sit far back near the hills, two bigger, brighter ones stand up front, and the middle one (the fort, castle or capitol on the bigger towns) stands behind and between them, so the town has depth.
- The "Raiding …" label now sits at the left end of the dirt road like a sign, so it doesn't cover the houses.

## v35 — smooth fights (2026-12-04)

- **Fights glide.** Running in, lunges, hops, knockbacks, sparks, damage numbers, screen shakes and the loot chest used to move in jerky steps about 12 times a second. Now they move smoothly, like the graveyard's background. Fighters still play their own drawn frames (the idle loop and the attack pose).
- **No more squashed or tilted fighters.** The old moves squashed, stretched, slanted and tilted the characters, which warped their pixels. Now every move is a slide or a hop. Spin attacks and knockdowns tumble in quarter turns (a picture turned exactly 90° keeps its pixels square), and a fallen fighter lies at exactly 90° instead of 84°.
- **Calmer idle.** Between turns, zombies sway a pixel side to side and townsfolk bounce on their toes, instead of the old tilt-and-squash. Their drawn breathing frames do the rest.
- A critical hit shakes the screen hard instead of zooming in (zooming blurs pixel art).

## v34 — smoother graveyard motion, and a building for every town (2026-12-04)

- **The tree sways smoothly.** Its sway used to be a slant on the whole picture that moved in four big jumps, which warped the pixels. Now the sway is drawn into the tree itself as 8 frames: the top bends one pixel at a time and eases back, as fluid as pixel art gets without stretching anything. The title screen's tree sways the same way.
- **The fog and the floating lights glide** instead of jumping. The fog used to move only once every 6½ seconds.
- **Every town has its own building**, shown in the town list and along the skyline when you raid it:
  - Pickleton: a green cottage with a pickle barrel by the door
  - Hayford: a red barn with a hay loft and hay bales
  - Mudbury: a round mud hut under a tall straw roof, with a puddle
  - Cobble Creek: a cobblestone cottage with a waterwheel in the creek
  - Fort Turnip: a log fort with a watchtower flying a turnip flag
  - Castle Kale: a stone castle with kale banners
  - The Capital: a white hall with columns and a golden dome
- Beaten towns now keep showing their own building (they rebuild, after all) instead of a ruin; "rebuilt ×N" still shows how many times you've overrun them.

## v33 — no more cross headstones (2026-12-04)

- **The two cross headstones are gone.** The stone cross is now a **stone obelisk** (a tall pointed pillar on a stepped plinth, with a carved band and moss), and the crooked wooden cross is now a **leaning wooden post with a little glowing lantern** hanging from its arm. Every grave keeps the same spot in the pattern, so the graveyard still has the same mix of stones, wood, a gargoyle and an urn. The town skyline in fights uses the new markers too.

## v32 — a sharper title logo (2026-12-04)

- **Fewer layers on the GRAVE ACRES logo.** Each letter used to stack a light highlight stripe, a raised edge, a second darker band and a soft shadow, so every bar had four thin stripes and the logo looked fuzzy. Now each letter is one flat color with a single solid 1-pixel edge for depth and one dark outline all the way around. Still pixel art, just sharper.

## v31 — a more hand-like zombie hand (2026-12-04)

- **Redrawn zombie hand** (title screen, top bar and menus): four separate fingers of different lengths (the middle one longest, the pinky shortest), each with a knuckle crease and a fingernail; a thumb angled out from the side; knuckles across the back of the hand; a stitched scar; and a torn sleeve at the wrist, half buried in the dirt. Each finger is shaded like a small rounded tube. The second animation frame curls the fingertips in, like it's grabbing at the air.
- **App icon** redrawn to match: four fingers with gaps between them and an angled thumb, instead of the old three-finger mitten.

## v30 — a tighter title screen (2026-12-04)

- **Crisp pixel motion.** The logo used to tilt back and forth in 3D and the zombie hand rocked side to side, which stretched and smeared the pixel art. Now the logo drops in once and bobs in two clean steps, and the hand wiggles its fingers and now and then shakes as if it's clawing out of the ground.
- **Pixel details.** Square stars that blink (two are little plus-shaped sparkles), the moon moved clear of the logo, a hard pixel shadow under the logo, and a strip of pixel grass for the ground instead of a flat slab.
- **Play button.** A blinking pixel arrow points at Play instead of the soft glow. The menu pops in from the bottom when the game opens, and leaving the title screen is a quick fade instead of a blurry zoom.
- **Text.** Bigger, brighter tagline and buttons, sized to match the logo on computers. Returning players see their level, zombies and coins with little icons.
- **Layout.** On tall phones the logo, scene and menu sit together in the middle of the screen. On small phones, the New game panel's buttons wrap instead of getting cut off.

## v29 — text with a soft pixel look (2026-12-04)

- **In between pixel and smooth.** Reading text now uses Jersey 15, a free font with a soft pixel look. It's easier to read than the old tiny pixel font but still fits the game's style. It takes the same space as v28's text, so nothing moved.
- **The title screen matches the game.** The Play button and the rest of the start menu now use the same font as the in-game text.
- Works offline like before; the old clear font stays as a backup for any symbol Jersey 15 doesn't have.

## v28 — easier-to-read text (2026-12-04)

- **A clear font for reading.** Menus, tips, the battle log, the walkthrough and How to play now use Atkinson Hyperlegible Next, a free font made by the Braille Institute so letters that look alike are easy to tell apart. It comes with the game, so it works offline.
- **Pixel lettering only where it shines:** VICTORY/DEFEAT, battle shouts, damage numbers, "Level 6!" and the Play button.
- **Bigger small print.** Nothing is smaller than 12px now, and the gray small print is lighter so it stands out from the dark panels.
- **Shorter tips.** The graveyard tip is now short lines that fit beside the graveyard on a sideways phone; the Horde tip is shorter too.
- **Fixed:** on the level-up card, the bold words in the message (like the new seed's name) were showing as big headline text on their own lines. Now only "Level 6!" is big.
- **Fixed:** a zombie's attack and health numbers no longer split across two lines on its card.

## v27 — hi-bit pixel art, top-down 3/4 view, and a pile of fixes (2026-12-04)
**A whole new look.** Every picture in the game is redrawn as **hi-bit pixel art in a top-down 3/4 view**: the camera looks down at an angle, so you see the tops of things as well as their fronts. Shapes are lit like real objects, with rich color ramps, soft colored outlines, ground shadows and a cool moonlight edge.
- **Flat 3/4 scenes:** the graveyard and the battlefield are now flat pixel scenes instead of tilted boards. Grave beds of tilled soil sit on the grass, each with its headstone at its head.
- **Mausoleum, no gate:** the gate is gone; a stone mausoleum stands by the dead oak, further back behind the iron fence.
- **Full-body characters:** every zombie and townsperson is drawn head to toe, with a 4-frame breathing loop and an attack pose. In a fight your zombies show their backs as they face the town.
- **Unique growing stages:** each of the 16 seeds has its own in-between picture before it ripens (a young ear of corn, a closed corpse-flower bud, a coffin lid creaking open …).
- **Pixel animation:** everything moves frame by frame, like a classic game.
- **Pixel font and buttons:** Tiny5, a free pixel font picked because its 5 and S, and C and O, are easy to tell apart; square, beveled buttons and panels.
- **New app icon** and a pixel-letter title logo.

**Fights:**
- slower by default (900 ms a step), so every move can be followed
- the Speed button cycles ×1, ×2 and ×4
- Skip to result is still there, and a new gear-menu setting skips every fight

**The level-up message** stays up 8 seconds (tap it to close it sooner).

**Wording:** "farm" is gone from everything players read. It now says **graveyard** or **harvest** to match the game.

**Fixes found in the audits:**
- **Speed:** drawing pixels one square at a time made a full graveyard tens of thousands of elements (10 frames a second); each sprite is now built once as an image (back to 60).
- **Disappearing sprites:** the flipbook frames sometimes all hid at once, making sprites vanish.
- **Old saves:** saves with fast fights turned on came back at ×1 (now ×2).
- **Spook Cap look-alike:** the first Spook Cap drawing looked too much like a famous video-game mushroom, so it's purple with glowing spots now.
- **Sideways fit:** the graveyard didn't fit a sideways phone until the beds were reshaped.

## v26 — a full How to play guide, and a walkthrough (2026-12-03)
**How to play** is now a full guide with 9 sections you open with a tap:
- planting and harvesting
- water, soil feeds and the moon
- every crop's garden trait
- zombies and your horde
- raiding towns
- torch mobs
- the Market and every day
- levels and goals
- saving and playing anywhere

Its numbers come straight from the game's own settings, so they stay accurate when the rules change. It opens from the start screen and from the gear menu (**Help → How to play**).

**Walkthrough:** new games now offer a one-minute guided tour. It dims the screen and lights up one important part at a time with a short explanation: planting, growing and harvesting, Harvest all, zoom and the watering can, goals, level/coins/bones, then the Horde, Raid and Market tabs and the menu.
- **Skip** is on the welcome and on every step (Esc works too). Back and Next move between steps, or use the arrow keys on a computer.
- It works on phones (either way up), tablets and computers, and moves itself if you turn the phone.
- Replay it any time from the gear menu (**Help → Walkthrough**) or the start screen's How to play.
- Torch mobs wait until it's finished.

## v25 — the sideways layout on computers, and New game (2026-12-03)
**Computers and tablets** now get the same layout as a phone turned sideways: tabs down the left, the graveyard 5 across in the middle, and Harvest all, the goal and tips on the right. Before, a computer showed the tall phone layout and the graveyard ran off the bottom of the screen.
- Everything is sized up for a big screen: wider tabs and side column, deeper graves so the yard fills the screen, a bigger fight with bigger fighters, and a bigger title screen on tall monitors.
- Roll the **mouse wheel** over the graveyard to zoom in and out at the pointer, then drag to look around. Laptop trackpads work as before. The help text says "mouse wheel" on computers and "pinch" on phones.
- Narrow or squarish windows keep the upright layout. Phones are unchanged.

**New game** on the start menu (once you have a farm): it says exactly what will be erased, offers to copy your save code first as a backup, and only erases after you tap **Erase and start over**. Your sound settings carry over, and you get the first-time welcome again. If the browser won't let the game save (some private-browsing modes), nothing is erased and it tells you. The gear menu's "Start a new farm" now keeps sound settings too.

## v24 — new crops and zombies, and garden-science traits (2026-12-03)
**Four new crops**, each with a hand-drawn picture:
- **Moonflower** (level 2): a night bloomer. Picked between 8 pm and 6 am, it sells for 50% more.
- **Ghost Pepper** (level 4): hot enough that torch mobs won't trample it.
- **Venus Snaptrap** (level 6): carnivorous, so it always grows at Blood Meal speed for free. Soil feeds would burn its roots, so they can't be used on it.
- **Corpse Lily** (level 9): 1 harvest in 10 is a rare bloom that sells for 5×.

**Every older crop has a trait too, based on real gardening:**
- Ghost Carrots keep in cold ground: they last twice as long before withering.
- Moon Corn is wind-pollinated: +5% for every other Moon Corn in the graveyard (up to +40%).
- Grin Gourds planted alongside Moon Corn grow 25% faster (the "Three Sisters").
- Gloom Plums sell for 25% more while a Moonflower is growing (it draws the pollinators).
- Spook Caps spread through their mycelium: 1 in 4 sends up a free Spook Cap in an empty grave.

Traits are explained in the seed list and the Tend sheet, and the floating coins say when one paid off (e.g. "Wind-pollinated +20%").

**Two new zombies:**
- **Mossback** (level 5): the moss on its back photosynthesizes, healing 3 health every turn.
- **Sporeling** (level 9): a fungus zombie whose spores splash half of each hit onto a second townsperson. It has its own drifting-spore animation in fights.

**Fixes found in the audits:** both new zombies were first weaker in real fights than the zombie a level below them, so they were strengthened (Mossback attack 4 → 5, Sporeling attack 11 → 12 and health 26 → 28). The seed list now shows the Ghost Carrot's longer wither time. Harvest all counts the corn and Moonflowers once before digging anything up, so every ear of corn gets the same bonus. A doctored save can't give the Three Sisters bonus to other crops or put a feed on a Snaptrap. A burst of Corpse Lily blooms during Harvest all shows one message instead of a stack.

New art: `moonfl`, `pepper`, `trap`, `lily`, `moss`, `spore`. Old saves need nothing: new fields are filled in automatically.

## v23 — crops grow 40% faster (2026-12-03)
- Every crop now grows in 60% of the time: Ghost Carrot 12s (was 20s), Moon Corn 27s (45s), Grin Gourd 54s (1m 30s), Gloom Plum 1m 48s (3m), Spook Cap 3m (5m). Prices, XP and coins per harvest are unchanged, so crops pay about 1.7× as much per minute.
- How long a ripe crop lasts before it withers is unchanged (5m, 5m, 6m, 12m, 20m), so faster crops aren't less forgiving.
- Zombie seeds are unchanged, so raid and torch-mob balance stays the same.

## v22 — the Market, crop upgrades, daily streak and jobs (2026-12-03)
**The Market** (a new fourth tab) is where you get your soil feeds now.
- **Buying feeds:** buy bone meal, blood meal, worm castings, bat guano and Moonlit Mulch one bag at a time, or in 5-packs for 10% off. Bags go into your bag, and tapping a watered grave (or *Tend every grave*) uses one. With none left, the button reads **Buy** and takes you to the Market.
- **Deal of the day:** one feed is 40% off, a different one each day.
- **Crop upgrades** (permanent): each crop has *Bigger harvest* (+15% sell price per level) and *Faster growth* (10% less time per level), 3 levels each. Graves already growing speed up from the moment you upgrade, keeping their progress.

**Reasons to come back every day**
- **7-day reward streak:** this replaces the flat daily bonus. Open the game on back-to-back days to climb from 30 coins up to a golden reward on day 7 (200 coins and 3 bones). Miss a day and it starts again at day 1. Coming back shows the day's reward right away.
- **Today's jobs:** three small jobs each day, picked to suit your level ("Harvest 12 crops", "Win a raid", "Buy 3 bags at the Market"…), each with a reward, plus a bonus for finishing all three. They reset at midnight, even while the game is open.
- **Something to claim:** a dot on the Market tab.
- **Ready count:** the browser tab shows how many graves are ready, e.g. "(3) Grave Acres", and installed copies of the game show it on the app icon where the phone supports badges.

**Fixes found in the audits:** a level-1 player's third job had no feed to give as a reward and broke; a damaged save could show a "0-day streak"; damaged or doctored job lists are now thrown away and rolled fresh.

New art: `stall`. Old saves gain `up`, `streak`, `streakDay`, `claimedDay` and `quests` automatically. Bags already in your bag from v21 (compost, loot chests) carry over.

## v21 — livelier fights, full moons, named zombies, loot chests (2026-12-03)
**Fights are fully animated now.** Fighters no longer slide around like cut-outs:
- Between turns, zombies shamble and sway in place and townsfolk bounce on their toes.
- Every attack winds up, crosses the field in that fighter's own way, strikes, and recovers. The Shambler and Wrapster lurch, the Dasher dashes and leaves afterimages, Lugnut leaps and ground-pounds, Night Count glides. Townsfolk run in, the Guard Dog pounces, the Scarecrow-Bot spins, and the Sheriff and Hedge Wizard fire from where they stand (a slingshot pebble, a spark of magic).
- Hits land with a white flash, knockback, sparks and a slash drawn for the weapon: claws, a sword arc, a pitchfork jab, a shove, a bonk. Critical hits shake the screen, punch in, and call out "CRITICAL!".
- A knockout sends the fighter flying and spinning. Townsfolk see stars; zombies go out in a puff of green smoke.
- Special moves have their own effects: a red drain stream back to the Night Count, bandages winding round a wrapped fighter, a hay bale popping up to block, a gold flash when a fallen Farmer rallies the others, the Guard Dog running in from the side, and a healing orb from the Hedge Wizard.
- Both sides march in and "FIGHT!" is called; the winners cheer under confetti. With reduced motion turned on, fights play without any of this, as before.

**Farm**
- **Water all / Feed all:** a new watering-can button (next to the zoom buttons) opens *Tend every grave*.
- **Compost heap:** every withered crop you clear goes on the heap; each 3 make a free bag of Worm Castings.
- **Well tended:** a grave that gets water *and* a feed gives +25% XP when you dig it up.
- **Full moon (the real one):** for about three nights around each full moon, a big moon hangs over the graveyard, a moon chip shows in the header, and anything planted grows 25% faster.
- **Moonlit Mulch** (level 3, 25 coins): only sold under a full moon and during Halloween week. Grows 30% faster, crops sell for 25% more, and zombie seeds are twice as likely to rise as mutants.

**Horde**
- **Every zombie has a name** (older zombies get one when you load this version), shown on its card and used in the battle log.
- **Veteran stars:** each won fight a zombie survives earns a star, up to 3, for +5% attack and health each.

**Raids**
- **Loot chest:** every raid victory drops a chest on the result card. Tap it to open: bonus coins, bones, a free bag of feed, or (rarely) a golden chest. The prize is added even if you don't open it.

New art: `mulch`, `moon` and `chest`. Old saves gain `bags`, `compost` and zombie names automatically.

## v20 — soil feeds (2026-12-03)
- **Four soil feeds** to go with water, each based on a real garden fertilizer and each doing its own job. They unlock as you level up. Tap a grave you've already watered to open **Tend this grave**; each grave takes one feed per planting.
  - **Worm Castings** (level 2, 8 coins): ripe crops last 3× as long before they wither. Zombies rise with +10% health.
  - **Blood Meal** (level 3, 15 coins): grows 60% faster, on top of water (2.16× with both).
  - **Bone Meal** (level 4, 1 bone): crops sell for 50% more. Zombies rise with +10% attack.
  - **Bat Guano** (level 6, 40 coins): crops have a 1 in 3 chance of a double harvest (coins and XP). Zombie seeds are 3× as likely to rise as mutants (30% instead of 10%).
- A fed grave shows its little feed sack next to the water drop. The level-up card announces each new feed. Fed zombies say so on their card.
- Adding water or a feed partway through keeps the progress a grave has already made. A quick double-tap on a dry grave now waters it once and stops there.
- Balance: a squad raised entirely on bone meal or worm castings wins about 15–20 points more often than an unfed one (for example Castle Kale 43% → 62–64%). Unfed balance is unchanged.
- New sack icons in `art.js` (`worm`, `blood`, `bonemeal`, `guano`). Playtest: new checks for the Tend sheet and every feed.

## v19 — zoom in on your graves; only the back fence stays (2026-12-03)
- **Zoom:** pinch the graveyard to zoom in up to 3×, drag with one finger to look around, and pinch back out. The magnifier buttons do the same (next to Harvest all when upright, in the sky above the graveyard when sideways), and on a computer use ctrl + mouse wheel. The graveyard is re-drawn at the bigger size, so crops stay sharp and the 3D look doesn't change. While your fingers are still moving it only stretches the picture, so pinching stays smooth. Drags and pinches never count as a tap on a grave, and turning the phone goes back to normal.
- **Simpler graveyard border:** the fences down both sides, the low stone wall along the front, and the two stone pillars with lanterns are gone. Only the back fence, with its gate and the dead oak, is left, to show the depth. Sideways, the space this frees goes to bigger graves (about 4 px wider each).
- **Smoother:** the drifting ground fog was being repainted from scratch every frame. It now slides as one finished picture and looks the same, roughly doubling the frame rate on the Harvest screen in testing.
- New magnifier icons (`zoomIn`, `zoomOut`) in `art.js`. Playtest: new checks for pinch, drag, tap-while-zoomed, the zoom buttons, and that only the back fence is drawn.

## v18 — four fixes from the phone audit (2026-12-03)
- **Fixed: "Harvest all" vanished when a torch mob was on its way (sideways).** The red warning box pushed the button off the bottom of the screen, and that column can't scroll. Harvest all now sits at the top of the right-hand column, the warning is a short one-liner when the phone is sideways ("A torch mob is coming in 1:39!"), and on very short screens the goal box drops its trophy picture so the Claim button still fits.
- **Fixed: the Victory card disappeared by itself.** The town list redrew over the battle result within 5 seconds. The result now stays until you tap the button or another tab. After a mob fight you go back to where you were, and the button no longer says "Back to the graveyard" on the next raid. A mob that turns up while a result card or pop-up is open waits for you and is still fought on screen.
- **Fixed: fast taps could spend coins.** Tapping a ripe crop two or three times quickly harvested it, opened the seed list, and pressed whatever button landed under your finger (often "Plant 8 at once"). A grave you just harvested now ignores a second tap for a third of a second, and a pop-up ignores taps for half a second after it opens.
- **Fixed: Play was off the screen on the title screen when the phone was sideways.** Sideways, the logo and scene now sit on the left and Play, Sound and How to play on the right, sized to fit the height. The upright title screen can no longer be dragged side to side.
- Playtest: new checks for all four, plus a shorter sideways screen size (a phone with the browser's bars showing).

## v17 — stone pillars and a bigger graveyard (2026-11-20)
- The iron lamp posts at the front corners are now **stone pillars** (the same stone as the gate) with a **small lantern on top** of each. Only the lantern light flickers.
- **Landscape:** the graveyard now fills as much of the screen as it can between the tab buttons and the right-hand column, without touching either. It sits higher, and the graves are wider on long phones and a bit squarer on shorter ones, so the yard grows into the empty space.
- The playtest now checks that the yard and pillars fill most of the space and stay clear of the buttons and the bottom of the screen.

## v16 — sound comes back on its own (2026-11-20)
- **Fixed: no sound even with both volumes up.** Phones can pause a game's sound by themselves (turning the screen, a call, switching apps), and iPhones call that "interrupted" rather than "suspended", which the game didn't check for. Any tap now wakes the sound back up, and so does turning the phone.
- On iPhones the game now tells the phone it plays media, so the sound isn't muted by the ring/silent switch (Safari 16.4 and later).
- Play starts the sound first and only then asks the screen to turn sideways.

## v15 — let the installed app turn sideways (2026-11-20)
- **Fixed: the installed app stayed upright when the phone was turned.** Its settings file (`manifest.json`) still said portrait only, which pins an installed app upright no matter what the game asks for. It now says `any`, so the screen follows the phone. On Android the game still asks for upright on the title screen and sideways after Play.

## v14 — made for playing sideways (2026-11-20)
- **Landscape is now the main layout on phones.** The Harvest, Horde and Raid tabs become a rail down the left side, the graveyard fills the middle, and the goal, Harvest all button and tips sit in a column on the right. Nothing needs scrolling on the Harvest screen.
- The graveyard is laid out 5 graves across and 4 deep in landscape, with wider, shallower graves and a steeper view, so it fits a short, wide screen. Its width is capped by the screen's height so the front row never falls off the bottom.
- Raid: the battlefield on the left, the play-by-play and buttons on the right. Horde and squad pickers show more zombies per row. The title screen stays an upright (portrait) screen.
- The title screen is held upright and the game is played sideways. On the installed Android app the screen turns for you: upright on the title screen, sideways once you tap Play (`screen.orientation.lock`). Other phones can't be turned by a web page, so the title screen says "Tap Play, then turn your phone sideways." Portrait play still works.
- Playtest: new checks that the graveyard fits on two landscape phone sizes.

## v13 — the graveyard, seen from the side (2026-11-20)
- The camera now stands off to one side and lower down, so the yard reads as a real 3D patch of ground. The whole graveyard no longer sways.
- Wind instead: the dead oak bends in gusts, and wooden grave markers rock gently, each on its own beat. Stone stays still.
- Redrew the border to scale: slimmer wrought-iron fence on a stone footing, a taller stone-pillared gate with iron doors and a lantern, a bigger gnarled oak standing just outside the back corner, and tall iron lantern posts at the front corners.
- Crosses are gone from the graveyard, the title screen and the home battle backdrop. New headstones: weathered-wood versions of the two carved stones (`wood0`, `wood2`) and two gargoyles on plinths (`garg0`, `garg1`, three graves have one).
- Headstones are now slabs with a visible edge when seen from the side.

## v12 — Cleaner sound
- **Fixed static and distortion in the audio.** Three causes, all fixed:
  - The organ's lowest notes were deeper than a phone speaker can play, which makes small speakers buzz. The bass now sits an octave higher, and a filter removes anything too deep (rumble below 80 Hz went from 38% of the sound to 2%).
  - Each organ note was built from four or five separate sound sources, up to 35 starting at the same instant, which can make a phone stutter and crackle. Each note is now a single source with the organ tone built in.
  - Sound effects and the heartbeat started and stopped instantly, which makes a tiny click each time. They now fade in and out over a few thousandths of a second.
- A limiter on the final output stops music and sound effects from overloading when they play together, and the volume sliders glide instead of stepping.

## v11 — Title screen, music and volume controls
- **Title screen:** the game now opens on a start menu with the Grave Acres logo, a Play (or Continue) button, Sound settings and How to play. You can get back to it from the menu.
- **Background music:** "Midnight at Grave Acres", an original slow, ominous organ piece in the style of old pipe-organ music: a deep held bass note, held chords, and a creeping tune with quick flicks and a long tumbling run, echoing like a stone hall, over a slow heartbeat. It is made by the phone's own sound chip, so there is no music file to download and it works offline. It starts when you tap Play and pauses when you leave the game.
- **Volume controls:** separate sliders for music and sound effects, plus one button that mutes everything. They are on the title screen and in the menu, and your choices are remembered.
- The **Farm** tab is now called **Harvest**.
- **App icon:** the zombie hand now has four fingers and a thumb (it had three fingers). The same hand is used in the game. If the game is already on your home screen, remove it and add it again to see the new icon.

## v10 — The graveyard
- **The farm is now a graveyard.** Each plot is a grave: a bed of dirt with its own headstone (four designs). Empty plots are open graves, zombie seeds stir under the dirt with glowing eyes, and ground you haven't bought yet is overgrown with brambles (and takes less room on screen).
- **More 3D:** an iron fence and stone gate stand along the back, fences run down both sides, a dead tree with a crow creaks in the corner, lanterns flicker at the front, fog drifts just above the ground and wisps float through it. The view sways slowly so near and far things shift against each other. Headstones thump down when you plant.
- **Torch mobs are now a real fight.** If a mob arrives while you're playing, you watch your defenders fight it at the graveyard gate, with the same speed and skip buttons as a raid. If it came while the game was closed you still get the short report.
- **Battles:** every hit sends a shockwave ring across the ground (gold for critical hits) and fallen fighters are knocked into the air before they land.
- **Horde:** tapping a zombie now shows its attack, health and what its ability does, with Release as a choice instead of the only thing a tap does. Zombies cast shadows on their cards.
- Clearer messages when you can't afford a plot (it tells you how many coins you're short).
- **For developers:** `npm run bump` raises the version number in every file that needs it, `npm run check` runs every check in one go, and the playtest now fails loudly (non-zero exit) and also checks the graveyard, the mob battle, the screen fit and that version numbers match.

## v9 — 3D look and clearer play
- **Farm in 3D:** the field leans back like a game board, soil beds are raised, and crops stand up on them. New plants drop in, ripe crops hop, harvested crops jump out toward you, and coins spin up to your purse. Raised zombies fly to the Horde tab.
- **Battles in 3D:** fights play out on a tilted battlefield with the town's rooftops behind it. Attackers leap across the field, hits knock fighters back with damage numbers, fallen fighters tip over and lie flat, and the winners cheer. Critical hits shake the screen.
- **Clearer results:** a Victory or Driven off card shows loot and losses when a raid ends. Leveling up shows a gold card listing what you unlocked.
- **Easier to follow:** empty plots show a +, growing plots show a countdown and a water-drop hint, the Raid screen explains what to do when you have no zombies, and "Plant N at once" replaces the small fill-all link.
- **Battle speed button** (×1 or ×2, remembered). Skip now ends the fight instantly.
- Buttons look raised and press down. Messages no longer cover the Farm, Horde and Raid tabs.
- Players who turn on "reduce motion" on their phone keep the 3D look without the movement.

## v8 — Townsfolk abilities
- Every townsperson has a distinct ability: Farmer **Rally**, Farmhand **Hay Bale**, Guard Dog **Quick**, Constable **Whistle** (calls a Guard Dog), Sheriff **Sharpshooter**, Town Guard **Bodyguard**, Knight **Heavy Armor**, Hedge Wizard **Healer**, Scarecrow-Bot **Sweep**.
- Squad picker lists each defender's ability. Mudbury, Cobble Creek and Castle Kale rebalanced.
- Fixed the mob timer showing "NaN" right after the first win.

## v7 — Harder, deeper gameplay
- New battle engine with zombie abilities (Dasher Quick, Lugnut Tough, Wrapster Wrap, Night Count Drain).
- Choose a raid squad; squad size grows with level. Towns rebuild 20% stronger after each overrun.
- Crops wither if left too long. Torch mobs counterattack the farm.
- 14 goals with rewards, sound effects with a toggle, and save codes to move a farm between devices.
- Steeper XP curve, rarer mutants, fewer zombies crawl home.

## v4–v6 — Art polish
- Gloom Plum redrawn as an eggplant with a clearer face; Ghost Carrot got feathery leaf "hair"; Moon Corn's purple cob separated from its green husk.
- Fixed updates being held back by browser caching (versioned files, fresh service-worker installs).

## v3 — Detailed art
- Every drawing redrawn with outlines, shading, highlights and more detail; new app icon.

## v2 — Original art and quality-of-life
- All emoji replaced with original SVG art.
- Harvest all, fill all empty plots, raid odds labels, skip-to-result, daily bonus, stats menu.

## v1 — First release
- Installable web app hosted on GitHub Pages; works offline.
