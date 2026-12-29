import {
  Moon,
  PackageSearch,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Sun,
} from 'lucide-react';
import type { ActiveTab, ServiceStatus } from '../types';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  cartCount: number;
  onOpenCart: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  productHealth: ServiceStatus;
  orderHealth: ServiceStatus;
}

function HealthDot({ label, status }: { label: string; status: ServiceStatus }) {
  const color =
    status === 'UP'
      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]'
      : status === 'DOWN'
      ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.65)]'
      : 'bg-slate-400 animate-pulse';

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300"
      title={`${label}: ${status}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${color}`} />
      <span>{label}</span>
    </span>
  );
}

export function Navbar({
  activeTab,
  onTabChange,
  cartCount,
  onOpenCart,
  darkMode,
  onToggleDarkMode,
  productHealth,
  orderHealth,
}: NavbarProps) {
  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof Store }> = [
    { id: 'store', label: 'Storefront', icon: Store },
    { id: 'orders', label: 'Order Lookup', icon: PackageSearch },
    { id: 'admin', label: 'Store Admin', icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0F172A]/85">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onTabChange('store')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Shopty
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
              Cloud Commerce Platform
            </span>
          </div>
        </button>

        {/* Tabs */}
        <nav className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/70">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E293B] dark:text-emerald-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 lg:flex">
            <HealthDot label="Catalog" status={productHealth} />
            <HealthDot label="Orders" status={orderHealth} />
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-slate-700/80 dark:bg-[#1E293B] dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
            aria-label="Open shopping cart"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/20 px-1.5 font-mono text-xs font-bold">
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
