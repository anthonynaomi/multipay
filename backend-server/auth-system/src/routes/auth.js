import express from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../tokens.js';

const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[0-9]/, 'Password must include a number');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: passwordSchema,
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export function createAuthRouter(store) {
  const router = express.Router();

  router.post('/register', async (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Invalid registration data',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const user = await store.createUser(parsed.data);
      const accessToken = signAccessToken(user);
      const refreshToken = signRefreshToken(user);
      await store.storeRefreshToken(user.id, refreshToken);

      return res.status(201).json({ user, accessToken, refreshToken });
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid email or password' });
      }

      const user = await store.findByEmail(parsed.data.email);
      if (!user || !(await store.verifyPassword(user, parsed.data.password))) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const publicUser = store.publicUser(user);
      const accessToken = signAccessToken(publicUser);
      const refreshToken = signRefreshToken(publicUser);
      await store.storeRefreshToken(publicUser.id, refreshToken);

      return res.json({ user: publicUser, accessToken, refreshToken });
    } catch (error) {
      next(error);
    }
  });

  router.post('/refresh', async (req, res, next) => {
    try {
      const refreshToken = req.body?.refreshToken;
      if (typeof refreshToken !== 'string') {
        return res.status(400).json({ error: 'refreshToken is required' });
      }

      const payload = verifyRefreshToken(refreshToken);
      if (payload.type !== 'refresh') {
        return res.status(401).json({ error: 'Invalid refresh token' });
      }

      const userId = await store.consumeRefreshToken(refreshToken);
      if (!userId || userId !== payload.sub) {
        return res.status(401).json({ error: 'Refresh token is revoked or expired' });
      }

      const user = await store.findById(userId);
      if (!user) {
        return res.status(401).json({ error: 'User no longer exists' });
      }

      const publicUser = store.publicUser(user);
      const nextAccessToken = signAccessToken(publicUser);
      const nextRefreshToken = signRefreshToken(publicUser);
      await store.storeRefreshToken(publicUser.id, nextRefreshToken);

      return res.json({
        user: publicUser,
        accessToken: nextAccessToken,
        refreshToken: nextRefreshToken,
      });
    } catch {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
  });

  router.post('/logout', async (req, res) => {
    const refreshToken = req.body?.refreshToken;
    if (typeof refreshToken === 'string') {
      await store.revokeRefreshToken(refreshToken);
    }
    return res.status(204).send();
  });

  router.get('/me', authenticate(store), (req, res) => {
    res.json({ user: req.user });
  });

  router.patch('/password', authenticate(store), async (req, res, next) => {
    try {
      const parsed = passwordChangeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Invalid password data',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const user = await store.findById(req.user.id);
      if (!user || !(await store.verifyPassword(user, parsed.data.currentPassword))) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }

      const updatedUser = await store.changePassword(
        req.user.id,
        parsed.data.newPassword
      );
      return res.json({ user: updatedUser });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
