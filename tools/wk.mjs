// iPhone Safari stand-in: plays, votes and drags sliders in WebKit. node tools/wk.mjs <path to pw_run.sh>
import { webkit } from './node_modules/playwright/index.mjs'
const b = await webkit.launch({ executablePath: process.argv[2] }), p = await b.newPage({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2 }), errs = []
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()))
await p.addInitScript(() => { const A = Audio; window.Audio = function () { return (window.__a = new A()) } })
const st = () => p.evaluate(() => `t ${__a.currentTime.toFixed(1)} paused ${__a.paused} rate ${__a.playbackRate} cloth ${document.querySelector('#cloth').style.transform}`)
await p.goto('http://localhost:8821/'); await p.waitForTimeout(700); await p.screenshot({ path: 'shots/wk-first.png' })
await p.click('[data-play=jazzhop-slow-ferry]'); await p.waitForTimeout(3000); console.log('play  ', await st())
for (const [id, k] of [['#tempo', .8], ['#bright', .3], ['#vinyl', .5]]) { await p.locator(id).scrollIntoViewIfNeeded(); const r = await p.locator(id).boundingBox(); await p.mouse.move(r.x + r.width * .5, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width * k, r.y + r.height / 2, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400) }
await p.waitForTimeout(1500); console.log('slider', await st(), await p.evaluate(() => [...document.querySelectorAll('output')].map(o => o.textContent).join(', '))); await p.screenshot({ path: 'shots/wk-sliders.png' })
await p.click('[data-vote=yes]'); await p.waitForTimeout(900); console.log('votes ', await p.locator('#log li').count(), 'errors', errs); await b.close()
