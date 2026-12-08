// End-to-end smoke test on a phone-sized screen. Saves screenshots to previews/.
// Usage: node tools/playtest.js
const fs = require('fs');
const { launch, GAME, OUT } = require('./browser');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await launch();
  // v45: critters would wander in and nibble crops in the middle of other tests, so every page starts with them off;
  // the critter test turns them back on for its own page
  { const nc = b.newContext.bind(b); b.newContext = async o => { const c = await nc(o); await c.addInitScript(() => { window.NO_CRITTERS = 1; window.NO_MARKET = 1; }); return c; }; }   // critters and moving prices stay out of the way unless a test turns them on
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const shot = n => p.screenshot({ path: OUT + '/' + n + '.png' });
  const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) process.exitCode = 1; };
  await p.goto(GAME); await p.waitForTimeout(600); await shot('01-welcome');
  ok(await p.evaluate(() => !document.getElementById('title').hidden && !started), 'title screen shows first');
  await p.click('#tSound'); await p.waitForTimeout(150);
  await p.evaluate(() => { const i = document.querySelector('#titlePanel input[data-vol=musicVol]'); i.value = 30; i.oninput(); i.onchange(); });
  await p.waitForTimeout(400);
  ok(await p.evaluate(() => S.musicVol === 0.3 && JSON.parse(localStorage.getItem('graveacres.v1')).musicVol === 0.3 && Math.abs(MG.gain.value - 0.3) < 0.01), 'music volume slider works and is saved');
  await p.click('#titlePanel .sndMute'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => S.sound === false && MG.gain.value < 0.001 && SG.gain.value < 0.001), 'mute silences music and effects');
  await p.click('#titlePanel .sndMute');
  await p.click('#playBtn'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => document.getElementById('title').hidden && started && music.on && music.step > 0), 'Play opens the farm and starts the music');
  await p.evaluate(() => closeSheet());
  await p.evaluate(() => AC.suspend()); await p.waitForTimeout(200);
  await p.tap('nav button[data-v=farm]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => AC.state === 'running'), 'sound wakes back up with a tap after the phone pauses it');
  await p.evaluate(() => { plant(0, 'radish'); plant(1, 'radish'); plant(2, 'shamb'); }); await p.waitForTimeout(600);
  await p.click('#goal button'); ok(await p.evaluate(() => S.goal === 1), 'goal claim');
  await p.evaluate(() => { S.plots[0].t = Date.now() - 3600e3; S.plots[1].t = Date.now() - 580e3; refresh(); }); await p.waitForTimeout(700);   // Ghost Carrots keep twice as long (cold-hardy root), 612s in all
  ok(await p.evaluate(() => plotState(S.plots[0]) === 'withered'), 'crops wither');
  ok(await p.evaluate(() => document.querySelector('#field .plot:nth-child(2)').classList.contains('warn')), 'wither warning flash');
  await shot('02-farm');
  ok(await p.evaluate(() => document.querySelectorAll('#field .plot').length === 20 && document.querySelectorAll('#field .plot .hs > svg').length === 8), 'graveyard: 20 plots, a headstone on every open grave');
  ok(await p.evaluate(() => { const a = document.querySelector('#field .plot').getBoundingClientRect(), b = document.querySelector('#harvestAll').getBoundingClientRect(); return a.width > 60 && b.bottom < innerHeight; }), 'farm fits on a phone screen without scrolling');
  await p.evaluate(() => { S.level = 5; S.coins = 3000; S.bones = 10; S.beaten = { 0: 1, 1: 1, 2: 1 }; S.horde = [];
    ['brute','brute','sprint','sprint','shamb','shamb','mummy'].forEach((s, i) => S.horde.push({ id: S.zid++, s, mut: i == 0 })); S.nextMob = Date.now() + 1e5; save(); refresh(); });
  await p.click('nav button[data-v=raid]'); await p.waitForTimeout(300); await shot('03-raid');
  ok(!/NaN/.test(await p.evaluate(() => document.getElementById('raidPick').innerText)), 'raid screen has no NaN');
  await p.evaluate(() => pickSquad(3)); await p.waitForTimeout(650); await shot('04-squad');   // pop-ups ignore taps for half a second after opening
  const n0 = await p.evaluate(() => squadSel.length); await p.click('#sheetBody .zcard.sel >> nth=0');
  ok(await p.evaluate(() => squadSel.length) === n0 - 1, 'squad toggle');
  await p.click('#sheetBody .zcard.off >> nth=0'); await p.click('#sheetBody button.gold'); await p.waitForTimeout(1800); await shot('05-battle');
  await p.click('#skipBtn'); await p.waitForTimeout(400);
  ok(/rebuild stronger|held them off/.test(await p.evaluate(() => document.getElementById('log').innerText)), 'battle resolves');
  ok(await p.evaluate(() => document.getElementById('result').classList.contains('show') && document.querySelectorAll('#mine .u, #foes .u').length >= 2), 'battle result card shows');
  ok(await p.evaluate(() => !!document.querySelector('#stage .fxl') && !!document.querySelector('#mine .u .a svg') && getComputedStyle(document.querySelector('#mine .u .a svg')).animationName !== 'none'), 'fight effects layer set up; fighters have idle motion');
  ok(await p.evaluate(() => /Victory/.test(document.getElementById('result').innerText) ? !!document.getElementById('chestBtn') : true), 'a won raid drops a loot chest');
  // The result card stays until the player leaves it (the town list used to redraw over it within 5 seconds)
  await p.waitForTimeout(5600);
  ok(await p.evaluate(() => battleOpen && document.getElementById('result').classList.contains('show') && document.getElementById('battle').style.display !== 'none' && document.getElementById('raidPick').style.display === 'none'), 'battle result stays on screen until dismissed');
  await p.click('#battleDone');
  ok(await p.evaluate(() => !battleOpen && document.getElementById('raidPick').style.display !== 'none'), 'Back to the towns returns to the town list');
  // A mob that arrives while you're playing is fought on screen at the graveyard gate
  await p.evaluate(() => { S.nextMob = Date.now() - 1000; }); await p.waitForTimeout(2200); await shot('06-mob');
  ok(await p.evaluate(() => fighting && /mob/i.test(document.getElementById('vsTxt').textContent)), 'torch mob battle starts');
  await p.click('#skipBtn'); await p.waitForTimeout(400);
  ok(/mob/i.test(await p.evaluate(() => document.getElementById('result').innerText)), 'torch mob resolves');
  ok(await p.evaluate(() => document.getElementById('battleDone').textContent) === 'Back to the graveyard', 'mob result button says Back to the graveyard');
  await p.click('#battleDone'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => view === 'raid' && !fighting && afterBattle === null && S.nextMob > Date.now()), 'back from the mob, next one scheduled');
  // A mob that came while the game was closed just gives a report
  await p.evaluate(() => { S.nextMob = Date.now() - 60000; }); await p.waitForTimeout(1200);
  ok(/while you were away/i.test(await p.evaluate(() => document.getElementById('sheetBody').innerText)), 'away mob report');
  await p.evaluate(() => closeSheet());
  // Fast repeated taps on a ripe crop harvest it once and never press a button in the seed list that pops up
  await p.evaluate(() => { view = 'farm'; setView(); S.coins = 100; S.plots[0] = { seed: 'radish', t: Date.now() - 21000 }; for (let i = 1; i < 8; i++) S.plots[i] = {}; refresh(); }); await p.waitForTimeout(300);
  { const bx = await (await p.$('#field .plot')).boundingBox(); for (let i = 0; i < 3; i++) { await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.waitForTimeout(150); } await p.waitForTimeout(300); }
  ok(await p.evaluate(() => S.coins === 100 + sellOf(seed('radish')) && S.plots.every(x => !x || !x.seed)), 'triple-tap on a ripe crop: harvested once, nothing bought by accident');
  await p.evaluate(() => closeSheet());
  // Zoom: pinch in on a grave, drag around, tap a grave while zoomed, pinch back out. Drags and pinches never tap a grave.
  { await p.evaluate(() => { S.plots[3] = { seed: 'corn', t: Date.now() - 10000 }; refresh(); window.scrollTo(0, 0); }); await p.waitForTimeout(200);
    const cdp = await p.context().newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const [cx, cy] = await p.evaluate(() => { const r = document.querySelectorAll('#field .plot')[5].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const ratio = () => p.evaluate(() => { const r = [...document.querySelectorAll('#field .plot')].map(e => e.getBoundingClientRect().width); return r[0] / r[8]; }), r1 = await ratio();
    await T('touchStart', [[cx - 25, cy], [cx + 25, cy]]); for (let k = 1; k <= 10; k++) { await T('touchMove', [[cx - 25 - k * 8, cy], [cx + 25 + k * 8, cy]]); await p.waitForTimeout(20); } await T('touchEnd', []); await p.waitForTimeout(300);
    const z = await p.evaluate(() => { const r = document.querySelectorAll('#field .plot')[5].getBoundingClientRect(); return { s: Z.s, x: r.left + r.width / 2, y: r.top + r.height / 2, sheet: document.getElementById('sheet').classList.contains('show') }; });
    ok(z.s > 2 && Math.abs(z.x - cx) < 10 && Math.abs(z.y - cy) < 10 && !z.sheet, 'pinch zooms in on the spot under the fingers, without tapping a grave (' + JSON.stringify({ s: +z.s.toFixed(2), dx: Math.round(z.x - cx), dy: Math.round(z.y - cy), sheet: z.sheet }) + ')');
    ok(Math.abs(await ratio() - r1) < .01, 'zoomed graveyard keeps the same 3D look, just bigger');
    await shot('07-zoomed');
    const sl = await p.evaluate(() => zWrap.scrollLeft); await T('touchStart', [[cx, cy]]); for (let k = 1; k <= 6; k++) { await T('touchMove', [[cx + k * 8, cy]]); await p.waitForTimeout(16); } await T('touchEnd', []); await p.waitForTimeout(200);
    ok(await p.evaluate(s0 => zWrap.scrollLeft < s0 && !document.getElementById('sheet').classList.contains('show'), sl), 'dragging while zoomed slides the view and taps nothing');
    const t = await p.evaluate(() => { const r = document.querySelectorAll('#field .plot')[5].getBoundingClientRect(), f = zWrap.getBoundingClientRect(); return [Math.min(Math.max(r.left + r.width / 2, f.left + 20), f.right - 20), Math.min(Math.max(r.top + r.height / 2, f.top + 20), f.bottom - 20)]; });
    await p.touchscreen.tap(t[0], t[1]); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.getElementById('sheet').classList.contains('show')), 'a tap on a grave while zoomed still works');
    await p.waitForTimeout(400); await p.evaluate(() => closeSheet());
    for (let i = 0; i < 4; i++) await p.click('#zoomOut', { force: true }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => Z.s === 1 && !zWrap.className && !zWrap.style.height && !zEl.style.zoom), 'zoom out button returns the graveyard to normal');
    await p.click('#zoomIn'); ok(await p.evaluate(() => Z.s > 1.5), 'zoom in button'); await p.click('#zoomOut'); }
  // Soil feeds: tapping a watered grave opens the Tend sheet; a feed keeps progress, changes growth, and only one fits per grave
  { await p.evaluate(() => { window.fullMoon = () => false; window.halloween = () => false; closeSheet(); S.level = 5; S.coins = 500; S.bones = 3; S.bags = { worm: 1, blood: 1 }; S.plots[2] = { seed: 'mush', t: Date.now() - 60e3, w: 1 }; refresh(); window.scrollTo(0, 0); }); await p.waitForTimeout(200);
    const pr0 = await p.evaluate(() => progress(S.plots[2]));
    await p.tap('#field .plot:nth-child(3)'); await p.waitForTimeout(650);
    const rows = await p.evaluate(() => [...document.querySelectorAll('#sheetBody .row')].map(r => r.querySelector('b').firstChild.textContent.trim() + (r.querySelector('button').disabled ? ':off' : ':on')).join(','));
    ok(rows === 'Water:off,Worm Castings:on,Blood Meal:on,Bone Meal:on,Moonlit Mulch:on,Bat Guano:off', 'tend sheet: Use for bags you own, Buy (opens the Market) for the rest, locked by level (' + rows + ')');
    await p.click('#sheetBody .row:nth-of-type(3) button'); await p.waitForTimeout(250);
    // progress keeps growing in real time while the test taps (about 0.01); a reset or jump would be 0.25 or more
    ok(await p.evaluate(p0 => S.plots[2].f === 'blood' && S.coins === 500 && S.bags.blood === 0 && Math.abs(progress(S.plots[2]) - p0) < .02 && Math.abs(rate(S.plots[2]) - 2.16) < .001 && !!document.querySelector('#field .plot:nth-child(3) .feed svg'), pr0), 'blood meal: a bag used up, progress kept, grows faster, sack shown on the grave');
    ok(await p.evaluate(() => { feedGrave(2, 'worm'); return S.plots[2].f === 'blood' && S.bags.worm === 1; }), 'only one soil feed per grave');
    ok(await p.evaluate(() => { S.plots[4] = { seed: 'mush', t: Date.now() - (seed('mush').time + 5) * 1000, f: 'bonemeal' }; const c = S.coins; harvest(4, null, true); return S.coins - c === Math.round(sellOf(seed('mush')) * BONE_SELL); }), 'bone meal: crop sells for 50% more');
    ok(await p.evaluate(() => { S.plots[4] = { seed: 'corn', t: Date.now() - 645e3, f: 'worm' }; const a = plotState(S.plots[4]); S.plots[4].f = undefined; const b = plotState(S.plots[4]); S.plots[4] = {}; return a === 'ready' && b === 'withered'; }), 'worm castings: ripe crop lasts longer before withering');
    ok(await p.evaluate(() => { const z = { id: 99, s: 'brute', f: 'bonemeal' }, w = { id: 98, s: 'brute', f: 'worm' }; return zStats(z).atk === 5.5 && zStats(w).hp === 33; }), 'fed zombies: bone meal +10% attack, worm castings +10% health');
    ok(await p.evaluate(() => { const r = S.stats.raised, x = S.xp + S.level * 1e4, m = S.stats.mutants; S.plots[4] = { seed: 'shamb', t: Date.now() - 60e3, f: 'guano' }; harvest(4, null, true); const z = S.horde[S.horde.length - 1]; const ok = S.stats.raised === r + 1 && S.xp + S.level * 1e4 > x && S.stats.mutants === m + (z.mut ? 1 : 0); S.horde.pop(); return ok; }), 'raising a fed zombie still gives XP and counts toward goals');
    await p.evaluate(() => { S.level = 5; refresh(); }); }
  // v21: compost, Water all / Feed all, the Well tended bonus, the full moon, named veteran zombies
  { const r = await p.evaluate(() => { closeSheet(); const o = {}; const T = Date.now();
      S.bags = {}; S.compost = 0; for (let i = 0; i < 3; i++) S.plots[i] = { seed: 'radish', t: T - 9e6 }; refresh(); document.getElementById('harvestAll').click(); o.compost = S.bags.worm === 1;
      S.plots[0] = { seed: 'corn', t: T - 5e3 }; S.plots[1] = { seed: 'corn', t: T - 5e3 }; waterAll(); o.water = S.plots[0].w === 1 && S.plots[1].w === 1;
      S.bags.worm = 2; const c = S.coins; feedAll('worm'); o.feed = S.plots[0].f === 'worm' && S.plots[1].f === 'worm' && S.bags.worm === 0 && S.coins === c;   // Feed all only uses bags you own
      S.plots[2] = { seed: 'mush', t: T - seed('mush').time * 1000, w: 1, f: 'blood' }; const x = S.xp + S.level * 1e5; harvest(2, null, true); o.combo = S.xp + S.level * 1e5 - x === Math.round(seed('mush').xp * COMBO_XP);
      window.fullMoon = () => true; S.plots[3] = {}; plant(3, 'radish'); o.moon = S.plots[3].m === 1 && rate(S.plots[3]) === 1.25 && inSeason(feed('mulch')); window.fullMoon = () => false; o.mulchOff = !inSeason(feed('mulch'));
      S.plots[4] = { seed: 'shamb', t: T - 60e3 }; harvest(4, null, true); const z = S.horde[S.horde.length - 1]; o.name = typeof z.n === 'string' && z.n.length > 2 && !z.v; S.horde.pop();
      o.star = zStats({ id: 990, s: 'brute', v: 3 }).hp === Math.round(30 * 1.15);
      [0, 1, 2, 3, 4].forEach(i => S.plots[i] = {}); refresh(); return o; });
    ok(r.compost, 'three withered crops on the compost heap make a free bag of Worm Castings');
    ok(r.water && r.feed, 'Water all and Feed all (from your bags)');
    ok(r.combo, 'Well tended: water + feed gives +25% XP at harvest');
    ok(r.moon && r.mulchOff, 'full moon: planting grows 25% faster and Moonlit Mulch is in the shop only then');
    ok(r.name && r.star, 'new zombies get a name; veteran stars add 5% each'); }
  // v22: the Market, crop upgrades, the daily streak and jobs
  { await p.evaluate(() => { view = 'market'; setView(); S.coins = 3000; S.bones = 2; S.bags = {}; S.level = 7; refresh(); }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const o = {}; o.shown = /Deal of the day|Soil feeds/.test(document.getElementById('marketBody').innerText) && /Crop upgrades/.test(document.getElementById('marketBody').innerText);
      const each = dealFeed() === feed('blood') ? 9 : 15; let c = S.coins; buyFeed('blood', 1); o.one = c - S.coins === each; c = S.coins; buyFeed('blood', 5); o.pack = c - S.coins === Math.round(each * 5 * .9) && S.bags.blood === 6;
      const b = S.bones; buyFeed('bonemeal', 1); o.bone = S.bones === b - 1 && S.bags.bonemeal === 1;
      c = S.coins; const upc = upCost(seed('corn'), 'y', 0); buyUp('corn', 'y'); o.up = c - S.coins === upc && sellOf(seed('corn')) === Math.round(seed('corn').sell * (1 + UP_YIELD));
      S.plots[5] = { seed: 'corn', t: Date.now() - 20e3 }; const pr = progress(S.plots[5]); buyUp('corn', 's'); o.speed = Math.abs(progress(S.plots[5]) - pr) < .01 && cropSpeed('corn') > 1.1; S.plots[5] = {};
      S.claimedDay = ''; o.dot = !document.getElementById('nbMarket').hidden || (hud(), !document.getElementById('nbMarket').hidden); const cc = S.coins; claimStreak(); o.streak = S.claimedDay === today() && (S.coins > cc || Object.values(S.bags).some(n => n > 0)); claimStreak();
      o.jobs = !!S.quests && S.quests.list.length === 3 && S.quests.day === today();
      return o; });
    ok(r.shown, 'Market shows the daily reward, jobs, feeds and crop upgrades');
    ok(r.one && r.pack && r.bone, 'buy a feed, a 5-pack 10% off, and bone meal for a bone');
    ok(r.up && r.speed, 'crop upgrades: bigger harvest, and faster growth that keeps progress');
    ok(r.streak && r.jobs, 'daily reward claims once a day; three jobs for today');
    await p.evaluate(() => { view = 'farm'; setView(); refresh(); }); }
  await p.click('#menuBtn'); await p.waitForTimeout(650); await p.click('#exportBtn'); await p.waitForTimeout(200);
  const code = await p.evaluate(() => document.getElementById('saveCode').value); const c0 = await p.evaluate(() => S.coins);
  await p.evaluate(() => { S.coins = 1; save(); });
  await p.click('#importBtn'); await p.fill('#loadCode', code); await p.click('#loadGo'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => S.coins) === c0, 'save code backup/restore');
  await p.evaluate(() => localStorage.setItem('graveacres.v1', JSON.stringify({ coins: 99, bones: 0, level: 2, xp: 0, plots: [{}, {}, { seed: 'egg', t: Date.now() }], horde: [{ id: 1, s: 'shamb' }], beaten: { 0: true }, zid: 2, stats: { harvests: 1, raised: 1, raids: 1, wins: 1 }, seen: 1, lastDay: '2000-1-1' })));
  await p.reload(); await p.waitForTimeout(800);
  ok(await p.evaluate(() => S.musicVol === 0.6 && S.sfxVol === 0.8), 'old save gets default volumes');
  ok(await p.evaluate(() => S.beaten[0] === 1 && S.plots.length === 20 && S.stats.planted === 0), 'old save migrates');
  // ---- v24: new crops and zombies, and every crop's real-garden trait ----
  if (await p.evaluate(() => !document.getElementById('title').hidden)) { await p.click('#playBtn'); await p.waitForTimeout(700); }
  await p.evaluate(() => { closeSheet(); S.level = 10; S.coins = 1e6; S.horde = []; S.up = {}; S.bags = {}; S.plots = Array.from({ length: 20 }, () => ({})); save(); refresh(); });
  ok(await p.evaluate(() => { const c = SEEDS.filter(s => s.type === 'crop'), z = SEEDS.filter(s => s.type === 'zom');
    return c.length === 9 && z.length === 8 && c.every(s => s.trait && s.traitTxt) && ['moonfl', 'pepper', 'trap', 'lily', 'moss', 'spore', 'bog', 'bog_b', 'bog_g'].every(k => /^<svg/.test(art(k)) && art(k).length > 400) && new Set(SEEDS.map(s => s.id)).size === SEEDS.length; }), 'nine crops (each with a garden trait) and eight zombies, all drawn');
  // Ripe = planted (time + a little) seconds ago, with no water or feed
  const ripe = 'const ripe=(i,id)=>{S.plots[i]={seed:id,t:Date.now()-(seed(id).time+2)*1000}};';
  ok(await p.evaluate(() => keepFor({ seed: 'radish' }) === 2 * witherWindow(seed('radish')) && keepFor({ seed: 'corn' }) === witherWindow(seed('corn'))), 'Ghost Carrot: lasts twice as long before it withers');
  ok(await p.evaluate(new Function(ripe + `for(let i=0;i<5;i++)ripe(i,'corn');const c0=S.coins;harvest(0,null,true);const one=S.coins-c0;
    const c1=S.coins;S.plots=Array.from({length:20},()=>({}));for(let i=0;i<10;i++)ripe(i,'corn');refresh();$('harvestAll').onclick();const all=S.coins-c1;
    S.plots=Array.from({length:20},()=>({}));ripe(0,'corn');const c2=S.coins;harvest(0,null,true);const alone=S.coins-c2;
    const v=seed('corn').sell;return {ok:one===Math.round(v*1.2)&&all===10*Math.round(v*1.4)&&alone===v,one,all,alone}`)).then(r => r.ok ? true : (console.log(r), false)), 'Moon Corn: +5% per other corn (capped at +40%), and Harvest all pays every ear the same');
  ok(await p.evaluate(new Function(ripe + `const real=Date.prototype.getHours;let out={};
    try{for(const h of [23,14]){Date.prototype.getHours=()=>h;S.plots=Array.from({length:20},()=>({}));ripe(0,'moonfl');const c=S.coins;harvest(0,null,true);out[h]=S.coins-c}}finally{Date.prototype.getHours=real}
    const v=seed('moonfl').sell;return out[23]===Math.round(v*1.5)&&out[14]===v`)), 'Moonflower: sells 50% more when picked at night');
  ok(await p.evaluate(() => { S.plots = Array.from({ length: 20 }, () => ({})); plant(0, 'pump'); const lone = S.plots[0].sis; plant(1, 'corn'); plant(2, 'pump');
    const a = S.plots[0], b = S.plots[2]; return !lone && b.sis === 1 && Math.abs(rate(b) / rate(a) - 1.25) < 1e-9; }), 'Grin Gourd: planted beside Moon Corn grows 25% faster (Three Sisters)');
  ok(await p.evaluate(new Function(ripe + `S.plots=Array.from({length:20},()=>({}));ripe(0,'egg');let c=S.coins;harvest(0,null,true);const plain=S.coins-c;
    ripe(0,'egg');S.plots[5]={seed:'moonfl',t:Date.now()};c=S.coins;harvest(0,null,true);const moth=S.coins-c;const v=seed('egg').sell;return plain===v&&moth===Math.round(v*1.25)`)), 'Gloom Plum: +25% while a Moonflower grows in the graveyard');
  ok(await p.evaluate(() => { S.plots = Array.from({ length: 20 }, () => ({})); plant(0, 'trap'); delete S.plots[0].m; S.bags = { blood: 3, worm: 3 }; const t = S.plots[0], speed = rate(t);
    feedGrave(0, 'blood'); feedAll('blood'); feedAll('worm'); tendSheet(0); const sheet = document.getElementById('sheet').innerText; closeSheet();
    return !t.f && S.bags.blood === 3 && S.bags.worm === 3 && Math.abs(speed / cropSpeed('trap') - BLOOD_SPEED) < 1e-9 && /Carnivorous/.test(sheet) && !/Worm Castings|Blood Meal \(/.test(sheet) && !/Soil feeds ·|<h4>Soil/.test(document.getElementById('sheetBody').innerHTML); }), 'Venus Snaptrap: always grows as if fed Blood Meal, and no bags are wasted on it');
  ok(await p.evaluate(new Function(ripe + `const real=Math.random;let spread,none;
    try{Math.random=()=>0;S.plots=Array.from({length:20},()=>({}));ripe(0,'mush');harvest(0,null,true);spread=S.plots.filter(q=>q.seed==='mush').length;
      S.plots=Array.from({length:20},()=>({seed:'radish',t:Date.now()}));ripe(0,'mush');harvest(0,null,true);none=S.plots.filter(q=>q.seed==='mush').length}finally{Math.random=real}
    return spread===1&&none===0&&S.plots[0].seed===undefined`)), 'Spook Cap: mycelium sends up a free Spook Cap in an empty grave (and never overwrites a crop)');
  ok(await p.evaluate(new Function(ripe + `const real=Math.random;let bloom,plain;
    try{S.plots=Array.from({length:20},()=>({}));Math.random=()=>0;ripe(0,'lily');let c=S.coins;harvest(0,null,true);bloom=S.coins-c;
      Math.random=()=>.99;ripe(0,'lily');c=S.coins;harvest(0,null,true);plain=S.coins-c}finally{Math.random=real}
    const v=seed('lily').sell;return bloom===v*5&&plain===v`)), 'Corpse Lily: a rare bloom sells for 5×');
  // (every other grave holds corn, so the mobs must wreck some corn: the old version left most graves empty and passed only by luck)
  ok(await p.evaluate(() => { S.horde = []; S.plots = Array.from({ length: 20 }, (q, i) => ({ seed: i < 4 ? 'pepper' : 'corn', t: Date.now() }));
    for (let k = 0; k < 3; k++) resolveMob(true); closeSheet(); return S.plots.filter(q => q.seed === 'pepper').length === 4 && S.plots.filter(q => q.ruin).length >= 3 && S.plots.every(q => q.seed === 'pepper' || q.seed === 'corn' || q.ruin); }), 'Ghost Pepper: torch mobs never trample it (they still wreck the corn around it)');
  ok(await p.evaluate(() => { let heals = 0, splash = 0, bad = 0;
    for (let n = 0; n < 40; n++) { const mine = [makeZ({ id: 1, s: 'moss' }, 0), makeZ({ id: 2, s: 'spore' }, 1)], foes = [makeFoe(['knight', 7, 30], 0), makeFoe(['guard', 5, 20], 1), makeFoe(['farmer', 3, 12], 2)];
      const r = simulate(mine, foes); for (const st of r.steps) { if (st.kind === 'heal' && st.a[1] === 0 && st.a[0] === 'm') heals++; if (st.kind === 'splash') { splash++; if (st.t[0] !== 'f') bad++; } } }
    return heals > 0 && splash > 0 && !bad && unitPower(4, 34, { regen: 3 }) > unitPower(4, 34) && unitPower(11, 26, { splash: .5 }) > unitPower(11, 26); }), 'Mossback heals each turn and Sporeling spores splash a second foe');
  // Watch a fight with both new zombies all the way through: no errors, and it finishes
  await p.evaluate(() => { S.horde = [{ id: 901, s: 'moss', n: 'Mossy' }, { id: 902, s: 'spore', n: 'Fungus' }]; S.beaten = S.beaten || []; save(); });
  await p.tap('nav button[data-v=raid]'); await p.waitForTimeout(300);
  await p.evaluate(() => { squadSel = [901, 902]; raid(1); });
  await p.waitForTimeout(2500);
  ok(await p.evaluate(() => fighting || battleOpen), 'a fight with Mossback and Sporeling plays out');
  await p.evaluate(() => { if (battleSkip) battleSkip(); }); await p.waitForTimeout(600);
  await p.evaluate(() => { const d = document.getElementById('battleDone'); if (d && d.offsetParent) d.click(); });
  await p.tap('nav button[data-v=farm]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => { S.plots = Array.from({ length: 20 }, () => ({})); refresh(); seedPicker(0); const t = document.getElementById('sheet').innerText; closeSheet();
    return /Wind-pollinated/.test(t) && /Night bloomer/.test(t) && /Carnivorous/.test(t) && /Photosynthesis/.test(t) && /Spores/.test(t); }), 'seed list explains every trait and ability');
  // New game on the title screen: hidden for a brand-new player; asks first; can back up; keeps sound settings; starts truly fresh
  { const np = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] })).newPage();
    np.on('pageerror', e => errs.push(e.message));
    await np.goto(GAME); await np.waitForTimeout(300);
    const hiddenFirst = await np.evaluate(() => getComputedStyle(document.getElementById('tNew')).display === 'none');
    await np.evaluate(() => { S.seen = 1; S.level = 6; S.coins = 999; S.musicVol = .25; S.horde = [{ id: 1, s: 'vamp', n: 'Vlad' }]; S.zid = 2; save(); }); await np.reload(); await np.waitForTimeout(400);
    await np.tap('#tNew'); await np.waitForTimeout(400);
    const panel = await np.evaluate(() => { const e = document.getElementById('tErase').getBoundingClientRect(), t = document.getElementById('titlePanel').innerText; return /level 6/.test(t) && /999 coins/.test(t) && /1 zombie\b/.test(t) && e.top >= 0 && e.bottom <= innerHeight; });
    await np.tap('#tCopy'); await np.waitForTimeout(200);
    const backup = await np.evaluate(() => { const v = document.getElementById('saveCode').value; return v.startsWith('GA1:') && JSON.parse(decodeURIComponent(escape(atob(v.slice(4))))).coins === 999; });
    await np.tap('#tKeep'); const kept = await np.evaluate(() => S.level === 6 && !document.getElementById('titlePanel').innerHTML);
    await np.tap('#tNew'); await np.waitForTimeout(200); await np.tap('#tErase'); await np.waitForLoadState('load'); await np.waitForTimeout(500);
    const after = await np.evaluate(() => S.level === 1 && S.coins === 50 && S.horde.length === 0 && !S.seen && S.musicVol === .25 && document.getElementById('playBtn').textContent === 'Play' && getComputedStyle(document.getElementById('tNew')).display === 'none');
    await np.tap('#playBtn'); await np.waitForTimeout(800);
    const welcome = await np.evaluate(() => /Welcome/.test(document.getElementById('sheet').innerText));
    ok(hiddenFirst && panel && backup && kept && after && welcome, 'New game: asks first with what will be lost, backs up the save code, Keep cancels, Erase starts fresh and keeps the sound settings (' + [hiddenFirst, panel, backup, kept, after, welcome] + ')');
    await np.close(); }
  // Walkthrough (v26): offered on a new game, every step spotlights something on screen, Skip works at the welcome and at any step
  for (const [w, h] of [[844, 390], [390, 844], [1366, 768]]) {
    const phone = w < 900;
    const tp = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone })).newPage();
    tp.on('pageerror', e => errs.push(e.message));
    await tp.goto(GAME); await tp.waitForTimeout(300);
    await tp.click('#playBtn'); await tp.waitForTimeout(1000);
    const offered = await tp.evaluate(() => !!document.getElementById('tourYes') && !!document.getElementById('tourNo'));
    await tp.click('#tourYes'); await tp.waitForTimeout(400);
    const bad = [];
    for (let i = 0; i < 30 && await tp.evaluate(() => tourOn()); i++) {
      await tp.waitForTimeout(380);
      const st = await tp.evaluate(() => { const t = document.getElementById('tourTip').getBoundingClientRect(), hl = document.getElementById('tourHole'), hr = hl.hidden ? null : hl.getBoundingClientRect();
        const ov = hr ? Math.max(0, Math.min(hr.right, t.right) - Math.max(hr.left, t.left)) * Math.max(0, Math.min(hr.bottom, t.bottom) - Math.max(hr.top, t.top)) : 0;
        return { i: tourI, ok: t.left >= 0 && t.top >= 0 && t.right <= innerWidth && t.bottom <= innerHeight && (!hr || (hr.width > 8 && hr.top >= 0 && hr.bottom <= innerHeight)) && ov === 0 && (TOUR[tourI].el === null || !!hr) }; });
      if (!st.ok) bad.push(st.i + 1);
      await tp.click('#tourNext');
    }
    const finished = await tp.evaluate(() => !tourOn() && view === 'farm' && document.getElementById('tour').hidden);
    ok(offered && !bad.length && finished, 'walkthrough ' + w + 'x' + h + ': offered on a new game, all ' + await tp.evaluate(() => TOUR.length) + ' steps spotlight something on screen with the message beside it' + (bad.length ? ' (bad steps: ' + bad + ')' : ''));
    if (w === 844) {
      // Skip mid-way, replay from the gear menu, then Escape
      await tp.evaluate(() => startTour()); await tp.click('#tourNext'); await tp.waitForTimeout(300); await tp.click('#tourSkip'); await tp.waitForTimeout(300);
      const skipped = await tp.evaluate(() => !tourOn() && view === 'farm');
      await tp.click('#menuBtn'); await tp.waitForTimeout(700); await tp.click('#tourBtn'); await tp.waitForTimeout(400);
      const replay = await tp.evaluate(() => tourOn() && tourI === 0);
      await tp.keyboard.press('Escape'); await tp.waitForTimeout(200);
      const esc = await tp.evaluate(() => !tourOn());
      ok(skipped && replay && esc, 'walkthrough: Skip at any step, replay from the gear menu, Esc closes it');
      // How to play: from the gear menu, opens at the top, all sections, numbers filled in
      await tp.click('#menuBtn'); await tp.waitForTimeout(700); await tp.click('#howBtn'); await tp.waitForTimeout(400);
      ok(await tp.evaluate(() => { const sb = document.getElementById('sheetBody'), t = sb.innerText; return sb.querySelectorAll('details.howto').length === 12 && sb.scrollTop === 0 && !/undefined|NaN/.test(t) && /35% faster/.test(sb.textContent) && /Torch mobs/.test(t) && SEEDS.every(s => sb.textContent.includes(s.name)); }), 'How to play: 12 sections, real numbers, opens at the top');
      await tp.evaluate(() => closeSheet());
    }
    await tp.close();
  }
  // v27: pixel art, unique growing stages, mausoleum instead of the gate, wording, level-up card, fight speed
  { const vp = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
    vp.on('pageerror', e => errs.push(e.message));
    await vp.goto(GAME); await vp.waitForTimeout(300); await vp.click('#playBtn'); await vp.waitForTimeout(900); await vp.evaluate(() => closeSheet());
    ok(await vp.evaluate(() => ART_KEYS.length >= 80 && SEEDS.every(s => ART_KEYS.includes(s.id) && ART_KEYS.includes(s.id + '_g')) && !ART_KEYS.includes('gate') && art('shamb').match(/<image/g).length === 9 && /class="ic px fz/.test(art('shamb')) && art('farmer').match(/<image/g).length === 9 && /class="ic px f8 ch/.test(art('farmer')) && /class="pfa"/.test(art('farmer')) && SEEDS.filter(x => x.type === 'zom').every(x => ART_KEYS.includes(x.id + '_b'))),
      'hi-bit art: every seed has its own picture and growing stage; characters have an 8-frame idle loop and an attack pose; zombies have a back view for fights');
    // v43: no zombie ever holds its arms straight out to the sides (in any frame, front or back), and every zombie reaches:
    // its reaching frames put both hands in front of it (front view: over the chest; back view: up beside the head)
    const arms = await vp.evaluate(() => { const out = { wide: [], noReach: [] };
      const px = u => { const svg = decodeURIComponent(u.slice(u.indexOf(',') + 1)), pts = []; for (const m of svg.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="1" fill="([^"]+)"/g)) { if (/^#0a0614/.test(m[4])) continue; for (let i = 0; i < +m[3]; i++) pts.push([+m[1] + i, +m[2]]); } return pts; };
      for (const z of SEEDS.filter(x => x.type === 'zom')) for (const k of [z.id, z.id + '_b']) {
        const hrefs = [...art(k).matchAll(/href="([^"]+)"/g)].map(m => m[1]);
        hrefs.forEach((u, f) => { if (px(u).some(([x, y]) => y >= 14 && y <= 36 && (x < 8 || x > 40))) out.wide.push(k + '/' + f); });
        // v43.1: when it reaches, each hand goes OUT, away from the body (further from the middle than when resting, and past
        // the shoulder), and up from where it hangs, at a slant: never level with the shoulder like arms held out sideways
        const back = k.endsWith('_b'), rest = zHand(z.id, 0, back), r = zHand(z.id, 5, back), grab = zHand(z.id, 6, back), sh = 16.5 - (z.id === 'brute' ? 0 : 0);
        const outward = 24 - r[0] > 24 - rest[0] + 1.5 && r[0] < sh - 3 && 24 - grab[0] >= 24 - r[0], raised = r[1] < rest[1] - 2, slanted = Math.abs(r[1] - 21) >= .5 * Math.abs(r[0] - 16.5);
        if (!(outward && raised && slanted)) out.noReach.push(k + ' ' + JSON.stringify({ rest, r })); }
      return out; });
    ok(!arms.wide.length, 'zombies never hold their arms straight out to the sides, in any frame ' + (arms.wide.length ? JSON.stringify(arms.wide.slice(0, 6)) : ''));
    ok(!arms.noReach.length, 'every zombie reaches for the townsfolk in its loop, front and back, with its arms going out away from its body at a slant ' + (arms.noReach.length ? JSON.stringify(arms.noReach) : ''));
    ok(await vp.evaluate(() => { S.level = 10; const ids = SEEDS.map(s => s.id); S.plots = Array.from({ length: 20 }, (q, i) => i < ids.length ? { seed: ids[i], t: Date.now() - seed(ids[i]).time * 600 } : {}); refresh();
      const f = document.getElementById('field').children; return ids.every((id, i) => f[i].querySelector('.art image') && f[i].querySelector('.art image').getAttribute('href') === document.createRange().createContextualFragment(art(id + '_g')).querySelector('image').getAttribute('href')); }),
      'each crop and zombie shows its own growing stage once it is 45% grown');
    ok(await vp.evaluate(() => getComputedStyle(document.getElementById('yard')).transform === 'none' && getComputedStyle(document.querySelector('.ground') || document.body).transform === 'none'), 'the graveyard and battlefield are flat 3/4 scenes (no leaning boards)');
    // every 4-frame sprite shows exactly one frame at any moment
    { const counts = new Set(); for (let i = 0; i < 12; i++) { counts.add(await vp.evaluate(() => { const svg = document.querySelector('nav [data-art=shamb] svg'); return [...svg.querySelectorAll('image')].filter(im => getComputedStyle(im).visibility === 'visible').length; })); await vp.waitForTimeout(90); }
      ok(counts.size === 1 && counts.has(1), 'animated sprites show exactly one frame at a time (' + [...counts] + ')'); }
    // in a fight your zombies face the town (back view), and a striking fighter shows its attack pose
    await vp.evaluate(() => { S.horde = [{ id: 1, s: 'shamb', n: 'Shamby' }]; S.zid = 2; squadSel = [1]; S.skipFights = false; view = 'raid'; setView(); refresh(); raid(0); });
    await vp.waitForTimeout(300);
    const backs = await vp.evaluate(() => { const m = document.querySelector('#m0 .a image'), f = document.querySelector('#f0 .a image'); const href = k => document.createRange().createContextualFragment(art(k)).querySelector('image').getAttribute('href'); return m.getAttribute('href') === href('shamb_b') && f.getAttribute('href') === href(document.getElementById('f0').dataset.k); });
    let sawAtk = false; for (let i = 0; i < 60 && !sawAtk; i++) { sawAtk = await vp.evaluate(() => [...document.querySelectorAll('.u.atk')].some(u => getComputedStyle(u.querySelector('.pfa')).visibility === 'visible')); await vp.waitForTimeout(100); }
    ok(backs && sawAtk, 'fights: zombies show their backs to the camera, and a fighter switches to its attack pose to strike');
    await vp.evaluate(() => { if (battleSkip) battleSkip(); }); await vp.waitForTimeout(500); await vp.evaluate(() => { const d = document.getElementById('battleDone'); if (d) d.click(); closeSheet(); view = 'farm'; setView(); refresh(); });
    ok(await vp.evaluate(() => !document.querySelector('.gy-gate') && !!document.querySelector('#builds .b-crypt image') && !!document.querySelector('.gy-tree image')), 'the graveyard has the old crypt by the tree and no gate');
    ok(await vp.evaluate(() => document.getElementsByTagName('*').length < 3000), 'pixel sprites stay light (each picture is one cached image, not hundreds of squares)');
    // no "farm" in anything the player reads (townsfolk names like Farmer are fine)
    const words = await vp.evaluate(() => { const out = []; const scan = t => { const m = t.match(/\bfarm(s|ing|ed)?\b/gi); if (m) out.push(...m) };
      for (const v of ['farm', 'horde', 'raid', 'market']) { view = v; setView(); refresh(); scan(document.body.innerText) }
      document.getElementById('menuBtn').click(); scan(document.getElementById('sheetBody').innerText); scan(howtoHTML().replace(/<[^>]+>/g, ' ')); closeSheet(); view = 'farm'; setView(); refresh();
      TOUR.forEach(t => scan(t.t + ' ' + t.x)); scan(newGameHTML().replace(/<[^>]+>/g, ' ')); return out; });
    ok(!words.length, 'no "farm" left in the words players see (' + words.join(',') + ')');
    await vp.evaluate(() => levelCard(['Test'])); await vp.waitForTimeout(6000);
    const lvl = await vp.evaluate(() => !!document.querySelector('#lvlUp .card'));
    await vp.evaluate(() => document.querySelector('#lvlUp .card').click());
    ok(lvl && await vp.evaluate(() => !document.querySelector('#lvlUp .card')), 'the level-up card is still up after 6 seconds, and a tap closes it');
    ok(await vp.evaluate(() => { const t = []; S.speed = 1; t.push(stepTime()); S.speed = 2; t.push(stepTime()); S.speed = 4; t.push(stepTime()); S.speed = 1; return t.join() === '1300,650,325' && FIGHT_FX > 1; }), 'fights: slower at ×1 (1.3 seconds a step, hit effects 35% longer than before), with ×2 and ×4');
    await vp.evaluate(() => { S.skipFights = true; S.horde = [{ id: 1, s: 'vamp', n: 'Vlad' }]; S.zid = 2; squadSel = [1]; view = 'raid'; setView(); refresh(); raid(0); });
    await vp.waitForTimeout(400);
    ok(await vp.evaluate(() => document.getElementById('battleDone').style.display !== 'none'), 'fights: "always skip" goes straight to the result');
    await vp.evaluate(() => { S.skipFights = false; const d = document.getElementById('battleDone'); if (d) d.click(); closeSheet(); });
    await vp.evaluate(() => { const o = JSON.parse(localStorage.getItem('graveacres.v1')); o.fast = true; delete o.speed; localStorage.setItem('graveacres.v1', JSON.stringify(o)); }); await vp.reload(); await vp.waitForTimeout(300);
    ok(await vp.evaluate(() => S.speed === 2), 'old saves with fast fights turned on keep ×2');
    await vp.close(); }
  // The version numbers in index.html and sw.js must agree, or phones keep serving the old files
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/../sw.js', 'utf8');
  const vs = [...html.matchAll(/\?v=(\d+)/g), ...sw.matchAll(/\?v=(\d+)/g), ...sw.matchAll(/grave-acres-v(\d+)/g)].map(m => m[1]);
  ok(vs.length >= 5 && new Set(vs).size === 1, 'version numbers match everywhere (v' + [...new Set(vs)].join(', v') + ')');
  // v37: town walls (half damage until two or more Lugnuts break them), Wallbreaker, tougher townsfolk, wrecked graves and repairs
  { const tp = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    tp.on('pageerror', e => errs.push(e.message));
    await tp.goto(GAME); await tp.waitForTimeout(300); await tp.click('#playBtn'); await tp.waitForTimeout(800); await tp.evaluate(() => closeSheet());
    const w = await tp.evaluate(() => {
      const sq = ids => ids.map((s, i) => makeZ({ id: i, s, n: 'Z' + i }, i));
      let lone = 0, loneHurt = true, pair = 0, overOnlyWhileUp = true, halved = true;
      for (let n = 0; n < 60; n++) {
        const r = simulate(sq(['brute', 'vamp', 'vamp', 'mummy', 'sprint']), townFoes(4), townWall(4));   // one Lugnut, Fort Turnip
        if (r.steps.some(s => s.kind === 'wallfall')) lone++;
        r.steps.filter(s => s.kind === 'wall').forEach(s => { if (!/hurts himself for \d+/.test(s.text)) loneHurt = false; });
        const r2 = simulate(sq(['brute', 'brute', 'brute', 'vamp']), townFoes(0), townWall(0));               // three Lugnuts, Pickleton
        const fall = r2.steps.findIndex(s => s.kind === 'wallfall'); if (fall >= 0) pair++;
        r2.steps.forEach((s, j) => { if (/over the wall/.test(s.text) && fall >= 0 && j > fall) overOnlyWhileUp = false; });
      }
      // half damage: the same hit lands for about half while the wall stands
      const hit = wall => { let t = 0; for (let n = 0; n < 400; n++) { const z = sq(['shamb']), f = [makeFoe(['farmer', 0, 999], 0, 1)]; simulate(z, f, wall); t += 999 * FOE_HP - f[0].hp; } return t; };
      const pr = hit(0) > 0 ? hit(500) / hit(0) : 1;
      const brute = SEEDS.find(s => s.id === 'brute');
      return { lone, loneHurt, pair, overOnlyWhileUp, pr, wallbreaker: brute.abName === 'Wallbreaker' && !brute.ab.armor && brute.ab.wallbreak > 0, foeHp: makeFoe(['farmer', 2, 10], 0, 1).max === 15 };
    });
    ok(w.lone === 0 && w.loneHurt, 'town wall: one Lugnut never breaks it, and hurts himself every time he slams it (' + w.lone + ' falls in 60)');
    ok(w.pair >= 50 && w.overOnlyWhileUp, 'town wall: two or more Lugnuts break it (' + w.pair + '/60), and "over the wall" hits stop once it breaks');
    ok(w.pr > .4 && w.pr < .62, 'town wall: zombies do about half damage while it stands (' + w.pr.toFixed(2) + ' of normal)');
    // v39: the wall breaks open in holes where the Lugnuts hit: 2 Lugnuts → 1 hole, then one more per Lugnut (3 → 2, 4 → 3).
    // Each hole lets one zombie through per round; zombies through it hit in full, the rest still hit from behind the wall at half damage.
    const hz = await tp.evaluate(() => {
      const sq = ids => ids.map((s, i) => makeZ({ id: i, s, n: 'Z' + i, v: 3 }, i));
      const out = { two: new Set(), three: {}, four: {}, perHoleOk: true, onceOk: true, textOk: true, ruleOk: true };
      const look = (r, tally) => {
        const f = r.steps.findIndex(s => s.kind === 'wallfall'); if (f < 0) return;
        const brk = r.steps[f], hitters = r.steps.filter(s => s.kind === 'wall' && s.rd === brk.rd).length;
        if (brk.holes.length !== Math.max(1, hitters - 1)) out.ruleOk = false;
        if (tally) tally[brk.holes.length] = (tally[brk.holes.length] || 0) + 1; else out.two.add(brk.holes.length);
        const crossed = new Set(), perRound = {};
        r.steps.forEach((s, j) => {
          if (s.kind === 'cross') { const id = s.a[1]; if (crossed.has(id)) out.onceOk = false; crossed.add(id); perRound[s.rd] = (perRound[s.rd] || 0) + 1; if (perRound[s.rd] > brk.holes.length) out.perHoleOk = false; }
          if (j > f && s.kind === 'hit' && s.a && s.a[0] === 'm') { const thru = crossed.has(s.a[1]); if (thru === /from behind the wall/.test(s.text)) out.textOk = false; }
        });
      };
      for (let n = 0; n < 60; n++) {
        look(simulate(sq(['brute', 'brute', 'vamp', 'vamp', 'mummy']), townFoes(0), townWall(0)));
        look(simulate(sq(['brute', 'brute', 'brute', 'vamp', 'mummy']), townFoes(0), townWall(0)), out.three);
        look(simulate(sq(['brute', 'brute', 'brute', 'brute', 'vamp']), townFoes(1), townWall(1)), out.four);
      }
      out.two = [...out.two]; return out;
    });
    ok(hz.ruleOk && hz.two.length === 1 && hz.two[0] === 1, 'wall holes: two Lugnuts always make exactly one hole; each extra Lugnut makes one more (' + JSON.stringify({ three: hz.three, four: hz.four }) + ')');
    ok((hz.three[2] || 0) > (hz.three[1] || 0) && (hz.four[3] || 0) > 0, 'wall holes: three Lugnuts usually make 2 holes, four make 3');
    ok(hz.perHoleOk && hz.onceOk && hz.textOk, 'wall holes: one zombie per hole per round gets through; only zombies through the wall hit in full, the rest hit from behind it');
    ok(await tp.evaluate(() => TOWNS.every((t, i) => !i || townWall(i) > townWall(i - 1)) && townWall(6) >= 4 * townWall(0) && townWall(0) >= 20), 'town walls get tougher town by town (' + (await tp.evaluate(() => TOWNS.map((t, i) => townWall(i)).join(', '))) + ')');
    ok(w.wallbreaker && w.foeHp, 'Lugnut is a Wallbreaker (no more Tough), and townsfolk have 50% more health');
    // a lost torch mob wrecks graves (not Ghost Peppers); a wrecked grave can't be planted and costs coins to repair
    const g = await tp.evaluate(() => {
      S.level = 10; S.coins = 1000; S.horde = []; S.nextMob = Date.now() + 1e6;
      S.plots = S.plots.map((q, i) => i < 10 ? (i % 2 ? { seed: 'pepper', t: Date.now() } : {}) : q === null ? null : {}); save(); refresh();
      resolveMob(true); closeSheet();
      const ruined = S.plots.map((q, i) => q && q.ruin ? i : -1).filter(i => i >= 0);
      const peppers = S.plots.filter(q => q && q.seed === 'pepper').length;
      const want = ruinCount(mobForce().length);
      const coins = S.coins, cost = RUIN_COST();
      return { ruined, peppers, want, state: plotState(S.plots[ruined[0]]), coins, cost, open: S.plots.filter(isOpen).length };
    });
    ok(g.ruined.length === g.want && g.want === 4 && g.peppers === 5 && g.state === 'ruined', 'torch mob: a big mob wrecks 4 graves and leaves every Ghost Pepper alone (' + g.ruined.length + ' wrecked)');
    await tp.click('#field .plot >> nth=' + g.ruined[0]); await tp.waitForTimeout(650);
    const sheet = await tp.evaluate(() => document.getElementById('sheetBody').innerText);
    ok(/Wrecked grave/.test(sheet) && /Repair all 4/.test(sheet), 'tapping a wrecked grave offers a repair (and repair all), not the seed picker');
    await tp.click('#sheetBody .toolbar button.gold'); await tp.waitForTimeout(400);
    const after = await tp.evaluate(i => ({ p: S.plots[i], coins: S.coins, left: S.plots.filter(q => q && q.ruin).length }), g.ruined[0]);
    ok(after.p && !after.p.ruin && !after.p.seed && after.coins === g.coins - g.cost && after.left === 3, 'repairing a grave costs ' + g.cost + ' coins and opens it for planting again');
    // v40: torch mobs set zombies on fire (mob fights only), the fire burns each turn, and few who fall to a mob crawl back
    const fire = await tp.evaluate(() => {
      const sq = ids => ids.map((s, i) => makeZ({ id: i, s, n: 'Z' + i, v: 3 }, i));
      S.level = 7; S.beaten = { 0: 1, 1: 1, 2: 1 };
      const out = { raidFire: 0, burns: 0, ignites: 0, ignOk: true, dmgOk: true, turnsOk: true, dogOk: true, townTorch: TOWNS.some((t, i) => townFoes(i).some(f => f.torch)) };
      for (let n = 0; n < 60; n++) {
        out.raidFire += simulate(sq(['brute', 'brute', 'vamp', 'mummy']), townFoes(2), townWall(2)).steps.filter(s => s.kind === 'burn' || s.ign).length;
        const mine = sq(['mummy', 'brute', 'brute', 'sprint', 'sprint', 'sprint']), foes = mobForce().map((f, i) => makeFoe(f, i, f[3]));
        foes.forEach(f => { if (f.torch === (f.k === 'dog')) out.dogOk = false; });
        const r = simulate(mine, foes), left = {};
        r.steps.forEach((s, j) => {
          if (s.kind === 'hit' && s.a[0] === 'f' && s.t[0] === 'm') {
            const up = s.hp[0][s.t[1]] > 0, torch = foes[s.a[1]].torch;
            if (!!s.ign !== !!(up && torch)) out.ignOk = false;
            if (s.ign) { out.ignites++; left[s.t[1]] = BURN_TURNS; }
          }
          if (s.kind === 'burn') {
            out.burns++; const i = s.a[1], bd = Math.max(1, Math.round(mine[i].max * BURN)), lost = r.steps[j - 1].hp[0][i] - s.hp[0][i];
            if (!(left[i] > 0)) out.turnsOk = false; left[i]--;
            if (s.left !== (s.hp[0][i] > 0 ? left[i] : 0)) out.turnsOk = false;
            if (lost !== bd) out.dmgOk = false;
          }
        });
      }
      return out;
    });
    ok(fire.raidFire === 0 && !fire.townTorch && fire.dogOk, 'torch mob fire: only mob townsfolk carry torches (dogs just bite, and raids never burn)');
    ok(fire.ignOk && fire.ignites > 50, 'torch mob fire: every torch hit that leaves a zombie standing sets it on fire (' + fire.ignites + ' fires)');
    ok(fire.burns > 50 && fire.dmgOk && fire.turnsOk, 'torch mob fire: a burning zombie loses ' + 8 + '% of its health at the start of each of its next 2 turns, and another hit relights it (' + fire.burns + ' burns)');
    const crawl = await tp.evaluate(() => { const keep = S.horde, run = c => { let n = 0; for (let k = 0; k < 4000; k++) n += settleLosses([{ hp: 0, zid: -1 }], c).crawled; return n / 4000; }; const r = { mob: run(MOB_CRAWL), raid: run(CRAWL_HOME) }; S.horde = keep; return r; });
    ok(crawl.mob > .07 && crawl.mob < .13 && crawl.raid > .16 && crawl.raid < .24, 'zombies who fall to a torch mob crawl back about 1 in 10 times (' + crawl.mob.toFixed(2) + '); after a raid, 1 in 5 (' + crawl.raid.toFixed(2) + ')');
    // Spores splash damage really lands on a second townsperson (it was only written in the fight log in v37 to v39)
    const sp = await tp.evaluate(() => { let n = 0, bad = 0; for (let k = 0; k < 30; k++) { const r = simulate([makeZ({ id: 0, s: 'spore', n: 'S', v: 3 }, 0)], [0, 1, 2].map(i => makeFoe(['farmer', 1, 60], i, 1)));
      r.steps.forEach((s, j) => { if (s.kind === 'splash') { n++; const i = s.t[1], m = /for (\d+)/.exec(s.text); if (r.steps[j - 1].hp[1][i] - s.hp[1][i] !== +m[1]) bad++; } }); } return { n, bad }; });
    ok(sp.n > 20 && sp.bad === 0, 'Spores: splash damage takes health off the second townsperson, exactly as the fight log says (' + sp.n + ' splashes)');
    // v41: the Bogsoak never catches fire, and each turn it puts out the fire on one burning squadmate
    const bog = await tp.evaluate(() => {
      const sq = ids => ids.map((s, i) => makeZ({ id: i, s, n: 'Z' + i, v: 3 }, i));
      S.level = 8; S.beaten = { 0: 1, 1: 1, 2: 1 };
      const out = { soggy: 0, douses: 0, bogBurned: false, wrongText: false, outOk: true, onlyBurning: true, stillHits: true };
      for (let n = 0; n < 80; n++) {
        const mine = sq(['bog', 'bog', 'brute', 'sprint', 'mummy']), foes = mobForce().map((f, i) => makeFoe(f, i, f[3])), r = simulate(mine, foes);
        const fire = {};
        r.steps.forEach(s => {
          if (s.kind === 'hit' && s.a[0] === 'f' && s.t[0] === 'm' && mine[s.t[1]].k === 'bog') { if (s.ign) out.bogBurned = true; if (foes[s.a[1]].torch && s.hp[0][s.t[1]] > 0) { if (/too soggy to burn/.test(s.text)) out.soggy++; else out.wrongText = true; } }
          if (s.kind === 'burn' && mine[s.a[1]].k === 'bog') out.bogBurned = true;
          if (s.ign) fire[s.t[1]] = BURN_TURNS;
          if (s.kind === 'burn') { if (!(fire[s.a[1]] > 0)) out.outOk = false; fire[s.a[1]]--; }
          if (s.kind === 'douse') { out.douses++; if (mine[s.a[1]].k !== 'bog' || !(fire[s.t[1]] > 0)) out.onlyBurning = false; fire[s.t[1]] = 0; }
        });
      }
      // a Bogsoak still attacks on the turn it douses
      const r2 = simulate(sq(['bog', 'shamb']), [makeFoe(['farmer', 3, 999, 1, 'torch'], 0, 1)]);
      r2.steps.forEach((s, j) => { if (s.kind === 'douse') { const nx = r2.steps[j + 1]; if (!nx || nx.a[1] !== s.a[1] || nx.a[0] !== 'm') out.stillHits = false; } });
      return out;
    });
    ok(!bog.bogBurned && !bog.wrongText && bog.soggy > 50, 'Bogsoak: torches never set it on fire ("too soggy to burn", ' + bog.soggy + ' times)');
    ok(bog.douses > 30 && bog.onlyBurning && bog.outOk && bog.stillHits, 'Bogsoak: each turn it puts out one burning squadmate (that zombie stops burning), and still attacks (' + bog.douses + ' fires put out)');
    const dp = await tp.evaluate(() => { const keep = S.horde; S.horde = [{ id: 1, s: 'vamp' }, { id: 2, s: 'moss' }, { id: 3, s: 'bog' }];
      const r = { def: defenders(2).map(z => z.s).join(','), raid: strongest(2).map(z => z.s).join(',') }; S.horde = keep; return r; });
    // v42: every fighter has its own voice; hurt and knocked-out sounds render without errors and none is silent
    const snd = await tp.evaluate(async () => { const keep = [AC, SG, NOISE, S.sound, S.sfxVol]; S.sound = true; S.sfxVol = 1;
      const render = async fn => { const sr = 22050; AC = new OfflineAudioContext(1, sr * 1.2, sr); SG = AC.createGain(); SG.connect(AC.destination); NOISE = AC.createBuffer(1, sr * .2, sr); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        fn(); const x = (await AC.startRendering()).getChannelData(0); let pk = 0, last = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; if (a > .003) last = i; } return { pk, len: last / sr }; };
      const kinds = Object.keys(MOVES), res = { allVoiced: kinds.every(k => VOICE[k]), quiet: [], longer: true, loud: 0 };
      for (const k of kinds) { const o = await render(() => fightSfx.ouch({ k, idx: 0 })), d = await render(() => fightSfx.die({ k, idx: 0 }));
        if (o.pk < .02) res.quiet.push('hurt ' + k); if (d.pk < .02) res.quiet.push('knocked out ' + k); if (!(d.len > o.len + .3)) res.longer = false; res.loud = Math.max(res.loud, o.pk, d.pk); }
      res.twoFarmers = voiceMul({ k: 'farmer', idx: 0 }) !== voiceMul({ k: 'farmer', idx: 1 }); res.mutantDeeper = voiceMul({ k: 'shamb', idx: 0, mut: 1 }) < voiceMul({ k: 'shamb', idx: 0 });
      [AC, SG, NOISE, S.sound, S.sfxVol] = keep; return res; });
    ok(snd.allVoiced && !snd.quiet.length && snd.loud < .5, 'fight sounds: every zombie and townsperson has its own voice for getting hurt and for getting knocked out ' + (snd.quiet.length ? JSON.stringify(snd.quiet) : ''));
    ok(snd.longer && snd.twoFarmers && snd.mutantDeeper, 'fight sounds: a knock-out cry lasts longer than a hurt grunt, two of the same kind sound different, and mutants sound deeper');
    ok(dp.def === 'vamp,bog' && dp.raid === 'vamp,moss', 'home defense picks a Bogsoak over a stronger Mossback (' + dp.def + '); raids still go by plain power (' + dp.raid + ')');
    await tp.close(); }
  // v35: fights glide, and no fighter is ever squashed, stretched or tilted at an odd angle (only slides and exact quarter turns)
  { const tp = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    tp.on('pageerror', e => errs.push(e.message));
    await tp.goto(GAME); await tp.waitForTimeout(300); await tp.click('#playBtn'); await tp.waitForTimeout(800);
    await tp.evaluate(() => { closeSheet(); S.level = 12; S.horde = []; ['brute', 'brute', 'sprint', 'vamp', 'spore', 'mummy', 'moss'].forEach((s, i) => S.horde.push({ id: S.zid++, s, n: 'Z' + i })); S.nextMob = Date.now() + 1e6; save(); refresh(); });
    await tp.click('nav button[data-v=raid]'); await tp.waitForTimeout(300); await tp.evaluate(() => pickSquad(4)); await tp.waitForTimeout(650); await tp.click('#sheetBody button.gold');
    const fm = await tp.evaluate(() => new Promise(res => { const t0 = performance.now(), seen = new Map(), bad = new Set(); let frames = 0;
      const ok = m => { if (m === 'none') return true; const v = m.match(/^matrix\(([^)]+)\)$/); if (!v) return false; return v[1].split(',').slice(0, 4).map(Number).every(x => { const r = Math.abs(Math.round(x * 1000) / 1000); return r === 0 || r === 1; }); };
      const tick = () => { frames++; document.querySelectorAll('#battle .u').forEach((u, i) => [u, u.querySelector('.b'), u.querySelector('.a svg')].forEach((el, j) => { if (!el) return; const m = getComputedStyle(el).transform; const k = i + '/' + j; if (!seen.has(k)) seen.set(k, new Set()); seen.get(k).add(m); if (!ok(m)) bad.add(m); }));
        if (performance.now() - t0 < 4000) requestAnimationFrame(tick); else res({ frames, most: Math.max(...[...seen.values()].map(s => s.size)), bad: [...bad].slice(0, 3) }); }; requestAnimationFrame(tick); }));
    ok(fm.bad.length === 0, 'fights: fighters only slide or turn in exact quarter turns, never squashed, stretched or tilted ' + (fm.bad.length ? JSON.stringify(fm.bad) : ''));
    ok(fm.most > fm.frames * .4, 'fights: moves glide smoothly (a fighter took ' + fm.most + ' positions in ' + fm.frames + ' screen refreshes)');
    // v42: no building in the skyline floats: each one's base stands below the horizon (where the sky picture ends), on its own footing
    const sky = await tp.evaluate(() => { const st = document.querySelector('#battle .stage'), r0 = st.getBoundingClientRect(), horizon = parseFloat(getComputedStyle(st).backgroundSize.split(',')[0].split(' ')[1]);
      return { horizon, spans: [...document.querySelectorAll('#skyline span')].map(sp => { const r = sp.getBoundingClientRect(), a = getComputedStyle(sp, '::after'); return { base: Math.round(r.bottom - r0.top), footing: a.content !== 'none' && /url\(/.test(a.backgroundImage) && a.width === '56px' }; }) }; });
    ok(sky.spans.length === 5 && sky.spans.every(x => x.base > sky.horizon && x.footing), 'fight skyline: every building stands below the horizon (' + sky.horizon + 'px) on its own footing (bases at ' + sky.spans.map(x => x.base).join(', ') + 'px)');
    await tp.close(); }
  // v45: critters scurry in while the graveyard is on screen, nibble crops if left alone, and can be squashed with a tap
  { const cp = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    cp.on('pageerror', e => errs.push(e.message));
    await cp.goto(GAME); await cp.waitForTimeout(300); await cp.click('#playBtn'); await cp.waitForTimeout(800);
    await cp.evaluate(() => { closeSheet(); S.level = 5; S.coins = 100; S.nextMob = Date.now() + 1e6; S.plots = Array.from({ length: 20 }, () => ({ seed: 'radish', t: Date.now() - 5000, w: 1 })); save(); refresh();
      Object.assign(CRIT, { first: [0, 0], gap: [0, 0], pair: 0, eat: .5 }); CRIT.kinds.rat.speed = CRIT.kinds.beetle.speed = 10; window.NO_CRITTERS = 0; });
    const came = await cp.waitForFunction(() => crits.length > 0 && document.querySelectorAll('#critters .critter').length > 0, null, { timeout: 5000 }).then(() => true, () => false);
    const bit = await cp.waitForFunction(() => S.plots.some(q => !q.seed), null, { timeout: 6000 }).then(() => true, () => false);
    const shown = await cp.evaluate(() => { const i = S.plots.findIndex(q => !q.seed); return i >= 0 && S.stats.eaten >= 1 && document.querySelectorAll('#field .plot')[i].classList.contains('empty') && crits.every(c => c.i !== i || c.state === 'flee'); });
    ok(came && bit && shown && await cp.evaluate(() => document.querySelectorAll('#field > *').length === 20), 'critters: one scurries in on the graveyard screen and, left alone, eats a whole crop in one bite (the grave is left empty and the critter runs off); the 20 graves stay the only things in #field');
    // squash one while it's nibbling (it holds still then)
    await cp.waitForFunction(() => crits.some(c => c.state === 'eat'), null, { timeout: 5000 }).catch(() => {});
    const before = await cp.evaluate(() => { CRIT.eat = 60; CRIT.gap = [999, 999]; critNext = Date.now() + 1e9; S.xp = 0; const c = crits.find(c => c.state === 'eat'); window.__victim = c; const r = c.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, n: crits.length, coins: S.coins, sq: S.stats.squashed }; });
    await cp.touchscreen.tap(before.x, before.y); await cp.waitForTimeout(250);
    const after = await cp.evaluate(() => ({ n: crits.length, gone: !crits.includes(__victim), coins: S.coins, sq: S.stats.squashed, splat: !!document.querySelector('#critters .critter.squashed'), sheet: $('sheet').classList.contains('show') }));
    ok(after.gone && after.coins === before.coins + 2 && after.sq === before.sq + 1 && after.splat && !after.sheet, 'critters: tapping one squashes it flat (+2 coins), and the tap never falls through to the grave under it' + (after.splat && !after.sheet ? '' : ' ' + JSON.stringify({ before, after })));
    // v49: opening a menu used to make every critter vanish (a free way to get rid of one). Now it freezes them where they are:
    // nothing gets eaten while the menu is up, and when it closes they carry on, one that was nibbling waiting at least a second
    await cp.evaluate(() => { CRIT.eat = .8; CRIT.gap = [0, 0]; critNext = 0; });
    await cp.waitForFunction(() => crits.some(c => c.state === 'eat'), null, { timeout: 5000 }).catch(() => {});
    const menu = await cp.evaluate(async () => { const c = crits.find(c => c.state === 'eat'), crops = S.plots.filter(q => q.seed).length, x = c.x, y = c.y; CRIT.gap = [999, 999]; critNext = Date.now() + 1e9;
      openSheet('<h3>Test menu</h3>'); await new Promise(r => setTimeout(r, 1800));   // longer than a bite takes
      const o = { still: crits.includes(c) && c.x === x && c.y === y && c.el.isConnected, paused: $('critters').classList.contains('paused'), noBite: S.plots.filter(q => q.seed).length === crops };
      closeSheet(); await new Promise(r => setTimeout(r, 600)); o.grace = S.plots.filter(q => q.seed).length === crops && crits.includes(c); o.resumed = !$('critters').classList.contains('paused');
      window.__menuVictim = c; const r = c.el.getBoundingClientRect(); o.x = r.left + r.width / 2; o.y = r.top + r.height / 2; o.sq = S.stats.squashed; return o; });
    await cp.touchscreen.tap(menu.x, menu.y); await cp.waitForTimeout(200);
    const squashed = await cp.evaluate(sq => !crits.includes(__menuVictim) && S.stats.squashed === sq + 1, menu.sq);
    ok(menu.still && menu.paused && menu.noBite && menu.grace && menu.resumed && squashed, 'critters: opening a menu freezes them where they are (nothing eaten) instead of making them vanish; when it closes they carry on, at least 1.5 seconds before a bite, and can still be squashed' + (squashed && menu.grace ? '' : ' ' + JSON.stringify(menu)));
    // the same for another screen, and for the game going into the background (another app, a locked phone)
    await cp.evaluate(() => { CRIT.eat = .3; CRIT.gap = [0, 0]; critNext = 0; }); await cp.waitForFunction(() => crits.some(c => c.state !== 'flee'), null, { timeout: 4000 }).catch(() => {});
    const away = await cp.evaluate(async () => { view = 'horde'; setView(); await new Promise(r => setTimeout(r, 120)); const n = crits.length, hunting = crits.filter(c => c.state !== 'flee'); CRIT.gap = [999, 999]; critNext = Date.now() + 1e9;
      const crops = S.plots.filter(q => q.seed).length; await new Promise(r => setTimeout(r, 2500));
      const o = { kept: hunting.length > 0 && crits.length === n && $('critters').classList.contains('paused'), same: crops === S.plots.filter(q => q.seed).length };
      // (one that had already eaten finishes running off once you're back; the ones still hunting must all be there)
      CRIT.eat = 60; view = 'farm'; setView(); await new Promise(r => setTimeout(r, 700)); o.back = hunting.every(c => crits.includes(c)) && !$('critters').classList.contains('paused'); CRIT.eat = .3;   // (no bites while checking they came back)
      // background: catch one mid-nibble, then hide the game for longer than a bite takes
      CRIT.gap = [0, 0]; critNext = 0; for (let k = 0; k < 80 && !crits.some(c => c.state === 'eat'); k++) await new Promise(r => setTimeout(r, 50));
      CRIT.gap = [999, 999]; critNext = Date.now() + 1e9; const c = crits.find(c => c.state === 'eat'), ci = c ? c.i : -1;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'));
      o.bg = !!c && $('critters').classList.contains('paused'); await new Promise(r => setTimeout(r, 1200)); o.bgSame = !!c && crits.includes(c) && !!S.plots[ci].seed;
      delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 700));
      o.bgBack = !!c && !$('critters').classList.contains('paused') && crits.includes(c) && !!S.plots[ci].seed; return o; });
    ok(away.kept && away.same && away.back && away.bg && away.bgSame && away.bgBack, 'critters: another screen or the game going into the background freezes them too: nothing is eaten while you are away, and they are still there when you come back' + (away.back && away.bgBack ? '' : ' ' + JSON.stringify(away)));
    // rats skip Ghost Peppers; a beetle that goes for a Snaptrap gets snapped up (and the Snaptrap is fine); none before level 2
    const rules = await cp.evaluate(async () => { view = 'farm'; setView(); critClear(); const out = {};
      S.plots = Array.from({ length: 20 }, () => ({ seed: 'pepper', t: Date.now() - 5000, w: 1 })); out.ratPep = critTargets('rat').length; out.beetlePep = critTargets('beetle').length;
      S.xp = 0; tourQueued = false; closeSheet(); critClear(); CRIT.gap = CRIT.first = [999, 999]; critWasOK = true; critNext = Date.now() + 1e9; out.okBefore = critOK(); levelCard(['test']); out.lvlCard = !critOK(); $('lvlUp').innerHTML = ''; out.lvlCardGone = critOK(); S.plots = Array.from({ length: 20 }, () => ({ seed: 'trap', t: Date.now() - 5000, w: 1 })); const sn = S.stats.snapped; critSpawn('beetle', 7);
      await new Promise(r => setTimeout(r, 1500)); out.snapped = S.stats.snapped === sn + 1 && S.plots[7].seed === 'trap'; critClear();
      S.level = 1; out.lvl1 = !critOK(); S.level = 5; window.NO_CRITTERS = 1; return out; });
    ok(rules.ratPep === 0 && rules.beetlePep === 20 && rules.snapped && rules.lvl1 && rules.lvlCard && rules.lvlCardGone, 'critters: rats never go for a Ghost Pepper, a beetle that reaches a Snaptrap gets snapped up, none come before level 2, and they freeze while the level-up card is showing' + (rules.snapped ? '' : ' ' + JSON.stringify(rules)));
    // v45: the countdown and a thin growth bar sit along the bottom edge of the grave, under the crop; every growing stage sways
    const lay = await cp.evaluate(() => { critClear(); window.NO_CRITTERS = 1; S.plots = Array.from({ length: 20 }, (q, i) => ({ seed: i % 2 ? 'corn' : 'shamb', t: Date.now() - 20000, w: 1 })); renderField();
      const P = document.querySelector('#field .plot'), r = e => e.getBoundingClientRect(), pr = r(P), bar = r(P.querySelector('.bar')), tm = r(P.querySelector('.tm'));
      return { barThin: bar.height <= 4, barLow: bar.bottom >= pr.bottom - 3 && bar.top >= pr.bottom - 8, tmLow: tm.top >= pr.bottom - 7 && tm.left < pr.left + pr.width * .3,
        sway: ['sprout', 'dirt', 'wilt', 'corn_g', 'shamb_g', 'bog_g'].every(k => /class="ic px f4 sway/.test(art(k)) && art(k).match(/<image/g).length === 4) }; });
    ok(lay.barThin && lay.barLow && lay.tmLow, 'graves: the countdown sits at the bottom-left corner and a thin growth bar along the bottom edge, both below the crop');
    ok(lay.sway, 'every growing stage (seedlings, in-between pictures, stirring dirt, withered stalks) has 4 frames of gentle motion');
    await cp.close(); }
  // v40: on screen, a zombie a torch hits gets a flickering flame; skipping to the end puts every fire out
  { const tp = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    tp.on('pageerror', e => errs.push(e.message));
    await tp.goto(GAME); await tp.waitForTimeout(300); await tp.click('#playBtn'); await tp.waitForTimeout(800);
    await tp.evaluate(() => { closeSheet(); S.level = 6; S.beaten = { 0: 1 }; S.horde = []; ['brute', 'brute', 'mummy'].forEach((s, i) => S.horde.push({ id: S.zid++, s, n: 'Z' + i })); S.nextMob = Date.now() + 1e6; save(); refresh();
      window.__snd = { ouch: 0, die: 0, impact: 0 }; for (const k of ['ouch', 'die', 'impact']) { const f = fightSfx[k]; fightSfx[k] = (...a) => { __snd[k]++; return f(...a); }; }
      mobForce = () => [['farmer', 4, 999, 1, 'torch'], ['farmhand', 4, 999, 1, 'torch']]; resolveMob(false); });
    const lit = await tp.waitForFunction(() => { const f = document.querySelector('#battle .u .flame'); return f && !f.closest('.foe') && f.querySelector('svg') && f.querySelector('.f2') ? true : false; }, null, { timeout: 20000 }).then(() => true, () => false);
    const log = await tp.evaluate(() => document.getElementById('log').innerText);
    ok(lit && /sets them on fire/.test(log), 'torch mob fight: a zombie a torch hits catches a flickering flame, and the log says so');
    const heard = await tp.evaluate(() => __snd);
    ok(heard.impact > 0 && heard.ouch > 0, 'fight sounds: every blow lands with a thump and the one hit cries out (' + JSON.stringify(heard) + ')');
    await tp.click('#skipBtn'); await tp.waitForTimeout(400);
    ok(await tp.evaluate(() => !document.querySelector('#battle .flame') && /burned up for good|mob/i.test(document.getElementById('result').innerText)), 'skipping to the end puts every fire out, and the result says the fallen burned up');
    await tp.close(); }
  // v34: the graveyard's tree sways through 8 pixel frames (no slanting), the fog and lights glide; every town has its own building
  { const tp = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    tp.on('pageerror', e => errs.push(e.message));
    await tp.goto(GAME); await tp.waitForTimeout(300); await tp.click('#playBtn'); await tp.waitForTimeout(800); await tp.evaluate(() => closeSheet());
    const sm = []; for (let i = 0; i < 12; i++) { sm.push(await tp.evaluate(() => [getComputedStyle(document.querySelector('.fog>i')).transform, getComputedStyle(document.querySelector('.wisp')).transform, getComputedStyle(document.querySelector('.gy-tree')).transform, document.querySelectorAll('.gy-tree image').length])); await tp.waitForTimeout(120); }
    const n = k => new Set(sm.map(r => r[k])).size;
    ok(n(0) >= 10 && n(1) >= 10 && sm.every(r => r[2] === 'none' && r[3] === 8), 'graveyard: fog and lights glide smoothly, the tree sways through 8 pixel frames without slanting (' + n(0) + ' fog / ' + n(1) + ' light positions in 12 looks)');
    await tp.evaluate(() => { S.level = 12; save(); refresh(); }); await tp.click('nav button[data-v=raid]'); await tp.waitForTimeout(300);
    const towns = await tp.evaluate(() => { const keys = TOWNS.map((t, i) => townArt(i)); return { keys, unique: new Set(keys).size === TOWNS.length && keys.every(k => ART_KEYS.includes(k) && k !== 'house'), rows: [...document.querySelectorAll('#raidPick .row .em image')].map(im => im.getAttribute('href')) }; });
    const own = await tp.evaluate(() => TOWNS.map((t, i) => (art(townArt(i)).match(/href="([^"]+)"/) || [])[1]));
    ok(towns.unique && own.every(h => towns.rows.includes(h)), 'every town has its own building in the town list (' + towns.keys.join(', ') + ')');
    await tp.close(); }
  // v30: the title screen moves in crisp pixel steps: the logo and hand only slide (no tilting, spinning or zooming), and leaving doesn't zoom
  { const tp = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    tp.on('pageerror', e => errs.push(e.message));
    await tp.goto(GAME); const seen = [];
    for (let i = 0; i < 14; i++) { await tp.waitForTimeout(370); seen.push(await tp.evaluate(() => ['.t-logo', '.t-hand', '.t-menu'].map(s => getComputedStyle(document.querySelector(s)).transform))); }
    const flat = seen.flat(), only2D = flat.every(t => t === 'none' || /^matrix\(1, 0, 0, 1, -?[\d.]+, -?[\d.]+\)$/.test(t));
    const moved = new Set(seen.map(r => r[0])).size > 1 && new Set(seen.map(r => r[1])).size > 1;
    ok(only2D && moved, 'title screen: the logo and hand move in flat pixel steps (no tilt, spin or zoom) ' + (only2D ? '' : JSON.stringify([...new Set(flat)].slice(0, 4))));
    await tp.click('#playBtn'); await tp.waitForTimeout(120);
    ok(await tp.evaluate(() => getComputedStyle(document.getElementById('title')).transform === 'none'), 'title screen: leaving fades out without zooming');
    await tp.close(); }
  // v28/v29: easy-to-read text. The reading font loads (and is saved for offline play), pixel lettering is only on a few big words, nothing visible is under 12px
  ok(['Jersey15', 'Atkinson-400', 'Atkinson-700', 'Atkinson-800'].every(f => sw.includes('./fonts/' + f + '.woff2') && fs.existsSync(__dirname + '/../fonts/' + f + '.woff2')), 'the reading font is in the game and saved for offline play');
  { const tp = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    tp.on('pageerror', e => errs.push(e.message));
    await tp.goto(GAME); await tp.waitForTimeout(300); await tp.click('#playBtn'); await tp.waitForTimeout(900);
    await tp.evaluate(() => { closeSheet(); S.level = 5; S.horde = [{ id: 1, s: 'brute', n: 'Mort', mut: true }, { id: 2, s: 'sprint', n: 'Pip' }]; refresh(); levelCard(['New seed: <b>Corn</b>']); });
    await tp.evaluate(() => document.fonts.ready);
    const t = await tp.evaluate(() => {
      const shown = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const texty = [...document.querySelectorAll('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && shown(e));
      const small = texty.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12 && !e.closest('.nb')).map(e => (e.id || e.className) + ':' + e.textContent.trim().slice(0, 20));
      const pixel = texty.filter(e => getComputedStyle(e).fontFamily.startsWith('Tiny5')).map(e => e.textContent.trim().slice(0, 20));
      const lv = document.querySelector('#lvlUp b.lv'), inner = document.querySelector('#lvlUp .card b:not(.lv)');
      return { loaded: document.fonts.check('16px Jersey15'), body: getComputedStyle(document.body).fontFamily, small, pixel,
        lvBig: lv && parseFloat(getComputedStyle(lv).fontSize) >= 20, innerInline: inner && getComputedStyle(inner).display === 'inline' && parseFloat(getComputedStyle(inner).fontSize) < 18 };
    });
    ok(t.loaded && t.body.startsWith('Jersey15'), 'reading text uses the soft pixel font Jersey 15, and it loads (' + t.body.split(',')[0] + ')');
    ok(t.small.length === 0, 'no visible text smaller than 12px ' + (t.small.length ? JSON.stringify(t.small.slice(0, 5)) : ''));
    ok(t.pixel.every(s => /^Level \d+!$/.test(s)), 'pixel lettering only on big words, not menus or tips ' + JSON.stringify(t.pixel));
    ok(t.lvBig && t.innerInline, 'level-up card: only "Level N!" is big; bold words in the message stay in the sentence');
    await tp.close(); }
  // Landscape is the main way to play on a phone: the whole graveyard and the Harvest button must fit with no scrolling
  // Computers and wide tablets get the same sideways layout (1366x768 laptop, 1920x1080 monitor, 1024x768 tablet)
  for (const [w, h] of [[844, 390], [667, 375], [667, 320], [1366, 768], [1920, 1080], [1024, 768]]) {   // 667x320 is a phone with the browser's bars showing
    const phone = w < 900;
    const lp = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone })).newPage();
    lp.on('pageerror', e => errs.push(e.message));
    await lp.goto(GAME); await lp.evaluate(() => { S.seen = 1; S.lastDay = today(); save(); }); await lp.reload(); await lp.waitForTimeout(400);
    // Sideways, the whole title screen fits: the logo on the left, Play and the menu on the right, nothing to scroll
    const tt = await lp.evaluate(() => { const t = document.getElementById('title'), R = q => t.querySelector(q).getBoundingClientRect();
      return { playTop: R('#playBtn').top, howBottom: R('#tHow').bottom, logoTop: R('.t-top').top, logoBottom: R('.t-top').bottom, logoRight: R('.t-top').right, menuLeft: R('.t-menu').left, scroll: t.scrollHeight - t.clientHeight }; });
    ok(tt.playTop >= 0 && tt.howBottom <= h && tt.logoTop >= 0 && tt.logoBottom <= h && tt.logoRight <= tt.menuLeft && tt.scroll <= 0, 'landscape ' + w + 'x' + h + ': title screen fits, Play is on screen (' + JSON.stringify(tt) + ')');
    await lp.click('#playBtn'); await lp.waitForTimeout(800);
    const fit = await lp.evaluate((h) => { const ps = [...document.querySelectorAll('#field .plot')].map(e => e.getBoundingClientRect()), hb = document.getElementById('harvestAll').getBoundingClientRect();
      const yd = [...document.querySelectorAll('#yard, #yard *')].filter(e => !e.closest('.fog')).map(e => e.getBoundingClientRect()).filter(r => r.width), nav = document.querySelector('nav').getBoundingClientRect(), side = document.getElementById('goal').getBoundingClientRect();
      return { bottom: Math.max(...ps.map(r => r.bottom)), minW: Math.min(...ps.map(r => r.width)), hb: hb.bottom, cols: getComputedStyle(document.getElementById('field')).gridTemplateColumns.split(' ').length, over: document.documentElement.scrollWidth - innerWidth,
        walls: document.querySelectorAll('.gy-side, .gy-pillar').length, backFence: document.querySelectorAll('.gy-back').length, yl: Math.round(Math.min(...yd.map(r => r.left)) - nav.right), yr: Math.round(side.left - Math.max(...yd.map(r => r.right))), yb: Math.round(h - Math.max(...yd.map(r => r.bottom))), fill: Math.round(100 * (Math.max(...yd.map(r => r.right)) - Math.min(...yd.map(r => r.left))) / (side.left - nav.right)) }; }, h);
    ok(fit.cols === 5 && fit.bottom <= h && fit.hb <= h && fit.over === 0 && fit.minW >= 50, 'landscape ' + w + 'x' + h + ': graveyard fits, 5 graves across (' + JSON.stringify(fit) + ')');
    if (!phone) ok(await lp.evaluate(() => { const n = document.querySelector('nav').getBoundingClientRect(), f = document.getElementById('fieldWrap').getBoundingClientRect(), hb = document.getElementById('harvestAll').getBoundingClientRect(); return n.right <= f.left && hb.left >= f.right - 1 && n.height < n.width * 6; }), 'computer ' + w + 'x' + h + ': tabs down the left, graveyard in the middle, Harvest all on the right (like a sideways phone)');
    // 80%, not the old 85%: the corner pillars used to stick out past the yard and count toward the width; the yard itself is limited by the screen's height
    ok(fit.walls === 0 && fit.backFence === 1 && fit.yl >= 0 && fit.yr >= 0 && fit.yb >= 0 && fit.fill >= 80, 'landscape ' + w + 'x' + h + ': graveyard (back fence only) fills the space without touching the buttons');
    // The zoom buttons sit in the empty sky above the yard: on screen, and not covering any grave or the gate
    const zb = await lp.evaluate(() => { const R = e => e.getBoundingClientRect(), ov = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top), z = R(document.querySelector('.zoomctl'));
      return { onScreen: z.top >= 0 && z.bottom <= innerHeight && z.right <= innerWidth, covers: [...document.querySelectorAll('#field .plot, .gy-gate')].some(e => ov(R(e), z)) }; });
    ok(zb.onScreen && !zb.covers, 'landscape ' + w + 'x' + h + ': zoom buttons on screen and clear of the graves and gate');
    if (w === 844) await lp.screenshot({ path: OUT + '/10-landscape.png' });
    // The mob warning must not push Harvest all, the goal or its Claim button off the screen (that column can't scroll)
    await lp.evaluate(() => { S.beaten = { 0: 1 }; S.horde = [{ id: 1, s: 'shamb' }]; S.stats.planted = 3; S.goal = 0; S.nextMob = Date.now() + 100e3; S.level = Math.max(S.level, 3); S.orders = [newOrder(), newOrder()]; closeSheet(); refresh(); }); await lp.waitForTimeout(200);
    const col = await lp.evaluate(() => { const R = id => document.querySelector(id).getBoundingClientRect(), floor = Math.min(R('#v-farm').bottom, innerHeight);
      return { floor, mobShown: R('#mobBanner').height > 0, hb: R('#harvestAll').bottom, mob: R('#mobBanner').bottom, claim: R('#goal button').bottom, order: document.querySelector('#orders .order') ? R('#orders').bottom : 0, orderShown: !!document.querySelector('#orders .order') }; });
    ok(col.mobShown && col.hb <= col.floor && col.mob <= col.floor && col.claim <= col.floor && col.order <= col.floor && (col.orderShown || h < 360), 'landscape ' + w + 'x' + h + ': with a mob warning and special orders, Harvest all, the warning, Claim and the order row are all on screen (the shortest phones hide the order row until the mob is dealt with) (' + JSON.stringify(col) + ')');
    await lp.close();
  }
  // ---- v47: the new economy (pacing, the living market, special orders, buildings, training, endless conquest) ----
  { const ep = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    ep.on('pageerror', e => errs.push(e.message));
    await ep.goto(GAME); await ep.waitForTimeout(300); await ep.click('#playBtn'); await ep.waitForTimeout(800);
    await ep.evaluate(() => { closeSheet(); if (typeof tourQueued !== 'undefined') tourQueued = false; S.nextMob = Date.now() + 1e9; S.level = 5; S.coins = 5000; S.bones = 0; S.plots = Array.from({ length: 20 }, () => ({})); save(); refresh(); });
    const r = await ep.evaluate(() => { const o = {}, T = Date.now(), ripe = (i, id, x = {}) => { S.plots[i] = Object.assign({ seed: id, t: Date.now() - (seed(id).time + 2) * 1000 }, x); };
      // pacing
      o.times = ['radish', 'corn', 'lily', 'spore'].map(k => seed(k).time).join(',');
      o.keep = witherWindow(seed('radish')) === 300 && witherWindow(seed('lily')) === 43200;
      o.clock = fmt(3900) === '1h 5m' && fmt(3600) === '1h' && fmt(60) === '1m' && fmt(150) === '2m 30s' && clock(3930) === '1:05:30' && clock(45) === '0:45';
      // the living market: each sale knocks 5% off, half the dip comes back each half-life, never below the floor; one crop is hot today
      window.NO_MARKET = 0; S.mkt = {}; const hot = hotCrop(), cold = SEEDS.find(q => q.type === 'crop' && S.level >= q.lvl && q.id !== hot && q.id !== 'corn').id;
      o.hot = !!hot && demand(hot) === MKT.hot && demand(cold) === 1;
      ripe(0, cold); ripe(1, cold); let c = S.coins; harvest(0, null, true); const first = S.coins - c; c = S.coins; harvest(1, null, true); const second = S.coins - c;
      o.dip = first === Math.round(sellOf(seed(cold))) && Math.abs(mktMult(cold) - .95 * .95) < 1e-6 && second === Math.round(sellOf(seed(cold)) * .95);
      S.mkt[cold].t -= MKT.half * 1000; o.recover = Math.abs(mktMult(cold) - (1 - (1 - .9025) * .5)) < 1e-6;
      mktSold(cold, 200); o.floor = Math.abs(mktMult(cold) - MKT.floor) < 1e-9;
      seedPicker(2); o.picker = document.getElementById('sheetBody').innerHTML.includes('sells for ' + priceNow(seed(cold))); closeSheet();
      // special orders: harvests go to an order first, a filled order pays well, a late one pays the normal price for what was sent
      S.mkt = {}; S.orders = []; S.nextOrder = Date.now() - 1; orderTick(); o.spawn = S.orders.length === 1 && S.orders[0].items.length >= 1 && S.orders[0].until > Date.now();
      S.orders = [{ id: 1, face: 'farmer', who: 'Tester', items: [['corn', 2, 0]], coins: 100, bones: 1, xp: 10, until: Date.now() + 3600e3 }];
      ripe(0, 'corn'); ripe(1, 'corn'); const b0 = S.bones, n0 = S.stats.orders; c = S.coins; harvest(0, null, true); o.toOrder = S.coins === c && S.orders[0].items[0][2] === 1;
      harvest(1, null, true); o.filled = S.orders.length === 0 && S.coins === c + 100 && S.bones === b0 + 1 && S.stats.orders === n0 + 1;
      S.orders = [{ id: 2, face: 'farmer', who: 'Late', items: [['pump', 3, 1]], coins: 999, bones: 0, xp: 5, until: Date.now() - 1 }]; c = S.coins; orderTick(); o.late = S.orders.length === 0 && S.coins === c + sellOf(seed('pump'));
      S.orders = [newOrder(), newOrder()]; S.nextOrder = Date.now() + 1e9; view = 'farm'; setView(); refresh(); o.card = document.querySelectorAll('#orders .row.order').length === 1 && /\+1 more/.test(document.getElementById('orders').textContent);
      view = 'market'; setView(); refresh(); const mt = document.getElementById('marketBody').innerText; o.board = /Special orders/.test(mt) && /Crop prices right now/.test(mt) && /Graveyard buildings/.test(mt) && document.querySelectorAll('#marketBody .row.order').length === 2;
      view = 'farm'; setView(); S.orders = []; window.NO_MARKET = 1; refresh();
      return o; });
    ok(r.times === '20,60,14400,7200' && r.keep && r.clock, 'pacing: quick crops take seconds and big ones hours, ripe crops wait 3× as long as they grew (at least 5 minutes), timers show hours');
    ok(r.hot && r.dip && r.recover && r.floor && r.picker, 'living market: one crop is hot today (×1.5), each sale knocks 5% off, half the dip comes back every 2 hours, prices never fall below 35%, and the seed list shows today\'s price');
    ok(r.spawn && r.toOrder && r.filled && r.late, 'special orders: one arrives on time, harvests fill it before being sold, a filled order pays its coins, bones and XP, and a late one pays the normal price for what was sent');
    ok(r.card && r.board, 'special orders show as one small row on the graveyard screen (the one running out first, and how many more) and in full in the Market, with today\'s prices and the buildings');
    // buildings
    const bl = await ep.evaluate(() => { const o = {}; S.level = 1; S.coins = 1000; S.bones = 0; S.build = {}; refresh();
      o.lots = document.querySelectorAll('#builds .bld').length === 6 && document.getElementById('field').children.length === 20 && !!document.querySelector('#builds .b-crypt.lot image');
      buildSheet('barrel'); o.locked = /Needs level 2/.test(document.getElementById('sheetBody').innerText) && document.querySelector('#sheetBody .toolbar .gold').disabled; closeSheet();
      S.level = 2; buyBuilding('barrel'); o.built = bLvl('barrel') === 1 && S.coins === 850 && S.stats.built >= 1;
      plant(5, 'corn'); o.watered = S.plots[5].w === 1;
      S.level = 15; S.coins = 1e6; S.plots[6] = { seed: 'lily', t: Date.now() - 3600e3, w: 1 }; const p0 = progress(S.plots[6]), r0 = rate(S.plots[6]); buyBuilding('barrel');
      o.keeps = bLvl('barrel') === 2 && Math.abs(progress(S.plots[6]) - p0) < .01 && Math.abs(rate(S.plots[6]) / r0 - (WATER * 1.05) / WATER) < 1e-9;
      S.build.barrel = 3; S.bones = 0; buyBuilding('barrel'); o.needBones = bLvl('barrel') === 3; S.bones = BUILD_BONES[3]; buyBuilding('barrel'); o.paidBones = bLvl('barrel') === 4 && S.bones === 0;
      const h0 = hordeCap(); S.build.crypt = 3; o.crypt = hordeCap() === h0 + 6;
      S.build.stall = 0; const om0 = orderMax(); S.build.stall = 5; o.stall = om0 === 2 && orderMax() === 5;
      S.build.yard = 5; refresh(); o.art = !!document.querySelector('#builds .b-yard.built image') && !!document.querySelector('#builds .b-barrel.built image');
      S.build = {}; S.plots = Array.from({ length: 20 }, () => ({})); refresh(); return o; });
    ok(bl.lots && bl.locked && bl.built && bl.watered && bl.art, 'buildings: six lots stand behind the fence (the 20 graves stay the only things in #field), each needs a level, and a Rain Barrel waters every new planting');
    ok(bl.keeps && bl.needBones && bl.paidBones, 'buildings: a Rain Barrel upgrade speeds up watered graves without losing their progress, and levels 4 and 5 take bones too');
    ok(bl.crypt && bl.stall, 'buildings: each Crypt level makes room for 2 more zombies, and the Market Stall raises how many orders you can hold');
    // training
    const tr = await ep.evaluate(() => { const o = {}, z = { id: 500, s: 'brute', n: 'Tess' }; S.horde = [z]; S.build = {}; S.coins = 1e6; S.bones = 0;
      trainZ(500); o.needYard = !z.t;
      S.build.yard = 1; for (let i = 0; i < 6; i++) trainZ(500); o.cap = z.t === TRAIN.per;
      S.build.yard = 2; trainZ(500); o.free = z.t === 5; trainZ(500); o.needBone = z.t === 5; S.bones = 10; trainZ(500); o.bone = z.t === 6 && S.bones === 9;
      const a = zStats({ id: 1, s: 'brute' }), t6 = zStats({ id: 1, s: 'brute', t: 6 }); o.boost = Math.abs(t6.atk / a.atk - 1.42) < 1e-9;
      releaseZ(500); o.sheet = /Training · level 6 of 20/.test(document.getElementById('sheetBody').textContent); closeSheet();
      const real = Math.random; try { Math.random = () => .84; const u = [{ zid: 500, hp: 0 }]; z.t = 15; o.crawlT = settleLosses(u).crawled === 1;
        S.horde.push({ id: 501, s: 'brute', n: 'Raw' }); o.crawl0 = settleLosses([{ zid: 501, hp: 0 }]).crawled === 0; } finally { Math.random = real; }
      return o; });
    ok(tr.needYard && tr.cap && tr.free && tr.needBone && tr.bone && tr.boost && tr.sheet, 'training: needs a Training Yard (4 levels per Yard level), +7% attack and health a level, bones from level 6, shown in the zombie\'s sheet');
    ok(tr.crawlT && tr.crawl0, 'training: a trained zombie that falls crawls home far more often (up to 85%)');
    // endless conquest and rebuilding
    const cq = await ep.evaluate(() => { const o = {}; S.level = 15; S.beaten = {}; for (let i = 0; i < 7; i++) S.beaten[i] = 1; S.rebuild = {};
      S.horde = Array.from({ length: 8 }, (_, i) => ({ id: 600 + i, s: 'vamp', n: 'V' + i }));
      o.front = frontier() === 7 && townsShown() === 9 && town(7).lvl === 11 && town(8).lvl === 12 && town(8).name !== town(7).name;
      o.harder = foePower(town(8), 8) > foePower(town(7), 7) && town(8).coins > town(7).coins;
      o.keep = [7, 8, 9, 10, 11].filter(i => town(i).keep).length === 1 && town(11).keep && town(11).name === KEEPS[0];
      view = 'raid'; setView(); renderRaid(); o.region = [...document.querySelectorAll('#raidPick h4')].some(h => /The Saltmarsh/.test(h.textContent));
      S.rebuild[3] = Date.now() + 600e3; renderRaid(); o.rebuildShown = rebuilding(3) > 0 && /rebuild/i.test(document.getElementById('raidPick').innerText);
      const before = S.stats.raids; raid(3); o.blocked = S.stats.raids === before && !fighting;
      S.horde = [{ id: 700, s: 'shamb', n: 'A' }, { id: 701, s: 'shamb', n: 'B' }, { id: 702, s: 'shamb', n: 'C' }]; squadSel = [700, 701, 702]; drawSquad(6); o.warn = /expect about \d+ of 3 to fall/i.test(document.getElementById('sheetBody').innerText); closeSheet();
      view = 'farm'; setView(); refresh(); return o; });
    ok(cq.front && cq.harder && cq.keep && cq.region, 'endless conquest: past The Capital new towns keep coming, region by region, each tougher and richer, with a lord\'s keep closing every region');
    ok(cq.rebuildShown && cq.blocked, 'a town you overrun takes time to rebuild, and can\'t be raided until it has');
    ok(cq.warn, 'the squad sheet warns how many zombies will likely fall before you send them');
    // torch mobs: a level table, and a mob that wins goes home to celebrate before the next one
    const mb = await ep.evaluate(() => { const o = {}; S.level = 10; o.table = mobForce()[0][3] === MOB_POWER[10]; S.level = 30; o.carry = mobForce()[0][3] === MOB_POWER[MOB_POWER.length - 1];
      S.level = 10; S.horde = []; S.nextMob = Date.now() - 1; resolveMob(true); closeSheet(); o.rest = S.nextMob - Date.now() >= (MOB_REST + 7) * 60e3 - 2000; return o; });
    ok(mb.table && mb.carry && mb.rest, 'torch mobs: strength comes from a level table (the last number carries on), and after a mob wins the next one takes '+15+' minutes longer');
    await ep.close();
  }
  // v48: the iPhone bug where graves stopped answering after a few minutes. On iPhones, a finger's lift-off goes to the picture
  // it first touched; if the game redrew that grave meanwhile (a crop ripening), the page never heard the lift-off, the finger
  // stayed "down" forever, and every later tap looked like half of a pinch and was ignored.
  { const tp = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
    tp.on('pageerror', e => errs.push(e.message));
    await tp.goto(GAME); await tp.waitForTimeout(300); await tp.click('#playBtn'); await tp.waitForTimeout(800);
    const r = await tp.evaluate(() => { closeSheet(); if (typeof tourQueued !== 'undefined') tourQueued = false; S.nextMob = Date.now() + 1e9; S.coins = 500;
      S.plots = Array.from({ length: 20 }, (q, i) => i === 0 ? { seed: 'corn', t: Date.now() - 30e3 } : i < 8 ? {} : null); save(); refresh();
      const pe = (type, el, id, primary) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: id, isPrimary: primary, pointerType: 'touch', clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); };
      const plots = () => document.querySelectorAll('#field .plot'), seedsOpen = () => document.getElementById('sheet').classList.contains('show') && /Plant in this grave/.test(document.getElementById('sheetBody').textContent);
      const o = {}, art0 = plots()[0].querySelector('.art svg');
      pe('pointerdown', art0, 41, true); S.plots[0].t = Date.now() - 70e3; renderField();
      o.held = art0.isConnected && !plots()[0].classList.contains('ready'); pe('pointerup', art0, 41, true); renderField(); o.redrawn = plots()[0].classList.contains('ready') && zPts.size === 0;
      pe('pointerdown', plots()[2], 51, true);   // a lift-off that never arrives
      pe('pointerdown', plots()[3], 52, true); pe('pointerup', plots()[3], 52, true); plots()[3].click(); o.tapWorks = seedsOpen() && zPts.size === 0; closeSheet();
      pe('pointerdown', plots()[4], 61, true); pe('pointerdown', plots()[5], 62, false); o.pinch = zPts.size === 2 && !!(zG && zG.pinch); pe('pointerup', plots()[5], 62, false); pe('pointerup', plots()[4], 61, true); o.pinchEnds = zPts.size === 0;
      pe('pointerdown', plots()[6], 71, true); dispatchEvent(new Event('pagehide')); o.leave = zPts.size === 0;
      S.coins = 5000; S.build = {}; renderBuilds(); const lot = document.querySelector('#builds .bld'); pe('pointerdown', lot, 81, true); const key0 = document.getElementById('builds').dataset.key; S.level = 5; renderBuilds();
      o.buildHeld = lot.isConnected && document.getElementById('builds').dataset.key === key0; pe('pointerup', lot, 81, true); renderBuilds(); o.buildRedrawn = !lot.isConnected;
      return o; });
    ok(r.held && r.redrawn, 'a grave that ripens under a finger waits for the finger to lift before it is redrawn (so iPhones don\'t lose the tap)');
    ok(r.tapWorks, 'a lift-off the page never heard doesn\'t freeze the graves: the next tap still opens the seed list');
    ok(r.pinch && r.pinchEnds && r.leave, 'a real two-finger pinch still works, and leaving the game forgets any finger that was down');
    ok(r.buildHeld && r.buildRedrawn, 'the building lots aren\'t redrawn under a finger either');
    // and with real touches: tap empty graves over and over while crops ripen around them
    await tp.evaluate(() => { S.coins = 1e5; S.plots = Array.from({ length: 20 }, (q, i) => i < 8 ? (i % 2 ? {} : { seed: 'radish', t: Date.now() - 19.6e3 }) : null); refresh(); });
    let opened = 0;
    for (let k = 0; k < 6; k++) {
      const [x, y] = await tp.evaluate(k => { const r = document.querySelectorAll('#field .plot')[1 + 2 * (k % 4)].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k);
      await tp.touchscreen.tap(x, y); await tp.waitForTimeout(650);
      if (await tp.evaluate(() => document.getElementById('sheet').classList.contains('show'))) opened++;
      await tp.evaluate(() => { closeSheet(); S.plots.forEach((q, i) => { if (q && q.seed) q.t = Date.now() - 19.6e3; }); });
    }
    ok(opened === 6, 'real taps on empty graves keep working while the crops next to them ripen (' + opened + '/6)');
    await tp.close();
  }
  // v47: a save from before the new economy keeps each growing grave the same share of the way done, and its goal
  { const mc = await b.newContext({ viewport: { width: 844, height: 390 } }); const mp = await mc.newPage(); mp.on('pageerror', e => errs.push(e.message));
    await mp.goto(GAME); await mp.waitForTimeout(300);
    await mp.evaluate(() => { const old = fresh(); delete old.econ; delete old.mkt; delete old.orders; delete old.build; delete old.rebuild; old.goal = 10; old.level = 6;
      old.plots = Array.from({ length: 20 }, (_, i) => i === 0 ? { seed: 'corn', t: Date.now() - 13500 } : i === 1 ? { seed: 'lily', t: Date.now() - 90e3 } : i < 8 ? {} : null);
      localStorage.setItem('graveacres.v1', JSON.stringify(old)); });
    await mp.reload(); await mp.waitForTimeout(500);
    const mg = await mp.evaluate(() => ({ econ: S.econ, goal: GOALS[S.goal].txt, corn: progress(S.plots[0]), lily: progress(S.plots[1]), fields: Array.isArray(S.orders) && typeof S.mkt === 'object' && typeof S.build === 'object' && typeof S.rebuild === 'object' }));
    ok(mg.econ === 2 && mg.goal === 'Harvest 500 crops' && Math.abs(mg.corn - .5) < .05 && Math.abs(mg.lily - .25) < .05 && mg.fields, 'old save: growing graves keep the same share of the way done under the new timers, the goal carries over, new fields filled in (' + JSON.stringify(mg) + ')');
    await mc.close();
  }
  ok(errs.length === 0, 'no page errors ' + (errs.length ? JSON.stringify(errs) : ''));
  await b.close();
  if (process.exitCode !== 1 && errs.length) process.exitCode = 1;
})();
