// Walks the page like a visitor and shoots every state. node tools/visit.mjs <dir>
import { chromium } from './node_modules/playwright/index.mjs'
const dir = process.argv[2], b = await chromium.launch({ channel: 'chrome' })
for (const [n, w, h, d] of [['m', 390, 844, 2], ['d', 1440, 900, 1]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, hasTouch: n === 'm', isMobile: n === 'm' }), p = await c.newPage()
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('ERR', m.text()))
  let i = 0; const shot = async (s) => p.screenshot({ path: `${dir}/${n}${++i}-${s}.png` }), wait = (ms) => p.waitForTimeout(ms)
  const to = (s, y = 0) => p.evaluate(([s, y]) => { scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - 48 + y, behavior: 'instant' }) }, [s, y])
  await p.goto('http://localhost:8821/'); await wait(900); await shot('first')
  await p.click('.big'); await wait(12000); await shot('play12s')
  await to('.player', -20); await wait(200); await shot('samples'); await p.click('[data-play=jazzhop-corner-club]'); await wait(2500); await shot('corner')
  await p.evaluate(() => scrollTo(0, 0)); await wait(300); await shot('corner-top')
  await to('#votes'); await wait(700); await shot('votes'); await to('.trial', -20); await wait(400)
  for (const v of ['yes', 'yes', 'no', 'yes', 'yes', 'skip', 'yes']) { await p.click(`[data-vote=${v}]`); await wait(800) } await shot('voted')
  await to('#panel'); await wait(500); await shot('panel'); await to('#knobs', -90); await p.fill('#bright', '35'); await p.fill('#vinyl', '60'); await wait(300); await shot('knobs')
  await to('#care'); await wait(300); await shot('care'); await p.evaluate(() => scrollTo(0, 1e6)); await wait(300); await shot('bottom')
  console.log(n, await p.evaluate(() => [...document.querySelectorAll('.hero,section')].map(e => (e.id) + ':' + e.offsetHeight).join(' ')))
}
await b.close()
