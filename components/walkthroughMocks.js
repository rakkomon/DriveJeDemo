import { CalendarIcon, CheckCircleIcon, ClockIcon, ShieldIcon } from "./icons";

// Phone screens that only the self-walkthrough plays. Each one acts out its beat: rows
// and taps appear on a stagger via the `wt-in` class, timed by --d (ms at 1x speed).
// SelfWalkthrough sets --wt-speed and pauses every animation inside when paused.
function step(ms) {
  return { "--d": `${ms}ms` };
}

export function DetailsMock({ copy }) {
  const fields = [
    [copy.name, "Nur Aisyah binti Rahman"],
    [copy.mykad, "080314-10-••••"],
    [copy.phone, "+60 12-345 ••••"],
    [copy.address, "Puchong, Selangor"],
    [copy.licence, copy.licenceValue],
    [copy.emergency, "Rahman bin Ali"],
  ];

  return (
    <div className="space-y-2 font-mock">
      <p className="text-[11px] font-extrabold text-neutral-800">{copy.title}</p>
      <p className="text-[8px] leading-snug text-neutral-500">{copy.hint}</p>
      <div className="space-y-1.5 rounded-xl bg-white p-2.5 shadow-sm">
        {fields.map(([label, value], i) => (
          <div key={label} className="border-b border-neutral-100 pb-1 last:border-0 last:pb-0">
            <p className="text-[7px] text-neutral-400">{label}</p>
            <p className="wt-in text-[9px] font-bold text-neutral-800" style={step(250 + i * 330)}>
              {value}
            </p>
          </div>
        ))}
      </div>
      <div className="wt-in flex items-center justify-between" style={step(2300)}>
        <span className="text-[8px] text-neutral-500">{copy.complete}</span>
        <span className="rounded-full bg-green-100 px-2 py-0.5 text-[8px] font-bold text-green-700">6/6 ✓</span>
      </div>
      <div className="wt-in rounded-full bg-brand-black py-2 text-center text-[9px] font-bold text-brand-yellow" style={step(2500)}>
        {copy.cta}
      </div>
    </div>
  );
}

// Sample week: which slots she taps, in the order she taps them.
const TAPS = ["0-1", "1-2", "2-1", "3-0", "4-1", "5-0", "5-1"];

export function AvailabilityMock({ copy }) {
  const days = copy.days.split(",");
  const blocks = copy.blocks.split(",");

  return (
    <div className="space-y-2 font-mock">
      <p className="text-[11px] font-extrabold text-neutral-800">{copy.title}</p>
      <p className="text-[8px] leading-snug text-neutral-500">{copy.hint}</p>
      <div className="rounded-xl bg-white p-2 shadow-sm">
        <div className="grid grid-cols-[24px_repeat(3,1fr)] gap-1">
          <span />
          {blocks.map((block) => (
            <span key={block} className="text-center text-[7px] font-bold text-neutral-400">
              {block}
            </span>
          ))}
          {days.map((day, d) => (
            <div key={day} className="contents">
              <span className="flex items-center text-[8px] font-bold text-neutral-500">{day}</span>
              {blocks.map((block, b) => {
                const tap = TAPS.indexOf(`${d}-${b}`);
                return (
                  <div key={block} className="relative h-5 rounded-md border border-neutral-200 bg-white">
                    {tap >= 0 && (
                      <span
                        className="wt-pop absolute inset-0 grid place-items-center rounded-md bg-brand-black text-[8px] font-bold text-brand-yellow"
                        style={step(300 + tap * 260)}
                      >
                        ✓
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="wt-in flex items-center justify-between" style={step(2300)}>
        <span className="text-[8px] text-neutral-500">{copy.summary}</span>
        <span className="rounded-full bg-green-100 px-2 py-0.5 text-[8px] font-bold text-green-700">7</span>
      </div>
    </div>
  );
}

export function RequestMock({ copy }) {
  return (
    <div className="relative space-y-2 font-mock">
      <p className="text-[11px] font-extrabold text-neutral-800">{copy.title}</p>
      <div className="rounded-xl bg-white p-2.5 shadow-sm">
        <p className="text-[10px] font-bold text-neutral-800">School A</p>
        <p className="text-[8px] text-neutral-400">{copy.package}</p>
        <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-neutral-50 px-2 py-1.5">
          <ClockIcon className="h-3 w-3 flex-shrink-0 text-neutral-400" />
          <span className="text-[8px] font-bold text-neutral-600">{copy.waiting}</span>
        </div>
      </div>
      <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-bold text-neutral-400">School B</p>
          <span className="rounded-full bg-neutral-200 px-1.5 py-0.5 text-[7px] font-bold text-neutral-500">{copy.locked}</span>
        </div>
        <p className="mt-1 text-[7px] leading-snug text-neutral-400">{copy.lockedHint}</p>
      </div>
      <div
        className="wt-drop absolute inset-x-0 top-0 flex items-start gap-2 rounded-2xl bg-white/95 p-2.5 shadow-lift backdrop-blur"
        style={step(1900)}
      >
        <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-lg bg-brand-yellow text-[10px]">🎉</span>
        <div>
          <p className="text-[9px] font-extrabold text-neutral-900">{copy.acceptedTitle}</p>
          <p className="text-[8px] text-neutral-500">{copy.acceptedBody}</p>
        </div>
      </div>
    </div>
  );
}

export function PriceMock({ copy }) {
  const lines = [
    [copy.schoolPrice, "RM3,000"],
    [copy.fee, "RM150"],
  ];

  return (
    <div className="space-y-2 font-mock">
      <div className="h-16 rounded-2xl bg-brand-yellow-lighter" />
      <p className="text-[12px] font-extrabold text-neutral-900">School A</p>
      <p className="text-[8px] text-neutral-400">{copy.package}</p>
      <div className="rounded-xl bg-white p-2.5 shadow-sm">
        {lines.map(([label, value], i) => (
          <div key={label} className="wt-in flex items-center justify-between py-1" style={step(300 + i * 450)}>
            <span className="text-[8px] text-neutral-600">{label}</span>
            <span className="text-[9px] font-bold text-neutral-800">{value}</span>
          </div>
        ))}
        <div className="wt-in mt-1 flex items-center justify-between border-t border-neutral-100 pt-1.5" style={step(1300)}>
          <span className="text-[9px] font-extrabold text-neutral-900">{copy.total}</span>
          <span className="text-[12px] font-extrabold text-neutral-900">RM3,150</span>
        </div>
      </div>
      <div className="wt-in flex items-center gap-1.5 rounded-xl bg-neutral-50 px-2 py-1.5" style={step(1800)}>
        <ShieldIcon className="h-3 w-3 flex-shrink-0 text-neutral-400" />
        <p className="text-[7px] leading-snug text-neutral-500">{copy.noExtras}</p>
      </div>
    </div>
  );
}

export function PlanChoiceMock({ copy }) {
  return (
    <div className="space-y-2 font-mock">
      <p className="text-[11px] font-extrabold text-neutral-800">{copy.title}</p>
      <div className="relative rounded-xl border border-neutral-200 bg-white p-2.5">
        <span className="wt-fade-out absolute inset-0 rounded-xl border-2 border-brand-black bg-brand-cream" style={step(1400)} />
        <div className="relative">
          <p className="text-[9px] font-bold text-neutral-800">{copy.full}</p>
          <p className="text-[8px] text-neutral-500">{copy.fullDetail}</p>
        </div>
      </div>
      <div className="relative rounded-xl border border-neutral-200 bg-white p-2.5">
        <span className="wt-in absolute inset-0 rounded-xl border-2 border-brand-black bg-brand-cream" style={step(1400)} />
        <div className="relative">
          <p className="text-[9px] font-bold text-neutral-800">{copy.stages}</p>
          <p className="text-[8px] text-neutral-500">{copy.stagesDetail}</p>
          <div className="mt-1.5 flex gap-1">
            {["RM1,260", "RM1,102", "RM788"].map((amount) => (
              <span key={amount} className="flex-1 rounded-md bg-white/80 py-1 text-center text-[8px] font-bold text-neutral-700">
                {amount}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="wt-in rounded-full bg-brand-black py-2 text-center text-[9px] font-bold text-brand-yellow" style={step(2000)}>
        {copy.cta}
      </div>
    </div>
  );
}

export function PaidMock({ copy }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-center font-mock">
      <span className="wt-pop grid h-14 w-14 place-items-center rounded-full bg-green-100" style={step(200)}>
        <CheckCircleIcon className="h-8 w-8 text-green-700" />
      </span>
      <p className="wt-in text-[13px] font-extrabold text-neutral-900" style={step(600)}>
        {copy.title}
      </p>
      <p className="wt-in text-[8px] text-neutral-500" style={step(800)}>
        {copy.detail}
      </p>
      <div className="wt-in mt-2 w-full rounded-xl bg-white p-2.5 text-left shadow-sm" style={step(1200)}>
        <div className="flex items-center justify-between">
          <span className="text-[8px] text-neutral-500">{copy.method}</span>
          <span className="text-[8px] font-bold text-neutral-800">FPX</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-[8px] text-neutral-500">{copy.amount}</span>
          <span className="text-[10px] font-extrabold text-neutral-900">RM1,260</span>
        </div>
      </div>
    </div>
  );
}

export function ProgressMock({ copy }) {
  const steps = copy.steps.split(",");
  const done = 3;

  return (
    <div className="space-y-2 font-mock">
      <p className="text-[11px] font-extrabold text-neutral-800">{copy.title}</p>
      <div className="rounded-xl bg-white p-2.5 shadow-sm">
        {steps.map((label, i) => (
          <div key={label} className="relative flex items-center gap-2 py-1.5">
            <span
              className={`relative z-10 grid h-5 w-5 flex-shrink-0 place-items-center rounded-full border-2 text-[8px] font-bold ${
                i === done ? "border-brand-black bg-brand-yellow" : "border-neutral-200 bg-white text-neutral-400"
              }`}
            >
              {i + 1}
              {i < done && (
                <span
                  className="wt-pop absolute -inset-0.5 grid place-items-center rounded-full bg-brand-black text-brand-yellow"
                  style={step(300 + i * 500)}
                >
                  ✓
                </span>
              )}
            </span>
            <span className={`text-[9px] font-bold ${i > done ? "text-neutral-400" : "text-neutral-800"}`}>{label}</span>
          </div>
        ))}
      </div>
      <div className="wt-in flex items-center gap-1.5 rounded-xl bg-brand-yellow-lighter px-2 py-1.5" style={step(1900)}>
        <CalendarIcon className="h-3 w-3 flex-shrink-0 text-neutral-700" />
        <span className="text-[8px] font-bold text-neutral-700">{copy.next}</span>
      </div>
    </div>
  );
}

export function QuizMock({ copy }) {
  const choices = copy.choices.split("|");
  const correct = 1;

  return (
    <div className="space-y-2 font-mock">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-extrabold text-neutral-800">{copy.title}</p>
        <span className="text-[8px] text-neutral-400">7 / 30</span>
      </div>
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border-[6px] border-red-600 bg-white text-[13px] font-extrabold text-neutral-900">
        60
      </div>
      <p className="text-[9px] font-bold leading-snug text-neutral-800">{copy.question}</p>
      {choices.map((choice, i) => (
        <div key={choice} className="relative overflow-hidden rounded-xl border border-neutral-200 bg-white px-2.5 py-2">
          {i === correct && (
            <span className="wt-in absolute inset-0 border-2 border-green-600 bg-green-50" style={step(1300)} />
          )}
          <span className="relative text-[8px] font-bold text-neutral-700">{choice}</span>
        </div>
      ))}
      <p className="wt-in text-[8px] font-bold text-green-700" style={step(1700)}>
        {copy.right}
      </p>
    </div>
  );
}

// One copy bundle per mock, resolved once by SelfWalkthrough.
export function buildWalkthroughCopy(t) {
  const k = (key) => t(`walkthrough.mock.${key}`);
  return {
    details: {
      title: k("details.title"),
      hint: k("details.hint"),
      name: k("details.name"),
      mykad: k("details.mykad"),
      phone: k("details.phone"),
      address: k("details.address"),
      licence: k("details.licence"),
      licenceValue: k("details.licenceValue"),
      emergency: k("details.emergency"),
      complete: k("details.complete"),
      cta: k("details.cta"),
    },
    availability: {
      title: k("availability.title"),
      hint: k("availability.hint"),
      days: k("availability.days"),
      blocks: k("availability.blocks"),
      summary: k("availability.summary"),
    },
    request: {
      title: k("request.title"),
      package: k("request.package"),
      waiting: k("request.waiting"),
      locked: k("request.locked"),
      lockedHint: k("request.lockedHint"),
      acceptedTitle: k("request.acceptedTitle"),
      acceptedBody: k("request.acceptedBody"),
    },
    price: {
      package: k("request.package"),
      schoolPrice: k("price.schoolPrice"),
      fee: k("price.fee"),
      total: k("price.total"),
      noExtras: k("price.noExtras"),
    },
    plan: {
      title: k("plan.title"),
      full: k("plan.full"),
      fullDetail: k("plan.fullDetail"),
      stages: k("plan.stages"),
      stagesDetail: k("plan.stagesDetail"),
      cta: k("plan.cta"),
    },
    paid: {
      title: k("paid.title"),
      detail: k("paid.detail"),
      method: k("paid.method"),
      amount: k("paid.amount"),
    },
    progress: {
      title: k("progress.title"),
      steps: k("progress.steps"),
      next: k("progress.next"),
    },
    quiz: {
      title: k("quiz.title"),
      question: k("quiz.question"),
      choices: k("quiz.choices"),
      right: k("quiz.right"),
    },
  };
}
