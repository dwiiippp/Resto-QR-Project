import { describe, it, expect } from '@jest/globals';
import { OrderStore } from '../lib/orderStore';

describe('Admin Dashboard', () => {
  it('retrieves all pending orders', () => {
    const store = new OrderStore();
    store.createOrder({
      tableId: '1',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    store.createOrder({
      tableId: '2',
      items: [{ menuItemId: 'm2', quantity: 1 }],
      paymentMethod: 'online',
    });

    const orders = store.getOrders();
    expect(orders).toHaveLength(2);
    expect(orders.every(o => o.status === 'pending')).toBe(true);
  });

  it('filters orders by status', () => {
    const store = new OrderStore();
    const order1 = store.createOrder({
      tableId: '1',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    const order2 = store.createOrder({
      tableId: '2',
      items: [{ menuItemId: 'm2', quantity: 1 }],
      paymentMethod: 'online',
    });

    store.updateStatus(order1.id, 'preparing');

    const pending = store.getOrdersByStatus('pending');
    const preparing = store.getOrdersByStatus('preparing');

    expect(pending).toHaveLength(1);
    expect(preparing).toHaveLength(1);
  });

  it('retrieves orders by table', () => {
    const store = new OrderStore();
    store.createOrder({
      tableId: '5',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    store.createOrder({
      tableId: '5',
      items: [{ menuItemId: 'm3', quantity: 2 }],
      paymentMethod: 'online',
    });

    const tableOrders = store.getOrdersByTable('5');
    expect(tableOrders).toHaveLength(2);
    expect(tableOrders.every(o => o.tableId === '5')).toBe(true);
  });
});
