import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import { formatCurrency } from '../../utils/formatters';
import PaymentLinkForm from '../../components/forms/PaymentLinkForm';
import StatusBadge from '../../components/common/StatusBadge';

export default function PaymentLinksPage() {
  const { paymentLinks, togglePaymentLinkStatus } = useMultipay();
  const tc = useThemeClasses();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Payment Links</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Create hosted checkout pages and share them with customers without writing code.
        </p>
      </div>

      <PaymentLinkForm />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {paymentLinks.map((link) => (
          <div key={link.id} className={`p-5 rounded-xl border flex flex-col justify-between ${tc.cardBg}`}>
            <div>
              <div className="flex items-center justify-between gap-2">
                <StatusBadge status={link.active ? 'Active' : 'Inactive'} />
                <button
                  type="button"
                  onClick={() => togglePaymentLinkStatus(link.id)}
                  className="text-xs text-[#FF713B] hover:underline cursor-pointer"
                >
                  {link.active ? 'Disable' : 'Enable'}
                </button>
              </div>
              <h3 className="text-base font-bold mt-3">{link.title}</h3>
              <p className="text-xl font-extrabold text-[#FF713B] mt-1">
                {formatCurrency(link.amount, link.currency)}
              </p>
              <p className={`text-xs mt-2 ${tc.textSecondary}`}>{link.description}</p>
            </div>

            <div className={`mt-5 pt-4 border-t flex items-center justify-between text-xs ${tc.border}`}>
              <span className={tc.textSecondary}>
                {link.conversions} paid • {formatCurrency(link.totalCollected, link.currency)}
              </span>
              <Link
                to={`/checkout/${link.slug}`}
                className="inline-flex items-center gap-1 font-semibold text-[#FF713B] hover:underline"
              >
                Open <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
