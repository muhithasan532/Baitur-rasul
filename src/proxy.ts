import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["bn", "en", "ar"];

function negotiate(header: string | null): string {
  if (!header) return "bn";
  const first = header.split(",")[0]?.trim().toLowerCase() ?? "";
  const lang = first.split(/[-;]/)[0];
  return LOCALES.includes(lang) ? lang : "bn";
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    // Lightweight gate only; the session is fully validated server-side in the admin layout/actions.
    const open = pathname === "/admin/login" || pathname === "/admin/setup";
    if (!open && !req.cookies.get("br_session")) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const first = pathname.split("/")[1];
  if (LOCALES.includes(first)) return NextResponse.next();

  const cookie = req.cookies.get("br-locale")?.value;
  const locale = cookie && LOCALES.includes(cookie) ? cookie : negotiate(req.headers.get("accept-language"));
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|documents|demo|brand|favicon.ico|robots.txt|sitemap.xml|.*\\.[a-zA-Z0-9]+$).*)"],
};
