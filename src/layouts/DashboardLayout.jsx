import React, { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from '../components/navigation/Sidebar';
import Navbar from '../components/navigation/Navbar';
import { useMultipay } from '../context/MultipayContext';
import { useThemeClasses } from '../hooks/useThemeClasses';

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { workspaceError } = useMultipay();
  const tc = useThemeClasses();
  const token = localStorage.getItem('multipay_merchant_token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className={`min-h-screen flex ${tc.pageBg}`}>
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onOpenSidebar={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {workspaceError && (
            <p
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {workspaceError}
            </p>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
