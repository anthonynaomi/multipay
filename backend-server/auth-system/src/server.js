import { config, validateConfig } from './config.js';
import { createApp } from './app.js';

try {
  validateConfig();
  const app = await createApp();
  app.listen(config.port, () => {
    console.log(`Multipay auth server listening on http://localhost:${config.port}`);
  });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
