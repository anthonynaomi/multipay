import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

function encryptionKey(key) {
  if (!/^[\da-f]{64}$/i.test(key || '')) {
    const error = new Error('PAYOUT_DATA_ENCRYPTION_KEY must be a 32-byte hexadecimal key.');
    error.status = 503;
    error.expose = true;
    throw error;
  }
  return Buffer.from(key, 'hex');
}

function encrypt(value, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(key), iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return {
    iv: iv.toString('hex'),
    ciphertext: ciphertext.toString('hex'),
    tag: cipher.getAuthTag().toString('hex'),
  };
}

function decrypt(value, key) {
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    encryptionKey(key),
    Buffer.from(value.iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(value.tag, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(value.ciphertext, 'hex')),
    decipher.final(),
  ]).toString('utf8');
}

function presentAccount(account) {
  if (!account) return null;
  return {
    bankCode: account.bankCode,
    bankName: account.bankName,
    accountName: account.accountName,
    accountNumberLast4: account.accountNumber.ciphertextLast4,
    updatedAt: account.updatedAt,
  };
}

function presentInternationalAccount(account, key) {
  if (!account) return null;
  const details = JSON.parse(decrypt(account.details, key));
  return {
    accountHolderName: details.accountHolderName,
    country: details.country,
    bankName: details.bankName,
    accountNumberLast4: account.accountNumberLast4,
    updatedAt: account.updatedAt,
  };
}

export class PayoutStore {
  constructor(filePath, dataEncryptionKey) {
    this.filePath = path.resolve(filePath);
    this.dataEncryptionKey = dataEncryptionKey;
    this.queue = Promise.resolve();
  }

  async initialize() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await this.save({ accounts: {} });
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

  async get(userId) {
    return this.runExclusive(async () => {
      const { accounts } = await this.read();
      return presentAccount(accounts[userId]);
    });
  }

  async getInternational(userId) {
    return this.runExclusive(async () => {
      const { internationalAccounts = {} } = await this.read();
      return presentInternationalAccount(
        internationalAccounts[userId],
        this.dataEncryptionKey
      );
    });
  }

  async getForTransfer(userId) {
    return this.runExclusive(async () => {
      const { accounts } = await this.read();
      const account = accounts[userId];
      if (!account) return null;
      return {
        bankCode: account.bankCode,
        bankName: account.bankName,
        accountName: account.accountName,
        accountNumber: decrypt(account.accountNumber, this.dataEncryptionKey),
      };
    });
  }

  async replace(userId, { accountNumber, accountName, bankCode, bankName }) {
    return this.runExclusive(async () => {
      const data = await this.read();
      data.accounts[userId] = {
        bankCode,
        bankName,
        accountName,
        accountNumber: {
          ...encrypt(accountNumber, this.dataEncryptionKey),
          ciphertextLast4: accountNumber.slice(-4),
        },
        updatedAt: new Date().toISOString(),
      };
      await this.save(data);
      return presentAccount(data.accounts[userId]);
    });
  }

  async replaceInternational(userId, details) {
    return this.runExclusive(async () => {
      const data = await this.read();
      data.internationalAccounts ||= {};
      data.internationalAccounts[userId] = {
        details: encrypt(JSON.stringify(details), this.dataEncryptionKey),
        accountNumberLast4: details.accountNumberOrIban.slice(-4),
        updatedAt: new Date().toISOString(),
      };
      await this.save(data);
      return presentInternationalAccount(
        data.internationalAccounts[userId],
        this.dataEncryptionKey
      );
    });
  }

  async remove(userId) {
    return this.runExclusive(async () => {
      const data = await this.read();
      delete data.accounts[userId];
      await this.save(data);
    });
  }
}
