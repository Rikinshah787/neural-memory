import rateLimit from 'express-rate-limit';

/**
 * Rate Limiter Middleware
 * Prevents abuse by limiting requests per IP/API key
 */
export const rateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window
    message: {
        success: false,
        error: 'Too many requests, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Use API key for rate limiting if available, otherwise IP
    keyGenerator: (req) => {
        return req.headers.authorization || req.ip;
    }
});

/**
 * Stricter rate limit for registration endpoint
 */
export const registrationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 registrations per hour per IP
    message: {
        success: false,
        error: 'Too many registration attempts, please try again later'
    }
});
