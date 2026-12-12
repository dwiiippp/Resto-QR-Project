import { describe, it, expect, beforeEach } from '@jest/globals';
import { OrderStore, PaymentMethod } from '../lib/orderStore';
import { resetMemoryStore } from '../lib/orderStore';

describe('OrderStore', () => {
  let store: OrderStore;

  beforeEach(() => {
    resetMemoryStore();
    store = new OrderStore('test-restaurant', true);
  });

  it('starts with no orders', async () => {
    const orders = await store.getOrders();
    expect(orders).toHaveLength(0);
  });

  it('creates an order with items, table id, and payment method', async () => {
    const order = await store.createOrder({
      tableId: '1',
      items: [{ menuItemId: 'm1', quantity: 2 }],
      paymentMethod: 'online' as PaymentMethod,
    });

    expect(order.id).toBeDefined();
    expect(order.tableId).toBe('1');
    expect(order.items).toHaveLength(1);
    expect(order.items[0].quantity).toBe(2);
    expect(order.paymentMethod).toBe('online');
    expect(order.status).toBe('pending');
    expect(order.total).toBe(70000);
  });

  it('retrieves an order by id', async () => {
    const created = await store.createOrder({
      tableId: '2',
      items: [{ menuItemId: 'm5', quantity: 1 }],
      paymentMethod: 'cashier' as PaymentMethod,
    });

    const found = await store.getOrderById(created.id);
    expect(found).toBeDefined();
    expect(found?.tableId).toBe('2');
  });

  it('updates order status', async () => {
    const created = await store.createOrder({
      tableId: '3',
      items: [{ menuItemId: 'm2', quantity: 1 }],
      paymentMethod: 'cashier' as PaymentMethod,
    });

    await store.updateStatus(created.id, 'preparing');
    expect((await store.getOrderById(created.id))?.status).toBe('preparing');
  });

  it('marks payment as paid', async () => {
    const created = await store.createOrder({
      tableId: '4',
      items: [{ menuItemId: 'm3', quantity: 1 }],
      paymentMethod: 'online' as PaymentMethod,
    });

    await store.markPaid(created.id);
    expect((await store.getOrderById(created.id))?.paid).toBe(true);
  });

  it('throws when creating order with empty items', async () => {
    await expect(
      store.createOrder({
        tableId: '5',
        items: [],
        paymentMethod: 'cashier' as PaymentMethod,
      })
    ).rejects.toThrow();
  });
});
