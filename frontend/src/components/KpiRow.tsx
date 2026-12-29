import { Boxes, DollarSign, Package, ShoppingCart } from 'lucide-react';
import { formatCurrency } from '../api';
import type { Order, Product } from '../types';

interface KpiRowProps {
  products: Product[];
  orders: Order[];
  isLoading: boolean;
}

export function KpiRow({ products, orders, isLoading }: KpiRowProps) {
  const totalProducts = products.length;
  const totalStockUnits = products.reduce((sum, p) => sum + (p.stockQuantity ?? 0), 0);
  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.totalAmount ?? 0), 0);

  const cards = [
    {
      label: 'Total Products',
      value: isLoading ? '—' : totalProducts.toLocaleString('en-US'),
      sub: 'Active catalog SKUs',
      icon: Package,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    },
    {
      label: 'Total Stock Units',
      value: isLoading ? '—' : totalStockUnits.toLocaleString('en-US'),
      sub: 'Available across inventory',
      icon: Boxes,
      accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    },
    {
      label: 'Total Orders',
      value: isLoading ? '—' : totalOrders.toLocaleString('en-US'),
      sub: 'Processed order records',
      icon: ShoppingCart,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    },
    {
      label: 'Total Revenue',
      value: isLoading ? '—' : formatCurrency(totalRevenue),
      sub: 'Cumulative confirmed sales',
      icon: DollarSign,
      accent: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="group relative overflow-hidden rounded-xl border border-slate-800/90 bg-[#1E293B] p-5 shadow-sm transition hover:border-slate-700"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {card.label}
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-100">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
              </div>
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
