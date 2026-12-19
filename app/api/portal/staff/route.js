import { handlePortal, json } from "@/lib/server/portalHttp";
import { requirePortalStaff } from "@/lib/server/portalAuth";

export async function GET(request) {
  return handlePortal(async ({db,auth}) => {
    const actor=await requirePortalStaff(request,{db,auth},"schoolAdmin");
    const [staff,invites]=await Promise.all([
      db.collection(`schools/${actor.schoolId}/staff`).get(),
      db.collection("invites").where("schoolId","==",actor.schoolId).get(),
    ]);
    const inactive=staff.docs.filter(s=>!s.data().active).map(s=>s.id);
    const reassignment=[];
    for(let i=0;i<inactive.length;i+=30) {
      const records=await db.collection("enrolments").where("schoolId","==",actor.schoolId).where("instructorUid","in",inactive.slice(i,i+30)).get();
      records.docs.filter(s=>!["completed","cancelled","declined","lapsed"].includes(s.data().status)).forEach(s=>reassignment.push({id:s.id,name:s.data().learner?.fullName||"",instructorUid:s.data().instructorUid}));
    }
    return json({staff:staff.docs.map(s=>({id:s.id,name:s.data().name,email:s.data().email,role:s.data().role,licenceClasses:s.data().licenceClasses,active:s.data().active})),
      invites:invites.docs.map(s=>({id:s.id,email:s.data().email,role:s.data().role,status:s.data().status,expiresAt:s.data().expiresAt.toDate().toISOString()})),reassignment});
  });
}
