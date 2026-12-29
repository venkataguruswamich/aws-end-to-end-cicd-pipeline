import { useState } from 'react';
import { ShoppingCart, X } from 'lucide-react';
import { formatCurrency } from '../api';
import type { Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({ product, onClose, onAddToCart }: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const hasDiscount = (product.discountPercent ?? 0) > 0;
  const unitPrice = product.effectivePrice ?? product.price;
  const outOfStock = product.stockQuantity <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
    >
      <div className="relative grid w-full max-w-2xl grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-[#1E293B] md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-1.5 text-slate-600 backdrop-blur-sm transition hover:bg-white dark:bg-slate-900/75 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Close product details"
        >
          <X className="h-4 w-4" />
        </button>

        <ProductVisual
          name={product.name}
          category={product.category}
          imageUrl={product.imageUrl}
          className="h-60 md:h-full"
        />

        <div className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-sky-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-sky-600 dark:text-sky-300">
                {product.sku}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {product.category}
              </span>
            </div>

            <h3 id="product-detail-title" className="mt-2.5 text-xl font-bold text-slate-900 dark:text-white">
              {product.name}
            </h3>

            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(unitPrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="font-mono text-sm text-slate-400 line-through">
                    {formatCurrency(product.price)}
                  </span>
                  <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    Save {product.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {product.description || 'No description provided.'}
            </p>

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Availability:{' '}
              <strong className={outOfStock ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}>
                {outOfStock ? 'Out of stock' : `${product.stockQuantity} units ready to ship`}
              </strong>
            </p>
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Quantity</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  −
                </button>
                <span className="w-8 text-center font-mono text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stockQuantity), q + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product, quantity);
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart · {formatCurrency(unitPrice * quantity)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
