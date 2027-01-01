// Open tests/index.html. It lists any failure.
const out = [];
let count = 0;
const ok = (pass, name) => { count++; if (!pass) out.push(`FAIL ${name}`); };
const G = Game, d = 20000;
const p = G.adopt(d);

// Hearts, treats and time
ok(G.settle(p, d + 1).pet.hearts === 3, 'adoption day is free');
ok(G.settle(p, d + 2).pet.hearts === 2, 'one missed day');
ok(G.settle(p, d + 4).pet.diedOn === d + 3, 'dies after three misses');
ok(G.settle(G.settle(p, d + 2).pet, d + 2).pet.hearts === 2, 'no double charge');
const s = G.solve(p, d + 1, 5);
ok(s.treats === 2 && s.result.tier === 'fast', 'fast solve gives 2 treats');
ok(G.solve(p, d + 1, 9999).treats === 1, 'slow solve gives 1 treat');
ok(G.solve(s, d + 1, 5) === s, 'no double solve');
const hungry = G.feed({ ...s, hearts: 2 }), full = G.feed(s);
ok(hungry.hearts === 3 && hungry.treats === 1, 'feeding a hungry pet');
ok(full.hearts === 3 && full.treats === 1, 'feeding a full pet still uses a treat');
ok(G.feed({ ...s, treats: 0 }).treats === 0, 'no treats, no food');
ok(G.begin(G.begin(p, d, 5), d, 99).timer.at === 5, 'timer cannot be reset');

// Saves: a pet from before versioning must survive every update
const old = { species: 3, hue: 120, name: 'Momo', born: d, settled: d, solved: d, hearts: 2, treats: 4, streak: 6, diedOn: null,
  timer: { day: d, at: 1 }, result: { tier: 'fast', seconds: 30, record: false }, best: { tiles: 30 } };
const up = G.restore(old);
ok(up && up.v === G.SAVE_VERSION, 'old save is upgraded');
ok(up && Object.entries(old).every(([k, v]) => JSON.stringify(up[k]) === JSON.stringify(v)), 'old save keeps everything');
const bare = G.restore({ species: 0, hue: 0, hearts: 3, born: d, settled: d });
ok(bare && bare.treats === 0 && bare.name === '' && bare.timer === null, 'missing fields get defaults');
ok(G.restore({ ...old, result: null }).result.tier === 'steady', 'solved save without a result');
ok([null, 5, 'x', {}, { ...old, species: 99 }, { ...old, hue: '"><b>' }, { ...old, hearts: 7 }, { ...old, treats: -1 }]
  .every((bad) => G.restore(bad) === null), 'damaged saves are rejected');

// Puzzles can always be solved
for (let k = d; k < d + 200; k++) {
  const t = G.tiles(k).filter(Boolean);
  let swaps = 0;
  t.forEach((x, i) => t.slice(i + 1).forEach((y) => { if (x > y) swaps++; }));
  ok(swaps % 2 === 0 && !G.tilesSolved(G.tiles(k)), `tiles ${k}`);
  ok(G.countSolutions(G.sudoku(k)) === 1, `sudoku ${k}`);
  ok(G.words(k).every((w, i) => G.scramble(w, k + i).join('') !== w), `jumble ${k}`);
}
ok(G.sniff('BEE', 'AEZ').join() === '1,0,-1', 'sniff arrows');

out.unshift(out.length ? `${out.length} of ${count} FAILED` : `ALL ${count} RULE TESTS PASSED`);
document.body.innerHTML = `<pre style="font-size:18px">${out.join('\n')}</pre>`;
