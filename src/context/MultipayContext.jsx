import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import apiClient from '../services/apiClient';
import { generateReference } from '../utils/formatters';

const MultipayContext = createContext(null);

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('multipay_user') || 'null');
  } catch {
    return null;
  }
}

function getStoredUserId() {
  const user = getStoredUser();
  return typeof user?.id === 'string' ? user.id : null;
}

function getStoredUserName() {
  const name = getStoredUser()?.name;
  return typeof name === 'string' && name.trim() ? name.trim() : 'Multipay';
}

export function MultipayProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('multipay_theme') || 'light');
  const [environment, setEnvironment] = useState('live');
  const [displayCurrency, setDisplayCurrency] = useState('NGN');
  const [transactions, setTransactions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [paymentLinks, setPaymentLinks] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [webhookLogs, setWebhookLogs] = useState([]);
  const [workspaceOwnerId, setWorkspaceOwnerId] = useState(null);
  const [workspaceError, setWorkspaceError] = useState('');
  const workspaceOwnerRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('multipay_theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const resetWorkspace = () => {
      setWorkspaceOwnerId(null);
      setEnvironment('live');
      setDisplayCurrency('NGN');
      setTransactions([]);
      setCustomers([]);
      setPaymentLinks([]);
      setSettlements([]);
      setNotifications([]);
      setWebhookLogs([]);
    };

    const loadWorkspace = async () => {
      const userId = localStorage.getItem('multipay_merchant_token')
        ? getStoredUserId()
        : null;
      workspaceOwnerRef.current = userId;
      setWorkspaceOwnerId(null);
      setWorkspaceError('');
      resetWorkspace();

      if (!userId) return;

      try {
        const { data } = await apiClient.get('/api/workspace');
        if (workspaceOwnerRef.current !== userId) return;
        const workspace = data.workspace;
        setEnvironment(workspace.environment);
        setDisplayCurrency(workspace.displayCurrency);
        setTransactions(workspace.transactions);
        setCustomers(workspace.customers);
        setPaymentLinks(
          workspace.paymentLinks.map((link) => ({
            ...link,
            merchantName: link.merchantName || getStoredUserName(),
          }))
        );
        setSettlements(workspace.settlements);
        setNotifications(workspace.notifications);
        setWebhookLogs(workspace.webhookLogs);
        setWorkspaceOwnerId(userId);
      } catch (error) {
        if (workspaceOwnerRef.current !== userId) return;
        console.error('Unable to load merchant workspace', error);
        setWorkspaceError('Your workspace could not be loaded. Please try again.');
      }
    };

    loadWorkspace();
    window.addEventListener('multipay-auth-change', loadWorkspace);
    return () => {
      workspaceOwnerRef.current = null;
      window.removeEventListener('multipay-auth-change', loadWorkspace);
    };
  }, []);

  useEffect(() => {
    if (!workspaceOwnerId || workspaceOwnerRef.current !== workspaceOwnerId) return;

    const workspace = {
      environment,
      displayCurrency,
      transactions,
      customers,
      paymentLinks,
      settlements,
      notifications,
      webhookLogs,
    };
    const saveTimeout = window.setTimeout(async () => {
      if (workspaceOwnerRef.current !== workspaceOwnerId) return;
      try {
        await apiClient.put('/api/workspace', workspace);
        setWorkspaceError('');
      } catch (error) {
        if (workspaceOwnerRef.current !== workspaceOwnerId) return;
        console.error('Unable to save merchant workspace', error);
        setWorkspaceError('Your workspace changes could not be saved.');
      }
    }, 300);

    return () => window.clearTimeout(saveTimeout);
  }, [
    workspaceOwnerId,
    environment,
    displayCurrency,
    transactions,
    customers,
    paymentLinks,
    settlements,
    notifications,
    webhookLogs,
  ]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const createPaymentLink = (payload) => {
    const slug =
      payload.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Math.floor(100 + Math.random() * 900);

    const newLink = {
      id: `lnk_${Date.now()}`,
      title: payload.title,
      slug,
      merchantName: getStoredUserName(),
      amount: Number(payload.amount),
      currency: payload.currency || 'NGN',
      description: payload.description || 'Instant digital payment powered by multipay.',
      active: true,
      conversions: 0,
      totalCollected: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setPaymentLinks((prev) => [newLink, ...prev]);
    return newLink;
  };

  const togglePaymentLinkStatus = (id) => {
    setPaymentLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, active: !l.active } : l))
    );
  };

  const recordCheckoutPayment = ({
    customerName,
    customerEmail,
    amount,
    currency,
    channel,
    bankOrBrand,
    status = 'Success',
    linkSlug,
  }) => {
    const ref = generateReference();
    const numericAmount = Number(amount);
    const fee =
      currency === 'NGN'
        ? Math.min(numericAmount * 0.015 + 100, 2000)
        : Number((numericAmount * 0.039).toFixed(2));

    const newTx = {
      id: `txn_${Date.now()}`,
      reference: ref,
      customerName,
      customerEmail,
      amount: numericAmount,
      fee,
      currency,
      channel,
      bankOrBrand,
      status,
      mode: environment,
      createdAt: new Date().toISOString(),
      timeline: [
        { step: `Checkout initialized via ${channel}`, time: 'Just now' },
        {
          step:
            status === 'Success'
              ? 'Payment verified & settled to merchant ledger'
              : 'Issuer declined transaction',
          time: 'Just now',
        },
      ],
    };

    setTransactions((prev) => [newTx, ...prev]);

    if (status === 'Success') {
      setCustomers((prev) => {
        const existing = prev.find(
          (c) => c.email.toLowerCase() === customerEmail.toLowerCase()
        );
        const ngnEquivalent = currency === 'USD' ? numericAmount * 1580 : numericAmount;
        if (existing) {
          return prev.map((c) =>
            c.id === existing.id
              ? {
                  ...c,
                  totalSpentNgn: c.totalSpentNgn + ngnEquivalent,
                  txCount: c.txCount + 1,
                  lastActive: new Date().toISOString().slice(0, 10),
                }
              : c
          );
        }
        return [
          {
            id: `cus_${Date.now()}`,
            name: customerName,
            email: customerEmail,
            phone: '+234 800 000 0000',
            location: 'Lagos, Nigeria',
            totalSpentNgn: ngnEquivalent,
            txCount: 1,
            lastActive: new Date().toISOString().slice(0, 10),
            status: 'Verified',
          },
          ...prev,
        ];
      });

      if (linkSlug) {
        setPaymentLinks((prev) =>
          prev.map((l) =>
            l.slug === linkSlug
              ? {
                  ...l,
                  conversions: l.conversions + 1,
                  totalCollected: l.totalCollected + numericAmount,
                }
              : l
          )
        );
      }
    }

    setWebhookLogs((prev) => [
      {
        id: `wh_${Date.now()}`,
        event: status === 'Success' ? 'charge.success' : 'charge.failed',
        reference: ref,
        endpoint: 'https://api.lagosventures.ng/webhooks/multipay',
        status: 200,
        time: 'Just now',
      },
      ...prev,
    ]);

    setNotifications((prev) => [
      {
        id: `ntf_${Date.now()}`,
        title: status === 'Success' ? 'New Payment Received' : 'Payment Failed',
        body: `${customerName} • ${currency} ${numericAmount.toLocaleString()} (${channel})`,
        time: 'Just now',
        unread: true,
      },
      ...prev,
    ]);

    return newTx;
  };

  const refundTransaction = (txId) => {
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === txId
          ? {
              ...tx,
              status: 'Refunded',
              timeline: [
                ...tx.timeline,
                { step: 'Full refund issued from Merchant Dashboard', time: 'Just now' },
              ],
            }
          : tx
      )
    );
  };

  const triggerTestWebhook = (eventType = 'charge.success') => {
    const log = {
      id: `wh_${Date.now()}`,
      event: eventType,
      reference: generateReference(),
      endpoint: 'https://api.lagosventures.ng/webhooks/multipay',
      status: 200,
      time: 'Just now',
    };
    setWebhookLogs((prev) => [log, ...prev]);
    return log;
  };

  return (
    <MultipayContext.Provider
      value={{
        theme,
        toggleTheme,
        environment,
        setEnvironment,
        displayCurrency,
        setDisplayCurrency,
        transactions,
        customers,
        paymentLinks,
        settlements,
        notifications,
        markAllNotificationsRead,
        createPaymentLink,
        togglePaymentLinkStatus,
        recordCheckoutPayment,
        refundTransaction,
        webhookLogs,
        triggerTestWebhook,
        workspaceError,
      }}
    >
      {children}
    </MultipayContext.Provider>
  );
}

export function useMultipay() {
  const ctx = useContext(MultipayContext);
  if (!ctx) throw new Error('useMultipay must be used inside MultipayProvider');
  return ctx;
}
