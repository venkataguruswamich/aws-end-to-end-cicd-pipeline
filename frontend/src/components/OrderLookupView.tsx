import { useState, type FormEvent } from 'react';
import { CheckCircle2, PackageCheck, Search, Truck, XCircle } from 'lucide-react';
import { fetchOrders, formatCurrency, formatTimestamp } from '../api';
import type { Order, OrderStatus } from '../types';

const STEPS: OrderStatus[] = ['CONFIRMED', 'SHIPPED', 'DELIVERED'];

function StatusTracker({ status }: { status: OrderStatus }) {
  if (status === 'CANCELLED') {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-500">
        <XCircle className="h-3.5 w-3.5" />
        CANCELLED
      </div>
    );
  }

  const activeIdx = STEPS.indexOf(status);

  return (
    <div className="flex items-center gap-2">
      {STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        const Icon = step === 'CONFIRMED' ? CheckCircle2 : step === 'SHIPPED' ? Truck : PackageCheck;
        return (
          <div key={step} className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                done
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800'
              }`}
            >
              <Icon className="h-3 w-3" />
              {step}
            </span>
            {idx < STEPS.length - 1 && (
              <span
                className={`h-0.5 w-4 rounded ${
                  idx < activeIdx ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function OrderLookupView() {
  const [email, setEmail] = useState('');
  const [results, setResults] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOrders(email.trim());
      setResults(data);
    } catch {
      setError('Could not retrieve orders right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#1E293B]">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Track Your Order</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Enter your checkout email address to view your order history and live fulfillment status.
        </p>

        <form onSubmit={handleSearch} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="guru@example.com"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Look Up Orders'}
          </button>
        </form>

        {error && <p className="mt-3 text-xs text-rose-500">{error}</p>}
      </div>

      {results !== null && (
        results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-[#1E293B]/40">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No orders found for <span className="font-mono">{email}</span>
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {results.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#1E293B]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <p className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400">
                      ORDER #{order.id}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Placed {formatTimestamp(order.createdAt)}
                      {order.shippingAddress ? ` · Ship to: ${order.shippingAddress}` : ''}
                    </p>
                  </div>
                  <StatusTracker status={order.status} />
                </div>

                <div className="mt-4 space-y-2">
                  {order.items && order.items.length > 0 ? (
                    order.items.map((item, idx) => (
                      <div key={`${item.productSku}-${idx}`} className="flex items-center justify-between text-sm">
                        <span className="text-slate-700 dark:text-slate-200">
                          <span className="font-mono text-xs text-slate-500">{item.productSku}</span>{' '}
                          {item.productName} × <strong>{item.quantity}</strong>
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-700 dark:text-slate-200">
                        <span className="font-mono text-xs text-slate-500">{order.productSku}</span> ×{' '}
                        <strong>{order.quantity}</strong>
                      </span>
                      <span className="font-mono text-xs font-semibold">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="text-xs font-medium text-slate-500">Order Total</span>
                  <span className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
