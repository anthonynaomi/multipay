import React from 'react';
import StatusBadge from '../common/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { useThemeClasses } from '../../hooks/useThemeClasses';

export default function TransactionTable({ transactions, onSelectTransaction }) {
  const tc = useThemeClasses();

  return (
    <div className={`rounded-xl border overflow-hidden ${tc.cardBg}`}>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className={`border-b text-[11px] font-semibold uppercase tracking-wider ${tc.border} ${tc.textSecondary}`}>
              <th className="py-3.5 px-4">Reference</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Amount</th>
              <th className="py-3.5 px-4">Channel</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Date</th>
            </tr>
          </thead>
          <tbody className={`divide-y text-sm ${tc.isDark ? 'divide-[#304052]' : 'divide-[#E5E9EF]'}`}>
            {transactions.map((tx) => (
              <tr
                key={tx.id}
                onClick={() => onSelectTransaction && onSelectTransaction(tx)}
                className={`cursor-pointer transition ${tc.tableHover}`}
              >
                <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#FF713B]">
                  {tx.reference}
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-medium">{tx.customerName}</div>
                  <div className={`text-xs ${tc.textSecondary}`}>{tx.customerEmail}</div>
                </td>
                <td className="py-3.5 px-4 font-semibold">
                  {formatCurrency(tx.amount, tx.currency)}
                </td>
                <td className="py-3.5 px-4 text-xs">
                  <div>{tx.channel}</div>
                  <div className={tc.textSecondary}>{tx.bankOrBrand}</div>
                </td>
                <td className="py-3.5 px-4">
                  <StatusBadge status={tx.status} />
                </td>
                <td className={`py-3.5 px-4 text-xs ${tc.textSecondary}`}>
                  {formatDateTime(tx.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
