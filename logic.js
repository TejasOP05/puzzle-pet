// Game rules and puzzle generation. No DOM in here, so it can be tested on its own.
const Game = (() => {
  const MAX_HEARTS = 3;
  // Raise this when the saved shape changes, and teach restore() to upgrade older saves.
  const SAVE_VERSION = 2;
  const FOODS = ['🍎', '🐟', '🥕', '🍪', '🧀'];
  const SPECIES = ['Mochi', 'Sprout', 'Pebble', 'Nimbus', 'Biscuit', 'Inky', 'Ember', 'Clover', 'Prickle', 'Axel'];
  const PUZZLES = ['lanterns', 'snacks', 'tiles', 'pairs', 'sudoku', 'maze', 'jumble', 'hunt', 'sniff'];
  // Seconds: up to [0] counts as fast, up to [1] as steady, anything longer as slow.
  const PACE = {
    lanterns: [90, 300], snacks: [90, 300], tiles: [60, 240], pairs: [90, 240], sudoku: [180, 480],
    maze: [60, 180], jumble: [90, 300], hunt: [90, 180], sniff: [90, 300],
  };
  const TRIES = { snacks: 7, sniff: 6 };

  // Whole days since 1970 for the player's local calendar date.
  const dayNumber = (d = new Date()) =>
    Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

  const puzzleFor = (day) => PUZZLES[day % PUZZLES.length];

  const tier = (puzzle, seconds) =>
    seconds <= PACE[puzzle][0] ? 'fast' : seconds <= PACE[puzzle][1] ? 'steady' : 'slow';

  function adopt(today, rand = Math.random) {
    return {
      v: SAVE_VERSION,
      species: Math.floor(rand() * SPECIES.length),
      hue: Math.floor(rand() * 360),
      name: '',
      born: today,
      settled: today, // last day whose hit or miss is already counted (adoption day is free)
      solved: null,
      hearts: MAX_HEARTS,
      treats: 0,
      streak: 0,
      diedOn: null,
      timer: null, // { day, at } once today's puzzle is started
      result: null, // { tier, seconds, record } for the last solve
      best: {}, // fastest seconds per puzzle type
    };
  }

  // Turns saved data into a pet. Older saves get defaults for newer fields.
  // Returns null if the data is damaged. It can be edited by hand, so nothing is trusted.
  function restore(data) {
    const within = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
    if (!data || typeof data !== 'object' || !within(data.species, SPECIES.length - 1) || !within(data.hue, 359)
      || !within(data.hearts, MAX_HEARTS) || !Number.isInteger(data.born) || !Number.isInteger(data.settled)) return null;
    const pet = { ...adopt(data.born, () => 0), ...data, v: SAVE_VERSION };
    if (!within(pet.treats, 1e6) || !within(pet.streak, 1e6) || typeof pet.name !== 'string') return null;
    pet.name = pet.name.slice(0, 16);
    if (!pet.best || typeof pet.best !== 'object') pet.best = {};
    if (pet.solved !== null && !['fast', 'steady', 'slow'].includes(pet.result?.tier)) {
      pet.result = { tier: 'steady', seconds: 0, record: false };
    }
    if (pet.timer && !Number.isFinite(pet.timer.at)) pet.timer = null;
    return pet;
  }

  // Charge one heart for each fully finished day without a solve.
  function settle(pet, today) {
    const p = { ...pet };
    let missed = 0;
    for (let day = p.settled + 1; day < today && p.hearts > 0; day++) {
      p.settled = day;
      if (p.solved === day) continue;
      p.hearts--;
      p.streak = 0;
      missed++;
      if (p.hearts === 0) p.diedOn = day;
    }
    return { pet: p, missed };
  }

  // The first start of the day sticks, so reloading cannot reset the clock.
  function begin(pet, today, now) {
    return pet.timer?.day === today ? pet : { ...pet, timer: { day: today, at: now } };
  }

  function solve(pet, today, seconds) {
    if (pet.hearts === 0 || pet.solved === today) return pet;
    const puzzle = puzzleFor(today);
    const speed = tier(puzzle, seconds);
    const streak = pet.streak + 1;
    const treats = (speed === 'fast' ? 2 : 1) + (streak % 7 === 0 ? 2 : 0);
    const old = pet.best[puzzle];
    return {
      ...pet,
      solved: today,
      streak,
      treats: pet.treats + treats,
      result: { tier: speed, seconds, record: old !== undefined && seconds < old },
      best: { ...pet.best, [puzzle]: Math.min(seconds, old ?? seconds) },
    };
  }

  function feed(pet) {
    if (pet.hearts === 0 || pet.hearts >= MAX_HEARTS || pet.treats === 0) return pet;
    return { ...pet, hearts: pet.hearts + 1, treats: pet.treats - 1 };
  }

  // Seeded random, so everyone gets the same puzzle on the same day.
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Lanterns: 5x5 lights-out.
  const SIDE = 5;
  function press(cells, i) {
    const out = cells.slice();
    const r = Math.floor(i / SIDE), c = i % SIDE;
    for (const [dr, dc] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const y = r + dr, x = c + dc;
      if (y >= 0 && y < SIDE && x >= 0 && x < SIDE) out[y * SIDE + x] = !out[y * SIDE + x];
    }
    return out;
  }

  // Built by pressing from a dark board, so it is always solvable.
  function lanterns(day) {
    const rand = seeded(day);
    let cells;
    do {
      cells = Array(SIDE * SIDE).fill(false);
      for (const i of shuffle([...cells.keys()], rand).slice(0, 9)) cells = press(cells, i);
    } while (cells.filter(Boolean).length < 8);
    return cells;
  }

  // Snacks: guess a 4-food order.
  function snackCode(day) {
    const rand = seeded(day);
    return Array.from({ length: 4 }, () => Math.floor(rand() * FOODS.length));
  }

  function score(code, guess) {
    let exact = 0, common = 0;
    for (let i = 0; i < code.length; i++) if (code[i] === guess[i]) exact++;
    for (let f = 0; f < FOODS.length; f++) {
      common += Math.min(code.filter((x) => x === f).length, guess.filter((x) => x === f).length);
    }
    return { exact, near: common - exact };
  }

  // Tiles: 3x3 sliding puzzle, 0 is the gap.
  const neighbours = (i) =>
    [i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].filter((j) => j >= 0 && j < 9);

  const tilesSolved = (t) => t.every((v, i) => v === (i + 1) % 9);

  function slide(tiles, i) {
    const gap = tiles.indexOf(0);
    if (!neighbours(gap).includes(i)) return tiles;
    const out = tiles.slice();
    [out[gap], out[i]] = [out[i], out[gap]];
    return out;
  }

  // Built from legal moves off the solved board, so it is always solvable.
  function tiles(day) {
    const rand = seeded(day);
    let t = [1, 2, 3, 4, 5, 6, 7, 8, 0], last = -1;
    for (let n = 0; n < 80 || tilesSolved(t); n++) {
      const gap = t.indexOf(0);
      const moves = neighbours(gap).filter((j) => j !== last);
      last = gap;
      t = slide(t, moves[Math.floor(rand() * moves.length)]);
    }
    return t;
  }

  function shuffle(list, rand) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  const CARDS = ['🍎', '🐟', '🥕', '🍪', '🧀', '🍓', '🍌', '🍇', '🍉', '🍒', '🌽', '🍄'];
  const pairs = (day) => shuffle([...CARDS, ...CARDS], seeded(day));
  const hunt = (day) => shuffle(Array.from({ length: 36 }, (_, i) => i + 1), seeded(day));

  // 6x6 sudoku with boxes 2 rows tall and 3 wide.
  const boxOf = (i) => 2 * Math.floor(i / 12) + Math.floor((i % 6) / 3);
  const PEERS = Array.from({ length: 36 }, (_, i) => Array.from({ length: 36 }, (_, j) => j).filter((j) =>
    j !== i && (Math.floor(i / 6) === Math.floor(j / 6) || i % 6 === j % 6 || boxOf(i) === boxOf(j))));

  // Indexes of squares that repeat a number in a row, column or box.
  const clashes = (cells) =>
    new Set([...cells.keys()].filter((i) => cells[i] && PEERS[i].some((j) => cells[j] === cells[i])));

  // Counts answers, stopping at 2. Fills the most constrained square first.
  function countSolutions(cells) {
    let best = -1, options;
    for (let i = 0; i < 36; i++) {
      if (cells[i]) continue;
      const free = [1, 2, 3, 4, 5, 6].filter((v) => PEERS[i].every((j) => cells[j] !== v));
      if (best < 0 || free.length < options.length) { best = i; options = free; }
    }
    if (best < 0) return 1;
    let total = 0;
    for (const v of options) {
      const next = cells.slice();
      next[best] = v;
      total += countSolutions(next);
      if (total > 1) break;
    }
    return total;
  }

  // Start from a full grid, then blank squares while only one answer remains.
  function sudoku(day) {
    const rand = seeded(day);
    const digits = shuffle([1, 2, 3, 4, 5, 6], rand);
    const rows = shuffle([0, 1, 2], rand).flatMap((band) => shuffle([0, 1], rand).map((k) => band * 2 + k));
    const cols = shuffle([0, 1], rand).flatMap((stack) => shuffle([0, 1, 2], rand).map((k) => stack * 3 + k));
    const cells = rows.flatMap((r) => cols.map((c) => digits[(3 * (r % 2) + Math.floor(r / 2) + c) % 6]));
    for (const i of shuffle([...cells.keys()], rand)) {
      const keep = cells[i];
      cells[i] = 0;
      if (countSolutions(cells) !== 1) cells[i] = keep;
    }
    return cells;
  }

  // Maze: each square is a bitmask of open sides (1 up, 2 right, 4 down, 8 left).
  const MAZE = 9;
  const step = (i, d) => {
    const x = (i % MAZE) + [0, 1, 0, -1][d], y = Math.floor(i / MAZE) + [-1, 0, 1, 0][d];
    return x >= 0 && x < MAZE && y >= 0 && y < MAZE ? y * MAZE + x : -1;
  };
  const mazeMove = (maze, i, d) => (maze[i] & (1 << d) ? step(i, d) : i);

  // Carved outwards from the start, so every square can be reached.
  function maze(day) {
    const rand = seeded(day);
    const cells = Array(MAZE * MAZE).fill(0);
    const seen = new Set([0]), path = [0];
    while (path.length) {
      const i = path[path.length - 1];
      const ways = [0, 1, 2, 3].filter((d) => step(i, d) >= 0 && !seen.has(step(i, d)));
      if (!ways.length) { path.pop(); continue; }
      const d = ways[Math.floor(rand() * ways.length)], j = step(i, d);
      cells[i] |= 1 << d;
      cells[j] |= 1 << ((d + 2) % 4);
      seen.add(j);
      path.push(j);
    }
    return cells;
  }

  const WORDS = ['BISCUIT', 'BLANKET', 'RAINBOW', 'PUMPKIN', 'CUSHION', 'WHISKER', 'PENGUIN', 'DOLPHIN', 'HAMSTER',
    'SNUGGLE', 'MARSHMALLOW', 'SUNFLOWER', 'BUTTERFLY', 'CHOCOLATE', 'PINEAPPLE', 'ADVENTURE', 'FIREPLACE', 'LIGHTHOUSE',
    'HEDGEHOG', 'PANCAKES', 'SQUIRREL', 'UMBRELLA', 'TREASURE', 'MUSHROOM', 'STARFISH', 'KANGAROO'];
  const words = (day) => shuffle(WORDS, seeded(day)).slice(0, 4);

  function scramble(word, seed) {
    const rand = seeded(seed);
    let out;
    do out = shuffle([...word], rand); while (out.join('') === word);
    return out;
  }

  // Sniff it out: for each letter, is the hidden one here (0), later (1) or earlier (-1) in the alphabet?
  const sniffWord = (day, answers) => answers[Math.floor(seeded(day)() * answers.length)];
  const sniff = (word, guess) => [...guess].map((ch, i) => Math.sign(word.charCodeAt(i) - ch.charCodeAt(0)));

  return {
    SIDE, TRIES, sniffWord, sniff, pairs, hunt, clashes, countSolutions, sudoku, MAZE, maze, mazeMove, WORDS, words, scramble,
    MAX_HEARTS, SAVE_VERSION, restore, FOODS, SPECIES, PACE, dayNumber, puzzleFor, tier, adopt, settle, begin, solve, feed,
    press, lanterns, snackCode, score, tiles, slide, tilesSolved,
  };
})();
