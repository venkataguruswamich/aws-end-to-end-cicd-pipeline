import { useCallback, useEffect, useRef, useState } from 'react';
import {
  checkServiceHealth,
  fetchOrders,
  fetchProducts,
  formatCurrency,
} from './api';
import { AdminView } from './components/AdminView';
import { CartDrawer } from './components/CartDrawer';
import { Navbar } from './components/Navbar';
import { OrderLookupView } from './components/OrderLookupView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ProductFormModal } from './components/ProductFormModal';
import { StorefrontView } from './components/StorefrontView';
import { ToastContainer } from './components/Toast';
import type {
  ActiveTab,
  CartItem,
  Order,
  Product,
  ServiceStatus,
  ToastMessage,
} from './types';

const HEALTH_POLL_INTERVAL_MS = 15_000;

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('store');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = window.localStorage.getItem('shopty-theme');
    return saved ? saved === 'dark' : true;
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [productHealth, setProductHealth] = useState<ServiceStatus>('CHECKING');
  const [orderHealth, setOrderHealth] = useState<ServiceStatus>('CHECKING');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [productModalState, setProductModalState] = useState<{ open: boolean; product: Product | null }>({
    open: false,
    product: null,
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem('shopty-theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('shopty-theme', 'light');
    }
  }, [darkMode]);

  const pushToast = useCallback((type: 'success' | 'error', title: string, description?: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev, { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadHealth = useCallback(async () => {
    const [pStatus, oStatus] = await Promise.all([
      checkServiceHealth('/health/product'),
      checkServiceHealth('/health/order'),
    ]);
    setProductHealth(pStatus);
    setOrderHealth(oStatus);
  }, []);

  const loadData = useCallback(async () => {
    const [pRes, oRes] = await Promise.allSettled([fetchProducts(), fetchOrders()]);
    if (pRes.status === 'fulfilled') {
      setProducts(pRes.value);
      setProductsError(null);
    } else {
      setProductsError('Unable to load products from product-service.');
    }
    if (oRes.status === 'fulfilled') {
      setOrders(oRes.value);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
    void loadHealth();
    const timer = window.setInterval(() => void loadHealth(), HEALTH_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [loadData, loadHealth]);

  const handleAddToCart = useCallback(
    (product: Product, quantity = 1) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.product.id === product.id);
        if (existing) {
          const nextQty = Math.min(product.stockQuantity, existing.quantity + quantity);
          return prev.map((i) => (i.product.id === product.id ? { ...i, product, quantity: nextQty } : i));
        }
        return [...prev, { product, quantity: Math.min(product.stockQuantity, quantity) }];
      });
      pushToast('success', 'Added to Cart', `${quantity}× ${product.name}`);
    },
    [pushToast],
  );

  const handleUpdateCartQty = useCallback((productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(item.product.stockQuantity, nextQty) };
        })
        .filter((x): x is CartItem => x !== null),
    );
  }, []);

  const handleRemoveCartItem = useCallback((productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const handleOrderComplete = useCallback(
    (order: Order) => {
      setCart([]);
      setCartOpen(false);
      pushToast(
        'success',
        'Order Confirmed!',
        `Order #${order.id} · ${formatCurrency(order.totalAmount)}`,
      );
      void loadData();
    },
    [loadData, pushToast],
  );

  const handleProductSaved = useCallback(
    (product: Product, isEdit: boolean) => {
      setProductModalState({ open: false, product: null });
      pushToast(
        'success',
        isEdit ? 'Product Updated' : 'Product Created',
        `${product.sku} · ${product.name}`,
      );
      void loadData();
    },
    [loadData, pushToast],
  );

  const handleOrderStatusUpdated = useCallback(
    (order: Order) => {
      pushToast('success', 'Order Status Updated', `Order #${order.id} is now ${order.status}`);
      void loadData();
    },
    [loadData, pushToast],
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        productHealth={productHealth}
        orderHealth={orderHealth}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'store' && (
          <StorefrontView
            products={products}
            isLoading={isLoading}
            error={productsError}
            onAddToCart={handleAddToCart}
            onSelectProduct={setDetailProduct}
          />
        )}

        {activeTab === 'orders' && <OrderLookupView />}

        {activeTab === 'admin' && (
          <AdminView
            products={products}
            orders={orders}
            onAddProduct={() => setProductModalState({ open: true, product: null })}
            onEditProduct={(product) => setProductModalState({ open: true, product })}
            onOrderUpdated={handleOrderStatusUpdated}
            onError={(msg) => pushToast('error', 'Update Failed', msg)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 py-6 text-center text-xs text-slate-500 dark:border-slate-800/70">
        Shopty E-Commerce Platform · Powered by Spring Boot Microservices &amp; Hardened Nginx
      </footer>

      {detailProduct && (
        <ProductDetailModal
          product={detailProduct}
          onClose={() => setDetailProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderComplete={handleOrderComplete}
      />

      {productModalState.open && (
        <ProductFormModal
          existing={productModalState.product}
          onClose={() => setProductModalState({ open: false, product: null })}
          onSaved={handleProductSaved}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
