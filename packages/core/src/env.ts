import type { z } from 'zod';

/** Validates configuration at startup. `source` is passed in: on Workers, variables come from bindings. */
export function parseEnv<S extends z.ZodType>(schema: S, source: Record<string, unknown>): z.infer<S> {
  return schema.parse(source);
}
