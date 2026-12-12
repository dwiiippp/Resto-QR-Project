import { describe, it, expect, beforeEach } from '@jest/globals';
import { OrderStore } from '../lib/orderStore';
import { resetMemoryStore } from '../lib/orderStore';

describe('Admin Dashboard', () => {
  let store: OrderStore;

  beforeEach(() => {
    resetMemoryStore();
    store = new OrderStore('test-restaurant', true);
  });

  it('retrieves all pending orders', async () => {
    await store.createOrder({
      tableId: '1',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    await store.createOrder({
      tableId: '2',
      items: [{ menuItemId: 'm2', quantity: 1 }],
      paymentMethod: 'online',
    });

    const orders = await store.getOrders();
    expect(orders).toHaveLength(2);
    expect(orders.every(o => o.status === 'pending')).toBe(true);
  });

  it('filters orders by status', async () => {
    const order1 = await store.createOrder({
      tableId: '1',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    await store.createOrder({
      tableId: '2',
      items: [{ menuItemId: 'm2', quantity: 1 }],
      paymentMethod: 'online',
    });

    await store.updateStatus(order1.id, 'preparing');

    const pending = await store.getOrdersByStatus('pending');
    const preparing = await store.getOrdersByStatus('preparing');

    expect(pending).toHaveLength(1);
    expect(preparing).toHaveLength(1);
  });

  it('retrieves orders by table', async () => {
    await store.createOrder({
      tableId: '5',
      items: [{ menuItemId: 'm1', quantity: 1 }],
      paymentMethod: 'cashier',
    });
    await store.createOrder({
      tableId: '5',
      items: [{ menuItemId: 'm3', quantity: 2 }],
      paymentMethod: 'online',
    });

    const tableOrders = await store.getOrdersByTable('5');
    expect(tableOrders).toHaveLength(2);
    expect(tableOrders.every(o => o.tableId === '5')).toBe(true);
  });
});
