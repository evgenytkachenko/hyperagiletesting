import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const {chromium} = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core')
const binary = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null
const browser = await chromium.launch({headless:true,args:binary?.args ?? ['--no-sandbox'],
  ...(binary && {executablePath:await binary.executablePath()})})
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8794'
try {
  const context = await browser.newContext({acceptDownloads:true,viewport:{width:390,height:844}})
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  const errors = [], external = [], requests = []
  let record = false
  await context.route('**/*', route => {
    if (!route.request().url().startsWith(base + '/')) {external.push(route.request().url()); return route.abort()}
    return route.continue()
  })
  page.on('pageerror', err => errors.push(err.message))
  page.on('request', req => {if(record) requests.push(req.url())})
  const button = name => page.getByRole('button',{name,exact:true})
  const label = name => page.getByLabel(name)
  async function download(name) {
    const pending = page.waitForEvent('download')
    await button(name).press('Enter')
    return (await pending).path()
  }
  await page.goto(base + '/tools')
  await page.getByRole('link',{name:'Run the team AI eval workshop'}).press('Enter')
  await page.waitForURL(base + '/tools/eval-workshop')
  await page.getByRole('heading',{name:'Team AI Eval Workshop'}).waitFor()
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  record = true
  assert.equal(await button('Run starter checks').isDisabled(),true)
  assert.equal(await page.getByText('Unexpected raw fields: after_last',{exact:false}).count(),0)
  assert.match(await readFile(await download('Download guide'),'utf8'),/Facilitator key/)
  await button('What the starter checks cover is enough').press('Enter')
  await button('Run starter checks').press('Enter')
  await page.getByText('2 assessed · 2 passed · 0 failed · 0 inconclusive · 0 drafts excluded').waitFor()
  const starter = await download('Download starter dataset')
  await button('Run strengthened checks').press('Enter')
  await page.getByText('2 assessed · 1 passed · 1 failed · 0 inconclusive · 0 drafts excluded').waitFor()
  await page.getByText(/Unexpected raw fields: after_last/).waitFor()
  await page.getByRole('combobox',{name:/^Recommendation/}).selectOption('hold')
  await page.getByRole('combobox',{name:/^Assessment case/}).selectOption('after-three')
  await page.getByRole('combobox',{name:/^Check to cite/}).selectOption('meaning')
  await label('Why this recommendation?').fill('The model added a condition no one asked for.')
  await label('Follow-up owner or role').fill('Eval owner')
  await label('Next action').fill('Keep the interpretation check as a regression test.')
  await label('What’s still uncertain?').fill('Other phrasings have not been assessed.')
  await button('Create decision brief').press('Enter')
  assert.match(await readFile(await download('Download decision brief'),'utf8'),/after-three:response/)
  await page.evaluate(() => {window.print = () => {}})
  await button('Print decision brief').press('Enter')
  await page.emulateMedia({media:'print'})
  assert.equal(await page.getByRole('heading',{name:'Team AI Eval Workshop'}).isVisible(),false)
  assert.equal(await page.locator('pre').filter({hasText:'Workshop version:'}).last().isVisible(),true)
  await page.emulateMedia({media:'screen'})
  const stronger = await download('Download strengthened dataset')
  const a = JSON.parse(await readFile(starter,'utf8')), b = JSON.parse(await readFile(stronger,'utf8'))
  assert.deepEqual(a.rows,b.rows)
  await label('Import a synthetic dataset').setInputFiles(stronger)
  await button('Restore supplied dataset').waitFor()
  await button('Restore supplied dataset').press('Enter')
  assert.equal(await button('Run starter checks').isDisabled(),true)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert.deepEqual(external,[])
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('Workshop keyboard flow, evidence, JSON downloads, decision export/print, import and offline checks passed.')
} finally { await browser.close() }
