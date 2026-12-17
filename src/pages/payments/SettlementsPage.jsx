import React from 'react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import { formatCurrency } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';

export default function SettlementsPage() {
  const { settlements } = useMultipay();
  const tc = useThemeClasses();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settlements & Payouts</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Automated T+1 Naira payouts and domiciliary USD settlement batches.
        </p>
      </div>

      <div className={`rounded-xl border overflow-hidden ${tc.cardBg}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b text-[11px] font-semibold uppercase tracking-wider ${tc.border} ${tc.textSecondary}`}>
                <th className="py-3.5 px-4">Batch Ref</th>
                <th className="py-3.5 px-4">Destination Account</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Schedule</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Settlement Time</th>
              </tr>
            </thead>
            <tbody className={`divide-y text-sm ${tc.isDark ? 'divide-[#304052]' : 'divide-[#E5E9EF]'}`}>
              {settlements.map((stl) => (
                <tr key={stl.id} className={tc.tableHover}>
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#FF713B]">
                    {stl.batchRef}
                  </td>
                  <td className="py-3.5 px-4 font-medium">{stl.payoutBank}</td>
                  <td className="py-3.5 px-4 font-bold">
                    {formatCurrency(stl.amount, stl.currency)}
                  </td>
                  <td className={`py-3.5 px-4 text-xs ${tc.textSecondary}`}>{stl.schedule}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={stl.status} />
                  </td>
                  <td className={`py-3.5 px-4 text-xs ${tc.textSecondary}`}>{stl.settledAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
