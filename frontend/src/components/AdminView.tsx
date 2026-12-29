import { useState } from 'react';
import {
  AlertTriangle,
  DollarSign,
  Edit3,
  Package,
  PackagePlus,
  ShoppingCart,
} from 'lucide-react';
import { formatCurrency, formatTimestamp, updateOrderStatus } from '../api';
import type { Order, OrderStatus, Product } from '../types';

interface AdminViewProps {
  products: Product[];
  orders: Order[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onOrderUpdated: (order: Order) => void;
  onError: (message: string) => void;
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  CONFIRMED: 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300',
  SHIPPED: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300',
  DELIVERED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  CANCELLED: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300',
};

export function AdminView({
  products,
  orders,
  onAddProduct,
  onEditProduct,
  onOrderUpdated,
  onError,
}: AdminViewProps) {
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const lowStockCount = products.filter((p) => p.stockQuantity <= 15).length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + Number(o.totalAmount ?? 0), 0);

  async function handleStatusChange(orderId: number, status: OrderStatus) {
    setUpdatingId(orderId);
    try {
      const updated = await updateOrderStatus(orderId, status);
      onOrderUpdated(updated);
    } catch {
      onError(`Failed to update order #${orderId} to ${status}.`);
    } finally {
      setUpdatingId(null);
    }
  }

  const kpis = [
    { label: 'Total Products', value: products.length.toString(), icon: Package, color: 'text-sky-500 bg-sky-500/10' },
    { label: 'Low Stock Alerts', value: lowStockCount.toString(), icon: AlertTriangle, color: 'text-amber-500 bg-amber-500/10' },
    { label: 'Total Orders', value: orders.length.toString(), icon: ShoppingCart, color: 'text-indigo-500 bg-indigo-500/10' },
    { label: 'Gross Revenue', value: formatCurrency(totalRevenue), icon: DollarSign, color: 'text-emerald-500 bg-emerald-500/10' },
  ];

  const sortedProducts = [...products].sort((a, b) => a.sku.localeCompare(b.sku));

  return (
    <div className="space-y-8">
      {/* KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#1E293B]"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {k.label}
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                  {k.value}
                </p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${k.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Inventory Management */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Inventory &amp; Pricing</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Create products, adjust discounts, or restock quantities.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-400"
          >
            <PackagePlus className="h-4 w-4" />
            Add Product
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#1E293B]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Discount</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {sortedProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-sky-600 dark:text-sky-400">
                      {p.sku}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {p.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {p.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs">
                      {p.discountPercent > 0 ? (
                        <span className="rounded bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-500">
                          -{p.discountPercent}%
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono">
                      <span
                        className={`font-semibold ${
                          p.stockQuantity <= 10
                            ? 'text-rose-500'
                            : p.stockQuantity <= 20
                            ? 'text-amber-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {p.stockQuantity}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onEditProduct(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Order Fulfillment */}
      <section>
        <div className="mb-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Order Fulfillment</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Advance orders through CONFIRMED → SHIPPED → DELIVERED.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#1E293B]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Placed</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-400">
                      No orders yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold">
                        #{order.id}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700 dark:text-slate-200">
                        {order.customerEmail}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-sky-600 dark:text-sky-400">
                        {order.productSku} ({order.quantity})
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[order.status]}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {formatTimestamp(order.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {order.status === 'CONFIRMED' && (
                            <>
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() => handleStatusChange(order.id, 'SHIPPED')}
                                className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                              >
                                Ship
                              </button>
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() => handleStatusChange(order.id, 'CANCELLED')}
                                className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          {order.status === 'SHIPPED' && (
                            <button
                              type="button"
                              disabled={updatingId === order.id}
                              onClick={() => handleStatusChange(order.id, 'DELIVERED')}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                              Deliver
                            </button>
                          )}
                          {(order.status === 'DELIVERED' || order.status === 'CANCELLED') && (
                            <span className="text-xs text-slate-400">Final</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
