import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { parseEnv } from './env';

const schema = z.object({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().int().default(8787),
});

describe('parseEnv', () => {
  it('AC1: returns typed and coerced values', () => {
    const env = parseEnv(schema, { DATABASE_URL: 'postgres://localhost:5432/app', PORT: '3000' });
    expect(env).toEqual({ DATABASE_URL: 'postgres://localhost:5432/app', PORT: 3000 });
  });
});
