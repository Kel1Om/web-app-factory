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

describe('parseEnv errors', () => {
  it('AC2: names every invalid variable and never prints values', () => {
    const run = () => parseEnv(schema, { DATABASE_URL: 'not-a-url-s3cr3t', PORT: 'abc' });
    expect(run).toThrow(/Invalid environment: DATABASE_URL, PORT/);
    expect(run).not.toThrow(/s3cr3t|abc/);
  });

  it('AC2: reports a missing required variable', () => {
    expect(() => parseEnv(schema, {})).toThrow('Invalid environment: DATABASE_URL');
  });
});
