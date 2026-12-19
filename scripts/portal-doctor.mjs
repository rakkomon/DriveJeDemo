// Read-only health check for the school portal's Firebase setup.
//
//   npm run portal:doctor            local checks only (no network)
//   npm run portal:doctor -- --online  also asks Firebase how the project is configured (read-only)
//
// It never prints keys, tokens, private keys or email addresses, and it never writes anything.
import {existsSync,readFileSync,statSync} from "node:fs";
import {firebaseTarget,PROTECTED_PRODUCTION_PROJECT} from "../lib/firebase/target.js";

if(existsSync(".env.local"))process.loadEnvFile(".env.local");
process.env.APP_MODE="portal";
const online=process.argv.includes("--online");
const results=[];
const ok=(text)=>results.push(["OK  ",text]);
const warn=(text,fix)=>results.push(["WARN",text,fix]);
const fail=(text,fix)=>results.push(["FAIL",text,fix]);
const has=(name)=>Boolean(process.env[name]&&process.env[name].trim());

// 1. Target and project
let config=null;
try {config=firebaseTarget();ok(`Target is ${config.target}, project ${config.projectId}.`);}
catch(error){fail(error.message,"Set FIREBASE_TARGET=staging and FIREBASE_PROJECT_ID / NEXT_PUBLIC_FIREBASE_PROJECT_ID to the same staging project ID in .env.local.");}
if(config?.projectId===PROTECTED_PRODUCTION_PROJECT)fail("This points at the protected production project.","Use the separate staging project for the pilot setup.");
if(config?.target==="emulator")warn("Target is emulator. The Auth emulator never sends real emails; sign-in links appear in the emulator UI (http://127.0.0.1:4000/auth).","For real sign-in, set FIREBASE_TARGET=staging, then rebuild (npm run portal:build).");

// 2. Browser (web app) config
const web=["NEXT_PUBLIC_FIREBASE_API_KEY","NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN","NEXT_PUBLIC_FIREBASE_PROJECT_ID","NEXT_PUBLIC_FIREBASE_APP_ID"];
const missing=web.filter(name=>!has(name));
if(missing.length)fail(`Missing browser config: ${missing.join(", ")}.`,"Copy them from Firebase console > Project settings > Your apps > Web app (the firebaseConfig block).");
else ok("Browser config variables are all set.");
if(has("NEXT_PUBLIC_FIREBASE_API_KEY")&&!/^AIza[0-9A-Za-z_-]{35}$/.test(process.env.NEXT_PUBLIC_FIREBASE_API_KEY.trim()))warn("The web API key doesn't look like a real Firebase key (it may still be the emulator placeholder).","Copy apiKey from the staging project's web app config.");
if(has("NEXT_PUBLIC_FIREBASE_APP_ID")&&!process.env.NEXT_PUBLIC_FIREBASE_APP_ID.includes(":web:"))warn("The app ID isn't a web app ID.","Use the appId of the Web app, not an Android or iOS app.");
if(config&&has("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN")){
  const domain=process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN.trim();
  if(![`${config.projectId}.firebaseapp.com`,`${config.projectId}.web.app`].includes(domain))warn("authDomain is not this project's firebaseapp.com or web.app domain.","Unless you set up a custom auth domain, use <project-id>.firebaseapp.com.");
  else ok("authDomain belongs to this project.");
}

// 3. Server (Admin SDK) credential
let serviceAccount=null;
if(config&&config.target!=="emulator"){
  if(has("FIREBASE_CLIENT_EMAIL")&&has("FIREBASE_PRIVATE_KEY"))ok("Admin credential: client email + private key variables are set.");
  else if(has("FIREBASE_SERVICE_ACCOUNT")){
    try{serviceAccount=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);ok("Admin credential: FIREBASE_SERVICE_ACCOUNT is valid JSON.");}
    catch{fail("FIREBASE_SERVICE_ACCOUNT is not valid JSON.","Paste the whole service-account JSON on one line, or use FIREBASE_SERVICE_ACCOUNT_PATH instead.");}
  } else if(has("FIREBASE_SERVICE_ACCOUNT_PATH")){
    const file=process.env.FIREBASE_SERVICE_ACCOUNT_PATH.trim();
    if(!existsSync(file))fail("FIREBASE_SERVICE_ACCOUNT_PATH points to a file that doesn't exist.","Download a key: Project settings > Service accounts > Generate new private key. Keep it outside the repo, e.g. .secrets/.");
    else {try{serviceAccount=JSON.parse(readFileSync(file,"utf8"));ok("Admin credential file exists and is valid JSON.");}catch{fail("The service-account file is not valid JSON.","Download a fresh key.");}}
  } else fail("No Admin credential is set, so the server can't check who is signed in.","Set FIREBASE_SERVICE_ACCOUNT_PATH (local) or FIREBASE_SERVICE_ACCOUNT (Vercel).");
  if(serviceAccount){
    if(serviceAccount.type!=="service_account")fail("The credential is not a service-account key.","Use Project settings > Service accounts > Generate new private key. The web config is not a service account.");
    else if(serviceAccount.project_id!==config.projectId)fail("The service-account key belongs to a different Firebase project than the web config.","Download the key from the same staging project.");
    else ok("Service-account key belongs to the same project.");
  }
}

// 4. Build freshness (NEXT_PUBLIC_ values are baked in at build time)
if(existsSync(".next/BUILD_ID")&&existsSync(".env.local")){
  if(statSync(".env.local").mtimeMs>statSync(".next/BUILD_ID").mtimeMs)warn(".env.local changed after the last build, so the browser may still use old settings.","Run npm run portal:build, then npm run portal:start.");
  else ok("Last build is newer than .env.local.");
}

// 5. Invite origin
const origin=process.env.PORTAL_ORIGIN||"";
if(origin&&/127\.0\.0\.1/.test(origin))warn("PORTAL_ORIGIN uses 127.0.0.1, which is not an authorized domain by default.","Use http://localhost:4181, or add 127.0.0.1 in Authentication > Settings > Authorized domains.");

// 6. Online, read-only checks against the staging project
if(online&&config&&config.target==="staging"&&serviceAccount||online&&config?.target==="staging"&&has("FIREBASE_CLIENT_EMAIL")){
  try{
    const {cert,initializeApp}=await import("firebase-admin/app");
    const {getFirestore}=await import("firebase-admin/firestore");
    const credential=serviceAccount?cert(serviceAccount):cert({projectId:config.projectId,clientEmail:process.env.FIREBASE_CLIENT_EMAIL,privateKey:process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g,"\n")});
    const {access_token:token}=await credential.getAccessToken();
    const base=`https://identitytoolkit.googleapis.com/admin/v2/projects/${config.projectId}`;
    const auth=await fetch(`${base}/config`,{headers:{Authorization:`Bearer ${token}`}});
    if(auth.ok){
      const data=await auth.json();
      const email=data.signIn?.email||{};
      if(!email.enabled)fail("Email/Password sign-in is turned off, so email links can't be sent.","Authentication > Sign-in method > Email/Password: enable it AND turn on 'Email link (passwordless sign-in)'.");
      else if(email.passwordRequired===true)fail("Email link (passwordless sign-in) is turned off.","Authentication > Sign-in method > Email/Password > enable 'Email link (passwordless sign-in)'.");
      else ok("Email link sign-in is enabled.");
      const domains=data.authorizedDomains||[];
      const host=new URL(origin||"http://localhost:4181").hostname;
      if(!domains.includes(host))fail(`${host} is not in Authorized domains, so Google sign-in and email links are refused there.`,"Authentication > Settings > Authorized domains > Add domain.");
      else ok(`${host} is an authorized domain.`);
      if(!domains.includes("127.0.0.1"))warn("127.0.0.1 is not an authorized domain. Don't open the portal on http://127.0.0.1; use http://localhost.",null);
    } else warn(`Couldn't read the Authentication settings (HTTP ${auth.status}).`,"Check them by hand: Sign-in method (Email/Password + Email link, Google) and Settings > Authorized domains.");
    const google=await fetch(`${base}/defaultSupportedIdpConfigs/google.com`,{headers:{Authorization:`Bearer ${token}`}});
    if(google.status===404)fail("Google sign-in is not enabled.","Authentication > Sign-in method > Add new provider > Google.");
    else if(google.ok){const data=await google.json();if(data.enabled)ok("Google sign-in is enabled.");else fail("Google sign-in is configured but disabled.","Authentication > Sign-in method > Google > Enable.");}
    delete process.env.FIRESTORE_EMULATOR_HOST;delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
    const db=getFirestore(initializeApp({credential,projectId:config.projectId},"doctor"));
    const all=await db.collection("schools").limit(200).get();
    const schools={docs:all.docs.filter(d=>d.data().portal),get empty(){return this.docs.length===0;}};
    if(schools.empty)fail("No school has a portal yet, so nobody can get into it.","Run npm run portal:create-school -- --school metro --name \"Metro Driving Academy\" --email <admin email>, then open the printed invite link.");
    else {
      ok(`Schools with a portal: ${schools.docs.map(d=>d.id).join(", ")}.`);
      for(const school of schools.docs){
        const staff=await school.ref.collection("staff").where("active","==",true).get();
        const invites=await db.collection("invites").where("schoolId","==",school.id).get();
        const open=invites.docs.filter(d=>d.data().status==="pending"&&d.data().expiresAt?.toMillis?.()>Date.now()).length;
        if(staff.empty)warn(`${school.id}: no active staff yet (${open} invitation(s) not accepted).`,"Open the invite link while signed in with the invited email.");
        else ok(`${school.id}: ${staff.size} active staff, ${open} open invitation(s).`);
      }
    }
    const pending=await db.collection("authOperations").where("status","==","pending").limit(5).get();
    if(!pending.empty)warn(`${pending.size} sign-in access update(s) are stuck as pending.`,"Run npm run portal:sync-auth.");
  }catch(error){warn(`Online check stopped: ${error.code||error.message}`,"Check the credential and your network, then try again.");}
} else if(online)warn("Online checks need FIREBASE_TARGET=staging and a valid Admin credential.",null);

results.push(["INFO","Email links: Firebase's free (Spark) plan sends a limited number of sign-in emails per day, and they often land in spam. Check spam, and if you hit the limit, wait or move the project to the Blaze plan."]);
for(const [level,text,fix] of results)console.log(`${level}  ${text}${fix?`\n      Fix: ${fix}`:""}`);
if(results.some(([level])=>level==="FAIL"))process.exitCode=1;
