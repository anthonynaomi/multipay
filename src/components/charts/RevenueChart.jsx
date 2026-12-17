import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import { useMultipay } from '../../context/MultipayContext';

export default function RevenueChart() {
  const [range, setRange] = useState('7D');
  const tc = useThemeClasses();
  const { transactions, displayCurrency } = useMultipay();

  const dayCount = range === '7D' ? 7 : 30;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const data = Array.from({ length: dayCount }, (_, index) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (dayCount - index - 1));
    const dayTransactions = transactions.filter((transaction) => {
      const createdAt = new Date(transaction.createdAt);
      return (
        transaction.status === 'Success' &&
        createdAt.getFullYear() === day.getFullYear() &&
        createdAt.getMonth() === day.getMonth() &&
        createdAt.getDate() === day.getDate()
      );
    });
    const amount = dayTransactions.reduce((total, transaction) => {
      const numericAmount = Number(transaction.amount) || 0;
      if (transaction.currency === displayCurrency) return total + numericAmount;
      return total + (displayCurrency === 'NGN' ? numericAmount * 1580 : numericAmount / 1580);
    }, 0);

    return {
      label:
        dayCount === 7
          ? day.toLocaleDateString('en', { weekday: 'short' })
          : `${day.getMonth() + 1}/${day.getDate()}`,
      value: amount,
    };
  });

  return (
    <div className={`p-5 rounded-xl border ${tc.cardBg}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-bold">Gross Payment Volume</h3>
          <p className={`text-xs ${tc.textSecondary}`}>
            Settled inflows across NIP transfers, cards, and USSD
          </p>
        </div>
        <div className={`flex rounded-lg p-0.5 border text-xs font-semibold ${tc.subtleBg}`}>
          {['7D', '30D'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-3 py-1 rounded-md cursor-pointer transition ${
                range === r ? 'bg-[#FF713B] text-white' : tc.textSecondary
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="mpOrangeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#FF713B" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#FF713B" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={tc.isDark ? '#304052' : '#E5E9EF'}
              vertical={false}
            />
            <XAxis
              dataKey="label"
              interval={range === '30D' ? 4 : 0}
              stroke={tc.isDark ? '#AAB7C5' : '#667085'}
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke={tc.isDark ? '#AAB7C5' : '#667085'}
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) =>
                displayCurrency === 'USD'
                  ? `$${(v / 1000).toFixed(1)}k`
                  : `₦${(v / 1000000).toFixed(1)}M`
              }
            />
            <Tooltip
              contentStyle={{
                backgroundColor: tc.isDark ? '#1C2C3C' : '#FFFFFF',
                borderColor: tc.isDark ? '#304052' : '#E5E9EF',
                borderRadius: '10px',
                color: tc.isDark ? '#FFFFFF' : '#172638',
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#FF713B"
              strokeWidth={2.5}
              fill="url(#mpOrangeFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
