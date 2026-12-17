import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import apiClient from '../../services/apiClient';

function messageFromError(error) {
  return error.response?.data?.error || 'The request could not be completed. Please try again.';
}

export default function ReceivingAccountForm() {
  const tc = useThemeClasses();
  const [banks, setBanks] = useState([]);
  const [savedAccount, setSavedAccount] = useState(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [resolvedAccount, setResolvedAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bankMenuOpen, setBankMenuOpen] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const bankPickerRef = useRef(null);
  const bankTriggerRef = useRef(null);

  const selectedBank = banks.find((bank) => bank.paystackCode === bankCode);
  const normalizedBankSearch = bankSearch.trim().toLocaleLowerCase();
  const filteredBanks = banks
    .filter((bank) => bank.name.toLocaleLowerCase().includes(normalizedBankSearch))
    .sort((left, right) => {
      const leftStartsWith = left.name.toLocaleLowerCase().startsWith(normalizedBankSearch);
      const rightStartsWith = right.name.toLocaleLowerCase().startsWith(normalizedBankSearch);
      return Number(rightStartsWith) - Number(leftStartsWith) || left.name.localeCompare(right.name);
    });

  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      const [banksResult, accountResult] = await Promise.allSettled([
        apiClient.get('/api/merchant/banks'),
        apiClient.get('/api/merchant/payout-account'),
      ]);
      if (!active) return;

      if (banksResult.status === 'fulfilled') {
        setBanks(banksResult.value.data.banks);
      } else {
        setError(messageFromError(banksResult.reason));
      }
      if (accountResult.status === 'fulfilled') {
        setSavedAccount(accountResult.value.data.account);
      } else if (banksResult.status === 'fulfilled') {
        setError(messageFromError(accountResult.reason));
      }
      setLoading(false);
    };
    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!bankMenuOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!bankPickerRef.current?.contains(event.target)) {
        setBankMenuOpen(false);
        setBankSearch('');
      }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [bankMenuOpen]);

  const resolveAccount = async (event) => {
    event.preventDefault();
    if (!selectedBank) return;
    setWorking(true);
    setError('');
    setSuccess('');
    setResolvedAccount(null);
    try {
      const { data } = await apiClient.post('/api/merchant/payout-account/resolve', {
        accountNumber,
        paystackBankCode: selectedBank.paystackCode,
      });
      setResolvedAccount(data);
    } catch (requestError) {
      setError(messageFromError(requestError));
    } finally {
      setWorking(false);
    }
  };

  const saveAccount = async () => {
    if (!selectedBank || !resolvedAccount) return;
    if (!selectedBank.payoutAvailable) {
      setError('This bank is not currently mapped for Flutterwave payouts. Select a supported bank or configure Flutterwave on the server.');
      return;
    }
    setWorking(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await apiClient.put('/api/merchant/payout-account', {
        accountNumber,
        paystackBankCode: selectedBank.paystackCode,
        expectedAccountName: resolvedAccount.accountName,
      });
      setSavedAccount(data.account);
      setResolvedAccount(null);
      setAccountNumber('');
      setBankCode('');
      setSuccess('Receiving account confirmed and saved securely.');
    } catch (requestError) {
      setError(messageFromError(requestError));
    } finally {
      setWorking(false);
    }
  };

  const removeAccount = async () => {
    if (!window.confirm('Remove this receiving account? New payment initialization will be blocked until another account is confirmed.')) {
      return;
    }
    setWorking(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.delete('/api/merchant/payout-account');
      setSavedAccount(null);
      setSuccess('Receiving account removed.');
    } catch (requestError) {
      setError(messageFromError(requestError));
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className={`p-6 rounded-xl border space-y-4 ${tc.cardBg}`}>
      <div>
        <h2 className="text-base font-bold">Developer Receiving Account</h2>
        <p className={`text-xs mt-1 ${tc.textSecondary}`}>
          Input receiving account for payments
        </p>
      </div>

      {error && (
        <p role="alert" className="p-3 rounded-lg border border-red-300 bg-red-50 text-sm text-red-700">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="p-3 rounded-lg border border-green-300 bg-green-50 text-sm text-green-800">
          {success}
        </p>
      )}

      {savedAccount && (
        <div className={`p-4 rounded-lg border space-y-1 ${tc.subtleBg}`}>
          <p className="text-sm font-semibold">{savedAccount.accountName}</p>
          <p className={`text-xs ${tc.textSecondary}`}>
            {savedAccount.bankName} •••• {savedAccount.accountNumberLast4}
          </p>
          <button
            type="button"
            onClick={removeAccount}
            disabled={working}
            className="mt-2 text-xs font-semibold text-red-600 disabled:opacity-50"
          >
            Remove account
          </button>
        </div>
      )}

      {loading ? (
        <p className={`text-sm ${tc.textSecondary}`}>Loading bank details…</p>
      ) : (
        <>
          {banks.length === 0 && !error && (
            <p className={`text-sm ${tc.textSecondary}`} role="status">
              No banks are currently available.
            </p>
          )}
          <form onSubmit={resolveAccount} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span id="payout-bank-label" className={`block text-xs font-semibold mb-1 ${tc.textSecondary}`}>
                  Bank
                </span>
                <div ref={bankPickerRef} className="relative">
                  <button
                    id="payout-bank"
                    ref={bankTriggerRef}
                    type="button"
                    aria-labelledby="payout-bank-label payout-bank-value"
                    aria-expanded={bankMenuOpen}
                    aria-controls="payout-bank-options"
                    disabled={banks.length === 0}
                    onClick={() => {
                      setBankSearch('');
                      setBankMenuOpen((open) => !open);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg border text-left disabled:opacity-50 ${tc.input}`}
                  >
                    <span id="payout-bank-value" className={selectedBank ? '' : tc.textSecondary}>
                      {selectedBank ? selectedBank.name : 'Select a bank'}
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <Search aria-hidden="true" className={`w-4 h-4 ${tc.textSecondary}`} />
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 transition-transform ${tc.textSecondary} ${bankMenuOpen ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </button>
                  {bankMenuOpen && (
                    <div className={`absolute z-20 mt-1 w-full rounded-lg border shadow-lg ${tc.cardBg}`}>
                      <div className="relative p-2">
                        <Search
                          aria-hidden="true"
                          className={`absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 ${tc.textSecondary}`}
                        />
                        <input
                          type="search"
                          autoFocus
                          aria-label="Search banks"
                          aria-controls="payout-bank-options"
                          value={bankSearch}
                          onChange={(event) => setBankSearch(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                              setBankMenuOpen(false);
                              setBankSearch('');
                              bankTriggerRef.current?.focus();
                            }
                          }}
                          placeholder="Search bank name"
                          className={`w-full pl-9 pr-3 py-2 rounded-md border text-sm ${tc.input}`}
                        />
                      </div>
                      <ul
                        id="payout-bank-options"
                        aria-label="Bank search results"
                        className="max-h-56 overflow-y-auto py-1"
                      >
                        {filteredBanks.map((bank) => (
                          <li key={bank.paystackCode}>
                            <button
                              type="button"
                              onClick={() => {
                                setBankCode(bank.paystackCode);
                                setResolvedAccount(null);
                                setError('');
                                setBankMenuOpen(false);
                                setBankSearch('');
                              }}
                              className={`w-full px-3.5 py-2 text-left text-sm hover:bg-black/5 ${
                                bank.paystackCode === bankCode ? 'font-semibold' : ''
                              }`}
                            >
                              <span>{bank.name}</span>
                              {!bank.payoutAvailable && (
                                <span className={`block text-xs ${tc.textSecondary}`}>
                                  Payout unavailable
                                </span>
                              )}
                            </button>
                          </li>
                        ))}
                        {filteredBanks.length === 0 && (
                          <li className={`px-3.5 py-2 text-sm ${tc.textSecondary}`}>
                            No matching banks
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label htmlFor="payout-account-number" className={`block text-xs font-semibold mb-1 ${tc.textSecondary}`}>
                  Account Number
                </label>
                <input
                  id="payout-account-number"
                  required
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={10}
                  pattern="[0-9]{10}"
                  value={accountNumber}
                  onChange={(event) => {
                    setAccountNumber(event.target.value.replace(/\D/g, '').slice(0, 10));
                    setResolvedAccount(null);
                    setError('');
                  }}
                  placeholder="10-digit account number"
                  className={`w-full px-3.5 py-2 rounded-lg border ${tc.input}`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={working || banks.length === 0 || !selectedBank || accountNumber.length !== 10}
              className="px-4 py-2 rounded-lg bg-[#FF713B] text-white text-xs font-semibold disabled:opacity-50"
            >
              {working ? 'Checking with Paystack…' : 'Continue'}
            </button>
          </form>
        </>
      )}

      {resolvedAccount && selectedBank && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payout-confirm-title"
            className="w-full max-w-md rounded-xl border bg-white p-6 shadow-xl space-y-4 text-[#172638]"
          >
            <div>
              <h3 id="payout-confirm-title" className="text-lg font-bold">
                Confirm receiving account
              </h3>
              <p className="text-xs text-[#667085] mt-1">
                Paystack identified this account holder. Confirm the details before Flutterwave can send payouts here.
              </p>
            </div>
            <div className="p-4 rounded-lg border border-[#E5E9EF] bg-[#F8FAFC] space-y-1">
              <p className="text-xs text-[#667085]">Account holder</p>
              <p className="font-semibold">{resolvedAccount.accountName}</p>
              <p className="text-sm text-[#667085]">{resolvedAccount.bankName}</p>
              <p className="text-xs text-[#667085] font-mono">
                Account ending in {accountNumber.slice(-4)}
              </p>
            </div>
            {!selectedBank.payoutAvailable && (
              <p role="status" className="text-sm text-amber-700">
                Account name verified, but this bank cannot be saved for payouts until Flutterwave bank mapping is available.
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                disabled={working}
                onClick={() => setResolvedAccount(null)}
                className="px-4 py-2 rounded-lg border text-xs font-semibold disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={working || !selectedBank.payoutAvailable}
                onClick={saveAccount}
                className="px-4 py-2 rounded-lg bg-[#FF713B] text-white text-xs font-semibold disabled:opacity-50"
              >
                {working ? 'Saving…' : 'Confirm and Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
