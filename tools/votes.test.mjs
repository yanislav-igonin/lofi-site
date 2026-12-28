import assert from 'node:assert/strict'
import { newTaste, nextTrack, vote, share } from '../docs/votes.js'
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
const t = newTaste(), liked = [0, 1, 2, 0]
for (let i = 0; i < 4; i++) vote(t, { parts: liked }, true)
vote(t, { parts: [2, 2, 0, 1] }, false)
assert(share(t, 0)[0] > .7 && share(t, 0)[2] < share(t, 0)[1])
assert(Math.abs(share(t, 1).reduce((a, b) => a + b) - 1) < 1e-9)
const made = Array.from({ length: 600 }, () => nextTrack(t, rnd)), usual = made.filter(m => !m.experiment)
assert.equal(made.length - usual.length, 100)
assert(usual.filter(m => m.parts.join() === liked.join()).length / usual.length > .5, 'liked set comes back often')
assert(made.filter(m => m.experiment).every(m => m.parts[0] !== 0), 'experiment avoids the favourite')
assert(made.every(m => m.parts.every(k => k >= 0 && k < 3)))
console.log('votes ok')
