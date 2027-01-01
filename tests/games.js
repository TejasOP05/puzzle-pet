// Open tests/games.html. It solves every game by clicking its real buttons.
const board = document.getElementById('board');
let root;
const buttons = () => [...root.querySelectorAll('button')];
const press = (label) => buttons().find((b) => b.textContent === String(label) && !b.disabled).click();

function search(start, goal, moves) {
  const queue = [[start, []]], seen = new Set([String(start)]);
  for (let k = 0; k < queue.length; k++) {
    const [state, path] = queue[k];
    if (goal(state)) return path;
    for (const [move, next] of moves(state)) {
      if (!seen.has(String(next))) { seen.add(String(next)); queue.push([next, [...path, move]]); }
    }
  }
}

const solvers = {
  lanterns(d) {
    const first = Game.lanterns(d);
    for (let mask = 0; mask < 32; mask++) { // choose the top row, then chase the lights down
      let cells = first;
      const taps = [];
      const tap = (i) => { cells = Game.press(cells, i); taps.push(i); };
      for (let i = 0; i < 5; i++) if (mask & (1 << i)) tap(i);
      for (let i = 5; i < 25; i++) if (cells[i - 5]) tap(i);
      if (!cells.some(Boolean)) return taps.forEach((i) => buttons()[i].click());
    }
  },
  snacks: (d) => Game.snackCode(d).forEach((f) => press(Game.FOODS[f])),
  tiles: (d) => search(Game.tiles(d), Game.tilesSolved, (t) => [...Array(9).keys()].map((i) => [i, Game.slide(t, i)]))
    .forEach((i) => buttons()[i].click()),
  pairs(d) {
    const cards = Game.pairs(d);
    new Set(cards).forEach((face) => cards.forEach((c, i) => c === face && buttons()[i].click()));
  },
  sudoku(d) {
    const puzzle = Game.sudoku(d);
    const fill = (cells) => {
      const i = cells.indexOf(0);
      if (i < 0) return cells;
      for (let v = 1; v < 7; v++) {
        const next = cells.slice();
        next[i] = v;
        const done = !Game.clashes(next).has(i) && fill(next);
        if (done) return done;
      }
    };
    fill(puzzle).forEach((v, i) => { if (!puzzle[i]) for (let k = 0; k < v; k++) buttons()[i]?.click(); });
  },
  maze(d) {
    const maze = Game.maze(d), squares = Game.MAZE * Game.MAZE;
    const arrows = [1, 3, 2, 0]; // button order is left, up, down, right
    search(0, (i) => i === squares - 1, (i) => [0, 1, 2, 3].map((k) => [k, Game.mazeMove(maze, i, k)]))
      .forEach((k) => buttons()[squares + arrows[k]]?.click());
  },
  jumble: (d) => Game.words(d).forEach((w) => [...w].forEach(press)),
  hunt() { for (let n = 1; n <= 36; n++) press(n); },
  sniff: (d) => [...Game.sniffWord(d, ANSWERS), 'ENTER'].forEach(press),
};

const lines = Object.entries(Puzzles.list).map(([type, game]) => {
  let won = false;
  root = document.createElement('div');
  board.replaceChildren(root);
  const nothing = () => {};
  try {
    game.play(12345, { root, win: () => { won = true; }, cheer: nothing, worry: nothing, restart: nothing });
    solvers[type](12345);
  } catch (e) { return `FAIL ${type}: ${e.message}`; }
  return `${won ? 'won ' : 'FAIL'} ${type}`;
});
if (!ANSWERS.every((w) => DICTIONARY.has(w))) lines.push('FAIL answers missing from dictionary');
document.getElementById('out').textContent = lines.join('\n');
