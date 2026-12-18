import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "smartleaf_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: string;
  email: string;
  username: string;
  nombre: string;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET debe configurarse con al menos 16 caracteres.");
    }
    return new TextEncoder().encode("smartleaf-dev-fallback-secret-32chars");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs an HMAC-SHA256 JWT containing the authenticated user's core claims.
 */
export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    username: payload.username,
    nombre: payload.nombre,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getJwtSecret());
}

/**
 * Verifies a JWT string and extracts its SessionPayload, or null if invalid/expired.
 */
export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.username !== "string" ||
      typeof payload.nombre !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      username: payload.username,
      nombre: payload.nombre,
    };
  } catch {
    return null;
  }
}
