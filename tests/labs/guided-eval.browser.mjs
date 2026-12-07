import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'

const {chromium}=await import(process.env.LAB_PLAYWRIGHT??'playwright-core')
const binary=process.env.LAB_CHROMIUM?(await import(process.env.LAB_CHROMIUM)).default:null
const browser=await chromium.launch({headless:true,args:binary?.args??['--no-sandbox'],
  ...(binary&&{executablePath:await binary.executablePath()})})
const base=process.env.LAB_URL??'http://127.0.0.1:8794'
try {
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:390,height:844}})
  const page=await context.newPage()
  page.setDefaultTimeout(12000)
  const external=[],errors=[],requests=[]
  await context.route('**/*',route=>{
    if(!route.request().url().startsWith(base+'/')) {external.push(route.request().url());return route.abort()}
    return route.continue()
  })
  let record=false
  page.on('request',r=>{if(record)requests.push(r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  const button=name=>page.getByRole('button',{name,exact:true})
  const heading=name=>page.getByRole('heading',{name,exact:true}).waitFor()
  async function download(name) {
    const pending=page.waitForEvent('download');await button(name).press('Enter')
    return (await pending).path()
  }

  await page.goto(base+'/tools')
  await page.getByRole('link',{name:/Run a guided AI eval project/}).press('Enter')
  await page.waitForURL(base+'/tools/eval-project')
  await heading('Choose the checks')
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  record=true
  await button('Continue to dataset').press('Enter')
  await heading('Build the dataset')
  await button('Run and review evidence').press('Enter')
  await heading('A green score is not enough')
  await page.getByText('after-three · PASS · Assessment',{exact:true}).waitFor()
  await button('Revise the checks').press('Enter')
  await page.getByLabel(/Intent matches the request/).focus()
  await page.keyboard.press('Space')
  await button('Continue to dataset').press('Enter')
  await page.getByLabel(/Find 45 free minutes tomorrow between/).check()
  await button('Run and review evidence').press('Enter')
  await heading('Investigate before proceeding')
  await page.getByText('after-three · FAIL · Assessment',{exact:true}).waitFor()
  await page.getByText('exact-deadline · PASS · Assessment',{exact:true}).waitFor()
  const brief=await readFile(await download('Download decision brief'),'utf8')
  assert.match(brief,/Cases to investigate: after-three/)
  const planFile=await download('Download dataset and checks')
  const plan=await readFile(planFile,'utf8')
  const cli=spawnSync(process.execPath,['scripts/run-calendar-dataset.mjs','--run',planFile],{encoding:'utf8'})
  assert.equal(cli.status,1,cli.stderr)
  const report=JSON.parse(cli.stdout)
  assert(report.suite.checks.includes('meaning'))
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  record=false
  await context.setOffline(false)
  await page.getByRole('link',{name:'Dataset Studio',exact:true}).press('Enter')
  await page.waitForURL(base+'/tools/calendar-datasets')
  await page.getByRole('heading',{name:'Calendar Eval Dataset Studio'}).waitFor()
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  record=true
  await page.getByLabel(/Import a dataset JSON file/).setInputFiles({name:'project.json',mimeType:'application/json',buffer:Buffer.from(plan)})
  await page.getByText(/Imported checks:/).waitFor()
  await button('Run dataset checks').press('Enter')
  await page.getByText('after-three · FAIL',{exact:true}).waitFor()
  const studio=JSON.parse(await readFile(await download('Download result JSON'),'utf8'))
  assert.deepEqual(studio,report)
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(requests,[])
  console.log('PASS: guided keyboard path exposes a false green, preserves chosen checks, and replays the identical Dataset Studio/CLI evidence; offline, mobile, no external requests.')
} finally {await browser.close()}
