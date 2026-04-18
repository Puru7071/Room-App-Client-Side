const ROOM_ID_IN_TEXT =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/**
 * Generates a new room identifier (v4 UUID) for client-side room creation.
 */
export function generateRoomId(): string {
  return crypto.randomUUID();
}

/**
 * Extracts a lowercase UUID from pasted text (plain id or full URL).
 */
export function parseRoomIdFromInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = trimmed.match(ROOM_ID_IN_TEXT);
  if (!match) return null;
  return match[0].toLowerCase();
}
