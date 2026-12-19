// Week-2 foundation. Lesson commands in week 4 must read these configuration
// revisions and reserve all resource-day guards in the same transaction.
export function overlaps(a,b) {return Date.parse(a.start)<Date.parse(b.end)&&Date.parse(b.start)<Date.parse(a.end);}
export function schedulingBlock({start,end,hours,vehicle,availability}) {
  const a=new Date(start),b=new Date(end);
  if(!Number.isFinite(+a)||!Number.isFinite(+b)||b<=a||b-a>8*3600000)return 'invalidInterval';
  if(!vehicle?.active)return 'vehicleUnavailable';
  if(!hours?.holidayPolicy || !hours?.lessonMinutes)return 'needsMetroAnswer';
  const local=d=>new Date(+d+8*3600000).toISOString();
  const day=local(a).slice(0,10),endDay=local(b).slice(0,10);
  const weekday=['sun','mon','tue','wed','thu','fri','sat'][new Date(local(a)).getUTCDay()];
  const span=hours.weekly?.[weekday];
  if(day!==endDay||hours.closures.includes(day)||!span||local(a).slice(11,16)<span[0]||local(b).slice(11,16)>span[1])return 'outsideHours';
  if(!availability?.intervals?.some(i=>Date.parse(i.start)<=+a&&Date.parse(i.end)>=+b)||availability.blocks.some(i=>overlaps(i,{start,end})))return 'instructorUnavailable';
  return null;
}
