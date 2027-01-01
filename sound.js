// Short synthesised beeps, so there are no audio files. On unless the player mutes it.
const Sound = (() => {
  const KEY = 'puzzle-pet-sound';
  const TUNES = { pat: [660, 880], good: [590, 780], bad: [260, 200], win: [523, 659, 784, 1047] };
  let enabled = true, audio;
  try { enabled = localStorage.getItem(KEY) !== 'off'; } catch { /* storage blocked */ }

  function play(name) {
    if (!enabled || !window.AudioContext) return;
    audio ||= new AudioContext();
    audio.resume();
    if (name === 'eat') return munch();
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

  // Three "nom"s: a buzzy voice whose filter opens and closes like a mouth.
  function munch() {
    for (let i = 0; i < 3; i++) {
      const at = audio.currentTime + 0.5 + i * 0.22; // starts as the treat reaches the mouth
      const voice = audio.createOscillator(), mouth = audio.createBiquadFilter(), volume = audio.createGain();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(230, at);
      voice.frequency.exponentialRampToValueAtTime(140, at + 0.17);
      mouth.type = 'lowpass';
      mouth.frequency.setValueAtTime(250, at);
      mouth.frequency.linearRampToValueAtTime(1400, at + 0.07);
      mouth.frequency.linearRampToValueAtTime(250, at + 0.17);
      volume.gain.setValueAtTime(0.001, at);
      volume.gain.exponentialRampToValueAtTime(0.35, at + 0.04);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
      voice.connect(mouth).connect(volume).connect(audio.destination);
      voice.start(at);
      voice.stop(at + 0.2);
    }
  }

  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* storage blocked */ }
  }

  return { play, toggle, on: () => enabled };
})();
