import { useState, type FormEvent } from 'react';
import { Loader2, ShoppingBag, X } from 'lucide-react';
import { ApiError, createOrder, formatCurrency } from '../api';
import type { Order, Product } from '../types';

interface OrderModalProps {
  product: Product;
  onClose: () => void;
  onConfirmed: (order: Order) => void;
}

export function OrderModal({ product, onClose, onConfirmed }: OrderModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [customerEmail, setCustomerEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const safeQty = Math.max(1, Math.min(quantity || 1, Math.max(1, product.stockQuantity)));
  const totalPreview = product.price * safeQty;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const order = await createOrder({
        customerEmail: customerEmail.trim(),
        items: [{ productId: product.id, quantity: Number(quantity) }],
      });
      onConfirmed(order);
    } catch (err) {
      if (err instanceof ApiError) {
        if (Object.keys(err.details).length > 0) {
          setFieldErrors(err.details);
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to reach order-service. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-order-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#1E293B] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <h3 id="quick-order-title" className="text-base font-semibold text-slate-100">
              Quick Order
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          <div className="rounded-xl border border-slate-700/70 bg-[#0F172A]/80 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-xs text-sky-300">
                {product.sku}
              </span>
              <span className="text-xs text-slate-400">
                Available: <strong className="font-mono text-emerald-300">{product.stockQuantity}</strong>
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-100">{product.name}</p>
            <p className="mt-0.5 font-mono text-xs text-slate-400">
              {formatCurrency(product.price)} / unit
            </p>
          </div>

          {formError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="order-email" className="mb-1.5 block text-xs font-medium text-slate-300">
              Customer Email <span className="text-rose-400">*</span>
            </label>
            <input
              id="order-email"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="guru@example.com"
              autoFocus
              className={`w-full rounded-lg border bg-[#0F172A] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
                fieldErrors.customerEmail
                  ? 'border-rose-500/70 focus:ring-rose-500/30'
                  : 'border-slate-700 focus:border-emerald-500 focus:ring-emerald-500/30'
              }`}
            />
            {fieldErrors.customerEmail && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.customerEmail}</p>
            )}
          </div>

          <div>
            <label htmlFor="order-qty" className="mb-1.5 block text-xs font-medium text-slate-300">
              Quantity (max {product.stockQuantity})
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-[#0F172A] text-lg font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <input
                id="order-qty"
                type="number"
                min={1}
                max={product.stockQuantity}
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (Number.isNaN(val)) {
                    setQuantity(1);
                  } else {
                    setQuantity(Math.max(1, Math.min(val, product.stockQuantity)));
                  }
                }}
                className={`h-10 flex-1 rounded-lg border bg-[#0F172A] px-3 text-center font-mono text-sm font-medium text-slate-100 focus:outline-none focus:ring-2 ${
                  fieldErrors.quantity
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-700 focus:border-emerald-500 focus:ring-emerald-500/30'
                }`}
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-[#0F172A] text-lg font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            {fieldErrors.quantity && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.quantity}</p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total Amount
            </span>
            <span className="font-mono text-xl font-semibold text-emerald-300">
              {formatCurrency(totalPreview)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || product.stockQuantity <= 0}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
