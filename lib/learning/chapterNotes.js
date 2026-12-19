import { chapterPreviews } from "./chapterPreviews";

// Server-only assembly. The route sends this notes projection, never the old bank.
const english = [
  [
    ["Eligibility and licence classes", "Your licence must cover the class of vehicle you drive. Check eligibility and application requirements before starting training."],
    ["Purpose and supervision of an LDL", "An LDL allows you to learn before the practical test. Car training requires supervision by a driving institute instructor."],
    ["Learner licence duration", "An LDL can be renewed for 3 or 6 months, up to a total of 2 years from its first issue date."],
    ["PDL and CDL", "Distinguish a learner licence, the probationary licence after passing the test, and a competent licence. Conversion to a CDL requires an application and compliance with the relevant conditions."],
    ["Foreign licences and drivers with disabilities", "Foreign licences are subject to recognition and relevant conditions. Applications by drivers with disabilities involve medical eligibility assessment; follow the appropriate official process."],
    ["Signs and traffic lights", "Obey signs even when the road looks clear. Stop before the line at a STOP sign or red light. Check conditions before moving on green."],
    ["Vehicle limits", "Check your vehicle’s height and total weight. Do not enter if either exceeds the signed limit; choose a suitable alternative route."],
    ["Types of signs and road markings", "Recognise warning, regulatory, guide and temporary signs. Traffic lights, lines and road arrows also tell drivers how to act."],
    ["Hazards", "Hazards can arise from the road layout or other road users’ movements. Detect changing conditions and take safe action before a risk becomes a collision."],
    ["KEJARA", "KEJARA promotes driver discipline and reduces repeat offences. Understand your safety responsibilities; refer to JPJ for current points and enforcement details."],
  ],
  [
    ["Foundations of driver ethics", "Safe driving combines knowledge (cognitive), driving skills (psychomotor) and positive values (affective). Knowing the rules is not enough: apply them calmly, patiently, with discipline and consideration."],
    ["Integrity, influence and corruption", "Handle licensing honestly and transparently. Never offer rewards to guarantee a pass or use connections to pressure those managing the process. Recognise the six forms discussed in the chapter: transactive, extortive, defensive, investive, nepotism and autogenic corruption. Distinguish agreed bribes, threats, payments for protection or approval, payments for future favours, abuse of position for particular interests, and habitual corruption."],
    ["Law and safety", "Follow road rules and understand their purpose: a culture of safe driving. Responsible driving protects you, your vehicle and others. Carelessness can cause injury, death, and loss of time and money."],
    ["Drugs, alcohol and prohibited substances", "The chapter addresses prohibitions during licensing: direct or indirect involvement in drug distribution, drug use, and possessing, selling, distributing or consuming alcohol. There is an exception for medical use prescribed by a registered practitioner. This does not mean every medicine is compatible with safe driving."],
    ["Attendance and appearance", "Attend training and tests at the designated time and place unless the institute gives prior permission. Do not confirm attendance for others, impersonate them or send a substitute. Online system problems do not permit proxy attendance. Dress neatly, appropriately and modestly in line with training and test rules."],
    ["Respect and personal boundaries", "Respect other candidates, instructors and officials. Sexual harassment is not limited to touching: it can include spoken, written, visual, non-verbal or other conduct that causes offence, humiliation or a sense of threat."],
  ],
  [
    ["IPDA", "Identify, Predict, Decide and Act. Defensive driving anticipates hazards and helps prevent collisions, including those caused by other people’s mistakes."],
    ["CITO", "Check mirrors, signal, check blind spots and manoeuvre only when safe. A signal communicates intention; it does not guarantee a safe gap."],
    ["Blind spots", "Mirrors do not show every area around a vehicle. Check blind spots before changing position and look out for smaller road users."],
    ["Following space", "Leave time to react and brake, and enough space to see ahead. Adapt your gap to conditions, not simply the speed of the vehicle in front."],
    ["Overtaking", "Assess distance, visibility, space to return and other road users before overtaking. Do not compete or accelerate when someone passes you."],
    ["Manoeuvring at junctions", "Observe traffic and available space before entering, crossing, turning or joining a road. Plan your route early."],
    ["Preventing collisions", "Scan ahead, to the sides and behind before an emergency develops. Having priority does not replace observation and safe decisions."],
  ],
  [
    ["Urban roads and pedestrians", "Slow down near schools, markets and shopping areas. Watch for people who may cross and obey crossing controls."],
    ["Rural roads and motorcycles", "Rural roads may have sharp bends, hills, uneven surfaces and animals crossing. Check for motorcycles around you before changing direction."],
    ["Tolls and highways", "Choose your lane early, slow down near tolls and use CITO. Stay alert on highways and stop at a suitable rest area if sleepy."],
    ["Tunnels", "Switch on your lights, keep a safe gap and obey signs because visibility in tunnels is more limited."],
    ["Night driving", "Check your lights, adapt speed to visibility and avoid dazzling others. Bright or reflective clothing helps motorcyclists be seen."],
    ["Rain, fog and wind", "Weather can reduce visibility and grip. Slow down, increase safe space and watch for crosswind warnings. Choose an alternative route when the road is flooded."],
    ["Breakdowns and emergencies", "Prioritise vehicle control and a safe stopping place. Warn other road users and call for help; do not repair a vehicle in moving traffic."],
  ],
  [
    ["Fuel and energy", "Identify your vehicle’s energy source, check supplies before travelling and use the fuel or charger specified in its manual."],
    ["Motorcycles", "Check tyres, brakes, lights and the chain. Electric motorcycles require the manufacturer’s specified charging procedure."],
    ["Lubricants and hydraulics", "Engine oil reduces friction; gear oil and hydraulic fluids have other functions. Check levels and service the vehicle according to its manual."],
    ["Cooling and windscreen washing", "The cooling system controls engine temperature. The windscreen washer reservoir supports visibility; the two have different functions."],
    ["Electrical systems", "The battery, wiring and lights must work. Lights help you see, communicate your intentions and make the vehicle visible."],
    ["Tyres, wipers and hoses", "Check tyre pressure and condition, wiper effectiveness, hoses and belts. Repair worn or leaking components rather than waiting for failure."],
    ["Regular maintenance", "Maintenance supports safety, reliability and vehicle life. Follow a schedule suitable for the model and its operating conditions."],
  ],
  [
    ["Rider protection", "Wear a correctly fitting helmet with its strap securely fastened. Suitable footwear protects your feet and provides grip; gloves protect your hands and improve grip."],
    ["Seat belts and head restraints", "Fasten seat belts before moving, including in the rear seats. Adjust head restraints to support protection of the head and neck."],
    ["Child safety", "Use a suitable child safety seat following the manufacturer’s instructions. Rear-door child locks prevent opening from inside; they do not replace a child restraint."],
    ["ABS", "ABS helps prevent wheels locking during braking and supports steering control. It does not guarantee a shorter stopping distance in every condition."],
    ["Airbags", "Airbags provide additional protection alongside seat belts. They do not replace seat belts or safe occupant positioning."],
    ["Safety at an incident", "After a collision, avoid further danger to yourself and others. Give warnings and move a vehicle only when it is safe to do so."],
    ["Help and information", "Get emergency assistance when needed. Record details of the people involved and witnesses, document the incident when safe, and notify the relevant parties."],
  ],
];

export function getChapterNotes(moduleId) {
  const content = chapterPreviews[moduleId];
  if (!content) return null;
  const number = Number(moduleId.slice(-2));
  if (content.lessons.length !== english[number - 1].length) throw new Error(`Note translation mismatch: ${moduleId}`);
  return {
    lessons: content.lessons.map((lesson, index) => ({ id: `${moduleId}-${index + 1}`, title: { bm: lesson.title, en: english[number - 1][index][0] }, body: { bm: lesson.body, en: english[number - 1][index][1] } })),
    related: number === 1 ? ["a", "b", "c"] : number === 2 ? ["c"] : ["b"],
  };
}
