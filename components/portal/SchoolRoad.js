function Car({ bodyClassName = "fill-brand-paper", learner = false }) {
  return (
    <svg
      viewBox="0 0 120 48"
      className="h-full w-auto"
      role="presentation"
      focusable="false"
    >
      {/* A compact three-box saloon — the ordinary car a Malaysian learner actually
          sits in — drawn in the same 2px-black outline language as the site's cards. */}
      <path
        d="M4 38V31q0-3 4-3.5L30 25l10-12q3-3 8-3h24q5 0 8 3l10 12 22 3q4 1 4 5v5Z"
        className={bodyClassName}
        stroke="#000"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Windows carry the brand yellow, so the traffic reads as DriveJe's own. */}
      <path d="M34 24l8-9.5h15V24Z" fill="#ffde59" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M61 14.5h12l11 9.5H61Z" fill="#ffde59" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="34" cy="40" r="7.5" fill="#000" />
      <circle cx="34" cy="40" r="2.5" className="fill-brand-paper" />
      <circle cx="86" cy="40" r="7.5" fill="#000" />
      <circle cx="86" cy="40" r="2.5" className="fill-brand-paper" />
      {learner && (
        <>
          {/* The L plate rides on the back, where a real one does. */}
          <rect x="9" y="28" width="13" height="11" rx="2" fill="#000" />
          <path d="M13 30.5v6h5" stroke="#ffde59" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
export default function SchoolRoad() {
  return <div className="school-road" aria-hidden="true">
    <svg viewBox="0 0 440 150" fill="none" stroke="black" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2.5">
      <circle cx="266" cy="85" r="67" fill="#fff8dd" stroke="none"/>
      <path d="M40 66h72q0-9-14-9c-2-22-33-22-36 0q-15-3-22 9Zm284-23h60q-4-10-16-9c-4-17-26-17-29 0q-12 0-15 9Z" fill="white"/>
      <path d="M96 140V95h36V75h20v65m135 0V79h36v61m0-44h26v44m29 0V83h19v57" fill="#ffeea0"/>
      {[200,244].map(x=><g key={x} transform={`translate(${x},0)`}>
        <path d="M0 8v17M-16 140V68h4V49h4V35h4V24h8v11h4v14h4v19h4v72Z" fill="#faf9f4"/>
        <path d="M-12 55h24m-24 6h24M-8 42H8M-16 75h32m-32 7h32m-32 7h32m-32 7h32"/>
      </g>)}
      <path d="M216 69h12v6h-12z" fill="black"/>
      {[78,357,414].map(x=><g key={x} transform={`translate(${x},0)`}><rect x="-12" y="77" width="24" height="49" rx="12" fill="#fff8dd"/><path d="M0 105v35m0-23 6-6"/></g>)}
      <path d="M315 97v43" strokeWidth="4"/><rect x="299" y="70" width="32" height="32" rx="4" transform="rotate(45 315 86)" fill="#ffde59"/>
      <path d="M305 91q10 0 10-8h9m-5-5 5 5-5 5" strokeWidth="3"/>
      <path d="M0 140h440v10H0" fill="black"/><path d="M1 145h439" stroke="#ffde59" strokeDasharray="14 11"/>
    </svg>
    <div className="learner-car"><Car learner bodyClassName="fill-white" /></div>
  </div>;
}
