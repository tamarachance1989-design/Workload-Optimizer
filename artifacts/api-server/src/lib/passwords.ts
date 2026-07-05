import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;
export const PASSWORD_MAX_AGE_DAYS = 90;

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const candidate = scryptSync(password, salt, KEY_LENGTH);
  const stored = Buffer.from(hash, "hex");
  if (candidate.length !== stored.length) return false;
  return timingSafeEqual(candidate, stored);
}

export function daysSince(date: Date): number {
  const diffMs = Date.now() - date.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function passwordExpiryInfo(passwordChangedAt: Date): {
  mustChangePassword: boolean;
  daysUntilPasswordExpires: number;
} {
  const age = daysSince(passwordChangedAt);
  const daysUntilPasswordExpires = PASSWORD_MAX_AGE_DAYS - age;
  return {
    mustChangePassword: daysUntilPasswordExpires <= 0,
    daysUntilPasswordExpires,
  };
}
