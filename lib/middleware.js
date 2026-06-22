// lib/middleware.js
// Lightweight rate limiter (in-memory, per IP) + CORS helper
// For production at scale, swap the in-memory store for Redis

// ─── In-memory rate limit store ──────────────────────────────────────────────
// Structure: { ip: { count: N, resetAt: timestamp } }
const rateLimitStore = new Map();

/**
 * rateLimitMiddleware
 * @param {number} maxRequests - max allowed requests per window
 * @param {number} windowMs    - window duration in milliseconds
 */
export function rateLimitMiddleware(maxRequests = 10, windowMs = 60_000) {
  return function checkRateLimit(req, res) {
    const ip =
      req.headers["x-forwarded-for"]?.split(",")[0].trim() ||
      req.socket?.remoteAddress ||
      "unknown";

    const now = Date.now();
    const record = rateLimitStore.get(ip);

    if (!record || now > record.resetAt) {
      // First request or window expired — reset
      rateLimitStore.set(ip, { count: 1, resetAt: now + windowMs });
      return true; // allowed
    }

    if (record.count >= maxRequests) {
      const retryAfterSec = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader("Retry-After", retryAfterSec);
      res.status(429).json({
        error: `Too many requests. Please try again in ${retryAfterSec} seconds.`,
      });
      return false; // blocked
    }

    record.count += 1;
    return true; // allowed
  };
}

// ─── CORS helper ─────────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = [
  "https://namastewedding.com",
  "https://www.namastewedding.com",
  "https://next-js-website-deve-n4kr.bolt.host", // Bolt preview
  ...(process.env.NODE_ENV === "development" ? ["http://localhost:3000"] : []),
];

export function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Vary", "Origin");
}

/**
 * withMiddleware
 * Wraps a Next.js API handler with CORS + rate limiting.
 *
 * Usage:
 *   export default withMiddleware(handler, { maxRequests: 5, windowMs: 60_000 })
 */
export function withMiddleware(handler, { maxRequests = 10, windowMs = 60_000 } = {}) {
  const checkRateLimit = rateLimitMiddleware(maxRequests, windowMs);

  return async function (req, res) {
    setCorsHeaders(req, res);

    // Handle preflight
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }

    // Rate limit check
    const allowed = checkRateLimit(req, res);
    if (!allowed) return;

    return handler(req, res);
  };
}
