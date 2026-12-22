import { expect, it } from 'vitest';
import { createLogger } from './logger';

it('AC3: writes one JSON line and redacts sensitive fields at any depth', () => {
  const lines: string[] = [];
  const log = createLogger((line) => lines.push(line));

  log.info('user signed in', {
    userId: 'u1',
    password: 'hunter2',
    context: { Token: 'abc', nested: [{ apiKey: 'k1', api_key: 'k2' }] },
    headers: { Authorization: 'Bearer x', cookie: 'sid=1' },
    clientSecret: 's',
  });

  expect(lines).toHaveLength(1);
  const entry = JSON.parse(lines[0] ?? '');
  expect(entry).toMatchObject({ level: 'info', msg: 'user signed in', userId: 'u1' });
  expect(typeof entry.time).toBe('string');
  expect(lines[0]).not.toMatch(/hunter2|abc|k1|k2|Bearer|sid=1|"s"/);
  expect(entry.password).toBe('[REDACTED]');
  expect(entry.context.nested[0].apiKey).toBe('[REDACTED]');
});

it('security review: redacts more sensitive keys and credentials inside URLs', () => {
  const lines: string[] = [];
  createLogger((l) => lines.push(l)).info('connect to postgres://app:s3cr3t@db.example/app', {
    databaseUrl: 'x1',
    connection_string: 'x2',
    jwt: 'x3',
    sessionId: 'x4',
    privateKey: 'x5',
    'stripe-signature': 'x6',
    credentials: 'x7',
    otp: 'x8',
    dsn: 'x9',
    endpoint: 'https://user:hunter2@api.example/v1',
  });
  expect(lines[0]).not.toMatch(/s3cr3t|hunter2|"x\d"/);
  expect(JSON.parse(lines[0] ?? '').endpoint).toBe('https://[REDACTED]@api.example/v1');
});

it('security review: logs an Error as name and message only, scrubbed', () => {
  const lines: string[] = [];
  const error = Object.assign(new Error('failed for postgres://app:pw@db/app'), { params: ['top-secret'] });
  createLogger((l) => lines.push(l)).error('query failed', { error });
  const entry = JSON.parse(lines[0] ?? '');
  expect(entry.error).toEqual({ name: 'Error', message: 'failed for postgres://[REDACTED]@db/app' });
  expect(lines[0]).not.toContain('top-secret');
});

it('security review: survives circular objects', () => {
  const lines: string[] = [];
  const a: Record<string, unknown> = { name: 'a' };
  a.self = a;
  createLogger((l) => lines.push(l)).info('cycle', { a });
  expect(JSON.parse(lines[0] ?? '').a).toEqual({ name: 'a', self: '[Circular]' });
});
