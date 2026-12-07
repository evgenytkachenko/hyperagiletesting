import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import { sampleDataset, serializeDataset } from '../../src/labs/dataset-studio.mjs'
const {chromium}=await import(process.env.LAB_PLAYWRIGHT??'playwright-core')
const binary=process.env.LAB_CHROMIUM?(await import(process.env.LAB_CHROMIUM)).default:null
const browser=await chromium.launch({headless:true,args:binary?.args??['--no-sandbox'],
  ...(binary&&{executablePath:await binary.executablePath()})})
const base=process.env.LAB_URL??'http://127.0.0.1:8794'
try {
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:390,height:844},timezoneId:'America/New_York'})
  const page=await context.newPage()
  page.setDefaultTimeout(12000)
  const external=[], requests=[], errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',route=>{
    if(!route.request().url().startsWith(base+'/')) {external.push(route.request().url()); return route.abort()}
    return route.continue()
  })
  await page.goto(base+'/tools')
  const button=name=>page.getByRole('button',{name,exact:true})
  const run=()=>button('Run dataset checks').press('Enter')
  const visible=text=>page.getByText(text,{exact:true}).first().waitFor()
  const download=async name=>{
    const promise=page.waitForEvent('download');await button(name).press('Enter')
    const d=await promise;const path=await d.path()
    return {path,body:JSON.parse(await readFile(path,'utf8'))}
  }
  await page.getByRole('link',{name:/Build and review an eval dataset/}).press('Enter')
  await page.waitForURL(base+'/tools/calendar-datasets')
  await page.getByRole('heading',{name:'Calendar Eval Dataset Studio'}).waitFor()
  await page.waitForLoadState('networkidle')
  page.on('request',request=>requests.push(request.url()))
  await context.setOffline(true)

  await run();await visible('after-three · FAIL')
  await page.getByLabel(/What should the eval check/).selectOption('outcome')
  await run();await visible('after-three · PASS')
  await visible('thirty-minutes · Draft, not counted')

  // Duplicate the selected Assessment case into Development to create a real cross-split leak.
  await button('Duplicate as a draft').press('Enter')
  await run();await visible('Related cases span both splits')
  await page.getByLabel(/Dataset split/).selectOption('assessment')
  await run();await visible('practice-1 · Draft, not counted')
  await page.getByLabel(/Why are these expectations right/).fill('Reference checks the earliest permitted start, not the last meeting.')
  await button('Mark label reviewed').press('Enter')
  await run();await visible('practice-1 · PASS')
  await page.getByLabel('Duration in minutes').fill('30')
  await run();await visible('practice-1 · Draft, not counted')

  const spec=await download('Download dataset JSON')
  const report=await download('Download result JSON')
  const cli=spawnSync(process.execPath,['scripts/run-calendar-dataset.mjs','--run',spec.path],{encoding:'utf8'})
  assert.equal(cli.status,0,cli.stderr)
  assert.deepEqual(JSON.parse(cli.stdout),report.body)
  await button('Reset starter cases').press('Enter')
  await page.getByLabel(/Import a dataset JSON file/).setInputFiles({name:'practice.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...spec.body,summary:{passed:999}}))})
  await visible('Dataset inputs loaded. Run the checks to recompute all results.')
  await run();await visible('practice-1 · Draft, not counted')
  assert.deepEqual((await download('Download result JSON')).body,report.body)
  const starter=sampleDataset(), row=starter.rows[0]
  const near=serializeDataset({...starter,rows:Array.from({length:40},(_,i)=>({...row,id:'near-'+i,artifact:row.artifact.padEnd(1100,' ')}))})
  const input=page.getByLabel(/Import a dataset JSON file/)
  await input.setInputFiles({name:'near.json',mimeType:'application/json',buffer:Buffer.from(near)})
  await button('near-39').waitFor()
  const saved=await download('Download dataset JSON')
  const downloadedBytes=await readFile(saved.path)
  assert.equal(downloadedBytes.toString(),near)
  await button('Reset starter cases').press('Enter')
  await input.setInputFiles({name:'round-trip.json',mimeType:'application/json',buffer:downloadedBytes})
  await button('near-39').waitFor()
  await run();await visible('near-39 · PASS')
  const nearReport=await download('Download result JSON')
  const nearCLI=spawnSync(process.execPath,['scripts/run-calendar-dataset.mjs','--run',saved.path],{encoding:'utf8'})
  assert.equal(nearCLI.status,0,nearCLI.stderr)
  assert.deepEqual(JSON.parse(nearCLI.stdout),nearReport.body)

  await button('Reset starter cases').press('Enter')
  await page.getByLabel('Latest permitted finish').fill('15:30')
  await page.getByLabel(/Why are these expectations right/).fill('A short availability window.')
  await button('Mark label reviewed').press('Enter')
  await page.getByRole('status').filter({hasText:'no free slot fits'}).waitFor()
  await page.getByText(/Label:.*Draft, excluded from counts/).waitFor()
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert.deepEqual(requests,[]);assert.deepEqual(external,[]);assert.deepEqual(errors,[])
  console.log('PASS: keyboard/mobile and offline dataset workflow; split block; labels reviewed and invalidated; browser/CLI parity and near-cap round-trip; impossible labels stay draft; imported scores ignored.')
} finally {await browser.close()}
