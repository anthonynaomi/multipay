import React from 'react';
import { X, RotateCcw, CheckCircle2 } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import { useMultipay } from '../../context/MultipayContext';

export default function TransactionDetailDrawer({ transaction, onClose }) {
  const tc = useThemeClasses();
  const { refundTransaction } = useMultipay();

  if (!transaction) return null;

  const handleRefund = () => {
    refundTransaction(transaction.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45">
      <div className={`w-full max-w-md h-full border-l p-6 flex flex-col justify-between overflow-y-auto ${tc.cardBg}`}>
        <div>
          <div className={`pb-4 border-b flex items-center justify-between ${tc.border}`}>
            <div>
              <p className="font-mono text-xs text-[#FF713B] font-semibold">
                {transaction.reference}
              </p>
              <h3 className="text-lg font-bold mt-0.5">Transaction Audit</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className={`p-1.5 rounded-lg border ${tc.subtleBg} cursor-pointer`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <div>
              <span className={`text-xs ${tc.textSecondary}`}>Gross Amount</span>
              <p className="text-2xl font-extrabold">
                {formatCurrency(transaction.amount, transaction.currency)}
              </p>
            </div>
            <StatusBadge status={transaction.status} />
          </div>

          <div className={`mt-6 p-4 rounded-xl border space-y-2.5 text-sm ${tc.subtleBg}`}>
            <div className="flex justify-between">
              <span className={tc.textSecondary}>Customer</span>
              <span className="font-medium">{transaction.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className={tc.textSecondary}>Email</span>
              <span>{transaction.customerEmail}</span>
            </div>
            <div className="flex justify-between">
              <span className={tc.textSecondary}>Rail</span>
              <span>{transaction.channel}</span>
            </div>
            <div className="flex justify-between">
              <span className={tc.textSecondary}>Gateway Fee</span>
              <span>{formatCurrency(transaction.fee, transaction.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className={tc.textSecondary}>Timestamp</span>
              <span>{formatDateTime(transaction.createdAt)}</span>
            </div>
          </div>

          <div className="mt-6">
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-3">
              Event Timeline
            </h4>
            <div className="space-y-3">
              {transaction.timeline?.map((ev, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-[#16865B] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">{ev.step}</p>
                    <p className={tc.textSecondary}>{ev.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {transaction.status === 'Success' && (
          <button
            type="button"
            onClick={handleRefund}
            className="mt-6 w-full py-2.5 px-4 rounded-lg border border-[#D94B4B]/40 text-[#D94B4B] hover:bg-[#D94B4B] hover:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Issue Full Refund
          </button>
        )}
      </div>
    </div>
  );
}
