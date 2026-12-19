// A school-specific record is authoritative, including an inactive record.
// The old root document remains only a default-school pointer and fixture fallback.
export async function readSchoolMembership(reader,db,uid,schoolId){
 const get=ref=>reader===db?ref.get():reader.get(ref);
 const scoped=await get(db.doc('portalMemberships/'+uid+'/schools/'+schoolId));
 if(scoped.exists)return scoped.data();
 const primary=(await get(db.doc('portalMemberships/'+uid))).data();
 return primary?.schoolId===schoolId?primary:null;
}
