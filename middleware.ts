import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const locales = ["en", "km", "zh"];
const defaultLocale = "km";

// Discontinued Pest Control pages: 410 tells Google they are gone for good,
// so they drop out of results (a redirect to the homepage counts as a soft-404)
const GONE = /^\/(en|km|zh)\/(services\/pest-control|services\/5|service\/5|service\/pest-control|service-detail\/pest-control|service-detail\/5)\/?$/;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const gone = pathname.match(GONE);
  if (gone) {
    return new NextResponse(
      `<!doctype html><meta charset="utf-8"><title>410 Gone</title><p>This service is no longer offered. <a href="/${gone[1]}">bEasy home</a></p>`,
      { status: 410, headers: { "content-type": "text/html; charset=utf-8" } },
    );
  }

  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`,
  );

  if (pathnameHasLocale) {
    return NextResponse.next();
  }

  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}`;
    return NextResponse.redirect(url);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Leave the localized homepages outside middleware so Firebase Hosting can
    // serve their prerendered HTML. File paths and payment URLs also bypass locale redirects.
    "/((?!(?:en|km|zh)/?$|api|_next/static|_next/image|favicon.ico|icons|images|svg|purchase-coupon|direct-sale-payment|.*\\..*).*)",
  ],
};
