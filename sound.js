// Short synthesised beeps, so there are no audio files. Off until the player turns it on.
const Sound = (() => {
  const KEY = 'puzzle-pet-sound';
  const TUNES = { pat: [660, 880], eat: [300, 240, 300], good: [590, 780], bad: [260, 200], win: [523, 659, 784, 1047] };
  let enabled = false, audio;
  try { enabled = localStorage.getItem(KEY) === 'on'; } catch { /* storage blocked */ }

  function play(name) {
    if (!enabled || !window.AudioContext) return;
    audio ||= new AudioContext();
    audio.resume();
    TUNES[name].forEach((pitch, i) => {
      const at = audio.currentTime + i * 0.09;
      const tone = audio.createOscillator(), volume = audio.createGain();
      tone.frequency.value = pitch;
      volume.gain.setValueAtTime(0.08, at);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.17);
    });
  }

  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* storage blocked */ }
  }

  return { play, toggle, on: () => enabled };
})();
