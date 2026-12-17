import React from 'react';
import { Link } from 'react-router-dom';

export default function BrandLogo({ darkText = true, showMark = true, to = '/' }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 select-none group">
      {showMark && (
        <span className="w-8 h-8 rounded-lg bg-[#172638] flex items-center justify-center border border-[#304052]/40 shadow-xs">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M4 18V6L12 13L20 6V18"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="18" r="2.2" fill="#FF713B" />
          </svg>
        </span>
      )}
      <span
        className={`text-xl font-extrabold tracking-tight ${
          darkText ? 'text-[#172638]' : 'text-white'
        }`}
      >
        multipay<span className="text-[#FF713B]">.</span>
      </span>
    </Link>
  );
}
