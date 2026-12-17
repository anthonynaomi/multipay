import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { useMultipay } from '../../context/MultipayContext';
import { useThemeClasses } from '../../hooks/useThemeClasses';

const linkSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  amount: z.coerce.number().positive('Enter a valid amount'),
  currency: z.enum(['NGN', 'USD']),
  description: z.string().optional(),
});

export default function PaymentLinkForm() {
  const { createPaymentLink } = useMultipay();
  const tc = useThemeClasses();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { title: '', amount: '', currency: 'NGN', description: '' },
  });

  const onSubmit = (values) => {
    const parsed = linkSchema.safeParse(values);
    if (!parsed.success) return;
    createPaymentLink(parsed.data);
    reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={`p-5 rounded-xl border space-y-4 ${tc.cardBg}`}>
      <h3 className="text-base font-bold">Create Payment Link</h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1.5">Page Title</label>
          <input
            type="text"
            placeholder="e.g. Web Design Retainer"
            {...register('title', { required: true })}
            className={`w-full px-3.5 py-2 rounded-lg border text-sm outline-none ${tc.input}`}
          />
          {errors.title && (
            <span className="text-xs text-[#D94B4B]">Title is required</span>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Amount</label>
          <div className="flex">
            <select
              {...register('currency')}
              className={`px-2.5 py-2 rounded-l-lg border-y border-l text-sm font-semibold outline-none ${tc.input}`}
            >
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
            </select>
            <input
              type="number"
              placeholder="50000"
              {...register('amount', { required: true, min: 1 })}
              className={`w-full px-3.5 py-2 rounded-r-lg border text-sm outline-none ${tc.input}`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Description</label>
          <input
            type="text"
            placeholder="Optional customer note"
            {...register('description')}
            className={`w-full px-3.5 py-2 rounded-lg border text-sm outline-none ${tc.input}`}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#FF713B] hover:bg-[#e55f2c] text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Generate Link
        </button>
      </div>
    </form>
  );
}
