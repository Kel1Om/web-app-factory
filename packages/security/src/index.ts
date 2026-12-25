import type { Context, MiddlewareHandler } from 'hono';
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
  /** Seconds announced in Retry-After on a 429. Default: 60 (one-minute window). */
  retryAfterSeconds?: number;
}

/** Rule 12: every HTTP response of every app goes through this middleware. */
export function security({ origins, limiter, retryAfterSeconds = 60 }: SecurityOptions): MiddlewareHandler {
  if (origins.includes('*')) throw new Error("security(): origin '*' is not allowed, list exact origins");
  return every(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'self'"],
      },
      permissionsPolicy: { camera: [], microphone: [], geolocation: [] },
      strictTransportSecurity: 'max-age=63072000; includeSubDomains',
      referrerPolicy: 'strict-origin-when-cross-origin',
    }),
    // Unknown origin: no CORS header at all (Hono's array form would answer with the first allowed origin).
    cors({ origin: (origin) => (origins.includes(origin) ? origin : null) }),
    async (c: Context, next) => {
      // Cloudflare sets cf-connecting-ip on every request; without it, requests share one bucket.
      const { success } = await limiter.limit(c.req.header('cf-connecting-ip') ?? 'unknown');
      if (!success) return c.text('Too Many Requests', 429, { 'Retry-After': String(retryAfterSeconds) });
      await next();
    },
  );
}

// shortcut: counts per isolate (fixed window); switch to the Cloudflare rate-limit binding in production (J9).
export function memoryLimiter(limit: number, windowMs: number, now: () => number = Date.now): RateLimiter {
  const windows = new Map<string, { start: number; count: number }>();
  let lastSweep = now();
  return {
    async limit(key) {
      const t = now();
      // Drop expired windows once per window so memory stays bounded by recent clients (security review).
      if (t - lastSweep >= windowMs) {
        for (const [k, w] of windows) if (t - w.start >= windowMs) windows.delete(k);
        lastSweep = t;
      }
      const w = windows.get(key);
      if (!w || t - w.start >= windowMs) {
        windows.set(key, { start: t, count: 1 });
        return { success: limit >= 1 };
      }
      w.count += 1;
      return { success: w.count <= limit };
    },
  };
}
