import React from 'react';
import ReceivingAccountForm from '../../components/forms/ReceivingAccountForm';
import { useThemeClasses } from '../../hooks/useThemeClasses';

export default function PaymentsPage() {
  const tc = useThemeClasses();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Payments</h1>
        <p className={`text-sm mt-1 ${tc.textSecondary}`}>
          Configure the bank account that receives verified Flutterwave payouts.
        </p>
      </div>
      <ReceivingAccountForm />
    </div>
  );
}
