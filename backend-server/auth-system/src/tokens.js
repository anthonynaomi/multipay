import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { config } from './config.js';

export function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, type: 'access' },
    config.accessSecret,
    { expiresIn: config.accessTtl, issuer: 'multipay-auth' }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, type: 'refresh', nonce: crypto.randomUUID() },
    config.refreshSecret,
    { expiresIn: config.refreshTtl, issuer: 'multipay-auth' }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.accessSecret, {
    issuer: 'multipay-auth',
  });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, config.refreshSecret, {
    issuer: 'multipay-auth',
  });
}
