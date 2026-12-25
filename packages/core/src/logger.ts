// Any key containing one of these words is redacted, at any depth, case ignored.
const SENSITIVE =
  /pass(word|wd)?|token|secret|authorization|cookie|api[-_]?key|private[-_]?key|jwt|session|credential|signature|otp|bearer|dsn|(database|connection)[-_]?(url|string)/i;
// user:password@ inside any URL-like string (database URLs, webhook endpoints).
const URL_CREDENTIALS = /([a-z][a-z0-9+.-]*:\/\/)[^/\s:@]+:[^/\s@]+@/gi;

type Fields = Record<string, unknown>;
type Level = 'info' | 'warn' | 'error';

const scrub = (text: string) => text.replace(URL_CREDENTIALS, '$1[REDACTED]@');

const redact = (value: unknown, seen = new WeakSet<object>()): unknown => {
  if (typeof value === 'string') return scrub(value);
  // Errors can carry query parameters or payloads in extra properties: keep name and message only.
  if (value instanceof Error) return { name: value.name, message: scrub(value.message) };
  if (!value || typeof value !== 'object') return value;
  if (seen.has(value)) return '[Circular]';
  seen.add(value);
  if (Array.isArray(value)) return value.map((v) => redact(v, seen));
  return Object.fromEntries(
    Object.entries(value).map(([key, v]) => [key, SENSITIVE.test(key) ? '[REDACTED]' : redact(v, seen)]),
  );
};

/** JSON logger, one line per event. `write` is injectable for tests. */
export function createLogger(write: (line: string) => void = console.log) {
  const log =
    (level: Level) =>
    (msg: string, fields: Fields = {}) =>
      write(JSON.stringify({ ...(redact(fields) as Fields), level, msg: scrub(msg), time: new Date().toISOString() }));
  return { info: log('info'), warn: log('warn'), error: log('error') };
}
