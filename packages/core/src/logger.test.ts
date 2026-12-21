import { expect, it } from 'vitest';
import { createLogger } from './logger';

it('AC3: writes one JSON line and redacts sensitive fields at any depth', () => {
  const lines: string[] = [];
  const log = createLogger((line) => lines.push(line));

  log.info('user signed in', {
    userId: 'u1',
    password: 'hunter2',
    session: { Token: 'abc', nested: [{ apiKey: 'k1', api_key: 'k2' }] },
    headers: { Authorization: 'Bearer x', cookie: 'sid=1' },
    clientSecret: 's',
  });

  expect(lines).toHaveLength(1);
  const entry = JSON.parse(lines[0] ?? '');
  expect(entry).toMatchObject({ level: 'info', msg: 'user signed in', userId: 'u1' });
  expect(typeof entry.time).toBe('string');
  expect(lines[0]).not.toMatch(/hunter2|abc|k1|k2|Bearer|sid=1|"s"/);
  expect(entry.password).toBe('[REDACTED]');
  expect(entry.session.nested[0].apiKey).toBe('[REDACTED]');
});
