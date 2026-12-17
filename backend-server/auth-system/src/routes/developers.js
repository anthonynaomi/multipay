import express from 'express';
import { authenticate } from '../middleware/authenticate.js';

export function createDevelopersRouter(userStore, developerStore) {
  const router = express.Router();
  router.use(authenticate(userStore));

  router.get('/keys', async (req, res, next) => {
    try {
      return res.json({ keys: await developerStore.get(req.user.id) });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/keys', async (req, res, next) => {
    try {
      return res.status(201).json({ keys: await developerStore.create(req.user.id) });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/keys/rotate', async (req, res, next) => {
    try {
      return res.json({ keys: await developerStore.rotate(req.user.id) });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
