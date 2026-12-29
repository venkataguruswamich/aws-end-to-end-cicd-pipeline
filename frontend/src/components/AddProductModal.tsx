import { useState, type FormEvent } from 'react';
import { Loader2, PackagePlus, X } from 'lucide-react';
import { ApiError, createProduct } from '../api';
import type { Product } from '../types';

interface AddProductModalProps {
  onClose: () => void;
  onCreated: (product: Product) => void;
}

export function AddProductModal({ onClose, onCreated }: AddProductModalProps) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const created = await createProduct({
        sku: sku.trim(),
        name: name.trim(),
        description: description.trim(),
        category: 'General',
        price: Number(price),
        discountPercent: 0,
        imageUrl: '',
        stockQuantity: Number(stockQuantity),
      });
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiError) {
        if (Object.keys(err.details).length > 0) {
          setFieldErrors(err.details);
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to reach product-service. Please try again.');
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
      aria-labelledby="add-product-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#1E293B] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
              <PackagePlus className="h-4 w-4" />
            </div>
            <h3 id="add-product-title" className="text-base font-semibold text-slate-100">
              Add New Product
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
          {formError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="product-sku" className="mb-1.5 block text-xs font-medium text-slate-300">
                SKU <span className="text-rose-400">*</span>
              </label>
              <input
                id="product-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SKU-1004"
                className={`w-full rounded-lg border bg-[#0F172A] px-3 py-2 font-mono text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
                  fieldErrors.sku
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
                }`}
              />
              {fieldErrors.sku && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.sku}</p>
              )}
            </div>

            <div>
              <label htmlFor="product-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                Product Name <span className="text-rose-400">*</span>
              </label>
              <input
                id="product-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Kubernetes in Action"
                className={`w-full rounded-lg border bg-[#0F172A] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
                  fieldErrors.name
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
                }`}
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.name}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="product-desc" className="mb-1.5 block text-xs font-medium text-slate-300">
              Description
            </label>
            <textarea
              id="product-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Practical guide to running resilient workloads in production..."
              className={`w-full rounded-lg border bg-[#0F172A] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
                fieldErrors.description
                  ? 'border-rose-500/70 focus:ring-rose-500/30'
                  : 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
              }`}
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="product-price" className="mb-1.5 block text-xs font-medium text-slate-300">
                Price (USD) <span className="text-rose-400">*</span>
              </label>
              <input
                id="product-price"
                type="number"
                step="0.01"
                min="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="49.99"
                className={`w-full rounded-lg border bg-[#0F172A] px-3 py-2 font-mono text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
                  fieldErrors.price
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
                }`}
              />
              {fieldErrors.price && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.price}</p>
              )}
            </div>

            <div>
              <label htmlFor="product-stock" className="mb-1.5 block text-xs font-medium text-slate-300">
                Initial Stock <span className="text-rose-400">*</span>
              </label>
              <input
                id="product-stock"
                type="number"
                step="1"
                min="0"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                placeholder="25"
                className={`w-full rounded-lg border bg-[#0F172A] px-3 py-2 font-mono text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
                  fieldErrors.stockQuantity
                    ? 'border-rose-500/70 focus:ring-rose-500/30'
                    : 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
                }`}
              />
              {fieldErrors.stockQuantity && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.stockQuantity}</p>
              )}
            </div>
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
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Product
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
