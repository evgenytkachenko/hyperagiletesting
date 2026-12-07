import assert from 'node:assert/strict';

const {chromium}=await import(process.env.LAB_PLAYWRIGHT??'playwright-core');
const packaged=process.env.LAB_CHROMIUM?(await import(process.env.LAB_CHROMIUM)).default:null;
const base=process.env.LAB_URL??'http://127.0.0.1:8872';
const browser=await chromium.launch(packaged?{args:packaged.args,executablePath:await packaged.executablePath()}:{});
try {
  for(const width of [390,1280]) {
    const context=await browser.newContext({viewport:{width,height:840}});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'/courses');
    const lesson=page.getByRole('listitem').filter({hasText:'When do retries count as success?'});
    const practice=lesson.getByRole('link',{name:'Practice measuring repeated attempts'});
    assert.equal(await practice.getAttribute('href'),'/labs/trust-calendar#L13');
    await practice.focus();
    await page.keyboard.press('Enter');
    const nav=page.getByRole('navigation',{name:'Lab lessons'});
    await nav.locator('a[aria-current="page"]').getByText('L13',{exact:true}).waitFor();
    assert.equal(new URL(page.url()).hash,'#L13');
    assert.match(await page.locator('main').innerText(),/L13 · Measure repeated-trial reliability/);
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log('Lesson 8 opens Trust Calendar L13 on desktop and mobile.');
} finally {await browser.close();}
