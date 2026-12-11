import crypto from "crypto";

const KEY_PREFIX = "mp_live_";

export interface GeneratedApiKey {
  rawKey: string;
  keyPrefix: string;
  keyHash: string;
}

/**
 * Generates a new cryptographically secure API key.
 * The rawKey must be shown to the user only once and never stored in plaintext.
 */
export function generateApiKey(): GeneratedApiKey {
  const randomHex = crypto.randomBytes(32).toString("hex");
  const rawKey = `${KEY_PREFIX}${randomHex}`;
  const keyPrefix = rawKey.slice(0, 14);
  const keyHash = hashApiKey(rawKey);

  return { rawKey, keyPrefix, keyHash };
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}
