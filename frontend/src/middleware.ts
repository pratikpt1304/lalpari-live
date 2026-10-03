import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "lalpari_session";
const SECRET_KEY = process.env.AUTH_SECRET || "lalpari-live-demo-secret-key-32chars-min";
const key = new TextEncoder().encode(SECRET_KEY);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Protect /driver and /depot routes
  const isDriverRoute = pathname.startsWith("/driver");
  const isDepotRoute = pathname.startsWith("/depot");

  if (!isDriverRoute && !isDepotRoute) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;

  if (!token) {
    const requiredRole = isDriverRoute ? "driver" : "depot";
    const loginUrl = new URL(`/login`, req.url);
    loginUrl.searchParams.set("role", requiredRole);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, key);
    const role = payload.role as string;

    // Check specific role authorization
    if (isDriverRoute && role !== "driver") {
      const loginUrl = new URL(`/login`, req.url);
      loginUrl.searchParams.set("role", "driver");
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (isDepotRoute && role !== "depot") {
      const loginUrl = new URL(`/login`, req.url);
      loginUrl.searchParams.set("role", "depot");
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  } catch (err) {
    // If token verification fails (tampered or expired), redirect to login
    const requiredRole = isDriverRoute ? "driver" : "depot";
    const loginUrl = new URL(`/login`, req.url);
    loginUrl.searchParams.set("role", requiredRole);
    loginUrl.searchParams.set("next", pathname);
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete(COOKIE_NAME);
    return res;
  }
}

export const config = {
  matcher: ["/driver/:path*", "/depot/:path*"],
};
