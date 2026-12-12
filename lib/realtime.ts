import type { Order, OrderStatus, PaymentMethod } from './orderStore';

export type ChangeEvent = 'INSERT' | 'UPDATE' | 'DELETE';

interface OrderRow {
  id: string;
  restaurant_id: string;
  table_id: string;
  payment_method: PaymentMethod;
  status: OrderStatus;
  paid: boolean;
  total: number;
  created_at: string;
}

export function rowToOrder(row: OrderRow): Order {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    tableId: row.table_id,
    items: [],
    paymentMethod: row.payment_method,
    status: row.status,
    paid: row.paid,
    total: row.total,
    createdAt: new Date(row.created_at),
  };
}

/**
 * Pure reducer for realtime events. Ignores events from other tenants so a
 * dashboard never renders another restaurant's order.
 */
export function applyOrderChange(
  orders: Order[],
  row: OrderRow,
  restaurantId: string,
  event: ChangeEvent = 'INSERT'
): Order[] {
  if (!row || row.restaurant_id !== restaurantId) {
    return orders;
  }

  if (event === 'DELETE') {
    return orders.filter(o => o.id !== row.id);
  }

  const incoming = rowToOrder(row);
  const existing = orders.find(o => o.id === row.id);

  if (existing) {
    return orders.map(o => (o.id === row.id ? { ...o, ...incoming, items: o.items } : o));
  }

  return [incoming, ...orders];
}

export function filterOrdersByRestaurant<T extends { restaurant_id: string }>(
  rows: T[],
  restaurantId: string
): T[] {
  return rows.filter(r => r.restaurant_id === restaurantId);
}
