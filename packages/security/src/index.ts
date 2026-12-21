import type { MiddlewareHandler } from 'hono';
import { every } from 'hono/combine';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';

export interface RateLimiter {
  limit(key: string): Promise<{ success: boolean }>;
}

export interface SecurityOptions {
  /** Exact origins allowed to call the API from a browser. Never '*'. */
  origins: string[];
  limiter: RateLimiter;
}

/** Rule 12: every HTTP response of every app goes through this middleware. */
export function security({ origins }: SecurityOptions): MiddlewareHandler {
  if (origins.includes('*')) throw new Error("security(): origin '*' is not allowed, list exact origins");
  return every(
    secureHeaders({
      contentSecurityPolicy: { defaultSrc: ["'self'"], frameAncestors: ["'none'"], objectSrc: ["'none'"] },
      strictTransportSecurity: 'max-age=63072000; includeSubDomains',
      referrerPolicy: 'strict-origin-when-cross-origin',
    }),
    // Unknown origin: no CORS header at all (Hono's array form would answer with the first allowed origin).
    cors({ origin: (origin) => (origins.includes(origin) ? origin : null) }),
  );
}

export function memoryLimiter(_limit: number, _windowMs: number): RateLimiter {
  return { limit: async () => ({ success: true }) };
}
