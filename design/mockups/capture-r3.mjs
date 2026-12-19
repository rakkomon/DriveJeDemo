// Revision-3 screenshots. Uses the pre-installed Chromium; blocks all network. Usage: node capture-r3.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.dirname(fileURLToPath(import.meta.url));
const shots = [
  ['pipeline-stage-kpp01', ''], ['pipeline-stage-kpp01', '#drawer-assign', 'drawer-assign'], ['pipeline-stage-computer-test', ''],
  ['pipeline-stage-computer-test', '#drawer-result', 'drawer-result'], ['payments', ''], ['payments', '#drawer-pay', 'drawer-pay'], ['payments', '#drawer-ledger', 'drawer-ledger'],
  ['export', ''], ['export', '#drawer-new', 'new-profile'], ['settings-staff', ''], ['settings-staff', '#drawer-staff', 'drawer-invite'], ['settings-vehicles', ''], ['components', ''], ['index', '']
];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [], blocked = [];
page.on('pageerror', e => errors.push(e.message));
await page.route(/^https?:/, r => { blocked.push(r.request().url()); return r.abort(); });
for (const [name, hash, suffix] of shots) {
  await page.goto(pathToFileURL(path.join(root, name + '.html')).href + hash);
  await page.waitForTimeout(150);
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }));
  if (m.sw > m.w) errors.push(`${name}${hash}: horizontal overflow ${m.sw}>${m.w}`);
  const out = name + (suffix ? '-' + suffix.replace(/^drawer-/, '') : '');
  await page.screenshot({ path: path.join(root, 'screenshots', out + '.png'), fullPage: !suffix });
}
// BM toggle check
await page.goto(pathToFileURL(path.join(root, 'payments.html')).href);
await page.click('.lang button[data-lang="bm"]');
await page.screenshot({ path: path.join(root, 'screenshots', 'payments-bm.png'), fullPage: false });
const bodyText = await page.evaluate(() => document.querySelector('main').innerText);
if (/Payments|Record payment/.test(bodyText)) errors.push('BM toggle left English strings: ' + (bodyText.match(/Payments|Record payment/)[0]));
await browser.close();
console.log(JSON.stringify({ errors, blocked: blocked.length }, null, 1));
