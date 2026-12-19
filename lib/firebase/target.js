// Pure configuration validation, shared by boot, API initialization and operator scripts.
// The only real project identifier here is an explicit production deny-list entry.
export const PROTECTED_PRODUCTION_PROJECT = "driveje-9fb19";
export function firebaseTarget(env = process.env) {
  const target=env.FIREBASE_TARGET || "emulator";
  if(!["emulator","staging","production"].includes(target))throw new Error("FIREBASE_TARGET must be emulator, staging or production");
  const projectId=env.FIREBASE_PROJECT_ID || env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if(!projectId)throw new Error("Set FIREBASE_PROJECT_ID in your local environment");
  if(env.APP_MODE === "portal" && projectId === PROTECTED_PRODUCTION_PROJECT && !(target === "production" && env.ALLOW_PORTAL_ON_PRODUCTION === "true")) {
    const error=new Error("Portal startup refused: production Firebase requires FIREBASE_TARGET=production AND ALLOW_PORTAL_ON_PRODUCTION=true");
    error.code="portalProductionBlocked";throw error;
  }
  if(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID && env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== projectId)throw new Error("Server and web Firebase project IDs must match");
  if(target === "emulator" && !projectId.startsWith("demo-"))throw new Error("Emulator mode requires a synthetic demo- project ID, never a real Firebase project");
  return {target,projectId,authHost:env.FIREBASE_AUTH_EMULATOR_HOST||"127.0.0.1:9099",firestoreHost:env.FIRESTORE_EMULATOR_HOST||"127.0.0.1:8080"};
}
