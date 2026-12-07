import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { replayCalendar } from '../../src/labs/calendar-replay.mjs'
const { chromium } = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core')
const binary = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null
const browser = await chromium.launch({ headless:true, args:binary?.args ?? ['--no-sandbox'],
  ...(binary && {executablePath:await binary.executablePath()}) })
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8794'
try {
  const context = await browser.newContext({ viewport:{width:390,height:844}, timezoneId:'America/New_York', acceptDownloads:true })
  const page = await context.newPage()
  const external = [], errors = []
  page.on('pageerror', error => errors.push(error.message))
  await context.route('**/*', route => {
    if (!route.request().url().startsWith(base + '/')) { external.push(route.request().url()); return route.abort() }
    return route.continue()
  })
  assert.equal((await page.goto(base + '/tools')).status(),200)
  await page.getByRole('link',{name:/Explore the AI Trust Engineering course/}).press('Enter')
  await page.waitForURL(base+'/courses')
  await page.getByRole('heading',{name:'Become an AI Trust Engineer'}).waitFor()
  for(const name of ['Try the review-queue exercise','Try the inbox-mix exercise']) await page.getByRole('link',{name,exact:true}).waitFor()
  assert.equal(await page.getByRole('region',{name:/Keep practicing/}).locator('li a[href^="/labs/trust-calendar#"]').count(),14)
  assert.equal(await page.getByRole('link',{name:'Practice measuring repeated attempts'}).getAttribute('href'),'/labs/trust-calendar#L13')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await page.getByRole('link',{name:'Start the first lab',exact:true}).press('Enter')
  await page.waitForURL(base+'/labs/trust-calendar#L01')
  const button = name => page.getByRole('button',{name,exact:true})
  for (const name of ['Add 16:00–17:00 practice busy block','Find options','Show decision trace','Get ready to check','Run checks']) await button(name).press('Enter')
  await page.getByText('Save or share',{exact:true}).click()
  const capture = page.waitForEvent('download')
  await button('Download reproducible replay').click()
  const replay = JSON.parse(await readFile(await (await capture).path(),'utf8'))
  assert.deepEqual(replay,replayCalendar('after-45'))
  await page.getByRole('link',{name:'use it in an evidence handoff'}).press('Enter')
  await page.waitForURL(base+'/tools/eval-evidence-handoff')
  await page.getByRole('heading',{name:'3. Hand off the decision'}).waitFor()
  await page.waitForLoadState('networkidle')
  const requests=[]
  page.on('request', request=>requests.push(request.url()))
  await context.setOffline(true)
  await page.getByLabel('Or open a Trust Calendar replay (.json)').setInputFiles({name:'replay.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...replay,stages:{interpretation:'FORGED'}}))})
  await page.getByText(/Checks recalculated locally/).waitFor()
  await page.getByText(replay.scenario.request,{exact:false}).waitFor()
  const ticket = page.waitForEvent('download')
  await button('Download evidence JSON').press('Enter')
  const handoff = JSON.parse(await readFile(await (await ticket).path(),'utf8'))
  assert.equal(handoff.candidate.interpretation,'FAIL')
  assert.equal(handoff.candidate.slots,'PASS')
  assert(!JSON.stringify(handoff).includes('FORGED'))
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
  assert.deepEqual(requests,[])
  console.log('PASS: keyboard and mobile navigation through course → calendar replay → offline decision handoff; forged verdict ignored, no external requests.')
} finally { await browser.close() }
