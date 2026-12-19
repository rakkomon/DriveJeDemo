// The 19 Selangor/KL schools from the DriveJe Mastersheet, with only the packages each school publishes on its own
// website (research: docs/research/school-pricing-2026-10.md, checked 5 Oct 2026). This is the seed for Firestore
// (scripts/seed-schools.mjs) and the fixture for tests; the pages read the live data from Firestore.
//
// A school with no published packages has `packages: []` and is listed as quote-only. Prices are the school's own,
// in sen, before DriveJe's fee (10%, max RM150). `addClassPrice` is the school's published price for learners who already hold a
// licence ("Tambah Kelas"). `inclusions`, `perks` and `priceNotes` hold only what the school states.

const CHECKED = "2026-10-05";

function pkg(id, licenceClass, name, ringgit, extra = {}) {
  return {
    id,
    licenceClass,
    name,
    schoolPrice: Math.round(ringgit * 100),
    addClassPrice: extra.addClass == null ? null : Math.round(extra.addClass * 100),
    inclusions: extra.inclusions ?? [],
  };
}

function source(url) {
  return { url, checkedAt: CHECKED };
}


// Photos taken from each school's own website, credited on the school page. They're used with the school's
// permission to be confirmed when pitching (docs/research/school-pricing-2026-10.md); remove any a school declines.
// Schools without a usable photo (stock images, text-heavy ads, no website) show branded placeholder art instead.
const PHOTOS = {
  "akademi-memandu-nilai": [
    { src: "/schools/akademi-memandu-nilai/1.jpg", width: 1600, height: 1200, sourceUrl: "https://www.amnilai.com/643648649_1602701184650084_32500281708222699_n.jpg" },
    { src: "/schools/akademi-memandu-nilai/2.jpg", width: 1600, height: 1200, sourceUrl: "https://www.amnilai.com/651817852_1615422710044598_1467092778820309063_n.jpg" },
    { src: "/schools/akademi-memandu-nilai/3.jpg", width: 1600, height: 900, sourceUrl: "https://images.squarespace-cdn.com/content/v1/6801af042af94b5f68823b88/e07522bf-c40a-4cfc-9de3-28bde8937118/litar.jpg" },
  ],
  "cemerlang": [
    { src: "/schools/cemerlang/1.jpg", width: 470, height: 470, sourceUrl: "https://imcemerlang.com/wp-content/uploads/elementor/thumbs/cemerlang-photo-16-rah3p5qbbnlzi5l3a19phpniz7nkrzz5ukuy4i5w4c.jpg" },
    { src: "/schools/cemerlang/2.jpg", width: 320, height: 320, sourceUrl: "https://imcemerlang.com/wp-content/uploads/elementor/thumbs/cemerlang-photo-17-rah3tfvsmpacz74knilroihkue8buq5ka2ytls3hq8.jpg" },
  ],
  "metro-puchong": [
    { src: "/schools/metro-puchong/1.jpg", width: 1080, height: 540, sourceUrl: "https://metrodriving.com.my/en/wp-content/uploads/2-best-facilities-1.jpg" },
    { src: "/schools/metro-puchong/2.jpg", width: 768, height: 509, sourceUrl: "https://metrodriving.com.my/en/wp-content/uploads/photoshoot-2-crop-768x509.png" },
  ],
  "perfect-driving": [
    { src: "/schools/perfect-driving/1.jpg", width: 1600, height: 542, sourceUrl: "https://perfectdriving.com.my/wp-content/uploads/slider/cache/189af899d7c813ac2b7da9a5de4a395d/ABOUT-US-IMAGE.jpg" },
    { src: "/schools/perfect-driving/2.jpg", width: 1600, height: 1067, sourceUrl: "https://perfectdriving.com.my/wp-content/uploads/slider/cache/dfea6f483704e43760af8568ee4dbf31/PERFECT-min.jpg" },
  ],
  "pmkk": [
    { src: "/schools/pmkk/1.jpg", width: 1600, height: 900, sourceUrl: "https://www.pmkk.im/gallery/website/timeline20201118_155438(0).jpg" },
    { src: "/schools/pmkk/2.jpg", width: 1600, height: 900, sourceUrl: "https://www.pmkk.im/gallery/website/timeline20201118_155257.jpg" },
    { src: "/schools/pmkk/3.jpg", width: 1600, height: 900, sourceUrl: "https://www.pmkk.im/gallery/website/timeline20201118_155401.jpg" },
  ],
  "ps-samy": [
    { src: "/schools/ps-samy/1.jpg", width: 504, height: 360, sourceUrl: "https://pssamy.im/gallery/website/infoKenderaan.jpg" },
    { src: "/schools/ps-samy/2.jpg", width: 504, height: 360, sourceUrl: "https://pssamy.im/gallery/website/infoangkut.jpg" },
    { src: "/schools/ps-samy/3.jpg", width: 504, height: 360, sourceUrl: "https://pssamy.im/gallery/website/infoKantin.jpg" },
  ],
  "rakan-ehsan": [
    { src: "/schools/rakan-ehsan/1.jpg", width: 1600, height: 1063, sourceUrl: "https://www.rakanehsan.my/wp-content/uploads/2020/05/Day-3_0350.jpg" },
    { src: "/schools/rakan-ehsan/2.jpg", width: 1024, height: 680, sourceUrl: "https://www.rakanehsan.my/wp-content/uploads/2017/12/Day-3_0381.png" },
  ],
  "shah-bandar": [
    { src: "/schools/shah-bandar/1.jpg", width: 1080, height: 810, sourceUrl: "https://shahbandar.com.my/wp-content/uploads/2026/09/plmsbkenderaan-10.jpg" },
    { src: "/schools/shah-bandar/2.jpg", width: 1600, height: 1200, sourceUrl: "https://shahbandar.com.my/wp-content/uploads/2026/09/student.jpg" },
    { src: "/schools/shah-bandar/3.jpg", width: 1600, height: 1200, sourceUrl: "https://shahbandar.com.my/wp-content/uploads/2026/09/shah1.jpg" },
  ],
  "surfine-hitech": [
    { src: "/schools/surfine-hitech/1.jpg", width: 1410, height: 654, sourceUrl: "https://www.surfinehitech.com.my/wp-content/uploads/2023/05/slide_2.jpg" },
    { src: "/schools/surfine-hitech/2.jpg", width: 1410, height: 654, sourceUrl: "https://www.surfinehitech.com.my/wp-content/uploads/2023/05/slide_1.jpg" },
  ],
  "westport": [
    { src: "/schools/westport/1.jpg", width: 1600, height: 1067, sourceUrl: "https://www.westportdriving.com.my/wp-content/uploads/2026/01/DSC00493-scaled.jpg" },
  ],
};

// Opening hours only where the school publishes them. Days: 0 = Sunday … 6 = Saturday; times are 24-hour "HH:MM".
const HOURS = {
  "akademi-memandu-nilai": {
    days: { 0: ["07:30", "17:30"], 1: ["07:30", "18:30"], 2: ["07:30", "18:30"], 3: ["07:30", "18:30"], 4: ["07:30", "18:30"], 5: ["07:30", "18:30"], 6: ["07:30", "18:30"] },
    sourceUrl: "https://www.amnilai.com/",
  },
  cemerlang: {
    days: { 0: ["08:30", "18:30"], 1: ["08:30", "18:30"], 2: ["08:30", "18:30"], 3: ["08:30", "18:30"], 4: ["08:30", "18:30"], 5: ["08:30", "18:30"], 6: ["08:30", "18:30"] },
    closedOnPublicHolidays: true,
    sourceUrl: "https://imcemerlang.com/",
  },
};

// Approximate town-centre coordinates, used only to rank "Nearby schools" (not shown as a location).
const AREA_COORDS = {
  "Shah Alam": [3.0733, 101.5185],
  Klang: [3.0449, 101.4456],
  Sepang: [2.816, 101.736],
  Nilai: [2.8203, 101.7987],
  Puchong: [3.025, 101.6168],
  "Kuala Kubu Bharu": [3.564, 101.659],
  Banting: [2.8138, 101.501],
  "Kuala Lumpur": [3.139, 101.6869],
  "Kuala Selangor": [3.34, 101.25],
  Dengkil: [2.861, 101.68],
  Rawang: [3.3213, 101.5767],
  "Sungai Besar": [3.675, 100.986],
  Semenyih: [2.952, 101.843],
};

export const SCHOOLS = [
  {
    id: "shah-bandar",
    name: "Pusat Latihan Memandu Shah Bandar",
    area: "Shah Alam",
    address: "Lot 15776, Jalan Nagasari 36/10, Seksyen 36, 40460 Shah Alam, Selangor",
    google: { rating: 4.3, count: 481 },
    phone: "03-5161 8899",
    website: "https://www.shahbandar.com.my/",
    priceNotes: { sstIncluded: true, jpjFeesIncluded: false },
    packages: [
      pkg("d", "D", "Standard", 1992, { addClass: 1650 }),
      pkg("da", "DA", "Standard", 2100, { addClass: 1725 }),
      pkg("b2", "B2", "Standard", 650, { addClass: 535 }),
      pkg("bfull", "BFULL", "Standard", 1400, { addClass: 1142 }),
    ],
    sources: [source("https://shahbandar.com.my/price-list/")],
  },
  {
    id: "rakan-ehsan",
    name: "Rakan Ehsan Driving Academy",
    area: "Klang",
    address: "Lot 6125, Jalan Hj. Abdul Manan, off Jalan Meru, 41050 Klang, Selangor",
    google: { rating: 4.4, count: 600 },
    phone: "03-3392 1800",
    website: "https://www.rakanehsan.my/",
    packages: [
      pkg("d", "D", "18-hour package", 1849.6, { addClass: 1749.6, inclusions: [{ key: "hours", value: 18 }] }),
      pkg("da", "DA", "18-hour package", 1871.2, { addClass: 1771.2, inclusions: [{ key: "hours", value: 18 }] }),
      pkg("b2", "B2", "Standard", 454.35, { addClass: 371 }),
      pkg("bfull", "BFULL", "Standard", 1098.15, { addClass: 991.8 }),
    ],
    sources: [source("https://www.rakanehsan.my/wp-content/uploads/2026/01/SENARAI-HARGA-LESEN-MEMANDU-2026.png")],
  },
  {
    id: "molek",
    name: "Molek Driving Academy",
    area: "Shah Alam",
    address: "Lot PT2, Persiaran Jubli Perak, Seksyen 17, 40200 Shah Alam, Selangor",
    google: { rating: 3.9, count: 82 },
    phone: "012-796 6960",
    website: "https://www.molekdriving.com/",
    packages: [
      pkg("d-basic", "D", "Basic", 1999),
      pkg("d-vip", "D", "VIP", 3199),
      pkg("da-basic", "DA", "Basic", 1999),
      pkg("da-vip", "DA", "VIP", 3199),
      pkg("b2", "B2", "Standard", 850),
      pkg("bfull", "BFULL", "Standard", 1550),
    ],
    sources: [source("https://www.molekdriving.com/pakej.php")],
  },
  {
    id: "ikmas",
    name: "IKMAS Driving Institute",
    area: "Sepang",
    address: "Dataran IKMAS, Jalan ST1D/10, Bandar Baru Salak Tinggi, 43900 Sepang, Selangor",
    google: { rating: 3.7, count: 177 },
    phone: "010-245 6959",
    website: "https://myikmas.com/",
    packages: [pkg("d", "D", "Standard", 1550), pkg("da", "DA", "Standard", 1650), pkg("b2", "B2", "Standard", 480)],
    sources: [source("https://myikmas.com/")],
  },
  {
    id: "pmkk",
    name: "Pusat Memandu Kenderaan Klang",
    area: "Klang",
    address: "Lot 4344, Batu 8, Jalan Kapar, 42200 Klang, Selangor",
    google: { rating: 3.1, count: 253 },
    phone: "03-3250 3650",
    website: "https://www.pmkk.im/",
    packages: [pkg("d", "D", "Standard", 1250), pkg("da", "DA", "Standard", 1550), pkg("b2", "B2", "Standard", 450)],
    sources: [source("https://www.pmkk.im/")],
  },
  {
    id: "akademi-memandu-nilai",
    name: "Akademi Memandu Nilai",
    area: "Nilai",
    address: "Lot 1460, Batang Benar, Jalan Pajam, 71700 Mukim Setul, Negeri Sembilan",
    google: { rating: 4.5, count: 1400 },
    phone: "06-799 1230",
    website: "https://www.amnilai.com/",
    priceNotes: { sstIncluded: false, jpjFeesIncluded: true, transportExtra: 20000 },
    packages: [
      pkg("d", "D", "Standard", 1520, { addClass: 1420 }),
      pkg("da", "DA", "Standard", 1520, { addClass: 1420 }),
      pkg("b2", "B2", "Standard", 510, { addClass: 460, inclusions: [{ key: "helmetRental" }] }),
      pkg("bfull", "BFULL", "Standard", 800, { addClass: 700 }),
    ],
    sources: [source("https://www.amnilai.com/price-list")],
  },
  {
    id: "perfect-driving",
    name: "Perfect Driving Academy",
    area: "Puchong",
    address: "PT 1186 (Lot 1567), Jalan Istiqamah, Taman Puchong Permai, 47100 Puchong, Selangor",
    google: { rating: 4.6, count: 2667 },
    phone: "03-8068 3838",
    website: "https://perfectdriving.com.my/",
    packages: [
      pkg("d-base", "D", "Base", 2268),
      pkg("d-premium", "D", "Premium", 3240),
      pkg("da-base", "DA", "Base", 2160),
      pkg("da-premium", "DA", "Premium", 3132),
      pkg("b2-base", "B2", "Base", 682.55),
      pkg("b2-premium", "B2", "Premium", 1006.55),
      pkg("bfull-promo", "BFULL", "Promo", 1220.4),
      pkg("bfull-promo-premium", "BFULL", "Promo Premium", 1652.4),
    ],
    sources: [source("https://perfectdriving.com.my/shop/")],
  },
  {
    id: "ps-samy",
    name: "Akademi P.S. Samy",
    area: "Kuala Kubu Bharu",
    address: "Lot 155, Jalan Hamzah, Ampang Pecah, 44000 Kuala Kubu Bharu, Selangor",
    google: { rating: 4.8, count: 4700 },
    phone: "016-261 2413",
    website: "https://pssamy.im/",
    packages: [pkg("d", "D", "Manual", 1600)],
    sources: [source("https://pssamy.im/pakej.php")],
  },

  // Websites that publish what's included but no prices.
  {
    id: "metro-puchong",
    name: "Metro Driving Academy (Puchong)",
    area: "Puchong",
    address: "Lot 3579, Jalan Akademi, Pulau Meranti, 47120 Puchong, Selangor",
    google: { rating: 3.9, count: 395 },
    phone: "03-8061 8989",
    website: "https://metrodriving.com.my/en/",
    perks: [
      { key: "extraHours", value: "16 + 4" },
      { key: "unlimitedRetest" },
      { key: "freeTransport" },
      { key: "freeFood" },
      { key: "paInsurance" },
    ],
    sources: [source("https://metrodriving.com.my/en/")],
  },
  {
    id: "excellence-automotive",
    name: "Excellence Automotive Driving",
    area: "Banting",
    address: "Lot 959, Jalan Seri Cheeding, Kg. Seri Cheeding, 42700 Banting, Selangor",
    google: { rating: 4.8, count: 8435 },
    phone: "03-3191 6888",
    website: "https://www.excellence.com.my/",
    perks: [{ key: "unlimitedRetest" }, { key: "freeTransport" }, { key: "validity", value: 9 }],
    sources: [source("https://www.excellence.com.my/"), source("https://www.excellence.com.my/license-d/")],
  },

  // No packages published online yet.
  {
    id: "surfine-hitech",
    name: "Surfine Hitech",
    area: "Kuala Lumpur",
    address: "Lot 5317, Kampung Nanding, Batu 12¾, Jalan Ulu Langat, 43100 Selangor",
    google: { rating: 4.3, count: 2234 },
    phone: "012-340 7277",
    website: "https://www.surfinehitech.com.my/",
  },
  {
    id: "westport",
    name: "Westport Driving Academy",
    area: "Kuala Selangor",
    address: "Lot 645 & 1126, Jalan Besar Bukit Rotan, 45700 Kuala Selangor, Selangor",
    google: { rating: 4.8, count: 250 },
    phone: "016-222 5118",
    website: "https://www.westportdriving.com.my/",
  },
  {
    id: "cemerlang",
    name: "Pusat Latihan Memandu Cemerlang",
    area: "Dengkil",
    address: "Lot 8660, Jalan Besar Kg. Sungai Buah Luar, 43800 Dengkil, Selangor",
    google: { rating: 3.4, count: 479 },
    phone: "04-658 9900",
    website: "https://imcemerlang.com/",
  },
  {
    id: "harmony-driving-academy",
    name: "Harmony Driving Academy",
    area: "Rawang",
    address: "Lot 2841 & 2842, Batu 17, Kuang, 48050 Rawang, Selangor",
    google: { rating: 4.1, count: 283 },
    phone: "03-6038 1924",
    website: "https://www.facebook.com/HarmonyDrivingAcademy/",
  },
  {
    id: "manducekap-hi-tec",
    name: "Manducekap Hi-Tec",
    area: "Shah Alam",
    address: "Lot 2400, Jalan Mantap 25/126, Seksyen 25, Sri Muda, 40000 Shah Alam, Selangor",
    google: { rating: 2.2, count: 459 },
    phone: "03-5122 4692",
    website: "https://www.facebook.com/manducekap23/",
  },
  {
    id: "institut-memandu-asia",
    name: "Institut Memandu Asia",
    area: "Sungai Besar",
    address: "Lot 10990, Jalan Lama Sungai Limau, 45300 Sungai Besar, Selangor",
    google: { rating: 3.8, count: 72 },
    phone: "016-261 2413",
    website: "https://www.facebook.com/IMAsia1425/",
  },
  {
    id: "persona-presint",
    name: "Persona Presint",
    area: "Dengkil",
    address: "Lot 14271 & 14269, Ampar Tenang, 43900 Mukim Dengkil, Selangor",
    google: { rating: 4.7, count: 298 },
    phone: "016-213 2250",
    website: "https://www.facebook.com/imppsb/",
  },
  {
    id: "megah-wangsa",
    name: "Institut Memandu Megah Wangsa",
    area: "Semenyih",
    address: "Lot 868, Batu 25, Jalan Broga, 43500 Semenyih, Selangor",
    google: { rating: 2.8, count: 144 },
    phone: "03-8761 0423",
    website: null,
  },
  {
    id: "nation-drive-wilayah",
    name: "Nation Drive Wilayah",
    area: "Kuala Lumpur",
    address: "Lot 441 & 442, Jalan Lang Emas, Taman Sri Sinar, 51200 Kuala Lumpur",
    google: { rating: 3.1, count: 593 },
    phone: null,
    website: null,
  },
].map((school) => ({
  packages: [],
  perks: [],
  sources: [],
  priceNotes: { sstIncluded: false, jpjFeesIncluded: false },
  ...school,
  photos: PHOTOS[school.id] ?? [],
  hours: HOURS[school.id] ?? null,
  coords: AREA_COORDS[school.area],
  instructors: [],
  partnerStatus: "pitching",
  paymentsLive: false,
}));

export function findSchool(id) {
  return SCHOOLS.find((school) => school.id === id) ?? null;
}
