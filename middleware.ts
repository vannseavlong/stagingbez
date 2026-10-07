import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const locales = ["en", "km"];
const defaultLocale = "km";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Chinese was retired: send old /zh URLs to the default locale
  if (pathname === "/zh" || pathname.startsWith("/zh/")) {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}${pathname.slice(3)}`;
    return NextResponse.redirect(url, 308);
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
    // Skip any path with a file extension (sitemap.xml, robots.txt, image-sitemap.xml, ...)
    "/((?!api|_next/static|_next/image|favicon.ico|icons|images|svg|purchase-coupon|direct-sale-payment|.*\\..*).*)",
  ],
};
