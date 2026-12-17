import React, { useState } from 'react';
import { Wallet, ArrowUpDown, CheckCircle2, Users } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import { formatCurrency } from '../../utils/formatters';
import RevenueCard from '../../components/dashboard/RevenueCard';
import RevenueChart from '../../components/charts/RevenueChart';
import TransactionTable from '../../components/transactions/TransactionTable';
import TransactionDetailDrawer from '../../components/modals/TransactionDetailDrawer';

export default function DashboardOverview() {
  const { transactions, customers, settlements, displayCurrency } = useMultipay();
  const tc = useThemeClasses();
  const [selectedTx, setSelectedTx] = useState(null);

  const successful = transactions.filter((t) => t.status === 'Success');
  const totalVolumeNgn = successful.reduce(
    (acc, t) => acc + (t.currency === 'USD' ? t.amount * 1580 : t.amount),
    0
  );
  const shownVolume =
    displayCurrency === 'USD' ? totalVolumeNgn / 1580 : totalVolumeNgn;
  const successRate = transactions.length
    ? ((successful.length / transactions.length) * 100).toFixed(1)
    : '0.0';
  const channelDefinitions = [
    { name: 'Bank Transfer (NIP)', color: '#FF713B', matches: /transfer|nip/i },
    { name: 'Cards (Verve / MC / Visa)', color: '#172638', matches: /card/i },
    { name: 'USSD (*737# / *901#)', color: '#16865B', matches: /ussd/i },
  ];
  const channelBreakdown = channelDefinitions.map((channel) => {
    const volume = successful
      .filter((transaction) => channel.matches.test(transaction.channel))
      .reduce(
        (total, transaction) =>
          total +
          (transaction.currency === 'USD'
            ? transaction.amount * 1580
            : transaction.amount),
        0
      );
    return {
      ...channel,
      share: totalVolumeNgn ? Math.round((volume / totalVolumeNgn) * 100) : 0,
    };
  });
  const nextSettlement = settlements.find(
    (settlement) => settlement.status === 'Processing' || settlement.status === 'Pending'
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard Overview</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Real-time payment volume, settlement readiness, and channel health.
        </p>
      </div>

      <section
        aria-label="Account balance"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 sm:p-6 rounded-xl bg-[#FF713B] text-white shadow-sm"
      >
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
            <Wallet aria-hidden="true" className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-white/85">Account Balance</p>
            <p className="text-2xl font-bold tracking-tight" role="status">
              Unavailable
            </p>
            <p className="text-xs text-white/80">Live balance is not configured.</p>
          </div>
        </div>
        <button
          type="button"
          disabled
          title="Withdrawals are disabled until a per-merchant balance source is configured."
          className="px-5 py-2.5 rounded-lg bg-white/20 text-white text-sm font-semibold opacity-70 cursor-not-allowed"
        >
          Withdraw
        </button>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <RevenueCard
          title="Gross Volume"
          value={formatCurrency(shownVolume, displayCurrency)}
          subtitle="Successful payments in this workspace"
          icon={Wallet}
        />
        <RevenueCard
          title="Transactions"
          value={transactions.length}
          subtitle={`${successful.length} successful`}
          icon={ArrowUpDown}
        />
        <RevenueCard
          title="Success Rate"
          value={`${successRate}%`}
          subtitle="Based on this workspace's transactions"
          icon={CheckCircle2}
        />
        <RevenueCard
          title="Active Customers"
          value={customers.length}
          subtitle="Customers in this workspace"
          icon={Users}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RevenueChart />
        </div>

        <div className={`p-5 rounded-xl border flex flex-col justify-between ${tc.cardBg}`}>
          <div>
            <h3 className="text-base font-bold">Payment Rail Mix</h3>
            <p className={`text-xs mt-0.5 ${tc.textSecondary}`}>
              Share of volume by Nigerian collection rail
            </p>
            <div className="mt-6 space-y-4">
              {channelBreakdown.map((item) => (
                <div key={item.name}>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>{item.name}</span>
                    <span>{item.share}%</span>
                  </div>
                  <div className={`h-2 rounded-full overflow-hidden ${tc.isDark ? 'bg-[#101D2B]' : 'bg-[#F3F5F7]'}`}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${item.share}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`mt-6 p-3.5 rounded-lg border text-xs ${tc.subtleBg}`}>
            <span className="font-semibold text-[#FF713B]">
              {nextSettlement ? 'Next Settlement:' : 'Settlements:'}
            </span>{' '}
            {nextSettlement
              ? `${nextSettlement.settledAt} • ${nextSettlement.payoutBank}`
              : 'No upcoming settlements scheduled.'}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-bold">Recent Transactions</h2>
        <TransactionTable
          transactions={transactions.slice(0, 6)}
          onSelectTransaction={setSelectedTx}
        />
      </div>

      <TransactionDetailDrawer
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
}
