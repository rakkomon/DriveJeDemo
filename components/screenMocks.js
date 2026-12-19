import {
  MagnifyingGlassIcon,
  StarIcon,
  CalendarIcon,
  CheckCircleIcon,
  ShieldIcon,
  ClockIcon,
} from "./icons";

function StarRow({ filled = 5, size = "h-2.5 w-2.5" }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <StarIcon
          key={i}
          className={`${size} flex-shrink-0 ${i < filled ? "text-brand-yellow" : "text-neutral-200"}`}
        />
      ))}
    </div>
  );
}

export function HomeMock({ copy }) {
  return (
    <div className="space-y-2 font-mock">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-extrabold text-neutral-800">{copy.greeting}</p>
        <div className="h-5 w-5 flex-shrink-0 rounded-full border border-neutral-300" />
      </div>
      <div className="relative h-20 overflow-hidden rounded-2xl bg-brand-yellow-lighter">
        <div className="absolute inset-0 grid grid-cols-4 grid-rows-3 gap-px opacity-40">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="bg-white/60" />
          ))}
        </div>
        <div className="absolute left-[45%] top-[35%] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-black" />
        <div className="absolute left-[25%] top-[65%] h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-blue" />
        <div className="absolute left-[70%] top-[55%] h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-black" />
      </div>
      <div className="rounded-xl bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 flex-shrink-0 rounded-lg bg-brand-black" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] font-bold text-neutral-700">School A</p>
            <div className="mt-0.5 flex items-center gap-1">
              <StarIcon className="h-3 w-3 flex-shrink-0 text-brand-yellow" />
              <span className="text-[9px] font-bold text-neutral-600">4.8</span>
            </div>
            <p className="mt-0.5 truncate text-[8px] text-neutral-400">Petaling Jaya</p>
          </div>
        </div>
        <div className="mt-1.5 flex items-center justify-between border-t border-neutral-100 pt-1.5">
          <span className="text-[8px] text-neutral-400">{copy.from}</span>
          <span className="text-[10px] font-extrabold text-neutral-800">RM1,450</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white p-2.5 shadow-sm">
          <MagnifyingGlassIcon className="h-4 w-4 text-brand-black" />
          <span className="text-center text-[8px] font-bold text-neutral-700">
            {copy.findSchools}
          </span>
        </div>
        <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white p-2.5 shadow-sm">
          <CalendarIcon className="h-4 w-4 text-brand-black" />
          <span className="text-center text-[8px] font-bold text-neutral-700">
            {copy.bookLesson}
          </span>
        </div>
      </div>
      <div>
        <p className="text-[9px] font-bold text-neutral-600">{copy.featuredSchools}</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <div className="overflow-hidden rounded-xl bg-white shadow-sm">
            <div className="h-7 bg-brand-yellow-lighter" />
            <div className="p-1.5">
              <p className="truncate text-[8px] font-bold text-neutral-700">School B</p>
              <p className="text-[7px] text-neutral-400">RM1,100</p>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl bg-white shadow-sm">
            <div className="h-7 bg-brand-yellow-lighter" />
            <div className="p-1.5">
              <p className="truncate text-[8px] font-bold text-neutral-700">School C</p>
              <p className="text-[7px] text-neutral-400">RM990</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SchoolsListMock({ copy }) {
  const schools = [
    {
      label: "School A",
      badge: copy.popular,
      rating: "4.8",
      reviews: "324",
      area: "Petaling Jaya",
      distance: "2.4 km",
      price: "1,200",
      passRate: "92",
    },
    {
      label: "School B",
      badge: copy.topRated,
      rating: "4.6",
      reviews: "412",
      area: "Kuala Lumpur",
      distance: "3.8 km",
      price: "1,100",
      passRate: "88",
    },
    {
      label: "School C",
      badge: copy.bestPrice,
      rating: "4.4",
      reviews: "187",
      area: "Subang Jaya",
      distance: "5.1 km",
      price: "990",
      passRate: "84",
    },
  ];

  return (
    <div className="space-y-2 font-mock">
      {schools.map((school) => (
        <div key={school.label} className="rounded-xl bg-white p-2 shadow-sm">
          <div className="flex gap-2">
            <div className="h-11 w-11 flex-shrink-0 rounded-lg bg-brand-yellow-lighter" />
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-full bg-brand-yellow-lighter px-1.5 py-0.5 text-[7px] font-bold text-neutral-700">
                {school.badge}
              </span>
              <p className="mt-0.5 truncate text-[10px] font-bold text-neutral-800">{school.label}</p>
              <div className="flex items-center gap-1">
                <StarIcon className="h-2.5 w-2.5 flex-shrink-0 text-brand-yellow" />
                <span className="text-[8px] font-bold text-neutral-600">{school.rating}</span>
                <span className="text-[8px] text-neutral-400">({school.reviews})</span>
              </div>
              <p className="truncate text-[8px] text-neutral-400">
                {school.area} · {school.distance}
              </p>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-[9px] font-extrabold text-neutral-800">RM {school.price}</span>
            <span className="rounded-full bg-brand-blue/10 px-1.5 py-0.5 text-[7px] font-bold text-brand-blue">
              {school.passRate}
              {copy.passSuffix}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ScheduleMock({ copy }) {
  const rows = [
    [true, false, false, true, true, false, false],
    [false, true, false, false, true, false, true],
    [true, false, true, false, false, true, false],
  ];
  const lessons = copy.lessons;

  return (
    <div className="space-y-3 font-mock">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-extrabold text-neutral-800">{copy.header}</p>
        <p className="text-[8px] text-neutral-400">8 / 16 hrs</p>
      </div>
      <div className="h-1.5 rounded-full bg-neutral-200">
        <div className="h-full w-1/2 rounded-full bg-brand-yellow" />
      </div>
      <div className="space-y-1 rounded-xl bg-white p-2 shadow-sm">
        <div className="grid grid-cols-7 gap-1">
          {copy.days.map((day, i) => (
            <span key={i} className="text-center text-[7px] font-bold text-neutral-400">
              {day}
            </span>
          ))}
        </div>
        {rows.map((row, r) => (
          <div key={r} className="grid grid-cols-7 gap-1">
            {row.map((filled, i) => (
              <div key={i} className={`h-3.5 rounded-full ${filled ? "bg-brand-black" : "bg-neutral-100"}`} />
            ))}
          </div>
        ))}
        <div className="flex items-center justify-center gap-3 pt-1">
          <span className="flex items-center gap-1 text-[7px] text-neutral-400">
            <span className="h-2 w-2 rounded-full bg-brand-black" /> {copy.booked}
          </span>
          <span className="flex items-center gap-1 text-[7px] text-neutral-400">
            <span className="h-2 w-2 rounded-full bg-neutral-100" /> {copy.open}
          </span>
        </div>
      </div>
      <p className="text-[9px] font-bold text-neutral-600">{copy.upcomingLessons}</p>
      {lessons.map((lesson) => (
        <div key={lesson.label} className="flex items-center gap-2 rounded-xl bg-white p-2 shadow-sm">
          <CalendarIcon className="h-4 w-4 flex-shrink-0 text-brand-blue" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[9px] font-bold text-neutral-800">{lesson.label}</p>
            <p className="text-[8px] text-neutral-400">{lesson.time}</p>
          </div>
          <span className="flex-shrink-0 rounded-full bg-brand-blue/10 px-1.5 py-0.5 text-[7px] font-bold text-brand-blue">
            {copy.booked}
          </span>
        </div>
      ))}
    </div>
  );
}

export function PayMock({ copy }) {
  const features = [copy.feature1, copy.feature2, copy.feature3];

  return (
    <div className="space-y-2 font-mock">
      <div className="flex gap-1.5">
        <div className="flex-1 rounded-lg bg-brand-black py-2 text-center text-[9px] font-bold text-brand-yellow">
          {copy.car}
        </div>
        <div className="flex-1 rounded-lg border border-neutral-200 py-2 text-center text-[9px] font-bold text-neutral-400">
          {copy.moto}
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
        <div className="bg-brand-yellow px-2.5 py-1.5 text-center text-[8px] font-extrabold text-brand-black">
          {copy.mostPopular}
        </div>
        <div className="p-2.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-neutral-800">{copy.standard}</p>
              <p className="text-[8px] text-neutral-400">{copy.popular}</p>
            </div>
            <div className="flex-shrink-0 text-right">
              <p className="text-[8px] text-neutral-400">{copy.from}</p>
              <p className="text-[11px] font-extrabold text-neutral-900">RM3,200</p>
            </div>
          </div>
          <div className="mt-1.5 space-y-1">
            {features.map((label) => (
              <div key={label} className="flex items-center gap-1">
                <CheckCircleIcon className="h-2.5 w-2.5 flex-shrink-0 text-brand-blue" />
                <span className="text-[8px] text-neutral-600">{label}</span>
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex items-center justify-between rounded-lg bg-brand-yellow-lighter px-2 py-1.5">
            <span className="text-[8px] font-bold text-neutral-700">{copy.dueToday}</span>
            <span className="text-[10px] font-extrabold text-neutral-900">RM450</span>
          </div>
        </div>
      </div>
      <div className="rounded-full bg-brand-yellow py-2 text-center text-[10px] font-bold text-brand-black">
        {copy.selectThis}
      </div>
      <p className="text-center text-[7px] text-neutral-400">{copy.termsApply}</p>
      <p className="text-[9px] font-bold text-neutral-600">{copy.paymentMethod}</p>
      <div className="flex items-center justify-between rounded-xl border-2 border-brand-blue bg-white px-2.5 py-2">
        <span className="text-[8px] font-bold text-neutral-700">FPX Online Banking</span>
        <span className="h-3 w-3 flex-shrink-0 rounded-full border-2 border-brand-blue bg-brand-blue" />
      </div>
      <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-2.5 py-2">
        <span className="text-[8px] font-bold text-neutral-500">Touch &apos;n Go eWallet</span>
        <span className="h-3 w-3 flex-shrink-0 rounded-full border-2 border-neutral-300" />
      </div>
    </div>
  );
}

export function LearnMock({ copy }) {
  const sections = [
    { label: copy.theory, detail: "14/30", progress: 47 },
    { label: copy.colourBlindTest, detail: copy.notStarted, progress: 0 },
    { label: copy.videos, detail: "2/6", progress: 33 },
    { label: copy.roadSigns, detail: "0/12", progress: 0 },
  ];

  return (
    <div className="space-y-2 font-mock">
      <div className="rounded-2xl bg-brand-black p-3">
        <div className="text-[9px] font-bold uppercase tracking-wide text-neutral-400">
          {copy.readiness}
        </div>
        <div className="mt-1 flex items-baseline gap-1">
          <span className="font-display text-2xl font-extrabold text-white">52</span>
          <span className="text-[9px] text-neutral-400">/ 100</span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-white/20">
          <div className="h-full w-1/2 rounded-full bg-brand-yellow" />
        </div>
      </div>
      {sections.map((section) => (
        <div key={section.label} className="flex items-center gap-2 rounded-xl bg-white p-2 shadow-sm">
          <CheckCircleIcon
            className={`h-3.5 w-3.5 flex-shrink-0 ${section.progress > 0 ? "text-brand-blue" : "text-neutral-300"}`}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[9px] font-bold text-neutral-800">{section.label}</p>
            <div className="mt-1 h-1 rounded-full bg-neutral-100">
              <div className="h-full rounded-full bg-brand-blue" style={{ width: `${section.progress}%` }} />
            </div>
          </div>
          <span className="flex-shrink-0 text-[8px] font-bold text-neutral-400">{section.detail}</span>
        </div>
      ))}
    </div>
  );
}

export function SchoolReviewMock({ copy }) {
  const ratingBreakdown = [
    { stars: 5, count: 256 },
    { stars: 4, count: 48 },
    { stars: 3, count: 13 },
    { stars: 2, count: 5 },
    { stars: 1, count: 2 },
  ];
  const maxCount = ratingBreakdown[0].count;
  const tabs = [copy.tabAbout, copy.tabPricing, copy.tabFacilities, copy.tabReviews];

  return (
    <div className="space-y-1.5 font-mock">
      <div className="h-9 rounded-2xl bg-neutral-200" />
      <div className="flex flex-wrap gap-1">
        <span className="rounded-full bg-brand-yellow-lighter px-1.5 py-0.5 text-[6px] font-bold text-neutral-700">
          {copy.popular}
        </span>
        <span className="flex items-center gap-0.5 rounded-full bg-neutral-100 px-1.5 py-0.5 text-[6px] font-bold text-neutral-600">
          <ShieldIcon className="h-2 w-2" /> {copy.jpjRegistered}
        </span>
        <span className="rounded-full bg-brand-blue/10 px-1.5 py-0.5 text-[6px] font-bold text-brand-blue">
          92{copy.passSuffix}
        </span>
      </div>
      <p className="text-[12px] font-extrabold text-neutral-900">School A</p>
      <p className="text-[8px] text-neutral-400">Petaling Jaya · 2.4 km · 18 years</p>
      <div className="flex items-center gap-1">
        <StarIcon className="h-3 w-3 flex-shrink-0 text-brand-yellow" />
        <span className="text-[9px] font-bold text-neutral-700">4.8</span>
        <span className="text-[8px] text-neutral-400">
          (324 {copy.reviewsWord})
        </span>
      </div>
      <div className="flex items-center gap-0.5 rounded-full bg-neutral-100 p-0.5">
        {tabs.map((tab) => (
          <span
            key={tab}
            className={`flex-1 rounded-full py-1 text-center text-[6px] font-bold ${
              tab === copy.tabReviews ? "bg-white text-neutral-800 shadow-sm" : "text-neutral-400"
            }`}
          >
            {tab}
          </span>
        ))}
      </div>
      <div className="rounded-xl bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 text-center">
            <p className="text-[20px] font-extrabold leading-none text-brand-yellow">4.8</p>
            <div className="mt-1">
              <StarRow filled={5} size="h-2 w-2" />
            </div>
            <p className="mt-1 text-[6px] text-neutral-400">324 {copy.reviewsWord}</p>
          </div>
          <div className="flex-1 space-y-1">
            {ratingBreakdown.map(({ stars, count }) => (
              <div key={stars} className="flex items-center gap-1">
                <span className="w-2 text-[6px] text-neutral-400">{stars}</span>
                <div className="h-1 flex-1 rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-brand-yellow"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
                <span className="w-5 flex-shrink-0 text-right text-[6px] text-neutral-400">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1.5 rounded-xl bg-neutral-50 px-2 py-1.5">
        <ShieldIcon className="h-3 w-3 flex-shrink-0 text-neutral-400" />
        <p className="text-[6px] leading-snug text-neutral-500">{copy.verifiedNotice}</p>
      </div>
      <div className="rounded-xl bg-white p-2 shadow-sm">
        <div className="flex items-center gap-1.5">
          <div className="h-5 w-5 flex-shrink-0 rounded-full bg-neutral-200" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="truncate text-[8px] font-bold text-neutral-800">Nurul Aina</span>
              <span className="flex-shrink-0 rounded-full bg-brand-blue/10 px-1 py-px text-[6px] font-bold text-brand-blue">
                {copy.verified}
              </span>
            </div>
          </div>
          <span className="flex-shrink-0 text-[6px] text-neutral-400">2 {copy.daysAgo}</span>
        </div>
        <div className="mt-1">
          <StarRow filled={5} size="h-2 w-2" />
        </div>
        <p className="mt-1 text-[7px] leading-snug text-neutral-600">
          Instructor sangat baik dan sabar — passed my test on the first attempt!
        </p>
      </div>
      <div className="flex items-center justify-between rounded-xl border border-black/10 bg-white px-2.5 py-2">
        <div>
          <p className="text-[7px] text-neutral-400">{copy.from}</p>
          <p className="text-[10px] font-extrabold text-neutral-900">RM1,450</p>
        </div>
        <span className="rounded-full bg-brand-yellow px-3 py-1.5 text-[8px] font-bold text-brand-black">
          {copy.bookNow}
        </span>
      </div>
    </div>
  );
}

export function FeeBreakdownMock({ copy }) {
  const summary = [
    { label: copy.school, value: "School A" },
    { label: copy.package, value: "Standard · Automatic" },
    { label: copy.schedule, value: "Flexible" },
    { label: copy.payment, value: copy.payOnce },
  ];
  const included = [
    { color: "#ef4444", label: copy.included[0] },
    { color: "#8b5cf6", label: copy.included[1] },
    { color: "#22c55e", label: copy.included[2] },
    { color: "#f59e0b", label: copy.included[3] },
    { color: "#111827", label: copy.included[4] },
  ];

  return (
    <div className="space-y-1.5 font-mock">
      <p className="text-[12px] font-extrabold text-neutral-900">{copy.fullPayment}</p>
      <div className="space-y-1 rounded-xl bg-brand-yellow-lighter p-2">
        {summary.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between gap-2">
            <span className="flex-shrink-0 text-[7px] text-neutral-500">{label}</span>
            <span className="truncate text-right text-[7px] font-bold text-neutral-800">{value}</span>
          </div>
        ))}
      </div>
      <p className="text-[9px] font-bold text-neutral-600">{copy.feeBreakdownHeader}</p>
      <div className="rounded-xl bg-white p-2 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[8px] text-neutral-600">{copy.packageFee}</span>
          <span className="text-[8px] font-bold text-neutral-800">RM 1,690</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-[8px] text-neutral-600">{copy.platformFee}</span>
          <span className="text-[8px] font-bold text-brand-blue">{copy.free}</span>
        </div>
        <div className="mt-1 flex items-center justify-between border-t border-neutral-100 pt-1">
          <span className="text-[8px] font-bold text-neutral-800">{copy.amountDueNow}</span>
          <span className="text-[10px] font-extrabold text-neutral-900">RM 1,690</span>
        </div>
      </div>
      <div className="rounded-xl bg-white p-1.5 shadow-sm">
        <p className="text-[8px] font-bold text-neutral-800">{copy.whatIncluded}</p>
        <div className="mt-1 space-y-0.5">
          {included.map(({ color, label }) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-[7px] text-neutral-600">{label}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="text-[9px] font-bold text-neutral-600">{copy.paymentMethod}</p>
      <div className="flex items-center justify-between rounded-xl border-2 border-brand-blue bg-white px-2.5 py-2">
        <span className="text-[8px] font-bold text-neutral-700">FPX Online Banking</span>
        <span className="h-3 w-3 flex-shrink-0 rounded-full border-2 border-brand-blue bg-brand-blue" />
      </div>
      <div className="flex items-center justify-center gap-1 rounded-full bg-brand-yellow py-2 text-[9px] font-bold text-brand-black">
        <CheckCircleIcon className="h-3 w-3 flex-shrink-0" />
        {copy.confirmAndPay} RM1,690
      </div>
    </div>
  );
}

// These four are only ever rendered at PhoneBezel's "compact" thumbnail size
// (~60px usable width) — deliberately abstract/skeleton content, not shrunk
// copies of the full-size mocks above. Real text and fixed px widths don't
// scale down cleanly at that size; proportional bars do, by construction.

export function SearchResultsMock() {
  return (
    <div className="flex h-full flex-col justify-center gap-1.5 font-mock">
      <div className="flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-1.5 py-1">
        <MagnifyingGlassIcon className="h-2 w-2 flex-shrink-0 text-neutral-400" />
        <div className="h-1 flex-1 rounded-full bg-neutral-200" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-1 rounded-md bg-white p-1 shadow-sm">
          <div className="h-3 w-3 flex-shrink-0 rounded bg-neutral-200" />
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="h-1 w-full rounded-full bg-neutral-300" />
            <div className="h-1 w-2/3 rounded-full bg-neutral-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChatMock() {
  const bubbles = [
    { from: "them", width: "w-4/5" },
    { from: "me", width: "w-3/5" },
    { from: "them", width: "w-full" },
    { from: "me", width: "w-2/3" },
  ];

  return (
    <div className="flex h-full flex-col justify-center gap-1.5 font-mock">
      {bubbles.map((bubble, i) => (
        <div key={i} className={`flex ${bubble.from === "me" ? "justify-end" : "justify-start"}`}>
          <div
            className={
              `h-3 max-w-[75%] ${bubble.width} rounded-2xl ` +
              (bubble.from === "me"
                ? "rounded-br-sm bg-neutral-300"
                : "rounded-bl-sm bg-neutral-100")
            }
          />
        </div>
      ))}
    </div>
  );
}

export function CompareNotesMock() {
  const tilt = ["-rotate-1", "rotate-1", "-rotate-1"];

  return (
    <div className="flex h-full flex-col justify-center gap-2 font-mock">
      {tilt.map((rotation, i) => (
        <div
          key={i}
          className={`flex items-center justify-between gap-1 rounded-md border border-dashed border-neutral-300 bg-neutral-50 p-1.5 ${rotation}`}
        >
          <div className="h-1 w-1/2 rounded-full bg-neutral-300" />
          <div className="h-1 w-3 flex-shrink-0 rounded-full bg-neutral-400" />
        </div>
      ))}
    </div>
  );
}

export function WaitingMock({ copy }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 font-mock">
      <ClockIcon className="h-6 w-6 flex-shrink-0 text-neutral-300" />
      <p className="text-[8px] font-bold text-neutral-500">{copy.pending}</p>
      <div className="h-1 w-3/4 rounded-full bg-neutral-200">
        <div className="h-full w-1/6 rounded-full bg-neutral-400" />
      </div>
    </div>
  );
}

// Resolves every mock's translated copy once, keyed by mock name, so
// HowItWorksComparison (via buildJourneyScreens), SolutionSection and SelfWalkthrough
// (which groups the same mocks into different pillar combinations) share one
// source of truth instead of each re-deriving t(key) calls independently.
export function buildMockCopy(t) {
  return {
    home: {
      greeting: t("screenMocks.home.greeting"),
      findSchools: t("screenMocks.home.findSchools"),
      bookLesson: t("screenMocks.home.bookLesson"),
      featuredSchools: t("screenMocks.home.featuredSchools"),
      from: t("screenMocks.shared.from"),
    },
    schoolsList: {
      popular: t("screenMocks.shared.popular"),
      topRated: t("screenMocks.schoolsList.topRated"),
      bestPrice: t("screenMocks.schoolsList.bestPrice"),
      passSuffix: t("screenMocks.shared.passRateSuffix"),
    },
    schedule: {
      header: t("screenMocks.schedule.header"),
      days: t("screenMocks.schedule.days").split(","),
      booked: t("screenMocks.schedule.booked"),
      open: t("screenMocks.schedule.open"),
      upcomingLessons: t("screenMocks.schedule.upcomingLessons"),
      lessons: [
        { label: t("screenMocks.schedule.lesson1"), time: t("screenMocks.schedule.lesson1Time") },
        { label: t("screenMocks.schedule.lesson2"), time: t("screenMocks.schedule.lesson2Time") },
        { label: t("screenMocks.schedule.lesson3"), time: t("screenMocks.schedule.lesson3Time") },
      ],
    },
    learn: {
      readiness: t("screenMocks.learn.readiness"),
      theory: t("screenMocks.learn.theory"),
      colourBlindTest: t("screenMocks.learn.colourBlindTest"),
      videos: t("screenMocks.learn.videos"),
      roadSigns: t("screenMocks.learn.roadSigns"),
      notStarted: t("screenMocks.learn.notStarted"),
    },
    pay: {
      car: t("screenMocks.pay.car"),
      moto: t("screenMocks.pay.moto"),
      mostPopular: t("screenMocks.pay.mostPopular"),
      standard: t("screenMocks.pay.standard"),
      popular: t("screenMocks.shared.popular"),
      from: t("screenMocks.shared.from"),
      feature1: t("screenMocks.pay.feature1"),
      feature2: t("screenMocks.pay.feature2"),
      feature3: t("screenMocks.pay.feature3"),
      dueToday: t("screenMocks.pay.dueToday"),
      selectThis: t("screenMocks.pay.selectThis"),
      termsApply: t("screenMocks.pay.termsApply"),
      paymentMethod: t("screenMocks.shared.paymentMethod"),
    },
    schoolReview: {
      popular: t("screenMocks.shared.popular"),
      jpjRegistered: t("screenMocks.schoolReview.jpjRegistered"),
      passSuffix: t("screenMocks.shared.passRateSuffix"),
      from: t("screenMocks.shared.from"),
      tabAbout: t("screenMocks.schoolReview.tabAbout"),
      tabPricing: t("screenMocks.schoolReview.tabPricing"),
      tabFacilities: t("screenMocks.schoolReview.tabFacilities"),
      tabReviews: t("screenMocks.schoolReview.tabReviews"),
      reviewsWord: t("screenMocks.schoolReview.reviewsWord"),
      verifiedNotice: t("screenMocks.schoolReview.verifiedNotice"),
      verified: t("screenMocks.schoolReview.verified"),
      daysAgo: t("screenMocks.schoolReview.daysAgo"),
      bookNow: t("screenMocks.schoolReview.bookNow"),
    },
    feeBreakdown: {
      fullPayment: t("screenMocks.feeBreakdown.fullPayment"),
      school: t("screenMocks.feeBreakdown.school"),
      package: t("screenMocks.feeBreakdown.package"),
      schedule: t("screenMocks.schedule.header"),
      payment: t("screenMocks.feeBreakdown.payment"),
      payOnce: t("screenMocks.feeBreakdown.payOnce"),
      feeBreakdownHeader: t("screenMocks.feeBreakdown.feeBreakdownHeader"),
      packageFee: t("screenMocks.feeBreakdown.packageFee"),
      platformFee: t("screenMocks.feeBreakdown.platformFee"),
      free: t("screenMocks.feeBreakdown.free"),
      amountDueNow: t("screenMocks.feeBreakdown.amountDueNow"),
      whatIncluded: t("screenMocks.feeBreakdown.whatIncluded"),
      paymentMethod: t("screenMocks.shared.paymentMethod"),
      confirmAndPay: t("screenMocks.feeBreakdown.confirmAndPay"),
      included: [
        t("screenMocks.feeBreakdown.included1"),
        t("screenMocks.feeBreakdown.included2"),
        t("screenMocks.feeBreakdown.included3"),
        t("screenMocks.feeBreakdown.extraClass"),
        t("screenMocks.feeBreakdown.finalTest"),
      ],
    },
    waiting: {
      pending: t("screenMocks.waiting.pending"),
    },
  };
}

// The one canonical "DriveJe journey" — the 4 screens the old HeroPhone and
// HowItWorksComparison both showed as byte-for-byte duplicate arrays before
// this extraction (see CONTEXT.md). Callers only need t(); this owns which
// mocks make up the journey, their order, and their caption keys.
export function buildJourneyScreens(t) {
  const copy = buildMockCopy(t);

  return [
    {
      Mock: () => <HomeMock copy={copy.home} />,
      captionKey: "solution.discoverCaption",
    },
    {
      Mock: () => <SchoolsListMock copy={copy.schoolsList} />,
      captionKey: "solution.compareCaption",
    },
    {
      Mock: () => <ScheduleMock copy={copy.schedule} />,
      captionKey: "solution.bookCaption",
    },
    {
      Mock: () => <LearnMock copy={copy.learn} />,
      captionKey: "solution.learnCaption",
    },
  ];
}
