import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import { useMultipay } from '../../context/MultipayContext';
import RevenueChart from '../../components/charts/RevenueChart';

export default function AnalyticsPage() {
  const tc = useThemeClasses();
  const { transactions } = useMultipay();
  const peakHours = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, '0')}:00`,
    volume: 0,
  }));
  transactions.forEach((transaction) => {
    const createdAt = new Date(transaction.createdAt);
    if (Number.isNaN(createdAt.getTime())) return;
    const watHour = (createdAt.getUTCHours() + 1) % 24;
    peakHours[watHour].volume += 1;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Payment Analytics</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Conversion diagnostics and peak transaction windows (West Africa Time).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart />

        <div className={`p-5 rounded-xl border ${tc.cardBg}`}>
          <h3 className="text-base font-bold">Transactions by Hour (WAT)</h3>
          <p className={`text-xs mb-5 ${tc.textSecondary}`}>
            Transaction count in this workspace, grouped by hour
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakHours}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={tc.isDark ? '#304052' : '#E5E9EF'}
                  vertical={false}
                />
                <XAxis
                  dataKey="hour"
                  interval={2}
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
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tc.isDark ? '#1C2C3C' : '#FFFFFF',
                    borderColor: tc.isDark ? '#304052' : '#E5E9EF',
                    borderRadius: '10px',
                  }}
                />
                <Bar dataKey="volume" fill="#FF713B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
