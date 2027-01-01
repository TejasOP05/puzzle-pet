// A button to hear each sound, plus a check that none is silent or too loud.
for (const name of Sound.names) {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => { if (!Sound.on()) Sound.toggle(); Sound.play(name); };
  document.getElementById('buttons').append(b);
}
Promise.all(Sound.names.map(async (name) => {
  const ctx = new OfflineAudioContext(1, 44100 * 3, 44100);
  try {
    Sound.draw(ctx, name);
    const samples = (await ctx.startRendering()).getChannelData(0);
    const peak = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
    return peak > 0.01 && peak <= 1 ? '' : `FAIL ${name}: peak ${peak.toFixed(3)}`;
  } catch (e) { return `FAIL ${name}: ${e.message}`; }
})).then((results) => {
  document.getElementById('out').textContent = results.filter(Boolean).join('\n') || `ALL ${results.length} SOUNDS PRODUCE AUDIO`;
});
