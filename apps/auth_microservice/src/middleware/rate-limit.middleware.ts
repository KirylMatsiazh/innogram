import rateLimit from 'express-rate-limit'; 
import { clientUrl } from '../config/security.js';
import { AppError } from '../error/app-error.js';

// Define a rate limit rule
export const generalLimiter = rateLimit({
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  windowMs: clientUrl.windowLimit,
  limit: clientUrl.generalLimit,
  handler: (req, res, next) => { next( new AppError(429, "Too many requests." )) },
});

export const authLimiter = rateLimit({
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  windowMs: clientUrl.windowLimit,
  limit: clientUrl.strictLimit,
  handler: (req, res, next) => { next( new AppError(429, "Too many auth requests" )) },
});
