// Grave Acres — game logic
'use strict';

// ================= Data =================
// Every crop has a trait based on a real garden fact (shown in the seed list); the rules for each are in the Farm section.
// Pacing (v47, "hybrid"): starter crops grow in seconds, so a short session always has something to do; bigger crops
// and zombies take minutes to hours and stay ripe for a long while (witherWindow), so you can plant them before you put
// the phone down and harvest when you come back. Quick crops earn more per minute if you keep tapping; slow ones earn
// far more per harvest. time is in seconds. See "Economy" in docs/DESIGN.md.
const SEEDS = [
  {id:'radish', type:'crop', name:'Ghost Carrot', cost:4,  time:20,   sell:8,   xp:1,  lvl:1, trait:'Cold-hardy root', traitTxt:'Carrots keep for weeks in cool ground: ripe Ghost Carrots last twice as long before they wither.'},
  {id:'corn',   type:'crop', name:'Moon Corn',    cost:10, time:60,   sell:22,  xp:2,  lvl:1, trait:'Wind-pollinated', traitTxt:'Corn pollen rides the wind, so corn does best in a crowd: +5% for every other Moon Corn in your graveyard (up to +40%).'},
  {id:'moonfl', type:'crop', name:'Moonflower',   cost:18, time:180,  sell:44,  xp:4,  lvl:2, trait:'Night bloomer', traitTxt:'Moonflowers open at dusk and close by morning: harvested between 8 pm and 6 am, they sell for 50% more.'},
  {id:'pump',   type:'crop', name:'Grin Gourd',   cost:30, time:480,  sell:80,  xp:8,  lvl:3, trait:'Three Sisters', traitTxt:'Squash has been grown alongside corn for centuries: planted while Moon Corn is in your graveyard, it grows 25% faster.'},
  {id:'pepper', type:'crop', name:'Ghost Pepper', cost:45, time:1200, sell:125, xp:14, lvl:4, trait:'Capsaicin', traitTxt:'The burn in hot peppers drives off mammals (birds can\'t taste it and spread the seeds): torch mobs won\'t touch a Ghost Pepper or wreck its grave, and Grave Rats won\'t nibble it.'},
  {id:'egg',    type:'crop', name:'Gloom Plum',   cost:60, time:2700, sell:180, xp:22, lvl:5, trait:'Pollinator buddy', traitTxt:'Fruit sets better when pollinators are around, and Moonflowers draw big night-flying sphinx moths: +25% while a Moonflower is in your graveyard.'},
  {id:'trap',   type:'crop', name:'Venus Snaptrap',cost:80, time:5400, sell:250, xp:30, lvl:6, trait:'Carnivorous', traitTxt:'Grows in poor bog soil and catches bugs for its nitrogen (real fertilizer burns its roots): always grows as if fed Blood Meal, and soil feeds can\'t be used on it. A Rot Beetle that goes for one gets snapped up.'},
  {id:'mush',   type:'crop', name:'Spook Cap',    cost:110,time:7200, sell:350, xp:42, lvl:7, trait:'Mycelium', traitTxt:'A mushroom is just the fruit of a fungus spreading underground: 1 in 4 Spook Caps sends up a free Spook Cap in an empty grave when harvested.'},
  {id:'lily',   type:'crop', name:'Corpse Lily',  cost:200,time:14400,sell:660, xp:75, lvl:9, trait:'Rare bloom', traitTxt:'Corpse flowers bloom only once every few years, smelling of rot to lure carrion beetles: 1 in 10 harvests blooms and sells for 5×.'},
  {id:'shamb',  type:'zom', name:'Shambler',    cost:25,  time:60,   atk:3,  hp:13, xp:3,  lvl:1, sell:10,  ab:null,          abName:'Steady', abTxt:'Cheap and reliable'},
  {id:'sprint', type:'zom', name:'Dasher',      cost:60,  time:180,  atk:5,  hp:9,  xp:6,  lvl:2, sell:24, ab:{quick:.35},   abName:'Quick',  abTxt:'35% chance to strike twice'},
  {id:'brute',  type:'zom', name:'Lugnut',      cost:140, time:600,  atk:5,  hp:30, xp:12, lvl:4, sell:55, ab:{wallbreak:.07}, abName:'Wallbreaker', abTxt:'Slams the town wall every turn while it stands, and hurts himself each time. One Lugnut can\'t break it alone; two or more in the same round can'},
  {id:'moss',   type:'zom', name:'Mossback',    cost:180, time:1200, atk:5,  hp:34, xp:18, lvl:5, sell:70, ab:{regen:3},     abName:'Photosynthesis', abTxt:'The moss on its back turns light into food: heals 3 health at the start of each turn'},
  {id:'mummy',  type:'zom', name:'Wrapster',    cost:240, time:1800, atk:7,  hp:24, xp:24, lvl:6, sell:95, ab:{stun:.3},     abName:'Wrap',   abTxt:'30% chance to wrap up its target so it loses a turn'},
  {id:'bog',    type:'zom', name:'Bogsoak',     cost:300, time:2400, atk:6,  hp:36, xp:30, lvl:7, sell:120, ab:{fireproof:1,douse:1}, abName:'Waterlogged', abTxt:'Soaked through with bog water, and wet things can\'t burn until the water boils away: torches can\'t set it on fire, and each turn it sloshes water on a burning squadmate to put the fire out'},
  {id:'vamp',   type:'zom', name:'Night Count', cost:450, time:5400, atk:11, hp:28, xp:50, lvl:8, sell:180, ab:{drain:.5},    abName:'Drain',  abTxt:'Heals half the damage it deals'},
  {id:'spore',  type:'zom', name:'Sporeling',   cost:520, time:7200, atk:12, hp:28, xp:60, lvl:9, sell:210,ab:{splash:.5},   abName:'Spores', abTxt:'Like a real body-snatching fungus, its spores drift: each hit also lands half damage on a second townsperson'},
];
const FOES = {
  farmer:   {name:'Farmer',        ab:{rally:1},             abName:'Rally',        abTxt:'When knocked down, the other townsfolk get +1 attack'},
  farmhand: {name:'Farmhand',      ab:{shield:1},            abName:'Hay Bale',     abTxt:'Blocks the first hit it takes'},
  dog:      {name:'Guard Dog',     ab:{quick:.35},           abName:'Quick',        abTxt:'35% chance to bite twice'},
  constable:{name:'Constable',     ab:{backup:1},            abName:'Whistle',      abTxt:'Calls in a Guard Dog the first time it drops below half health'},
  sheriff:  {name:'Sheriff',       ab:{crit:.3},             abName:'Sharpshooter', abTxt:'30% chance of a double-damage hit'},
  guard:    {name:'Town Guard',    ab:{taunt:.45,armor:1},   abName:'Bodyguard',    abTxt:'Often steps in to take hits meant for others; light armor'},
  knight:   {name:'Knight',        ab:{armor:3},             abName:'Heavy Armor',  abTxt:'Takes 3 less damage from every hit'},
  wizard:   {name:'Hedge Wizard',  ab:{heal:8},              abName:'Healer',       abTxt:'Heals badly hurt allies instead of attacking'},
  robot:    {name:'Scarecrow-Bot', ab:{armor:3,cleave:1},    abName:'Sweep',        abTxt:'Armored, and every swing hits two zombies'},
};
const TOWNS = [
  {name:'Pickleton',   lvl:1, foes:[['farmer',2,11],['farmer',2,11]], coins:40, bones:1, xp:15},
  {name:'Hayford',     lvl:2, foes:[['farmer',3,12],['farmhand',3,14],['dog',3,10]], coins:85, bones:2, xp:28},
  {name:'Mudbury',     lvl:3, foes:[['constable',4,14],['farmhand',3,12],['farmer',3,12],['dog',3,7]], coins:150, bones:3, xp:45},
  {name:'Cobble Creek',lvl:5, foes:[['constable',5,16],['constable',4,16],['sheriff',6,20],['dog',4,12],['farmhand',4,12]], coins:240, bones:4, xp:70},
  {name:'Fort Turnip', lvl:6, foes:[['guard',6,26],['guard',6,26],['sheriff',7,22],['constable',5,20],['dog',5,12]], coins:350, bones:6, xp:100},
  {name:'Castle Kale', lvl:8, foes:[['knight',9,46],['guard',7,32],['guard',7,32],['wizard',8,26],['sheriff',9,28],['farmer',5,16]], coins:560, bones:10, xp:150},
  {name:'The Capital', lvl:10,foes:[['robot',12,58],['knight',9,40],['knight',9,40],['wizard',9,26],['guard',8,30],['guard',8,30]], coins:1000, bones:20, xp:260},
];
// Each town's own building (v34), shown in the town list and along the skyline when you raid it
const TOWN_ART = ['tPickle','tHay','tMud','tCobble','tFort','tCastle','tCapital'];
const townArt = i => i<TOWNS.length?TOWN_ART[i]:town(i).keep?(regionOf(i)%2?'tCapital':'tCastle'):['tPickle','tHay','tMud','tCobble','tFort'][i%5];   // conquest towns reuse the buildings
// ---- Town walls, tougher townsfolk and ruined graves (v37) ----
const FOE_HP = 1.5;                            // townsfolk have 50% more health than before v37
const WALL_CUT = .5;                           // while a town's wall stands, zombies' hits on townsfolk do half damage
const WALL_BASE = [20,28,36,40,56,66,80];      // how much smashing each town's wall takes (it rebuilds stronger, like the town)
const townWall = i => Math.round(wallBase(i)*townMult(i));
const TOWN_ATK = [1.07,.52,.37,.21,.27,.28,.44];           // how hard each town's townsfolk hit, tuned so raids are harder but winnable (see DESIGN.md)
// v47: how tough each torch mob is at each player level (index = level; the last number carries on). Tuned with
// tools/balance.js so an untrained squad of the zombies you'd have by then wins about 65–80%; training and a Bell Tower make it safe.
const MOB_POWER = [1.6, 1.6,1.6,1.4,1.2,1.3, 1.45,1.75,1.95,1.9,1.85, 1.8,1.75,1.7];
const MOB_ATK = .7;                             // the same for torch mobs (a little softer since v40: their fire does the rest)
// Torch mobs (v40) are deadlier to the horde: every hit from a torch sets the zombie on fire, and it burns for BURN of
// its health at the start of each of its next BURN_TURNS turns (another hit relights it). Defenders who fall to a
// torch mob are burned, so only MOB_CRAWL of them crawl back (raids: CRAWL_HOME).
const BURN = .08, BURN_TURNS = 2, MOB_CRAWL = .1;
const townFoes = ti => town(ti).foes.map((f,i)=>makeFoe([f[0],f[1]*townAtk(ti),f[2]],i,townMult(ti)));
// Critters (v45): while the graveyard is on screen, a Grave Rat or a Rot Beetle sometimes scurries in to nibble a crop.
// Tap it to squash it. If it's left alone for `eat` seconds once it reaches the crop, one bite eats the whole crop (v46)
// and the grave is left empty. They only come while you're looking at the graveyard, from level `lvl`, at most `max`
// at a time, the first `first` seconds after you open it and then every `gap` seconds.
const CRIT = {lvl:2, max:2, first:[6,12], gap:[14,30], pair:.3, eat:3.2, coins:2,
  kinds:{rat:{name:'Grave Rat',w:24,h:16,speed:2.4,avoid:'pepper'},       // a mammal: the burn in a Ghost Pepper drives it off
         beetle:{name:'Rot Beetle',w:16,h:16,speed:1.5,snap:'trap'}}};    // a bug: a Venus Snaptrap snaps it up
// ---- The economy (v47): see "Economy" in docs/DESIGN.md for the numbers and the reasons behind them ----
// Living market: each crop's price sags a little every time you sell one and recovers by itself (half of any dip comes
// back every `half` seconds), so flooding the market with one crop pays less and a mix pays more. One crop a day is
// in hot demand. Never below `floor` of the normal price.
const MKT = {drop:.05, floor:.35, half:2*3600, hot:1.5};
// Special orders: townsfolk ask for a bundle of crops by a deadline and pay `pay` times the normal price (plus XP, and
// sometimes bones). Crops you harvest go to an open order that wants them before they're sold. From level `lvl`.
const ORDER = {lvl:2, base:2, every:[20*60,50*60], last:[3*3600,8*3600], pay:2.4};
const ORDER_FOLK = [['farmer','Old Mabel'],['farmhand','Jem'],['constable','Constable Pike'],['sheriff','Sheriff Hollis'],['wizard','Mother Gorse'],['guard','Sergeant Brick'],['knight','Sir Parsnip'],['farmer','Widow Agnes'],['farmhand','Tobias'],['wizard','Old Wendell']];
// Graveyard buildings: each one is built and then upgraded with coins (5 levels), needs a player level for each step,
// changes how the game plays, and stands behind the back fence so the graveyard visibly grows.
const BUILDINGS = [
  {id:'barrel', name:'Rain Barrel',   lvl:[2,4,6,8,11], cost:[150,800,3500,12000,35000],  tip:'Catches the rain for your graves',
   fx:l=>l<1?'Every new planting starts watered.':l===1?'Every new planting starts watered.':'New plantings start watered, and watered graves grow '+5*(l-1)+'% faster.'},
  {id:'scare',  name:'Scarecrow',     lvl:[2,4,6,9,12], cost:[120,600,2800,9500,28000],  tip:'Keeps critters away from your crops',
   fx:l=>l<1?'Critters come less often and run slower.':'Critters come '+Math.round(100-100/(1+.25*l))+'% less often and run '+8*l+'% slower.'},
  {id:'yard',   name:'Training Yard', lvl:[3,4,6,8,10], cost:[300,1500,6000,18000,50000],tip:'A straw dummy and a rack of rusty tools',
   fx:l=>l<1?'Lets you train zombies ('+TRAIN.per+' levels per Yard level).':'Train zombies up to level '+Math.min(TRAIN.max,TRAIN.per*l)+'.'},
  {id:'crypt',  name:'Crypt',         lvl:[4,5,7,10,13],cost:[500,2200,8000,24000,65000],tip:'More room under the ground',
   fx:l=>l<1?'Room for 2 more zombies per level.':'Room for '+2*l+' more zombies in your horde.'},
  {id:'stall',  name:'Market Stall',  lvl:[3,5,7,10,13],cost:[400,1800,7000,20000,55000],tip:'Where the townsfolk leave their orders',
   fx:l=>l<1?'More special orders, and they pay more.':'Up to '+orderMax(l)+' special orders, they pay '+8*l+'% more, and market prices recover '+15*l+'% faster.'},
  {id:'bell',   name:'Bell Tower',    lvl:[5,6,8,11,14],cost:[700,2800,10000,28000,75000],tip:'Rings when a torch mob is on the road',
   fx:l=>l<1?'Your defenders fight harder against torch mobs.':'Defenders get +'+6*l+'% attack and health against torch mobs'+(l>=5?', and a mob that wins steals half as much':'')+'.'},
];
const building = id => BUILDINGS.find(b=>b.id===id);
const bLvl = id => Math.max(0,Math.min(5,(S&&S.build&&S.build[id])||0));
const orderMax = (l=bLvl('stall')) => ORDER.base+(l>=1)+(l>=3)+(l>=5);
// Zombie training: coins (and bones from training level 5 up) for +7% attack and health per level, for good. The
// Training Yard sets how far (2 levels per Yard level, up to 10). Each level costs 55% more than the one before.
const TRAIN = {max:20, boost:.07, grow:1.55, base:.8, per:4};   // per: training levels each Yard level allows
const trainCap = () => Math.min(TRAIN.max, TRAIN.per*bLvl('yard'));
const trainCost = z => {const t=z.t||0,s=SEEDS.find(q=>q.id===z.s);return {coins:Math.round(s.cost*TRAIN.base*Math.pow(TRAIN.grow,t)),bones:t>=5?t-4:0}};   // from level 6 on, each level costs bones too (1, 2, 3 ...)
// Towns rebuild after you overrun them: you can raid the same town again once it has rebuilt (REBUILD minutes).
const REBUILD = i => 20+15*Math.min(i,12);
// Endless conquest: past The Capital, region after region of tougher towns, 5 to a region, the fifth a lord's keep.
const REGIONS = ['The Saltmarsh','The Iron Hills','Frostholm Reach','The Gilded Coast','The Sunken Moors','The Ember Wastes','The Bramble Kingdom','The Last Shore'];
const TOWN_A = ['Brine','Gull','Tarry','Wick','Mire','Cinder','Holm','Thorn','Ash','Copper','Salt','Frost','Gold','Fen','Ember','Bramble','Rook','Marrow'];
const TOWN_B = ['haven','port','stead','ford','wick','bury','ton','gate','hollow','mouth','reach','cross'];
const LORDS = ['the Duke','the Baroness','the Margrave','the Countess','the High Reeve','the Old King','the Iron Queen','the Last Lord'];
const CONQ = {grow:1.1, per:5};   // each new town is 10% tougher than the last
const regionOf = i => Math.floor((i-TOWNS.length)/CONQ.per);
const KEEPS = ["The Duke's Keep","The Baroness's Hall","The Margrave's Fort","The Countess's Castle","The High Reeve's Tower","The Old King's Seat","The Iron Queen's Citadel","The Last Lord's Keep"];
const FOE_BASE = {farmer:[5,16],farmhand:[5,16],dog:[6,14],constable:[6,20],sheriff:[9,28],guard:[8,30],knight:[9,40],wizard:[9,26],robot:[12,58]};
// the same town every time for the same number, on every phone (a small seeded random)
const seeded = i => {let h=(2166136261^(i*2654435761))>>>0;return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296}};
const genTowns = {};
// Town number i: one of the 7 hand-made towns, or a conquest town made from i (n = how far past The Capital it is)
function town(i){
  if(i<TOWNS.length)return TOWNS[i];
  if(genTowns[i])return genTowns[i];
  const n=i-TOWNS.length+1,r=regionOf(i),k=(i-TOWNS.length)%CONQ.per,keep=k===CONQ.per-1,rnd=seeded(i),g=Math.pow(CONQ.grow,n);
  const lap=r>=REGIONS.length?' '+['II','III','IV','V','VI','VII','VIII','IX','X'][Math.min(8,Math.floor(r/REGIONS.length)-1)]:'';
  const name=keep?KEEPS[r%KEEPS.length]:TOWN_A[Math.floor(rnd()*TOWN_A.length)]+TOWN_B[Math.floor(rnd()*TOWN_B.length)];
  const pool=keep?['robot','robot','knight','knight','wizard','guard']:n<=3?['guard','guard','sheriff','constable','knight','wizard']:n<=8?['knight','guard','sheriff','wizard','robot','constable']:['robot','knight','knight','wizard','guard','sheriff'];
  const order=pool.map(k=>[k,rnd()]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
  const foes=order.map(k=>[k,Math.round(FOE_BASE[k][0]*g*(keep?1.15:1)*10)/10,Math.round(FOE_BASE[k][1]*g*(keep?1.15:1))]);
  return genTowns[i]={name,region:REGIONS[r%REGIONS.length]+lap,lvl:10+n,foes,keep,coins:Math.round(1100*Math.pow(1.2,n)*(keep?1.6:1)),bones:Math.round((20+3*n)*(keep?1.5:1)),xp:Math.round(300*Math.pow(1.15,n)*(keep?1.5:1))};
}
const townAtk = i => i<TOWNS.length?TOWN_ATK[i]:.44;
const wallBase = i => i<TOWNS.length?WALL_BASE[i]:Math.round(80*Math.pow(1.08,i-TOWNS.length+1));
const frontier = () => {let i=0;while(wins(i))i++;return i};   // the first town you have never overrun
const townsShown = () => Math.max(TOWNS.length, frontier()+2);   // every town you've reached, plus the next one
// seconds until an overrun town can be raided again: never more than its full rebuild time, even if the phone's clock was turned back
const rebuilding = i => {const end=(S.rebuild&&+S.rebuild[i])||0,max=REBUILD(i)*60e3,now=Date.now();if(end-now>max)S.rebuild[i]=now+max;return Math.max(0,Math.min(max,end-now))/1000};
const RUIN_COST = () => 20+10*S.level;         // coins to repair one grave a torch mob ruined
const ruinCount = mobSize => Math.max(1,Math.min(4,mobSize-2));   // a small mob ruins 1 grave, the biggest ruin 4
const isOpen = p => !!p && !p.seed && !p.ruin; // an open grave you can plant in
const GOALS = [
  {txt:'Plant 3 crops',                 have:()=>S.stats.planted,  need:3,  coins:20},
  {txt:'Raise your first zombie',       have:()=>S.stats.raised,   need:1,  coins:25},
  {txt:'Overrun Pickleton',             have:()=>wins(0),          need:1,  coins:40},
  {txt:'Build a Rain Barrel',           have:()=>bLvl('barrel'),   need:1,  coins:50},
  {txt:'Reach level 3',                 have:()=>S.level,          need:3,  coins:60},
  {txt:'Fill a special order',          have:()=>S.stats.orders,   need:1,  coins:60},
  {txt:'Raise 8 zombies',               have:()=>S.stats.raised,   need:8,  coins:80},
  {txt:'Fight off a torch mob',         have:()=>S.stats.mobWins,  need:1,  coins:150, bones:2},
  {txt:'Overrun Mudbury',               have:()=>wins(2),          need:1,  coins:250},
  {txt:'Build a Training Yard',         have:()=>bLvl('yard'),     need:1,  coins:300},
  {txt:'Train a zombie to level 2',     have:()=>Math.max(0,...S.horde.map(z=>z.t||0)), need:2, coins:300, bones:1},
  {txt:'Get a mutant zombie',           have:()=>S.stats.mutants,  need:1,  bones:3},
  {txt:'Reach level 6',                 have:()=>S.level,          need:6,  coins:1500},
  {txt:'Fill 10 special orders',        have:()=>S.stats.orders,   need:10, coins:1000, bones:2},
  {txt:'Overrun Fort Turnip',           have:()=>wins(4),          need:1,  coins:2000},
  {txt:'Build all six buildings',       have:()=>BUILDINGS.filter(b=>bLvl(b.id)).length, need:6, coins:1000, bones:3},
  {txt:'Harvest 500 crops',             have:()=>S.stats.harvests, need:500, coins:1000},
  {txt:'Overrun Castle Kale',           have:()=>wins(5),          need:1,  coins:5000, bones:5},
  {txt:'Train a zombie to level 6',     have:()=>Math.max(0,...S.horde.map(z=>z.t||0)), need:6, coins:1500, bones:4},
  {txt:'Overrun The Capital',           have:()=>wins(6),          need:1,  coins:10000, bones:10},
  {txt:'Overrun The Capital 3 times',   have:()=>wins(6),          need:3,  coins:15000, bones:15},
  {txt:'Max out a building',            have:()=>Math.max(...BUILDINGS.map(b=>bLvl(b.id))), need:5, coins:20000, bones:10},
  {txt:'Conquer The Saltmarsh',         have:()=>wins(11),         need:1,  coins:40000, bones:20},
  {txt:'Conquer The Iron Hills',        have:()=>wins(16),         need:1,  coins:100000, bones:30},
];
// Saves from before v47 had a shorter goal list: carry the player to the same goal in the new one (by its wording)
function goalFromOld(i){
  const OLD=['Plant 3 crops','Raise your first zombie','Overrun Pickleton','Reach level 3','Raise 8 zombies','Fight off a torch mob','Overrun Mudbury','Get a mutant zombie','Reach level 6','Overrun Fort Turnip','Harvest 150 crops','Overrun Castle Kale','Overrun The Capital','Overrun The Capital 3 times'];
  i=Math.max(0,Math.floor(+i||0));if(i>=OLD.length)return GOALS.findIndex(g=>g.txt==='Max out a building');
  const t=OLD[i]==='Harvest 150 crops'?'Harvest 500 crops':OLD[i];const j=GOALS.findIndex(g=>g.txt===t);return j<0?0:j}
const xpNeed = l => l===1?60:l===2?350:Math.round(120*Math.pow(l,2.45));   // v47: 60, 350 (a quick start), then 1771, 3583 ... 26,126 XP for level 9→10 (see DESIGN.md)
const hordeCap = () => 6 + Math.min(S.level,14) + 2*bLvl('crypt');   // the Crypt makes room for 2 more per level
const squadCap = () => Math.min(8, 3 + Math.floor(S.level/2));   // at most 8 zombies fit on the battlefield
const PLOT_COST = [0,0,0,0,0,0,0,0, 120,200,300,450, 650,900,1200,1600, 2100,2800,3600,4600];   // v47: 18,520 in all (it was 5,680)
const WATER = 1.35;        // growth speed once watered
const CRAWL_HOME = 0.2;    // chance a fallen zombie survives
const CRAWL_TRAIN = .05, CRAWL_MAX = .85;   // v47: each training level adds 5% to that, up to 85%
const MOB_REST = 15;       // v47: minutes a mob that won spends celebrating before the next one sets out
const MUTANT = 0.1;        // chance a harvested zombie is a mutant
const SERUM_COST = 6;
// Seconds a ripe crop lasts before it withers.
const witherWindow = s => Math.max(300, Math.round(s.time*3));   // v47: a ripe crop lasts 3 times as long as it took to grow (at least 5 minutes)
// Soil feeds: one per grave per planting, on top of water. Each one does a different job, like the real thing.
// Unlocked by level; paid in coins (or a bone, for bone meal). `id` doubles as the art key. Keep ids stable: saves store them.
const FEEDS = [
  {id:'worm',     name:'Worm Castings', lvl:2, coins:8,  tip:'Rich, crumbly soil that holds water', fx:'Ripe crops last 3× as long before they wither. Zombies rise with +10% health.'},
  {id:'blood',    name:'Blood Meal',    lvl:3, coins:15, tip:'A fast hit of nitrogen',               fx:'Grows 60% faster, on top of water.'},
  {id:'bonemeal', name:'Bone Meal',     lvl:4, bones:1,  tip:'Phosphorus for roots and fruit',       fx:'Crops sell for 50% more. Zombies rise with +10% attack.'},
  {id:'mulch',    name:'Moonlit Mulch', lvl:3, coins:25, season:true, tip:'Leaf mold raked up under the full moon', fx:'Grows 30% faster, crops sell for 25% more, and zombie seeds are twice as likely to rise as mutants.'},
  {id:'guano',    name:'Bat Guano',     lvl:6, coins:40, tip:'The strong stuff',                     fx:'Crops have a 1 in 3 chance of a double harvest. Zombie seeds are 3× as likely to rise as mutants.'},
];
const feed = id => FEEDS.find(f=>f.id===id);
const BLOOD_SPEED=1.6, WORM_KEEP=3, BONE_SELL=1.5, GUANO_DOUBLE=1/3, GUANO_MUTANT=.3, FED_BOOST=1.1;
// Crop upgrades, bought in the Market: each crop has a Yield track (sells for 15% more per level) and a Speed track (grows 10% faster per level)
const UP_MAX=3, UP_YIELD=.15, UP_SPEED=.1;
const upOf = id => (S.up&&S.up[id])||{y:0,s:0};
const cropYield = id => 1+UP_YIELD*upOf(id).y;
const cropSpeed = id => 1/(1-UP_SPEED*upOf(id).s);   // 3 levels: grows in 70% of the time
const upCost = (s,track,lvl) => Math.round(s.sell*(track==='y'?3:2.4)*2**lvl);
const sellOf = s => Math.round(s.sell*cropYield(s.id));
const MULCH_SPEED=1.3, MULCH_SELL=1.25, MULCH_MUTANT=.2, MOON_SPEED=1.25, COMBO_XP=1.25, COMPOST_PER_BAG=3;
// The real moon: a full moon lasts about three nights (1.5 days either side of the exact moment)
const MOON_REF=Date.UTC(2000,0,6,18,14), SYNODIC=29.530588853;
const moonPhase = (t=Date.now()) => (((t-MOON_REF)/864e5/SYNODIC)%1+1)%1;   // 0 new moon, 0.5 full moon
function fullMoon(t=Date.now()){return Math.abs(moonPhase(t)-.5)*SYNODIC<1.5}
function halloween(d=new Date()){const m=d.getMonth(),day=d.getDate();return (m===9&&day>=25)||(m===10&&day<=1)}
const mulchSeason = () => fullMoon()||halloween();
function nextFullMoon(t=Date.now()){for(let h=1;h<24*31;h++){const u=t+h*36e5;if(fullMoon(u)&&!fullMoon(u-36e5))return u}return t}

// ================= State =================
const KEY='graveacres.v1';
// Every zombie gets a name of its own, put together from two spooky halves
const NAME_A=['Mol','Grav','Rot','Skul','Morb','Gris','Bon','Mur','Gul','Dread','Crypt','Fes','Lurk','Gnaw','Mildew','Grub','Sod','Clod','Wisp','Moss'];
const NAME_B=['do','elda','bert','ina','ox','ly','rick','ette','us','agh','wick','o','ella','by','gus','nik','ilda','ton'];
const zName = () => NAME_A[Math.floor(Math.random()*NAME_A.length)]+NAME_B[Math.floor(Math.random()*NAME_B.length)];
const STAR_MAX=3, STAR_BOOST=.05;   // veteran stars: earned by surviving a won fight, +5% attack and health each
function fresh(){return {coins:50,bones:0,level:1,xp:0,plots:Array.from({length:20},(_,i)=>i<8?{}:null),horde:[],beaten:{},zid:1,goal:0,sound:true,musicVol:.6,sfxVol:.8,fast:false,speed:1,skipFights:false,
  bags:{},compost:0,up:{},streak:0,streakDay:'',claimedDay:'',quests:null,stats:{harvests:0,raised:0,raids:0,wins:0,planted:0,mutants:0,mobWins:0,mobLosses:0,withered:0,fed:0,doubles:0,chests:0,stars:0,blooms:0,spread:0,squashed:0,eaten:0,snapped:0,orders:0,trained:0,built:0},econ:2,mkt:{},orders:[],nextOrder:0,build:{},rebuild:{}}}
let S; try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!Array.isArray(S.plots))S=fresh();
var econWasOld=false;   // a save from before the v47 economy: its growing graves are re-timed at start-up (migrateEconomy)
(function migrate(){
  econWasOld=S.econ!==2;
  const hadSpeed=[1,2,4].includes(S.speed);   // checked before the defaults below fill it in
  const f=fresh();
  for(const k of Object.keys(f)) if(S[k]===undefined) S[k]=f[k];
  for(const k of Object.keys(f.stats)) if(S.stats[k]===undefined) S.stats[k]=0;
  while(S.plots.length<20)S.plots.push(null);
  S.plots=S.plots.map(p=>p&&p.seed&&!SEEDS.some(s=>s.id===p.seed)?{}:p);
  S.plots.forEach(p=>{if(!p)return;if(p.seed!=='pump')delete p.sis;if(p.seed==='trap')delete p.f});
  if(!hadSpeed)S.speed=S.fast?2:1;   // fight speed (v27): ×1, ×2 or ×4; older saves only had fast on/off
  S.skipFights=S.skipFights===true;   // trait flags only where they belong
  S.horde=(S.horde||[]).filter(z=>SEEDS.some(s=>s.id===z.s));
  // Names go on screen, so only plain letters are kept (a damaged or doctored save code gets a fresh name)
  S.horde.forEach(z=>{if(typeof z.n!=='string'||!/^[A-Za-z' -]{1,20}$/.test(z.n))z.n=zName();z.v=Math.min(STAR_MAX,Math.max(0,Math.floor(+z.v||0)))});   // older zombies get their names now
  if(!S.bags||typeof S.bags!=='object'||Array.isArray(S.bags))S.bags={};for(const k in S.bags)S.bags[k]=Math.max(0,Math.floor(+S.bags[k]||0));
  S.compost=Math.max(0,Math.floor(+S.compost||0));
  if(!S.up||typeof S.up!=='object'||Array.isArray(S.up))S.up={};
  for(const k of Object.keys(S.up)){const u=S.up[k];if(!SEEDS.some(s=>s.id===k&&s.type==='crop')||!u||typeof u!=='object'){delete S.up[k];continue}S.up[k]={y:Math.min(UP_MAX,Math.max(0,Math.floor(+u.y||0))),s:Math.min(UP_MAX,Math.max(0,Math.floor(+u.s||0)))}}
  S.streak=Math.max(0,Math.floor(+S.streak||0));if(typeof S.streakDay!=='string')S.streakDay='';if(typeof S.claimedDay!=='string')S.claimedDay='';
  if(!S.quests||typeof S.quests!=='object'||!Array.isArray(S.quests.list))S.quests=null;
  for(const k in S.beaten) S.beaten[k]=+S.beaten[k]||1;   // old saves stored true/1
  if(S.goal===undefined) S.goal=0;
  // v47 economy: market prices, orders, buildings, training and rebuild timers, all checked so a damaged save can't break them
  if(!S.mkt||typeof S.mkt!=='object'||Array.isArray(S.mkt))S.mkt={};
  for(const k of Object.keys(S.mkt)){const m=S.mkt[k];if(!SEEDS.some(q=>q.id===k&&q.type==='crop')||!m||!Number.isFinite(+m.m)||!Number.isFinite(+m.t))delete S.mkt[k];else S.mkt[k]={m:Math.min(1,Math.max(MKT.floor,+m.m)),t:+m.t}}
  if(!S.build||typeof S.build!=='object'||Array.isArray(S.build))S.build={};
  for(const k of Object.keys(S.build)){if(!BUILDINGS.some(b=>b.id===k))delete S.build[k];else S.build[k]=Math.min(5,Math.max(0,Math.floor(+S.build[k]||0)))}
  if(!S.rebuild||typeof S.rebuild!=='object'||Array.isArray(S.rebuild))S.rebuild={};
  for(const k of Object.keys(S.rebuild))if(!Number.isFinite(+S.rebuild[k]))delete S.rebuild[k];
  const okOrder=o=>o&&typeof o==='object'&&Array.isArray(o.items)&&o.items.length&&o.items.every(it=>Array.isArray(it)&&SEEDS.some(q=>q.id===it[0]&&q.type==='crop')&&it[1]>0&&it[2]>=0)&&Number.isFinite(+o.until)&&Number.isFinite(+o.coins);
  S.orders=Array.isArray(S.orders)?S.orders.filter(okOrder).slice(0,5):[];if(!Number.isFinite(+S.nextOrder))S.nextOrder=0;
  S.horde.forEach(z=>{z.t=Math.min(TRAIN.max,Math.max(0,Math.floor(+z.t||0)))});
  if(econWasOld){S.econ=2;S.goal=goalFromOld(S.goal)}
})();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
// A brand-new farm that keeps the player's settings (sound, volumes, fast fights)
function freshKeepingSettings(){const f=fresh();for(const k of ['sound','musicVol','sfxVol','fast','speed','skipFights'])if(S&&k in S)f[k]=S[k];return f}
// A save code is the whole save, packed into text that can be copied and pasted (see "Move your farm")
const saveCodeText = () => 'GA1:'+btoa(unescape(encodeURIComponent(JSON.stringify(S))));
// Copy a save code, and show it in a box in case the copy is blocked
function copySaveCode(box){const code=saveCodeText();box.innerHTML='<textarea readonly id="saveCode">'+code+'</textarea>';$('saveCode').select();
  try{navigator.clipboard.writeText(code).then(()=>toast('Save code copied'),()=>toast('Select the code and copy it'))}catch(e){toast('Select the code and copy it')}}
const seed = id => SEEDS.find(s=>s.id===id);
const wins = i => S.beaten[i]||0;
const $ = id => document.getElementById(id);
const mi = k => '<span class="mi">'+art(k)+'</span>';
const fmtN = n => n>=1e10?Math.round(n/1e9)+'B':n>=1e9?(n/1e9).toFixed(1)+'B':n>=1e7?Math.round(n/1e6)+'M':n>=1e6?(n/1e6).toFixed(1)+'M':n>=100000?Math.round(n/1000)+'k':n>=10000?(n/1000).toFixed(1)+'k':String(n);   // 9999, 48.2k, 482k, 4.8M, 48M, 4.8B
const buzz = ms => {try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const shuffle = a => {for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick = a => a[Math.floor(Math.random()*a.length)];
document.querySelectorAll('[data-art]').forEach(el=>el.innerHTML=art(el.dataset.art));
$('logo').innerHTML=art('hand');

// ================= Sound =================
// Everything is made by the phone's own sound chip (Web Audio), so there are no sound files to download.
// Two volume knobs: MG for music, SG for sound effects. S.sound is the master on/off switch.
let AC,MG,SG,NOISE,PIPE,PIPE2;
function audio(){
  if(AC)return AC;
  // iPhones mute web sound when the ring/silent switch is on, unless the page says it plays media like a video or song would
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();SG=AC.createGain();
    // Everything passes through a filter that removes rumble too deep for phone speakers (it makes them buzz),
    // then a limiter that stops loud moments from crackling.
    const cut=AC.createBiquadFilter(),lim=AC.createDynamicsCompressor();cut.type='highpass';cut.frequency.value=85;cut.Q.value=.5;
    lim.threshold.value=-6;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.004;lim.release.value=.25;
    MG.connect(cut);SG.connect(cut);cut.connect(lim);lim.connect(AC.destination);
    // The organ pipe sound as one ready-made wave shape, so each note needs only one sound source (many at once made phones stutter)
    PIPE=AC.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.5,.22,.16,.05]));
    PIPE2=AC.createPeriodicWave(new Float32Array(8),new Float32Array([0,1,.5,.3,.16,.1,.03,.05]));
    NOISE=AC.createBuffer(1,AC.sampleRate*.2,AC.sampleRate);const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;applyVol()}catch(e){AC=null}
  return AC;
}
function applyVol(){if(!AC)return;const t=AC.currentTime;MG.gain.cancelScheduledValues(t);SG.gain.cancelScheduledValues(t);MG.gain.setTargetAtTime(S.sound?S.musicVol:0,t,.03);SG.gain.setTargetAtTime(S.sound?S.sfxVol*1.25:0,t,.03)}   // glide to the new volume so sliders don't crackle
function tone(f,d=.09,type='square',v=.035,delay=0){
  if(!S.sound||!S.sfxVol||!audio())return;
  try{const t=AC.currentTime+delay;const o=AC.createOscillator(),g=AC.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d+.006);g.gain.linearRampToValueAtTime(0,t+d+.02);o.connect(g);g.connect(SG);o.start(t);o.stop(t+d+.03)}catch(e){}   // fades in and out over a few thousandths of a second, so there is no click
}
// ---- Background music: "Midnight at Grave Acres", an original slow, ominous pipe-organ piece in D minor ----
// Written in the style of old organ music: a deep pedal note held under each bar, a held chord in the middle,
// and a tune on top with quick "mordent" flicks, a long diminished run and a tense ending that pulls back to the start.
// Notes are piano key numbers (69 = the A above middle C). Each bar is 16 steps.
const SONG={
  bpm:72,
  chords:[[38,[50,53,57]],[37,[52,55,57]],[34,[50,53,58]],[33,[49,52,57]],[31,[50,55,58]],[37,[52,55,58]],[33,[50,53,57]],[33,[49,52,55]]],   // [pedal note, held chord]
  lead:[   // [step, note, length in steps]
    [[0,81,1],[1,79,1],[2,81,6],[8,77,2],[10,76,2],[12,74,4]],
    [[0,76,1],[1,74,1],[2,76,6],[8,73,2],[10,76,2],[12,79,4]],
    [[0,77,6],[6,74,2],[8,70,4],[12,74,2],[14,77,2]],
    [[0,76,4],[4,73,4],[8,69,8]],
    [[0,79,1],[1,77,1],[2,79,6],[8,74,2],[10,70,2],[12,67,4]],
    [[0,82,2],[2,79,2],[4,76,2],[6,73,2],[8,70,2],[10,67,2],[12,64,2],[14,61,2]],
    [[0,62,4],[4,65,4],[8,69,4],[12,74,4]],
    [[0,73,6],[6,76,2],[8,79,4],[12,76,2],[14,73,2]],
  ],
};
const music={on:false,step:0,next:0,timer:0};
const hz = m => 440*Math.pow(2,(m-69)/12);
// One organ pipe sound: several pure tones stacked an octave or so apart (like pulling out organ stops),
// swelling in and dying away slowly. "bite" adds a thin buzzy edge so it still sounds like an arcade machine.
function organ(m,t,d,v,bite){
  const o=AC.createOscillator(),g=AC.createGain();o.setPeriodicWave(bite?PIPE2:PIPE);o.frequency.setValueAtTime(hz(m),t);
  g.gain.setValueAtTime(0,t);v*=.7;g.gain.linearRampToValueAtTime(v,t+.05);g.gain.setValueAtTime(v,Math.max(t+.06,t+d-.06));g.gain.linearRampToValueAtTime(0,t+d+.16);
  o.connect(g);g.connect(MG);o.start(t);o.stop(t+d+.2);
}
// A soft, deep thump, used as a slow heartbeat
function mThump(t,v){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(70,t+.16);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.24);g.gain.linearRampToValueAtTime(0,t+.26);o.connect(g);g.connect(MG);o.start(t);o.stop(t+.28)}
function musicStep(n,t){
  const st=60/SONG.bpm/4,bar=Math.floor(n/16)%8,i=n%16,[pedal,chord]=SONG.chords[bar];
  if(i===0){organ(pedal+12,t,st*15.5,.085);organ(pedal,t,st*15.5,.03);   // the bass sits an octave up where phone speakers can play it cleanly; the deep note underneath is kept quiet
    chord.forEach(m=>organ(m,t,st*15.5,.024))}                 // pedal note and chord held for the whole bar
  for(const [s,m,len] of SONG.lead[bar]) if(s===i){organ(m,t,st*len*.92,.042,1);organ(m,t+st*3,st*len*.8,.011);organ(m,t+st*6,st*len*.7,.005)}   // tune, with echoes like a big stone hall
  if(i===0)mThump(t,.07);if(i===3)mThump(t,.04);                                                    // heartbeat: lub-dub
}
function musicTick(){
  if(!music.on||!AC)return;
  if(!S.sound||!S.musicVol||document.hidden){music.next=0;return}                // silent: don't waste battery
  if(music.next<AC.currentTime+.03)music.next=AC.currentTime+.1;   // never start a note late: a late note starts with a click
  while(music.next<AC.currentTime+.45){musicStep(music.step++,music.next);music.next+=60/SONG.bpm/4}
}
// Phones only allow sound after a tap, so the music starts from the Play button on the title screen
function startMusic(){if(!audio())return;if(AC.state!=='running')AC.resume().catch(()=>{});if(music.on)return;music.on=true;music.step=0;music.timer=setInterval(musicTick,70)}
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend();else if(music.on)AC.resume()});
// Phones can pause the sound on their own (a call, turning the screen, switching apps). iPhones call that
// "interrupted", not "suspended". Any tap wakes it back up, since phones only allow starting sound from a tap.
function wakeAudio(){if(AC&&AC.state!=='running'&&AC.state!=='closed'&&!document.hidden&&(music.on||S.sound))AC.resume().catch(()=>{})}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,wakeAudio,{passive:true}));
addEventListener('orientationchange',()=>setTimeout(wakeAudio,300));
// The sound controls, used on the title screen and in the menu
function soundUI(){const row=(label,k)=>'<label class="vol"><span>'+label+'</span><input type="range" min="0" max="100" step="5" data-vol="'+k+'" value="'+Math.round(S[k]*100)+'" aria-label="'+label+' volume"><output>'+Math.round(S[k]*100)+'%</output></label>';
  return '<div class="snd">'+row('Music','musicVol')+row('Sound effects','sfxVol')+'<button class="sndMute" style="width:100%"></button></div>'}
function bindSound(root){
  const mute=root.querySelector('.sndMute'),label=()=>{mute.textContent=S.sound?'All sound: On (tap to mute)':'All sound: Off (tap to turn on)';root.querySelector('.snd').classList.toggle('muted',!S.sound)};label();
  mute.onclick=()=>{S.sound=!S.sound;applyVol();save();label();sfx.plant()};
  root.querySelectorAll('input[data-vol]').forEach(inp=>{
    inp.oninput=()=>{S[inp.dataset.vol]=inp.value/100;inp.nextElementSibling.textContent=inp.value+'%';applyVol()};
    inp.onchange=()=>{save();if(inp.dataset.vol==='sfxVol')sfx.coin()};
  });
}
// ---- Fight voices (v42): every kind of zombie and townsperson has its own voice ----
// A voice is a buzzy tone (the "vocal cords") shaped by two filters (the "mouth": where they sit makes an "uh", "oh" or
// "ah"), plus a little breath noise and a wobble. Hurt: a short grunt that bends down. Knocked out: a long cry that falls
// away, then the thud of the body. Two of the same kind never sound quite alike: each one's pitch is nudged by its place
// in line, and mutants sound deeper. f = pitch (Hz), m = the mouth (two filter pitches), br = breathiness,
// wob/rate = how far and how fast the voice wobbles.
const VOICE = {
  shamb:{f:98,m:[520,880],br:.3,wob:.04,rate:5},              // a slow, low "uhhh"
  sprint:{f:150,m:[680,1250],br:.5,wob:.03,rate:11},          // a quick, ragged snarl
  brute:{f:78,m:[430,760],br:.22,wob:.03,rate:4},             // a deep grunt
  moss:{f:112,m:[400,980],br:.3,wob:.09,rate:13},             // a gurgling moan
  mummy:{f:118,m:[360,700],br:.2,wob:.03,rate:6,muffle:1},    // muffled under the bandages
  bog:{f:102,m:[420,940],br:.35,wob:.14,rate:17,wet:1},       // a bubbly, waterlogged gargle
  vamp:{f:138,m:[600,1500],br:.65,wob:.02,rate:7},            // a hiss with a growl under it
  spore:{f:182,m:[700,1650],br:.5,wob:.05,rate:10,puff:1},    // a reedy wheeze and a puff of spores
  farmer:{f:196,m:[650,1080],br:.15,wob:.02,rate:6},          // "oof!"
  farmhand:{f:232,m:[720,1220],br:.15,wob:.02,rate:6},        // a higher "hup!"
  constable:{f:176,m:[560,960],br:.12,wob:.02,rate:5},        // "oh!"
  sheriff:{f:158,m:[600,1000],br:.2,wob:.02,rate:5},          // a gruff "agh"
  guard:{f:148,m:[520,900],br:.15,wob:.02,rate:5,metal:.6},   // "ugh", and his breastplate rings
  knight:{f:132,m:[480,820],br:.12,wob:.02,rate:5,metal:1,muffle:1},   // inside a helmet, in clanking armor
  wizard:{f:262,m:[430,1700],br:.2,wob:.09,rate:6},           // a quavering "ooh"
  dog:{f:640,dog:1},                                          // yelps and whimpers
  robot:{f:330,bot:1,metal:.8},                               // buzzes, beeps and powers down
};
const SFX_ON = () => S.sound&&S.sfxVol&&audio()&&AC.state!=='closed';
// a short envelope on a gain: up fast, hold, then fade
function env(gn,t,v,att,hold,rel){gn.gain.setValueAtTime(.0001,t);gn.gain.linearRampToValueAtTime(v,t+att);gn.gain.setValueAtTime(v,t+att+hold);gn.gain.exponentialRampToValueAtTime(.0001,t+att+hold+rel);gn.gain.linearRampToValueAtTime(0,t+att+hold+rel+.02)}
function noiseSrc(t,d){const n=AC.createBufferSource();n.buffer=NOISE;n.loop=true;n.start(t,Math.random()*.15);n.stop(t+d+.05);return n}
// one cry from a fighter: mul nudges the pitch, from/to bend it over d seconds
function vox(t,k,mul,d,from,to,vol){
  const v=VOICE[k]||VOICE.shamb,f=v.f*mul,o=AC.createOscillator(),mouth=AC.createGain(),out=AC.createGain();
  o.type=v.bot?'square':'sawtooth';o.frequency.setValueAtTime(f*from,t);o.frequency.exponentialRampToValueAtTime(f*to,t+d);
  if(v.wob){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=v.rate;lg.gain.value=f*v.wob;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+d+.1)}
  (v.m||[900,1800]).forEach((fm,i)=>{const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=fm;b.Q.value=i?6:4;o.connect(b);b.connect(mouth)});
  mouth.gain.value=v.bot?2.4:2.6;
  if(v.br){const n=noiseSrc(t,d),b=AC.createBiquadFilter(),ng=AC.createGain();b.type='bandpass';b.frequency.value=(v.m||[0,1500])[1];b.Q.value=1.2;ng.gain.value=v.br*1.6;n.connect(b);b.connect(ng);ng.connect(mouth)}
  let last=mouth;if(v.muffle){const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=950;mouth.connect(lp);last=lp}
  if(v.bot){const trem=AC.createOscillator(),tg=AC.createGain(),am=AC.createGain();trem.type='square';trem.frequency.value=38;tg.gain.value=.5;am.gain.value=.5;trem.connect(tg);tg.connect(am.gain);last.connect(am);last=am;trem.start(t);trem.stop(t+d+.1)}   // a robot's buzz chops on and off
  last.connect(out);env(out,t,vol,.012,d*.35,d*.65);out.connect(SG);o.start(t);o.stop(t+d+.1);
}
// a dog's yelp: a quick bend up and back down (twice if it's hurt badly, a long fall when it's knocked out)
function yelp(t,f,d,fall,vol){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.7,t+d*.3);o.frequency.exponentialRampToValueAtTime(f*fall,t+d);env(g,t,vol,.008,d*.3,d*.7);o.connect(g);g.connect(SG);o.start(t);o.stop(t+d+.05)}
// the body of a hit: a low thump with a slap of noise on top
function thump(t,f,d,vol,bright){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.38,t+d);env(g,t,vol,.004,0,d);o.connect(g);g.connect(SG);o.start(t);o.stop(t+d+.05);
  const n=noiseSrc(t,d),b=AC.createBiquadFilter(),ng=AC.createGain();b.type='lowpass';b.frequency.value=bright?3200:1100;n.connect(b);b.connect(ng);env(ng,t,vol*.9,.002,0,d*.6);ng.connect(SG)}
// metal ringing (armor, a breastplate, a robot's shell): three out-of-tune partials, like a struck pot
function clang(t,vol,base){[[1,1],[2.76,.6],[5.4,.35]].forEach(([r,a])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=base*r*(1+Math.random()*.01);env(g,t,vol*a,.002,0,.35/r+.12);o.connect(g);g.connect(SG);o.start(t);o.stop(t+.6)})}
// a splash of swamp water: a spray of hiss and a couple of bubbles popping
function splash(t,vol){const n=noiseSrc(t,.3),b=AC.createBiquadFilter(),g=AC.createGain();b.type='highpass';b.frequency.value=1800;n.connect(b);b.connect(g);env(g,t,vol,.004,.02,.22);g.connect(SG);
  [0,.07,.15].forEach((dt,i)=>{const o=AC.createOscillator(),og=AC.createGain();o.type='sine';o.frequency.setValueAtTime(300+i*120,t+dt);o.frequency.exponentialRampToValueAtTime(900+i*200,t+dt+.05);env(og,t+dt,vol*.8,.003,0,.06);o.connect(og);og.connect(SG);o.start(t+dt);o.stop(t+dt+.1)})}
// a soft puff (spores), and a sizzle (a zombie on fire)
function puff(t,vol){const n=noiseSrc(t,.35),b=AC.createBiquadFilter(),g=AC.createGain();b.type='bandpass';b.frequency.value=900;b.Q.value=.8;n.connect(b);b.connect(g);env(g,t,vol,.03,.05,.25);g.connect(SG)}
function sizzle(t,vol){const n=noiseSrc(t,.45),b=AC.createBiquadFilter(),g=AC.createGain();b.type='highpass';b.frequency.value=3500;n.connect(b);b.connect(g);env(g,t,vol,.01,.15,.28);g.connect(SG)}
const voiceMul = u => (u.mut?.84:1)*(1+(((u.idx||0)*37+((u.k||'').length*11))%9-4)*.03);   // each fighter's own pitch
const fightSfx = {
  // the blow landing: a thump (harder on a critical), ringing metal on armor, a splash from a Bogsoak's wet slap
  impact(a,t,crit){if(!SFX_ON())return;const n=AC.currentTime+.01,tv=VOICE[t&&t.k]||{};
    thump(n,crit?190:150,crit?.2:.14,crit?.07:.05,crit);if(crit){const c=noiseSrc(n,.05),g=AC.createGain(),b=AC.createBiquadFilter();b.type='highpass';b.frequency.value=2500;c.connect(b);b.connect(g);env(g,n,.07,.001,.01,.04);g.connect(SG)}
    if(tv.metal)clang(n,.03*tv.metal*(crit?1.4:1),t.k==='robot'?380:t.k==='guard'?620:520);
    if(a&&a.k==='bog')splash(n,.04)},
  // the one who got hit cries out in its own voice
  ouch(u){if(!SFX_ON()||!u)return;const n=AC.currentTime+.04,v=VOICE[u.k]||VOICE.shamb,m=voiceMul(u)*(.94+Math.random()*.12);
    if(v.dog)return yelp(n,v.f*m,.16,.8,.045);
    vox(n,u.k,m,v.bot?.16:.22,1.12,.82,.045);if(v.wet&&Math.random()<.5)splash(n+.08,.02);if(v.puff)puff(n+.05,.025)},
  // knocked out: a long falling cry, then the body hits the ground (armor clatters, a robot powers down)
  die(u){if(!SFX_ON()||!u)return;const n=AC.currentTime+.04,v=VOICE[u.k]||VOICE.shamb,m=voiceMul(u);
    if(v.dog){yelp(n,v.f*m,.2,.9,.045);yelp(n+.24,v.f*m*.9,.55,.4,.04)}
    else if(v.bot)vox(n,u.k,m,.9,1.4,.18,.05);
    else vox(n,u.k,m,.75,1.2,.48,.05);
    const fall=n+(v.dog?.6:.55);thump(fall,110,.24,.065,false);
    if(v.metal)[0,.09,.2].forEach((dt,i)=>clang(fall+dt,.028*v.metal/(i+1),u.k==='robot'?380:500+i*60));
    if(v.wet)splash(fall,.05);if(v.puff)puff(fall,.05)},
  burn(){if(SFX_ON())sizzle(AC.currentTime+.01,.03)},
  douse(){if(SFX_ON())splash(AC.currentTime+.01,.05)},
};
const sfx = {
  plant:()=>tone(420,.07,'triangle',.05),
  water:()=>{tone(900,.05,'sine',.04);tone(700,.06,'sine',.04,.05)},
  coin:()=>{tone(880,.06,'square',.03);tone(1320,.09,'square',.03,.06)},
  raise:()=>{tone(160,.12,'sawtooth',.04);tone(120,.16,'sawtooth',.04,.1)},
  hit:()=>tone(140+Math.random()*60,.05,'square',.025),
  win:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.12,'square',.035,i*.1)),
  lose:()=>[392,330,262,196].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.12)),
  bad:()=>tone(110,.25,'sawtooth',.05),
};

// ================= UI helpers =================
let tt; function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('show'),2200)}
function floatAt(el,html){const r=el.getBoundingClientRect();const f=document.createElement('div');f.className='float';f.innerHTML=html;f.style.left=(r.left+r.width/2-24)+'px';f.style.top=(r.top)+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),900)}
function fmt(s){s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?h+'h'+(m?' '+m+'m':''):m?m+'m'+(x?' '+x+'s':''):x+'s'}   // 45s, 1m, 2m 30s, 1h, 1h 5m
const clock = s => {s=Math.max(0,Math.ceil(s));return s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};   // 0:45, 12:05, 1:05:30
// --- 3D effects. Each one is skipped if the phone asks for reduced motion or can't animate this way.
// The sideways layout: phones on their side, and computers or tablets with a wide window (matches the CSS in index.html)
const SIDEWAYS='(orientation:landscape) and (max-height:600px), (orientation:landscape) and (min-width:900px) and (min-height:601px) and (min-aspect-ratio:5/4)';
// Pixel animation: every animation the game plays from code moves in visible steps, about PIXEL_FPS frames a second
// (except fights, which glide; see v35 below),
// instead of gliding smoothly (the CSS ones get the same treatment in index.html)
const PIXEL_FPS=12;
(()=>{const animate=Element.prototype.animate;
  Element.prototype.animate=function(frames,opts){
    const o=typeof opts==='number'?{duration:opts}:Object.assign({},opts||{});
    // Fights (v35) move as smoothly as the graveyard's background: they keep their own easing. Everything else steps.
    const fight=!!(this.closest&&this.closest('#battle'));
    if(!fight&&typeof o.duration==='number'&&o.duration>0)o.easing='steps('+Math.max(2,Math.round(o.duration*PIXEL_FPS/1000))+',jump-end)';
    if(Array.isArray(frames))frames=frames.map(k=>{if(!k)return k;const c=Object.assign({},k);if(!fight)delete c.easing;
      // The scenes are flat 3/4 pictures (v27), so a move toward the camera or up off the ground (the third number of translate3d) becomes a move up the screen
      if(typeof c.transform==='string')c.transform=c.transform.replace(/translate3d\(\s*(-?[\d.]+)(?:px)?\s*,\s*(-?[\d.]+)(?:px)?\s*,\s*(-?[\d.]+)(?:px)?\s*\)/g,(m,x,y,z)=>'translate('+(+x)+'px,'+(+y-.55*z).toFixed(1)+'px)');
      return c});
    return animate.call(this,frames,o)}})();
const motionOK = () => !!document.body.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function bump(el){if(!el)return;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
// A picture leaps off the spot toward the player, spins, and flies to a target (coins to the purse, zombies to the Horde tab)
function flyArt(key,from,to,o={}){
  if(!motionOK()||!from||!to)return o.done&&o.done();
  const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),sz=o.size||Math.min(a.width,a.height)*.7;
  const el=document.createElement('div');el.className='fly';el.innerHTML=art(key);
  el.style.cssText='width:'+sz+'px;height:'+sz+'px;left:'+(a.left+a.width/2-sz/2)+'px;top:'+(a.top+a.height/2-sz/2)+'px';
  document.body.appendChild(el);
  const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2),spin=o.spin===undefined?360:o.spin,P='perspective(480px) ';
  el.animate([
    {transform:P+'translate3d(0,0,0) rotateY(0deg) scale(1)',opacity:1},
    {transform:P+'translate3d('+(o.dx||0)+'px,-44px,130px) rotateY('+spin+'deg) scale(1.1)',opacity:1,offset:.38,easing:'ease-in'},
    {transform:P+'translate3d('+dx+'px,'+dy+'px,0) rotateY('+spin*2+'deg) scale('+(o.end||.35)+')',opacity:.85}
  ],{duration:o.dur||680,delay:o.delay||0,easing:'ease-out',fill:'both'}).onfinish=()=>{el.remove();o.done&&o.done()};
}
// A harvested crop jumps up out of its bed toward the player and fades
function popArt(key,from){
  if(!motionOK()||!from)return;
  const a=from.getBoundingClientRect(),sz=Math.min(a.width,a.height)*.8;
  const el=document.createElement('div');el.className='fly';el.innerHTML=art(key);
  el.style.cssText='width:'+sz+'px;height:'+sz+'px;left:'+(a.left+a.width/2-sz/2)+'px;top:'+(a.top+a.height/2-sz/2)+'px';
  document.body.appendChild(el);
  el.animate([{transform:'perspective(480px) translate3d(0,0,0) rotateY(0deg)',opacity:1},{transform:'perspective(480px) translate3d(0,-64px,170px) rotateY(200deg)',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.7,.4,1)',fill:'both'}).onfinish=()=>el.remove();
}
function coinsFrom(el,n){for(let i=0;i<n;i++)flyArt('coin',el,$('coins').parentNode,{size:24,delay:i*70,dx:(i-(n-1)/2)*26,end:.7,done:i===n-1?()=>bump($('coins').parentNode):null})}
// The level-up card stays up for LVL_SHOW thousandths of a second, long enough to read what unlocked; tapping it closes it sooner
const LVL_SHOW=8000;
let lvlT; function levelCard(lines){const el=$('lvlUp');el.style.setProperty('--lvlT',LVL_SHOW/1000+'s');el.innerHTML='<div class="card" role="status"><div class="st">'+art('star')+'</div><div><b class="lv">Level '+S.level+'!</b>'+lines.join('<br>')+'<span class="tap">Tap to close</span></div></div>';clearTimeout(lvlT);lvlT=setTimeout(()=>{el.innerHTML=''},LVL_SHOW+100);el.firstChild.onclick=()=>{clearTimeout(lvlT);el.innerHTML=''}}
let sheetLock=false,sheetAt=0;
const TAP_GUARD=500;   // a pop-up ignores taps for this many thousandths of a second after it opens, so a fast double-tap can't press a button that just appeared under the finger
function openSheet(html,lock=false){$('sheetBody').innerHTML=html;if(!$('sheet').classList.contains('show'))sheetAt=performance.now();$('sheet').classList.add('show');sheetLock=lock}
function closeSheet(){$('sheet').classList.remove('show');sheetLock=false;if(typeof tourQueued!=='undefined'&&tourQueued){tourQueued=false;setTimeout(startTour,350)}}   // a walkthrough asked for on the title screen waits for any welcome message
$('sheet').addEventListener('click',e=>{if(performance.now()-sheetAt<TAP_GUARD){e.stopImmediatePropagation();e.preventDefault()}},true);
$('sheet').onclick=e=>{if(e.target.id==='sheet'&&!sheetLock)closeSheet()};

function gainXP(n){
  S.xp+=n;
  while(S.xp>=xpNeed(S.level)){S.xp-=xpNeed(S.level);S.level++;const bonus=Math.round(25*S.level*payScale());S.coins+=bonus;   // v47: grows with level like the daily rewards
    const un=SEEDS.filter(s=>s.lvl===S.level).map(s=>s.name);const towns=Array.from({length:townsShown()+2},(_,i)=>town(i)).filter(t=>t.lvl===S.level).map(t=>t.name),feeds=FEEDS.filter(f=>f.lvl===S.level).map(f=>f.name);
    const builds=BUILDINGS.map(b=>{const k=b.lvl.indexOf(S.level);return k<0?'':b.name+(k?' level '+(k+1):'')}).filter(Boolean);   // buildings and upgrades this level opens
    levelCard(['+'+fmtN(bonus)+' coins · squad size '+squadCap()].concat(un.length?['New seed: '+un.join(', ')]:[],feeds.length?['New soil feed in the Market: '+feeds.join(', ')]:[],towns.length?['New town: '+towns.join(', ')]:[],builds.length?['Now you can build: '+builds.join(', ')]:[]));
    sfx.win();buzz([30,40,30]);}
}
function hud(){
  $('lvl').textContent=S.level;$('coins').textContent=fmtN(S.coins);$('bones').textContent=fmtN(S.bones);
  $('xp').style.width=(100*S.xp/xpNeed(S.level))+'%';
  const moon=fullMoon();document.body.classList.toggle('fullmoon',moon);$('moonChip').hidden=!moon;
  $('nbMarket').hidden=!(streakReady()||jobsReady()||BUILDINGS.some(canBuild));   // a dot on the Market tab when there's something to claim or build
  [['coins',S.coins],['bones',S.bones],['lvl',S.level]].forEach(([id,v])=>{if(hudSeen[id]!==undefined&&hudSeen[id]!==v)bump($(id).parentNode);hudSeen[id]=v});
}
const hudSeen={};
$('moonChip').onclick=()=>toast('Full moon! Anything planted under it grows 25% faster, and Moonlit Mulch is in the shop until it wanes.');

// ================= Farm =================
// Crop traits (see SEEDS): the numbers
const CARROT_KEEP=2, CORN_EACH=.05, CORN_MAX=.4, MOONFL_NIGHT=1.5, SISTERS_SPEED=1.25, MOTH_SELL=1.25, MYCELIUM=.25, BLOOM_CHANCE=.1, BLOOM_SELL=5;
const isNight = (d=new Date()) => {const h=d.getHours();return h>=20||h<6};   // 8 pm to 6 am, the player's own clock
const inYard = (id,skip) => S.plots.filter((q,j)=>j!==skip&&q&&q.seed===id&&plotState(q)!=='withered').length;
// How much a harvested crop sells for because of its trait (plot index i)
// During "Harvest all" the yard is counted once before anything is dug up, so the order of harvesting doesn't matter
let yardSnap=null,bloomToastAt=0;
const yardCount = (id,i) => yardSnap?yardSnap[id]-(S.plots[i]&&S.plots[i].seed===id?1:0):inYard(id,i);
function traitSell(p,i){
  if(p.seed==='corn')return 1+Math.min(CORN_MAX,CORN_EACH*yardCount('corn',i));
  if(p.seed==='moonfl')return isNight()?MOONFL_NIGHT:1;
  if(p.seed==='egg')return yardCount('moonfl',i)?MOTH_SELL:1;
  return 1;
}
// ---- Living market (v47) ----
// A crop's price right now, as a share of its normal price: it sags with each sale and recovers by itself
function mktMult(id,t=Date.now()){const m=S.mkt[id];if(!m)return 1;const half=MKT.half/(1+.15*bLvl('stall'));return 1-(1-m.m)*Math.pow(.5,Math.abs(t-m.t)/1000/half)}   // (a clock turned back counts as time passing, so prices never get stuck)
function mktSold(id,n=1){let m=mktMult(id);for(let k=0;k<n;k++)m=Math.max(MKT.floor,m*(1-MKT.drop));S.mkt[id]={m,t:Date.now()}}
// one crop a day is in hot demand (+50%), picked from the crops you can grow
const hotCrop = () => {const pool=SEEDS.filter(q=>q.type==='crop'&&S.level>=q.lvl);return pool.length?pool[Math.floor(dayRand('hot')()*pool.length)].id:null};
const demand = id => window.NO_MARKET?1:mktMult(id)*(hotCrop()===id?MKT.hot:1);   // (tests switch the market off with NO_MARKET)
const priceNow = s => Math.max(1,Math.round(sellOf(s)*demand(s.id)));   // what one sells for right now, before traits and feeds
const trendTxt = id => {const m=mktMult(id),hot=hotCrop()===id;return (hot?'<span class="hotc">'+mi('star')+'Hot today ×'+MKT.hot+'</span> ':'')+(m<.97?'<span class="dip">▼ '+Math.round(m*100)+'% (recovering)</span>':'')};
// ---- Special orders (v47) ----
const orderOpen = () => S.level>=ORDER.lvl;
const orderPay = () => ORDER.pay*(1+.08*bLvl('stall'));
function newOrder(){
  const crops=SEEDS.filter(q=>q.type==='crop'&&S.level>=q.lvl);if(!crops.length)return null;
  const kinds=shuffle([...crops]).slice(0,Math.min(crops.length,1+Math.floor(Math.random()*Math.min(3,1+S.level/3))));
  const items=kinds.map(q=>{const quick=q.time<=200,mid=q.time<=1500,n=quick?4+Math.floor(Math.random()*7):mid?2+Math.floor(Math.random()*4):1+Math.floor(Math.random()*3);return [q.id,n,0]});
  const val=items.reduce((a,[k,n])=>a+n*sellOf(seed(k)),0),xp=items.reduce((a,[k,n])=>a+n*seed(k).xp,0);
  const who=pick(ORDER_FOLK),now=Date.now();
  return {id:now+Math.floor(Math.random()*1e3),face:who[0],who:who[1],items,coins:Math.round(val*orderPay()),bones:val>=400||Math.random()<.25?1+Math.floor(val/1500):0,xp:Math.round(xp*1.5),until:now+Math.round((ORDER.last[0]+Math.random()*(ORDER.last[1]-ORDER.last[0]))*1000)};
}
// called on load and twice a second: new orders arrive, old ones run out (the townsperson pays for whatever you'd sent)
function orderTick(){
  if(!orderOpen()||window.NO_MARKET)return false;let changed=false;const now=Date.now();
  for(const o of [...S.orders])if(now>o.until){const part=o.items.reduce((a,[k,,h])=>a+h*sellOf(seed(k)),0);S.orders=S.orders.filter(x=>x!==o);if(part){S.coins+=part;toast(o.who+"'s order ran out of time. They paid "+part+' coins for what you sent.')}changed=true}
  if(!S.nextOrder)S.nextOrder=now+60e3;   // the first order comes a minute after orders open
  // a phone clock turned back must not freeze the board: nothing waits longer than its longest normal wait
  S.nextOrder=Math.min(S.nextOrder,now+ORDER.every[1]*1000);S.orders.forEach(o=>{o.until=Math.min(o.until,now+ORDER.last[1]*1000)});
  while(S.orders.length<orderMax()&&now>=S.nextOrder){const o=newOrder();if(!o)break;S.orders.push(o);S.nextOrder=Math.max(S.nextOrder,now-3600e3)+Math.round((ORDER.every[0]+Math.random()*(ORDER.every[1]-ORDER.every[0]))*1000);changed=true}
  if(S.orders.length>=orderMax()&&S.nextOrder<now)S.nextOrder=now+ORDER.every[0]*1000;   // the board is full: the next one waits
  return changed;
}
// a harvested crop goes to the first open order that still wants it; returns {o: that order, used: how many it took}
// (or null if it's all sold instead). A double harvest can fill the last slot and sell the other one.
function deliver(id,n){
  const o=S.orders.find(o=>o.items.some(([k,need,have])=>k===id&&have<need));if(!o)return null;
  const it=o.items.find(([k,need,have])=>k===id&&have<need),used=Math.min(n,it[1]-it[2]);it[2]+=used;
  if(o.items.every(([,need,have])=>have>=need)){S.orders=S.orders.filter(x=>x!==o);S.coins+=o.coins;S.bones+=o.bones;gainXP(o.xp);S.stats.orders++;o.done=true;
    toast(o.who+"'s order is filled! +"+o.coins+' coins'+(o.bones?', +'+o.bones+' bone'+(o.bones>1?'s':''):'')+', +'+o.xp+' XP');sfx.win();buzz([20,30,20]);if(S.nextOrder>Date.now()+5*60e3)S.nextOrder=Date.now()+5*60e3}
  return {o,used};
}
const orderLeft = o => o.items.map(([k,need,have])=>Math.max(0,need-have));
function ordersHTML(compact){
  if(!orderOpen())return compact?'':'<div class="row lock"><div class="em">'+art('farmer')+'</div><div class="info"><b>Special orders</b>Unlock at level '+ORDER.lvl+'. Townsfolk will ask for crops and pay well over the market price.</div></div>';
  const now=Date.now();
  if(!S.orders.length)return compact?'':'<p class="sub">No orders right now. The next one comes in about '+fmt((S.nextOrder-now)/1000)+'.</p>';
  // on the graveyard screen: one small row for the order that runs out first, and how many more are waiting
  if(compact){const o=[...S.orders].sort((a,b)=>a.until-b.until)[0],left=(o.until-now)/1000,more=S.orders.length-1;
    return '<div class="row order compact" title="Special orders: tap to see them all" role="button"><div class="em">'+art(o.face)+'</div><div class="info">'+
      o.items.map(([k,need,have])=>'<span class="oit'+(have>=need?' done':'')+'">'+mi(k)+have+'/'+need+'</span>').join(' ')+
      '<small style="color:'+(left<1800?'var(--red)':'var(--muted)')+'">'+fmt(left)+' left'+(more?' · +'+more+' more':'')+'</small></div></div>'}
  return S.orders.map(o=>{const left=(o.until-now)/1000,urgent=left<1800;
    return '<div class="row order'+(compact?' compact':'')+'"'+(compact?' title="'+o.who+'\'s order: tap for details" role="button"':'')+'><div class="em">'+art(o.face)+'</div><div class="info">'+(compact?'':'<b>'+o.who+' wants</b>')+
      o.items.map(([k,need,have])=>'<span class="oit'+(have>=need?' done':'')+'">'+mi(k)+have+'/'+need+(compact?'':' '+seed(k).name)+'</span>').join(' ')+
      (compact?'':'<br>Pays <b style="color:var(--gold);display:inline">'+o.coins+' coins</b>'+(o.bones?' + '+o.bones+' bone'+(o.bones>1?'s':''):'')+' + '+o.xp+' XP')+
      '<br><small style="color:'+(urgent?'var(--red)':'var(--muted)')+'">'+fmt(left)+' left</small></div></div>'}).join('')+
    (compact||S.orders.length>=orderMax()?'':'<p class="sub">Another order comes in about '+fmt((S.nextOrder-now)/1000)+'. Crops you harvest go to an order that wants them before they are sold.</p>');
}
// Facts decided when something is planted (they stay with that planting)
function plantFlags(id,i){const f={};if(fullMoon())f.m=1;if(id==='pump'&&inYard('corn',i))f.sis=1;if(bLvl('barrel'))f.w=1;return f}   // the Rain Barrel waters every new planting
const rate = p => (p.seed==='trap'?BLOOD_SPEED:1)*(p.sis?SISTERS_SPEED:1)*cropSpeed(p.seed)*(p.w?WATER*(1+.05*Math.max(0,bLvl('barrel')-1)):1)*(p.f==='blood'?BLOOD_SPEED:p.f==='mulch'?MULCH_SPEED:1)*(p.m?MOON_SPEED:1);   // p.m: planted under a full moon
const keepFor = p => witherWindow(seed(p.seed))*(p.f==='worm'?WORM_KEEP:1)*(p.seed==='radish'?CARROT_KEEP:1);   // how long a ripe crop in this grave lasts
const elapsed = p => (Date.now()-p.t)/1000*rate(p);
const readyAt = p => p.t + seed(p.seed).time/rate(p)*1000;
function plotState(p){
  if(p&&p.ruin)return 'ruined';
  if(!p||!p.seed)return 'empty';
  const s=seed(p.seed);
  if(elapsed(p)<s.time)return 'grow';
  if(s.type==='crop'&&Date.now()>readyAt(p)+keepFor(p)*1000)return 'withered';
  return 'ready';
}
const progress = p => Math.min(1,elapsed(p)/seed(p.seed).time);
const remaining = p => (seed(p.seed).time-elapsed(p))/rate(p);
const witherLeft = p => (readyAt(p)+keepFor(p)*1000-Date.now())/1000;
// Change how fast a grave grows without losing the progress it has made
function regrow(p,change){const done=elapsed(p);change();p.t=Date.now()-done/rate(p)*1000}
const nextLockedIndex = () => S.plots.findIndex(p=>p===null);

// The fence picture is handed to the CSS as a background (the back fence and the title screen use it)
// the pixel ground and dirt textures repeat across the graveyard and the graves
for(const [v,k] of [['--grass','tileGrass'],['--bedImg','bed'],['--bedOpenImg','bedOpen'],['--moonImg','moon'],['--path','tilePath'],['--sky','tileSky'],['--bedRuinImg','bedRuin'],['--wall','tileWall'],['--footing','footing'],['--wallCrack','tileWallCrack'],['--wallBroke','tileWallBroke']])document.documentElement.style.setProperty(v,'url("data:image/svg+xml,'+encodeURIComponent(artRects(k).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'))+'")');
document.documentElement.style.setProperty('--fence','url("data:image/svg+xml,'+encodeURIComponent(artRects('fence').replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'))+'")');
// Which headstone each grave keeps: rounded stones, obelisks, wooden boards, lantern posts, a gargoyle and an urn. No crosses.
const GROW_STAGE=.45;
const HEADSTONES=['stone0','wood2','stone2','garg0','wood0','stone0','wood2','stone2','stone2','wood0','garg1','stone0','wood0','stone2','stone0','wood2','stone0','garg0','wood2','stone2'];
function headstone(i){
  const k=HEADSTONES[i%HEADSTONES.length],a=art(k),wood=k.startsWith('wood');
  return '<span class="hs'+(wood?' wood':'')+'"'+(wood?' style="--d:-'+((i*1.7)%6.5).toFixed(1)+'s"':'')+'><i>'+a+'</i><i>'+a+'</i>'+a+'</span>';
}
function renderField(){
  const f=$('field');
  if(f.children.length!==20){f.innerHTML='';for(let i=0;i<20;i++){const d=document.createElement('button');d.className='plot';d.onclick=()=>tapPlot(i,d);f.appendChild(d)}}
  const nl=nextLockedIndex();
  S.plots.forEach((p,i)=>{
    const d=f.children[i];let key,html,cls='plot',label,grow=null;
    const hs=headstone(i);   // every grave keeps its own headstone
    if(p===null){
      cls='plot locked';const wd='<span class="wd">'+art('weeds')+'</span><span class="wd b">'+art('weeds')+'</span>';
      if(i===nl){key='lock';html='<div class="art">'+art('lock')+'</div>'+mi('coin')+' '+PLOT_COST[i];label='Overgrown plot, costs '+PLOT_COST[i]+' coins to clear';}
      else{key='lock2';html=wd;label='Overgrown plot';}
    }else{
      const st=plotState(p);
      if(st==='ruined'){const c=RUIN_COST();cls='plot ruined';key='ruin'+c;html='<span class="hs broke">'+art('hsBroken')+'</span><span class="fix">'+mi('hammer')+mi('coin')+c+'</span>';label='Grave wrecked by a torch mob, costs '+c+' coins to repair';}
      else if(st==='empty'){cls='plot empty';key='empty';html=hs+'<span class="plus" aria-hidden="true">+</span>';label='Open grave, tap to plant';}
      else{
        const s=seed(p.seed);
        if(st==='withered'){cls='plot wither';key='wilt';html=hs+'<div class="art">'+art('wilt')+'</div>';label='Withered '+s.name+', tap to clear';}
        else if(st==='ready'){
          const warn=s.type==='crop'&&witherLeft(p)<keepFor(p)*.25;
          cls='plot '+(warn?'warn':'ready');key=cls+s.id;html=hs+'<div class="art">'+art(s.id)+'</div>';label=s.name+' ready to harvest'+(warn?', about to wither':'');}
        else{
          // growing: a plain seedling (crops) or disturbed dirt (zombies) at first, then from GROW_STAGE each seed's own in-between picture
          const pr=progress(p);const stage=pr<GROW_STAGE?(s.type==='zom'?'dirt':'sprout'):s.id+'_g';
          const fd=feed(p.f);key='g-'+s.id+'-'+stage+'-'+(p.w?1:0)+(fd?fd.id:'');grow=[pr,clock(remaining(p))];
          if(d.dataset.k==='empty')cls='plot fresh';   // just planted: the headstone thumps down
          html=hs+'<div class="art">'+art(stage)+'</div><span class="wet'+(p.w?'':' dry')+'">'+art('drop')+'</span>'+(fd?'<span class="feed">'+art(fd.id)+'</span>':'')+'<span class="tm"></span><div class="bar"><div style="width:'+(pr*100)+'%"></div></div>';
          label=s.name+' growing, '+fmt(remaining(p))+' left'+(fd?', fed with '+fd.name:'')+(p.w?(S.level>=FEEDS[0].lvl?', tap to feed':''):', tap to water');
        }
      }
    }
    // Only rebuild a plot when what's in it changes; the bar and countdown are updated in place.
    // Not while a finger is on it (v48): an iPhone would lose that finger's lift-off. It's redrawn the moment the finger lifts.
    const held=d.dataset.k!==key&&zHolds(d);
    if(d.dataset.k!==key&&!held){d.dataset.k=key;d.className=cls;d.innerHTML=html}
    if(grow&&!held){d.querySelector('.bar>div').style.width=(grow[0]*100)+'%';const tm=d.querySelector('.tm');if(tm.textContent!==grow[1])tm.textContent=grow[1]}
    if(d.getAttribute('aria-label')!==label)d.setAttribute('aria-label',label);
  });
  const readyN=S.plots.filter(p=>plotState(p)==='ready').length, wiltN=S.plots.filter(p=>plotState(p)==='withered').length;
  const hb=$('harvestAll');hb.disabled=!readyN&&!wiltN;
  hb.textContent=readyN?'Harvest all ('+readyN+')':wiltN?'Clear withered ('+wiltN+')':'Harvest all';
  const nb=$('nbFarm');nb.hidden=!readyN;nb.textContent=readyN;
  // The browser tab, and the app icon on phones that support badges, show how many graves are ready
  if(readyN!==lastReady){lastReady=readyN;document.title=(readyN?'('+readyN+') ':'')+'Grave Acres';try{if(navigator.setAppBadge){if(readyN)navigator.setAppBadge(readyN).catch(()=>{});else navigator.clearAppBadge().catch(()=>{})}}catch(e){}}
}

// ================= Critters (v45) =================
// A Grave Rat or a Rot Beetle runs in from the side of the graveyard to a crop and starts nibbling. Tap it to squash it
// (+CRIT.coins coins). If it's left alone for CRIT.eat seconds, one bite eats the whole crop: the grave is left empty and
// the critter runs off, full (v46). It also runs off if the crop is harvested first. Critters live in #critters, a layer over the graveyard
// (#field holds only the 20 graves). They only exist while you're looking at the graveyard: switch tabs, open a pop-up or
// leave the graveyard and they freeze where they are (v49; they used to vanish), so nothing is ever eaten while you're away. Rats won't go near a Ghost Pepper; a
// beetle that goes for a Venus Snaptrap gets snapped up.
let crits=[],critNext=0,critRaf=0,critWasOK=false,critPausedAt=0;
// v49: when something covers the graveyard (a menu, another tab, the walkthrough, a fight, or the game going into the
// background) critters freeze where they are instead of vanishing, so a menu is no longer a free way to get rid of one.
// Nothing moves or gets eaten while they're frozen; when you come back they carry on, and one that was nibbling waits at
// least CRIT_GRACE before its bite, so you always get a fair chance to squash it.
const CRIT_GRACE = 1500;
const rndIn = ([a,b]) => a+Math.random()*(b-a);
function critOK(){return view==='farm'&&started&&!window.NO_CRITTERS&&!document.hidden&&!$('sheet').classList.contains('show')&&!(typeof tourOn==='function'&&tourOn())&&!fighting&&!battleOpen&&!$('lvlUp').firstChild&&S.level>=CRIT.lvl}   // (also frozen while the level-up card covers part of the graveyard)
function critTargets(kind){const k=CRIT.kinds[kind];return S.plots.map((p,i)=>p&&p.seed&&seed(p.seed).type==='crop'&&['grow','ready'].includes(plotState(p))&&p.seed!==k.avoid&&!crits.some(c=>c.i===i)?i:-1).filter(i=>i>=0)}
// checked twice a second: send in a critter (sometimes two) when it's time
function critTick(){const ok=critOK(),now=Date.now();
  if(!ok){critPause();critWasOK=false;return}
  if(critPausedAt)critResume();
  if(!critWasOK){critWasOK=true;critNext=now+rndIn(CRIT.first)*1000;return}   // just opened the graveyard: give the player a moment
  if(now<critNext||crits.length>=CRIT.max)return;
  critNext=now+rndIn(CRIT.gap)*1000*(1+.25*bLvl('scare'));   // the Scarecrow keeps them away
  const n=crits.length===0&&Math.random()<CRIT.pair?2:1;
  for(let j=0;j<n&&crits.length<CRIT.max;j++){const kind=Math.random()<.55?'rat':'beetle',t=critTargets(kind);if(t.length)critSpawn(kind,pick(t),j)}}
function critSpawn(kind,i,j=0){const L=$('critters'),F=$('field');if(!L||!F)return;const k=CRIT.kinds[kind];
  const lr=L.getBoundingClientRect(),sc=lr.width/(L.offsetWidth||1),fr=F.getBoundingClientRect(),left=Math.random()<.5;
  const el=document.createElement('button');el.type='button';el.className='critter';el.setAttribute('aria-label',k.name+' eating your crops: tap to squash it');
  const c={kind,i,el,x:left?-6:L.offsetWidth+6,y:(fr.top-lr.top)/sc+(fr.height/sc)*(.15+Math.random()*.75),state:'run',dir:left?1:-1,art:'',wob:Math.random()*7,born:performance.now()+j*450};
  el.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();critSquash(c)});
  el.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();critSquash(c)});   // (a keyboard press)
  L.appendChild(el);crits.push(c);critSfx.scurry();if(!critRaf)critRaf=requestAnimationFrame(critLoop)}
function critLoop(){critRaf=0;if(!crits.length)return;if(critPausedAt)return;if(!critOK()){critPause();return}
  const L=$('critters'),lr=L.getBoundingClientRect(),sc=lr.width/(L.offsetWidth||1),F=$('field').children,now=performance.now();
  for(const c of [...crits]){const pe=F[c.i];if(!pe){critRemove(c);continue}
    if(now<c.born){c.el.style.visibility='hidden';continue}c.el.style.visibility='';
    const pr=pe.getBoundingClientRect(),pw=pr.width/sc,u=pw/48,k=CRIT.kinds[c.kind];   // u: screen size of one art pixel, the same as the graves'
    if(!c.side)c.side=c.x<(pr.left-lr.left)/sc+pw/2?-1:1;   // it eats from the side it came from, so the crop stays in view
    const tx=(pr.left-lr.left)/sc+pw*(.5+c.side*.26),ty=(pr.top-lr.top)/sc+(pr.height/sc)*.84;
    const dt=Math.min(.05,(now-(c.last||now))/1000);c.last=now;
    if(c.state==='run'||c.state==='flee'){const gx=c.state==='flee'?c.fx:tx,gy=c.state==='flee'?c.fy:ty,dx=gx-c.x,dy=gy-c.y,d=Math.hypot(dx,dy),step=k.speed*pw*dt*(1-.08*bLvl('scare'));
      if(Math.abs(dx)>1)c.dir=dx<0?-1:1;
      if(d<=step){c.x=gx;c.y=gy;if(c.state==='flee'){critRemove(c);continue}critArrive(c,now)}else{c.x+=dx/d*step;c.y+=dy/d*step}}
    else{c.x=tx;c.y=ty;const p=S.plots[c.i];   // nibbling: stays on its crop even if you zoom or turn the phone
      if(!p||!p.seed||!['grow','ready'].includes(plotState(p))){critFlee(c);continue}
      if(now-c.eatT>=CRIT.eat*1000){c.eatT=now;critBite(c)}}
    const wob=c.state==='eat'?0:Math.sin(now/80+c.wob)*u*1.1,w=k.w*u,h=k.h*u;
    c.el.style.width=w.toFixed(1)+'px';c.el.style.height=h.toFixed(1)+'px';c.el.style.transform='translate('+(c.x-w/2).toFixed(1)+'px,'+(c.y-h+wob).toFixed(1)+'px)';
    const key=c.kind+(c.state==='eat'?'_eat':'')+(c.dir<0?'L':'');if(c.art!==key){c.art=key;c.el.innerHTML=art(key)}}
  if(crits.length)critRaf=requestAnimationFrame(critLoop)}
function critArrive(c,now){const p=S.plots[c.i],k=CRIT.kinds[c.kind];
  if(k.snap&&p&&p.seed===k.snap){critSnap(c);return}   // Carnivorous: the Snaptrap snaps the beetle up
  c.state='eat';c.dir=-c.side;c.eatT=now;c.el.classList.add('eating')}
// one bite and the crop is gone: the grave is left empty and the critter runs off, full (v46)
function critBite(c){const p=S.plots[c.i],name=seed(p.seed).name,pe=$('field').children[c.i];S.plots[c.i]={};S.stats.eaten++;save();critSfx.bite();
  if(pe){floatAt(pe,'<small style="color:#ff9a8a">'+name+' eaten!</small>');crumbs(pe)}renderField();critFlee(c)}
// a spray of chewed-up leaf bits where a crop was eaten
function crumbs(pe){if(!motionOK())return;const r=pe.getBoundingClientRect();
  for(let k=0;k<8;k++){const d=document.createElement('div'),sz=3+Math.random()*3,a=Math.random()*Math.PI*2,dist=14+Math.random()*22;
    d.style.cssText='position:fixed;z-index:60;pointer-events:none;width:'+sz+'px;height:'+sz+'px;background:'+['#6fc35a','#9be886','#4f9a44','#c9a24a'][k%4]+';left:'+(r.left+r.width/2)+'px;top:'+(r.top+r.height*.62)+'px';
    document.body.appendChild(d);d.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+Math.cos(a)*dist+'px,'+(Math.sin(a)*dist*.6-10)+'px)',opacity:1,offset:.6},{transform:'translate('+Math.cos(a)*dist*1.2+'px,'+(Math.sin(a)*dist*.6+6)+'px)',opacity:0}],{duration:650}).onfinish=()=>d.remove()}}
function critFlee(c){const L=$('critters');c.state='flee';c.el.classList.remove('eating');c.fx=c.x<L.offsetWidth/2?-40:L.offsetWidth+40;c.fy=c.y}
function critSquash(c){if(c.dead||!crits.includes(c))return;c.dead=true;crits=crits.filter(x=>x!==c);const el=c.el;
  el.innerHTML=art(c.kind+'_x');el.classList.add('squashed');el.classList.remove('eating');
  S.coins+=CRIT.coins;S.stats.squashed++;gainXP(1);save();hud();floatAt(el,'+'+CRIT.coins+mi('coin'));critSfx.squash(c.kind);buzz(18);
  setTimeout(()=>el.classList.add('gone'),450);const a=el.animate([{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:1100,fill:'forwards'});a.onfinish=()=>el.remove();setTimeout(()=>el.remove(),1500)}
function critSnap(c){c.dead=true;crits=crits.filter(x=>x!==c);S.stats.snapped++;save();const pe=$('field').children[c.i];
  if(pe){floatAt(pe,'<small>Snap! The Snaptrap ate it</small>');bump(pe)}critSfx.snap();c.el.remove()}
function critRemove(c){crits=crits.filter(x=>x!==c);c.el.remove()}
function critClear(){crits.forEach(c=>c.el.remove());crits=[];critPausedAt=0;const L=$('critters');if(L)L.classList.remove('paused');if(critRaf){cancelAnimationFrame(critRaf);critRaf=0}}
// freeze every critter where it is (see critPausedAt above)
function critPause(){if(critPausedAt||!crits.length)return;critPausedAt=performance.now();if(critRaf){cancelAnimationFrame(critRaf);critRaf=0}$('critters').classList.add('paused')}
// carry on: every timer moves on by however long they were frozen, so no time passed for them
function critResume(){const now=performance.now(),away=now-critPausedAt;critPausedAt=0;$('critters').classList.remove('paused');
  crits.forEach(c=>{c.born+=away;c.last=0;if(c.state==='eat')c.eatT=Math.max(c.eatT+away,now-CRIT.eat*1000+CRIT_GRACE)});
  if(crits.length&&!critRaf)critRaf=requestAnimationFrame(critLoop)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)critPause()});
// critter sounds: a quick rustle when one runs in, a crunch at each bite, a squeaky (rat) or crunchy (beetle) splat
const critSfx={
  scurry(){if(!SFX_ON())return;const n=AC.currentTime+.01,s=noiseSrc(n,.3),b=AC.createBiquadFilter(),g=AC.createGain();b.type='bandpass';b.frequency.value=2400;b.Q.value=.9;s.connect(b);b.connect(g);
    [0,.07,.13,.2].forEach((t,i)=>{g.gain.setValueAtTime(.0001,n+t);g.gain.linearRampToValueAtTime(.018,n+t+.01);g.gain.exponentialRampToValueAtTime(.0001,n+t+.05)});g.connect(SG)},
  bite(){if(!SFX_ON())return;const n=AC.currentTime+.01;[0,.09].forEach(t=>{const s=noiseSrc(n+t,.06),b=AC.createBiquadFilter(),g=AC.createGain();b.type='bandpass';b.frequency.value=1800;b.Q.value=2;s.connect(b);b.connect(g);env(g,n+t,.05,.002,.01,.05);g.connect(SG)})},
  squash(kind){if(!SFX_ON())return;const n=AC.currentTime+.005;thump(n,kind==='rat'?170:230,.13,.06,true);
    if(kind==='rat'){const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.setValueAtTime(1400,n);o.frequency.exponentialRampToValueAtTime(2500,n+.05);o.frequency.exponentialRampToValueAtTime(1100,n+.14);env(g,n,.016,.004,.04,.1);o.connect(g);g.connect(SG);o.start(n);o.stop(n+.2)}
    else{const s=noiseSrc(n,.1),b=AC.createBiquadFilter(),g=AC.createGain();b.type='bandpass';b.frequency.value=3000;b.Q.value=1.4;s.connect(b);b.connect(g);env(g,n,.06,.002,.015,.08);g.connect(SG)}},
  snap(){if(!SFX_ON())return;const n=AC.currentTime+.005;thump(n,260,.09,.06,true);clang(n,.012,900)},
};

// ================= Zoom: pinch, drag, the magnifier buttons, or ctrl + mouse wheel =================
// Zooming re-draws the graveyard bigger (CSS zoom on #zoom), so crops stay sharp and the 3D look is unchanged.
// #fieldWrap keeps its normal size on the page and becomes a window you drag around in.
// "Local" points are spots on the normal-size graveyard, measured from the top of the space above it (where the fence and tree stand).
const ZMAX=3,Z={s:1},zWrap=$('fieldWrap'),zEl=$('zoom');
const zTop=()=>parseFloat(getComputedStyle(zWrap).marginTop)||0;
const zOn=()=>zWrap.classList.contains('zoomed');
function zFrame(){const r=zWrap.getBoundingClientRect();return zOn()?{l:r.left,t:r.top}:{l:r.left,t:r.top-zTop()}}
function zLocal(fx,fy){const f=zFrame();return [(fx-f.l+zWrap.scrollLeft)/Z.s,(fy-f.t+zWrap.scrollTop)/Z.s]}
// Turn #fieldWrap into a window: fold the space above the yard (where the fence and tree stand) into it, pin the yard to its normal width, and clip
function zWindow(on){
  if(on===zOn())return;
  if(on){
    const M=zTop(),H=zWrap.offsetHeight,top0=zWrap.getBoundingClientRect().top-M;
    zWrap.style.marginTop='0px';zWrap.style.height=(M+H)+'px';zEl.style.width=zWrap.offsetWidth+'px';zEl.style.marginTop=M+'px';zWrap.classList.add('zoomed');
    const shift=zWrap.getBoundingClientRect().top-top0;if(Math.abs(shift)>.5)zWrap.style.marginTop=(-shift)+'px';   // upright, the goal box's bottom margin stops overlapping ours, so take it back out
  }else{zEl.style.zoom=zEl.style.width=zEl.style.marginTop=zWrap.style.marginTop=zWrap.style.height='';zWrap.classList.remove('zoomed');zWrap.scrollLeft=zWrap.scrollTop=0}
}
// Show the graveyard at scale s with local spot (ux,uy) under screen point (fx,fy)
function zoomAt(s,ux,uy,fx,fy){
  s=Math.min(ZMAX,Math.max(1,s));if(s<1.01)s=1;
  const f=zFrame();Z.s=s;
  if(s===1)zWindow(false);
  else{zWindow(true);zEl.style.zoom=s;zWrap.scrollLeft=ux*s-(fx-f.l);zWrap.scrollTop=uy*s-(fy-f.t)}   // the window can't slide past the edges
  $('zoomOut').disabled=s===1;$('zoomIn').disabled=s>=ZMAX;
}
function zoomTo(s,fx,fy){const [ux,uy]=zLocal(fx,fy);zoomAt(s,ux,uy,fx,fy)}
const zMid=()=>{const f=zFrame();return [f.l+zWrap.offsetWidth/2,f.t+(zOn()?zWrap.offsetHeight:zWrap.offsetHeight+zTop())/2]};
$('tendAllBtn').onclick=()=>tendAll();
$('zoomIn').onclick=()=>zoomTo(Z.s*1.6,...zMid());
$('zoomOut').onclick=()=>{const s=Z.s/1.6;zoomTo(s<1.15?1:s,...zMid())};
// Fingers: two pinch, one drags once zoomed in. A drag or pinch never counts as a tap on a grave.
// While the fingers move, the picture is only stretched (quick for the phone); it is redrawn sharp at the new size when they let go.
const zPts=new Map();let zG=null,zNoClick=false,zRaf=0,zJob=null;
const zLater=fn=>{zJob=fn;if(!zRaf)zRaf=requestAnimationFrame(()=>{zRaf=0;const j=zJob;zJob=null;j&&j()})};   // at most one update per screen frame
function zCommit(){   // fingers lifted from a pinch: swap the stretched picture for a sharp one at the same size and spot
  const g=zG;zJob=null;
  if(g.k!==1)zEl.style.transform='scale('+g.k.toFixed(4)+')';   // in case the last stretch hadn't been drawn yet
  // the sharp redraw can land a few pixels off the stretched picture, so line it up again on the grave nearest the fingers
  const c=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
  const ref=[...$('field').children].map(e=>[e,c(e)]).sort((x,y)=>Math.hypot(x[1][0]-g.m[0],x[1][1]-g.m[1])-Math.hypot(y[1][0]-g.m[0],y[1][1]-g.m[1]))[0];
  zEl.style.transform=zEl.style.transformOrigin=zEl.style.willChange='';
  let s=g.s*g.k;if(s<1.08)s=1;   // let go almost all the way out: snap back to normal
  zoomAt(s,g.u[0],g.u[1],g.m[0],g.m[1]);
  if(s>1&&ref){const now=c(ref[0]);zWrap.scrollLeft+=now[0]-ref[1][0];zWrap.scrollTop+=now[1]-ref[1][1]}
}
function zBegin(){   // (re)start the gesture from where the fingers are right now
  if(zG&&zG.pinch&&zPts.size<2){zCommit();zG=null}
  const p=[...zPts.values()];
  if(p.length>=2){
    if(zG&&zG.pinch)return;   // a third finger doesn't restart the pinch
    const [a,b]=p,mx=(a.x+b.x)/2,my=(a.y+b.y)/2,u=zLocal(mx,my);zWindow(true);
    const r=zEl.getBoundingClientRect();
    zEl.style.willChange='transform';zEl.style.transformOrigin=(100*(mx-r.left)/r.width).toFixed(3)+'% '+(100*(my-r.top)/r.height).toFixed(3)+'%';
    zG={pinch:true,d:Math.hypot(a.x-b.x,a.y-b.y)||1,s:Z.s,u,m:[mx,my],k:1};zNoClick=true;
  }else zG=p.length?{pinch:false,px:p[0].x,py:p[0].y,sl:zWrap.scrollLeft,st:zWrap.scrollTop,moved:false}:null;
}
// v48: on iPhones, if the picture under a finger is redrawn while the finger is down (a crop ripening, say), the lift-off
// goes to the picture that was taken away and never reaches the page. That finger then stayed "down" forever, every later
// tap looked like half of a pinch and was ignored, and the graves stopped answering until the game was restarted.
// Two guards: a new first finger (isPrimary) means no other finger is really down, so anything remembered is dropped;
// and graves and buildings aren't redrawn under a finger (zHolds), so the lift-off isn't lost in the first place.
function zReset(){if(zG&&zG.pinch)zCommit();zG=null;zPts.clear();zNoClick=false}
const zHolds = el => {for(const pt of zPts.values())if(pt.el&&el.contains(pt.el)&&performance.now()-pt.t<4000)return true;return false};
zWrap.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(e.isPrimary&&zPts.size)zReset();   // a fresh first finger: any finger still remembered is one whose lift-off was lost
  if(!zPts.size)zNoClick=false;
  zPts.set(e.pointerId,{x:e.clientX,y:e.clientY,el:e.target,t:performance.now()});zBegin();
});
// leaving the game (another app, the home screen, a call) ends every touch, whether or not the page heard it
document.addEventListener('visibilitychange',()=>{if(document.hidden)zReset()});
addEventListener('pagehide',zReset);addEventListener('blur',zReset);
addEventListener('pointermove',e=>{
  const pt=zPts.get(e.pointerId);if(!pt||!zG)return;pt.x=e.clientX;pt.y=e.clientY;pt.t=performance.now();
  if(zG.pinch){
    const [a,b]=[...zPts.values()],g=zG;if(!b)return;
    g.k=Math.min(ZMAX,Math.max(1,g.s*Math.hypot(a.x-b.x,a.y-b.y)/g.d))/g.s;
    zLater(()=>{if(zG===g)zEl.style.transform='scale('+g.k.toFixed(4)+')'});
  }else if(Z.s>1){
    const dx=pt.x-zG.px,dy=pt.y-zG.py;
    if(!zG.moved&&Math.hypot(dx,dy)>8){zG.moved=true;zNoClick=true}
    if(zG.moved){zWrap.scrollLeft=zG.sl-dx;zWrap.scrollTop=zG.st-dy}
  }
});
const zEnd=e=>{if(zPts.delete(e.pointerId))zBegin()};
addEventListener('pointerup',zEnd);addEventListener('pointercancel',zEnd);
zWrap.addEventListener('click',e=>{if(zNoClick){e.stopPropagation();e.preventDefault();zNoClick=false}},true);
// A mouse wheel clicks in big, whole steps; a trackpad scrolls in small, smooth ones
const mouseWheel = e => e.deltaMode===1||(e.deltaX===0&&Math.abs(e.deltaY)>=50&&Number.isInteger(e.deltaY));
zWrap.addEventListener('wheel',e=>{
  // On a computer (sideways layout, nothing to scroll), rolling the mouse wheel zooms in and out at the pointer, like most games
  if(!e.ctrlKey&&mouseWheel(e)&&window.matchMedia&&matchMedia(SIDEWAYS).matches){e.preventDefault();const s=Z.s*(e.deltaY<0?1.25:.8),x=e.clientX,y=e.clientY;zLater(()=>zoomTo(s,x,y));return}
  if(e.ctrlKey){e.preventDefault();const s=Z.s*Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.01),x=e.clientX,y=e.clientY;zLater(()=>zoomTo(s,x,y))}   // trackpad pinch, or ctrl + wheel
  else if(Z.s>1){e.preventDefault();zWrap.scrollLeft+=e.deltaX;zWrap.scrollTop+=e.deltaY}
},{passive:false});
['gesturestart','gesturechange'].forEach(ev=>zWrap.addEventListener(ev,e=>e.preventDefault()));   // iPhones: pinching the graveyard zooms the graveyard, not the whole page
// Turning the phone changes the layout, so start again from normal. (The address bar sliding away also counts as a resize; that one is ignored.)
addEventListener('resize',()=>{if(zOn()&&Math.abs(zWrap.offsetWidth-parseFloat(zEl.style.width))>1){if(zG&&zG.pinch){zEl.style.transform=zEl.style.transformOrigin=zEl.style.willChange='';zG=null;zPts.clear()}zoomAt(1,0,0,0,0)}});
zoomAt(1,0,0,0,0);

function tapPlot(i,el){
  const p=S.plots[i];
  if(p===null){
    if(i!==nextLockedIndex())return toast('Clear the plot with the lock first');
    const c=PLOT_COST[i];
    if(S.coins<c)return toast('You need '+c+' coins to clear this plot ('+(c-S.coins)+' more)');
    S.coins-=c;S.plots[i]={};floatAt(el,'-'+c+mi('coin'));sfx.plant();buzz(15);save();return refresh();
  }
  const st=plotState(p);
  if(st==='ruined')return repairSheet(i);
  if(st==='empty'){if(justDug.i===i&&performance.now()-justDug.t<350)return;return seedPicker(i)}   // a second quick tap on a grave you just harvested does nothing
  if(st==='withered'){S.plots[i]={};const bag=compost(1);toast(bag?'The compost heap made a free bag of Worm Castings!':'Cleared the withered '+seed(p.seed).name+' onto the compost heap ('+S.compost+'/'+COMPOST_PER_BAG+')');sfx.plant();save();return refresh()}
  if(st==='grow'){
    if(justDug.i===i&&performance.now()-justDug.t<350)return;   // a quick double-tap waters once and stops there
    if(p.w){if(S.level>=FEEDS[0].lvl)return tendSheet(i);return toast(seed(p.seed).name+': '+fmt(remaining(p))+' left')}
    regrow(p,()=>{p.w=1});justDug={i,t:performance.now()};
    floatAt(el,mi('drop'));sfx.water();buzz(10);save();return refresh();
  }
  harvest(i,el,false);save();refresh();
}

// A grave a torch mob wrecked (v37) can't be planted until it's repaired, for coins
function repairSheet(i){
  const c=RUIN_COST(),all=S.plots.filter(p=>p&&p.ruin).length,short=c-S.coins;
  openSheet('<h3>'+mi('hammer')+'Wrecked grave</h3><p>A torch mob smashed this grave. Repair it for <b style="color:var(--ink)">'+c+' coins</b> to plant here again.</p>'+
    (short>0?'<p style="color:var(--red)">You need '+short+' more coins.</p>':'')+
    '<div class="toolbar"><button onclick="closeSheet()">Not now</button><button class="gold" '+(short>0?'disabled':'')+' onclick="repairGraves(['+i+'])">Repair ('+c+')</button></div>'+
    (all>1?'<button style="width:100%;margin-top:8px" '+(S.coins<c*all?'disabled':'')+' onclick="repairGraves(null)">Repair all '+all+' wrecked graves ('+c*all+' coins)</button>':''));
}
function repairGraves(list){
  const idx=(list||S.plots.map((p,i)=>p&&p.ruin?i:-1)).filter(i=>S.plots[i]&&S.plots[i].ruin);if(!idx.length)return closeSheet();
  const c=RUIN_COST()*idx.length;if(S.coins<c)return toast('You need '+c+' coins to repair '+(idx.length>1?'them':'it'));
  S.coins-=c;idx.forEach(i=>S.plots[i]={});closeSheet();sfx.plant();buzz(15);
  const f=$('field');floatAt(f.children[idx[0]],'-'+c+mi('coin'));toast(idx.length>1?'Repaired '+idx.length+' graves':'Grave repaired');save();refresh();
}
function harvest(i,el,quiet){
  const p=S.plots[i];const s=seed(p.seed);
  if(s.type==='crop'){
    const bloom=p.seed==='lily'&&Math.random()<BLOOM_CHANCE;
    const dbl=p.f==='guano'&&Math.random()<GUANO_DOUBLE,n=dbl?2:1;
    // a special order takes the crop first (it pays when the whole order is filled); otherwise it sells at today's market price
    const dv=bloom?null:deliver(s.id,n),ord=dv&&dv.o,sold=n-(dv?dv.used:0),coins=sold?Math.round(sellOf(s)*demand(s.id)*(p.f==='bonemeal'?BONE_SELL:p.f==='mulch'?MULCH_SELL:1)*traitSell(p,i)*(bloom?BLOOM_SELL:1))*sold:0;
    if(sold)mktSold(s.id,sold);
    if(bloom){S.stats.blooms=(S.stats.blooms||0)+1;if(Date.now()-bloomToastAt>2000){bloomToastAt=Date.now();toast('A Corpse Lily bloomed! What a smell… +'+coins+' coins')}}   // one message, even during Harvest all
    S.coins+=coins;gainXP(Math.round(s.xp*n*combo(p)));S.stats.harvests++;if(dbl)S.stats.doubles++;
    const tb=traitSell(p,i),hot=hotCrop()===s.id,why=bloom?'In bloom! ×5':tb>1?s.trait+' +'+Math.round((tb-1)*100)+'%':hot?'Hot today ×'+MKT.hot:'';   // tell the player when a trait paid off
    if(el&&ord){const it=ord.items.find(([k])=>k===s.id);floatAt(el,mi(ord.face)+(ord.done?'Order filled! +'+ord.coins+mi('coin'):'<small>'+ord.who+' '+it[2]+'/'+it[1]+'</small>')+(coins?' +'+coins+mi('coin'):''));popArt(s.id,el);if(ord.done)coinsFrom(el,5)}
    else if(el){floatAt(el,(dbl?'×2 ':'')+'+'+coins+mi('coin')+(why?'<small>'+why+'</small>':''));popArt(s.id,el);coinsFrom(el,quiet?1:Math.min(5,n+Math.floor(coins/60)))}
    if(!quiet){sfx.coin();if(dbl&&!ord)toast('Double harvest! The bat guano paid off: +'+coins+' coins')}
    // Mycelium: the fungus spreads to an empty grave
    if(p.seed==='mush'&&Math.random()<MYCELIUM){const empty=S.plots.map((q,j)=>isOpen(q)&&j!==i?j:-1).filter(j=>j>=0);
      if(empty.length){const j=pick(empty);S.plots[j]=Object.assign({seed:'mush',t:Date.now()},plantFlags('mush',j));S.stats.spread=(S.stats.spread||0)+1;if(!quiet)toast('Mycelium spread! A free Spook Cap popped up in another grave');const fl=$('field');if(fl&&fl.children[j])floatAt(fl.children[j],mi('mush'))}}
  }
  else{
    if(S.horde.length>=hordeCap()){if(!quiet){toast('Your horde is full ('+hordeCap()+'). Raid a town or release a zombie.');sfx.bad()}return false}
    const mut=Math.random()<(p.f==='guano'?GUANO_MUTANT:p.f==='mulch'?MULCH_MUTANT:MUTANT);   // worm- and bone-fed zombies keep their boost (f) in the horde
    S.horde.push(Object.assign({id:S.zid++,s:s.id,mut},p.f==='worm'||p.f==='bonemeal'?{f:p.f}:{},{n:zName()}));gainXP(Math.round(s.xp*combo(p)));S.stats.raised++;if(mut)S.stats.mutants++;
    if(el){floatAt(el,mut?mi('sparkle')+'Mutant!':'+1 '+mi(s.id));const tab=document.querySelector('nav button[data-v=horde]');flyArt(s.id,el,tab,{spin:180,dur:780,done:()=>bump(tab)})}
    if(!quiet){sfx.raise();if(mut)toast('A mutant '+s.name+' rose from the dirt! +50% stats')}
  }
  S.plots[i]={};buzz(12);if(!quiet)justDug={i,t:performance.now()};return true;
}
let justDug={i:-1,t:0};

// ---- Tending a growing grave: water and soil feeds ----
// Feeds are bought in the Market and kept as bags (S.bags). Tending a grave uses a bag you own.
const combo = p => p.w&&p.f?COMBO_XP:1;   // "Well tended": watered and fed graves give +25% XP at harvest
const bags = id => S.bags[id]||0;
const inSeason = f => !f.season||mulchSeason();
const feedOpen = f => S.level>=f.lvl;
const canPay = f => bags(f.id)>0;
function payFeed(f){if(bags(f.id)<1)return false;S.bags[f.id]--;return true}
const daysTo = t => Math.max(1,Math.ceil((t-Date.now())/864e5));
function goMarket(){closeSheet();if(fighting)return;closeBattle();view='market';setView();refresh()}
function feedRows(onUse,hasFeed,mineId){
  return FEEDS.map(f=>{const lock=S.level<f.lvl,mine=mineId===f.id,n=bags(f.id);
    return '<div class="row'+(lock?' lock':'')+'"><div class="em">'+art(f.id)+'</div><div class="info"><b>'+f.name+(n&&!lock?' <small style="color:var(--gold)">· '+n+' in your bag</small>':'')+'</b>'+(lock?'Unlocks at level '+f.lvl:f.fx)+'</div>'+
      (mine?'<button disabled>Fed</button>':lock?'<button disabled>Locked</button>':n?'<button class="gold" '+(hasFeed?'disabled':'')+' onclick="'+onUse(f)+'">Use</button>':'<button onclick="goMarket()">'+mi('stall')+' Buy</button>')+'</div>'}).join('');
}
const comboNote = '<p style="margin:6px 0 0;font-size:12px">'+'Water <b>and</b> a feed in the same grave = <b style="color:var(--gold)">Well tended</b>: +25% XP when you dig it up. Feeds are sold in the '+mi('stall')+' Market.</p>';
function tendSheet(i){
  const p=S.plots[i];if(!p||plotState(p)!=='grow')return;
  const s=seed(p.seed),fd=feed(p.f);
  openSheet('<h3>'+mi(s.id)+'Tend this '+s.name+'</h3>'+
    '<p style="margin:0 0 8px">Ready in <b style="color:var(--ink)">'+fmt(remaining(p))+'</b>'+(p.m?' · '+mi('moon')+' planted under the full moon':'')+(p.sis?' · '+mi('corn')+' growing beside Moon Corn (Three Sisters)':'')+'. Each grave takes water once and one soil feed per planting.</p>'+
    (s.trait&&p.seed!=='trap'?'<p style="margin:0 0 8px"><span class="ab trait">'+s.trait+'</span> '+s.traitTxt+'</p>':'')+
    '<div class="row"><div class="em">'+art('drop')+'</div><div class="info"><b>Water</b>Grows 35% faster. Free.</div><button disabled>'+(p.w?'Watered':'Water')+'</button></div>'+
    (p.seed==='trap'?'<p style="margin:8px 0">'+mi('trap')+' <b>Carnivorous:</b> the Snaptrap catches its own food, so it already grows as if fed Blood Meal. Soil feeds would burn its roots, so they can\'t be used on it.</p>':'<h4>Soil feeds'+(fd?' · this grave has '+fd.name:'')+'</h4>'+feedRows(f=>'feedGrave('+i+',\''+f.id+'\')',!!fd,fd&&fd.id)+comboNote)+
    '<button style="width:100%;margin-top:8px" onclick="closeSheet()">Done</button>');
}
function feedGrave(i,id){
  const p=S.plots[i],f=feed(id);if(!p||!f||p.f||p.seed==='trap'||!feedOpen(f)||!canPay(f)||plotState(p)!=='grow')return;
  if(!payFeed(f))return;
  regrow(p,()=>{p.f=id});S.stats.fed++;
  closeSheet();const el=$('field').children[i];if(el)floatAt(el,mi(id));sfx.plant();buzz(10);toast(f.name+' worked into the soil'+(p.w?' · Well tended!':''));save();refresh();
}
// ---- Tend every grave at once ----
const growing = () => S.plots.map((p,i)=>p&&plotState(p)==='grow'?i:-1).filter(i=>i>=0);
function tendAll(){
  const g=growing(),dry=g.filter(i=>!S.plots[i].w),unfed=g.filter(i=>!S.plots[i].f&&S.plots[i].seed!=='trap');   // Snaptraps feed themselves
  openSheet('<h3>'+mi('drop')+'Tend every grave</h3>'+
    '<p style="margin:0 0 8px">'+g.length+' grave'+(g.length===1?'':'s')+' growing · '+dry.length+' dry · '+unfed.length+' without a feed.</p>'+
    '<div class="row"><div class="em">'+art('drop')+'</div><div class="info"><b>Water all</b>Every dry grave grows 35% faster. Free.</div><button class="gold" '+(dry.length?'':'disabled')+' onclick="waterAll()">Water '+dry.length+'</button></div>'+
    '<h4>Feed every unfed grave from your bags</h4>'+
    FEEDS.map(f=>{const lock=S.level<f.lvl,have=bags(f.id),n=Math.min(have,unfed.length);
      return '<div class="row'+(lock?' lock':'')+'"><div class="em">'+art(f.id)+'</div><div class="info"><b>'+f.name+(have&&!lock?' <small style="color:var(--gold)">· '+have+' in your bag</small>':'')+'</b>'+(lock?'Unlocks at level '+f.lvl:f.fx+(have&&n<unfed.length?'<br><small style="color:var(--gold)">Enough for '+n+' of '+unfed.length+'</small>':''))+'</div>'+
        (lock?'<button disabled>Locked</button>':have?'<button class="gold" '+(n?'':'disabled')+' onclick="feedAll(\''+f.id+'\')">Use '+n+'</button>':'<button onclick="goMarket()">'+mi('stall')+' Buy</button>')+'</div>'}).join('')+
    '<div class="row"><div class="em">'+art('worm')+'</div><div class="info"><b>Compost heap · '+S.compost+' / '+COMPOST_PER_BAG+'</b>Every withered crop you clear goes on the heap. Each '+COMPOST_PER_BAG+' make a free bag of Worm Castings.</div></div>'+
    comboNote+'<button style="width:100%;margin-top:8px" onclick="closeSheet()">Done</button>');
}
function waterAll(){
  const dry=growing().filter(i=>!S.plots[i].w);dry.forEach(i=>regrow(S.plots[i],()=>{S.plots[i].w=1}));
  const f=$('field');dry.forEach(i=>floatAt(f.children[i],mi('drop')));
  closeSheet();if(dry.length){sfx.water();buzz(10);toast('Watered '+dry.length+' grave'+(dry.length>1?'s':''))}save();refresh();
}
function feedAll(id){
  const f=feed(id);if(!f||!feedOpen(f))return;let n=0;const fl=$('field');
  for(const i of growing()){const p=S.plots[i];if(p.f||p.seed==='trap')continue;if(!payFeed(f))break;regrow(p,()=>{p.f=id});n++;S.stats.fed++;floatAt(fl.children[i],mi(id))}
  closeSheet();if(n){sfx.plant();buzz(10);toast(f.name+' worked into '+n+' grave'+(n>1?'s':''))}save();refresh();
}
// Withered crops go on the compost heap; every few make a free bag of Worm Castings. Returns how many bags were made.
function compost(n){if(!n)return 0;S.stats.withered+=n;S.compost+=n;let made=0;while(S.compost>=COMPOST_PER_BAG){S.compost-=COMPOST_PER_BAG;S.bags.worm=bags('worm')+1;made++}return made}
$('harvestAll').onclick=()=>{
  let n=0,blocked=0,cleared=0;const f=$('field');
  yardSnap={corn:inYard('corn',-1),moonfl:inYard('moonfl',-1)};
  try{S.plots.forEach((p,i)=>{const st=plotState(p);if(st==='ready'){if(harvest(i,f.children[i],true))n++;else blocked++}else if(st==='withered'){S.plots[i]={};cleared++}})}finally{yardSnap=null}const bags=compost(cleared);
  if(n)sfx.coin();
  const parts=[];if(n)parts.push('Harvested '+n);if(cleared)parts.push('composted '+cleared+' withered'+(bags?' (+'+bags+' free Worm Castings)':''));if(blocked)parts.push(blocked+' zombie'+(blocked>1?'s':'')+' left in the ground (horde full)');
  if(parts.length){const m=parts.join(' · ');toast(m[0].toUpperCase()+m.slice(1))}
  save();refresh();
};

function seedPicker(i){
  const empties=S.plots.filter(isOpen).length;
  const rows=['crop','zom'].map(t=>'<h4>'+(t==='crop'?'Crops — sell for coins (harvest before they wither)':'Zombie seeds — grow your horde')+'</h4>'+
    SEEDS.filter(s=>s.type===t).map(s=>{
      const lock=S.level<s.lvl;const afford=S.coins>=s.cost;
      return '<div class="row'+(lock?' lock':'')+'"><div class="em">'+art(s.id)+'</div><div class="info"><b>'+s.name+'</b>'+
        (lock?'Unlocks at level '+s.lvl:fmt(Math.round(s.time/cropSpeed(s.id)))+(s.type==='crop'?' · sells for '+priceNow(s)+' · profit '+(priceNow(s)>=s.cost?'+':'')+(priceNow(s)-s.cost)+' '+trendTxt(s.id)+(upOf(s.id).y||upOf(s.id).s?' '+mi('star')+'upgraded':'')+(s.trait?'<br><span class="ab trait">'+s.trait+'</span> '+s.traitTxt:'')+'<br>Withers '+fmt(keepFor({seed:s.id}))+' after ripening':' · attack '+s.atk+' · health '+s.hp+'<br><span class="ab">'+s.abName+'</span> '+s.abTxt))+
        (!lock&&empties>1&&S.coins>=s.cost*2?'<br><button class="mini" onclick="plantAll(\''+s.id+'\')">Plant '+Math.min(empties,Math.floor(S.coins/s.cost))+' at once · '+Math.min(empties,Math.floor(S.coins/s.cost))*s.cost+' coins</button>':'')+
        '</div><button '+(lock||!afford?'disabled':'')+' onclick="plant('+i+',\''+s.id+'\')">'+mi('coin')+' '+s.cost+'</button></div>'}).join('')).join('');
  openSheet('<h3>'+mi('sprout')+'Plant in this grave</h3>'+rows);
}
function plant(i,id){
  const s=seed(id);if(S.coins<s.cost)return;
  S.coins-=s.cost;S.plots[i]=Object.assign({seed:id,t:Date.now()},plantFlags(id,i));S.stats.planted++;closeSheet();sfx.plant();buzz(10);save();refresh();
}
function plantAll(id){
  const s=seed(id);let n=0;
  S.plots.forEach((p,i)=>{if(isOpen(p)&&S.coins>=s.cost){S.coins-=s.cost;S.plots[i]=Object.assign({seed:id,t:Date.now()},plantFlags(id,i));n++}});
  S.stats.planted+=n;closeSheet();sfx.plant();toast('Planted '+n+' '+s.name+(n>1?'s':''));save();refresh();
}

// ================= Market =================
// Buy soil feeds into your bag (one at a time, or a 5-pack for 10% less), today's deal, and crop upgrades.
const PACK=5, PACK_OFF=.9, DEAL_OFF=.6;
// A number that is the same all day and different tomorrow (picks the deal and the day's jobs)
function dayRand(salt){let h=2166136261;for(const c of today()+'|'+salt){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296}}
const dealFeed = () => {const pool=FEEDS.filter(f=>S.level>=f.lvl&&!f.bones&&inSeason(f));return pool.length?pool[Math.floor(dayRand('deal')()*pool.length)]:null};
function feedPrice(f,qty){
  if(f.bones)return {bones:f.bones*qty};
  const each=dealFeed()===f?Math.round(f.coins*DEAL_OFF):f.coins;
  return {coins:qty>=PACK?Math.round(each*qty*PACK_OFF):each*qty};
}
const priceTxt = p => p.bones?mi('bone')+' '+p.bones:mi('coin')+' '+p.coins;
const afford = p => p.bones?S.bones>=p.bones:S.coins>=p.coins;
function buyFeed(id,qty){
  const f=feed(id);if(!f||S.level<f.lvl||!inSeason(f))return;const p=feedPrice(f,qty);if(!afford(p))return toast('Not enough '+(p.bones?'bones':'coins'));
  if(p.bones)S.bones-=p.bones;else S.coins-=p.coins;S.bags[id]=bags(id)+qty;S.stats.bought=(S.stats.bought||0)+qty;
  sfx.coin();buzz(10);toast(qty>1?qty+' bags of '+f.name+' in your bag':'A bag of '+f.name+' in your bag');save();refresh();
}
function buyUp(id,track){
  const s=seed(id);if(!s||s.type!=='crop'||S.level<s.lvl)return;const u=upOf(id),lvl=u[track];if(lvl>=UP_MAX)return;const c=upCost(s,track,lvl);if(S.coins<c)return toast('Not enough coins');
  S.coins-=c;
  // Growing graves of this crop speed up from now on, keeping the progress they've made: measure them all first, then upgrade
  const growingNow=S.plots.filter(p=>p&&p.seed===id&&plotState(p)==='grow').map(p=>[p,elapsed(p)]);
  S.up[id]=Object.assign({y:0,s:0},S.up[id]);S.up[id][track]=lvl+1;
  growingNow.forEach(([p,done])=>{p.t=Date.now()-done/rate(p)*1000});S.stats.upgrades=(S.stats.upgrades||0)+1;
  sfx.win();buzz([20,30,20]);toast(s.name+(track==='y'?' now sells for '+sellOf(s)+' coins':' now grows in '+fmt(Math.round(s.time/cropSpeed(id)))));save();refresh();
}
const pips = n => '<span class="pips">'+Array.from({length:UP_MAX},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('')+'</span>';
function renderMarket(){
  const d=dealFeed();
  const feedRow=f=>{const lock=S.level<f.lvl,off=!inSeason(f),one=feedPrice(f,1),five=feedPrice(f,PACK);
    return '<div class="row'+(lock||off?' lock':'')+'"><div class="em">'+art(f.id)+'</div><div class="info"><b>'+f.name+(bags(f.id)?' <small style="color:var(--gold)">· '+bags(f.id)+' in your bag</small>':'')+(d===f?' <span class="odds" style="background:var(--gold);color:#3a2205">Deal −40%</span>':'')+'</b>'+
      (lock?'Unlocks at level '+f.lvl:off?'Only sold under a full moon and in Halloween week. Next full moon in '+daysTo(nextFullMoon())+' day'+(daysTo(nextFullMoon())>1?'s':'')+'.':f.tip+'. '+f.fx)+'</div>'+
      (lock||off?'':'<div class="buy"><button class="gold" '+(afford(one)?'':'disabled')+' onclick="buyFeed(\''+f.id+'\',1)">×1 · '+priceTxt(one)+'</button><button '+(afford(five)?'':'disabled')+' onclick="buyFeed(\''+f.id+'\','+PACK+')">×'+PACK+' · '+priceTxt(five)+'</button></div>')+'</div>'};
  const upRow=s=>{const u=upOf(s.id),lock=S.level<s.lvl;
    const btn=t=>u[t]>=UP_MAX?'<button disabled>Maxed</button>':'<button class="gold" '+(S.coins>=upCost(s,t,u[t])?'':'disabled')+' onclick="buyUp(\''+s.id+'\',\''+t+'\')">'+mi('coin')+' '+fmtN(upCost(s,t,u[t]))+'</button>';
    return '<div class="row up'+(lock?' lock':'')+'"><div class="em">'+art(s.id)+'</div><div class="info"><b>'+s.name+'</b>'+(lock?'Unlocks at level '+s.lvl:
      '<div class="track"><span>Bigger harvest '+pips(u.y)+'</span><small>sells for '+sellOf(s)+(u.y<UP_MAX?' → '+Math.round(s.sell*(1+UP_YIELD*(u.y+1))):'')+'</small>'+btn('y')+'</div>'+
      '<div class="track"><span>Faster growth '+pips(u.s)+'</span><small>'+fmt(Math.round(s.time/cropSpeed(s.id)))+(u.s<UP_MAX?' → '+fmt(Math.round(s.time*(1-UP_SPEED*(u.s+1)))):'')+'</small>'+btn('s')+'</div>')+'</div></div>'};
  $('marketBody').innerHTML='<h4>'+mi('farmer')+' Special orders · up to '+orderMax()+' at a time</h4>'+ordersHTML(false)+
    '<h4>'+mi('coin')+' Crop prices right now</h4><div class="prices">'+SEEDS.filter(q=>q.type==='crop'&&S.level>=q.lvl).map(q=>'<div class="pr'+(hotCrop()===q.id?' hot':'')+(mktMult(q.id)<.97?' dip':'')+'">'+mi(q.id)+'<b>'+priceNow(q)+'</b><small>'+(hotCrop()===q.id?'hot ×'+MKT.hot:mktMult(q.id)<.97?Math.round(mktMult(q.id)*100)+'%':'normal')+'</small></div>').join('')+'</div>'+
    '<p class="sub">Every sale lowers a crop\'s price a little; it recovers on its own (half the dip comes back every '+fmt(MKT.half/(1+.15*bLvl('stall')))+'). Plant a mix to keep prices up. One crop a day is in hot demand.</p>'+
    '<h4>'+mi('hammer')+' Graveyard buildings</h4>'+buildsHTML()+
    dailyHTML()+
    (d?'<h4>'+mi('star')+' Deal of the day</h4><div class="deal">'+feedRow(d)+'</div>':'')+
    '<h4>Soil feeds · '+PACK+'-packs are 10% off</h4>'+FEEDS.map(feedRow).join('')+
    '<h4>Crop upgrades · permanent</h4>'+SEEDS.filter(s=>s.type==='crop').map(upRow).join('');
}

// ================= Every day: a reward streak and three jobs =================
// Seven days of rewards; open the game on back-to-back days to climb, miss a day and it starts again at day 1.
// v47: coin rewards from the streak and daily jobs grow with your level (×1.4 a level, up to level 15), so they still matter later on
const payScale = () => Math.pow(1.4, Math.min(S.level,15)-1);
const scaledPay = r => r.coins?Object.assign({},r,{coins:Math.round(r.coins*payScale())}):r;
const STREAK=[{coins:30},{bag:'worm',n:2},{coins:60},{bag:'blood',n:2},{coins:90,bones:1},{bag:'bonemeal',n:2},{gold:true,coins:200,bones:3}];
const rewardTxt = r => [r.coins?'+'+r.coins+' coins':'',r.bones?'+'+r.bones+' bone'+(r.bones>1?'s':''):'',r.bag?r.n+' '+feed(r.bag).name:''].filter(Boolean).join(', ');
const rewardIcon = r => r.gold?'chest':r.bag?r.bag:r.coins?'coin':'bone';
function giveReward(r){if(r.coins)S.coins+=r.coins;if(r.bones)S.bones+=r.bones;if(r.bag)S.bags[r.bag]=bags(r.bag)+r.n}
function yesterday(){const d=new Date();d.setDate(d.getDate()-1);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
// Called on load and every so often: starts a new day's streak step and jobs when the date changes
function newDay(){
  let changed=false;
  if(S.streakDay!==today()){S.streak=S.streakDay===yesterday()?S.streak+1:1;S.streakDay=today();changed=true}
  if(S.streak<1){S.streak=1;changed=true}
  // A saved job list from a damaged or doctored save code is thrown away and rolled fresh
  const okReward=r=>r&&typeof r==='object'&&(r.bag?!!feed(r.bag)&&Number.isFinite(r.n)&&r.n>0:Number.isFinite(r.coins));
  const okJobs=q=>q&&typeof q.day==='string'&&Array.isArray(q.list)&&q.list.length===3&&q.list.every(j=>j&&JOBS.some(d=>d.id===j.id)&&Number.isFinite(j.need)&&j.need>0&&Number.isFinite(j.base)&&okReward(j.reward));
  if(!okJobs(S.quests)||S.quests.day!==today()){S.quests={day:today(),list:rollJobs(),bonus:false};changed=true}
  if(changed)save();return changed;
}
const streakIdx = () => (Math.max(1,S.streak)-1)%STREAK.length;
const streakReady = () => S.claimedDay!==today();
function claimStreak(){
  if(!streakReady())return;const r=scaledPay(STREAK[streakIdx()]);giveReward(r);S.claimedDay=today();
  sfx.win();buzz([20,30,40]);toast('Day '+S.streak+' reward: '+rewardTxt(r));save();refresh();
  const b=document.querySelector('.streak .now');if(b&&r.coins)coinsFrom(b,r.gold?6:3);
}
function streakHTML(){
  const idx=streakIdx(),ready=streakReady();
  return '<div class="streak">'+STREAK.map((r,i)=>'<div class="day'+(i<idx||(i===idx&&!ready)?' got':'')+(i===idx?' now':'')+(r.gold?' gold':'')+'"><small>Day '+(i+1)+'</small><span class="mi">'+art(rewardIcon(r))+'</span></div>').join('')+'</div>'+
    '<p class="sub">'+(ready?'Day '+S.streak+': <b>'+rewardTxt(scaledPay(STREAK[idx]))+'</b>':'Come back tomorrow for day '+(S.streak+1)+(STREAK[(idx+1)%STREAK.length].gold?' · the golden chest!':'')+'. Miss a day and the streak starts over.')+'</p>'+
    (ready?'<button class="gold wide" onclick="claimStreak()">Claim day '+S.streak+'</button>':'');
}
// Daily jobs: three small tasks picked fresh each day, sized to your level
const JOBS=[
  {id:'harvest',stat:'harvests',need:l=>6+2*Math.min(l,12),txt:n=>'Harvest '+n+' crops'},
  {id:'plant',  stat:'planted', need:l=>8+Math.min(l,12),  txt:n=>'Plant '+n+' seeds'},
  {id:'raise',  stat:'raised',  need:l=>2+Math.floor(Math.min(l,12)/3),txt:n=>'Raise '+n+' zombies'},
  {id:'feed',   stat:'fed',     need:()=>3,lvl:2,txt:n=>'Use '+n+' soil feeds'},
  {id:'raid',   stat:'wins',    need:()=>1,txt:()=>'Win a raid'},
  {id:'star',   stat:'stars',   need:()=>2,lvl:2,txt:n=>'Earn '+n+' veteran stars'},
  {id:'buy',    stat:'bought',  need:()=>3,lvl:2,txt:n=>'Buy '+n+' bags at the Market'},
  {id:'order',  stat:'orders',  need:()=>1,lvl:3,txt:()=>'Fill a special order'},
  {id:'squash', stat:'squashed',need:()=>3,lvl:2,txt:n=>'Squash '+n+' critters'},
  {id:'train',  stat:'trained', need:()=>2,lvl:4,txt:n=>'Train zombies '+n+' times'},
];
function rollJobs(){
  const r=dayRand('jobs'),pool=JOBS.filter(j=>S.level>=(j.lvl||1)),out=[];
  while(out.length<3&&pool.length){const j=pool.splice(Math.floor(r()*pool.length),1)[0];
    const open=FEEDS.filter(f=>S.level>=f.lvl&&!f.season);   // the third job pays in feed once you have any unlocked
    const reward=out.length===2&&open.length?{bag:open[Math.floor(r()*open.length)].id,n:2}:{coins:Math.round(35*payScale())};
    out.push({id:j.id,need:j.need(S.level),base:S.stats[j.stat]||0,done:false,reward})}
  return out;
}
const jobDef = q => JOBS.find(j=>j.id===q.id);
const jobHave = q => {const j=jobDef(q);return j?Math.min(q.need,Math.max(0,(S.stats[j.stat]||0)-q.base)):0};
const jobsReady = () => !!S.quests&&(S.quests.list.some(q=>!q.done&&jobHave(q)>=q.need)||(!S.quests.bonus&&S.quests.list.every(q=>q.done)));
function claimJob(i){const q=S.quests&&S.quests.list[i];if(!q||q.done||jobHave(q)<q.need)return;q.done=true;giveReward(q.reward);S.stats.jobs=(S.stats.jobs||0)+1;sfx.win();buzz([20,30,20]);toast('Job done! '+rewardTxt(q.reward));save();refresh()}
const JOB_BONUS={bones:2,coins:50};   // coins scaled by level when paid
function claimBonus(){if(!S.quests||S.quests.bonus||!S.quests.list.every(q=>q.done))return;S.quests.bonus=true;giveReward(scaledPay(JOB_BONUS));sfx.win();toast('All three jobs done! '+rewardTxt(scaledPay(JOB_BONUS)));save();refresh()}
function jobsHTML(){
  if(!S.quests)return '';
  return S.quests.list.map((q,i)=>{const j=jobDef(q);if(!j)return '';const have=jobHave(q),ok=have>=q.need;
    return '<div class="row job'+(q.done?' done':'')+'"><div class="em">'+art(rewardIcon(q.reward))+'</div><div class="info"><b>'+j.txt(q.need)+'</b>Reward: '+rewardTxt(q.reward)+
      '<div class="gbar"><div style="width:'+(100*have/q.need)+'%"></div></div></div>'+(q.done?'<button disabled>Done</button>':'<button class="gold" '+(ok?'':'disabled')+' onclick="claimJob('+i+')">'+(ok?'Claim':have+' / '+q.need)+'</button>')+'</div>'}).join('')+
    '<div class="row job'+(S.quests.bonus?' done':'')+'"><div class="em">'+art('chest')+'</div><div class="info"><b>Finish all three</b>Bonus: '+rewardTxt(scaledPay(JOB_BONUS))+'</div>'+(S.quests.bonus?'<button disabled>Done</button>':'<button class="gold" '+(S.quests.list.every(q=>q.done)?'':'disabled')+' onclick="claimBonus()">Claim</button>')+'</div>'+
    '<p class="sub">New jobs every day at midnight.</p>';
}
const dailyHTML = () => '<h4>'+mi('gift')+' Daily reward · '+S.streak+'-day streak</h4>'+streakHTML()+'<h4>'+mi('trophy')+" Today's jobs</h4>"+jobsHTML();

// ================= Goals =================
function renderGoal(){
  const g=GOALS[S.goal];const el=$('goal');
  if(!g){el.innerHTML='<div class="em">'+art('trophy')+'</div><div><b>All goals complete!</b>Every repeat raid makes towns tougher — how far can you push?</div>';return}
  const have=Math.min(g.have(),g.need);const done=have>=g.need;
  const reward=[g.coins?g.coins+' coins':'',g.bones?g.bones+' bones':''].filter(Boolean).join(' + ');
  el.innerHTML='<div class="em">'+art('trophy')+'</div><div style="flex:1"><b>Goal '+(S.goal+1)+': '+g.txt+'</b>Reward: '+reward+(g.need>1?' · '+have+' / '+g.need:'')+
    '<div class="gbar"><div style="width:'+(100*have/g.need)+'%"></div></div></div>'+(done?'<button class="gold" onclick="claimGoal()">Claim</button>':'');
}
function claimGoal(){
  const g=GOALS[S.goal];if(!g||g.have()<g.need)return;
  S.coins+=g.coins||0;S.bones+=g.bones||0;S.goal++;sfx.win();buzz([20,30,20]);
  toast('Goal complete! +'+[g.coins?g.coins+' coins':'',g.bones?g.bones+' bones':''].filter(Boolean).join(' + '));save();refresh();
}

function renderOrdersCard(){
  // on the shortest sideways phones the side column has no room for it while a mob warning is up (the warning matters more)
  const tight=window.matchMedia&&matchMedia(SIDEWAYS).matches&&innerHeight<360&&$('mobBanner').style.display==='flex';
  const el=$('orders');if(!el)return;const html=orderOpen()&&S.orders.length&&!tight?ordersHTML(true):'';
  if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;el.onclick=html?()=>goMarket():null}
}
// ================= Graveyard buildings (v47) =================
// Each building has a spot along the back fence (% across the graveyard), kept clear of the zoom buttons on the right.
// Unbuilt ones show an empty lot with a sign (the Crypt shows the old crypt waiting to be restored). Tap one to build or upgrade it.
const BUILD_SPOT = {crypt:9, barrel:21, scare:31, yard:41, stall:51, bell:61};
const BUILD_ART = {barrel:'bBarrel',scare:'bScare',yard:'bYard',crypt:'bCrypt',stall:'bStall',bell:'bBell'};
const bArt = (id,l=bLvl(id)) => !l?(id==='crypt'?'mausoleum':'bLot'):BUILD_ART[id]+(l>=5?'2':'');
// v47: the top two levels of every building also take bones (bones from raids and mobs: the builders work for bones)
const BUILD_BONES = [0,0,0,30,80];
const canBuild = b => {const l=bLvl(b.id);return l<5&&S.level>=b.lvl[l]&&S.coins>=b.cost[l]&&S.bones>=BUILD_BONES[l]};
function renderBuilds(){
  const el=$('builds');if(!el)return;
  const key=BUILDINGS.map(b=>b.id+bLvl(b.id)+(canBuild(b)?'!':'')).join(',');
  if(el.dataset.key===key||zHolds(el))return;el.dataset.key=key;   // (not under a finger: see zHolds)
  el.innerHTML=BUILDINGS.map(b=>{const l=bLvl(b.id);
    return '<button class="bld'+(l?' built':' lot')+' b-'+b.id+'" style="left:'+BUILD_SPOT[b.id]+'%" onclick="buildSheet(\''+b.id+'\')" aria-label="'+b.name+(l?', level '+l+' of 5':', not built yet')+'">'+art(bArt(b.id))+(canBuild(b)?'<span class="bnew" aria-hidden="true">'+(l?'▲':'+')+'</span>':'')+'</button>'}).join('');
}
function buildSheet(id){
  const b=building(id),l=bLvl(id),max=l>=5,need=max?0:b.lvl[l],c=max?0:b.cost[l],bo=max?0:BUILD_BONES[l],short=max?0:c-S.coins,shortB=max?0:bo-S.bones,locked=!max&&S.level<need;
  const pips='<span class="pips">'+Array.from({length:5},(_,i)=>'<i class="'+(i<l?'on':'')+'"></i>').join('')+'</span>';
  openSheet('<h3>'+mi(bArt(id,Math.max(1,l)))+b.name+' '+pips+'</h3>'+
    '<div class="bshow">'+art(bArt(id,max?5:Math.max(1,l+1)))+'</div>'+
    '<p style="margin:4px 0">'+b.tip+'. '+(id==='crypt'&&!l?'The old crypt stands empty, its door hanging open. ':'')+'</p>'+
    '<p style="margin:4px 0"><b style="color:var(--ink)">Now:</b> '+(l?b.fx(l):'Not built yet.')+'</p>'+
    (max?'<p style="margin:4px 0;color:var(--gold)">Fully upgraded!</p>':'<p style="margin:4px 0"><b style="color:var(--ink)">'+(l?'Level '+(l+1):id==='crypt'?'Restore it':'Build it')+':</b> '+b.fx(l+1)+'</p>'+
      (locked?'<p style="color:var(--red);margin:4px 0">Needs level '+need+'.</p>':short>0||shortB>0?'<p style="color:var(--red);margin:4px 0">You need '+[short>0?fmtN(short)+' more coins':'',shortB>0?shortB+' more bones':''].filter(Boolean).join(' and ')+'.</p>':''))+
    '<div class="toolbar"><button onclick="closeSheet()">'+(max?'Close':'Not now')+'</button>'+(max?'':'<button class="gold" '+(locked||short>0||shortB>0?'disabled':'')+' onclick="buyBuilding(\''+id+'\')">'+(l?'Upgrade':id==='crypt'?'Restore':'Build')+' · '+mi('coin')+fmtN(c)+(bo?' + '+mi('bone')+bo:'')+'</button>')+'</div>');
}
function buyBuilding(id){
  const b=building(id);if(!b)return;const l=bLvl(id);if(l>=5||S.level<b.lvl[l])return;const c=b.cost[l],bo=BUILD_BONES[l];if(S.coins<c||S.bones<bo)return toast('Not enough '+(S.coins<c?'coins':'bones'));
  // a Rain Barrel upgrade speeds up watered graves from now on: keep the progress they've made
  const growingNow=id==='barrel'?S.plots.filter(p=>p&&p.seed&&p.w&&plotState(p)==='grow').map(p=>[p,elapsed(p)]):[];
  S.coins-=c;S.bones-=bo;S.build[id]=l+1;S.stats.built++;
  growingNow.forEach(([p,done])=>{p.t=Date.now()-done/rate(p)*1000});
  sfx.win();buzz([20,30,40]);toast(b.name+(l?' upgraded to level '+(l+1):id==='crypt'?' restored':' built')+'! '+b.fx(l+1));closeSheet();save();refresh();
  const el=document.querySelector('#builds .b-'+id);if(el){bump(el);floatAt(el,'-'+fmtN(c)+mi('coin'))}
}
function buildsHTML(){
  return BUILDINGS.map(b=>{const l=bLvl(b.id),max=l>=5,locked=!max&&S.level<b.lvl[l],c=max?0:b.cost[l],bo=max?0:BUILD_BONES[l];
    return '<div class="row'+(locked&&!l?' lock':'')+'"><div class="em">'+art(bArt(b.id,Math.max(1,l)))+'</div><div class="info"><b>'+b.name+' <span class="pips">'+Array.from({length:5},(_,i)=>'<i class="'+(i<l?'on':'')+'"></i>').join('')+'</span></b>'+
      (l?b.fx(l):b.fx(1))+(max?'':locked?'<br><small>Level '+(l+1)+' needs player level '+b.lvl[l]+'</small>':'')+'</div>'+
      (max?'<button disabled>Maxed</button>':'<button class="gold" '+(locked?'disabled':'')+(canBuild(b)?'':' style="opacity:.6"')+' onclick="buildSheet(\''+b.id+'\')">'+mi('coin')+fmtN(c)+(bo?'<br>'+mi('bone')+bo:'')+'</button>')+'</div>'}).join('');
}

// ================= Horde =================
const n1 = n => String(Math.round(n*10)/10);   // 5.5, but 6 rather than 6.0
// Bone meal's +10% attack stays exact: rounding 5.5 up to 6 would make it +20%
function zStats(z){const s=seed(z.s);const m=z.mut?1.5:1,v=(1+STAR_BOOST*(z.v||0))*(1+TRAIN.boost*(z.t||0));return{atk:Math.round(s.atk*m)*(z.f==='bonemeal'?FED_BOOST:1)*v,hp:Math.round(s.hp*m*(z.f==='worm'?FED_BOOST:1)*v),name:s.name,nick:z.n||s.name,ab:s.ab,abName:s.abName}}
const stars = z => (z.v?'<span class="stars" aria-label="'+z.v+' veteran star'+(z.v>1?'s':'')+'">'+'★'.repeat(z.v)+'</span>':'')+(z.t?'<span class="tlvl" aria-label="trained to level '+z.t+'">T'+z.t+'</span>':'');
function unitPower(atk,hp,ab){ab=ab||{};return atk*2*(1+(ab.quick||0))*(1+(ab.crit||0))*(ab.cleave?1.6:1)*(1+(ab.splash||0)*.7)+hp/2*(1+(ab.armor||0)*.18)+(ab.drain?atk*.6:0)+(ab.wallbreak?atk*1.2:0)+(ab.stun?atk*.8:0)+(ab.heal?ab.heal*1.2:0)+(ab.regen?ab.regen*4:0)+(ab.rally?3:0)+(ab.shield?atk*.8+2:0)+(ab.backup?12:0)+(ab.taunt?4:0)}
const zPower = z => {const s=zStats(z);return unitPower(s.atk,s.hp,s.ab)};
const power = list => list.reduce((a,z)=>a+zPower(z),0);
const strongest = n => [...S.horde].sort((a,b)=>zPower(b)-zPower(a)).slice(0,n);
// Home defenders against a torch mob (v41): fireproof zombies count as DEF_FIRE times stronger, because fire can't touch
// them and they put it out on the others (a Bogsoak holds the line about as well as a Night Count does)
const DEF_FIRE = 1.4;
const defPower = z => zPower(z)*((seed(z.s).ab||{}).fireproof?DEF_FIRE:1);
const defenders = n => [...S.horde].sort((a,b)=>defPower(b)-defPower(a)).slice(0,n);
const bogNote = () => S.level>=seed('bog').lvl?' Bogsoaks count extra here, since fire can\'t touch them.':'';
function renderHorde(){
  $('hordeInfo').innerHTML='Horde: <b style="color:var(--ink)">'+S.horde.length+' / '+hordeCap()+'</b> · Raid squad: up to <b style="color:var(--ink)">'+squadCap()+'</b><br>Tap a zombie to see its powers or release it for coins. Glowing ones are mutants.';
  const sorted=[...S.horde].sort((a,b)=>zPower(b)-zPower(a));
  $('hordeList').innerHTML=sorted.length?sorted.map(z=>{const st=zStats(z);
    return '<div class="zcard'+(z.mut?' mut':'')+'" onclick="releaseZ('+z.id+')">'+(z.mut?'<span class="badge">'+art('sparkle')+'</span>':'')+'<div class="e">'+art(z.s)+'</div><b class="zn">'+z.n+'</b>'+stars(z)+'<br><small style="color:var(--muted)">'+st.name+' · <span style="white-space:nowrap">atk '+n1(st.atk)+'</span> · <span style="white-space:nowrap">hp '+st.hp+'</span></small>'+(st.ab?'<br><span class="ab">'+st.abName+'</span>':'')+'</div>'}).join('')
    :'<div class="hint" style="grid-column:1/-1">No zombies yet. Plant a Shambler on the Harvest tab!</div>';
  const plain=S.horde.filter(z=>!z.mut);
  $('serumWrap').innerHTML='<div class="row" style="margin-top:12px"><div class="em">'+art('flask')+'</div><div class="info"><b>Mutation Serum</b>Turns a random regular zombie into a mutant (+50% stats). Earn bones from raids and mobs.</div><button class="gold" '+(S.bones<SERUM_COST||!plain.length?'disabled':'')+' onclick="serum()">'+mi('bone')+' '+SERUM_COST+'</button></div>';
}
function releaseZ(id){
  const z=S.horde.find(z=>z.id===id);if(!z)return;const st=zStats(z);const val=seed(z.s).sell*(z.mut?2:1);
  const sd=seed(z.s);
  openSheet('<h3>'+mi(z.s)+z.n+' <small style="color:var(--muted);font-weight:600">the '+(z.mut?'mutant ':'')+st.name+'</small>'+stars(z)+'</h3>'+
    '<div class="stats"><div><b>'+n1(st.atk)+'</b>attack</div><div><b>'+st.hp+'</b>health</div></div>'+
    '<p style="margin:6px 0"><span class="ab">'+sd.abName+'</span> '+sd.abTxt+(z.mut?'<br>'+mi('sparkle')+' Mutant: +50% attack and health.':'')+(z.f==='bonemeal'?'<br>'+mi('bonemeal')+' Raised on bone meal: +10% attack.':z.f==='worm'?'<br>'+mi('worm')+' Raised in worm castings: +10% health.':'')+'<br>'+mi('star')+(z.v?' Veteran: '+z.v+' star'+(z.v>1?'s':'')+', +'+5*z.v+'% attack and health.'+(z.v<STAR_MAX?' Survive another won fight for the next one.':''):' Earns a veteran star (+5% attack and health) for each won fight it survives, up to 3.')+'</p>'+
    trainHTML(z)+
    '<p style="margin:6px 0">You can release this zombie back into the soil for '+val+' coins'+(z.t?' (its training is lost)':'')+'.</p>'+
    '<div class="toolbar"><button onclick="closeSheet()">Keep</button><button onclick="doRelease('+id+','+val+')">Release</button></div>');
}
// ---- Zombie training (v47) ----
function trainHTML(z){
  const t=z.t||0,cap=trainCap(),c=trainCost(z),pips='<span class="pips">'+Array.from({length:TRAIN.max},(_,i)=>'<i class="'+(i<t?'on':'')+(i>=cap?' cap':'')+'"></i>').join('')+'</span>';
  const head='<h4>'+mi('dummy')+'Training · level '+t+' of '+TRAIN.max+' '+pips+'</h4>';
  if(t>=TRAIN.max)return head+'<p class="sub">Fully trained: +'+Math.round(TRAIN.boost*100*t)+'% attack and health.</p>';
  if(!bLvl('yard'))return head+'<p class="sub">Build a <b>Training Yard</b> (tap the empty lot behind the graveyard fence, or the Market) to train zombies: +'+Math.round(TRAIN.boost*100)+'% attack and health per level, for good.</p>';
  if(t>=cap)return head+'<p class="sub">Your Training Yard (level '+bLvl('yard')+') can train zombies up to level '+cap+'. Upgrade it to go further.</p>';
  const ok=S.coins>=c.coins&&S.bones>=c.bones;
  return head+'<p class="sub">'+(t?'Trained: +'+Math.round(TRAIN.boost*100*t)+'% attack and health. ':'')+'Next level: +'+Math.round(TRAIN.boost*100)+'% more. Trained zombies keep it as long as they live, so keep your best ones safe.</p>'+
    '<button class="gold wide" '+(ok?'':'disabled')+' onclick="trainZ('+z.id+')">Train to level '+(t+1)+' · '+mi('coin')+fmtN(c.coins)+(c.bones?' + '+mi('bone')+c.bones:'')+'</button>';
}
function trainZ(id){
  const z=S.horde.find(z=>z.id===id);if(!z)return;const t=z.t||0;if(t>=Math.min(TRAIN.max,trainCap()))return;const c=trainCost(z);
  if(S.coins<c.coins||S.bones<c.bones)return toast('Not enough '+(S.coins<c.coins?'coins':'bones'));
  S.coins-=c.coins;S.bones-=c.bones;z.t=t+1;S.stats.trained++;sfx.win();buzz([20,30,20]);toast(z.n+' trained to level '+z.t+'!');save();refresh();releaseZ(id);
}
function doRelease(id,val){S.horde=S.horde.filter(z=>z.id!==id);S.coins+=val;closeSheet();sfx.coin();save();refresh()}
function serum(){const plain=S.horde.filter(z=>!z.mut);if(S.bones<SERUM_COST||!plain.length)return;const z=pick(plain);z.mut=true;S.bones-=SERUM_COST;S.stats.mutants++;toast(z.n+' the '+seed(z.s).name+' mutated!');sfx.win();buzz([20,30,20]);save();refresh()}

// ================= Battle engine =================
const alive = u => u.hp>0;
function makeZ(z,i){const s=zStats(z);return{side:'m',idx:i,k:z.s,atk:s.atk,hp:s.hp,max:s.hp,zid:z.id,name:z.n||s.name,ab:s.ab||{},mut:z.mut,v:z.v||0}}
// Every zombie still standing after a won fight earns a veteran star (up to 3). Returns the ones promoted.
function promote(mine){const up=[];mine.filter(alive).forEach(u=>{const z=S.horde.find(z=>z.id===u.zid);if(z&&(z.v||0)<STAR_MAX){z.v=(z.v||0)+1;S.stats.stars++;up.push(z)}});return up}
function makeFoe(f,i,mult=1){const d=FOES[f[0]];const hp=Math.round(f[2]*mult*FOE_HP);return{side:'f',idx:i,k:f[0],atk:Math.round(f[1]*mult*10)/10,hp,max:hp,name:d.name,ab:d.ab||{},scale:mult,torch:f[4]==='torch'&&f[0]!=='dog'}}   // a torch mob's people carry torches (dogs just bite)
// wallMax (raids only): the town's wall. While it stands, zombies' hits on townsfolk do half damage. Lugnuts slam it every
// turn (and hurt themselves doing it). The townsfolk patch it back to full at the end of every round unless two or more
// Lugnuts hit it in that round, so one Lugnut can never break it alone.
// v39: when it breaks (checked at the end of the round, so every Lugnut gets his slam in), it breaks open in holes where
// the Lugnuts hit: one hole for two Lugnuts, and one more for every Lugnut after that (3 → 2 holes, 4 → 3). Zombies then
// squeeze through one at a time: each hole lets one zombie through per round. A zombie that's through hits in full; the
// rest still attack from behind the wall at half damage.
function simulate(mine,foes,wallMax){
  const steps=[];const snap=()=>[mine.map(u=>u.hp),foes.map(u=>u.hp)];
  const wall=wallMax?{hp:wallMax,max:wallMax,up:true,holes:[],used:0}:null;
  let rounds=0;
  const rec=(actor,target,text,kind,extra)=>steps.push(Object.assign({a:actor&&[actor.side,actor.idx],t:target&&[target.side,target.idx],text,kind,hp:snap(),rd:rounds,w:wall&&{hp:wall.hp,max:wall.max,up:wall.up,holes:wall.holes.length}},extra||{}));
  while(mine.some(alive)&&foes.some(alive)&&rounds++<200){
    const order=shuffle([...mine.filter(alive),...foes.filter(alive)]);
    let smashers=0;const hitters=[];   // Lugnuts that hit the wall this round
    for(const a of order){
      if(!alive(a))continue;
      const us=a.side==='m'?mine:foes, them=a.side==='m'?foes:mine;
      if(!them.some(alive))break;
      if(a.burn>0){const bd=Math.max(1,Math.round(a.max*BURN));a.hp-=bd;a.burn--;   // on fire from a torch mob
        rec(a,null,a.name+' is on fire and burns for '+bd+(a.hp<=0?' — down!':''),'burn',{left:alive(a)?a.burn:0});if(!alive(a))continue}
      if(a.stunned){a.stunned=false;rec(a,null,a.name+' is wrapped up and loses a turn','stun');continue}
      if(wall&&wall.up&&a.side==='m'&&a.ab.wallbreak){
        smashers++;hitters.push(a.idx);const hit=Math.max(1,Math.round(a.atk*(.75+Math.random()*.5)));
        wall.hp=smashers>=2?wall.hp-hit:Math.max(1,wall.hp-hit);   // a lone Lugnut can't finish it off
        const hurt=Math.max(1,Math.round(a.max*a.ab.wallbreak));a.hp-=hurt;
        rec(a,null,a.name+' slams the wall for '+hit+' and hurts himself for '+hurt+(a.hp<=0?' — down!':''),'wall',{wd:hit});
        continue}
      // through a hole: one zombie per hole per round gets through, and from then on hits in full
      if(wall&&!wall.up&&a.side==='m'&&!a.thru&&wall.used<wall.holes.length){const h=wall.used++;a.thru=true;rec(a,null,a.name+' squeezes through a hole in the wall','cross',{hole:h})}
      const ab=a.ab;
      if(ab.regen&&a.hp<a.max){const h=Math.min(ab.regen,a.max-a.hp);a.hp+=h;rec(a,a,a.name+' soaks up the light and heals '+h,'heal')}   // Photosynthesis, then it still attacks
      if(ab.douse){const hot=us.filter(u=>alive(u)&&u.burn>0&&u!==a).sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];   // Waterlogged: puts out the worst-off burning squadmate, then still attacks
        if(hot){hot.burn=0;rec(a,hot,a.name+' sloshes swamp water on '+hot.name+' and puts the fire out','douse')}}
      if(ab.heal){const hurt=us.filter(u=>alive(u)&&u.hp<u.max*.6).sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];
        if(hurt&&Math.random()<.6){const h=Math.min(ab.heal,hurt.max-hurt.hp);hurt.hp+=h;rec(a,hurt,a.name+' heals '+hurt.name+' for '+h,'heal');continue}}
      const swings=1+(ab.quick&&Math.random()<ab.quick?1:0);
      for(let s=0;s<swings;s++){
        const live=them.filter(alive);if(!live.length)break;
        let targets=ab.cleave?shuffle(live).slice(0,2):[pick(live)];
        if(!ab.cleave){const tank=live.find(u=>u.ab.taunt&&u!==targets[0]&&Math.random()<u.ab.taunt);if(tank){targets=[tank];rec(tank,null,tank.name+' steps in front to take the hit','info')}}
        for(const t of targets){
          if(t.ab.shield&&!t.blocked){t.blocked=true;rec(a,t,a.name+' swings at '+t.name+' — blocked by a hay bale!','block');continue}
          const crit=Math.random()<(ab.crit||.08);
          let dmg=Math.max(1,Math.round(a.atk*(.75+Math.random()*.5))*(crit?2:1)-(t.ab.armor||0));
          const walled=wall&&t.side==='f'&&(wall.up||!a.thru);if(walled)dmg=Math.max(1,Math.round(dmg*WALL_CUT));   // the wall takes the brunt (and still does for zombies that haven't got through)
          const wasAbove=t.hp>t.max/2;
          t.hp-=dmg;
          let txt=a.name+(s?' strikes again —':' hits')+' '+t.name+' for '+dmg+(walled?(wall.up?' over the wall':' from behind the wall'):'')+(crit?' (critical!)':'');
          if(ab.drain){const h=Math.min(Math.ceil(dmg*ab.drain),a.max-a.hp);if(h>0){a.hp+=h;txt+=', drains '+h}}
          if(ab.stun&&t.hp>0&&Math.random()<ab.stun){t.stunned=true;txt+=' and wraps them up'}
          let ign=false,fizz=false;if(a.torch&&t.side==='m'&&t.hp>0){if(t.ab.fireproof){txt+=' (too soggy to burn)';fizz=true}else{if(!t.burn)txt+=' and sets them on fire';t.burn=BURN_TURNS;ign=true}}
          if(t.hp<=0)txt+=' — down!';
          rec(a,t,txt,'hit',ign?{ign:1}:fizz?{fizz:1}:null);
          if(ab.splash){const near=them.filter(u=>alive(u)&&u!==t);if(near.length){const o=pick(near);const sd=Math.max(1,Math.round(dmg*ab.splash)-(o.ab.armor||0));o.hp-=sd;   // (dmg is already halved if the wall stands)
            rec(a,o,'Spores drift onto '+o.name+' for '+sd+(o.hp<=0?' — down!':''),'splash');
            if(o.hp<=0&&o.ab.rally){const os=o.side==='m'?mine:foes;os.filter(alive).forEach(u=>u.atk+=o.ab.rally);if(os.some(alive))rec(o,null,'The '+o.name+"'s rallying cry gives the others +"+o.ab.rally+' attack!','info')}}}
          const tside=t.side==='m'?mine:foes;
          if(t.hp<=0&&t.ab.rally){tside.filter(alive).forEach(u=>u.atk+=t.ab.rally);if(tside.some(alive))rec(t,null,'The '+t.name+"'s rallying cry gives the others +"+t.ab.rally+' attack!','info')}
          if(t.hp>0&&wasAbove&&t.hp<=t.max/2&&t.ab.backup&&!t.called){t.called=true;
            const m=t.scale||1;const hp=Math.round(8*m*FOE_HP);
            const d={side:t.side,idx:tside.length,k:'dog',atk:Math.round(2*m),hp,max:hp,name:'Guard Dog',ab:FOES.dog.ab,summoned:true};tside.push(d);
            rec(t,d,t.name+' blows a whistle — a Guard Dog joins the fight!','info')}
        }
      }
    }
    if(wall&&wall.up&&foes.some(alive)&&mine.some(alive)){
      if(smashers>=2&&wall.hp<=0){const n=Math.max(1,smashers-1);wall.up=false;wall.hp=0;wall.holes=hitters.slice(-n);
        rec(null,null,'The wall breaks! '+(n>1?n+' holes open up':'A hole opens up')+' where the Lugnuts hit. Zombies can squeeze through one at a time','wallfall',{holes:wall.holes.slice()})}
      else if(smashers<2&&wall.hp<wall.max){wall.hp=wall.max;rec(null,null,'The townsfolk patch the wall back up','patch')}}
    if(wall)wall.used=0;   // every hole is free again next round
  }
  return {win:!foes.some(alive)&&mine.some(alive),steps,wall:wall&&wall.up,holes:wall?wall.holes.length:0};
}
function settleLosses(mine,crawl=CRAWL_HOME){
  const fallen=mine.filter(u=>!alive(u));let crawled=0;
  // v47: a trained zombie knows how to get home: +5% chance per training level to crawl back (at most 85%)
  const tOf=u=>{const z=S.horde.find(z=>z.id===u.zid);return z?z.t||0:0};
  const lost=fallen.filter(u=>{if(Math.random()<Math.min(CRAWL_MAX,crawl+CRAWL_TRAIN*tOf(u))){crawled++;return false}return true}).map(u=>u.zid);
  S.horde=S.horde.filter(z=>!lost.includes(z.id));
  return {lost:lost.length,crawled};
}

// ================= Raids =================
let fighting=false,battleOpen=false;   // battleOpen: the battlefield (or its result card) is on screen and stays until the player leaves it
const townMult = i => 1+.2*Math.min(wins(i),10);
const foePower = (t,i) => t.foes.reduce((a,f)=>a+unitPower(f[1]*townAtk(i)*townMult(i),f[2]*townMult(i)*FOE_HP,FOES[f[0]].ab),0);
// v47: a town you've already overrun has less left to take each time (half the coins at first, down to a fifth), and fewer bones
const loot = (t,i) => wins(i)?{coins:Math.round(t.coins*.5*Math.max(.4,1-.06*(wins(i)-1))),bones:Math.max(1,Math.round(t.bones*.4)),xp:Math.round(t.xp*.5)}:{coins:t.coins,bones:t.bones,xp:t.xp};
// Win chances (v37): the town's wall and abilities make a simple power comparison misleading, so the game plays 40 quick
// practice fights in the background and labels the raid by how often the squad won. Remembered until the squad or town changes.
const oddsMemo=new Map();
// v47: the practice fights also count how many zombies usually fall, so the squad sheet can warn you before you risk trained ones
function raidOdds(squad,ti){
  if(!squad.length)return {w:0,fall:0};
  const key=ti+'|'+wins(ti)+'|'+squad.map(z=>z.id+z.s+(z.v||0)+'t'+(z.t||0)+(z.mut?'m':'')+(z.f||'')).join(',');
  if(oddsMemo.has(key))return oddsMemo.get(key);
  let w=0,fall=0;const N=40;
  for(let n=0;n<N;n++){const mine=squad.map(makeZ);if(simulate(mine,townFoes(ti),townWall(ti)).win)w++;fall+=mine.filter(u=>!alive(u)).length}
  const r={w:w/N,fall:fall/N};if(oddsMemo.size>300)oddsMemo.clear();oddsMemo.set(key,r);return r;
}
function winRate(squad,ti){return raidOdds(squad,ti).w}
function odds(r){return r>=.85?['Easy','#7bd36b','#132']:r>=.6?['Fair','#c9e86b','#132']:r>=.3?['Risky','#ffcf4a','#321']:['Deadly','#ff6b6b','#300']}
function renderRaid(){
  if(fighting||battleOpen)return;
  $('raidPick').style.display='';$('battle').style.display='none';
  const bestSquad=strongest(squadCap()),best=power(bestSquad);
  $('raidPick').innerHTML='<div class="hint">Best squad power: <b style="color:var(--ink)">'+Math.round(best)+'</b> · Squad size: <b style="color:var(--ink)">'+squadCap()+'</b><br>'+(S.horde.length?'Every town hides behind a wall: your hits do half damage until two or more Lugnuts break holes in it and your zombies squeeze through. Fallen zombies are usually lost. Towns rebuild stronger every time you overrun them.':'<b style="color:var(--gold)">You have no zombies yet.</b> Plant a zombie seed on the Harvest tab, dig it up when it is ready, then come back to raid.')+'</div>'+
    mobRow()+
    Array.from({length:townsShown()},(_,i)=>{const t=town(i);
      const lock=S.level<t.lvl||(i>0&&!wins(i-1)),rb=rebuilding(i);const fp=foePower(t,i);const o=lock||!S.horde.length?odds(0):odds(winRate(bestSquad,i));const L=loot(t,i);
      const head=i===TOWNS.length||(i>TOWNS.length&&(i-TOWNS.length)%CONQ.per===0)?'<h4>'+mi('swords')+t.region+(i===TOWNS.length?' · new lands past The Capital':'')+'</h4>':'';
      return head+'<div class="row'+(lock?' lock':'')+(t.keep?' keep':'')+'"><div class="em">'+art(townArt(i))+'</div><div class="info"><b>'+t.name+(wins(i)?' <small style="color:var(--muted)">· rebuilt ×'+wins(i)+'</small>':'')+'</b>'+
        (lock?(S.level<t.lvl?'Reach level '+t.lvl:'Overrun '+town(i-1).name+' first'):
          'Defense '+Math.round(fp)+' · '+t.foes.map(f=>FOES[f[0]].name).filter((v,j,a)=>a.indexOf(v)===j).join(', ')+'<br>Loot '+fmtN(L.coins)+' coins, '+L.bones+' bones, '+L.xp+' XP'+
          (rb?'<br><small style="color:var(--muted)">'+mi('hammer')+'Rebuilding: raid again in '+fmt(rb)+'</small>':S.horde.length?'<br><span class="odds" style="background:'+o[1]+';color:'+o[2]+'">'+o[0]+'</span>':''))+
        '</div><button '+(lock||!S.horde.length||rb?'disabled':'')+' onclick="pickSquad('+i+')">'+(rb?fmt(rb):'Raid')+'</button></div>'}).join('');
}
let squadSel=[];
function pickSquad(ti){
  squadSel=strongest(squadCap()).map(z=>z.id);drawSquad(ti);
}
function drawSquad(ti){
  const t=town(ti);const sel=S.horde.filter(z=>squadSel.includes(z.id));const p=power(sel),fp=foePower(t,ti),r=raidOdds(sel,ti),o=odds(r.w),fall=Math.round(r.fall);
  const sorted=[...S.horde].sort((a,b)=>zPower(b)-zPower(a));
  openSheet('<h3>'+mi('swords')+'Raid '+t.name+'</h3>'+
    '<p style="margin:0">Pick up to <b style="color:var(--ink)">'+squadCap()+'</b> zombies. Squad power <b style="color:var(--ink)">'+Math.round(p)+'</b> vs defense <b style="color:var(--ink)">'+Math.round(fp)+'</b> <span class="odds" style="background:'+o[1]+';color:'+o[2]+'">'+o[0]+'</span></p>'+
    (sel.length&&fall?'<p class="sub" style="margin:2px 0">'+(r.w>=.5?'Even if you win, expect':'Expect')+' about <b style="color:var(--ink)">'+fall+'</b> of '+sel.length+' to fall. Some crawl home (trained zombies more often).</p>':'')+
    wallLine(sel,ti)+
    '<div class="sumrow">'+t.foes.map(f=>'<div class="s" title="'+FOES[f[0]].name+'">'+art(f[0])+'</div>').join('')+'</div>'+
    '<div style="font-size:12px;color:var(--muted);line-height:1.5">'+[...new Set(t.foes.map(f=>f[0]))].map(k=>'<b style="color:var(--ink)">'+FOES[k].name+'</b> <span class="ab">'+FOES[k].abName+'</span> '+FOES[k].abTxt).join('<br>')+'</div>'+
    '<div class="grid4">'+sorted.map(z=>{const st=zStats(z);const on=squadSel.includes(z.id);
      return '<div class="zcard '+(on?'sel':'off')+(z.mut?' mut':'')+'" onclick="toggleSquad('+ti+','+z.id+')">'+(z.mut?'<span class="badge">'+art('sparkle')+'</span>':'')+'<div class="e" style="width:40px;height:40px">'+art(z.s)+'</div><b class="zn">'+z.n+'</b>'+stars(z)+'<br><small style="color:var(--muted)">'+n1(st.atk)+' / '+st.hp+'</small></div>'}).join('')+'</div>'+
    '<div class="toolbar"><button onclick="closeSheet()">Cancel</button><button class="gold" '+(sel.length?'':'disabled')+' onclick="raid('+ti+')">Attack with '+sel.length+'</button></div>');
}
// What the town's wall means for the squad you've picked (v37): it updates as you pick zombies
function wallLine(sel,ti){
  const lug=sel.filter(z=>(seed(z.s).ab||{}).wallbreak).length,w=townWall(ti);
  const msg=lug>=2?'<b style="color:var(--green)">your '+lug+' Lugnuts can break it</b> open in '+(lug-1>1?(lug-1)+' holes':'one hole')+'; zombies squeeze through one per hole each round, then hit in full'
    :lug===1?'<b style="color:var(--gold)">one Lugnut can\'t break it alone</b>, so your hits do half damage the whole fight (bring two)'
    :'<b style="color:var(--gold)">no Lugnuts</b>, so your hits do half damage the whole fight';
  return '<p class="wline">'+mi('hammer')+'Town wall (strength '+w+'): '+msg+'.</p>';
}
function toggleSquad(ti,id){
  if(squadSel.includes(id))squadSel=squadSel.filter(x=>x!==id);
  else if(squadSel.length<squadCap())squadSel.push(id);
  else return toast('Your squad is full ('+squadCap()+'). Tap a selected zombie to swap it out.');
  drawSquad(ti);
}

// Each fighter is a small upright picture standing on the tilted battlefield, with a health bar over its head.
// The picture itself (the svg) is what moves like a body: it sways while idle, squashes, stretches, leans and spins.
function unitHTML(u,i,side){return '<div class="u'+(side==='f'?' foe':'')+(u.mut?' mut':'')+'" id="'+side+i+'" data-k="'+u.k+'" style="--idel:-'+(Math.random()*1.4).toFixed(2)+'s"><div class="b"><div class="hp"><div></div></div><div class="a">'+art(side==='m'&&ART_KEYS.includes(u.k+'_b')?u.k+'_b':u.k)+'</div></div><div class="fx"></div></div>'}
// Time for each step of a fight, in thousandths of a second. ×1 is deliberately slow so every move can be followed; ×2 and ×4 speed it up.
const FIGHT_STEP=1300, SPEEDS=[1,2,4];   // v42: fights play about 45% slower than before (900)
const FIGHT_FX=1.35;                      // and so do the hit effects, flashes and knockdowns
const stepTime = () => Math.round(FIGHT_STEP/(S.speed||1));
let battleSkip=null;
// How each fighter attacks: how it gets there (move) and what the hit looks like (fx)
const MOVES = {
  shamb:{move:'lurch',fx:'claw'}, moss:{move:'lurch',fx:'slam'}, spore:{move:'glide',fx:'claw2'}, sprint:{move:'dash',fx:'claw2'}, brute:{move:'leap',fx:'slam'}, mummy:{move:'lurch',fx:'whip'}, bog:{move:'lurch',fx:'splat'}, vamp:{move:'glide',fx:'bite'},
  farmer:{move:'run',fx:'stab'}, farmhand:{move:'run',fx:'shove'}, dog:{move:'pounce',fx:'bite'}, constable:{move:'run',fx:'bonk'}, sheriff:{move:'shoot',fx:'pebble'},
  guard:{move:'run',fx:'stab'}, knight:{move:'run',fx:'sword'}, wizard:{move:'shoot',fx:'zap'}, robot:{move:'spin',fx:'sword'},
};
function playBattle(title,mine,foes,result,onDone,atHome,town){
  const F=ms=>Math.round(ms*FIGHT_FX/Math.sqrt(S.speed||1));   // v42: every hit, flash and tumble plays slower too (and quicker at Speed ×2 and ×4)
  fighting=true;battleOpen=true;$('battleDone').textContent=atHome?'Back to the graveyard':'Back to the towns';
  $('raidPick').style.display='none';$('battle').style.display='';$('battleDone').style.display='none';$('skipBtn').style.display='';$('speedBtn').style.display='';
  $('speedBtn').textContent='Speed ×'+S.speed;
  $('vsTxt').textContent=title;$('log').innerHTML='';$('result').className='';$('result').innerHTML='';$('mine').innerHTML='';$('foes').innerHTML='';
  const stage=$('stage');let fxl=stage.querySelector('.fxl');if(!fxl){fxl=document.createElement('div');fxl.className='fxl';stage.appendChild(fxl)}fxl.innerHTML='';
  const anim=motionOK(),LEAN=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lean'))||50;
  // Raids are fought at the edge of town; torch mobs are fought at your own graveyard gate
  $('skyline').className='skyline'+(atHome?' yard':'');
  // the skyline: your own graveyard at home; on a raid, the town's own buildings (villages repeat theirs, a fort, castle or the capital stands in the middle)
  const tk=townArt(town);
  $('skyline').innerHTML=(atHome?['garg0','stone0','mausoleum','stone2','wood0']:town>=4?['house','house',tk,'house','house']:['house',tk,'house',tk,'house']).map(k=>'<span>'+art(k)+'</span>').join('');
  // the town's wall (raids only), built from 40px sections so it can break open in holes; a strength bar sits on it
  const wl=$('twall'),SEG=40;wl.className='twall'+(atHome||!result.steps.some(x=>x.w)?' none':'');
  const nSeg=Math.max(1,Math.ceil((wl.clientWidth||400)/SEG));
  wl.innerHTML='<div class="whp"><i></i></div>'+Array.from({length:nSeg},(_,i)=>'<span class="seg" style="left:'+i*SEG+'px;background-position:'+(-i*SEG)+'px 0"></span>').join('');
  const wbar=wl.querySelector('.whp i'),segs=[...wl.querySelectorAll('.seg')],holeAt=[];   // holeAt[h]: which section hole h is
  const wallTo=w=>{if(!w)return;wbar.style.width=Math.max(0,100*w.hp/w.max)+'%';wl.classList.toggle('cracked',w.up&&w.hp<w.max);wl.classList.toggle('breached',!w.up)};
  // the wall breaks open where the Lugnuts hit it (each hole in a section of its own)
  const openHoles=s=>{const wr=wl.getBoundingClientRect();(s.holes||[]).forEach(i=>{const el=els.m[i];let k=0;
      if(el){const r=el.getBoundingClientRect();k=Math.floor((r.left+r.width/2-wr.left)/SEG)}
      k=Math.max(0,Math.min(segs.length-1,k));for(let d=1;holeAt.includes(k)&&d<segs.length;d++){const a=k+d,b=k-d;if(a<segs.length&&!holeAt.includes(a)){k=a;break}if(b>=0&&!holeAt.includes(b)){k=b;break}}
      holeAt.push(k);segs[k].classList.add('hole')})};
  // a zombie squeezes through hole h: along its row to the hole, up through it, then over to stand in the yard in front of the townsfolk
  const goThru=(el,h,dur)=>{if(!el)return;const ar=el.getBoundingClientRect(),wr=wl.getBoundingClientRect();
    const hx=Math.round(wr.left+(holeAt[h]??0)*SEG+SEG/2-(ar.left+ar.width/2)),fy=Math.round(wr.top-1-ar.bottom);
    if(dur&&anim)el.animate([{translate:'0px 0px'},{translate:hx+'px 0px',offset:.35},{translate:hx+'px '+fy+'px',offset:.72},{translate:'0px '+fy+'px'}],{duration:dur,easing:'ease-in-out'});
    el.style.translate='0px '+fy+'px';el.classList.add('thru')};
  const els={m:[],f:[]},shown={m:[],f:[]},list=side=>side==='m'?mine:foes;
  const body=el=>el.querySelector('.a svg')||el.querySelector('.a');
  // a flickering flame on a zombie a torch mob has set on fire (v40)
  const ignite=(el,on)=>{if(!el)return;let f=el.querySelector('.flame');if(on&&!f){f=document.createElement('span');f.className='flame';f.innerHTML=art('flame');(el.querySelector('.a')||el).appendChild(f)}else if(!on&&f)f.remove()};
  const A_=(el,frames,opt)=>anim&&el?el.animate(frames,opt):null;
  // ---- effect helpers: everything below draws on .fxl, a flat layer over the field, in stage pixels ----
  const at=el=>{const r=el.querySelector('.a').getBoundingClientRect(),s=stage.getBoundingClientRect();return [r.left+r.width/2-s.left,r.top+r.height*.55-s.top,r.width]};
  const part=(x,y,cls,html)=>{const p=document.createElement('span');p.className='pt '+(cls||'');if(html)p.innerHTML=html;p.style.left=x+'px';p.style.top=y+'px';fxl.appendChild(p);return p};
  const gone=(a,p)=>{if(a)a.onfinish=()=>p.remove();else p.remove()};
  // A spray of bits flying out from (x,y): sparks, goo, dust, stars, confetti
  function burst(x,y,o){if(!anim)return;o=Object.assign({n:8,colors:['#fff','#ffe58a'],spread:34,size:7,dur:F(520),grav:24,up:0,cls:''},o);
    for(let i=0;i<o.n;i++){const ang=Math.random()*Math.PI*2,d=o.spread*(.45+Math.random()*.7),c=o.colors[i%o.colors.length],sz=o.size*(.6+Math.random()*.8);
      const p=part(x,y,o.cls);p.style.width=p.style.height=sz+'px';p.style.marginLeft=p.style.marginTop=-sz/2+'px';p.style.background=c;
      const dx=Math.cos(ang)*d,dy=Math.sin(ang)*d*.7-o.up;
      gone(p.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale(.9)',opacity:1,offset:.55},{transform:'translate('+dx*1.15+'px,'+(dy+o.grav)+'px) scale(.3)',opacity:0}],{duration:o.dur*(.8+Math.random()*.4),easing:'cubic-bezier(.2,.7,.4,1)'}),p)}}
  const dust=(el,n)=>{const [x,y,w]=at(el);burst(x,y+w*.42,{n:n||6,colors:['#b9a98c','#8c7c63','#d8cbb0'],spread:w*.6,size:9,dur:F(600),grav:-6,up:6,cls:'soft'})};
  // Claw marks, a blade arc, or a pitchfork jab, drawn as quick strokes over the target
  function slash(el,kind,flip,big){if(!anim)return;const [x,y,w]=at(el),s=(big?1.35:1)*w/50;
    const paths={claw:['M-14 -16 Q-4 0 -12 18','M-3 -18 Q7 -1 -1 18','M8 -16 Q18 0 10 18'],claw2:['M-14 -16 Q-4 0 -12 18','M-3 -18 Q7 -1 -1 18','M8 -16 Q18 0 10 18','M-16 8 Q0 -2 16 10'],
      sword:['M-22 14 Q-6 -24 22 -10'],stab:['M-20 10 L18 -8','M-18 16 L20 -2'],whip:['M-22 0 Q-8 -18 4 0 T24 -2'],shove:['M-18 -6 H14','M-18 4 H16','M-18 14 H12']}[kind]||['M-14 -14 L14 14','M14 -14 L-14 14'];
    const col={sword:'#e9f1ff',stab:'#fff6d0',whip:'#f3ead2'}[kind]||'#fff';
    const p=part(x,y,'slash','<svg viewBox="-30 -30 60 60" width="'+60*s+'" height="'+60*s+'" style="margin:'+(-30*s)+'px 0 0 '+(-30*s)+'px;transform:scaleX('+(flip?-1:1)+')">'+paths.map(d=>'<path d="'+d+'" pathLength="1" stroke="#0009" stroke-width="7" fill="none" stroke-linecap="round"/><path d="'+d+'" pathLength="1" stroke="'+col+'" stroke-width="3.6" fill="none" stroke-linecap="round"/>').join('')+'</svg>');
    p.querySelectorAll('path').forEach((q,i)=>{q.style.strokeDasharray='1';q.animate([{strokeDashoffset:1},{strokeDashoffset:0,offset:.45},{strokeDashoffset:0}],{duration:F(300),delay:Math.floor(i/2)*45,fill:'both',easing:'ease-out'})});
    gone(p.animate([{opacity:1,transform:'scale(.85)'},{opacity:1,transform:'scale(1.05)',offset:.5},{opacity:0,transform:'scale(1.15)'}],{duration:F(420),easing:'ease-out'}),p)}
  // Something thrown or cast from one fighter to another (a slingshot pebble, a spark of magic, a healing orb)
  function shot(A,T,cls,dur){if(!anim)return;const [x1,y1]=at(A),[x2,y2]=at(T);const p=part(x1,y1,'shot '+cls);
    gone(p.animate([{transform:'translate(0,0) scale(.6)'},{transform:'translate('+(x2-x1)/2+'px,'+((y2-y1)/2-26)+'px) scale(1.1)',offset:.5},{transform:'translate('+(x2-x1)+'px,'+(y2-y1)+'px) scale(.8)'}],{duration:dur,easing:'linear'}),p)}
  // A stream of little drops flowing from one fighter to another (vampire drain, healing light)
  function stream(Src,T,colors,n,dur){if(!anim)return;const [x1,y1]=at(Src),[x2,y2]=at(T);
    for(let i=0;i<n;i++){const p=part(x1+(Math.random()-.5)*14,y1+(Math.random()-.5)*14,'drop');p.style.background=colors[i%colors.length];
      const bend=(Math.random()-.5)*50;gone(p.animate([{transform:'translate(0,0) scale(.5)',opacity:0},{transform:'translate('+((x2-x1)/2+bend)+'px,'+((y2-y1)/2-18)+'px) scale(1.2)',opacity:1,offset:.5},{transform:'translate('+(x2-x1)+'px,'+(y2-y1)+'px) scale(.4)',opacity:0}],{duration:dur,delay:i*dur/n*.6,easing:'ease-in-out',fill:'backwards'}),p)}}
  // Bandages winding round a fighter (Wrapster's wrap)
  function wrap(el){if(!anim)return;const [x,y,w]=at(el);for(let i=0;i<3;i++){const p=part(x,y-w*.15+i*w*.22,'band');p.style.width=w*1.1+'px';p.style.marginLeft=-w*.55+'px';
    gone(p.animate([{transform:'scaleX(0) rotate('+(i%2?-14:14)+'deg)',opacity:0},{transform:'scaleX(1.1) rotate('+(i%2?-8:8)+'deg)',opacity:1,offset:.35},{transform:'scaleX(1) rotate('+(i%2?-8:8)+'deg)',opacity:1,offset:.8},{opacity:0}],{duration:F(900),delay:i*80,easing:'ease-out',fill:'backwards'}),p)}}
  // A hay bale pops up in front of a Farmhand to soak up the hit
  function bale(el){if(!anim)return;const [x,y,w]=at(el);const p=part(x,y+w*.1,'bale','<svg viewBox="0 0 40 28" width="'+w*.8+'" height="'+w*.56+'"><rect x="2" y="3" width="36" height="22" rx="4" fill="#e8c46a" stroke="#1b1626" stroke-width="2.5"/><path d="M6 9h28M6 15h28M6 21h28" stroke="#b58a2c" stroke-width="1.6"/><path d="M14 3v22M26 3v22" stroke="#8a5a2b" stroke-width="2.4"/></svg>');
    p.style.marginLeft=-w*.4+'px';gone(p.animate([{transform:'translateY(18px) scale(.3)',opacity:0},{transform:'translateY(-6px) scale(1.15)',opacity:1,offset:.25},{transform:'translateY(0) scale(1)',offset:.4},{transform:'translateY(0) scale(1)',opacity:1,offset:.8},{transform:'translateY(4px) scale(.9)',opacity:0}],{duration:F(900)}),p);
    burst(x,y,{n:7,colors:['#ffe58a','#e8c46a','#fff'],spread:30,size:5,dur:F(420)})}
  // Knocked out: little stars spin round a townsperson's head; a zombie lets out a puff of green smoke
  function ko(el,side){if(!anim)return;const [x,y,w]=at(el);
    if(side==='f'){for(let i=0;i<3;i++){const p=part(x,y-w*.55,'dizzy','★');gone(p.animate(Array.from({length:9},(_,k)=>{const a=(k/8+i/3)*Math.PI*2;return{transform:'translate('+Math.cos(a)*w*.32+'px,'+Math.sin(a)*w*.1+'px)',opacity:k<7?1:0}}),{duration:F(1300),easing:'linear'}),p)}}
    else burst(x,y-w*.2,{n:9,colors:['#9be886','#7bd36b','#c9f2b8'],spread:w*.5,size:11,dur:F(900),grav:-30,up:14,cls:'soft'})}
  const shake=big=>{if(!anim)return;stage.classList.remove('shake','shake2');void stage.offsetWidth;stage.classList.add(big?'shake2':'shake')};
  const say=(text,cls)=>{if(!anim)return;const p=part(stage.clientWidth/2,stage.clientHeight*.42,'say '+(cls||''),text);gone(p.animate([{transform:'translate(-50%,-50%) scale(2.6)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.18},{transform:'translate(-50%,-50%) scale(1.05)',opacity:1,offset:.75},{transform:'translate(-50%,-50%) scale(1.4)',opacity:0}],{duration:F(1000),easing:'ease-out'}),p)};
  // ---- fighters ----
  const add=(u,i,side,drop)=>{
    const box=$(side==='m'?'mine':'foes');box.insertAdjacentHTML('beforeend',unitHTML(u,i,side));
    const el=box.lastChild;els[side][i]=el;shown[side][i]=u.max;
    if(drop&&anim){   // a summoned Guard Dog comes running in from the side of the field
      const from=el.offsetLeft<box.clientWidth/2?-1:1;
      el.animate([{transform:'translate3d('+from*220+'px,0,0)'},{transform:'translate3d('+from*30+'px,0,10px)',offset:.6},{transform:'translate3d(0,0,0)'}],{duration:F(520),easing:'ease-out'});
      A_(body(el),[{transform:'translateY(-4px)'},{transform:'none',offset:.3},{transform:'translateY(-3px)',offset:.6},{transform:'none'}],{duration:F(520),easing:'ease-in-out'});setTimeout(()=>dust(el,5),480)}
  };
  mine.forEach((u,i)=>add(u,i,'m'));foes.forEach((u,i)=>{if(!u.summoned)add(u,i,'f')});
  // Both sides march onto the field, then the fight is called
  if(anim){[['m',1],['f',-1]].forEach(([side,dir])=>els[side].forEach((el,i)=>{if(!el)return;
    el.animate([{transform:'translate3d(0,'+dir*70+'px,0)',opacity:0},{opacity:1,offset:.3},{transform:'translate3d(0,0,0)',opacity:1}],{duration:F(620),delay:i*70,easing:'cubic-bezier(.2,.8,.3,1)',fill:'backwards'});
    A_(body(el),[{transform:'translateY(0)'},{transform:'translateY(-6px)'},{transform:'translateY(0)'},{transform:'translateY(-6px)'},{transform:'translateY(0)'}],{duration:F(620),delay:i*70,easing:'ease-in-out'})}));
    setTimeout(()=>{if(!over){say('FIGHT!','fight');shake()}},F(640))}
  // A number or word pops up over a fighter's head
  const pop=(el,text,cls)=>{
    const sp=document.createElement('span');sp.className='dmg '+(cls||'');sp.textContent=text;el.querySelector('.fx').appendChild(sp);
    if(anim)sp.animate([{transform:'translate(-50%,8px) scale(.4)',opacity:0},{transform:'translate(-50%,-16px) scale(1.3)',opacity:1,offset:.22},{transform:'translate(-50%,-22px) scale(1)',opacity:1,offset:.6},{transform:'translate(-50%,-44px) scale(.9)',opacity:0}],{duration:F(850),easing:'ease-out'}).onfinish=()=>sp.remove();
    else setTimeout(()=>sp.remove(),800);
  };
  // The attacker winds up, crosses the field its own way, strikes, and goes back.  hitAt (0..1) is when the blow lands.
  const hitAt=.48;
  function attack(A,T,u,dur){
    if(!anim)return;const m=MOVES[u.k]||{move:'run'};
    setTimeout(()=>{if(!over)A.classList.add('atk')},dur*.22);setTimeout(()=>A.classList.remove('atk'),dur*.72);   // the sprite switches to its attack pose for the blow
    const ra=A.getBoundingClientRect(),rt=T.getBoundingClientRect(),dx=(rt.left-ra.left)*.72,dy=(rt.top-ra.top)*.72,dir=Math.sign(dx)||(A.classList.contains('foe')?1:-1),lean=dir*12;
    const tr=(f,z)=>'translate3d('+dx*f+'px,'+dy*f+'px,'+z+'px)';
    const legs={
      run:  [[0,0,0],[.12,-.08,0],[.24,.25,14],[.32,.5,2],[.40,.75,14],[hitAt,1,4],[.7,.45,18],[1,0,0]],
      lurch:[[0,0,0],[.14,-.05,0],[.26,.3,6],[.34,.42,0],[.42,.8,8],[hitAt,1,2],[.72,.5,10],[1,0,0]],
      dash: [[0,0,0],[.16,-.12,0],[.30,.7,6],[hitAt-.04,1.05,4],[hitAt,1,2],[.7,.4,8],[1,0,0]],
      leap: [[0,0,0],[.16,-.1,-2],[.30,.55,70],[.42,.92,40],[hitAt,1,0],[.72,.45,30],[1,0,0]],
      glide:[[0,0,0],[.12,-.05,10],[.32,.6,26],[hitAt,1,18],[.75,.4,24],[1,0,0]],
      pounce:[[0,0,0],[.15,-.1,0],[.32,.6,30],[hitAt,1,4],[.7,.4,14],[1,0,0]],
      spin: [[0,0,0],[.15,-.05,0],[.35,.7,10],[hitAt,1,4],[.72,.45,10],[1,0,0]],
      shoot:[[0,0,0],[.2,-.06,0],[.3,-.12,4],[hitAt,.02,0],[1,0,0]],   // stays put and fires
    }[m.move]||[];
    A.animate(legs.map(([o,f,z])=>({offset:o,transform:tr(f,z)})),{duration:dur,easing:'ease-in-out'});
    // the body (v35): crouch to wind up, hop and lunge into the blow, settle. Only slides and hops, never squash, stretch or tilt,
    // so every pixel stays square. A spin attack tumbles in quarter turns (a picture turned exactly 90° keeps square pixels).
    const T_=(x,y)=>'translate('+x+'px,'+y+'px)',Q=n=>'rotate('+n*dir*90+'deg)',STEP='steps(1,end)';
    const poses={
      leap:[{offset:0,transform:'none'},{offset:.16,transform:T_(0,4)},{offset:.3,transform:T_(0,-3)},{offset:hitAt,transform:T_(dir*3,3)},{offset:.62,transform:T_(0,1)},{offset:1,transform:'none'}],
      spin:[{offset:0,transform:'none',easing:STEP},{offset:.2,transform:Q(1),easing:STEP},{offset:.3,transform:Q(2),easing:STEP},{offset:.4,transform:Q(3),easing:STEP},{offset:hitAt,transform:Q(4),easing:STEP},{offset:1,transform:Q(4)}],
      glide:[{offset:0,transform:'none'},{offset:.2,transform:T_(0,-4)},{offset:.4,transform:T_(dir*2,-6)},{offset:hitAt,transform:T_(dir*5,-2)},{offset:.72,transform:T_(0,-3)},{offset:1,transform:'none'}],
      shoot:[{offset:0,transform:'none'},{offset:.2,transform:T_(0,2)},{offset:.3,transform:T_(-dir*2,0)},{offset:.34,transform:T_(-dir*5,-1)},{offset:.5,transform:'none'},{offset:1,transform:'none'}],
    }[m.move]||[{offset:0,transform:'none'},{offset:.12,transform:T_(-dir*2,3)},{offset:.3,transform:T_(0,-5)},{offset:.4,transform:T_(dir*2,-3)},{offset:hitAt,transform:T_(dir*5,1)},{offset:.62,transform:T_(dir,0)},{offset:1,transform:'none'}];
    A_(body(A),poses,{duration:dur,easing:'ease-in-out'});
    if(m.move==='dash')for(let g=1;g<=3;g++)setTimeout(()=>{if(over)return;const [x,y,w]=at(A);const ghost=part(x,y,'ghost',art(u.k));ghost.style.width=ghost.style.height=w+'px';ghost.style.marginLeft=-w/2+'px';ghost.style.marginTop=-w*.55+'px';
      gone(ghost.animate([{opacity:.5},{opacity:0}],{duration:F(260)}),ghost)},dur*(.18+g*.07));
    if(m.move==='leap'||m.move==='run'||m.move==='pounce')setTimeout(()=>{if(!over)dust(A,4)},dur*.14);
    if(m.move==='shoot')setTimeout(()=>{if(!over)shot(A,T,m.fx==='zap'?'zap':'pebble',dur*(hitAt-.3))},dur*.3);
  }
  // The target takes the blow: a white flash, knocked back away from the attacker, squashed, sparks fly
  function struck(A,T,u,t,crit,down){
    if(!anim)return;const m=MOVES[u.k]||{fx:'claw'};
    const ra=A.getBoundingClientRect(),rt=T.getBoundingClientRect(),vx=rt.left-ra.left,vy=rt.top-ra.top,len=Math.hypot(vx,vy)||1,kx=vx/len*(crit?20:11),ky=vy/len*(crit?20:11),flip=vx<0;
    const [x,y,w]=at(T);
    if(m.fx==='splat'){const r=document.createElement('span');r.className='ring wet';T.appendChild(r);setTimeout(()=>r.remove(),520);   // a wet slap: a splash of swamp water instead of claw marks
      burst(x,y,{n:crit?14:10,colors:['#8fd0ff','#d8f2ff','#4f8ab0'],spread:crit?46:32,size:6,dur:F(560),grav:34,up:8})}
    else slash(T,m.fx==='bite'?'claw':m.fx==='claw2'?'claw2':m.fx,flip,crit);
    if(m.fx==='slam'){const r=document.createElement('span');r.className='ring big';T.appendChild(r);setTimeout(()=>r.remove(),520);dust(T,8);shake(crit)}
    if(m.fx==='bonk')burst(x,y-w*.4,{n:5,colors:['#ffe58a'],spread:24,size:6,dur:F(500),up:8});
    burst(x,y,{n:crit?14:8,colors:t.side==='m'?['#9be886','#c9f2b8','#fff']:['#fff','#ffe58a','#ffb56a'],spread:crit?52:34,size:crit?8:6,dur:crit?650:480});
    if(crit){shake(true);say('CRITICAL!','crit')}
    A_(body(T),[{filter:'brightness(3.2) saturate(.2)',transform:'translate('+(flip?-3:3)+'px,1px)'},{filter:'none',transform:'translate('+(flip?2:-2)+'px,0)',offset:.45},{filter:'none',transform:'none'}],{duration:F(340),easing:'ease-out'});
    if(down){   // knocked clean off its feet: flies back, spins, and lands
      T.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d('+kx*2+'px,'+ky*2+'px,60px)',offset:.4},{transform:'translate3d('+kx*3+'px,'+ky*3+'px,0)',offset:.8},{transform:'translate3d('+kx*2.6+'px,'+ky*2.6+'px,8px)',offset:.9},{transform:'translate3d(0,0,0)'}],{duration:F(760),easing:'ease-out'});
      {const q=n=>({transform:'rotate('+Math.min(n,4)*(flip?-90:90)+'deg)',offset:Math.min(1,n*.2),easing:'steps(1,end)'});A_(body(T),[{transform:'none',offset:0,easing:'steps(1,end)'},q(1),q(2),q(3),q(4),q(5)],{duration:F(760)})}   // tumbles in quarter turns
      setTimeout(()=>{if(!over){dust(T,7);ko(T,t.side)}},F(600));
    }else T.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d('+kx+'px,'+ky+'px,6px)',offset:.25},{transform:'translate3d(0,0,0)'}],{duration:F(360),easing:'ease-out'});
  }
  // Bring every health bar up to date. Anyone whose health changed gets a number; anyone at zero ends up lying flat.
  const apply=(hp,crit,quiet)=>[['m',hp[0]],['f',hp[1]]].forEach(([side,arr])=>arr.forEach((v,i)=>{
    const u=list(side)[i];if(!els[side][i])add(u,i,side,!quiet);
    const el=els[side][i],was=shown[side][i];shown[side][i]=v;
    el.querySelector('.hp>div').style.width=Math.max(0,100*v/u.max)+'%';
    if(v<=0){if(quiet||!anim)el.classList.add('dead');else setTimeout(()=>el.classList.add('dead'),F(640))}
    if(quiet||v===was)return;
    if(v<was){if(v<=0&&was>0)fightSfx.die(u);else if(v>0)fightSfx.ouch(u)}   // v42: each fighter's own voice
    if(v<was&&anim){const r=document.createElement('span');r.className='ring'+(crit?' crit':'');el.appendChild(r);setTimeout(()=>r.remove(),480)}
    if(v<was)pop(el,String(v-was),crit?'crit':'');else{pop(el,'+'+(v-was),'heal');if(anim){const [x,y,w]=at(el);burst(x,y,{n:8,colors:['#9be886','#e6ffd9'],spread:w*.5,size:6,dur:F(800),grav:-34,up:20})}}
  }));
  const lines=[];let k=0,timer=0,over=false;
  const showLog=()=>{const l=$('log');l.innerHTML=lines.slice(-30).join('<br>');l.scrollTop=1e9};
  function finish(){
    if(over)return;over=true;clearTimeout(timer);battleSkip=null;
    fxl.innerHTML='';
    const from=k;while(k<result.steps.length)lines.push(result.steps[k++].text);
    const last=result.steps[result.steps.length-1];if(last){apply(last.hp,false,true);wallTo(last.w)}
    for(let j=from;j<result.steps.length;j++){const s=result.steps[j];if(s.kind==='wallfall')openHoles(s);else if(s.kind==='cross')goThru(els.m[s.a[1]],s.hole,0)}
    els.m.forEach(el=>ignite(el,false));   // the fight's over: fires out
    showLog();fighting=false;
    const winners=els[result.win?'m':'f'].filter(el=>el&&!el.classList.contains('dead'));
    winners.forEach(el=>el.classList.add('cheer'));
    if(anim&&winners.length){const sw=stage.clientWidth;for(let i=0;i<3;i++)setTimeout(()=>burst(sw*(.25+.25*i),stage.clientHeight*.3,{n:14,colors:result.win?['#ffcf4a','#7bd36b','#fff','#a06ac8']:['#ff6b6b','#ffcf4a','#fff'],spread:70,size:7,dur:F(1100),grav:60,up:30}),i*160)}
    onDone(m=>{lines.push(m);showLog()},(html,win)=>{const r=$('result');r.innerHTML='<div class="card '+(win?'win':'lose')+'">'+html+'</div>';r.className='show'});
    $('battleDone').style.display='';$('skipBtn').style.display='none';$('speedBtn').style.display='none';
  }
  function step(){
    if(over)return;
    if(k>=result.steps.length)return finish();
    const st=result.steps[k++],d=stepTime();lines.push(st.text);showLog();
    const A=st.a&&els[st.a[0]][st.a[1]],T=st.t&&els[st.t[0]][st.t[1]],crit=/critical/.test(st.text);
    const au=st.a&&list(st.a[0])[st.a[1]],tu=st.t&&list(st.t[0])[st.t[1]];
    if(st.ign&&T)setTimeout(()=>{if(!over)ignite(T,true)},d*.55);   // a torch mob's hit sets the zombie on fire
    if(st.fizz&&T)setTimeout(()=>{if(over)return;const r=at(T);burst(r[0],r[1]-r[2]*.2,{n:7,colors:['#e8eef4','#b9c6d2','#ffffff'],spread:20,size:7,dur:F(700),grav:-50,up:24,cls:'soft'});pop(T,'Fizz!','txt')},d*.55);   // too soggy to burn: just steam
    if(st.kind==='burn'&&A){   // a burning zombie takes its fire damage at the start of its turn
      fightSfx.burn();
      if(anim){const r=at(A);burst(r[0],r[1]-r[2]*.1,{n:8,colors:['#ffc23a','#f0602a','#fff4c2'],spread:26,size:6,dur:F(620),grav:-60,up:30,cls:'soft'})}
      A_(body(A),[{transform:'none'},{transform:'translateX(-2px)'},{transform:'translateX(2px)'},{transform:'none'}],{duration:d*.5,easing:'ease-in-out'});
      timer=setTimeout(()=>{if(over)return;apply(st.hp,false);if(!st.left)ignite(A,false);timer=setTimeout(step,d*.45)},d*.35);
    }else if(st.kind==='douse'&&A&&T){   // a Bogsoak sloshes swamp water over a burning squadmate
      A_(A,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,0,18px)',offset:.4},{transform:'translate3d(0,0,0)'}],{duration:d*.6,easing:'ease-out'});
      shot(A,T,'water',d*.45);
      timer=setTimeout(()=>{if(over)return;const r=at(T);burst(r[0],r[1],{n:10,colors:['#8fd0ff','#d8f2ff','#4f8ab0'],spread:30,size:6,dur:F(560),grav:34,up:6});
        ignite(T,false);pop(T,'Doused!','txt');fightSfx.douse();apply(st.hp,false);timer=setTimeout(step,d*.5)},d*.45);
    }else if(st.kind==='hit'&&A&&T){
      const dur=d*1.05,down=st.hp[st.t[0]==='m'?0:1][st.t[1]]<=0;
      attack(A,T,au,dur);
      timer=setTimeout(()=>{if(over)return;
        struck(A,T,au,tu,crit,down);fightSfx.impact(au,tu,crit);apply(st.hp,crit);
        if(/wraps them up/.test(st.text))wrap(T);
        if(/drains/.test(st.text))setTimeout(()=>{if(!over)stream(T,A,['#ff4d6d','#c2185b','#ff8fa3'],9,420)},F(120));
        timer=setTimeout(step,d*.62)},dur*hitAt);
    }else if(st.kind==='wall'&&A){   // a Lugnut charges the wall: it cracks, chips fly, he hurts himself
      const dur=d*1.05,ar=A.getBoundingClientRect(),wr=wl.getBoundingClientRect(),sr=stage.getBoundingClientRect();
      const dy=(wr.top+wr.height*.5)-(ar.top+ar.height*.3),x=ar.left+ar.width/2-sr.left,y=wr.top+wr.height*.45-sr.top;
      setTimeout(()=>{if(!over)A.classList.add('atk')},dur*.22);setTimeout(()=>A.classList.remove('atk'),dur*.72);
      A_(A,[{transform:'translate(0,0)'},{transform:'translate(0,6px)',offset:.15},{transform:'translate(0,'+dy*.82+'px)',offset:.45},{transform:'translate(0,'+dy*.7+'px)',offset:.6},{transform:'translate(0,0)'}],{duration:dur,easing:'ease-in-out'});
      timer=setTimeout(()=>{if(over)return;
        wallTo(st.w);shake(false);sfx.hit();
        if(anim){burst(x,y,{n:10,colors:['#9a96a8','#6f6c88','#d8d4e8'],spread:44,size:8,dur:F(620),grav:34,up:12,cls:'soft'});
          const n=part(x,y-14,'wallnum','-'+st.wd);gone(n.animate([{transform:'translate(-50%,-50%)',opacity:1},{transform:'translate(-50%,-150%)',opacity:1,offset:.6},{transform:'translate(-50%,-200%)',opacity:0}],{duration:F(800),easing:'ease-out'}),n)}
        apply(st.hp,false);timer=setTimeout(step,d*.62)},dur*.45);
    }else if(st.kind==='wallfall'){   // two or more Lugnuts in one round: the wall breaks open where they hit
      wallTo(st.w);const before=holeAt.length;openHoles(st);shake(true);say('WALL BREACHED!','crit');
      if(anim){const wr=wl.getBoundingClientRect(),sr=stage.getBoundingClientRect();holeAt.slice(before).forEach(k=>burst(wr.left-sr.left+k*SEG+SEG/2,wr.top-sr.top+wr.height*.4,{n:12,colors:['#9a96a8','#6f6c88','#b9a98c'],spread:44,size:9,dur:F(800),grav:50,up:20,cls:'soft'}))}
      timer=setTimeout(step,d*1.2);
    }else if(st.kind==='cross'&&A){   // one zombie through a hole
      const dur=d*1.15;goThru(A,st.hole,dur);A_(body(A),[{transform:'none'},{transform:'translateY(-4px)',offset:.2},{transform:'none',offset:.4},{transform:'translateY(-4px)',offset:.6},{transform:'none',offset:.8},{transform:'translateY(-3px)'}],{duration:dur,easing:'ease-in-out'});
      timer=setTimeout(()=>{if(over)return;pop(A,'Through!','txt');apply(st.hp,false);timer=setTimeout(step,d*.3)},dur);
    }else if(st.kind==='patch'){   // the townsfolk patch the wall between rounds
      wallTo(st.w);
      if(anim){const wr=wl.getBoundingClientRect(),sr=stage.getBoundingClientRect(),n=part(wr.left-sr.left+wr.width*.5,wr.top-sr.top,'wallnum','Patched!');gone(n.animate([{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.7},{opacity:0}],{duration:F(900)}),n)}
      timer=setTimeout(step,d*.6);
    }else if(st.kind==='block'&&A&&T){
      const dur=d*1.05;attack(A,T,au,dur);
      timer=setTimeout(()=>{if(over)return;bale(T);pop(T,'Blocked!','txt');sfx.hit();
        A_(A,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,0,18px)',offset:.4},{transform:'translate3d(0,0,0)'}],{duration:F(300)});apply(st.hp,false);timer=setTimeout(step,d*.62)},dur*hitAt);
    }else if(st.kind==='splash'&&A&&T){   // a cloud of spores drifts over from the last hit
      stream(A,T,['#f3d38a','#d8a46a','#fff3b8'],10,d*.45);
      timer=setTimeout(()=>{if(over)return;struck(A,T,{k:'spore'},list(st.t[0])[st.t[1]],false,st.hp[st.t[0]==='m'?0:1][st.t[1]]<=0);if(SFX_ON())puff(AC.currentTime+.01,.04);apply(st.hp,false);timer=setTimeout(step,d*.5)},d*.45);
    }else if(st.kind==='heal'&&A&&T){
      A_(A,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,0,22px)',offset:.4},{transform:'translate3d(0,0,0)'}],{duration:d*.7});
      A_(body(A),[{transform:'none'},{transform:'translateY(-6px)',offset:.35},{transform:'none'}],{duration:d*.7,easing:'ease-in-out'});
      if(A!==T)shot(A,T,'heal',d*.5);   // Photosynthesis heals itself, so there's nothing to throw
      timer=setTimeout(()=>{if(over)return;apply(st.hp,false);timer=setTimeout(step,d*.55)},d*.5);
    }else{
      if(A&&st.kind==='stun'){pop(A,'Wrapped!','txt');A_(body(A),[{transform:'none'},{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(-2px)'},{transform:'none'}],{duration:d*.8,easing:'ease-in-out'});wrap(A)}
      else if(A&&/rallying cry/.test(st.text)){els[st.a[0]].forEach(el=>{if(el&&!el.classList.contains('dead')){A_(el,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,0,20px)',offset:.4},{transform:'translate3d(0,0,0)'}],{duration:F(420)});pop(el,'+1','txt');if(anim){const [x,y]=at(el);burst(x,y,{n:5,colors:['#ffcf4a'],spread:20,size:5,dur:F(500),up:10})}}})}
      else if(A&&/steps in front/.test(st.text)){A_(A,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,0,24px)',offset:.4},{transform:'translate3d(0,0,0)'}],{duration:F(340)});pop(A,'Bodyguard!','txt')}
      else if(A)A_(A,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,0,22px)'},{transform:'translate3d(0,0,0)'}],{duration:F(300),easing:'ease-out'});
      apply(st.hp,false);timer=setTimeout(step,d*.8);
    }
  }
  battleSkip=finish;
  if(S.skipFights){timer=setTimeout(finish,60);return}   // the player chose to skip every fight (gear menu): straight to the result
  timer=setTimeout(step,anim?1500:80);   // time for the armies to march in and the fight to be called
}
// ---- Loot chest: every raid victory drops one. The prize is added at once; tapping the chest just reveals it. ----
let chestPrize=null;
function rollChest(L,ti){
  const r=Math.random(),open=FEEDS.filter(f=>S.level>=f.lvl&&!f.season);let p;
  if(r<.05)p={gold:true,coins:L.coins,bones:2,txt:'Golden chest! +'+L.coins+' coins and +2 bones'};
  else if(r<.45){const c=Math.max(5,Math.round(L.coins*(.3+Math.random()*.3)));p={coins:c,txt:'+'+c+' coins'}}
  else if(r<.7||!open.length){const b=1+(Math.random()<.4?1:0);p={bones:b,txt:'+'+b+' bone'+(b>1?'s':'')}}
  else{const f=pick(open);p={bag:f.id,txt:'A free bag of '+f.name}}
  if(p.coins)S.coins+=p.coins;if(p.bones)S.bones+=p.bones;if(p.bag)S.bags[p.bag]=bags(p.bag)+1;S.stats.chests++;
  chestPrize=p;return p;
}
const chestHTML = p => '<button class="chest'+(p.gold?' gold':'')+'" id="chestBtn" onclick="openChest()" aria-label="Open the loot chest"><span class="lid">'+art('chest')+'</span><span class="cl">Loot chest · tap to open</span></button><div id="chestOut" aria-live="polite"></div>';
function openChest(){
  const b=$('chestBtn'),p=chestPrize;if(!b||!p||b.classList.contains('open'))return;
  b.classList.add('open');sfx.raise();buzz([20,30,40]);
  const icon=p.bag||(p.bones&&!p.coins?'bone':'coin');
  const reveal=()=>{$('chestOut').innerHTML='<div class="prize'+(p.gold?' gold':'')+'">'+mi(icon)+' '+p.txt+'</div>';if(p.coins)coinsFrom(b,p.gold?6:3);sfx.win();hud()};
  if(motionOK()){b.querySelector('.lid').animate([{transform:'none'},{transform:'translateX(-3px)',offset:.15},{transform:'translateX(3px)',offset:.3},{transform:'translateX(-2px)',offset:.45},{transform:'translateY(-14px)',offset:.7},{transform:'translateY(-4px)'}],{duration:700,easing:'ease-out',fill:'forwards'}).onfinish=reveal}
  else reveal();
}
function raid(ti){
  const t=town(ti);const squad=S.horde.filter(z=>squadSel.includes(z.id));if(!squad.length||rebuilding(ti))return;
  closeSheet();S.stats.raids++;
  view='raid';setView();
  const mine=squad.map(makeZ),foes=townFoes(ti);
  const res=simulate(mine,foes,townWall(ti));
  playBattle('Raiding '+t.name,mine,foes,res,(log,banner)=>{
    const {lost,crawled}=settleLosses(mine);let card;
    if(res.win){const L=loot(t,ti);S.coins+=L.coins;S.bones+=L.bones;gainXP(L.xp);S.beaten[ti]=wins(ti)+1;S.stats.wins++;S.rebuild[ti]=Date.now()+REBUILD(ti)*60e3;
      log('<b style="color:var(--green)">Victory! +'+L.coins+' coins, +'+L.bones+' bones, +'+L.xp+' XP</b>');log(t.name+' will rebuild stronger, in '+fmt(REBUILD(ti)*60)+'.');toast(t.name+' has been overrun!');sfx.win();buzz([30,50,30]);
      card='<h2>Victory!</h2><div class="loot"><span class="chip">'+mi('coin')+'+'+L.coins+'</span><span class="chip">'+mi('bone')+'+'+L.bones+'</span><span class="chip">'+mi('star')+'+'+L.xp+' XP</span></div>';
      const up=promote(mine);up.forEach(z=>log(mi('star')+' <b style="color:var(--gold)">'+z.n+'</b> earned a veteran star ('+'★'.repeat(z.v)+')'));
      if(up.length)card+='<p>'+mi('star')+' Veteran star'+(up.length>1?'s':'')+' for '+up.map(z=>z.n).join(', ')+'</p>';
      card+=chestHTML(rollChest(L,ti));}
    else{log('<b style="color:var(--red)">The townsfolk held them off…</b>');sfx.lose();
      card='<h2>Driven off</h2><p>The townsfolk held the line. Raise a stronger squad and try again.</p>'}
    if(lost)log(lost+' zombie'+(lost>1?'s':'')+' fell for good.');
    if(crawled)log(crawled+' fallen zombie'+(crawled>1?'s':'')+' crawled back home.');
    const tail=[lost?lost+' zombie'+(lost>1?'s':'')+' fell for good':'',crawled?crawled+' crawled back home':''].filter(Boolean).join(' · ');
    banner(card+(tail?'<p>'+tail+'</p>':''),res.win);
    if(res.win)coinsFrom($('result'),4);
    save();hud();
  },false,ti);
}
$('skipBtn').onclick=()=>{battleSkip&&battleSkip()};
$('speedBtn').onclick=e=>{S.speed=SPEEDS[(SPEEDS.indexOf(S.speed)+1)%SPEEDS.length];S.fast=S.speed>1;save();e.currentTarget.textContent='Speed ×'+S.speed};   // ×1 → ×2 → ×4 → ×1
function closeBattle(){battleOpen=false;const go=afterBattle;afterBattle=null;return go}
$('battleDone').onclick=()=>{const go=closeBattle();if(go){view=go;setView()}refresh()};

// ================= Torch mobs (towns fight back) =================
const mobUnlocked = () => Object.keys(S.beaten).length>0;
function scheduleMob(from=Date.now()){S.nextMob=from+(7+Math.random()*5)*60000;mobWaited=false;save()}
function mobForce(){
  const L=S.level,n=Math.min(2+Math.floor(L/2.5),7);
  const pool=['farmer','farmhand','dog'].concat(L>=4?['constable']:[],L>=6?['guard','sheriff']:[],L>=9?['knight']:[]);
  const base={farmer:[2,11],farmhand:[3,13],dog:[3,10],constable:[4,18],guard:[6,26],sheriff:[6,22],knight:[9,40]};
  const m=MOB_POWER[Math.min(L,MOB_POWER.length-1)];
  return Array.from({length:n},()=>{const k=pick(pool);return [k,base[k][0]*MOB_ATK,base[k][1],m,'torch']});
}
function mobRow(){
  if(!mobUnlocked())return '';
  if(!S.nextMob)scheduleMob();
  const left=(S.nextMob-Date.now())/1000;
  return '<div class="row" style="background:#4a1f2466"><div class="em">'+art('torch')+'</div><div class="info"><b>Torch mob</b>The towns you raid will send angry mobs to your graveyard. Your best '+squadCap()+' defenders stand guard.'+bogNote()+' Their torches set zombies on fire, and few who fall crawl back. Lose, and the mob wrecks graves (you pay to repair them) and steals coins.<br>Next mob in about <b style="color:var(--ink)">'+fmt(left)+'</b></div></div>';
}
function mobTick(){
  if(!mobUnlocked()){$('mobBanner').style.display='none';$('nbRaid').hidden=true;return}
  if(!S.nextMob)scheduleMob();
  const left=(S.nextMob-Date.now())/1000;
  const soon=left<180;
  $('mobBanner').style.display=soon?'flex':'none';$('nbRaid').hidden=!soon;if(view==='farm')renderOrdersCard();
  if(soon)$('mobTxt').innerHTML='<b style="color:#fff">A torch mob is coming in '+clock(left)+'!</b><span class="more"><br>Your best '+squadCap()+' defenders will stand guard. Defenders: power '+Math.round(power(defenders(squadCap())))+'.'+bogNote()+'</span>';
  if(left>0||!started)return;
  // The mob waits while a battle, a result card or a pop-up is on screen. If it turned up while you were
  // playing and had to wait, it is still fought on screen, not handed over as an "away" report.
  if(fighting||battleOpen||tourOn()||$('sheet').classList.contains('show')){if(left>-10)mobWaited=true;return}
  const away=left<-10&&!mobWaited;mobWaited=false;resolveMob(away);
}
let mobWaited=false;
// When a mob arrives while you're playing, you watch your defenders fight it at the gate.
// If it came while the game was closed, you just get the report.
let afterBattle=null;
function resolveMob(away){
  const force=mobForce();
  const def=defenders(squadCap());
  const bell=1+.06*bLvl('bell'),mine=def.map(makeZ).map(u=>Object.assign(u,{atk:u.atk*bell,hp:Math.round(u.hp*bell),max:Math.round(u.max*bell)})),foes=force.map((f,i)=>makeFoe(f,i,f[3]));   // the Bell Tower: defenders fight harder
  const res=def.length?simulate(mine,foes):{win:false,steps:[]};
  const settle=()=>{
    const {lost,crawled}=settleLosses(mine,MOB_CRAWL);const o={win:res.win,lost,crawled,any:def.length>0};   // burned defenders rarely make it back
    if(res.win){o.bones=1+Math.floor(S.level/3);o.coins=10*S.level;S.bones+=o.bones;S.coins+=o.coins;S.stats.mobWins++;gainXP(5*S.level);sfx.win();o.up=promote(mine)}
    else{
      // the mob wrecks graves: the tougher the mob, the more (1 to 4). Capsaicin: it won't touch a Ghost Pepper
      const victims=shuffle(S.plots.map((p,i)=>p&&!p.ruin&&p.seed!=='pepper'?i:-1).filter(i=>i>=0)).slice(0,ruinCount(force.length));
      victims.forEach(i=>S.plots[i]={ruin:1});o.ruined=victims.length;o.fix=RUIN_COST();o.peppers=S.plots.filter(q=>q&&q.seed==='pepper').length;
      o.stolen=Math.round(Math.min(S.coins*.1,60*S.level)*(bLvl('bell')>=5?.5:1));S.coins-=o.stolen;S.stats.mobLosses++;sfx.lose();
    }
    scheduleMob(res.win?Date.now():Date.now()+MOB_REST*60000);save();buzz([60,40,60]);return o;   // after a win the townsfolk go home to celebrate
  };
  const story=o=>(o.win?'<p><b style="color:var(--green)">Your horde drove the mob off!</b> You scavenged '+o.coins+' coins and '+o.bones+' bones.</p>'
      :'<p><b style="color:var(--red)">'+(o.any?'The mob broke through!':'No zombies were home to stop the mob!')+'</b> They wrecked '+o.ruined+' grave'+(o.ruined===1?'':'s')+' and made off with '+o.stolen+' coins. Tap a wrecked grave to repair it ('+o.fix+' coins each).'+(o.peppers?' Your Ghost Pepper'+(o.peppers>1?'s were':' was')+' too hot to touch.':'')+'</p>')+
    (o.up&&o.up.length?'<p>'+mi('star')+' Veteran star'+(o.up.length>1?'s':'')+' for '+o.up.map(z=>z.n).join(', ')+'</p>':'')+
    (o.lost?'<p>'+o.lost+' defender'+(o.lost>1?'s':'')+' burned up for good'+(o.crawled?', and '+o.crawled+' crawled back':'')+'.</p>':o.crawled?'<p>'+o.crawled+' fallen defender'+(o.crawled>1?'s':'')+' crawled back home.</p>':'');
  if(away||!def.length){
    const o=settle();refresh();
    return openSheet('<h3>'+mi('torch')+(away?'A mob came while you were away':'The torch mob is here!')+'</h3><div class="sumrow">'+foes.map(f=>'<div class="s">'+art(f.k)+'</div>').join('')+'</div>'+story(o)+
      '<p style="font-size:12px">Tip: keep a strong horde at home, and use mutants and tough zombies to hold the line.</p><button class="gold" style="width:100%" onclick="closeSheet()">OK</button>',true);
  }
  afterBattle=view;view='raid';setView();toast('A torch mob is at the gate!');
  playBattle('Torch mob at the gate!',mine,foes,res,(log,banner)=>{
    const o=settle();
    log(o.win?'<b style="color:var(--green)">The mob ran for it! +'+o.coins+' coins, +'+o.bones+' bones</b>':'<b style="color:var(--red)">The mob broke through…</b>');
    banner((o.win?'<h2>Mob driven off!</h2><div class="loot"><span class="chip">'+mi('coin')+'+'+o.coins+'</span><span class="chip">'+mi('bone')+'+'+o.bones+'</span></div>':'<h2>The mob broke through</h2>')+story(o).replace(/^<p>.*?<\/b>/,'<p>'),o.win);
    if(o.win)coinsFrom($('result'),3);
    hud();$('battleDone').textContent='Back to the graveyard';
  },true);
}

// ================= Menu, backup =================
$('menuBtn').onclick=()=>{
  const st=S.stats;
  openSheet('<h3>'+mi('gear')+'Menu</h3>'+
    '<div class="stats"><div><b>'+st.harvests+'</b>crops harvested</div><div><b>'+st.raised+'</b>zombies raised</div><div><b>'+st.wins+' / '+st.raids+'</b>raids won</div><div><b>'+st.mobWins+' / '+(st.mobWins+st.mobLosses)+'</b>mobs repelled</div></div>'+
    '<h4>Sound</h4>'+soundUI()+
    '<h4>Move your graveyard to another device</h4><p style="margin:4px 0">Copy your save code, then paste it into the game on your other phone.</p>'+
    '<div class="toolbar" style="margin-top:4px"><button id="exportBtn">Copy save code</button><button id="importBtn">Load a save code</button></div><div id="saveArea"></div>'+
    '<h4>Fights</h4><button style="width:100%" id="skipFightsBtn"></button>'+
    '<h4>Help</h4><div class="toolbar" style="margin-top:4px"><button id="howBtn">How to play</button><button id="tourBtn">Walkthrough</button></div>'+
    '<h4>Install on your phone</h4><p><b style="color:var(--ink)">iPhone:</b> open in Safari → Share → Add to Home Screen.<br><b style="color:var(--ink)">Android:</b> open in Chrome → ⋮ menu → Install app.</p>'+
    '<button style="width:100%;margin-bottom:8px" id="titleBtn">Back to the title screen</button>'+
    '<button class="danger" style="width:100%" id="resetBtn">Start a new graveyard</button>'+
    '<button style="width:100%;margin-top:8px" onclick="closeSheet()">Close</button>');
  bindSound($('sheetBody'));
  $('titleBtn').onclick=()=>{closeSheet();showTitle()};
  $('howBtn').onclick=()=>{openSheet('<h3>'+mi('hand')+'How to play</h3>'+howtoHTML()+'<div class="toolbar"><button onclick="startTour()">Show me the walkthrough</button><button class="gold" onclick="closeSheet()">Got it</button></div>');const sb=$('sheetBody');sb.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(()=>sb.scrollTo({top:0,behavior:'instant'}))};   // start the guide at the top, not where the menu was scrolled to
  $('tourBtn').onclick=startTour;
  const sfLabel=()=>{$('skipFightsBtn').textContent=S.skipFights?'Fights: skip to the result (tap to watch them)':'Fights: watch them (tap to always skip)'};sfLabel();
  $('skipFightsBtn').onclick=()=>{S.skipFights=!S.skipFights;save();sfLabel()};
  $('exportBtn').onclick=()=>copySaveCode($('saveArea'));
  $('importBtn').onclick=()=>{
    $('saveArea').innerHTML='<textarea id="loadCode" placeholder="Paste your save code here"></textarea><button class="gold" style="width:100%;margin-top:6px" id="loadGo">Load this graveyard (replaces this one)</button>';
    $('loadGo').onclick=()=>{
      try{const raw=$('loadCode').value.trim();if(!raw.startsWith('GA1:'))throw 0;
        const d=JSON.parse(decodeURIComponent(escape(atob(raw.slice(4)))));if(!d||!Array.isArray(d.plots)||typeof d.coins!=='number')throw 0;
        localStorage.setItem(KEY,JSON.stringify(d));location.reload();
      }catch(e){toast("That save code didn't work. Check that you copied all of it.")}
    };
  };
  $('resetBtn').onclick=e=>{const b=e.currentTarget;if(b.dataset.sure){S=freshKeepingSettings();S.seen=1;S.lastDay=today();save();closeSheet();refresh();toast('A fresh plot of land awaits.')}else{b.dataset.sure=1;b.textContent='Tap again to erase everything'}};
};

// ================= Nav / loop =================
let view='farm';
function setView(){document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x.dataset.v===view));document.querySelectorAll('.view').forEach(v=>v.classList.toggle('show',v.id==='v-'+view))}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{if(fighting)return toast('Battle in progress!');closeBattle();view=b.dataset.v;setView();refresh()});
function refresh(){hud();if(view==='farm'){renderGoal();renderField();renderBuilds();renderOrdersCard()}if(view==='horde')renderHorde();if(view==='raid')renderRaid();if(view==='market')renderMarket();mobTick()}
setInterval(()=>{critTick();if(orderTick())save();if(document.hidden)return;if(view==='farm'){renderField();renderGoal();renderBuilds();renderOrdersCard()}mobTick()},500);
setInterval(()=>{if(!document.hidden&&view==='raid'&&!fighting&&!battleOpen&&!$('sheet').classList.contains('show'))renderRaid()},5000);
// Past midnight with the game open: a new streak step and new jobs
setInterval(()=>{if(!document.hidden&&newDay()){hud();if(view==='market'&&!$('sheet').classList.contains('show'))renderMarket();toast('A new day: fresh jobs and your next streak reward are in the Market')}},30000);

// ================= Title screen, welcome, daily bonus, away summary =================
// ================= How to play, and the walkthrough =================
const INTRO='<p>Grow spooky crops to earn coins — but harvest them before they wither. Plant zombie seeds to raise a horde, pick your best squad, and raid nearby towns for coins, bones and XP.</p><p>Careful: towns you raid will send torch mobs back at your graveyard. Keep a strong horde at home!</p>';
const pct = x => Math.round((x-1)*100)+'%';
// The full guide: tap a heading to open it. Numbers come from the game's own settings, so they stay right when the rules change.
function howtoHTML(){
  const sec=(icon,title,body,open)=>'<details class="howto"'+(open?' open':'')+'><summary>'+mi(icon)+title+'</summary>'+body+'</details>';
  const crops=SEEDS.filter(s=>s.type==='crop'),zoms=SEEDS.filter(s=>s.type==='zom');
  return '<div class="howtos">'+INTRO+
  sec('sprout','Planting and harvesting',
    '<p>Tap an open grave (<b>+</b>) to plant. <b>Crops</b> sell for coins; <b>zombie seeds</b> rise as zombies for your horde. The seed list shows how long each one takes, what it costs and what it earns. New seeds unlock as you level up.</p>'+
    '<p>A bar and timer show how each grave is coming along. When a crop is ripe, tap it (or tap <b>Harvest all</b>) before it withers. Ripe crops flash red when time is almost up, and a withered crop earns nothing.</p>'+
    '<p><b>Quick crops and slow crops.</b> Ghost Carrots and Moon Corn grow in a minute or less and pay the most per minute if you keep tapping. Bigger crops take minutes to hours but pay far more per harvest and stay ripe much longer (3 times as long as they took to grow), so plant them before you put the phone down and harvest when you come back.</p>'+
    '<p>You start with 8 graves. Tap the grave with the lock to buy the next one. To see your crops up close, pinch, roll the mouse wheel or tap the magnifiers, then drag to look around.</p>'+
    '<p><b>Critters!</b> From level '+CRIT.lvl+', Grave Rats and Rot Beetles sometimes scurry in while you\'re looking at your graveyard. <b>Tap one to squash it</b> (+'+CRIT.coins+' coins). Squash it fast: once it reaches a crop, it takes about '+Math.round(CRIT.eat)+' seconds to work up to a bite, and <b>one bite eats the whole crop</b>, leaving the grave empty. They only come while you\'re watching, so nothing gets eaten while you\'re away. Rats won\'t touch a Ghost Pepper, and a beetle that goes for a Venus Snaptrap gets snapped up.</p>',true)+
  sec('drop','Water, soil feeds and the moon',
    '<p><b>Water:</b> tap a growing grave once to water it, and it grows '+pct(WATER)+' faster. The watering-can button tends every grave at once.</p>'+
    '<p><b>Soil feeds</b> (from level 2) are bought in the Market and used from the same Tend sheet, one per planting:</p><ul>'+
    FEEDS.map(f=>'<li><b>'+f.name+'</b> (level '+f.lvl+'): '+f.fx+'</li>').join('')+'</ul>'+
    '<p><b>Well tended:</b> a grave that is watered <i>and</i> fed gives '+pct(COMBO_XP)+' more XP. <b>Compost:</b> every '+COMPOST_PER_BAG+' withered crops you clear make a free bag of Worm Castings. <b>Full moon:</b> on real full-moon nights a moon shows at the top, and anything planted then grows '+pct(MOON_SPEED)+' faster.</p>')+
  sec('corn','Every crop has a garden trait',
    '<p>Each crop works like the real plant it is based on:</p><ul>'+crops.map(s=>'<li><b>'+s.name+'</b> (level '+s.lvl+') · <i>'+s.trait+':</i> '+s.traitTxt+'</li>').join('')+'</ul>')+
  sec('shamb','Zombies and your horde',
    '<p>Harvest a zombie seed and a zombie rises with its own name. Your horde holds 6 + your level (up to level 14), plus 2 for each Crypt level ('+hordeCap()+' right now). 1 in '+Math.round(1/MUTANT)+' rises as a <b>mutant</b> with 50% more attack and health. Bone Meal, Worm Castings, Moonlit Mulch and Bat Guano change how zombies rise too.</p>'+
    '<p>Every zombie still standing after a won fight earns a <b>star</b> (+'+Math.round(STAR_BOOST*100)+'% attack and health, up to '+STAR_MAX+'). In the Horde tab, <b>Mutation Serum</b> ('+SERUM_COST+' bones) turns a random zombie into a mutant, and you can <b>release</b> a zombie for coins to make room.</p><ul>'+
    zoms.map(s=>'<li><b>'+s.name+'</b> (level '+s.lvl+') · <i>'+s.abName+':</i> '+s.abTxt+'</li>').join('')+'</ul>')+
  sec('swords','Raiding towns',
    '<p>In the Raid tab, choose a town, pick a squad (up to 3 + half your level, at most 8: '+squadCap()+' right now) and check the odds: <b>Easy</b>, <b>Fair</b>, <b>Risky</b> or <b>Deadly</b> (the game plays quick practice fights with that squad to work them out). Win for coins, bones, XP and a loot chest.</p>'+
    '<p><b>Town walls.</b> Every town hides behind a wall. While it stands, your zombies only do <b>half damage</b> to the townsfolk. <b>Lugnuts</b> slam the wall every turn and get hurt each time. The townsfolk patch it back up between rounds, so one Lugnut can never break it alone; <b>two or more</b> hitting it in the same round wear it down until it breaks open in <b>holes</b> where they hit: two Lugnuts knock one hole, and every extra Lugnut one more (3 Lugnuts, 2 holes). Zombies squeeze through <b>one at a time</b>: each hole lets one zombie through per round. A zombie that\'s through hits in full; the rest still hit from behind the wall at half damage.</p>'+
    '<p>Zombies who fall in a raid are lost, though 1 in '+Math.round(1/CRAWL_HOME)+' crawls home. Overrunning a town unlocks the next one. A town you overrun takes time to <b>rebuild</b> (from '+REBUILD(0)+' minutes for Pickleton to about '+Math.round(REBUILD(6)/60*10)/10+' hours for The Capital) before you can raid it again, and it comes back a little stronger and pays a bit less.</p>'+
    '<p><b>Endless conquest.</b> Past The Capital the map keeps going: region after region of new towns, each '+Math.round((CONQ.grow-1)*100)+'% tougher than the last and paying more, with a lord\'s keep at the end of every region. Train your zombies, grow your horde and build up your graveyard to push further. During a fight, tap Speed for ×2 or ×4, or skip straight to the result. To skip every fight, change <b>Fights</b> in the gear menu.</p>')+
  sec('torch','Torch mobs',
    '<p>Once you overrun your first town, angry townsfolk come for your graveyard every 7 to 12 minutes, even while the game is closed. A warning shows when one is on the way. Your strongest zombies defend automatically, and a <b>Bell Tower</b> makes them fight harder.</p>'+
    '<p><b>They bring fire.</b> Every hit from a torch sets the zombie on fire: it burns for '+Math.round(BURN*100)+'% of its health at the start of each of its next '+BURN_TURNS+' turns, and another hit lights it again. Zombies who fall to a mob are burned, so only 1 in '+Math.round(1/MOB_CRAWL)+' crawls back. Keep the horde big enough to take the losses.</p>'+
    '<p><b>Fight fire with water.</b> From level '+seed('bog').lvl+' you can grow <b>Bogsoaks</b>. They\'re soaked through, so torches can\'t light them, and at the start of each turn a Bogsoak puts out the fire on one burning squadmate. When your graveyard picks its defenders, a Bogsoak counts as '+Math.round((DEF_FIRE-1)*100)+'% stronger than it would in a raid.</p>'+
    '<p><b>Win:</b> coins, bones and XP. <b>Lose:</b> they steal 10% of your coins (at most '+60*S.level+' at your level) and <b>wreck graves</b>: 1 for a small mob, up to 4 for the biggest. A wrecked grave loses whatever was growing in it and can\'t be planted until you tap it and pay to repair it ('+RUIN_COST()+' coins each at your level). Ghost Peppers are too hot to touch, and a big, healthy horde is the best defense.</p>')+
  sec('coin','The living market and special orders',
    '<p><b>Prices move.</b> Every crop you sell lowers that crop\'s price a little (down to '+Math.round(MKT.floor*100)+'% at most), and it recovers on its own: half the dip comes back every '+fmt(MKT.half)+'. Planting a mix keeps prices up; filling every grave with one crop floods the market. One crop each day is in <b>hot demand</b> and sells for '+MKT.hot+' times as much. The Market shows today\'s prices, and the seed list shows each crop\'s price right now.</p>'+
    '<p><b>Special orders</b> (from level '+ORDER.lvl+'): townsfolk ask for a bundle of crops by a deadline and pay '+ORDER.pay+' times the normal price, plus XP and sometimes bones. Crops you harvest go to an order that wants them before they\'re sold. If an order runs out of time, you\'re paid the normal price for what you sent. You can have '+ORDER.base+' orders at a time (more with a Market Stall).</p>')+
  sec('hammer','Graveyard buildings',
    '<p>Six buildings stand behind the back fence. Tap an empty lot (or the old crypt) to build, then tap a building to upgrade it, up to level 5. Each level needs a player level and costs more, and levels 4 and 5 take bones too ('+BUILD_BONES[3]+' and '+BUILD_BONES[4]+'). The Market lists them all too.</p><ul>'+
    BUILDINGS.map(b=>'<li><b>'+b.name+'</b> (from level '+b.lvl[0]+'): '+b.fx(1)+(b.id==='yard'?' Up to level '+TRAIN.max+' at Yard level 5.':'')+'</li>').join('')+'</ul>')+
  sec('dummy','Training zombies',
    '<p>With a <b>Training Yard</b>, tap a zombie in the Horde tab to train it: each level gives +'+Math.round(TRAIN.boost*100)+'% attack and health, for good, up to level '+TRAIN.max+' ('+TRAIN.per+' levels per Yard level). Each level costs '+Math.round((TRAIN.grow-1)*100)+'% more than the last, and from level 6 it costs bones too (1 bone, then 2, then 3 ...). Trained zombies keep their training as long as they live, so protect your favorites: a zombie that falls for good takes its training with it.</p>')+
  sec('stall','The Market and every day',
    '<p>Buy soil feeds one at a time or in packs of '+PACK+' ('+Math.round((1-PACK_OFF)*100)+'% off). One feed is on sale each day ('+Math.round((1-DEAL_OFF)*100)+'% off). <b>Crop upgrades</b> make a crop sell for more (Yield) or grow faster (Speed), up to 3 times each.</p>'+
    '<p><b>Every day:</b> open the game to collect a streak reward that grows over 7 days (miss a day and it starts over), plus three daily jobs with rewards and a bonus for doing all three. A dot on the Market tab means something is ready to claim.</p>')+
  sec('star','Levels and goals',
    '<p>Harvests, raised zombies, raids, special orders and beaten mobs all give XP, which fills the bar under the top row. Each level gives bonus coins, a bigger horde and squad, and unlocks new seeds, towns, feeds and building upgrades.</p>'+
    '<p>The <b>goal</b> on the Harvest screen is your next step, and each one pays a reward. Follow them and you will learn the game as you go.</p>')+
  sec('gear','Saving and playing anywhere',
    '<p>The game saves by itself on this device. To move your graveyard to another phone or computer, open the gear menu, tap <b>Copy save code</b>, then paste it into <b>Load a save code</b> on the other device.</p>'+
    '<p>Install it like an app: on iPhone, open it in Safari → Share → Add to Home Screen; on Android, Chrome → ⋮ → Install app. Once installed it works offline.</p>')+
  '</div>';
}
// The walkthrough: dims the screen and spotlights one important part at a time, with Back, Next and Skip.
// Each step can switch tabs (v) and points at an element (el returns one or more elements; none = a message in the middle).
const firstOpenGrave = () => {const f=$('field');const i=S.plots.findIndex(isOpen);return f.children[i>=0?i:0]};
const TOUR=[
  {v:'farm', el:firstOpenGrave, t:'Plant a seed', x:'This is your graveyard. Tap an open grave (<b>+</b>) to plant. <b>Crops</b> sell for coins; <b>zombie seeds</b> grow zombies for your horde.'},
  {v:'farm', el:firstOpenGrave, t:'Grow and harvest', x:'A bar and timer show how each grave is growing. Tap a growing grave to <b>water</b> it so it grows faster. Tap a ripe crop to <b>harvest</b> it before it withers: red flashing means hurry!'},
  {v:'farm', el:()=>$('harvestAll'), t:'Harvest all', x:'Picks every ripe grave in one tap. On a busy graveyard it saves a lot of tapping.'},
  {v:'farm', el:()=>document.querySelector('.zoomctl'), t:'Zoom and tend', x:'Zoom in to see your crops up close (pinch or the mouse wheel work too). The <b>watering can</b> waters every growing grave at once.'},
  {v:'farm', el:()=>$('goal'), t:'Goals', x:'Your next step and its reward. Follow the goals and you will learn the game as you go.'},
  {v:'farm', el:()=>$('builds'), t:'Graveyard buildings', x:'Behind the fence are six lots. Tap one to build a <b>Rain Barrel</b>, <b>Scarecrow</b>, <b>Training Yard</b>, <b>Crypt</b>, <b>Market Stall</b> or <b>Bell Tower</b>, and upgrade them as you level up. A <b>▲</b> means you can afford the next level.'},
  {v:'farm', el:()=>[$('lvl').parentNode,$('coins').parentNode,$('bones').parentNode], t:'Level, coins and bones', x:'XP from harvests and raids fills the thin bar under the top row; each level unlocks new seeds, towns and building upgrades. <b>Bones</b> come from raids and mobs and buy Bone Meal, Mutation Serum, zombie training and the top building levels.'},
  {v:'horde', el:()=>document.querySelector('nav button[data-v=horde]'), t:'Your horde', x:'Every zombie you raise lives here, with a name and a special ability. Mutants are extra strong, and survivors earn stars. Release extras for coins.'},
  {v:'raid', el:()=>document.querySelector('nav button[data-v=raid]'), t:'Raid towns', x:'Pick a squad and attack a town for coins, bones, XP and a loot chest. Check the odds first: fallen zombies are usually lost. After your first win, towns send <b>torch mobs</b> back at your graveyard, so keep a strong horde at home.'},
  {v:'market', el:()=>document.querySelector('nav button[data-v=market]'), t:'The Market', x:'Townsfolk post <b>special orders</b> here that pay well over the going price, and you can see today\'s crop prices: every sale knocks a crop\'s price down for a while, so plant a mix. Buy soil feeds and crop upgrades, and come back every day for a streak reward and three daily jobs.'},
  {v:'farm', el:()=>$('menuBtn'), t:'Menu', x:'Sound, your save code (to move your graveyard to another device), the full <b>How to play</b> guide, and this walkthrough again.'},
  {v:'farm', el:null, t:"You're all set!", x:'Start by planting a seed in an open grave. Have fun, and keep those crops from withering!'},
];
let tourI=-1,tourQueued=false;
const tourOn = () => tourI>=0;
function startTour(){
  if(fighting)return toast('Finish the fight first');
  tourQueued=false;closeSheet();closeBattle();if(Z.s>1)zoomAt(1,0,0,0,0);tourI=0;   // zoomed out, so every spotlight is on screen
  const t=$('tour');t.hidden=false;document.body.classList.add('touring');tourShow();
}
function endTour(skipped){
  if(!tourOn())return;
  tourI=-1;$('tour').hidden=true;document.body.classList.remove('touring');
  view='farm';setView();refresh();
  if(skipped)toast('Walkthrough skipped. You can replay it from the gear menu.');
}
function tourGo(d){const n=tourI+d;if(n<0)return;if(n>=TOUR.length)return endTour(false);tourI=n;sfx.tap&&sfx.tap();tourShow()}
function tourShow(){
  const st=TOUR[tourI];
  if(st.v&&view!==st.v){view=st.v;setView();refresh()}
  const els=st.el?[].concat(st.el()).filter(e=>e&&e.getClientRects().length):[];
  if(els[0])els[0].scrollIntoView({block:'center',inline:'nearest'});
  $('tourStep').textContent='Step '+(tourI+1)+' of '+TOUR.length;
  $('tourTitle').textContent=st.t;$('tourText').innerHTML=st.x;
  $('tourBack').hidden=tourI===0;
  $('tourSkip').hidden=tourI===TOUR.length-1;
  $('tourNext').textContent=tourI===TOUR.length-1?'Start harvesting':'Next';
  requestAnimationFrame(()=>{tourPlace(els);$('tourNext').focus({preventScroll:true})});
}
// Puts the spotlight around the step's element(s) and the message box where it fits best: below, above, right, then left
function tourPlace(els){
  const hole=$('tourHole'),tip=$('tourTip'),W=innerWidth,H=innerHeight,m=12;
  if(!els.length){hole.hidden=true;$('tour').classList.add('dim');tip.style.left=Math.max(m,(W-tip.offsetWidth)/2)+'px';tip.style.top=Math.max(m,(H-tip.offsetHeight)/2)+'px';return}
  $('tour').classList.remove('dim');hole.hidden=false;
  let l=1e9,t=1e9,r=-1e9,b=-1e9;
  els.forEach(e=>{const q=e.getBoundingClientRect();l=Math.min(l,q.left);t=Math.min(t,q.top);r=Math.max(r,q.right);b=Math.max(b,q.bottom)});
  const pad=6;l=Math.max(2,l-pad);t=Math.max(2,t-pad);r=Math.min(W-2,r+pad);b=Math.min(H-2,b+pad);
  Object.assign(hole.style,{left:l+'px',top:t+'px',width:(r-l)+'px',height:(b-t)+'px'});
  const tw=tip.offsetWidth,th=tip.offsetHeight,cx=(l+r)/2,cy=(t+b)/2;
  const clampX=x=>Math.min(Math.max(m,x),W-tw-m),clampY=y=>Math.min(Math.max(m,y),H-th-m);
  let x,y;
  if(H-b>=th+m*2){x=clampX(cx-tw/2);y=b+m}
  else if(t>=th+m*2){x=clampX(cx-tw/2);y=t-th-m}
  else if(W-r>=tw+m*2){x=r+m;y=clampY(cy-th/2)}
  else if(l>=tw+m*2){x=l-tw-m;y=clampY(cy-th/2)}
  else{x=clampX(cx-tw/2);y=H-th-m}   // nowhere free: sit at the bottom of the screen
  tip.style.left=x+'px';tip.style.top=y+'px';
}
$('tourNext').onclick=()=>tourGo(1);
$('tourBack').onclick=()=>tourGo(-1);
$('tourSkip').onclick=()=>endTour(true);
addEventListener('keydown',e=>{
  if(!tourOn())return;
  if(e.key==='Escape'){e.preventDefault();endTour(true)}
  else if(e.key==='ArrowRight'){e.preventDefault();tourGo(1)}
  else if(e.key==='ArrowLeft'){e.preventDefault();tourGo(-1)}
});
addEventListener('resize',()=>{if(tourOn())tourShow()});
// From the title screen's How to play: start the game, then the walkthrough once any welcome message is out of the way
function playThenTour(){
  const g=greeted;tourQueued=true;$('playBtn').onclick();
  if(g||S.seen)setTimeout(()=>{if(tourQueued&&!$('sheet').classList.contains('show'))startTour()},650);
}
function today(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
let started=false,greeted=false;
// The title screen shows every time the game opens. Tapping Play is also what lets the phone start the music.
// The title screen is held upright; the game itself is played sideways. Where the phone allows it
// (the installed app on Android), the screen turns for you. Elsewhere this quietly does nothing.
function lockOrientation(o){try{const so=screen.orientation;if(so&&so.lock)so.lock(o).catch(()=>{})}catch(e){}}
// Sideways, the logo and scene are shrunk until the whole title screen fits the height, so Play is never off screen
function fitTitle(){
  const t=$('title'),top=t.querySelector('.t-top');t.style.removeProperty('--tz');
  if(t.hidden||!(window.matchMedia&&matchMedia(SIDEWAYS).matches))return;
  // need: the height on screen at the current size (z: the size big monitors start at, 1 on phones)
  const z=parseFloat(getComputedStyle(top).zoom)||1,need=top.getBoundingClientRect().height,room=t.clientHeight-28;   // 28: the screen's top and bottom padding, plus a hair
  if(need>room)t.style.setProperty('--tz',Math.max(.4,z*room/need).toFixed(3));
}
addEventListener('resize',fitTitle);
function showTitle(){
  started=false;lockOrientation('portrait');
  $('titleInfo').innerHTML=S.seen?'<span>'+mi('star')+'Level '+S.level+'</span><span>'+mi('shamb')+S.horde.length+' zombie'+(S.horde.length===1?'':'s')+'</span><span>'+mi('coin')+fmtN(S.coins)+' coins</span>':'Grow crops. Raise the dead. Raid the neighbors.';
  $('playBtn').textContent=S.seen?'Continue':'Play';$('tNew').hidden=!S.seen;$('titlePanel').innerHTML='';$('title').classList.remove('gone');$('title').hidden=false;fitTitle();
}
function titlePanel(kind){
  const el=$('titlePanel');if(el.dataset.k===kind&&el.innerHTML){el.innerHTML='';return}
  el.dataset.k=kind;el.innerHTML=kind==='sound'?soundUI():kind==='new'?newGameHTML():howtoHTML()+'<button class="gold" style="width:100%;margin-top:8px" onclick="playThenTour()">Play with the walkthrough</button>';if(kind==='sound')bindSound(el);
  if(kind==='new'){bindNewGame(el);el.scrollIntoView({block:'nearest',behavior:motionOK()?'smooth':'auto'})}
}
// New game: the title screen asks first, says exactly what will be lost, and offers a backup save code
function newGameHTML(){
  const z=S.horde.length;
  return '<div class="newg"><p><b>Start a new game?</b> This erases your graveyard for good: level '+S.level+', '+fmtN(S.coins)+' coins, '+fmtN(S.bones)+' bone'+(S.bones===1?'':'s')+', '+z+' zombie'+(z===1?'':'s')+', and every upgrade, bag and streak day. Your sound settings stay.</p>'+
    '<p>Want a backup? Copy your save code first. You can load it again any time from the gear menu.</p>'+
    '<button id="tCopy" style="width:100%">Copy save code first</button><div id="tCode"></div>'+
    '<div class="toolbar"><button id="tKeep">Keep my graveyard</button><button class="danger" id="tErase">Erase and start over</button></div></div>';
}
function bindNewGame(el){
  $('tCopy').onclick=()=>copySaveCode($('tCode'));
  $('tKeep').onclick=()=>{el.innerHTML=''};
  $('tErase').onclick=()=>{
    const f=freshKeepingSettings();
    // If the browser won't let the game save (some private-browsing modes), say so instead of pretending the farm was erased
    try{localStorage.setItem(KEY,JSON.stringify(f))}catch(e){toast("Your browser isn't letting the game save right now, so nothing was erased.");return}
    location.reload();   // reloading starts the new graveyard with nothing left over from the old one
  };
}
$('tNew').onclick=()=>titlePanel('new');
$('tSound').onclick=()=>{startMusic();titlePanel('sound')};
$('tHow').onclick=()=>titlePanel('how');
$('playBtn').onclick=()=>{
  startMusic();sfx.coin();started=true;
  lockOrientation('landscape');   // after the sound has started, so turning the screen can't get in its way
  const t=$('title');t.classList.add('gone');setTimeout(()=>{t.hidden=true},motionOK()?450:0);
  refresh();if(!greeted){greeted=true;greet()}
};
function greet(){
  const readyN=S.plots.filter(p=>plotState(p)==='ready').length, wiltN=S.plots.filter(p=>plotState(p)==='withered').length;
  if(!S.seen){
    S.seen=1;S.lastDay=today();save();
    if(tourQueued){setTimeout(startTour,500);return}   // they asked for the walkthrough on the title screen
    // A new game offers the walkthrough; skipping it is one tap, and it can be replayed from the gear menu
    setTimeout(()=>openSheet('<h3>'+mi('hand')+'Welcome to Grave Acres</h3>'+
      '<p>Grow spooky crops for coins, raise a zombie horde, and raid nearby towns. New here? Take a one-minute walkthrough of the important parts. You can skip it at any step, and replay it any time from the gear menu.</p>'+
      '<div class="toolbar"><button id="tourNo" onclick="closeSheet();toast(\'Follow the goals at the top to get started. The walkthrough is in the gear menu.\')">Skip the walkthrough</button>'+
      '<button class="gold" id="tourYes" onclick="startTour()">Show me around</button></div>',true),300);
  }else if(streakReady()){
    S.lastDay=today();save();hud();
    // Welcome back: today's streak reward and jobs, right away
    setTimeout(()=>openSheet('<h3>'+mi('gift')+'Welcome back! Day '+S.streak+'</h3>'+
      '<p style="margin:0 0 6px">'+(readyN?readyN+' grave'+(readyN>1?'s are':' is')+' ready to harvest. ':'')+(wiltN?wiltN+' crop'+(wiltN>1?'s':'')+' withered while you were gone. ':'')+'Open the game every day to climb the streak.</p>'+
      streakHTML().replace('onclick="claimStreak()"','onclick="claimStreak();closeSheet()"')+
      '<button class="wide" style="margin-top:8px" onclick="goMarket()">'+mi('stall')+" Today's jobs and the Market</button>"),300);
  }else if(readyN||wiltN){setTimeout(()=>toast((readyN?readyN+' ready to harvest':'')+(readyN&&wiltN?' · ':'')+(wiltN?wiltN+' withered':'')),400)}
}
let lastReady=-1;
// A save from before v47 had much shorter timers: keep each growing grave at the same share of the way done
function migrateEconomy(){
  if(!econWasOld)return;
  const OLD={radish:12,corn:27,moonfl:40,pump:54,pepper:75,egg:108,trap:190,mush:180,lily:360,shamb:40,sprint:75,brute:150,moss:180,mummy:220,bog:260,vamp:320,spore:340};
  S.plots.forEach(p=>{if(!p||!p.seed||!OLD[p.seed])return;const done=Math.min(1,(Date.now()-p.t)/1000*rate(p)/OLD[p.seed]);p.t=Date.now()-done*seed(p.seed).time/rate(p)*1000});
  econWasOld=false;save();
}
migrateEconomy();orderTick();
newDay();refresh();showTitle();
// v43: characters have 8 frames each now, so drawing them all at once the first time a fight or the Horde opens could
// stutter on a phone. Draw them a few at a time while the phone is idle on the title screen instead.
(()=>{const keys=[...SEEDS.filter(s=>s.type==='zom').flatMap(s=>[s.id,s.id+'_b']),...Object.keys(FOES)],idle=window.requestIdleCallback||(f=>setTimeout(f,60));
  const next=()=>{const k=keys.shift();if(!k)return;try{art(k)}catch(e){}idle(next)};idle(next)})();

if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
