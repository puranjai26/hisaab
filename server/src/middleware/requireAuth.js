import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

// Checks "Authorization: Bearer <token>" and sets req.userId.
export function requireAuth(req, res, next) {
  const header = req.get('Authorization') ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Please log in again');
  }

  try {
    // Only HS256 is allowed, so a token cannot pick a weaker algorithm.
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    req.userId = payload.sub;
  } catch {
    throw new ApiError(401, 'Please log in again');
  }

  next();
}
