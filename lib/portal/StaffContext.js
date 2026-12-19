"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { browserLocalPersistence, connectAuthEmulator, getAuth, GoogleAuthProvider, isSignInWithEmailLink, onIdTokenChanged, sendSignInLinkToEmail, setPersistence, signInWithEmailLink, signInWithPopup, signOut } from "firebase/auth";
import { connectFirestoreEmulator, doc, getFirestore, onSnapshot } from "firebase/firestore";
import { firebaseApp } from "@/lib/firebase/client";
import { interpolate, useSiteLanguage } from "@/lib/SiteLanguageContext";
import { staffCopy } from "./staffCopy";
import { safePortalNext } from "./staffNavigation";
import { safeAuthErrorCode,staffErrorKey } from "./authErrors";
import { portalFetch } from "./apiClient";

const StaffContext=createContext(null);
const EMAIL_KEY="driveje.portal.email";
let configured=false;
function services() {
  const auth=getAuth(firebaseApp),db=getFirestore(firebaseApp);
  if(!configured && (process.env.NEXT_PUBLIC_FIREBASE_TARGET || "emulator") === "emulator") {
    if(!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.startsWith("demo-"))throw new Error("Emulator mode requires a synthetic project ID");
    if(!auth.emulatorConfig)connectAuthEmulator(auth,`http://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099"}`,{disableWarnings:true});
    const [host,port]=(process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST||"127.0.0.1:8080").split(":");
    connectFirestoreEmulator(db,host,Number(port));
  }
  configured=true;return {auth,db};
}
export function useStaffCopy() {
  const {language,setLanguage,toggleLanguage}=useSiteLanguage();
  return {language,setLanguage,toggleLanguage,t:(key,variables={})=>interpolate(staffCopy[language]?.[key] || staffCopy[language].error,variables)};
}
export function StaffProvider({children}) {
  const [state,setState]=useState({status:"loading",user:null,member:null});
  const sequence=useRef(0);
  const configReady=Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  async function callApi(path,{method="POST",body,user=state.user,idempotencyKey}={}) {
    if(!path.startsWith("/api/portal/") && path!=="/api/invites/accept") throw new Error("forbidden");
    const token=await user?.getIdToken();if(!token) throw new Error("signInRequired");
    let selected;try{selected=sessionStorage.getItem("driveje.portal.school."+user.uid);}catch{}
    if(state.user?.uid===user.uid&&state.member?.schoolId)selected=state.member.schoolId;
    const contextHeaders=selected?{"X-Portal-School":selected,...(state.user?.uid===user.uid&&state.member?.schoolId===selected?{"X-Portal-Version":String(state.member.authVersion)}:{})}:{};
    const response=await portalFetch(path,{method,cache:"no-store",headers:{...contextHeaders,Authorization:`Bearer ${token}`,"Content-Type":"application/json",...(idempotencyKey?{"Idempotency-Key":idempotencyKey}:{})},...(method!=="GET"?{body:JSON.stringify(body||{})}:{})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.error||"serviceUnavailable");
    if(path==="/api/portal/session"&&method==="GET")try{sessionStorage.setItem("driveje.portal.school."+user.uid,data.schoolId);}catch{}
    return data;
  }
  useEffect(()=>{
    if(!configReady){setState({status:"unconfigured",user:null,member:null});return;}
    let unsubscribe=()=>{},live=true;
    try {
      const {auth}=services();
      setPersistence(auth,browserLocalPersistence).then(()=>{
        if(!live)return;
        unsubscribe=onIdTokenChanged(auth,async user=>{
          const id=++sequence.current;
          if(!user){setState({status:"signedOut",user:null,member:null});return;}
          try {
            let member;
            try {member=await callApi("/api/portal/session",{method:"GET",user});}
            catch(error){
              if(!["notSchoolStaff","membershipChanged"].includes(error.message))throw error;
              await callApi("/api/portal/session",{body:{},user});
              await user.getIdToken(true);
              member=await callApi("/api/portal/session",{method:"GET",user});
            }
            if(live&&id===sequence.current)setState({status:"signedIn",user,member});
          } catch(error) {
            if(live&&id===sequence.current)setState({status:["notSchoolStaff","membershipChanged","verifiedEmailRequired","schoolUnavailable"].includes(error.message)?"notStaff":"error",user,member:null,errorKey:staffErrorKey(error),errorCode:safeAuthErrorCode(error)});
          }
        });
      }).catch(error=>live&&setState({status:"error",user:null,member:null,errorKey:staffErrorKey(error),errorCode:safeAuthErrorCode(error)}));
    } catch(error) {setState({status:"unconfigured",user:null,member:null,errorKey:staffErrorKey(error),errorCode:safeAuthErrorCode(error)});}
    return ()=>{live=false;sequence.current++;unsubscribe();};
  },[configReady]);
  useEffect(()=>{
    if(state.status!=="signedIn")return;
    const {db,auth}=services();
    const ref=doc(db,"schools",state.member.schoolId,"staff",state.user.uid);
    return onSnapshot(ref,snapshot=>{if(!snapshot.exists()||!snapshot.data().active||snapshot.data().authVersion!==state.member.authVersion)window.location.assign("/portal");},error=>{
      if(error.code==="permission-denied")window.location.assign("/portal");
    });
  },[state.status,state.member?.schoolId,state.user?.uid]);
  async function refreshMembership(){
    const user=services().auth.currentUser;
    await callApi("/api/portal/session",{body:{},user});
    await user.getIdToken(true);
    const member=await callApi("/api/portal/session",{method:"GET",user});
    setState({status:"signedIn",user,member});return member;
  }
  const value={...state,configReady,callApi,refreshMembership,
    switchSchool(schoolId){if(!state.member?.schools?.some(s=>s.schoolId===schoolId))return;try{sessionStorage.setItem("driveje.portal.school."+state.user.uid,schoolId);}catch{return;}window.location.assign("/portal");},
    async google(){await signInWithPopup(services().auth,new GoogleAuthProvider());},
    async sendLink(email,next){
      await sendSignInLinkToEmail(services().auth,email,{url:`${window.location.origin}/portal/sign-in/finish?next=${encodeURIComponent(safePortalNext(next))}`,handleCodeInApp:true});
      try{localStorage.setItem(EMAIL_KEY,email);}catch{}
    },
    rememberedEmail(){try{return localStorage.getItem(EMAIL_KEY)||"";}catch{return "";}},
    isEmailLink(url){return isSignInWithEmailLink(services().auth,url);},
    async finishLink(email,url){await signInWithEmailLink(services().auth,email,url);try{localStorage.removeItem(EMAIL_KEY);}catch{}},
    async signOut(){await signOut(services().auth);},
  };
  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>;
}
export function useStaff(){return useContext(StaffContext);}
export const StaffContextProvider=StaffContext.Provider;
