import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROTATION_LIMIT = 3;
const ROTATION_COOLDOWN_MS = 20 * 60 * 1000;

function hashKey(key) {
  return crypto.createHash('sha256').update(key).digest('hex');
}

function createKeyPair() {
  return {
    publicKey: `pk_mp_${crypto.randomBytes(18).toString('hex')}`,
    secretKey: `sk_mp_${crypto.randomBytes(32).toString('hex')}`,
  };
}

function publicCredential(credential, now = Date.now()) {
  return {
    publicKey: credential?.publicKey || null,
    secretConfigured: Boolean(credential?.secretHash),
    rotationsRemaining: credential
      ? Math.max(0, ROTATION_LIMIT - credential.rotationCount)
      : ROTATION_LIMIT,
    rotateAvailableAt:
      credential?.rotationBlockedUntil > now
        ? new Date(credential.rotationBlockedUntil).toISOString()
        : null,
  };
}

function createError(message, status, retryAt) {
  const error = new Error(message);
  error.status = status;
  if (retryAt) error.retryAt = retryAt;
  return error;
}

export class DeveloperStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
    this.queue = Promise.resolve();
  }

  async initialize() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await this.save({ credentials: {} });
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
      const { credentials } = await this.read();
      return publicCredential(credentials[userId]);
    });
  }

  async create(userId) {
    return this.runExclusive(async () => {
      const data = await this.read();
      if (data.credentials[userId]) {
        throw createError('API keys already exist. Rotate them to replace the current keys.', 409);
      }

      const keys = createKeyPair();
      data.credentials[userId] = {
        publicKey: keys.publicKey,
        secretHash: hashKey(keys.secretKey),
        rotationCount: 0,
        rotationBlockedUntil: null,
        createdAt: new Date().toISOString(),
      };
      await this.save(data);
      return { ...publicCredential(data.credentials[userId]), secretKey: keys.secretKey };
    });
  }

  async rotate(userId, now = Date.now()) {
    return this.runExclusive(async () => {
      const data = await this.read();
      const credential = data.credentials[userId];
      if (!credential) {
        throw createError('Generate API keys before rotating them.', 404);
      }

      if (credential.rotationBlockedUntil > now) {
        throw createError(
          'Key rotation limit reached. Try again after the cooldown.',
          429,
          new Date(credential.rotationBlockedUntil).toISOString()
        );
      }

      if (credential.rotationBlockedUntil) {
        credential.rotationBlockedUntil = null;
        credential.rotationCount = 0;
      }

      const keys = createKeyPair();
      credential.publicKey = keys.publicKey;
      credential.secretHash = hashKey(keys.secretKey);
      credential.updatedAt = new Date(now).toISOString();
      credential.rotationCount += 1;

      if (credential.rotationCount >= ROTATION_LIMIT) {
        credential.rotationCount = 0;
        credential.rotationBlockedUntil = now + ROTATION_COOLDOWN_MS;
      }

      await this.save(data);
      return {
        ...publicCredential(credential, now),
        secretKey: keys.secretKey,
      };
    });
  }

  async findUserForSecret(secretKey) {
    const candidateHash = hashKey(secretKey);
    return this.runExclusive(async () => {
      const { credentials } = await this.read();
      for (const [userId, credential] of Object.entries(credentials)) {
        const storedHash = Buffer.from(credential.secretHash, 'hex');
        const suppliedHash = Buffer.from(candidateHash, 'hex');
        if (
          storedHash.length === suppliedHash.length &&
          crypto.timingSafeEqual(storedHash, suppliedHash)
        ) {
          return userId;
        }
      }
      return null;
    });
  }
}
