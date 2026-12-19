import {operatorServices,argumentsObject,confirmOperatorWrite} from "./portal-operator.mjs";
import {transition} from "../lib/server/transition.js";
try {
  const args=argumentsObject();
  await confirmOperatorWrite();
  const {db}=operatorServices();
  const origin=new URL(process.env.PORTAL_ORIGIN||`http://localhost:${process.env.PORT||4181}`);
  if(!process.env.PORTAL_ORIGIN)console.log(`PORTAL_ORIGIN not set; the invite link will use ${origin.origin}. Open the link on that same address.`);
  if(origin.protocol!=="https:"&&!['localhost','127.0.0.1'].includes(origin.hostname))throw new Error("PORTAL_ORIGIN must use HTTPS");
  const result=await transition({db,actor:{uid:args.operator||"driveje-operator",role:"drivejeAdmin"},command:"school.create",payload:{schoolId:args.school,name:args.name,email:args.email}});
  console.log("School portal created. Deliver this one-time link only to the invited administrator:");
  console.log(new URL(`/portal/invite/${result.token}`,origin).href);
}catch(error){console.error(error.code||error.message);process.exitCode=1;}
