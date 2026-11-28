import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/security/adminAuth";

const ADMIN_PAGE_PREFIXES = [
  "/dashboard",
  "/leads",
  "/analyze",
  "/workflow",
  "/analytics",
  "/activity",
  "/settings",
];

const ADMIN_API_PREFIXES = [
  "/api/leads",
  "/api/dashboard",
  "/api/analytics",
  "/api/activity",
  "/api/workflows",
];

function isAdminPagePath(pathname: string): boolean {
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return false;
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return true;
  }
  return ADMIN_PAGE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isAdminApiPath(pathname: string): boolean {
  return ADMIN_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isAdminApiPath(pathname)) {
    const authorized = await isAdminRequest(request);
    if (!authorized) {
      return NextResponse.json(
        { error: "Admin authentication required." },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }
    return NextResponse.next();
  }

  if (isAdminPagePath(pathname)) {
    const authorized = await isAdminRequest(request);
    if (!authorized) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/dashboard/:path*",
    "/leads/:path*",
    "/analyze/:path*",
    "/workflow/:path*",
    "/analytics/:path*",
    "/activity/:path*",
    "/settings/:path*",
    "/api/leads/:path*",
    "/api/dashboard/:path*",
    "/api/analytics/:path*",
    "/api/activity/:path*",
    "/api/workflows/:path*",
  ],
};
