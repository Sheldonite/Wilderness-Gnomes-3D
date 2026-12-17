import { strict as assert } from 'node:assert'
import { chromium, devices } from 'playwright-core'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage(devices['iPhone 12'])
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#loading', { state: 'detached' })
  await page.evaluate(() => document.fonts.ready)
  page.setDefaultTimeout(8000)

  const tap = action => page.locator('button[data-action="' + action + '"]:visible').tap()
  const center = async (selector, id) => {
    const { x, y, width, height } = await page.locator(selector).boundingBox()
    return { id, x: Math.round(x + width / 2), y: Math.round(y + height / 2) }
  }
  // A tap helper uses a single contact. CDP lets a second thumb press, drag,
  // and lift independently while the first thumb is still steering.
  const session = await page.context().newCDPSession(page)
  const touch = (type, point) => session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] })
  const secondTap = async selector => {
    const point = await center(selector, 2)
    await touch('touchStart', point)
    await touch('touchEnd', point)
  }
  async function checkButtons(selector, insets = {}) {
    const buttons = page.locator(selector)
    await buttons.first().waitFor()
    const blocked = await buttons.evaluateAll((nodes, safe) => nodes.filter(node => {
      const { left, right, top, bottom, width, height } = node.getBoundingClientRect()
      return width < 44 || height < 44 ||
        left < (safe.left ?? 0) || right > innerWidth - (safe.right ?? 0) ||
        top < (safe.top ?? 0) || bottom > innerHeight - (safe.bottom ?? 0) ||
        !node.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
    }).map(node => node.dataset.action), insets)
    assert.deepEqual(blocked, [], 'Small, offscreen or covered buttons in ' + selector + ': ' + blocked)
  }

  for (const device of ['iPhone 12', 'iPhone 12 landscape']) {
    const { width, height } = devices[device].viewport
    // Check the full screen with notch and home indicator, then play in
    // the smaller viewport left over when Safari's toolbars are visible.
    const landscape = width > height
    const insets = landscape ? { left: 47, right: 47, bottom: 21 } : { top: 47, bottom: 34 }
    await page.setViewportSize(landscape ? { width: 844, height: 390 } : { width: 390, height: 844 })
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets })
    await checkButtons('#home button, #tools button', insets)
    await tap('hero:1')
    await tap('hero:4')
    await page.waitForSelector('.portraits .selected .face.jared')
    await checkButtons('#home button, #tools button', insets)
    await tap('start')
    await page.waitForSelector('#stick')
    assert.deepEqual(await page.evaluate(() => [wg.game.hero.root.name, wg.game.pets[0].model.root.name]), ['jared', 'leo'])
    await checkButtons('#dash button, #tools button', insets)
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets: {} })
    await page.setViewportSize({ width, height })
    await checkButtons('#dash button, #tools button')
    // Keep combat from opening a menu at random during the gesture sequence.
    await page.evaluate(() => { wg.game.inv = wg.game.decision = Infinity })
    const move = await center('#stick', 1)
    const turn = { id: 2, x: Math.round(width * .8), y: Math.round(height * .45) }
    const dash = await center('#dash button', 3)
    await touch('touchStart', move)
    await touch('touchMove', { ...move, y: move.y - 44 })
    await page.waitForFunction(() => wg.game.p.z < -.1)
    await touch('touchStart', turn)
    turn.x -= 60
    await touch('touchMove', turn)
    await page.waitForFunction(() => Math.abs(wg.game.yaw) > .1)
    await touch('touchEnd', turn)
    await touch('touchStart', turn)
    turn.y += 40
    await touch('touchMove', turn)
    await page.waitForFunction(() => Math.abs(wg.game.zoom - 1) > .05)
    await touch('touchEnd', turn)
    await touch('touchStart', dash)
    await touch('touchEnd', dash)
    await page.waitForFunction(() => wg.game.dashCD > 0)
    assert.ok(await page.evaluate(() => wg.game.stick.z < 0))

    // Level up while steering. Rotate the held thumb while the simulation
    // is frozen, then reroll and select with the other thumb.
    await page.evaluate(() => {
      const g = wg.game
      g.gold = 10
      g.queue = g.rerolls = 2
      g.roll()
    })
    await checkButtons('.card')
    const paused = await page.evaluate(() => wg.game.elapsed)
    assert.ok(await page.evaluate(() => wg.game.stick.z < 0))
    await touch('touchMove', { ...move, x: move.x + 44 })
    await page.waitForFunction(() => wg.game.stick.x > 0 && !wg.game.stick.z)
    await secondTap('button[data-action="roll"]')
    await page.waitForFunction(() => wg.game.rerolls === 1 && wg.ui.revision === wg.game.changes)
    // Some browsers also send a compatibility click on second-finger lift.
    await page.evaluate(() => {
      document.addEventListener('pointerup', e => {
        e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
      }, { once: true })
    })
    await secondTap('.card[data-action="choose:1"]')
    await page.waitForFunction(() => wg.game.queue === 1 && wg.ui.revision === wg.game.changes)
    assert.equal(await page.evaluate(() => wg.game.elapsed), paused)
    await secondTap('.card[data-action="choose:0"]')
    await page.waitForFunction(t => !wg.game.panel && wg.game.elapsed > t, paused)
    assert.ok(await page.evaluate(() => wg.game.stick.x > 0 && !wg.game.stick.z))

    // Releasing during a later upgrade must also stay released on resume.
    await page.evaluate(() => { wg.game.queue = 1; wg.game.roll() })
    await page.waitForSelector('.card')
    await touch('touchCancel')
    await page.waitForFunction(() => !wg.game.stick.x && !wg.game.stick.z)
    await tap('choose:1')
    await page.waitForFunction(() => !wg.game.panel && Object.keys(wg.game.skills).length > 0)
    assert.ok(await page.evaluate(() => !wg.game.stick.x && !wg.game.stick.z))
    await tap('settings')
    await page.waitForSelector('.pause')
    await page.locator('.pause .primary').tap()
    await page.waitForSelector('#panel', { state: 'hidden' })
    await touch('touchStart', move)
    await touch('touchMove', { ...move, x: move.x + 44 })
    await page.waitForFunction(() => wg.game.stick.x > 0)
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.waitForSelector('.pause')
    assert.equal(await page.evaluate(() => wg.game.stick.x), 0)
    await touch('touchCancel')
    await tap('exit')
    await page.waitForSelector('.place')
    await checkButtons('.town-actions button, #dash button, #tools button')
    await page.evaluate(() => {
      const stall = wg.game.market.stalls.find(s => s.id === 'apothecary')
      wg.game.p.set(stall.x, 0, stall.z)
    })
    await checkButtons('#prompt button')
    await tap('use')
    const balance = await page.locator('.shop .cash').textContent()
    await tap('buy:heart')
    await page.waitForFunction(before => document.querySelector('.shop .cash').textContent !== before, balance)
    await tap('close')
    await tap('home')
    await page.waitForSelector('#home')
    await checkButtons('#home button, #tools button')
    console.log('PASS ', device, 'touch controls, upgrades, pause and market')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
