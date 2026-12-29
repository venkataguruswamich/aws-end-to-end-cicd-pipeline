import type {
  ApiErrorBody,
  CreateOrderPayload,
  Order,
  OrderStatus,
  Product,
  ProductPayload,
  ServiceStatus,
} from './types';

export class ApiError extends Error {
  status: number;
  details: Record<string, string>;

  constructor(status: number, message: string, details: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    return (await res.json()) as T;
  }

  let body: ApiErrorBody = {};
  try {
    body = (await res.json()) as ApiErrorBody;
  } catch {
    // No JSON body
  }

  const message = body.message || body.error || `Request failed with status ${res.status}`;
  throw new ApiError(res.status, message, body.details ?? {});
}

export async function fetchProducts(category?: string, q?: string): Promise<Product[]> {
  const params = new URLSearchParams();
  if (category && category !== 'All') params.set('category', category);
  if (q && q.trim()) params.set('q', q.trim());
  const qs = params.toString();
  const res = await fetch(`/api/v1/products${qs ? `?${qs}` : ''}`, {
    headers: { Accept: 'application/json' },
  });
  return parseResponse<Product[]>(res);
}

export async function createProduct(payload: ProductPayload): Promise<Product> {
  const res = await fetch('/api/v1/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseResponse<Product>(res);
}

export async function updateProduct(id: number, payload: ProductPayload): Promise<Product> {
  const res = await fetch(`/api/v1/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseResponse<Product>(res);
}

export async function fetchOrders(email?: string): Promise<Order[]> {
  const qs = email && email.trim() ? `?email=${encodeURIComponent(email.trim())}` : '';
  const res = await fetch(`/api/v1/orders${qs}`, {
    headers: { Accept: 'application/json' },
  });
  return parseResponse<Order[]>(res);
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const res = await fetch('/api/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseResponse<Order>(res);
}

export async function updateOrderStatus(id: number, status: OrderStatus): Promise<Order> {
  const res = await fetch(`/api/v1/orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ status }),
  });
  return parseResponse<Order>(res);
}

export async function checkServiceHealth(
  endpoint: '/health/product' | '/health/order',
): Promise<ServiceStatus> {
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!res.ok) return 'DOWN';
    const data = (await res.json()) as { status?: string };
    return data.status === 'UP' ? 'UP' : 'DOWN';
  } catch {
    return 'DOWN';
  }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
