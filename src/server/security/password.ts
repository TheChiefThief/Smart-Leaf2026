import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

const KEY_LENGTH = 64;

/**
 * Generates a salted scrypt hash formatted as `<saltHex>:<derivedKeyHex>`.
 */
export function hashPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(plainPassword, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derivedKey}`;
}

/**
 * Verifies a plain-text password against a stored `<saltHex>:<derivedKeyHex>` hash.
 */
export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;

  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length !== KEY_LENGTH * 2) {
    return false;
  }

  try {
    const expectedBuffer = Buffer.from(expectedHex, "hex");
    const derivedBuffer = scryptSync(plainPassword, salt, KEY_LENGTH);
    if (expectedBuffer.length !== derivedBuffer.length) {
      return false;
    }
    return timingSafeEqual(expectedBuffer, derivedBuffer);
  } catch {
    return false;
  }
}
