import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import BrandLogo from '../components/common/BrandLogo';

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-white text-[#172638] flex flex-col">
      <header className="border-b border-[#E5E9EF] bg-white/95 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo darkText />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#667085]">
            <a href="#rails" className="hover:text-[#172638] transition">Payment Rails</a>
            <a href="#pricing" className="hover:text-[#172638] transition">Pricing</a>
            <Link to="/dashboard/developers" className="hover:text-[#172638] transition">
              Developers
            </Link>
            <Link to="/checkout" className="hover:text-[#172638] transition">
              Live Checkout
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-semibold text-[#172638] hover:text-[#FF713B] transition"
            >
              Sign in
            </Link>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-lg bg-[#FF713B] hover:bg-[#e55f2c] text-white text-sm font-semibold transition"
            >
              Merchant Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#E5E9EF] bg-[#F3F5F7] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo darkText />
          <p className="text-xs text-[#667085]">
            Payments made simple. Business made easier. • Licensed PSP Infrastructure (Lagos, Nigeria)
          </p>
        </div>
      </footer>
    </div>
  );
}
