import rateLimit from 'express-rate-limit';

export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please wait a moment and try again.',
    retryAfter: 60,
  },
  handler: (req, res, _next, options) => {
    console.warn(`[RateLimit] Blocked IP ${req.ip} — too many requests`);
    res.status(429).json(options.message);
  },
});

export const strictRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Rate limit exceeded for this endpoint.',
    retryAfter: 60,
  },
});
