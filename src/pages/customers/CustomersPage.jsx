import React from 'react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';
import CustomerTable from '../../components/customers/CustomerTable';

export default function CustomersPage() {
  const { customers } = useMultipay();
  const tc = useThemeClasses();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Customer Directory</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Unified customer profiles automatically enriched from every checkout session.
        </p>
      </div>

      <CustomerTable customers={customers} />
    </div>
  );
}
