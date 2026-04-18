const STORAGE_USER_ID = "ai-room:anonymous-user-id";
const STORAGE_DISPLAY_NAME = "ai-room:display-name";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function randomAlphaString(length: number): string {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i]! % ALPHABET.length]!;
  }
  return out;
}

/** Create default display name (random A–Z letters). */
export function generateDefaultDisplayName(): string {
  return randomAlphaString(8);
}

/**
 * Ensures a persistent anonymous user id (UUID) and display name exist in
 * `localStorage`. Safe to call on every client mount; no-op on server.
 */
export function ensureAnonymousUser(): void {
  if (typeof window === "undefined") return;
  try {
    if (!localStorage.getItem(STORAGE_USER_ID)) {
      localStorage.setItem(STORAGE_USER_ID, crypto.randomUUID());
    }
    if (!localStorage.getItem(STORAGE_DISPLAY_NAME)) {
      localStorage.setItem(STORAGE_DISPLAY_NAME, generateDefaultDisplayName());
    }
  } catch {
    // Quota / private mode — ignore
  }
}

export function getAnonymousUserId(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(STORAGE_USER_ID) ?? "";
  } catch {
    return "";
  }
}

export function getDisplayName(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(STORAGE_DISPLAY_NAME) ?? "";
  } catch {
    return "";
  }
}

const DISPLAY_NAME_MAX = 40;

/**
 * Persists display name. Empty / whitespace-only falls back to a new random
 * default so there is always a name to show.
 */
export function setDisplayName(name: string): void {
  if (typeof window === "undefined") return;
  const trimmed = name.trim().slice(0, DISPLAY_NAME_MAX);
  const next = trimmed.length > 0 ? trimmed : generateDefaultDisplayName();
  try {
    localStorage.setItem(STORAGE_DISPLAY_NAME, next);
  } catch {
    // ignore
  }
}
