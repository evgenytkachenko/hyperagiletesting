import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { replayCalendar } from '../../src/labs/calendar-replay.mjs'
const { chromium } = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core')
const binary = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null
const browser = await chromium.launch({ headless:true, args:binary?.args ?? ['--no-sandbox'],
  ...(binary && {executablePath:await binary.executablePath()}) })
try {
  const context = await browser.newContext({acceptDownloads:true,viewport:{width:390,height:844}})
  const page = await context.newPage()
  page.setDefaultTimeout(7000)
  await page.goto((process.env.LAB_URL??'http://127.0.0.1:8794')+'/tools/eval-evidence-handoff')
  const picker = page.getByLabel(/Practice request/)
  const owner = page.getByLabel('Proposed owner (optional)',{exact:true})
  const note = page.locator('main textarea')
  const policy = page.getByLabel('What should the reviewer require?')
  const fixture = page.getByLabel('Or open a Trust Calendar replay (.json)')
  async function open(id) {
    await fixture.setInputFiles({name:'replay.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify(replayCalendar(id,{finding:'Do not copy imported notes.'})))})
    await page.getByText(/Checks recalculated locally/).waitFor()
    await page.waitForFunction(id => document.querySelector('main select')?.value === id,id)
  }
  async function exportDraft(ownerText,noteText,other) {
    assert.equal(await owner.inputValue(),ownerText)
    assert.equal(await note.inputValue(),noteText)
    const downloading = page.waitForEvent('download')
    await page.getByRole('button',{name:'Download evidence JSON',exact:true}).press('Enter')
    const file = await readFile(await (await downloading).path(),'utf8')
    if(ownerText) assert.ok(file.includes(ownerText))
    if(noteText) assert.ok(file.includes(noteText))
    for(const forbidden of other) assert.ok(!file.includes(forbidden))
  }
  await policy.selectOption('outcome')
  await owner.fill('Deadline case owner')
  await note.fill('Deadline case only.')
  await exportDraft('Deadline case owner','Deadline case only.',[])
  await context.setOffline(true)
  await picker.selectOption('after-45')
  await exportDraft('','',['Deadline case owner','Deadline case only.'])
  await owner.fill('Earliest start case owner')
  await note.fill('Earliest start case only.')
  await open('by-45')
  await exportDraft('Deadline case owner','Deadline case only.',['Earliest start case owner','Earliest start case only.','Do not copy imported notes.'])
  await open('by-45')
  await exportDraft('Deadline case owner','Deadline case only.',['Do not copy imported notes.'])
  await open('by-30')
  await exportDraft('','',['Deadline case owner','Deadline case only.','Do not copy imported notes.'])
  assert.equal(await policy.inputValue(),'outcome')
  console.log('PASS: independent notes for selection and replay import; preserve same-case draft and policy; reject imported notes offline.')
} finally { await browser.close() }
