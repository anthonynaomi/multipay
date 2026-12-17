import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MultipayProvider } from './context/MultipayContext';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import AuthLayout from './layouts/AuthLayout';
import CheckoutLayout from './layouts/CheckoutLayout';

import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import DashboardOverview from './pages/dashboard/DashboardOverview';
import TransactionsPage from './pages/transactions/TransactionsPage';
import PaymentLinksPage from './pages/payments/PaymentLinksPage';
import SettlementsPage from './pages/payments/SettlementsPage';
import PaymentsPage from './pages/payments/PaymentsPage';
import InternationalPaymentsPage from './pages/payments/InternationalPaymentsPage';
import CustomersPage from './pages/customers/CustomersPage';
import AnalyticsPage from './pages/analytics/AnalyticsPage';
import DevelopersPage from './pages/developers/DevelopersPage';
import SettingsPage from './pages/settings/SettingsPage';
import CheckoutPage from './pages/checkout/CheckoutPage';

export default function App() {
  return (
    <MultipayProvider>
      <Routes>
        {/* Public Marketing Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
        </Route>

        {/* Merchant Authentication */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Merchant Dashboard & Developer Portal */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="links" element={<PaymentLinksPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="settlements" element={<SettlementsPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="international-payments" element={<InternationalPaymentsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="developers" element={<DevelopersPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        {/* Standalone Customer Checkout */}
        <Route element={<CheckoutLayout />}>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/checkout/:slug" element={<CheckoutPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MultipayProvider>
  );
}
