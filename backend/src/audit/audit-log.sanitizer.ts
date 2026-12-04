const SENSITIVE_KEY_PATTERN =
  /password|matkhau|token|secret|cookie|authorization|apikey|api_key|otp|pin/i;

const MAX_STRING_LENGTH = 500;
const MAX_ARRAY_LENGTH = 30;
const MAX_JSON_LENGTH = 16_000;

function sanitizeValue(
  value: unknown,
  seen: WeakSet<object>,
  depth: number,
): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.length > MAX_STRING_LENGTH
      ? `${value.slice(0, MAX_STRING_LENGTH)}...`
      : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (depth >= 5) {
    return '[MAX_DEPTH]';
  }
  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_ARRAY_LENGTH)
      .map((item) => sanitizeValue(item, seen, depth + 1));
  }
  if (typeof value === 'object') {
    if (seen.has(value)) return '[CIRCULAR]';
    seen.add(value);
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeValue(v, seen, depth + 1);
      }
    }
    return out;
  }
  return undefined;
}

export function sanitizeAuditMetadata(
  metadata?: Record<string, unknown> | null,
): string | null {
  if (!metadata || Object.keys(metadata).length === 0) {
    return null;
  }
  try {
    const cleaned = sanitizeValue(metadata, new WeakSet<object>(), 0);
    const json = JSON.stringify(cleaned);
    if (!json) return null;
    if (json.length <= MAX_JSON_LENGTH) return json;
    return JSON.stringify({
      truncated: true,
      preview: json.slice(0, MAX_JSON_LENGTH - 60),
    });
  } catch {
    return null;
  }
}
