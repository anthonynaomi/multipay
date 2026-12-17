import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useThemeClasses } from '../../hooks/useThemeClasses';

export default function RevenueCard({ title, value, delta, subtitle, icon: Icon }) {
  const tc = useThemeClasses();

  return (
    <div className={`p-5 rounded-xl border transition ${tc.cardBg}`}>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium uppercase tracking-wider ${tc.textSecondary}`}>
          {title}
        </span>
        {Icon && (
          <span className="w-9 h-9 rounded-lg bg-[#FFF4EF] text-[#FF713B] flex items-center justify-center">
            <Icon className="w-4 h-4" />
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <h3 className="text-2xl font-bold tracking-tight">{value}</h3>
        {delta && (
          <span className="inline-flex items-center text-xs font-semibold text-[#16865B]">
            <ArrowUpRight className="w-3.5 h-3.5" />
            {delta}
          </span>
        )}
      </div>
      {subtitle && <p className={`mt-1.5 text-xs ${tc.textSecondary}`}>{subtitle}</p>}
    </div>
  );
}
