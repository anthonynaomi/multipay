import express from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate.js';

const accountSchema = z.object({
  accountNumber: z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit Nigerian account number.'),
  paystackBankCode: z.string().trim().min(1).max(20),
});

const confirmAccountSchema = accountSchema.extend({
  expectedAccountName: z.string().trim().min(1).max(120),
});

const internationalAccountSchema = z.object({
  accountHolderName: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(80),
  bankName: z.string().trim().min(2).max(120),
  accountNumberOrIban: z
    .string()
    .trim()
    .min(4)
    .max(64)
    .regex(/^[a-z0-9 -]+$/i),
  swiftBic: z.string().trim().regex(/^[a-z0-9]{8}(?:[a-z0-9]{3})?$/i),
  routingCode: z.string().trim().max(20).regex(/^[a-z0-9 -]*$/i).default(''),
});

function normalizeAccountName(value) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');
}

function requireEncryptionKey(config) {
  if (!/^[\da-f]{64}$/i.test(config.payoutDataEncryptionKey || '')) {
    const error = new Error(
      'Payout account encryption is not configured. Set PAYOUT_DATA_ENCRYPTION_KEY on the server.'
    );
    error.status = 503;
    error.expose = true;
    throw error;
  }
}

function normalizedBankName(name) {
  const normalized = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(bank|plc|limited|ltd|nigeria|of|the|microfinance|mfb)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
  const aliases = {
    gt: 'guarantytrust',
    gtbank: 'guarantytrust',
    uba: 'unitedbankforafrica',
    unitedforafrica: 'unitedbankforafrica',
    firstcitymonument: 'firstcitymonumentbank',
    fcmb: 'firstcitymonumentbank',
  };
  return aliases[normalized] || normalized;
}

export function matchPayoutBanks(flutterwaveBanks, paystackBanks) {
  const flutterwaveGroups = new Map();
  const paystackGroups = new Map();

  for (const bank of flutterwaveBanks) {
    if (typeof bank.code !== 'string' || typeof bank.name !== 'string') continue;
    const key = normalizedBankName(bank.name);
    flutterwaveGroups.set(key, [...(flutterwaveGroups.get(key) || []), bank]);
  }
  for (const bank of paystackBanks) {
    if (
      bank.active === false ||
      bank.is_deleted === true ||
      typeof bank.code !== 'string' ||
      typeof bank.name !== 'string'
    ) {
      continue;
    }
    const key = normalizedBankName(bank.name);
    paystackGroups.set(key, [...(paystackGroups.get(key) || []), bank]);
  }

  const pairs = [];
  for (const [key, flutterwaveMatches] of flutterwaveGroups) {
    const paystackMatches = paystackGroups.get(key) || [];
    if (flutterwaveMatches.length !== 1 || paystackMatches.length !== 1) continue;
    pairs.push({
      code: flutterwaveMatches[0].code,
      paystackCode: paystackMatches[0].code,
      name: flutterwaveMatches[0].name,
    });
  }
  return pairs.sort((left, right) => left.name.localeCompare(right.name));
}

function activePaystackBanks(paystackBanks) {
  return paystackBanks.filter(
    (bank) =>
      bank.active !== false &&
      bank.is_deleted !== true &&
      typeof bank.code === 'string' &&
      typeof bank.name === 'string'
  );
}

export async function getPayoutBanks(flutterwaveClient, paystackClient) {
  const paystackBanks = activePaystackBanks(await paystackClient.getBanks());
  if (!flutterwaveClient.secretKey) {
    return paystackBanks
      .map((bank) => ({
        code: null,
        paystackCode: bank.code,
        name: bank.name,
        payoutAvailable: false,
      }))
      .sort((left, right) => left.name.localeCompare(right.name));
  }

  const flutterwaveBanks = await flutterwaveClient.getBanks('NG');
  const payoutBanks = matchPayoutBanks(flutterwaveBanks, paystackBanks);
  const mappedBanks = new Map(payoutBanks.map((bank) => [bank.paystackCode, bank]));
  return paystackBanks
    .map((bank) => {
      const payoutBank = mappedBanks.get(bank.code);
      return {
        code: payoutBank?.code || null,
        paystackCode: bank.code,
        name: payoutBank?.name || bank.name,
        payoutAvailable: Boolean(payoutBank),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function resolvePayoutAccount({
  flutterwaveClient,
  paystackClient,
  accountNumber,
  paystackBankCode,
}) {
  const banks = await getPayoutBanks(flutterwaveClient, paystackClient);
  const bank = banks.find((item) => item.paystackCode === paystackBankCode);
  if (!bank) {
    const error = new Error('Select a valid Nigerian bank.');
    error.status = 400;
    throw error;
  }

  const result = await paystackClient.resolveAccount(accountNumber, paystackBankCode);
  if (
    typeof result?.account_name !== 'string' ||
    String(result.account_number) !== accountNumber
  ) {
    const error = new Error('Paystack could not confirm this account.');
    error.status = 422;
    throw error;
  }
  return { bank, accountName: result.account_name.trim() };
}

export function createMerchantRouter(
  userStore,
  payoutStore,
  flutterwaveClient,
  paystackClient,
  appConfig
) {
  const router = express.Router();
  router.use(authenticate(userStore));

  router.get('/banks', async (_req, res, next) => {
    try {
      return res.json({ banks: await getPayoutBanks(flutterwaveClient, paystackClient) });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/payout-account', async (req, res, next) => {
    try {
      return res.json({ account: await payoutStore.get(req.user.id) });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/international-payout-account', async (req, res, next) => {
    try {
      return res.json({
        account: await payoutStore.getInternational(req.user.id),
      });
    } catch (error) {
      return next(error);
    }
  });

  router.put('/international-payout-account', async (req, res, next) => {
    const parsed = internationalAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid international payout account details.',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    try {
      requireEncryptionKey(appConfig);
      const account = await payoutStore.replaceInternational(req.user.id, {
        ...parsed.data,
        accountNumberOrIban: parsed.data.accountNumberOrIban.replace(/\s+/g, ''),
        swiftBic: parsed.data.swiftBic.toUpperCase(),
        routingCode: parsed.data.routingCode.replace(/\s+/g, ''),
      });
      return res.json({ account });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/payout-account/resolve', async (req, res, next) => {
    const parsed = accountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid payout account details.',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    try {
      const { bank, accountName } = await resolvePayoutAccount({
        flutterwaveClient,
        paystackClient,
        ...parsed.data,
      });
      return res.json({ bankName: bank.name, accountName });
    } catch (error) {
      return next(error);
    }
  });

  router.put('/payout-account', async (req, res, next) => {
    const parsed = confirmAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid payout account details.',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    try {
      requireEncryptionKey(appConfig);
      const { bank, accountName } = await resolvePayoutAccount({
        flutterwaveClient,
        paystackClient,
        ...parsed.data,
      });
      if (!bank.payoutAvailable || !bank.code) {
        const error = new Error(
          'This bank is not currently mapped for Flutterwave payouts. Configure Flutterwave on the server or select a supported bank.'
        );
        error.status = 503;
        error.expose = true;
        throw error;
      }
      if (
        normalizeAccountName(accountName) !==
        normalizeAccountName(parsed.data.expectedAccountName)
      ) {
        return res.status(409).json({
          error: 'The confirmed account name no longer matches Paystack’s account details. Resolve it again.',
        });
      }

      const account = await payoutStore.replace(req.user.id, {
        accountNumber: parsed.data.accountNumber,
        accountName,
        bankCode: bank.code,
        bankName: bank.name,
      });
      return res.json({ account });
    } catch (error) {
      return next(error);
    }
  });

  router.delete('/payout-account', async (req, res, next) => {
    try {
      await payoutStore.remove(req.user.id);
      return res.status(204).send();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
