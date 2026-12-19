// Shared public validation. The server always reloads the published version.
export const DECLINE_REASONS = ["capacity_unavailable", "class_unavailable", "eligibility_not_met", "learner_withdrew", "duplicate_request", "other"];

export function selectPackageVariant(pkg, facts, now = new Date()) {
  if (!pkg.variants?.length) return { ...pkg, variantCondition: null };
  if (typeof facts?.hasMyKad !== 'boolean' || !Array.isArray(facts.licencesHeld)) throw new Error('eligibilityRequired');
  let condition = null;
  if (pkg.licenceClass === 'B2' && !facts.hasMyKad) condition = 'learnerHasNoMyKad';
  if (pkg.licenceClass === 'BFULL' && facts.licencesHeld.includes('B2')) {
    const issued = new Date(facts.b2IssuedOn);
    const malaysiaDate=new Date(+now+8*3600000).toISOString().slice(0,10);
    if (!facts.b2IssuedOn || !Number.isFinite(+issued) || issued.toISOString().slice(0,10)!==facts.b2IssuedOn || facts.b2IssuedOn>malaysiaDate) throw new Error('eligibilityRequired');
    const anniversary = new Date(issued); anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 10);
    if (anniversary.toISOString().slice(0,10)>malaysiaDate) condition = 'holdsB2UnderTenYears';
  }
  const selected = pkg.variants.find(v => v.condition === condition);
  return { ...pkg, ...(selected ? { baseSen: selected.baseSen, stages: selected.stages } : {}), variantCondition: selected?.condition || null };
}

export function pilotQuote(version) {
  if (version?.schemaVersion !== 2 || version.pricingPolicy !== "metro-pilot-v1" ||
      !Number.isSafeInteger(version.baseSen) || version.baseSen <= 0 || version.baseSen > 100000000 ||
      version.sstBasisPoints !== 800 || version.serviceFeeSen !== 0) {
    throw new Error("packageUnavailable");
  }
  const taxSen = Math.floor((version.baseSen * 800 + 5000) / 10000);
  const totalSen = version.baseSen + taxSen;
  const stages = version.stages;
  if (!Array.isArray(stages) || stages.length < 2 || stages.length > 4 ||
      new Set(stages.map(stage => stage.id)).size !== stages.length ||
      stages.some(stage => !/^[A-Za-z0-9_-]{1,64}$/.test(stage.id) ||
        !Number.isSafeInteger(stage.amountSen) || stage.amountSen <= 0 ||
        typeof stage.trigger !== "string" || !stage.trigger.trim() || stage.trigger.length > 120 || stage.trigger.includes("TO_CONFIRM")) ||
      stages.reduce((sum, stage) => sum + stage.amountSen, 0) !== totalSen) {
    throw new Error("packageUnavailable");
  }
  return { pricingPolicy: "metro-pilot-v1", currency: "MYR", baseSen: version.baseSen,
    sstBasisPoints: 800, taxSen, serviceFeeSen: 0, totalSen,
    stages: stages.map(({ id, amountSen, trigger }) => ({ id, amountSen, trigger })) };
}
