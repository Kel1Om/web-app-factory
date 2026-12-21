// Any key containing one of these words is redacted, at any depth, case ignored.
const SENSITIVE = /pass(word)?|token|secret|authorization|cookie|api[-_]?key/i;

type Fields = Record<string, unknown>;
type Level = 'info' | 'warn' | 'error';

const redact = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [key, SENSITIVE.test(key) ? '[REDACTED]' : redact(v)]),
    );
  }
  return value;
};

/** JSON logger, one line per event. `write` is injectable for tests. */
export function createLogger(write: (line: string) => void = console.log) {
  const log =
    (level: Level) =>
    (msg: string, fields: Fields = {}) =>
      write(JSON.stringify({ ...(redact(fields) as Fields), level, msg, time: new Date().toISOString() }));
  return { info: log('info'), warn: log('warn'), error: log('error') };
}
