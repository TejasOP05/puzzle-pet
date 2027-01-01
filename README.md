# Puzzle Nom

Adopt a pet and keep it alive by solving a puzzle every day.

**Play:** https://puzzlenom.netlify.app/

<img src="docs/light.png" width="260" alt="Light theme"> <img src="docs/dark.png" width="260" alt="Dark theme">

- 3 hearts. A missed day costs one, and at zero your pet dies.
- Solving earns treats, which win hearts back. Faster solves earn more.
- 10 pets and 9 daily games.
- Follows your light or dark theme, with optional sound.
- Progress is saved in your browser only.

## Development

Plain HTML, CSS and JavaScript with no build step. Open `index.html` to run it.

Before pushing, open the test pages and check that nothing says `FAIL`:

- `tests/index.html`: rules, puzzle generators and save upgrades
- `tests/games.html`: solves all 9 games through their real screens
- `tests/sounds.html`: checks every sound, with a button to hear each one

Pushing to `main` deploys to Netlify.

### Saved games

Players' pets live in `localStorage`. To change the saved shape, raise `SAVE_VERSION`, upgrade older
saves in `restore()` in `logic.js`, and keep the old-save test passing.

## Licence

MIT, see `LICENSE`. The word list has its own notice in `THIRD-PARTY.txt`.
