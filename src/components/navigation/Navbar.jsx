import React from 'react';
import { Menu } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import ThemeToggle from '../common/ThemeToggle';
import NotificationDropdown from './NotificationDropdown';

export default function Navbar({ onOpenSidebar }) {
  const { environment, setEnvironment, displayCurrency, setDisplayCurrency } = useMultipay();
  const tc = useThemeClasses();
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('multipay_user') || 'null');
    } catch {
      return null;
    }
  })();

  return (
    <header
      className={`h-16 px-4 lg:px-8 border-b flex items-center justify-between sticky top-0 z-20 ${tc.cardBg}`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className={`lg:hidden p-2 rounded-lg border ${tc.subtleBg}`}
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <span className="text-sm font-semibold">
            {currentUser?.name || 'Merchant Workspace'}
          </span>
          {currentUser?.email && (
            <span className={`hidden sm:inline text-xs ml-2 ${tc.textSecondary}`}>
              • {currentUser.email}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Currency Toggle */}
        <div className={`flex rounded-lg p-0.5 border text-xs font-semibold ${tc.subtleBg}`}>
          {['NGN', 'USD'].map((cur) => (
            <button
              key={cur}
              type="button"
              onClick={() => setDisplayCurrency(cur)}
              className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                displayCurrency === cur
                  ? 'bg-[#172638] text-white'
                  : tc.textSecondary
              }`}
            >
              {cur}
            </button>
          ))}
        </div>

        {/* Live / Test Mode Switch */}
        <button
          type="button"
          onClick={() => setEnvironment((e) => (e === 'live' ? 'test' : 'live'))}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition ${
            environment === 'live'
              ? 'bg-[#16865B]/12 text-[#16865B] border-[#16865B]/30'
              : 'bg-[#D99A27]/15 text-[#D99A27] border-[#D99A27]/30'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-current" />
          {environment === 'live' ? 'Live Mode' : 'Test Mode'}
        </button>

        <NotificationDropdown />
        <ThemeToggle />
      </div>
    </header>
  );
}
