# Grave Acres — game design

All numbers below come straight from `game.js`. If you change them there, update this file (or regenerate it).

## Core loop
1. **Grow:** plant crops for coins and zombie seeds for your horde. Water once to grow 35% faster. Quick crops pay best while you play; slow crops pay best while you're away (v47, see Economy).
2. **Harvest in time:** ripe crops wither if left too long (3× as long as they took to grow, at least 5 minutes; they flash red in the last quarter of that window).
3. **Sell smart (v47):** every sale dips that crop's price for a while, one crop a day is in hot demand, and townsfolk post special orders that pay 2.4×.
4. **Build and train (v47):** six graveyard buildings with 5 levels each, and training for every zombie (up to level 20), soak up coins and bones and make the graveyard and horde stronger.
5. **Raid:** pick a squad, attack a town, win coins, bones and XP. Fallen zombies are lost unless they crawl home (20%, +5% per training level, up to 85%). A town you overrun takes time to rebuild. Past The Capital the map keeps going (endless conquest).
6. **Defend:** once you've overrun a town, torch mobs hit your graveyard every 7–12 minutes. Your best squad defends automatically (Bogsoaks count extra, the Bell Tower helps).
7. **Level up:** levels raise horde size (6 + level up to level 14, + 2 per Crypt level) and squad size (3 + level ÷ 2, at most 8), and unlock seeds, towns, feeds and building levels. Goals give extra rewards.

## Crops
| Crop | Level | Cost | Grows | Sells | Profit | XP | Withers after ripe |
|---|---|---|---|---|---|---|---|
| Ghost Carrot (`radish`) | 1 | 4 | 20s | 8 | +4 | 1 | 10m (trait) |
| Moon Corn (`corn`) | 1 | 10 | 1m | 22 | +12 | 2 | 5m |
| Moonflower (`moonfl`) | 2 | 18 | 3m | 44 | +26 | 4 | 9m |
| Grin Gourd (`pump`) | 3 | 30 | 8m | 80 | +50 | 8 | 24m |
| Ghost Pepper (`pepper`) | 4 | 45 | 20m | 125 | +80 | 14 | 1h |
| Gloom Plum (`egg`) | 5 | 60 | 45m | 180 | +120 | 22 | 2h 15m |
| Venus Snaptrap (`trap`) | 6 | 80 | 1h 30m (56m 15s, always "fed") | 250 | +170 | 30 | 4h 30m |
| Spook Cap (`mush`) | 7 | 110 | 2h | 350 | +240 | 42 | 6h |
| Corpse Lily (`lily`) | 9 | 200 | 4h | 660 | +460 | 75 | 12h |

v47 times are minutes to hours (they were seconds to 6 minutes); see Economy for why.

### Crop traits (v24)
Every crop has one trait based on a real garden fact (`trait` / `traitTxt` in `SEEDS`, shown in the seed list and the Tend sheet). The numbers are constants at the top of the Farm section in `game.js`. When a trait pays off at harvest, the floating coins say so (e.g. "Wind-pollinated +20%").

| Crop | Trait | Real fact | Rule |
|---|---|---|---|
| Ghost Carrot | Cold-hardy root | Carrots keep in cool ground | Ripe carrots last 2× as long before withering (`CARROT_KEEP`) |
| Moon Corn | Wind-pollinated | Corn pollinates best in blocks | +5% sell per other living Moon Corn in the graveyard, max +40% (`CORN_EACH`, `CORN_MAX`). Harvest all counts the yard once first (`yardSnap`) so order doesn't matter |
| Moonflower | Night bloomer | *Ipomoea alba* opens at dusk | ×1.5 sell when harvested 8 pm–6 am on the phone's clock (`MOONFL_NIGHT`) |
| Grin Gourd | Three Sisters | Squash grown with corn and beans | Planted while a living Moon Corn is in the yard: grows ×1.25 faster. Decided at planting (`p.sis`) |
| Ghost Pepper | Capsaicin | Burns mammals; birds can't taste it | Torch mobs never wreck its grave; the loss card says it was "too hot to touch" |
| Gloom Plum | Pollinator buddy | Pollinators help fruit set; moonflowers draw sphinx moths | +25% sell while a living Moonflower is in the yard (`MOTH_SELL`) |
| Venus Snaptrap | Carnivorous | Bog plant that gets nitrogen from bugs; fertilizer burns its roots | Always grows at Blood Meal speed (×1.6); soil feeds can't be used on it (Feed all skips it, no bags spent). Water still works |
| Spook Cap | Mycelium | A mushroom is the fruit of an underground fungus | 25% on harvest: a free Spook Cap in a random empty grave (`MYCELIUM`). Never overwrites a planted grave |
| Corpse Lily | Rare bloom | Corpse flowers bloom once every few years, smelling of rot | 10% of harvests sell for ×5 (`BLOOM_CHANCE`, `BLOOM_SELL`) |

Multipliers stack: crop upgrade × feed (Bone Meal / Mulch) × trait × bloom, then ×2 for a Bat Guano double. `S.stats.blooms` and `S.stats.spread` count blooms and mycelium spreads. `migrate()` removes `sis` from anything that isn't a Grin Gourd and any feed from a Snaptrap.

## Market (v22)
Fourth tab (`renderMarket()`). Feeds are bought into `S.bags`; tending only *uses* bags. Prices: the feed's `coins` (bone meal: 1 bone each). A `PACK` (5) costs 10% less. `dealFeed()` picks one coin-priced, unlocked, in-season feed per day at 40% off (`DEAL_OFF` .6). Moonlit Mulch is only sold in season, but bags of it work any time.

Crop upgrades (`S.up[cropId] = {y, s}`, 0 to `UP_MAX` 3): Yield ×(1 + 0.15·y) on the sell price; Speed: time ×(1 − 0.1·s). Cost `round(sell × (3 for yield, 2.4 for speed) × 2^level)`, e.g. Spook Cap yield 1,050 / 2,100 / 4,200.

v47: the Market tab opens with the special orders board, today's crop prices (`.prices`) and the six graveyard buildings, then the daily streak, jobs, feeds and crop upgrades.

## Living market (v47)
- Every crop sold (not sent to an order) multiplies that crop's price by 0.95 (`MKT.drop`), down to 35% at most (`MKT.floor`), stored per crop in `S.mkt[id] = {m, t}`. The dip heals by itself: half of it comes back every 2 hours (`MKT.half`), faster with a Market Stall (÷(1 + 0.15 × level)). `mktMult(id)` is the price share right now.
- One crop a day is in **hot demand** and sells for ×1.5 (`MKT.hot`): `hotCrop()` picks from the crops you can grow with the per-date seed (`dayRand('hot')`), so it is the same all day and for everyone on that date.
- `demand(id)` = dip × hot. `priceNow(s)` is what one sells for right now before traits and feeds; the seed list and the Market's price board show it with `trendTxt()` (★ Hot today, ▼ 74% recovering).
- Why: before v47 the best move was to fill all 20 graves with the same crop forever. Now a mix pays better, and the hot crop and orders give a reason to change plans every day.

## Special orders (v47)
- From level 2 (`ORDER.lvl`), townsfolk (`ORDER_FOLK`, ten named faces) post orders for 1–3 kinds of crops: 4–10 of a quick crop, 2–5 of a mid one, 1–3 of a slow one. An order pays `ORDER.pay` (2.4) × the crops' normal price (+8% per Market Stall level), XP of 1.5× the crops' XP, and sometimes bones; it lasts 3–8 hours (`ORDER.last`).
- New orders arrive every 20–50 minutes (`ORDER.every`) up to `orderMax()` at a time (2, +1 at Stall levels 1, 3 and 5). `orderTick()` runs on load and twice a second: it adds orders that are due (even after a long time away, only up to the limit) and closes expired ones, paying the normal price for whatever was already sent.
- A harvested crop goes to the first open order that still wants it (`deliver()`), before it is sold; the floating text shows the order's progress. A filled order pays at once and brings the next order within 5 minutes. A Corpse Lily that blooms is sold (×5 beats an order).
- On screen: one small row on the Harvest screen (`#orders`, the order that runs out first and how many more; tap to open the Market), and the full board in the Market. On the shortest sideways phones (under 360 px tall) the row hides while a mob warning is up.
- Saved in `S.orders` (each `{id, face, who, items: [[crop, need, have]], coins, bones, xp, until}`) and `S.nextOrder`. `migrate()` drops anything malformed.

## Every day (v22)
- **Streak:** `newDay()` runs on load and every 30 seconds. A new date increments `S.streak` if the last day was yesterday, otherwise resets it to 1. `STREAK` holds 7 rewards (day 7 golden: 200 coins and 3 bones), repeating. Claim once per date (`S.claimedDay`).
- **Jobs:** `rollJobs()` picks 3 of `JOBS` with a per-date seed (`dayRand`), so they stay the same all day. Progress = the stat's growth since the day started (`base`). Rewards: 35 coins, the third pays 2 bags of an unlocked feed. Finishing all three: +50 coins, +2 bones. v47 jobs: fill a special order (level 3+), squash 3 critters (level 2+), train zombies twice (level 4+).
- **Pay grows with level (v47):** coins from the streak, jobs, the all-jobs bonus and level-ups are multiplied by `payScale()` = 1.4^(level − 1), up to level 15 (L1 ×1.0, L3 ×2.0, L5 ×3.8, L7 ×7.5, L10 ×20.7, L12 ×40.5, L15 ×111.1
), so they still matter when a harvest pays hundreds.
- The Market tab shows a dot when something can be claimed; the tab title and the app badge show the number of ready graves.

## Loot chest
Every raid victory rolls a chest (`rollChest()`), adding the prize at once: 40% bonus coins (30 to 60% of the raid's coins), 25% 1 to 2 bones, 30% a free bag of an unlocked feed, 5% golden (the raid's coins again, plus 2 bones). Tapping the chest only reveals it.

## Fight animation
`playBattle()` draws every fight from the steps `simulate()` recorded; the rules are untouched. `MOVES` gives each fighter a way of moving (`run`, `lurch`, `dash`, `leap`, `glide`, `pounce`, `spin`, `shoot`) and a hit effect. Bodies (the `svg` inside `.a`) idle with CSS and are posed with the Web Animations API; travel animates the whole `.u` on the tilted field. Sparks, slashes, shots, streams and banners go on `.fxl`, a flat layer over the stage. Everything is skipped when reduced motion is on.

## Soil feeds
Tap a grave you have already watered to open **Tend this grave** (from level 2). One feed per grave per planting, on top of water. Data: `FEEDS` in `game.js`; ids are saved, so keep them stable. Adding water or a feed mid-growth keeps progress (`regrow()`).

| Feed (`id`) | Level | Cost | Crops | Zombie seeds |
|---|---|---|---|---|
| Worm Castings (`worm`) | 2 | 8 coins | Ripe crops last 3× as long before withering | Rise with +10% health |
| Blood Meal (`blood`) | 3 | 15 coins | Grows 60% faster (2.16× with water) | Grows 60% faster |
| Bone Meal (`bonemeal`) | 4 | 1 bone | Sells for 50% more | Rise with +10% attack (kept exact, not rounded) |
| Moonlit Mulch (`mulch`) | 3 | 25 coins, only in season | Grows 30% faster; sells for 25% more | 20% mutant chance |
| Bat Guano (`guano`) | 6 | 40 coins | 1 in 3 chance of a double harvest (coins and XP) | 30% mutant chance instead of 10% |

A zombie keeps its feed in its save entry (`f: 'worm'` or `'bonemeal'`). A squad raised entirely on bone meal or worm castings wins roughly 15–20 points more often than the balance targets below, which assume no feeds.

### Farm extras (v21)
- **Tend every grave** (watering-can button): Water all, and Feed all with any feed you can use. Feed all spends free bags first, then pays per grave until money runs out.
- **Feeds come from your bag** (v22): bought in the Market; *Tend* and *Feed all* only use bags you own.
- **Compost:** each withered crop cleared adds 1 to `S.compost`; every `COMPOST_PER_BAG` (3) turn into a free bag in `S.bags.worm`. Free bags (`S.bags[id]`) work for any feed you have unlocked, even Moonlit Mulch out of season.
- **Well tended:** watered + fed = `COMBO_XP` (×1.25) XP at harvest.
- **Full moon:** `fullMoon()` uses the real lunar cycle (±1.5 days of the exact full moon). A grave planted then gets `m: 1` and grows `MOON_SPEED` (×1.25) faster for that planting. `mulchSeason()` is a full moon or Halloween week (Oct 25 to Nov 1).

## Zombies
- Every zombie has a name (`z.n`, from `zName()`), and veteran stars (`z.v`, 0 to 3). Every zombie still standing after a won raid or mob fight gains a star (`promote()`); each is +5% attack and health (attack kept exact).
Mutants (10% when harvested, or via Mutation Serum for 6 bones) get +50% attack and health. Trained zombies (v47) get +7% attack and health per training level and show a `T` badge; see Training.

| Zombie | Level | Cost | Grows | Attack | Health | Ability | Release value |
|---|---|---|---|---|---|---|---|
| Shambler (`shamb`) | 1 | 25 | 1m | 3 | 13 | **Steady** — Cheap and reliable | 10 |
| Dasher (`sprint`) | 2 | 60 | 3m | 5 | 9 | **Quick** — 35% chance to strike twice | 24 |
| Lugnut (`brute`) | 4 | 140 | 10m | 5 | 30 | **Wallbreaker** (v37, replaced Tough) — In a raid, slams the town wall every turn while it stands and loses 7% of his max health each time (it can knock him out). One Lugnut can't break a wall alone; two or more in the same round can (see Town walls) | 55 |
| Wrapster (`mummy`) | 6 | 240 | 30m | 7 | 24 | **Wrap** — 30% chance to wrap up its target so it loses a turn | 95 |
| Bogsoak (`bog`, v41) | 7 | 300 | 40m | 6 | 36 | **Waterlogged** — `fireproof`: a torch hit never sets it on fire (the log says "(too soggy to burn)" and the step carries `fizz`, shown as steam and "Fizz!"). `douse`: at the start of its turn it puts out the fire on the burning squadmate with the lowest health share (a fight step of kind `douse`, shown as thrown swamp water and "Doused!"), then still attacks. No raid power bonus | 120 |
| Night Count (`vamp`) | 8 | 450 | 1h 30m | 11 | 28 | **Drain** — Heals half the damage it deals | 180 |
| Mossback (`moss`) | 5 | 180 | 20m | 5 | 34 | **Photosynthesis** — heals 3 at the start of each of its turns (below full health), then still attacks | 70 |
| Sporeling (`spore`) | 9 | 520 | 2h | 12 | 28 | **Spores** — each hit also lands half its damage (minus armor, at least 1) on a second living foe; a fight step of kind `splash` | 210 |

Mossback and Sporeling were tuned in fights, not just on paper: 4 Mossbacks beat Fort Turnip about 39% of the time (4 Lugnuts: 29%), and 4 Sporelings beat Castle Kale about 32% (4 Night Counts: 22%). `unitPower` counts `regen` as +4 power per point and `splash` as ×(1 + 0.7·splash) on attack.

## Townsfolk
| Townsperson | Ability |
|---|---|
| Farmer (`farmer`) | **Rally** — When knocked down, the other townsfolk get +1 attack |
| Farmhand (`farmhand`) | **Hay Bale** — Blocks the first hit it takes |
| Guard Dog (`dog`) | **Quick** — 35% chance to bite twice |
| Constable (`constable`) | **Whistle** — Calls in a Guard Dog the first time it drops below half health |
| Sheriff (`sheriff`) | **Sharpshooter** — 30% chance of a double-damage hit |
| Town Guard (`guard`) | **Bodyguard** — Often steps in to take hits meant for others; light armor |
| Knight (`knight`) | **Heavy Armor** — Takes 3 less damage from every hit |
| Hedge Wizard (`wizard`) | **Healer** — Heals badly hurt allies instead of attacking |
| Scarecrow-Bot (`robot`) | **Sweep** — Armored, and every swing hits two zombies |

## Towns
**v37: townsfolk have 50% more health (`FOE_HP`)** and each town's attack is scaled by `TOWN_ATK` (`[1.07, .52, .37, .21, .27, .28, .44]`, retuned in v39 for holes and going through one at a time), tuned with the town walls so raids are harder than before but winnable (see Balance targets). The table below shows the base numbers before those two changes.

Each town must be overrun before the next unlocks. After each win the town rebuilds **20% stronger** (up to +200%). v47: repeat loot is half the coins, then 6% less each time down to a fifth (`loot()`), 40% of the bones (at least 1) and half the XP, and the town needs time to rebuild before it can be raided again (see Endless conquest).

| Town | Level | Defenders (attack/health) | Coins | Bones | XP |
|---|---|---|---|---|---|
| Pickleton | 1 | Farmer 2/11, Farmer 2/11 | 40 | 1 | 15 |
| Hayford | 2 | Farmer 3/12, Farmhand 3/14, Guard Dog 3/10 | 85 | 2 | 28 |
| Mudbury | 3 | Constable 4/14, Farmhand 3/12, Farmer 3/12, Guard Dog 3/7 | 150 | 3 | 45 |
| Cobble Creek | 5 | Constable 5/16, Constable 4/16, Sheriff 6/20, Guard Dog 4/12, Farmhand 4/12 | 240 | 4 | 70 |
| Fort Turnip | 6 | Town Guard 6/26, Town Guard 6/26, Sheriff 7/22, Constable 5/20, Guard Dog 5/12 | 350 | 6 | 100 |
| Castle Kale | 8 | Knight 9/46, Town Guard 7/32, Town Guard 7/32, Hedge Wizard 8/26, Sheriff 9/28, Farmer 5/16 | 560 | 10 | 150 |
| The Capital | 10 | Scarecrow-Bot 12/58, Knight 9/40, Knight 9/40, Hedge Wizard 9/26, Town Guard 8/30, Town Guard 8/30 | 1000 | 20 | 260 |

## Endless conquest (v47)
- After the seven towns the map keeps going: `town(i)` makes towns 8 and up from `REGIONS` (8 regions, `CONQ.per` = 5 towns each) with names from `TOWN_A` + `TOWN_B` (seeded, so they never change). The fifth town of every region is a lord's keep (`KEEPS`) with stronger townsfolk (×1.15) and bigger loot (×1.6).
- Town *n* past The Capital (n = 1, 2 …) needs level 10 + n, has 6 townsfolk from `FOE_BASE` scaled ×`CONQ.grow`^n (1.1, attack and health), a wall of 80 × 1.08^n, and pays 1,100 × 1.2^n coins, 20 + 3n bones and 300 × 1.15^n XP. `townAtk()` is 0.44 for all of them.
- The Raid tab lists the towns you've reached plus the next two (`townsShown()`), with a header for each region.
- **Rebuilding:** a town you overrun can't be raided again for `REBUILD(i)` = 20 + 15 × min(i, 12) minutes (Pickleton 20 minutes, The Capital 1h 50m, 3h 20m from the 13th town on), stored as an end time in `S.rebuild[i]`. Its button shows the time left.

| Town | Level | Coins | Bones | XP | Rebuilds in |
|---|---|---|---|---|---|
| Pickleton | 1 | 40 | 1 | 15 | 20m |
| Hayford | 2 | 85 | 2 | 28 | 35m |
| Mudbury | 3 | 150 | 3 | 45 | 50m |
| Cobble Creek | 5 | 240 | 4 | 70 | 1h 5m |
| Fort Turnip | 6 | 350 | 6 | 100 | 1h 20m |
| Castle Kale | 8 | 560 | 10 | 150 | 1h 35m |
| The Capital | 10 | 1,000 | 20 | 260 | 1h 50m |
| Marrowbury · The Saltmarsh | 11 | 1,320 | 23 | 345 | 2h 5m |
| Ashford | 12 | 1,584 | 26 | 397 | 2h 20m |
| Frostcross | 13 | 1,901 | 29 | 456 | 2h 35m |
| Brineford | 14 | 2,281 | 32 | 525 | 2h 50m |
| The Duke's Keep (keep) | 15 | 4,379 | 53 | 905 | 3h 5m |
| Marrowport · The Iron Hills | 16 | 3,285 | 38 | 694 | 3h 20m |
| Emberstead | 17 | 3,941 | 41 | 798 | 3h 20m |
| Copperport | 18 | 4,730 | 44 | 918 | 3h 20m |
| Ashhaven | 19 | 5,676 | 47 | 1055 | 3h 20m |
| The Baroness's Hall (keep) | 20 | 10,897 | 75 | 1821 | 3h 20m |

## Graveyard buildings (v47)
Six buildings stand along the back fence (`#builds` inside `.gy-back`, at `BUILD_SPOT` % across; the fence is drawn in front). An empty lot shows a stake-and-string plot with a sign (`bLot`); the Crypt's lot is the old crypt (`mausoleum`). Tap one to open `buildSheet()`; `buyBuilding()` builds or upgrades it. A ▲ (or + for a new one) marks any you can afford now, and the Market tab gets a dot. Each needs a player level per building level; levels 4 and 5 also take bones (`BUILD_BONES` = 30 and 80). Levels 1–4 use the regular picture, level 5 the grand one (`bBarrel` / `bBarrel2` …). Saved in `S.build[id]`; `bLvl(id)` reads it.

| Building | Opens at levels | Coins for levels 1–5 | Effect at level 1 / 5 |
|---|---|---|---|
| Rain Barrel (`barrel`) | 2, 4, 6, 8, 11 | 150, 800, 3,500, 12,000, 35,000 | Every new planting starts watered. / New plantings start watered, and watered graves grow 20% faster. |
| Scarecrow (`scare`) | 2, 4, 6, 9, 12 | 120, 600, 2,800, 9,500, 28,000 | Critters come 20% less often and run 8% slower. / Critters come 56% less often and run 40% slower. |
| Training Yard (`yard`) | 3, 4, 6, 8, 10 | 300, 1,500, 6,000, 18,000, 50,000 | Train zombies up to level 4. / Train zombies up to level 20. |
| Crypt (`crypt`) | 4, 5, 7, 10, 13 | 500, 2,200, 8,000, 24,000, 65,000 | Room for 2 more zombies in your horde. / Room for 10 more zombies in your horde. |
| Market Stall (`stall`) | 3, 5, 7, 10, 13 | 400, 1,800, 7,000, 20,000, 55,000 | Up to 3 special orders, they pay 8% more, and market prices recover 15% faster. / Up to 5 special orders, they pay 40% more, and market prices recover 75% faster. |
| Bell Tower (`bell`) | 5, 6, 8, 11, 14 | 700, 2,800, 10,000, 28,000, 75,000 | Defenders get +6% attack and health against torch mobs. / Defenders get +30% attack and health against torch mobs, and a mob that wins steals half as much. |

- **Rain Barrel:** every new planting starts watered (`plantFlags`), and from level 2 watered graves grow 5% faster per level. Upgrading keeps every growing grave's progress.
- **Scarecrow:** critters come `1 + 0.25 × level` times less often and run 8% slower per level.
- **Training Yard:** training up to 4 levels per Yard level (`TRAIN.per`).
- **Crypt:** 2 more zombies in the horde per level (`hordeCap()`).
- **Market Stall:** more orders at once, orders pay 8% more per level, and dips heal 15% faster per level.
- **Bell Tower:** defenders get +6% attack and health per level against torch mobs; at level 5 a mob that wins steals half as much.

## Training (v47)
- Tap a zombie in the Horde tab: its sheet has a Training section (`trainHTML()`). Each level is +7% attack and health for good (`TRAIN.boost`; the attack is kept exact like bone meal), up to level 20 (`TRAIN.max`), capped by the Training Yard at 4 levels per Yard level.
- Cost: `round(seed cost × 0.8 × 1.55^level)` coins (`trainCost()`), plus bones from level 6 on (1, then 2, 3 … 15 for the last level). Each level costs 55% more than the one before, so training never runs out of things to buy: a Night Count costs 360, 558, 865, 1,341, 2,078, 3,221/1, 4,992/2, 7,738/3, 11,994/4, 18,590/5, 28,815/6, 44,663/7, 69,228/8, 107,304/9, 166,321/10, 257,797/11, 399,585/12, 619,357/13, 960,004/14, 1,488,006/15.
- A trained zombie that falls is more likely to crawl home: +5% per training level on top of the usual chance, at most 85% (`CRAWL_TRAIN`, `CRAWL_MAX`). Releasing a zombie loses its training (the sheet says so). Saved as `z.t`; `migrate()` sets 0 on older zombies.

## Battle rules
- Every round, all living fighters act in random order. Damage is attack × 75–125%, doubled on a critical (8% base, Sheriff 30%), minus the target's armor (minimum 1).
- Abilities: **quick** (chance of a second swing), **armor** (flat damage reduction), **stun/wrap** (target skips its next turn), **drain** (heal half of damage dealt), **heal** (Hedge Wizard heals an ally under 60% health, 60% of the time), **cleave** (hit two targets), **rally** (allies +1 attack when it falls), **shield** (blocks first hit), **backup** (summons a Guard Dog once below half health), **taunt** (45% chance to take a hit aimed at an ally).
- Odds labels (v37) come from 40 quick practice fights with that squad against that town, wall included (`raidOdds()` / `winRate()`, remembered until the squad, its training or the town changes): Easy ≥ 85% wins, Fair ≥ 60%, Risky ≥ 30%, otherwise Deadly. v47: the same practice fights count how many zombies fall, and the squad sheet says "Even if you win, expect about N of M to fall" so nobody throws away a trained zombie on an "Easy" raid.

## Town walls (v37)
- Every raid is fought against the town's wall (`simulate(mine, foes, townWall(ti))`). Torch mobs at your graveyard have no wall.
- Wall strength (v38, tougher and climbing faster): `WALL_BASE` = 20, 28, 36, 46, 56, 66, 80 for Pickleton → The Capital (it was 12 → 48 in v37), times the town's rebuild strength (`townMult`, +20% per rebuild). With a typical squad's two ordinary Lugnuts the wall falls about every time at Cobble Creek and Fort Turnip, about 6 times in 10 at Castle Kale, and almost never at The Capital, which needs 3 Lugnuts (falls ~40%), 4 (~90%), or mutant/veteran Lugnuts.
- While the wall stands, zombies' hits on townsfolk (and spore splash) do **half damage** (`WALL_CUT`, at least 1). The log says "over the wall".
- **Lugnuts** (Wallbreaker) slam the wall instead of attacking, every turn while it stands: the wall loses the Lugnut's attack × 75–125%, and he loses 7% of his max health (at least 1), which can knock him out.
- **One Lugnut can't break it:** the wall never drops below 1 from a round's first Lugnut, and at the end of every round in which fewer than two Lugnuts hit it, the townsfolk patch it back to full (step `patch`). When two or more Lugnuts hit it in the same round, the damage sticks, and it falls when it reaches 0 (step `wallfall`). After that, every hit does full damage and Lugnuts fight normally.
- **Holes (v39).** The break is checked at the end of the round, so every Lugnut gets his slam in. The wall breaks open in `max(1, Lugnuts that hit that round − 1)` holes, where the last of those Lugnuts hit: two Lugnuts always make one hole, three make two, four make three (step `wallfall` with `holes`: the Lugnuts' indexes).
- **Through one at a time (v39).** On a zombie's turn, if a hole is free this round, it squeezes through (step `cross`, `hole` = which one) and from then on hits in full. Each hole lets one zombie through per round. Zombies still behind the wall keep hitting at half damage ("from behind the wall"). Lugnuts stop slamming once it's broken and go through like the rest.
- On screen: the wall runs along the zombies' side of the road (`#twall`), so the road is the townsfolk's yard. It's built from 40px sections (`.seg`): it cracks while damaged, shows a strength bar, and when it breaks the sections where the Lugnuts stood turn to rubble (`tileWallBroke`). A zombie that gets through walks along its row to the hole, up through it, and over to stand in the yard in front of the townsfolk (moved with the CSS `translate` property, so attacks still animate on top; lunges are measured on screen). Painting order: townsfolk, wall, zombies.
- Wall strength (v39): `WALL_BASE` = 20, 28, 36, 40, 56, 66, 80 (Cobble Creek eased from 46 to 40 for the holes).

## Computers and tablets (v25)
- A wide window (landscape, at least 900 px wide and 601 px tall, and at least 5:4) gets the same sideways layout as a phone on its side: tabs down the left, graveyard 5 across in the middle, side column on the right. The media query is the second line of the sideways `@media` in `index.html`; `SIDEWAYS` in `game.js` is the same query for the code (`fitTitle()`, wheel zoom). Squarer or narrower windows keep the upright layout.
- A separate `@media` block below it sizes things up for big screens: a wider tab rail and side column, deeper graves (`--pa` 1.38, `--wa` 1.6) so the yard fills the height, perspective in `vh` so the yard looks the same as on a phone, bigger fighters and battlefield, and `#app` capped at 1880 px wide. Squarer screens (up to 8:5, e.g. iPad) get deeper graves still (`--pa` 1.05). Tall monitors (900 px+) draw the title screen and fighters bigger again.
- Mouse: rolling the wheel over the graveyard zooms in and out at the pointer (×1.25 a notch) in the sideways layout only, where nothing scrolls; `mouseWheel()` tells a mouse wheel (whole, big steps) from a trackpad (small, smooth steps), so trackpads keep two-finger scroll and pinch. Drag pans once zoomed. The farm help text has `.touch-only` and `.mouse-only` wording, picked by `(hover:hover) and (pointer:fine)`.

## How it looks and moves (v27: hi-bit, top-down 3/4)
- Every picture is hi-bit pixel art in a top-down 3/4 view, drawn by code in `art.js` (see `docs/ART-GUIDE.md`). Characters are full body, with a 4-frame idle loop and an attack pose; zombies also have a back view.
- The graveyard and the battlefield are **flat 3/4 scenes**: the angle is drawn into the art (tops and fronts of things), nothing leans back, and things lower on the screen overlap what is behind them. The old lean numbers (`--tilt`, `--turn`, `--lean`) are pinned to 0. Any animation that moved something "toward the camera" (`translate3d` with a depth) is converted to a move up the screen by the stepped-motion wrapper in `game.js`.
- Motion is **pixel animation**: everything moves in visible steps, about `PIXEL_FPS` (12) frames a second, instead of gliding. Sprite frames flip like a flipbook, exactly one at a time.
- Plots are only rebuilt when their contents change, so their animations keep running; the progress bar and countdown are updated in place.
- Battle playback reads the same step list the engine has always produced. The picture side lives in `playBattle()` and never changes who wins. A fighter shows its attack pose (`.atk`) while it strikes.
- **Fight speed:** 1300 ms per step at ×1 (`FIGHT_STEP`; 900 before v42), 650 ms at ×2, 325 ms at ×4. The hit effects, flashes, damage numbers and knockdowns inside a fight play `FIGHT_FX` (1.35) times longer at ×1 and get quicker with speed (÷√speed): `F(ms)` in `playBattle()` (`S.speed`, saved; the Speed button cycles ×1 → ×2 → ×4). **Skip to result** skips one fight; the gear menu's **Fights** setting (`S.skipFights`) skips every fight. Older saves with fast fights on become ×2.
- The **level-up card** stays up 8 seconds (`LVL_SHOW`) so there is time to read what unlocked; tapping it closes it.
- Player-facing text says **graveyard** (the place) or **harvest** (the activity), never "farm". Internal names (`view = 'farm'`, `#v-farm`) are unchanged so nothing breaks.
- Everything animated respects the phone's "reduce motion" setting.

### The graveyard
- `#yard` is flat ground (`tileGrass`). Along the back, `.gy-back` holds the dead oak (`.gy-tree`) and the six building lots (`#builds`, v47; the old crypt is the Crypt's lot) behind the iron fence (`.gy-back::after`); there is no gate. The full moon (`.gy-moon`) hangs at the right under a real full moon.
- `#field` holds the 20 plots. Each open plot is a grave bed (`bed` sprite, or `bedOpen` when empty) with its headstone (`.hs`) standing at its head, and the crop or zombie (`.art`) in the bed. Beds are 48×30, so plots are that shape everywhere (pixels stay square).
- A grave shows a seedling or disturbed dirt until 45% grown (`GROW_STAGE`), then the seed's own growing stage (`<id>_g`), then the ripe crop or risen zombie.
- Sideways phones are short, so there the back strip and the gaps between rows are tighter; `--wa` (the yard's width ÷ height) keeps the whole yard on screen.
- The fog band slides with a `transform` on `.fog>i` (cheap) rather than by moving its background. Keep moving effects to `transform` and `opacity`.

### Zoom
- `#fieldWrap` (layout, gestures) holds `#zoom` (it carries the padding) which holds `#yard`. Zooming sets CSS `zoom` on `#zoom`, so it is re-drawn at the larger size: sharp, and the 3D look is identical. `zWindow(true)` turns `#fieldWrap` into a clipped window (the space above the yard where the fence and tree stand is folded into it) and the view is moved with `scrollLeft` / `scrollTop`.
- Pinch: while the fingers move, `#zoom` is only stretched with `transform: scale()` (fast); `zCommit()` swaps that for a sharp CSS zoom at the same size and lines it up again on the nearest grave. A drag or pinch never counts as a tap (`zNoClick`). Range 1× to 3× (`ZMAX`); the buttons step by 1.6×. Turning the phone resets to 1×.
- Fingers on iPhones (v48): a finger's lift-off goes to the exact picture it first touched, so if that picture is redrawn mid-tap the page never hears the lift-off. Two guards: `renderField()` and `renderBuilds()` don't swap out what's under a finger (`zHolds()`, for up to 4 seconds; it's redrawn as soon as the finger lifts), and a new first finger (`isPrimary`) drops any finger still remembered (`zReset()`, also run when the game is hidden). Before v48 one lost lift-off made every later tap look like half of a pinch, so the graves ignored taps until the game was restarted.
- Upright, `#fieldWrap` lets the page scroll (`touch-action: pan-y`) until zoomed; sideways and while zoomed it takes every touch (`touch-action: none`).
- Each open plot is a grave: `.plot` (the dirt bed) with a `.hs` headstone standing at its head. The headstone design is picked from the plot's position, so it never changes.
- Locked plots are flat and shorter than open ones so new players don't have to scroll.
- The camera holds still (the old side-to-side "look" animation was removed in v13). Only the wind moves things: the tree and the wooden markers.
- Sideways, the right-hand column cannot scroll, so its order matters: Harvest all first, then the mob warning (short form), then the goal, then the one-row special order (v47). Keep anything new in that column short.

## Taps
- A pop-up ignores taps for half a second after it opens (`TAP_GUARD` in `openSheet`), and a grave that was just harvested ignores a second tap for a third of a second (`justDug`). This stops a fast double-tap from pressing a button that appeared under the finger. Tests that tap a pop-up must wait that long first.
- A battle result stays on screen until the player taps the button or a tab (`battleOpen`, `closeBattle()`); nothing redraws over it.

## Title screen and sound
- Sideways, the title screen is two halves side by side (logo and scene left, menu right). `fitTitle()` shrinks the left half with `--tz` until it fits the screen's height.
- `#title` covers the game every time it opens. `showTitle()` fills it in; tapping Play sets `started = true`, starts the music and then shows the welcome, daily bonus or "ready to harvest" message (`greet()`). Torch mobs wait until Play has been tapped.
- Phones only allow sound after a tap, which is why the music starts from the Play button.
- **New game** (v25, `#tNew`, only shown once a farm exists): opens a panel in the title menu that says exactly what will be erased (level, coins, bones, zombies), offers **Copy save code first** (`copySaveCode()`, the same code as the gear menu's "Move your farm"), then **Keep my farm** or **Erase and start over**. Erasing writes `freshKeepingSettings()` (a fresh save that keeps sound, volumes and fight speed) and reloads the page, so nothing from the old farm is left in memory; the player then sees the first-time welcome. If the browser refuses to save, nothing is erased and a message says so. Sideways, the menu column scrolls so the panel's buttons are always reachable. The gear menu's "Start a new farm" also keeps settings now.
- All sound is generated with Web Audio in `game.js` (no audio files). `SONG` holds the music as numbers: 8 bars of 16 steps at 72 beats per minute (slow), with a pedal note and a held chord per bar and a list of `[step, note, length]` for the tune. `organ()` plays one note using a ready-made organ wave shape (`PIPE`), one sound source per note. All sound runs through a filter that removes rumble below about 85 Hz (phone speakers buzz on it) and a limiter, and every sound fades in and out for a few milliseconds so nothing clicks. Keep both habits when adding sounds. To change the speed, change `bpm`. `musicStep()` plays one step; `musicTick()` schedules steps a fraction of a second ahead.
- Volume: `S.musicVol` and `S.sfxVol` (0 to 1, saved) feed two volume knobs (`MG` for music, `SG` for effects). `S.sound` is the master on/off. `soundUI()` / `bindSound()` draw and wire the sliders wherever they are shown.
- **Fight sounds (v42, `fightSfx`):** every blow lands with `impact()` (a thump with a slap of noise; harder and with a crack on a critical; metal rings on a Town Guard, Knight or Scarecrow-Bot; a Bogsoak's slap splashes). The one hit cries out with `ouch()`, and a fighter knocked out gives a long falling cry, then the thud of its body, with `die()` (armor clatters, the robot powers down, a Bogsoak splashes, a Sporeling puffs). Both come from `apply()` whenever a fighter's health drops, so burns, spores and a Lugnut hurting himself on the wall all have voices; skipping a fight plays none.
- **Voices (`VOICE`):** each zombie and townsperson kind has its own: a pitch, a "mouth" (two filters that shape an "uh", "oh" or "ah"), breathiness and a wobble, plus extras (muffled under bandages or a helmet, a bubbly gargle for the Bogsoak, a puff of spores, metal). The dog yelps and whimpers instead, and the robot buzzes. `voiceMul()` nudges each fighter's pitch by its place in line (so two Farmers sound different) and makes mutants deeper. Burns sizzle and a douse splashes.

## How to play and the walkthrough (v26)
- **How to play** (`howtoHTML()`): the short intro (`INTRO`) plus 12 sections that open with a tap (`<details class="howto">`): planting and harvesting; water, soil feeds and the moon; crop traits; zombies and the horde; raids (with rebuilding and endless conquest); torch mobs; the living market and special orders; graveyard buildings; training; the Market and every day; levels and goals; saving. Numbers are read from the game's constants (`WATER`, `COMBO_XP`, `MUTANT`, `STAR_BOOST`, `PACK_OFF`, `DEAL_OFF` …) and the lists from `FEEDS` and `SEEDS`, so the guide stays right when the rules change. Shown from the title screen's How to play (with a **Play with the walkthrough** button) and from the gear menu's **Help → How to play** (opens at the top).
- **Walkthrough** (`TOUR`, `startTour()`): 12 steps (v47 added the graveyard buildings, and the Market step mentions special orders and prices). Each can switch tab (`v`) and spotlights one or more elements (`el`); `null` is a closing message in the middle. The spotlight `#tourHole` is a window whose huge shadow dims everything else; `tourPlace()` puts the message `#tourTip` below, above, right or left of it, wherever it fits (otherwise at the bottom of the screen) and never over it. The overlay takes every tap, so nothing in the game can be pressed by accident. Back / Next / **Skip** on every step (no Skip on the last); keys: → next, ← back, Esc skips. It zooms the yard back out, re-places itself when the screen turns, and ends on the Harvest tab.
- **When it's offered:** a brand-new farm (first Play, or after New game) opens a welcome with **Show me around** or **Skip the walkthrough** (the pop-up needs one of the two). Skipping says where to find it later. Replay any time from the gear menu (**Help → Walkthrough**) or the title's How to play. From the title, a returning player sees any welcome-back message first (`tourQueued`), then the walkthrough; a brand-new player goes straight into it.
- Torch mobs wait while the walkthrough is open (`tourOn()` in `mobTick()`), the same as for pop-ups, and arrive right after. It won't start during a fight.

## Torch mobs
- A mob never interrupts: while a battle, a battle result (`battleOpen`) or a pop-up is on screen it waits (`mobWaited`), and is then fought on screen.
- If the game is open when a mob arrives, the fight is shown on the battlefield (`playBattle(..., atHome=true)`), then the result is applied. If the game was closed, the result is applied straight away and shown as a report.
- Start after your first overrun town. Arrive every 7–12 minutes (also resolved when you reopen the game).
- Size: 2 + level ÷ 2.5 (max 7). Strength (v47): `MOB_POWER[level]` (1: 1.6, 2: 1.6, 3: 1.4, 4: 1.2, 5: 1.3, 6: 1.45, 7: 1.75, 8: 1.95, 9: 1.9, 10: 1.85, 11: 1.8, 12: 1.75, 13: 1.7, and 1.7 after that), tuned with `npm run balance` so an untrained squad of the zombies you'd have by then wins about 65–80%, and a squad trained as far as the Yard allows, with a Bell Tower, about 100%. Before v47 it grew with level and every town rebuild, which (with training) either crushed new zombies or never mattered.
- **After a win the mob goes home to celebrate (v47):** the next mob comes `MOB_REST` (15) minutes later than usual, so a graveyard that just lost has time to raise new defenders instead of losing every few minutes.
- **Defenders (v41):** the `squadCap()` zombies with the highest `defPower` (`defenders()`), which is plain power except that a fireproof zombie counts `DEF_FIRE` (1.4) times. Measured in mob fights, one Bogsoak (power 30) holds the line about as well as a Night Count (power 43): with a level-10 home horde the last slot gives 58% (Bogsoak) vs 59% (Night Count) vs 50% (Mossback), and two Bogsoaks give 71%. At level 7 one Bogsoak gives 67% (Wrapster 57%), two give 89%. Raids still pick by plain power (`strongest()`).
- Mob townsfolk hit with `MOB_ATK` (0.7) of their base attack and have the 50% health boost (v37).
- **Fire (v40):** mob townsfolk carry torches (`mobForce()` tags each one `'torch'`, so `makeFoe` sets `u.torch`; dogs and Guard Dogs just bite, and town raids never have it). Every hit that leaves a zombie standing sets it on fire (`burn = BURN_TURNS`, 2). At the start of each of its turns a burning zombie takes `BURN` (8%) of its max health, at least 1, before it acts; if that drops it, it loses the turn. Another hit relights the fire (back to 2 turns; it doesn't stack). Steps: the hit carries `ign`, and a `'burn'` step carries `left` (turns of fire still to come). Playback puts a 2-frame `flame` on the zombie, sparks when it burns, and puts it out when the fire ends, the zombie falls or the fight is skipped.
- **Burned for good (v40):** defenders who fall to a mob crawl back only `MOB_CRAWL` (1 in 10) of the time, against `CRAWL_HOME` (1 in 5) after a raid. `settleLosses(mine, crawl)` takes the chance.
- **Win:** coins (10 × level), bones (1 + level ÷ 3), XP. **Lose:** 10% of coins stolen, at most 60 × level (v47; half that with a level-5 Bell Tower), and the mob **wrecks graves** (v37): `ruinCount` = mob size − 2, between 1 and 4, picked at random from open and planted graves (not Ghost Peppers). Whatever was growing there is lost.

## Critters (v45)
- While the graveyard is on screen (`critOK()`: Graveyard tab, game started, no pop-up, no walkthrough, the page visible, level `CRIT.lvl` = 2 or higher), a **Grave Rat** or a **Rot Beetle** sometimes scurries in: the first one 6–12 seconds after you open the graveyard, then one every 14–30 seconds (30% of the time two at once), at most 2 at a time (`CRIT` in `game.js`).
- Each runs in from the left or right edge to a growing or ripe crop (never a zombie grave or a withered crop) and nibbles it from the side it came from. Rats run 2.4 grave-widths a second, beetles 1.5.
- **Squash:** tap it (+`CRIT.coins` = 2 coins, +1 XP, `S.stats.squashed`). It flattens (X eyes, little stars) and fades. The squashed critter keeps catching the tap for a moment so it can't fall through to the grave below.
- **One bite eats the crop (v46):** once a critter reaches its crop, it nibbles for `CRIT.eat` (3.2) seconds and then eats the whole crop in one bite: the grave is left empty (`S.plots[i] = {}`, `S.stats.eaten`), a spray of leaf bits flies up with "Ghost Carrot eaten!", and the critter runs off, full. If the crop is harvested first, it runs off without eating. (In v45 each bite took 20% off the price instead; a `bites` field left on a v45 save is simply ignored.)
- **Only while you watch:** when anything covers the graveyard (a pop-up or menu, another tab, the walkthrough, a fight, the level-up card, or switching apps) every critter freezes where it is (`critPause()`, v49; before v49 they were all removed, which made opening a menu a free way to get rid of one). Nothing moves or gets eaten while they're frozen, and their sprites stop. When the graveyard is back, `critResume()` moves their timers on by however long they were frozen, and one that was nibbling waits at least `CRIT_GRACE` (1.5 seconds) before its bite. New critters still only come while you're on the graveyard screen, a few seconds after you arrive. A page reload or a new game starts with none (`critClear()`).
- **Traits:** rats are mammals, so the burn of a Ghost Pepper drives them off (`avoid:'pepper'`); a beetle that reaches a Venus Snaptrap is snapped up (`snap:'trap'`, `S.stats.snapped`; the Snaptrap is unharmed).
- Critters live in `#critters`, a layer over the graveyard inside `#yard` (so they zoom with it); `#field` still holds only the 20 graves. Positions are worked out every frame from the graves' places on screen, so zooming or turning the phone doesn't lose them. `npm test` turns critters off for every page (`window.NO_CRITTERS`) except the critter test's own.
- Sounds (`critSfx`): a soft rustle when one runs in, a crunch when it eats a crop, a squeak and thump (rat) or a crunch (beetle) when squashed, a snap at a Snaptrap.

## Wrecked graves (v37)
- A wrecked grave is `{ruin: 1}` in `S.plots` (old saves never have one, so nothing needs migrating). `plotState()` returns `'ruined'`; it can't be planted, watered or harvested, and Plant all, Mycelium spread and the walkthrough skip it (`isOpen()`).
- It shows torn-up soil (`bedRuin`), a snapped headstone (`hsBroken`) and its repair price. Tapping it opens the repair pop-up (`repairSheet()`): repair it, or repair all wrecked graves at once.
- Repair cost: `RUIN_COST` = 20 + 10 × level coins per grave. A repaired grave is an open grave again.

## Progression
`xpNeed(l) = round(120 × l^2.45)`, except 60 for level 1 and 350 for level 2 so the first minutes move quickly (v47; it was much flatter). Level-up bonus: 25 × new level × `payScale()` coins.

| Level | XP to the next | Level-up bonus |
|---|---|---|
| 1 → 2 | 60 | 70 |
| 2 → 3 | 350 | 147 |
| 3 → 4 | 1,771 | 274 |
| 4 → 5 | 3,583 | 480 |
| 5 → 6 | 6,190 | 807 |
| 6 → 7 | 9,675 | 1,318 |
| 7 → 8 | 14,115 | 2,108 |
| 8 → 9 | 19,577 | 3,321 |
| 9 → 10 | 26,126 | 5,165 |
| 10 → 11 | 33,821 | 7,955 |
| 11 → 12 | 42,716 | 12,149 |
| 12 → 13 | 52,866 | 18,426 |
| 13 → 14 | 64,319 | 27,780 |
| 14 → 15 | 77,125 | 41,670 |
| 15 → 16 | 91,328 | 44,448 |

Grave costs (graves 9–20, v47): 120, 200, 300, 450, 650, 900, 1200, 1600, 2100, 2800, 3600, 4600 (18,520 in all).

## Goals
v47: 24 goals (14 before). A save from before v47 keeps its place: `goalFromOld()` finds the old goal's wording in the new list ("Harvest 150 crops" became "Harvest 500 crops"; anyone past the old list lands on "Max out a building").

| # | Goal | Reward |
|---|---|---|
| 1 | Plant 3 crops | 20 coins |
| 2 | Raise your first zombie | 25 coins |
| 3 | Overrun Pickleton | 40 coins |
| 4 | Build a Rain Barrel | 50 coins |
| 5 | Reach level 3 | 60 coins |
| 6 | Fill a special order | 60 coins |
| 7 | Raise 8 zombies | 80 coins |
| 8 | Fight off a torch mob | 150 coins + 2 bones |
| 9 | Overrun Mudbury | 250 coins |
| 10 | Build a Training Yard | 300 coins |
| 11 | Train a zombie to level 2 | 300 coins + 1 bone |
| 12 | Get a mutant zombie | 3 bones |
| 13 | Reach level 6 | 1,500 coins |
| 14 | Fill 10 special orders | 1,000 coins + 2 bones |
| 15 | Overrun Fort Turnip | 2,000 coins |
| 16 | Build all six buildings | 1,000 coins + 3 bones |
| 17 | Harvest 500 crops | 1,000 coins |
| 18 | Overrun Castle Kale | 5,000 coins + 5 bones |
| 19 | Train a zombie to level 6 | 1,500 coins + 4 bones |
| 20 | Overrun The Capital | 10,000 coins + 10 bones |
| 21 | Overrun The Capital 3 times | 15,000 coins + 15 bones |
| 22 | Max out a building | 20,000 coins + 10 bones |
| 23 | Conquer The Saltmarsh | 40,000 coins + 20 bones |
| 24 | Conquer The Iron Hills | 100,000 coins + 30 bones |

## Balance targets (check with `npm run balance`)
| Fight | Typical first-try squad | Target win rate |
|---|---|---|
| Pickleton, Hayford | 3–4 Shamblers/Dashers | ~85–95% (teaching) |
| Mudbury → Castle Kale | level-appropriate squad, no mutants (two Lugnuts from Cobble Creek on) | ~25–35% (harder since v37: town walls and +50% townsfolk health; fights last about 2–2½ times longer) |
| The Capital | level-10 squad | ~20% without mutants, ~85–90% with 3 mutants |
| Torch mobs, untrained | the zombies you'd have by then (types unlocked a level earlier, two of each) | ~65–80% (v47; deadlier since v40: 2–3.5 defenders lost for good) |
| Torch mobs, trained | the same squad trained as far as the Yard allows, with the Bell Tower at that level | ~100% |

## Economy (v47)
The complaint before v47: coins came far faster than anything to spend them on. A bot playing the real game code (`tools/economy.js`) showed it: an active player beat The Capital about 26 minutes in, owned every grave by minute 14, had bought every upgrade by minute 35 and held 160k–590k unspendable coins after 3 hours; a casual player beat The Capital on day 1.

The v47 rules:
- **Hybrid pacing.** Starter crops take seconds (Ghost Carrot 20s, Moon Corn 1m) and pay the most per minute if you keep tapping. Bigger crops and zombies take minutes to hours and pay much more per harvest, and they stay ripe 3× as long as they took to grow, so you plant them before putting the phone down. Levels are steeper (`xpNeed`), and The Capital needs level 10.
- **Sinks that never run out.** Graves (18,520 in all), crop upgrades, six buildings × 5 levels (468,700 coins and 660 bones in all), and training up to level 20 with costs that grow 55% a level. Bones are spent on Bone Meal (1 bone, +50% sale), training from level 6, building levels 4–5, and Mutation Serum.
- **Reasons to change plans.** The living market, the hot crop, special orders and endless conquest.
- **No dead rewards.** Daily rewards and level-up bonuses scale with level (`payScale()`); goal rewards are sized for the stage they come at.

`npm run economy` (also part of `npm run check`) plays three people on a fast clock with the real game code. The bot plants for the time it has (quick crops while it plays, slow crops that will be ripe at the next visit), uses Bone Meal and Bat Guano like a keen player, fills orders, buys graves, buildings, training and upgrades (cheapest worthwhile first), raids at fair odds, farms old towns only when they're easy and cheap, and faces torch mobs. Targets:

| Player | Plays | Target |
|---|---|---|
| Binge | one 3-hour session | doesn't reach The Capital; reaches at least Hayford; level 4–7 |
| Regular | 10 minutes, 6 times a day, 21 days | beats Mudbury on day 1 and The Capital between day 8 and 16; never more than 2 days of coins piling up with nothing to buy; spends at least half its bones; all six buildings by day 12; still has things to buy on day 21 |
| Light | 5 minutes, 3 times a day, 28 days | beats Mudbury by day 3; The Capital no sooner than day 14 |

v47 results: the binge player ends at level 5 with Cobble Creek beaten; the regular player beats The Capital on day 10–11 (about 9–10 hours of play) and is still training and conquering on day 21; the light player reaches Castle Kale around day 20–23. `node tools/economy.js regular 14` prints a day-by-day table; `FLOWS=1` adds where the coins came from and went each day; `DEBUG_FROM=15` logs every raid and mob from day 15.
