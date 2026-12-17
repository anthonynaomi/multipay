import React from 'react';
import { Outlet } from 'react-router-dom';
import BrandLogo from '../components/common/BrandLogo';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#172638] flex flex-col justify-center items-center p-4">
      <div className="mb-6">
        <BrandLogo darkText />
      </div>
      <div className="w-full max-w-md bg-white border border-[#E5E9EF] rounded-2xl p-6 sm:p-8 shadow-xs">
        <Outlet />
      </div>
    </div>
  );
}
