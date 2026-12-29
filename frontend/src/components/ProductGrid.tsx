import { AlertTriangle, PackagePlus, ShoppingBag } from 'lucide-react';
import { formatCurrency } from '../api';
import type { Product } from '../types';

interface ProductGridProps {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  onAddProduct: () => void;
  onOrderProduct: (product: Product) => void;
}

function StockBadge({ quantity }: { quantity: number }) {
  if (quantity <= 0) {
    return (
      <span className="inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-300">
        Out of stock
      </span>
    );
  }
  if (quantity <= 10) {
    return (
      <span className="inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-300">
        Low · {quantity} left
      </span>
    );
  }
  if (quantity <= 25) {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
        {quantity} in stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
      {quantity} in stock
    </span>
  );
}

export function ProductGrid({
  products,
  isLoading,
  error,
  onAddProduct,
  onOrderProduct,
}: ProductGridProps) {
  return (
    <section aria-labelledby="catalog-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="catalog-heading" className="text-lg font-semibold tracking-tight text-slate-100">
            Product Catalog
          </h2>
          <p className="text-sm text-slate-400">
            Live inventory synced from <span className="font-mono text-xs text-slate-300">product-service</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onAddProduct}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-3.5 py-2 text-sm font-medium text-slate-950 shadow-sm transition hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/60 focus:ring-offset-2 focus:ring-offset-[#0F172A]"
        >
          <PackagePlus className="h-4 w-4" />
          Add New Product
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-xl border border-slate-800 bg-[#1E293B]/70 p-5"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-[#1E293B]/50 px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-300">No products in catalog yet.</p>
          <p className="mt-1 text-xs text-slate-500">
            Add your first product to start accepting orders.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const outOfStock = product.stockQuantity <= 0;
            return (
              <article
                key={product.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#1E293B] p-5 shadow-sm transition hover:border-slate-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center rounded-md border border-slate-700 bg-slate-900/70 px-2 py-0.5 font-mono text-xs font-medium text-sky-300">
                      {product.sku}
                    </span>
                    <StockBadge quantity={product.stockQuantity} />
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-100">{product.name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">
                    {product.description || 'No description provided.'}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">Unit Price</p>
                    <p className="font-mono text-lg font-semibold text-slate-100">
                      {formatCurrency(product.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onOrderProduct(product)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:ring-offset-2 focus:ring-offset-[#1E293B] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Order Now
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
