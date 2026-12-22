import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { memoryLimiter, security } from './index';

const app = (limit = 100) => {
  const a = new Hono();
  a.use('*', security({ origins: ['https://app.example.com'], limiter: memoryLimiter(limit, 60_000) }));
  a.get('/', (c) => c.text('ok'));
  return a;
};

describe('security()', () => {
  it('AC1: every response carries the security headers', async () => {
    const res = await app().request('/', { headers: { 'cf-connecting-ip': '1.1.1.1' } });
    const csp = res.headers.get('content-security-policy') ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(res.headers.get('strict-transport-security')).toBe('max-age=63072000; includeSubDomains');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(csp).toContain("base-uri 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(res.headers.get('permissions-policy')).toMatch(/camera=\(\).*microphone=\(\).*geolocation=\(\)/);
  });
});

describe('CORS', () => {
  const preflight = (origin: string) =>
    app().request('/', {
      method: 'OPTIONS',
      headers: { origin, 'access-control-request-method': 'POST', 'cf-connecting-ip': '1.1.1.1' },
    });

  it('AC2: echoes an allowed origin, never *', async () => {
    const res = await preflight('https://app.example.com');
    expect(res.headers.get('access-control-allow-origin')).toBe('https://app.example.com');
  });

  it('AC2: omits the header for any other origin', async () => {
    const res = await preflight('https://evil.example');
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
    const simple = await app().request('/', {
      headers: { origin: 'https://evil.example', 'cf-connecting-ip': '1.1.1.1' },
    });
    expect(simple.headers.get('access-control-allow-origin')).toBeNull();
  });
});

it("AC2: refuses '*' in the allowlist", () => {
  expect(() => security({ origins: ['*'], limiter: memoryLimiter(1, 1) })).toThrow(/\*/);
});

describe('rate limit', () => {
  it('AC3: the 101st request per minute from one IP gets 429 with Retry-After', async () => {
    const a = app(100);
    const hit = (ip: string) => a.request('/', { headers: { 'cf-connecting-ip': ip } });
    for (let i = 0; i < 100; i++) expect((await hit('2.2.2.2')).status).toBe(200);
    const blocked = await hit('2.2.2.2');
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe('60');
    expect(blocked.headers.get('x-content-type-options')).toBe('nosniff');
    expect((await hit('3.3.3.3')).status).toBe(200);
  });

  it('AC3: the memory limiter resets after the window', async () => {
    let now = 0;
    const limiter = memoryLimiter(1, 1000, () => now);
    expect((await limiter.limit('k')).success).toBe(true);
    expect((await limiter.limit('k')).success).toBe(false);
    now = 1000;
    expect((await limiter.limit('k')).success).toBe(true);
  });
});
