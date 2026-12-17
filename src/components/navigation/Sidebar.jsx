import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Link2,
  Users,
  Landmark,
  BarChart3,
  CreditCard,
  Globe,
  Code2,
  Settings,
  ExternalLink,
  X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import apiClient from '../../services/apiClient';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/dashboard/links', label: 'Payment Links', icon: Link2 },
  { to: '/dashboard/customers', label: 'Customers', icon: Users },
  { to: '/dashboard/settlements', label: 'Settlements', icon: Landmark },
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/dashboard/payments', label: 'Payments', icon: CreditCard },
  { to: '/dashboard/international-payments', label: 'International Payments', icon: Globe },
  { to: '/dashboard/developers', label: 'Developers & API', icon: Code2 },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const tc = useThemeClasses();
  const handleLogout = () => {
    const refreshToken = localStorage.getItem('multipay_refresh_token');
    if (refreshToken) {
      apiClient.post('/api/auth/logout', { refreshToken }).catch((error) => {
        console.error('Unable to revoke refresh token', error);
      });
    }
    localStorage.removeItem('multipay_merchant_token');
    localStorage.removeItem('multipay_refresh_token');
    localStorage.removeItem('multipay_user');
    window.dispatchEvent(new Event('multipay-auth-change'));
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 border-r flex flex-col transition-transform duration-200 ${
          tc.cardBg
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className={`h-16 px-6 border-b flex items-center justify-between ${tc.border}`}>
          <BrandLogo darkText={!tc.isDark} to="/dashboard" />
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 rounded-md text-[#667085]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-4 flex-1 space-y-1 overflow-y-auto">
          <p className={`px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider ${tc.textSecondary}`}>
            Merchant Workspace
          </p>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#FF713B] text-white shadow-xs'
                    : `${tc.textSecondary} hover:bg-[#FFF4EF] hover:text-[#172638] dark:hover:bg-[#101D2B] dark:hover:text-white`
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>

        <div className={`p-4 border-t ${tc.border}`}>
          <Link
            to="/checkout"
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#FFF4EF] text-[#172638] border border-[#FF713B]/30 text-xs font-semibold hover:bg-[#FF713B] hover:text-white transition"
          >
            <span>Open Live Checkout</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/login"
            onClick={handleLogout}
            className={`mt-2 w-full flex items-center justify-center px-3.5 py-2.5 rounded-lg border text-xs font-semibold ${tc.subtleBg}`}
          >
            Sign out
          </Link>
        </div>
      </aside>
    </>
  );
}
