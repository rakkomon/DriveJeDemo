const paths = {
  navOverview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  navSlots: "M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M9 15h6m-3-3v6",
  navPipeline: "M4 5h16 M4 10h12 M4 15h8 M4 20h4",
  navSchedule: "M3 5h18v16H3z M7 3v5m10-5v5M3 11h18 M8 15h2m4 0h2",
  navLearners: "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M1 20a7 6 0 0 1 14 0 M16 5a3.5 3.5 0 0 1 0 7 M17 15q5 0 5 5",
  navPayments: "M2 5h20v14H2z M2 10h20M6 15h4",
  navExport: "M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5",
  navAutomations: "M14 2 4 14h7l-1 8 10-12h-7z",
  navSettings: "M3 7h4m5 0h9M3 17h10m5 0h3M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
  refresh: "M20 10a8 8 0 1 0-1 7 M20 4v6h-6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  school: "M2 9l10-6 10 6M4 8v13h16V8M9 21v-7h6v7M12 9v1",
};
export default function PortalIcon({name, size=19}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.navOverview}/></svg>;
}
