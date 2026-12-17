import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Zap, Globe2, CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

export default function LandingPage() {
  const [calcAmount, setCalcAmount] = useState(100000);
  const localFee = Math.min(calcAmount * 0.015 + 100, 2000);

  return (
    <div>
      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF4EF] border border-[#FF713B]/30 text-xs font-semibold text-[#172638]">
            <span className="w-2 h-2 rounded-full bg-[#FF713B]" />
            Built for Nigerian businesses scaling globally
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#172638] leading-tight">
            Payments made simple. <br />
            <span className="text-[#FF713B]">Business made easier.</span>
          </h1>
          <p className="text-base sm:text-lg text-[#667085] max-w-xl leading-relaxed">
            Accept instant NIBSS bank transfers, Verve, Mastercard, Visa, and USSD through one reliable payment gateway with T+1 automated settlements.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/dashboard"
              className="px-6 py-3 rounded-xl bg-[#FF713B] hover:bg-[#e55f2c] text-white font-semibold text-sm inline-flex items-center gap-2 transition"
            >
              Launch Merchant Dashboard <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/checkout"
              className="px-6 py-3 rounded-xl bg-[#F3F5F7] hover:bg-[#E5E9EF] text-[#172638] font-semibold text-sm transition"
            >
              Try Customer Checkout
            </Link>
          </div>
        </div>

        {/* Interactive Checkout Preview Card */}
        <div className="lg:col-span-5">
          <div className="p-6 rounded-2xl border border-[#E5E9EF] bg-white shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-[#E5E9EF] pb-4">
              <div>
                <p className="text-xs text-[#667085]">Lagos Ventures Ltd</p>
                <p className="text-xl font-extrabold text-[#172638]">₦245,000.00</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#16865B]/12 text-[#16865B]">
                99.6% NIP Uptime
              </span>
            </div>

            <div className="space-y-2.5 text-sm">
              {['Instant Bank Transfer (NIP)', 'Debit / Credit Card', 'USSD (*737# / *901# / *966#)'].map(
                (rail, i) => (
                  <div
                    key={rail}
                    className={`p-3 rounded-xl border flex items-center justify-between ${
                      i === 0
                        ? 'border-[#FF713B] bg-[#FFF4EF]/60 font-semibold'
                        : 'border-[#E5E9EF] text-[#667085]'
                    }`}
                  >
                    <span>{rail}</span>
                    <CheckCircle2
                      className={`w-4 h-4 ${i === 0 ? 'text-[#FF713B]' : 'text-[#E5E9EF]'}`}
                    />
                  </div>
                )
              )}
            </div>

            <Link
              to="/checkout"
              className="w-full py-3 rounded-xl bg-[#172638] hover:bg-[#22364f] text-white text-sm font-semibold flex items-center justify-center transition"
            >
              Experience Live Payment Flow
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="rails" className="bg-[#F3F5F7] border-y border-[#E5E9EF] py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Zap,
              title: 'Instant NIP Confirmation',
              desc: 'Dedicated virtual accounts verify customer bank transfers in under 4 seconds.',
            },
            {
              icon: ShieldCheck,
              title: 'Enterprise Fraud Shield',
              desc: '3DS v2.2 card authentication, velocity rules, and real-time webhook signatures.',
            },
            {
              icon: Globe2,
              title: 'Naira & USD Ledgers',
              desc: 'Accept local NGN payments alongside international USD cards seamlessly.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="p-6 rounded-2xl bg-white border border-[#E5E9EF]">
              <div className="w-10 h-10 rounded-xl bg-[#FFF4EF] text-[#FF713B] flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold">{title}</h3>
              <p className="text-sm text-[#667085] mt-2 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Fee Calculator */}
      <section id="pricing" className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="p-6 sm:p-8 rounded-2xl border border-[#E5E9EF] bg-white space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Transparent Nigerian Pricing</h2>
            <p className="text-sm text-[#667085] mt-1">
              1.5% + ₦100 per local transaction, capped at ₦2,000. Zero setup or maintenance fees.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <div>
              <label className="block text-xs font-semibold text-[#667085] mb-2">
                Customer Pays (NGN)
              </label>
              <input
                type="number"
                value={calcAmount}
                onChange={(e) => setCalcAmount(Math.max(0, Number(e.target.value)))}
                className="w-full px-4 py-3 rounded-xl border border-[#E5E9EF] text-lg font-bold outline-none focus:border-[#FF713B]"
              />
            </div>

            <div className="p-4 rounded-xl bg-[#FFF4EF] border border-[#FF713B]/25 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#667085]">Multipay Fee (Capped at ₦2,000)</span>
                <span className="font-semibold">{formatCurrency(localFee, 'NGN')}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#FF713B]/20 text-base font-bold">
                <span>You Receive</span>
                <span className="text-[#16865B]">
                  {formatCurrency(Math.max(0, calcAmount - localFee), 'NGN')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
