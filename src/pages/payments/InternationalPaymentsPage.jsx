import React, { useEffect, useState } from 'react';
import { CircleDollarSign, X } from 'lucide-react';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import apiClient from '../../services/apiClient';

const EMPTY_ACCOUNT_DETAILS = {
  accountHolderName: '',
  country: '',
  bankName: '',
  accountNumberOrIban: '',
  swiftBic: '',
  routingCode: '',
};

function messageFromError(error) {
  return error.response?.data?.error || 'The request could not be completed. Please try again.';
}

export default function InternationalPaymentsPage() {
  const tc = useThemeClasses();
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [savedAccount, setSavedAccount] = useState(null);
  const [accountDetails, setAccountDetails] = useState(EMPTY_ACCOUNT_DETAILS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/api/merchant/international-payout-account')
      .then(({ data }) => {
        if (active) setSavedAccount(data.account);
      })
      .catch((requestError) => {
        if (active) setError(messageFromError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const closeModal = () => {
    setModalOpen(false);
    setNotice('');
    setError('');
    setAccountDetails(EMPTY_ACCOUNT_DETAILS);
  };

  useEffect(() => {
    if (!modalOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [modalOpen]);

  const saveAccount = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const { data } = await apiClient.put(
        '/api/merchant/international-payout-account',
        accountDetails
      );
      setSavedAccount(data.account);
      setNotice('USD payout account saved securely and linked to your merchant API account. Transfers remain disabled.');
      setModalOpen(false);
      setAccountDetails(EMPTY_ACCOUNT_DETAILS);
    } catch (requestError) {
      setError(messageFromError(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">International Payments</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Set up an account for USD payouts using your existing merchant API keys.
        </p>
      </div>
      {error && !modalOpen && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && !modalOpen && (
        <p role="status" className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          {notice}
        </p>
      )}
      {savedAccount && (
        <div className={`rounded-xl border p-5 ${tc.cardBg}`}>
          <p className="font-semibold">{savedAccount.accountHolderName}</p>
          <p className={`mt-1 text-sm ${tc.textSecondary}`}>
            {savedAccount.bankName} · {savedAccount.country} ·•••• {savedAccount.accountNumberLast4}
          </p>
          <p className={`mt-2 text-xs ${tc.textSecondary}`}>
            Linked to your existing merchant API account
          </p>
        </div>
      )}
      <div className={`flex min-h-56 items-center justify-center rounded-xl border p-8 ${tc.cardBg}`}>
        <button
          type="button"
          onClick={() => {
            setError('');
            setNotice('');
            setAccountDetails(EMPTY_ACCOUNT_DETAILS);
            setModalOpen(true);
          }}
          disabled={loading || saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#FF713B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#e55f2c]"
        >
          <CircleDollarSign aria-hidden="true" className="h-5 w-5" />
          {loading ? 'Loading…' : savedAccount ? 'Update USD payout' : 'Create USD payout'}
        </button>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="international-payout-title"
            className={`max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border p-6 shadow-xl ${tc.cardBg}`}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="international-payout-title" className="text-lg font-bold">
                  USD payout account details
                </h2>
                <p className={`mt-1 text-sm ${tc.textSecondary}`}>
                  Enter the account details for your international payout.
                </p>
                <p className={`mt-1 text-xs ${tc.textSecondary}`}>
                  For security, enter all details again when replacing a saved account.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={closeModal}
                className={`rounded-md p-1 ${tc.textSecondary}`}
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveAccount} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="usd-account-holder" className={`mb-1 block text-xs font-semibold ${tc.textSecondary}`}>
                    Account holder name
                  </label>
                  <input
                    id="usd-account-holder"
                    required
                    autoComplete="name"
                    value={accountDetails.accountHolderName}
                    onChange={(event) => setAccountDetails((current) => ({
                      ...current,
                      accountHolderName: event.target.value,
                    }))}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm ${tc.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="usd-account-country" className={`mb-1 block text-xs font-semibold ${tc.textSecondary}`}>
                    Country
                  </label>
                  <input
                    id="usd-account-country"
                    required
                    autoComplete="country-name"
                    placeholder="Country or region"
                    value={accountDetails.country}
                    onChange={(event) => setAccountDetails((current) => ({
                      ...current,
                      country: event.target.value,
                    }))}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm ${tc.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="usd-bank-name" className={`mb-1 block text-xs font-semibold ${tc.textSecondary}`}>
                    Bank name
                  </label>
                  <input
                    id="usd-bank-name"
                    required
                    autoComplete="organization"
                    value={accountDetails.bankName}
                    onChange={(event) => setAccountDetails((current) => ({
                      ...current,
                      bankName: event.target.value,
                    }))}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm ${tc.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="usd-account-number" className={`mb-1 block text-xs font-semibold ${tc.textSecondary}`}>
                    Account number or IBAN
                  </label>
                  <input
                    id="usd-account-number"
                    required
                    autoComplete="off"
                    value={accountDetails.accountNumberOrIban}
                    onChange={(event) => setAccountDetails((current) => ({
                      ...current,
                      accountNumberOrIban: event.target.value,
                    }))}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm ${tc.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="usd-swift-code" className={`mb-1 block text-xs font-semibold ${tc.textSecondary}`}>
                    SWIFT / BIC
                  </label>
                  <input
                    id="usd-swift-code"
                    required
                    autoComplete="off"
                    value={accountDetails.swiftBic}
                    onChange={(event) => setAccountDetails((current) => ({
                      ...current,
                      swiftBic: event.target.value,
                    }))}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm uppercase ${tc.input}`}
                  />
                </div>
                <div>
                  <label htmlFor="usd-routing-code" className={`mb-1 block text-xs font-semibold ${tc.textSecondary}`}>
                    Routing / sort code (if applicable)
                  </label>
                  <input
                    id="usd-routing-code"
                    autoComplete="off"
                    value={accountDetails.routingCode}
                    onChange={(event) => setAccountDetails((current) => ({
                      ...current,
                      routingCode: event.target.value,
                    }))}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm ${tc.input}`}
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className={`rounded-lg border px-4 py-2 text-sm font-semibold ${tc.subtleBg}`}
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#FF713B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e55f2c] disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
