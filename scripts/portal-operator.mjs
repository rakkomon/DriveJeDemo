import {cert,getApps,initializeApp} from "firebase-admin/app";
import {getAuth} from "firebase-admin/auth";
import {getFirestore} from "firebase-admin/firestore";
import {createInterface} from "node:readline/promises";
import {existsSync} from "node:fs";
import {firebaseTarget} from "../lib/firebase/target.js";

// Operator scripts read the same .env.local as the portal, so the target and credentials always match the app.
// Values already set in the shell win, as with Next.js.
if(existsSync(".env.local"))process.loadEnvFile(".env.local");
process.env.APP_MODE="portal";

export function operatorServices(){
  const config=firebaseTarget(),target=config.projectId;
  if(!["emulator","staging"].includes(config.target))throw new Error("Operator writes are restricted to emulator or staging targets");
  const emulators=config.target === "emulator";
  if(emulators){process.env.FIRESTORE_EMULATOR_HOST=config.firestoreHost;process.env.FIREBASE_AUTH_EMULATOR_HOST=config.authHost;}
  else {delete process.env.FIRESTORE_EMULATOR_HOST;delete process.env.FIREBASE_AUTH_EMULATOR_HOST;}
  const credential=emulators?null:process.env.FIREBASE_CLIENT_EMAIL&&process.env.FIREBASE_PRIVATE_KEY?cert({projectId:target,clientEmail:process.env.FIREBASE_CLIENT_EMAIL,privateKey:process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g,"\n")}):process.env.FIREBASE_SERVICE_ACCOUNT?cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)):process.env.FIREBASE_SERVICE_ACCOUNT_PATH?cert(process.env.FIREBASE_SERVICE_ACCOUNT_PATH):null;
  if(!emulators&&!credential)throw new Error("Firebase Admin credentials are required");
  const app=getApps()[0]||initializeApp({projectId:target,...(credential?{credential}:{})});
  return {db:getFirestore(app),auth:getAuth(app)};
}
export async function confirmOperatorWrite(){
  const config=firebaseTarget();
  if(!["emulator","staging"].includes(config.target))throw new Error("Operator writes are restricted to emulator or staging targets");
  console.log(`Target: ${config.target}. Project: ${config.projectId}`);
  const prompt=createInterface({input:process.stdin,output:process.stdout});
  try{const answer=await prompt.question(`Type ${config.projectId} to confirm the write: `);if(answer.trim()!==config.projectId)throw new Error("Write cancelled; no records changed");}finally{prompt.close();}
}
export function argumentsObject(){
  const entries=process.argv.slice(2);const result={};
  for(let i=0;i<entries.length;i+=2){if(!entries[i].startsWith("--")||!entries[i+1])throw new Error("Use --key value arguments");result[entries[i].slice(2)]=entries[i+1];}
  return result;
}
