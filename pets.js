// How each pet is drawn and how it moves. Shared by the game and the gallery.
const Pets = (() => {
  const ink = '#33272a';
  const line = `stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"`;
  const circle = (x, y, r, fill = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${fill && `fill="${fill}"`}/>`;

  // One entry per Game.SPECIES, in the same order. Drawn behind the body.
  const FEATURES = [
    circle(55, 68, 22) + circle(145, 68, 22), // Mochi: round ears
    '<path d="M100 60Q70 10 55 35Q70 60 100 60Q130 10 145 35Q130 60 100 60" fill="#7fc47f"/>', // Sprout: leaves
    '<path d="M45 95L50 35L90 65ZM155 95L150 35L110 65Z"/>', // Pebble: pointy ears
    circle(62, 76, 26) + circle(100, 60, 32) + circle(138, 76, 26), // Nimbus: cloud puffs
    '<g style="filter:brightness(.75)"><ellipse cx="36" cy="106" rx="20" ry="44" transform="rotate(20 36 106)"/><ellipse cx="164" cy="106" rx="20" ry="44" transform="rotate(-20 164 106)"/></g>', // Biscuit: floppy ears
    `<path d="M80 68Q70 30 55 28M120 68Q130 30 145 28" ${line}/>` + circle(55, 28, 11) + circle(145, 28, 11), // Inky: antennae
    '<path d="M100 8Q140 40 122 66H78Q62 40 82 34Q82 50 94 50Q82 30 100 8Z" fill="#ff9f43"/>', // Ember: flame
    '<ellipse cx="72" cy="45" rx="17" ry="46" transform="rotate(-10 72 45)"/><ellipse cx="128" cy="45" rx="17" ry="46" transform="rotate(10 128 45)"/>', // Clover: long ears
    `<path d="M100 38V64M36 58L64 84M164 58L136 84M12 106L40 112M188 106L160 112M14 150L40 142M186 150L160 142" ${line}/>` + circle(100, 44, 13, '#ff7aa2'), // Prickle: spikes and flower
    '<g stroke="#ff7aa2" stroke-width="11" stroke-linecap="round"><path d="M42 100L10 80M40 122L6 120M44 144L14 162M158 100L190 80M160 122L194 120M156 144L186 162"/></g>', // Axel: frills
  ];

  function svg(species, hue, face) {
    const dead = face === 'dead';
    const shade = (light, sat = 70) => (dead ? `hsl(255 15% ${light + 8}%)` : `hsl(${hue} ${sat}% ${light}%)`);
    const id = `fur-${species}-${hue}-${dead ? 1 : 0}`;
    const eye = (x) => `<ellipse cx="${x}" cy="107" rx="10" ry="12" fill="${ink}"/>${circle(x + 3.5, 102, 4, '#fff')}${circle(x - 3.5, 112, 2, '#fff')}`;
    const dots = `<g class="blink">${eye(75)}${eye(125)}</g>`;
    const arcs = `<path d="M65 111q10-15 20 0M115 111q10-15 20 0" ${line}/>`;
    const shut = `<path d="M65 106q10 10 20 0M115 106q10 10 20 0" ${line}/>`;
    const star = (x) => `<path transform="translate(${x} 106)" fill="${ink}" d="M0-15L4-4H15L6 3L10 14L0 7L-10 14L-6 3L-15-4H-4Z"/>${circle(x + 2, 103, 3, '#fff')}`;
    const open = (d) => `<path d="${d}" fill="#7a2e45" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><path d="M92 141q8-7 16 0q-8 7-16 0" fill="#ff8fa3"/>`;
    const closed = (d) => `<path d="${d}" ${line}/>`;
    const [eyes, mouth, extra] = {
      ecstatic: [star(75) + star(125), open('M80 127q20 36 40 0Z'), ''],
      happy: [arcs, closed('M86 129q14 17 28 0'), ''],
      excited: [dots, open('M84 128q16 32 32 0Z'), ''],
      ok: [dots, closed('M89 131q5.5 8 11 0q5.5 8 11 0'), ''],
      sleepy: [shut, closed('M94 134a6 6 0 1 0 12 0a6 6 0 1 0-12 0'), '<text x="150" y="58" font-size="26" font-weight="700" fill="#7a6fa8">z Z</text>'],
      hungry: [dots, closed('M88 136h24'), ''],
      starving: [dots, closed('M86 140q14-14 28 0'), '<path d="M139 120q10 16 0 18q-10-2 0-18" fill="#6ec5ff"/>'],
      dead: [`<path d="M68 100l14 14m0-14l-14 14M118 100l14 14m0-14l-14 14" ${line}/>`, closed('M88 138h24'),
        '<ellipse cx="100" cy="20" rx="34" ry="9" fill="none" stroke="#f2c14e" stroke-width="6"/>'],
    }[face];
    const cheeks = dead ? '' : '<g fill="#ff6f91" opacity=".4"><ellipse cx="56" cy="128" rx="12" ry="7"/><ellipse cx="144" cy="128" rx="12" ry="7"/></g>';
    const foot = (x) => `<ellipse cx="${x}" cy="184" rx="19" ry="10"/>`;
    return `<svg viewBox="0 -8 200 208" role="img" aria-label="${Game.SPECIES[species]}, ${face}">
      <defs><radialGradient id="${id}" cx=".38" cy=".3" r=".8">
        <stop offset="0" stop-color="${shade(84, 85)}"/><stop offset="1" stop-color="${shade(64, 65)}"/></radialGradient></defs>
      <g fill="url(#${id})" stroke="${shade(44, 45)}" stroke-width="3.5" stroke-linejoin="round">
        ${FEATURES[species]}${foot(70)}${foot(130)}<ellipse cx="100" cy="124" rx="70" ry="62"/></g>
      <ellipse cx="100" cy="154" rx="40" ry="27" fill="#fff" opacity=".35"/>
      <ellipse cx="70" cy="84" rx="17" ry="9" fill="#fff" opacity=".55" transform="rotate(-32 70 84)"/>
      ${cheeks}${eyes}${mouth}${extra}</svg>`;
  }

  // Restarts the named animation (see style.css) on a pet.
  function act(el, move) {
    el.dataset.move = '';
    void el.offsetWidth;
    el.dataset.move = move;
    el.onanimationend = (e) => { if (e.target === el) el.dataset.move = ''; };
  }

  // Little symbols that float up from the pet.
  function burst(stage, symbol, count = 5) {
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'particle';
      s.textContent = symbol;
      s.style.left = `${20 + Math.random() * 60}%`;
      s.style.animationDelay = `${i * 90}ms`;
      s.onanimationend = () => s.remove();
      stage.append(s);
    }
  }

  // A treat drops into the mouth.
  function treat(stage, food) {
    const s = document.createElement('span');
    s.className = 'treat';
    s.textContent = food;
    s.onanimationend = () => s.remove();
    stage.append(s);
  }

  const IDLE = {
    ecstatic: ['hop', 'spin', 'wiggle'],
    happy: ['hop', 'wiggle', 'tilt', 'stretch', 'spin'],
    excited: ['hop', 'wiggle'],
    ok: ['hop', 'tilt', 'stretch', 'wiggle'],
    sleepy: ['nod'],
    hungry: ['droop', 'tilt', 'tremble'],
    starving: ['droop', 'tremble'],
    dead: [],
  };

  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // Does something random every few seconds, to suit the pet's current face.
  function fidget(el, face) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const next = () => setTimeout(() => {
      const moves = IDLE[face()];
      if (moves.length && !el.dataset.move) act(el, pick(moves));
      next();
    }, 2000 + Math.random() * 4000);
    next();
  }

  // Night scenery from 7pm to 6am.
  const isNight = (hour = new Date().getHours()) => hour >= 19 || hour < 6;

  return { isNight, svg, act, burst, treat, fidget, pick };
})();
