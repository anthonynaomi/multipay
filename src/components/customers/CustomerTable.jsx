import React from 'react';
import StatusBadge from '../common/StatusBadge';
import { formatCurrency } from '../../utils/formatters';
import { useThemeClasses } from '../../hooks/useThemeClasses';

export default function CustomerTable({ customers }) {
  const tc = useThemeClasses();

  return (
    <div className={`rounded-xl border overflow-hidden ${tc.cardBg}`}>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className={`border-b text-[11px] font-semibold uppercase tracking-wider ${tc.border} ${tc.textSecondary}`}>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Location</th>
              <th className="py-3.5 px-4">Transactions</th>
              <th className="py-3.5 px-4">Lifetime Value</th>
              <th className="py-3.5 px-4">Status</th>
            </tr>
          </thead>
          <tbody className={`divide-y text-sm ${tc.isDark ? 'divide-[#304052]' : 'divide-[#E5E9EF]'}`}>
            {customers.map((cus) => (
              <tr key={cus.id} className={`transition ${tc.tableHover}`}>
                <td className="py-3.5 px-4">
                  <div className="font-semibold">{cus.name}</div>
                  <div className={`text-xs ${tc.textSecondary}`}>{cus.email}</div>
                </td>
                <td className={`py-3.5 px-4 text-xs ${tc.textSecondary}`}>{cus.location}</td>
                <td className="py-3.5 px-4 font-medium">{cus.txCount}</td>
                <td className="py-3.5 px-4 font-semibold">
                  {formatCurrency(cus.totalSpentNgn, 'NGN')}
                </td>
                <td className="py-3.5 px-4">
                  <StatusBadge status={cus.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
