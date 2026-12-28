// docs/share.jpg, the picture for link previews: the first screen at 1200x630.
import { chromium } from './node_modules/playwright/index.mjs'
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1200, height: 900 } })
await p.goto('http://localhost:8821/'); await p.waitForTimeout(1500)
await p.screenshot({ path: 'docs/share.jpg', type: 'jpeg', quality: 84, clip: { x: 0, y: 0, width: 1200, height: 630 } }); await b.close()
