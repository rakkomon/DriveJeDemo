export function routeMode(pathname, mode = "site") {
  const under = (prefix) => pathname === prefix || pathname.startsWith(prefix + "/");
  if (!["site", "portal"].includes(mode)) return "notFound";
  if (mode === "site") return under("/portal") || under("/api/portal") || under("/api/invites") ? "notFound" : "allow";
  if (pathname === "/") return "redirect";
  // Superseded routes remain as reference until their transaction-backed steps.
  if (["/portal/students", "/api/portal/enrolments", "/api/portal/lessons"].some(under)) return "notFound";
  if (under("/portal") || under("/api/portal") || under("/api/invites")) return "allow";
  // Explicit public asset directories, not arbitrary routes with a file extension.
  if (under("/_next/static") || pathname === "/_next/image" || under("/photos") || under("/schools") && /\.(png|jpe?g|webp|svg)$/.test(pathname)) return "allow";
  if (["/logo-horizontal.png", "/logo-icon.png", "/logo-vertical.png", "/favicon.ico", "/icon.png", "/robots.txt"].includes(pathname)) return "allow";
  return "notFound";
}
