import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useMultipay();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle color theme"
      className={`p-2 rounded-lg border transition cursor-pointer ${
        isDark
          ? 'bg-[#101D2B] border-[#304052] text-[#AAB7C5] hover:text-white'
          : 'bg-[#F3F5F7] border-[#E5E9EF] text-[#172638] hover:border-[#FF713B]'
      }`}
    >
      {isDark ? <Sun className="w-4 h-4 text-[#FF713B]" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
