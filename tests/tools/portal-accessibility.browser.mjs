import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const { chromium } = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core')
const binary = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null
const axe = await readFile(process.env.LAB_AXE ?? 'node_modules/axe-core/axe.min.js','utf8')
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8872'
const browser = await chromium.launch(binary ? {args:binary.args,executablePath:await binary.executablePath()} : {})
const routes = ['/tools','/courses','/tools/calendar-datasets','/tools/eval-workshop','/tools/eval-evidence-handoff','/tools/incident-room']
try {
  for (const width of [390,1280]) {
    const page = await browser.newPage({viewport:{width,height:900}})
    await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort())
    async function audit(label) {
      await page.addScriptTag({content:axe})
      const issues = await page.evaluate(async()=>{
        const result=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})
        return result.violations.map(({id,nodes})=>({id,targets:nodes.map(node=>node.target)}))
      })
      assert.deepEqual(issues,[],width+'px '+label)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+'px '+label+' overflow')
    }
    for (const path of routes) {
      assert.equal((await page.goto(base+path,{waitUntil:'networkidle'})).status(),200)
      await audit(path)
    }
    await page.getByRole('button',{name:'Open evidence: Saved reservations'}).press('Enter')
    await page.getByRole('radio',{name:/Disable the new flow/}).press('Space')
    await page.getByRole('button',{name:'Commit and see debrief'}).press('Enter')
    await page.getByRole('heading',{name:'Cautious action, evidence incomplete'}).waitFor()
    await audit('incident debrief')
    await page.close()
  }
  console.log('No automated axe violations in six entry pages and the incident debrief at 390px and 1280px.')
}finally{await browser.close()}
