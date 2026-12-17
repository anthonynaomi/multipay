import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export class UserStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
  }

  async initialize() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await this.save({ users: [], refreshTokens: [] });
    }
  }

  async read() {
    const raw = await fs.readFile(this.filePath, 'utf8');
    return JSON.parse(raw);
  }

  async save(data) {
    const temporaryFile = `${this.filePath}.${process.pid}.tmp`;
    await fs.writeFile(temporaryFile, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(temporaryFile, this.filePath);
  }

  async createUser({ name, email, password }) {
    const data = await this.read();
    const normalizedEmail = email.toLowerCase();

    if (data.users.some((user) => user.email === normalizedEmail)) {
      const error = new Error('A user with this email already exists');
      error.status = 409;
      throw error;
    }

    const user = {
      id: crypto.randomUUID(),
      name,
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'merchant',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    data.users.push(user);
    await this.save(data);
    return this.publicUser(user);
  }

  async findByEmail(email) {
    const data = await this.read();
    return data.users.find((user) => user.email === email.toLowerCase()) || null;
  }

  async findById(id) {
    const data = await this.read();
    return data.users.find((user) => user.id === id) || null;
  }

  async verifyPassword(user, password) {
    return bcrypt.compare(password, user.passwordHash);
  }

  async changePassword(id, password) {
    const data = await this.read();
    const user = data.users.find((item) => item.id === id);
    if (!user) return null;

    user.passwordHash = await bcrypt.hash(password, 12);
    user.updatedAt = new Date().toISOString();
    data.refreshTokens = data.refreshTokens.filter((token) => token.userId !== id);
    await this.save(data);
    return this.publicUser(user);
  }

  async storeRefreshToken(userId, token) {
    const data = await this.read();
    data.refreshTokens = data.refreshTokens.filter(
      (item) => item.expiresAt > Date.now()
    );
    data.refreshTokens.push({
      id: crypto.randomUUID(),
      userId,
      tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    await this.save(data);
  }

  async consumeRefreshToken(token) {
    const data = await this.read();
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const stored = data.refreshTokens.find(
      (item) => item.tokenHash === tokenHash && item.expiresAt > Date.now()
    );
    if (!stored) return null;

    data.refreshTokens = data.refreshTokens.filter(
      (item) => item.tokenHash !== tokenHash
    );
    await this.save(data);
    return stored.userId;
  }

  async revokeRefreshToken(token) {
    const data = await this.read();
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    data.refreshTokens = data.refreshTokens.filter(
      (item) => item.tokenHash !== tokenHash
    );
    await this.save(data);
  }

  publicUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
