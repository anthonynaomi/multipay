import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';

export default function CheckoutLayout() {
  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#172638] flex flex-col justify-between p-4">
      <header className="max-w-lg w-full mx-auto pt-4 flex items-center justify-between">
        <BrandLogo darkText />
        <Link
          to="/dashboard"
          className="text-xs font-semibold text-[#667085] hover:text-[#172638]"
        >
          ← Back to Dashboard
        </Link>
      </header>

      <main className="my-8">
        <Outlet />
      </main>

      <footer className="pb-4 text-center text-xs text-[#667085] flex items-center justify-center gap-1.5">
        <Lock className="w-3.5 h-3.5 text-[#16865B]" />
        <span>Secured by Multipay/Flutterwave</span>
      </footer>
    </div>
  );
}
