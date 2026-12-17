# Multipay Authentication System

An Express authentication API for the Multipay project.

## Features

- User registration and login
- Short-lived JWT access tokens
- Rotating refresh tokens
- Logout and token revocation
- Password changes that revoke existing refresh tokens
- Zod request validation
- JSON file persistence for local development
- Persistent, isolated workspace data for each merchant account
- Per-merchant public/secret API key generation, one-time secret display, and rotation cooldown
- Paystack account-name lookup mapped to Flutterwave payout banks and encrypted merchant account storage
- Hosted NGN checkout initialization, server-side payment verification, and optional idempotent net payouts
- Server-side Paystack account-name verification (not payment collection)

## Setup

1. Copy `.env.example` to `.env`.
2. Replace both JWT secrets with separate long random values.
3. Generate a 32-byte encryption key using `openssl rand -hex 32` and set `PAYOUT_DATA_ENCRYPTION_KEY`.
4. Install dependencies:
   ```bash
   npm install
   ```
5. Start the server:
   ```bash
   npm run dev
   ```

The API runs at `http://localhost:4000` by default.

## Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Login |
| `POST` | `/api/auth/refresh` | Rotate refresh token |
| `POST` | `/api/auth/logout` | Revoke refresh token |
| `GET` | `/api/auth/me` | Get current user |
| `PATCH` | `/api/auth/password` | Change password |
| `GET` | `/api/workspace` | Load the signed-in merchant's workspace |
| `PUT` | `/api/workspace` | Save the signed-in merchant's workspace |
| `GET` | `/api/developer/keys` | Get current key metadata (never returns a secret) |
| `POST` | `/api/developer/keys` | Generate a key pair (secret is returned once) |
| `POST` | `/api/developer/keys/rotate` | Rotate keys; the third rotation starts a 20-minute cooldown |
| `GET` | `/api/merchant/banks` | List active Paystack banks and indicate which are mapped for Flutterwave payouts |
| `GET` | `/api/merchant/payout-account` | Get the signed-in merchant's masked account |
| `POST` | `/api/merchant/payout-account/resolve` | Resolve bank and account name before confirmation |
| `PUT` | `/api/merchant/payout-account` | Re-resolve and save a confirmed, encrypted account |
| `DELETE` | `/api/merchant/payout-account` | Remove the signed-in merchant's receiving account |
| `GET` | `/api/merchant/international-payout-account` | Get the signed-in merchant's masked international account |
| `PUT` | `/api/merchant/international-payout-account` | Save international account details encrypted at rest |
| `POST` | `/api/transactions/initialize` | Initialize a hosted NGN payment using the merchant secret key |
| `POST` | `/api/webhooks/flutterwave` | Verify charge webhooks and initiate configured net payouts |

Passwords require at least 12 characters, including uppercase, lowercase, and numeric characters.
Workspace data is stored separately from account credentials in `data/workspaces.json`. Each workspace request is authenticated and scoped to the user ID in its access token.
Developer keys, payout accounts, and payment intents are stored in separate JSON files. Secret API keys are stored as hashes; payout account details use AES-256-GCM encryption. Keep `PAYOUT_DATA_ENCRYPTION_KEY` stable and backed up or saved account details will no longer be decryptable. International account setup is associated with the merchant user ID that existing developer keys resolve to; Multipay API keys authenticate merchants to Multipay and are never forwarded to Flutterwave. International transfers remain disabled until a verified per-merchant balance and payout flow are implemented. The current simulated checkout is not connected to the payment API and can never trigger a bank transfer.

Automatic payments are disabled by default. To enable them, configure sandbox Flutterwave credentials, a redirect URL, a webhook secret hash that matches the Flutterwave dashboard, and a 32-byte payout encryption key before setting `FLUTTERWAVE_AUTO_PAYOUT_ENABLED=true`. Enable API transfers and satisfy Flutterwave's dashboard balance/IP-whitelisting requirements before live use. The webhook verifies each charge with Flutterwave and only then transfers the provider-reported net settlement amount, rounded down to whole NGN. USD payouts are not supported by this flow. A transfer with an uncertain provider response is marked for reconciliation rather than retried automatically.

`PAYSTACK_SECRET_KEY` is used only by the backend to list Nigerian banks and verify account names. Banks remain selectable when Flutterwave is not configured, but saving an account for payouts requires an available Flutterwave bank mapping. Add provider keys to the backend `.env` file; they are not checked into source control and must never be exposed in frontend code. Flutterwave remains responsible for checkout transactions and payouts.

## Example

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Kemi Adeyemi","email":"kemi@example.com","password":"SecurePassword123"}'
```
