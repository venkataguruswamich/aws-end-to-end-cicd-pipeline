import { useState, type FormEvent } from 'react';
import { Loader2, ShoppingBag, Trash2, X } from 'lucide-react';
import { ApiError, createOrder, formatCurrency } from '../api';
import type { CartItem, Order } from '../types';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: number, delta: number) => void;
  onRemoveItem: (productId: number) => void;
  onOrderComplete: (order: Order) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderComplete,
}: CartDrawerProps) {
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  if (!open) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + (item.product.effectivePrice ?? item.product.price) * item.quantity,
    0,
  );
  const savings = items.reduce(
    (sum, item) =>
      sum + (item.product.price - (item.product.effectivePrice ?? item.product.price)) * item.quantity,
    0,
  );

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;

    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const order = await createOrder({
        customerEmail: customerEmail.trim(),
        shippingAddress: shippingAddress.trim() || undefined,
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      });
      setCustomerEmail('');
      setShippingAddress('');
      onOrderComplete(order);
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
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Your Cart ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
              <ShoppingBag className="h-12 w-12 opacity-30" />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                Your cart is empty
              </p>
              <p className="mt-1 text-xs">Add items from the storefront to check out.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map(({ product, quantity }) => {
                const unitPrice = product.effectivePrice ?? product.price;
                return (
                  <li
                    key={product.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#1E293B]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                          {product.sku}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {product.name}
                        </p>
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {formatCurrency(unitPrice)} each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                        aria-label={`Remove ${product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                        >
                          −
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-semibold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          disabled={quantity >= product.stockQuantity}
                          onClick={() => onUpdateQty(product.id, 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-sm font-bold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-emerald-300">
                        {formatCurrency(unitPrice * quantity)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <form onSubmit={handleCheckout} className="space-y-3 border-t border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#1E293B]/70" noValidate>
            {formError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-200">
                {formError}
              </div>
            )}

            <div>
              <label htmlFor="checkout-email" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email for order receipt <span className="text-rose-500">*</span>
              </label>
              <input
                id="checkout-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 dark:bg-[#0F172A] dark:text-slate-100 ${
                  fieldErrors.customerEmail
                    ? 'border-rose-500 focus:ring-rose-500/30'
                    : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
                }`}
              />
              {fieldErrors.customerEmail && (
                <p className="mt-1 text-xs text-rose-500">{fieldErrors.customerEmail}</p>
              )}
            </div>

            <div>
              <label htmlFor="checkout-address" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Shipping address (optional)
              </label>
              <input
                id="checkout-address"
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="123 Market St, Suite 400"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-100"
              />
            </div>

            <div className="space-y-1 pt-1 text-xs">
              {savings > 0.005 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount savings</span>
                  <span className="font-mono">-{formatCurrency(savings)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white">
                <span>Total</span>
                <span className="font-mono">{formatCurrency(subtotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Place Order · {formatCurrency(subtotal)}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
