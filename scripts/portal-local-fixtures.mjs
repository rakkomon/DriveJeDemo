import {generateKeyPairSync} from 'node:crypto';
import {initializeApp,deleteApp,cert} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
import {DEFAULT_REGISTRATION_FIELDS} from '../lib/app/registrationSchema.js';
import {requestBooking} from '../lib/server/commands/booking.js';
import {currentConsentVersion,saveLearnerProfile} from '../lib/server/commands/learnerProfile.js';
import {generateClasses} from '../lib/server/commands/setup.js';
export const LOCAL_USERS=[
 {uid:'local-learner',email:'learner@example.invalid',name:'Aina Rahman',label:'Learner — book from scratch'},
 {uid:'local-pending',email:'pending@example.invalid',name:'Amir Hakim',label:'Learner — existing pending request'},
 {uid:'local-admin',email:'metro.admin@example.invalid',name:'Sofia Noor',schoolId:'metro-puchong',role:'schoolAdmin',label:'Metro Puchong administrator'},
 {uid:'local-instructor',email:'instructor@example.invalid',name:'Hafiz Omar',schoolId:'metro-puchong',role:'instructor',label:'Metro instructor'},
 {uid:'local-other',email:'other.admin@example.invalid',name:'Nadia Hassan',schoolId:'other-school',role:'schoolAdmin',label:'Second school administrator'},
];
export const LOCAL_PASSWORD='Local-only-DriveJe-42!';
export function assertLocalTarget(env=process.env){if(env.FIREBASE_TARGET!=='emulator'||env.FIREBASE_PROJECT_ID!=='demo-driveje'||env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw Error('Local fixtures require demo-driveje and the exact loopback emulator endpoints.');}
export async function seedLocalFixtures({generateDefaultClasses=true}={}){
 assertLocalTarget();
 const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
 const app=initializeApp({projectId:'demo-driveje',credential:cert({projectId:'demo-driveje',clientEmail:'local@demo-driveje.iam.gserviceaccount.com',privateKey})},'portal-local');
 const db=getFirestore(app),auth=getAuth(app),batch=db.batch(),now=new Date();
 try{
 // Refuse to merge fixtures into an existing session. The launcher owns fresh emulators.
 if(!(await db.collection('schools').limit(1).get()).empty)throw Error('Emulator already has schools. Stop the old session; fixtures never overwrite existing data.');
 for(const [id,name] of [['metro-puchong','Metro Driving Academy (Puchong)'],['other-school','Sekolah Memandu Sentosa']]){
  batch.set(db.doc('schools/'+id),{name,listed:true,partnerStatus:'partner',portal:{status:'active',adminCount:1},packages:[],photos:[],perks:[],sources:[],area:'Puchong',state:'Selangor',address:'Local practice address',coords:[3.025,101.617]});
 }
 for(const user of LOCAL_USERS){await auth.createUser({uid:user.uid,email:user.email,emailVerified:true,displayName:user.name,password:LOCAL_PASSWORD});batch.set(db.doc('users/'+user.uid),{fullName:user.name,email:user.email,createdAt:now});if(user.schoolId){const member={schoolId:user.schoolId,role:user.role,active:true,authVersion:1};batch.set(db.doc('portalMemberships/'+user.uid),member);batch.set(db.doc('portalMemberships/'+user.uid+'/schools/'+user.schoolId),member);batch.set(db.doc('schools/'+user.schoolId+'/staff/'+user.uid),{...member,name:user.name,email:user.email,licenceClasses:['DA']});await auth.setCustomUserClaims(user.uid,{schoolId:user.schoolId,schoolRole:user.role,portalVersion:1});}}
 batch.set(db.doc('schools/metro-puchong/packageVersions/da-v1'),{schemaVersion:2,schoolId:'metro-puchong',packageId:'da',name:'DA Automatic',licenceClass:'DA',published:true,transmission:'auto',pricingPolicy:'metro-pilot-v1',baseSen:350000,sstBasisPoints:800,serviceFeeSen:0,consentVersion:'local-terms-v1',practicalHours:{total:16},untilPass:false,timeToComplete:'By arrangement',vehicle:'Automatic car',variants:[],publishedAt:now,stages:[{id:'registration',amountSen:100000,trigger:'After registration verification'},{id:'lessons',amountSen:278000,trigger:'Before practical lessons'}]});
 batch.set(db.doc('schools/metro-puchong/registrationSchemas/local-v1'),{version:'local-v1',noticeVersion:'local-notice-v1',fields:DEFAULT_REGISTRATION_FIELDS});
 batch.set(db.doc('schools/metro-puchong/registrationConfig/current'),{version:'local-v1'});
 batch.set(db.collection('auditLog').doc(),{command:'local.fixtures.seed',actorUid:'local-fixtures',source:'synthetic_fixture',at:now});await batch.commit();
 const from=new Date(+now+86400000).toISOString().slice(0,10);
 if(generateDefaultClasses)await generateClasses({db,actor:{uid:'local-admin',schoolId:'metro-puchong',role:'schoolAdmin',authVersion:1},payload:{from,weeks:2,capacity:3},now});
 const pendingLearner={uid:'local-pending',emailVerified:true};
 await saveLearnerProfile({db,actor:pendingLearner,payload:{fullName:'Amir Hakim',phone:'0100000000',consentVersion:currentConsentVersion()},idempotencyKey:'local-pending-profile-0001',now});
 const booking=await requestBooking({db,actor:pendingLearner,payload:{schemaVersion:2,schoolId:'metro-puchong',packageId:'da',packageVersionId:'da-v1',consentVersion:'local-terms-v1'},idempotencyKey:'local-pending-booking-0001',now});
 return {db,auth,booking,close:async()=>{await db.terminate();await deleteApp(app);}};
 }catch(error){await db.terminate();await deleteApp(app);throw error;}
}
