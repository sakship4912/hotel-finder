// Cleans up values that arrive from the address bar or a cookie.
export const MAX_QUERY_LENGTH = 200;
export const SAVED_COOKIE = "saved_hotels";

export function parseQuery(value: string | string[] | undefined): string {
  const text = Array.isArray(value) ? value[0] : value;
  return (text ?? "").trim().slice(0, MAX_QUERY_LENGTH);
}

export function parseMaxPrice(value: string | string[] | undefined): number | undefined {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n > 0 && n <= 100_000 ? n : undefined;
}

export function parseSaved(value: string | undefined): string[] {
  const slugs = (value ?? "").split(".").filter((s) => /^[a-z0-9-]{1,80}$/.test(s));
  return [...new Set(slugs)].slice(0, 50);
}
