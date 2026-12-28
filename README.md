# lofi.h0b0.dev

Page of Lo-Fi, an endless lo-fi generator for the macOS menu bar. Plain HTML, CSS and JS, no build step. GitHub Pages serves `docs/`.

- `docs/patterns.js` is generated from the recordings: `tools/patterns.py` (tempo, tune, chords and drums become knitting rows).
- Local server: `node tools/serve.mjs`, then http://localhost:8821/
- Checks: `npm i --prefix tools`, start the server, `mkdir -p shots && node tools/check.mjs`, `node tools/votes.test.mjs`
- Share picture: `node tools/share.mjs`

The recordings are finished pieces made by the app. Their sources are CC0 recordings from Freesound, free sample libraries, Apple Loops and FL Studio instruments. Do not cut samples out of them.
