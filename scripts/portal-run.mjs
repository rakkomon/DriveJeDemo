import {existsSync} from "node:fs";
import {spawn} from "node:child_process";
import path from "node:path";
import {firebaseTarget} from "../lib/firebase/target.js";

// Runs the school portal against one explicit Firebase target.
// - Emulator commands (emulators, verify) always use a synthetic demo- project, whatever .env.local says,
//   so a staging .env.local no longer breaks local emulator work.
// - dev/build/start use FIREBASE_TARGET from the environment (default: emulator). dev never runs on production.
// - The browser origin defaults to http://localhost:4181 because "localhost" is in every Firebase project's
//   authorized domains by default, while 127.0.0.1 is not. Google sign-in and email links fail on an
//   unauthorized origin.
const action=process.argv[2];
if(!["emulators","verify"].includes(action) && process.env.FIREBASE_TARGET !== "emulator" && existsSync(".env.local"))process.loadEnvFile(".env.local");
process.env.APP_MODE="portal";
const EMULATOR_ACTIONS=["emulators","verify"];
if(EMULATOR_ACTIONS.includes(action)) {
  const emulatorProject=process.env.FIREBASE_EMULATOR_PROJECT_ID||"demo-driveje";
  process.env.FIREBASE_TARGET="emulator";
  process.env.FIREBASE_PROJECT_ID=emulatorProject;
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID=emulatorProject;
  Object.assign(process.env, {
    NEXT_PUBLIC_FIREBASE_TARGET: "emulator", NEXT_PUBLIC_FIREBASE_API_KEY: "demo-api-key",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "localhost", NEXT_PUBLIC_FIREBASE_APP_ID: "demo-app",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
    NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080", NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  });
}
process.env.FIREBASE_TARGET ||= "emulator";
try {
  if(action==="dev"&&process.env.FIREBASE_TARGET==="production")throw new Error("portal:dev never runs against production. Use the staging or emulator target.");
  const config=firebaseTarget();
  if(process.env.JAVA_HOME)process.env.PATH=path.join(process.env.JAVA_HOME,"bin")+path.delimiter+process.env.PATH;
  const mode=process.env.FIREBASE_TARGET;
  const host=process.env.PORTAL_HOST||"localhost",port=process.env.PORT||"4181";
  const commands={
    dev:["node_modules/next/dist/bin/next","dev","--hostname",host,"--port",port],
    build:["node_modules/next/dist/bin/next","build"],
    start:["node_modules/next/dist/bin/next","start","--hostname",host,"--port",port],
    emulators:["node_modules/firebase-tools/lib/bin/firebase.js","emulators:start","--project",config.projectId,"--only","auth,firestore"],
    verify:["node_modules/firebase-tools/lib/bin/firebase.js","emulators:exec","--project",config.projectId,"--only","auth,firestore","node --test --test-concurrency=1 tests/portal/portal.integration.test.mjs tests/portal/booking.integration.test.mjs tests/portal/booking-http.integration.test.mjs tests/portal/setup.integration.test.mjs tests/portal/registration.integration.test.mjs tests/portal/resilience.integration.test.mjs tests/portal/overview.integration.test.mjs tests/portal/pipeline-stages.integration.test.mjs tests/portal/export-profiles.integration.test.mjs tests/portal/metro-demo-scenario.integration.test.mjs tests/portal/speed.integration.test.mjs tests/portal/enrolment-summary.integration.test.mjs tests/portal/today-whatsapp.integration.test.mjs tests/portal/schedule.integration.test.mjs tests/portal/registration-review.integration.test.mjs tests/portal/monthly-slots.integration.test.mjs"],
  };
  if(!commands[action])throw new Error("Unknown portal command. Use dev, build, start, emulators or verify.");
  console.log(`Portal target: ${mode}. Project: ${config.projectId}.`);
  if(["dev","start"].includes(action))console.log(`Open http://${host}:${port}/portal (use this exact address: it must be in Firebase Authentication > Settings > Authorized domains).`);
  if(action==="build"&&mode!=="emulator")console.log("Rebuild after every .env.local change: NEXT_PUBLIC_ values are baked into the browser bundle at build time.");
  const child=spawn(process.execPath,commands[action],{stdio:"inherit",env:process.env});
  child.on("exit",code=>{process.exitCode=code??1;});
}catch(error){console.error(error.message);process.exitCode=1;}
