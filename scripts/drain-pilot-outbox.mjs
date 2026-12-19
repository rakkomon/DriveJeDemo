// No environment-file loading, credentials, real projects or email provider.
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {drainRegistrationOutbox} from '../lib/server/commands/nudges.js';
const projectId=process.env.FIREBASE_PROJECT_ID||'demo-driveje';
if((process.env.FIREBASE_TARGET||'emulator')!=='emulator'||!projectId.startsWith('demo-'))throw new Error('Emulator only');
process.env.FIRESTORE_EMULATOR_HOST||='127.0.0.1:8080';
if(!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST))throw new Error('Loopback only');
const app=initializeApp({projectId}),db=getFirestore(app);
try{console.log(await drainRegistrationOutbox({db,websiteOrigin:process.env.WEBSITE_ORIGIN||'http://localhost:4180'}));}
finally{await db.terminate();await deleteApp(app);}
