import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export class PaymentStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
    this.queue = Promise.resolve();
  }

  async initialize() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await this.save({ payments: {} });
    }
  }

  async read() {
    return JSON.parse(await fs.readFile(this.filePath, 'utf8'));
  }

  async save(data) {
    const temporaryFile = `${this.filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(temporaryFile, JSON.stringify(data, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
    await fs.rename(temporaryFile, this.filePath);
  }

  runExclusive(operation) {
    const result = this.queue.then(operation);
    this.queue = result.catch(() => {});
    return result;
  }

  async createIntent({ reference, userId, amount, currency, email, name }) {
    return this.runExclusive(async () => {
      const data = await this.read();
      if (data.payments[reference]) {
        throw new Error('Payment reference collision');
      }
      data.payments[reference] = {
        reference,
        userId,
        amount,
        currency,
        email,
        name,
        status: 'initializing',
        verificationStatus: 'pending',
        payoutStatus: 'not_started',
        createdAt: new Date().toISOString(),
      };
      await this.save(data);
      return data.payments[reference];
    });
  }

  async setCheckoutUrl(reference, checkoutUrl) {
    return this.update(reference, (payment) => {
      payment.checkoutUrl = checkoutUrl;
      payment.status = 'pending';
    });
  }

  async markInitializationFailed(reference) {
    return this.update(reference, (payment) => {
      payment.status = 'initialization_failed';
    });
  }

  async getByReference(reference) {
    return this.runExclusive(async () => {
      const { payments } = await this.read();
      return payments[reference] || null;
    });
  }

  async claimVerification(reference, transactionId) {
    return this.runExclusive(async () => {
      const data = await this.read();
      const payment = data.payments[reference];
      const staleVerification =
        payment?.verificationStatus === 'processing' &&
        (!Number.isFinite(payment.verificationStartedAt) ||
          Date.now() - payment.verificationStartedAt > 2 * 60 * 1000);
      if (
        !payment ||
        payment.status === 'initialization_failed' ||
        (payment.verificationStatus === 'processing' && !staleVerification) ||
        payment.verificationStatus === 'verified'
      ) {
        return null;
      }
      payment.verificationStatus = 'processing';
      payment.verificationStartedAt = Date.now();
      payment.flutterwaveTransactionId = String(transactionId);
      await this.save(data);
      return payment;
    });
  }

  async resetVerification(reference) {
    return this.update(reference, (payment) => {
      if (payment.verificationStatus === 'processing') {
        payment.verificationStatus = 'pending';
      }
    });
  }

  async markVerified(reference, { settledAmount, transactionId }) {
    return this.update(reference, (payment) => {
      payment.status = 'paid';
      payment.verificationStatus = 'verified';
      payment.settledAmount = settledAmount;
      payment.flutterwaveTransactionId = String(transactionId);
      payment.verifiedAt = new Date().toISOString();
    });
  }

  async claimPayout(reference) {
    return this.runExclusive(async () => {
      const data = await this.read();
      const payment = data.payments[reference];
      if (!payment || payment.payoutStatus !== 'not_started') return null;
      payment.payoutStatus = 'initiating';
      payment.transferReference = `mp_${crypto.randomUUID()}`;
      await this.save(data);
      return payment;
    });
  }

  async updatePayout(reference, payoutStatus, details = {}) {
    return this.update(reference, (payment) => {
      payment.payoutStatus = payoutStatus;
      Object.assign(payment, details);
      payment.payoutUpdatedAt = new Date().toISOString();
    });
  }

  async updatePayoutFromInitiation(reference, payoutStatus, details = {}) {
    return this.runExclusive(async () => {
      const data = await this.read();
      const payment = data.payments[reference];
      if (!payment) return null;
      const initiating = payment.payoutStatus === 'initiating';
      const responseForExistingProcessing =
        payment.payoutStatus === 'processing' && payoutStatus === 'processing';
      if (!initiating && !responseForExistingProcessing) return payment;
      if (initiating) payment.payoutStatus = payoutStatus;
      Object.assign(payment, details);
      payment.payoutUpdatedAt = new Date().toISOString();
      await this.save(data);
      return payment;
    });
  }

  async updatePayoutByTransferReference(reference, payoutStatus, details = {}) {
    return this.runExclusive(async () => {
      const data = await this.read();
      const payment = Object.values(data.payments).find(
        (item) => item.transferReference === reference
      );
      if (!payment) return null;
      if (
        ['successful', 'failed'].includes(payment.payoutStatus) &&
        payment.payoutStatus !== payoutStatus
      ) {
        return payment;
      }
      payment.payoutStatus = payoutStatus;
      Object.assign(payment, details);
      payment.payoutUpdatedAt = new Date().toISOString();
      await this.save(data);
      return payment;
    });
  }

  async update(reference, change) {
    return this.runExclusive(async () => {
      const data = await this.read();
      const payment = data.payments[reference];
      if (!payment) return null;
      change(payment);
      await this.save(data);
      return payment;
    });
  }
}
