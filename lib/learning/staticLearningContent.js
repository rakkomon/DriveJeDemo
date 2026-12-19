import { CONTENT_STATUS } from "./modelContracts";
import { bab2Lessons, bab2Questions, bab2Source } from "./bab2Content";

// Bab 2 contains fact-list-reviewed drafts; remaining chapters are metadata only.
// Publication still requires instructor review and PUBLISHED record status.
export const theoryModules = Object.freeze([
  {
    id: "KPP-G-01",
    chapterNumber: 1,
    officialTitleBM: "Pengenalan Lesen Memandu Malaysia (LMM) dan Tanda Isyarat Lalu Lintas",
    titleEN: "Introduction to Malaysian Driving Licences (LMM) and Traffic Signs",
    descriptionBM: null,
    descriptionEN: "Introduction to Malaysian driving licences and traffic signs.",
    contentStatus: CONTENT_STATUS.AWAITING_SOURCE,
    lessons: [],
    sourceReferences: [],
    version: "1.0.0",
    lastVerifiedAt: null,
  },
  {
    id: "KPP-G-02",
    chapterNumber: 2,
    officialTitleBM: "Kod Etika dan Tatakelakuan Pemandu",
    titleEN: "Driver Ethics and Code of Conduct",
    descriptionBM: "Fahami etika calon memandu. Bahan Bab 2 sedang menunggu semakan pengajar sebelum diterbitkan.",
    descriptionEN: "Understand candidate ethics. Bab 2 material awaits instructor review before publication.",
    contentStatus: CONTENT_STATUS.PARTIAL,
    lessons: bab2Lessons,
    sourceReferences: ["SRC-KPP-G-2025"],
    version: "1.1.0",
    lastVerifiedAt: "2026-09-09",
  },
  {
    id: "KPP-G-03",
    chapterNumber: 3,
    officialTitleBM: "Teori Pemanduan Berhemah",
    titleEN: "Prudent Driving Theory",
    descriptionBM: null,
    descriptionEN: "Learn the principles of prudent driving.",
    contentStatus: CONTENT_STATUS.AWAITING_SOURCE,
    lessons: [],
    sourceReferences: [],
    version: "1.0.0",
    lastVerifiedAt: null,
  },
  {
    id: "KPP-G-04",
    chapterNumber: 4,
    officialTitleBM: "Pemanduan Dalam Pelbagai Keadaan",
    titleEN: "Driving in Different Conditions",
    descriptionBM: null,
    descriptionEN: "Learn about driving in different conditions.",
    contentStatus: CONTENT_STATUS.AWAITING_SOURCE,
    lessons: [],
    sourceReferences: [],
    version: "1.0.0",
    lastVerifiedAt: null,
  },
  {
    id: "KPP-G-05",
    chapterNumber: 5,
    officialTitleBM: "Komponen-Komponen Yang Perlu Diselenggara",
    titleEN: "Vehicle Components Requiring Maintenance",
    descriptionBM: null,
    descriptionEN: "Understand vehicle components that require maintenance.",
    contentStatus: CONTENT_STATUS.AWAITING_SOURCE,
    lessons: [],
    sourceReferences: [],
    version: "1.0.0",
    lastVerifiedAt: null,
  },
  {
    id: "KPP-G-06",
    chapterNumber: 6,
    officialTitleBM: "Peralatan Keselamatan Dan Bantuan Kecemasan",
    titleEN: "Safety Equipment and Emergency Assistance",
    descriptionBM: null,
    descriptionEN: "Learn about safety equipment and emergency assistance.",
    contentStatus: CONTENT_STATUS.AWAITING_SOURCE,
    lessons: [],
    sourceReferences: [],
    version: "1.0.0",
    lastVerifiedAt: null,
  },
]);

// Empty by design. These collections accept only sourced, reviewed records.
export const roadSigns = Object.freeze([]);
export const videos = Object.freeze([]);
export const practiceQuestions = bab2Questions;
export const colourRecognitionActivities = Object.freeze([]);
export const sourceReferences = Object.freeze([bab2Source]);
