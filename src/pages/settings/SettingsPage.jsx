import React, { useState } from 'react';
import { useThemeClasses } from '../../hooks/useThemeClasses';

export default function SettingsPage() {
  const tc = useThemeClasses();
  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('multipay_user') || 'null');
    } catch {
      return null;
    }
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Account Settings</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Profile information for the signed-in merchant account.
        </p>
      </div>

      <div className={`p-6 rounded-xl border space-y-4 ${tc.cardBg}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className={`block text-xs font-semibold mb-1 ${tc.textSecondary}`}>
              Account Name
            </label>
            <input
              readOnly
              aria-label="Account name"
              value={currentUser?.name || ''}
              placeholder="Account name"
              className={`w-full px-3.5 py-2 rounded-lg border ${tc.input}`}
            />
          </div>
          <div>
            <label className={`block text-xs font-semibold mb-1 ${tc.textSecondary}`}>
              Account Email
            </label>
            <input
              readOnly
              aria-label="Account email"
              value={currentUser?.email || ''}
              placeholder="Account email"
              className={`w-full px-3.5 py-2 rounded-lg border ${tc.input}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
