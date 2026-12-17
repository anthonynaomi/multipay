import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Building2, Smartphone } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';
import { formatCurrency } from '../../utils/formatters';

function getCurrentProfileName() {
  try {
    const user = JSON.parse(localStorage.getItem('multipay_user') || 'null');
    return typeof user?.name === 'string' && user.name.trim()
      ? user.name.trim()
      : null;
  } catch {
    return null;
  }
}

export default function CheckoutPage() {
  const { slug } = useParams();
  const { paymentLinks, recordCheckoutPayment } = useMultipay();

  const activeLink = paymentLinks.find((l) => l.slug === slug);
  const amount = activeLink ? activeLink.amount : 125000;
  const currency = activeLink ? activeLink.currency : 'NGN';
  const title = activeLink ? activeLink.title : 'Payment';
  const accountName =
    activeLink?.merchantName || (!slug ? getCurrentProfileName() : null) || 'Multipay';

  const [rail, setRail] = useState('transfer');
  const [customerName, setCustomerName] = useState('Kemi Adeyemi');
  const [customerEmail, setCustomerEmail] = useState('kemi@ikejatech.ng');
  const [ussdBank, setUssdBank] = useState('GTBank (*737#)');
  const [receipt, setReceipt] = useState(null);

  const handlePay = (e) => {
    e.preventDefault();
    const channelMap = {
      transfer: { channel: 'Bank Transfer (NIP)', bankOrBrand: 'Multipay Virtual NUBAN' },
      card: { channel: 'Card', bankOrBrand: 'Mastercard •••• 5192' },
      ussd: { channel: `USSD (${ussdBank.split(' ')[1]})`, bankOrBrand: ussdBank },
    };

    const tx = recordCheckoutPayment({
      customerName,
      customerEmail,
      amount,
      currency,
      ...channelMap[rail],
      status: 'Success',
      linkSlug: slug,
    });
    setReceipt(tx);
  };

  if (receipt) {
    return (
      <div className="max-w-md mx-auto bg-white border border-[#E5E9EF] rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-[#16865B]/12 text-[#16865B] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Payment Successful</h2>
          <p className="text-xs text-[#667085] mt-1">
            Reference: <span className="font-mono font-semibold text-[#172638]">{receipt.reference}</span>
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#F3F5F7] text-sm space-y-2 text-left">
          <div className="flex justify-between">
            <span className="text-[#667085]">Amount Paid</span>
            <span className="font-bold">{formatCurrency(receipt.amount, receipt.currency)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#667085]">Method</span>
            <span>{receipt.channel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#667085]">Customer</span>
            <span>{receipt.customerName}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setReceipt(null)}
            className="flex-1 py-2.5 rounded-xl border border-[#E5E9EF] text-xs font-semibold cursor-pointer"
          >
            Make Another Payment
          </button>
          <Link
            to="/dashboard/transactions"
            className="flex-1 py-2.5 rounded-xl bg-[#FF713B] text-white text-xs font-semibold flex items-center justify-center"
          >
            View in Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handlePay}
      className="max-w-md mx-auto bg-white border border-[#E5E9EF] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
    >
      <div className="flex items-start justify-between border-b border-[#E5E9EF] pb-4">
        <div>
          <p className="text-xs text-[#667085]">{accountName}</p>
          <h1 className="text-base font-bold mt-0.5">{title}</h1>
        </div>
        <div className="text-right">
          <span className="text-xs text-[#667085]">Pay</span>
          <p className="text-lg font-extrabold text-[#FF713B]">
            {formatCurrency(amount, currency)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div>
          <label className="block text-xs font-semibold mb-1">Full Name</label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E5E9EF] outline-none focus:border-[#FF713B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Email Receipt To</label>
          <input
            type="email"
            required
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E5E9EF] outline-none focus:border-[#FF713B]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-2">Select Payment Method</label>
        <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
          {[
            { id: 'transfer', label: 'Transfer', icon: Building2 },
            { id: 'card', label: 'Card', icon: CreditCard },
            { id: 'ussd', label: 'USSD', icon: Smartphone },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setRail(id)}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition ${
                rail === id
                  ? 'border-[#FF713B] bg-[#FFF4EF] text-[#172638]'
                  : 'border-[#E5E9EF] text-[#667085]'
              }`}
            >
              <Icon className="w-4 h-4 text-[#FF713B]" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {rail === 'transfer' && (
        <div className="p-4 rounded-xl bg-[#F3F5F7] text-center space-y-1">
          <p className="text-xs text-[#667085]">Instant Virtual Account (NIP)</p>
          <p className="text-lg font-mono font-extrabold tracking-wider">8049218492</p>
          <p className="text-xs font-semibold">Multipay / Wema Bank • Expires in 29:45</p>
        </div>
      )}

      {rail === 'card' && (
        <div className="space-y-3 text-sm">
          <input
            type="text"
            defaultValue="5399 8312 4401 5192"
            aria-label="Card number"
            className="w-full px-3.5 py-2 rounded-lg border border-[#E5E9EF] font-mono"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              defaultValue="09/29"
              aria-label="Expiry"
              className="w-full px-3.5 py-2 rounded-lg border border-[#E5E9EF] font-mono"
            />
            <input
              type="password"
              defaultValue="482"
              aria-label="CVV"
              className="w-full px-3.5 py-2 rounded-lg border border-[#E5E9EF] font-mono"
            />
          </div>
        </div>
      )}

      {rail === 'ussd' && (
        <div>
          <label className="block text-xs font-semibold mb-1">Choose Bank</label>
          <select
            value={ussdBank}
            onChange={(e) => setUssdBank(e.target.value)}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E5E9EF] text-sm"
          >
            <option>GTBank (*737#)</option>
            <option>Access Bank (*901#)</option>
            <option>Zenith Bank (*966#)</option>
            <option>UBA (*919#)</option>
          </select>
        </div>
      )}

      <button
        type="submit"
        className="w-full py-3 rounded-xl bg-[#FF713B] hover:bg-[#e55f2c] text-white text-sm font-semibold transition cursor-pointer"
      >
        Confirm & Pay {formatCurrency(amount, currency)}
      </button>
    </form>
  );
}
