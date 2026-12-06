// Simulates hundreds of battles per town and prints win rates.
// Usage: node tools/balance.js   (targets: first towns ~85-95%, Mudbury→Castle Kale ~25-35%, The Capital ~85-90% with
// 3 mutants, all with untrained squads against the town wall; torch mobs ~65-80% for an untrained squad of the zombies you'd
// have by then, ~100% once trained with a Bell Tower. See docs/DESIGN.md)
const { launch, GAME } = require('./browser');
(async () => {
  const b = await launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(GAME); await p.waitForTimeout(400);
  const out = await p.evaluate(() => {
    const squads = {
      0: ['shamb','shamb','shamb'],
      1: ['shamb','shamb','sprint','shamb'],
      2: ['sprint','sprint','shamb','shamb'],
      3: ['brute','brute','sprint','sprint','shamb'],
      4: ['brute','brute','sprint','sprint','sprint','mummy'],
      5: ['mummy','mummy','brute','brute','sprint','vamp','sprint'],
      6: ['vamp','vamp','mummy','mummy','brute','brute','vamp','sprint'],
    };
    const res = [];
    for (const ti in squads) {
      const z = squads[ti]; let w = 0, lost = 0; const N = 400;
      for (let n = 0; n < N; n++) {
        const mine = z.map((id, i) => makeZ({ id: i, s: id, mut: ti == 6 && i < 3 }, i));
        const foes = townFoes(+ti);
        if (simulate(mine, foes, townWall(+ti)).win) w++; lost += mine.filter(u => u.hp <= 0).length;
      }
      res.push(TOWNS[ti].name.padEnd(13) + ' win ' + String(Math.round(100 * w / N)).padStart(3) + '%  avg fallen ' + (lost / N).toFixed(1) + '/' + z.length + (ti == 6 ? '  (3 mutants)' : ''));
    }
    // Torch mobs (v47): an untrained squad of the zombies a player would have by that level (types unlocked a level earlier,
    // two of each, best first), then the same squad trained as far as the Training Yard allows at that level, with a Bell Tower
    const squadAt = L => { const z = SEEDS.filter(s => s.type === 'zom' && Math.max(1, L - 1) >= s.lvl).sort((a, b) => b.cost - a.cost); const n = Math.min(8, 3 + Math.floor(L / 2)); return Array.from({ length: n }, (_, i) => z[Math.min(i >> 1, z.length - 1)].id); };
    for (const lvl of [2, 4, 7, 10, 13]) {
      for (const trained of [false, true]) {
        const T = trained ? Math.min(TRAIN.max, TRAIN.per * BUILDINGS.find(b => b.id === 'yard').lvl.filter(x => x <= lvl).length) : 0, bell = trained ? BUILDINGS.find(b => b.id === 'bell').lvl.filter(x => x <= lvl).length : 0;
        S.level = lvl; S.build = { bell }; const z = squadAt(lvl); let w = 0, lost = 0; const N = 300;
        for (let n = 0; n < N; n++) {
          const f = mobForce(), bl = 1 + .06 * bell, mine = z.map((id, i) => makeZ({ id: i, s: id, t: T }, i)).map(u => Object.assign(u, { atk: u.atk * bl, hp: Math.round(u.hp * bl), max: Math.round(u.max * bl) }));
          if (simulate(mine, f.map((x, i) => makeFoe(x, i, x[3]))).win) w++;
          lost += mine.filter(u => u.hp <= 0).length * (1 - Math.min(CRAWL_MAX, MOB_CRAWL + CRAWL_TRAIN * T));   // torch mobs burn the fallen: few crawl back
        }
        res.push(('Mob lvl ' + lvl).padEnd(13) + (trained ? ' trained T' + T + ', bell ' + bell : ' untrained').padEnd(20) + ' defenders win ' + String(Math.round(100 * w / N)).padStart(3) + '%  lost for good ' + (lost / N).toFixed(1) + '/' + z.length);
      }
    }
    return res;
  });
  console.log(out.join('\n')); if (errs.length) console.log('ERRORS', errs);
  await b.close();
})();
