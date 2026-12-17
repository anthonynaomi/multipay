import React, { useState } from 'react';
import { Search, Download } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import TransactionTable from '../../components/transactions/TransactionTable';
import TransactionDetailDrawer from '../../components/modals/TransactionDetailDrawer';

export default function TransactionsPage() {
  const { transactions } = useMultipay();
  const tc = useThemeClasses();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedTx, setSelectedTx] = useState(null);

  const filtered = transactions.filter((tx) => {
    const matchesStatus = statusFilter === 'All' || tx.status === statusFilter;
    const matchesQuery =
      tx.reference.toLowerCase().includes(query.toLowerCase()) ||
      tx.customerName.toLowerCase().includes(query.toLowerCase()) ||
      tx.customerEmail.toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const exportCsv = () => {
    const headers = ['Reference,Customer,Email,Amount,Currency,Channel,Status,Date'];
    const rows = filtered.map(
      (t) =>
        `${t.reference},"${t.customerName}",${t.customerEmail},${t.amount},${t.currency},"${t.channel}",${t.status},${t.createdAt}`
    );
    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'multipay-transactions.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Transactions Ledger</h1>
          <p className={`text-sm mt-1 ${tc.textSecondary}`}>
            Click any row to inspect the audit log or issue a refund.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="px-4 py-2 rounded-lg bg-[#172638] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#243952] cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className={`w-4 h-4 absolute left-3.5 top-2.5 ${tc.textSecondary}`} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference or customer..."
            className={`w-full pl-9 pr-3.5 py-2 rounded-lg border text-sm outline-none ${tc.input}`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', 'Success', 'Pending', 'Failed', 'Refunded'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                statusFilter === status
                  ? 'bg-[#FF713B] text-white border-[#FF713B]'
                  : `${tc.cardBg} ${tc.textSecondary}`
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <TransactionTable transactions={filtered} onSelectTransaction={setSelectedTx} />

      <TransactionDetailDrawer
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
}
