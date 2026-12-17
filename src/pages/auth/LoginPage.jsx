import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Clock3, X } from 'lucide-react';
import apiClient from '../../services/apiClient';

const RECENT_ACCOUNTS_KEY = 'multipay_recent_accounts';
const MAX_RECENT_ACCOUNTS = 5;

function readRecentAccounts() {
  try {
    const accounts = JSON.parse(localStorage.getItem(RECENT_ACCOUNTS_KEY) || '[]');
    if (!Array.isArray(accounts)) return [];
    return accounts.filter(
      (account) =>
        typeof account?.email === 'string' &&
        typeof account?.name === 'string'
    );
  } catch {
    return [];
  }
}

export default function LoginPage() {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const passwordInputRef = useRef(null);
  const accountMenuRef = useRef(null);
  const credentialRequestRef = useRef(0);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [recentAccounts, setRecentAccounts] = useState(readRecentAccounts);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [credentialMessage, setCredentialMessage] = useState('');

  useEffect(() => {
    const closeMenuOnOutsideClick = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };
    const closeMenuOnEscape = (event) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };

    document.addEventListener('mousedown', closeMenuOnOutsideClick);
    document.addEventListener('keydown', closeMenuOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeMenuOnOutsideClick);
      document.removeEventListener('keydown', closeMenuOnEscape);
    };
  }, []);

  const rememberAccount = (user) => {
    const accounts = [
      { name: user.name, email: user.email },
      ...recentAccounts.filter((account) => account.email !== user.email),
    ].slice(0, MAX_RECENT_ACCOUNTS);
    localStorage.setItem(RECENT_ACCOUNTS_KEY, JSON.stringify(accounts));
    setRecentAccounts(accounts);
  };

  const removeRecentAccount = (accountEmail) => {
    const accounts = recentAccounts.filter(
      (account) => account.email !== accountEmail
    );
    localStorage.setItem(RECENT_ACCOUNTS_KEY, JSON.stringify(accounts));
    setRecentAccounts(accounts);
  };

  const saveBrowserCredential = () => {
    const PasswordCredentialConstructor = window.PasswordCredential;
    if (
      !formRef.current ||
      typeof PasswordCredentialConstructor !== 'function' ||
      !navigator.credentials?.store
    ) {
      return;
    }

    try {
      const credential = new PasswordCredentialConstructor(formRef.current);
      navigator.credentials.store(credential).catch((credentialError) => {
        console.warn(
          'The browser could not save this password credential. Its native password manager may still offer to save it.',
          credentialError
        );
      });
    } catch (credentialError) {
      console.error('Unable to create browser password credential', credentialError);
    }
  };

  const selectRecentAccount = async (account) => {
    setEmail(account.email);
    setPassword('');
    setMode('login');
    setError('');
    setCredentialMessage('');
    setAccountMenuOpen(false);

    const requestId = ++credentialRequestRef.current;
    const focusPassword = () => {
      window.setTimeout(() => passwordInputRef.current?.focus(), 0);
    };
    if (!navigator.credentials?.get) {
      setCredentialMessage('Use your browser password manager or enter your password.');
      focusPassword();
      return;
    }

    try {
      const credential = await navigator.credentials.get({
        password: true,
        mediation: 'optional',
      });
      if (requestId !== credentialRequestRef.current) return;
      if (
        credential?.id?.toLowerCase() === account.email.toLowerCase() &&
        typeof credential.password === 'string'
      ) {
        setPassword(credential.password);
      } else {
        setCredentialMessage('Use your browser password manager or enter your password.');
        focusPassword();
      }
    } catch (credentialError) {
      if (requestId !== credentialRequestRef.current) return;
      if (
        credentialError.name !== 'NotSupportedError' &&
        credentialError.name !== 'NotAllowedError'
      ) {
        console.error('Unable to retrieve browser password credential', credentialError);
      }
      setCredentialMessage('Use your browser password manager or enter your password.');
      focusPassword();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint =
        mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register' ? { name, email, password } : { email, password };
      const { data } = await apiClient.post(endpoint, payload);

      localStorage.setItem('multipay_merchant_token', data.accessToken);
      localStorage.setItem('multipay_refresh_token', data.refreshToken);
      localStorage.setItem('multipay_user', JSON.stringify(data.user));
      rememberAccount(data.user);
      saveBrowserCredential();
      window.dispatchEvent(new Event('multipay-auth-change'));
      navigate('/dashboard');
    } catch (err) {
      const fieldError = err.response?.data?.details
        ? Object.values(err.response.data.details).flat()[0]
        : null;
      setError(
        fieldError ||
          err.response?.data?.error ||
          'Unable to connect to the authentication server'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">
            {mode === 'register'
              ? 'Create Merchant Account'
              : 'Sign in to Merchant Portal'}
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Access your settlements, payment links, and API tools.
          </p>
        </div>

        <div className="relative shrink-0" ref={accountMenuRef}>
          <button
            type="button"
            aria-label="Choose a recent account"
            aria-expanded={accountMenuOpen}
            aria-haspopup="menu"
            onClick={() => setAccountMenuOpen((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E9EF] px-2.5 py-2 text-xs font-semibold text-[#667085] hover:border-[#FF713B] hover:text-[#FF713B]"
          >
            <Clock3 className="h-4 w-4" />
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {accountMenuOpen && (
            <div
              role="menu"
              aria-label="Recent accounts"
              className="absolute right-0 top-full z-20 mt-2 w-72 rounded-xl border border-[#E5E9EF] bg-white p-2 shadow-lg"
            >
              <p className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                Recent accounts
              </p>
              {recentAccounts.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[#667085]">
                  Accounts you sign in to will appear here.
                </p>
              ) : (
                <div className="space-y-1">
                  {recentAccounts.map((account) => (
                    <div
                      key={account.email}
                      className="flex items-center rounded-lg hover:bg-[#F3F5F7]"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => selectRecentAccount(account)}
                        className="min-w-0 flex-1 px-2 py-2 text-left"
                      >
                        <span className="block truncate text-xs font-semibold text-[#172638]">
                          {account.name}
                        </span>
                        <span className="block truncate text-[11px] text-[#667085]">
                          {account.email}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${account.email} from recent accounts`}
                        onClick={() => removeRecentAccount(account.email)}
                        className="mr-1 rounded-md p-1.5 text-[#667085] hover:bg-white hover:text-[#D94B4B]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {mode === 'register' && (
        <div>
          <label className="block text-xs font-semibold mb-1.5">Full Name</label>
          <input
            type="text"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E9EF] text-sm outline-none focus:border-[#FF713B]"
          />
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold mb-1.5">Work Email</label>
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E9EF] text-sm outline-none focus:border-[#FF713B]"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1.5">Password</label>
        <input
          type="password"
          name="password"
          ref={passwordInputRef}
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setCredentialMessage('');
          }}
          required
          minLength={12}
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E9EF] text-sm outline-none focus:border-[#FF713B]"
        />
        {credentialMessage && (
          <p className="mt-1.5 text-xs text-[#667085]" role="status">
            {credentialMessage}
          </p>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 rounded-lg bg-[#FF713B] hover:bg-[#e55f2c] text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
      >
        {submitting
          ? 'Please wait...'
          : mode === 'register'
            ? 'Create Account'
            : 'Continue to Dashboard'}
      </button>

      <button
        type="button"
        onClick={() => {
          setMode((current) => (current === 'login' ? 'register' : 'login'));
          setError('');
        }}
        className="w-full text-xs font-semibold text-[#667085] hover:text-[#FF713B] cursor-pointer"
      >
        {mode === 'login'
          ? 'New to Multipay? Create an account'
          : 'Already have an account? Sign in'}
      </button>
    </form>
  );
}
