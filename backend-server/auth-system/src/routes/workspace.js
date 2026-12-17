import express from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate.js';

const recordList = z.array(z.record(z.string(), z.unknown())).max(10000);
const workspaceSchema = z
  .object({
    environment: z.enum(['live', 'test']),
    displayCurrency: z.enum(['NGN', 'USD']),
    transactions: recordList,
    customers: recordList,
    paymentLinks: recordList,
    settlements: recordList,
    notifications: recordList,
    webhookLogs: recordList,
  })
  .strict();

export function createWorkspaceRouter(userStore, workspaceStore) {
  const router = express.Router();
  router.use(authenticate(userStore));

  router.get('/', async (req, res, next) => {
    try {
      const workspace = await workspaceStore.get(req.user.id);
      return res.json({ workspace });
    } catch (error) {
      return next(error);
    }
  });

  router.put('/', async (req, res, next) => {
    const parsed = workspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid workspace data',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    try {
      const workspace = await workspaceStore.replace(req.user.id, parsed.data);
      return res.json({ workspace });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
