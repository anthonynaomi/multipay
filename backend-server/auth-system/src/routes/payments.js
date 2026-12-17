import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';

const initializeSchema = z.object({
  amount: z.number().int().positive().max(100_000_000),
  currency: z.literal('NGN'),
  email: z.string().trim().email().max(254),
  name: z.string().trim().min(2).max(120),
});

function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || !left || !right) {
    return false;
  }
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function apiSecretFromRequest(req) {
  const header = req.get('authorization');
  return header?.startsWith('Bearer ') ? header.slice(7) : '';
}

function checkoutLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'checkout.flutterwave.com';
  } catch {
    return false;
  }
}

async function processChargeWebhook({
  payload,
  paymentStore,
  payoutStore,
  flutterwaveClient,
  appConfig,
}) {
  const eventData = payload?.data;
  if (payload?.event !== 'charge.completed' || !eventData?.tx_ref || !eventData?.id) {
    return;
  }

  const intent = await paymentStore.getByReference(String(eventData.tx_ref));
  if (!intent) return;

  const claimed = await paymentStore.claimVerification(
    intent.reference,
    eventData.id
  );
  if (!claimed) return;

  let verified;
  try {
    verified = await flutterwaveClient.verifyTransaction(eventData.id);
  } catch (error) {
    await paymentStore.resetVerification(intent.reference);
    throw error;
  }

  const settledAmount = Number(verified?.amount_settled);
  const chargedAmount = Number(verified?.charged_amount ?? verified?.amount);
  const verifiedAmount = Number(verified?.amount);
  const valid =
    verified?.status === 'successful' &&
    verified.tx_ref === intent.reference &&
    verified.currency === intent.currency &&
    Number.isFinite(verifiedAmount) &&
    verifiedAmount >= intent.amount &&
    Number.isFinite(settledAmount) &&
    settledAmount > 0 &&
    settledAmount <= chargedAmount;

  if (!valid) {
    await paymentStore.update(intent.reference, (payment) => {
      payment.status = 'verification_rejected';
      payment.verificationStatus = 'rejected';
    });
    return;
  }

  await paymentStore.markVerified(intent.reference, {
    settledAmount,
    transactionId: eventData.id,
  });

  if (!appConfig.flutterwaveAutoPayoutEnabled) {
    await paymentStore.updatePayout(intent.reference, 'disabled');
    return;
  }

  let payoutAccount;
  try {
    payoutAccount = await payoutStore.getForTransfer(intent.userId);
  } catch (error) {
    await paymentStore.updatePayout(intent.reference, 'failed', {
      payoutError: 'Payout account could not be decrypted.',
    });
    throw error;
  }
  if (!payoutAccount) {
    await paymentStore.updatePayout(intent.reference, 'failed', {
      payoutError: 'Merchant payout account is not configured.',
    });
    return;
  }

  const payout = await paymentStore.claimPayout(intent.reference);
  if (!payout) return;

  const amount = Math.floor(settledAmount);
  if (amount < 1) {
    await paymentStore.updatePayout(intent.reference, 'failed', {
      payoutError: 'Verified net settlement is below the minimum transfer amount.',
    });
    return;
  }

  try {
    const transfer = await flutterwaveClient.createTransfer({
      accountNumber: payoutAccount.accountNumber,
      bankCode: payoutAccount.bankCode,
      accountName: payoutAccount.accountName,
      amount,
      reference: payout.transferReference,
    });
    await paymentStore.updatePayoutFromInitiation(intent.reference, 'processing', {
      payoutAmount: amount,
      flutterwaveTransferId: transfer.id ?? null,
    });
  } catch (error) {
    await paymentStore.updatePayoutFromInitiation(intent.reference, 'unknown', {
      payoutAmount: amount,
      payoutError: 'Transfer outcome could not be confirmed. Reconcile it in Flutterwave before retrying.',
    });
    throw error;
  }
}

async function processTransferWebhook({ payload, paymentStore }) {
  if (payload?.event !== 'transfer.completed' || !payload.data?.reference) return;
  const status = String(payload.data.status || '').toUpperCase();
  const payoutStatus =
    status === 'SUCCESSFUL'
      ? 'successful'
      : status === 'FAILED'
        ? 'failed'
        : 'processing';
  await paymentStore.updatePayoutByTransferReference(
    payload.data.reference,
    payoutStatus,
    { transferMessage: String(payload.data.complete_message || '').slice(0, 250) }
  );
}

export function createPaymentsRouter({
  developerStore,
  paymentStore,
  payoutStore,
  flutterwaveClient,
  appConfig,
}) {
  const router = express.Router();

  router.post('/transactions/initialize', async (req, res, next) => {
    const userId = await developerStore.findUserForSecret(apiSecretFromRequest(req));
    if (!userId) return res.status(401).json({ error: 'Valid API secret key required.' });

    const parsed = initializeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid transaction details. Only NGN checkout is currently supported.',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    try {
      if (!appConfig.flutterwaveRedirectUrl) {
        return res.status(503).json({
          error: 'Set FLUTTERWAVE_REDIRECT_URL on the server before accepting payments.',
        });
      }
      if (!appConfig.flutterwaveAutoPayoutEnabled) {
        return res.status(503).json({
          error: 'Automatic payouts are disabled until Flutterwave credentials and payout settings are verified.',
        });
      }
      const payoutAccount = await payoutStore.getForTransfer(userId);
      if (!payoutAccount) {
        return res.status(409).json({
          error: 'Save and confirm a merchant payout account before accepting payments.',
        });
      }

      const reference = `mp_${crypto.randomUUID()}`;
      await paymentStore.createIntent({ reference, userId, ...parsed.data });
      try {
        const payment = await flutterwaveClient.initializePayment({
          reference,
          ...parsed.data,
        });
        if (!checkoutLink(payment?.link)) {
          await paymentStore.markInitializationFailed(reference);
          return res.status(502).json({ error: 'Flutterwave returned an invalid checkout link.' });
        }
        await paymentStore.setCheckoutUrl(reference, payment.link);
        return res.status(201).json({ reference, checkoutUrl: payment.link });
      } catch (error) {
        await paymentStore.markInitializationFailed(reference);
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  router.post('/webhooks/flutterwave', async (req, res, next) => {
    if (!safeEqual(req.get('verif-hash'), appConfig.flutterwaveSecretHash)) {
      return res.status(401).json({ error: 'Invalid Flutterwave webhook signature.' });
    }

    try {
      await processChargeWebhook({
        payload: req.body,
        paymentStore,
        payoutStore,
        flutterwaveClient,
        appConfig,
      });
      await processTransferWebhook({ payload: req.body, paymentStore });
      return res.status(200).end();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
