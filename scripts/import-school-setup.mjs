import {readSchoolMembership} from "../lib/server/schoolMembership.js";
// Deliberately independent of portal-operator: never loads .env or credentials.
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline/promises';
import {createHash} from 'node:crypto';
import {metroImportPlan} from '../lib/server/metroImport.js';
import {saveSetup} from '../lib/server/commands/setup.js';
const args=process.argv.slice(2), write=args.includes('--write');
const value=name=>args[args.indexOf(name)+1];
const project=process.env.FIREBASE_PROJECT_ID||'demo-driveje';
if((process.env.FIREBASE_TARGET||'emulator')!=='emulator'||!project.startsWith('demo-'))throw new Error('Import is emulator-only; a synthetic demo- project is required');
for(const [key,fallback] of [['FIRESTORE_EMULATOR_HOST','127.0.0.1:8080'],['FIREBASE_AUTH_EMULATOR_HOST','127.0.0.1:9099']]) {
  process.env[key] ||=fallback;
  if(!/^127\.0\.0\.1:\d+$/.test(process.env[key]))throw new Error('Only loopback emulator hosts are allowed');
}
const raw=JSON.parse(await readFile(new URL('../docs/handoff/metro-setup.json',import.meta.url),'utf8'));
const {plan,missingFields}=metroImportPlan(raw,args.includes('--operation')?value('--operation'):'subang');
console.log(`Target: emulator / ${project}. ${write?'WRITE requested':'DRY RUN (no database connection)'}`);
for(const row of plan)console.log(`${row.kind}/${row.id}`);
console.log("Needs Metro's answer:\n"+missingFields.map(field=>`- ${field}`).join('\n'));
console.log('Additional missing fields: school test centre, approved consent version, per-variant payment stages. No classes, vehicles or instructor availability will be invented.');
if(write){
  if(!args.includes('--admin-uid')||!args.includes('--school'))throw new Error('Use --admin-uid <existing-emulator-admin-uid> --school <school-id>');
  const schoolId=value('--school'),uid=value('--admin-uid');
  if(!args.includes('--operation')||!['subang','puchong'].includes(value('--operation')))throw new Error('Select --operation subang or puchong; confirm the existing school ID separately');
  const confirmation=`IMPORT ${project} ${schoolId}`;
  const prompt=createInterface({input:process.stdin,output:process.stdout});
  const answer=await prompt.question(`Type exactly ${confirmation}: `);prompt.close();
  if(answer!==confirmation)throw new Error('Cancelled; nothing written');
  const {initializeApp,deleteApp}=await import('firebase-admin/app');
  const {getFirestore}=await import('firebase-admin/firestore');
  const app=initializeApp({projectId:project}),db=getFirestore(app);
  try{
    if(!(await db.doc(`schools/${schoolId}`).get()).exists)throw new Error('Existing school required; importer never creates a duplicate school');
    const membership=await readSchoolMembership(db,db,uid,schoolId);
    const actor={uid,schoolId,role:'schoolAdmin',authVersion:membership?.authVersion};
    for(const row of plan){
      // Never overwrite later UI edits or published versions on a repeated import.
      if((await db.doc(`schools/${schoolId}/${row.kind}/${row.id}`).get()).exists){console.log(`Preserved existing ${row.kind}/${row.id}`);continue;}
      const payload={...row,revision:0};
      const key=createHash('sha256').update(JSON.stringify(payload)).digest('hex');
      await saveSetup({db,actor,payload,idempotencyKey:key});
      console.log(`Created ${row.kind}/${row.id}`);
    }
  }finally{await db.terminate();await deleteApp(app);}
}
