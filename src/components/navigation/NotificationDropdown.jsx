import React, { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';

export default function NotificationDropdown() {
  const { notifications, markAllNotificationsRead } = useMultipay();
  const tc = useThemeClasses();
  const [open, setOpen] = useState(false);

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`relative p-2 rounded-lg border transition cursor-pointer ${tc.subtleBg} ${tc.textPrimary}`}
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF713B] text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute right-0 mt-2 w-80 rounded-xl border shadow-lg z-50 overflow-hidden ${tc.cardBg}`}
        >
          <div className={`px-4 py-3 border-b flex items-center justify-between ${tc.border}`}>
            <span className="text-sm font-semibold">Notifications</span>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs text-[#FF713B] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark read
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-[#E5E9EF] dark:divide-[#304052]">
            {notifications.map((item) => (
              <div key={item.id} className="px-4 py-3 text-sm">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{item.title}</p>
                  <span className={`text-[11px] ${tc.textSecondary}`}>{item.time}</span>
                </div>
                <p className={`text-xs mt-0.5 ${tc.textSecondary}`}>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
