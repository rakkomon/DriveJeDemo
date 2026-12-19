// Takes the revision-3 screenshots against `npm run portal:local` (emulators only, fictional data).
// Usage, with portal:local running in another terminal (set PORTAL_LOCAL_NO_UI=1 if the emulator UI cannot download):
//   node scripts/portal-screenshots.mjs <local-log-file> <output-dir>
// Needs Playwright (pre-installed in the Claude Code cloud image; otherwise `npm i -D playwright`).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = await import('../design/mockups/.tools/node_modules/playwright/index.mjs'); }
const { chromium } = playwright;
const [logFile = '/tmp/local.log', out = 'docs/portal/screenshots-rev3'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const PORTAL = 'http://localhost:4181';
const log = () => readFileSync(logFile, 'utf8');
async function signIn(page, email, origin = PORTAL + '/portal/sign-in') {
  const count = () => (log().match(new RegExp('\\[LOCAL AUTH EMAIL\\] ' + email, 'g')) || []).length, before = count();
  await page.goto(origin); await page.waitForTimeout(1500);
  await page.fill('input[type=email]', email); await page.locator('form button').first().click();
  let link = '';
  for (let i = 0; i < 60 && !link; i++) { await page.waitForTimeout(500); const parts = log().split('[LOCAL AUTH EMAIL] ' + email); if (parts.length - 1 > before) link = parts.at(-1).split('\n').find(l => l.startsWith('http')); }
  if (!link) throw new Error('No sign-in link for ' + email);
  await page.goto(link); await page.waitForTimeout(3000);
  if (await page.locator('input[type=email]').count()) { await page.fill('input[type=email]', email); await page.locator('form button').first().click(); await page.waitForTimeout(3000); }
}
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await chromium.launch({ ...(existsSync(edge) ? { executablePath: edge } : {}), headless: true });
const watchdog = setTimeout(() => { console.error('Screenshot walkthrough timed out'); browser.close().finally(() => process.exit(1)); }, 600000);
process.on('uncaughtException', async error => { console.error(error); await browser.close(); process.exit(1); });
const visualChecks = [];

const results = [];
async function shot(page, name, { full = true, wait = 2500 } = {}) {
  await page.waitForTimeout(wait);
  try { await page.waitForFunction(() => [...document.fonts].some(f => f.status === 'loaded' && /Inter/i.test(f.family)), null, {timeout: 20000}); }
  catch(error) { await page.screenshot({path:out+'/'+name+'-failure.png',fullPage:true}); console.error(JSON.stringify(await page.evaluate(()=>({bodyFont:getComputedStyle(document.body).fontFamily,faces:[...document.fonts].map(f=>({family:f.family,status:f.status})),url:location.href})),null,2)); throw error; }
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  const evidence = await page.evaluate(() => ({
    sidebar: document.querySelectorAll('aside').length,
    fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family),
    logos: [...document.images].filter(i => i.alt === 'DriveJe!').map(i => ({ loaded: i.complete && i.naturalWidth > 0 })),
    alerts: [...document.querySelectorAll('[role=alert]')].map(e => e.textContent),
    underlined: [...document.querySelectorAll('a')].filter(e => getComputedStyle(e).textDecorationLine.includes('underline')).map(e => e.textContent),
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
    hasLearner: document.body.innerText.includes('Amir Hakim'),
    reportedBugText: /Setup status unavailable|Unable to load exports/.test(document.body.innerText),
  }));
  if (!evidence.logos.length || evidence.logos.some(i => !i.loaded)) throw Error('Logo failed to load: ' + name);
  if (!evidence.fonts.some(f => /Inter/i.test(f))) throw Error('Inter failed to load: ' + name);
  if (evidence.reportedBugText) throw Error('Reported load bug reproduced: ' + name);
  if (['07-pipeline-board','08-pipeline-kpp01'].includes(name) && !evidence.hasLearner) throw Error('Pipeline learner missing: ' + name);
  if (name.includes('overview') && evidence.sidebar !== 1) throw Error('Overview sidebar missing/duplicated');
  if (name.startsWith('25-') || name.startsWith('26-')) { if (evidence.hasLearner) throw Error('Other school sees Metro learner'); }
  visualChecks.push({name, ...evidence});
  writeFileSync(out + '/browser-checks.json', JSON.stringify({shots: results.length + 1, issues, visualChecks}, null, 2));
  await page.screenshot({ path: out + '/' + name + '.png', fullPage: full, animations: 'disabled' }); results.push(name); console.log('shot', name);
}
async function go(page, path, wait = 3000) { await page.goto(PORTAL + path); await page.waitForTimeout(wait); }
const issues = [];
function watch(page) { page.on('pageerror', e => issues.push('pageerror: ' + e.message)); page.on('response', r => { if (r.status() >= 500 && r.url().includes('/api/')) issues.push(`HTTP ${r.status()} ${r.url()}`); }); }

// ---- Metro administrator ----
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage(); watch(page); page.on('dialog', d => d.accept());
await signIn(page, 'metro.admin@example.invalid');
await go(page, '/portal'); await page.getByRole('button', { name: 'EN', exact: true }).click(); await page.waitForTimeout(500); await shot(page, '01-overview-empty');
await go(page, '/portal/requests'); await shot(page, '02-inbox');
await page.getByRole('button', { name: 'Accept booking' }).first().click(); await page.waitForTimeout(800);
await page.getByRole('dialog').getByRole('button', { name: 'Accept booking' }).click(); await page.waitForTimeout(2500);
await page.getByRole('tab', { name: 'Accepted' }).click(); await page.waitForTimeout(2000);
const reviewHref = await page.getByRole('link', { name: 'Review registration' }).first().getAttribute('href');
await go(page, reviewHref); await shot(page, '03-registration-review');
// The learner finishes registration on the website, including the notice, because only the learner can acknowledge it.
const learnerPage = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); watch(learnerPage);
let registrationLink; for (let i = 0; i < 30 && !registrationLink; i++) { registrationLink = log().match(/http:\/\/localhost:4180\/app\/registration\?id=[\w-]+/)?.[0]; if (!registrationLink) await page.waitForTimeout(1000); }
if (!registrationLink) throw new Error('No learner registration link in the local log');
await signIn(learnerPage, 'pending@example.invalid', 'http://localhost:4180/app/sign-in');
await learnerPage.goto(registrationLink); await learnerPage.waitForTimeout(3500);
const step = async values => { const inputs = learnerPage.locator('form input:not([type=checkbox])'); for (const [i, v] of values.entries()) await inputs.nth(i).fill(v); await learnerPage.getByRole('button', { name: /^(Next|Seterusnya)$/ }).click().catch(() => {}); await learnerPage.waitForTimeout(500); };
await step(['Amir Hakim', 'ic', '010314-10-0142', '2001-03-14']); await step(['+60123456789', '1 Jalan Latihan, Taman Contoh', '40150', 'Selangor']); await step(['', '', 'en']);
await learnerPage.locator('input[type=checkbox]').check(); await learnerPage.getByRole('button', { name: /^(Submit|Hantar)$/ }).click(); await learnerPage.waitForTimeout(3000);
await go(page, reviewHref); await page.getByRole('button', { name: 'Verify registration' }).click(); await page.waitForTimeout(3000); await shot(page, '03b-registration-verified');
await go(page, '/portal/payments'); await shot(page, '04-payments');
const record = page.getByRole('button', { name: 'Record payment' }).first();
if (await record.isEnabled()) { await record.click(); await page.waitForTimeout(500); await page.getByLabel(/Reference/).fill('LOCAL-001'); await shot(page, '05-payments-record-drawer', { full: false }); await page.getByRole('dialog').getByRole('button', { name: 'Record payment' }).click(); await page.waitForTimeout(3000); }
await page.getByRole('button', { name: 'Ledger' }).first().click().catch(() => {}); await shot(page, '06-payments-ledger-drawer', { full: false });
await page.keyboard.press('Escape');
await go(page, '/portal/pipeline'); await shot(page, '07-pipeline-board');
await go(page, '/portal/pipeline/kpp01_theory'); await shot(page, '08-pipeline-kpp01');
await go(page, '/portal/pipeline/kpp01_computer'); await shot(page, '09-pipeline-computer-test');
await go(page, '/portal/pipeline/registered'); await shot(page, '10-pipeline-registered');
await go(page, '/portal'); await shot(page, '11-overview-with-data');
await go(page, '/portal/exports'); await shot(page, '12-export-no-profile');
await page.getByRole('radio', { name: /DriveJe Standard \(XLSX\)/ }).click(); await page.getByRole('button', { name: 'Use this profile' }).click(); await page.waitForTimeout(3000);
const check = page.getByLabel(/Select Amir/); if (await check.count() && await check.isEnabled()) await check.check();
await shot(page, '13-export-profile-selected');
await page.getByRole('button', { name: 'New profile from sample file' }).click(); await page.waitForTimeout(500);
await page.getByLabel(/Header row/).fill('Nama Penuh\tNo. KP\tTarikh Lahir\tJantina\tNo. Telefon\tPoskod\tNegeri\tKelas\tKod Cawangan\nAHMAD BIN ABU\t000000-00-0000\t01/01/2000\tL\t0123456789\t00000\tSEL\tD\tX1');
await page.getByRole('button', { name: 'Suggest a mapping' }).click(); await page.waitForTimeout(2500); await shot(page, '14-export-new-profile-suggestions', { full: false });
await page.keyboard.press('Escape');
await go(page, '/portal/learners'); await shot(page, '15-learners');
await go(page, '/portal/settings'); await shot(page, '16-settings-setup-progress');
await go(page, '/portal/settings/staff'); await shot(page, '17-settings-staff');
await go(page, '/portal/settings/vehicles'); await page.getByRole('button', { name: 'Add vehicle' }).first().click(); await page.waitForTimeout(600); await shot(page, '18-settings-vehicles-add-drawer', { full: false }); await page.keyboard.press('Escape');
await go(page, '/portal/settings/packages'); await shot(page, '19-settings-packages');
await go(page, '/portal/automations'); await shot(page, '20-automations');
// ---- Bahasa Malaysia: the whole UI switches, one language at a time ----
await go(page, '/portal/pipeline/kpp01_theory'); await page.getByRole('button', { name: 'BM', exact: true }).click(); await shot(page, '21-bm-pipeline-kpp01');
await go(page, '/portal/payments'); await shot(page, '22-bm-payments');
await go(page, '/portal'); await shot(page, '23-bm-overview');
await page.getByRole('button', { name: 'EN', exact: true }).click();
// ---- Instructor: no money, no identity numbers ----
const instructor = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); watch(instructor);
await signIn(instructor, 'instructor@example.invalid'); await go(instructor, '/portal'); await shot(instructor, '24-instructor-today');
// ---- Second school: sees none of Metro's records ----
const second = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); watch(second);
await signIn(second, 'other.admin@example.invalid'); await go(second, '/portal/payments'); await shot(second, '25-second-school-payments-empty');
await go(second, '/portal/pipeline'); await shot(second, '26-second-school-pipeline-empty');
writeFileSync(out + '/browser-checks.json', JSON.stringify({ shots: results.length, issues, visualChecks }, null, 2));
console.log(JSON.stringify({ shots: results.length, issues }, null, 1));
clearTimeout(watchdog);
await browser.close();
