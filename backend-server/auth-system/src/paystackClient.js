import { config } from './config.js';

function providerError(message, status = 502) {
  const error = new Error(message);
  error.status = status;
  error.expose = true;
  return error;
}

export class PaystackClient {
  constructor({ secretKey = config.paystackSecretKey } = {}) {
    this.secretKey = secretKey;
  }

  async request(path) {
    if (!this.secretKey) {
      throw providerError(
        'Paystack account-name lookup is not configured on the server.',
        503
      );
    }

    let response;
    try {
      response = await fetch(`https://api.paystack.co${path}`, {
        headers: { Authorization: `Bearer ${this.secretKey}` },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw providerError('Unable to reach Paystack. Please try again.');
    }

    let result;
    try {
      result = await response.json();
    } catch {
      throw providerError('Paystack returned an invalid response.');
    }
    if (!response.ok || result.status !== true) {
      throw providerError('Paystack could not complete account verification.');
    }
    return result.data;
  }

  async getBanks() {
    const banks = await this.request('/bank?country=nigeria&perPage=100');
    if (!Array.isArray(banks)) {
      throw providerError('Paystack returned an invalid bank list.');
    }
    return banks;
  }

  async resolveAccount(accountNumber, bankCode) {
    const params = new URLSearchParams({
      account_number: accountNumber,
      bank_code: bankCode,
    });
    return this.request(`/bank/resolve?${params}`);
  }
}
