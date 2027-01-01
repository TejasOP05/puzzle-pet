// Every sound is synthesised here, so there are no audio files. On unless the player mutes it.
const Sound = (() => {
  const KEY = 'puzzle-pet-sound';

  // A note is [pitch, start, length, { to, wave, vol }]. "to" slides the pitch.
  const notes = (pitches, gap, length, extra) => pitches.map((p, i) => [p, i * gap, length, extra]);
  const nom = [0, 0.22, 0.44].map((at) => [230, 0.5 + at, 0.18, { to: 140, wave: 'sawtooth', vol: 0.35, mouth: true }]);

  const SOUNDS = {
    // the pet
    purr: Array.from({ length: 9 }, (_, i) => [95, i * 0.055, 0.045, { wave: 'triangle', vol: 0.3 }]),
    squeak: [[700, 0, 0.16, { to: 1500 }]],
    giggle: notes([900, 1150, 950, 1250], 0.08, 0.07, { wave: 'triangle' }),
    whine: [[620, 0, 0.45, { to: 330, wave: 'triangle' }]],
    eat: nom, // timed to land with the treat
    heart: notes([784, 988, 1319], 0.1, 0.22).map(([p, at, l]) => [p, 1.25 + at, l]),
    snore: [[90, 0, 0.5, { to: 130, wave: 'sawtooth', vol: 0.12, mouth: true }], [420, 0.65, 0.4, { to: 260, vol: 0.06 }]],
    hatch: [[180, 0, 0.05, { wave: 'square' }], [220, 0.14, 0.05, { wave: 'square' }], ...notes([523, 784, 1047], 0.1, 0.18).map(([p, at, l]) => [p, 0.3 + at, l])],
    // moves in the games
    ding: [[880, 0, 0.18, { wave: 'triangle' }]],
    slide: [[420, 0, 0.09, { to: 250, wave: 'triangle' }]],
    flip: [[300, 0, 0.07, { to: 900 }]],
    tick: [[1200, 0, 0.03, { wave: 'square', vol: 0.04 }]],
    step: [[170, 0, 0.07, { to: 110, wave: 'triangle', vol: 0.2 }]],
    key: [[640, 0, 0.04, { wave: 'square', vol: 0.04 }]],
    pop: [[500, 0, 0.08, { to: 1000 }]],
    // how it is going
    start: notes([440, 660, 880], 0.09, 0.1, { wave: 'square', vol: 0.05 }),
    good: notes([590, 780], 0.09, 0.16),
    bad: notes([260, 200], 0.12, 0.16, { wave: 'square', vol: 0.05 }),
    restart: [[900, 0, 0.35, { to: 200 }]],
    winFast: [...notes([523, 659, 784, 1047, 1319], 0.08, 0.14, { wave: 'square', vol: 0.06 }), [1047, 0.45, 0.5], [1319, 0.45, 0.5], [1568, 0.45, 0.5]],
    win: notes([523, 659, 784, 1047], 0.12, 0.22),
    winSlow: [[500, 0, 0.6, { to: 250, wave: 'triangle' }], [523, 0.7, 0.3], [659, 0.85, 0.4]],
  };

  // Schedules a sound on any audio context.
  function draw(ctx, name) {
    for (const [pitch, start, length, { to, wave = 'sine', vol = 0.12, mouth } = {}] of SOUNDS[name]) {
      const at = ctx.currentTime + 0.02 + start;
      const tone = ctx.createOscillator(), volume = ctx.createGain();
      tone.type = wave;
      tone.frequency.setValueAtTime(pitch, at);
      if (to) tone.frequency.exponentialRampToValueAtTime(to, at + length);
      volume.gain.setValueAtTime(0.001, at);
      volume.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, length / 3));
      volume.gain.exponentialRampToValueAtTime(0.001, at + length);
      if (mouth) { // a filter that opens and closes, for a "nom"
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(250, at);
        filter.frequency.linearRampToValueAtTime(1400, at + length * 0.4);
        filter.frequency.linearRampToValueAtTime(250, at + length);
        tone.connect(filter).connect(volume);
      } else tone.connect(volume);
      volume.connect(ctx.destination);
      tone.start(at);
      tone.stop(at + length + 0.02);
    }
  }

  let enabled = true, audio;
  try { enabled = localStorage.getItem(KEY) !== 'off'; } catch { /* storage blocked */ }

  function play(name) {
    // Browsers block sound until the player has tapped or typed something.
    if (!enabled || !window.AudioContext || navigator.userActivation?.hasBeenActive === false) return;
    audio ||= new AudioContext();
    audio.resume();
    draw(audio, name);
  }

  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* storage blocked */ }
  }

  return { play, draw, toggle, on: () => enabled, names: Object.keys(SOUNDS) };
})();
