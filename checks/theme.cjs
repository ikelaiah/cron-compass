// Optional browser regression check. Run with Playwright and Chromium available.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const path = require('node:path')

async function checkTheme(browser, width, canvas) {
  const page = await browser.newPage({
    viewport: {width, height: 850},
    colorScheme: width < 600 ? 'light' : 'dark'
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('http://localhost/', route => route.fulfill({
    path: path.join(__dirname, '..', 'index.html'),
    contentType: 'text/html'
  }))
  if (canvas !== 'normal') {
    await page.addInitScript(mode => {
      HTMLCanvasElement.prototype.getContext = () => {
        if (mode === 'blocked') throw new Error('Canvas unavailable')
        return null
      }
    }, canvas)
  }
  await page.goto('http://localhost/')
  const button = page.locator('#theme')
  async function verify(mode) {
    const dark = mode === 'dark'
    assert.equal(await button.getAttribute('aria-label'), dark ? 'Switch to light mode' : 'Switch to dark mode')
    for (const selector of ['html', 'body', '#job', '#zone']) {
      assert.equal(await page.locator(selector).evaluate(el => getComputedStyle(el).colorScheme), mode)
    }
    assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor),
      dark ? 'rgb(11, 14, 18)' : 'rgb(244, 247, 250)')
    assert.equal(await page.locator('.time').count(), 5)
    return button.locator('path').getAttribute('d')
  }
  const sun = await verify('dark')
  await button.click()
  assert.notEqual(await verify('light'), sun)
  await button.press('Enter')
  assert.equal(await verify('dark'), sun)
  await button.click()
  await page.reload()
  await verify('dark')
  assert.deepEqual(errors, [])
  await page.close()
}

async function main() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH})
  try {
    for (const width of [390, 1280]) {
      for (const mode of ['normal', 'missing', 'blocked']) await checkTheme(browser, width, mode)
    }
    console.log('Theme checks passed for 6 browser configurations')
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
