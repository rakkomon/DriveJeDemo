import { NextResponse } from "next/server";
import { routeMode } from "./lib/portal/appMode";

export function proxy(request) {
  const action = routeMode(request.nextUrl.pathname, process.env.APP_MODE || "site");
  if (action === "redirect") return NextResponse.redirect(new URL("/portal", request.url));
  if (action === "notFound") return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const response = NextResponse.next();
  if (process.env.APP_MODE === "portal") {
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}
