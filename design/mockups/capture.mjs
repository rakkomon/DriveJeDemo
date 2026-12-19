// Design-only renderer. Uses local Edge and a profile under design/mockups/.tools.
import {chromium} from './.tools/node_modules/playwright/index.mjs';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
mkdirSync(path.join(root,'.tools','tmp'),{recursive:true});
const context=await chromium.launchPersistentContext(path.join(root,'.tools','profile'),{
  executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,
  env:{...process.env,TEMP:path.join(root,'.tools','tmp'),TMP:path.join(root,'.tools','tmp')},
  args:['--disable-background-networking','--disable-component-update','--no-first-run'],
});
const page=await context.newPage(),errors=[],blocked=[];
page.on('pageerror',error=>errors.push(error.message));
await page.route(/^https?:/,route=>{blocked.push(route.request().url());return route.abort();});
const names=['index','analytics','pipeline','inbox','learner','export','automations','settings','instructor-today','learner-register'];
const results=[];
try{
  for(const name of names){
    const phone=['instructor-today','learner-register'].includes(name);
    await page.setViewportSize(phone?{width:390,height:844}:{width:1440,height:900});
    await page.goto(pathToFileURL(path.join(root,name+'.html')).href);
    await page.screenshot({path:path.join(root,'screenshots',name+'.png'),fullPage:true});
    if(phone)await page.screenshot({path:path.join(root,'screenshots',name+'-viewport.png'),fullPage:false});
    const metrics=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,title:document.title}));
    if(metrics.scrollWidth>metrics.width)throw new Error(`${name}: page horizontal overflow`);
    const html=readFileSync(path.join(root,name+'.html'),'utf8');
    for(const match of html.matchAll(/(?:href|src)="([^"#]+)"/g)){
      if(/^(https?:|data:)/.test(match[1]))throw new Error('External asset/link in '+name);
      if(!existsSync(path.resolve(root,match[1])))throw new Error('Broken relative link: '+match[1]);
    }
    results.push({page:name,viewport:phone?'390x844':'1440x900',...metrics});
    if(name==='analytics'){
      const ratios=await page.locator('.funnel-row .bar').evaluateAll(bars=>bars.map(bar=>bar.getBoundingClientRect().width/bar.parentElement.getBoundingClientRect().width));
      if(ratios.some((ratio,i)=>Math.abs(ratio-[1,.2,.1,.075,.05][i])>.002))throw new Error('Funnel is not proportional');
      await page.selectOption('#date-range',{index:1});
      if(!await page.locator('#analytics-empty').isVisible())throw new Error('Empty state failed');
      await page.screenshot({path:path.join(root,'screenshots','analytics-empty.png'),fullPage:true});
    }
    if(name==='inbox'){
      if(await page.locator('tr[data-filter="pending"] [data-action="move"]').count())throw new Error('Pending request has intake action');
      await page.getByRole('button',{name:'Accept',exact:true}).first().click();
      await page.getByRole('button',{name:'Accept mock request',exact:true}).click();
      if(await page.getByRole('button',{name:'Accepted',exact:true}).count()!==1)throw new Error('Accept interaction failed');
      if(await page.locator('tr[data-filter="accepted"] [data-action="move"]').count()!==4)throw new Error('Accepted request missing intake action');
    }
    if(name==='learner'){
      await page.getByRole('button',{name:'Reveal (audited)',exact:true}).click();
      await page.getByRole('button',{name:'Reveal mock value',exact:true}).click();
      if(await page.locator('#identity-number').inputValue()!=='000000-00-0000')throw new Error('Reveal failed');
    }
    if(name==='export'){
      await page.getByRole('button',{name:'Generate MyDiims file',exact:true}).click();
      if(!await page.getByText('MyDiims generation is blocked',{exact:true}).isVisible())throw new Error('Export gate failed');
      await page.getByRole('button',{name:'Got it',exact:true}).click();
    }
    if(name==='automations'){
      const toggle=page.getByRole('switch',{name:'Learner registration invitation',exact:true});await toggle.click();
      if(await toggle.getAttribute('aria-checked')!=='false')throw new Error('Toggle failed');
    }
  }
  for(const name of names){
    const phone=['instructor-today','learner-register'].includes(name);
    await page.setViewportSize(phone?{width:390,height:844}:{width:1440,height:900});
    await page.goto(pathToFileURL(path.join(root,name+'.html')).href+'?clean=1');
    if(/TO_CONFIRM|illustrative|fictional|\bmock\b|design[- ]reference/i.test(await page.locator('body').innerText()))throw new Error('Developer wording in clean '+name);
    if(await page.locator('.prototype').isVisible())throw new Error('Clean banner visible');
    const links=await page.locator('a[href]').evaluateAll(nodes=>nodes.filter(a=>new URL(a.href).pathname.endsWith('.html')&&!a.getAttribute('href').startsWith('#')).every(a=>new URL(a.href).searchParams.get('clean')==='1'));
    if(!links)throw new Error('Clean mode not preserved in navigation');
    if(!phone){const rail=await page.locator('.sidebar').boundingBox();const height=await page.evaluate(()=>document.documentElement.scrollHeight);if(rail.height<height-1)throw new Error('Sidebar does not span page');}
    if(name==='instructor-today'){
      for(const y of [0,400]){await page.evaluate(y=>scrollTo(0,y),y);const box=await page.locator('.mobile-bottom').boundingBox();if(Math.abs(box.y+box.height-844)>1||Math.abs(box.x)>1)throw new Error('Phone nav is not anchored');}
      await page.evaluate(()=>scrollTo(0,0));
    }
    await page.screenshot({path:path.join(root,'screenshots',name+'-clean.png'),fullPage:true});
    if(phone)await page.screenshot({path:path.join(root,'screenshots',name+'-clean-viewport.png')});
    if(name==='export'){await page.locator('[data-action="generate"]').click();if(/TO_CONFIRM|illustrative|fictional|\bmock\b/i.test(await page.locator('dialog').innerText()))throw new Error('Clean dialog wording');}
  }
  if(errors.length||blocked.length)throw new Error(JSON.stringify({errors,blocked}));
  writeFileSync(path.join(root,'QA-RESULTS.json'),JSON.stringify({checkedAt:'2026-11-12',presentationChecks:['proportional funnel','accepted-only intake actions','full-height sidebar','pinned phone navigation at two scroll positions','clean wording and navigation on all pages','clean export dialog'],screenshots:25,browser:'Local Microsoft Edge / Playwright',firebase:false,externalRequests:blocked.length,pageErrors:errors,results,interactions:['analytics empty state','inbox accept','audited fictional reveal','blocked vendor export','local automation toggle']},null,2));
  console.log(`PASS: ${names.length} pages in regular and clean modes, 25 PNGs; proportional funnel, accepted-only intake actions, full sidebar and pinned phone navigation.`);
}finally{await context.close();}
