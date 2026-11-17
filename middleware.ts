import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const locales = ["en", "km", "zh"];
const defaultLocale = "km";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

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
