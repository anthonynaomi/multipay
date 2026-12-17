import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import test from 'node:test';
import { DeveloperStore } from '../src/developerStore.js';
import { PaymentStore } from '../src/paymentStore.js';
import { PayoutStore } from '../src/payoutStore.js';
import { apiErrorHandler } from '../src/app.js';
import {
  createMerchantRouter,
  getPayoutBanks,
  matchPayoutBanks,
  resolvePayoutAccount,
} from '../src/routes/merchant.js';
import { createPaymentsRouter } from '../src/routes/payments.js';
import { signAccessToken } from '../src/tokens.js';

async function createTemporaryDirectory(t, prefix) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return directory;
}

test('developer credentials are isolated and rotate through the cooldown', async (t) => {
  const directory = await createTemporaryDirectory(t, 'multipay-developer-');
  const store = new DeveloperStore(path.join(directory, 'keys.json'));
  await store.initialize();

  const first = await store.create('merchant-one');
  const second = await store.create('merchant-two');
  assert.notEqual(first.publicKey, second.publicKey);
  assert.equal(await store.findUserForSecret(first.secretKey), 'merchant-one');
  assert.equal(await store.findUserForSecret(second.secretKey), 'merchant-two');

  const publicState = await store.get('merchant-one');
  assert.equal(publicState.secretConfigured, true);
  assert.equal('secretKey' in publicState, false);
  assert.equal('secretHash' in publicState, false);

  await store.rotate('merchant-one', 1000);
  await store.rotate('merchant-one', 1001);
  const thirdRotation = await store.rotate('merchant-one', 1002);
  assert.ok(thirdRotation.rotateAvailableAt);
  assert.equal(await store.findUserForSecret(first.secretKey), null);

  await assert.rejects(
    store.rotate('merchant-one', 1003),
    (error) => error.status === 429 && error.retryAt === thirdRotation.rotateAvailableAt
  );
  const afterCooldown = await store.rotate(
    'merchant-one',
    Date.parse(thirdRotation.rotateAvailableAt)
  );
  assert.equal(await store.findUserForSecret(afterCooldown.secretKey), 'merchant-one');
  assert.equal(await store.findUserForSecret(second.secretKey), 'merchant-two');
});

test('safe provider configuration errors are explained while unexpected errors stay generic', () => {
  const originalError = console.error;
  console.error = () => {};
  const respond = (error) => {
    const response = {
      statusCode: 0,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    apiErrorHandler(error, {}, response, () => {});
    return response;
  };

  try {
    const exposedError = respond(
      Object.assign(new Error('Flutterwave is not configured on the server.'), {
        status: 503,
        expose: true,
      })
    );
    assert.equal(exposedError.statusCode, 503);
    assert.deepEqual(exposedError.body, {
      error: 'Flutterwave is not configured on the server.',
    });

    const internalError = respond(new Error('private internal detail'));
    assert.equal(internalError.statusCode, 500);
    assert.deepEqual(internalError.body, { error: 'Internal server error' });
  } finally {
    console.error = originalError;
  }
});

test('payout account numbers are encrypted at rest and masked in the dashboard response', async (t) => {
  const directory = await createTemporaryDirectory(t, 'multipay-payout-');
  const file = path.join(directory, 'payouts.json');
  const store = new PayoutStore(file, 'a'.repeat(64));
  await store.initialize();
  await store.replace('merchant-one', {
    accountNumber: '0123456789',
    accountName: 'Test Merchant',
    bankCode: '044',
    bankName: 'Access Bank',
  });

  assert.deepEqual(await store.get('merchant-one'), {
    bankCode: '044',
    bankName: 'Access Bank',
    accountName: 'Test Merchant',
    accountNumberLast4: '6789',
    updatedAt: (await store.get('merchant-one')).updatedAt,
  });
  assert.deepEqual(await store.getForTransfer('merchant-one'), {
    bankCode: '044',
    bankName: 'Access Bank',
    accountName: 'Test Merchant',
    accountNumber: '0123456789',
  });
  assert.equal((await fs.readFile(file, 'utf8')).includes('0123456789'), false);
});

test('Paystack account lookup uses its bank code while saving Flutterwave payout code', async () => {
  const flutterwaveClient = {
    secretKey: 'test-flutterwave-key',
    getBanks: async () => [
      { code: '044', name: 'Access Bank Nigeria Plc' },
      { code: 'gtb-payout-code', name: 'Guaranty Trust Bank' },
    ],
  };
  const paystackClient = {
    getBanks: async () => [
      { code: '044', name: 'Access Bank', active: true },
      { code: '058', name: 'GTBank', active: true },
    ],
    resolveAccount: async (accountNumber, bankCode) => {
      assert.equal(accountNumber, '0123456789');
      assert.equal(bankCode, '058');
      return { account_number: '0123456789', account_name: 'Test Merchant' };
    },
  };

  const banks = matchPayoutBanks(
    await flutterwaveClient.getBanks(),
    await paystackClient.getBanks()
  );
  assert.deepEqual(banks, [
    { code: '044', paystackCode: '044', name: 'Access Bank Nigeria Plc' },
    { code: 'gtb-payout-code', paystackCode: '058', name: 'Guaranty Trust Bank' },
  ]);
  const resolved = await resolvePayoutAccount({
    flutterwaveClient,
    paystackClient,
    accountNumber: '0123456789',
    flutterwaveBankCode: 'gtb-payout-code',
    paystackBankCode: '058',
  });
  assert.equal(resolved.accountName, 'Test Merchant');
  assert.equal(resolved.bank.code, 'gtb-payout-code');
});

test('bank selection and account-name lookup work without Flutterwave configuration', async () => {
  const flutterwaveClient = {
    secretKey: '',
    getBanks: async () => {
      assert.fail('Flutterwave banks should not be requested when the server key is missing');
    },
  };
  const paystackClient = {
    getBanks: async () => [
      { code: '044', name: 'Access Bank', active: true },
      { code: '999', name: 'Inactive Bank', active: false },
    ],
    resolveAccount: async (accountNumber, bankCode) => {
      assert.equal(accountNumber, '0123456789');
      assert.equal(bankCode, '044');
      return { account_number: accountNumber, account_name: 'Test Merchant' };
    },
  };

  assert.deepEqual(await getPayoutBanks(flutterwaveClient, paystackClient), [
    {
      code: null,
      paystackCode: '044',
      name: 'Access Bank',
      payoutAvailable: false,
    },
  ]);
  const resolved = await resolvePayoutAccount({
    flutterwaveClient,
    paystackClient,
    accountNumber: '0123456789',
    paystackBankCode: '044',
  });
  assert.equal(resolved.accountName, 'Test Merchant');
  assert.equal(resolved.bank.payoutAvailable, false);
});

test('merchant can save an encrypted international account linked to existing API keys', async (t) => {
  const directory = await createTemporaryDirectory(t, 'merchant-international-');
  const user = { id: 'merchant-bank-test', email: 'merchant@example.com', role: 'merchant' };
  const payoutStore = new PayoutStore(
    path.join(directory, 'payouts.json'),
    'c'.repeat(64)
  );
  const developerStore = new DeveloperStore(path.join(directory, 'keys.json'));
  await Promise.all([payoutStore.initialize(), developerStore.initialize()]);
  const keys = await developerStore.create(user.id);
  const userStore = {
    findById: async (id) => (id === user.id ? user : null),
    publicUser: (record) => record,
  };
  const paystackClient = {
    getBanks: async () => [{ code: '044', name: 'Access Bank', active: true }],
    resolveAccount: async (accountNumber, bankCode) => ({
      account_number: accountNumber,
      account_name: bankCode === '044' ? 'Test Merchant' : '',
    }),
  };
  const app = express();
  app.use(express.json());
  app.use(
    '/api/merchant',
    createMerchantRouter(
      userStore,
      payoutStore,
      { secretKey: '' },
      paystackClient,
      { payoutDataEncryptionKey: 'c'.repeat(64) }
    )
  );
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/merchant`;
  const headers = { Authorization: `Bearer ${signAccessToken(user)}` };

  const bankResponse = await fetch(`${baseUrl}/banks`, { headers });
  assert.equal(bankResponse.status, 200);
  assert.deepEqual((await bankResponse.json()).banks, [
    {
      code: null,
      paystackCode: '044',
      name: 'Access Bank',
      payoutAvailable: false,
    },
  ]);

  const resolveResponse = await fetch(`${baseUrl}/payout-account/resolve`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      accountNumber: '0123456789',
      paystackBankCode: '044',
    }),
  });
  assert.equal(resolveResponse.status, 200);
  assert.deepEqual(await resolveResponse.json(), {
    bankName: 'Access Bank',
    accountName: 'Test Merchant',
  });

  const accountDetails = {
    accountHolderName: 'Test Merchant',
    country: 'United States',
    bankName: 'Example Bank',
    accountNumberOrIban: 'US12 3456 7890',
    swiftBic: 'EXAMUS33',
    routingCode: '123456789',
  };
  const saveResponse = await fetch(`${baseUrl}/international-payout-account`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(accountDetails),
  });
  assert.equal(saveResponse.status, 200);
  const savedAccount = (await saveResponse.json()).account;
  assert.deepEqual(savedAccount, {
    accountHolderName: 'Test Merchant',
    country: 'United States',
    bankName: 'Example Bank',
    accountNumberLast4: '7890',
    updatedAt: savedAccount.updatedAt,
  });
  assert.equal(await developerStore.findUserForSecret(keys.secretKey), user.id);
  const storedPayoutData = await fs.readFile(
    path.join(directory, 'payouts.json'),
    'utf8'
  );
  assert.equal(storedPayoutData.includes('US1234567890'), false);
  assert.equal(storedPayoutData.includes('EXAMUS33'), false);
});

test('only a verified hosted payment creates one net-of-fees transfer', async (t) => {
  const directory = await createTemporaryDirectory(t, 'multipay-payment-');
  const developerStore = new DeveloperStore(path.join(directory, 'keys.json'));
  const paymentStore = new PaymentStore(path.join(directory, 'payments.json'));
  const payoutStore = new PayoutStore(path.join(directory, 'payouts.json'), 'b'.repeat(64));
  await Promise.all([
    developerStore.initialize(),
    paymentStore.initialize(),
    payoutStore.initialize(),
  ]);
  const keys = await developerStore.create('merchant-one');
  await payoutStore.replace('merchant-one', {
    accountNumber: '0123456789',
    accountName: 'Test Merchant',
    bankCode: '044',
    bankName: 'Access Bank',
  });

  let reference;
  let verifiedStatus = 'failed';
  let transferCalls = 0;
  let verificationCalls = 0;
  let transferInput;
  let baseUrl;
  const flutterwaveClient = {
    initializePayment: async () => ({
      link: 'https://checkout.flutterwave.com/v3/hosted/pay/test',
    }),
    verifyTransaction: async () => {
      verificationCalls += 1;
      return {
        status: verifiedStatus,
        tx_ref: reference,
        amount: 1000,
        charged_amount: 1000,
        amount_settled: 980.6,
        currency: 'NGN',
      };
    },
    createTransfer: async (input) => {
      transferCalls += 1;
      transferInput = input;
      const callback = await fetch(`${baseUrl}/webhooks/flutterwave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'verif-hash': 'test-webhook-secret',
        },
        body: JSON.stringify({
          event: 'transfer.completed',
          data: {
            reference: input.reference,
            status: 'SUCCESSFUL',
            complete_message: 'Transfer completed',
          },
        }),
      });
      assert.equal(callback.status, 200);
      return { id: 12345 };
    },
  };
  const appConfig = {
    flutterwaveRedirectUrl: 'https://merchant.example/return',
    flutterwaveSecretHash: 'test-webhook-secret',
    flutterwaveAutoPayoutEnabled: true,
  };
  const app = express();
  app.use(express.json());
  app.use('/api', createPaymentsRouter({
    developerStore,
    paymentStore,
    payoutStore,
    flutterwaveClient,
    appConfig,
  }));
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const initialization = await fetch(`${baseUrl}/transactions/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${keys.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: 1000,
      currency: 'NGN',
      email: 'customer@example.com',
      name: 'Customer Example',
    }),
  });
  assert.equal(initialization.status, 201);
  const checkout = await initialization.json();
  reference = checkout.reference;
  assert.equal(checkout.checkoutUrl, 'https://checkout.flutterwave.com/v3/hosted/pay/test');

  const webhook = {
    event: 'charge.completed',
    data: { id: 789, tx_ref: reference },
  };
  const rejectedWebhook = await fetch(`${baseUrl}/webhooks/flutterwave`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'verif-hash': appConfig.flutterwaveSecretHash,
    },
    body: JSON.stringify(webhook),
  });
  assert.equal(rejectedWebhook.status, 200);
  assert.equal(verificationCalls, 1);
  assert.equal(transferCalls, 0);
  assert.equal((await paymentStore.getByReference(reference)).verificationStatus, 'rejected');

  verifiedStatus = 'successful';
  const secondInitialization = await fetch(`${baseUrl}/transactions/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${keys.secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: 1000,
      currency: 'NGN',
      email: 'customer@example.com',
      name: 'Customer Example',
    }),
  });
  assert.equal(secondInitialization.status, 201);
  reference = (await secondInitialization.json()).reference;
  const successfulWebhook = {
    event: 'charge.completed',
    data: { id: 790, tx_ref: reference },
  };
  const firstWebhook = await fetch(`${baseUrl}/webhooks/flutterwave`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'verif-hash': appConfig.flutterwaveSecretHash,
    },
    body: JSON.stringify(successfulWebhook),
  });
  assert.equal(firstWebhook.status, 200);
  assert.equal(verificationCalls, 2);
  assert.equal(transferCalls, 1);
  assert.equal(transferInput.amount, 980);
  assert.equal(transferInput.accountNumber, '0123456789');

  const duplicateWebhook = await fetch(`${baseUrl}/webhooks/flutterwave`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'verif-hash': appConfig.flutterwaveSecretHash,
    },
    body: JSON.stringify(successfulWebhook),
  });
  assert.equal(duplicateWebhook.status, 200);
  assert.equal(verificationCalls, 2);
  assert.equal(transferCalls, 1);

  await fetch(`${baseUrl}/webhooks/flutterwave`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'verif-hash': appConfig.flutterwaveSecretHash,
    },
    body: JSON.stringify({
      event: 'transfer.completed',
      data: {
        reference: transferInput.reference,
        status: 'SUCCESSFUL',
        complete_message: 'Transfer completed',
      },
    }),
  });
  assert.equal((await paymentStore.getByReference(reference)).payoutStatus, 'successful');
});
