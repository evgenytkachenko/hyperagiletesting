import assert from 'node:assert/strict'
const { chromium } = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core')
const binary = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null
import { replayCalendar } from '../../src/labs/calendar-replay.mjs'
import { sampleDataset, serializeDataset } from '../../src/labs/dataset-studio.mjs'

const base = process.env.LAB_URL ?? 'http://127.0.0.1:8872'
const browser = await chromium.launch(binary ? {args:binary.args,executablePath:await binary.executablePath()} : {})
try {
  const context = await browser.newContext({viewport:{width:390,height:850},acceptDownloads:true})
  await context.addInitScript(() => {
    const original = Blob.prototype.text
    window.delayedFiles = new Map()
    File.prototype.text = function() {
      if (!this.name.startsWith('delayed-')) return original.call(this)
      return new Promise((resolve, reject) => {
        window.delayedFiles.set(this.name, async () => {
          window.delayedFiles.delete(this.name)
          await original.call(this).then(resolve, reject)
        })
      })
    }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const errors = [], outbound = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    if (route.request().url().startsWith(base + '/')) return route.continue()
    outbound.push(route.request().url())
    return route.abort()
  })
  const payload = (name, text) => ({name,mimeType:'application/json',buffer:Buffer.from(text)})
  async function finish(name) {
    await page.waitForFunction(name => window.delayedFiles.has(name),name)
    await page.evaluate(async name => {
      await window.delayedFiles.get(name)()
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    },name)
  }

  await page.goto(base + '/tools/eval-evidence-handoff',{waitUntil:'networkidle'})
  await context.setOffline(true)
  const picker = page.getByLabel(/Practice request/)
  const replay = page.getByLabel('Or open a Trust Calendar replay (.json)')
  await replay.setInputFiles(payload('delayed-old.json',JSON.stringify(replayCalendar('by-30'))))
  await page.waitForFunction(() => window.delayedFiles.has('delayed-old.json'))
  await picker.selectOption('after-45')
  await finish('delayed-old.json')
  assert.equal(await picker.inputValue(),'after-45','A delayed replay overwrote a newer practice selection')

  await replay.setInputFiles(payload('delayed-older.json',JSON.stringify(replayCalendar('by-30'))))
  await page.waitForFunction(() => window.delayedFiles.has('delayed-older.json'))
  await replay.setInputFiles(payload('newer.json',JSON.stringify(replayCalendar('by-45'))))
  await page.waitForFunction(() => document.querySelector('main select').value==='by-45')
  await finish('delayed-older.json')
  assert.equal(await picker.inputValue(),'by-45','A slower replay overwrote the newer import')
  await replay.setInputFiles(payload('delayed-invalid.json','{}'))
  await page.waitForFunction(() => window.delayedFiles.has('delayed-invalid.json'))
  await picker.selectOption('after-45')
  await finish('delayed-invalid.json')
  assert.equal(await page.locator('main [role="status"]').innerText(),'','A stale error appeared for the new request')

  await context.setOffline(false)
  await page.goto(base + '/tools/calendar-datasets',{waitUntil:'networkidle'})
  await context.setOffline(true)
  const dataset = page.getByLabel('Import a dataset JSON file')
  const request = page.getByRole('textbox',{name:'Request',exact:true})
  const altered = sampleDataset()
  altered.rows[0].request = 'Older imported request'
  altered.rows.find(row => row.split === 'assessment').request = 'Assessment request carried into the workshop'
  await dataset.setInputFiles(payload('delayed-dataset.json',serializeDataset(altered)))
  await page.waitForFunction(() => window.delayedFiles.has('delayed-dataset.json'))
  await request.fill('A newer unsaved edit')
  await finish('delayed-dataset.json')
  assert.equal(await request.inputValue(),'A newer unsaved edit','A slow import discarded a newer draft edit')
  await dataset.setInputFiles(payload('delayed-reset.json',serializeDataset(altered)))
  await page.waitForFunction(() => window.delayedFiles.has('delayed-reset.json'))
  await page.getByRole('button',{name:'Reset starter cases'}).press('Enter')
  await finish('delayed-reset.json')
  assert.equal(await request.inputValue(),sampleDataset().rows.find(row => row.id === 'after-three').request,'A delayed file undid the requested reset')
  await dataset.setInputFiles(payload('ready.json',serializeDataset(altered)))
  await page.getByText(/Dataset inputs loaded/).waitFor()
  assert.equal(await request.inputValue(),'Assessment request carried into the workshop','An uncontested valid import was not restored')
  const [pack] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button',{name:'Download dataset JSON',exact:true}).press('Enter'),
  ])
  assert.equal(pack.suggestedFilename(),'calendar-eval-dataset.json')
  await context.setOffline(false)
  await page.getByRole('link',{name:'open Workshop materials'}).press('Enter')
  await page.waitForURL(base+'/tools/eval-workshop#workshop-materials')
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  await page.getByLabel('Import a synthetic dataset').setInputFiles(await pack.path())
  await page.getByRole('button',{name:'Restore supplied dataset'}).waitFor()
  await page.getByRole('button',{name:'What the starter checks cover is enough'}).press('Enter')
  await page.getByRole('button',{name:'Run starter checks'}).press('Enter')
  await page.getByRole('button',{name:'Run strengthened checks'}).press('Enter')
  await page.getByText('Assessment request carried into the workshop',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  assert.deepEqual(outbound,[])
  console.log('Verified latest intent wins for overlapping and canceled offline evidence imports.')
}finally{await browser.close()}
