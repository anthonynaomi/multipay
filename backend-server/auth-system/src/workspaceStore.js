import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export function createEmptyWorkspace() {
  return {
    environment: 'live',
    displayCurrency: 'NGN',
    transactions: [],
    customers: [],
    paymentLinks: [],
    settlements: [],
    notifications: [],
    webhookLogs: [],
  };
}

export class WorkspaceStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
    this.queue = Promise.resolve();
  }

  async initialize() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await this.save({ workspaces: {} });
    }
  }

  async read() {
    const raw = await fs.readFile(this.filePath, 'utf8');
    return JSON.parse(raw);
  }

  async save(data) {
    const temporaryFile = `${this.filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(temporaryFile, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(temporaryFile, this.filePath);
  }

  runExclusive(operation) {
    const result = this.queue.then(operation);
    this.queue = result.catch(() => {});
    return result;
  }

  async get(userId) {
    return this.runExclusive(async () => {
      const data = await this.read();
      return data.workspaces[userId] || createEmptyWorkspace();
    });
  }

  async replace(userId, workspace) {
    return this.runExclusive(async () => {
      const data = await this.read();
      data.workspaces[userId] = workspace;
      await this.save(data);
      return workspace;
    });
  }
}
