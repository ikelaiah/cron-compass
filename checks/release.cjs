// Optional release regression checks. Requires Playwright and Chromium.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const {readFileSync} = require('node:fs')
const html = readFileSync(__dirname+'/../index.html','utf8')

async function verify(browser,width){
  const page=await browser.newPage({viewport:{width,height:844},timezoneId:'America/New_York'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4000)
  await page.clock.install({time:new Date('2026-11-01T04:00:00Z')})
  await page.setContent(html)
  const analyze=async text=>{
    await page.fill('#job',text)
    await page.click('#analyze')
  }
  assert.ok(await page.isHidden('.skip'))
  await page.click('#syntax')
  assert.ok(await page.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth))
  await page.keyboard.press('Escape')
  await analyze('0 30 9 ? * MON-FRI /opt/run')
  assert.match(await page.innerText('#error'),/Quartz/)
  assert.equal(await page.locator('.fix').count(),0)

  await analyze('30 1 * * * /job')
  await page.selectOption('#zone','local')
  assert.equal(await page.innerText('#zoneName'),'America/New_York')
  assert.ok(await page.locator('#zoneName').evaluate(el=>el.scrollWidth<=el.clientWidth))
  assert.match(await page.innerText('#times'),/01:30\s+GMT-4.*01:30\s+GMT-5/s)

  await page.selectOption('#examples',{label:'Friday collision'})
  assert.ok(await page.isVisible('.skip'))
  if(width<=650){
    for(const selector of ['#theme','#guide','#examples','#syntax','#zone','#analyze','#clear','#undo']){
      const box=await page.locator(selector).boundingBox()
      assert.ok(box.height>=44 && box.width>=44,selector)
    }
    const msg=await page.locator('.invalid span').first().boundingBox()
    const edit=await page.locator('.invalid .edit').boundingBox()
    assert.ok(edit.y>=msg.y+msg.height)
  }
  await page.emulateMedia({forcedColors:'active'})
  await page.focus('#job')
  assert.equal(await page.locator('.input').evaluate(e=>getComputedStyle(e).outlineStyle),'solid')
  assert.equal(await page.locator('.overlap').first().evaluate(e=>getComputedStyle(e).borderStyle),'double')
  assert.equal(await page.locator('.cell.active').first().evaluate(e=>getComputedStyle(e).borderStyle),'solid')
  await page.emulateMedia({forcedColors:'none'})

  await analyze('0 9 * * * /a\n'.repeat(101)+'60 9 * * * /b')
  assert.equal(await page.locator('.entry').count(),100)
  assert.match(await page.innerText('#weekNotice'),/101 of 102/)
  await page.click('.coverage button')
  await page.click('.fix button')
  assert.match(await page.innerText('#identity'),/L102/)
  await page.click('.applied button')
  assert.equal(await page.locator('.entry').count(),100)
  await page.click('.more')
  assert.equal(await page.locator('.entry').count(),102)
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.line),'101')
  assert.deepEqual(errors,[])
  await page.close()
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try{
    for(const width of [320,390,1440]) await verify(browser,width)
    console.log('Release checks passed at three viewport widths')
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
