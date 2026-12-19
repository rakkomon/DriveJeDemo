import {missingValues,validateSetup} from './commands/setup.js';
export function metroImportPlan(raw, operation='subang') {
  const normalized=missingValues(raw), input=normalized.value, plan=[];
  plan.push({kind:'onboarding',id:'metro-form',data:input});
  for(const campus of input.locations.filter(location=>location.id===operation)) {
    plan.push({kind:'profile',id:'school',data:{name:campus.name,address:campus.address,ownCircuit:campus.ownCircuit,testCentre:null,active:true}});
    plan.push({kind:'hours',id:'school',data:{weekly:campus.openingHours,closures:[],holidayPolicy:campus.publicHolidays,lessonMinutes:input.lessons.sessionLength}});
    for(const pkg of input.packages) {
      const packageId=pkg.id;
      plan.push({kind:'packageVersions',id:`${packageId}-v1`,data:{packageId,name:pkg.name,
        licenceClass:pkg.licenceClass==='B'?'BFULL':pkg.licenceClass,transmission:pkg.transmission,baseSen:pkg.priceBeforeSstSen,
        practicalHours:pkg.practicalHours,untilPass:pkg.untilPass,timeToComplete:pkg.timeToComplete,vehicle:pkg.vehicle,
        stages:pkg.paymentStages,variants:pkg.priceVariants.map(v=>({condition:v.condition,baseSen:v.priceBeforeSstSen,stages:null})),consentVersion:null,published:false}});
    }
  }
  for(const entry of plan) validateSetup(entry.kind,entry.data);
  return {plan,missingFields:normalized.missing};
}
