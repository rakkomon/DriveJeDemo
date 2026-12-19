export const sectionCatalog = [
  { id: "a", section: "A", count: 25, title: { bm: "Tanda, Lampu Isyarat & Garisan Jalan", en: "Signs, Signals & Road Markings" }, description: { bm: "Kenali tanda dan pilih tindakan yang betul.", en: "Recognise road signs and choose the right action." } },
  { id: "b", section: "B", count: 25, title: { bm: "Pemanduan Selamat & Situasi Jalan Raya", en: "Safe Driving & Road Situations" }, description: { bm: "Buat keputusan selamat dalam situasi jalan raya.", en: "Make safe decisions in everyday road situations." } },
  { id: "c", section: "C", count: 25, title: { bm: "Lesen, KEJARA & Etika Pemandu", en: "Licensing, KEJARA & Driver Conduct" }, description: { bm: "Fahami lesen, tanggungjawab dan sistem KEJARA.", en: "Understand licensing, responsibilities and KEJARA." } },
];

const labels = {
  "A.prohibitory": ["Tanda larangan", "Prohibitory signs"], "A.speed": ["Had laju", "Speed signs"],
  "A.mandatory": ["Tanda mandatori", "Mandatory signs"], "A.priority": ["Keutamaan laluan", "Priority signs"],
  "A.warning": ["Tanda amaran", "Warning signs"], "A.temporary": ["Tanda sementara", "Temporary signs"],
  "A.lights": ["Lampu isyarat", "Traffic lights"], "A.markings": ["Garisan jalan", "Road markings"],
  "A.categories": ["Jenis tanda", "Sign categories"], "B.defensive": ["Pemanduan berhemah", "Defensive driving"],
  "B.following": ["Jarak mengekori", "Following distance"], "B.overtaking": ["Memotong", "Overtaking"],
  "B.vulnerable": ["Pejalan kaki & penunggang", "Pedestrians & riders"], "B.conditions": ["Cuaca & keadaan jalan", "Weather & road conditions"],
  "B.highway": ["Lebuh raya & terowong", "Highways & tunnels"], "B.emergency": ["Kecemasan", "Emergencies"],
  "B.equipment": ["Peralatan keselamatan", "Safety equipment"], "C.classes": ["Kelas & umur", "Classes & ages"],
  "C.ldl": ["Lesen belajar", "Learner licences"], "C.stages": ["Peringkat lesen", "Licence stages"],
  "C.types": ["Jenis lesen", "Licence types"], "C.eligibility": ["Kelayakan", "Eligibility"],
  "C.test": ["Ujian teori", "Theory test"], "C.kejara": ["Sistem KEJARA", "KEJARA system"],
  "C.ethics": ["Etika pemandu", "Driver conduct"],
};
export const topicLabels = Object.fromEntries(Object.entries(labels).map(([key, [bm, en]]) => [key, { bm, en }]));
