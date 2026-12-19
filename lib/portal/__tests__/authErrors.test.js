import {safeAuthErrorCode,staffErrorKey} from "../authErrors";

test.each([
 ["auth/unauthorized-domain","authDomainBlocked"],
 ["auth/operation-not-allowed","authProviderDisabled"],
 ["auth/invalid-api-key","authConfiguration"],
 ["auth/web-storage-unsupported","authStorage"],
 ["auth/network-request-failed","authNetwork"],
 ["auth/quota-exceeded","authEmailQuota"],
])("%s gets an actionable safe reason",(code,key)=>{
 const error={code,message:"sensitive context"};expect(staffErrorKey(error)).toBe(key);expect(safeAuthErrorCode(error)).toBe(code);
});
test("unknown errors do not leak their code, message or custom data",()=>{
 const error={code:"sensitive-value",message:"request URL with secrets",customData:{token:"private"}};
 expect(staffErrorKey(error)).toBe("error");expect(safeAuthErrorCode(error)).toBe("");
});
test("server failures and timeout retain a useful safe explanation",()=>{
 expect(staffErrorKey(new Error("serviceUnavailable"))).toBe("serviceUnavailable");
 expect(staffErrorKey({name:"TimeoutError"})).toBe("authNetwork");
});
