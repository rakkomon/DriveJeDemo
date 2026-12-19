import test,{before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {portalOverview} from '../../lib/server/commands/overview.js';
import {pipelineOverview} from '../../lib/server/commands/pipeline.js';
import {paymentOverview} from '../../lib/server/commands/payments.js';
import {exportOverview} from '../../lib/server/commands/exports.js';
import {listBookings} from '../../lib/server/commands/booking.js';
import {listSetup} from '../../lib/server/commands/setup.js';
import {setupReadiness} from '../../lib/server/commands/setupReadiness.js';
import {seedBookings,staffActor} from './fixtures/booking.mjs';
const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith('demo-')&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080');
let app,db,env;const actor=staffActor(),now=new Date('2026-11-28T02:00:00Z');
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8080}});app=initializeApp({projectId},'speed-tests');db=getFirestore(app);});
beforeEach(async()=>{await env.clearFirestore();await seedBookings(db);});
after(async()=>{await env.clearFirestore();await env.cleanup();await db.terminate();await deleteApp(app);});

// Records every transaction's options and the first read it makes.
function spy(base){
  const calls=[];
  const proxy=new Proxy(base,{get(target,key){
    if(key==='runTransaction')return (fn,options)=>target.runTransaction(tx=>{const call={options,first:null};calls.push(call);
      const wrapped=new Proxy(tx,{get(t,k){const v=Reflect.get(t,k,t);if(k==='get'||k==='getAll')return (...args)=>{call.first??={method:k,count:args.length,paths:args.map(a=>a.path)};return v.apply(t,args);};return typeof v==='function'?v.bind(t):v;}});
      return fn(wrapped);},options);
    const v=Reflect.get(target,key,target);return typeof v==='function'?v.bind(target):v;}});
  return {db:proxy,calls};
}

const READ_COMMANDS={
  portalOverview:input=>portalOverview({...input,now}),pipelineOverview:input=>pipelineOverview({...input,now}),paymentOverview,exportOverview,
  listBookings,listSetup:input=>listSetup({...input,kind:'vehicles'}),setupReadiness,
};
test('screens that only read run in read-only transactions, staff membership first',async()=>{
  for(const [name,run] of Object.entries(READ_COMMANDS)){
    const {db:watched,calls}=spy(db);
    await run({db:watched,actor});
    assert.ok(calls.length>=1,name);
    for(const call of calls){
      assert.deepEqual(call.options,{readOnly:true},name);
      assert.equal(call.first.method,'getAll',name);
      assert.deepEqual(call.first.paths,['schools/alpha','portalMemberships/admin','schools/alpha/staff/admin','portalMemberships/admin/schools/alpha'],name);
    }
  }
});
test('read-only screens still refuse other schools and removed staff',async()=>{
  for(const [name,run] of Object.entries(READ_COMMANDS)){
    await assert.rejects(run({db,actor:staffActor('teacher','alpha','instructor')}),undefined,name);
    await assert.rejects(run({db,actor:{...actor,schoolId:'beta'}}),undefined,name);
  }
});
