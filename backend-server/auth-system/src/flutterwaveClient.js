import { config } from './config.js';

function providerError(message, status = 502) {
  const error = new Error(message);
  error.status = status;
  error.expose = true;
  return error;
}

export class FlutterwaveClient {
  constructor({ secretKey = config.flutterwaveSecretKey, baseUrl = config.flutterwaveApiBaseUrl } = {}) {
    this.secretKey = secretKey;
    const parsedBaseUrl = new URL(baseUrl);
    if (
      parsedBaseUrl.protocol !== 'https:' ||
      parsedBaseUrl.hostname !== 'api.flutterwave.com' ||
      parsedBaseUrl.pathname.replace(/\/+$/, '') !== '/v3' ||
      parsedBaseUrl.search ||
      parsedBaseUrl.hash
    ) {
      throw new Error('FLUTTERWAVE_API_BASE_URL must use https://api.flutterwave.com/v3');
    }
    this.baseUrl = `${parsedBaseUrl.origin}/v3`;
  }

  async request(path, { method = 'GET', body } = {}) {
    if (!this.secretKey) {
      throw providerError('Flutterwave is not configured on the server.', 503);
    }

    let response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw providerError('Unable to reach Flutterwave. Please try again.');
    }

    let result;
    try {
      result = await response.json();
    } catch {
      throw providerError('Flutterwave returned an invalid response.');
    }
    if (!response.ok || result.status !== 'success') {
      throw providerError('Flutterwave could not complete the request.');
    }
    return result.data;
  }

  async getBanks(country = 'NG') {
    const banks = await this.request(`/banks/${encodeURIComponent(country)}`);
    if (!Array.isArray(banks)) {
      throw providerError('Flutterwave returned an invalid bank list.');
    }
    return banks;
  }

  async initializePayment({ reference, amount, currency, email, name }) {
    return this.request('/payments', {
      method: 'POST',
      body: {
        tx_ref: reference,
        amount,
        currency,
        redirect_url: config.flutterwaveRedirectUrl,
        customer: { email, name },
        customizations: { title: 'Multipay Payment' },
      },
    });
  }

  async verifyTransaction(transactionId) {
    return this.request(`/transactions/${encodeURIComponent(transactionId)}/verify`);
  }

  async createTransfer({ accountNumber, bankCode, accountName, amount, reference }) {
    return this.request('/transfers', {
      method: 'POST',
      body: {
        account_bank: bankCode,
        account_number: accountNumber,
        beneficiary_name: accountName,
        amount,
        currency: 'NGN',
        reference,
        narration: 'Multipay merchant settlement',
      },
    });
  }
}
