import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigins: (process.env.CLIENT_ORIGINS || process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  accessSecret: process.env.JWT_ACCESS_SECRET,
  refreshSecret: process.env.JWT_REFRESH_SECRET,
  accessTtl: process.env.JWT_ACCESS_TTL || '15m',
  refreshTtl: process.env.JWT_REFRESH_TTL || '7d',
  dataFile: process.env.DATA_FILE || './data/users.json',
  workspaceDataFile: process.env.WORKSPACE_DATA_FILE || './data/workspaces.json',
  developerDataFile: process.env.DEVELOPER_DATA_FILE || './data/developer-keys.json',
  payoutDataFile: process.env.PAYOUT_DATA_FILE || './data/payout-accounts.json',
  paymentDataFile: process.env.PAYMENT_DATA_FILE || './data/payments.json',
  payoutDataEncryptionKey: process.env.PAYOUT_DATA_ENCRYPTION_KEY || '',
  flutterwaveSecretKey: process.env.FLUTTERWAVE_SECRET_KEY || '',
  flutterwaveSecretHash: process.env.FLUTTERWAVE_SECRET_HASH || '',
  flutterwaveApiBaseUrl: process.env.FLUTTERWAVE_API_BASE_URL || 'https://api.flutterwave.com/v3',
  flutterwaveRedirectUrl: process.env.FLUTTERWAVE_REDIRECT_URL || '',
  flutterwaveAutoPayoutEnabled: process.env.FLUTTERWAVE_AUTO_PAYOUT_ENABLED === 'true',
  paystackSecretKey: process.env.PAYSTACK_SECRET_KEY || '',
};

export function validateConfig() {
  if (config.accessSecret === config.refreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }
  if (!config.accessSecret || config.accessSecret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET must contain at least 32 characters');
  }
  if (!config.refreshSecret || config.refreshSecret.length < 32) {
    throw new Error('JWT_REFRESH_SECRET must contain at least 32 characters');
  }
  if (config.flutterwaveAutoPayoutEnabled) {
    if (!config.flutterwaveSecretKey || !config.flutterwaveSecretHash) {
      throw new Error(
        'FLUTTERWAVE_SECRET_KEY and FLUTTERWAVE_SECRET_HASH are required when automatic payouts are enabled'
      );
    }
    if (!config.flutterwaveRedirectUrl) {
      throw new Error(
        'FLUTTERWAVE_REDIRECT_URL is required when automatic payouts are enabled'
      );
    }
    if (!/^[\da-f]{64}$/i.test(config.payoutDataEncryptionKey)) {
      throw new Error(
        'PAYOUT_DATA_ENCRYPTION_KEY must be a 32-byte hexadecimal key when automatic payouts are enabled'
      );
    }
    let redirectUrl;
    try {
      redirectUrl = new URL(config.flutterwaveRedirectUrl);
    } catch {
      throw new Error('FLUTTERWAVE_REDIRECT_URL must be an absolute URL');
    }
    const localRedirect =
      config.nodeEnv === 'development' &&
      redirectUrl.protocol === 'http:' &&
      ['localhost', '127.0.0.1'].includes(redirectUrl.hostname);
    if (redirectUrl.protocol !== 'https:' && !localRedirect) {
      throw new Error('FLUTTERWAVE_REDIRECT_URL must use HTTPS outside local development');
    }
  }
}
