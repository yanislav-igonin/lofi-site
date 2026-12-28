// End-to-end check. Needs tools/serve.mjs running. node tools/check.mjs
import assert from 'node:assert/strict'; import { chromium } from './node_modules/playwright/index.mjs'
const b = await chromium.launch({ channel: 'chrome' }), wait = (ms) => new Promise(r => setTimeout(r, ms))
async function open(w, h, o = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500, ...o }), p = await c.newPage()
  p.errors = []; p.requests = []
  p.on('pageerror', e => p.errors.push(e.message)); p.on('console', m => m.type() === 'error' && p.errors.push(m.text())); p.on('request', r => p.requests.push(r.url()))
  await p.addInitScript(() => {
    const A = window.Audio; window.Audio = function () { return (window.__a = new A()) }
    const con = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...x) { if (n instanceof AudioDestinationNode) { const an = window.__an = new AnalyserNode(n.context, { fftSize: 8192, smoothingTimeConstant: 0 }); con.call(this, an) } return con.call(this, n, ...x) }
    window.__level = () => { const d = new Float32Array(8192), f = new Float32Array(4096); __an.getFloatTimeDomainData(d); __an.getFloatFrequencyData(f); return { rms: Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length), high: f.slice(300, 1200).reduce((s, v) => s + v, 0) / 900 } }
  })
  await p.goto('http://localhost:8821/'); await wait(500); return p
}
const sounds = (p, t = 0.4) => p.waitForFunction((t) => !__a.paused && __a.currentTime > t, t, { timeout: 15000 })
const at = (p) => p.evaluate(() => ({ t: __a.currentTime, on: !__a.paused, y: document.querySelector('#cloth').style.transform, track: document.documentElement.dataset.track, status: document.querySelector('#status').textContent }))
{
  const p = await open(390, 844)
  assert(!p.requests.some(u => u.endsWith('.mp3')), 'no audio is loaded before a tap'); assert.equal((await at(p)).on, false)
  await p.tap('.big'); await sounds(p, 2); let s = await at(p); assert(s.on && s.t >= 2, 'plays'); const ys = new Set(); for (let i = 0; i < 8; i++) { ys.add((await at(p)).y); await wait(70) } assert(ys.size >= 4, 'cloth moves ' + [...ys])
  await p.screenshot({ path: 'shots/m-play.png' })
  await p.tap('[data-play=lofi-kettle]'); await sounds(p); s = await at(p); assert(s.on && s.track === 'lofi-kettle' && s.t < 3)
  await p.tap('[data-play=lofi-kettle]'); await wait(200); assert.equal((await at(p)).on, false, 'second tap pauses')
  await p.fill('#seek', '55'); await p.tap('.big'); await sounds(p, 55); s = await at(p); assert(s.t > 54.9, 'seek ' + s.t); await p.waitForFunction(() => __a.ended, null, { timeout: 15000 }); await wait(100); s = await at(p); assert(!s.on && /кончилась/.test(s.status), 'end message'); assert(await p.evaluate(() => document.querySelector('#status').offsetHeight) < 46, 'end message is two lines')
  await p.evaluate(() => scrollTo(0, 0)); await wait(200); await p.screenshot({ path: 'shots/m-end.png' })
  await p.tap('.big'); await sounds(p, .2); s = await at(p); assert(s.on && s.t < 2, 'replay from start'); await p.tap('.now'); await wait(150); assert.equal((await at(p)).on, false, 'menu bar pauses')
  for (let i = 0; i < 3; i++) { await p.tap('[data-vote=yes]'); await wait(300) } await wait(900)
  assert.equal(await p.locator('#log li').count(), 7); assert.match(await p.textContent('#log'), /эксперимент/)
  await p.evaluate(() => document.querySelector('.trial').scrollIntoView({ behavior: 'instant' })); await wait(200); await p.screenshot({ path: 'shots/m-voted.png' })
  const small = await p.evaluate(() => [...document.querySelectorAll('button,a,input')].filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 && !e.closest('p,nav') && !e.matches('.skip') }).map(e => e.outerHTML.slice(0, 60))); assert.deepEqual(small, [])
  await p.evaluate(() => scrollTo(0, 0)); const low = await p.evaluate(() => Math.max(...[...document.querySelectorAll('.shade')].map(e => e.getBoundingClientRect().bottom))); assert(low <= 844, 'all recordings on the first screen: ' + low)
  const heights = new Set(); for (const t of ['lofi-tram', 'lofi-kettle', 'lounge-late-checkout', 'jazzhop-corner-club', 'jazzhop-slow-ferry', 'jazzhop-paper-lantern']) { await p.tap(`[data-play=${t}]`); await wait(250); heights.add(await p.evaluate(() => document.querySelector('.hero').offsetHeight + ':' + document.querySelector('.what').offsetHeight)); assert(await p.evaluate(() => { const [a, b] = document.querySelector('.what').children; return a.getBoundingClientRect().right <= b.getBoundingClientRect().left }), t + ' name and time collide') } assert.equal(heights.size, 1, 'player never changes height ' + [...heights])
  assert.deepEqual(p.errors, []); console.log('phone ok')
}
{
  const p = await open(1440, 900)
  await p.click('.wide'); await sounds(p); await p.evaluate(() => { __a.currentTime = 20 }); await wait(700)
  const drag = async (id, k) => { const r = await p.locator(id).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width * k, r.y + r.height / 2, { steps: 5 }); await p.mouse.up(); await wait(900) }
  await p.locator('#knobs').scrollIntoViewIfNeeded(); await drag('#volume', .999); const full = await p.evaluate(() => __level())
  await drag('#bright', .05); const dark = await p.evaluate(() => __level()); await p.screenshot({ path: 'shots/d-knobs.png' }); await drag('#bright', .999)
  await drag('#volume', .001); const mute = await p.evaluate(() => __level()); await drag('#volume', .999); await drag('#tempo', .95)
  const rate = await p.evaluate(() => __a.playbackRate); assert(rate > 1.2)
  assert(full.rms > .01 && mute.rms < full.rms * .05 && dark.high < full.high - 15, JSON.stringify({ full, dark, mute }))
  await drag('#volume', .999); await p.evaluate(() => { __a.muted = false; }); await drag('#vinyl', .9); const noisy = await p.evaluate(() => __level()); assert(noisy.high > dark.high)
  await p.click('.wide'); await wait(400); assert((await p.evaluate(() => __level())).rms < .002, 'silence on pause')
  const pic = () => p.evaluate(() => { const c = document.querySelector('#probe'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h }), seen = new Set([await pic()])
  for (const [k, v] of [['volume', 40], ['tempo', 75], ['bright', 30], ['vinyl', 20]]) { await p.fill('#' + k, String(v)); seen.add(await pic()) } assert.equal(seen.size, 5, 'every slider changes the sample'); await p.screenshot({ path: 'shots/d-probe.png' })
  const tall = () => p.evaluate(() => document.querySelector('#votes').offsetHeight), h0 = await tall(); for (let i = 0; i < 16; i++) await p.click('[data-vote=yes]'); await wait(900); assert.equal(await tall(), h0, 'votes do not stretch the section')
  await p.evaluate(() => scrollTo(0, 0))
  for (const t of ['lofi-kettle', 'lounge-late-checkout', 'jazzhop-corner-club', 'jazzhop-slow-ferry', 'jazzhop-paper-lantern']) {
    await p.click(`[data-play=${t}]`); await wait(t === 'jazzhop-corner-club' ? 7000 : 1300); await p.screenshot({ path: `shots/t-${t}.png` })
    const bad = await p.evaluate(() => { const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), L = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0), C = (a, b) => { const [x, y] = [L(v(a)), L(v(b))].sort((p, q) => q - p); return (x + .05) / (y + .05) }; return [['--ink', '--thread'], ['--cloth', '--yarn'], ['--thread', '--yarn'], ['--ink', '--cloth'], ['--yarn', '--cloth']].map(q => [q.join(), C(...q)]).filter(q => q[1] < 4.5) }); assert.deepEqual(bad, [], t)
  }
  assert.deepEqual(p.errors, []); console.log('desktop ok', JSON.stringify({ full, dark, mute, noisy, rate }))
}
{
  const p = await open(1440, 900, { reducedMotion: 'reduce' }); await p.click('.big'); await sounds(p); const y = (await at(p)).y; await wait(300); const s = await at(p); assert(s.on && s.y === y, 'reduced motion: cloth stands still'); await p.click('[data-vote=yes]'); assert.equal(await p.locator('#log li').count(), 5)
  const q = await open(390, 844); await q.route('**/*.mp3', r => r.abort()); await q.tap('.big'); await wait(500); assert.match((await at(q)).status, /не загрузилась/); console.log('reduced motion, error ok')
  const k = await open(1440, 900); for (let i = 0; i < 6; i++) await k.keyboard.press('Tab'); await k.keyboard.press('Space'); await sounds(k); assert((await at(k)).on, 'keyboard play')
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1000, 700], [1319, 800], [1320, 800], [1440, 900], [1920, 1080]]) { await k.setViewportSize({ width: w, height: h }); await wait(400); assert.equal(await k.evaluate(() => document.documentElement.scrollWidth), w); assert.deepEqual(await k.evaluate(() => [...document.querySelectorAll('.shade')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)), [], 'swatch names fit at ' + w); await k.evaluate(() => scrollTo(0, 0)); await k.screenshot({ path: `shots/w-${w}.png` }) }
  assert.deepEqual(k.errors, []); console.log('widths ok')
}
await b.close()
