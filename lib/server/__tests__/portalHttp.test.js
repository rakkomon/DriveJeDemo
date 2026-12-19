/** @jest-environment node */
jest.mock("../../firebase/admin",()=>({getAdminServices:jest.fn()}));
import {getAdminServices} from "../../firebase/admin";
import {handlePortal,readBody} from "../portalHttp";
test("every portal API returns an explicit production guard error before accessing Firebase",async()=>{
  const error=new Error("blocked");error.code="portalProductionBlocked";getAdminServices.mockImplementation(()=>{throw error;});
  const action=jest.fn();const response=await handlePortal(action);expect(response.status).toBe(503);expect(await response.json()).toEqual({error:"productionTargetBlocked"});expect(action).not.toHaveBeenCalled();
});
test("write request parsing rejects another origin, large bodies and non-object payloads",async()=>{
  await expect(readBody(new Request("http://localhost/api/portal/staff",{method:"POST",headers:{Origin:"https://other.invalid"},body:"{}"}))).rejects.toMatchObject({code:"forbidden"});
  await expect(readBody(new Request("http://localhost/api/portal/staff",{method:"POST",body:"[]"}))).rejects.toMatchObject({code:"invalidRequest"});
  await expect(readBody(new Request("http://localhost/api/portal/staff",{method:"POST",body:'{"a":"'+"x".repeat(17000)+'"}'}))).rejects.toMatchObject({code:"invalidRequest"});
});
test("configured public origin survives Next host normalization and staging rejects local aliases",async()=>{
  const previousOrigin=process.env.PORTAL_ORIGIN,previousTarget=process.env.FIREBASE_TARGET;
  try {
    process.env.PORTAL_ORIGIN="http://127.0.0.1:4181";process.env.FIREBASE_TARGET="emulator";
    const request=origin=>new Request("http://localhost:4181/api/invites/accept",{method:"POST",headers:{Origin:origin},body:"{}"});
    await expect(readBody(request("http://127.0.0.1:4181"))).resolves.toEqual({});
    await expect(readBody(request("http://localhost:4181"))).resolves.toEqual({});
    await expect(readBody(request("http://localhost:9999"))).rejects.toMatchObject({code:"forbidden"});
    process.env.FIREBASE_TARGET="staging";
    await expect(readBody(request("http://localhost:4181"))).rejects.toMatchObject({code:"forbidden"});
  } finally {
    if(previousOrigin===undefined)delete process.env.PORTAL_ORIGIN;else process.env.PORTAL_ORIGIN=previousOrigin;
    if(previousTarget===undefined)delete process.env.FIREBASE_TARGET;else process.env.FIREBASE_TARGET=previousTarget;
  }
});
