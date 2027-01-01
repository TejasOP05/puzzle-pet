const KEY = 'puzzle-pet';
const $ = (id) => document.getElementById(id);

const today = () => Game.dayNumber();

let pet, missed = 0, shownDay, shownPace;

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    const p = Game.restore(JSON.parse(raw));
    if (p) return p;
  } catch { /* unreadable or blocked storage */ }
  // Keep a copy of anything unreadable before a new pet overwrites it.
  try { if (raw) localStorage.setItem(`${KEY}-backup`, raw); } catch { /* storage blocked */ }
  return null;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(pet)); } catch { /* storage blocked */ }
}

const running = () => pet.hearts > 0 && pet.timer?.day === shownDay && pet.solved !== shownDay;
const elapsed = () => Math.max(0, Math.floor((Date.now() - pet.timer.at) / 1000));
const clockText = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

let face = 'ok', flash = null, flashTimer;

// A short-lived reaction: a movement, maybe a face, a line and some symbols.
function react({ move, mood, says, symbol, count, sound }) {
  if (pet.hearts === 0) return;
  if (sound) Sound.play(sound);
  if (mood || says) {
    clearTimeout(flashTimer);
    flash = { mood, says };
    flashTimer = setTimeout(() => { flash = null; renderPet(); }, 1600);
    renderPet();
  }
  if (move) Pets.act($('art'), move);
  if (symbol) Pets.burst($('stage'), symbol, count);
}

// Reactions to how the puzzle is going. Not every move, so it stays a surprise.
const cheer = () => Math.random() < 0.6 && react({ move: Pets.pick(['hop', 'wiggle']), mood: 'excited', symbol: '✨', count: 3, sound: 'good' });
const worry = () => Math.random() < 0.6 && react({ move: Pets.pick(['tilt', 'tremble']), symbol: '❓', count: 1, sound: 'bad' });

function pat() {
  if (pet.hearts === 0) return;
  const name = pet.name || Game.SPECIES[pet.species];
  if (pet.hearts < Game.MAX_HEARTS) {
    return react({ move: 'squish', says: `${name} likes pats, but would love some food.`, symbol: '🤍', count: 3, sound: 'whine' });
  }
  react({
    move: Pets.pick(['squish', 'wiggle', 'hop']),
    mood: 'happy',
    says: Pets.pick([`${name} purrs.`, `${name} leans into your hand.`, `${name} giggles!`, `${name} wants more pats.`]),
    symbol: Pets.pick(['💗', '💕', '🎵']),
    sound: Pets.pick(['purr', 'squeak', 'giggle']),
  });
}

// What the pet looks like and says right now.
function reaction(name) {
  const done = pet.solved === shownDay;
  if (pet.hearts === 0) return ['dead', `${name} died of hunger after ${pet.diedOn - pet.born} days with you.`];
  if (running()) {
    return {
      fast: ['excited', `${name} is bouncing! Go, go, go!`],
      steady: ['ok', `${name} is watching you think.`],
      slow: ['sleepy', `${name} is nodding off…`],
    }[Game.tier(Game.puzzleFor(shownDay), elapsed())];
  }
  if (pet.hearts === 1) return ['starving', `${name} is starving! One more missed day and it's over.`];
  if (pet.hearts === 2) return ['hungry', `${name} is hungry. ${done ? 'A treat would help.' : 'Solve today to earn a treat.'}`];
  if (!done) return ['ok', `${name} is waiting for today's puzzle.`];
  return {
    fast: ['ecstatic', `WOW. ${name} has never seen anything so fast!`],
    steady: ['happy', `Nicely done. ${name} is full and happy.`],
    slow: ['sleepy', `${name} dozed off waiting, but woke up for the treat.`],
  }[pet.result.tier];
}

function renderPet() {
  const dead = pet.hearts === 0;
  const name = pet.name || Game.SPECIES[pet.species];
  let [mood, says] = reaction(name);
  mood = flash?.mood || mood;
  says = flash?.says || says;
  // Redraw only on a change, so blinking is not reset every time.
  const key = `${pet.species} ${pet.hue} ${mood}`;
  if ($('art').dataset.key !== key) { $('art').innerHTML = Pets.svg(pet.species, pet.hue, mood); $('art').dataset.key = key; }
  face = mood;
  const line = (missed && !dead ? `You missed ${missed} day${missed > 1 ? 's' : ''}. ` : '') + says;
  if ($('mood').textContent !== line) $('mood').textContent = line; // avoid repeat announcements
  $('art').setAttribute('aria-label', dead ? `${name} has died` : `Pat ${name}`);
  $('hearts').setAttribute('aria-label', `${pet.hearts} of ${Game.MAX_HEARTS} hearts`);
  $('hearts').textContent = '❤️'.repeat(pet.hearts) + '🖤'.repeat(Game.MAX_HEARTS - pet.hearts);
  $('streak').textContent = pet.streak;
  $('treats').textContent = pet.treats;
  document.body.classList.toggle('night', Pets.isNight());
  $('feed').hidden = dead;
  $('feed').disabled = pet.treats === 0;
  $('again').hidden = !dead;
  $('name').value = pet.name;
  $('name').placeholder = Game.SPECIES[pet.species];
  $('puzzle').hidden = dead;
}

function showNext() {
  const now = new Date();
  const mins = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000);
  $('next').textContent = `⏳ Next puzzle in ${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function tick() {
  if (today() !== shownDay) return start(); // a tab left open overnight moves on
  if (pet.hearts > 0 && pet.solved === shownDay) showNext();
  if (!running()) return;
  $('clock').textContent = clockText(elapsed());
  const pace = Game.tier(Game.puzzleFor(shownDay), elapsed());
  if (pace !== shownPace) { shownPace = pace; renderPet(); if (pace === 'slow') Sound.play('snore'); }
}

function win() {
  if (today() !== shownDay) return start();
  pet = Game.solve(pet, shownDay, elapsed());
  missed = 0;
  save();
  flash = null;
  renderPet();
  showDone();
  const speed = pet.result.tier;
  react({
    move: { fast: 'spin', steady: 'hop', slow: 'nod' }[speed],
    symbol: { fast: '🎉', steady: '💗', slow: '💤' }[speed],
    count: speed === 'fast' ? 10 : 5,
    sound: { fast: 'winFast', steady: 'win', slow: 'winSlow' }[speed],
  });
}

function showDone() {
  document.body.classList.remove('playing');
  showNext();
  const { seconds, record } = pet.result;
  $('title').textContent = 'Solved! 🎉';
  $('help').textContent = 'A new puzzle arrives tomorrow. A 7-day streak gives bonus treats.';
  $('clock').textContent = clockText(seconds) + (record ? '  🏆 new best' : '');
  $('board').replaceChildren();
}

const { list, button } = Puzzles;

function play() {
  document.body.classList.add('playing');
  const root = document.createElement('div');
  $('board').replaceChildren(root);
  list[Game.puzzleFor(shownDay)].play(shownDay, {
    root, win, cheer, worry,
    restart: () => react({ move: 'tremble', symbol: '💦', count: 2, sound: 'restart' }),
  });
}

function showPuzzle() {
  document.body.classList.remove('playing');
  $('next').textContent = '';
  const type = Game.puzzleFor(shownDay);
  const puzzle = list[type];
  $('title').textContent = `${puzzle.icon} ${puzzle.title}`;
  $('help').textContent = puzzle.help;
  $('clock').textContent = '';
  if (running()) { // already started, e.g. after a reload
    play();
    tick();
    return;
  }
  const [fast, slow] = Game.PACE[type];
  const pace = document.createElement('p');
  pace.textContent = `Under ${clockText(fast)} is fast (2 treats). Over ${clockText(slow)} is sleepy time.`;
  $('board').replaceChildren(pace, button('Start', () => {
    if (today() !== shownDay) return start();
    pet = Game.begin(pet, shownDay, Date.now());
    shownPace = 'fast';
    save();
    renderPet();
    play();
    $('puzzle').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    react({ move: 'hop', symbol: '❗', count: 1, sound: 'start' });
    tick();
  }));
}

function start() {
  shownDay = today();
  shownPace = undefined;
  ({ pet, missed } = Game.settle(load() || Game.adopt(Game.dayNumber()), shownDay));
  save();
  renderPet();
  if (pet.solved === shownDay) showDone();
  else if (pet.hearts > 0) showPuzzle();
  if (missed) react({ move: 'droop', symbol: '💧', count: 4 });
}

$('name').onchange = (e) => { pet.name = e.target.value.trim(); save(); renderPet(); };
$('feed').onclick = () => {
  const heartsBefore = pet.hearts;
  const fed = Game.feed(pet);
  if (fed === pet) return;
  pet = fed;
  save();
  Pets.treat($('stage'), Pets.pick(Game.FOODS));
  react({ move: 'chomp', mood: 'happy', says: 'Nom nom nom!', symbol: '💗', sound: 'eat' });
  if (pet.hearts > heartsBefore) Sound.play('heart');
};
$('art').onclick = pat;
$('again').onclick = () => {
  pet = Game.adopt(shownDay);
  missed = 0;
  save();
  renderPet();
  showPuzzle();
  Sound.play('hatch');
};

// Games redraw their boards, so put keyboard focus back where it was.
let focusAt = -1;
const boardButtons = () => [...$('board').querySelectorAll('button')];
const MOVE_SOUNDS = { lanterns: 'ding', snacks: 'pop', tiles: 'slide', pairs: 'flip', sudoku: 'tick', maze: 'step', jumble: 'key', hunt: 'pop', sniff: 'key' };
const moveSound = () => running() && Sound.play(MOVE_SOUNDS[Game.puzzleFor(shownDay)]);

// Noted on the way down, before the game's own handler redraws the board.
$('board').addEventListener('click', (e) => {
  focusAt = boardButtons().indexOf(document.activeElement);
  const pressed = e.target.closest('button');
  if (pressed && pressed.textContent !== 'Start over') moveSound(); // that one has its own
}, true);
// The maze and the word hunt can also be played from a keyboard.
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
  const type = Game.puzzleFor(shownDay);
  if ((type === 'maze' && e.key.startsWith('Arrow')) || (type === 'sniff' && /^([a-z]|Backspace)$/i.test(e.key))) moveSound();
});
new MutationObserver(() => {
  const now = document.activeElement;
  if (focusAt < 0 || (now && now !== document.body && !now.disabled)) return;
  const all = boardButtons();
  const usable = (b) => !b.disabled && !b.classList.contains('gap'); // the gap is invisible
  (all.slice(focusAt).find(usable) || all.find(usable))?.focus({ preventScroll: true });
}).observe($('board'), { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });

// How to play: shown on the first visit, and from the ? button.
$('how').onclick = () => $('guide').showModal();
$('close').onclick = () => $('guide').close();
try {
  if (!localStorage.getItem(`${KEY}-seen`)) {
    $('guide').showModal();
    localStorage.setItem(`${KEY}-seen`, '1');
  }
} catch { /* storage blocked */ }

const showSound = () => {
  $('sound').textContent = Sound.on() ? '🔊' : '🔇';
  $('sound').setAttribute('aria-pressed', Sound.on());
};
$('sound').onclick = () => { Sound.toggle(); showSound(); Sound.play('squeak'); };
showSound();

setInterval(tick, 1000);
Pets.fidget($('art'), () => face);

start();
