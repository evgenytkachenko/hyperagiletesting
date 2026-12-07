import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'

const {chromium}=await import(process.env.LAB_PLAYWRIGHT??'playwright-core')
const binary=process.env.LAB_CHROMIUM?(await import(process.env.LAB_CHROMIUM)).default:null
const browser=await chromium.launch({headless:true,args:binary?.args??['--no-sandbox'],
  ...(binary&&{executablePath:await binary.executablePath()})})
const base=process.env.LAB_URL??'http://127.0.0.1:8794'
try {
  for(const viewport of [{width:390,height:844},{width:1280,height:720}]) {
    const context=await browser.newContext({acceptDownloads:true,viewport})
    const page=await context.newPage()
    page.setDefaultTimeout(12000)
    const external=[],requests=[],errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await context.route('**/*',route=>{
      if(!route.request().url().startsWith(base+'/')) {external.push(route.request().url());return route.abort()}
      return route.continue()
    })
    await page.goto(base+'/tools')
    await page.getByRole('link',{name:/Investigate a dashboard drop/}).press('Enter')
    await page.waitForURL(base+'/tools/eval-monitoring')
    const button=name=>page.getByRole('button',{name,exact:true})
    const text=async value=>page.getByText(value,{exact:true}).first().waitFor()
    const absent=async value=>assert.equal(await page.getByText(value,{exact:true}).count(),0)
    const readReport=async()=>{
      const downloading=page.waitForEvent('download')
      await button('Download current evidence').press('Enter')
      return JSON.parse(await readFile(await (await downloading).path(),'utf8'))
    }
    await page.waitForLoadState('networkidle')
    page.on('request',r=>requests.push(r.url()))
    await context.setOffline(true)
    await text('90.0%')
    await absent('72.2%')
    await button('Open Tuesday’s early dashboard').focus()
    await page.keyboard.press('ArrowRight')
    await text('86.4%')
    await text('Not known yet')
    await text('110 of 180 reviewed · 70 pending')
    assert.equal(await button('Reveal Tuesday’s completed review').isDisabled(),true)
    await absent('72.2%')
    const early=await readReport()
    assert.equal(early.observation.fullRate,null)
    assert.equal(early.observation.decisions.filter(x=>x.status==='pending').length,70)
    assert(early.observation.decisions.filter(x=>x.status==='pending').every(x=>x.reference===null&&x.route===null))
    await page.getByRole('radio',{name:'Not enough cases have been reviewed'}).check()
    await button('Reveal Tuesday’s completed review').press('Enter')
    await text('72.2%')
    await text('130 passed / 180 reviewed')
    assert.equal(await page.getByText(/Good call: all 70 pending cases/).count(),1)
    assert.equal((await readReport()).observation.cohort,early.observation.cohort)
    await button('Open Wednesday’s completed window').press('Enter')
    await text('62.2%')
    await page.getByText('Open sample failed exceptions',{exact:true}).press('Enter')
    await page.getByText(/WED-EXC-028 · expected/).waitFor()
    const cli=spawnSync(process.execPath,['scripts/replay-eval-monitoring.mjs','3'],{encoding:'utf8'})
    assert.equal(cli.status,0,cli.stderr)
    assert.deepEqual(await readReport(),JSON.parse(cli.stdout))
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    if(process.env.LAB_SCREENSHOT&&viewport.width===1280) {await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:process.env.LAB_SCREENSHOT,fullPage:true})}
    await button('Reset replay').press('Enter')
    await text('90.0%')
    await absent('62.2%')
    assert.deepEqual(external,[])
    assert.deepEqual(requests,[])
    assert.deepEqual(errors,[])
    await context.close()
    console.log('PASS: monitoring replay at '+viewport.width+'px; offline and keyboard, no early reveal, unchanged cohort, inspectable failures, JSON/CLI parity and reset.')
  }
} finally {await browser.close()}
