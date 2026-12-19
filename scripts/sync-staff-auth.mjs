import {operatorServices,confirmOperatorWrite} from "./portal-operator.mjs";
import {syncMembershipClaims} from "../lib/server/authSync.js";
try {
  await confirmOperatorWrite();
  const {db,auth}=operatorServices();const pending=await db.collection("authOperations").where("status","==","pending").get();
  let completed=0;
  for(const op of pending.docs){await syncMembershipClaims({db,auth,uid:op.data().uid});completed++;}
  console.log(`Reconciled ${completed} pending staff access operations.`);
}catch(error){console.error(error.code||"Staff access reconciliation failed");process.exitCode=1;}
