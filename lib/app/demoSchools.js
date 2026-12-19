// Fictional schools for the booking demo (DEMO_SCHOOLS in lib/launchDate.js), shown while DriveJe has no partner
// schools yet. None of these is a real school: names say "Demo", addresses are only the town, there is no phone or
// website, and the photos are CC0 stock (no real driving school appears in them). Prices are invented but in line with
// what Selangor/KL schools publish (docs/research/school-pricing-2026-10.md), in sen, before DriveJe's fee (10%, max RM150).
// `google` only drives sorting and matching; every screen labels it a sample rating, never a Google one.

function pkg(id, licenceClass, name, ringgit, addClass, inclusions) {
  return {
    id,
    licenceClass,
    name,
    schoolPrice: ringgit * 100,
    addClassPrice: addClass * 100,
    inclusions,
  };
}

// Every demo school offers all four licence classes, each as a Basic and a Premium package.
function packages({ d, da, b2, bfull }) {
  return [
    pkg("d-basic", "D", "Basic", d, Math.round(d * 0.82), [{ key: "hours", value: 16 }]),
    pkg("d-premium", "D", "Premium", d + 650, Math.round((d + 650) * 0.82), [{ key: "hours", value: 24 }, { key: "unlimitedRetest" }]),
    pkg("da-basic", "DA", "Basic", da, Math.round(da * 0.82), [{ key: "hours", value: 16 }]),
    pkg("da-premium", "DA", "Premium", da + 650, Math.round((da + 650) * 0.82), [{ key: "hours", value: 24 }, { key: "unlimitedRetest" }]),
    pkg("b2-basic", "B2", "Basic", b2, Math.round(b2 * 0.82), [{ key: "hours", value: 6 }, { key: "helmetRental" }]),
    pkg("b2-premium", "B2", "Premium", b2 + 220, Math.round((b2 + 220) * 0.82), [{ key: "hours", value: 10 }, { key: "helmetRental" }, { key: "unlimitedRetest" }]),
    pkg("bfull-basic", "BFULL", "Basic", bfull, Math.round(bfull * 0.82), [{ key: "hours", value: 10 }, { key: "helmetRental" }]),
    pkg("bfull-premium", "BFULL", "Premium", bfull + 350, Math.round((bfull + 350) * 0.82), [{ key: "hours", value: 16 }, { key: "helmetRental" }, { key: "unlimitedRetest" }]),
  ];
}

function photos(id, list) {
  return list.map(([width, height, sourceUrl], index) => ({ src: `/schools/demo/${id}/${index + 1}.jpg`, width, height, sourceUrl }));
}

const WEEKDAYS_AND_SATURDAY = (open, close, saturdayClose) => ({
  days: { 1: [open, close], 2: [open, close], 3: [open, close], 4: [open, close], 5: [open, close], 6: [open, saturdayClose] },
  closedOnPublicHolidays: true,
});

const EVERY_DAY = (open, close) => ({
  days: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((day) => [day, [open, close]])),
});

const DEMO = [
  {
    id: "demo-shah-alam",
    name: "Demo Driving Academy Shah Alam",
    area: "Shah Alam",
    coords: [3.0733, 101.5185],
    google: { rating: 4.7, count: 214 },
    prices: { d: 1850, da: 1950, b2: 520, bfull: 1150 },
    perks: [{ key: "freeTransport" }, { key: "paInsurance" }],
    hours: WEEKDAYS_AND_SATURDAY("08:00", "18:00", "14:00"),
    instructors: [
      { name: "Aisyah", licenceClasses: ["D", "DA"] },
      { name: "Ravi", licenceClasses: ["D", "B2", "BFULL"] },
      { name: "Mei Ling", licenceClasses: ["DA"] },
    ],
    photos: [
      [960, 640, "https://stocksnap.io/photo/people-man-B6JKY2BT1U"],
      [1600, 1066, "https://wordpress.org/photos/photo/39645e3150/"],
      [960, 640, "https://stocksnap.io/photo/empty-parking-LKVUC5TKCU"],
    ],
  },
  {
    id: "demo-puchong",
    name: "Demo Driving Centre Puchong",
    area: "Puchong",
    coords: [3.025, 101.6168],
    google: { rating: 4.5, count: 388 },
    prices: { d: 1720, da: 1820, b2: 480, bfull: 1080 },
    perks: [{ key: "freeFood" }, { key: "validity", value: 12 }],
    hours: EVERY_DAY("07:30", "19:00"),
    instructors: [
      { name: "Hafiz", licenceClasses: ["D", "DA"] },
      { name: "Kavitha", licenceClasses: ["D"] },
      { name: "Daniel", licenceClasses: ["B2", "BFULL"] },
    ],
    photos: [
      [1024, 615, "https://www.rawpixel.com/image/3296466/free-photo-image-parking-lot-asphalt-bmw"],
      [1024, 683, "https://www.rawpixel.com/image/3336816/free-photo-image-driving-car-automobile"],
      [1600, 900, "https://wordpress.org/photos/photo/19868f0bf9/"],
    ],
  },
  {
    id: "demo-kuala-lumpur",
    name: "Demo Driving Institute Kuala Lumpur",
    area: "Kuala Lumpur",
    coords: [3.139, 101.6869],
    google: { rating: 4.4, count: 562 },
    prices: { d: 2150, da: 2250, b2: 600, bfull: 1290 },
    perks: [{ key: "paInsurance" }, { key: "validity", value: 9 }],
    hours: WEEKDAYS_AND_SATURDAY("09:00", "20:00", "17:00"),
    instructors: [
      { name: "Siti", licenceClasses: ["D", "DA"] },
      { name: "Jason", licenceClasses: ["DA"] },
      { name: "Arjun", licenceClasses: ["B2", "BFULL"] },
      { name: "Nurul", licenceClasses: ["D"] },
    ],
    photos: [
      [1600, 1200, "https://wordpress.org/photos/photo/38569d73b1/"],
      [1024, 683, "https://www.rawpixel.com/image/3300530/free-photo-image-background-cars-asphalt-auto"],
      [1024, 683, "https://www.rawpixel.com/image/5924914/photo-image-public-domain-table-room"],
    ],
  },
  {
    id: "demo-klang",
    name: "Demo Driving School Klang",
    area: "Klang",
    coords: [3.0449, 101.4456],
    google: { rating: 4.6, count: 147 },
    prices: { d: 1680, da: 1780, b2: 450, bfull: 1020 },
    perks: [{ key: "freeTransport" }, { key: "freeFood" }],
    hours: EVERY_DAY("08:00", "18:30"),
    instructors: [
      { name: "Faizal", licenceClasses: ["D", "DA", "B2"] },
      { name: "Priya", licenceClasses: ["D", "DA"] },
      { name: "Wei Jie", licenceClasses: ["BFULL"] },
    ],
    photos: [
      [1024, 651, "https://www.rawpixel.com/image/5903648/photo-image-lights-public-domain-red"],
      [1024, 682, "https://www.rawpixel.com/image/6027751/black-car-key-free-public-domain-cc0-photo"],
      [1600, 1066, "https://wordpress.org/photos/photo/551677d17b/"],
    ],
  },
  {
    id: "demo-semenyih",
    name: "Demo Driving Academy Semenyih",
    area: "Semenyih",
    coords: [2.952, 101.843],
    google: { rating: 4.8, count: 96 },
    prices: { d: 1600, da: 1700, b2: 430, bfull: 980 },
    perks: [{ key: "freeTransport" }, { key: "paInsurance" }, { key: "validity", value: 12 }],
    hours: WEEKDAYS_AND_SATURDAY("08:00", "17:30", "13:00"),
    instructors: [
      { name: "Azman", licenceClasses: ["D", "DA"] },
      { name: "Lakshmi", licenceClasses: ["D"] },
      { name: "Hakim", licenceClasses: ["B2", "BFULL"] },
    ],
    photos: [
      [960, 640, "https://stocksnap.io/photo/road-highway-66X7POV7YQ"],
      [1024, 683, "https://www.rawpixel.com/image/3305718/free-photo-image-people-driving-phone"],
      [960, 640, "https://stocksnap.io/photo/people-man-2AZFE6DBH0"],
    ],
  },
  {
    id: "demo-rawang",
    name: "Demo Driving Centre Rawang",
    area: "Rawang",
    coords: [3.3213, 101.5767],
    google: { rating: 4.3, count: 273 },
    prices: { d: 1750, da: 1850, b2: 490, bfull: 1100 },
    perks: [{ key: "freeFood" }, { key: "paInsurance" }],
    hours: EVERY_DAY("08:00", "18:00"),
    instructors: [
      { name: "Farah", licenceClasses: ["D", "DA"] },
      { name: "Kumar", licenceClasses: ["D", "B2"] },
      { name: "Chong", licenceClasses: ["BFULL"] },
    ],
    photos: [
      [960, 640, "https://stocksnap.io/photo/highway-road-AOEI2XN99G"],
      [1024, 683, "https://www.rawpixel.com/image/3283907/free-photo-image-car-automobile-driving"],
      [960, 611, "https://stocksnap.io/photo/motorbike-motorcycle-6F4302CB15"],
    ],
  },
];

export const DEMO_SCHOOLS_LIST = DEMO.map(({ prices, photos: photoList, ...school }) => ({
  ...school,
  demo: true,
  address: school.area === "Kuala Lumpur" ? "Kuala Lumpur" : `${school.area}, Selangor`,
  phone: null,
  website: null,
  packages: packages(prices),
  photos: photos(school.id, photoList),
  sources: [],
  priceNotes: { sstIncluded: true, jpjFeesIncluded: false },
  listed: true,
  partnerStatus: "demo",
  paymentsLive: false,
})).sort((a, b) => a.name.localeCompare(b.name));

export function findDemoSchool(id) {
  return DEMO_SCHOOLS_LIST.find((school) => school.id === id) ?? null;
}
