export interface RequestLike {
  ip?: string;
  headers?: Record<string, string | string[] | undefined>;
  socket?: {
    remoteAddress?: string;
  };
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  keyPrefix: string;
  windowMs?: number;
  maxRequests?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const DEFAULT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_MAX_REQUESTS = 5;
const MAX_BUCKETS = 5000;

const buckets = new Map<string, RateLimitBucket>();

function getHeaderString(value: string | string[] | undefined): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0].trim();
  return '';
}

export function getClientIp(req: RequestLike): string {
  if (typeof req.ip === 'string' && req.ip.trim()) {
    return req.ip.trim().slice(0, 100);
  }

  const realIp = getHeaderString(req.headers?.['x-real-ip']);
  if (realIp) {
    return realIp.slice(0, 100);
  }

  const forwarded = getHeaderString(req.headers?.['x-forwarded-for']);
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 100);
  }

  const remoteAddr = req.socket?.remoteAddress;
  if (typeof remoteAddr === 'string' && remoteAddr.trim()) {
    return remoteAddr.trim().slice(0, 100);
  }

  return 'unknown';
}

function pruneExpiredBuckets(now: number): void {
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }

  // Bound total stored IP buckets to prevent memory exhaustion under spoofed traffic
  while (buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

export function checkRateLimitByIp(
  clientIp: string,
  options: RateLimitOptions,
): RateLimitResult {
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const maxRequests = options.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const now = Date.now();
  const safeIp = clientIp.trim().slice(0, 100) || 'unknown';
  const bucketKey = `${options.keyPrefix}:${safeIp}`;

  const existing = buckets.get(bucketKey);

  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      pruneExpiredBuckets(now);
    }
    buckets.set(bucketKey, {
      count: 1,
      resetAt: now + windowMs,
    });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function isHoneypotTriggered(body: Record<string, unknown>): boolean {
  return typeof body.hpTrap === 'string' && body.hpTrap.trim().length > 0;
}
