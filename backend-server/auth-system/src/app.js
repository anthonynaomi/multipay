import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { UserStore } from './store.js';
import { createAuthRouter } from './routes/auth.js';
import { createWorkspaceRouter } from './routes/workspace.js';
import { WorkspaceStore } from './workspaceStore.js';
import { DeveloperStore } from './developerStore.js';
import { PayoutStore } from './payoutStore.js';
import { PaymentStore } from './paymentStore.js';
import { FlutterwaveClient } from './flutterwaveClient.js';
import { PaystackClient } from './paystackClient.js';
import { createDevelopersRouter } from './routes/developers.js';
import { createMerchantRouter } from './routes/merchant.js';
import { createPaymentsRouter } from './routes/payments.js';

export function apiErrorHandler(err, _req, res, _next) {
  const status =
    Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
      ? err.status
      : 500;
  if (status >= 500) {
    console.error(err);
  }
  return res.status(status).json({
    error: status >= 500 && err.expose !== true ? 'Internal server error' : err.message,
    ...(err.retryAt ? { retryAt: err.retryAt } : {}),
  });
}

export async function createApp() {
  const store = new UserStore(config.dataFile);
  await store.initialize();
  const workspaceStore = new WorkspaceStore(config.workspaceDataFile);
  await workspaceStore.initialize();
  const developerStore = new DeveloperStore(config.developerDataFile);
  await developerStore.initialize();
  const payoutStore = new PayoutStore(
    config.payoutDataFile,
    config.payoutDataEncryptionKey
  );
  await payoutStore.initialize();
  const paymentStore = new PaymentStore(config.paymentDataFile);
  await paymentStore.initialize();
  const flutterwaveClient = new FlutterwaveClient();
  const paystackClient = new PaystackClient();

  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'multipay-auth' });
  });

  app.use('/api/auth', createAuthRouter(store));
  app.use('/api/workspace', createWorkspaceRouter(store, workspaceStore));
  app.use('/api/developer', createDevelopersRouter(store, developerStore));
  app.use(
    '/api/merchant',
    createMerchantRouter(
      store,
      payoutStore,
      flutterwaveClient,
      paystackClient,
      config
    )
  );
  app.use(
    '/api',
    createPaymentsRouter({
      developerStore,
      paymentStore,
      payoutStore,
      flutterwaveClient,
      appConfig: config,
    })
  );

  app.use(apiErrorHandler);

  return app;
}
