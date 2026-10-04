import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  createSessionToken,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  // Rate limiting check: 5 failed attempts per IP
  const rateLimitStatus = checkRateLimit(ip);
  if (!rateLimitStatus.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed login attempts. Rate limit active. Please retry in ${rateLimitStatus.retryAfter || 60} seconds.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimitStatus.retryAfter || 60),
        },
      }
    );
  }

  try {
    const body = await req.json();
    const { role } = body;

    // 1. Driver Authentication
    if (role === "driver") {
      const { busId, pin } = body;
      const expectedPin = process.env.DEMO_DRIVER_PIN || "1234";

      if (!pin || pin.trim() !== expectedPin) {
        recordFailedAttempt(ip);
        return NextResponse.json(
          { error: "Invalid Driver PIN. Please check demo credentials (PIN 1234)." },
          { status: 401 }
        );
      }

      resetRateLimit(ip);
      const token = await createSessionToken({
        role: "driver",
        busId: busId || "MH-17-4521",
        driverToken: process.env.DEMO_DRIVER_TOKEN || "demo-driver-token",
      });

      const response = NextResponse.json({
        status: "ok",
        role: "driver",
        busId: busId || "MH-17-4521",
      });

      response.cookies.set({
        name: COOKIE_NAME,
        value: token,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production" && req.nextUrl.protocol === "https:",
        path: "/",
        maxAge: 8 * 3600, // 8 hours
      });

      return response;
    }

    // 2. Depot Controller Authentication
    if (role === "depot") {
      const { username, password } = body;
      const expectedUser = process.env.DEMO_DEPOT_USER || "depot";
      const expectedPass = process.env.DEMO_DEPOT_PASSWORD || "depot123";

      if (
        !username ||
        !password ||
        username.trim() !== expectedUser ||
        password.trim() !== expectedPass
      ) {
        recordFailedAttempt(ip);
        return NextResponse.json(
          {
            error:
              "Invalid Depot credentials. Please check demo credentials (user: depot, pass: depot123).",
          },
          { status: 401 }
        );
      }

      resetRateLimit(ip);
      const token = await createSessionToken({
        role: "depot",
        user: expectedUser,
      });

      const response = NextResponse.json({
        status: "ok",
        role: "depot",
        user: expectedUser,
      });

      response.cookies.set({
        name: COOKIE_NAME,
        value: token,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production" && req.nextUrl.protocol === "https:",
        path: "/",
        maxAge: 8 * 3600, // 8 hours
      });

      return response;
    }

    return NextResponse.json({ error: "Invalid role specified." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
