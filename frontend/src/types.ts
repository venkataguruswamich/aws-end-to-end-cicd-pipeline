export interface Product {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  discountPercent: number;
  effectivePrice: number;
  imageUrl: string | null;
  stockQuantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPayload {
  sku: string;
  name: string;
  description: string;
  category: string;
  price: number;
  discountPercent: number;
  imageUrl: string;
  stockQuantity: number;
}

export type OrderStatus = 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  productId: number;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  productId: number;
  productSku: string;
  customerEmail: string;
  shippingAddress: string | null;
  quantity: number;
  totalAmount: number;
  status: OrderStatus;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  customerEmail: string;
  shippingAddress?: string;
  items: Array<{
    productId: number;
    quantity: number;
  }>;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  details?: Record<string, string>;
}

export type ServiceStatus = 'UP' | 'DOWN' | 'CHECKING';

export type ActiveTab = 'store' | 'orders' | 'admin';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  title: string;
  description?: string;
}
