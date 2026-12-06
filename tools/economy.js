// Economy check (v47): a bot plays the real game code on a fast-forwarded clock, the way a person would, and we check
// that coins stay worth earning and the game lasts. It plants for the time it has (quick crops while it's playing,
// slow crops before it leaves), fills special orders, buys graves, buildings, training and upgrades, raises zombies,
// raids, and faces torch mobs.
// Usage: node tools/economy.js            (all players, with PASS/FAIL against the targets in docs/DESIGN.md)
//        node tools/economy.js regular 14 (one player for N days, with a day-by-day table)
const { launch, GAME } = require('./browser');
// Who plays: sessions of `len` minutes starting at these hours of each day (a 3-hour binge is one long session)
const PLAYERS = {
  binge:   { label: 'Binge: one 3-hour session',                 days: 1,  starts: [9],                        len: 180 },
  regular: { label: 'Regular: 10 minutes, 6 times a day',        days: 21, starts: [8, 11, 14, 17, 20, 23],    len: 10 },
  light:   { label: 'Light: 5 minutes, 3 times a day',           days: 28, starts: [8, 13, 21],                len: 5 },
};
// Targets: see "Economy" in docs/DESIGN.md
const TARGETS = {
  binge:   r => [['does not reach The Capital in 3 hours', !r.firsts['beat The Capital']], ['reaches at least Hayford', !!r.firsts['beat Hayford']], ['level 4 to 7 after 3 hours', r.final.level >= 4 && r.final.level <= 7]],
  regular: r => [['beats The Capital between day 8 and day 16', r.dayOf('beat The Capital') >= 8 && r.dayOf('beat The Capital') <= 16],
                 ['beats Mudbury on day 1', r.dayOf('beat Mudbury') <= 1],
                 ['always has something worth buying (never more than 2 days of coins piled up with nothing to spend them on)', r.maxIdleDays <= 2],
                 ['uses bones (spends at least half of what it earns)', r.bonesSpent >= r.bonesEarned * .5],
                 ['builds all six buildings by day 12', r.dayOf('all six buildings') <= 12],
                 ['still has upgrades left to buy on day 21', r.final.left > 0]],
  light:   r => [['beats The Capital between day 14 and day 35 (or not yet after 4 weeks)', !r.firsts['beat The Capital'] || r.dayOf('beat The Capital') >= 14], ['beats Mudbury by day 3', r.dayOf('beat Mudbury') <= 3]],
};
async function play(page, who) {
  return page.evaluate(P => {
    const START = Date.UTC(2026, 11, 7, 6, 0) + new Date().getTimezoneOffset() * 6e4;   // a Monday, 6 am on this computer's clock
    let T = START; const RealDate = Date;
    class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }
    window.Date = FakeDate;
    const noop = () => {};
    for (const f of ['refresh', 'save', 'toast', 'floatAt', 'buzz', 'renderField', 'hud', 'openSheet', 'levelCard', 'popArt', 'coinsFrom', 'flyArt', 'bump', 'renderGoal', 'renderBuilds', 'renderOrdersCard', 'crumbs']) try { eval(f + '=noop'); } catch (e) {}
    closeSheet = noop; window.NO_CRITTERS = 1;
    S = fresh(); S.sound = false; started = true; view = 'farm'; newDay();
    const earned = {}, spent = {}, firsts = {}, days = [], log = [];
    let bonesEarned = 0, bonesSpent = 0, played = 0, lastRaid = -1e9, idleSince = null, maxIdle = 0;
    const track = (src, fn) => { const c0 = S.coins, b0 = S.bones; const r = fn(); const d = S.coins - c0, db = S.bones - b0; if (d > 0) earned[src] = (earned[src] || 0) + d; else if (d < 0) spent[src] = (spent[src] || 0) - d; if (db > 0) bonesEarned += db; else bonesSpent -= db; return r; };
    const mark = k => { if (!(k in firsts)) firsts[k] = { day: Math.floor((T - START) / 864e5) + 1, hours: Math.round((T - START) / 36e5 * 10) / 10, played: Math.round(played) }; };
    const crops = () => SEEDS.filter(s => s.type === 'crop' && S.level >= s.lvl), zoms = () => SEEDS.filter(s => s.type === 'zom' && S.level >= s.lvl);
    const grow = s => s.time / (cropSpeed(s.id) * WATER * (1 + .05 * Math.max(0, bLvl('barrel') - 1)) * (s.id === 'trap' ? BLOOD_SPEED : 1));
    const keep = s => witherWindow(s) * (s.id === 'radish' ? CARROT_KEEP : 1);
    // the cost of everything still worth buying right now (graves, the next level of each building you can build, upgrades, training for the squad)
    const leftToBuy = () => {
      let a = S.plots.reduce((t, q, i) => t + (q === null ? PLOT_COST[i] : 0), 0);
      BUILDINGS.forEach(b => { const l = bLvl(b.id); if (l < 5 && S.level >= b.lvl[l]) a += b.cost[l]; });
      crops().forEach(s => { const u = upOf(s.id); for (const t of ['y', 's']) if (u[t] < UP_MAX) a += upCost(s, t, u[t]); });
      strongest(squadCap()).forEach(z => { if ((z.t || 0) < trainCap()) a += trainCost(z).coins; });
      return a;
    };
    const cheapestBuy = () => {
      let best = Infinity; const i = S.plots.indexOf(null); if (i >= 0) best = PLOT_COST[i];
      BUILDINGS.forEach(b => { const l = bLvl(b.id); if (l < 5 && S.level >= b.lvl[l]) best = Math.min(best, b.cost[l]); });
      strongest(squadCap()).forEach(z => { if ((z.t || 0) < trainCap()) best = Math.min(best, trainCost(z).coins); });
      crops().forEach(s => { const u = upOf(s.id); for (const t of ['y', 's']) if (u[t] < UP_MAX) best = Math.min(best, upCost(s, t, u[t])); });
      return best;
    };
    function raidTown(ti) {
      const t = town(ti), squad = strongest(squadCap()), mine = squad.map(makeZ), r = simulate(mine, townFoes(ti), townWall(ti));
      settleLosses(mine); S.stats.raids++;
      if (r.win) { const L = loot(t, ti); S.coins += L.coins; S.bones += L.bones; gainXP(L.xp); S.beaten[ti] = wins(ti) + 1; S.stats.wins++; S.rebuild[ti] = Date.now() + REBUILD(ti) * 60e3; promote(mine); rollChest(L, ti); }
      return r.win;
    }
    const DAY = 864e5, CHECK = 15e3, endT = START + P.days * DAY;
    // the next time a session starts after time t
    const nextStart = t => { const d0 = Math.floor((t - START) / DAY); for (let d = d0; d <= d0 + 1; d++) for (const h of P.starts) { const s = START + d * DAY + (h - 6) * 36e5; if (s > t) return s; } return t + DAY; };
    let sessEnd = 0; T = START + (P.starts[0] - 6) * 36e5; sessEnd = T + P.len * 6e4;
    while (T < endT) {
      if (T >= sessEnd) { const ns = nextStart(T); T = ns; sessEnd = ns + P.len * 6e4; if (T >= endT) break; }
      const leftSess = (sessEnd - T) / 1000, away = (nextStart(sessEnd) - sessEnd) / 1000, last = leftSess <= CHECK / 1000;
      newDay(); if (S.claimedDay !== today()) track('daily', () => claimStreak());
      if (S.quests) S.quests.list.forEach((q, i) => track('daily', () => claimJob(i))); track('daily', () => claimBonus());
      track('goals', () => { while (GOALS[S.goal] && GOALS[S.goal].have() >= GOALS[S.goal].need) claimGoal(); });
      if (mobUnlocked()) { if (!S.nextMob) scheduleMob(); if (T >= S.nextMob) { const h0 = S.horde.length, w0 = S.stats.mobWins, f = mobForce(); track('mobs', () => resolveMob(true));
        if (P.debugFrom && T - START >= (P.debugFrom - 1) * DAY) log.push('d' + (Math.floor((T - START) / DAY) + 1) + ' mob of ' + f.length + ' (x' + f[0][3].toFixed(2) + ') ' + (S.stats.mobWins > w0 ? 'won' : 'LOST') + ' horde ' + h0 + '→' + S.horde.length + ' avgT ' + (defenders(squadCap()).reduce((a, z) => a + (z.t || 0), 0) / Math.max(1, defenders(squadCap()).length)).toFixed(1)); } }
      track('orders', () => orderTick());
      track('repairs', () => { const r = S.plots.map((q, i) => q && q.ruin ? i : -1).filter(i => i >= 0); if (r.length && S.coins >= RUIN_COST() * r.length) repairGraves(r); });
      // harvest (zombies only if there's room: release the weakest for a stronger one)
      track('harvest', () => S.plots.forEach((q, i) => { const st = plotState(q); if (st === 'withered') { S.plots[i] = {}; S.stats.withered++; }
        else if (st === 'ready') { if (seed(q.seed).type === 'zom' && S.horde.length >= hordeCap()) { const weak = [...S.horde].sort((a, b) => zPower(a) - zPower(b))[0]; if (weak && !weak.t && seed(weak.s).cost < seed(q.seed).cost) doRelease(weak.id, seed(weak.s).sell * (weak.mut ? 2 : 1)); } harvest(i, null, true); } }));
      if (!bLvl('barrel')) S.plots.forEach(q => { if (q && q.seed && plotState(q) === 'grow' && !q.w) regrow(q, () => { q.w = 1; }); });
      // spending, cheapest worthwhile thing first, keeping enough for seeds
      const reserve = 40 + 12 * S.plots.filter(q => q !== null).length + 20 * S.level;
      for (let k = 0; k < 6; k++) {
        const opts = [];
        const gi = S.plots.indexOf(null); if (gi >= 0) opts.push(['graves', PLOT_COST[gi], () => { S.coins -= PLOT_COST[gi]; S.plots[gi] = {}; }]);
        BUILDINGS.forEach(b => { const l = bLvl(b.id); if (l < 5 && S.level >= b.lvl[l] && S.bones >= BUILD_BONES[l]) opts.push(['buildings', b.cost[l] * (b.id === 'bell' || b.id === 'crypt' ? 1.3 : 1), () => buyBuilding(b.id)]); });
        strongest(squadCap()).forEach(z => { if ((z.t || 0) < trainCap()) { const c = trainCost(z); if (S.bones >= c.bones + 3) opts.push(['training', c.coins * 1.2, () => trainZ(z.id)]); } });
        crops().forEach(s => { const u = upOf(s.id); for (const t of ['y', 's']) if (u[t] < UP_MAX) opts.push(['upgrades', upCost(s, t, u[t]) * 1.6, () => buyUp(s.id, t)]); });
        opts.sort((a, b) => a[1] - b[1]); const o = opts[0];
        if (o && S.coins >= o[1] + reserve) track(o[0], o[2]); else break;
      }
      if (S.bones >= SERUM_COST + 12 && S.horde.some(z => !z.mut)) track('serum', () => serum());
      // feeds, the way a keen player uses them: Bone Meal (1 bone, sells for 50% more) on every bigger crop while bones are
      // left over after training and buildings, otherwise Bat Guano (a 1 in 3 double harvest) on crops worth it
      const boneKeep = 25 + BUILD_BONES[Math.min(4, Math.max(...BUILDINGS.map(b => bLvl(b.id))))];
      const feedAfterPlanting = () => S.plots.forEach((q, i) => {
        if (!q || !q.seed || q.f || q.seed === 'trap' || plotState(q) !== 'grow' || seed(q.seed).type !== 'crop' || seed(q.seed).sell < 80) return;
        if (S.level >= 4 && S.bones > boneKeep) { if (!bags('bonemeal')) track('feeds', () => buyFeed('bonemeal', 1)); if (bags('bonemeal')) { track('feeds', () => feedGrave(i, 'bonemeal')); return; } }
        if (S.level >= 6 && seed(q.seed).sell >= 160 && S.coins > 2000) { if (!bags('guano')) track('feeds', () => buyFeed('guano', 1)); if (bags('guano')) track('feeds', () => feedGrave(i, 'guano')); }
      });
      // planting: quick crops while there's time left in this session, slow ones that will still be ripe at the next visit
      const growingZ = S.plots.filter(q => q && q.seed && seed(q.seed).type === 'zom').length, wantZ = Math.min(hordeCap(), squadCap() + 4);
      let needZ = S.stats.harvests >= 6 ? Math.max(0, wantZ - S.horde.length - growingZ) : 0;
      const plantedNow = {};
      track('seeds', () => S.plots.forEach((q, i) => {
        if (!isOpen(q)) return;
        if (needZ > 0) { const z = zoms().filter(s => S.coins >= s.cost * 2 + 30 && (s.time / WATER <= leftSess + away || last)).sort((a, b) => b.cost - a.cost)[0]; if (z) { plant(i, z.id); if (!bLvl('barrel')) regrow(S.plots[i], () => { S.plots[i].w = 1; }); needZ--; return; } }
        let best = null, bestV = 0;
        for (const s of crops()) {
          if (S.coins < s.cost) continue; const g = grow(s), k = plantedNow[s.id] || 0;
          const want = S.orders.reduce((a, o) => a + o.items.filter(it => it[0] === s.id).reduce((x, it) => x + it[1] - it[2], 0), 0);
          const fedBy = s.sell < 80 ? 1 : S.level >= 4 && S.bones > 30 ? BONE_SELL : S.level >= 6 && s.sell >= 160 ? 1 + GUANO_DOUBLE : 1;
          const price = k < want ? sellOf(s) * orderPay() : sellOf(s) * demand(s.id) * Math.pow(1 - MKT.drop, k - want) * fedBy;
          let v;
          if (g <= leftSess - CHECK / 1000) v = (price - s.cost) / (g + CHECK / 2000);   // ready while still playing
          else if (g <= leftSess + away && keep(s) >= leftSess + away - g) v = (price - s.cost) / (leftSess + away);   // ripe and waiting at the next visit
          else v = -1;
          if (v > bestV) { bestV = v; best = s; }
        }
        if (best) { plant(i, best.id); plantedNow[best.id] = (plantedNow[best.id] || 0) + 1; if (!bLvl('barrel')) regrow(S.plots[i], () => { S.plots[i].w = 1; }); }
      }));
      feedAfterPlanting();
      // raids: push the next town when the odds are fair, otherwise farm the toughest rebuilt town you can beat easily
      if (S.horde.length && T - lastRaid > 60e3) {
        // push the next town at fair odds; farm an old one only when it's easy and costs next to nothing
        const sq = strongest(squadCap()), f = frontier(); let target = -1;
        if (S.level >= town(f).lvl && !rebuilding(f) && winRate(sq, f) >= .7) target = f;
        else for (let i = f - 1; i >= 0; i--) { if (rebuilding(i)) continue; const o = raidOdds(sq, i); if (o.w >= .95 && o.fall <= .6) { target = i; break; } }
        if (target >= 0) { lastRaid = T; const h0 = S.horde.length, wr = winRate(sq, target); const won = track('raids', () => raidTown(target)); if (wins(target) === 1) mark('beat ' + town(target).name);
          if (P.debugFrom && T - START >= (P.debugFrom - 1) * DAY) log.push('d' + (Math.floor((T - START) / DAY) + 1) + ' raid ' + town(target).name + ' odds ' + Math.round(wr * 100) + '% ' + (won ? 'WON' : 'LOST') + ' horde ' + h0 + '→' + S.horde.length); }
      }
      // what's worth noting
      mark('level ' + S.level); if (S.plots.indexOf(null) < 0) mark('all 20 graves'); if (BUILDINGS.every(b => bLvl(b.id))) mark('all six buildings');
      if (BUILDINGS.every(b => bLvl(b.id) >= 5)) mark('every building maxed'); if (S.horde.some(z => (z.t || 0) >= 1)) mark('first training');
      // idle coins: more than 3 times the cheapest thing worth buying, for how long?
      const cb = cheapestBuy();
      if ((cb === Infinity && S.coins > 5000) || S.coins > 3 * cb + 2000) { if (idleSince === null) idleSince = T; maxIdle = Math.max(maxIdle, (T - idleSince) / DAY); } else idleSince = null;
      if (days.length < Math.floor((T - START) / DAY) + 1) days.push({ day: days.length + 1, coins: Math.round(S.coins), bones: S.bones, level: S.level, graves: S.plots.filter(q => q !== null).length, horde: S.horde.length,
        build: BUILDINGS.map(b => bLvl(b.id)).join(''), train: S.horde.reduce((a, z) => a + (z.t || 0), 0), towns: frontier(), left: leftToBuy(), orders: S.stats.orders, mobs: S.stats.mobWins + '/' + (S.stats.mobWins + S.stats.mobLosses), played: Math.round(played), earn: Object.assign({}, earned), spend: Object.assign({}, spent) });
      played += CHECK / 6e4; T += CHECK;
    }
    T = endT;
    return { log, earned, spent, firsts, days, bonesEarned, bonesSpent, maxIdleDays: Math.round(maxIdle * 10) / 10,
      final: { coins: Math.round(S.coins), bones: S.bones, level: S.level, towns: frontier(), horde: S.horde.length, build: BUILDINGS.map(b => bLvl(b.id)).join(''), train: S.horde.map(z => z.t || 0).join(','), left: leftToBuy(), orders: S.stats.orders, harvests: S.stats.harvests, mobs: S.stats.mobWins + '/' + (S.stats.mobWins + S.stats.mobLosses) } };
  }, who);
}
(async () => {
  const [onlyWho, daysArg] = process.argv.slice(2);
  const b = await launch(); let good = true;
  for (const [key, P] of Object.entries(PLAYERS)) {
    if (onlyWho && key !== onlyWho) continue;
    const who = Object.assign({}, P, daysArg ? { days: +daysArg } : {});
    const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => { window.NO_CRITTERS = 1; try { localStorage.clear(); } catch (e) {} });
    await page.goto(GAME); await page.waitForTimeout(400);
    const r = await play(page, Object.assign(who, { debugFrom: +process.env.DEBUG_FROM || 0 })); await page.close();
    if (r.log.length) console.log(r.log.join('\n'));
    r.dayOf = k => r.firsts[k] ? r.firsts[k].day : 99;
    console.log('\n== ' + who.label + ' (' + who.days + ' day' + (who.days > 1 ? 's' : '') + ') ==');
    if (onlyWho || key === 'regular') {
      console.log('day played coins  bones level graves horde buildings trained towns orders left-to-buy mobs-won');
      const diff = (d, i, k, f) => Math.round(((d[f][k] || 0) - ((r.days[i - 1] || { [f]: {} })[f][k] || 0)) / 1000) + 'k';
      if (process.env.FLOWS) for (const [i, d] of r.days.entries()) console.log('  day ' + d.day + ' earned harvest ' + diff(d, i, 'harvest', 'earn') + ' raids ' + diff(d, i, 'raids', 'earn') + ' orders ' + diff(d, i, 'orders', 'earn') + ' · spent seeds ' + diff(d, i, 'seeds', 'spend') + ' training ' + diff(d, i, 'training', 'spend') + ' buildings ' + diff(d, i, 'buildings', 'spend'));
      for (const d of r.days) console.log(String(d.day).padStart(3), String(d.played).padStart(6), String(d.coins).padStart(6), String(d.bones).padStart(5), String(d.level).padStart(5), String(d.graves).padStart(6), String(d.horde).padStart(5), d.build.padStart(9), String(d.train).padStart(7), String(d.towns).padStart(5), String(d.orders).padStart(6), String(d.left).padStart(11), String(d.mobs).padStart(8));
    }
    const ms = Object.entries(r.firsts).filter(([k]) => /beat|all|every|first/.test(k)).map(([k, v]) => k + ' day ' + v.day + ' (' + v.played + ' min played)');
    console.log('milestones: ' + ms.join(' · '));
    console.log('levels: ' + Object.entries(r.firsts).filter(([k]) => /^level/.test(k)).map(([k, v]) => k.slice(6) + '@d' + v.day + '/' + v.played + 'm').join(' '));
    console.log('coins earned: ' + JSON.stringify(r.earned) + '\ncoins spent:  ' + JSON.stringify(r.spent));
    console.log('bones earned ' + r.bonesEarned + ', spent ' + r.bonesSpent + ' · longest stretch with coins piling up: ' + r.maxIdleDays + ' days');
    console.log('final: ' + JSON.stringify(r.final));
    for (const [txt, ok] of TARGETS[key](r)) { console.log((ok ? 'PASS ' : 'FAIL ') + txt); good = good && ok; }
    if (errs.length) { console.log('FAIL page errors: ' + errs.slice(0, 3).join(' | ')); good = false; }
  }
  await b.close(); process.exit(good ? 0 : 1);
})();
