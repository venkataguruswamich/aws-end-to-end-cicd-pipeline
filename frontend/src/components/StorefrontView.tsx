import { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Search, Sparkles } from 'lucide-react';
import { formatCurrency } from '../api';
import type { Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface StorefrontViewProps {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  onAddToCart: (product: Product, qty?: number) => void;
  onSelectProduct: (product: Product) => void;
}

export function StorefrontView({
  products,
  isLoading,
  error,
  onAddToCart,
  onSelectProduct,
}: StorefrontViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...products]
      .filter((p) => selectedCategory === 'All' || p.category === selectedCategory)
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.sku.localeCompare(b.sku));
  }, [products, selectedCategory, search]);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-emerald-600 via-teal-600 to-slate-900 px-6 py-10 text-white shadow-lg dark:border-emerald-500/20 sm:px-10 sm:py-12">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Fast checkout · Live inventory sync
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Curated gear for modern builders.
          </h1>
          <p className="mt-2.5 text-sm text-emerald-50/90 sm:text-base">
            Explore electronics, books, workspace essentials, and apparel powered by resilient Spring Boot microservices.
          </p>
        </div>
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      </section>

      {/* Search & Category Filter Bar */}
      <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700/80 dark:bg-[#1E293B] dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, SKU, category..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-100"
          />
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#1E293B]/60"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#1E293B]/40">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No products match your search.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your filter or search term.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const hasDiscount = (product.discountPercent ?? 0) > 0;
            const unitPrice = product.effectivePrice ?? product.price;
            const outOfStock = product.stockQuantity <= 0;

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800/90 dark:bg-[#1E293B] dark:hover:border-slate-700"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="relative block w-full text-left"
                >
                  <ProductVisual
                    name={product.name}
                    category={product.category}
                    imageUrl={product.imageUrl}
                  />
                  {hasDiscount && (
                    <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                      -{product.discountPercent}% OFF
                    </span>
                  )}
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
                      outOfStock
                        ? 'bg-rose-600/90 text-white'
                        : product.stockQuantity <= 10
                        ? 'bg-amber-500/90 text-slate-950'
                        : 'bg-slate-900/75 text-emerald-300'
                    }`}
                  >
                    {outOfStock ? 'Sold Out' : `${product.stockQuantity} left`}
                  </span>
                </button>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                        {product.sku}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {product.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="mt-1.5 text-left text-base font-bold text-slate-900 transition hover:text-emerald-600 dark:text-slate-100 dark:hover:text-emerald-400"
                    >
                      {product.name}
                    </button>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {product.description || 'Crafted for everyday reliability.'}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                          {formatCurrency(unitPrice)}
                        </span>
                        {hasDiscount && (
                          <span className="font-mono text-xs text-slate-400 line-through">
                            {formatCurrency(product.price)}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onAddToCart(product, 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to Cart
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
