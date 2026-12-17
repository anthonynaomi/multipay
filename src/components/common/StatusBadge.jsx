import React from 'react';

const STATUS_STYLES = {
  Success: 'bg-[#16865B]/12 text-[#16865B] border-[#16865B]/25',
  Paid: 'bg-[#16865B]/12 text-[#16865B] border-[#16865B]/25',
  Verified: 'bg-[#16865B]/12 text-[#16865B] border-[#16865B]/25',
  Active: 'bg-[#16865B]/12 text-[#16865B] border-[#16865B]/25',
  Pending: 'bg-[#D99A27]/15 text-[#D99A27] border-[#D99A27]/30',
  Processing: 'bg-[#D99A27]/15 text-[#D99A27] border-[#D99A27]/30',
  Failed: 'bg-[#D94B4B]/12 text-[#D94B4B] border-[#D94B4B]/25',
  Refunded: 'bg-[#3977D5]/12 text-[#3977D5] border-[#3977D5]/25',
  Inactive: 'bg-[#667085]/15 text-[#667085] border-[#667085]/25',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
