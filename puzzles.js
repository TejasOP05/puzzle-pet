// The screens for every game. Used by the game and by tests/games.html.
// play(day, { root, win, cheer, worry, restart }) draws one game inside root.
const Puzzles = (() => {
  function button(label, onClick, className = '') {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = className;
    b.onclick = onClick;
    return b;
  }

  function box(className, children = [], tag = 'div') {
    const e = document.createElement(tag);
    e.className = className;
    e.append(...children);
    return e;
  }

  const grid = (className, cells) => box(`grid ${className}`, cells);

  const list = {
    lanterns: {
      icon: '🏮', title: 'Lanterns',
      help: 'Put out every lantern. Tapping one also flips its neighbours.',
      play(day, { root, win, cheer, worry, restart }) {
        const first = Game.lanterns(day);
        const lit = (c) => c.filter(Boolean).length;
        const draw = (cells) => root.replaceChildren(
          grid('lanterns', cells.map((on, i) => {
            const b = button('', () => {
              const next = Game.press(cells, i);
              if (!lit(next)) return win();
              if (lit(next) <= lit(cells) - 3) cheer(); else if (lit(next) >= lit(cells) + 3) worry();
              draw(next);
            }, on ? 'on' : '');
            b.setAttribute('aria-label', `Lantern ${i + 1}, ${on ? 'lit' : 'dark'}`);
            return b;
          })),
          button('Start over', () => { restart(); draw(first); }),
        );
        draw(first);
      },
    },

    snacks: {
      icon: '🍪', title: 'Secret snack order',
      help: `Crack the order of 4 snacks in ${Game.TRIES.snacks} guesses, or it changes. ✅ right spot, 🔁 wrong spot.`,
      play(day, { root, win, cheer, worry }) {
        let round = 0, code, guess, left;
        const log = box('log');
        const status = box('count', [], 'p');
        const current = box('guess', [], 'p');
        const show = () => { current.textContent = [0, 1, 2, 3].map((i) => Game.FOODS[guess[i]] ?? '▫️').join(' '); };
        const deal = (note) => {
          code = Game.snackCode(day + round * 7919);
          guess = [];
          left = Game.TRIES.snacks;
          log.replaceChildren();
          status.textContent = `${note}${left} guesses left`;
          show();
        };
        const picks = Game.FOODS.map((food, f) => button(food, () => {
          guess.push(f);
          show();
          if (guess.length < 4) return;
          const { exact, near } = Game.score(code, guess);
          if (exact === 4) return win();
          if (--left === 0) {
            const was = code.map((g) => Game.FOODS[g]).join('');
            round++;
            worry();
            return deal(`It was ${was}. New order! `);
          }
          log.append(box('guess', [`${guess.map((g) => Game.FOODS[g]).join(' ')}   ✅ ${exact}  🔁 ${near}`], 'p'));
          if (exact >= 2) cheer(); else if (exact + near <= 1) worry();
          status.textContent = `${left} guesses left`;
          guess = [];
          show();
        }));
        deal('');
        root.replaceChildren(status, log, current, box('row foods', [...picks, button('⌫', () => { guess.pop(); show(); })]));
      },
    },

    tiles: {
      icon: '🔢', title: 'Sliding tiles',
      help: 'Slide the tiles into order, 1 to 8, with the gap last.',
      play(day, { root, win, cheer, worry, restart }) {
        const first = Game.tiles(day);
        const placed = (t) => t.filter((n, k) => n && n === k + 1).length;
        const draw = (t) => root.replaceChildren(
          grid('tiles', t.map((v, i) => button(v || '', () => {
            const next = Game.slide(t, i);
            if (Game.tilesSolved(next)) return win();
            if (placed(next) > placed(t)) cheer(); else if (placed(next) < placed(t)) worry();
            draw(next);
          }, v ? '' : 'gap'))),
          button('Start over', () => { restart(); draw(first); }),
        );
        draw(first);
      },
    },

    pairs: {
      icon: '🃏', title: 'Snack pairs',
      help: 'Flip two cards at a time and find all 12 matching pairs.',
      play(day, { root, win, cheer, worry }) {
        const cards = Game.pairs(day);
        const found = new Set();
        let open = [];
        const buttons = cards.map((face, i) => button('', () => {
          if (open.length === 2 || open.includes(i) || found.has(i)) return;
          open.push(i);
          buttons[i].textContent = face;
          buttons[i].setAttribute('aria-label', `Card ${i + 1}, ${face}`);
          buttons[i].classList.add('up');
          if (open.length < 2) return;
          const [a, b] = open;
          if (cards[a] === cards[b]) {
            found.add(a).add(b);
            open = [];
            if (found.size === cards.length) return win();
            cheer();
          } else {
            worry();
            setTimeout(() => {
              for (const k of open) { buttons[k].textContent = ''; buttons[k].classList.remove('up'); buttons[k].setAttribute('aria-label', `Card ${k + 1}`); }
              open = [];
            }, 800);
          }
        }, 'card-back'));
        buttons.forEach((b, i) => b.setAttribute('aria-label', `Card ${i + 1}`));
        root.replaceChildren(grid('four', buttons));
      },
    },

    sudoku: {
      icon: '🧩', title: 'Mini sudoku',
      help: 'Fill 1 to 6 once in every row, column and 3×2 box. Tap a square to change it.',
      play(day, { root, win, cheer, worry, restart }) {
        const puzzle = Game.sudoku(day);
        let cells = puzzle.slice();
        const draw = () => {
          const bad = Game.clashes(cells);
          root.replaceChildren(
            grid('sudoku', cells.map((v, i) => {
              const b = button(v || '', () => {
                cells[i] = (cells[i] + 1) % 7;
                if (cells.every(Boolean) && !Game.clashes(cells).size) return win();
                draw();
              }, [puzzle[i] ? 'given' : '', bad.has(i) ? 'bad' : '', i % 6 === 2 ? 'edge-r' : '', [1, 3].includes(Math.floor(i / 6)) ? 'edge-b' : ''].join(' '));
              b.disabled = Boolean(puzzle[i]);
              b.setAttribute('aria-label', `Row ${Math.floor(i / 6) + 1}, column ${(i % 6) + 1}, ${v || 'empty'}`);
              return b;
            })),
            button('Start over', () => { restart(); cells = puzzle.slice(); draw(); }),
          );
        };
        draw();
      },
    },

    maze: {
      icon: '🌀', title: 'Treat maze',
      help: 'Find the cookie in the fog. You only see where you have sniffed. Use the arrows, keyboard or tap.',
      play(day, { root, win, worry }) {
        const maze = Game.maze(day);
        const size = Game.MAZE;
        let at = 0;
        const cells = maze.map((open, i) => {
          const b = button('', () => {
            const dir = [0, 1, 2, 3].find((d) => Game.mazeMove(maze, at, d) === i && i !== at);
            if (dir !== undefined) go(dir);
          });
          // A wall is drawn on each side that has no opening.
          ['Top', 'Right', 'Bottom', 'Left'].forEach((side, d) => {
            if (!(open & (1 << d))) b.style[`border${side}Color`] = 'var(--ink)';
          });
          return b;
        });
        const seen = new Set();
        const show = () => {
          seen.add(at);
          [0, 1, 2, 3].forEach((d) => seen.add(Game.mazeMove(maze, at, d)));
          cells.forEach((c, i) => {
            c.classList.toggle('fog', !seen.has(i));
            c.textContent = i === at ? '🐾' : i === size * size - 1 ? '🍪' : '';
            const what = i === at ? 'you are here' : i === size * size - 1 ? 'cookie' : seen.has(i) ? 'explored' : 'fog';
            c.setAttribute('aria-label', `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}, ${what}`);
          });
        };
        function go(dir) {
          const next = Game.mazeMove(maze, at, dir);
          if (next === at) return worry();
          at = next;
          show();
          if (at === size * size - 1) { removeEventListener('keydown', key); win(); }
        }
        function key(e) {
          if (!root.isConnected) return removeEventListener('keydown', key);
          const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);
          if (dir < 0 || e.target.tagName === 'INPUT') return;
          e.preventDefault();
          go(dir);
        }
        addEventListener('keydown', key);
        show();
        root.replaceChildren(
          box('maze', cells),
          box('row arrows', [['←', 3], ['↑', 0], ['↓', 2], ['→', 1]].map(([a, d]) => button(a, () => go(d)))),
        );
      },
    },

    jumble: {
      icon: '🔤', title: 'Word jumble',
      help: 'Unscramble 4 long words. Tap letters in order.',
      play(day, { root, win, cheer, worry }) {
        const words = Game.words(day);
        let round = 0;
        const draw = () => {
          const word = words[round];
          const letters = Game.scramble(word, day + round);
          let picked = [];
          const answer = box('guess answer', [], 'p');
          const keys = letters.map((l, i) => button(l, () => {
            picked.push(i);
            keys[i].disabled = true;
            show();
            if (picked.length < word.length) return;
            if (picked.map((k) => letters[k]).join('') === word) {
              if (++round === words.length) return win();
              cheer();
              draw();
            } else {
              worry();
              clear();
            }
          }));
          const show = () => { answer.textContent = [...word].map((_, i) => letters[picked[i]] ?? '_').join(' '); };
          const clear = () => { picked = []; keys.forEach((k) => { k.disabled = false; }); show(); };
          show();
          root.replaceChildren(
            box('count', [`Word ${round + 1} of ${words.length}`], 'p'),
            answer,
            box('row letters', keys),
            box('row', [button('Clear', clear)]),
          );
        };
        draw();
      },
    },

    hunt: {
      icon: '🎯', title: 'Number hunt',
      help: 'Tap 1 to 36 in order. Careful: the numbers left move around after every 4.',
      play(day, { root, win, cheer, worry }) {
        let next = 1, order = Game.hunt(day);
        const target = box('count', [], 'p');
        const board = box('grid six');
        const draw = () => {
          target.textContent = `Find ${next}`;
          board.replaceChildren(...order.map((n) => {
            const b = button(n, () => {
              if (n !== next) return worry();
              b.disabled = true;
              if (++next > 36) return win();
              target.textContent = `Find ${next}`;
              if (n % 4) return;
              if (n % 12 === 0) cheer();
              const rest = order.filter((v) => v >= next);
              const mixed = Game.scramble(rest, day + n);
              order = order.map((v) => (v >= next ? mixed.shift() : v));
              draw();
            });
            b.disabled = n < next;
            return b;
          }));
        };
        draw();
        root.replaceChildren(target, board);
      },
    },

    sniff: {
      icon: '🐕', title: 'Sniff it out',
      help: `Find the hidden 5-letter word in ${Game.TRIES.sniff} sniffs. 🐾 right letter. ↑ hidden letter is later in the alphabet, ↓ earlier.`,
      play(day, { root, win, cheer, worry }) {
        let round = 0, word, typed, left;
        const status = box('count', [], 'p');
        const log = box('log');
        const row = (letters, marks = []) => box('sniff-row', [0, 1, 2, 3, 4].map((i) => {
          const mark = marks[i] === undefined ? '' : marks[i] === 0 ? '🐾' : marks[i] > 0 ? '↑' : '↓';
          const tile = box(`tile ${marks[i] === 0 ? 'hit' : ''}`, [box('', [letters[i] ?? ''], 'b'), box('', [mark], 'small')]);
          const said = { '🐾': 'right letter', '↑': 'hidden letter is later', '↓': 'hidden letter is earlier', '': '' }[mark];
          tile.setAttribute('role', 'img');
          tile.setAttribute('aria-label', letters[i] ? `${letters[i]} ${said}` : 'empty');
          return tile;
        }));
        let current = row([]);
        const redraw = () => { const next = row(typed); current.replaceWith(next); current = next; };
        const deal = (note) => {
          word = Game.sniffWord(day + round * 7919, ANSWERS);
          typed = [];
          left = Game.TRIES.sniff;
          log.replaceChildren();
          status.textContent = `${note}${left} sniffs left`;
          redraw();
        };
        function enter() {
          const guess = typed.join('');
          if (guess.length < 5) return;
          if (!DICTIONARY.has(guess)) { status.textContent = `${guess} is not in the word list`; return worry(); }
          const marks = Game.sniff(word, guess);
          if (guess === word) { removeEventListener('keydown', onKey); return win(); }
          if (--left === 0) { const was = word; round++; worry(); return deal(`It was ${was}. New word! `); }
          log.append(row(typed, marks));
          if (marks.filter((m) => m === 0).length >= 2) cheer();
          status.textContent = `${left} sniffs left`;
          typed = [];
          redraw();
        }
        function type(key) {
          if (key === 'ENTER') return enter();
          if (key === '⌫') typed.pop(); else if (typed.length < 5) typed.push(key);
          redraw();
        }
        function onKey(e) {
          if (!root.isConnected) return removeEventListener('keydown', onKey);
          if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
          const key = e.key === 'Backspace' ? '⌫' : e.key.toUpperCase();
          if (!/^([A-Z]|ENTER|⌫)$/.test(key)) return;
          e.preventDefault();
          type(key);
        }
        addEventListener('keydown', onKey);
        const keys = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((line, n) => box('keys', [
          ...(n === 2 ? [button('ENTER', () => type('ENTER'))] : []),
          ...[...line].map((ch) => button(ch, () => type(ch))),
          ...(n === 2 ? [button('⌫', () => type('⌫'))] : []),
        ]));
        root.replaceChildren(status, log, current, ...keys);
        deal('');
      },
    },
  };

  return { list, button };
})();
