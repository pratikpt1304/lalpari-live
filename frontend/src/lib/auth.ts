import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAME = "lalpari_session";
const SECRET_KEY = process.env.AUTH_SECRET || "lalpari-live-demo-secret-key-32chars-min";
const key = new TextEncoder().encode(SECRET_KEY);

export interface SessionPayload {
  role: "driver" | "depot";
  busId?: string;
  user?: string;
  driverToken?: string;
}

// In-memory rate limiting map for failed login attempts
// key: client IP -> { count: number, resetAt: number, lockedUntil: number }
interface RateLimitRecord {
  count: number;
  resetAt: number;
  lockedUntil: number;
}
const rateLimitMap = new Map<string, RateLimitRecord>();

export function checkRateLimit(ip: string): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record) {
    return { allowed: true };
  }

  // If currently locked
  if (record.lockedUntil > now) {
    const secondsRemaining = Math.ceil((record.lockedUntil - now) / 1000);
    return { allowed: false, retryAfter: secondsRemaining };
  }

  // If time window expired, reset count
  if (record.resetAt <= now) {
    rateLimitMap.delete(ip);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const record = rateLimitMap.get(ip) || { count: 0, resetAt: now + 60_000, lockedUntil: 0 };

  if (record.resetAt <= now) {
    record.count = 1;
    record.resetAt = now + 60_000;
  } else {
    record.count += 1;
  }

  // After 5 failed attempts within 60s, lock for 60 seconds
  if (record.count >= 5) {
    record.lockedUntil = now + 60_000;
  }

  rateLimitMap.set(ip, record);
}

export function resetRateLimit(ip: string): void {
  rateLimitMap.delete(ip);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(key);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, key);
    if (!payload.role) return null;
    return {
      role: payload.role as "driver" | "depot",
      busId: payload.busId as string | undefined,
      user: payload.user as string | undefined,
      driverToken: payload.driverToken as string | undefined,
    };
  } catch (err) {
    return null;
  }
}
