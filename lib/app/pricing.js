import { pilotQuote } from "./pilotBooking.js";
// All money is integer sen. The all-in price is what the learner sees and pays in total: the school's package price
// plus DriveJe's service & secure-payment fee, shown as its own line rather than hidden. The fee is 10% of the package,
// never more than RM150 for the whole course, however the learner pays.
export const SERVICE_FEE_RATE = 0.1;
export const SERVICE_FEE_CAP = 15000;

export const LICENCE_GROUPS = {
  car: ["D", "DA"],
  motorcycle: ["B2", "BFULL"],
};

function allInBreakdown(schoolPrice) {
  const serviceFee = Math.min(Math.round(schoolPrice * SERVICE_FEE_RATE), SERVICE_FEE_CAP);
  return { schoolPrice, serviceFee, total: schoolPrice + serviceFee };
}

// The one price calculation: what a package costs this learner, all-in. Every screen and the server's enrolment use
// it, so the price a learner is shown is the price they pay. `addClass` (they already hold a licence) only applies
// when the school publishes an add-a-class price; `addClass` in the result says whether it did. Paid in full, up front.
export function quote(pkg, { addClass = false } = {}) {
  if (pkg.schemaVersion === 2) {
    const value = pilotQuote(pkg);
    return { schoolPrice: value.totalSen, serviceFee: 0, total: value.totalSen, addClass: false };
  }
  const applied = Boolean(addClass) && pkg.addClassPrice != null;
  return { ...allInBreakdown(applied ? pkg.addClassPrice : pkg.schoolPrice), addClass: applied };
}

export function packagesInGroup(school, group) {
  const classes = LICENCE_GROUPS[group];
  return classes ? school.packages.filter((pkg) => classes.includes(pkg.licenceClass)) : school.packages;
}

export function cheapestPackage(school, licenceClass, addClass = false) {
  return school.packages
    .filter((pkg) => pkg.licenceClass === licenceClass)
    .reduce((best, pkg) => (best && quote(best, { addClass }).total <= quote(pkg, { addClass }).total ? best : pkg), null);
}

// Lowest all-in price among a school's packages in a group, or null when it publishes none.
export function fromPrice(school, group, addClass = false) {
  const totals = packagesInGroup(school, group).map((pkg) => quote(pkg, { addClass }).total);
  return totals.length ? Math.min(...totals) : null;
}

export function formatRinggit(sen) {
  const ringgit = sen / 100;
  return `RM${ringgit.toLocaleString("en-MY", {
    minimumFractionDigits: Number.isInteger(ringgit) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
