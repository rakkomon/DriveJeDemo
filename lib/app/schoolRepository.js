import "server-only";
import { collection, doc, getDoc, getDocs, getFirestore, query, where } from "firebase/firestore/lite";
import { unstable_cache } from "next/cache";
import { firebaseApp } from "@/lib/firebase/client";
import { DEMO_SCHOOLS, PILOT_BOOKING } from "@/lib/launchDate";
import { DEMO_SCHOOLS_LIST, findDemoSchool } from "./demoSchools";

// Reads the public school directory from Firestore on the server. Schools are public-read under firestore.rules, so
// no Admin credentials are needed here. Cached for 5 minutes and tagged "schools", so /admin edits can refresh it
// immediately with revalidateTag("schools").
const db = getFirestore(firebaseApp);

async function fromDoc(snapshot) {
  const { updatedAt, ...data } = snapshot.data();
  let pilotPackages = [];
  if (PILOT_BOOKING && data.listed !== false && data.partnerStatus === "partner") {
    const versions = await getDocs(query(collection(db, "schools", snapshot.id, "packageVersions"), where("published", "==", true)));
    const latest = new Map();
    for (const row of versions.docs) {
      const value=row.data(), current=latest.get(value.packageId);
      const stamp=value.publishedAt?.toMillis?.() || 0;
      if(!current || stamp>current.stamp || stamp===current.stamp&&row.id>current.row.id) latest.set(value.packageId,{row,stamp});
    }
    pilotPackages = [...latest.values()].map(({row}) => {
      const value=row.data();
      const fields=['schemaVersion','schoolId','packageId','name','licenceClass','transmission','baseSen','practicalHours','untilPass','timeToComplete','vehicle','stages','variants','consentVersion','pricingPolicy','serviceFeeSen','sstBasisPoints','published'];
      return {...Object.fromEntries(fields.filter(key=>value[key]!==undefined).map(key=>[key,value[key]])),id:value.packageId,packageVersionId:row.id,inclusions:[]};
    });
  }
  return {
    packages: [],
    perks: [],
    sources: [],
    photos: [],
    hours: null,
    instructors: [],
    priceNotes: { sstIncluded: false, jpjFeesIncluded: false },
    ...data,
    id: snapshot.id,
    ...(PILOT_BOOKING ? { packages: pilotPackages } : {}),
  };
}

export const getSchools = unstable_cache(
  async () => {
    // This deployment never serves the learner directory. Avoid hidden-route
    // build-time reads; site mode keeps the existing data path.
    if (process.env.APP_MODE === "portal") return [];
    // The booking demo shows only the fictional schools, never the real directory.
    if (DEMO_SCHOOLS) return DEMO_SCHOOLS_LIST;
    const snapshot = await getDocs(collection(db, "schools"));
    // Unlisted schools (the portal's demo school) never appear on the public site.
    return (await Promise.all(snapshot.docs.map(fromDoc)))
      .filter((school) => school.listed !== false)
      .sort((a, b) => a.name.localeCompare(b.name));
  },
  ["schools"],
  { revalidate: 300, tags: ["schools"] }
);

export const getSchool = unstable_cache(
  async (id) => {
    if (process.env.APP_MODE === "portal") return null;
    if (DEMO_SCHOOLS) return findDemoSchool(id);
    const snapshot = await getDoc(doc(db, "schools", id));
    const school = snapshot.exists() ? await fromDoc(snapshot) : null;
    return school && school.listed !== false ? school : null;
  },
  ["school"],
  { revalidate: 300, tags: ["schools"] }
);

// Public DriveJe reviews for a school, newest first.
export const getReviews = unstable_cache(
  async (schoolId) => {
    if (process.env.APP_MODE === "portal" || DEMO_SCHOOLS) return [];
    const snapshot = await getDocs(query(collection(db, "reviews"), where("schoolId", "==", schoolId)));
    return snapshot.docs
      .map((review) => {
        const { createdAt, ...data } = review.data();
        return { id: review.id, ...data, createdAt: createdAt ? { seconds: createdAt.seconds } : null };
      })
      .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  },
  ["reviews"],
  { revalidate: 60, tags: ["reviews"] }
);
