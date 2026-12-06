import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { replayCalendar } from '../../src/labs/calendar-replay.mjs'
const { chromium } = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core')
const binary = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null
const browser = await chromium.launch({ headless:true, args:binary?.args ?? ['--no-sandbox'],
  ...(binary && { executablePath:await binary.executablePath() }) })
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8794'
try {
  const context = await browser.newContext({ timezoneId:'America/New_York', viewport:{width:1280,height:720}, acceptDownloads:true })
  const page = await context.newPage()
  const errors = [], external = []
  page.on('pageerror', e => errors.push(e.message))
  await context.route('**/*', route => {
    const url = route.request().url()
    if (!url.startsWith(base + '/')) {external.push(url);return route.abort()}
    return route.continue()
  })
  await page.goto(base + '/tools')
  for (const name of ['Review a release candidate','Run Trust Calendar','Compare two quality strategies','Assess your quality practices']) {
    await page.getByRole('link',{name,exact:true}).waitFor()
  }
  assert.equal((await page.goto(base + '/labs/trust-calendar#L01')).status(),200)
  const button = name => page.getByRole('button',{name,exact:true})
  await button('Add 16:00–17:00 practice busy block').press('Enter')
  await page.waitForLoadState('networkidle')
  // Start counting only once the route's static assets are loaded.
  const interaction = []
  const record = req => interaction.push(req.url())
  page.on('request', record)
  await context.setOffline(true)
  await button('Find options').press('Enter')
  await button('Show decision trace').press('Enter')
  await button('Get ready to check').press('Enter')
  await button('Run checks').press('Enter')
  await page.getByText(/What the evidence supports:/).waitFor()
  await page.getByText('Save or share',{exact:true}).click()
  const take = page.waitForEvent('download')
  await button('Download reproducible replay').click()
  const saved = JSON.parse(await readFile(await (await take).path(),'utf8'))
  assert.deepEqual(saved,replayCalendar('after-45'))
  await button('Reset exercise').click()
  assert.equal(await button('Add 16:00–17:00 practice busy block').isVisible(),true)
  await page.getByLabel('Import evidence JSON').setInputFiles({name:'calendar.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...saved, stages:{interpretation:'FORGED'}}))})
  await page.getByText(/Replayed Lesson 1 from local inputs/).waitFor()
  assert.match(await page.locator('main').innerText(), /Interpretation FAIL/)
  assert.deepEqual(interaction,[])
  page.off('request',record)
  await context.setOffline(false)

  assert.equal((await page.goto(base+'/tools/threshold-lab')).status(),200)
  await button('Compare the queues').waitFor()
  await page.setViewportSize({width:390,height:844})
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  page.on('request',record)
  assert.equal(await page.getByText(/beyond today’s review capacity/).count(),0)
  await button('Compare the queues').press('Enter')
  await page.getByText(/3 beyond today’s review capacity/).waitFor()
  await page.getByText(/fits the review limit and catches 2/).waitFor()
  await page.getByRole('slider',{name:/Reviews the team/}).focus()
  for(let i=0;i<3;i++) await page.keyboard.press('ArrowRight')
  await button('Compare the queues').press('Enter')
  await page.getByText(/fits the review limit and catches 4/).waitFor()
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert.deepEqual(external,[])
  assert.deepEqual(interaction,[])
  assert.deepEqual(errors,[])
  console.log('PASS: platform hub, offline keyboard calendar replay/export/import/reset and threshold decision at mobile width; no external or post-load requests')
} finally {await browser.close()}
