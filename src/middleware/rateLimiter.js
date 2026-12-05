import rateLimit from 'express-rate-limit';

const createRateLimiter = (windowMinutes, maxRequests, message) =>
    rateLimit({
        windowMs: windowMinutes * 60 * 1000,
        max: maxRequests,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            message,
        },
    });

export const loginLimiter = createRateLimiter(
    15,
    5,
    'Too many login attempts. Please try again after 15 minutes.'
);

export const pinLimiter = createRateLimiter(
    15,
    5,
    'Too many PIN attempts. Please try again after 15 minutes.'
);

export const apiLimiter = createRateLimiter(
    15,
    100,
    'Too many requests from this IP. Please slow down and try again shortly.'
);
