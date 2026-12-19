import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {allowedSource,localEnvironment,assertFreePorts,parseLauncherArgs,assertProdBuildTarget,prodBuildHash,PROD_DIST_DIRS} from '../../scripts/portal-local.mjs';
import {assertLocalTarget} from '../../scripts/portal-local-fixtures.mjs';
test('snapshot excludes environment files, credentials, traversal and nonessential JSON',()=>{for(const name of ['.env.local','.secrets/staging-admin.json','lib/.env','lib/.ENV.LOCAL','public/private.key','public/arbitrary-key.json','public/key.pem','lib/../private.js','docs/handoff/metro-setup.json','service-account.json','lib/learning/service-account.json','lib/learning/credentials.json','lib/server/config.json','lib/learning/.env.json'])assert.equal(allowedSource(name),false,name);for(const name of ['package.json','firebase.json','app/app/page.js','public/logo-horizontal.png','scripts/portal-local-fixtures.mjs','lib/learning/bab2Practice.json','lib/learning/practiceBank/sectionC.json'])assert.equal(allowedSource(name),true,name);});
test('local environment drops inherited cloud credentials and overrides real targets',()=>{const env=localEnvironment({PATH:'safe',FIREBASE_TARGET:'production',FIREBASE_PROJECT_ID:'real-project',FIREBASE_PRIVATE_KEY:'private',GOOGLE_APPLICATION_CREDENTIALS:'file',NODE_OPTIONS:'injected',NEXT_PUBLIC_FIREBASE_API_KEY:'real'});assert.equal(env.FIREBASE_PROJECT_ID,'demo-driveje');assert.equal(env.NEXT_PUBLIC_FIREBASE_API_KEY,'demo-api-key');assert.equal(env.GOOGLE_APPLICATION_CREDENTIALS,undefined);assert.equal(env.FIREBASE_PRIVATE_KEY,undefined);assert.equal(env.NODE_OPTIONS,undefined);assert.doesNotThrow(()=>assertLocalTarget(env));for(const patch of [{FIREBASE_TARGET:'staging'},{FIREBASE_PROJECT_ID:'real-project'},{FIRESTORE_EMULATOR_HOST:'remote:8080'},{FIREBASE_AUTH_EMULATOR_HOST:'remote:9099'}])assert.throws(()=>assertLocalTarget({...env,...patch}));});
test('launcher flags: --prod combines with the Metro scenario and smoke; anything else is refused',()=>{
 assert.deepEqual(parseLauncherArgs([]),{session:false,smoke:false,prod:false,scenario:null});
 assert.deepEqual(parseLauncherArgs(['--prod','--scenario','metro-demo','--smoke']),{session:false,smoke:true,prod:true,scenario:'metro-demo'});
 assert.deepEqual(parseLauncherArgs(['--session','--scenario','metro-demo','--prod']),{session:true,smoke:false,prod:true,scenario:'metro-demo'});
 assert.throws(()=>parseLauncherArgs(['--scenario']),/metro-demo/);
 assert.throws(()=>parseLauncherArgs(['--scenario','production']),/metro-demo/);
 assert.throws(()=>parseLauncherArgs(['--prod','--target','staging']),/Unknown option/);
 assert.deepEqual(PROD_DIST_DIRS,{site:'.next-site',portal:'.next-portal'});
});
test('a --prod build is refused for anything but the local demo-driveje emulators',()=>{
 const env=localEnvironment({PATH:'safe'});assert.doesNotThrow(()=>assertProdBuildTarget(env));
 for(const patch of [{FIREBASE_TARGET:'staging'},{FIREBASE_TARGET:'production'},{FIREBASE_PROJECT_ID:'driveje-9fb19'},{FIRESTORE_EMULATOR_HOST:'remote:8080'},{FIREBASE_AUTH_EMULATOR_HOST:'remote:9099'},{NEXT_PUBLIC_FIREBASE_TARGET:'production'},{NEXT_PUBLIC_FIREBASE_PROJECT_ID:'driveje-9fb19'},{NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST:'remote:8080'}])
  assert.throws(()=>assertProdBuildTarget({...env,...patch}),/emulator/,JSON.stringify(patch));
});
test('the --prod build cache key changes with sources, scenario and public settings only',()=>{
 const cwd=mkdtempSync(path.join(os.tmpdir(),'driveje-hash-'));
 try{
  writeFileSync(path.join(cwd,'a.js'),'one');writeFileSync(path.join(cwd,'b.js'),'two');
  const env=localEnvironment({PATH:'safe'}),base=prodBuildHash({cwd,files:['a.js','b.js'],env});
  assert.equal(prodBuildHash({cwd,files:['b.js','a.js'],env:{...env,PATH:'other'}}),base);
  assert.notEqual(prodBuildHash({cwd,files:['a.js','b.js'],env,scenario:'metro-demo'}),base);
  assert.notEqual(prodBuildHash({cwd,files:['a.js','b.js'],env:{...env,NEXT_PUBLIC_BOOKING_OPEN:'false'}}),base);
  writeFileSync(path.join(cwd,'b.js'),'changed');
  assert.notEqual(prodBuildHash({cwd,files:['a.js','b.js'],env}),base);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
test('busy ports fail safely without terminating the existing listener',async()=>{const server=net.createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));try{await assert.rejects(assertFreePorts([server.address().port]),/in use/);assert.equal(server.listening,true);}finally{await new Promise(resolve=>server.close(resolve));}});
