import { AlertTriangle, CheckCircle2, ReceiptText } from 'lucide-react';
import { formatCurrency, formatTimestamp } from '../api';
import type { Order } from '../types';

interface OrdersTableProps {
  orders: Order[];
  isLoading: boolean;
  error: string | null;
}

export function OrdersTable({ orders, isLoading, error }: OrdersTableProps) {
  const sortedOrders = [...orders].sort((a, b) => {
    const tA = new Date(a.createdAt).getTime();
    const tB = new Date(b.createdAt).getTime();
    if (!Number.isNaN(tA) && !Number.isNaN(tB) && tA !== tB) return tB - tA;
    return b.id - a.id;
  });

  return (
    <section aria-labelledby="orders-heading">
      <div className="mb-4">
        <h2 id="orders-heading" className="text-lg font-semibold tracking-tight text-slate-100">
          Recent Orders
        </h2>
        <p className="text-sm text-slate-400">
          Latest transactions recorded by <span className="font-mono text-xs text-slate-300">order-service</span>
        </p>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#1E293B] shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800 text-left text-sm">
            <thead className="bg-slate-900/60 text-xs font-medium uppercase tracking-wider text-slate-400">
              <tr>
                <th scope="col" className="whitespace-nowrap px-5 py-3.5">Order ID</th>
                <th scope="col" className="whitespace-nowrap px-5 py-3.5">Product SKU</th>
                <th scope="col" className="whitespace-nowrap px-5 py-3.5">Customer Email</th>
                <th scope="col" className="whitespace-nowrap px-5 py-3.5 text-right">Qty</th>
                <th scope="col" className="whitespace-nowrap px-5 py-3.5 text-right">Total</th>
                <th scope="col" className="whitespace-nowrap px-5 py-3.5">Status</th>
                <th scope="col" className="whitespace-nowrap px-5 py-3.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-400">
                    Loading orders...
                  </td>
                </tr>
              ) : sortedOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <ReceiptText className="h-8 w-8 text-slate-600" />
                      <p className="text-sm font-medium text-slate-300">No orders placed yet</p>
                      <p className="text-xs text-slate-500">
                        Click &ldquo;Order Now&rdquo; on any product above to create your first order.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sortedOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-medium text-slate-300">
                      #{order.id}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className="inline-flex rounded border border-slate-700 bg-slate-900/70 px-2 py-0.5 font-mono text-xs text-sky-300">
                        {order.productSku}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-200">
                      {order.customerEmail}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono text-slate-200">
                      {order.quantity}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono font-semibold text-emerald-300">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        {order.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-400">
                      {formatTimestamp(order.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
