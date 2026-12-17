import React, { useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, RefreshCw, Send } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import StatusBadge from '../../components/common/StatusBadge';
import apiClient from '../../services/apiClient';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

const CODE_SNIPPETS = {
  curl: `curl -X POST ${API_BASE_URL}/api/transactions/initialize \\
  -H "Authorization: Bearer $MULTIPAY_SECRET_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"customer@example.com","name":"Customer Name","amount":24500,"currency":"NGN"}'`,
  python: `import os
import httpx

resp = httpx.post(
    "${API_BASE_URL}/api/transactions/initialize",
    headers={"Authorization": f"Bearer {os.environ['MULTIPAY_SECRET_KEY']}"},
    json={"email": "customer@example.com", "name": "Customer Name",
          "amount": 24500, "currency": "NGN"},
)
resp.raise_for_status()
print(resp.json()["checkoutUrl"])`,
};

function messageFromError(error) {
  return error.response?.data?.error || 'The request could not be completed. Please try again.';
}

export default function DevelopersPage() {
  const { webhookLogs, triggerTestWebhook } = useMultipay();
  const tc = useThemeClasses();
  const [keys, setKeys] = useState(null);
  const [secretKey, setSecretKey] = useState('');
  const [revealSecret, setRevealSecret] = useState(false);
  const [lang, setLang] = useState('curl');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [clock, setClock] = useState(Date.now());

  useEffect(() => {
    let active = true;
    apiClient.get('/api/developer/keys')
      .then(({ data }) => {
        if (active) setKeys(data.keys);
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

  const issueKeys = async (rotate = false) => {
    setWorking(true);
    setError('');
    setSecretKey('');
    setRevealSecret(false);
    try {
      const { data } = await apiClient.post(
        rotate ? '/api/developer/keys/rotate' : '/api/developer/keys'
      );
      const { secretKey: oneTimeSecret, ...keyMetadata } = data.keys;
      setKeys(keyMetadata);
      setSecretKey(oneTimeSecret);
    } catch (requestError) {
      const retryAt = requestError.response?.data?.retryAt;
      setError(
        retryAt
          ? `${messageFromError(requestError)} Available at ${new Date(retryAt).toLocaleTimeString()}.`
          : messageFromError(requestError)
      );
    } finally {
      setWorking(false);
    }
  };

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(secretKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError('Clipboard access was denied. Select and copy the key manually.');
    }
  };

  useEffect(() => {
    if (!keys?.rotateAvailableAt) return undefined;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [keys?.rotateAvailableAt]);

  const rotateAvailableAt = keys?.rotateAvailableAt
    ? new Date(keys.rotateAvailableAt)
    : null;
  const rotationBlocked = rotateAvailableAt && rotateAvailableAt.getTime() > clock;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Developer Portal & Webhooks</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Manage your server-issued API keys, start hosted NGN payments, and inspect webhook test events.
        </p>
      </div>

      {error && (
        <p role="alert" className="p-3 rounded-lg border border-red-300 bg-red-50 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className={`p-5 rounded-xl border space-y-4 ${tc.cardBg}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold">API Credentials</h2>
            <p className={`mt-1 text-xs ${tc.textSecondary}`}>
              Secret keys are hashed on the server and shown only once when generated or rotated.
            </p>
          </div>
          <KeyRound className="w-5 h-5 text-[#FF713B] shrink-0" />
        </div>

        {loading ? (
          <p className={`text-sm ${tc.textSecondary}`}>Loading API credentials…</p>
        ) : keys?.publicKey ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className={`block text-xs font-semibold mb-1 ${tc.textSecondary}`}>
                Public Key
              </label>
              <input
                readOnly
                value={keys.publicKey}
                className={`w-full px-3.5 py-2 rounded-lg border font-mono text-xs ${tc.input}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold mb-1 ${tc.textSecondary}`}>
                Secret Key
              </label>
              {secretKey ? (
                <div className="flex gap-2">
                  <input
                    readOnly
                    aria-label="New secret key, shown once"
                    type={revealSecret ? 'text' : 'password'}
                    value={secretKey}
                    className={`w-full px-3.5 py-2 rounded-lg border font-mono text-xs ${tc.input}`}
                  />
                  <button
                    type="button"
                    aria-label={revealSecret ? 'Hide secret key' : 'Reveal secret key'}
                    onClick={() => setRevealSecret((visible) => !visible)}
                    className={`px-3 rounded-lg border cursor-pointer ${tc.subtleBg}`}
                  >
                    {revealSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={copySecret}
                    className={`px-3 rounded-lg border cursor-pointer ${tc.subtleBg}`}
                    aria-label="Copy secret key"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ) : (
                <input
                  readOnly
                  type="password"
                  value="Secret key is only available immediately after generation."
                  aria-label="Secret key unavailable after initial display"
                  className={`w-full px-3.5 py-2 rounded-lg border text-xs ${tc.input}`}
                />
              )}
            </div>
          </div>
        ) : (
          <p className={`text-sm ${tc.textSecondary}`}>No API keys have been generated for this account.</p>
        )}

        {secretKey && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
            Save this secret key now. It cannot be retrieved after leaving this page.
            <button
              type="button"
              onClick={() => {
                setSecretKey('');
                setRevealSecret(false);
              }}
              className="ml-2 underline font-semibold"
            >
              I saved it
            </button>
          </div>
        )}

        {!loading && (
          <div className="flex flex-wrap items-center gap-3">
            {!keys?.publicKey ? (
              <button
                type="button"
                disabled={working}
                onClick={() => issueKeys()}
                className="px-4 py-2 rounded-lg bg-[#FF713B] text-white text-xs font-semibold disabled:opacity-50"
              >
                {working ? 'Generating…' : 'Generate API Keys'}
              </button>
            ) : (
              <button
                type="button"
                disabled={working || rotationBlocked}
                onClick={() => {
                  if (window.confirm('Rotating keys immediately invalidates the current secret key. Continue?')) {
                    issueKeys(true);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#FF713B] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {working ? 'Rotating…' : 'Rotate Keys'}
              </button>
            )}
            {keys?.publicKey && (
              <span className={`text-xs ${tc.textSecondary}`}>
                {rotationBlocked
                  ? `Rotation available at ${rotateAvailableAt.toLocaleTimeString()}.`
                  : `${keys.rotationsRemaining} rotations remaining before the 20-minute cooldown.`}
              </span>
            )}
          </div>
        )}
      </div>

      <div className={`p-5 rounded-xl border space-y-3 ${tc.cardBg}`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Initialize a Hosted NGN Payment</h2>
            <p className={`text-xs mt-1 ${tc.textSecondary}`}>
              This server endpoint returns a Flutterwave checkout URL. It is unavailable until provider and payout configuration is complete.
            </p>
          </div>
          <div className={`flex rounded-lg p-0.5 border text-xs font-semibold ${tc.subtleBg}`}>
            {['curl', 'python'].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setLang(key)}
                className={`px-3 py-1 rounded-md uppercase cursor-pointer ${
                  lang === key ? 'bg-[#FF713B] text-white' : tc.textSecondary
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
        <pre className="p-4 rounded-xl bg-[#101D2B] text-white text-xs overflow-x-auto leading-relaxed">
          {CODE_SNIPPETS[lang]}
        </pre>
      </div>

      <div className={`p-5 rounded-xl border space-y-4 ${tc.cardBg}`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Webhook Test Events</h2>
            <p className={`text-xs ${tc.textSecondary}`}>
              Local workspace test entries only; not a delivery to a live merchant endpoint.
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerTestWebhook('charge.success')}
            className="px-3.5 py-2 rounded-lg bg-[#FF713B] hover:bg-[#e55f2c] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Add Test Event
          </button>
        </div>

        <div className="space-y-2">
          {webhookLogs.map((log) => (
            <div
              key={log.id}
              className={`p-3 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-xs ${tc.subtleBg}`}
            >
              <div className="flex items-center gap-3">
                <StatusBadge status="Success" />
                <span className="font-mono font-bold text-[#FF713B]">{log.event}</span>
                <span className="font-mono">{log.reference}</span>
              </div>
              <span className={tc.textSecondary}>HTTP {log.status} • {log.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
