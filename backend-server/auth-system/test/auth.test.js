import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { UserStore } from '../src/store.js';
import { createEmptyWorkspace, WorkspaceStore } from '../src/workspaceStore.js';

test('register, authenticate, rotate refresh token, and change password', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'multipay-auth-'));
  const store = new UserStore(path.join(directory, 'users.json'));
  await store.initialize();

  const user = await store.createUser({
    name: 'Test Merchant',
    email: 'Merchant@example.com',
    password: 'SecurePassword123',
  });

  test('workspaces persist separately for each user', async (t) => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'multipay-workspaces-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));

    const file = path.join(directory, 'workspaces.json');
    const store = new WorkspaceStore(file);
    await store.initialize();

    const firstWorkspace = {
      ...createEmptyWorkspace(),
      transactions: [{ reference: 'first-user-txn' }],
    };
    await store.replace('user-one', firstWorkspace);

    const reloadedStore = new WorkspaceStore(file);
    await reloadedStore.initialize();

    assert.deepEqual(await reloadedStore.get('user-one'), firstWorkspace);
    assert.deepEqual(await reloadedStore.get('user-two'), createEmptyWorkspace());
  });

  assert.equal(user.email, 'merchant@example.com');
  assert.equal(await store.verifyPassword(await store.findById(user.id), 'SecurePassword123'), true);

  const refreshToken = 'test-refresh-token';
  await store.storeRefreshToken(user.id, refreshToken);
  assert.equal(await store.consumeRefreshToken(refreshToken), user.id);
  assert.equal(await store.consumeRefreshToken(refreshToken), null);

  const updated = await store.changePassword(user.id, 'AnotherSecure123');
  assert.equal(updated.id, user.id);
  assert.equal(await store.verifyPassword(await store.findById(user.id), 'AnotherSecure123'), true);
});
