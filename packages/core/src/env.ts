import type { z } from 'zod';

/** Validates configuration at startup. `source` is passed in: on Workers, variables come from bindings. */
export function parseEnv<S extends z.ZodType>(schema: S, source: Record<string, unknown>): z.infer<S> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  // Names only: Zod messages can echo the received value, which may be a secret.
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
  throw new Error(`Invalid environment: ${names.join(', ')}`);
}
