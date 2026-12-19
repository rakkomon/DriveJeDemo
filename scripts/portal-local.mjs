import {spawn,execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,lstatSync,readdirSync,unlinkSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(import.meta.url),root=path.resolve(path.dirname(script),'..');
const children=new Set();let stopping=false;
export const PORTS=[4000,4400,4500,8080,9099,9150,4180,4181];
export function allowedSource(file){
 if(/\.(pem|key|p12|pfx)$/i.test(file)||file.includes('\\')||file.split('/').some(p=>p==='..'||p.toLowerCase().startsWith('.env')||p.toLowerCase()==='.secrets')||/(service.?account|credential|private.?key)/i.test(file))return false;
 const config=['package.json','package-lock.json','jsconfig.json','next.config.mjs','next.config.js','postcss.config.mjs','postcss.config.js','firebase.json','firestore.rules','firestore.indexes.json'];
 if(config.includes(file))return true;
 // Learning content imported by pages (compiled by --prod's next build; next dev only compiles pages on first open).
 if(file.endsWith('.json'))return new RegExp('^lib/learning/[A-Za-z0-9/_-]+\\.json$').test(file);
 return new RegExp('^(app|components|lib|public|styles)/').test(file)||['scripts/portal-local.mjs','scripts/portal-local-fixtures.mjs','scripts/portal-local-scenarios.mjs','scripts/portal-month-fixtures.mjs'].includes(file);
}
export function localEnvironment(original=process.env){
 const env={};for(const [k,v] of Object.entries(original))if(/^(path|pathext|systemroot|windir|comspec|temp|tmp|home|userprofile|appdata|localappdata|programfiles|programfiles\(x86\)|java_home)$/i.test(k))env[k]=v;
 return {...env,CI:'true',NEXT_TELEMETRY_DISABLED:'1',FIREBASE_CLI_DISABLE_UPDATE_CHECK:'true',FIREBASE_TARGET:'emulator',FIREBASE_PROJECT_ID:'demo-driveje',NEXT_PUBLIC_FIREBASE_PROJECT_ID:'demo-driveje',NEXT_PUBLIC_FIREBASE_TARGET:'emulator',NEXT_PUBLIC_FIREBASE_API_KEY:'demo-api-key',NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:'localhost',NEXT_PUBLIC_FIREBASE_APP_ID:'demo-app',FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080',FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099',NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080',NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099',NEXT_PUBLIC_PILOT_BOOKING:'true',NEXT_PUBLIC_BOOKING_OPEN:'true',NEXT_PUBLIC_DEMO_SCHOOLS:'false',WEBSITE_ORIGIN:'http://localhost:4180',PERF_LOG:'1'};
}
// --session is internal; --prod builds once with `next build` and serves with `next start` (no compile wait per page).
export function parseLauncherArgs(argv=process.argv.slice(2)){
 const flags={session:false,smoke:false,prod:false,scenario:null};
 for(let i=0;i<argv.length;i++){
  const arg=argv[i];
  if(arg==='--scenario'){if(argv[i+1]!=='metro-demo')throw Error('Expected --scenario metro-demo.');flags.scenario='metro-demo';i++;}
  else if(arg==='--session')flags.session=true;
  else if(arg==='--smoke')flags.smoke=true;
  else if(arg==='--prod')flags.prod=true;
  else throw Error('Unknown option '+JSON.stringify(arg)+'. Use --prod, --scenario metro-demo or --smoke.');
 }
 return flags;
}
export const PROD_DIST_DIRS={site:'.next-site',portal:'.next-portal'};
// Production builds bake NEXT_PUBLIC_ values into the browser bundle, so they are only ever made for the local emulators.
export function assertProdBuildTarget(env=process.env){
 assertEmulatorEnvironment(env);
 if(env.NEXT_PUBLIC_FIREBASE_TARGET!=='emulator'||env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!=='demo-driveje'||env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw Error('A --prod build is only made for the local demo-driveje emulators.');
}
function assertEmulatorEnvironment(env){if(env.FIREBASE_TARGET!=='emulator'||env.FIREBASE_PROJECT_ID!=='demo-driveje'||env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw Error('Local fixtures require demo-driveje and the exact loopback emulator endpoints.');}
// Hash of everything that changes a --prod build: the copied sources, the scenario (school pages are prerendered from
// the seeded emulator) and the build-time public settings. Values are hashed, never printed.
export function prodBuildHash({cwd,files,scenario=null,env=process.env}){
 const digest=createHash('sha256');
 for(const file of [...files].sort()){digest.update(file+'\0');digest.update(readFileSync(path.join(cwd,file)));digest.update('\0');}
 const settings=Object.keys(env).filter(k=>k.startsWith('NEXT_PUBLIC_')||['WEBSITE_ORIGIN','FIREBASE_TARGET','FIREBASE_PROJECT_ID'].includes(k)).sort().map(k=>[k,env[k]]);
 digest.update(JSON.stringify({scenario,settings,dist:PROD_DIST_DIRS}));
 return digest.digest('hex');
}
async function prodBuild(scenario){
 assertProdBuildTarget(process.env);
 const files=JSON.parse(readFileSync(path.join(root,'local-source-manifest.json'),'utf8')).filter(allowedSource);
 const hash=prodBuildHash({cwd:root,files,scenario}),marker=path.join(root,'local-prod-build.sha256');
 const built=Object.values(PROD_DIST_DIRS).every(dir=>existsSync(path.join(root,dir,'BUILD_ID')));
 if(built&&existsSync(marker)&&readFileSync(marker,'utf8')===hash){console.log('Production build is up to date; skipping next build.');return;}
 if(existsSync(marker))unlinkSync(marker);
 for(const [mode,port] of [['site',4180],['portal',4181]]){
  console.log('Building the '+mode+' server once (next build)...');
  await completed(launch(['node_modules/next/dist/bin/next','build'],{env:{...process.env,APP_MODE:mode,PORTAL_ORIGIN:'http://localhost:'+port,NEXT_DIST_DIR:PROD_DIST_DIRS[mode]}}));
 }
 writeFileSync(marker,hash);
}
function launch(args,{cwd=root,env=process.env,stdio='inherit',executable=process.execPath}={}){const child=spawn(executable,args,{cwd,env,stdio,windowsHide:true});children.add(child);child.once('exit',()=>children.delete(child));return child;}
function completed(child){return new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>code===0?resolve():reject(Error('Child process stopped ('+(code??signal)+').')));});}
async function terminate(child){if(child.exitCode!==null)return;if(process.platform==='win32'){await new Promise(resolve=>{const killer=spawn('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});killer.once('error',resolve);killer.once('exit',resolve);});}else{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),new Promise(r=>setTimeout(r,3000))]);if(child.exitCode===null)child.kill('SIGKILL');}}
async function cleanup(){if(stopping)return;stopping=true;await Promise.all([...children].map(terminate));}
export async function assertFreePorts(ports=PORTS){for(const port of ports)await new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',()=>reject(Error('Port '+port+' is in use. Stop the previous emulator/server terminal with Ctrl+C, then retry. No existing process was stopped.')));server.listen(port,'127.0.0.1',()=>server.close(resolve));});}
function snapshot(){
 const dir=path.join(os.tmpdir(),'DriveJe-portal-local-'+createHash('sha256').update(root).digest('hex').slice(0,12));mkdirSync(dir,{recursive:true});
 if(lstatSync(dir).isSymbolicLink())throw Error('Refusing a linked runtime folder');
 if(readdirSync(dir).some(f=>f.toLowerCase().startsWith('.env')||f.toLowerCase()==='.secrets'))throw Error('The local runtime contains environment/secret files. Remove them manually or use a clean temporary folder.');
 const files=[...new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(allowedSource))].filter(f=>existsSync(path.join(root,f)));
 const manifest=path.join(dir,'local-source-manifest.json');
 if(existsSync(manifest))for(const old of JSON.parse(readFileSync(manifest,'utf8'))){if(!allowedSource(old)||files.includes(old))continue;const target=path.resolve(dir,old);if(!target.startsWith(dir+path.sep))throw Error('Unsafe stale file path');if(existsSync(target)&&lstatSync(target).isFile())unlinkSync(target);}
 for(const file of files){for(const base of [root,dir]){let current=base;for(const part of file.split('/')){current=path.join(current,part);if(existsSync(current)&&lstatSync(current).isSymbolicLink())throw Error('Refusing a linked source/runtime path: '+file);}}const source=path.join(root,file);if(!lstatSync(source).isFile()||lstatSync(source).isSymbolicLink())throw Error('Refusing linked/non-file source: '+file);const dest=path.join(dir,file);mkdirSync(path.dirname(dest),{recursive:true});copyFileSync(source,dest);}
 writeFileSync(manifest,JSON.stringify(files));writeFileSync(path.join(dir,'local-empty-npmrc'),'');return dir;
}
function javaEnvironment(env){
 let home=env.JAVA_HOME;if(home&&new RegExp('^/[a-z]/','i').test(home))home=home[1].toUpperCase()+':/'+home.slice(3);
 const binary=process.platform==='win32'?'java.exe':'java';
 if(!home){const jdks=path.join(os.homedir(),'.jdks');if(existsSync(jdks))home=readdirSync(jdks).map(n=>path.join(jdks,n)).find(p=>existsSync(path.join(p,'bin',binary)));}
 if(home){env.JAVA_HOME=home;const key=Object.keys(env).find(k=>k.toLowerCase()==='path')||'PATH';env[key]=path.join(home,'bin')+path.delimiter+(env[key]||'');}
 try{execFileSync('java',['-version'],{env,stdio:'pipe'});}catch{throw Error('Java 21+ is required. Install it or set JAVA_HOME, then run npm run portal:local again.');}
 return env;
}
async function waitHttp(url,child){const until=Date.now()+240000;while(Date.now()<until){if(child.exitCode!==null)throw Error('Server exited before '+url);try{const response=await fetch(url,{signal:AbortSignal.timeout(3000)});if(response.ok)return;if(response.status>=500)throw Object.assign(Error('Compilation failed for '+url+'; see server output.'),{fatal:true});}catch(error){if(error.fatal)throw error;}await new Promise(r=>setTimeout(r,1000));}throw Error('Timed out starting '+url);}
async function smoke(context,users,password){
 const codes=(await (await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-driveje/oobCodes')).json()).oobCodes;
 const tokens={};for(const u of users){const code=codes.find(c=>c.email===u.email&&c.requestType==='EMAIL_SIGNIN');if(!code)throw Error('Missing email sign-in code for '+u.email);const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithEmailLink?key=demo-api-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:u.email,oobCode:code.oobCode})});if(!r.ok)throw Error('Fixture sign-in failed');tokens[u.uid]=(await r.json()).idToken;}
 const api=async(uid,route,body,site=false)=>{const origin=site?'http://localhost:4180':'http://localhost:4181';return fetch(origin+route,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+tokens[uid],'Content-Type':'application/json',Origin:origin,'Idempotency-Key':'local-smoke-'+crypto.randomUUID()},...(body?{body:JSON.stringify(body)}:{})});};
 for(const uid of ['local-admin','local-instructor','local-other'])if(!(await api(uid,'/api/portal/session')).ok)throw Error('Staff session failed: '+uid);
 if(!(await fetch('http://localhost:4000')).ok)throw Error('Emulator UI unavailable');
 const detail=await fetch('http://localhost:4180/app/schools/metro-puchong');if(!detail.ok)throw Error('Learner school detail page unavailable');
 const page=await fetch('http://localhost:4180/app/schools/metro-puchong/enrol?package=da');if(!page.ok)throw Error('Learner booking page unavailable');
 const pending=context.booking;
 const foreign=await api('local-other','/api/portal/bookings',{bookingId:pending.bookingId,action:'accept',revision:1});if(foreign.status!==404)throw Error('Cross-school booking was not denied');
 if(!(await api('local-admin','/api/portal/bookings',{bookingId:pending.bookingId,action:'accept',revision:1})).ok)throw Error('Office acceptance failed');
 const result=await api('local-pending','/api/enrolments',null,true);if((await result.json()).enrolment?.status!=='awaitingRegistration')throw Error('Learner cannot see acceptance');
 const profileRoute='/api/learner/profile';
 const profile=await api('local-learner',profileRoute,null,true);
 if(!profile.ok)throw Error('Learner profile lookup failed');
 const {consentVersion}=await profile.json();
 if(!(await api('local-learner',profileRoute,{fullName:'Aina Rahman',phone:'0100000000',consentVersion},true)).ok)throw Error('Learner profile save failed');
 const payload={schemaVersion:2,schoolId:'metro-puchong',packageId:'da',packageVersionId:'da-v1',consentVersion:'local-terms-v1'};
 const fresh=await api('local-learner','/api/enrolments',payload,true);
 if(!fresh.ok)throw Error('Fresh learner cannot book');
 const {bookingId}=await fresh.json();
 const inbox=await api('local-admin','/api/portal/bookings');
 if(!inbox.ok||!(await inbox.json()).bookings.some(row=>row.id===bookingId))throw Error('Fresh booking is missing from the Metro inbox');
 console.log('LOCAL CHECK PASSED: five email-link sign-ins, emulator UI, both servers, learner profile, Metro DA booking and inbox, office acceptance, learner result and second-school denial.');
}
async function session(){
 if(!root.startsWith(path.resolve(os.tmpdir())+path.sep)||!existsSync(path.join(root,'local-source-manifest.json')))throw Error('Session mode is internal; use npm run portal:local.');
 const {assertLocalTarget,seedLocalFixtures,LOCAL_USERS,LOCAL_PASSWORD}=await import('./portal-local-fixtures.mjs');assertLocalTarget();
 const {drainRegistrationOutbox}=await import('../lib/server/commands/nudges.js');
 const flags=parseLauncherArgs(),metro=flags.scenario==='metro-demo';
 const context=await seedLocalFixtures({generateDefaultClasses:!metro}),seenMail=new Set(),seenCodes=new Set();let timer,busy=false;
 async function mailbox(){if(busy)return;busy=true;try{
  await drainRegistrationOutbox({db:context.db,websiteOrigin:'http://localhost:4180'});
  const mails=await context.db.collection('emulatorMail').get();for(const mail of mails.docs)if(!seenMail.has(mail.id)){seenMail.add(mail.id);const m=mail.data();console.log('\n[LOCAL EMAIL] To: '+(LOCAL_USERS.find(u=>u.uid===m.recipientUid)?.email||m.recipientUid)+'\n'+m.subject+'\n'+m.text+'\n');}
  const r=await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-driveje/oobCodes');if(r.ok)for(const code of (await r.json()).oobCodes||[]){if(seenCodes.has(code.oobCode))continue;seenCodes.add(code.oobCode);console.log('\n[LOCAL AUTH EMAIL] '+code.email+'\n'+code.oobLink+'\n');}
 }catch(e){console.error('Local mailbox: '+(e.code||e.message));}finally{busy=false;}}
 try{
  if(metro){
   const {seedMetroDemo,printMetroSummary}=await import('./portal-local-scenarios.mjs');
   printMetroSummary(await seedMetroDemo(context));
  }
  // Built after seeding: the site prerenders school pages from the emulator, as production does from Firestore.
  if(flags.prod)await prodBuild(flags.scenario);
  const servers=[['site',4180,'/app/sign-in'],['portal',4181,'/portal/sign-in']].map(([mode,port,page])=>{const args=flags.prod?['start']:['dev','--webpack'],distDir=flags.prod?PROD_DIST_DIRS[mode]:'.next-local-'+mode+'-'+Date.now();const child=launch(['node_modules/next/dist/bin/next',...args,'--hostname','127.0.0.1','--port',String(port)],{env:{...process.env,APP_MODE:mode,PORTAL_ORIGIN:'http://localhost:'+port,NEXT_DIST_DIR:distDir}});return {child,url:'http://localhost:'+port+page};});
  await Promise.all(servers.map(s=>waitHttp(s.url,s.child)));
  console.log('\nDRIVEJE LOCAL IS READY\nWebsite: http://localhost:4180/app\nPortal: http://localhost:4181/portal\nFirebase UI: http://localhost:4000\nSynthetic data only. Amounts, capacity and notices are NOT approved Metro policy.\n');
  for(const user of LOCAL_USERS){const origin=user.schoolId?'http://localhost:4181':'http://localhost:4180',finish=user.schoolId?'/portal/sign-in/finish':'/app/sign-in/finish';const link=await context.auth.generateSignInWithEmailLink(user.email,{url:origin+finish,handleCodeInApp:true});console.log(user.label+': '+user.email+'\nSign-in link: '+link+'\n');}
  console.log('Open each sign-in link in the intended browser profile; enter its exact email if asked. Use separate profiles for different people. Links are local secrets. Ctrl+C stops this session; emulator data is discarded.\nPending request belongs to pending@example.invalid. learner@example.invalid can book a new place.\n');
  timer=setInterval(()=>void mailbox(),2000);await mailbox();
  if(process.env.DRIVEJE_LOCAL_SMOKE==='1'){await smoke(context,LOCAL_USERS,LOCAL_PASSWORD);await mailbox();if((await context.db.collection('emulatorMail').get()).empty)throw Error('Fake acceptance email missing');console.log('LOCAL EMAIL CHECK PASSED');}
  else await Promise.race(servers.map(s=>completed(s.child).then(()=>{throw Error('A local server stopped.');})));
 }finally{clearInterval(timer);await cleanup();while(busy)await new Promise(r=>setTimeout(r,50));await context.close();}
}
async function main(){
 const flags=parseLauncherArgs(),metro=flags.scenario==='metro-demo';
 if(flags.session)return session();
 await assertFreePorts();const env=javaEnvironment(localEnvironment()),cwd=snapshot();console.log('Isolated local runtime: '+cwd+'\nNo .env files or credentials are copied. First launch may install dependencies.');
 env.NPM_CONFIG_USERCONFIG=path.join(cwd,'local-empty-npmrc');
 env.XDG_CONFIG_HOME=path.join(cwd,'local-config');
 const hash=createHash('sha256').update(readFileSync(path.join(cwd,'package-lock.json'))).digest('hex'),marker=path.join(cwd,'local-dependencies.sha256');
 if(!existsSync(path.join(cwd,'node_modules/next/package.json'))||!existsSync(marker)||readFileSync(marker,'utf8')!==hash){const npm=process.env.npm_execpath;if(!npm||!existsSync(npm))throw Error('Start using npm run portal:local so npm can prepare the isolated runtime.');await completed(launch([npm,'ci','--ignore-scripts','--no-audit','--no-fund'],{cwd,env}));writeFileSync(marker,hash);}
 if(flags.smoke)env.DRIVEJE_LOCAL_SMOKE='1';
 if(flags.prod)assertProdBuildTarget(env);
 const sessionCommand='node scripts/portal-local.mjs --session'+(metro?' --scenario metro-demo':'')+(flags.prod?' --prod':'');
 await completed(launch(['node_modules/firebase-tools/lib/bin/firebase.js','emulators:exec',...(process.env.PORTAL_LOCAL_NO_UI==='1'?[]:['--ui']),'--only','auth,firestore','--project','demo-driveje',sessionCommand],{cwd,env}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===script){
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>void cleanup().then(()=>process.exit(0)));
 main().catch(error=>{console.error('portal:local: '+error.message);process.exitCode=1;}).finally(cleanup);
}
